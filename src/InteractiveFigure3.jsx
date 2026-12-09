import React, { useState } from 'react';
import { datasets } from './resultsData.js';
import { Frame, Choices, Bars, DataTable } from './ResultsChart.jsx';
const fc = {
  'HCP 7T movies':[[.73,.04],[.59,.05],[.56,.05],[.58,.04],[.48,.04],[.58,.05],[.65,.04],[.63,.05]],
  'BOLD Moments':[[.63,.05],[.44,.04],[.18,.03],[.54,.03],[.19,.03],[.39,.03],[.38,.03],[.35,.05]],
  'Algonauts 2025':[[.69,.01],[.60,.01],[.63,.01],[.56,.04],[.47,.01],[.64,.01],[.38,.03],[.64,.01]]
};
fc['Algonauts 2025'][6]=[.69,.01];

export default function InteractiveFigure3({ children }) {
  const [dataset, setDataset] = useState('HCP 7T movies');
  const [metric, setMetric] = useState('FC similarity');
  const names = Object.keys(datasets[dataset].main.series);
  const d = datasets[dataset].main;
  const rows = names.map((m,i)=>[m,...(metric==='FC similarity'?fc[dataset][i]:d.series[m][d.h.indexOf('32')])]);

  return (
    <Frame title="Does prediction preserve brain connectivity?"
      description="Compare trajectory accuracy with functional-connectivity similarity at H = 32 TR. These are distinct metrics."
      original={children}
    >
      <Choices
        label="Dataset"
        value={dataset}
        onChange={setDataset}
        options={Object.keys(datasets)}
      />
      <Choices
        label="Metric"
        value={metric}
        onChange={setMetric}
        options={['FC similarity','Temporal accuracy']}/><Bars
        rows={rows}
        label={metric}
      />
      <p className="text-xs text-stone-600">Bars show mean r on a 0–1 scale; labels include subject SD.</p>
      <details>
        <summary className="cursor-pointer text-sm">Numerical results</summary>
        <DataTable headers={['Model','Mean r','Subject SD']}
          rows={rows.map(([m,v,e])=>[m,v.toFixed(3),e.toFixed(3)])}
        />
      </details>
      <figcaption>Appendix Table tab:fc_h32 (rounded values as printed) and main numerical tables. Original cortical maps and FC matrices remain accessible under Original figure; parcel-resolved data are required for interactive surfaces.</figcaption>
    </Frame>
  );
}
