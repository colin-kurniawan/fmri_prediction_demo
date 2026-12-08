import React, { useEffect, useRef, useState } from 'react';
import './interactive-overview.css';

// Coordinates are percentages of the ORIGINAL Figure 1 canvas. The artwork is
// displayed without cropping or redrawing; these regions only add interaction.
const STEPS = [
  {
    title: 'Cross-subject evaluation',
    label: 'Evaluation protocol',
    region: [13.0, 7.7, 74.0, 5.5],
    description: 'Train on other participants, then predict the BOLD response of held-out participants without refitting a model for them.',
    detail: 'All subsequent pathways share this cross-subject setting.',
  },
  {
    title: 'Encode the stimulus',
    label: 'Stimulus encoding',
    region: [1.2, 15.3, 32.1, 25.4],
    description: 'The movie is represented through video, audio, and text features. The paper compares raw pixels with pretrained visual representations such as V-JEPA 2.',
    detail: 'Pretrained features can improve predictions, but the magnitude of the gain depends on the predictor.',
  },
  {
    title: 'Observe recent BOLD history',
    label: 'Measured BOLD history',
    region: [1.2, 44.2, 29.8, 23.2],
    description: 'When available, C recent BOLD frames from the held-out participant give the predictor a subject-specific starting point.',
    detail: 'Stimulus-only predictors do not receive this measured history.',
  },
  {
    title: 'Stimulus-only prediction',
    label: 'Prediction pathway A',
    region: [44.5, 15.3, 36.1, 16.1],
    description: 'The model predicts brain responses from stimulus features alone. RR-stim is the linear reference; TRIBE v2 and MIRAGE-adapted are nonlinear examples.',
    detail: 'This pathway cannot use recent measurements from the target participant.',
  },
  {
    title: 'History-conditioned prediction',
    label: 'Prediction pathway B',
    region: [44.5, 32.6, 36.1, 19.9],
    description: 'The predictor combines stimulus features with recent measured BOLD. RR-AR is the linear reference; MLP, GRU, BrainVista, and NeuroWorld represent nonlinear variants.',
    detail: 'Predictions can be rolled forward between periodic measured-BOLD refreshes.',
  },
  {
    title: 'History-only prediction',
    label: 'Prediction pathway C',
    region: [44.5, 55.0, 36.1, 9.3],
    description: 'A history-only predictor forecasts future BOLD using measured brain history, without stimulus features; the overview references Paugam et al. (2024).',
    detail: 'This pathway isolates what recent BOLD history can explain without movie inputs.',
  },
  {
    title: 'Predict a held-out trajectory',
    label: 'Prediction output',
    region: [85.5, 19.5, 13.6, 28.8],
    description: 'All three pathways produce predicted BOLD trajectories for a participant who was not used to fit the model.',
    detail: 'The comparison studies performance as the interval between measured-BOLD refreshes grows.',
  },
  {
    title: 'Three empirical insights',
    label: 'Main findings',
    region: [1.2, 69.4, 48.6, 28.3],
    description: 'Pretrained features generally help; measured BOLD history often provides larger gains that fade over a rollout; additional nonlinear prediction complexity offers limited benefit.',
    detail: 'These are empirical findings from the study, not live model outputs from this interface.',
  },
  {
    title: 'Why does predictability vary?',
    label: 'Interpretation',
    region: [50.3, 69.4, 48.4, 28.3],
    description: 'Cross-subject response similarity helps explain regional prediction accuracy. In simulations, slower hemodynamic response functions prolong the usefulness of BOLD history.',
    detail: 'The original figure connects the prediction comparison to regional similarity and hemodynamic timing.',
  },
];

