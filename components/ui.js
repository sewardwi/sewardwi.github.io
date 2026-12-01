/*
 * Building blocks shared by every page except the AI turret game: home,
 * about, section landing pages, project pages, and the lab (visualization)
 * pages, which use LabPage, VizSection and LAB_UI at the bottom of this file.
 *
 * Load order: navbar.js → ui.js → page/visualization scripts → footer.js
 */

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Full class strings (not concatenated) so Tailwind always sees them.
const ACCENTS = {
  indigo:  { stroke: 'stroke-indigo-500',  fill: 'fill-indigo-500',  dot: 'bg-indigo-500' },
  orange:  { stroke: 'stroke-orange-500',  fill: 'fill-orange-500',  dot: 'bg-orange-500' },
  emerald: { stroke: 'stroke-emerald-500', fill: 'fill-emerald-500', dot: 'bg-emerald-500' },
  sky:     { stroke: 'stroke-sky-500',     fill: 'fill-sky-500',     dot: 'bg-sky-500' },
  fuchsia: { stroke: 'stroke-fuchsia-500', fill: 'fill-fuchsia-500', dot: 'bg-fuchsia-500' },
  amber:   { stroke: 'stroke-amber-500',   fill: 'fill-amber-500',   dot: 'bg-amber-500' },
  violet:  { stroke: 'stroke-violet-500',  fill: 'fill-violet-500',  dot: 'bg-violet-500' },
  rose:    { stroke: 'stroke-rose-500',    fill: 'fill-rose-500',    dot: 'bg-rose-500' },
};

/* ---------- icons ---------- */

function ArrowRightIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ArrowUpRightIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path d="M5 11L11 5M6 5h5v5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ---------- small pieces ---------- */

function Tag({ children }) {
  return (
    <li className="rounded-md border border-zinc-900/[0.07] bg-zinc-50 px-2 py-0.5 text-xs text-zinc-600">
      {children}
    </li>
  );
}

function Eyebrow({ dot = 'bg-indigo-500', children }) {
  return (
    <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500">
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {children}
    </p>
  );
}

function SectionHeading({ index, label, title, description }) {
  return (
    <div className="mb-10 flex flex-col justify-between gap-4 sm:mb-12 md:flex-row md:items-end">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-zinc-400">
          <span className="text-indigo-600">{index}</span>
          <span className="mx-2 text-zinc-300">/</span>
          {label}
        </p>
        <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-zinc-900 sm:text-4xl">{title}</h2>
      </div>
      {description && <p className="max-w-md text-[15px] leading-relaxed text-zinc-500">{description}</p>}
    </div>
  );
}

// Light panel with a faded hairline grid; illustrations sit inside it.
function ArtFrame({ className = '', children }) {
  return (
    <div className={`relative overflow-hidden bg-zinc-50 ${className}`}>
      <div className="bg-grid mask-radial absolute inset-0" />
      <div className="relative h-full w-full text-zinc-400">{children}</div>
    </div>
  );
}

/* ---------- illustrations (160×100, currentColor + one accent) ---------- */

const svgProps = {
  viewBox: '0 0 160 100',
  fill: 'none',
  className: 'h-full w-full overflow-visible',
  'aria-hidden': 'true',
};
const labelProps = { fontSize: 6.5, fill: 'currentColor', fontFamily: "'Geist Mono', ui-monospace, monospace" };

function BlochArt({ accent = 'indigo' }) {
  const a = ACCENTS[accent];
  return (
    <svg {...svgProps}>
      <circle cx="80" cy="50" r="36" stroke="currentColor" strokeWidth="1.1" />
      <ellipse cx="80" cy="50" rx="36" ry="10" stroke="currentColor" strokeWidth="0.9" strokeDasharray="2 3" />
      <path d="M80 10v80" stroke="currentColor" strokeWidth="0.8" strokeDasharray="1.5 3" />
      <text x="85" y="12" {...labelProps}>|0⟩</text>
      <text x="85" y="95" {...labelProps}>|1⟩</text>
      <g className="origin-[80px_50px] transition-transform duration-700 ease-out group-hover:rotate-[40deg]">
        <path d="M80 50L102 25" className={a.stroke} strokeWidth="1.75" strokeLinecap="round" />
        <path d="M102 25v28" className={a.stroke} strokeWidth="0.75" strokeDasharray="1.5 2" opacity="0.6" />
        <circle cx="102" cy="25" r="3.5" className={a.fill} />
      </g>
      <circle cx="80" cy="50" r="1.8" fill="currentColor" />
    </svg>
  );
}

