import React, { useState } from 'react';
import { simulations } from './resultsData.js';
import { Frame, Choices, Chart, Check, DataTable } from './ResultsChart.jsx';

const inputsList = ['History + stimulus', 'History only'];
const peaks = [4, 5, 6, 7, 8, 9, 10];
const observationColors = {
  'Direct neural': '#57534e',
  'Fast · 2 s': '#16838c',
  'Medium · 6 s': '#ad791d',
  'Slow · 10 s': '#925337',
};

// Optional research export. Vite bundles it if it exists at build time.
const files = import.meta.glob('./hrfInData.json', {
  eager: true,
  import: 'default',
});
const inData = files['./hrfInData.json'] ?? {};

function HrfCurve({ samples, peak }) {
  const W = 720;
  const H = 240;
  const L = 65;
  const R = 25;
  const T = 20;
  const B = 45;
  const xmax = Math.max(...samples.map(([t]) => t), 1);
  const ymin = Math.min(0, ...samples.map(([, v]) => v));
  const ymax = Math.max(0, ...samples.map(([, v]) => v));
  const x = t => L + t / xmax * (W - L - R);
  const y = v => T + (ymax - v) / (ymax - ymin || 1) * (H - T - B);

  return (
    <div className="my-5 overflow-x-auto">
      <h4 className="font-semibold">IN HRF waveform · TTP {peak} s</h4>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[320px]" role="img" aria-label={`Measured simulation HRF waveform for TTP ${peak} seconds`}>
        {Array.from({ length: 5 }, (_, i) => ymin + (ymax - ymin) * i / 4).map((v, i) => (
          <g key={i}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#dedbd6" />
            <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#57534e">{v.toPrecision(3)}</text>
          </g>
        ))}
        {Array.from({ length: 5 }, (_, i) => xmax * i / 4).map(t => (
          <text key={t} x={x(t)} y={H - B + 18} textAnchor="middle" fontSize="11" fill="#57534e">{t.toFixed(1)}</text>
        ))}
        <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} stroke="#a8a29e" />
        <polyline points={samples.map(([t, v]) => `${x(t)},${y(v)}`).join(' ')} fill="none" stroke="#925337" strokeWidth="2.5" />
        <text x={(L + W - R) / 2} y={H - 5} textAnchor="middle" fontSize="12" fill="#57534e">Time after pulse (s)</text>
        <text transform={`translate(13 ${H / 2}) rotate(-90)`} textAnchor="middle" fontSize="11" fill="#57534e">BOLD / pulse area</text>
      </svg>
    </div>
  );
}

export default function InteractiveFigure5({ children }) {
  const [version, setVersion] = useState('Original simulation');
  const [schedule, setSchedule] = useState('Sustained');
  const [inputs, setInputs] = useState('History + stimulus');
  const [observations, setObservations] = useState(Object.keys(observationColors));
  const [peak, setPeak] = useState(6);
  const [index, setIndex] = useState(5);
  const [sd, setSD] = useState(false);

  const original = simulations[schedule];
  const isIN = version === 'IN version (4–10 s)';
  const selected = inData.predictions?.[schedule]?.[String(peak)]?.[inputs];
  const samples = inData.kernels?.[String(peak)];
  const validSamples = Array.isArray(samples) && samples.length > 1 && samples.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite));
  const validPrediction = Array.isArray(selected?.h) && selected.h.length > 0 && Array.isArray(selected?.series?.['RR-AR']) && selected.h.length === selected.series['RR-AR'].length && selected.series['RR-AR'].every(p => Array.isArray(p) && p.length >= 1 && Number.isFinite(p[0]) && (p[1] == null || Number.isFinite(p[1])));
  const labels = isIN
    ? (validPrediction ? selected.h : [])
    : original['Direct neural'][inputs].h;
  const currentIndex = Math.min(index, Math.max(0, labels.length - 1));
  const series = isIN
    ? (validPrediction ? [{ name: `IN · TTP ${peak} s`, color: '#925337', values: selected.series['RR-AR'] }] : [])
    : Object.keys(original).filter(name => observations.includes(name)).map(name => ({
        name,
        color: observationColors[name],
        values: original[name][inputs].series['RR-AR'],
        dashed: name === 'Direct neural',
      }));

  return (
    <Frame
      title="How long does a slower HRF sustain prediction?"
      description="Explore how hemodynamic timing influences the predictive value of recent measured BOLD across refresh intervals."
      original={children}
    >
      <Choices label="Simulation version" value={version} onChange={setVersion} options={['Original simulation', 'IN version (4–10 s)']} />
      {isIN && (
        <div className="my-5 border-y border-stone-300 py-4">
          <Choices label="HRF time to peak (seconds)" value={String(peak)} onChange={v => setPeak(Number(v))} options={peaks.map(String)} />
          <p className="text-sm text-stone-600">Selected TTP: {peak} s. Compare forecast accuracy across refresh intervals to examine sustained predictability.</p>
          {validSamples ? (
            <HrfCurve samples={samples} peak={peak} />
          ) : (
            <p className="mt-3 text-sm text-stone-600" role="status">The IN waveform for {peak} s has not been supplied. No simulated waveform is substituted.</p>
          )}
        </div>
      )}
      <Choices label="Stimulation schedule" value={schedule} onChange={setSchedule} options={Object.keys(simulations)} />
      <Choices label="RR-AR inputs" value={inputs} onChange={setInputs} options={inputsList} />
      <div className="my-4 flex flex-wrap gap-3">
        {!isIN && Object.keys(original).map(name => (
          <Check key={name} checked={observations.includes(name)} onChange={v => setObservations(old => v ? [...old, name] : old.filter(x => x !== name))}>
            {name}
          </Check>
        ))}
        <Check checked={sd} onChange={setSD}>±1 SD</Check>
      </div>
      {isIN && !validPrediction ? (
        <div className="my-5 border border-stone-300 bg-stone-50 p-5" role="status">
          <h4 className="font-semibold">IN prediction results not available</h4>
          <p className="mt-2 text-sm">The research export for TTP {peak} s, {schedule}, and {inputs.toLowerCase()} is required to plot this condition. Original simulation values are not reused as IN results.</p>
        </div>
      ) : (
        <>
          <Chart series={series} labels={labels} index={currentIndex} onChange={setIndex} sd={sd} />
          {!isIN && (
            <p className="text-sm">Slow minus fast at this interval: {(original['Slow · 10 s'][inputs].series['RR-AR'][currentIndex][0] - original['Fast · 2 s'][inputs].series['RR-AR'][currentIndex][0]).toFixed(3)} r</p>
          )}
          <details>
            <summary className="cursor-pointer text-sm">Numerical results at selected interval</summary>
            <DataTable headers={['Observation', 'Mean r', 'SD']} rows={series.map(s => [s.name, s.values[currentIndex][0].toFixed(3), s.values[currentIndex][1]?.toFixed(3) ?? 'Not supplied'])} />
          </details>
        </>
      )}
      <figcaption>
        {isIN ? 'IN version: only supplied experimental results are displayed. The selector is prepared for integer TTP conditions from 4 to 10 seconds; available conditions must be confirmed with the research team.' : 'Original simulation: manuscript numerical tables 31–54. TR = 1 s. Optional error bars represent SD, not the paired bootstrap confidence intervals in the original figure. The original circuit and HRF waveform plots remain available under Original figure.'}
      </figcaption>
    </Frame>
  );
}
