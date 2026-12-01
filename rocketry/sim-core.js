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
    ctx.fillStyle = 'rgba(210,205,195,0.78)'; ctx.font = "11px 'Geist Mono', ui-monospace, monospace";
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

// ── Shared UI styles + presentational components ──────────────────────────────
// Dark "mission control" chrome in the site's dark palette (the zinc-on-#0a0a14
// tokens of the dark navbar/footer): hairline cards, Geist for UI text, Geist
// Mono for labels, numbers and timestamps. Orange (#f97316, the rocketry lab
// accent) marks UI state only. Vehicle, stage and trajectory colours are data
// and come from each page. Colours that change on hover live in Tailwind
// classes, because an inline style would win over the :hover rule.
const panelBox  = { background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px' };
const eyebrow   = {
  fontFamily: "'Geist Mono', ui-monospace, monospace", fontSize: '11px', lineHeight: '16px',
  color: '#71717a', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '12px',
};

// Card section used by the technical write-ups under a simulation.
function Section({ title, children }) {
  return (
    <section className="p-5 sm:p-7" style={{ ...panelBox, marginTop: '16px' }}>
      <h2 style={{ fontSize: '18px', lineHeight: '26px', fontWeight: 600, letterSpacing: '-0.015em', color: '#f4f4f5', marginBottom: '12px' }}>{title}</h2>
      {children}
    </section>
  );
}

function SpecTable({ rows }) {
  return (
    <table style={{ width: '100%', fontSize: '13px', color: '#a1a1aa', borderCollapse: 'collapse' }}>
      <tbody>
        {rows.map(([k, v], i) => (
          <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
            <td style={{ padding: '9px 12px 9px 0', color: '#71717a', verticalAlign: 'top', width: '40%' }}>{k}</td>
            <td style={{ padding: '9px 0', color: '#e4e4e7' }}>{v}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// Standard trail-colour legend body (for the legend panel). `items` = [[color,label],…].
function TrailLegend({ title = 'Trail Colors', items }) {
  return (
    <React.Fragment>
      <div style={eyebrow}>{title}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {items.map(([color, label]) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '18px', height: '3px', borderRadius: '9999px', background: color, flexShrink: 0 }} />
            <span style={{ fontSize: '12px', lineHeight: '16px', color: '#a1a1aa' }}>{label}</span>
          </div>
        ))}
      </div>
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
//   legend   [[color,label]] | (view)=>node legend panel content (optional)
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

  const MONO = "'Geist Mono', ui-monospace, monospace";
  const label = { fontFamily: MONO, fontSize: '11px', lineHeight: '16px', color: '#71717a', textTransform: 'uppercase', letterSpacing: '0.12em' };
  // Segmented-control track. Wraps on very narrow screens; the 18px radius is a
  // full pill on one row and a rounded box if it wraps.
  const segment = {
    display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', gap: '2px', padding: '3px', maxWidth: '100%',
    borderRadius: '18px', border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)',
  };
  const icon = { width: 12, height: 12, viewBox: '0 0 12 12', 'aria-hidden': true, style: { flexShrink: 0 } };

  // One option in a segmented control (speed / view).
  const pill = (active, onClick, text, mono) => (
    <button onClick={onClick} aria-pressed={active}
      className={active ? 'text-zinc-50' : 'text-zinc-400 transition-colors hover:bg-white/[0.05] hover:text-zinc-100'}
      style={{
        padding: '5px 10px', borderRadius: '9999px', border: 'none', cursor: 'pointer', whiteSpace: 'nowrap',
        fontSize: '12px', lineHeight: '16px', fontWeight: 500, fontFamily: mono ? MONO : undefined,
        background: active ? 'rgba(255,255,255,0.1)' : undefined,
        boxShadow: active ? 'inset 0 0 0 1px rgba(255,255,255,0.06)' : undefined,
      }}>{text}</button>
  );

  const legendBody = typeof legend === 'function' ? legend(view)
                   : Array.isArray(legend) ? <TrailLegend items={legend} />
                   : legend;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {/* Canvas */}
      <div style={{ position: 'relative', overflow: 'hidden', borderRadius: '16px',
        border: '1px solid rgba(255,255,255,0.08)', background: canvasBg }}>
        <canvas ref={canvasRef} width={width} height={height}
          style={{ width: '100%', background: canvasBg, display: 'block' }} />
        {!ready && (
          <div style={{ ...label, position: 'absolute', inset: 0, display: 'flex', alignItems: 'center',
            justifyContent: 'center', color: '#a1a1aa' }}>Computing trajectory…</div>
        )}
      </div>

      {/* Controls */}
      <div style={{ ...panelBox, padding: '16px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button onClick={() => setPlaying(p => !p)} disabled={!ready}
              className="cursor-pointer bg-white text-[#0a0a14] transition-colors hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white"
              style={{
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', minWidth: '104px',
                padding: '8px 18px', borderRadius: '9999px', border: 'none', fontSize: '14px', lineHeight: '20px', fontWeight: 500,
              }}>
              {playing
                ? <svg {...icon}><rect x="2.25" y="1.5" width="2.5" height="9" rx="0.75" fill="currentColor" /><rect x="7.25" y="1.5" width="2.5" height="9" rx="0.75" fill="currentColor" /></svg>
                : <svg {...icon}><path d="M3.25 1.9v8.2a.7.7 0 0 0 1.06.6l6.8-4.1a.7.7 0 0 0 0-1.2l-6.8-4.1a.7.7 0 0 0-1.06.6z" fill="currentColor" /></svg>}
              {playing ? 'Pause' : 'Play'}
            </button>

            <button onClick={() => { setSimTime(0); setPlaying(false); }}
              className="border border-white/[0.12] text-zinc-200 transition-colors hover:border-white/25 hover:bg-white/[0.04] hover:text-white"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '7px', padding: '7px 16px', borderRadius: '9999px',
                background: 'transparent', cursor: 'pointer', fontSize: '14px', lineHeight: '20px', fontWeight: 500,
              }}>
              <svg {...icon} fill="none"><path d="M2.6 6.4A3.5 3.5 0 1 0 3.7 3.3M2.4 1.6v2.2h2.2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
              Reset
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 10px' }}>
            <span style={label}>Speed</span>
            <div style={segment}>
              {speeds.map(s => (
                <React.Fragment key={s}>{pill(speed === s, () => setSpeed(s), speedLabel(s), true)}</React.Fragment>
              ))}
            </div>
            {speedNote && <span style={{ fontFamily: MONO, fontSize: '11px', lineHeight: '16px', color: '#71717a' }}>{speedNote}</span>}
          </div>

          {views && views.length > 1 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 10px' }}>
              <span style={label}>View</span>
              <div style={segment}>
                {views.map(v => (
                  <React.Fragment key={v.id}>{pill(view === v.id, () => setView(v.id), v.label, false)}</React.Fragment>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Scrubber */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '16px' }}>
          <span style={{ fontFamily: MONO, fontSize: '11px', color: '#71717a', whiteSpace: 'nowrap' }}>{fmtMissionTime(0)}</span>
          <input type="range" min={0} max={tEnd} step={1} value={tNow} aria-label="Mission time"
            onChange={e => { setSimTime(Number(e.target.value)); setPlaying(false); }}
            style={{ flex: 1, minWidth: 0, accentColor: '#f97316', colorScheme: 'dark', cursor: 'pointer' }} />
          <span style={{ fontFamily: MONO, fontSize: '11px', color: '#71717a', whiteSpace: 'nowrap' }}>{fmtMissionTime(tEnd)}</span>
        </div>
      </div>

      {/* Status */}
      <div className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-[180px_minmax(0,1fr)_minmax(0,2fr)]"
        style={{ ...panelBox, padding: '18px 20px' }}>
        <div>
          <div style={{ ...eyebrow, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className={playing ? 'soft-pulse' : undefined} style={{ width: '6px', height: '6px', borderRadius: '9999px',
              flexShrink: 0, background: playing ? '#f97316' : '#52525b' }} />
            Mission Time
          </div>
          <div style={{ fontFamily: MONO, fontSize: '22px', lineHeight: '28px', fontWeight: 500, letterSpacing: '-0.02em',
            color: '#f4f4f5', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{fmtMissionTime(tNow)}</div>
        </div>
        <div>
          <div style={eyebrow}>Phase</div>
          <div style={{ fontSize: '15px', lineHeight: '24px', fontWeight: 600, letterSpacing: '-0.01em', color: '#f4f4f5' }}>{phase.label}</div>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <div style={eyebrow}>Status</div>
          <div style={{ fontSize: '13px', lineHeight: '1.6', color: '#a1a1aa' }}>{phase.desc}</div>
        </div>
      </div>

      {/* Timeline + Legend */}
      <div className={legendBody ? 'grid gap-3 md:grid-cols-[minmax(0,1fr)_240px]' : 'grid gap-3'}>
        <div style={{ ...panelBox, padding: '16px', minWidth: 0 }}>
          <div style={{ ...eyebrow, display: 'flex', justifyContent: 'space-between', gap: '12px', padding: '0 4px' }}>
            <span>Mission Timeline</span>
            <span style={{ color: '#52525b' }}>Click to jump</span>
          </div>
          <div className="grid gap-0.5 sm:grid-cols-2" style={{ maxHeight: '420px', overflowY: 'auto' }}>
            {phases.map(ph => {
              const past   = tNow >= ph.t;
              const active = ph.id === phase.id;
              return (
                <button key={ph.id} onClick={() => { setSimTime(ph.t); setPlaying(false); }}
                  className={active ? undefined : 'transition-colors hover:bg-white/[0.04]'}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '10px', width: '100%',
                    padding: '7px 10px', borderRadius: '10px', border: 'none', textAlign: 'left', cursor: 'pointer',
                    background: active ? 'rgba(255,255,255,0.07)' : undefined,
                    boxShadow: active ? 'inset 0 0 0 1px rgba(255,255,255,0.08)' : undefined,
                  }}>
                  <span style={{ width: '7px', height: '7px', borderRadius: '9999px', flexShrink: 0,
                    background: active ? '#f97316' : past ? 'rgba(249,115,22,0.5)' : '#3f3f46',
                    boxShadow: active ? '0 0 0 3px rgba(249,115,22,0.2)' : undefined }} />
                  <span style={{ flex: 1, minWidth: 0, fontSize: '12.5px', lineHeight: '18px',
                    color: active ? '#f4f4f5' : past ? '#a1a1aa' : '#71717a' }}>{ph.label}</span>
                  <span style={{ fontFamily: MONO, fontSize: '10.5px', lineHeight: '18px', whiteSpace: 'nowrap',
                    color: active ? '#a1a1aa' : '#52525b', fontVariantNumeric: 'tabular-nums' }}>{fmtMissionTime(ph.t)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {legendBody && <div style={{ ...panelBox, padding: '18px' }}>{legendBody}</div>}
      </div>
    </div>
  );
}
