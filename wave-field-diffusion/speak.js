/*
 * The trained voice model, running in the browser (see engine/). The figure
 * stacks the clip at all 20 steps, noise at the top and the voice at the
 * bottom, with the selected step drawn large underneath.
 */

// A take of each number that the classifier was sure of, used the first time it's picked. Later takes
// start from random noise.
const FIRST_TAKES = [60, 31, 52, 83, 94, 125, 96, 77, 28, 79];
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const SAMPLE_RATE = 16000;

// How loud each token (1 ms) is above the quietest one, lightly smoothed.
function loudness(clip) {
  const n = WaveModel.TOKENS, size = clip.length / n, raw = new Float32Array(n);
  for (let t = 0; t < n; t++) {
    let s = 0;
    for (let i = 0; i < size; i++) s += clip[t * size + i] ** 2;
    raw[t] = Math.sqrt(s / size);
  }
  const at = (t) => raw[Math.max(0, Math.min(n - 1, t))];
  const loud = raw.map((v, t) => (at(t - 2) + 2 * at(t - 1) + 3 * v + 2 * at(t + 1) + at(t + 2)) / 9);
  const quietest = Math.min(...loud);
  return loud.map(v => v - quietest);
}

// The same line with fewer points, for narrow screens.
function shorten(line, n) {
  if (n >= line.length) return line;
  return Float32Array.from({ length: n }, (_, i) => {
    const from = Math.floor(i * line.length / n), to = Math.floor((i + 1) * line.length / n);
    return line.subarray(from, to).reduce((a, b) => a + b, 0) / (to - from);
  });
}

function drawSpeech(canvas, stages, selected, playhead) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2), W = canvas.clientWidth, H = canvas.clientHeight;
  if (!W) return;
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }
  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, W, H);
  const { top, gap, rise, mid, half } = speechLayout(H), steps = VoiceEngine.STEPS;
  const X = (i, n) => (i / (n - 1)) * W;

  for (let s = 0; s <= steps; s++) {
    const y = top + s * gap, stage = stages[s], on = s === selected;
    g.beginPath();
    if (!stage) { g.moveTo(0, y); g.lineTo(W, y); g.strokeStyle = '#2B3548'; g.lineWidth = 1; g.stroke(); continue; }
    const e = shorten(stage.loud, Math.floor(W / 1.6)), n = e.length;
    g.moveTo(0, y - e[0] * rise);
    for (let i = 1; i < n; i++) g.lineTo(X(i, n), y - e[i] * rise);
    g.lineTo(W, y + 1); g.lineTo(0, y + 1); g.closePath();
    g.fillStyle = '#111827';
    g.fill();
    g.beginPath();
    for (let i = 0; i < n; i++) g.lineTo(X(i, n), y - e[i] * rise);
    const c = Math.round(105 + 100 * (s / steps) ** 1.5); // brighter as the voice comes through
    g.strokeStyle = on ? '#FFFFFF' : `rgb(${c},${c + 7},${c + 18})`;
    g.lineWidth = on ? 2 : 1;
    g.lineJoin = 'round';
    g.stroke();
  }

  // The selected step as an ordinary waveform.
  const clip = stages[selected] && stages[selected].clip;
  g.fillStyle = '#2B3548';
  g.fillRect(0, mid, W, 1);
  if (!clip) return;
  let peak = 0;
  for (let i = 0; i < clip.length; i++) peak = Math.max(peak, Math.abs(clip[i]));
  const per = clip.length / W;
  for (let x = 0; x < W; x++) {
    let lo = Infinity, hi = -Infinity;
    for (let i = Math.floor(x * per); i < (x + 1) * per && i < clip.length; i++) { lo = Math.min(lo, clip[i]); hi = Math.max(hi, clip[i]); }
    g.fillStyle = playhead === null || x / W <= playhead ? '#E5E7EB' : '#5D687A';
    g.fillRect(x, mid - (hi / peak) * half, 1, Math.max(1, ((hi - lo) / peak) * half));
  }
  if (playhead !== null) { g.fillStyle = '#FFFFFF'; g.fillRect(playhead * W, mid - half - 6, 1.5, half * 2 + 12); }
}

