/*
 * Home page. Edit FEATURED, REPOS, EARLY_REPOS and HOME_LABS below to change
 * what's shown. The pictures are real frames from the labs and projects and a
 * figure from the paper, all 1.83:1 except the figure. The home page's colors
 * are set in index.html; every other page takes them from components/theme.js.
 */

// The three on the first screen. `figure` is for a figure from a paper: shown
// whole on white instead of filling the frame.
const FEATURED = [
  {
    title: 'Edvantia', href: '/edvantia/', image: '/images/home/edvantia.webp',
    alt: 'Part of an Edvantia report on Amazon: a paragraph on the week’s news and links to five sources.',
    description: 'Sourced news reports on the assets you follow. Built by two; I wrote most of the backend.',
  },
  {
    title: 'QEC RL Comparison', href: '/qec-rl-comparison/', image: '/images/home/qec-paper.webp', figure: true,
    alt: 'A heatmap from the paper: DQN logical error rates when trained on one kind of noise and tested on another.',
    description: 'A paper on RL decoders for the surface code. Matching still wins, but barely on correlated noise.',
  },
  {
    title: 'AI Anti-Aircraft Turret', href: '/anti-aircraft/', image: '/images/home/turret.webp',
    alt: 'The turret aiming at a marked point on the curved path it predicts for the plane, its earlier shots strung out behind.',
    description: 'Fly the plane while the turret leads its shots. Switch on a trained model to predict your path.',
  },
];

const REPOS = [
  {
    title: 'BB Neural Decoder', href: 'https://github.com/sewardwi/bb-neural-decoder',
    description: 'A neural network decoder for bivariate bicycle codes, a family of high-rate quantum LDPC codes.',
  },
  {
    title: 'Wave Field Diffusion', href: 'https://github.com/sewardwi/wave-field-diffusion',
    description: 'A diffusion model built on wave field dynamics.',
  },
];

const EARLY_REPOS = [
  {
    title: 'Hardwired QEC Decoder', href: 'https://github.com/sewardwi/hardwired-qec-decoder',
    description:
      'A small neural decoder for the surface code, compiled into fixed FPGA logic with its weights built in. ' +
      'The goal is PyMatching-level accuracy in tens of nanoseconds.',
  },
  {
    title: 'Reweave', href: 'https://github.com/sewardwi/reweave',
    description:
      'Finds duplicated logic and architectural drift in AI-written code. It aims to fix them with ' +
      'pull requests that are checked against the tests.',
  },
  {
    title: 'Sightline', href: 'https://github.com/sewardwi/sightline-football',
    description:
      'Measures how much of a foul the referee could actually see, by tracing sight lines from the official’s ' +
      'eye to the contact and scoring how much other players block.',
  },
  {
    title: 'Launch Vehicle Flight Stack', href: 'https://github.com/sewardwi/simulated-launch-vehicle-flight-stack',
    description: 'An end-to-end flight software stack: launch simulator, flight state machine, telemetry protocol, and ground station.',
  },
];

// The first two are shown large and the rest in rows of three.
const HOME_LABS = [
  {
    title: 'Rocketry', href: '/rocketry/', image: '/images/home/rocketry.webp',
    alt: 'Starship standing on the Moon after landing, with Earth in the sky.',
    description: 'Artemis II around the Moon and Starship down to its surface, simulated from liftoff.',
  },
  {
    title: 'Quantum Computing', href: '/quantum/', image: '/images/home/quantum.webp',
    alt: 'A curved energy surface over two circuit parameters, with a marker near its top.',
    description: 'Qubits on the Bloch sphere, variational chemistry, and reshaping the arrow of time with feedback.',
  },
  {
    title: 'Diffusion Models', href: '/diffusion/', image: '/images/home/diffusion.webp',
    alt: 'A field of arrows pointing toward two bright clusters, with the paths of the particles that followed them.',
    description: 'How a model learns to turn noise back into data, one small step at a time.',
  },
  {
    title: 'Disc Golf Physics', href: '/disc-golf/', image: '/images/home/disc-golf.webp',
    alt: 'Nine disc flight paths leaving together and landing apart.',
    description: 'Why a disc turns and then fades, and how a few degrees at release ruin a straight throw.',
  },
  {
    title: 'Biefeld-Brown Effect', href: '/biefeld-brown/', image: '/images/home/biefeld-brown.webp',
    alt: 'Field lines and ion paths spreading from a charged wire above a grounded plate.',
    description: 'Thrust with no moving parts, from ions dragging the air along with them.',
  },
];

/* ---------- Langton's ant, walking over the name ---------- */

const ANT_STEPS = 6000;
const ANT_COLS = 140, ANT_ROWS = 62; // the grid; its squares grow with the page
const ANT_COLORS = { ink: '#111827', ghost: '#D1D5DB', ant: '#2563EB' }; // as in index.html
const DIR_X = [0, 1, 0, -1], DIR_Y = [-1, 0, 1, 0]; // up, right, down, left

