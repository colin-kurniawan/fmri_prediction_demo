import React, { useState } from 'react';
import { datasets } from './resultsData.js';
import { Frame, Choices, Chart, Check, DataTable } from './ResultsChart.jsx';

export default function InteractiveFigure2({ children }) {
  const [dataset, setDataset] = useState(Object.keys(datasets)[0]);
  const [model, setModel] = useState('RR-AR');
  const [index, setIndex] = useState(5);
  const [sd, setSD] = useState(false);
  const d = datasets[dataset];
  const pixels = d.pixels.series[model],video=d.video.series[model];

  return (
    <Frame title="When do pretrained visual features help?"
      description="Compare matched visual-only inputs for the same downstream predictor, rather than comparing pixels with multimodal inputs."
      original={children}
    >
      <Choices
        label="Dataset"
        value={dataset}
        onChange={setDataset}
        options={Object.keys(datasets)}
      />
      <Choices
        label="Predictor"
        value={model}
        onChange={setModel}
        options={Object.keys(d.pixels.series)}
      />
      <Check checked={sd} onChange={setSD}>Show reported seed SD (where available)</Check>
      <Chart series={[{name:'Raw pixels',color:'#53616e',values:pixels,dashed:true},{name:'V-JEPA 2',color:'#925337',values:video}]}
        labels={d.pixels.h}
        index={index}
        onChange={setIndex}
        sd={sd}
      />
      <p className="text-sm font-semibold">Absolute representation gain: {(video[index][0]-pixels[index][0]).toFixed(3)} r</p>
      <details>
        <summary className="cursor-pointer text-sm">All saved intervals</summary>
        <DataTable headers={['H','Pixels','V-JEPA 2','Difference']}
          rows={d.pixels.h.map((h,i)=>[h,pixels[i][0].toFixed(3),video[i][0].toFixed(3),(video[i][0]-pixels[i][0]).toFixed(3)])}
        />
      </details>
      <figcaption>Manuscript numerical tables 55–56, 62–63, 69–70. SD is across seeds, not participants; deterministic ridge entries have no reported SD. These pipelines differ in feature dimensions and preprocessing.</figcaption>
    </Frame>
  );
}