export default function InteractiveOverview() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [showHighlight, setShowHighlight] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const nextRef = useRef(null);
  const base = import.meta.env.BASE_URL;
  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setStep((s) => {
        if (s >= STEPS.length - 1) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, 5000);
    return () => window.clearInterval(id);
  }, [playing]);

  useEffect(() => {
    if (!expanded) return;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => { if (e.key === 'Escape') setExpanded(false); };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = oldOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [expanded]);

  const go = (number) => {
    setStep(Math.max(0, Math.min(STEPS.length - 1, number)));
    setPlaying(false);
    setShowHighlight(true);
  };

  const figure = (modal = false) => (
    <div className={'figwalk-canvas' + (modal ? ' figwalk-canvas-modal' : '')}>
      <img
        src={base + 'figures/fig1_minimal_history_only_v3.png'}
        alt="Original Figure 1: stimulus encoding, recent measured BOLD history, stimulus-only, history-conditioned and history-only prediction, predicted trajectories, three empirical insights, and factors explaining predictability"
        draggable="false"
      />
      {showHighlight && (
        <div
          className="figwalk-highlight"
          style={{ left: current.region[0] + '%', top: current.region[1] + '%', width: current.region[2] + '%', height: current.region[3] + '%' }}
          aria-hidden="true"
        />
      )}
      {STEPS.map((item, i) => (
        <button
          key={item.label}
          type="button"
          className="figwalk-hotspot"
          style={{ left: item.region[0] + '%', top: item.region[1] + '%', width: item.region[2] + '%', height: item.region[3] + '%' }}
          onClick={() => go(i)}
          aria-label={'Explore step ' + (i + 1) + ': ' + item.title}
          title={'Step ' + (i + 1) + ': ' + item.title}
        />
      ))}
    </div>
  );

  return (
    <figure className="figwalk" aria-label="Guided walkthrough of the original Figure 1">
      <div className="figwalk-topline">
        <div>
          <span className="figwalk-kicker">INTERACTIVE FIGURE 1 · PAPER OVERVIEW</span>
          <h3>How naturalistic fMRI prediction works</h3>
          <p>Walk through the original figure, one processing stage at a time. Click any highlighted section to explore it.</p>
        </div>
        <div className="figwalk-top-actions">
          <button type="button" onClick={() => setShowHighlight((v) => !v)} aria-pressed={showHighlight}>{showHighlight ? 'Hide highlight' : 'Show highlight'}</button>
          <button type="button" onClick={() => setExpanded(true)}>Expand figure ⤢</button>
        </div>
      </div>
      {figure()}
      <div className="figwalk-progress" role="group" aria-label="Figure walkthrough steps">
        {STEPS.map((item, i) => <button
          key={item.label}
          type="button"
          className={i === step ? 'is-selected' : ''}
          onClick={() => go(i)}
          aria-current={i === step ? 'step' : undefined}
          aria-label={'Step ' + (i + 1) + ': ' + item.title}
          title={item.title}
        >{i + 1}</button>)}
      </div>
      <div className="figwalk-explanation" aria-live="polite" aria-atomic="true">
        <div className="figwalk-counter">STEP {step + 1} OF {STEPS.length} <span>· {current.label}</span></div>
        <h4>{current.title}</h4>
        <p>{current.description}</p>
        <p className="figwalk-detail">{current.detail}</p>
        <div className="figwalk-navigation">
          <button type="button" disabled={step === 0} onClick={() => go(step - 1)}>← Previous</button>
          <button type="button" onClick={() => { if (!playing && isLast) setStep(0); setPlaying((v) => !v); setShowHighlight(true); }}>{playing ? 'Pause tour' : '▶ Play walkthrough'}</button>
          <button type="button" ref={nextRef} onClick={() => go(isLast ? 0 : step + 1)}>{isLast ? 'Restart ↺' : 'Next step →'}</button>
        </div>
      </div>
      {/*<figcaption>The exact artwork from the paper's Figure 1 is shown unchanged; highlights and step-by-step explanations are interactive overlays. This walkthrough is explanatory, not a fitted-model demonstration. <a href={base + 'figures/fig1_minimal_history_only_v3.pdf'} target="_blank" rel="noreferrer">Original Figure 1 PDF ↗</a></figcaption>*/}
      {expanded && (
        <div className="figwalk-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setExpanded(false); }}>
          <div className="figwalk-modal" role="dialog" aria-modal="true" aria-label="Expanded Figure 1">
            <div className="figwalk-modal-toolbar"><strong>Figure 1 · {current.title}</strong><button type="button" onClick={() => setExpanded(false)} aria-label="Close expanded figure">×</button></div>
            <div className="figwalk-modal-scroll">{figure(true)}</div>
            <div className="figwalk-modal-footer"><button type="button" onClick={() => go(step - 1)} disabled={step === 0}>← Previous</button><span>Step {step + 1} / {STEPS.length}</span><button type="button" onClick={() => go(isLast ? 0 : step + 1)}>{isLast ? 'Restart' : 'Next →'}</button></div>
          </div>
        </div>
      )}
    </figure>
  );
}