// The name drawn as squares: 1 where a letter covers at least half the square.
function rasterizeName(cols, rows) {
  const c = document.createElement('canvas');
  c.width = cols;
  c.height = rows;
  const g = c.getContext('2d', { willReadFrequently: true });
  const lines = ['William', 'Seward'];
  const font = (px) => `800 ${px}px Archivo, sans-serif`;
  g.font = font(100);
  const widest = Math.max(...lines.map(l => { const m = g.measureText(l); return m.actualBoundingBoxLeft + m.actualBoundingBoxRight; }));
  const size = Math.min((cols / widest) * 100, rows / 1.6);
  g.font = font(size);
  const lead = Math.round(size * 0.86), ascent = g.measureText('d').actualBoundingBoxAscent;
  const base = Math.round((rows - lead - ascent) / 2 + ascent);
  // Line up the ink with the left edge, not the side bearing.
  lines.forEach((l, i) => g.fillText(l, g.measureText(l).actualBoundingBoxLeft, base + i * lead));
  const { data } = g.getImageData(0, 0, cols, rows);
  return Uint8Array.from({ length: cols * rows }, (_, i) => (data[i * 4 + 3] > 127 ? 1 : 0));
}

// The ant's world. Every step can be undone exactly, so any step count can be
// reached from any other by walking forward or backward.
function createAntWorld(name, cols, rows, start) {
  const grid = name.slice();
  const w = { grid, name, cols, rows, start, x: start.x, y: start.y, dir: 0, step: 0 };
  w.forward = () => {
    const i = w.y * cols + w.x;
    w.dir = (w.dir + (grid[i] ? 3 : 1)) % 4; // filled: turn left, empty: turn right
    grid[i] ^= 1;
    w.x = (w.x + DIR_X[w.dir] + cols) % cols;
    w.y = (w.y + DIR_Y[w.dir] + rows) % rows;
    w.step++;
    return i;
  };
  w.back = () => {
    w.x = (w.x - DIR_X[w.dir] + cols) % cols;
    w.y = (w.y - DIR_Y[w.dir] + rows) % rows;
    const i = w.y * cols + w.x;
    grid[i] ^= 1;
    w.dir = (w.dir + (grid[i] ? 1 : 3)) % 4;
    w.step--;
    return i;
  };
  return w;
}

function PlayIcon({ playing }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" className="h-4 w-4" aria-hidden="true">
      {playing
        ? <path d="M4 2.5h2.75v11H4zM9.25 2.5H12v11H9.25z" />
        : <path d="M4.5 2.3v11.4a.5.5 0 0 0 .77.42l8.6-5.7a.5.5 0 0 0 0-.84l-8.6-5.7a.5.5 0 0 0-.77.42z" />}
    </svg>
  );
}

