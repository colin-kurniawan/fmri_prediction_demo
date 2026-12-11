import React, { useState } from 'react';
import { datasets } from './resultsData.js';
import { Frame, Choices, Chart, Check, DataTable, colors } from './ResultsChart.jsx';

const stimulusModels = ['RR-stim', 'TRIBE v2', 'MIRAGE'];
const fmt = v => Number.isFinite(v) ? v.toFixed(3) : '—';

function InputExplorer({ data }) {
  const [historyModel, setHistoryModel] = useState('RR-AR');
  const [stimulusModel, setStimulusModel] = useState('RR-stim');
  const [mode, setMode] = useState('History + stimulus');
  const [h, setH] = useState('32');
  const index = Math.max(0, data.main.h.indexOf(h));
  const configurations = [
    { name: 'History + stimulus', model: historyModel, result: data.main.series[historyModel]?.[index], color: '#925337' },
    { name: 'History only', model: historyModel, result: data.history.series[historyModel]?.[index], color: '#446e93' },
    { name: 'Stimulus only', model: stimulusModel, result: data.main.series[stimulusModel]?.[index], color: '#367e73' },
  ];
  const active = configurations.find(c => c.name === mode);
  const reference = configurations[0].result?.[0];
  const useStimulus = mode !== 'History only', useHistory = mode !== 'Stimulus only';
  const historyModels = Object.keys(data.history.series).filter(m => data.main.series[m]);
  return <>
    <div className="my-4 rounded-lg border border-stone-300 bg-white p-4 sm:p-6">
      <p className="mb-2 font-mono text-xs uppercase tracking-widest text-[#925337]">Prediction laboratory</p>
      <h3 className="font-serif text-2xl text-stone-900">Build a prediction pipeline</h3>
      <p className="my-3 text-sm text-stone-600">Select the information available to the predictor. At least one input must remain enabled.</p>
      <div className="grid grid-cols-2 gap-3">
        {[
          {label:'Stimulus features', enabled:useStimulus, color:'#367e73', action:()=>setMode(useStimulus?'History only':'History + stimulus'), disabled:useStimulus&&!useHistory, count:3, names:['Video','Audio','Text']},
          {label:'Measured BOLD history', enabled:useHistory, color:'#446e93', action:()=>setMode(useHistory?'Stimulus only':'History + stimulus'), disabled:useHistory&&!useStimulus, count:8, names:[]}
        ].map(input=><button key={input.label} type="button" aria-pressed={input.enabled} disabled={input.disabled} onClick={input.action} className="!m-0 !flex !min-w-0 !flex-col !items-start !gap-2 !rounded-md !p-3 !text-left disabled:!cursor-not-allowed" style={{background:input.enabled?input.color+'12':'#fafaf9',border:'1px solid '+(input.enabled?input.color:'#d6d3d1'),color:'#292524',opacity:1}}>
          <span className="flex w-full items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wide" style={{color:input.enabled?input.color:'#78716c'}}>{input.enabled?'Included':'Excluded'}<span aria-hidden="true">{input.enabled?'●':'○'}</span></span>
          <span className="text-sm font-semibold sm:text-base">{input.label}</span>
          <span className="flex w-full gap-1" aria-hidden="true">{Array.from({length:input.count},(_,i)=><span key={i} className="flex h-9 min-w-0 flex-1 items-center justify-center rounded-sm text-[10px]" style={{background:input.enabled?input.color+'25':'#e7e5e4',color:input.enabled?input.color:'#a8a29e'}}>{input.names[i]??i+1}</span>)}</span>
          <span className="text-xs text-stone-500">{input.disabled?'Only active input':input.enabled?'Click to exclude':'Click to include'}</span>
        </button>)}
      </div>
      <svg viewBox="0 0 320 45" className="block h-12 w-full" aria-hidden="true" preserveAspectRatio="none">
        <path d="M80 0 V17 H160 V40" stroke={useStimulus?'#367e73':'#d6d3d1'} strokeWidth="2" fill="none" strokeDasharray={useStimulus?undefined:'4 4'}/>
        <path d="M240 0 V17 H160 V40" stroke={useHistory?'#446e93':'#d6d3d1'} strokeWidth="2" fill="none" strokeDasharray={useHistory?undefined:'4 4'}/>
        <path d="M157 35 L160 40 L163 35" fill="none" stroke="#78716c" strokeWidth="1.5"/>
      </svg>
      <div className="mx-auto max-w-xl rounded-md border border-stone-300 bg-stone-50 p-4">
        <p className="mb-2 font-mono text-xs uppercase tracking-widest text-stone-500">Prediction engine</p>
        <label className="block text-sm font-semibold">{useHistory?'History-conditioned architecture':'Stimulus-only architecture'}
          <select className="mt-2 block w-full rounded border border-stone-300 bg-white p-2" value={useHistory?historyModel:stimulusModel} onChange={e=>useHistory?setHistoryModel(e.target.value):setStimulusModel(e.target.value)}>{(useHistory?historyModels:stimulusModels.filter(m=>data.main.series[m])).map(m=><option key={m}>{m}</option>)}</select>
        </label>
        <p className="mt-2 text-xs text-stone-600">{mode==='History only'?'Separately fitted history-only model':mode==='Stimulus only'?'Separately evaluated stimulus-only model':'Full-input model'}</p>
        <label className="mt-4 block border-t border-stone-200 pt-3 text-sm font-semibold">Refresh interval: {useHistory?(h==='never'?'Never':`${h} TR`):'Not applicable'}
          <input type="range" min="0" max={data.main.h.length-1} value={index} disabled={!useHistory} onChange={e=>setH(data.main.h[Number(e.target.value)])} className="mt-2 block w-full accent-[#925337] disabled:opacity-30"/>
        </label>
      </div>
      <div className="flex h-10 items-center justify-center text-xl text-stone-400" aria-hidden="true">↓</div>
      <div className="rounded-md border border-stone-300 p-4" aria-live="polite">
        <p className="font-mono text-xs uppercase tracking-widest text-stone-500">Recorded experimental output</p>
        <p className="mt-1 text-sm font-semibold">{active.model} · {mode}</p>
        <div className="mt-4 grid grid-cols-2 gap-4">
          <div><p className="text-xs text-stone-500">Mean temporal Pearson r</p><p className="my-1 font-serif text-4xl tabular-nums" style={{color:active.color}}>{fmt(active.result?.[0])}</p><p className="text-xs text-stone-600">Subject SD: {fmt(active.result?.[1])}</p></div>
          <div className="border-l border-stone-200 pl-4"><p className="text-xs text-stone-500">Difference from full inputs</p><p className="my-1 font-serif text-3xl tabular-nums">{mode==='History only'&&Number.isFinite(reference)&&Number.isFinite(active.result?.[0])?fmt(active.result[0]-reference):'—'}</p><p className="text-xs text-stone-600">{mode==='History only'?'History-only minus full-input mean':mode==='Stimulus only'?'Different model family; see comparison below':'Reference configuration'}</p></div>
        </div>
      </div>
      <p className="mt-3 text-xs text-stone-500">Pipeline diagram is conceptual. Scores are retrieved from completed experiments, not generated by live inference.</p>
    </div>
    <DataTable headers={['Configuration','Predictor','Mean r','Subject SD']} rows={configurations.map(c=>[c.name,c.model,fmt(c.result?.[0]),fmt(c.result?.[1])])}/>
    <p className="mt-3 text-xs text-stone-600">History-only results are separately fitted models, not a live removal of movie inputs from a fitted full-input model. Stimulus-only references may use different architectures and do not depend on H. Differences are descriptive; no paired confidence interval is inferred.</p>
  </>;
}

