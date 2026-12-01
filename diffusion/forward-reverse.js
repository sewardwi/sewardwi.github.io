var { useState, useEffect, useRef, useCallback } = React;

// Generate a target distribution: a spiral of points
function generateSpiral(nPoints) {
  var points = [];
  for (var i = 0; i < nPoints; i++) {
    var t = (i / nPoints) * 4 * Math.PI;
    var r = 0.05 + (i / nPoints) * 0.38;
    var x = 0.5 + r * Math.cos(t);
    var y = 0.5 + r * Math.sin(t);
    points.push({ x: x, y: y });
  }
  return points;
}

// Generate a smiley face distribution
function generateSmiley(nPoints) {
  var points = [];
  var perPart = Math.floor(nPoints / 4);

  // Face outline
  for (var i = 0; i < perPart; i++) {
    var angle = (i / perPart) * 2 * Math.PI;
    points.push({ x: 0.5 + 0.35 * Math.cos(angle), y: 0.5 + 0.35 * Math.sin(angle) });
  }
  // Left eye
  for (var i = 0; i < Math.floor(perPart / 2); i++) {
    var angle = (i / (perPart / 2)) * 2 * Math.PI;
    points.push({ x: 0.37 + 0.06 * Math.cos(angle), y: 0.38 + 0.06 * Math.sin(angle) });
  }
  // Right eye
  for (var i = 0; i < Math.floor(perPart / 2); i++) {
    var angle = (i / (perPart / 2)) * 2 * Math.PI;
    points.push({ x: 0.63 + 0.06 * Math.cos(angle), y: 0.38 + 0.06 * Math.sin(angle) });
  }
  // Smile (arc)
  for (var i = 0; i < perPart; i++) {
    var angle = (i / perPart) * Math.PI;
    points.push({ x: 0.5 + 0.2 * Math.cos(angle), y: 0.6 + 0.1 * Math.sin(angle) });
  }

  while (points.length < nPoints) {
    var angle = Math.random() * 2 * Math.PI;
    points.push({ x: 0.5 + 0.35 * Math.cos(angle), y: 0.5 + 0.35 * Math.sin(angle) });
  }
  return points.slice(0, nPoints);
}

