const test = require("node:test");
const assert = require("node:assert/strict");

const {
  BASE_RET,
  BASE_VOL,
  INTER_TRIAL_LOCK_MS,
  CSV_COLUMNS,
  buildTrialSequence,
  buildNeutralSummaryNote,
  median,
  createSessionRunner,
  escapeCsvCell,
  serializeResultsToCsv,
  resolveCondition
} = require("../app.js");

test("buildTrialSequence creates exactly 8 rounds with 2 replicates per 2x2 cell", () => {
  const trials = buildTrialSequence();
  assert.equal(trials.length, 8);
  assert.equal(INTER_TRIAL_LOCK_MS, 350);

  const cellCounts = {};
  for (const t of trials) {
    cellCounts[t.cell_id] = (cellCounts[t.cell_id] || 0) + 1;
    assert.equal(t.base_ret, BASE_RET);
    assert.equal(t.base_vol, BASE_VOL);
    assert.equal(t.high_ret, Number((BASE_RET + t.return_premium_pp).toFixed(1)));
  }

  assert.deepEqual(cellCounts, {
    P2_V12: 2,
    P2_V24: 2,
    P6_V12: 2,
    P6_V24: 2
  });
});

test("buildTrialSequence enforces strict 4:4 session and 1:1 per-cell Portfolio 1 / Portfolio 2 balance across 50 runs", () => {
  for (let run = 0; run < 50; run++) {
    const trials = buildTrialSequence();
    const p1High = trials.filter((t) => t.higher_vol_position === "Portfolio 1");
    const p2High = trials.filter((t) => t.higher_vol_position === "Portfolio 2");

    assert.equal(p1High.length, 4);
    assert.equal(p2High.length, 4);
    const cellPosCounts = {};
    for (const t of trials) {
      if (!cellPosCounts[t.cell_id]) {
        cellPosCounts[t.cell_id] = { "Portfolio 1": 0, "Portfolio 2": 0 };
      }
      cellPosCounts[t.cell_id][t.higher_vol_position] += 1;
    }
    for (const cellId of ["P2_V12", "P2_V24", "P6_V12", "P6_V24"]) {
      assert.deepEqual(cellPosCounts[cellId], { "Portfolio 1": 1, "Portfolio 2": 1 });
    }
    for (const t of trials) {
      if (t.higher_vol_position === "Portfolio 1") {
        assert.equal(t.p1_ret, t.high_ret);
        assert.equal(t.p1_vol, t.high_vol_sd);
        assert.equal(t.p2_ret, BASE_RET);
        assert.equal(t.p2_vol, BASE_VOL);
      } else {
        assert.equal(t.p2_ret, t.high_ret);
        assert.equal(t.p2_vol, t.high_vol_sd);
        assert.equal(t.p1_ret, BASE_RET);
        assert.equal(t.p1_vol, BASE_VOL);
      }
    }
  }
});

test("createSessionRunner blocks clicks while locked and records accurate chose_higher_vol and RT", () => {
  const runner = createSessionRunner({
    sessionId: "TEST-001",
    condition: "standard"
  });

  // Starts locked (simulating 350ms inter-trial lockout)
  assert.equal(runner.submitChoice("Portfolio 1", 120), null);
  assert.equal(runner.getState().results.length, 0);

  // Unlock and simulate rapid double-click on round 1
  const round1Trial = runner.getState().currentTrial;
  runner.unlock();
  const first = runner.submitChoice(round1Trial.higher_vol_position, 850.4, "2027-01-01T00:00:00.000Z");
  const duplicate = runner.submitChoice("Portfolio 2", 860, "2027-01-01T00:00:00.010Z");

  assert.ok(first !== null);
  assert.equal(duplicate, null);
  assert.equal(first.chose_higher_vol, 1);
  assert.equal(first.reaction_time_ms, 850);
  assert.equal(runner.getState().results.length, 1);
  assert.equal(runner.getState().currentIndex, 1);
  assert.equal(runner.getState().isChoiceLocked, true);

  // Round 2: intentionally pick the lower-volatility portfolio and verify chose_higher_vol === 0
  const round2Trial = runner.getState().currentTrial;
  const lowerPos = round2Trial.higher_vol_position === "Portfolio 1" ? "Portfolio 2" : "Portfolio 1";
  runner.unlock();
  const second = runner.submitChoice(lowerPos, 1120.6, "2027-01-01T00:00:01.000Z");
  assert.equal(second.chose_higher_vol, 0);
  assert.equal(second.reaction_time_ms, 1121);

  // Complete remaining 6 rounds
  for (let i = 2; i < 8; i++) {
    const trial = runner.getState().currentTrial;
    const chosen = i % 2 === 0 ? "Portfolio 1" : "Portfolio 2";
    runner.unlock();
    const rec = runner.submitChoice(chosen, 1000 + i * 50, "2027-01-01T00:00:01.000Z");
    assert.ok(rec !== null);
    assert.equal(rec.display_order, i + 1);
    assert.equal(rec.chose_higher_vol, chosen === trial.higher_vol_position ? 1 : 0);
  }

  // Extra click after round 8 is ignored
  runner.unlock();
  assert.equal(runner.submitChoice("Portfolio 1", 500), null);
  assert.equal(runner.getState().results.length, 8);
});

test("serializeResultsToCsv matches exact 16-column schema and sanitizes unsafe input", () => {
  const runner = createSessionRunner({
    sessionId: '=CMD("evil"),\nline2',
    condition: "neutral_summary"
  });
  runner.unlock();
  runner.submitChoice("Portfolio 1", 1234, "2027-01-01T00:00:00.000Z");

  const csv = serializeResultsToCsv(runner.getState().results);
  const lines = csv.split("\n");
  assert.equal(lines.length, 2);
  assert.equal(lines[0], CSV_COLUMNS.join(","));
  assert.equal(CSV_COLUMNS.length, 16);

  // Formula prefix neutralized, quotes doubled, newline flattened
  assert.ok(lines[1].startsWith('"\'=CMD(""evil""), line2",neutral_summary,1,'));
  // Numeric values are untouched
  assert.equal(escapeCsvCell(24.0), "24");
  assert.equal(escapeCsvCell("+1+1"), "'+1+1");
  assert.equal(escapeCsvCell("@SUM(A1)"), "'@SUM(A1)");
});

test("median and buildNeutralSummaryNote compute expected outputs", () => {
  assert.equal(median([100, 300, 200]), 200);
  assert.equal(median([100, 200, 300, 400]), 250);

  const trial = buildTrialSequence()[0];
  const note = buildNeutralSummaryNote(trial);
  assert.ok(note.includes(trial.higher_vol_position));
  assert.ok(note.includes(`${trial.high_ret.toFixed(1)}%`));
  assert.ok(note.includes(`${trial.high_vol_sd.toFixed(1)}%`));
});
test("resolveCondition supports explicit conditions and both random branches", () => {
  assert.equal(resolveCondition("standard"), "standard");
  assert.equal(resolveCondition("neutral_summary"), "neutral_summary");
  assert.equal(resolveCondition("random", () => 0.1), "standard");
  assert.equal(resolveCondition("random", () => 0.9), "neutral_summary");
});
