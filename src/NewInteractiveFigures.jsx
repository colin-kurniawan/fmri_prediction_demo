import React, { useState, useEffect, useMemo, useRef } from 'react';
import BrainSurface, { useResearchData } from './BrainSurface.jsx';
import { Frame, Chart, Check, useTween } from './ResultsChart.jsx';
import { colorMaps } from './colorMaps.js';
const models = { ridge_ar: 'RR-AR', brainvista: 'BrainVista', mirage: 'MIRAGE', gru: 'GRU' };
const datasets = { hcp_four_movie: 'HCP 7T movies', boldmoments: 'BOLD Moments', algonauts: 'Algonauts 2025' };
const colors = { Vis: '#781286', SomMot: '#4682b4', DorsAttn: '#00760e', SalVentAttn: '#c43afa', Limbic: '#a8c976', Cont: '#e69422', Default: '#cd3e4e' };
const networkNames = { Vis: 'Visual', SomMot: 'Somatomotor', DorsAttn: 'Dorsal attention', SalVentAttn: 'Salience/ventral attention', Limbic: 'Limbic', Cont: 'Control', Default: 'Default' };
const accuracyDomain = [.1, .6, .27], gainDomain = [-.1, .2, 0];
const fmt = n => Number.isFinite(n) ? n.toFixed(4) : '—';
function Pick({ label, value, onChange, options }) {
  return <label className="block text-sm my-3">
    <span className="font-semibold block mb-1">
      {label}
    </span>
    <select className="border border-stone-300 bg-white p-2 max-w-full" value={value} onChange={e => onChange(e.target.value)}>
      {Object.entries(options).map(([k, v]) => <option key={k} value={k}>
        {v}
      </option>)}
    </select>
  </label>;
}
function Panel({ title, children, original }) {
  return <Frame title={title} original={original}>
    {children}
  </Frame>;
}
function Status({ loading }) {
  return <p className="text-sm">
    {loading ? 'Loading research data…' : 'Research data unavailable. Check public/data.'}
  </p>;
}
function RegionalScatter({ dataset, rows, metric, bounds, selectedName, onSelect }) {
  const [xmin,xmax,ymin,ymax] = bounds;
  const W=320,H=245,L=40,R=13,T=12,B=38;
  const clipId=React.useId();
  const X=v=>L+(v-xmin)/(xmax-xmin)*(W-L-R);
  const Y=v=>H-B-(v-ymin)/(ymax-ymin)*(H-T-B);
  const value=p=>metric==='accuracy'?p.rr_ar_corr:p.history_gain;
  const picked=rows.find(p=>p.roi_name===selectedName);
  // Descriptive least-squares guide computed only from the displayed parcel means.
  const n=rows.length;
  const mx=n?rows.reduce((sum,p)=>sum+p.training_loo_isc,0)/n:0;
  const my=n?rows.reduce((sum,p)=>sum+value(p),0)/n:0;
  const xx=rows.reduce((sum,p)=>sum+(p.training_loo_isc-mx)**2,0);
  const xy=rows.reduce((sum,p)=>sum+(p.training_loo_isc-mx)*(value(p)-my),0);
  const yy=rows.reduce((sum,p)=>sum+(value(p)-my)**2,0);
  const association=xx>0&&yy>0?xy/Math.sqrt(xx*yy):null;
  const slope=xx>0?xy/xx:null;
  const fitMin=n?Math.min(...rows.map(p=>p.training_loo_isc)):xmin;
  const fitMax=n?Math.max(...rows.map(p=>p.training_loo_isc)):xmax;
  return <section className="min-w-0 border border-stone-200 bg-white p-2 sm:p-3">
    <h4 className="text-sm font-semibold">{datasets[dataset]}</h4>
    <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={`${datasets[dataset]}: regional ${metric==='accuracy'?'RR-AR accuracy':'history gain'} and response consistency`}>
      <defs><clipPath id={clipId}><rect x={L} y={T} width={W-L-R} height={H-T-B}/></clipPath></defs>
      {Array.from({length:5},(_,i)=>i/4).map(t=>{const a=xmin+t*(xmax-xmin), b=ymin+t*(ymax-ymin);return <g key={t}><line x1={L} x2={W-R} y1={Y(b)} y2={Y(b)} stroke="#e7e5e4"/><text x={L-4} y={Y(b)+3} fontSize="10" textAnchor="end" fill="#57534e">{b.toFixed(2)}</text><text x={X(a)} y={H-B+15} fontSize="10" textAnchor="middle" fill="#57534e">{a.toFixed(2)}</text></g>;})}
      {rows.map(q=><circle key={q.roi_name} cx={X(q.training_loo_isc)} cy={Y(value(q))} r="1.65" fill={colors[q.network]||'#888'} opacity=".63" className="cursor-pointer" onClick={()=>onSelect(q.roi_name)}><title>{q.roi_name} · consistency {fmt(q.training_loo_isc)} · RR-AR r {fmt(q.rr_ar_corr)} · history gain {fmt(q.history_gain)}</title></circle>)}
      {slope!=null&&<line x1={X(fitMin)} x2={X(fitMax)} y1={Y(my+slope*(fitMin-mx))} y2={Y(my+slope*(fitMax-mx))} stroke="#292524" strokeWidth="1.8" strokeDasharray="4 3" clipPath={`url(#${clipId})`} pointerEvents="none"/>}
      {picked&&<circle cx={X(picked.training_loo_isc)} cy={Y(value(picked))} r="4.5" fill={colors[picked.network]||'#888'} stroke="#222" strokeWidth="1.5" pointerEvents="none"/>}
      <text x={(L+W-R)/2} y={H-3} fontSize="10" textAnchor="middle" fill="#57534e">{dataset==='boldmoments'?'LOO event-pattern correlation':'Temporal LOO ISC'}</text>
    </svg>
    <p className="mb-2 text-xs font-semibold">Across-parcel Pearson r: {fmt(association)}</p>
    {picked?<p className="break-words text-xs text-stone-600">{picked.roi_name}<br/>Consistency {fmt(picked.training_loo_isc)} · {metric==='accuracy'?'RR-AR r':'Gain'} {fmt(value(picked))}</p>:<p className="text-xs text-stone-500">Select a parcel to inspect its values.</p>}
  </section>;
}

