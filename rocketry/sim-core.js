// Shared rocketry simulation core
// ─────────────────────────────────────────────────────────────────────────────
// The base that every /rocketry simulation builds on. A page supplies its own
// physics + a draw(ctx, env) callback; RocketrySim owns the wall-clock playback
// (1× = real time), the player chrome (controls, status, timeline, legend), and
// the mission clock. Shared math/format helpers and canvas primitives live here
// too so individual pages stay thin.
//
// Load order (each page's index.html):
//   <script type="text/babel" src="/rocketry/constants.js"></script>
//   <script type="text/babel" src="/rocketry/sim-core.js"></script>
//   <script type="text/babel" src="simulation.js"></script>
//
// Depends on React (global) and the constants from /rocketry/constants.js.

// ── Math / format helpers ─────────────────────────────────────────────────────
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function lerp(a, b, f) { return a + (b - a) * f; }

// Newton solver for the eccentric anomaly E given mean anomaly M and ecc e.
function solveKepler(M, e) {
  let E = M;
  for (let i = 0; i < 12; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  return E;
}

// Position on a Keplerian orbit T seconds after periapsis. `angle` rotates the
// orbit's periapsis direction in the plane. Returns {x, y, r, nu}.
function keplerXY(a, e, n, T, angle = 0) {
  const E  = solveKepler(n * T, e);
  const r  = a * (1 - e * Math.cos(E));
  const nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2),
                            Math.sqrt(1 - e) * Math.cos(E / 2));
  const ang = nu + angle;
  return { x: r * Math.cos(ang), y: r * Math.sin(ang), r, nu };
}

// Moon position on its circular orbit. `startAngle` lets a page phase-lock the
// Moon so a flyby/insertion lands at the right geometry.
function moonOrbitXY(t, startAngle = 0) {
  const a = startAngle + (2 * Math.PI * t) / MOON_PERIOD;
  return { x: MOON_SMA * Math.cos(a), y: MOON_SMA * Math.sin(a), angle: a };
}

