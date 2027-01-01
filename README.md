# Investment Choice Lab

[![CI](https://github.com/chloee-ne/investment-choice-lab/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/chloee-ne/investment-choice-lab/actions/workflows/ci.yml)

**Live Web App:** https://chloee-ne.github.io/investment-choice-lab/  
**Methodology & Design Notes:** [`PROJECT_BRIEF.md`](PROJECT_BRIEF.md) · **Analysis Notebook:** [`analysis.ipynb`](analysis.ipynb)

An interactive behavioral-finance web application and Python econometric analysis pipeline exploring how expected return premiums (`2` vs. `6` percentage points), annual volatility (`12%` vs. `24%` SD), and neutral plain-language trade-off summaries relate to binary portfolio choices and response times.

> **Disclaimer:** Built as an interactive educational and research-methods showcase—not investment advice, a personal risk assessment, or an approved human-subjects study. All session data stays locally in the browser until exported as CSV.

## Why This Exists
Behavioral-finance choice tasks often require paid survey platforms or manual post-processing before econometric modeling. This project pairs a zero-backend, browser-native 2×2 experiment (enforcing counterbalancing, inter-trial lockouts, and a fixed 16-column CSV schema) with a ready-to-run Pandas/statsmodels notebook in one transparent repository.

## Highlights
- **Interactive 2×2 Web App (`index.html`, `style.css`, `app.js`):** Counterbalanced 8-round choice task (`Portfolio 1` vs. `Portfolio 2`, balanced 4:4), double-click button-lock protection, auto-generated local session IDs, and one-click CSV export with formula-injection sanitization.
- **Design Documentation (`PROJECT_BRIEF.md`):** Research questions, working hypotheses (H1–H3), experimental controls, and econometric specification.
- **End-to-End Analytics Pipeline (`analysis.ipynb` & `sample_experiment_data.csv`):** Jupyter Notebook (verified via CI execution) featuring schema & per-session 4:4 counterbalancing assertions, 2×2 cell summaries, visualizations, and session-clustered OLS & Logistic regression models on the bundled synthetic pilot dataset (32 simulated sessions × 8 rounds = 256 rows) or local browser exports.
- **Automated Verification (`tests/` & GitHub Actions):** Node unit tests, Python dataset schema tests, Playwright headless-browser E2E tests (verifying the live DOM, 350 ms button lockout, 8-round completion, mobile side-by-side layout, and CSV download), automated notebook execution, and `pip-audit` dependency checks on every push.

![Synthetic Pilot Preview](experiment_results_preview.png)

## How to Run
**Web app:** open `index.html` in a browser, or use the live link above.

**Notebook** (from the repository folder):

```bash
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
jupyter lab analysis.ipynb
```

By default, `analysis.ipynb` loads `sample_experiment_data.csv`. To analyze your own exported browser runs instead, create a local `exports/` folder (ignored by Git), drop one or more exported `.csv` files into it, and re-run the notebook.

**Automated tests:**

```bash
node --test tests/app.test.js
python3 -m unittest tests/test_data_schema.py -v
# Optional browser E2E test (requires: pip install playwright && playwright install chromium)
python3 -m unittest tests/e2e_browser_test.py -v
```

## Note on Synthetic Data
The bundled `sample_experiment_data.csv` dataset is simulated solely to validate the data schema, balance checks, and econometric code; accordingly, no empirical findings or *p*-values are claimed in this README.

## Known Limitations & Roadmap
- **Current limitations:** Reaction time (`reaction_time_ms`) is measured from round render and therefore includes the 350 ms inter-trial lockout by design; data is stored only in browser memory until exported; the included dataset is synthetic.
- **Planned next steps:**
  - Record an optional post-lockout reaction time column alongside total render-to-click RT.
  - Support configurable return/volatility parameter presets via URL parameters for classroom demos.
  - Add an optional, privacy-preserving backend collector template for approved pilot studies.

## License
Released under the [MIT License](LICENSE).
