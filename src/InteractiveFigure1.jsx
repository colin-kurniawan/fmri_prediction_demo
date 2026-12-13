import React, { useState } from 'react';
import { datasets } from './resultsData.js';
import { Frame, Choices, Check } from './ResultsChart.jsx';

const entries = Object.entries(datasets);
const labels = entries[0][1].main.h;
const matched = ['RR-AR','MLP','GRU'];
const stimulusModels = ['RR-stim','TRIBE v2','MIRAGE'];
const allModels = Object.keys(entries[0][1].main.series);
const historyModels = Object.keys(entries[0][1].history.series);
const palette = {'RR-AR':'#087f8c','MLP':'#9b2ca3','GRU':'#3574b7','RR-stim':'#78716c','TRIBE v2':'#30343b','MIRAGE':'#b45a6b','BrainVista':'#e77500','NeuroWorld':'#56852a'};
const fmt = v => Number.isFinite(v) ? v.toFixed(3) : '—';
const signed = v => Number.isFinite(v) ? (v>=0?'+':'')+fmt(v) : '—';
const allExtents = entries.flatMap(([,d])=>[d.main,d.history].flatMap(input=>Object.values(input.series).flatMap(points=>points.flatMap(([v,e])=>[v-(e??0),v+(e??0)]))));
const lo=Math.min(0,Math.floor(Math.min(...allExtents)*10)/10), hi=Math.max(.1,Math.ceil(Math.max(...allExtents)*10)/10);
const positions=labels.map(h=>h==='never'?9.4:Math.log2(Number(h)));

function MiniCurves({ name, data, selected, index, setIndex, sd, history }) {
  const series=selected.flatMap(model=>[
    ...(data.main.series[model]?[{model,label:model,values:data.main.series[model],color:palette[model]}]:[]),
    ...(history&&data.history.series[model]?[{model,label:`${model} · history only`,values:data.history.series[model],color:palette[model],dashed:true}]:[])
  ]);
  const W=315,H=226,L=39,R=15,T=12,B=38;
  const x=i=>L+positions[i]/positions.at(-1)*(W-L-R);
  const y=v=>T+(hi-v)/(hi-lo)*(H-T-B);
  return <section className="min-w-0 border border-stone-200 bg-white p-2 sm:p-3">
    <h4 className="text-sm font-semibold">{name}</h4>
    <p className="mb-2 text-[10px] text-stone-500">Mean temporal Pearson r</p>
    <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={`${name}: predictor performance by refresh interval`}>
      {Array.from({length:5},(_,i)=>lo+(hi-lo)*i/4).map((v,i)=><g key={i}><line x1={L} x2={W-R} y1={y(v)} y2={y(v)} stroke="#e7e5e4"/><text x={L-5} y={y(v)+3} textAnchor="end" fontSize="10" fill="#57534e">{v.toFixed(2)}</text></g>)}
      {labels.map((h,i)=>['1','4','16','64','192','never'].includes(h)?<text key={h} x={x(i)} y={H-B+15} textAnchor="middle" fontSize="9" fill="#57534e">{h==='never'?'Never':h}</text>:null)}
      <text x={(L+W-R)/2} y={H-3} textAnchor="middle" fontSize="10" fill="#57534e">Refresh interval H (TR)</text>
      <line x1={x(index)} x2={x(index)} y1={T} y2={H-B} stroke="#78716c" strokeDasharray="3 3"/>
      {series.map(s=><g key={s.label}>
        {sd&&s.values.map(([v,e],i)=>e==null?null:<g key={i} stroke={s.color} opacity=".45"><line x1={x(i)} x2={x(i)} y1={y(v-e)} y2={y(v+e)}/><line x1={x(i)-2} x2={x(i)+2} y1={y(v-e)} y2={y(v-e)}/><line x1={x(i)-2} x2={x(i)+2} y1={y(v+e)} y2={y(v+e)}/></g>)}
        <polyline points={s.values.slice(0,-1).map(([v],i)=>`${x(i)},${y(v)}`).join(' ')} stroke={s.color} strokeWidth="2" strokeDasharray={s.dashed?'5 3':undefined} fill="none"/>
        <line x1={x(labels.length-2)} x2={x(labels.length-1)} y1={y(s.values.at(-2)[0])} y2={y(s.values.at(-1)[0])} stroke={s.color} strokeWidth="1.5" strokeDasharray={stimulusModels.includes(s.model)?(s.dashed?'5 3':undefined):'2 3'}/>
        {s.values.map(([v,e],i)=><circle key={i} cx={x(i)} cy={y(v)} r={i===index?4:2.1} fill={s.dashed?'white':s.color} stroke={s.color} onClick={()=>setIndex(i)} className="cursor-pointer"><title>{s.label} · H={labels[i]} · {fmt(v)}{e==null?'':` ± ${fmt(e)} subject SD`}</title></circle>)}
      </g>)}
    </svg>
    <div className="grid gap-1 text-xs tabular-nums" aria-live="polite">
      {series.map(s=><div key={s.label} className="flex flex-wrap justify-between gap-x-2"><span style={{color:s.color}}>{s.label}</span><span>{fmt(s.values[index]?.[0])}{sd&&s.values[index]?.[1]!=null?` ± ${fmt(s.values[index][1])}`:''}</span></div>)}
    </div>
    {matched.every(m=>selected.includes(m))&&<div className="mt-3 border-t border-stone-200 pt-2 text-xs"><p className="mb-1 font-semibold">RR-AR minus nonlinear model</p>{['MLP','GRU'].map(m=><div key={m} className="flex justify-between"><span>vs. {m}</span><strong>{signed(data.main.series['RR-AR'][index][0]-data.main.series[m][index][0])}</strong></div>)}</div>}
  </section>;
}

