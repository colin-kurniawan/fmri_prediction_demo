import React, { useState } from 'react';
import { datasets } from './resultsData.js';
import { Frame, Choices, Chart, Check, DataTable, colors } from './ResultsChart.jsx';
export default function InteractiveFigure1({ children }) {
  const [dataset, setDataset] = useState(Object.keys(datasets)[0]);
  const [selected, setSelected] = useState(['RR-AR', 'RR-stim']);
  const [history, setHistory] = useState(true);
  const [sd, setSD] = useState(false);
  const [index, setIndex] = useState(5);
  const d = datasets[dataset];
  const names = Object.keys(d.main.series);
  const stimulusOnly = ['RR-stim', 'TRIBE v2', 'MIRAGE'];
  const series = names.filter(m => selected.includes(m)).flatMap(m => [
    { name: m, color: colors[names.indexOf(m)], values: d.main.series[m], stimulusOnly: stimulusOnly.includes(m) },
    ...(history && d.history.series[m] ? [{ name: m + ' · history only', color: colors[names.indexOf(m)], values: d.history.series[m], dashed: true }] : [])
  ]);
  return (<Frame title="How does prediction accuracy change between scans?" description="Compare the eight predictors and available history-only refits across held-out subjects." original={children}>
    <Choices label="Dataset" value={dataset} onChange={setDataset} options={Object.keys(datasets)} />
    <div className="my-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {names.map(m => <Check key={m} checked={selected.includes(m)} onChange={v => setSelected(old => v ? [...old, m] : old.filter(x => x !== m))}>
        {m}
      </Check>)}
    </div>
    <div className="flex flex-wrap gap-4">
      <Check checked={history} onChange={setHistory}>History-only refits</Check>
      <Check checked={sd} onChange={setSD}>±1 subject SD</Check>
    </div>
    <Chart series={series} labels={d.main.h} index={index} onChange={setIndex} sd={sd} />
    <details>
      <summary className="cursor-pointer text-sm">Numerical results at selected interval</summary>
      <DataTable headers={['Predictor', 'Mean r', 'Subject SD']} rows={series.map(s => [s.name, ...s.values[index].map(v => v.toFixed(3))])} />
    </details>
    <figcaption>Source: fig03_benchmark.csv. Error bars are sample SD across held-out subjects after averaging seeds within each subject. The never condition uses a separate plotting position.</figcaption>
  </Frame>);
}
