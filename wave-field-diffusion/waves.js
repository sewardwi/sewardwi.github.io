/*
 * The two figures about the waves themselves. Ripples shows what one attention
 * head does: every token sends out the same damped ring and the output is where
 * they add up. LearnedWaves draws the 24 waves in the trained voice model,
 * computed from its weights.
 */

// Orange where a wave adds, blue where it subtracts, the figure's ground at zero.
const WAVE_COLORS = (() => {
  const ground = [17, 24, 39], up = [217, 119, 6], down = [59, 130, 246], light = [255, 255, 255], out = new Uint32Array(511);
  for (let i = 0; i < 511; i++) {
    const v = (i - 255) / 255, m = Math.abs(v), hue = v < 0 ? down : up, glow = Math.max(0, m - 0.75) * 1.6;
    const c = ground.map((g, k) => { const base = g + (hue[k] - g) * Math.min(1, m / 0.75); return Math.round(base + (light[k] - base) * glow); });
    out[i] = (255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0];
  }
  return out;
})();
const waveColor = (v) => WAVE_COLORS[255 + Math.round(Math.max(-1, Math.min(1, v)) * 255)];

/* ---------- one head, in two dimensions ---------- */

const POND_W = 400, POND_H = 250, POND_TOKEN = 6; // in pixels; a token is 6 of them
const POND_START = [[105, 88], [262, 62], [318, 178], [172, 190]];

function Ripples() {
  const [alpha, setAlpha] = React.useState(0.09);
  const [omega, setOmega] = React.useState(0.9);
  const [moving, setMoving] = React.useState(!REDUCED_MOTION);
  const [tokens, setTokens] = React.useState(POND_START);
  const [phase, setPhase] = React.useState(0);
  const canvasRef = React.useRef(null);
  const state = React.useRef({ phase: 0, distances: [] });

  const draw = React.useCallback(() => {
    const ctx = canvasRef.current.getContext('2d'), { phase, distances } = state.current;
    const wave = new Float32Array(2048); // k(r) for r in quarter pixels
    for (let i = 0; i < wave.length; i++) { const r = i / 4 / POND_TOKEN; wave[i] = Math.exp(-alpha * r) * Math.cos(omega * r + phase); }
    const image = ctx.createImageData(POND_W, POND_H), px = new Uint32Array(image.data.buffer);
    for (let i = 0; i < px.length; i++) {
      let v = 0;
      for (let s = 0; s < distances.length; s++) v += wave[distances[s][i]];
      px[i] = WAVE_COLORS[255 + Math.round(Math.max(-1, Math.min(1, v * 0.8)) * 255)];
    }
    ctx.putImageData(image, 0, 0);
  }, [alpha, omega]);

  React.useEffect(() => {
    state.current.distances = tokens.map(([x, y]) => {
      const d = new Uint16Array(POND_W * POND_H);
      for (let j = 0; j < POND_H; j++) for (let i = 0; i < POND_W; i++) d[j * POND_W + i] = Math.min(2047, Math.hypot(i - x, j - y) * 4);
      return d;
    });
    draw();
  }, [tokens, draw]);

  // Turning the phase back makes the rings travel outward.
  React.useEffect(() => {
    if (!moving) return;
    let raf = 0, last = 0, shown = false, readout = 0;
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      state.current.phase = (state.current.phase - dt * 2.4 + 2 * Math.PI) % (2 * Math.PI);
      draw();
      if (now - readout > 60) { readout = now; setPhase(state.current.phase); }
      raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting === shown) return;
      shown = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (shown) { last = performance.now(); raf = requestAnimationFrame(frame); }
    });
    io.observe(canvasRef.current);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [moving, draw]);

  const click = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * POND_W, y = (e.clientY - r.top) / r.height * POND_H;
    const hit = tokens.findIndex(([a, b]) => Math.hypot(a - x, b - y) < 10);
    setTokens(hit >= 0 ? tokens.filter((_, i) => i !== hit) : [...tokens, [x, y]].slice(-12));
  };
  const scatter = () => setTokens(Array.from({ length: 6 }, () => [20 + Math.random() * (POND_W - 40), 20 + Math.random() * (POND_H - 40)]));

  const curve = Array.from({ length: 161 }, (_, i) => { const r = i / 8; return `${(i / 160) * 280},${50 - Math.exp(-alpha * r) * Math.cos(omega * r + phase) * 42}`; }).join(' ');
  const edge = (sign) => Array.from({ length: 41 }, (_, i) => `${(i / 40) * 280},${50 - sign * Math.exp(-alpha * i / 2) * 42}`).join(' ');

  return (
    <div>
      <h2 className={LAB_UI.title}>Attention as ripples in a pond</h2>
      <p className={LAB_UI.lead}>
        Ordinary attention compares every token with every other one, so twice the tokens is four times the work.
        Here every token sends out the same ring instead. Where rings meet they add up or cancel, and that sum is
        the head’s output. Click to add a token, or click one to remove it.
      </p>
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-12">
        <div className="relative overflow-hidden rounded-picture bg-deep">
          <canvas ref={canvasRef} width={POND_W} height={POND_H} onClick={click} className="block w-full cursor-crosshair" role="img"
            aria-label="Rings spreading from several tokens and interfering where they meet." />
          {tokens.map(([x, y], i) => (
            <span key={i} aria-hidden="true" style={{ left: `${x / POND_W * 100}%`, top: `${y / POND_H * 100}%` }}
              className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-deep bg-white" />
          ))}
        </div>
        <div className="flex flex-col gap-6">
          <div>
            <p className={LAB_UI.label}>The ring, from its center out</p>
            <svg viewBox="0 0 280 100" className="mt-2 block w-full rounded bg-mist" role="img" aria-label="The wave swings up and down and fades with distance.">
              <line x1="0" x2="280" y1="50" y2="50" stroke="#D1D5DB" />
              <polyline points={edge(1)} fill="none" stroke="#9CA3AF" />
              <polyline points={edge(-1)} fill="none" stroke="#9CA3AF" />
              <polyline points={curve} fill="none" stroke="#111827" strokeWidth="2" strokeLinejoin="round" />
            </svg>
            <p className="mt-2 text-[15px]">k(r) = e<sup>−αr</sup> cos(ωr + φ)</p>
          </div>
          <label className={LAB_UI.field}>
            <span className={LAB_UI.fieldLabel}>Damping, α <span className={LAB_UI.value}>{alpha.toFixed(2)}</span></span>
            <input type="range" min="0.02" max="0.6" step="0.01" value={alpha} onChange={(e) => setAlpha(Number(e.target.value))} className={LAB_UI.range} />
          </label>
          <label className={LAB_UI.field}>
            <span className={LAB_UI.fieldLabel}>Frequency, ω <span className={LAB_UI.value}>{omega.toFixed(2)}</span></span>
            <input type="range" min="0" max="2.5" step="0.01" value={omega} onChange={(e) => setOmega(Number(e.target.value))} className={LAB_UI.range} />
          </label>
          <label className={LAB_UI.field}>
            <span className={LAB_UI.fieldLabel}>Phase, φ <span className={LAB_UI.value}>{phase.toFixed(2)}</span></span>
            <input type="range" min="0" max="6.28" step="0.01" value={phase} className={LAB_UI.range}
              onChange={(e) => { const p = Number(e.target.value); setMoving(false); setPhase(p); state.current.phase = p; draw(); }} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={LAB_UI.btn + ' w-20'} onClick={() => setMoving(!moving)}>{moving ? 'Pause' : 'Play'}</button>
            <button type="button" className={LAB_UI.btnSecondary} onClick={scatter}>Scatter tokens</button>
          </div>
        </div>
      </div>
      <p className={LAB_UI.note + ' mt-6 !max-w-none'}>
        Each head learns its own α, ω and φ. A Fourier transform adds up all the rings at once, which keeps the work down
        as the input grows. Gates let each token decide how loudly to send and how much to keep, so the result still depends
        on what the tokens say. For pictures the rings spread across the image, as they do here. For a voice they spread
        through time.
      </p>
    </div>
  );
}

