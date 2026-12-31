/*
 * Home page. Edit PLAYABLE, PAPER, EDVANTIA, REPOS, EARLY_REPOS and
 * HOME_LABS below to change what's shown.
 * The pictures are real frames from the labs and projects and a figure from
 * the paper, in /images/home/. Colors and type are set in components/theme.js.
 */

const PLAYABLE = {
  title: 'AI Anti-Aircraft Turret',
  href: '/anti-aircraft/',
  image: 'turret', alt: 'The turret aiming at a marked point ahead of the plane, its earlier shots strung out in a curve.',
  description:
    'You fly the plane, and the turret has to lead its shots to hit you. A model trained on flight paths ' +
    'predicts where you’ll be, and a CNN can track you from the rendered pixels alone.',
};

const PAPER = {
  title: 'QEC RL Comparison',
  href: '/qec-rl-comparison/',
  image: 'qec-paper', alt: 'Heatmaps from the paper: DQN and PPO logical error rates when trained on one kind of noise and tested on another.',
  description:
    'A paper on decoding the surface code with reinforcement learning. Standard matching beats the DQN and PPO agents ' +
    'by one to two orders of magnitude on depolarizing noise, but the gap all but closes when the noise is correlated.',
};

const EDVANTIA = {
  title: 'Edvantia',
  href: '/edvantia/',
  image: 'edvantia', alt: 'An Edvantia report on Amazon: its price, a paragraph on the week’s news, and links to five sources.',
  description:
    'Pick the stocks, sectors, commodities and currencies you follow, and it writes a short report on the latest ' +
    'news about each, with sources. I built it with one other developer and wrote most of the backend.',
};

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

// Shown in rows of two, alternating wide–narrow and narrow–wide. With an odd
// number, the last one gets a row to itself.
const HOME_LABS = [
  {
    title: 'Rocketry', href: '/rocketry/', image: 'rocketry',
    alt: 'Starship standing on the Moon after landing, with Earth in the sky.',
    description: 'Artemis II around the Moon and Starship down to its surface, simulated from liftoff.',
  },
  {
    title: 'Quantum Computing', href: '/quantum/', image: 'quantum',
    alt: 'A curved energy surface over two circuit parameters, with a marker near its top.',
    description: 'Qubits on the Bloch sphere, variational chemistry, and reshaping the arrow of time with feedback.',
  },
  {
    title: 'Diffusion Models', href: '/diffusion/', image: 'diffusion',
    alt: 'A field of arrows pointing toward three bright clusters.',
    description: 'How a model learns to turn noise back into data, one small step at a time.',
  },
  {
    title: 'Disc Golf Physics', href: '/disc-golf/', image: 'disc-golf',
    alt: 'Nine disc flight paths leaving together and landing apart.',
    description: 'Why a disc turns and then fades, and how a few degrees at release ruin a straight throw.',
  },
  {
    title: 'Biefeld-Brown Effect', href: '/biefeld-brown/', image: 'biefeld-brown',
    alt: 'Field lines and ion paths spreading from a charged wire above a grounded plate.',
    description: 'Thrust with no moving parts, from ions dragging the air along with them.',
  },
];

/* ---------- hero: Langton's ant, walking over the name ---------- */

const ANT_STEPS = 12000;
const ANT_COLORS = { ink: '#0B3B2A', ghost: '#9DBF98', ant: '#F0431E' };
const DIR_X = [0, 1, 0, -1], DIR_Y = [-1, 0, 1, 0]; // up, right, down, left

