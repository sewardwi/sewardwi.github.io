/*
 * Shared site navigation, rendered into <nav id="navbar"> on every page.
 *
 * Adding a section: add an entry to LABS (interactive topic pages) or PROJECTS
 * below, then add it to the home page (components/home.js). The
 * footer (components/footer.js) reads these same lists through window.SITE.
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
    { href: '/quantum/',       label: 'Quantum Computing',    blurb: 'Qubits, VQE and the arrow of time' },
    { href: '/rocketry/',      label: 'Rocketry',             blurb: 'Artemis II and Starship to the Moon' },
    { href: '/diffusion/',     label: 'Diffusion Models',     blurb: 'Noise, scores and schedules' },
    { href: '/disc-golf/',     label: 'Disc Golf Physics',    blurb: 'Flight of a spinning wing' },
    { href: '/biefeld-brown/', label: 'Biefeld-Brown Effect', blurb: 'Thrust from ionic wind' },
  ];

  const PROJECTS = [
    { href: '/edvantia/',          label: 'Edvantia',                blurb: 'News reports on the assets you follow' },
    { href: '/qec-rl-comparison/', label: 'QEC RL Comparison',       blurb: 'RL for quantum error correction' },
    { href: '/anti-aircraft/',     label: 'AI Anti-Aircraft Turret', blurb: 'An ML turret that leads its shots' },
    { href: 'https://github.com/sewardwi/bb-neural-decoder',                     label: 'BB Neural Decoder',           blurb: 'Decoding bivariate bicycle codes',  external: true },
    { href: 'https://github.com/sewardwi/wave-field-diffusion',                  label: 'Wave Field Diffusion',        blurb: 'A wave-field-based diffusion model',  external: true },
    { href: 'https://github.com/sewardwi/hardwired-qec-decoder',                 label: 'Hardwired QEC Decoder',       blurb: 'Neural decoding in FPGA logic',  external: true },
    { href: 'https://github.com/sewardwi/reweave',                               label: 'Reweave',                     blurb: 'Codebase health for the AI era',  external: true },
    { href: 'https://github.com/sewardwi/sightline-football',                    label: 'Sightline',                   blurb: 'What could the referee see?',  external: true },
    { href: 'https://github.com/sewardwi/simulated-launch-vehicle-flight-stack', label: 'Launch Vehicle Flight Stack', blurb: 'Launch sim to ground station', external: true },
  ];

  const path = window.location.pathname;
  const isActive = (item) => !item.external && (path === item.href || path.startsWith(item.href));

  /* ---------- icons ---------- */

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
  const MenuIcon = ({ open }) => (
    <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5" aria-hidden="true">
      {open
        ? <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        : <path d="M3.5 7h13M3.5 13h13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />}
    </svg>
  );

  /* ---------- pieces ---------- */

  // Text links in the bar and at the foot of the menus.
  const LINK = 'hover:bg-mist';
  const LINK_ACTIVE = 'bg-pad';

  function MenuItem({ item }) {
    const ext = item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {};
    return (
      <a href={item.href} {...ext} className={`block rounded px-3 py-2 ${isActive(item) ? LINK_ACTIVE : LINK}`}>
        <span className="block text-sm font-semibold leading-5">{item.label}</span>
        <span className="block text-[13px] leading-snug text-moss">{item.blurb}</span>
      </a>
    );
  }

  // The pages on this site, then the ones that are repositories on GitHub.
  function MenuList({ items }) {
    const here = items.filter(i => !i.external), repos = items.filter(i => i.external);
    const list = (some) => (
      <ul className="grid gap-0.5 sm:grid-cols-2">{some.map(item => <li key={item.href}><MenuItem item={item} /></li>)}</ul>
    );
    return (
      <>
        {list(here)}
        {repos.length > 0 && <p className="px-3 pb-1 pt-4 text-[13px] text-moss">On GitHub</p>}
        {repos.length > 0 && list(repos)}
      </>
    );
  }

  function Dropdown({ id, label, items, more, up, openId, setOpenId }) {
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
          className={`inline-flex items-center gap-1 rounded py-1.5 pl-3 pr-2.5 text-sm font-medium ${open || active ? LINK_ACTIVE : LINK}`}>
          {label}
          <Chevron className={`h-3.5 w-3.5 opacity-60 transition-transform duration-200 motion-reduce:transition-none ${open !== up ? 'rotate-180' : ''}`} />
        </button>
        <div className={`absolute left-0 ${side} transition-[opacity,transform,visibility] duration-150 motion-reduce:transition-none ${open ? 'visible translate-y-0 opacity-100' : `invisible opacity-0 ${shut}`}`}>
          <div className="w-[540px] rounded border border-ghost bg-white p-2">
            <MenuList items={items} />
            <a href={more.href} className={`mt-2 block rounded px-3 py-2 text-sm font-semibold ${LINK}`}>{more.label}</a>
          </div>
        </div>
      </div>
    );
  }

  function Navbar({ startsLow }) {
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
      <div className="relative border-b border-rule bg-white">
        <div ref={rowRef} className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          {/* Nav items sit right next to the name: About always, the dropdowns from lg up. */}
          <div className="flex min-w-0 items-center">
            <a href="/" className="mr-3 shrink-0 text-[15px] font-bold sm:mr-6">William Seward</a>
            <div ref={desktopRef} className="flex items-center gap-1">
              <a href={ABOUT_HREF} aria-current={aboutActive ? 'page' : undefined}
                className={`rounded px-3 py-1.5 text-sm font-medium ${aboutActive ? LINK_ACTIVE : LINK}`}>
                About
              </a>
              <div className="hidden items-center gap-1 lg:flex">
                <Dropdown id="projects" label="Projects" items={PROJECTS} more={{ href: '/#projects', label: 'All projects' }}
                  up={up} openId={openId} setOpenId={setOpenId} />
                <Dropdown id="labs" label="Labs" items={LABS} more={{ href: '/#labs', label: 'All labs' }}
                  up={up} openId={openId} setOpenId={setOpenId} />
              </div>
            </div>
          </div>

          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" aria-label="GitHub"
            className={`hidden rounded p-2 lg:inline-flex ${LINK}`}>
            <GitHubIcon className="h-[18px] w-[18px]" />
          </a>

          <button type="button" onClick={toggleSheet} aria-expanded={sheetOpen}
            aria-label={sheetOpen ? 'Close menu' : 'Open menu'}
            className={`-mr-1.5 shrink-0 rounded p-2 lg:hidden ${LINK}`}>
            <MenuIcon open={sheetOpen} />
          </button>
        </div>

        {/* The sheet unfolds below the bar, or rises over the page above it
            while the bar sits low (capped to the room up there). */}
        {sheetOpen && (
          <div style={up ? { maxHeight: room } : undefined}
            className={`overflow-y-auto border-rule bg-white lg:hidden ${up
              ? 'absolute inset-x-0 bottom-full overscroll-contain border-y'
              : 'max-h-[calc(100dvh-3.5rem)] border-t'}`}>
            <div className="mx-auto max-w-6xl px-2.5 pb-5 pt-3 sm:px-4">
              <p className="px-3 pb-1 pt-2 font-bold">Labs</p>
              <MenuList items={LABS} />
              <p className="px-3 pb-1 pt-6 font-bold">Projects</p>
              <MenuList items={PROJECTS} />
              <p className="px-3 pb-1 pt-6 font-bold">Elsewhere</p>
              <div className="flex flex-wrap gap-0.5">
                {[[GITHUB_URL, 'GitHub'], [LINKEDIN_URL, 'LinkedIn']].map(([href, label]) => (
                  <a key={href} href={href} target="_blank" rel="noopener noreferrer"
                    className={`rounded px-3 py-2 text-sm font-semibold ${LINK}`}>{label}</a>
                ))}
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
    GitHubIcon,
  };

  const mount = document.getElementById('navbar');
  // Sticky has to live on the mount node: it's the direct child of <body>.
  Object.assign(mount.style, { position: 'sticky', top: '0', zIndex: '50', display: 'block' });
  // Read where the bar starts before rendering, so the menus (and chevrons)
  // face the right way from the first frame. Only the home page starts it low.
  const startsLow = mount.getBoundingClientRect().top > window.innerHeight / 2;
  ReactDOM.createRoot(mount).render(<Navbar startsLow={startsLow} />);
})();