function OrbitArt({ accent = 'orange' }) {
  const a = ACCENTS[accent];
  // Earth → around the far side of the Moon → back: a free-return loop.
  const path = 'M57 51C82 36 112 24 128 31C137 35 137 47 128 50C112 56 82 64 58 63';
  const stars = [[14, 18], [30, 88], [96, 12], [150, 82], [74, 92], [150, 16], [110, 78], [22, 40]];
  return (
    <svg {...svgProps}>
      {stars.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="0.8" fill="currentColor" opacity="0.7" />)}
      <circle cx="44" cy="58" r="15" stroke="currentColor" strokeWidth="1.1" />
      <path d="M30.5 53c8 3.5 19 3.5 27 0M31 63c8 3 18 3 26 0" stroke="currentColor" strokeWidth="0.7" opacity="0.6" />
      <circle cx="124" cy="40" r="6" fill="currentColor" opacity="0.35" />
      <path d={path} className={a.stroke} strokeWidth="1.2" strokeDasharray="3 3" strokeLinecap="round" />
      {REDUCED_MOTION
        ? <circle cx="103.3" cy="30.7" r="2.6" className={a.fill} />
        : (
          <circle r="2.6" className={a.fill}>
            <animateMotion dur="9s" repeatCount="indefinite" path={path} />
          </circle>
        )}
      <text x="27" y="84" {...labelProps}>EARTH</text>
      <text x="139" y="42.5" {...labelProps}>MOON</text>
    </svg>
  );
}

// A real Langton's ant run, computed once.
const ANT_PATTERN = (() => {
  const W = 27, H = 17, grid = new Uint8Array(W * H);
  let x = W >> 1, y = H >> 1, dir = 0;
  for (let i = 0; i < 650; i++) {
    const k = y * W + x;
    dir = grid[k] ? (dir + 3) % 4 : (dir + 1) % 4; // white: turn right, black: turn left
    grid[k] ^= 1;
    x = (x + [0, 1, 0, -1][dir] + W) % W;
    y = (y + [-1, 0, 1, 0][dir] + H) % H;
  }
  return { W, H, grid, x, y };
})();

function AntArt({ accent = 'emerald' }) {
  const a = ACCENTS[accent];
  const { W, H, grid, x: ax, y: ay } = ANT_PATTERN;
  const pitch = 5.4, size = 4.4;
  const ox = (160 - W * pitch) / 2, oy = (100 - H * pitch) / 2;
  return (
    <svg {...svgProps}>
      {Array.from(grid, (on, i) => {
        const cx = i % W, cy = Math.floor(i / W);
        const ant = cx === ax && cy === ay;
        return (
          <rect key={i} x={ox + cx * pitch} y={oy + cy * pitch} width={size} height={size} rx="0.8"
            className={ant ? a.fill : undefined}
            fill={ant ? undefined : 'currentColor'}
            opacity={ant ? 1 : on ? 0.8 : 0.12} />
        );
      })}
    </svg>
  );
}