function SharedInterval({index,setIndex,disabled=false}) {
  return <label className="my-3 block text-sm font-semibold">Refresh interval: {disabled?'Not applicable (stimulus only)':labels[index]==='never'?'Never':`${labels[index]} TR`}
    <input type="range" min="0" max={labels.length-1} value={index} onChange={e=>setIndex(Number(e.target.value))} disabled={disabled} className="block w-full accent-[#925337] disabled:opacity-40"/>
  </label>;
}

function InputLaboratory({index,setIndex}) {
  const [mode,setMode]=useState('History + stimulus');
  const [historyModel,setHistoryModel]=useState('RR-AR');
  const [stimulusModel,setStimulusModel]=useState('RR-stim');
  const stimulus=mode!=='History only', history=mode!=='Stimulus only';
  const predictor=history?historyModel:stimulusModel;
  return <div className="my-4 border border-stone-200 bg-white p-4">
    <h4 className="mb-3 font-serif text-xl">Build a prediction pipeline</h4>
    <div className="grid grid-cols-2 gap-3">
      {[{label:'Stimulus features',enabled:stimulus,color:'#367e73',action:()=>setMode(stimulus?'History only':'History + stimulus'),disabled:stimulus&&!history,items:['Video','Audio','Text']},
        {label:'Measured BOLD history',enabled:history,color:'#446e93',action:()=>setMode(history?'Stimulus only':'History + stimulus'),disabled:history&&!stimulus,items:Array.from({length:8},(_,i)=>i+1)}].map(input=><button type="button" key={input.label} aria-pressed={input.enabled} disabled={input.disabled} onClick={input.action} className="!m-0 !min-w-0 !p-3 !text-left" style={{background:input.enabled?input.color+'12':'#fafaf9',border:'1px solid '+(input.enabled?input.color:'#d6d3d1'),color:'#292524',opacity:1}}>
        <span className="block text-xs font-semibold uppercase" style={{color:input.enabled?input.color:'#78716c'}}>{input.enabled?'● Included':'○ Excluded'}</span><span className="my-2 block text-sm font-semibold">{input.label}</span><span className="flex gap-1" aria-hidden="true">{input.items.map(v=><span key={v} className="flex h-8 min-w-0 flex-1 items-center justify-center text-[10px]" style={{background:input.enabled?input.color+'25':'#e7e5e4',color:input.enabled?input.color:'#78716c'}}>{v}</span>)}</span><span className="mt-2 block text-xs text-stone-500">{input.disabled?'Only active input':input.enabled?'Click to exclude':'Click to include'}</span>
      </button>)}
    </div>
    <svg viewBox="0 0 320 45" className="block h-12 w-full" aria-hidden="true" preserveAspectRatio="none"><path d="M80 0 V17 H160 V40" stroke={stimulus?'#367e73':'#d6d3d1'} strokeWidth="2" fill="none" strokeDasharray={stimulus?undefined:'4 4'}/><path d="M240 0 V17 H160 V40" stroke={history?'#446e93':'#d6d3d1'} strokeWidth="2" fill="none" strokeDasharray={history?undefined:'4 4'}/><path d="M157 35 L160 40 L163 35" fill="none" stroke="#78716c"/></svg>
    <div className="mx-auto max-w-xl border border-stone-300 bg-stone-50 p-3">
      <label className="block text-sm font-semibold">Predictor · all three datasets<select className="mt-2 block w-full border border-stone-300 bg-white p-2" value={predictor} onChange={e=>history?setHistoryModel(e.target.value):setStimulusModel(e.target.value)}>{(history?historyModels:stimulusModels).map(m=><option key={m}>{m}</option>)}</select></label>
      <SharedInterval index={index} setIndex={setIndex} disabled={!history}/>
    </div>
    <div className="flex h-9 items-center justify-center text-stone-400" aria-hidden="true">↓</div>
    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">Recorded experimental output · {predictor} · {mode}</p>
    <div className="grid gap-3 sm:grid-cols-3" aria-live="polite">{entries.map(([name,d])=>{
      const full=d.main.series[historyModel]?.[index], result=(mode==='History only'?d.history:d.main).series[predictor]?.[index];
      return <div key={name} className="border border-stone-200 p-3"><p className="text-sm font-semibold">{name}</p><p className="my-1 font-serif text-3xl tabular-nums text-[#925337]">{fmt(result?.[0])}</p><p className="text-xs">Mean r · SD {fmt(result?.[1])}</p>{mode==='History only'&&<p className="mt-2 text-xs">History only − full: {signed(result?.[0]-full?.[0])}</p>}</div>;
    })}</div>
    <p className="mt-3 text-xs text-stone-600">Saved results, not live inference. History-only models are separately fitted; stimulus-only models are separately evaluated and independent of H. Differences are descriptive.</p>
  </div>;
}