// Box-Muller for Gaussian random
function gaussRandom() {
  var u1 = Math.random(), u2 = Math.random();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

var DISTRIBUTIONS = {
  spiral: { label: 'Spiral', gen: generateSpiral },
  smiley: { label: 'Smiley Face', gen: generateSmiley },
};

var N_POINTS = 300;
var TOTAL_STEPS = 50;

function ForwardReverse() {
  var [shape, setShape] = useState('spiral');
  var [step, setStep] = useState(0);
  var [direction, setDirection] = useState('forward');
  var [playing, setPlaying] = useState(false);
  var [speed, setSpeed] = useState(1);
  var timerRef = useRef(null);
  var cleanPointsRef = useRef(null);
  var noiseTableRef = useRef(null);
  // The point data lives in refs; bumping this re-renders once it has been
  // (re)generated, so the figure isn't empty on load or after a shape change.
  var [dataVersion, setDataVersion] = useState(0);

  // Generate clean data
  var initData = useCallback(function() {
    var pts = DISTRIBUTIONS[shape].gen(N_POINTS);
    cleanPointsRef.current = pts;

    // Pre-generate noise for each point at each step (deterministic playback)
    var table = [];
    for (var s = 0; s <= TOTAL_STEPS; s++) {
      var noises = [];
      for (var i = 0; i < N_POINTS; i++) {
        noises.push({ dx: gaussRandom(), dy: gaussRandom() });
      }
      table.push(noises);
    }
    noiseTableRef.current = table;
  }, [shape]);

  useEffect(function() {
    initData();
    setStep(0);
    setPlaying(false);
    setDataVersion(function(v) { return v + 1; });
  }, [shape, initData]);

  // Initialize on mount
  useEffect(function() { initData(); }, [initData]);

  var reset = useCallback(function() {
    setPlaying(false);
    setStep(direction === 'forward' ? 0 : TOTAL_STEPS);
  }, [direction]);

  useEffect(function() {
    if (!playing) {
      clearInterval(timerRef.current);
      return;
    }
    var interval = 80 / speed;
    timerRef.current = setInterval(function() {
      setStep(function(s) {
        if (direction === 'forward') {
          if (s >= TOTAL_STEPS) { setPlaying(false); return s; }
          return s + 1;
        } else {
          if (s <= 0) { setPlaying(false); return s; }
          return s - 1;
        }
      });
    }, interval);
    return function() { clearInterval(timerRef.current); };
  }, [playing, speed, direction]);

  // Compute noised points at current step using cumulative noise
  var currentPoints = [];
  if (cleanPointsRef.current && noiseTableRef.current) {
    var clean = cleanPointsRef.current;
    var t = step / TOTAL_STEPS; // 0 = clean, 1 = pure noise
    // Cosine noise schedule: alpha_bar goes from 1 to ~0
    var alphaBar = Math.cos(t * Math.PI / 2) * Math.cos(t * Math.PI / 2);
    var sqrtAlpha = Math.sqrt(alphaBar);
    var sqrtOneMinusAlpha = Math.sqrt(1 - alphaBar);

    for (var i = 0; i < N_POINTS; i++) {
      // Accumulate noise from pre-generated table
      var totalNx = 0, totalNy = 0;
      for (var s = 1; s <= step; s++) {
        totalNx += noiseTableRef.current[s][i].dx;
        totalNy += noiseTableRef.current[s][i].dy;
      }
      // Normalize accumulated noise
      var normFactor = step > 0 ? 1 / Math.sqrt(step) : 0;
      var nx = totalNx * normFactor;
      var ny = totalNy * normFactor;

      currentPoints.push({
        x: sqrtAlpha * clean[i].x + sqrtOneMinusAlpha * nx * 0.25,
        y: sqrtAlpha * clean[i].y + sqrtOneMinusAlpha * ny * 0.25,
      });
    }
  }

  // Canvas dimensions
  var W = 500, H = 500;
  var pad = 20;

  var toCanvasX = function(v) { return pad + v * (W - 2 * pad); };
  var toCanvasY = function(v) { return pad + v * (H - 2 * pad); };

  // Color based on noise level
  var t = step / TOTAL_STEPS;
  var r = Math.round(100 + 155 * t);
  var g = Math.round(100 + 155 * (1 - t));
  var b = Math.round(180);
  var pointColor = 'rgb(' + r + ',' + g + ',' + b + ')';

  // Signal-to-noise ratio for display
  var alphaBar = Math.cos(t * Math.PI / 2) * Math.cos(t * Math.PI / 2);
  var snr = alphaBar > 0.001 ? (10 * Math.log10(alphaBar / (1 - alphaBar + 0.001))).toFixed(1) : '-∞';

  // Labels drawn inside the figure use the site's mono face.
  var figureFont = "'Geist Mono', ui-monospace, monospace";
  var strongClass = 'font-medium text-zinc-900';

  return (
    React.createElement('div', null,
      React.createElement('h2', { className: LAB_UI.title }, 'Forward & Reverse Diffusion'),
      React.createElement('p', { className: LAB_UI.lead },
        'Diffusion models work by learning to reverse a gradual noising process. The ',
        React.createElement('strong', { className: strongClass }, 'forward process'),
        ' adds Gaussian noise over many steps until the data becomes pure noise. The ',
        React.createElement('strong', { className: strongClass }, 'reverse process'),
        ' (denoising) learns to undo each step, recovering structure from noise. ',
        'Watch a 2D point distribution get destroyed and then reconstructed.'
      ),

      React.createElement('div', { className: 'mt-6' },
        React.createElement('div', { className: LAB_UI.stage },
          React.createElement('div', { className: 'grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]' },

            // Point cloud + timestep scrubber
            React.createElement('div', { className: 'mx-auto w-full max-w-[600px]' },
              React.createElement('div', { className: LAB_UI.dark },
                React.createElement('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, className: 'block h-auto w-full' },
                  React.createElement('rect', { x: 0, y: 0, width: W, height: H, fill: '#0f172a', rx: 8 }),

                  // Grid lines
                  [0.25, 0.5, 0.75].map(function(v) {
                    return React.createElement('g', { key: 'grid-' + v },
                      React.createElement('line', { x1: toCanvasX(v), y1: pad, x2: toCanvasX(v), y2: H - pad, stroke: '#1e293b', strokeWidth: 0.5 }),
                      React.createElement('line', { x1: pad, y1: toCanvasY(v), x2: W - pad, y2: toCanvasY(v), stroke: '#1e293b', strokeWidth: 0.5 })
                    );
                  }),

                  // Points
                  currentPoints.map(function(pt, i) {
                    var cx = toCanvasX(pt.x);
                    var cy = toCanvasY(pt.y);
                    // Clamp to visible area
                    cx = Math.max(pad, Math.min(W - pad, cx));
                    cy = Math.max(pad, Math.min(H - pad, cy));
                    return React.createElement('circle', {
                      key: 'pt-' + i,
                      cx: cx, cy: cy, r: 2.5,
                      fill: pointColor, opacity: 0.8
                    });
                  }),

                  // Step label
                  React.createElement('text', { x: W / 2, y: H - 5, fill: '#64748b', fontSize: '11', fontFamily: figureFont, textAnchor: 'middle' },
                    direction === 'forward' ? 'x₀ → xₜ (adding noise)' : 'xₜ → x₀ (denoising)'
                  ),

                  // Arrow showing direction
                  React.createElement('text', {
                    x: W / 2, y: 16, fill: '#94a3b8', fontSize: '12', fontWeight: '500', fontFamily: figureFont, textAnchor: 'middle'
                  }, 't = ' + step + (step === 0 ? ' (clean data)' : step === TOTAL_STEPS ? ' (pure noise)' : ''))
                )
              ),

              // Step slider
              React.createElement('label', { className: LAB_UI.field + ' mt-5' },
                React.createElement('span', { className: LAB_UI.fieldLabel },
                  'Timestep',
                  React.createElement('span', { className: LAB_UI.value }, step + ' / ' + TOTAL_STEPS)
                ),
                React.createElement('input', {
                  type: 'range', min: '0', max: TOTAL_STEPS, step: '1', value: step,
                  onChange: function(e) { setStep(Number(e.target.value)); setPlaying(false); },
                  className: LAB_UI.range
                })
              )
            ),

            // Controls + readouts
            React.createElement('aside', { className: 'mx-auto flex w-full max-w-[600px] flex-col gap-6 lg:max-w-none' },
              React.createElement('div', { className: 'flex gap-2' },
                React.createElement('button', {
                  onClick: function() {
                    if (!playing) {
                      if (direction === 'forward' && step >= TOTAL_STEPS) setStep(0);
                      if (direction === 'reverse' && step <= 0) setStep(TOTAL_STEPS);
                    }
                    setPlaying(!playing);
                  },
                  className: LAB_UI.btn + ' flex-1'
                }, playing ? 'Pause' : 'Play'),
                React.createElement('button', { onClick: reset, className: LAB_UI.btnSecondary }, 'Reset')
              ),

              React.createElement('div', { className: 'grid grid-cols-2 gap-3' },
                React.createElement('label', { className: LAB_UI.field + ' col-span-2' },
                  React.createElement('span', { className: LAB_UI.fieldLabel }, 'Direction'),
                  React.createElement('select', {
                    value: direction,
                    onChange: function(e) {
                      setDirection(e.target.value);
                      setPlaying(false);
                      setStep(e.target.value === 'forward' ? 0 : TOTAL_STEPS);
                    },
                    className: LAB_UI.select
                  },
                    React.createElement('option', { value: 'forward' }, 'Forward (add noise)'),
                    React.createElement('option', { value: 'reverse' }, 'Reverse (denoise)')
                  )
                ),
                React.createElement('label', { className: LAB_UI.field },
                  React.createElement('span', { className: LAB_UI.fieldLabel }, 'Shape'),
                  React.createElement('select', {
                    value: shape,
                    onChange: function(e) { setShape(e.target.value); },
                    className: LAB_UI.select
                  },
                    Object.keys(DISTRIBUTIONS).map(function(k) {
                      return React.createElement('option', { key: k, value: k }, DISTRIBUTIONS[k].label);
                    })
                  )
                ),
                React.createElement('label', { className: LAB_UI.field },
                  React.createElement('span', { className: LAB_UI.fieldLabel }, 'Speed'),
                  React.createElement('select', {
                    value: speed,
                    onChange: function(e) { setSpeed(Number(e.target.value)); },
                    className: LAB_UI.select
                  },
                    React.createElement('option', { value: 0.5 }, '0.5×'),
                    React.createElement('option', { value: 1 }, '1×'),
                    React.createElement('option', { value: 2 }, '2×'),
                    React.createElement('option', { value: 4 }, '4×')
                  )
                )
              ),

              // Readouts
              React.createElement('div', { className: 'grid grid-cols-2 gap-2' },
                React.createElement('div', { className: LAB_UI.stat + ' col-span-2' },
                  React.createElement('p', { className: LAB_UI.statLabel }, 'Process'),
                  React.createElement('p', { className: 'mt-1 text-sm font-semibold ' + (direction === 'forward' ? 'text-red-500' : 'text-green-500') },
                    direction === 'forward' ? 'Forward (noising)' : 'Reverse (denoising)'
                  )
                ),
                React.createElement('div', { className: LAB_UI.stat + ' col-span-2' },
                  React.createElement('p', { className: LAB_UI.statLabel },
                    'Signal Preserved ', React.createElement('span', { className: 'whitespace-nowrap normal-case' }, '(ᾱₜ)')
                  ),
                  React.createElement('p', { className: LAB_UI.statValue }, (alphaBar * 100).toFixed(1) + '%'),
                  React.createElement('div', { className: 'mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-200' },
                    React.createElement('div', {
                      className: 'h-full rounded-full transition-all',
                      style: { width: (alphaBar * 100) + '%', backgroundColor: pointColor }
                    })
                  )
                ),
                React.createElement('div', { className: LAB_UI.stat + ' flex flex-col justify-between' },
                  React.createElement('p', { className: LAB_UI.statLabel },
                    'Noise Level ', React.createElement('span', { className: 'whitespace-nowrap normal-case' }, '(1 - ᾱₜ)')
                  ),
                  React.createElement('p', { className: LAB_UI.statValue }, ((1 - alphaBar) * 100).toFixed(1) + '%')
                ),
                React.createElement('div', { className: LAB_UI.stat + ' flex flex-col justify-between' },
                  React.createElement('p', { className: LAB_UI.statLabel }, 'SNR'),
                  React.createElement('p', { className: LAB_UI.statValue }, snr + ' dB')
                )
              ),

              React.createElement('div', { className: LAB_UI.inset },
                React.createElement('p', { className: LAB_UI.statLabel }, 'The Math'),
                React.createElement('div', { className: 'mt-2 space-y-1 font-mono text-[11px] leading-relaxed text-zinc-800' },
                  React.createElement('div', null, 'q(xₜ|x₀) = N(√ᾱₜ x₀, (1-ᾱₜ)I)'),
                  React.createElement('div', { className: 'font-sans text-zinc-500' }, 'Forward: gradually corrupt'),
                  React.createElement('div', { className: 'pt-1' }, 'p_θ(xₜ₋₁|xₜ) = N(μ_θ, σₜ²I)'),
                  React.createElement('div', { className: 'font-sans text-zinc-500' }, 'Reverse: neural net denoises')
                )
              )
            )
          )
        )
      )
    )
  );
}
