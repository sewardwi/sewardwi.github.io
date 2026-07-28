// AI Anti-Aircraft Turret — Phase 1 scaffold.
//
// A player-flown plane and a turret with the two constraints that make this an
// interesting AI problem: FINITE projectile speed and a BOUNDED turret slew
// rate. With those, hitting the plane requires leading the target.
//
// The turret can be driven two ways:
//   - Manual: aims toward the mouse, fires on click/hold.
//   - AI (oracle): reads the plane's true state and uses the closed-form
//     constant-velocity intercept (ai/intercept.js) to lead and auto-fire.
//
// The AI mode here is the analytic BASELINE on perfect state. Later phases swap
// the perfect-state read for a vision module (CNN over canvas frames) and the
// constant-velocity math for a learned trajectory predictor. The loop, physics,
// scoring, and overlays below stay the same — only the perception/prediction
// front-ends change.
//
// Written in plain JS (no framework) to keep the 60 Hz loop overhead-free.

(function () {
  // ---- Config -------------------------------------------------------------
  const W = 960;
  const H = 600;
  const DT = 1 / 60; // fixed physics timestep (seconds) — must match training later

  const PLANE = {
    radius: 12,
    minSpeed: 70,
    maxSpeed: 340,
    accel: 220,      // px/s^2 throttle change
    turnRate: 2.6,   // rad/s
  };

  const TURRET = {
    x: W / 2,
    y: H - 22,
    slewRate: 3.2,        // rad/s — bounded; turret cannot snap instantly
    projectileSpeed: 540, // px/s — finite; bullets take time to arrive
    cooldown: 0.11,       // s between shots (fast fire)
    fireToleranceRad: 0.05,
    muzzle: 26,           // spawn projectiles this far from pivot
  };

  const PROJECTILE = { radius: 3, life: 2.4 };

  // ---- State --------------------------------------------------------------
  const state = {
    plane: { x: W * 0.25, y: H * 0.35, heading: 0, speed: 180, hitFlash: 0 },
    turret: { aim: -Math.PI / 2, cooldownLeft: 0 },
    projectiles: [],
    aiMode: true,
    overlays: true,
    predictorSource: 'const', // 'const' = analytic intercept, 'learned' = ONNX predictor
    lastIntercept: null,
    elapsed: 0,
    shots: 0,
    hits: 0,
  };

  const keys = new Set();
  const mouse = { x: W / 2, y: 0, down: false };

  // ---- Input --------------------------------------------------------------
  function bindInput(canvas) {
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      keys.add(k);
    });
    window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) * (W / r.width);
      mouse.y = (e.clientY - r.top) * (H / r.height);
    });
    canvas.addEventListener('mousedown', () => { mouse.down = true; });
    window.addEventListener('mouseup', () => { mouse.down = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  function planeVelocity(p) {
    return { x: Math.cos(p.heading) * p.speed, y: Math.sin(p.heading) * p.speed };
  }

  // ---- Helpers ------------------------------------------------------------
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  function angleDiff(a, b) {
    let d = a - b;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    return d;
  }

  // ---- Update -------------------------------------------------------------
  function update(dt) {
    state.elapsed += dt;
    updatePlane(dt);
    feedDataConsumers();
    updateTurret(dt);
    updateProjectiles(dt);
    if (state.plane.hitFlash > 0) state.plane.hitFlash -= dt;
  }

  // Push the plane's true state to the recorder and the predictor's history.
  function feedDataConsumers() {
    const p = state.plane;
    const v = planeVelocity(p);
    if (window.Recorder) window.Recorder.push(state.elapsed, p, v);
    if (window.Predictor) {
      window.Predictor.pushSample(p.x, p.y);
      if (state.aiMode && state.predictorSource === 'learned') window.Predictor.maybePredict();
    }
  }

  function updatePlane(dt) {
    const p = state.plane;
    const left = keys.has('arrowleft') || keys.has('a');
    const right = keys.has('arrowright') || keys.has('d');
    const up = keys.has('arrowup') || keys.has('w');
    const down = keys.has('arrowdown') || keys.has('s');

    if (left) p.heading -= PLANE.turnRate * dt;
    if (right) p.heading += PLANE.turnRate * dt;
    if (up) p.speed = clamp(p.speed + PLANE.accel * dt, PLANE.minSpeed, PLANE.maxSpeed);
    if (down) p.speed = clamp(p.speed - PLANE.accel * dt, PLANE.minSpeed, PLANE.maxSpeed);

    const v = planeVelocity(p);
    p.x += v.x * dt;
    p.y += v.y * dt;

    // Wrap around edges (consistent rule for data-gen later).
    if (p.x < 0) p.x += W; else if (p.x > W) p.x -= W;
    if (p.y < 0) p.y += H; else if (p.y > H) p.y -= H;
  }

  function updateTurret(dt) {
    const t = state.turret;
    if (t.cooldownLeft > 0) t.cooldownLeft -= dt;

    let targetAngle;
    let wantFire = false;

    if (state.aiMode) {
      // Oracle state in both cases; the two sources differ in how they predict
      // the future. 'learned' walks the ONNX-predicted path; 'const' uses the
      // closed-form constant-velocity intercept. Learned falls back to const
      // when no model/path is available.
      const sol = solveAim();
      state.lastIntercept = sol;
      if (sol) {
        targetAngle = sol.angle;
        wantFire = Math.abs(angleDiff(targetAngle, t.aim)) < TURRET.fireToleranceRad;
      } else {
        targetAngle = t.aim; // no solution — hold
      }
    } else {
      targetAngle = Math.atan2(mouse.y - TURRET.y, mouse.x - TURRET.x);
      state.lastIntercept = null;
      wantFire = mouse.down;
    }

    // Slew toward the target bearing, respecting the max angular rate.
    const diff = angleDiff(targetAngle, t.aim);
    t.aim += clamp(diff, -TURRET.slewRate * dt, TURRET.slewRate * dt);

    if (wantFire && t.cooldownLeft <= 0) fire();
  }

  // Pick the aim solution for AI mode. Returns {angle, point, t} or null.
  function solveAim() {
    const p = state.plane;
    if (state.predictorSource === 'learned') {
      const path = window.Predictor && window.Predictor.getPath();
      if (path) return interceptAlongPath(path);
      // fall through to constant-velocity if the learned path isn't ready
    }
    return window.Intercept.solve(
      { x: p.x, y: p.y }, planeVelocity(p),
      { x: TURRET.x, y: TURRET.y }, TURRET.projectileSpeed
    );
  }

  // Earliest point on a predicted path that a bullet fired now can reach: the
  // first step i where the distance to path[i] <= projectileSpeed * t_i.
  function interceptAlongPath(path) {
    for (let i = 0; i < path.length; i++) {
      const ti = (i + 1) * DT;
      const dx = path[i].x - TURRET.x;
      const dy = path[i].y - TURRET.y;
      const reach = TURRET.projectileSpeed * ti;
      if (dx * dx + dy * dy <= reach * reach) {
        return { t: ti, point: path[i], angle: Math.atan2(dy, dx) };
      }
    }
    return null;
  }

  function fire() {
    const t = state.turret;
    const dirx = Math.cos(t.aim);
    const diry = Math.sin(t.aim);
    state.projectiles.push({
      x: TURRET.x + dirx * TURRET.muzzle,
      y: TURRET.y + diry * TURRET.muzzle,
      vx: dirx * TURRET.projectileSpeed,
      vy: diry * TURRET.projectileSpeed,
      life: PROJECTILE.life,
    });
    t.cooldownLeft = TURRET.cooldown;
    state.shots += 1;
  }

  function updateProjectiles(dt) {
    const p = state.plane;
    const hitR = PLANE.radius + PROJECTILE.radius;
    const next = [];
    for (const b of state.projectiles) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20) continue;

      const dx = b.x - p.x;
      const dy = b.y - p.y;
      if (dx * dx + dy * dy <= hitR * hitR) {
        state.hits += 1;
        p.hitFlash = 0.18;
        continue; // consume the bullet
      }
      next.push(b);
    }
    state.projectiles = next;
  }

  // ---- Render -------------------------------------------------------------
  function render(ctx) {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, W, H);

    // ground line
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.moveTo(0, H - 6);
    ctx.lineTo(W, H - 6);
    ctx.stroke();

    drawProjectiles(ctx);
    if (state.overlays) drawOverlays(ctx);
    drawPlane(ctx);
    drawTurret(ctx);
  }

  function drawPlane(ctx) {
    const p = state.plane;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.heading);
    ctx.fillStyle = p.hitFlash > 0 ? '#fca5a5' : '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-10, -8);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-10, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawTurret(ctx) {
    const t = state.turret;
    // base
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(TURRET.x, TURRET.y, 14, Math.PI, 2 * Math.PI);
    ctx.fill();
    // barrel
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(TURRET.x, TURRET.y);
    ctx.lineTo(TURRET.x + Math.cos(t.aim) * 30, TURRET.y + Math.sin(t.aim) * 30);
    ctx.stroke();
    ctx.lineWidth = 1;
  }

  function drawProjectiles(ctx) {
    ctx.fillStyle = '#fde047';
    for (const b of state.projectiles) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, PROJECTILE.radius, 0, 2 * Math.PI);
      ctx.fill();
    }
  }

  function drawOverlays(ctx) {
    const p = state.plane;
    const v = planeVelocity(p);

    // plane velocity vector
    ctx.strokeStyle = 'rgba(56,189,248,0.6)';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + v.x * 0.4, p.y + v.y * 0.4);
    ctx.stroke();

    // aim line
    const t = state.turret;
    ctx.strokeStyle = 'rgba(226,232,240,0.25)';
    ctx.beginPath();
    ctx.moveTo(TURRET.x, TURRET.y);
    ctx.lineTo(TURRET.x + Math.cos(t.aim) * 900, TURRET.y + Math.sin(t.aim) * 900);
    ctx.stroke();

    // learned predicted path (ghost trajectory)
    if (state.aiMode && state.predictorSource === 'learned') {
      const path = window.Predictor && window.Predictor.getPath();
      if (path) {
        ctx.strokeStyle = 'rgba(244,114,182,0.5)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        for (let i = 0; i < path.length; i += 3) ctx.lineTo(path[i].x, path[i].y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // predicted intercept marker
    if (state.aiMode && state.lastIntercept) {
      const pt = state.lastIntercept.point;
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pt.x - 7, pt.y - 7); ctx.lineTo(pt.x + 7, pt.y + 7);
      ctx.moveTo(pt.x + 7, pt.y - 7); ctx.lineTo(pt.x - 7, pt.y + 7);
      ctx.stroke();
      ctx.lineWidth = 1;
    }
  }

  // ---- Stats / UI wiring --------------------------------------------------
  let statsEl, modeBtn, overlayBtn;
  let statsAccum = 0;

  let sourceBtn, recordBtn, downloadBtn;

  function refreshStats() {
    if (!statsEl) return;
    const rate = state.shots ? ((state.hits / state.shots) * 100).toFixed(1) : '0.0';
    let src = '';
    if (state.aiMode) {
      if (state.predictorSource === 'learned') {
        const ready = window.Predictor && window.Predictor.isReady();
        src = `   Predictor: ${ready ? 'learned' : 'learned→const (' +
          (window.Predictor ? window.Predictor.status() : 'n/a') + ')'}`;
      } else {
        src = '   Predictor: const-velocity';
      }
    }
    const rec = window.Recorder && window.Recorder.isArmed()
      ? `   ● REC ${window.Recorder.count()}` : '';
    statsEl.textContent =
      `Mode: ${state.aiMode ? 'AI' : 'Manual'}${src}   ` +
      `Shots: ${state.shots}   Hits: ${state.hits}   Hit rate: ${rate}%${rec}`;
  }

  function wireControls() {
    statsEl = document.getElementById('stats');
    modeBtn = document.getElementById('toggle-mode');
    overlayBtn = document.getElementById('toggle-overlay');
    sourceBtn = document.getElementById('toggle-source');
    recordBtn = document.getElementById('toggle-record');
    downloadBtn = document.getElementById('download-data');
    const resetBtn = document.getElementById('reset-stats');

    modeBtn.addEventListener('click', () => {
      state.aiMode = !state.aiMode;
      modeBtn.textContent = state.aiMode ? 'Turret: AI' : 'Turret: Manual';
      refreshStats();
    });
    overlayBtn.addEventListener('click', () => {
      state.overlays = !state.overlays;
      overlayBtn.textContent = state.overlays ? 'Overlays: On' : 'Overlays: Off';
    });
    sourceBtn.addEventListener('click', () => {
      state.predictorSource = state.predictorSource === 'const' ? 'learned' : 'const';
      sourceBtn.textContent = state.predictorSource === 'learned'
        ? 'Predictor: Learned' : 'Predictor: Const-vel';
      refreshStats();
    });
    recordBtn.addEventListener('click', () => {
      const on = !(window.Recorder && window.Recorder.isArmed());
      window.Recorder.arm(on);
      recordBtn.textContent = on ? 'Recording… (stop)' : 'Record';
      recordBtn.classList.toggle('bg-red-600', on);
      recordBtn.classList.toggle('text-white', on);
      refreshStats();
    });
    downloadBtn.addEventListener('click', () => {
      window.Recorder.download({ dt: DT, W, H, field: 'continuous' });
    });
    resetBtn.addEventListener('click', () => {
      state.shots = 0; state.hits = 0; refreshStats();
    });
  }

  // ---- Main loop (fixed timestep, decoupled render) -----------------------
  function start() {
    const canvas = document.getElementById('game');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    bindInput(canvas);
    wireControls();
    if (window.Predictor) window.Predictor.init('/anti-aircraft/models');
    refreshStats();

    let last = performance.now();
    let acc = 0;

    function frame(now) {
      acc += (now - last) / 1000;
      last = now;
      // clamp to avoid spiral-of-death after tab is backgrounded
      if (acc > 0.25) acc = 0.25;
      while (acc >= DT) {
        update(DT);
        acc -= DT;
      }
      render(ctx);

      statsAccum += 1;
      if (statsAccum >= 10) { refreshStats(); statsAccum = 0; }

      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