export function CorticalExplorer({ children }) {
  const { data, loading }=useResearchData('cortical-explorer.json');
  const [model,setModel]=useState('ridge_ar'),[metric,setMetric]=useState('accuracy'),[network,setNetwork]=useState('all'),[selected,setSelected]=useState('0'),[selectedOther,setSelectedOther]=useState({});
  const lookup=useMemo(()=>Object.fromEntries((data?.parcels||[]).map(p=>[String(p.roi_index),{...p,name:p.roi_name}])),[data]);
  const hcpRegional=useMemo(()=>Object.fromEntries((data?.regional||[]).filter(p=>p.dataset==='hcp_four_movie').map(p=>[p.roi_name,p])),[data]);
  const names=useMemo(()=>Object.fromEntries(Object.entries(lookup).map(([id,p])=>[p.name,id])),[lookup]);
  const values=useMemo(()=>Object.fromEntries(Object.entries(lookup).map(([id,p])=>[id,metric==='accuracy'?p[model]:hcpRegional[p.name]?.history_gain])),[lookup,model,metric,hcpRegional]);
  const rowsByDataset=useMemo(()=>Object.fromEntries(Object.keys(datasets).map(d=>[d,(data?.regional||[]).filter(p=>p.dataset===d&&(network==='all'||p.network===network))])),[data,network]);
  // Use the same axis limits across datasets and network filters, separately for each metric.
  const bounds=useMemo(()=>{const rows=data?.regional||[], xs=rows.map(p=>p.training_loo_isc),ys=rows.map(p=>metric==='accuracy'?p.rr_ar_corr:p.history_gain);return [Math.min(0,...xs),Math.max(.01,...xs),Math.min(0,...ys),Math.max(.01,...ys)];},[data,metric]);
  const p=lookup[selected],r=hcpRegional[p?.name];
  return <Panel title="Explore cortical regions and response consistency" original={children}>
    {!data?<Status loading={loading}/>:<>
      <div className="flex flex-wrap gap-4">
        <Pick label="Regional metric" value={metric} onChange={setMetric} options={{accuracy:'Prediction accuracy',gain:'History gain'}}/>
        {metric==='accuracy'&&<Pick label="HCP surface predictor" value={model} onChange={setModel} options={models}/>}
        <Pick label="Network · all scatterplots" value={network} onChange={setNetwork} options={{all:'All networks',...Object.fromEntries(Object.keys(colors).map(k=>[k,networkNames[k]]))}}/>
      </div>
      <div className="mx-auto max-w-[650px]"><BrainSurface mesh={data.mesh} values={values} domain={metric==='accuracy'?accuracyDomain:gainDomain} selected={selected} onSelect={setSelected} parcels={lookup} title="HCP cortical surface · exported parcel values"/></div>
      <Pick label="HCP parcel" value={selected} onChange={setSelected} options={Object.fromEntries(Object.entries(lookup).map(([id,p])=>[id,p.name]))}/>
      <p className="mb-4 text-sm">{p?.name} · {p?.network} · {metric==='accuracy'?`${models[model]} accuracy: ${fmt(p?.[model])}`:`RR-AR minus RR-stim: ${fmt(r?.history_gain)}`} · Consistency: {fmt(r?.training_loo_isc)}</p>
      <div className="mb-3 border-l-2 border-[#925337] pl-3"><p className="text-sm font-semibold">{metric==='accuracy'?'More consistent regions are generally easier to predict.':'Less consistent regions tend to benefit more from recent BOLD history.'}</p><p className="text-xs text-stone-600">{metric==='accuracy'?'RR-AR temporal prediction accuracy versus training-subject response consistency.':'History gain is RR-AR minus RR-stim temporal correlation.'} H = 32.</p></div>
      <div className="grid gap-3 lg:grid-cols-3">{Object.keys(datasets).map(d=><RegionalScatter key={d} dataset={d} rows={rowsByDataset[d]} metric={metric} bounds={bounds} selectedName={d==='hcp_four_movie'?p?.name:selectedOther[d]} onSelect={name=>{if(d==='hcp_four_movie'&&names[name]!=null)setSelected(names[name]);else setSelectedOther(old=>({...old,[d]:name}));}}/>)}</div>
      <div className="my-3 flex flex-wrap gap-3 text-xs">{Object.entries(colors).map(([k,c])=><span key={k} style={{color:c}}>● {networkNames[k]}</span>)}</div>
      <p className="text-xs text-stone-600">The surface and parcel linking are HCP-only. Scatterplot accuracy is RR-AR for all datasets, regardless of surface predictor. Dashed lines are descriptive least-squares fits; across-parcel r is calculated from displayed points, not an inferential test. BOLD Moments uses event-pattern rather than temporal LOO correlation. Source: fig04_fsaverage5.npz, fig04_parcels.csv, fig05_regional.csv. Surface colors clip at displayed limits; selected values are unchanged.</p>
    </>}
  </Panel>;
}
export function ConnectivityExplorer({ children }) {
  const [model, setModel] = useState('ridge_ar'), [matrix, setMatrix] = useState(null), [error, setError] = useState(false), [cell, setCell] = useState([1, 0]);
  const { data: summary } = useResearchData('fc-summary.json');
  const canvas = useRef(null);
  useEffect(() => {
    const c = new AbortController();
    setMatrix(null);
    setError(false);
    fetch(import.meta.env.BASE_URL + 'data/fc-' + model + '.bin', { signal: c.signal }).then(r => {
      if (!r.ok)
        throw new Error('Matrix unavailable');
      return r.arrayBuffer();
    }).then(b => {
      if (b.byteLength !== 8000000)
        throw new Error('Invalid matrix length');
      if (!c.signal.aborted) {
        const view = new DataView(b), values = new Float64Array(1000000);
        for (let i = 0; i < values.length; i++)
          values[i] = view.getFloat64(i * 8, true);
        setMatrix({ model, values });
      }
    }).catch(e => {
      if (e.name !== 'AbortError')
        setError(true);
    });
    return () => c.abort();
  }, [model]);
  function drawMatrix(element) {
    if (!matrix || matrix.model !== model || !element)
      return;
    const ctx = element.getContext('2d');
    const im = ctx.createImageData(1000, 1000);
    for (let i = 0; i < 1000000; i++) {
      const row = Math.floor(i / 1000), col = i % 1000, v = matrix.values[i];
      const t = row > col ? (v + 1) / 2 : v / .25;
      const j = Math.round(255 * Math.max(0, Math.min(1, t)));
      const rgb = row === col ? [255, 255, 255] : colorMaps[row > col ? 'RdBu_r' : 'magma'][j];
      im.data.set([...rgb, 255], i * 4);
    }
    ctx.putImageData(im, 0, 0);
  }
  const drawRef = React.useCallback(element => { canvas.current = element; drawMatrix(element); }, [matrix, model]);
  const groups = useMemo(() => {
    const result = [];
    (Array.isArray(summary?.parcels) ? summary.parcels : []).forEach((p, i) => {
      const last = result.at(-1);
      if (last?.network === p.network)
        last.count++;
      else
        result.push({ network: p.network, start: i, count: 1 });
    });
    return result;
  }, [summary]);
  const validSummary = Array.isArray(summary?.scores) && Array.isArray(summary?.parcels) && summary.parcels.length === 1000;
  const s = validSummary ? summary.scores.find(p => p.model === model) : undefined;
  return <Panel title="Inspect functional connectivity" original={children}>
    <Pick label="Predictor · HCP, H = 32" value={model} onChange={setModel} options={models} />
    <p className="text-sm">Lower triangle: mean predicted FC (Pearson r). Upper triangle: between-subject SD of Fisher-z FC. Hover or tap a cell to inspect its exported value.</p>
    {matrix?.model === model ? <>
      <div className="max-w-[420px] mx-auto pl-4">
        <div className="flex h-2 mb-1">
          {groups.map(g => <span key={g.start} style={{ width: `${g.count / 10}%`, background: colors[g.network] }} />)}
        </div>
        <div className="relative">
          <div className="absolute -left-3 top-0 bottom-0 flex flex-col w-2">
            {groups.map(g => <span key={g.start} style={{ height: `${g.count / 10}%`, background: colors[g.network] }} />)}
          </div>
          <canvas ref={drawRef} width="1000" height="1000" className="w-full max-w-[420px] mx-auto cursor-crosshair" onPointerMove={e => { const r = e.currentTarget.getBoundingClientRect(); setCell([Math.max(0, Math.min(999, Math.floor((e.clientY - r.top) / r.height * 1000))), Math.max(0, Math.min(999, Math.floor((e.clientX - r.left) / r.width * 1000)))]); }} />
          <svg viewBox="0 0 1000 1000" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
            {groups.slice(1).map(g => <path key={g.start} d={`M ${g.start} 0 V 1000 M 0 ${g.start} H 1000`} stroke="white" strokeWidth=".8" fill="none" />)}
            <path d={`M ${cell[1] + .5} 0 V 1000 M 0 ${cell[0] + .5} H 1000`} stroke="#222" strokeWidth="1.5" strokeDasharray="4 5" fill="none" />
          </svg>
        </div>
      </div>
      <div className="flex flex-wrap gap-5 text-xs my-2">
        <span>Mean FC: <span style={{ background: 'linear-gradient(to right,#053061,#f7f7f7,#67001f)', display: 'inline-block', width: 100, height: 8 }} /> −1 to 1</span>
        <span>SD: <span style={{ background: 'linear-gradient(to right,#000004,#3b0f70,#b5367a,#fb8861,#fcfdbf)', display: 'inline-block', width: 70, height: 8 }} /> 0 to 0.25</span>
      </div>
      {validSummary && <div className="grid gap-2 sm:grid-cols-2">
        <Pick label="Row parcel" value={String(cell[0])} onChange={v => setCell([Number(v), cell[1]])} options={Object.fromEntries(summary.parcels.map((p, i) => [String(i), p.name]))} />
        <Pick label="Column parcel" value={String(cell[1])} onChange={v => setCell([cell[0], Number(v)])} options={Object.fromEntries(summary.parcels.map((p, i) => [String(i), p.name]))} />
      </div>}
      <p className="text-sm">{summary?.parcels?.[cell[0]]?.name} × {summary?.parcels?.[cell[1]]?.name}: {cell[0] === cell[1] ? 'diagonal' : fmt(matrix.values[cell[0] * 1000 + cell[1]])} · {cell[0] > cell[1] ? 'Mean FC' : cell[0] < cell[1] ? 'Subject SD' : 'not scored'}</p>
    </> : <Status loading={!error} />}
    {summary && !validSummary && <p className="text-sm text-red-800" role="alert">Incompatible FC summary. Replace public/data/fc-summary.json and the FC binary files with the latest versions.</p>}
    <p className="text-sm">Predicted–measured FC similarity: {fmt(s?.mean)} ± {fmt(s?.subject_sd)} subject SD.</p>
    <p className="text-xs text-stone-600">Source: fig04_fc.npz and fig04_fc_similarity.csv. Mean and SD fields are reconstructed symmetrically before applying display_order, then combined into separate triangles. Parcel names follow that order. The NPZ contains no separate measured FC matrix.</p>
  </Panel>;
}
const kernelOptions = { neural: 'Direct neural (no HRF)', fast: 'Fast · 2 s', medium: 'Medium · 6 s', slow: 'Slow · 10 s' };
const kernelColors = { neural: '#4b4b4b', fast: '#00899b', medium: '#ef7d00', slow: '#aa23bd' };
const scheduleOptions = { sustained: 'Sustained', '5s_on_25s_off': '5 s ON / 25 s OFF', '20s_on_20s_off': '20 s ON / 20 s OFF' };
const inputOptions = { history_stimulus: 'History + stimulus', history_only: 'History only' };
function Waveform({ points, kernel, allKernels }) {
  const xmin = 0, xmax = 40, ymin = Math.min(0, ...allKernels.map(p => p.response)), ymax = Math.max(.000001, ...allKernels.map(p => p.response));
  const X = x => 65 + (x - xmin) / (xmax - xmin) * 570;
  const Y = y => 190 - (y - ymin) / (ymax - ymin) * 150;
  // Display every tenth recorded sample and the final sample; full resolution is retained in the JSON.
  const displayed = points.filter((_, i) => i % 10 === 0 || i === points.length - 1);
  const targets = Object.fromEntries(displayed.map(p => [String(p.time_s), p.response]));
  const animated = useTween(targets);
  return <svg viewBox="0 0 655 230" className="w-full" aria-label="Simulated HRF waveform" role="img">
    {[0, .25, .5, .75, 1].map(t => <g key={t}>
      <line x1="65" x2="635" y1={Y(ymin + t * (ymax - ymin))} y2={Y(ymin + t * (ymax - ymin))} stroke="#d6d3d1" />
      <text x="59" y={Y(ymin + t * (ymax - ymin)) + 4} textAnchor="end" fontSize="10">
        {(ymin + t * (ymax - ymin)).toExponential(1)}
      </text>
    </g>)}
    {[0, 10, 20, 30, 40].map(t => <text key={t} x={X(t)} y="205" textAnchor="middle" fontSize="10">
      {t}
    </text>)}
    <polyline fill="none" stroke={kernelColors[kernel]} strokeWidth="2.5" points={displayed.map(p => `${X(p.time_s)},${Y(animated[String(p.time_s)] ?? p.response)}`).join(' ')} />
    <text x="350" y="225" textAnchor="middle" fontSize="12">Time after pulse (s)</text>
    <text x="65" y="18" fontSize="12">BOLD / pulse area</text>
  </svg>;
}
function HrfContent({ data }) {
  const [kernel, setKernel] = useState('medium'), [schedule, setSchedule] = useState('sustained'), [input, setInput] = useState('history_stimulus'), [compare, setCompare] = useState(false), [ci, setCI] = useState(true), [index, setIndex] = useState(5);
  const wave = useMemo(() => data.kernels.filter(p => p.kernel === kernel).sort((a, b) => a.time_s - b.time_s), [data, kernel]);
  const curves = (compare ? Object.keys(kernelOptions) : [kernel]).map(k => ({ key: k, points: data.predictions.filter(p => p.kernel === k && p.schedule === schedule && p.input === input).sort((a, b) => a.H - b.H) }));
  const labels = curves[0].points.map(p => String(p.H));
  const series = curves.map(({ key, points }) => ({ name: compare ? kernelOptions[key] : 'RR-AR', color: kernelColors[key], dashed: input === 'history_only', values: points.map(p => [p.mean, p.mean - p.ci_low, p.ci_high - p.mean]) }));
  return <>
    <div className="flex flex-wrap gap-4">
      <Pick label="HRF condition" value={kernel} onChange={setKernel} options={kernelOptions} />
      <Pick label="Schedule" value={schedule} onChange={setSchedule} options={scheduleOptions} />
      <Pick label="Input" value={input} onChange={setInput} options={inputOptions} />
    </div>
    <div className="my-4 grid gap-4 lg:grid-cols-2 items-start">
      <div className="border border-stone-200 bg-white p-3">
        <p className="mb-2 text-sm font-semibold">Simulated audiovisual circuit</p>
        <img src={import.meta.env.BASE_URL + 'figures/fig06_circuit.webp'} alt="Original audiovisual circuit illustration from the supplied Figure 6 plotting assets" className="w-full h-auto" />
        <p className="mt-2 text-xs text-stone-600">Original circuit artwork. Controls change the reported simulation condition, not the circuit connections or individual regional trajectories.</p>
      </div>
      <div className="border border-stone-200 bg-white p-3">
        <p className="text-sm font-semibold">{kernelOptions[kernel]} · {scheduleOptions[schedule]}</p>
        <p className="text-xs text-stone-600 my-2">Reported RR-AR correlation at H = {labels[index]} TR</p>
        {Object.keys(inputOptions).map(mode => {
          const point = data.predictions.find(p => p.kernel === kernel && p.schedule === schedule && p.input === mode && String(p.H) === labels[index]);
          return <div key={mode} className="border-t border-stone-200 py-3"><p className="text-xs font-medium text-stone-600">{inputOptions[mode]}</p><p className="font-serif text-2xl" style={{color:kernelColors[kernel]}}>{fmt(point?.mean)}</p><p className="text-xs text-stone-600">95% bootstrap CI: [{fmt(point?.ci_low)}, {fmt(point?.ci_high)}]</p></div>;
        })}
        <label className="block text-sm mt-2">Inspect refresh interval: {labels[index]} TR<input type="range" min="0" max={labels.length-1} value={index} onChange={e=>setIndex(Number(e.target.value))} className="block w-full accent-[#925337]"/></label>
      </div>
    </div>
    {kernel === 'neural' ? <p className="my-4 text-sm text-stone-600">Direct neural activity is the no-HRF comparison; no waveform is supplied.</p> : <Waveform points={wave} kernel={kernel} allKernels={data.kernels} />}
    <div className="flex flex-wrap gap-4">
      <Check checked={compare} onChange={setCompare}>Compare all four conditions</Check>
      <Check checked={ci} onChange={setCI}>95% bootstrap confidence intervals</Check>
    </div>
    <Chart series={series} labels={labels} index={index} onChange={setIndex} sd={ci} domain={[-.025, 1.035]} yLabel="RR-AR temporal ROI correlation, r" />
    <p className="text-xs text-stone-600">Source: fig06_kernels.csv and fig06_prediction.csv. Error bars are paired-realization bootstrap 95% confidence intervals. The waveform draws every tenth stored sample and the endpoint for responsiveness; the prediction points and interval bounds use all supplied values. Additional 4–10 s TTP conditions and never-refresh results were not supplied.</p>
  </>;
}
export function HrfWaveformExplorer({ children }) {
  const { data, loading } = useResearchData('hrf-explorer.json');
  return <Panel title="Hemodynamic timing and prediction" original={children}>
    {data ? <HrfContent data={data} /> : <Status loading={loading} />}
  </Panel>;
}
