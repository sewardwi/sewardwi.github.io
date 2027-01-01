// The slow parts of the model, in AssemblyScript, compiled to kernels.wasm.
// Rebuild after a change (from this folder):
//   npx --package assemblyscript asc kernels.ts -O3 --enable simd --runtime stub --importMemory --noAssert -o kernels.wasm
//
// Every array is float32 in one shared memory, laid out token by token.

const PI: f64 = 3.141592653589793;

// out = a · Wᵀ + bias, for n rows of `ins` numbers.
// W is packed in panels of 8 outputs: [panel][input][8], and `outs` is a
// multiple of 8. Four rows are done at a time to keep the registers full.
export function linear(a: usize, n: i32, ins: i32, w: usize, bias: usize, outs: i32, out: usize): void {
  const aRow = (ins as usize) << 2, oRow = (outs as usize) << 2, panel = (ins as usize) << 5;
  let r = 0;
  for (; r + 4 <= n; r += 4) {
    const a0 = a + (r as usize) * aRow, o0 = out + (r as usize) * oRow;
    let p = w;
    for (let o: usize = 0; o < oRow; o += 32, p += panel) {
      const b0 = v128.load(bias + o), b1 = v128.load(bias + o, 16);
      let c00 = b0, c01 = b1, c10 = b0, c11 = b1, c20 = b0, c21 = b1, c30 = b0, c31 = b1;
      let x = a0, q = p;
      for (let i = 0; i < ins; i++, x += 4, q += 32) {
        const w0 = v128.load(q), w1 = v128.load(q, 16);
        let s = v128.load_splat<f32>(x);
        c00 = f32x4.add(c00, f32x4.mul(s, w0)); c01 = f32x4.add(c01, f32x4.mul(s, w1));
        s = v128.load_splat<f32>(x + aRow);
        c10 = f32x4.add(c10, f32x4.mul(s, w0)); c11 = f32x4.add(c11, f32x4.mul(s, w1));
        s = v128.load_splat<f32>(x + 2 * aRow);
        c20 = f32x4.add(c20, f32x4.mul(s, w0)); c21 = f32x4.add(c21, f32x4.mul(s, w1));
        s = v128.load_splat<f32>(x + 3 * aRow);
        c30 = f32x4.add(c30, f32x4.mul(s, w0)); c31 = f32x4.add(c31, f32x4.mul(s, w1));
      }
      const d = o0 + o;
      v128.store(d, c00); v128.store(d, c01, 16);
      v128.store(d + oRow, c10); v128.store(d + oRow, c11, 16);
      v128.store(d + 2 * oRow, c20); v128.store(d + 2 * oRow, c21, 16);
      v128.store(d + 3 * oRow, c30); v128.store(d + 3 * oRow, c31, 16);
    }
  }
  for (; r < n; r++) {
    const a0 = a + (r as usize) * aRow, o0 = out + (r as usize) * oRow;
    let p = w;
    for (let o: usize = 0; o < oRow; o += 32, p += panel) {
      let c0 = v128.load(bias + o), c1 = v128.load(bias + o, 16), x = a0, q = p;
      for (let i = 0; i < ins; i++, x += 4, q += 32) {
        const s = v128.load_splat<f32>(x);
        c0 = f32x4.add(c0, f32x4.mul(s, v128.load(q)));
        c1 = f32x4.add(c1, f32x4.mul(s, v128.load(q, 16)));
      }
      v128.store(o0 + o, c0); v128.store(o0 + o, c1, 16);
    }
  }
}

// out = a * b, element by element.
export function multiply(a: usize, b: usize, count: i32, out: usize): void {
  for (let i: usize = 0, end = (count as usize) << 2; i < end; i += 16) {
    v128.store(out + i, f32x4.mul(v128.load(a + i), v128.load(b + i)));
  }
}

// x += gain * y on each of n rows, where gain is one row of `dim` numbers.
export function addScaled(x: usize, y: usize, gain: usize, n: i32, dim: i32): void {
  const row = (dim as usize) << 2;
  for (let r = 0; r < n; r++, x += row, y += row) {
    for (let i: usize = 0; i < row; i += 16) {
      v128.store(x + i, f32x4.add(v128.load(x + i), f32x4.mul(v128.load(gain + i), v128.load(y + i))));
    }
  }
}