function DiscArt({ accent = 'sky' }) {
  const a = ACCENTS[accent];
  // Top-down RHBH flight: drifts right of the line (turn), then fades left into the basket.
  const path = 'M32 82C58 72 108 46 104 20';
  return (
    <svg {...svgProps}>
      <path d="M32 82L104 15" stroke="currentColor" strokeWidth="0.8" strokeDasharray="1.5 3" />
      <rect x="24" y="82" width="16" height="7" rx="1.5" stroke="currentColor" strokeWidth="1" />
      <path d={path} className={a.stroke} strokeWidth="1.2" strokeDasharray="3 3" strokeLinecap="round" />
      <circle cx="104" cy="15" r="6.5" stroke="currentColor" strokeWidth="1.1" />
      <circle cx="104" cy="15" r="2" fill="currentColor" />
      {REDUCED_MOTION
        ? <ellipse cx="87.9" cy="50.2" rx="4.5" ry="2.4" className={a.fill} />
        : (
          <ellipse rx="4.5" ry="2.4" className={a.fill}>
            <animateMotion dur="4s" repeatCount="indefinite" path={path} rotate="auto" />
          </ellipse>
        )}
      <text x="44" y="94" {...labelProps}>TEE</text>
      <text x="114" y="12" {...labelProps}>BASKET</text>
    </svg>
  );
}

// Swiss-roll dataset (the classic diffusion toy), shown noise → data.
const SWISS_ROLL = (() => {
  let s = 7;
  const rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  return Array.from({ length: 44 }, (_, i) => {
    const th = 1.5 * Math.PI + (i / 43) * 3 * Math.PI;
    const r = 1.8 + 1.75 * (th - 1.5 * Math.PI); // Archimedean spiral, radius 1.8 → ~18
    return { tx: r * Math.cos(th), ty: r * Math.sin(th), nx: (rand() * 2 - 1) * 18, ny: (rand() * 2 - 1) * 18 };
  });
})();

