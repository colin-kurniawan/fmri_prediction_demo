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
export function CorticalExplorer({ children }) {
  const { data, loading } = useResearchData('cortical-explorer.json');
  const [model, setModel] = useState('ridge_ar'), [metric, setMetric] = useState('accuracy'), [dataset, setDataset] = useState('hcp_four_movie'), [network, setNetwork] = useState('all'), [selected, setSelected] = useState('0'), [selectedOther, setSelectedOther] = useState('');
  const lookup = useMemo(() => Object.fromEntries((data?.parcels || []).map(p => [String(p.roi_index), { ...p, name: p.roi_name }])), [data]);
  const hcpRegional = useMemo(() => Object.fromEntries((data?.regional || []).filter(p => p.dataset === 'hcp_four_movie').map(p => [p.roi_name, p])), [data]);
  const regional = useMemo(() => Object.fromEntries((data?.regional || []).filter(p => p.dataset === dataset).map(p => [p.roi_name, p])), [data, dataset]);
  const values = useMemo(() => Object.fromEntries(Object.entries(lookup).map(([id, p]) => [id, metric === 'accuracy' ? p[model] : hcpRegional[p.name]?.history_gain])), [lookup, model, metric, hcpRegional]);
  const rows = (data?.regional || []).filter(p => p.dataset === dataset && (network === 'all' || p.network === network));
  const names = useMemo(() => Object.fromEntries(Object.entries(lookup).map(([id, p]) => [p.name, id])), [lookup]);
  const domain = metric === 'accuracy' ? accuracyDomain : gainDomain;
  const p = lookup[selected], r = regional[p?.name];
  const ys = rows.map(p => metric === 'accuracy' ? p.rr_ar_corr : p.history_gain);
  const xmin = Math.min(0, ...rows.map(p => p.training_loo_isc)), xmax = Math.max(.01, ...rows.map(p => p.training_loo_isc)), ymin = Math.min(0, ...ys), ymax = Math.max(.01, ...ys);
  const targets = { xmin, xmax, ymin, ymax };
  for (const row of rows) {
    targets[`${dataset}:${row.roi_name}`] = metric === 'accuracy' ? row.rr_ar_corr : row.history_gain;
  }
  const animated = useTween(targets);
  const plotXmin = animated.xmin ?? xmin;
  const plotXmax = animated.xmax ?? xmax;
  const plotYmin = animated.ymin ?? ymin;
  const plotYmax = animated.ymax ?? ymax;
  const X = v => 56 + (v - plotXmin) / (plotXmax - plotXmin) * 590;
  const Y = v => 300 - (v - plotYmin) / (plotYmax - plotYmin) * 270;
  return <Panel title="Explore cortical regions and response consistency" original={children}>
    {!data ? <Status loading={loading} /> : <>
      <p className="text-sm">Drag the surface to rotate, then select a parcel to inspect its regional results. The surface is limited to HCP; the scatterplot also supports the other datasets.</p>
      <div className="flex flex-wrap gap-4">
        <Pick label="Surface metric" value={metric} onChange={setMetric} options={{ accuracy: 'Prediction accuracy', gain: 'History gain' }} />
        {metric === 'accuracy' && <Pick label="Surface predictor" value={model} onChange={setModel} options={models} />}
        <Pick label="Scatterplot dataset" value={dataset} onChange={v => { setDataset(v); setSelectedOther(''); }} options={datasets} />
        <Pick label="Scatterplot network" value={network} onChange={setNetwork} options={{ all: 'All networks', ...Object.fromEntries(Object.keys(colors).map(k => [k, networkNames[k]])) }} />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <BrainSurface mesh={data.mesh} values={values} domain={domain} selected={selected} onSelect={setSelected} parcels={lookup} title="HCP cortical surface · exported parcel values" />
        <div className="bg-white border border-stone-300 p-3">
          <p className="text-sm font-semibold">{metric === 'accuracy' ? 'RR-AR prediction accuracy' : 'History gain'} vs. response consistency</p>
          <svg viewBox="0 0 670 345" className="w-full" aria-label="Regional scatterplot">
            {Array.from({ length: 5 }, (_, i) => i / 4).map(t => <g key={t}>
              <line x1="56" x2="646" y1={Y(plotYmin + t * (plotYmax - plotYmin))} y2={Y(plotYmin + t * (plotYmax - plotYmin))} stroke="#ddd" />
              <text x="50" y={Y(ymin + t * (ymax - ymin)) + 4} textAnchor="end" fontSize="11">
                {(plotYmin + t * (plotYmax - plotYmin)).toFixed(2)}
              </text>
              <text x={X(plotXmin + t * (plotXmax - plotXmin))} y="317" textAnchor="middle" fontSize="11">
                {(plotXmin + t * (plotXmax - plotXmin)).toFixed(2)}
              </text>
            </g>)}
            {rows.map(q => <circle key={`${dataset}:${q.roi_name}`} cx={X(q.training_loo_isc)} cy={Y(animated[`${dataset}:${q.roi_name}`] ?? (metric === 'accuracy' ? q.rr_ar_corr : q.history_gain))} r={(dataset === 'hcp_four_movie' ? names[q.roi_name] === selected : q.roi_name === selectedOther) ? 6 : 2.5} fill={colors[q.network] || '#888'} opacity={(dataset === 'hcp_four_movie' ? names[q.roi_name] === selected : q.roi_name === selectedOther) ? 1 : .65} stroke={(dataset === 'hcp_four_movie' ? names[q.roi_name] === selected : q.roi_name === selectedOther) ? '#222' : 'none'} onClick={() => {
              if (dataset === 'hcp_four_movie' && names[q.roi_name] != null)
                setSelected(names[q.roi_name]);
              else
                setSelectedOther(q.roi_name);
            }}>
              <title>{q.roi_name} · consistency {fmt(q.training_loo_isc)} · r {fmt(q.rr_ar_corr)} · gain {fmt(q.history_gain)}</title>
            </circle>)}
            <text x="350" y="340" textAnchor="middle" fontSize="12">
              {dataset === 'boldmoments' ? 'LOO event-pattern correlation' : 'Temporal LOO ISC'}
            </text>
          </svg>
          <div className="flex flex-wrap gap-2 text-xs">
            {Object.entries(colors).map(([k, c]) => <span key={k} style={{ color: c }}>● {networkNames[k]}</span>)}
          </div>
          <p className="text-xs mt-2">{dataset !== 'hcp_four_movie' && selectedOther && <>Selected: {selectedOther} · consistency {fmt(regional[selectedOther]?.training_loo_isc)} · RR-AR r {fmt(regional[selectedOther]?.rr_ar_corr)} · gain {fmt(regional[selectedOther]?.history_gain)}. </>}Parcel linking is enabled only for HCP. The scatterplot always uses RR-AR for accuracy.</p>
        </div>
      </div>
      <Pick label="HCP parcel" value={selected} onChange={setSelected} options={Object.fromEntries(Object.entries(lookup).map(([id, p]) => [id, p.name]))} />
      <p className="text-sm">{p?.name} · {p?.network} · {models[model]} accuracy: {fmt(p?.[model])} {dataset === 'hcp_four_movie' && <>· Consistency: {fmt(r?.training_loo_isc)} · History gain: {fmt(r?.history_gain)}</>}</p>
      <p className="text-xs text-stone-600">Source: fig04_fsaverage5.npz, fig04_parcels.csv, fig05_regional.csv. Surface colors clip at the displayed limits; selected values are unmodified. Accuracy colors use the paper’s turbo scale centered at 0.27. Mesh triangles follow the paper’s vertex-label rule, with medial-wall triangles masked.</p>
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
    (summary?.parcels || []).forEach((p, i) => {
      const last = result.at(-1);
      if (last?.network === p.network)
        last.count++;
      else
        result.push({ network: p.network, start: i, count: 1 });
    });
    return result;
  }, [summary]);
  const s = summary?.scores?.find(p => p.model === model);
  return <Panel title="Inspect functional connectivity" original={children}>
    <Pick label="Predictor · HCP, H = 32" value={model} onChange={setModel} options={models} />
    <p className="text-sm">Lower triangle: mean predicted FC (Pearson r). Upper triangle: between-subject SD of Fisher-z FC. Hover or tap a cell to inspect its exported value.</p>
    {matrix?.model === model ? <>
      <div className="max-w-[640px] mx-auto pl-4">
        <div className="flex h-2 mb-1">
          {groups.map(g => <span key={g.start} style={{ width: `${g.count / 10}%`, background: colors[g.network] }} />)}
        </div>
        <div className="relative">
          <div className="absolute -left-3 top-0 bottom-0 flex flex-col w-2">
            {groups.map(g => <span key={g.start} style={{ height: `${g.count / 10}%`, background: colors[g.network] }} />)}
          </div>
          <canvas ref={drawRef} width="1000" height="1000" className="w-full max-w-[640px] mx-auto cursor-crosshair" onPointerMove={e => { const r = e.currentTarget.getBoundingClientRect(); setCell([Math.max(0, Math.min(999, Math.floor((e.clientY - r.top) / r.height * 1000))), Math.max(0, Math.min(999, Math.floor((e.clientX - r.left) / r.width * 1000)))]); }} />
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
      {summary && <div className="grid gap-2 sm:grid-cols-2">
        <Pick label="Row parcel" value={String(cell[0])} onChange={v => setCell([Number(v), cell[1]])} options={Object.fromEntries(summary.parcels.map((p, i) => [String(i), p.name]))} />
        <Pick label="Column parcel" value={String(cell[1])} onChange={v => setCell([cell[0], Number(v)])} options={Object.fromEntries(summary.parcels.map((p, i) => [String(i), p.name]))} />
      </div>}
      <p className="text-sm">{summary?.parcels[cell[0]]?.name} × {summary?.parcels[cell[1]]?.name}: {cell[0] === cell[1] ? 'diagonal' : fmt(matrix.values[cell[0] * 1000 + cell[1]])} · {cell[0] > cell[1] ? 'Mean FC' : cell[0] < cell[1] ? 'Subject SD' : 'not scored'}</p>
    </> : <Status loading={!error} />}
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
    {kernel === 'neural' ? <p className="my-4 text-sm text-stone-600">Direct neural activity is the no-HRF comparison; no waveform is supplied.</p> : <Waveform points={wave} kernel={kernel} allKernels={data.kernels} />}
    <div className="flex flex-wrap gap-4">
      <Check checked={compare} onChange={setCompare}>Compare all four conditions</Check>
      <Check checked={ci} onChange={setCI}>95% bootstrap confidence intervals</Check>
    </div>
    <Chart series={series} labels={labels} index={index} onChange={setIndex} sd={ci} domain={[-.025, 1.035]} yLabel="RR-AR temporal ROI correlation, r" />
    <p className="text-xs text-stone-600">Source: fig06_kernels.csv and fig06_prediction.csv. Error bars are paired-realization bootstrap 95% confidence intervals. The waveform draws every tenth stored sample and the endpoint for responsiveness; the prediction points and interval bounds use all supplied values. the additional 4–10 s TTP conditions and never-refresh results were not supplied.</p>
  </>;
}
export function HrfWaveformExplorer({ children }) {
  const { data, loading } = useResearchData('hrf-explorer.json');
  return <Panel title="Hemodynamic timing and prediction" original={children}>
    {data ? <HrfContent data={data} /> : <Status loading={loading} />}
  </Panel>;
}
