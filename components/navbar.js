/*
 * Shared site navigation, rendered into <nav id="navbar"> on every page.
 *
 * Adding a section: add an entry to LABS (interactive topic pages) or PROJECTS
 * below, then add a card for it on the home page (components/home.js). The
 * footer (components/footer.js) reads these same lists through window.SITE.
 *
 * Theme: the bar picks a light or dark style from the page background.
 * Force one with <nav id="navbar" data-theme="dark">.
 *
 * The mount is sticky. On the home page it comes after the hero, so the bar
 * starts on the bottom edge of the first screen and docks at the top once
 * scrolled to; its menus open upward while it sits low.
 *
 * Everything is wrapped in an IIFE so nothing here collides with globals
 * defined by the visualization scripts. Only window.SITE is exported.
 */
(() => {
  const { useState, useEffect, useRef } = React;

  const GITHUB_URL = 'https://github.com/sewardwi';
  const LINKEDIN_URL = 'https://www.linkedin.com/in/sewardwilliam/';
  const ABOUT_HREF = '/about/';

  const LABS = [
    { href: '/quantum/',       label: 'Quantum Computing',    blurb: 'Qubits, VQE and the arrow of time',   dot: 'bg-indigo-500' },
    { href: '/rocketry/',      label: 'Rocketry',             blurb: 'Artemis II and Starship to the Moon', dot: 'bg-orange-500' },
    { href: '/diffusion/',     label: 'Diffusion Models',     blurb: 'Noise, scores and schedules',         dot: 'bg-fuchsia-500' },
    { href: '/disc-golf/',     label: 'Disc Golf Physics',    blurb: 'Flight of a spinning wing',           dot: 'bg-sky-500' },
    { href: '/biefeld-brown/', label: 'Biefeld-Brown Effect', blurb: 'Thrust from ionic wind',              dot: 'bg-amber-500' },
    { href: '/langtons-ant/',  label: "Langton's Ant",        blurb: 'Emergence from two simple rules',     dot: 'bg-emerald-500' },
  ];

  const PROJECTS = [
    { href: '/anti-aircraft/',     label: 'AI Anti-Aircraft Turret', blurb: 'An ML turret that leads its shots', dot: 'bg-rose-500' },
    { href: '/qec-rl-comparison/', label: 'QEC RL Comparison',       blurb: 'RL for quantum error correction',   dot: 'bg-violet-500' },
    { href: 'https://github.com/sewardwi/bb-neural-decoder',                     label: 'BB Neural Decoder',           blurb: 'Decoding bivariate bicycle codes',     dot: 'bg-cyan-500',  external: true },
    { href: 'https://github.com/sewardwi/wave-field-diffusion',                  label: 'Wave Field Diffusion',        blurb: 'A wave-field-based diffusion model',   dot: 'bg-pink-500',  external: true },
    { href: 'https://github.com/sewardwi/hardwired-qec-decoder',                 label: 'Hardwired QEC Decoder',       blurb: 'Neural decoding in FPGA logic',          dot: 'bg-teal-500',  external: true },
    { href: 'https://github.com/sewardwi/reweave',                               label: 'Reweave',                     blurb: 'Codebase health for the AI era',         dot: 'bg-blue-500',  external: true },
    { href: 'https://github.com/sewardwi/sightline-football',                    label: 'Sightline',                   blurb: 'What could the referee see?',            dot: 'bg-lime-500',  external: true },
    { href: 'https://github.com/sewardwi/simulated-launch-vehicle-flight-stack', label: 'Launch Vehicle Flight Stack', blurb: 'Launch sim to ground station', dot: 'bg-slate-500', external: true },
  ];

  const FONT_HREF = 'https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500&display=swap';
  // A page can set --site-font / --site-mono to bring the nav and footer into its
  // own typeface (the home page does); everywhere else they stay in Geist.
  const FONT_STACK = "var(--site-font, 'Geist', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif)";
  const MONO_STACK = "var(--site-mono, 'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace)";

  // The nav uses Geist on every page so the chrome looks identical everywhere,
  // even on visualization pages that keep the default system font.
  function ensureFont() {
    if (getComputedStyle(document.documentElement).getPropertyValue('--site-font')) return;
    const links = [...document.querySelectorAll('link[rel="stylesheet"]')];
    if (links.some(l => l.href.includes('family=Geist'))) return;
    for (const [rel, href, cross] of [
      ['preconnect', 'https://fonts.googleapis.com'],
      ['preconnect', 'https://fonts.gstatic.com', true],
      ['stylesheet', FONT_HREF],
    ]) {
      const link = document.createElement('link');
      link.rel = rel;
      link.href = href;
      if (cross) link.crossOrigin = '';
      document.head.appendChild(link);
    }
  }

  function themeFor(el) {
    const explicit = (el && el.dataset.theme) || document.body.dataset.theme;
    if (explicit === 'dark' || explicit === 'light') return explicit;
    const parts = (getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g) || []).map(Number);
    if (parts.length < 3 || parts[3] === 0) return 'light';
    const [r, g, b] = parts;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b < 110 ? 'dark' : 'light';
  }

  const THEMES = {
    light: {
      bar: 'bg-white/70 border-zinc-900/[0.07]',
      barSolid: 'bg-white/95 border-zinc-900/[0.07]',
      brand: 'text-zinc-900',
      link: 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-900/[0.04]',
      linkActive: 'text-zinc-900 bg-zinc-900/[0.06]',
      divider: 'bg-zinc-900/10',
      panel: 'bg-white border-zinc-900/[0.08] shadow-[0_24px_48px_-16px_rgba(24,24,27,0.22)]',
      rule: 'border-zinc-900/[0.06]',
      label: 'text-zinc-400',
      item: 'hover:bg-zinc-900/[0.04]',
      itemActive: 'bg-zinc-900/[0.05]',
      title: 'text-zinc-900',
      blurb: 'text-zinc-500',
      tile: 'bg-white border-zinc-900/[0.08] shadow-sm',
      more: 'text-zinc-500 hover:text-zinc-900',
      sheetUp: 'bg-white shadow-[0_-24px_48px_-16px_rgba(24,24,27,0.18)]',
    },
    dark: {
      bar: 'bg-[#0a0a14]/70 border-white/[0.08]',
      barSolid: 'bg-[#0a0a14]/95 border-white/[0.08]',
      brand: 'text-white',
      link: 'text-zinc-400 hover:text-white hover:bg-white/[0.06]',
      linkActive: 'text-white bg-white/[0.08]',
      divider: 'bg-white/10',
      panel: 'bg-[#12121e] border-white/[0.08] shadow-[0_24px_48px_-16px_rgba(0,0,0,0.7)]',
      rule: 'border-white/[0.06]',
      label: 'text-zinc-500',
      item: 'hover:bg-white/[0.05]',
      itemActive: 'bg-white/[0.07]',
      title: 'text-zinc-100',
      blurb: 'text-zinc-500',
      tile: 'bg-white/[0.04] border-white/[0.08]',
      more: 'text-zinc-400 hover:text-white',
      sheetUp: 'bg-[#0a0a14] shadow-[0_-24px_48px_-16px_rgba(0,0,0,0.6)]',
    },
  };

  const path = window.location.pathname;
  const isActive = (item) => !item.external && (path === item.href || path.startsWith(item.href));

  /* ---------- icons ---------- */

  function BrandMark({ size = 28, theme = 'light' }) {
    const bg = theme === 'dark' ? '#ffffff' : '#18181b';
    const fg = theme === 'dark' ? '#0a0a14' : '#ffffff';
    const accent = theme === 'dark' ? '#6366f1' : '#818cf8';
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
        <rect width="32" height="32" rx="8" fill={bg} />
        <ellipse cx="16" cy="16" rx="10.5" ry="4.6" fill="none" stroke={fg} strokeOpacity="0.55" strokeWidth="1.5" transform="rotate(-28 16 16)" />
        <circle cx="16" cy="16" r="3.2" fill={fg} />
        <circle cx="25.27" cy="11.07" r="2.3" fill={accent} />
      </svg>
    );
  }

  function GitHubIcon({ className = 'h-4 w-4' }) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.385-1.335-1.755-1.335-1.755-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.295 24 12c0-6.63-5.37-12-12-12z" />
      </svg>
    );
  }

  const Chevron = ({ className }) => (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
  const ArrowUpRight = ({ className }) => (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path d="M5 11L11 5M6 5h5v5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
  const MenuIcon = ({ open }) => (
    <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5" aria-hidden="true">
      {open
        ? <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        : <path d="M3.5 7h13M3.5 13h13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />}
    </svg>
  );

  /* ---------- pieces ---------- */

  function MenuItem({ item, t }) {
    const ext = item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {};
    return (
      <a href={item.href} {...ext}
        className={`flex items-start gap-3 rounded-xl p-2.5 transition-colors ${isActive(item) ? t.itemActive : t.item}`}>
        <span className={`mt-px flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${t.tile}`}>
          <span className={`h-2 w-2 rounded-full ${item.dot}`} />
        </span>
        <span className="min-w-0">
          <span className={`flex items-center gap-1 text-[13.5px] font-medium leading-5 ${t.title}`}>
            {item.label}
            {item.external && <ArrowUpRight className="h-3 w-3 opacity-50" />}
          </span>
          <span className={`mt-0.5 block text-xs leading-snug ${t.blurb}`}>{item.blurb}</span>
        </span>
      </a>
    );
  }

  function GroupLabel({ children, t }) {
    return (
      <p className={`px-2.5 pb-1.5 pt-1 text-[10.5px] uppercase tracking-[0.14em] ${t.label}`} style={{ fontFamily: MONO_STACK }}>
        {children}
      </p>
    );
  }

  function Dropdown({ id, label, items, wide, more, up, openId, setOpenId, t }) {
    const open = openId === id;
    const active = items.some(isActive);
    const timer = useRef(null);
    const enter = (e) => {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(timer.current);
      setOpenId(id);
    };
    const leave = (e) => {
      if (e.pointerType !== 'mouse') return;
      timer.current = setTimeout(() => setOpenId(cur => (cur === id ? null : cur)), 160);
    };
    useEffect(() => () => clearTimeout(timer.current), []);

    // The panel drops down, or opens upward while the bar sits low on the
    // screen (see Navbar); the chevron points the way it will open.
    const side = up ? 'bottom-full pb-2.5' : 'top-full pt-2.5';
    const shut = up ? 'translate-y-1' : '-translate-y-1';

    return (
      <div className="relative" onPointerEnter={enter} onPointerLeave={leave}>
        <button type="button" aria-expanded={open} aria-haspopup="true"
          onClick={() => setOpenId(open ? null : id)}
          className={`inline-flex items-center gap-1 rounded-full py-1.5 pl-3 pr-2.5 text-[13.5px] font-medium transition-colors ${open || active ? t.linkActive : t.link}`}>
          {label}
          <Chevron className={`h-3.5 w-3.5 opacity-60 transition-transform duration-200 ${open !== up ? 'rotate-180' : ''}`} />
        </button>
        <div className={`absolute left-0 ${side} transition-[opacity,transform,visibility] duration-150 ${open ? 'visible translate-y-0 opacity-100' : `invisible opacity-0 ${shut}`}`}>
          <div className={`rounded-2xl border p-2 ${t.panel} ${wide ? 'w-[540px]' : 'w-[330px]'}`}>
            <GroupLabel t={t}>{label}</GroupLabel>
            <ul className={`grid gap-0.5 ${wide ? 'grid-cols-2' : ''}`}>
              {items.map(item => <li key={item.href}><MenuItem item={item} t={t} /></li>)}
            </ul>
            <div className={`mt-1.5 border-t px-2.5 pb-1 pt-2.5 ${t.rule}`}>
              <a href={more.href} className={`text-xs font-medium transition-colors ${t.more}`}>{more.label} →</a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  function Navbar({ theme, startsLow }) {
    const t = THEMES[theme];
    const aboutActive = path.startsWith(ABOUT_HREF);
    const [openId, setOpenId] = useState(null);
    const [sheetOpen, setSheetOpen] = useState(false);
    const desktopRef = useRef(null);
    const rowRef = useRef(null);
    // Menus open toward whichever side of the bar has more room. That's always
    // down, except on the home page: there the bar starts on the bottom edge of
    // the first screen and docks at the top once scrolled to. An upward menu
    // can't ride along while the bar moves (it would slide off the top), so
    // scrolling closes it, as does the bar crossing the middle of the screen.
    const [up, setUp] = useState(startsLow);
    const [room, setRoom] = useState(0); // height above the bar, for the upward sheet

    useEffect(() => {
      let raf = 0, last = null;
      const measure = () => {
        raf = 0;
        // Only the top edge: the first measure can run before Tailwind has
        // styled the bar, when its height is still meaningless.
        const top = rowRef.current.getBoundingClientRect().top;
        const low = top > window.innerHeight / 2;
        if (last && (low !== last.low || (low && Math.abs(top - last.top) > 1))) {
          setOpenId(null);
          setSheetOpen(false);
        }
        last = { top, low };
        setUp(low);
      };
      const onChange = () => { if (!raf) raf = requestAnimationFrame(measure); };
      const ro = new ResizeObserver(onChange); // content above the bar can change height
      ro.observe(document.body);
      window.addEventListener('scroll', onChange, { passive: true });
      window.addEventListener('resize', onChange);
      return () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        window.removeEventListener('scroll', onChange);
        window.removeEventListener('resize', onChange);
      };
    }, []);

    const toggleSheet = () => {
      if (!sheetOpen) setRoom(Math.floor(rowRef.current.getBoundingClientRect().top));
      setSheetOpen(!sheetOpen);
    };

    useEffect(() => {
      const onKey = (e) => { if (e.key === 'Escape') { setOpenId(null); setSheetOpen(false); } };
      const onDown = (e) => {
        if (desktopRef.current && !desktopRef.current.contains(e.target)) setOpenId(null);
      };
      const mq = window.matchMedia('(min-width: 1024px)');
      const onBreakpoint = () => { if (mq.matches) setSheetOpen(false); };
      document.addEventListener('keydown', onKey);
      document.addEventListener('pointerdown', onDown);
      mq.addEventListener('change', onBreakpoint);
      return () => {
        document.removeEventListener('keydown', onKey);
        document.removeEventListener('pointerdown', onDown);
        mq.removeEventListener('change', onBreakpoint);
      };
    }, []);

    return (
      <div className={`relative border-b backdrop-blur-xl backdrop-saturate-150 ${sheetOpen ? t.barSolid : t.bar}`}
        style={{ fontFamily: FONT_STACK }}>
        <div ref={rowRef} className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          {/* Nav items sit right next to the name: About always, the dropdowns from lg up. */}
          <div className="flex min-w-0 items-center">
            <a href="/" className={`flex shrink-0 items-center gap-2.5 ${t.brand}`}>
              <BrandMark theme={theme} />
              <span className="text-[15px] font-semibold tracking-tight">William Seward</span>
            </a>
            <span className={`mx-2.5 h-5 w-px shrink-0 sm:mx-4 ${t.divider}`} aria-hidden="true" />
            <div ref={desktopRef} className="flex items-center gap-1">
              <a href={ABOUT_HREF} aria-current={aboutActive ? 'page' : undefined}
                className={`rounded-full px-3 py-1.5 text-[13.5px] font-medium transition-colors ${aboutActive ? t.linkActive : t.link}`}>
                About
              </a>
              <div className="hidden items-center gap-1 lg:flex">
                <Dropdown id="projects" label="Projects" items={PROJECTS} wide more={{ href: '/#projects', label: 'All projects' }}
                  up={up} openId={openId} setOpenId={setOpenId} t={t} />
                <Dropdown id="labs" label="Labs" items={LABS} wide more={{ href: '/#labs', label: 'All labs' }}
                  up={up} openId={openId} setOpenId={setOpenId} t={t} />
              </div>
            </div>
          </div>

          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" aria-label="GitHub"
            className={`hidden rounded-full p-2 transition-colors lg:inline-flex ${t.link}`}>
            <GitHubIcon className="h-[18px] w-[18px]" />
          </a>

          <button type="button" onClick={toggleSheet} aria-expanded={sheetOpen}
            aria-label={sheetOpen ? 'Close menu' : 'Open menu'}
            className={`-mr-1.5 shrink-0 rounded-full p-2 transition-colors lg:hidden ${t.link}`}>
            <MenuIcon open={sheetOpen} />
          </button>
        </div>

        {/* The sheet unfolds below the bar, or rises over the page above it
            while the bar sits low (capped to the room up there). */}
        {sheetOpen && (
          <div style={up ? { maxHeight: room } : undefined}
            className={`overflow-y-auto lg:hidden ${t.rule} ${up
              ? `absolute inset-x-0 bottom-full overscroll-contain border-y ${t.sheetUp}`
              : 'max-h-[calc(100dvh-3.5rem)] border-t'}`}>
            <div className="mx-auto max-w-6xl px-2.5 pb-5 pt-3 sm:px-4">
              <GroupLabel t={t}>Labs</GroupLabel>
              <ul className="grid gap-0.5 sm:grid-cols-2">
                {LABS.map(item => <li key={item.href}><MenuItem item={item} t={t} /></li>)}
              </ul>
              <div className="mt-4"><GroupLabel t={t}>Projects</GroupLabel></div>
              <ul className="grid gap-0.5 sm:grid-cols-2">
                {PROJECTS.map(item => <li key={item.href}><MenuItem item={item} t={t} /></li>)}
              </ul>
              <div className="mt-4 flex flex-wrap gap-1">
                <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer"
                  className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-[13.5px] font-medium transition-colors ${t.link}`}>
                  <GitHubIcon className="h-4 w-4" /> GitHub
                </a>
                <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer"
                  className={`flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-[13.5px] font-medium transition-colors ${t.link}`}>
                  LinkedIn <ArrowUpRight className="h-3 w-3 opacity-50" />
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  window.SITE = {
    name: 'William Seward',
    about: ABOUT_HREF,
    github: GITHUB_URL,
    linkedin: LINKEDIN_URL,
    labs: LABS,
    projects: PROJECTS,
    fontStack: FONT_STACK,
    monoStack: MONO_STACK,
    themeFor,
    BrandMark,
    GitHubIcon,
  };

  ensureFont();
  const mount = document.getElementById('navbar');
  // Sticky has to live on the mount node: it's the direct child of <body>.
  Object.assign(mount.style, { position: 'sticky', top: '0', zIndex: '50', display: 'block' });
  // Read where the bar starts before rendering, so the menus (and chevrons)
  // face the right way from the first frame. Only the home page starts it low.
  const startsLow = mount.getBoundingClientRect().top > window.innerHeight / 2;
  ReactDOM.createRoot(mount).render(<Navbar theme={themeFor(mount)} startsLow={startsLow} />);
})();
