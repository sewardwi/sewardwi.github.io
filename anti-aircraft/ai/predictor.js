// Learned trajectory predictor (in-browser ONNX inference).
//
// Loads models/predictor.onnx (exported by training/export_onnx.py) and runs it
// with onnxruntime-web. Maintains a ring buffer of recent plane positions, and
// predicts a future path expressed as absolute pixel positions.
//
// Designed to degrade gracefully: if onnxruntime-web or the model file is
// missing (e.g. you haven't trained yet), status() reports not-ready and the
// turret falls back to the analytic constant-velocity intercept.
//
// Inference is async; the 60 Hz loop stays synchronous. The game pushes samples
// every step and calls maybePredict() (throttled); the turret reads the latest
// cached path via getPath().
//
// Global: window.Predictor

(function () {
  let meta = null;        // {hist, horizon, scale, dt, input_name, output_name}
  let session = null;
  let ready = false;
  let statusMsg = 'not loaded';

  const history = [];     // recent absolute positions {x,y}, newest last
  let path = null;        // cached prediction: array of absolute {x,y}, index i => t=(i+1)*dt
  let busy = false;
  let sinceLast = 0;
  const PREDICT_EVERY = 3; // run inference every N samples (~20 Hz)

  async function init(modelBase) {
    try {
      if (typeof ort === 'undefined') { statusMsg = 'onnxruntime-web not loaded'; return; }
      // Let ORT fetch its wasm from the same CDN the script came from.
      ort.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web/dist/';

      const metaResp = await fetch(`${modelBase}/meta.json`, { cache: 'no-cache' });
      if (!metaResp.ok) { statusMsg = 'no model (train first)'; return; }
      meta = await metaResp.json();

      session = await ort.InferenceSession.create(`${modelBase}/predictor.onnx`);
      ready = true;
      statusMsg = 'ready';
    } catch (e) {
      statusMsg = 'no model (train first)';
      ready = false;
    }
  }

  function pushSample(x, y) {
    history.push({ x, y });
    const cap = (meta ? meta.hist : 24) + 4;
    while (history.length > cap) history.shift();
    sinceLast += 1;
  }

  function maybePredict() {
    if (!ready || busy) return;
    if (history.length < meta.hist) return;
    if (sinceLast < PREDICT_EVERY) return;
    sinceLast = 0;
    run(); // fire and forget; updates `path` when done
  }

  async function run() {
    busy = true;
    try {
      const { hist, horizon, scale, input_name, output_name } = meta;
      const anchor = history[history.length - 1];
      const buf = new Float32Array(hist * 2);
      for (let i = 0; i < hist; i++) {
        const p = history[history.length - hist + i];
        buf[i * 2] = (p.x - anchor.x) / scale;
        buf[i * 2 + 1] = (p.y - anchor.y) / scale;
      }
      const input = new ort.Tensor('float32', buf, [1, hist, 2]);
      const out = await session.run({ [input_name]: input });
      const data = out[output_name].data;

      const newPath = new Array(horizon);
      for (let i = 0; i < horizon; i++) {
        newPath[i] = { x: anchor.x + data[i * 2] * scale,
                       y: anchor.y + data[i * 2 + 1] * scale };
      }
      path = newPath;
    } catch (e) {
      ready = false;
      statusMsg = 'inference error';
    } finally {
      busy = false;
    }
  }

  function getPath() { return ready ? path : null; }
  function isReady() { return ready; }
  function status() { return statusMsg; }
  function reset() { history.length = 0; path = null; }

  window.Predictor = { init, pushSample, maybePredict, getPath, isReady, status, reset };
})();
