/*
 * Home page. Edit HOME_PROJECTS / HOME_LABS below to change what's shown.
 * Uses building blocks from components/ui.js.
 */

const HOME_PROJECTS = [
  {
    title: 'AI Anti-Aircraft Turret',
    href: '/anti-aircraft/',
    category: 'Machine learning',
    description:
      'A browser flight game where an ML-driven turret has to lead its shots. A learned trajectory ' +
      'predictor forecasts your path, and a CNN can track the plane straight from the rendered pixels.',
    tags: ['PyTorch', 'ONNX Runtime Web', 'Computer vision', 'Canvas'],
    cta: 'Play the demo',
    featured: true,
  },
  {
    title: 'QEC RL Comparison',
    href: '/qec-rl-comparison/',
    category: 'Quantum × RL',
    description: 'Reinforcement learning approaches to quantum error correction, comparing agent architectures and decoding strategies.',
    tags: ['Reinforcement learning', 'Error correction', 'Paper'],
    cta: 'Read the paper',
  },
  {
    title: 'BB Neural Decoder',
    href: 'https://github.com/sewardwi/bb-neural-decoder',
    category: 'Quantum',
    description: 'A neural network decoder for bivariate bicycle codes, a family of high-rate quantum LDPC codes.',
    tags: ['qLDPC codes', 'Neural decoding'],
  },
  {
    title: 'Wave Field Diffusion',
    href: 'https://github.com/sewardwi/wave-field-diffusion',
    category: 'Generative AI',
    description: 'A diffusion model built on wave field dynamics.',
    tags: ['Diffusion models', 'Generative AI'],
  },
  {
    title: 'Hardwired QEC Decoder',
    href: 'https://github.com/sewardwi/hardwired-qec-decoder',
    category: 'Quantum × hardware',
    description:
      'A small neural-network decoder for the surface code, compiled into fixed-function FPGA logic ' +
      'with its weights built in. The goal: PyMatching-level accuracy in tens of nanoseconds.',
    tags: ['Surface code', 'FPGA', 'Quantization'],
    status: 'Early stage',
  },
  {
    title: 'Reweave',
    href: 'https://github.com/sewardwi/reweave',
    category: 'Developer tools',
    description:
      'A codebase-health platform for the AI era. It detects semantically duplicated logic and ' +
      'architectural drift in AI-written code, and aims to fix them with test-verified consolidation PRs.',
    tags: ['Static analysis', 'tree-sitter', 'LLMs'],
    status: 'Early stage',
  },
  {
    title: 'Sightline',
    href: 'https://github.com/sewardwi/sightline-football',
    category: 'Sports analytics',
    description:
      "Measures how much of a foul a referee could actually see, tracing sight lines from the official's " +
      'eye to the contact zone and scoring how much other players block, frame by frame.',
    tags: ['Football', 'Tracking data', 'Ray casting'],
    status: 'Early stage',
  },
  {
    title: 'Simulated Launch Vehicle Flight Stack',
    href: 'https://github.com/sewardwi/simulated-launch-vehicle-flight-stack',
    category: 'Aerospace',
    description: 'An end-to-end flight software stack: launch simulator, flight state machine, telemetry protocol, and ground station.',
    tags: ['Flight software', 'State machines', 'Telemetry'],
    status: 'Early stage',
  },
  // Deployments (hidden for now):
  // { title: 'Edvantia', href: 'https://www.edvantia.io/', category: 'Deployment',
  //   description: 'Financial asset analysis powered by a RAG agent.', tags: ['RAG', 'LLM agents'] },
];

const HOME_LABS = [
  {
    title: 'Quantum Computing', href: '/quantum/', accent: 'indigo', art: BlochArt, meta: '3 collections',
    description: 'Qubits on the Bloch sphere, variational quantum chemistry, and reshaping the arrow of time with feedback.',
  },
  {
    title: 'Rocketry', href: '/rocketry/', accent: 'orange', art: OrbitArt, meta: '2 mission sims',
    description: 'Full-mission simulations of Artemis II and a Starship lunar landing, from liftoff to the Moon.',
  },
  {
    title: 'Diffusion Models', href: '/diffusion/', accent: 'fuchsia', art: DiffusionArt, meta: '3 visualizations',
    description: 'How generative models learn to reverse a gradual noising process, with score fields and noise schedules.',
  },
  {
    title: 'Disc Golf Physics', href: '/disc-golf/', accent: 'sky', art: DiscArt, meta: '3 visualizations',
    description: 'The aerodynamics and flight mechanics of a spinning disc, from turn and fade to the perfect straight throw.',
  },
  {
    title: 'Biefeld-Brown Effect', href: '/biefeld-brown/', accent: 'amber', art: FieldArt, meta: '3 visualizations',
    description: 'Thrust with no moving parts: corona discharge, ionic wind, and the electric field of an asymmetric capacitor.',
  },
  {
    title: "Langton's Ant", href: '/langtons-ant/', accent: 'emerald', art: AntArt, meta: 'Cellular automaton',
    description: 'Two simple rules (turn right on white, left on black) and an ant that builds surprisingly complex structure.',
  },
];