/* ---------- the 24 waves in the voice model ---------- */

const REACH = 32, LEVELS = 120; // tokens (1 ms each) either side, and noise levels from top to bottom

function LearnedWaves() {
  const [waves, setWaves] = React.useState(null); // [layer][head][level] = { alpha, omega, phi }
  const [failed, setFailed] = React.useState(false);
  const [pick, setPick] = React.useState({ layer: 5, head: 0 });
  const [level, setLevel] = React.useState(36);

  React.useEffect(() => {
    VoiceEngine.weights().then(({ tensors }) => {
      const all = Array.from({ length: WaveModel.DEPTH }, () => Array.from({ length: WaveModel.HEADS }, () => []));
      for (let n = 0; n < LEVELS; n++) {
        const emb = WaveModel.embed(tensors, Math.round(999 * (1 - n / (LEVELS - 1))), WaveModel.NO_DIGIT);
        all.forEach((heads, b) => WaveModel.waveParams(tensors, b, emb).forEach((p, h) => heads[h].push(p)));
      }
      setWaves(all);
    }).catch(() => setFailed(true));
  }, []);

  const noisy = Math.round(WaveModel.levels(Math.round(999 * (1 - level / (LEVELS - 1)))).sigma ** 2 * 100);
  const chosen = waves && waves[pick.layer][pick.head], now = chosen && chosen[level];

  return (
    <div>
      <h2 className={LAB_UI.title}>The waves it learned</h2>
      <p className={LAB_UI.lead}>
        These are all 24 waves inside the voice model, six layers of four heads. Each picture runs from pure noise at the
        top to a finished clip at the bottom, because the noise level sets the shape of every wave. That’s the idea the
        project tests. Head 1 in the last two layers uses it most: it rings for tens of milliseconds while the clip is
        mostly noise, then tightens to a few as the voice comes into focus.
      </p>
      {failed && <p className={LAB_UI.note + ' mt-6'}>The model’s weights didn’t download, so there’s nothing to draw. Reload the page to try again.</p>}
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-12">
        <div className="grid grid-cols-[auto_repeat(4,minmax(0,1fr))] items-center gap-1.5 self-start">
          <span />
          {[1, 2, 3, 4].map(h => <span key={h} className="text-[13px] text-moss">Head {h}</span>)}
          {Array.from({ length: WaveModel.DEPTH }, (_, b) => (
            <React.Fragment key={b}>
              <span className="pr-2 text-[13px] text-moss">Layer {b + 1}</span>
              {Array.from({ length: WaveModel.HEADS }, (_, h) => {
                const on = pick.layer === b && pick.head === h;
                return (
                  <button key={h} type="button" aria-pressed={on} aria-label={`Layer ${b + 1}, head ${h + 1}`} onClick={() => setPick({ layer: b, head: h })}
                    className={`overflow-hidden rounded-md bg-deep ${on ? 'outline outline-2 outline-offset-2 outline-ink' : 'hover:opacity-80'}`}>
                    <Carpet params={waves && waves[b][h]} className="h-11 sm:h-14" />
                  </button>
                );
              })}
            </React.Fragment>
          ))}
          <p className={LAB_UI.caption + ' col-span-full mt-2'}>
            Orange adds and blue subtracts. The center is the token itself, and each token is a millisecond of sound.
          </p>
        </div>

        <div className="min-w-0">
          <div className={LAB_UI.dark}>
            <WaveLine params={now} />
            <div className="relative mt-3">
              <Carpet params={chosen} className="h-52 sm:h-64" />
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 h-px bg-white" style={{ top: `${(level + 0.5) / LEVELS * 100}%` }} />
            </div>
            <div className="mt-2 flex justify-between text-xs tabular-nums text-[#9CA3AF]">
              <span>−{REACH} ms</span><span>0</span><span>+{REACH} ms</span>
            </div>
          </div>
          <label className={LAB_UI.field + ' mt-4'}>
            <span className={LAB_UI.fieldLabel}>How much of the clip is noise <span className={LAB_UI.value}>{noisy}%</span></span>
            <input type="range" min="0" max={LEVELS - 1} value={level} onChange={(e) => setLevel(Number(e.target.value))} className={LAB_UI.range} aria-valuetext={`${noisy}% noise`} />
          </label>
          <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
            {[['Damping, α', now && now.alpha.toFixed(2)], ['Frequency, ω', now && now.omega.toFixed(2).replace('-', '−')], ['Phase, φ', now && now.phi.toFixed(2).replace('-', '−')],
              ['Fades to a third in', now && `${(Math.log(3) / now.alpha).toFixed(1)} ms`]].map(([k, v]) => (
              <div key={k} className={LAB_UI.stat}>
                <dt className={LAB_UI.statLabel}>{k}</dt>
                <dd className={LAB_UI.statValue}>{v || '–'}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}

const waveAt = (p, t) => Math.exp(-p.alpha * Math.abs(t)) * Math.cos(p.omega * t + p.phi);

// One head at every noise level: each row is its wave, token by token.
function Carpet({ params, className }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (!params) return;
    const ctx = ref.current.getContext('2d'), W = REACH * 2 + 1, image = ctx.createImageData(W, LEVELS), px = new Uint32Array(image.data.buffer);
    params.forEach((p, n) => {
      let peak = 0;
      for (let i = 0; i < W; i++) peak = Math.max(peak, Math.abs(waveAt(p, i - REACH)));
      for (let i = 0; i < W; i++) px[n * W + i] = waveColor(waveAt(p, i - REACH) / peak);
    });
    ctx.putImageData(image, 0, 0);
  }, [params]);
  return <canvas ref={ref} width={REACH * 2 + 1} height={LEVELS} className={`block w-full ${className}`} style={{ imageRendering: 'pixelated' }} aria-hidden="true" />;
}

// The chosen wave at the chosen noise level, one bar per token.
function WaveLine({ params }) {
  const W = (REACH * 2 + 1) * 10, mid = 70, bars = [];
  if (params) {
    let peak = 0;
    for (let t = -REACH; t <= REACH; t++) peak = Math.max(peak, Math.abs(waveAt(params, t)));
    for (let t = -REACH; t <= REACH; t++) {
      const v = waveAt(params, t) / peak * 62;
      bars.push(<rect key={t} x={(t + REACH) * 10 + 1} width="8" y={v > 0 ? mid - v : mid} height={Math.max(0.5, Math.abs(v))} fill={v > 0 ? '#D97706' : '#3B82F6'} />);
    }
  }
  return (
    <svg viewBox={`0 0 ${W} 140`} className="block w-full" role="img" aria-label="The chosen wave, one bar per token">
      <line x1="0" x2={W} y1={mid} y2={mid} stroke="#2B3548" />
      {bars}
    </svg>
  );
}
