import React,{useState,useEffect,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {paper} from './paper.js';
import './style.css';
import 'katex/dist/katex.min.css';
import { BlockMath } from 'react-katex';
import InteractiveOverview from './InteractiveOverview.jsx';
import PredictionSimulator from './PredictionSimulator.jsx';
import InteractiveFigure1 from './InteractiveFigure1.jsx';
import InteractiveFigure2 from './InteractiveFigure2.jsx';
import InteractiveFigure3 from './InteractiveFigure3.jsx';
import InteractiveFigure4 from './InteractiveFigure4.jsx';
import InteractiveFigure5 from './InteractiveFigure5.jsx';
const base=import.meta.env.BASE_URL;
// Keep navigation synchronized with the sections rendered below.
const sections = [
  ['overview', 'Overview'],
  ['benchmark', 'Benchmark'],
  ['results', 'Results & figures'],
  ['conclusion', 'Conclusion'],
  ['citation', 'Citation'],
];
function Section({id,children}){const i=sections.findIndex(s=>s[0]===id);return <section id={id} className="scroll-mt-8 border-t border-stone-300 py-10"><div className="mb-5 flex items-baseline gap-4"><span className="font-mono text-xs text-[#925337]">{String(i+1).padStart(2,'0')}</span><h2 className="font-serif text-3xl text-stone-900">{sections[i][1]}</h2></div>{children}</section>}
function Resources(){return <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">{[['Full paper',paper.links.paper],['Source code',paper.links.code],['Project website',paper.links.website],['BibTeX','#citation']].map(([label,url])=>url?<a key={label} className="underline underline-offset-4" href={url}>{label} ↗</a>:<span key={label} className="text-stone-500">{label} · pending</span>)}</div>}
const resultFigures = [
  {page:1,title:'Predictor performance across three datasets',caption:'Recent measured BOLD supports strong short-interval prediction, while stimulus information grows more valuable as the interval between measurements increases.'},
  {page:2,title:'Regional prediction maps',caption:'Predictive performance varies across cortical regions and brain networks.'},
  {page:3,title:'Functional connectivity comparison',caption:'Predicted functional connectivity captures aspects of measured network organization despite differences in temporal prediction accuracy.'},
  {page:4,title:'Raw pixels versus pretrained visual features',caption:'Pretrained V-JEPA representations generally improve prediction compared with raw pixels across models and datasets.'},
  {page:5,title:'Single-modality controls',caption:'Modality-specific inputs reveal differences in prediction performance across datasets and predictors.'},
  {page:6,title:'Paired-modality controls',caption:'Combining stimulus modalities changes predictive performance in ways that depend on the model and dataset.'},
  {page:7,title:'History context length controls',caption:'Context-length comparisons examine how the amount of available BOLD history influences prediction.'},
  {page:8,title:'History-only and stimulus-only predictors',caption:'History-only prediction declines as measured BOLD becomes less recent, while stimulus-only predictions remain independent of the refresh interval.'},
  {page:9,title:'Neural training-interval controls',caption:'The broad predictor rankings remain similar across tested training intervals, with some differences at short and long horizons.'},
  {page:10,title:'Functional connectivity across models',caption:'Predicted functional-connectivity patterns differ across models and datasets.'},
  {page:11,title:'Within-network connectivity',caption:'Within-network functional connectivity differs by brain network and prediction model.'},
  {page:12,title:'Hemodynamic simulation results',caption:'Slower hemodynamic responses can extend the predictive value of measured BOLD history.'}
];
function PaperFigure({src, title, caption, source}) {
  const [isOpen, setIsOpen] = useState(false);
  const closeButton = useRef(null);
  const opener = useRef(null);
  const imageUrl = base + 'figures/' + src;

  useEffect(() => {
    if (!isOpen) return;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButton.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setIsOpen(false);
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

  return (
    <React.Fragment>
      <figure className="evidence paper-figure">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h3 className="font-serif text-xl text-stone-900">{title}</h3>
          <span className="eyebrow">{source}</span>
        </div>
        <button
          ref={opener}
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={'Enlarge figure: ' + title}
          className="mt-4 block w-full cursor-zoom-in !border-0 !bg-transparent !p-0 text-left"
        >
          <img src={imageUrl} alt={title} className="block w-full h-auto" loading="lazy" />
        </button>
        <figcaption>
          {caption}{' '}
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="!border-0 !bg-transparent !p-0 underline underline-offset-2 hover:!bg-transparent"
          >
            View full size
          </button>
        </figcaption>
      </figure>
      {isOpen ? (
        <div
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-6"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="relative flex max-h-full w-full max-w-[1600px] flex-col overflow-hidden rounded-sm bg-white shadow-2xl"
          >
            <div className="flex shrink-0 items-center justify-between gap-4 border-b border-stone-200 px-4 py-3 sm:px-6">
              <h2 className="truncate font-serif text-base text-stone-900 sm:text-xl">{title}</h2>
              <button
                ref={closeButton}
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close enlarged figure and return to paper"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full !border-0 !bg-stone-100 text-2xl leading-none hover:!bg-stone-200"
              >
                ×
              </button>
            </div>
            <div className="min-h-0 overflow-auto p-3 sm:p-6">
              <img src={imageUrl} alt={title} className="mx-auto h-auto max-w-full" />
              <p className="mt-3 text-sm text-stone-600">{caption}</p>
            </div>
          </div>
        </div>
      ) : null}
    </React.Fragment>
  );
}

function ResultQuestion({ id, number, topic, question, children }) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="mt-9 scroll-mt-8 border-t border-stone-300 pt-6">
      <p className="eyebrow mb-2 text-[#925337]">{number} · {topic}</p>
      <h3 id={`${id}-heading`} className="mb-3 font-serif text-2xl leading-tight text-stone-900">
        {question}
      </h3>
      {children}
    </section>
  );
}

const resultTopics = [
  ['result-representation', 'Stimulus representations'],
  ['result-performance', 'Predictor performance'],
  ['result-regional', 'Regional analysis'],
  ['result-hemodynamic', 'Hemodynamic analysis'],
 ];

function ResultsGallery() {
  return (
    <div>
      <p className="mt-2 mb-4 max-w-[78ch] text-base leading-relaxed text-stone-700">
        Four research questions guide the results. Explore the reported findings using interactive controls, or switch to the original research figures.
      </p>
      <nav aria-label="Results topics" className="my-6 grid gap-2 border-y border-stone-300 py-4 sm:grid-cols-2">
        {resultTopics.map(([id, label], i) => (
          <a key={id} href={`#${id}`} className="flex items-center gap-3 py-2 text-sm text-stone-700 hover:text-[#925337]">
            <span className="font-mono text-xs text-[#925337]">03.{i + 1}</span>
            {label}
          </a>
        ))}
      </nav>
      <ResultQuestion
        id="result-representation"
        number="03.1"
        topic="Stimulus representations"
        question="Do pretrained stimulus representations improve prediction?"
      >
        <p className="mt-2 mb-4 max-w-[78ch] text-base leading-relaxed text-stone-700">Pretrained V-JEPA 2 features generally improve prediction compared with raw pixels. For RR-AR, the benefit becomes clearer as measured BOLD is refreshed less frequently. These comparisons evaluate representation pipelines rather than pretraining alone.</p>
        <InteractiveFigure2>
          <PaperFigure
            src="representation_compact.png"
            title="Figure 2 · Visual representation comparison: Pixels versus V-JEPA"
            source="Representation figure"
            caption="Richer pretrained visual features generally improve temporal BOLD prediction, particularly when measured BOLD is refreshed less often."
          />
        </InteractiveFigure2>
      </ResultQuestion>
      <ResultQuestion
        id="result-performance"
        number="03.2"
        topic="Predictor performance"
        question="When does model complexity matter for BOLD prediction?"
      >
        <p className="mt-2 mb-4 max-w-[78ch] text-base leading-relaxed text-stone-700">Recent measured BOLD supports short-interval prediction, while stimulus inputs become relatively more important at longer intervals. Nonlinear models can improve stimulus-only prediction, whereas RR-AR generally leads the tested history-conditioned comparisons.</p>
        <InteractiveFigure1>
          <PaperFigure
            src="brainvista_v6_page_01.png"
            title="Figure 1 · Main results across HCP, BOLD Moments and Algonauts 2025"
            source="Official figures · page 1"
            caption="Recent measured BOLD supports strong short-interval prediction, while stimulus information grows more valuable as the interval between measurements increases."
          />
        </InteractiveFigure1>
      </ResultQuestion>
      <ResultQuestion
        id="result-regional"
        number="03.3"
        topic="Regional analysis"
        question="Where does measured BOLD history help most?"
      >
        <p className="mt-2 mb-4 max-w-[78ch] text-base leading-relaxed text-stone-700">Regional prediction and functional connectivity reveal where models capture brain activity. Regions with more consistent responses across subjects are generally easier to predict, while Control and Default networks show larger history gains than visual cortex in HCP. Preserving functional connectivity does not necessarily mean accurately predicting individual BOLD trajectories.</p>
        <h4 className="mt-5 mb-2 font-serif text-xl text-stone-900">Regional prediction and functional connectivity</h4>
        <InteractiveFigure3>
          <PaperFigure
            src="paper_figure_03.png"
            title="Figure 3 · Regional prediction and functional connectivity"
            source="Paper · regional prediction and FC"
            caption="On HCP at H = 32, RR-AR retains higher accuracy in several association regions; predicted functional connectivity captures aspects of the measured organization."
          />
        </InteractiveFigure3>
        <h4 className="mt-7 mb-2 font-serif text-xl text-stone-900">Regional accuracy and history gains</h4>
        <InteractiveFigure4>
          <PaperFigure
            src="paper_figure_04.png"
            title="Figure 4 · Regional accuracy and measured-history gains"
            source="Paper · regional accuracy"
            caption="Across HCP, BOLD Moments and Algonauts, regional prediction accuracy and the gain from measured BOLD history vary with training-subject response consistency."
          />
        </InteractiveFigure4>
      </ResultQuestion>
      <ResultQuestion
        id="result-hemodynamic"
        number="03.4"
        topic="Hemodynamic analysis"
        question="How does HRF timing affect sustained predictability?"
      >
        <p className="mt-2 mb-4 max-w-[78ch] text-base leading-relaxed text-stone-700">The controlled simulation varies the hemodynamic observation time scale while holding neural trajectories fixed. Slower HRFs generally sustain higher prediction correlations over longer refresh intervals, although the pattern depends on stimulation schedule.</p>
        <InteractiveFigure5>
          <PaperFigure
            src="paper_figure_05.png"
            title="Figure 5 · Hemodynamic time-scale simulation"
            source="Paper · hemodynamic simulation"
            caption="Simulations with fast, medium and slow hemodynamic response functions examine how measured BOLD history supports prediction across refresh intervals and stimulus schedules."
          />
        </InteractiveFigure5>
      </ResultQuestion>
    </div>
  );
}

function Citation(){const [status,setStatus]=useState('');return <div className="evidence"><button onClick={async()=>{try{await navigator.clipboard.writeText(paper.citation);setStatus('Copied')}catch{setStatus('Select and copy the text manually')}}}>Copy BibTeX</button><span role="status" className="ml-3 text-sm">{status}</span><pre className="mt-4 whitespace-pre-wrap break-words text-xs">{paper.citation}</pre><figcaption>Provisional citation; manuscript is anonymous. Add approved publication metadata before release.</figcaption></div>}
function App(){const [active,setActive]=useState('overview');useEffect(()=>{const update=()=>{let current=sections[0][0];for(const [id] of sections){if(document.getElementById(id)?.getBoundingClientRect().top<150)current=id}setActive(current)};window.addEventListener('scroll',update,{passive:true});update();return()=>window.removeEventListener('scroll',update)},[]);return <><header className="border-b border-stone-300"><div className="mx-auto flex max-w-[1420px] flex-wrap items-center justify-between gap-2 px-6 py-5 md:px-10"><a href="#top" className="font-serif text-xl text-stone-900">Research notes<span className="text-[#925337]">.</span></a><span className="eyebrow">Computational neuroscience / fMRI</span></div></header><div id="top" className="mx-auto grid max-w-[1420px] gap-8 px-6 py-8 md:grid-cols-[210px_minmax(0,1fr)] md:gap-12 md:px-10 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-20"><aside className="md:sticky md:top-6 md:max-h-[calc(100vh-48px)] md:overflow-y-auto md:self-start"><nav aria-label="Contents"><p className="eyebrow mb-4">On this page</p><div className="flex flex-wrap gap-1 md:flex-col">{sections.map(([id,label],i)=><a key={id} href={'#'+id} aria-current={active===id?'location':undefined} className={'flex items-center gap-3 border-l-2 px-3 py-2 text-sm '+(active===id?'border-[#925337] bg-[#eee7dc] text-[#723d27]':'border-transparent text-stone-600 hover:text-stone-900')}><span className="font-mono text-xs opacity-60">{String(i+1).padStart(2,'0')}</span>{label}</a>)}</div></nav><div className="mt-7 hidden border-t border-stone-300 pt-5 md:block"><p className="eyebrow mb-3">Resources</p><div className="sidebar-links"><Resources/></div></div></aside><main className="min-w-0 max-w-[920px]"><div className="pb-12 pt-4"><div className="mb-6 flex items-center gap-3 text-xs uppercase tracking-[.18em] text-[#925337]"><span className="h-px w-8 bg-[#925337]"/> Research article</div><h1 className="font-serif text-[clamp(2.3rem,5vw,4.1rem)] leading-[1.08] tracking-[-.035em] text-stone-900">{paper.title}</h1><div className="my-8 border-l-2 border-stone-300 pl-5"><p className="font-medium">{paper.authors}</p><p className="text-sm text-stone-500">{paper.affiliation}</p></div><Resources/></div><Section id="overview">
  <p className="reading"><strong>Where does model complexity actually pay off?</strong> Naturalistic movies elicit shared brain responses, but individual BOLD trajectories differ. This study evaluates prediction in unseen subjects across three datasets, separating the value of pretrained stimulus representations from nonlinear downstream predictors and asking how access to recent measured BOLD changes that comparison.</p>
  <InteractiveOverview/>
  <h3 className="mt-6 font-serif text-xl">Key insights</h3>
  <div className="my-6 divide-y divide-stone-300 border-y border-stone-300">
    {[
      ['Pretrained stimulus representations generally improve prediction.', 'Gains over raw pixels are clearest for stimulus-only predictors and RR-AR, whose gains increase with rollout length.'],
      ['BOLD history yields large prediction gains at shorter refresh intervals.', 'History-only controls show that recent BOLD alone supports strong short-interval prediction, while stimulus input becomes more valuable relative to history alone for long-interval prediction.'],
      ['The value of downstream nonlinearity depends on history availability.', 'Nonlinear stimulus-only predictors can outperform linear readouts, whereas RR-AR generally leads the tested history-conditioned comparisons.'],
    ].map(([title, description], i) => (
      <div key={title} className="flex gap-4 py-4">
        <span className="shrink-0 pt-1 font-mono text-xs text-[#925337]">0{i + 1}</span>
        <div>
          <p className="font-semibold text-stone-900">{title}</p>
          <p className="mt-1 text-sm leading-relaxed text-stone-600">{description}</p>
        </div>
      </div>
    ))}
  </div>
</Section>
<Section id="benchmark"><p className="reading"><strong>Eight predictors, three datasets, one shared cross-subject protocol.</strong> Models are fitted on training subjects and evaluated without refitting on held-out subjects. Most test stimuli are familiar from training. Frozen V-JEPA 2, Wav2Vec-BERT 2.0 and Llama 3.2-3B features provide shared inputs.</p><h3 className="mt-7 font-serif text-xl">Datasets</h3><div className="overflow-x-auto my-6"><table className="w-full text-sm text-left"><thead><tr><th>Dataset</th><th>Subjects</th><th>Split</th><th>TR (s)</th></tr></thead><tbody>{[['HCP movies',154,'107 / 15 / 32','1.00'],['BOLD Moments',10,'5 held-out pairs','1.75'],['Algonauts 2025',4,'4 LOSO folds','1.49']].map(row=><tr key={row[0]}>{row.map((v,i)=><td key={i}>{v}</td>)}</tr>)}</tbody></table></div><h3 className="mb-3 font-serif text-xl">Compared predictors</h3><div className="grid gap-4 sm:grid-cols-2"><div className="evidence"><h3 className="font-semibold">Stimulus-only</h3><p className="text-sm">RR-stim, TRIBE v2, MIRAGE</p></div><div className="evidence"><h3 className="font-semibold">History-conditioned</h3><p className="text-sm">RR-AR, MLP, GRU, BrainVista, NeuroWorld</p></div></div><p className="reading">History-only ablations remove stimulus inputs from selected history-conditioned models to isolate the contribution of recent BOLD.</p><div className="evidence"><h3 className="font-semibold">Linear diagnostic reference (RR-AR)</h3><div className="my-4 overflow-x-auto"><BlockMath math={String.raw`\hat{\mathbf y}_t=\mathbf b+\sum_{\ell=1}^{C}A_\ell\tilde{\mathbf y}_{t-\ell}+B\mathbf x_t,\qquad A_\ell\in\mathbb R^{R\times R},\quad B\in\mathbb R^{R\times D}.`}/></div><p className="text-sm">The intercept, recent measured or predicted BOLD, and aligned stimulus features jointly predict the next parcel-level response. Ridge fitting penalizes coefficients, not the intercept. RR-stim omits history.</p></div><h3 className="mt-7 font-serif text-xl">Evaluation protocol</h3><p className="reading">History-conditioned models start with eight measured BOLD frames (C = 8), predict H frames recursively, and then refresh their history using the latest eight measured frames. The no-refresh condition uses measured BOLD only at initialization. Stimulus-only predictions do not depend on H.</p><PredictionSimulator/><h3 className="mt-7 font-serif text-xl">Evaluation metrics</h3><p className="reading">The primary metric is temporal Pearson correlation within parcel and recording. Functional-connectivity similarity is additionally evaluated at H=32. Scores summarize all steps in each block, not only its final target.</p></Section>
<Section id="results"><ResultsGallery/></Section>
<Section id="conclusion">
  <p className="reading"><strong>The value of model complexity depends on the information available to the predictor.</strong> Pretrained stimulus representations generally improve prediction, while recent measured BOLD provides substantial gains that usually diminish as refresh intervals grow. Nonlinear models can improve stimulus-only prediction, but linear autoregression remains a strong history-conditioned baseline.</p>
  <p className="reading">Evaluate stimulus representations and downstream complexity separately under matched inputs and measurement availability. These findings concern the tested offline protocol, primarily for held-out subjects viewing familiar stimuli; strong linear BOLD predictability does not imply linear neural computation.</p>
</Section>
<Section id="citation"><Citation/></Section><footer className="border-t border-stone-300 py-8 text-xs text-stone-500">Research article website · Manuscript-based draft <a href="#top" className="float-right underline">Back to top ↑</a></footer></main></div></>}
createRoot(document.getElementById('root')).render(<App/>);