function Curves({ data }) {
  const [selected, setSelected] = useState(['RR-AR','RR-stim']);
  const [history,setHistory] = useState(true), [sd,setSD] = useState(false), [index,setIndex] = useState(5);
  const names = Object.keys(data.main.series);
  const series = names.filter(m=>selected.includes(m)).flatMap(m=>[
    {name:m,color:colors[names.indexOf(m)],values:data.main.series[m],stimulusOnly:stimulusModels.includes(m)},
    ...(history && data.history.series[m] ? [{name:`${m} · history only`,color:colors[names.indexOf(m)],values:data.history.series[m],dashed:true}] : [])
  ]);
  return <><div className="my-4 grid grid-cols-2 sm:grid-cols-4 gap-2">{names.map(m=><Check key={m} checked={selected.includes(m)} onChange={v=>setSelected(old=>v?[...old,m]:old.filter(x=>x!==m))}>{m}</Check>)}</div>
    <div className="flex flex-wrap gap-4"><Check checked={history} onChange={setHistory}>History-only refits</Check><Check checked={sd} onChange={setSD}>±1 subject SD</Check></div>
    {series.length ? <Chart series={series} labels={data.main.h} index={index} onChange={setIndex} sd={sd}/> : <p className="my-4 text-sm">Select at least one predictor.</p>}
    <details><summary className="cursor-pointer text-sm">Numerical results at selected interval</summary><DataTable headers={['Predictor','Mean r','Subject SD']} rows={series.map(s=>[s.name,fmt(s.values[index][0]),fmt(s.values[index][1])])}/></details>
  </>;
}

export default function InteractiveFigure1({ children }) {
  const [dataset,setDataset] = useState(Object.keys(datasets)[0]);
  const [view,setView] = useState('Input explorer');
  return <Frame title="What information supports prediction?" description="Explore the reported input configurations, then compare all eight predictors across refresh intervals." original={children}>
    <Choices label="Dataset" value={dataset} onChange={setDataset} options={Object.keys(datasets)}/>
    <Choices label="Explore" value={view} onChange={setView} options={['Input explorer','Performance curves']}/>
    {view === 'Input explorer' ? <InputExplorer data={datasets[dataset]}/> : <Curves data={datasets[dataset]}/>}
    <figcaption>Source: fig03_benchmark.csv. All displayed scores are saved experiment means; uncertainty is sample SD across held-out subjects after averaging seeds within subjects. Participant-level forecasts and input-substitution experiments were not included in the supplied data.</figcaption>
  </Frame>;
}
