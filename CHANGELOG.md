# Changelog

All notable changes to **Investment Choice Lab** are documented in this file.

## [1.1.0] - 2027-01-01

### Added
- **App interface preview (`app_preview.png`)** and target-audience / jsPsych & oTree comparison in `README.md`.
- **Multi-CSV loading & single-session guard in `analysis.ipynb`:** Automatically loads local `exports/*.csv` files (falling back to `sample_experiment_data.csv`), enforces 16-column schema and per-session 4:4 counterbalancing assertions, and skips session-clustered OLS/Logit gracefully when `n_sessions < 2`.
- **Executed notebook outputs** saved directly in `analysis.ipynb` on the synthetic pilot dataset.
- **Unsaved-CSV confirmation guard** when clicking **Run Again** before downloading results.
- **Mutation-hardened test coverage:** Added Node unit tests for both branches of `resolveCondition("random")` and Playwright E2E checks verifying `chose_higher_vol` polarity, 350 ms lockout enforcement, mobile side-by-side cards (`360×740`), DOM–CSV parity, and post-download restart behavior.
- Added `exports/` to `.gitignore` and declared `nbconvert>=7.0` explicitly in `requirements.txt`.

### Changed
- Updated `style.css` so Portfolio 1 and Portfolio 2 remain side-by-side on narrow mobile viewports (`360–390px`).
- Clarified Session ID privacy disclosures in `index.html` and `PROJECT_BRIEF.md` to state that `session_id` is saved in both the exported CSV filename and every row, advising users not to enter real names.

### Removed
- Removed the unused `selected` variable inside the `#start-btn` click handler in `app.js`.

## [1.0.0]

### Added
- Initial public release of the static 2×2 browser-based investment choice app (`index.html`, `style.css`, `app.js`) with CSV formula-injection sanitization and local session IDs.
- Synthetic pilot dataset (`sample_experiment_data.csv`, 32 sessions × 8 rounds = 256 rows), `PROJECT_BRIEF.md`, `analysis.ipynb`, and `experiment_results_preview.png`.
- Automated test suites (`tests/app.test.js`, `tests/test_data_schema.py`, `tests/e2e_browser_test.py`), GitHub Actions CI workflow (unit/schema tests, Playwright E2E, notebook execution, and `pip-audit`), and MIT License.