const FOCUS_AREAS = [
  { title: 'Quantum computing', dot: 'bg-indigo-500', text: 'Error-correcting codes, variational algorithms, and open quantum systems.' },
  { title: 'Machine learning', dot: 'bg-fuchsia-500', text: 'Diffusion models, reinforcement learning, and learned perception.' },
  { title: 'Aerospace', dot: 'bg-orange-500', text: 'Launch simulation, flight software, and orbital mechanics.' },
];

const smoothstep = (e0, e1, x) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/* ---------- hero background: a live ripple tank ---------- */

// Two drifting point sources interfere on a dot lattice; the cursor adds a third.
// Optional getHole() returns the on-screen box of content to keep clear plus a
// 0–1 strength; the field leaves a soft oval gap around that box.
function WaveField({ getHole }) {
  const ref = React.useRef(null);
  const getHoleRef = React.useRef(getHole);
  getHoleRef.current = getHole;

  React.useEffect(() => {
    const canvas = ref.current;
    const host = canvas.parentElement;
    const ctx = canvas.getContext('2d');
    const GAP = 16, K = 0.06, OMEGA = 2.2, TAU = Math.PI * 2;
    const start = performance.now();
    const pointer = { x: 0, y: 0, s: 0, target: 0 };
    let w = 0, h = 0, raf = 0, running = false;

    function draw(t) {
      ctx.clearRect(0, 0, w, h);
      const sources = [
        { x: w * (0.14 + 0.04 * Math.sin(t * 0.21)), y: h * (0.32 + 0.1 * Math.cos(t * 0.17)), a: 1 },
        { x: w * (0.86 + 0.04 * Math.cos(t * 0.13)), y: h * (0.7 + 0.08 * Math.sin(t * 0.19)), a: 1 },
      ];
      if (pointer.s > 0.01) sources.push({ x: pointer.x, y: pointer.y, a: 1.6 * pointer.s });

      // Clear zone: a pill hugging the content box (plus a margin), with a soft
      // edge. It fills back in as the content fades out on scroll.
      let hole = null;
      const box = getHoleRef.current ? getHoleRef.current() : null;
      if (box && box.strength > 0.01 && box.width > 0) {
        const cr = canvas.getBoundingClientRect();
        const hx = box.width / 2 + 28, hy = box.height / 2 + 28;
        hole = {
          cx: box.left - cr.left + box.width / 2,
          cy: box.top - cr.top + box.height / 2,
          hx, hy, r: Math.min(hx, hy),
          s: box.strength,
        };
      }

      for (let y = GAP / 2; y < h; y += GAP) {
        const fadeY = smoothstep(0, 0.14, y / h) * smoothstep(0, 0.14, 1 - y / h);
        for (let x = GAP / 2; x < w; x += GAP) {
          let m = fadeY;
          if (hole) {
            // Signed distance to the pill: negative inside, 0 on its edge.
            const qx = Math.abs(x - hole.cx) - (hole.hx - hole.r);
            const qy = Math.abs(y - hole.cy) - (hole.hy - hole.r);
            const ox = Math.max(qx, 0), oy = Math.max(qy, 0);
            const d = Math.sqrt(ox * ox + oy * oy) + Math.min(Math.max(qx, qy), 0) - hole.r;
            m *= 1 - hole.s * (1 - smoothstep(0, 56, d));
          }
          // The cursor still reveals the field locally, even inside the oval.
          if (pointer.s > 0.01) {
            const dx = x - pointer.x, dy = y - pointer.y;
            m = Math.max(m, pointer.s * 0.5 * Math.exp(-(dx * dx + dy * dy) / 45000));
          }
          if (m < 0.02) continue;

          // Superpose the sources, normalised by the local amplitude so crests
          // reach full contrast everywhere (not just near a source).
          let v = 0, amp = 0;
          for (const s of sources) {
            const dx = x - s.x, dy = y - s.y;
            const r = Math.sqrt(dx * dx + dy * dy);
            const a = s.a / (1 + r * 0.004);
            v += a * Math.sin(r * K - t * OMEGA);
            amp += a;
          }
          const n = v / amp;            // −1 … 1
          const c = ((n + 1) / 2) ** 3; // sharpen the crests
          // zinc-300 at troughs → indigo-500 at crests
          const R = Math.round(212 - 113 * c), G = Math.round(212 - 110 * c), B = Math.round(216 + 25 * c);
          ctx.fillStyle = `rgba(${R},${G},${B},${((0.1 + 0.85 * c) * m).toFixed(3)})`;
          ctx.beginPath();
          // Dots ride the wave: displaced by its height, sized by its crest.
          ctx.arc(x, y - n * 3.5 * m, 0.7 + 1.9 * c, 0, TAU);
          ctx.fill();
        }
      }
    }

    function frame(now) {
      pointer.s += (pointer.target - pointer.s) * 0.05;
      draw((now - start) / 1000);
      raf = requestAnimationFrame(frame);
    }
    const play = () => {
      if (running || REDUCED_MOTION) return;
      running = true;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => { running = false; cancelAnimationFrame(raf); };

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!running) draw(4);
      // With reduced motion there is only this static frame: redraw it once the
      // web font has loaded, since the name's width (and so the oval) changes.
      if (REDUCED_MOTION && document.fonts) document.fonts.ready.then(() => { if (!running) draw(4); });
    }

    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.target = 1;
    };
    const onLeave = () => { pointer.target = 0; };

    const ro = new ResizeObserver(resize);
    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? play() : stop()));
    ro.observe(canvas);
    io.observe(canvas);
    if (!REDUCED_MOTION) {
      host.addEventListener('pointermove', onMove);
      host.addEventListener('pointerleave', onLeave);
    }
    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return <canvas ref={ref} className="absolute inset-0 h-full w-full" aria-hidden="true" />;
}

