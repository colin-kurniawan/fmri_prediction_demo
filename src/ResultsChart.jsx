import React, { useState, useId, useLayoutEffect, useRef } from 'react';
const motionCSS = `
  @keyframes results-enter { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
  .results-enter { animation: results-enter 240ms ease-out both; }
  .results-controls button { transition: background-color 180ms ease, color 180ms ease, border-color 180ms ease, box-shadow 180ms ease; }
  .results-bar { transition: width 520ms cubic-bezier(.2,.75,.25,1), left 520ms cubic-bezier(.2,.75,.25,1), background-color 180ms ease; }
  .results-marker { transition: transform 180ms ease-out; }
  .results-dot { transition: r 180ms ease-out; }
  @media (prefers-reduced-motion: reduce) {
    .results-enter { animation: none; }
    .results-controls button, .results-bar, .results-marker, .results-dot { transition: none; }
  }
`;
// Interpolate the plotted values rather than fading or remounting the SVG.
// Restart from the currently displayed frame when a control changes mid-animation.
export function useTween(target) {
  const signature = JSON.stringify(target);
  const [shown, setShown] = useState(target);
  const current = useRef(target);
  useLayoutEffect(() => {
    const end = JSON.parse(signature);
    const start = current.current;
    let request;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      current.current = end;
      setShown(end);
      return;
    }
    const begin = performance.now();
    const tick = now => {
      const t = Math.min(1, (now - begin) / 520);
      const ease = t * t * (3 - 2 * t);
      const frame = Object.fromEntries(Object.entries(end).map(([key, value]) => [key,
        typeof start[key] === 'number' ? start[key] + (value - start[key]) * ease : value
      ]));
      current.current = t === 1 ? end : frame;
      setShown(current.current);
      if (t < 1)
        request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [signature]);
  return shown;
}
export const colors = ['#925337', '#446e93', '#367e73', '#755692', '#ad791d', '#b54b67', '#53616e', '#697d36'];
export function Choices({ label, value, onChange, options }) {
  return <fieldset className="my-3 results-controls">
    <legend className="mb-2 text-sm font-semibold">
      {label}
    </legend>
    <div className="flex flex-wrap gap-2">
      {options.map(v => <button type="button" key={v} aria-pressed={value === v} onClick={() => onChange(v)} className={value === v ? '!bg-[#925337] !text-white' : ''}>
        {v}
      </button>)}
    </div>
  </fieldset>;
}
export function Frame({ title, description, children, original }) {
  const [mode, setMode] = useState('interactive');
  return (<div className="my-5 min-w-0 results-controls">
    <style>
      {motionCSS}
    </style>
    <div role="group" aria-label={title ? `${title}: figure view` : "Figure view"} className="mb-3 flex flex-wrap gap-2">
      {[
        { id: 'interactive', label: 'Explore results' },
        { id: 'original', label: 'Paper figure' },
      ].map(({ id, label }) => (<button key={id} type="button" aria-pressed={mode === id} onClick={() => setMode(id)} className={mode === id ? '!bg-[#925337] !text-white' : ''}>
        {label}
      </button>))}
    </div>
    <div key={mode} className="results-enter">
      {mode === 'original' ? original : (<figure className="evidence paper-figure" aria-label={title}>
        {description && (<p className="mb-4 text-sm leading-relaxed text-stone-600">
          {description}
        </p>)}
        {children}
      </figure>)}
    </div>
  </div>);
}
function uncertainty([v, low, high]) {
  return high == null ? ` ± ${low.toFixed(3)}` : ` [${(v - low).toFixed(3)}, ${(v + high).toFixed(3)}]`;
}
export function Chart({ series, labels, index, onChange, sd = false, yLabel = 'Mean temporal Pearson r', domain, neverPosition = 9.4 }) {
  const id = useId();
  const W = 760, H = 320, L = 58, R = 25, T = 20, B = 58;
  const all = series.flatMap(s => s.values.flatMap(([v, e, upper]) => sd && e != null ? [v - e, v + (upper ?? e)] : [v]));
  const targetLo = domain?.[0] ?? Math.min(0, ...all), targetHi = domain?.[1] ?? Math.max(1, ...all);
  const pointKey = (name, i, kind) => JSON.stringify([name, labels[i], kind]);
  const target = { lo: targetLo, hi: targetHi };
  series.forEach(s => s.values.forEach(([v, e, upper], i) => {
    target[pointKey(s.name, i, 'v')] = v;
    if (e != null)
      target[pointKey(s.name, i, 'e')] = e;
    if (upper != null)
      target[pointKey(s.name, i, 'upper')] = upper;
  }));
  const shown = useTween(target);
  const lo = shown.lo ?? targetLo, hi = shown.hi ?? targetHi;
  const plotted = series.map(s => ({
    ...s, values: s.values.map(([v, e, upper], i) => [
      shown[pointKey(s.name, i, 'v')] ?? v,
      e == null ? null : shown[pointKey(s.name, i, 'e')] ?? e,
      upper == null ? null : shown[pointKey(s.name, i, 'upper')] ?? upper
    ])
  }));
  const positions = labels.map(v => v === 'never' ? neverPosition : Math.log2(Number(v)));
  const x = i => L + (positions[i] - positions[0]) * (W - L - R) / Math.max(1, positions.at(-1) - positions[0]);
  const y = v => T + (hi - v) / Math.max(1e-9, hi - lo) * (H - T - B);
  return <div className="my-4 min-w-0">
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full min-w-[420px]" role="img" aria-label={yLabel}>
        <text x={L} y="13" fontSize="12" fill="#57534e">
          {yLabel}
        </text>
        {Array.from({ length: 5 }, (_, i) => lo + (hi - lo) * i / 4).map((v, tick) => <g key={tick}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#dedbd6" />
          <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#57534e">
            {v.toFixed(2)}
          </text>
        </g>)}
        {labels.map((v, i) => !['1', '4', '16', '64', '192', 'never'].includes(v) ? null : <text key={v} x={x(i)} y={H - B + 19} fontSize="10" textAnchor="middle" fill="#57534e">
          {v === 'never' ? 'Never' : v}
        </text>)}
        <text x={(L + W - R) / 2} y={H - 5} textAnchor="middle" fontSize="12" fill="#57534e">Refresh interval H (TR)</text>
        <g className="results-marker" style={{ transform: `translateX(${x(index)}px)` }}>
          <line x1="0" x2="0" y1={T} y2={H - B} stroke="#78716c" strokeDasharray="3 4" />
        </g>
        <g>
          {plotted.map((s, j) => <g key={s.name}>
            {sd && s.values.map(([v, e, upper], i) => e == null ? null : <g key={i} stroke={s.color} opacity=".45">
              <line x1={x(i)} x2={x(i)} y1={y(v - e)} y2={y(v + (upper ?? e))} />
              <line x1={x(i) - 3} x2={x(i) + 3} y1={y(v - e)} y2={y(v - e)} />
              <line x1={x(i) - 3} x2={x(i) + 3} y1={y(v + (upper ?? e))} y2={y(v + (upper ?? e))} />
            </g>)}
            <polyline points={s.values.slice(0, labels.at(-1) === 'never' && !s.stimulusOnly ? -1 : undefined).map(([v], i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke={s.color} strokeWidth="2.3" strokeDasharray={s.dashed ? '6 4' : undefined} />
            {labels.at(-1) === 'never' && !s.stimulusOnly && (<line x1={x(labels.length - 2)} y1={y(s.values.at(-2)[0])} x2={x(labels.length - 1)} y2={y(s.values.at(-1)[0])} stroke={s.color} strokeWidth="2.3" strokeDasharray="2 4" />)}
            {s.values.map(([v, e], i) => <circle className="results-dot" key={labels[i]} cx={x(i)} cy={y(v)} r={i === index ? 5 : 2.7} fill={s.dashed ? 'white' : s.color} stroke={s.color} strokeWidth="1.5">
              <title>
                {s.name}, H=
                {labels[i]}:
                {series[j].values[i][0].toFixed(3)}
                {sd && series[j].values[i][1] != null ? uncertainty(series[j].values[i]) : ''}
              </title>
            </circle>)}
          </g>)}
        </g>
        {labels.map((v, i) => <rect key={v} x={x(i) - 12} y={T} width={24} height={H - T - B} fill="transparent" onClick={() => onChange(i)} style={{ cursor: 'pointer' }} />)}
      </svg>
    </div>
    <label htmlFor={id} className="text-sm font-semibold">Inspect refresh interval:
      {labels[index] === 'never' ? 'Never' : labels[index] + ' TR'}
    </label>
    <input id={id} type="range" min="0" max={labels.length - 1} value={index} onChange={e => onChange(+e.target.value)} className="block w-full accent-[#925337]" />
    <div className="my-3 flex flex-wrap gap-3 text-sm" aria-live="polite">
      {series.map(s => <span key={s.name} style={{ borderLeft: `3px solid ${s.color}`, paddingLeft: 8 }}>
        {s.name}:
        {s.values[index][0].toFixed(3)}
        {sd && s.values[index][1] != null ? uncertainty(s.values[index]) : ''}
      </span>)}
    </div>
  </div>;
}
export function Check({ checked, onChange, children }) {
  return <label className="inline-flex items-center gap-2 text-sm">
    <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} className="accent-[#925337]" />
    {children}
  </label>;
}
export function DataTable({ headers, rows }) {
  return <div className="overflow-x-auto">
    <table className="w-full text-left text-sm">
      <thead>
        <tr>
          {headers.map(h => <th key={h}>
            {h}
          </th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => <tr key={i}>
          {r.map((v, j) => <td key={j}>
            {v}
          </td>)}
        </tr>)}
      </tbody>
    </table>
  </div>;
}
export function Bars({ rows, min = 0, max = 1, label }) {
  return <div className="my-5" aria-label={label}>
    {rows.map(([name, v, e], i) => <div key={name} className="mb-4">
      <div className="flex justify-between gap-2 text-sm">
        <span>
          {name}
        </span>
        <strong>
          {v.toFixed(3)}
          {e != null ? ` ± ${e.toFixed(3)}` : ''}
        </strong>
      </div>
      <div className="relative mt-1 h-5 bg-stone-100">
        <span className="absolute h-full results-bar" style={{ left: `${100 * (Math.min(v, 0) - min) / (max - min)}%`, width: `${100 * Math.abs(v) / (max - min)}%`, background: colors[i % colors.length] }} />
        {min < 0 && <span className="absolute h-full border-l border-stone-600" style={{ left: `${-100 * min / (max - min)}%` }} />}
      </div>
    </div>)}
  </div>;
}
