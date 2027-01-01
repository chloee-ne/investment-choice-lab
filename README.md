# Investment Choice Lab

**Live Web App:** https://chloee-ne.github.io/investment-choice-lab/  
**Methodology & Design Notes:** [`PROJECT_BRIEF.md`](PROJECT_BRIEF.md) · **Analysis Notebook:** [`analysis.ipynb`](analysis.ipynb)

An interactive behavioral-finance web application and Python econometric analysis pipeline exploring how expected return premiums (`2` vs. `6` percentage points), annual volatility (`12%` vs. `24%` SD), and neutral plain-language trade-off summaries relate to binary portfolio choices and response times.

> **Disclaimer:** Built as an interactive educational and research-methods showcase—not investment advice, a personal risk assessment, or an approved human-subjects study. All session data stays locally in the browser until exported as CSV.

## Highlights
- **Interactive 2×2 Web App (`index.html`, `style.css`, `app.js`):** Counterbalanced 8-round choice task (`Portfolio 1` vs. `Portfolio 2`, balanced 4:4), double-click button-lock protection, auto-generated local session IDs, and one-click CSV export.
- **Design Documentation (`PROJECT_BRIEF.md`):** Research questions, working hypotheses (H1–H3), experimental controls, and econometric specification.
- **End-to-End Analytics Pipeline (`analysis.ipynb` & `sample_experiment_data.csv`):** Executed Jupyter Notebook featuring 2×2 cell summaries, counterbalancing checks, visualizations, and session-clustered OLS & Logistic regression models verified on a synthetic pilot dataset (32 simulated sessions × 8 rounds = 256 rows).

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

## Note on Synthetic Data
The bundled `sample_experiment_data.csv` dataset is simulated solely to validate the data schema, balance checks, and econometric code; accordingly, no empirical findings or *p*-values are claimed in this README.
