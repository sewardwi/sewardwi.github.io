/*
 * The voice model from github.com/sewardwi/wave-field-diffusion, in plain
 * JavaScript with its slow parts in kernels.wasm. It gives the same numbers as
 * the PyTorch code it was ported from (wave_field/attention.py and blocks.py).
 *
 * Runs in a worker (worker.js), on the page (for its kernels and the noise
 * schedule) and in Node. Exports one global, WaveModel.
 */
(function (root) {
  const SAMPLES = 16384, PATCH = 16, TOKENS = SAMPLES / PATCH, DIM = 128, HEADS = 4, BASES = 16, FREQS = TOKENS / 2 + 1;
  const silu = (v) => v / (1 + Math.exp(-v));

  function readWeights(buffer) {
    const size = new DataView(buffer).getUint32(0, true);
    const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, size)).trim());
    const tensors = {};
    for (const t of header.tensors) {
      const at = 4 + size + t.offset, rows = t.shape[0], count = t.shape.reduce((a, b) => a * b, 1);
      if (t.bits === 32) { tensors[t.name] = new Float32Array(buffer.slice(at, at + count * 4)); continue; }
      const scale = new Float32Array(buffer.slice(at, at + rows * 4)), q = new Int8Array(buffer, at + rows * 4, count);
      const w = new Float32Array(count), cols = count / rows;
      for (let i = 0; i < count; i++) w[i] = q[i] * scale[(i / cols) | 0];
      tensors[t.name] = w;
    }
    return { config: header.config, tensors };
  }

  // A small fully connected layer, for the ones that run once per step.
  function dense(x, w, b) {
    const out = new Float32Array(b.length);
    for (let o = 0; o < out.length; o++) {
      let s = b[o];
      for (let i = 0, k = o * x.length; i < x.length; i++) s += x[i] * w[k + i];
      out[o] = s;
    }
    return out;
  }
  const mlp = (x, T, a, b) => dense(dense(x, T[a + '.weight'], T[a + '.bias']).map(silu), T[b + '.weight'], T[b + '.bias']);

  // What the model knows about the noise level t and the digit y. y = 10 means
  // no digit in particular.
  function embed(T, t, y) {
    const e = new Float32Array(DIM), half = DIM / 2;
    for (let i = 0; i < half; i++) {
      const a = t * Math.exp(-Math.log(10000) * i / half);
      e[i] = Math.cos(a);
      e[half + i] = Math.sin(a);
    }
    const out = mlp(e, T, 'time_embed.mlp.0', 'time_embed.mlp.2');
    for (let i = 0; i < DIM; i++) out[i] += T['label_embed.embedding_table.weight'][y * DIM + i];
    return out;
  }

  // The damping, frequency and phase of each head's wave at this noise level.
  function waveParams(T, block, emb) {
    const a = `blocks.${block}.attn.`, d = mlp(emb, T, a + 'ts_to_params.0', a + 'ts_to_params.2');
    return Array.from({ length: HEADS }, (_, h) => ({
      alpha: Math.exp(T[a + 'log_alpha'][h] + d[h]),
      omega: T[a + 'omega'][h] + d[HEADS + h],
      phi: T[a + 'phi'][h] + d[2 * HEADS + h],
    }));
  }

  // k(t) = e^(-α|t|) cos(ωt + φ), scaled so its absolute values add up to 1.
  function waveKernel({ alpha, omega, phi }) {
    const k = new Float64Array(TOKENS);
    let sum = 0;
    for (let i = 0; i < TOKENS; i++) {
      const t = i <= TOKENS / 2 ? i : i - TOKENS;
      k[i] = Math.exp(-alpha * Math.abs(t)) * Math.cos(omega * t + phi);
      sum += Math.abs(k[i]);
    }
    return k.map(v => v / Math.max(sum, 1e-6));
  }

  /* ---------- the noise schedule and the sampler ---------- */

  // How much of x is signal (alpha) and how much is noise (sigma) at step t.
  const ALPHA_BAR = (() => {
    const T = 1000, f = (t) => Math.cos(((t / T + 0.008) / 1.008) * Math.PI / 2) ** 2, out = [];
    for (let t = 0, p = 1; t < T; t++) { p *= 1 - Math.min(1 - f(t + 1) / f(t), 0.999); out.push(p); }
    return out;
  })();
  const levels = (t) => (t < 0 ? { alpha: 1, sigma: 0 } : { alpha: Math.sqrt(ALPHA_BAR[t]), sigma: Math.sqrt(1 - ALPHA_BAR[t]) });

  // Gaussian noise that is the same for the same seed.
  function noise(seed) {
    let s = seed >>> 0;
    const next = () => {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const x = new Float32Array(SAMPLES);
    for (let i = 0; i < SAMPLES; i += 2) {
      const r = Math.sqrt(-2 * Math.log(1 - next())), a = 2 * Math.PI * next();
      x[i] = r * Math.cos(a);
      x[i + 1] = r * Math.sin(a);
    }
    return x;
  }

  // From noise to a voice with DPM-Solver++(2M). `predict(x, t, guess)` resolves
  // to [with the digit, without it]; `onStep(x, step)` gets every stage.
  async function sample({ seed, steps, guidance, predict, onStep, stopped = () => false }) {
    const stride = Math.floor(1000 / steps);
    let x = noise(seed), guess = new Float32Array(SAMPLES), last = null, lastH = 0;
    onStep(x, 0);
    for (let n = 0; n < steps; n++) {
      const t = (steps - 1 - n) * stride, now = levels(t), next = levels(n + 1 < steps ? t - stride : -1);
      const [withDigit, without] = await predict(x, t, guess);
      if (stopped()) return null;
      const clean = new Float32Array(SAMPLES);
      for (let i = 0; i < SAMPLES; i++) {
        const v = without[i] + guidance * (withDigit[i] - without[i]);
        clean[i] = now.alpha * x[i] - now.sigma * v;
      }
      const lambda = (l) => Math.log(l.alpha) - Math.log(Math.max(l.sigma, 1e-8));
      const h = lambda(next) - lambda(now), blend = last && n + 1 < steps ? h / (2 * lastH) : 0;
      const keep = next.sigma / now.sigma, add = -next.alpha * Math.expm1(-h), y = new Float32Array(SAMPLES);
      for (let i = 0; i < SAMPLES; i++) {
        y[i] = keep * x[i] + add * (blend ? (1 + blend) * clean[i] - blend * last[i] : clean[i]);
      }
      x = y; guess = last = clean; lastH = h;
      onStep(x, n + 1);
    }
    return x;
  }

  /* ---------- the network ---------- */

  async function load(modelBytes, wasmBytes) {
    const { config, tensors: T } = readWeights(modelBytes);
    const memory = new WebAssembly.Memory({ initial: 320 }); // 20 MB
    const { instance } = await WebAssembly.instantiate(wasmBytes, { env: { memory } });
    const wasm = instance.exports, heap = new Float32Array(memory.buffer);
    let top = 4096; // in bytes; leaves the start to AssemblyScript
    const alloc = (count) => { const p = top; top += Math.ceil(count / 4) * 16; return p; };
    const put = (values) => { const p = alloc(values.length); heap.set(values, p >> 2); return p; };
    const view = (p, count) => heap.subarray(p >> 2, (p >> 2) + count);

    // Weights in the order kernels.ts reads them: panels of 8 outputs.
    const pack = (w, bias, ins, outs) => {
      const p = alloc(ins * outs), m = view(p, ins * outs);
      for (let o = 0; o < outs; o++) for (let i = 0; i < ins; i++) m[((o >> 3) * ins + i) * 8 + (o & 7)] = w[o * ins + i];
      return { ins, outs, w: p, bias: put(bias || new Float32Array(outs)) };
    };
    const layer = (name, ins, outs) => pack(T[name + '.weight'], T[name + '.bias'], ins, outs);
    const run = (l, x, n, out) => wasm.linear(x, n, l.ins, l.w, l.bias, l.outs, out);

    const N = TOKENS * DIM, head = DIM / HEADS, FF = DIM * 4, CHUNK = 64;
    const blocks = Array.from({ length: config.depth }, (_, b) => {
      const name = `blocks.${b}.`, qkv = T[name + 'attn.qkv.weight'];
      const part = (k) => pack(qkv.subarray(k * DIM * DIM, (k + 1) * DIM * DIM), null, DIM, DIM);
      return {
        q: part(0), k: part(1), v: part(2), out: layer(name + 'attn.out_proj', DIM, DIM),
        gateQ: layer(name + 'attn.gate_q', head, head), gateK: layer(name + 'attn.gate_k', head, head),
        up: layer(name + 'ffn.0', DIM, FF), down: layer(name + 'ffn.2', FF, DIM),
        norm1: [put(T[name + 'norm1.weight']), put(T[name + 'norm1.bias'])],
        norm2: [T[name + 'norm2.weight'], T[name + 'norm2.bias']],
      };
    });
    const patch = layer('patch_embed', PATCH * 2, DIM), last = layer('final.linear', DIM, PATCH);
    const lastNorm = [put(T['final.norm.weight']), put(T['final.norm.bias'])];
    const [x, h, q, k, v, filter, wide] = [N, N, N, N, N, TOKENS * HEADS * 2, CHUNK * FF].map(alloc);
    const input = alloc(SAMPLES * 2), output = alloc(SAMPLES), gain = alloc(DIM), scale = alloc(DIM), shift = alloc(DIM);

    const twiddle = put(Float32Array.from({ length: TOKENS }, (_, i) => { const a = 2 * Math.PI * (i >> 1) / TOKENS; return i & 1 ? Math.sin(a) : Math.cos(a); }));
    const erf = (z) => { // Abramowitz and Stegun 7.1.26
      const t = 1 / (1 + 0.3275911 * Math.abs(z));
      const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z);
      return z < 0 ? -y : y;
    };
    const geluTable = put(Float32Array.from({ length: 4097 }, (_, i) => { const z = i / 256 - 8; return z * 0.5 * (1 + erf(z / Math.SQRT2)); }));

    const places = new Float32Array(N); // where each token is in the clip
    for (let t = 0; t < TOKENS; t++) for (let i = 0; i < DIM / 2; i++) {
      const a = t * Math.exp(-Math.log(10000) * i / (DIM / 2));
      places[t * DIM + i] = Math.cos(a);
      places[t * DIM + DIM / 2 + i] = Math.sin(a);
    }
    const bump = (n, f) => { const d = Math.abs(f - n * (FREQS - 1) / (BASES - 1)) / ((FREQS - 1) / (BASES - 1)); return d < 1 ? 0.5 * (1 + Math.cos(Math.PI * d)) : 0; };
    const bumps = Float32Array.from({ length: BASES * FREQS }, (_, i) => bump((i / FREQS) | 0, i % FREQS));

    // Each head's filter: the spectrum of its wave, plus a correction read from
    // the clip itself (`input` is the tokens going into this layer).
    const spectrum = alloc(TOKENS * 4);
    function buildFilter(b, emb, tokens) {
      const name = `blocks.${b}.attn.`, mean = new Float64Array(DIM), spread = new Float64Array(DIM), a = view(tokens, N);
      for (let i = 0; i < N; i++) mean[i % DIM] += a[i] / TOKENS;
      for (let i = 0; i < N; i++) spread[i % DIM] += (a[i] - mean[i % DIM]) ** 2 / (TOKENS - 1);
      const change = mlp(Float32Array.from([...mean, ...spread.map(Math.sqrt)]), T, name + 'dyn_proj.0', name + 'dyn_proj.2');
      const s = view(spectrum, TOKENS * 4), f = view(filter, TOKENS * HEADS * 2);
      waveParams(T, b, emb).forEach((params, hd) => {
        const wave = waveKernel(params);
        for (let i = 0; i < TOKENS; i++) { s[i * 4] = wave[i]; s[i * 4 + 1] = s[i * 4 + 2] = s[i * 4 + 3] = 0; }
        wasm.fft(spectrum, TOKENS, 4, twiddle, false);
        for (let i = 0; i < FREQS; i++) {
          let re = s[i * 4], im = s[i * 4 + 1];
          for (let n = 0; n < BASES; n++) {
            const w = bumps[n * FREQS + i], c = (hd * BASES + n) * 2;
            re += w * change[c];
            im += w * change[c + 1];
          }
          if (i === 0 || i === TOKENS / 2) im = 0; // a real signal has none here
          const at = (i * HEADS + hd) * 2, mirror = (((TOKENS - i) % TOKENS) * HEADS + hd) * 2;
          f[mirror] = re; f[mirror + 1] = -im;
          f[at] = re; f[at + 1] = im;
        }
      });
      for (let i = 0; i < f.length; i++) f[i] /= TOKENS; // the inverse FFT's share
    }

    // One pass: the noisy clip, its noise level, the digit, and the last guess
    // at the clean clip. Gives the direction to move in.
    function forward(clip, t, y, guess) {
      const emb = embed(T, t, y), act = emb.map(silu), inp = view(input, SAMPLES * 2);
      for (let n = 0; n < TOKENS; n++) for (let i = 0; i < PATCH; i++) {
        inp[n * 32 + i] = clip[n * PATCH + i];
        inp[n * 32 + PATCH + i] = guess[n * PATCH + i];
      }
      run(patch, input, TOKENS, x);
      const xs = view(x, N);
      for (let i = 0; i < N; i++) xs[i] += places[i];

      blocks.forEach((B, b) => {
        const name = `blocks.${b}.`, gates = dense(act, T[name + 'res_gates.1.weight'], T[name + 'res_gates.1.bias']);
        const film = dense(act, T[name + 'ffn_film.1.weight'], T[name + 'ffn_film.1.bias']);

        // Wave attention: gate the values, convolve them with the wave, gate again.
        wasm.normalize(x, TOKENS, DIM, B.norm1[0], B.norm1[1], h);
        buildFilter(b, emb, h);
        run(B.k, h, TOKENS, k); run(B.gateK, k, TOKENS * HEADS, q);
        run(B.v, h, TOKENS, v); wasm.multiply(q, v, N, v);
        wasm.fft(v, TOKENS, DIM, twiddle, false);
        wasm.applyFilter(v, TOKENS, DIM, HEADS, filter);
        wasm.fft(v, TOKENS, DIM, twiddle, true);
        run(B.q, h, TOKENS, q); run(B.gateQ, q, TOKENS * HEADS, k);
        wasm.multiply(k, v, N, v);
        run(B.out, v, TOKENS, h);
        view(gain, DIM).forEach((_, i, g) => { g[i] = 1 + gates[i]; });
        wasm.addScaled(x, h, gain, TOKENS, DIM);

        // Feed-forward, a few tokens at a time so it stays in the cache.
        const sc = view(scale, DIM), sh = view(shift, DIM), g = view(gain, DIM);
        for (let i = 0; i < DIM; i++) {
          sc[i] = B.norm2[0][i] * (1 + film[i]);
          sh[i] = B.norm2[1][i] * (1 + film[i]) + film[DIM + i];
          g[i] = 1 + gates[DIM + i];
        }
        wasm.normalize(x, TOKENS, DIM, scale, shift, h);
        for (let n = 0; n < TOKENS; n += CHUNK) {
          const at = h + n * DIM * 4;
          run(B.up, at, CHUNK, wide);
          wasm.gelu(wide, CHUNK * FF, geluTable);
          run(B.down, wide, CHUNK, at);
        }
        wasm.addScaled(x, h, gain, TOKENS, DIM);
      });

      wasm.normalize(x, TOKENS, DIM, lastNorm[0], lastNorm[1], h);
      run(last, h, TOKENS, output);
      return view(output, SAMPLES).slice();
    }
    return { forward };
  }

  root.WaveModel = { SAMPLES, TOKENS, HEADS, DEPTH: 6, NO_DIGIT: 10, readWeights, embed, waveParams, waveKernel, levels, noise, sample, load };
})(typeof self !== 'undefined' ? self : globalThis);
