import React, { useEffect, useState } from 'react';

export default function PredictionSimulator() {
  const C = 8;
  const lastFrame = 40;
  const [interval, setIntervalValue] = useState('4');
  const [frame, setFrame] = useState(9);
  const [playing, setPlaying] = useState(false);
  const H = interval === 'Never' ? Infinity : Number(interval);
  const lastRefresh = H === Infinity ? C : C + Math.floor((frame - C - 1) / H) * H;
  const measured = Math.max(0, Math.min(C, lastRefresh - (frame - C) + 1));
  const predicted = C - measured;
  const refreshed = frame > C + 1 && frame === lastRefresh + 1;

  useEffect(() => {
    if (!playing || frame === lastFrame) return;
    const timer = window.setTimeout(() => {
      setFrame(frame + 1);
      if (frame + 1 === lastFrame) setPlaying(false);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [playing, frame]);

  function go(n) {
    setPlaying(false);
    setFrame(Math.max(C + 1, Math.min(lastFrame, n)));
  }

  return (
    <figure className="evidence">
      <div className="eyebrow">Interactive benchmark · Section 3.4</div>
      <h3 className="mt-2 font-serif text-2xl text-stone-900">Explore the prediction protocol</h3>
      <p className="mt-2 text-sm text-stone-600">Change the refresh interval to see how measured BOLD and previous predictions enter the rolling history.</p>
      <div className="my-5 border-y border-stone-300 py-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span>Context length (C)</span><strong>8 frames</strong></div>
        <p className="mb-2 mt-4 text-sm font-medium">Refresh interval (H)</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Refresh interval">
          {['1','2','4','8','16','Never'].map(value => (
            <button key={value} type="button" aria-pressed={interval === value}
              onClick={() => {setPlaying(false); setIntervalValue(value); setFrame(9);}}
              className={interval === value ? '!bg-[#925337] !text-white !border-[#925337]' : ''}>{value}</button>
          ))}
        </div>
      </div>
      <div className="border border-stone-300 bg-white p-3 sm:p-4">
        <div className="flex flex-wrap justify-between gap-2 text-sm"><span className="text-stone-500">Current prediction</span><strong className="text-[#925337]">Frame {frame}</strong></div>
        <div className="overflow-x-auto">
          <svg viewBox="0 0 820 130" className="mt-3 block w-full min-w-[650px]" role="img" aria-label={`Predict frame ${frame} using frames ${frame-C} through ${frame-1}: ${measured} measured and ${predicted} previously predicted inputs`}>
            <rect x={10+(frame-C-1)*20} y="29" width="160" height="56" rx="3" fill="none" stroke="#57534e" strokeDasharray="4 3" />
            <text x={90+(frame-C-1)*20} y="20" textAnchor="middle" fontSize="12" fill="#57534e">Input window</text>
            {Array.from({length:lastFrame}, (_,i) => i+1).map(n => {
              const inWindow = n >= frame-C && n < frame;
              const target = n === frame;
              const color = target ? '#ad7657' : !inWindow ? '#e7e5e4' : n <= lastRefresh ? '#879c80' : '#ad7657';
              return <g key={n}><rect x={12+(n-1)*20} y="36" width="16" height="42" rx="2" fill={color} stroke={target?'#723d27':'none'} strokeWidth="2"/><text x={20+(n-1)*20} y="61" textAnchor="middle" fontSize="10" fill={inWindow||target?'white':'#78716c'}>{n}</text></g>;
            })}
            <path d={`M${20+(frame-1)*20} 82 v12`} stroke="#925337" />
            <text x={Math.min(780,20+(frame-1)*20)} y="109" textAnchor="middle" fontSize="11" fill="#925337">Target {frame}</text>
          </svg>
        </div>
        <div className="flex flex-wrap justify-center gap-4 text-xs text-stone-600">
          {[["#879c80","Measured input"],["#ad7657","Predicted / target"],["#e7e5e4","Outside current window"]].map(([color,label])=><span key={label} className="flex items-center gap-2"><span className="inline-block h-3 w-3" style={{backgroundColor:color}}/>{label}</span>)}
        </div>
      </div>
      <label className="mt-4 block text-sm" htmlFor="bold-frame">Prediction frame: {frame}</label>
      <input id="bold-frame" type="range" min={C+1} max={lastFrame} step="1" value={frame} onChange={e=>go(Number(e.target.value))} className="w-full accent-[#925337]" />
      <div className="my-5 grid grid-cols-2 gap-4 border-y border-stone-300 py-4" aria-live="polite">
        <div><p className="text-xs text-stone-600">Measured inputs</p><strong className="font-serif text-3xl text-[#607557]">{measured}</strong></div>
        <div><p className="text-xs text-stone-600">Previously predicted inputs</p><strong className="font-serif text-3xl text-[#925337]">{predicted}</strong></div>
      </div>
      <p className="text-sm text-stone-700">To predict frame {frame}, the model uses frames {frame-C}–{frame-1}. {interval==='Never'?'Measured BOLD is supplied only at initialization.':`Measured history is refreshed after every ${H} prediction ${H===1?'step':'steps'}.`} {refreshed?'A new measured context has just replaced the rolling history.':''}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={()=>go(9)}>Reset</button>
        <button type="button" disabled={frame===9} onClick={()=>go(frame-1)}>← Previous</button>
        <button type="button" onClick={()=>{if(playing){setPlaying(false);}else{if(frame===lastFrame)setFrame(9);setPlaying(true);}}}>{playing?'Pause':'▶ Play'}</button>
        <button type="button" disabled={frame===lastFrame} onClick={()=>go(frame+1)}>Next frame →</button>
      </div>
    </figure>
  );
}