function speechLayout(H) {
  const half = H * 0.11, mid = H - half - 8, rise = H * 0.19, top = H * 0.12;
  return { half, mid, rise, top, gap: (mid - half - 30 - top) / VoiceEngine.STEPS };
}

// The top of the page: the introduction, the numbers to pick from and the figure.
function Speak({ title, description }) {
  const [digit, setDigit] = React.useState(7);
  const [status, setStatus] = React.useState('loading'); // loading, running, done, or what went wrong: offline, unsupported
  const [seconds, setSeconds] = React.useState(0);
  const [heard, setHeard] = React.useState(false); // browsers keep the first take silent until a click
  const [step, setStep] = React.useState(0);
  const [made, setMade] = React.useState(0); // how many steps there are to look at
  const [playing, setPlaying] = React.useState(false);
  const canvasRef = React.useRef(null);
  const stages = React.useRef([]);
  const taken = React.useRef(new Set());
  const audio = React.useRef({ ctx: null, node: null, raf: 0, head: null });
  const view = React.useRef({ step: 0 });
  view.current.step = step;

  const draw = () => canvasRef.current && drawSpeech(canvasRef.current, stages.current, view.current.step, audio.current.head);
  React.useEffect(draw, [step, made]);
  React.useEffect(() => {
    const ro = new ResizeObserver(draw);
    ro.observe(canvasRef.current);
    make(7, false);
    return () => { ro.disconnect(); stop(); };
  }, []);

  const stop = () => {
    const a = audio.current;
    cancelAnimationFrame(a.raf);
    if (a.node) { a.node.onended = null; a.node.stop(); a.node = null; }
    a.head = null;
    setPlaying(false);
  };

  const play = (s) => {
    stop();
    const a = audio.current, stage = stages.current[s];
    if (!stage || !a.ctx) return;
    // Static is far louder than speech, so bring every step to a similar level.
    let sum = 0, peak = 0;
    for (const v of stage.clip) { sum += v * v; peak = Math.max(peak, Math.abs(v)); }
    const gain = Math.min(0.9 / peak, (s === VoiceEngine.STEPS ? 0.2 : 0.09) / Math.sqrt(sum / stage.clip.length));
    const buffer = a.ctx.createBuffer(1, stage.clip.length, SAMPLE_RATE);
    buffer.copyToChannel(stage.clip.map(v => v * gain), 0);
    a.node = a.ctx.createBufferSource();
    a.node.buffer = buffer;
    a.node.connect(a.ctx.destination);
    const from = a.ctx.currentTime + 0.03;
    a.node.start(from);
    a.node.onended = () => { stop(); draw(); };
    setPlaying(true);
    const tick = () => {
      a.head = Math.max(0, Math.min(1, (a.ctx.currentTime - from) / buffer.duration));
      draw();
      a.raf = requestAnimationFrame(tick);
    };
    tick();
  };

  // Browsers only allow sound after a click, so this runs inside one.
  const unlock = () => {
    const a = audio.current;
    if (!a.ctx) a.ctx = new (window.AudioContext || window.webkitAudioContext)();
    a.ctx.resume();
    setHeard(true);
  };

  async function make(d, aloud) {
    stop();
    setDigit(d);
    stages.current = [];
    setMade(0);
    setStep(0);
    const seed = taken.current.has(d) ? Math.floor(Math.random() * 2 ** 31) : FIRST_TAKES[d];
    taken.current.add(d);
    try {
      await VoiceEngine.start();
      let began = 0;
      const finished = await VoiceEngine.say({
        digit: d, seed,
        onStep: (clip, s) => {
          if (s === 0) { began = performance.now(); setStatus('running'); }
          stages.current[s] = { clip, loud: loudness(clip) };
          setMade(s + 1);
          setStep(s);
        },
      });
      if (!finished) return;
      setSeconds((performance.now() - began) / 1000);
      setStatus('done');
      if (aloud) play(VoiceEngine.STEPS);
    } catch (e) {
      console.error(e);
      setStatus(e.download ? 'offline' : 'unsupported');
    }
  }

  const pickRow = (e) => {
    const r = canvasRef.current.getBoundingClientRect(), { top, gap } = speechLayout(r.height);
    const s = Math.round((e.clientY - r.top - top + gap * 0.3) / gap);
    if (s < 0 || s >= made || s > VoiceEngine.STEPS) return;
    unlock();
    setStep(s);
    play(s);
  };

  const word = NUMBER_WORDS[digit], failed = status === 'offline' || status === 'unsupported';
  const line = {
    loading: 'Downloading the model (2 MB)',
    running: `Turning noise into “${word}”`,
    done: `Made on your device in ${seconds.toFixed(1)} seconds.${heard ? '' : ' Press Play to hear it.'}`,
    offline: 'The model didn’t download. Reload the page to try again.',
    unsupported: 'This browser couldn’t run the model. A current version of Chrome, Safari, Firefox or Edge should.',
  }[status];

  const controls = (
    <div>
      <h2 className="text-xl font-bold tracking-[-0.01em]">Pick a number and the model says it</h2>
      <p className="mt-2 text-pretty leading-relaxed text-moss">
        This is the trained model, running on your device. It starts from static and cleans it up in {VoiceEngine.STEPS}&nbsp;steps.
      </p>
      <div className="mt-4 grid grid-cols-5 gap-1.5 sm:max-w-[32rem] sm:grid-cols-10" role="group" aria-label="Number to say">
        {NUMBER_WORDS.map((w, d) => (
          <button key={w} type="button" aria-label={`Say ${w}`} aria-pressed={d === digit} disabled={failed}
            onClick={() => { unlock(); make(d, true); }}
            className={`h-11 rounded text-lg font-semibold disabled:opacity-40 ${d === digit ? 'bg-ink text-white' : 'ring-1 ring-inset ring-ghost hover:bg-mist'}`}>{d}</button>
        ))}
      </div>
      <p className="mt-3 text-[15px] tabular-nums text-moss" role="status">{line}</p>
    </div>
  );

  return (
    <PageHeader title={title} description={description} aside={controls}>
      <div className={LAB_UI.dark + ' mt-8'}>
        <canvas ref={canvasRef} onClick={pickRow} className="block h-[400px] w-full cursor-pointer sm:h-[470px]" role="img"
          aria-label={`How loud the clip is at each step, from static at the top to the word ${word} at the bottom. The selected step is drawn larger below.`} />
      </div>
      <div className="mt-4 flex items-center gap-4">
        <button type="button" disabled={!made} onClick={() => { unlock(); playing ? (stop(), draw()) : play(step); }}
          className={LAB_UI.btn + ' w-20 shrink-0'}>{playing ? 'Stop' : 'Play'}</button>
        <input type="range" min="0" max={VoiceEngine.STEPS} value={step} disabled={made <= VoiceEngine.STEPS} className={LAB_UI.range + ' min-w-0 flex-1'}
          onChange={(e) => { stop(); setStep(Number(e.target.value)); }}
          aria-label="Step to hear" aria-valuetext={`Step ${step} of ${VoiceEngine.STEPS}`} />
        <span className="w-[6.5rem] shrink-0 text-right text-[15px] tabular-nums text-moss">Step {step} of {VoiceEngine.STEPS}</span>
      </div>
      <p className={LAB_UI.note + ' mt-6 !max-w-none'}>
        Each line shows how loud the clip is after one more step. Click one to hear it. The model has 2&nbsp;million parameters
        and learned from Google’s Speech Commands recordings. It isn’t always right: a separate classifier heard the
        correct number in 91 of 120 clips made this way, and eight and three are the hardest. The first take of each number is one
        the classifier was sure of. After that, every press starts from new noise.
      </p>
    </PageHeader>
  );
}
