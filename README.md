# Research Journal — Model Complexity in fMRI Prediction

React 19 / Tailwind CSS 4 / Vite. Run `npm install` and `npm run dev`. Build with `npm run build`. The included GitHub Actions workflow deploys to GitHub Pages after enabling Actions as the Pages source.

Content is based on the supplied anonymous revised manuscript. The public site contains concise paraphrases and manuscript-reported summary figures, not the raw confidential LaTeX or invented prediction curves. The interactive explainer is an animated conceptual walkthrough, not a recorded video. Edit `src/paper.js` for approved authors and paper/code/website/rebuttal links; citation metadata is provisional. Original figure files were not provided; see `public/figures/README.md`.

## Separate internal follow-up (not public website content)
- Learn RR-stim and RR-AR fitting and evaluation, reproduce approved paper figures, and document individual contributions to website development and figure plotting.
- Explore whether similar linear baselines can predict PCVD group membership from fMRI-derived features (a new classification question, not a finding of this paper). Use subject-level splits, training-only preprocessing and feature selection, compare to simple baselines, and discuss group-wise correlations separately from classification accuracy. No PCVD outcomes are claimed here.
- Confirm all author permissions, assets, links and citation metadata before public deployment.


## Original figures
The Results & figures section in `src/main.jsx` renders the full official BrainVista figure PDF in page order (pages 1–12) and the representation comparison figure. The source PDFs and rendered PNGs are in `public/figures/`. Update `resultFigures` in `src/main.jsx` to edit one-sentence captions.
