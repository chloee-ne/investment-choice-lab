import csv
import unittest
from collections import Counter, defaultdict
from pathlib import Path

EXPECTED_COLUMNS = [
    "session_id",
    "condition",
    "display_order",
    "cell_id",
    "return_premium_pp",
    "high_vol_sd",
    "higher_vol_position",
    "p1_exp_ret",
    "p1_vol",
    "p2_exp_ret",
    "p2_vol",
    "chosen_portfolio",
    "chose_higher_vol",
    "reaction_time_ms",
    "data_source",
    "timestamp_utc",
]

VALID_CELLS = {"P2_V12", "P2_V24", "P6_V12", "P6_V24"}
VALID_CONDITIONS = {"standard", "neutral_summary"}
VALID_PORTFOLIOS = {"Portfolio 1", "Portfolio 2"}


class TestSampleExperimentData(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        csv_path = Path(__file__).resolve().parent.parent / "sample_experiment_data.csv"
        with csv_path.open("r", encoding="utf-8", newline="") as f:
            reader = csv.DictReader(f)
            cls.fieldnames = reader.fieldnames
            cls.rows = list(reader)

    def test_schema_and_row_count(self):
        self.assertEqual(self.fieldnames, EXPECTED_COLUMNS)
        self.assertEqual(len(self.rows), 256)

    def test_no_missing_values_and_valid_domains(self):
        for i, row in enumerate(self.rows, start=2):
            for col in EXPECTED_COLUMNS:
                self.assertTrue(row[col].strip(), f"Empty value in row {i}, col {col}")
            self.assertIn(row["condition"], VALID_CONDITIONS)
            self.assertIn(row["cell_id"], VALID_CELLS)
            self.assertIn(row["higher_vol_position"], VALID_PORTFOLIOS)
            self.assertIn(row["chosen_portfolio"], VALID_PORTFOLIOS)
            self.assertIn(row["chose_higher_vol"], {"0", "1"})

            expected_flag = "1" if row["chosen_portfolio"] == row["higher_vol_position"] else "0"
            self.assertEqual(row["chose_higher_vol"], expected_flag)
            self.assertGreaterEqual(int(row["reaction_time_ms"]), 0)

    def test_session_level_design_and_counterbalancing(self):
        by_session = defaultdict(list)
        for row in self.rows:
            by_session[row["session_id"]].append(row)

        self.assertEqual(len(by_session), 32)
        for sid, srows in by_session.items():
            self.assertEqual(len(srows), 8, f"{sid} should have 8 rounds")
            orders = sorted(int(r["display_order"]) for r in srows)
            self.assertEqual(orders, [1, 2, 3, 4, 5, 6, 7, 8])

            cell_counts = Counter(r["cell_id"] for r in srows)
            self.assertEqual(dict(cell_counts), {c: 2 for c in VALID_CELLS})

            pos_counts = Counter(r["higher_vol_position"] for r in srows)
            self.assertEqual(pos_counts["Portfolio 1"], 4, f"{sid} position imbalance")
            self.assertEqual(pos_counts["Portfolio 2"], 4, f"{sid} position imbalance")


if __name__ == "__main__":
    unittest.main()
