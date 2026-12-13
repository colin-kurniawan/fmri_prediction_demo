import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { paper } from './paper.js';
import './style.css';
import InteractiveOverview from './InteractiveOverview.jsx';
import PredictionSimulator from './PredictionSimulator.jsx';
import InteractiveFigure1 from './InteractiveFigure1.jsx';
import InteractiveFigure2 from './InteractiveFigure2.jsx';
import InteractiveFigure3 from './InteractiveFigure3.jsx';
import InteractiveFigure4 from './InteractiveFigure4.jsx';
import InteractiveFigure5 from './InteractiveFigure5.jsx';
const base = import.meta.env.BASE_URL;
// Keep navigation synchronized with the sections rendered below.
const sections = [
  ['overview', 'Overview'],
  ['benchmark', 'Benchmark'],
  ['results', 'Results & figures'],
  ['conclusion', 'Conclusion'],
  ['citation', 'Citation'],
];
function Section({ id, children }) {
  const i = sections.findIndex(s => s[0] === id);
  return <section id={id} className="scroll-mt-8 border-t border-stone-300 py-10">
    <div className="mb-5 flex items-baseline gap-4">
      <span className="font-mono text-xs text-[#925337]">
        {String(i + 1).padStart(2, '0')}
      </span>
      <h2 className="font-serif text-3xl text-stone-900">
        {sections[i][1]}
      </h2>
    </div>
    {children}
  </section>;
}
function Resources() {
  return <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
    {[['Full paper (arXiv)', 'https://arxiv.org/abs/2611.04041'], ['BibTeX', '#citation']].map(([label, url]) => url ? <a key={label} className="underline underline-offset-4" href={url}>{label} ↗</a> : <span key={label} className="text-stone-500">{label} · pending</span>)}
  </div>;
}
function PaperFigure({ src, title, caption, source }) {
  const [isOpen, setIsOpen] = useState(false);
  const closeButton = useRef(null);
  const opener = useRef(null);
  const imageUrl = base + 'figures/' + src;
  useEffect(() => {
    if (!isOpen)
      return;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButton.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape')
        setIsOpen(false);
      if (event.key === 'Tab') {
        event.preventDefault();
        closeButton.current?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = oldOverflow;
      document.removeEventListener('keydown', onKeyDown);
      opener.current?.focus();
    };
  }, [isOpen]);
  return (<React.Fragment>
    <figure className="evidence paper-figure">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h3 className="font-serif text-xl text-stone-900">
          {title}
        </h3>
        <span className="eyebrow">
          {source}
        </span>
      </div>
      <button ref={opener} type="button" onClick={() => setIsOpen(true)} aria-label={'Enlarge figure: ' + title} className="mt-4 block w-full cursor-zoom-in !border-0 !bg-transparent !p-0 text-left">
        <img src={imageUrl} alt={title} className="block w-full h-auto" loading="lazy" />
      </button>
      <figcaption>
        {caption}
        {' '}
        <button type="button" onClick={() => setIsOpen(true)} className="!border-0 !bg-transparent !p-0 underline underline-offset-2 hover:!bg-transparent">
          View full size
        </button>
      </figcaption>
    </figure>
    {isOpen ? (<div role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget)
        setIsOpen(false);
    }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-6">
      <div role="dialog" aria-modal="true" aria-label={title} className="relative flex max-h-full w-full max-w-[1600px] flex-col overflow-hidden rounded-sm bg-white shadow-2xl">
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-stone-200 px-4 py-3 sm:px-6">
          <h2 className="truncate font-serif text-base text-stone-900 sm:text-xl">
            {title}
          </h2>
          <button ref={closeButton} type="button" onClick={() => setIsOpen(false)} aria-label="Close enlarged figure and return to paper" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full !border-0 !bg-stone-100 text-2xl leading-none hover:!bg-stone-200">
            ×
          </button>
        </div>
        <div className="min-h-0 overflow-auto p-3 sm:p-6">
          <img src={imageUrl} alt={title} className="mx-auto h-auto max-w-full" />
          <p className="mt-3 text-sm text-stone-600">
            {caption}
          </p>
        </div>
      </div>
    </div>) : null}
  </React.Fragment>);
}
function ResultQuestion({ id, number, topic, question, children }) {
  return (<section id={id} aria-labelledby={`${id}-heading`} className="mt-9 scroll-mt-8 border-t border-stone-300 pt-6">
    <p className="eyebrow mb-2 text-[#925337]">{number} · {topic}</p>
    <h3 id={`${id}-heading`} className="mb-3 font-serif text-2xl leading-tight text-stone-900">
      {question}
    </h3>
    {children}
  </section>);
}
const resultTopics = [
  ['result-representation', 'Stimulus representations'],
  ['result-performance', 'Predictor performance'],
  ['result-regional', 'Regional analysis'],
  ['result-hemodynamic', 'Hemodynamic analysis'],
];
function ResultsGallery() {
  return (<div>
    <p className="mt-2 mb-4 max-w-[78ch] text-base leading-relaxed text-stone-700">
      Compare the reported results across datasets. Each interactive panel also offers the paper figure.
    </p>
    <nav aria-label="Results topics" className="my-6 grid gap-2 border-y border-stone-300 py-4 sm:grid-cols-2">
      {resultTopics.map(([id, label], i) => (<a key={id} href={`#${id}`} className="flex items-center gap-3 py-2 text-sm text-stone-700 hover:text-[#925337]">
        <span className="font-mono text-xs text-[#925337]">03.{i + 1}</span>
        {label}
      </a>))}
    </nav>
    <ResultQuestion id="result-representation" number="03.1" topic="Stimulus representations" question="Do pretrained stimulus representations improve prediction?">
      <p className="mt-2 mb-4 max-w-[78ch] text-base leading-relaxed text-stone-700">Compare raw pixels and pretrained V-JEPA 2 using the same downstream predictors.</p>
      <InteractiveFigure2>
        <PaperFigure src="fig02_representation.png" title="Figure 2 · Visual representation comparison: Pixels versus V-JEPA" source="Imaging Neuroscience export · Figure 2" caption="Richer pretrained visual features generally improve temporal BOLD prediction, particularly when measured BOLD is refreshed less often." />
      </InteractiveFigure2>
    </ResultQuestion>
    <ResultQuestion id="result-performance" number="03.2" topic="Predictor performance" question="When does model complexity matter for BOLD prediction?">
      <p className="mt-2 mb-4 max-w-[78ch] text-base leading-relaxed text-stone-700">The central comparison: linear RR-AR versus parameter-matched nonlinear MLP and GRU, across all three datasets.</p>
      <InteractiveFigure1>
        <PaperFigure src="fig03_benchmark.png" title="Figure 3 · Main results across HCP, BOLD Moments and Algonauts 2025" source="Imaging Neuroscience export · Figure 3" caption="Recent measured BOLD supports strong short-interval prediction, while stimulus information grows more valuable as the interval between measurements increases." />
      </InteractiveFigure1>
    </ResultQuestion>
    <ResultQuestion id="result-regional" number="03.3" topic="Regional analysis" question="Where does measured BOLD history help most?">
      <p className="mt-2 mb-4 max-w-[78ch] text-base leading-relaxed text-stone-700">Regions with higher cross-subject response consistency are generally easier to predict; regions with lower consistency tend to gain more from recent measured BOLD history.</p>
      <h4 className="mt-5 mb-2 font-serif text-xl text-stone-900">Regional prediction and functional connectivity</h4>
      <InteractiveFigure3>
        <PaperFigure src="fig04_brain_fc.png" title="Figure 4 · Regional prediction and functional connectivity" source="Imaging Neuroscience export · Figure 4" caption="HCP parcel correlations and predicted functional-connectivity summaries for four models at H = 32." />
      </InteractiveFigure3>
      <h4 className="mt-7 mb-2 font-serif text-xl text-stone-900">Regional accuracy and history gains</h4>
      <InteractiveFigure4>
        <PaperFigure src="fig05_regional.png" title="Figure 5 · Regional accuracy and measured-history gains" source="Imaging Neuroscience export · Figure 5" caption="Across HCP, BOLD Moments and Algonauts, regional prediction accuracy and the gain from measured BOLD history vary with training-subject response consistency." />
      </InteractiveFigure4>
    </ResultQuestion>
    <ResultQuestion id="result-hemodynamic" number="03.4" topic="Hemodynamic analysis" question="How does HRF timing affect sustained predictability?">
      <p className="mt-2 mb-4 max-w-[78ch] text-base leading-relaxed text-stone-700">Slower hemodynamic responses generally sustain history-conditioned predictability over longer refresh intervals.</p>
      <InteractiveFigure5>
        <PaperFigure src="fig06_hrf.png" title="Figure 6 · Hemodynamic time-scale simulation" source="Imaging Neuroscience export · Figure 6" caption="Simulations with fast, medium and slow hemodynamic response functions examine how measured BOLD history supports prediction across refresh intervals and stimulus schedules." />
      </InteractiveFigure5>
    </ResultQuestion>
  </div>);
}
const publicCitation = `@article{zhao2026modelcomplexity,
  title={When Model Complexity Matters in Cross-Subject Naturalistic fMRI Prediction},
  author={Zhao, Junhao and Kang, Jacob and Kurniawan, Colin and Simberg, David and Xu, Nan},
  journal={arXiv preprint arXiv:2611.04041},
  year={2026},
  url={https://arxiv.org/abs/2611.04041}
}`;
function Citation() {
  const [status, setStatus] = useState('');
  return <div className="evidence">
    <button onClick={async () => {
      try {
        await navigator.clipboard.writeText(publicCitation);
        setStatus('Copied');
      }
      catch {
        setStatus('Select and copy the text manually');
      }
    }}>Copy BibTeX</button>
    <span role="status" className="ml-3 text-sm">
      {status}
    </span>
    <pre className="mt-4 whitespace-pre-wrap break-words text-xs">
      {publicCitation}
    </pre>
    <figcaption>Citation for the public arXiv preprint.</figcaption>
  </div>;
}
function App() {
  const [active, setActive] = useState('overview');
  useEffect(() => {
    const update = () => {
      let current = sections[0][0];
      for (const [id] of sections) {
        if (document.getElementById(id)?.getBoundingClientRect().top < 150)
          current = id;
      }
      setActive(current);
    };
    window.addEventListener('scroll', update, { passive: true });
    update();
    return () => window.removeEventListener('scroll', update);
  }, []);
  return <>
    <header className="border-b border-stone-300">
      <div className="mx-auto flex max-w-[1540px] flex-wrap items-center justify-between gap-2 px-6 py-5 md:px-10">
        <a href="#top" className="font-serif text-xl text-stone-900">INSPIRE Lab, University of Maryland</a>
      </div>
    </header>
    <div id="top" className="mx-auto grid max-w-[1540px] gap-8 px-6 py-8 md:grid-cols-[210px_minmax(0,1fr)] md:gap-12 md:px-10 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-12">
      <aside className="md:sticky md:top-6 md:max-h-[calc(100vh-48px)] md:overflow-y-auto md:self-start">
        <nav aria-label="Contents">
          <p className="eyebrow mb-4">On this page</p>
          <div className="flex flex-wrap gap-1 md:flex-col">
            {sections.map(([id, label], i) => <a key={id} href={'#' + id} aria-current={active === id ? 'location' : undefined} className={'flex items-center gap-3 border-l-2 px-3 py-2 text-sm ' + (active === id ? 'border-[#925337] bg-[#eee7dc] text-[#723d27]' : 'border-transparent text-stone-600 hover:text-stone-900')}>
              <span className="font-mono text-xs opacity-60">
                {String(i + 1).padStart(2, '0')}
              </span>
              {label}
            </a>)}
          </div>
        </nav>
        <div className="mt-7 hidden border-t border-stone-300 pt-5 md:block">
          <p className="eyebrow mb-3">Resources</p>
          <div className="sidebar-links">
            <Resources />
          </div>
        </div>
      </aside>
      <main className="min-w-0 max-w-[1100px]">
        <div className="pb-12 pt-4">
          <div className="mb-6 flex items-center gap-3 text-xs uppercase tracking-[.18em] text-[#925337]"><span className="h-px w-8 bg-[#925337]" /> Research article</div>
          <h1 className="font-serif text-[clamp(2.3rem,5vw,4.1rem)] leading-[1.08] tracking-[-.035em] text-stone-900">
            When Model Complexity Matters in Cross-Subject Naturalistic fMRI Prediction
          </h1>
          <div className="my-8 border-l-2 border-stone-300 pl-5">
            <p className="font-medium">
              Junhao Zhao, Jacob Kang, Colin Kurniawan, David Simberg, Nan Xu
            </p>
            <p className="text-sm text-stone-500">
              University of Maryland, College Park
            </p>
          </div>
          <Resources />
        </div>
        <Section id="overview">
          <p className="mb-5 max-w-[72ch] text-stone-700">When is additional model complexity useful for predicting the BOLD responses of held-out participants?</p>
          <div className="mb-7 grid gap-3 lg:grid-cols-3" aria-label="Three main findings">
            {[
              ['01', 'Richer stimulus representations help', 'Pretrained visual features generally improve prediction over raw pixels.', 'result-representation'],
              ['02', 'Nonlinearity can help without history', 'Nonlinear stimulus-only predictors can improve on linear stimulus readouts.', 'result-performance'],
              ['03', 'Linear autoregression excels with history', 'With recent measured BOLD, RR-AR generally outperforms nonlinear alternatives.', 'result-performance'],
            ].map(([n, title, description, id]) => <a key={n} href={'#'+id} className="block rounded-sm border border-stone-300 border-t-2 border-t-[#925337] bg-white p-4 transition-colors hover:bg-stone-50">
              <span className="font-mono text-xs text-[#925337]">FINDING {n}</span>
              <h3 className="my-2 font-serif text-xl leading-tight text-stone-900">{title}</h3>
              <p className="text-sm leading-relaxed text-stone-600">{description}</p>
              <span className="mt-3 inline-block text-xs font-medium text-[#925337]">Explore results →</span>
            </a>)}
          </div>
          <InteractiveOverview />
        </Section>
        <Section id="benchmark">
          <p className="mb-4 text-sm text-stone-700">Eight predictors, three datasets, one shared cross-subject protocol. Models predict held-out participants without refitting.</p>
          <div className="grid gap-3 sm:grid-cols-3">
            {[['HCP movies', '154 subjects', '1.00 s TR'], ['BOLD Moments', '10 subjects', '1.75 s TR'], ['Algonauts 2025', '4 subjects', '1.49 s TR']].map(([name, count, tr]) => <div key={name} className="border border-stone-300 bg-white p-4"><p className="text-sm font-semibold">{name}</p><p className="mt-2 font-serif text-xl">{count}</p><p className="text-xs text-stone-500">{tr}</p></div>)}
          </div>
          <h3 className="mt-7 mb-2 font-serif text-xl">Evaluation protocol</h3>
          <p className="mb-3 text-sm text-stone-600">Eight measured BOLD frames initialize each rollout. After H predictions, the latest eight measured frames refresh the history.</p>
          <PredictionSimulator />
          <details className="mt-4 border-t border-stone-200 pt-3 text-sm text-stone-600">
            <summary className="cursor-pointer font-medium">Experimental setup and metrics</summary>
            <p className="mt-3">Stimulus-only: RR-stim, TRIBE v2, MIRAGE. History-conditioned: RR-AR, MLP, GRU, BrainVista, NeuroWorld. Shared frozen features encode video, audio and text. Most test stimuli are familiar from training.</p>
            <p className="mt-2">Accuracy is temporal Pearson correlation within parcel and recording, across all scored rollout steps. Functional connectivity is additionally evaluated at H = 32. <a className="underline" href="https://arxiv.org/abs/2611.04041">Read the paper for mathematical details.</a></p>
          </details>
        </Section>
        <Section id="results">
          <ResultsGallery />
        </Section>
        <Section id="conclusion">
          <p className="mb-4 text-stone-700">The value of model complexity depends on the inputs available. Evaluate stimulus representations and downstream predictor complexity separately, under matched measurement availability.</p>
          <h3 className="mb-3 font-serif text-xl">Robustness beyond the main benchmark</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="border border-stone-300 bg-white p-4"><span className="eyebrow text-[#925337]">Unseen stimuli</span><h4 className="my-2 font-serif text-xl">Held-out HCP Movie 4</h4><p className="text-sm text-stone-700">When Movie 4 was excluded from fitting and model selection, RR-AR still outperformed MLP and GRU across the reported short- and long-interval comparisons, including in held-out subjects.</p></div>
            <div className="border border-stone-300 bg-white p-4"><span className="eyebrow text-[#925337]">Nonlinear dynamics</span><h4 className="my-2 font-serif text-xl">Simulated neural activity</h4><p className="text-sm text-stone-700">Linear autoregression remained strong with recent BOLD history even under nonlinear neural dynamics. Without further history updates, nonlinear predictors could match or exceed RR-AR in some conditions.</p></div>
          </div>
          <p className="mt-3 text-xs text-stone-500">Additional robustness experiments described in the supplied revised manuscript; the linked arXiv v1 preprint predates these extensions. Strong linear BOLD prediction does not imply linear neural computation.</p>
        </Section>
        <Section id="citation">
          <Citation />
        </Section>
        <footer className="border-t border-stone-300 py-8 text-xs text-stone-500">Research article · Interactive demo <a href="#top" className="float-right underline">Back to top ↑</a></footer>
      </main>
    </div>
  </>;
}
createRoot(document.getElementById('root')).render(<App />);
