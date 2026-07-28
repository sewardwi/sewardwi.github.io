// Training-data recorder.
//
// Logs the plane's true state at each fixed timestep while armed, and exports
// the session as JSON for the offline training pipeline (training/dataset.py
// reads these). Because the game owns the simulation, these labels are exact
// and free — no manual annotation.
//
// Global: window.Recorder

(function () {
  const samples = [];
  let armed = false;

  function arm(on) { armed = on; if (on) samples.length = 0; }
  function isArmed() { return armed; }
  function count() { return samples.length; }

  // Called once per physics step with the plane's true state.
  function push(t, p, v) {
    if (!armed) return;
    samples.push({ t: +t.toFixed(4), x: +p.x.toFixed(2), y: +p.y.toFixed(2),
                   vx: +v.x.toFixed(2), vy: +v.y.toFixed(2),
                   heading: +p.heading.toFixed(4), speed: +p.speed.toFixed(2) });
  }

  function download(meta) {
    const blob = new Blob(
      [JSON.stringify({ meta, samples }, null, 0)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aa-session-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  window.Recorder = { arm, isArmed, count, push, download };
})();
