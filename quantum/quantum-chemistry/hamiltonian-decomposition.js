var { useState: useStateHDec, useEffect: useEffectHDec, useRef: useRefHDec } = React;

// Pauli matrices (real parts only for visualization)
var PAULI_I = [[1,0],[0,1]];
var PAULI_X = [[0,1],[1,0]];
var PAULI_Y = [[0,0],[0,0]]; // imaginary — show as 0 for heatmap
var PAULI_Z = [[1,0],[0,-1]];
var PAULI_MAP = { I: PAULI_I, X: PAULI_X, Y: PAULI_Y, Z: PAULI_Z };

// Tensor product of two 2x2 matrices
function tensorProduct(a, b) {
  var n = a.length, m = b.length;
  var result = [];
  for (var i = 0; i < n; i++) {
    for (var k = 0; k < m; k++) {
      var row = [];
      for (var j = 0; j < n; j++) {
        for (var l = 0; l < m; l++) {
          row.push(a[i][j] * b[k][l]);
        }
      }
      result.push(row);
    }
  }
  return result;
}

// Molecule Hamiltonian decomposition data
var DECOMP_DATA = {
  H2: {
    label: 'H₂',
    size: 4,
    terms: [
      { label: 'I⊗I', ops: ['I','I'], coeff: -0.8126, group: 0 },
      { label: 'Z⊗I', ops: ['Z','I'], coeff: 0.1713, group: 0 },
      { label: 'I⊗Z', ops: ['I','Z'], coeff: 0.1713, group: 0 },
      { label: 'Z⊗Z', ops: ['Z','Z'], coeff: 0.1686, group: 0 },
      { label: 'X⊗X', ops: ['X','X'], coeff: 0.0454, group: 1 },
    ],
    groups: [
      { label: 'QWC Group 1', color: '#818cf8', indices: [0,1,2,3], desc: 'All diagonal — simultaneously measurable in Z-basis' },
      { label: 'QWC Group 2', color: '#f59e0b', indices: [4], desc: 'Off-diagonal — requires X-basis measurement' },
    ]
  },
  LiH: {
    label: 'LiH',
    size: 16,
    terms: [
      { label: 'IIII', ops: ['I','I','I','I'], coeff: -7.498, group: 0 },
      { label: 'ZIII', ops: ['Z','I','I','I'], coeff: 0.182, group: 0 },
      { label: 'IZII', ops: ['I','Z','I','I'], coeff: 0.182, group: 0 },
      { label: 'ZZII', ops: ['Z','Z','I','I'], coeff: 0.121, group: 0 },
      { label: 'IIZZ', ops: ['I','I','Z','Z'], coeff: 0.174, group: 0 },
      { label: 'ZIIZ', ops: ['Z','I','I','Z'], coeff: 0.035, group: 0 },
      { label: 'XIXI', ops: ['X','I','X','I'], coeff: 0.045, group: 1 },
      { label: 'YIYI', ops: ['Y','I','Y','I'], coeff: 0.045, group: 2 },
    ],
    groups: [
      { label: 'QWC Group 1', color: '#818cf8', indices: [0,1,2,3,4,5], desc: 'Z/I terms — diagonal, co-measurable' },
      { label: 'QWC Group 2', color: '#f59e0b', indices: [6], desc: 'X-type terms' },
      { label: 'QWC Group 3', color: '#ef4444', indices: [7], desc: 'Y-type terms' },
    ]
  }
};

