import React, { useState } from 'react';
import { datasets } from './resultsData.js';
import { Frame, Choices, Chart, Check, DataTable } from './ResultsChart.jsx';
export default function InteractiveFigure2({ children }) {
  const [dataset, setDataset] = useState(Object.keys(datasets)[0]);
  const [model, setModel] = useState('RR-AR');
  const [index, setIndex] = useState(5);
  const [sd, setSD] = useState(false);
  const d = datasets[dataset];
  const available = Object.keys(d.pixels.series);
  const selectedModel = available.includes(model) ? model : 'RR-AR';
  const pixels = d.pixels.series[selectedModel];
  const video = d.video.series[selectedModel];
  const stimulusOnly = selectedModel !== 'RR-AR' && selectedModel !== 'GRU';
  return (<Frame title="When do pretrained visual features help?" description="Compare matched visual-only inputs for the same downstream predictor, rather than comparing pixels with multimodal inputs." original={children}>
    <Choices label="Dataset" value={dataset} onChange={value => {
      setDataset(value);
      if (!datasets[value].pixels.series[model])
        setModel('RR-AR');
    }} options={Object.keys(datasets)} />
    <Choices label="Predictor" value={selectedModel} onChange={setModel} options={available} />
    <Check checked={sd} onChange={setSD}>Show reported seed SD (where available)</Check>
    <Chart series={[{ name: 'Raw pixels', color: '#e77500', values: pixels, stimulusOnly }, { name: 'V-JEPA 2', color: '#087f8c', values: video, stimulusOnly }]} labels={d.pixels.h} index={index} onChange={setIndex} sd={sd} neverPosition={Math.log2(768)} />
    <p className="text-sm font-semibold">Absolute representation gain: {(video[index][0] - pixels[index][0]).toFixed(3)} r</p>
    <details>
      <summary className="cursor-pointer text-sm">All saved intervals</summary>
      <DataTable headers={['H', 'Pixels', 'V-JEPA 2', 'Difference']} rows={d.pixels.h.map((h, i) => [h, pixels[i][0].toFixed(3), video[i][0].toFixed(3), (video[i][0] - pixels[i][0]).toFixed(3)])} />
    </details>
    <figcaption>Source: fig02_representation.csv. Only exported matched visual-input conditions are shown. SD is across replicated seeds; deterministic ridge entries have no independent seed SD. These pipelines differ in feature dimensions and preprocessing.</figcaption>
  </Frame>);
}
