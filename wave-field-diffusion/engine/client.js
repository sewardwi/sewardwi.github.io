/*
 * Runs the voice model for the page. One global, VoiceEngine:
 *   start()                            downloads the model and starts two workers
 *   weights()                          the model's weights, for drawing its waves
 *   say({ digit, seed, onStep })       makes a clip; resolves to false if another
 *                                      one was started before it finished
 * Needs model.js first.
 */
const VoiceEngine = (() => {
  const STEPS = 20, GUIDANCE = 3, DIR = '/wave-field-diffusion/engine/';
  let files = null, workers = null, current = 0, jobs = 0;

  const fetchFile = async (name) => {
    try {
      const r = await fetch(DIR + name);
      if (!r.ok) throw new Error(r.status);
      return await r.arrayBuffer();
    } catch (e) {
      throw Object.assign(new Error(`${name} didn’t download (${e.message})`), { download: true });
    }
  };
  const download = () => (files = files || Promise.all([fetchFile('model.bin'), fetchFile('kernels.wasm')]));
  const weights = () => download().then(([model]) => WaveModel.readWeights(model));

  function openWorker(model, wasm) {
    const worker = new Worker(DIR + 'worker.js'), waiting = new Map();
    return new Promise((resolve, reject) => {
      const fail = (e) => { reject(e); waiting.forEach(w => w.reject(e)); waiting.clear(); };
      worker.onerror = (e) => fail(new Error(e.message));
      worker.onmessage = ({ data }) => {
        if (data.error) { fail(new Error(data.error)); return; }
        if (data.ready) { resolve({ run }); return; }
        waiting.get(data.id).resolve(data.v);
        waiting.delete(data.id);
      };
      const run = (job) => new Promise((res, rej) => {
        const id = ++jobs;
        waiting.set(id, { resolve: res, reject: rej });
        worker.postMessage({ id, ...job });
      });
      worker.postMessage({ load: { weights: model, wasm } });
    });
  }

  const start = () => (workers = workers
    || download().then(([model, wasm]) => Promise.all([openWorker(model, wasm), openWorker(model, wasm)])));

  async function say({ digit, seed, onStep }) {
    const mine = ++current, stopped = () => mine !== current;
    const [a, b] = await start();
    if (stopped()) return false;
    const predict = (x, t, guess) => Promise.all([a.run({ x, t, guess, y: digit }), b.run({ x, t, guess, y: WaveModel.NO_DIGIT })]);
    const clip = await WaveModel.sample({ seed, steps: STEPS, guidance: GUIDANCE, predict, onStep, stopped });
    return Boolean(clip);
  }

  return { STEPS, start, weights, say };
})();