function HamiltonianDecomposition() {
  var [molecule, setMolecule] = useStateHDec('H2');
  var [activeTermIdx, setActiveTermIdx] = useStateHDec(-1);
  var [animStep, setAnimStep] = useStateHDec(-1);
  var [animPlaying, setAnimPlaying] = useStateHDec(false);
  var timerRef = useRefHDec(null);

  var data = DECOMP_DATA[molecule];

  useEffectHDec(function() {
    setActiveTermIdx(-1);
    setAnimStep(-1);
    setAnimPlaying(false);
  }, [molecule]);

  useEffectHDec(function() {
    if (!animPlaying) {
      clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(function() {
      setAnimStep(function(s) {
        if (s >= data.terms.length - 1) {
          setAnimPlaying(false);
          return s;
        }
        var next = s + 1;
        setActiveTermIdx(next);
        return next;
      });
    }, 800);
    return function() { clearInterval(timerRef.current); };
  }, [animPlaying, data.terms.length]);

  var startAnim = function() {
    setAnimStep(-1);
    setActiveTermIdx(-1);
    setAnimPlaying(true);
  };

  // Build the full Hamiltonian matrix
  var computeTermMatrix = function(term) {
    var mat = PAULI_MAP[term.ops[0]];
    for (var i = 1; i < term.ops.length; i++) {
      mat = tensorProduct(mat, PAULI_MAP[term.ops[i]]);
    }
    return mat.map(function(row) {
      return row.map(function(v) { return v * term.coeff; });
    });
  };

  var fullMatrix = [];
  var size = data.size;
  for (var r = 0; r < size; r++) {
    fullMatrix.push(new Array(size).fill(0));
  }
  data.terms.forEach(function(term) {
    var m = computeTermMatrix(term);
    for (var r = 0; r < size; r++) {
      for (var c = 0; c < size; c++) {
        fullMatrix[r][c] += m[r][c];
      }
    }
  });

  // Active term matrix (if hovering/animating)
  var activeMatrix = null;
  if (activeTermIdx >= 0 && activeTermIdx < data.terms.length) {
    activeMatrix = computeTermMatrix(data.terms[activeTermIdx]);
  }

  // Matrix heatmap renderer
  var cellSize = molecule === 'H2' ? 28 : 14;
  var matW = size * cellSize;
  var maxVal = 0;
  fullMatrix.forEach(function(row) {
    row.forEach(function(v) { maxVal = Math.max(maxVal, Math.abs(v)); });
  });
  if (maxVal === 0) maxVal = 1;

  var valToColor = function(v, max) {
    var norm = v / max;
    if (norm > 0) {
      var g = Math.round(100 + 155 * norm);
      return 'rgb(30, ' + g + ', 80)';
    } else if (norm < 0) {
      var rd = Math.round(100 + 155 * Math.abs(norm));
      return 'rgb(' + rd + ', 30, 60)';
    }
    return '#2B3548';
  };

  return (
    React.createElement('div', null,
      React.createElement('h2', { className: LAB_UI.title }, 'Hamiltonian Decomposition'),
      React.createElement('p', { className: LAB_UI.lead },
        'A molecular Hamiltonian is decomposed into a sum of Pauli strings (tensor products of I, X, Y, Z) for measurement on a quantum computer. ',
        'Terms that commute (qubitwise commuting / QWC) can be measured simultaneously, reducing total measurement circuits needed.'
      ),

      React.createElement('div', { className: 'mt-6' },
        React.createElement('div', { className: LAB_UI.stage },

          // Controls
          React.createElement('div', { className: 'flex flex-wrap items-center gap-x-6 gap-y-3' },
            React.createElement('label', { className: LAB_UI.fieldLabel },
              'Molecule',
              React.createElement('select', {
                value: molecule,
                onChange: function(e) { setMolecule(e.target.value); },
                className: LAB_UI.select
              },
                React.createElement('option', { value: 'H2' }, 'H₂ (4×4, 5 terms)'),
                React.createElement('option', { value: 'LiH' }, 'LiH (16×16, 8 shown)')
              )
            ),
            React.createElement('div', { className: 'flex flex-wrap gap-2' },
              React.createElement('button', {
                onClick: startAnim,
                className: LAB_UI.btn
              }, 'Animate Decomposition'),
              React.createElement('button', {
                onClick: function() { setActiveTermIdx(-1); setAnimStep(-1); setAnimPlaying(false); },
                className: LAB_UI.btnSecondary
              }, 'Show Full H')
            )
          ),

          React.createElement('div', { className: LAB_UI.dark + ' mt-5' },
            React.createElement('div', { className: 'flex flex-col gap-6 md:flex-row md:items-start md:gap-8' },

              // LEFT: Matrix heatmap
              React.createElement('div', null,
                React.createElement('div', { className: LAB_UI.labelOnDark },
                  activeTermIdx >= 0 ? ('Term: ' + data.terms[activeTermIdx].coeff.toFixed(4) + ' × ' + data.terms[activeTermIdx].label) : 'Full Hamiltonian Matrix'
                ),
                React.createElement('svg', {
                  width: matW + 20, height: matW + 20,
                  viewBox: '0 0 ' + (matW + 20) + ' ' + (matW + 20),
                  className: 'mt-2 block h-auto max-w-full tabular-nums'
                },
                  // Matrix cells
                  (activeMatrix || fullMatrix).map(function(row, r) {
                    var maxRef = activeMatrix ? Math.max.apply(null, data.terms.map(function(t) { return Math.abs(t.coeff); })) : maxVal;
                    return row.map(function(val, c) {
                      return React.createElement('rect', {
                        key: r + '-' + c,
                        x: 10 + c * cellSize, y: 10 + r * cellSize,
                        width: cellSize - 1, height: cellSize - 1,
                        fill: valToColor(val, maxRef),
                        rx: 2
                      });
                    });
                  }),
                  // Value labels for small matrices
                  molecule === 'H2' ? (activeMatrix || fullMatrix).map(function(row, r) {
                    return row.map(function(val, c) {
                      if (Math.abs(val) < 0.001) return null;
                      return React.createElement('text', {
                        key: 'v-' + r + '-' + c,
                        x: 10 + c * cellSize + cellSize / 2, y: 10 + r * cellSize + cellSize / 2 + 3,
                        fill: '#F9FAFB', fontSize: '8', textAnchor: 'middle'
                      }, val.toFixed(2));
                    });
                  }) : null
                ),
                // Color legend
                React.createElement('div', { className: 'flex items-center gap-3 mt-2 text-[13px] text-ghost' },
                  React.createElement('span', { className: 'flex items-center gap-1.5' }, React.createElement('span', { className: 'h-2.5 w-2.5', style: { background: 'rgb(220, 30, 60)' } }), 'Negative'),
                  React.createElement('span', { className: 'flex items-center gap-1.5' }, React.createElement('span', { className: 'h-2.5 w-2.5', style: { background: '#2B3548' } }), 'Zero'),
                  React.createElement('span', { className: 'flex items-center gap-1.5' }, React.createElement('span', { className: 'h-2.5 w-2.5', style: { background: 'rgb(30, 200, 80)' } }), 'Positive')
                )
              ),

              // RIGHT: Term list + commuting groups
              React.createElement('div', { className: 'min-w-0 flex-1' },
                React.createElement('div', { className: LAB_UI.labelOnDark }, 'Pauli Term Decomposition'),
                React.createElement('div', { className: 'mt-2 space-y-1' },
                  data.terms.map(function(term, i) {
                    var group = data.groups[term.group];
                    var isActive = activeTermIdx === i;
                    var isRevealed = animStep >= i || animStep === -1;
                    return React.createElement('div', {
                      key: 'term-' + i,
                      className: 'flex items-center gap-2 px-2 py-1 rounded cursor-pointer ' +
                        (isActive ? 'bg-white/[0.06] ring-1 ring-pad' : 'hover:bg-white/[0.04]') +
                        (isRevealed ? '' : ' opacity-20'),
                      onMouseEnter: function() { if (!animPlaying) setActiveTermIdx(i); },
                      onMouseLeave: function() { if (!animPlaying) setActiveTermIdx(-1); },
                    },
                      React.createElement('div', {
                        className: 'w-3 h-3 rounded-sm flex-shrink-0',
                        style: { backgroundColor: group.color }
                      }),
                      React.createElement('span', { className: 'tabular-nums text-mist w-16' }, term.label),
                      React.createElement('span', { className: 'tabular-nums text-ghost' }, term.coeff.toFixed(4)),
                      isActive ? React.createElement('span', { className: 'ml-2 text-pad' }, '←') : null
                    );
                  })
                ),

                // Commuting groups
                React.createElement('div', { className: LAB_UI.labelOnDark + ' mt-5' }, 'Commuting Groups (QWC)'),
                React.createElement('div', { className: 'mt-2 space-y-2' },
                  data.groups.map(function(group, gi) {
                    return React.createElement('div', {
                      key: 'group-' + gi,
                      className: 'flex items-start gap-2'
                    },
                      React.createElement('div', {
                        className: 'w-3 h-3 rounded-sm flex-shrink-0 mt-0.5',
                        style: { backgroundColor: group.color }
                      }),
                      React.createElement('div', null,
                        React.createElement('div', { className: 'text-[13px] text-mist font-medium' },
                          group.label + ' (' + group.indices.length + ' terms)'
                        ),
                        React.createElement('div', { className: 'text-[13px] text-ghost' }, group.desc)
                      )
                    );
                  })
                ),

                React.createElement('div', { className: 'mt-4 rounded bg-white/[0.06] px-3 py-2' },
                  React.createElement('div', { className: 'text-[13px] text-pad' },
                    'Total measurement circuits needed: ',
                    React.createElement('span', { className: 'font-bold text-white' }, data.groups.length),
                    ' (vs. ', data.terms.length, ' without grouping)'
                  )
                )
              )
            )
          )
        )
      )
    )
  );
}
