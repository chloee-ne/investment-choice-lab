# Design Notes — Investment Choice Lab (2×2 Exercise)

## Research Question
How do expected return premiums, annual return volatility, and a neutral plain-language trade-off summary relate to binary portfolio choices and response times in a hypothetical allocation task?

## Working Hypotheses
- **H1 (Return Premium):** A larger expected return premium (+6.0 vs. +2.0 percentage points) increases the probability of selecting the higher-volatility portfolio.
- **H2 (Volatility Penalty):** Higher annual volatility (24% vs. 12% SD) decreases the probability of selecting the higher-volatility portfolio, and may attenuate sensitivity to the return premium (interaction term).
- **H3 (Neutral Summary Display, exploratory):** A plain-language trade-off summary may affect response time and/or portfolio choice. No direction is assumed.

## Experimental Design Specification
- **Task:** 8 hypothetical one-year $1,000 binary choices between neutrally labeled **Portfolio 1** and **Portfolio 2**.
- **Within-Subject 2×2 Factorial Cells:** Expected return premium (`2.0` vs. `6.0` pp above a `3.5%` baseline) × Higher-volatility SD (`12.0%` vs. `24.0%`, compared with a `2.5%` baseline), 2 replicates per cell.
- **Counterbalancing:** Higher-volatility placement is balanced both 4:4 per session and 1:1 within each 2×2 cell (each cell appears once at `Portfolio 1` and once at `Portfolio 2`); trial order is randomized.
- **Between-Session Display Condition:** `standard` (return & volatility table only) vs. `neutral_summary` (adds an objective comparison sentence).
- **Input Integrity & Privacy:** Choice buttons lock upon click and across a brief inter-trial lockout (350 ms) to prevent double-click skips. Session IDs (`DEMO-XXXXXX`) are generated locally and saved in both the CSV filename and the `session_id` column of each data row; users are reminded not to enter their real name or personal information, and no data leaves the browser.
- **Response Time:** Measured from the moment a new round is rendered until the choice click; it includes the 350 ms button lockout.

## Planned Econometric Specification
Repeated choices within sessions are modeled via session-clustered Linear Probability (OLS) and Logistic regressions:
`chose_higher_vol ~ high_premium + high_vol_24 + high_premium:high_vol_24 + is_neutral_summary + high_on_left`.

## Data Caveat
`sample_experiment_data.csv` is synthetic pilot data generated strictly to validate the schema, balance checks, and regression code. It is not human-subjects data and must not be cited as empirical evidence.