function DiffusionArt({ accent = 'fuchsia' }) {
  const a = ACCENTS[accent];
  const panels = [{ cx: 26, s: 0, label: 't = T' }, { cx: 80, s: 0.6, label: 't' }, { cx: 134, s: 1, label: 't = 0' }];
  return (
    <svg {...svgProps}>
      {panels.map(({ cx, s, label }) => (
        <g key={cx}>
          {SWISS_ROLL.map((p, i) => (
            <circle key={i} r="1.45"
              cx={cx + p.nx * (1 - s) + p.tx * s}
              cy={45 + p.ny * (1 - s) + p.ty * s}
              className={s > 0 ? a.fill : undefined}
              fill={s > 0 ? undefined : 'currentColor'}
              opacity={s === 0 ? 0.85 : s < 1 ? 0.55 : 1} />
          ))}
          <text x={cx} y="78" textAnchor="middle" {...labelProps}>{label}</text>
        </g>
      ))}
      {[53, 107].map(x => (
        <path key={x} d={`M${x - 4} 45h8M${x + 1} 42l3 3-3 3`} stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  );
}

// Wire above a grounded plate (the same geometry as the method-of-images field
// visualizer on the Biefeld-Brown page). Each field line is an exact arc of the
// circle through the wire and its mirror image, centred on the plate.
const FIELD_LINES = (() => {
  const wx = 80, wy = 22, py = 76, h = py - wy;
  return [-64, -42, -24, -10, 0, 10, 24, 42, 64].map(u => {
    if (u === 0) return { d: `M${wx} ${wy}V${py}`, mid: [wx, (wy + py) / 2] };
    const c = (u * u - h * h) / (2 * u); // circle centre offset along the plate
    const R = Math.hypot(c, h);
    const cx = wx + c;
    const t0 = Math.atan2(wy - py, wx - cx);
    const t1 = u > 0 ? 0 : -Math.PI;
    const tm = (t0 + t1) / 2;
    return {
      d: `M${wx} ${wy}A${R.toFixed(2)} ${R.toFixed(2)} 0 0 ${u > 0 ? 1 : 0} ${wx + u} ${py}`,
      mid: [cx + R * Math.cos(tm), py + R * Math.sin(tm)],
    };
  });
})();

function FieldArt({ accent = 'amber' }) {
  const a = ACCENTS[accent];
  const ions = [2, 4, 6];
  return (
    <svg {...svgProps}>
      {FIELD_LINES.map((l, i) => <path key={i} d={l.d} stroke="currentColor" strokeWidth="0.8" opacity="0.85" />)}
      <rect x="10" y="76" width="140" height="3.5" rx="1.75" fill="currentColor" />
      <circle cx="80" cy="22" r="7" className={a.stroke} strokeWidth="0.75" opacity="0.5" />
      <circle cx="80" cy="22" r="2.8" className={a.fill} />
      {ions.map((li, k) => REDUCED_MOTION
        ? <circle key={li} cx={FIELD_LINES[li].mid[0]} cy={FIELD_LINES[li].mid[1]} r="1.5" className={a.fill} />
        : (
          <circle key={li} r="1.5" className={a.fill}>
            <animateMotion dur="2.4s" begin={`${-k * 0.8}s`} repeatCount="indefinite" path={FIELD_LINES[li].d} />
          </circle>
        ))}
      <text x="89" y="15" {...labelProps}>+HV</text>
      <text x="130" y="89" {...labelProps}>GND</text>
    </svg>
  );
}

/* ---------- section landing page ---------- */

/*
 * <SectionPage eyebrow title description art accent items />
 *   art:    an illustration component above (BlochArt, OrbitArt, ...)
 *   accent: key of ACCENTS
 *   items:  [{ href, title, description, meta?, tags? }]
 */
function SectionPage({ eyebrow, title, description, art: Art, accent = 'indigo', items }) {
  const a = ACCENTS[accent];
  return (
    <>
      <header className="relative overflow-hidden border-b border-zinc-900/[0.06] bg-white">
        <div className="bg-grid mask-fade-l absolute inset-0" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 sm:py-24 md:grid-cols-[1fr_340px]">
          <div className="rise">
            <Eyebrow dot={a.dot}>{eyebrow}</Eyebrow>
            <h1 className="mt-5 text-4xl font-semibold tracking-[-0.035em] text-zinc-900 sm:text-6xl">{title}</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-zinc-600">{description}</p>
          </div>
          {Art && (
            // No `rise` here on purpose: in Chrome, an element that animates while its
            // display flips at a breakpoint (hidden → md:block) can end up unpainted.
            <div className="hidden md:block">
              <div className="overflow-hidden rounded-2xl border border-zinc-900/[0.08] bg-zinc-50 shadow-[0_12px_32px_-16px_rgba(24,24,27,0.2)]">
                <ArtFrame className="aspect-[16/11] px-8 py-7"><Art accent={accent} /></ArtFrame>
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <p className="mb-6 font-mono text-xs uppercase tracking-[0.16em] text-zinc-400">
          {items.length} {items.length === 1 ? 'page' : 'pages'}
        </p>
        <ol className="grid gap-4">
          {items.map((item, i) => (
            <li key={item.href} className="rise" style={{ animationDelay: `${160 + i * 70}ms` }}>
              <a href={item.href}
                className="group grid gap-4 rounded-2xl border border-zinc-900/[0.08] bg-white p-6 transition duration-300 hover:-translate-y-0.5 hover:border-zinc-900/[0.14] hover:shadow-[0_16px_40px_-16px_rgba(24,24,27,0.18)] sm:grid-cols-[3.5rem_1fr_auto] sm:items-center sm:gap-6 sm:p-8">
                <span className="font-mono text-sm text-zinc-400">{String(i + 1).padStart(2, '0')}</span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h2 className="text-xl font-semibold tracking-tight text-zinc-900">{item.title}</h2>
                    {item.meta && <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-zinc-400">{item.meta}</span>}
                  </div>
                  <p className="mt-2 max-w-2xl leading-relaxed text-zinc-600">{item.description}</p>
                  {item.tags && <ul className="mt-4 flex flex-wrap gap-1.5">{item.tags.map(tag => <Tag key={tag}>{tag}</Tag>)}</ul>}
                </div>
                <span className="hidden h-11 w-11 items-center justify-center rounded-full border border-zinc-900/[0.08] text-zinc-500 transition duration-300 group-hover:border-zinc-900 group-hover:bg-zinc-900 group-hover:text-white sm:flex">
                  <ArrowRightIcon />
                </span>
              </a>
            </li>
          ))}
        </ol>
      </main>
    </>
  );
}

/* ---------- lab pages (the visualization pages) ---------- */

// Each lab keeps the accent it has on the home page. `accent` drives sliders
// and section numbers through the --lab-accent CSS variable set by LabPage.
const LAB_THEMES = {
  quantum:         { name: 'Quantum Computing',    href: '/quantum/',       accent: '#4f46e5', dot: 'bg-indigo-500' },
  rocketry:        { name: 'Rocketry',             href: '/rocketry/',      accent: '#f97316', dot: 'bg-orange-500' },
  diffusion:       { name: 'Diffusion Models',     href: '/diffusion/',     accent: '#c026d3', dot: 'bg-fuchsia-500' },
  'disc-golf':     { name: 'Disc Golf Physics',    href: '/disc-golf/',     accent: '#0284c7', dot: 'bg-sky-500' },
  'biefeld-brown': { name: 'Biefeld-Brown Effect', href: '/biefeld-brown/', accent: '#d97706', dot: 'bg-amber-500' },
  'langtons-ant':  { name: "Langton's Ant",        href: '/langtons-ant/',  accent: '#059669', dot: 'bg-emerald-500' },
};

/*
 * Shared class vocabulary for the insides of visualizations, so every lab
 * looks like one site. Use these strings instead of ad-hoc gray/blue styling:
 *   className: LAB_UI.btn            (JSX: className={LAB_UI.btn})
 *   className: LAB_UI.panel + ' flex-1'
 * Layout (flex/grid/gap/width) is still written per component; these cover
 * surfaces, text and controls. None of them carry outer margins.
 * `label` and `statLabel` are uppercase: wrap math or Greek inside them in a
 * `normal-case` span, or ᾱ turns into Ᾱ.
 */
const LAB_UI = {
  // Text
  title: 'text-2xl font-semibold tracking-[-0.02em] text-zinc-900',          // a visualization's h2
  lead: 'mt-3 max-w-3xl text-[15px] leading-relaxed text-zinc-600',          // the paragraph under it
  heading: 'text-sm font-semibold text-zinc-900',                            // h3 inside a panel
  label: 'font-mono text-[11px] uppercase tracking-[0.12em] text-zinc-400',  // tiny caption above a figure
  caption: 'text-xs leading-relaxed text-zinc-500',                          // helper/footnote text
  link: 'font-medium text-zinc-900 underline decoration-zinc-300 underline-offset-4 transition hover:decoration-zinc-900',
  // Surfaces
  stage: 'rounded-2xl border border-zinc-900/[0.08] bg-white p-4 shadow-[0_1px_2px_rgba(24,24,27,0.04)] sm:p-6', // main interactive area
  panel: 'rounded-xl border border-zinc-900/[0.07] bg-white p-4',            // sub-panel (inside a stage or standalone)
  inset: 'rounded-lg border border-zinc-900/[0.06] bg-zinc-50 p-3',          // formula boxes, readout groups
  dark: 'rounded-xl bg-[#0b1220] p-3 ring-1 ring-inset ring-white/[0.06] sm:p-4', // dark figure panels (keep their inner colors)
  code: 'rounded-lg border border-zinc-900/[0.06] bg-zinc-50 px-3 py-2 font-mono text-[13px] text-zinc-800',
  // Controls
  btn: 'inline-flex items-center justify-center gap-1.5 rounded-full bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:pointer-events-none disabled:opacity-40',
  btnSecondary: 'inline-flex items-center justify-center gap-1.5 rounded-full border border-zinc-900/10 bg-white px-4 py-2 text-sm font-medium text-zinc-700 transition hover:border-zinc-900/25 hover:text-zinc-900 disabled:pointer-events-none disabled:opacity-40',
  segment: 'inline-flex flex-wrap gap-0.5 rounded-full border border-zinc-900/[0.08] bg-zinc-100 p-0.5', // wrapper for a button group / toggle
  segmentItem: 'rounded-full px-3 py-1 text-xs font-medium text-zinc-500 transition hover:text-zinc-900',
  segmentItemActive: 'rounded-full bg-white px-3 py-1 text-xs font-medium text-zinc-900 shadow-sm ring-1 ring-zinc-900/[0.06]',
  field: 'flex flex-col gap-1.5',                                            // wraps a label + control
  fieldLabel: 'flex items-center justify-between gap-3 text-xs font-medium text-zinc-500',
  value: 'font-mono text-xs text-zinc-900',                                  // live numeric value next to a label
  range: 'lab-range',                                                        // <input type="range">, takes the lab accent
  select: 'rounded-lg border border-zinc-900/10 bg-white px-2.5 py-1.5 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10',
  check: 'h-4 w-4 rounded border-zinc-300 accent-zinc-900',
  // Readouts
  stat: 'rounded-xl border border-zinc-900/[0.06] bg-zinc-50 px-3 py-2.5',
  statLabel: 'text-[11px] font-medium uppercase tracking-[0.08em] text-zinc-400',
  statValue: 'mt-1 font-mono text-sm text-zinc-900',
};

/*
 * <LabPage lab title description [parent] [meta] [dark] [width]>
 *   lab:     key of LAB_THEMES
 *   parent:  true on pages inside a lab (quantum/*, rocketry/*): the eyebrow
 *            becomes a link back to the lab's index page
 *   meta:    optional small mono line under the description (counts, sources)
 *   dark:    dark header for the dark rocketry simulations
 * Children are usually <VizSection>s.
 */
function LabPage({ lab, title, description, parent = false, meta, dark = false, width = 'max-w-5xl', children }) {
  const theme = LAB_THEMES[lab] || LAB_THEMES.quantum;
  const EyebrowTag = parent ? 'a' : 'p';
  return (
    <div style={{ '--lab-accent': theme.accent }}>
      <header className={`relative overflow-hidden border-b ${dark ? 'border-white/[0.08] bg-[#0a0a14]' : 'border-zinc-900/[0.06] bg-white'}`}>
        <div className={`${dark ? 'bg-grid-dark' : 'bg-grid'} mask-fade-l absolute inset-0`} />
        <div className={`rise relative mx-auto ${width} px-4 py-12 sm:px-6 sm:py-16`}>
          <EyebrowTag {...(parent ? { href: theme.href } : {})}
            className={`inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] transition-colors ${dark ? 'text-zinc-400 hover:text-white' : 'text-zinc-500 hover:text-zinc-900'}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${theme.dot}`} />
            {parent ? theme.name : 'Interactive lab'}
          </EyebrowTag>
          <h1 className={`mt-4 text-4xl font-semibold tracking-[-0.035em] sm:text-5xl ${dark ? 'text-white' : 'text-zinc-900'}`}>{title}</h1>
          {description && (
            <div className={`mt-4 max-w-3xl text-lg leading-relaxed ${dark ? 'text-zinc-400' : 'text-zinc-600'}`}>{description}</div>
          )}
          {meta && (
            <div className={`mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[11px] uppercase tracking-[0.12em] ${dark ? 'text-zinc-500' : 'text-zinc-400'}`}>{meta}</div>
          )}
        </div>
      </header>
      <main className={`mx-auto ${width} px-4 pb-20 pt-12 sm:px-6 sm:pt-16`}>{children}</main>
    </div>
  );
}

// One visualization on a lab page: a numbered block separated by a hairline.
// Leave out `index` on single-visualization pages.
function VizSection({ index, dark = false, children }) {
  return (
    <section className={`border-t py-12 first:border-t-0 first:pt-0 sm:py-16 ${dark ? 'border-white/[0.08]' : 'border-zinc-900/[0.07]'}`}>
      {index != null && (
        <p className="mb-3 font-mono text-xs" style={{ color: 'var(--lab-accent)' }}>{String(index).padStart(2, '0')}</p>
      )}
      {children}
    </section>
  );
}