function fmtMissionTime(sec) {
  const s = Math.floor(sec);
  if (s < 60)    return `T+${s}s`;
  if (s < 3600)  return `T+${Math.floor(s / 60)}m ${s % 60}s`;
  if (s < 86400) return `T+${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
  return `T+${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h`;
}

function hexToRgb(h) {
  return { r: parseInt(h.slice(1, 3), 16), g: parseInt(h.slice(3, 5), 16), b: parseInt(h.slice(5, 7), 16) };
}

// ── Canvas primitives ─────────────────────────────────────────────────────────
// World→screen projector for a top-down view of half-width `viewR` km centered
// on (cx, cy) km. Returns { scale, sc(kx,ky) -> {sx,sy} }.
function makeProjector(W, H, viewR, cx = 0, cy = 0) {
  const scale = (Math.min(W, H) / 2) / viewR;
  const ox = W / 2, oy = H / 2;
  return { scale, sc: (kx, ky) => ({ sx: ox + (kx - cx) * scale, sy: oy - (ky - cy) * scale }) };
}

function drawStarfield(ctx, W, H, count = 320) {
  for (let i = 0; i < count; i++) {
    const sx = ((Math.sin(i * 7.31 + 0.4) + 1) / 2) * W;
    const sy = ((Math.cos(i * 13.71 + 1.1) + 1) / 2) * H;
    const br = 0.2 + 0.8 * ((i * 37 % 100) / 100);
    ctx.fillStyle = `rgba(255,255,255,${br.toFixed(2)})`;
    const sz = i % 11 === 0 ? 2 : 1;
    ctx.fillRect(sx - sz / 2, sy - sz / 2, sz, sz);
  }
}

// Earth body + atmosphere glow at screen point s={sx,sy}. Returns drawn radius.
function drawEarth(ctx, s, scale) {
  const er = Math.max(7, R_EARTH * scale);
  const eg = ctx.createRadialGradient(s.sx - er * 0.2, s.sy - er * 0.25, 0, s.sx, s.sy, er);
  eg.addColorStop(0, '#5baae8'); eg.addColorStop(0.35, '#2c74c9');
  eg.addColorStop(0.7, '#17448a'); eg.addColorStop(1, '#091e3e');
  ctx.beginPath(); ctx.arc(s.sx, s.sy, er, 0, Math.PI * 2); ctx.fillStyle = eg; ctx.fill();
  const atm = ctx.createRadialGradient(s.sx, s.sy, er * 0.97, s.sx, s.sy, er * 1.15);
  atm.addColorStop(0, 'rgba(80,180,255,0.2)'); atm.addColorStop(1, 'rgba(80,180,255,0)');
  ctx.beginPath(); ctx.arc(s.sx, s.sy, er * 1.15, 0, Math.PI * 2); ctx.fillStyle = atm; ctx.fill();
  return er;
}

// Moon body at screen point s={sx,sy}. Returns drawn radius.
function drawMoon(ctx, s, scale, { minR = 4, label = 'Moon' } = {}) {
  const mr = Math.max(minR, R_MOON * scale);
  const mg = ctx.createRadialGradient(s.sx - mr * 0.2, s.sy - mr * 0.2, 0, s.sx, s.sy, mr);
  mg.addColorStop(0, '#e2ded4'); mg.addColorStop(0.55, '#a09890'); mg.addColorStop(1, '#383838');
  ctx.beginPath(); ctx.arc(s.sx, s.sy, mr, 0, Math.PI * 2); ctx.fillStyle = mg; ctx.fill();
  if (label) {
    ctx.fillStyle = 'rgba(210,205,195,0.78)'; ctx.font = "11px Archivo, sans-serif";
    ctx.fillText(label, s.sx + mr + 4, s.sy + 4);
  }
  return mr;
}

// Glowing vehicle marker.
function drawVehicleDot(ctx, sx, sy, { glow = 18, r = 5, color = '#ffffff' } = {}) {
  const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, glow);
  g.addColorStop(0, 'rgba(255,255,255,0.4)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.beginPath(); ctx.arc(sx, sy, glow, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
  ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
}

// ── Presentational components ─────────────────────────────────────────────────
// The canvas is dark (it's space); everything around it uses the site's light
// style, through LAB_UI in components/ui.js. Vehicle, stage and trajectory
// colours are data and come from each page.

// Legend for the panel beside the timeline. `items` = [[color,label],…]; `dot`
// draws round swatches (vehicle parts) instead of lines (trails).
function SimLegend({ title, items, dot, children }) {
  return (
    <React.Fragment>
      <h2 className={LAB_UI.heading}>{title}</h2>
      <ul className="mt-3 space-y-2 text-sm">
        {items.map(([color, label]) => (
          <li key={label} className="flex items-center gap-2.5">
            {/* the ring keeps the near-white parts visible on the light panel */}
            <span className={dot ? 'h-3 w-3 shrink-0 rounded-full ring-1 ring-ink/40' : 'h-1 w-5 shrink-0'} style={{ background: color }} />
            {label}
          </li>
        ))}
      </ul>
      {children && <p className={LAB_UI.caption + ' mt-4 text-pretty'}>{children}</p>}
    </React.Fragment>
  );
}

// ── Base simulation shell ─────────────────────────────────────────────────────
// Props:
//   phases   [{id,label,t,desc}]            mission timeline (required)
//   tEnd     number                         mission length, seconds (required)
//   draw     (ctx, {W,H,t,view}) => void    page's canvas renderer (required)
//   views    [{id,label}]                   view toggle (optional)
//   defaultView, defaultSpeed               initial selections
//   speeds   [number]                       sim-seconds per real second (1 = real time)
//   speedLabel (s)=>string, speedNote       speed button label / caption
//   legend   (view)=>node                   legend panel content (optional)
//   ready    bool                           false ⇒ "Computing…" overlay + Play disabled
//   width,height,canvasBg
function RocketrySim({
  phases, tEnd, draw,
  views = null, defaultView,
  speeds = [1, 10, 100, 1000], defaultSpeed,
  speedLabel = (s) => (s >= 1000 ? `${s / 1000}k×` : `${s}×`), speedNote,
  legend = null,
  ready = true, width = 900, height = 520, canvasBg = '#05050f',
}) {
  const canvasRef = React.useRef(null);
  const animRef   = React.useRef(null);
  const [simTime, setSimTime] = React.useState(0);
  const [playing, setPlaying] = React.useState(false);
  const [speed,   setSpeed]   = React.useState(defaultSpeed != null ? defaultSpeed : speeds[0]);
  const [view,    setView]    = React.useState(defaultView != null ? defaultView : (views ? views[0].id : 'default'));

  const tNow = clamp(simTime, 0, tEnd);
  let phase = phases[0];
  for (const p of phases) if (tNow >= p.t) phase = p;

  // Wall-clock playback: advance simTime by (real seconds × speed).
  React.useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000);  // clamp tab-stall jumps
      last = now;
      setSimTime(prev => {
        const next = prev + dt * speed;
        if (next >= tEnd) { setPlaying(false); return tEnd; }
        return next;
      });
      animRef.current = requestAnimationFrame(step);
    };
    animRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animRef.current);
  }, [playing, speed, tEnd]);

  // Hand the canvas to the page's renderer every frame.
  React.useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    draw(cv.getContext('2d'), { W: cv.width, H: cv.height, t: tNow, view });
  }, [simTime, view, draw, ready, tEnd]);

  // One option in a button group (speed / view).
  const option = (active, onClick, text) => (
    <button key={text} onClick={onClick} aria-pressed={active}
      className={(active ? LAB_UI.segmentItemActive : LAB_UI.segmentItem) + ' whitespace-nowrap tabular-nums'}>{text}</button>
  );

  return (
    <div>
      <div className="relative overflow-hidden rounded-picture" style={{ background: canvasBg }}>
        <canvas ref={canvasRef} width={width} height={height} className="block w-full" />
        {!ready && <div className="absolute inset-0 flex items-center justify-center text-pad">Computing trajectory…</div>}
      </div>

      {/* Scrubber */}
      <div className="mt-4 flex items-center gap-3 whitespace-nowrap text-sm tabular-nums">
        <span>{fmtMissionTime(0)}</span>
        <input type="range" min={0} max={tEnd} step={1} value={tNow} aria-label="Mission time"
          onChange={e => { setSimTime(Number(e.target.value)); setPlaying(false); }} className={LAB_UI.range + ' min-w-0'} />
        <span>{fmtMissionTime(tEnd)}</span>
      </div>

      {/* Controls */}
      <div className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-4">
        <div className="flex gap-2">
          <button onClick={() => setPlaying(p => !p)} disabled={!ready} className={LAB_UI.btn + ' w-[4.75rem]'}>{playing ? 'Pause' : 'Play'}</button>
          <button onClick={() => { setSimTime(0); setPlaying(false); }} className={LAB_UI.btnSecondary}>Reset</button>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span>Speed</span>
          <div className={LAB_UI.segment}>{speeds.map(s => option(speed === s, () => setSpeed(s), speedLabel(s)))}</div>
          {speedNote && <span className="text-moss">{speedNote}</span>}
        </div>
        {views && views.length > 1 && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span>View</span>
            <div className={LAB_UI.segment}>{views.map(v => option(view === v.id, () => setView(v.id), v.label))}</div>
          </div>
        )}
      </div>

      {/* Status */}
      <div className="mt-10 grid gap-x-8 gap-y-2 md:grid-cols-12">
        <p className="whitespace-nowrap text-2xl font-bold tracking-[-0.02em] tabular-nums md:col-span-4 lg:col-span-3">{fmtMissionTime(tNow)}</p>
        <div className="md:col-span-8 lg:col-span-9">
          <p className="text-2xl font-bold tracking-[-0.02em]">{phase.label}</p>
          <p className="mt-1.5 max-w-[34rem] text-pretty leading-relaxed text-moss md:min-h-[3.25rem]">{phase.desc}</p>
        </div>
      </div>

      {/* Timeline + legend */}
      <div className={'mt-10 grid gap-x-8 gap-y-8 ' + (legend ? 'md:grid-cols-[minmax(0,1fr)_17rem]' : '')}>
        <div className="min-w-0">
          <h2 className={LAB_UI.heading}>Jump to</h2>
          <div className="mt-3 grid gap-x-4 gap-y-0.5 sm:grid-cols-2">
            {phases.map(ph => {
              const active = ph.id === phase.id;
              return (
                <button key={ph.id} onClick={() => { setSimTime(ph.t); setPlaying(false); }} aria-pressed={active}
                  className={'flex items-baseline justify-between gap-3 rounded px-2.5 py-1.5 text-left text-sm ' +
                    (active ? 'bg-ink text-white' : 'hover:bg-pad ' + (tNow >= ph.t ? 'text-ink' : 'text-moss'))}>
                  <span>{ph.label}</span>
                  <span className="whitespace-nowrap tabular-nums">{fmtMissionTime(ph.t)}</span>
                </button>
              );
            })}
          </div>
        </div>
        {legend && <div className={LAB_UI.panel + ' self-start'}>{legend(view)}</div>}
      </div>
    </div>
  );
}
