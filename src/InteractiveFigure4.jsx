import React, { useState } from 'react';
import { Frame, Choices, Bars, DataTable } from './ResultsChart.jsx';
const data = {
  'HCP 7T movies':[.986,.989,-.498],
  'BOLD Moments':[.809,.871,-.381],
  'Algonauts 2025':[.969,.962,-.170]
};

export default function InteractiveFigure4({ children }) {
  const [mode, setMode] = useState('H = 32 · network gains');
  const [dataset, setDataset] = useState('HCP 7T movies');
  const rows = mode.startsWith('H = 32')?[['Control',.0445],['Default',.0417],['Visual',.0226]]:[['RR-AR accuracy',data[dataset][0]],['RR-stim accuracy',data[dataset][1]],['History gain',data[dataset][2]]];

  return (
    <Frame title="Where does measured history help most?"
      description="Explore reported network-level history gains and longer-horizon associations with response consistency."
      original={children}
    >
      <Choices
        label="Analysis"
        value={mode}
        onChange={setMode}
        options={['H = 32 · network gains','H = 96 · consistency associations']}
      />
      {mode.startsWith('H = 96')?<Choices label="Dataset" value={dataset} onChange={setDataset} options={Object.keys(data)}/>:<p className="text-sm">HCP · three networks reported in the main text</p>}
      <Bars
        rows={rows}
        min={mode.startsWith('H = 32')?0:-1}
        max={mode.startsWith('H = 32')?.05:1}
        label={mode}
      />
      <p className="text-xs">{mode.startsWith('H = 32')?'Absolute difference in temporal prediction correlation (RR-AR − RR-stim); axis 0–0.05.':'Spearman association across parcels; axis −1 to +1. These are descriptive spatial associations.'}</p>
      <details>
        <summary className="cursor-pointer text-sm">Numerical values</summary>
        <DataTable headers={['Quantity','Value']}
          rows={rows.map(([n,v])=>[n,v.toFixed(4)])}
        />
      </details>
      <figcaption>Section 4.3 and Appendix Table tab:regional_isc_association. Original H=32 parcel scatterplots are preserved; no individual parcel values have been reconstructed.</figcaption>
    </Frame>
  );
}
