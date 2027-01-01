# Investment Choice Lab — JS & Python Practice Exercise

A compact self-directed coding and experimental-methods exercise combining a local **HTML/CSS/JavaScript** 2×2 binary choice task with a **Python (Pandas / Seaborn / Statsmodels)** analysis notebook.

> **Note:** Built purely for coding and research-methods practice—not a public product, investment tool, or human-subjects study. All session exports stay locally in the browser.

## Repository Contents
- `index.html`, `style.css`, `app.js`: Local 8-round 2×2 choice interface (`2` vs. `6` pp return premium × `12%` vs. `24%` SD volatility), counterbalanced 4:4 across `Portfolio 1` and `Portfolio 2`, with button-lock double-click protection and client-side CSV export.
- `PROJECT_BRIEF.md`: Neutral design notes covering the research question, H1–H3 hypotheses, 2×2 factorial structure, and econometric specification.
- `sample_experiment_data.csv`: **Synthetic pilot dataset** (32 simulated sessions × 8 rounds = 256 rows) matching the exact CSV export schema of `app.js`.
- `analysis.ipynb`: Executed Jupyter Notebook containing 2×2 cell summaries, counterbalancing checks, visualizations, and session-clustered OLS/Logit code (run on synthetic data for pipeline verification only).
- `experiment_results_preview.png`: Summary chart generated from the synthetic pilot dataset.

## Running Locally
1. Open `index.html` directly in any browser to test the 8-round task and export a local `.csv` file.
2. Open `analysis.ipynb` in Jupyter (`pandas`, `seaborn`, `statsmodels`) to inspect or re-run the analysis pipeline.

*No empirical findings, effect sizes, or p-values are reported in this README because the bundled CSV is synthetic.*
