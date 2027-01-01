/*
 * How waves did against attention. The numbers are from the repo:
 * outputs/crossover/crossover.json, results/sc09_fsd_table.json and the README.
 */

const SPEED = { // milliseconds per training step on an RTX 4090, one layer, batch of 8
  tokens: [1024, 2048, 4096, 8192, 16384, 32768, 65536],
  attention: [1.561, 1.76, 4.246, 15.005, 55.859, 215.173, 881.726],
  waves: [7.059, 7.407, 6.419, 9.301, 18.767, 38.336, 84.365],
};
const WAVE_INK = '#111827', ATTENTION_INK = '#9CA3AF';

// Distance from real clips or pictures; lower is better.
const QUALITY = [
  {
    title: 'Spoken numbers', metric: 'Fréchet distance from real clips, lower is better',
    note: 'All three trained the same way, without being told the number. With standard conditioning on the noise level instead, plain waves did best: 16.1, against 19.0 upgraded and 27.4 for attention.',
    rows: [
      { name: 'Attention', value: 25.4 },
      { name: 'Waves', value: 16.9, wave: true },
      { name: 'Upgraded waves', value: 14.9, wave: true },
    ],
  },
  {
    title: 'Small photos, CIFAR-10', metric: 'FID, lower is better',
    note: 'A plain wave can’t respond to what’s in the picture, and it lost badly. The upgrades let it, and closed the gap. Attention is shown with the conditioning that suited it best.',
    rows: [
      { name: 'Attention', value: 57.4 },
      { name: 'Waves', value: 85.9, wave: true },
      { name: 'Upgraded waves', value: 55.6, wave: true },
    ],
  },
];

const ms = (v) => (v < 10 ? v.toFixed(1) : Math.round(v).toLocaleString('en-US')) + ' ms';

function SpeedChart() {
  const [at, setAt] = React.useState(null);
  const svgRef = React.useRef(null), boxRef = React.useRef(null);
  const [W, setW] = React.useState(700);
  React.useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(boxRef.current);
    return () => ro.disconnect();
  }, []);
  const H = 360, L = 46, R = 84, T = 16, B = 46, N = SPEED.tokens.length;
  const X = (i) => L + (i / (N - 1)) * (W - L - R), Y = (v) => T + (1 - Math.log10(v) / 3) * (H - T - B);
  const line = (key) => SPEED[key].map((v, i) => `${X(i)},${Y(v)}`).join(' ');
  const move = (e) => {
    const r = svgRef.current.getBoundingClientRect();
    setAt(Math.max(0, Math.min(N - 1, Math.round(((e.clientX - r.left) * W / r.width - L) / (W - L - R) * (N - 1)))));
  };
  const key = (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) { e.preventDefault(); setAt(Math.max(0, Math.min(N - 1, (at === null ? (d > 0 ? -1 : N) : at) + d))); }
  };
  const short = (n) => `${n / 1024}K`;
  const tip = at === null ? null : { left: X(at) / W * 100, right: at > N / 2 };

  return (
    <div ref={boxRef} className="relative">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="block w-full touch-pan-y" tabIndex="0" role="img"
        aria-label="Time per training step against number of tokens. Waves become faster than attention between 4,000 and 8,000 tokens and are ten times faster at 65,000."
        onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)} onKeyDown={key}>
        {[1, 10, 100, 1000].map(v => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} stroke="#E5E7EB" />
            <text x={L - 8} y={Y(v) + 4} textAnchor="end" fontSize="13" fill="#4B5563">{v.toLocaleString('en-US')}</text>
          </g>
        ))}
        {SPEED.tokens.map((n, i) => <text key={n} x={X(i)} y={H - B + 20} textAnchor="middle" fontSize="13" fill="#4B5563">{short(n)}</text>)}
        <text x={(L + W - R) / 2} y={H - 6} textAnchor="middle" fontSize="13" fill="#4B5563">Tokens</text>
        {at !== null && <line x1={X(at)} x2={X(at)} y1={T} y2={H - B} stroke="#9CA3AF" />}
        {[['attention', ATTENTION_INK, 'Attention'], ['waves', WAVE_INK, 'Waves']].map(([k, color, name]) => (
          <g key={k}>
            <polyline points={line(k)} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
            {SPEED[k].map((v, i) => (i === at || i === N - 1) && <circle key={i} cx={X(i)} cy={Y(v)} r="5" fill={color} stroke="#fff" strokeWidth="2" />)}
            <text x={X(N - 1) + 12} y={Y(SPEED[k][N - 1]) + 5} fontSize="14" fontWeight="600" fill="#111827">{name}</text>
          </g>
        ))}
      </svg>
      {tip && (
        <div className="pointer-events-none absolute top-4 w-44 rounded border border-ghost bg-white px-3 py-2 text-[13px]"
          style={{ left: `${tip.left}%`, transform: `translateX(${tip.right ? 'calc(-100% - 12px)' : '12px'})` }}>
          <p className="font-semibold">{SPEED.tokens[at].toLocaleString('en-US')} tokens</p>
          <p className="mt-1 flex justify-between tabular-nums"><span className="text-moss">Attention</span>{ms(SPEED.attention[at])}</p>
          <p className="flex justify-between tabular-nums"><span className="text-moss">Waves</span>{ms(SPEED.waves[at])}</p>
        </div>
      )}
    </div>
  );
}