function AntName() {
  const [playing, setPlaying] = React.useState(false);
  const canvasRef = React.useRef(null);
  const markerRef = React.useRef(null);
  const sliderRef = React.useRef(null);
  const countRef = React.useRef(null);
  const sim = React.useRef(null); // imperative handle used by the controls below

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let world = null, cell = 4, scale = 1, raf = 0, last = 0, carry = 0, dir = 1, visible = true, on = false, startAt = null, timer = 0;

    const paint = (i) => {
      const filled = world.grid[i], letter = world.name[i];
      const px = (i % world.cols) * cell, py = Math.floor(i / world.cols) * cell;
      if (!filled && !letter) { ctx.clearRect(px, py, cell, cell); return; }
      ctx.fillStyle = filled ? (letter ? ANT_COLORS.ink : ANT_COLORS.ant) : ANT_COLORS.ghost;
      ctx.fillRect(px, py, cell, cell);
    };
    const sync = () => {
      const u = cell * scale;
      markerRef.current.style.transform = `translate(${(world.x + 0.5) * u}px, ${(world.y + 0.5) * u}px) translate(-50%, -50%)`;
      const steps = `${world.step.toLocaleString('en-US')} ${world.step === 1 ? 'step' : 'steps'}`;
      sliderRef.current.value = world.step;
      sliderRef.current.style.setProperty('--done', `${(world.step / ANT_STEPS) * 100}%`);
      sliderRef.current.setAttribute('aria-valuetext', steps);
      countRef.current.textContent = steps;
    };
    const goTo = (n) => {
      while (world.step < n) paint(world.forward());
      while (world.step > n) paint(world.back());
      sync();
    };

    // The grid is always the same size, so a resize only changes how big its
    // squares are and the walk carries on from where it was.
    const build = (keepStep) => {
      const width = canvas.offsetWidth;
      if (!width) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      cell = Math.max(1, Math.round((width * dpr) / ANT_COLS)); // whole pixels, so edges stay crisp
      const cols = ANT_COLS, rows = ANT_ROWS;
      canvas.width = cols * cell;
      canvas.height = rows * cell;
      scale = width / canvas.width;
      const start = startAt
        ? { x: Math.min(cols - 1, Math.floor(startAt.x * cols)), y: Math.min(rows - 1, Math.floor(startAt.y * rows)) }
        : { x: Math.floor(cols * 0.5), y: Math.floor(rows * 0.5) };
      const name = rasterizeName(cols, rows);
      world = createAntWorld(name, cols, rows, start);
      for (let i = 0; i < name.length; i++) if (name[i]) paint(i);
      goTo(keepStep);
    };

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // Slow enough at first to see single steps, then faster. Quicker going back.
      const rate = dir > 0 ? 40 + Math.min(360, world.step * 0.4) : 900;
      carry += rate * dt;
      const n = Math.floor(carry);
      carry -= n;
      goTo(Math.max(0, Math.min(ANT_STEPS, world.step + dir * n)));
      if (dir < 0 && world.step <= 0) { api.pause(); return; } // the name is whole again: stop
      if (world.step >= ANT_STEPS) dir = -1;
      raf = requestAnimationFrame(frame);
    };
    const run = () => {
      cancelAnimationFrame(raf);
      if (on && visible && world) { last = performance.now(); raf = requestAnimationFrame(frame); }
    };
    const api = {
      play: () => {
        if (!world) return;
        clearTimeout(timer);
        if (world.step <= 0) dir = 1;
        else if (world.step >= ANT_STEPS) dir = -1;
        on = true;
        setPlaying(true);
        run();
      },
      pause: () => { on = false; setPlaying(false); clearTimeout(timer); cancelAnimationFrame(raf); },
      seek: (n) => { if (!world) return; api.pause(); dir = n >= world.step ? 1 : -1; goTo(n); },
      drop: (e) => {
        if (!world) return;
        const r = canvas.getBoundingClientRect();
        startAt = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
        dir = 1;
        build(0);
        api.play();
      },
    };
    sim.current = api;

    let gone = false;
    const ro = new ResizeObserver(() => world && build(world.step));
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); });
    // The letters are drawn from the web font, so wait for it (a fallback is fine if it never comes).
    document.fonts.load('800 100px Archivo', 'William Seward').catch(() => {}).then(() => {
      if (gone) return;
      build(0);
      ro.observe(canvas);
      io.observe(canvas);
      if (!REDUCED_MOTION) timer = setTimeout(api.play, 1200); // let the name be read first
    });
    return () => { gone = true; clearTimeout(timer); cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, []);

  return (
    <div>
      <div className="relative" style={{ aspectRatio: `${ANT_COLS} / ${ANT_ROWS}` }}>
        <canvas ref={canvasRef} onClick={(e) => sim.current.drop(e)} aria-hidden="true"
          className="block h-full w-full cursor-crosshair" />
        <span ref={markerRef} aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 h-3 w-3 rounded-full border-[3px] border-ink bg-white" />
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button type="button" onClick={() => (playing ? sim.current.pause() : sim.current.play())}
          aria-label={playing ? 'Pause the ant' : 'Play the ant'}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded border border-ghost hover:bg-mist">
          <PlayIcon playing={playing} />
        </button>
        <input ref={sliderRef} type="range" min="0" max={ANT_STEPS} defaultValue="0" aria-label="Steps the ant has taken"
          onInput={(e) => sim.current.seek(Number(e.target.value))} className="ant-range min-w-0 flex-1" />
        <span ref={countRef} className="w-[5.5rem] shrink-0 text-right text-[15px] tabular-nums text-moss">0 steps</span>
      </div>
      <p className="mt-3 text-pretty text-[15px] leading-normal text-moss">
        Langton’s ant turns left on a filled square and right on an empty one, and flips each square as it leaves.
        Pick any square to start it there.
      </p>
    </div>
  );
}

/* ---------- pieces ---------- */

const BUTTON = 'inline-flex items-center rounded bg-ink px-5 py-2.5 font-semibold text-white hover:bg-black';
const HEADING = 'text-balance text-3xl font-bold tracking-[-0.02em]';

// A real frame with its title and a sentence or two under it.
function Work({ item, large, lazy }) {
  return (
    <a href={item.href} className="group block">
      <img src={item.image} alt={item.alt} loading={lazy ? 'lazy' : undefined}
        className={`aspect-[1.83] w-full rounded-[10px] ${item.figure ? 'border border-ghost bg-white object-contain p-2' : 'object-cover'}`} />
      <h3 className={`mt-4 font-semibold decoration-2 underline-offset-4 group-hover:underline ${large ? 'text-xl' : 'text-lg'}`}>{item.title}</h3>
      <p className="mt-1 max-w-[34rem] text-pretty leading-normal text-moss">{item.description}</p>
    </a>
  );
}