// out = layerNorm(x) * scale + shift, with one scale and shift per channel.
export function normalize(x: usize, n: i32, dim: i32, scale: usize, shift: usize, out: usize): void {
  const row = (dim as usize) << 2;
  for (let r = 0; r < n; r++, x += row, out += row) {
    let sum: f64 = 0, sq: f64 = 0;
    for (let i: usize = 0; i < row; i += 4) sum += load<f32>(x + i);
    const mean = sum / dim;
    for (let i: usize = 0; i < row; i += 4) { const d = (load<f32>(x + i) as f64) - mean; sq += d * d; }
    const m = f32x4.splat(mean as f32), k = f32x4.splat((1 / Math.sqrt(sq / dim + 1e-5)) as f32);
    for (let i: usize = 0; i < row; i += 16) {
      const u = f32x4.mul(f32x4.sub(v128.load(x + i), m), k);
      v128.store(out + i, f32x4.add(f32x4.mul(u, v128.load(scale + i)), v128.load(shift + i)));
    }
  }
}

// GELU in place, read off a table of 4096 values from -8 to 8.
export function gelu(x: usize, count: i32, table: usize): void {
  for (let end = x + ((count as usize) << 2); x < end; x += 4) {
    const v = load<f32>(x);
    if (v >= 7.99) continue;
    if (v <= -7.99) { store<f32>(x, 0); continue; }
    const p = (v + 8) * 256, i = p as i32, f = p - (i as f32), t = table + ((i as usize) << 2);
    const lo = load<f32>(t);
    store<f32>(x, lo + f * (load<f32>(t, 4) - lo));
  }
}

// An FFT down the tokens, for every channel at once. Neighboring channels are
// the real and imaginary parts of one complex number, so two real channels
// share each transform. n is a power of two, `tw` holds cos and sin of 2πk/n.
export function fft(x: usize, n: i32, dim: i32, tw: usize, inverse: bool): void {
  const row = (dim as usize) << 2;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const a = x + (i as usize) * row, b = x + (j as usize) * row;
      for (let c: usize = 0; c < row; c += 16) { const t = v128.load(a + c); v128.store(a + c, v128.load(b + c)); v128.store(b + c, t); }
    }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1, step = n / size;
    for (let k = 0; k < half; k++) {
      const t = tw + ((k * step) as usize) * 8, c = load<f32>(t), s = inverse ? load<f32>(t, 4) : -load<f32>(t, 4);
      const re = f32x4.splat(c), im = f32x4(-s, s, -s, s);
      for (let start = k; start < n; start += size) {
        const a = x + (start as usize) * row, b = x + ((start + half) as usize) * row;
        for (let i: usize = 0; i < row; i += 16) {
          const u = v128.load(a + i), v = v128.load(b + i);
          const turned = f32x4.add(f32x4.mul(v, re), f32x4.mul(v128.shuffle<f32>(v, v, 1, 0, 3, 2), im));
          v128.store(a + i, f32x4.add(u, turned));
          v128.store(b + i, f32x4.sub(u, turned));
        }
      }
    }
  }
}

// Multiply each head's spectrum by its filter: filter is [n][heads][re, im].
export function applyFilter(x: usize, n: i32, dim: i32, heads: i32, filter: usize): void {
  const headBytes = ((dim / heads) as usize) << 2;
  for (let r = 0; r < n; r++) {
    for (let h = 0; h < heads; h++, filter += 8, x += headBytes) {
      const re = v128.load_splat<f32>(filter), s = load<f32>(filter, 4), im = f32x4(-s, s, -s, s);
      for (let i: usize = 0; i < headBytes; i += 16) {
        const v = v128.load(x + i);
        v128.store(x + i, f32x4.add(f32x4.mul(v, re), f32x4.mul(v128.shuffle<f32>(v, v, 1, 0, 3, 2), im)));
      }
    }
  }
}
