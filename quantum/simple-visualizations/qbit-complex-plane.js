const { useState, useMemo, Fragment } = React;

function QubitVisualization() {
  const [alphaMag, setAlphaMag] = useState(0.8);
  const [alphaPhase, setAlphaPhase] = useState(Math.PI / 6);
  const [betaPhase, setBetaPhase] = useState(Math.PI / 3);

  const { alphaReal, alphaImag, betaMag, betaReal, betaImag } = useMemo(() => {
    const bMag = Math.sqrt(1 - alphaMag * alphaMag);
    return {
      alphaReal: alphaMag * Math.cos(alphaPhase),
      alphaImag: alphaMag * Math.sin(alphaPhase),
      betaMag: bMag,
      betaReal: bMag * Math.cos(betaPhase),
      betaImag: bMag * Math.sin(betaPhase)
    };
  }, [alphaMag, alphaPhase, betaPhase]);

  const width = 260;
  const height = 260;
  const scale = 90;

  const format = (n) => n.toFixed(3);
  const formatComplex = (re, im) => {
    const sign = im >= 0 ? '+' : '-';
    return `${format(re)} ${sign} ${format(Math.abs(im))}i`;
  };

  const ComplexPlane = ({ real, imag, color, label, magnitude }) => {
    const cx = width / 2;
    const cy = height / 2;
    return (
      <svg width={width} height={height} className="block rounded-lg bg-zinc-50 ring-1 ring-zinc-900/[0.08]"
        style={{ fontFamily: "'Geist Mono', ui-monospace, monospace" }}>
        {/* Grid */}
        {[-2, -1, 0, 1, 2].map(i => (
          <React.Fragment key={i}>
            <line x1={cx + i * scale/2} y1={0} x2={cx + i * scale/2} y2={height} stroke="#e4e4e7" strokeWidth="1"/>
            <line x1={0} y1={cy + i * scale/2} x2={width} y2={cy + i * scale/2} stroke="#e4e4e7" strokeWidth="1"/>
          </React.Fragment>
        ))}

        {/* Axes */}
        <line x1={0} y1={cy} x2={width} y2={cy} stroke="#a1a1aa" strokeWidth="2"/>
        <line x1={cx} y1={0} x2={cx} y2={height} stroke="#a1a1aa" strokeWidth="2"/>

        {/* Unit circle */}
        <circle cx={cx} cy={cy} r={scale} fill="none" stroke="#a1a1aa" strokeWidth="1" strokeDasharray="4,4"/>

        {/* Magnitude circle */}
        <circle cx={cx} cy={cy} r={magnitude * scale} fill="none" stroke={color} strokeWidth="1" opacity="0.4"/>

        {/* Vector */}
        <line x1={cx} y1={cy} x2={cx + real * scale} y2={cy - imag * scale} stroke={color} strokeWidth="3"/>
        <circle cx={cx + real * scale} cy={cy - imag * scale} r="6" fill={color}/>

        {/* Labels */}
        <text x={width - 25} y={cy - 10} fill="#71717a" fontSize="12">Re</text>
        <text x={cx + 10} y={20} fill="#71717a" fontSize="12">Im</text>
        <text x={cx + scale - 5} y={cy + 15} fill="#a1a1aa" fontSize="10">1</text>

        {/* Component label */}
        <text x={15} y={25} fill={color} fontSize="16" fontWeight="bold">{label}</text>
        <text x={15} y={45} fill={color} fontSize="11">{formatComplex(real, imag)}</text>
        <text x={15} y={62} fill="#71717a" fontSize="10">|{label}| = {format(magnitude)}</text>
      </svg>
    );
  };

  return (
    <div>
      <h2 className={LAB_UI.title}>Qubit in ℂ² — Both Amplitudes Complex</h2>
      <p className={LAB_UI.lead}>
        |ψ⟩ = α|0⟩ + β|1⟩ where α, β ∈ ℂ and |α|² + |β|² = 1
      </p>

      <div className="mt-6">
        <div className={LAB_UI.stage}>
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_16rem]">
            {/* Two complex planes side by side */}
            <div className="flex flex-wrap items-start justify-center gap-4">
              <ComplexPlane real={alphaReal} imag={alphaImag} color="#2563eb" label="α" magnitude={alphaMag}/>
              <ComplexPlane real={betaReal} imag={betaImag} color="#db2777" label="β" magnitude={betaMag}/>
            </div>

            {/* Controls */}
            <aside className="flex flex-col gap-5">
              <h3 className={LAB_UI.heading}>Controls</h3>
              <label className={LAB_UI.field}>
                <span className={LAB_UI.fieldLabel}>
                  <span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-blue-600" />|α|</span>
                  <span className="font-mono text-xs text-blue-600">{format(alphaMag)}</span>
                </span>
                <input
                  type="range" min="0" max="1" step="0.01" value={alphaMag}
                  onChange={(e) => setAlphaMag(parseFloat(e.target.value))}
                  className={LAB_UI.range}
                />
                <span className={LAB_UI.caption}>|β| auto-adjusts to maintain normalization</span>
              </label>
              <label className={LAB_UI.field}>
                <span className={LAB_UI.fieldLabel}>
                  <span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-blue-600" />arg(α)</span>
                  <span className="font-mono text-xs text-blue-600">{format(alphaPhase)} rad</span>
                </span>
                <input
                  type="range" min="0" max={2 * Math.PI} step="0.01" value={alphaPhase}
                  onChange={(e) => setAlphaPhase(parseFloat(e.target.value))}
                  className={LAB_UI.range}
                />
              </label>
              <label className={LAB_UI.field}>
                <span className={LAB_UI.fieldLabel}>
                  <span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-pink-600" />arg(β)</span>
                  <span className="font-mono text-xs text-pink-600">{format(betaPhase)} rad</span>
                </span>
                <input
                  type="range" min="0" max={2 * Math.PI} step="0.01" value={betaPhase}
                  onChange={(e) => setBetaPhase(parseFloat(e.target.value))}
                  className={LAB_UI.range}
                />
              </label>
            </aside>
          </div>

          {/* State info */}
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className={LAB_UI.panel}>
              <h3 className={LAB_UI.heading}>State Vector</h3>
              <div className={LAB_UI.code + ' mt-3 leading-relaxed'}>
                <span className="text-zinc-900">|ψ⟩ = (</span>
                <span className="text-blue-600">{formatComplex(alphaReal, alphaImag)}</span>
                <span className="text-zinc-900">)|0⟩</span>
                <br/>
                <span className="text-zinc-900 ml-8">+ (</span>
                <span className="text-pink-600">{formatComplex(betaReal, betaImag)}</span>
                <span className="text-zinc-900">)|1⟩</span>
              </div>

              <div className="mt-3 space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-zinc-600">|α|² =</span>
                  <span className="text-blue-600 font-mono">{format(alphaMag * alphaMag)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-600">|β|² =</span>
                  <span className="text-pink-600 font-mono">{format(betaMag * betaMag)}</span>
                </div>
                <div className="flex justify-between border-t border-zinc-900/[0.07] pt-1.5">
                  <span className="text-zinc-600">|α|² + |β|² =</span>
                  <span className="text-green-600 font-mono">1.000 ✓</span>
                </div>
              </div>
            </div>

            <div className={LAB_UI.panel}>
              <h3 className={LAB_UI.heading}>Phase Information</h3>
              <div className="mt-3 space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-zinc-600">arg(α) =</span>
                  <span className="text-blue-600 font-mono">{format(alphaPhase)} rad</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-600">arg(β) =</span>
                  <span className="text-pink-600 font-mono">{format(betaPhase)} rad</span>
                </div>
                <div className="flex justify-between border-t border-zinc-900/[0.07] pt-1.5">
                  <span className="text-zinc-600">Relative phase =</span>
                  <span className="text-purple-600 font-mono">{format(betaPhase - alphaPhase)} rad</span>
                </div>
              </div>
              <p className={LAB_UI.caption + ' mt-3'}>Only the relative phase (arg(β) - arg(α)) is physically observable. Global phase can be absorbed.</p>
            </div>
          </div>

          {/* Mathematical note */}
          <div className={LAB_UI.inset + ' mt-4'}>
            <h3 className={LAB_UI.heading}>Why We Often Write α as Real</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
              Mathematically, α ∈ ℂ. But since |ψ⟩ and e<sup>iγ</sup>|ψ⟩ are physically indistinguishable,
              we can factor out α's phase: |ψ⟩ = e<sup>i·arg(α)</sup>(|α||0⟩ + |β|e<sup>i(arg(β)-arg(α))</sup>|1⟩).
              The global phase e<sup>i·arg(α)</sup> is unobservable, so we conventionally set α ∈ ℝ⁺.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
