// Runs the model off the main thread. The page starts two of these, because
// every step needs it twice: once with the digit and once without.
importScripts('model.js');

let model = null;

onmessage = async ({ data }) => {
  try {
    if (data.load) {
      model = await WaveModel.load(data.load.weights, data.load.wasm);
      postMessage({ ready: true });
      return;
    }
    const v = model.forward(data.x, data.t, data.y, data.guess);
    postMessage({ id: data.id, v }, [v.buffer]);
  } catch (e) {
    postMessage({ error: String(e) });
  }
};