function RepoList({ title, repos }) {
  return (
    <div>
      {title && <h3 className="mb-3 text-lg font-semibold">{title}</h3>}
      <ul className="border-t border-[#E5E7EB]">
        {repos.map(r => (
          <li key={r.href} className="grid gap-x-8 gap-y-1 border-b border-[#E5E7EB] py-4 sm:grid-cols-[15rem_1fr]">
            <a href={r.href} {...OUTSIDE} className={TEXT_LINK + ' justify-self-start self-start'}>{r.title}</a>
            <p className="text-pretty leading-normal text-moss">{r.description}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- page ---------- */

// Everything above the nav bar: at least one screen tall less the bar.
function Hero() {
  return (
    <header className="hero-screen mx-auto flex max-w-6xl flex-col justify-center px-4 pb-10 pt-12 sm:px-6">
      <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,32.5rem)_minmax(0,35rem)] lg:justify-between">
        <div>
          <h1 className="text-balance text-[2.1rem] font-bold leading-[1.1] tracking-[-0.02em] [word-spacing:0.04em] sm:text-[2.75rem]">
            I’m William, a&nbsp;software engineer in&nbsp;quantum computing
          </h1>
          <p className="mt-5 max-w-[34rem] text-pretty text-lg leading-relaxed text-moss">
            I’m interning at Keysight and finishing an M.S. in computer science at Northeastern.
            Most of what I build sits where software meets physics.
          </p>
          <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <a href="#projects" className={BUTTON}>See projects</a>
            <a href={SITE.about} className={TEXT_LINK}>About me</a>
          </p>
        </div>
        <div className="ant-name w-full max-w-[35rem]"><AntName /></div>
      </div>

      <section id="projects" className="mt-12 grid scroll-mt-6 gap-x-8 gap-y-10 md:grid-cols-3">
        <h2 className="sr-only">Projects</h2>
        {FEATURED.map(item => <Work key={item.href} item={item} />)}
      </section>
    </header>
  );
}

// Everything below it.
function HomePage() {
  // The browser looks for /#labs before this page has drawn it, so links from
  // other pages need a second try once the layout has settled.
  React.useEffect(() => {
    const target = window.location.hash && document.getElementById(window.location.hash.slice(1));
    if (target) document.fonts.ready.then(() => setTimeout(() => target.scrollIntoView({ behavior: 'instant' }), 100));
  }, []);

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6">
      <section className="grid gap-x-8 gap-y-8 pt-20 sm:pt-24 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 className={HEADING}>More projects</h2>
          <p className="mt-3 text-lg leading-relaxed text-moss">The code for these is on GitHub.</p>
        </div>
        <div className="grid gap-12 lg:col-span-8">
          <RepoList repos={REPOS} />
          <RepoList title="Early stage" repos={EARLY_REPOS} />
        </div>
      </section>

      <section id="labs" className="scroll-mt-14 pt-24 sm:pt-32">
        <h2 className={HEADING}>Labs</h2>
        <p className="mt-3 max-w-[34rem] text-pretty text-lg leading-relaxed text-moss">
          Simulations of things I wanted to understand. They all run in your browser.
        </p>
        <div className="mt-10 grid gap-x-8 gap-y-12 md:grid-cols-6">
          {HOME_LABS.map((lab, i) => (
            <div key={lab.href} className={i < 2 ? 'md:col-span-3' : 'md:col-span-2'}><Work item={lab} large={i < 2} lazy /></div>
          ))}
        </div>
      </section>

      <section className="grid gap-x-8 gap-y-6 pb-24 pt-24 sm:pb-32 sm:pt-32 lg:grid-cols-12">
        <h2 className={HEADING + ' lg:col-span-4'}>Background</h2>
        <div className="lg:col-span-8">
          <p className="max-w-[38rem] text-pretty text-lg leading-relaxed">
            Before Keysight, I wrote software at Simply Business, Silicon Labs, and the Baltimore Orioles. My B.S. is in
            computer science, with a concentration in AI and minors in math and physics.
          </p>
          <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <a href={SITE.about} className={BUTTON}>About me</a>
            <a href={SITE.linkedin} {...OUTSIDE} className={TEXT_LINK}>LinkedIn</a>
            <a href={SITE.github} {...OUTSIDE} className={TEXT_LINK}>GitHub</a>
          </p>
        </div>
      </section>
    </main>
  );
}

// The hero and the rest of the page mount on either side of the nav bar (see
// index.html), so the bar starts at the bottom of the first screen and docks
// at the top once you scroll to it.
ReactDOM.createRoot(document.getElementById('hero')).render(<Hero />);
ReactDOM.createRoot(document.getElementById('root')).render(<HomePage />);