function QualityBars({ set }) {
  const max = Math.max(...set.rows.map(r => r.value));
  return (
    <div>
      <h4 className={LAB_UI.heading}>{set.title}</h4>
      <p className="text-[13px] text-moss">{set.metric}</p>
      <dl className="mt-3 grid gap-3">
        {set.rows.map(r => (
          <div key={r.name}>
            <dt className="text-[15px]">{r.name}</dt>
            <dd className="mt-1 flex items-center gap-2.5">
              <span className="h-3 rounded-r" style={{ width: `${r.value / max * 82}%`, background: r.wave ? WAVE_INK : ATTENTION_INK }} />
              <span className="text-[15px] tabular-nums">{r.value.toFixed(1)}</span>
            </dd>
          </div>
        ))}
      </dl>
      <p className={LAB_UI.caption + ' mt-3'}>{set.note}</p>
    </div>
  );
}

function Results() {
  return (
    <div>
      <h2 className={LAB_UI.title}>Is it better than attention?</h2>
      <p className={LAB_UI.lead}>
        Sometimes. With the same training, waves made better voices. They made worse pictures, until upgrades that let each
        wave respond to its input brought them level. They’re faster only on long inputs, and they use more memory at every
        length. The clips on this page are 1,024 tokens, where attention is still quicker.
      </p>
      <div className="mt-10 grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div>
          <h3 className={LAB_UI.heading}>Time for one training step, in milliseconds</h3>
          <p className="mb-4 text-[13px] text-moss">One layer on an RTX 4090, against FlashAttention. Both scales are logarithmic.</p>
          <SpeedChart />
          <details className="mt-4 text-[15px]">
            <summary className="cursor-pointer font-semibold">Show the numbers</summary>
            <table className="mt-3 w-full max-w-md text-left tabular-nums">
              <thead><tr className="border-b border-rule text-moss"><th className="py-1.5 font-normal">Tokens</th><th className="font-normal">Attention</th><th className="font-normal">Waves</th></tr></thead>
              <tbody>{SPEED.tokens.map((n, i) => (
                <tr key={n} className="border-b border-rule"><td className="py-1.5">{n.toLocaleString('en-US')}</td><td>{ms(SPEED.attention[i])}</td><td>{ms(SPEED.waves[i])}</td></tr>
              ))}</tbody>
            </table>
          </details>
        </div>
        <div className="grid content-start gap-10">
          <h3 className="sr-only">Quality</h3>
          {QUALITY.map(set => <QualityBars key={set.title} set={set} />)}
        </div>
      </div>
    </div>
  );
}
