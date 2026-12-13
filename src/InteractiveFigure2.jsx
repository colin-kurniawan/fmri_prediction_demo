import React, { useState } from 'react';
import { datasets } from './resultsData.js';
import { Frame, Choices, Check, useTween } from './ResultsChart.jsx';

const entries = Object.entries(datasets);
const labels = entries[0][1].pixels.h;
const predictors = ['RR-AR', 'RR-stim', 'TRIBE v2', 'GRU'];
const pixelColor = '#e77500', videoColor = '#087f8c';
const fmt = v => Number.isFinite(v) ? v.toFixed(3) : '—';
const signed = v => Number.isFinite(v) ? (v >= 0 ? '+' : '') + fmt(v) : '—';
// Shared fixed scale includes every saved mean and its reported seed SD.
const extents = entries.flatMap(([, d]) => [d.pixels, d.video].flatMap(input =>
  Object.values(input.series).flatMap(points => points.flatMap(([v, sd]) => [v - (sd ?? 0), v + (sd ?? 0)]))));
const lo = Math.min(0, Math.floor(Math.min(...extents) * 10) / 10);
const hi = Math.max(.1, Math.ceil(Math.max(...extents) * 10) / 10);

function Dumbbell({ name, data, h, selected, showSD }) {
  const models = selected === 'All predictors' ? predictors : [selected];
  const rows = models.map(model => ({ model,
    pixel: data.pixels.series[model]?.[data.pixels.h.indexOf(h)],
    video: data.video.series[model]?.[data.video.h.indexOf(h)] }));
  const target = Object.fromEntries(rows.filter(r => r.pixel && r.video).flatMap(({model,pixel,video}) => [
    [`${model}:p`,pixel[0]], [`${model}:v`,video[0]], [`${model}:ps`,pixel[1]??0], [`${model}:vs`,video[1]??0]]));
  const shown = useTween(target);
  const W=310, L=66, R=257, top=25, rowH=58, bottom=top+rows.length*rowH;
  const x = v => L + (v-lo)/(hi-lo)*(R-L);
  return <section className="min-w-0 border border-stone-200 bg-white p-2 sm:p-3">
    <h4 className="text-sm font-semibold">{name}</h4>
    <svg viewBox={`0 0 ${W} ${bottom+43}`} className="block w-full" role="img" aria-label={`${name}: matched pixel and V-JEPA prediction scores`}>
      {Array.from({length:5},(_,i)=>lo+(hi-lo)*i/4).map((v,i)=><g key={i}>
        <line x1={x(v)} x2={x(v)} y1={top} y2={bottom} stroke="#e7e5e4"/>
        <text x={x(v)} y={bottom+16} fontSize="10" textAnchor="middle" fill="#57534e">{v.toFixed(2)}</text>
      </g>)}
      <text x="286" y="13" textAnchor="middle" fontSize="10" fill="#57534e">Δr</text>
      {rows.map(({model,pixel,video},i)=>{
        const y=top+i*rowH+rowH/2;
        if (!pixel || !video) return <g key={model}><text x={L-6} y={y+3} fontSize="10" textAnchor="end" fill="#57534e">{model}</text><text x={(L+R)/2} y={y+3} fontSize="10" textAnchor="middle" fill="#78716c">Not supplied</text></g>;
        const p=shown[`${model}:p`]??pixel[0], v=shown[`${model}:v`]??video[0];
        return <g key={model}>
          <text x={L-6} y={y+3} fontSize="10" textAnchor="end" fill="#292524">{model}</text>
          <line x1={x(p)} x2={x(v)} y1={y} y2={y} stroke="#b7ada6" strokeWidth="2.5"/>
          {[[p,pixel[1],'ps',pixelColor,-8],[v,video[1],'vs',videoColor,8]].map(([value,sd,key,color,offset])=>{
            if (!showSD || sd==null) return null;
            const e=shown[`${model}:${key}`]??sd, yy=y+offset;
            return <g key={key} stroke={color}><line x1={x(value-e)} x2={x(value+e)} y1={yy} y2={yy}/><line x1={x(value-e)} x2={x(value-e)} y1={yy-3} y2={yy+3}/><line x1={x(value+e)} x2={x(value+e)} y1={yy-3} y2={yy+3}/></g>;
          })}
          <circle cx={x(p)} cy={y} r="4.5" fill={pixelColor} stroke="white"><title>{model} · Pixels {fmt(pixel[0])}{pixel[1]==null?'':` ± ${fmt(pixel[1])} seed SD`}</title></circle>
          <circle cx={x(v)} cy={y} r="4.5" fill={videoColor} stroke="white"><title>{model} · V-JEPA 2 {fmt(video[0])}{video[1]==null?'':` ± ${fmt(video[1])} seed SD`}</title></circle>
          <text x="286" y={y+3} fontSize="10" textAnchor="middle" fill="#292524">{signed(video[0]-pixel[0])}</text>
        </g>;
      })}
      <text x={(L+R)/2} y={bottom+34} textAnchor="middle" fontSize="10" fill="#57534e">Mean temporal Pearson r</text>
    </svg>
    <details className="text-xs"><summary className="cursor-pointer text-stone-600">Exact values</summary>
      <table className="mt-2 w-full text-left text-xs"><thead><tr><th>Model</th><th>Pixels</th><th>V-JEPA</th></tr></thead><tbody>
      {rows.map(({model,pixel,video})=><tr key={model}><td>{model}</td><td>{fmt(pixel?.[0])}{showSD&&pixel?.[1]!=null?` ± ${fmt(pixel[1])}`:''}</td><td>{fmt(video?.[0])}{showSD&&video?.[1]!=null?` ± ${fmt(video[1])}`:''}</td></tr>)}
      </tbody></table>
    </details>
  </section>;
}

export default function InteractiveFigure2({ children }) {
  const [selected,setSelected]=useState('All predictors');
  const [h,setH]=useState('32');
  const [showSD,setShowSD]=useState(false);
  return <Frame title="Compare visual representations" original={children}>
    <Choices label="Predictor · applies to all datasets" value={selected} onChange={setSelected} options={['All predictors',...predictors]}/>
    <label className="my-3 block text-sm font-semibold">Refresh interval: {h==='never'?'Never':`${h} TR`}
      <input type="range" min="0" max={labels.length-1} value={labels.indexOf(h)} onChange={e=>setH(labels[Number(e.target.value)])} className="block w-full accent-[#925337]"/>
    </label>
    <div className="mb-3 flex flex-wrap items-center gap-4 text-xs"><span style={{color:pixelColor}}>● Raw pixels</span><span style={{color:videoColor}}>● V-JEPA 2</span><span>Δr = V-JEPA − pixels</span><Check checked={showSD} onChange={setShowSD}>±1 seed SD</Check></div>
    <div className="grid gap-3 lg:grid-cols-3">{entries.map(([name,data])=><Dumbbell key={name} name={name} data={data} h={h} selected={selected} showSD={showSD}/>)}</div>
    <figcaption>Source: fig02_representation.csv. Matched visual-only comparisons on a common scale. TRIBE v2 and GRU comparisons are supplied for HCP only; ridge fits have no seed SD. Δr is a descriptive difference of reported means.</figcaption>
  </Frame>;
}