export default function InteractiveFigure1({children}) {
  const [view,setView]=useState('Matched models');
  const [matchedSelected,setMatchedSelected]=useState(matched);
  const [allSelected,setAllSelected]=useState(allModels);
  const [stimulusSelected,setStimulusSelected]=useState(stimulusModels);
  const [sd,setSD]=useState(false),[history,setHistory]=useState(false),[index,setIndex]=useState(labels.indexOf('32'));
  const models=view==='Matched models'?matched:view==='Stimulus only'?stimulusModels:allModels;
  const selected=view==='Matched models'?matchedSelected:view==='Stimulus only'?stimulusSelected:allSelected;
  const setSelected=view==='Matched models'?setMatchedSelected:view==='Stimulus only'?setStimulusSelected:setAllSelected;
  return <Frame title="Linear versus nonlinear prediction" original={children}>
    <Choices label="Explore" value={view} onChange={setView} options={['Matched models','Stimulus only','All predictors','Input laboratory']}/>
    {view==='Input laboratory'?<InputLaboratory index={index} setIndex={setIndex}/>:<>
      {view==='Matched models'&&<div className="my-3 border-l-2 border-[#925337] pl-3"><p className="text-sm font-semibold">Same inputs, comparable parameter budgets</p><p className="text-xs text-stone-600">MLP and GRU match the dense RR-AR parameter budget within 1% in each dataset; RR-AR is linear. Matching size does not equate training cost or effective capacity.</p></div>}
      {view==='Stimulus only'&&<p className="my-3 text-sm text-stone-600">Without measured history, nonlinear stimulus predictors can improve on RR-stim. These predictions do not depend on H.</p>}
      <div className="my-3 flex flex-wrap gap-3" aria-label="Shared predictor selection">{models.map(m=><Check key={m} checked={selected.includes(m)} onChange={on=>setSelected(prev=>on?[...prev,m]:prev.filter(x=>x!==m))}><span style={{color:palette[m]}}>{m}</span></Check>)}</div>
      <div className="flex flex-wrap gap-4"><Check checked={sd} onChange={setSD}>±1 subject SD</Check>{view!=='Stimulus only'&&<Check checked={history} onChange={setHistory}>History-only refits (dashed)</Check>}</div>
      <SharedInterval index={index} setIndex={setIndex} disabled={view==='Stimulus only'}/>
      {selected.length?<div className="grid gap-3 lg:grid-cols-3">{entries.map(([name,data])=><MiniCurves key={name} name={name} data={data} selected={selected} index={index} setIndex={setIndex} sd={sd} history={history&&view!=='Stimulus only'}/>)}</div>:<p className="my-4 text-sm">Select at least one predictor.</p>}
      <p className="mt-3 text-xs text-stone-600">All panels use the same correlation scale and refresh settings. Positive RR-AR differences favor the linear model.</p>
    </>}
    <figcaption>Source: fig03_benchmark.csv. Means and sample SD across held-out subjects after seed averaging. The no-refresh endpoint is a finite-record condition, not infinite time. Dotted endpoint connections are a plotting convention.</figcaption>
  </Frame>;
}
