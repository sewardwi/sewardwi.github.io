// Arrow of Time Histogram — hook aliases for shared global scope
var { useState: useStateAH, useEffect: useEffectAH, useRef: useRefAH, useCallback: useCallbackAH } = React;

// Box-Muller transform
function randnAH() {
  var u1 = Math.random(), u2 = Math.random();
  return Math.sqrt(-2 * Math.log(Math.max(u1, 1e-10))) * Math.cos(2 * Math.PI * u2);
}

// Phi (normal CDF approximation)
// Standard normal CDF: Φ(x) = (1 + erf(x/√2)) / 2, with erf from
// Abramowitz & Stegun 7.1.26 (max error ~1.5e-7).
function normCDF(x) {
  var z = Math.abs(x) / Math.SQRT2;
  var t = 1 / (1 + 0.3275911 * z);
  var poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  var erf = 1 - poly * Math.exp(-z * z);
  return x >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
}

// For T = tau, mean of ln R_chi ≈ (3 + chi) / 2
// Variance from fluctuation-dissipation: sigma ~ 1.8 (matched to paper Fig 2 histograms)
var SIGMA_LN_R = 1.8;
var KNOWN_MEANS = { '-4': -0.516, '-3': -0.022, '0': 1.524, '1': 2.046 };

function getMean(chi) {
  // Interpolate using paper formula
  return (3 + chi) / 2;
}