// The name drawn as cells: 1 where a letter covers at least half the cell.
function rasterizeName(cols, rows, left, width) {
  const c = document.createElement('canvas');
  c.width = cols;
  c.height = rows;
  const g = c.getContext('2d', { willReadFrequently: true });
  const lines = ['William', 'Seward'];
  const font = (px) => `800 expanded ${px}px Archivo, sans-serif`;
  g.font = font(100);
  const widest = Math.max(...lines.map(l => g.measureText(l).width));
  // As large as fits the width, or the height (two lines take about 1.62em).
  const size = Math.min((width / widest) * 100, (rows * 0.9) / 1.62);
  g.font = font(size);
  const top = (rows - size * 1.55) / 2;
  lines.forEach((l, i) => {
    const inset = g.measureText(l).actualBoundingBoxLeft; // line up the ink, not the side bearing
    g.fillText(l, left + inset, top + size * (0.74 + i * 0.8));
  });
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

function Hero() {
  const [playing, setPlaying] = React.useState(false);
  const contentRef = React.useRef(null);
  const canvasRef = React.useRef(null);
  const measureRef = React.useRef(null); // the page column: the name lines up with it
  const markerRef = React.useRef(null);
  const sliderRef = React.useRef(null);
  const countRef = React.useRef(null);
  const sim = React.useRef(null);        // imperative handle used by the controls below

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let world = null, cell = 5, dpr = 1, raf = 0, last = 0, carry = 0, dir = 1, visible = true, on = false, startAt = null, timer = 0;

    const paint = (i) => {
      const filled = world.grid[i], letter = world.name[i];
      const px = (i % world.cols) * cell, py = Math.floor(i / world.cols) * cell;
      if (!filled && !letter) { ctx.clearRect(px, py, cell, cell); return; }
      ctx.fillStyle = filled ? (letter ? ANT_COLORS.ink : ANT_COLORS.ant) : ANT_COLORS.ghost;
      ctx.fillRect(px, py, cell, cell);
    };
    const sync = () => {
      const u = cell / dpr;
      markerRef.current.style.transform = `translate(${(world.x + 0.5) * u}px, ${(world.y + 0.5) * u}px) translate(-50%, -50%)`;
      sliderRef.current.value = world.step;
      countRef.current.textContent = world.step.toLocaleString('en-US');
    };
    const goTo = (n) => {
      while (world.step < n) paint(world.forward());
      while (world.step > n) paint(world.back());
      sync();
    };

    const build = (keepStep) => {
      const box = canvas.getBoundingClientRect();
      const width = canvas.offsetWidth, height = canvas.offsetHeight;
      if (!width || !height) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cell = Math.round(Math.max(3, Math.min(6, width / 230)) * dpr); // whole device pixels, so edges stay crisp
      const cols = Math.ceil((width * dpr) / cell), rows = Math.floor((height * dpr) / cell);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      const col = measureRef.current.getBoundingClientRect();
      const toCells = (px) => (px * dpr) / cell;
      const name = rasterizeName(cols, rows, Math.round(toCells(col.left - box.left)), toCells(col.width));
      const start = startAt
        ? { x: Math.min(cols - 1, Math.floor(startAt.x * cols)), y: Math.min(rows - 1, Math.floor(startAt.y * rows)) }
        : { x: Math.floor(toCells(col.left - box.left + col.width * 0.5)), y: Math.floor(rows * 0.5) };
      world = createAntWorld(name, cols, rows, start);
      for (let i = 0; i < name.length; i++) if (name[i]) paint(i);
      goTo(keepStep);
    };

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // Slow enough at first to see single steps, then faster. Quicker going back.
      const rate = dir > 0 ? 40 + Math.min(560, world.step * 0.55) : 1100;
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
        clearTimeout(timer);
        if (world.step <= 0) dir = 1;
        else if (world.step >= ANT_STEPS) dir = -1;
        on = true;
        setPlaying(true);
        run();
      },
      pause: () => { on = false; setPlaying(false); clearTimeout(timer); cancelAnimationFrame(raf); },
      seek: (n) => { api.pause(); dir = n >= world.step ? 1 : -1; goTo(n); },
      drop: (e) => {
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
    document.fonts.load('800 expanded 100px Archivo', 'William Seward').catch(() => {}).then(() => {
      if (gone) return;
      build(0);
      ro.observe(canvas);
      io.observe(canvas);
      if (!REDUCED_MOTION) timer = setTimeout(api.play, 1200); // let the name be read first
    });
    return () => { gone = true; clearTimeout(timer); cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, []);

  // On scroll the hero fades and drifts at half speed, so the page slides over it.
  React.useEffect(() => {
    const el = contentRef.current;
    if (REDUCED_MOTION) return undefined;
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = Math.max(0, window.scrollY);
      const p = Math.min(1, y / (el.offsetHeight * 0.75));
      el.style.opacity = String(1 - p * p * (3 - 2 * p));
      el.style.transform = y > 0 ? `translate3d(0, ${(y * 0.5).toFixed(1)}px, 0)` : '';
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, []);

  return (
    // One screen tall less the nav bar, which comes right after it (see index.html).
    <section className="hero-screen flex flex-col overflow-hidden bg-pad">
      <div ref={contentRef} className="flex flex-1 flex-col">
        <h1 className="sr-only">William Seward</h1>
        <div className="relative min-h-[300px] flex-1">
          <div className="mx-auto h-0 max-w-6xl px-4 sm:px-6"><div ref={measureRef} /></div>
          <canvas ref={canvasRef} onClick={(e) => sim.current.drop(e)} aria-hidden="true"
            className="absolute inset-0 h-full w-full cursor-crosshair" />
          <span ref={markerRef} aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 h-3.5 w-3.5 rounded-full border-[3px] border-ink bg-white" />
        </div>

        <div className="mx-auto grid w-full max-w-6xl items-end gap-x-12 gap-y-5 px-4 pb-7 sm:px-6 md:grid-cols-[1fr_24rem]">
          <p className="max-w-[34rem] text-pretty text-[15px] leading-relaxed">
            Langton's Ant walks along my name. Pick any spot to start it somewhere else.
          </p>
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => (playing ? sim.current.pause() : sim.current.play())}
              className="w-[4.75rem] shrink-0 rounded bg-ink py-2 text-sm font-semibold text-white hover:bg-black">
              {playing ? 'Pause' : 'Play'}
            </button>
            <label className="min-w-0 flex-1 text-sm">
              <span className="flex justify-between tabular-nums">
                <span>Steps</span><span ref={countRef}>0</span>
              </span>
              <input ref={sliderRef} type="range" min="0" max={ANT_STEPS} defaultValue="0"
                onInput={(e) => sim.current.seek(Number(e.target.value))}
                className="mt-1 block w-full cursor-pointer accent-ink" />
            </label>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- projects and labs ---------- */

// Neighbors in a row share this height, which keeps wide frames at the 1.83:1
// (and narrow ones at the 1.28:1) their images are cropped to.
const FRAME_HEIGHT = 'md:h-[clamp(222px,27vw,345px)]';

// A real frame with its title and one or two sentences under it. `sheet` is for
// a figure from a paper: shown whole, like a page lying on the pad. `alone` is
// for an item with a row to itself: a wide frame with the text beside it.
function Work({ item, wide, sheet, alone }) {
  const src = `/images/home/${item.image}.webp`;
  const span = wide ? 'md:col-span-7' : 'md:col-span-5';
  return (
    <a href={item.href} className={`group ${alone ? 'grid gap-x-8 md:col-span-12 md:grid-cols-12' : `block ${span}`}`}>
      {sheet ? (
        <div className={`flex items-center rounded bg-pad p-4 ${FRAME_HEIGHT}`}>
          <img src={src} alt={item.alt} loading="lazy" className="w-full bg-white" />
        </div>
      ) : (
        <img src={src} alt={item.alt} loading="lazy"
          className={`w-full rounded object-cover ${wide ? 'aspect-[1.83]' : 'aspect-[1.28]'} md:aspect-auto ${FRAME_HEIGHT} ${alone ? span : ''}`} />
      )}
      <div className={`mt-4 ${alone ? 'md:col-span-5 md:mt-0' : ''}`}>
        <h3 className="wide text-xl font-semibold decoration-2 underline-offset-4 group-hover:underline">{item.title}</h3>
        <p className="mt-1.5 max-w-[34rem] text-pretty leading-relaxed text-moss">{item.description}</p>
      </div>
    </a>
  );
}

function RepoList({ title, repos }) {
  return (
    <div className="grid gap-x-8 gap-y-6 md:grid-cols-12">
      <h3 className="wide font-semibold md:col-span-3">{title}</h3>
      <ul className="grid gap-x-8 gap-y-8 sm:grid-cols-2 md:col-span-9">
        {repos.map(r => (
          <li key={r.href}>
            <a href={r.href} {...OUTSIDE} className={TEXT_LINK}>{r.title}</a>
            <p className="mt-1.5 text-pretty leading-relaxed text-moss">{r.description}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Everything below the nav bar.
function HomePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <section id="projects" className="scroll-mt-14 pt-20 sm:pt-28">
        <SectionTitle>Projects</SectionTitle>
        <div className="mt-10 grid gap-x-8 gap-y-14 md:grid-cols-12">
          <Work item={PLAYABLE} wide />
          <Work item={PAPER} sheet />
          <Work item={EDVANTIA} wide alone />
        </div>
        <div className="mt-20 grid gap-14">
          <RepoList title="On GitHub" repos={REPOS} />
          <RepoList title="Early stage" repos={EARLY_REPOS} />
        </div>
      </section>

      <section id="labs" className="scroll-mt-14 pb-28 pt-28 sm:pt-36">
        <SectionTitle>Labs</SectionTitle>
        <p className="mt-4 max-w-[34rem] text-pretty text-lg leading-relaxed text-moss">
          Simulations of things I wanted to understand. They all run in your browser.
        </p>
        <div className="mt-10 grid gap-x-8 gap-y-14 md:grid-cols-12">
          {HOME_LABS.map((lab, i) => {
            const alone = i % 2 === 0 && i === HOME_LABS.length - 1;
            return <Work key={lab.href} item={lab} alone={alone} wide={alone || i % 4 === 0 || i % 4 === 3} />;
          })}
        </div>
      </section>
    </div>
  );
}

// The hero and the rest of the page mount on either side of the nav bar (see
// index.html), so the bar starts at the bottom of the first screen and docks
// at the top once you scroll to it.
ReactDOM.createRoot(document.getElementById('hero')).render(<Hero />);
ReactDOM.createRoot(document.getElementById('root')).render(<HomePage />);