function Hero() {
  const delay = (ms) => ({ animationDelay: `${ms}ms` });
  const contentRef = React.useRef(null);
  const blockRef = React.useRef(null); // the name + buttons: the field keeps an oval clear around it
  const fadeRef = React.useRef(1);     // current opacity of the hero content (1 → 0 on scroll)

  const getHole = React.useCallback(() => {
    const el = blockRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height, strength: fadeRef.current };
  }, []);

  // As the page scrolls, the name and buttons fade out and drift up at half
  // speed, so the focus areas (and everything below) slide up past them.
  React.useEffect(() => {
    const el = contentRef.current;
    if (!el || REDUCED_MOTION) return undefined;
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = Math.max(0, window.scrollY);
      const faded = smoothstep(0, el.offsetHeight * 0.6, y); // gone after ~60% of the area
      fadeRef.current = 1 - faded;
      el.style.opacity = String(1 - faded);
      el.style.transform = y > 0 ? `translate3d(0, ${(y * 0.5).toFixed(1)}px, 0)` : '';
      el.style.pointerEvents = faded > 0.95 ? 'none' : '';
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    // One screen tall (see .hero-screen): the focus areas sit on the bottom edge on load.
    <section className="hero-screen relative flex flex-col overflow-hidden border-b border-zinc-900/[0.06] bg-white">
      <WaveField getHole={getHole} />
      <div ref={contentRef}
        className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-10 sm:px-6 sm:py-20">
        <div ref={blockRef} className="flex flex-col items-center self-center text-center">
          <h1 className="rise text-5xl font-semibold tracking-[-0.045em] text-zinc-900 sm:text-7xl">
            William Seward
          </h1>
          <div className="rise mt-10 flex flex-wrap items-center justify-center gap-3" style={delay(180)}>
            <a href="#projects"
              className="group inline-flex items-center gap-2 rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-700">
              View projects
              <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </a>
            <a href="#labs"
              className="inline-flex items-center rounded-full border border-zinc-900/10 bg-white/80 px-5 py-2.5 text-sm font-medium text-zinc-900 backdrop-blur transition hover:border-zinc-900/25 hover:bg-white">
              Explore the labs
            </a>
            <a href={SITE.github} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3 py-2.5 text-sm font-medium text-zinc-600 transition hover:text-zinc-900">
              <SITE.GitHubIcon className="h-4 w-4" /> GitHub
            </a>
          </div>
        </div>
        <p className="absolute bottom-8 right-4 hidden rounded-md border border-zinc-900/[0.06] bg-white px-2.5 py-1.5 text-right font-mono text-[10.5px] uppercase leading-relaxed tracking-[0.14em] text-zinc-400 sm:right-6 lg:block">
          {REDUCED_MOTION ? 'Fig. 1 · Two-source interference' : (
            <>
              Fig. 1 · Two-source interference, live<br />
              <span className="text-zinc-300">Move your cursor to add a third</span>
            </>
          )}
        </p>
      </div>

      <div className="relative border-t border-zinc-900/[0.06] bg-white/70 backdrop-blur-sm">
        <div className="mx-auto grid max-w-6xl divide-y divide-zinc-900/[0.06] px-4 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-6">
          {FOCUS_AREAS.map((f, i) => (
            <div key={f.title} className={`rise py-4 sm:py-7 ${['sm:pr-8', 'sm:px-8', 'sm:pl-8'][i]}`} style={delay(240 + i * 60)}>
              <p className="flex items-center gap-2 text-sm font-medium text-zinc-900">
                <span className={`h-1.5 w-1.5 rounded-full ${f.dot}`} />
                {f.title}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-500">{f.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- projects ---------- */

// A freeze-frame of the turret game, using its real overlay language:
// pink ✕ = predicted intercept, dashed pink = learned path, green ring = vision estimate.
function TurretArt() {
  const grid = [];
  for (let x = 20; x < 400; x += 20) grid.push(<path key={`x${x}`} d={`M${x} 0V260`} />);
  for (let y = 20; y < 260; y += 20) grid.push(<path key={`y${y}`} d={`M0 ${y}H400`} />);
  const mono = { fontFamily: "'Geist Mono', ui-monospace, monospace", fontSize: 9, letterSpacing: '0.08em' };
  return (
    <svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
      <rect width="400" height="260" fill="#0b1220" />
      <g stroke="rgba(148,163,184,0.07)" strokeWidth="1">{grid}</g>
      <path d="M0 232H400" stroke="rgba(148,163,184,0.25)" />

      <path d="M24 176C64 160 110 104 150 80" stroke="rgba(226,232,240,0.3)" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <path d="M150 80C190 62 240 58 282 70" stroke="#ec4899" strokeWidth="1.5" strokeDasharray="5 5" fill="none" className="march" />

      <g stroke="#fde68a" strokeWidth="1" opacity="0.8">
        <path d="M208.3 195.3L249.3 64" strokeDasharray="1 9" />
      </g>
      {[[217.8, 164.7], [228.1, 131.3], [238.5, 97.9]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="2" fill="#fde68a" />
      ))}

      <g stroke="#ec4899" strokeWidth="2" strokeLinecap="round">
        <path d="M244.3 59L254.3 69M254.3 59L244.3 69" />
      </g>
      <text x="249.3" y="50" textAnchor="middle" fill="#f472b6" style={mono}>INTERCEPT</text>

      <circle cx="152.5" cy="82" r="12" stroke="#22c55e" strokeWidth="1.5" fill="none" className="soft-pulse" />
      <path d="M0 -5L13 0L0 5L3 0Z" fill="#e2e8f0" transform="translate(146 82) rotate(-24)" />

      <path d="M182 232A18 18 0 0 1 218 232Z" fill="#1e293b" stroke="#334155" />
      <path d="M200 222L208.3 195.3" stroke="#cbd5e1" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

const linkProps = (href) => (href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {});
const cardHover = 'transition duration-300 hover:-translate-y-0.5 hover:border-zinc-900/[0.14] hover:shadow-[0_16px_40px_-16px_rgba(24,24,27,0.18)]';

function FeaturedProject({ project: p }) {
  return (
    <a href={p.href} {...linkProps(p.href)}
      className={`group grid overflow-hidden rounded-2xl border border-zinc-900/[0.08] bg-white md:col-span-2 md:grid-cols-[1fr_1.15fr] lg:col-span-3 ${cardHover}`}>
      <div className="flex flex-col p-6 sm:p-8 lg:p-10">
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-zinc-900 px-2.5 py-0.5 font-mono text-[10.5px] uppercase tracking-[0.12em] text-white">Featured</span>
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">{p.category}</span>
        </div>
        <h3 className="mt-6 text-2xl font-semibold tracking-[-0.02em] text-zinc-900 sm:text-3xl">{p.title}</h3>
        <p className="mt-3 leading-relaxed text-zinc-600">{p.description}</p>
        <ul className="mt-6 flex flex-wrap gap-1.5">{p.tags.map(tag => <Tag key={tag}>{tag}</Tag>)}</ul>
        <span className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-zinc-900 md:mt-auto md:pt-8">
          {p.cta}
          <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
      <div className="relative order-first min-h-[240px] border-b border-zinc-900/[0.08] md:order-none md:min-h-[360px] md:border-b-0 md:border-l">
        <TurretArt />
        {/* HUD lives outside the SVG so the slice-cropping can never cut it off. */}
        <div className="pointer-events-none absolute left-4 top-4 font-mono text-[10.5px] uppercase leading-relaxed tracking-[0.08em] text-slate-500 sm:left-5 sm:top-5">
          <p>Predictor <span className="text-slate-300">Learned</span></p>
          <p>Perception <span className="text-slate-300">Vision</span></p>
        </div>
      </div>
    </a>
  );
}

// A card that would sit alone on the grid's last row spans the whole row
// instead (2 columns at md, 3 at lg), so the grid never ends on an orphan.
function fillRowSpan(i, n) {
  if (i !== n - 1) return '';
  const md = n % 2 === 1 ? 'md:col-span-2' : '';
  const lg = n % 3 === 1 ? 'lg:col-span-3' : md ? 'lg:col-span-1' : '';
  return `${md} ${lg}`.trim();
}

function ProjectCard({ project: p, className = '' }) {
  const external = p.href.startsWith('http');
  const Icon = external ? ArrowUpRightIcon : ArrowRightIcon;
  return (
    <a href={p.href} {...linkProps(p.href)}
      className={`group flex flex-col rounded-2xl border border-zinc-900/[0.08] bg-white p-6 sm:p-7 ${cardHover} ${className}`}>
      <div className="flex items-center justify-between gap-4">
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">{p.category}</span>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400 transition-colors group-hover:text-zinc-900">
          {p.cta || (external ? 'GitHub' : 'Open')}
          <Icon className="h-3.5 w-3.5 transition-transform group-hover:translate-x-px" />
        </span>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
        <h3 className="text-lg font-semibold tracking-tight text-zinc-900">{p.title}</h3>
        {p.status && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/20 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            {p.status}
          </span>
        )}
      </div>
      <p className="mt-2 max-w-3xl flex-1 text-sm leading-relaxed text-zinc-600">{p.description}</p>
      <ul className="mt-6 flex flex-wrap gap-1.5">{p.tags.map(tag => <Tag key={tag}>{tag}</Tag>)}</ul>
    </a>
  );
}

/* ---------- labs ---------- */

function LabCard({ lab }) {
  const Art = lab.art;
  return (
    <a href={lab.href}
      className={`group flex flex-col overflow-hidden rounded-2xl border border-zinc-900/[0.08] bg-white ${cardHover}`}>
      <ArtFrame className="h-44 border-b border-zinc-900/[0.06] px-10 py-6">
        <div className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.04]">
          <Art accent={lab.accent} />
        </div>
      </ArtFrame>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-semibold tracking-tight text-zinc-900">{lab.title}</h3>
          <ArrowRightIcon className="h-4 w-4 shrink-0 text-zinc-400 transition group-hover:translate-x-0.5 group-hover:text-zinc-900" />
        </div>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-zinc-600">{lab.description}</p>
        <p className="mt-5 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-zinc-400">
          <span className={`h-1.5 w-1.5 rounded-full ${ACCENTS[lab.accent].dot}`} />
          {lab.meta}
        </p>
      </div>
    </a>
  );
}

/* ---------- page ---------- */

function HomePage() {
  const [featured, ...rest] = HOME_PROJECTS;
  return (
    <>
      <Hero />

      <section id="projects" className="mx-auto max-w-6xl scroll-mt-14 px-4 py-20 sm:px-6 sm:py-28">
        <SectionHeading index="01" label="Selected work" title="Projects"
          description="Research and engineering, from neural decoders for quantum codes to developer tools and sports analytics." />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <FeaturedProject project={featured} />
          {rest.map((p, i) => <ProjectCard key={p.title} project={p} className={fillRowSpan(i, rest.length)} />)}
        </div>
      </section>

      <section id="labs" className="scroll-mt-14 border-t border-zinc-900/[0.06] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <SectionHeading index="02" label="Interactive labs" title="Explorations"
            description="Hands-on visualizations of ideas I find fascinating. Every one runs live in your browser." />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {HOME_LABS.map(lab => <LabCard key={lab.href} lab={lab} />)}
          </div>
        </div>
      </section>
    </>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<HomePage />);