function ArrowHistogram() {
  var [chi, setChi] = useStateAH(0);
  var [sampleCount, setSampleCount] = useStateAH(0);
  var [samples, setSamples] = useStateAH([]);
  var [running, setRunning] = useStateAH(false);
  var timerRef = useRefAH(null);
  var BATCH = 500; // samples per tick
  var MAX_SAMPLES = 100000;

  var mean = getMean(chi);
  var forwardFrac = normCDF(mean / SIGMA_LN_R) * 100;
  var backwardFrac = (100 - forwardFrac);

  var resetSamples = useCallbackAH(function() {
    setSamples([]);
    setSampleCount(0);
    setRunning(false);
    clearInterval(timerRef.current);
  }, []);

  useEffectAH(function() { resetSamples(); }, [chi, resetSamples]);

  useEffectAH(function() {
    if (!running) { clearInterval(timerRef.current); return; }
    timerRef.current = setInterval(function() {
      setSamples(function(prev) {
        if (prev.length >= MAX_SAMPLES) { setRunning(false); return prev; }
        var batch = [];
        for (var i = 0; i < BATCH; i++) {
          batch.push(mean + SIGMA_LN_R * randnAH());
        }
        return prev.concat(batch);
      });
      setSampleCount(function(n) { return Math.min(n + BATCH, MAX_SAMPLES); });
    }, 50);
    return function() { clearInterval(timerRef.current); };
  }, [running, mean]);

  // Build histogram bins over [-6, 7], 65 bins
  var BIN_MIN = -6, BIN_MAX = 7, N_BINS = 65;
  var binW = (BIN_MAX - BIN_MIN) / N_BINS;
  var bins = new Array(N_BINS).fill(0);
  samples.forEach(function(s) {
    var idx = Math.floor((s - BIN_MIN) / binW);
    if (idx >= 0 && idx < N_BINS) bins[idx]++;
  });
  var maxBin = Math.max.apply(null, bins) || 1;

  // SVG chart dimensions
  var W = 680, H = 300;
  var pad = { left: 50, right: 20, top: 40, bottom: 40 };
  var plotW = W - pad.left - pad.right;
  var plotH = H - pad.top - pad.bottom;

  var toX = function(v) { return pad.left + ((v - BIN_MIN) / (BIN_MAX - BIN_MIN)) * plotW; };
  var barPxW = plotW / N_BINS;

  // Gaussian overlay
  var gaussPath = [];
  for (var i = 0; i <= 200; i++) {
    var v = BIN_MIN + (i / 200) * (BIN_MAX - BIN_MIN);
    var density = Math.exp(-0.5 * ((v - mean) / SIGMA_LN_R) ** 2) / (SIGMA_LN_R * Math.sqrt(2 * Math.PI));
    var pxH = (density * samples.length * binW / maxBin) * plotH;
    var x = toX(v);
    var y = pad.top + plotH - pxH;
    gaussPath.push((i === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1));
  }

  var chiLabel = chi.toFixed(1);
  var arrowDir = mean > 0.1 ? 'forward' : mean < -0.1 ? 'backward' : 'symmetric';
  var arrowColor = arrowDir === 'forward' ? '#22c55e' : arrowDir === 'backward' ? '#ef4444' : '#fbbf24';

  return (
    React.createElement('div', null,
      React.createElement('h2', { className: LAB_UI.title }, 'Reshaping the Arrow of Time'),
      React.createElement('p', { className: LAB_UI.lead },
        'By applying a feedback Hamiltonian H\u1d32\u02e3 = \u03a7 \u00b7 H\u2098\u2091\u2090\u209b, the paper shows that the "arrow of time" quantifier \u2113\u03c9\u211e\u2093 can be tuned at will. ',
        'Each trajectory produces a value of ln \u211e\u2093; its sign tells you whether time flowed forward (positive) or backward (negative). ',
        'Accumulate trajectories to build the histogram and see how \u03a7 reshapes the distribution.'
      ),

      React.createElement('div', { className: 'mt-6' },
        React.createElement('div', { className: LAB_UI.stage },
          React.createElement('div', { className: 'grid gap-8 lg:grid-cols-[minmax(0,1fr)_16rem]' },
            // Histogram
            React.createElement('div', { className: LAB_UI.dark },
              React.createElement('svg', {
                width: W, height: H, viewBox: '0 0 ' + W + ' ' + H,
                className: 'mx-auto block h-auto w-full'
              },
                React.createElement('rect', { x: pad.left, y: pad.top, width: plotW, height: plotH, fill: '#0A2E22', rx: 4 }),

                // Zero line
                React.createElement('line', {
                  x1: toX(0), y1: pad.top, x2: toX(0), y2: pad.top + plotH,
                  stroke: '#3E6F5A', strokeWidth: 1.5, strokeDasharray: '4,3'
                }),
                React.createElement('text', { x: toX(0) - 6, y: pad.top - 7, fill: '#A9C7B2', fontSize: '11', textAnchor: 'end' }, 'backward'),
                React.createElement('text', { x: toX(0) + 6, y: pad.top - 7, fill: '#A9C7B2', fontSize: '11' }, 'forward'),

                // Mean line
                mean !== 0 ? React.createElement('line', {
                  x1: toX(mean), y1: pad.top, x2: toX(mean), y2: pad.top + plotH,
                  stroke: arrowColor, strokeWidth: 2, strokeDasharray: '6,3'
                }) : null,
                React.createElement('text', {
                  x: toX(mean), y: 14,
                  fill: '#D3E4CB', fontSize: '11', textAnchor: 'middle'
                }, 'mean ' + mean.toFixed(2)),

                // Histogram bars
                bins.map(function(count, i) {
                  if (count === 0) return null;
                  var x = pad.left + i * barPxW;
                  var binCenter = BIN_MIN + (i + 0.5) * binW;
                  var h = (count / maxBin) * plotH;
                  var y = pad.top + plotH - h;
                  var color = binCenter > 0 ? '#22c55e' : '#ef4444';
                  return React.createElement('rect', {
                    key: 'b-' + i, x: x, y: y, width: barPxW, height: h,
                    fill: color, opacity: 0.7
                  });
                }),

                // Gaussian overlay
                sampleCount > 0 ? React.createElement('path', {
                  d: gaussPath.join(' '), fill: 'none',
                  stroke: '#EEF5EA', strokeWidth: 2, opacity: 0.9
                }) : null,

                // X-axis ticks
                [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6].map(function(v) {
                  return React.createElement('g', { key: 'xt-' + v },
                    React.createElement('line', { x1: toX(v), y1: pad.top + plotH, x2: toX(v), y2: pad.top + plotH + 4, stroke: '#86AB96' }),
                    React.createElement('text', { x: toX(v), y: H - pad.bottom + 14, fill: '#A9C7B2', fontSize: '10', textAnchor: 'middle' }, v)
                  );
                }),

                // X-axis label
                React.createElement('text', {
                  x: pad.left + plotW / 2, y: H - 5,
                  fill: '#D3E4CB', fontSize: '11', textAnchor: 'middle'
                }, 'ln \u211e\u2093   (arrow of time quantifier)')
              )
            ),

            // Controls
            React.createElement('aside', { className: 'flex flex-col gap-6' },
              // Chi slider
              React.createElement('label', { className: LAB_UI.field },
                React.createElement('span', { className: LAB_UI.fieldLabel },
                  'Feedback parameter',
                  React.createElement('span', { className: LAB_UI.value }, '\u03a7 = ' + chiLabel)
                ),
                React.createElement('input', {
                  type: 'range', min: '-4', max: '1', step: '0.1', value: chi,
                  onChange: function(e) { setChi(Number(e.target.value)); },
                  className: LAB_UI.range
                }),
                React.createElement('span', { className: 'flex justify-between gap-2 text-xs text-moss' },
                  React.createElement('span', null, '\u03a7 = \u22124 (backward)'),
                  React.createElement('span', null, '\u22123 (sym)'),
                  React.createElement('span', null, '\u03a7 = 1 (forward)')
                )
              ),

              // Arrow direction
              React.createElement('div', { className: LAB_UI.stat },
                React.createElement('p', { className: LAB_UI.statLabel }, 'Arrow Direction'),
                React.createElement('div', { className: LAB_UI.statValue },
                  arrowDir === 'forward' ? '\u25b6 Time Flows Forward' :
                  arrowDir === 'backward' ? '\u25c4 Time Runs Backward' :
                  '\u29d6 Time-Symmetric'
                )
              ),

              // Sampling
              React.createElement('div', { className: 'flex gap-2' },
                React.createElement('button', {
                  onClick: function() { setRunning(!running); },
                  className: LAB_UI.btn + ' flex-1'
                }, running ? 'Pause' : (sampleCount === 0 ? 'Sample Trajectories' : 'Resume')),
                React.createElement('button', {
                  onClick: resetSamples,
                  className: LAB_UI.btnSecondary
                }, 'Reset')
              ),

              React.createElement('div', { className: LAB_UI.stat },
                React.createElement('p', { className: LAB_UI.statLabel }, 'Trajectories'),
                React.createElement('p', { className: 'mt-1 tabular-nums text-lg text-ink' }, sampleCount.toLocaleString())
              )
            )
          ),

          // Info panel
          React.createElement('div', { className: 'mt-6 grid grid-cols-2 gap-x-8 gap-y-5 md:grid-cols-4' },
            React.createElement('div', { className: LAB_UI.stat },
              React.createElement('div', { className: 'text-[13px] text-moss' }, '\u03a7 parameter'),
              React.createElement('div', { className: LAB_UI.statValue }, chiLabel)
            ),
            React.createElement('div', { className: LAB_UI.stat },
              React.createElement('div', { className: 'text-[13px] text-moss' }, 'Mean \u27e8ln \u211e\u2093\u27e9'),
              React.createElement('div', { className: LAB_UI.statValue }, mean.toFixed(3))
            ),
            React.createElement('div', { className: LAB_UI.stat },
              React.createElement('div', { className: 'text-[13px] text-moss' }, 'Forward arrow (ln\u211e > 0)'),
              React.createElement('div', { className: LAB_UI.statValue }, forwardFrac.toFixed(1) + '%')
            ),
            React.createElement('div', { className: LAB_UI.stat },
              React.createElement('div', { className: 'text-[13px] text-moss' }, 'Backward arrow (ln\u211e < 0)'),
              React.createElement('div', { className: LAB_UI.statValue }, backwardFrac.toFixed(1) + '%')
            )
          ),

          // Key insight callout
          React.createElement('div', { className: LAB_UI.inset + ' mt-4 text-sm leading-relaxed text-moss' },
            React.createElement('span', { className: 'font-semibold text-ink' }, 'Key result: '),
            '\u27e8ln \u211e\u2093\u27e9 \u2248 (T/2\u03c4)(3 + \u03a7). ',
            'At \u03a7 = \u22123 the arrow vanishes — forward and backward trajectories are indistinguishable. ',
            'At \u03a7 = \u22124 the arrow inverts: backward-in-time dynamics become more likely than forward ones.'
          )
        )
      )
    )
  );
}
