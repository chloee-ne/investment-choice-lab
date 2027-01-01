// ============================================================================
// Investment Choice Lab — 2x2 Choice Exercise (v4)
// Design:
//   - Within-subject 2x2 cells: return_premium_pp in {2.0, 6.0} x high_vol_sd in {12.0, 24.0}
//     (2 replicates per cell = 8 rounds total, counterbalanced across Portfolio 1 & 2)
//   - Between-session display condition: standard vs. neutral_summary
//   - Double-click prevention via explicit button lock + short inter-trial lockout
//   - Auto-generated local Session ID + client-side CSV export
// ============================================================================

const BASE_RET = 3.5;
const BASE_VOL = 2.5;
const INTER_TRIAL_LOCK_MS = 350;

const CELLS_2X2 = [
  { cell_id: "P2_V12", return_premium_pp: 2.0, high_vol_sd: 12.0 },
  { cell_id: "P2_V12", return_premium_pp: 2.0, high_vol_sd: 12.0 },
  { cell_id: "P2_V24", return_premium_pp: 2.0, high_vol_sd: 24.0 },
  { cell_id: "P2_V24", return_premium_pp: 2.0, high_vol_sd: 24.0 },
  { cell_id: "P6_V12", return_premium_pp: 6.0, high_vol_sd: 12.0 },
  { cell_id: "P6_V12", return_premium_pp: 6.0, high_vol_sd: 12.0 },
  { cell_id: "P6_V24", return_premium_pp: 6.0, high_vol_sd: 24.0 },
  { cell_id: "P6_V24", return_premium_pp: 6.0, high_vol_sd: 24.0 }
];

let sessionId = "";
let condition = "standard";
let trialOrder = [];
let currentIndex = 0;
let trialStartTime = 0;
let isChoiceLocked = true;
let unlockTimer = null;
let results = [];

const introScreen = document.getElementById("intro-screen");
const trialScreen = document.getElementById("trial-screen");
const resultsScreen = document.getElementById("results-screen");

const sessionInput = document.getElementById("session-id");
const conditionSelect = document.getElementById("condition-select");
const trialCounter = document.getElementById("trial-counter");
const conditionLabel = document.getElementById("condition-label");
const summaryNoteBox = document.getElementById("summary-note-box");
const summaryNoteText = document.getElementById("summary-note-text");
const choose1Btn = document.getElementById("choose-1-btn");
const choose2Btn = document.getElementById("choose-2-btn");

function generateDemoId() {
  return "DEMO-" + Math.floor(100000 + Math.random() * 900000);
}

sessionInput.value = generateDemoId();

function setChoiceButtonsDisabled(disabled) {
  isChoiceLocked = disabled;
  choose1Btn.disabled = disabled;
  choose2Btn.disabled = disabled;
}

function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildTrialSequence() {
  const shuffledCells = shuffle(CELLS_2X2);
  const positions = shuffle([
    "Portfolio 1", "Portfolio 1", "Portfolio 1", "Portfolio 1",
    "Portfolio 2", "Portfolio 2", "Portfolio 2", "Portfolio 2"
  ]);

  return shuffledCells.map((cell, idx) => {
    const higherVolPos = positions[idx];
    const p1IsHigh = higherVolPos === "Portfolio 1";
    const highRet = Number((BASE_RET + cell.return_premium_pp).toFixed(1));

    return {
      round_template: idx + 1,
      cell_id: cell.cell_id,
      return_premium_pp: cell.return_premium_pp,
      high_vol_sd: cell.high_vol_sd,
      base_ret: BASE_RET,
      base_vol: BASE_VOL,
      high_ret: highRet,
      higher_vol_position: higherVolPos,
      p1_ret: p1IsHigh ? highRet : BASE_RET,
      p1_vol: p1IsHigh ? cell.high_vol_sd : BASE_VOL,
      p2_ret: p1IsHigh ? BASE_RET : highRet,
      p2_vol: p1IsHigh ? BASE_VOL : cell.high_vol_sd
    };
  });
}

function buildNeutralSummaryNote(trial) {
  return `${trial.higher_vol_position} has a higher expected annual return (${trial.high_ret.toFixed(1)}% vs. ${trial.base_ret.toFixed(1)}%; a ${trial.return_premium_pp.toFixed(1)} percentage-point difference) and higher volatility (${trial.high_vol_sd.toFixed(1)}% vs. ${trial.base_vol.toFixed(1)}% SD).`;
}

function renderTrial() {
  if (unlockTimer) {
    clearTimeout(unlockTimer);
    unlockTimer = null;
  }
  // Keep choice buttons locked briefly on new round to prevent accidental double-clicks
  setChoiceButtonsDisabled(true);

  const trial = trialOrder[currentIndex];
  trialCounter.textContent = `Round ${currentIndex + 1} of ${trialOrder.length}`;
  conditionLabel.textContent =
    condition === "neutral_summary" ? "Condition: Neutral Summary" : "Condition: Standard";

  document.getElementById("ret-1").textContent = `${trial.p1_ret.toFixed(1)}%`;
  document.getElementById("vol-1").textContent = `${trial.p1_vol.toFixed(1)}%`;
  document.getElementById("ret-2").textContent = `${trial.p2_ret.toFixed(1)}%`;
  document.getElementById("vol-2").textContent = `${trial.p2_vol.toFixed(1)}%`;

  if (condition === "neutral_summary") {
    summaryNoteText.textContent = buildNeutralSummaryNote(trial);
    summaryNoteBox.classList.remove("hidden");
  } else {
    summaryNoteBox.classList.add("hidden");
  }

  // RT is measured from the moment the round is rendered, so it includes the lockout
  trialStartTime = performance.now();

  // Unlock buttons after brief inter-trial lockout
  unlockTimer = setTimeout(() => {
    setChoiceButtonsDisabled(false);
    unlockTimer = null;
  }, INTER_TRIAL_LOCK_MS);
}

