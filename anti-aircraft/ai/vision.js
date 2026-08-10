// Vision perception (in-browser CNN position regression).
//
// Phase 3: instead of reading the plane's true (x,y) — the "oracle" — the turret
// can localize the plane purely from PIXELS. Each physics step we render a
// plane-only, low-res grayscale frame into an offscreen buffer (no projectiles,
// turret, or overlays), keep a short stack of them, and run a CNN (vision.onnx,
// exported by training/export_vision_onnx.py) that regresses the plane's current
// position. Velocity is then finite-differenced from successive estimates.
//
// The render here mirrors training/vision_render.py: the same plane polygon,
// drawn white on black at VIS_SS x the perception resolution and box-downsampled,
// so the browser frames match the synthetic frames the CNN trained on.
//
// Degrades gracefully: if onnxruntime-web or the model is missing, isReady() is
// false and the game keeps using the oracle.
//
// Global: window.Vision

(function () {
  const DT = 1 / 60;          // must match the game loop
  const PREDICT_EVERY = 3;    // run inference every N steps (~20 Hz)

  // Plane polygon in local px — mirrors drawPlane() in game.js and PLANE_POLY.
  const POLY = [[14, 0], [-10, -8], [-6, 0], [-10, 8]];

  let meta = null;   // {w,h,frames,stride,downscale,ss,field_w,field_h,input_name,output_name}
  let session = null;
  let ready = false;
  let statusMsg = 'not loaded';

  let big = null, bigCtx = null;    // supersampled offscreen render target

  const frames = [];   // recent perception frames (Float32Array length w*h), newest last
  let est = null;      // latest position estimate {x,y} in full-res px
  let vel = null;      // smoothed velocity estimate {x,y} px/s
  let prevEst = null;
  let busy = false;
  let sinceLast = 0;
  let estAge = 0;      // physics steps since `est` was produced (for latency comp)

  async function init(modelBase) {
    try {
      if (typeof ort === 'undefined') { statusMsg = 'onnxruntime-web not loaded'; return; }
      ort.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web/dist/';

      const resp = await fetch(`${modelBase}/vision_meta.json`, { cache: 'no-cache' });
      if (!resp.ok) { statusMsg = 'no model (train first)'; return; }
      meta = await resp.json();

      const ss = meta.ss || 3;
      big = document.createElement('canvas');
      big.width = meta.w * ss; big.height = meta.h * ss;
      bigCtx = big.getContext('2d', { willReadFrequently: true });

      session = await ort.InferenceSession.create(`${modelBase}/vision.onnx`);
      ready = true;
      statusMsg = 'ready';
    } catch (e) {
      statusMsg = 'no model (train first)';
      ready = false;
    }
  }

  // Render the plane-only perception frame for the given true plane state and
  // push it into the ring buffer. Called every physics step.
  function pushFrame(plane) {
    if (!ready) return;
    const ss = meta.ss || 3;
    const k = ss / meta.downscale;   // full-res field px -> supersampled canvas px

    bigCtx.setTransform(1, 0, 0, 1, 0, 0);
    bigCtx.fillStyle = '#000';
    bigCtx.fillRect(0, 0, big.width, big.height);
    bigCtx.setTransform(k, 0, 0, k, 0, 0);
    bigCtx.translate(plane.x, plane.y);
    bigCtx.rotate(plane.heading);
    bigCtx.fillStyle = '#fff';
    bigCtx.beginPath();
    bigCtx.moveTo(POLY[0][0], POLY[0][1]);
    for (let i = 1; i < POLY.length; i++) bigCtx.lineTo(POLY[i][0], POLY[i][1]);
    bigCtx.closePath();
    bigCtx.fill();

    // Box-downsample ss x ss blocks to the perception resolution — matches the
    // supersample-and-average in training/vision_render.py (a plain drawImage
    // shrink would bilinear-sample and shift the tiny blob).
    const bw = big.width;
    const bd = bigCtx.getImageData(0, 0, bw, big.height).data;
    const w = meta.w, h = meta.h, ss2 = ss * ss;
    const grey = new Float32Array(w * h);
    for (let py = 0; py < h; py++) {
      for (let px = 0; px < w; px++) {
        let sum = 0;
        for (let dy = 0; dy < ss; dy++) {
          let row = ((py * ss + dy) * bw + px * ss) * 4;   // R of first sub-pixel
          for (let dx = 0; dx < ss; dx++) { sum += bd[row]; row += 4; }
        }
        grey[py * w + px] = sum / (255 * ss2);
      }
    }
    frames.push(grey);
    const cap = (meta.frames - 1) * meta.stride + 3;
    while (frames.length > cap) frames.shift();
    sinceLast += 1;
    if (est) estAge += 1;
  }

  function maybePredict() {
    if (!ready || busy) return;
    const need = (meta.frames - 1) * meta.stride + 1;
    if (frames.length < need) return;
    if (sinceLast < PREDICT_EVERY) return;
    sinceLast = 0;
    run();
  }

  async function run() {
    busy = true;
    try {
      const { w, h, frames: vf, stride, input_name, output_name, field_w, field_h } = meta;
      const buf = new Float32Array(vf * h * w);
      const base = frames.length - 1 - (vf - 1) * stride; // oldest frame index
      for (let f = 0; f < vf; f++) {
        buf.set(frames[base + f * stride], f * h * w);     // oldest -> newest
      }
      const input = new ort.Tensor('float32', buf, [1, vf, h, w]);
      const out = await session.run({ [input_name]: input });
      const d = out[output_name].data;                     // normalized [x,y]
      const p = { x: d[0] * field_w, y: d[1] * field_h };

      if (prevEst) {
        // Actual steps elapsed since the previous estimate (inference may take
        // longer than PREDICT_EVERY), so velocity is scaled correctly.
        const gap = estAge > 0 ? estAge : PREDICT_EVERY;
        const dt = gap * DT;
        const vx = (p.x - prevEst.x) / dt;
        const vy = (p.y - prevEst.y) / dt;
        vel = vel ? { x: vel.x * 0.6 + vx * 0.4, y: vel.y * 0.6 + vy * 0.4 }
                  : { x: vx, y: vy };
      }
      prevEst = p;
      est = p;
      estAge = 0;
    } catch (e) {
      ready = false;
      statusMsg = 'inference error';
    } finally {
      busy = false;
    }
  }

  // Latency-compensated position: the raw estimate is for the frame captured a
  // few steps ago (async inference), so extrapolate forward by velocity * age to
  // where the plane is NOW, then wrap like the true plane. Without this the
  // estimate lags proportionally to plane speed (the dominant tracking error).
  function getPosition() {
    if (!ready || !est) return null;
    if (!vel) return { x: est.x, y: est.y };
    const dt = estAge * DT;
    const W = meta.field_w, H = meta.field_h;
    const x = ((((est.x + vel.x * dt) % W) + W) % W);
    const y = ((((est.y + vel.y * dt) % H) + H) % H);
    return { x, y };
  }
  function getVelocity() { return ready ? vel : null; }
  function isReady() { return ready; }
  function status() { return statusMsg; }
  function reset() { frames.length = 0; est = prevEst = vel = null; estAge = 0; }

  window.Vision = { init, pushFrame, maybePredict, getPosition, getVelocity, isReady, status, reset };
})();