function recordChoice(chosenPortfolio) {
  if (isChoiceLocked) return;
  // Lock immediately to guarantee one click = one recorded trial
  setChoiceButtonsDisabled(true);

  const rtMs = Math.max(0, Math.round(performance.now() - trialStartTime));
  const trial = trialOrder[currentIndex];
  const choseHigherVol = chosenPortfolio === trial.higher_vol_position ? 1 : 0;

  results.push({
    session_id: sessionId,
    condition: condition,
    display_order: currentIndex + 1,
    cell_id: trial.cell_id,
    return_premium_pp: trial.return_premium_pp,
    high_vol_sd: trial.high_vol_sd,
    higher_vol_position: trial.higher_vol_position,
    p1_exp_ret: trial.p1_ret,
    p1_vol: trial.p1_vol,
    p2_exp_ret: trial.p2_ret,
    p2_vol: trial.p2_vol,
    chosen_portfolio: chosenPortfolio,
    chose_higher_vol: choseHigherVol,
    reaction_time_ms: rtMs,
    data_source: "browser_demo",
    timestamp_utc: new Date().toISOString()
  });

  currentIndex += 1;
  if (currentIndex < trialOrder.length) {
    renderTrial();
  } else {
    showResults();
  }
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

function showResults() {
  trialScreen.classList.add("hidden");
  resultsScreen.classList.remove("hidden");

  const highCount = results.filter((r) => r.chose_higher_vol === 1).length;
  const pct = ((highCount / results.length) * 100).toFixed(1);
  const rts = results.map((r) => r.reaction_time_ms);
  const meanRtSec = (rts.reduce((a, b) => a + b, 0) / rts.length / 1000).toFixed(2);
  const medRtSec = (median(rts) / 1000).toFixed(2);

  document.getElementById("summary-text").textContent =
    `Session ${sessionId} (${condition === "neutral_summary" ? "Neutral Summary" : "Standard"} condition) recorded ${results.length} hypothetical choices. You selected the higher-volatility portfolio in ${highCount} of ${results.length} rounds (${pct}%).`;

  document.getElementById("stat-high-vol").textContent = `${highCount} / ${results.length} (${pct}%)`;
  document.getElementById("stat-rt").textContent = `${meanRtSec}s / ${medRtSec}s`;

  const tbody = document.getElementById("results-tbody");
  tbody.innerHTML = "";
  results.forEach((row) => {
    const tr = document.createElement("tr");
    const choiceTag =
      row.chose_higher_vol === 1
        ? `<span class="tag-high">${row.chosen_portfolio} (Higher vol)</span>`
        : `<span class="tag-low">${row.chosen_portfolio} (Lower vol)</span>`;
    tr.innerHTML = `
      <td>${row.display_order}</td>
      <td>+${row.return_premium_pp.toFixed(1)} pp / ${row.high_vol_sd.toFixed(0)}%</td>
      <td>${row.p1_exp_ret.toFixed(1)}% / ${row.p1_vol.toFixed(1)}%</td>
      <td>${row.p2_exp_ret.toFixed(1)}% / ${row.p2_vol.toFixed(1)}%</td>
      <td><strong>${row.higher_vol_position}</strong></td>
      <td>${choiceTag}</td>
      <td>${(row.reaction_time_ms / 1000).toFixed(2)}s</td>
    `;
    tbody.appendChild(tr);
  });
}

function downloadCSV() {
  if (results.length === 0) return;

  const headers = Object.keys(results[0]);
  const csvLines = [headers.join(",")];

  results.forEach((row) => {
    const values = headers.map((h) => {
      const val = String(row[h]).replace(/"/g, '""');
      return val.includes(",") ? `"${val}"` : val;
    });
    csvLines.push(values.join(","));
  });

  const csvContent = csvLines.join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = `investment_choices_${sessionId}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

document.getElementById("start-btn").addEventListener("click", () => {
  sessionId = sessionInput.value.trim() || generateDemoId();
  sessionInput.value = sessionId;

  const selected = conditionSelect.value;
  condition =
    selected === "random"
      ? Math.random() < 0.5
        ? "standard"
        : "neutral_summary"
      : selected;

  results = [];
  currentIndex = 0;
  trialOrder = buildTrialSequence();

  introScreen.classList.add("hidden");
  resultsScreen.classList.add("hidden");
  trialScreen.classList.remove("hidden");
  renderTrial();
});

choose1Btn.addEventListener("click", () => recordChoice("Portfolio 1"));
choose2Btn.addEventListener("click", () => recordChoice("Portfolio 2"));
document.getElementById("download-csv-btn").addEventListener("click", downloadCSV);

document.getElementById("restart-btn").addEventListener("click", () => {
  if (unlockTimer) {
    clearTimeout(unlockTimer);
    unlockTimer = null;
  }
  sessionInput.value = generateDemoId();
  resultsScreen.classList.add("hidden");
  introScreen.classList.remove("hidden");
});
