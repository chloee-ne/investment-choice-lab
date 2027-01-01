import csv
import functools
import http.server
import io
import threading
import unittest
from pathlib import Path
from urllib.parse import urlunparse

from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parent.parent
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


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


class TestInvestmentChoiceLabE2E(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        handler = functools.partial(QuietHandler, directory=str(REPO_ROOT))
        cls.server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
        cls.port = cls.server.server_address[1]
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()

    def _run_session(self, page, condition_value):
        url = urlunparse(("http", f"127.0.0.1:{self.port}", "/index.html", "", "", ""))
        page.goto(url, wait_until="networkidle")

        session_id = page.locator("#session-id").input_value()
        self.assertTrue(session_id.startswith("DEMO-"))
        page.select_option("#condition-select", condition_value)
        page.click("#start-btn")

        observed_dom = []
        for round_num in range(1, 9):
            self.assertEqual(
                page.locator("#trial-counter").text_content(),
                f"Round {round_num} of 8",
            )
            btn1 = page.locator("#choose-1-btn")
            btn2 = page.locator("#choose-2-btn")

            # Verify neutral summary box visibility matches selected condition
            summary_box = page.locator("#summary-note-box")
            if condition_value == "neutral_summary":
                self.assertTrue(summary_box.is_visible())
                note_text = page.locator("#summary-note-text").text_content() or ""
                self.assertTrue(
                    "Portfolio 1" in note_text or "Portfolio 2" in note_text,
                    "Neutral summary must name the higher-volatility portfolio",
                )
            else:
                self.assertFalse(summary_box.is_visible())

            if round_num == 1:
                # Immediately locked AND still locked after 200ms (catches 350ms -> 100ms regressions)
                self.assertTrue(btn1.is_disabled())
                self.assertTrue(btn2.is_disabled())
                page.wait_for_timeout(200)
                self.assertTrue(btn1.is_disabled())
                self.assertTrue(btn2.is_disabled())

            # Record displayed DOM metrics to cross-check against exported CSV
            p1_ret = page.locator("#ret-1").text_content().replace("%", "").strip()
            p1_vol = page.locator("#vol-1").text_content().replace("%", "").strip()
            p2_ret = page.locator("#ret-2").text_content().replace("%", "").strip()
            p2_vol = page.locator("#vol-2").text_content().replace("%", "").strip()
            chosen = "Portfolio 1" if round_num % 2 == 1 else "Portfolio 2"
            observed_dom.append(
                {
                    "p1_ret": float(p1_ret),
                    "p1_vol": float(p1_vol),
                    "p2_ret": float(p2_ret),
                    "p2_vol": float(p2_vol),
                    "chosen": chosen,
                }
            )

            # Wait for 350ms lockout to clear before clicking
            page.wait_for_function(
                "() => !document.getElementById('choose-1-btn').disabled",
                timeout=3000,
            )
            (btn1 if chosen == "Portfolio 1" else btn2).click()

        page.locator("#results-screen").wait_for(state="visible", timeout=3000)
        self.assertEqual(page.locator("#results-tbody tr").count(), 8)
        return observed_dom

    def test_neutral_summary_flow_mutations_and_unsaved_warning(self):
        with sync_playwright() as p:
            browser = p.chromium.launch()
            context = browser.new_context(accept_downloads=True)
            page = context.new_page()

            page_errors = []
            page.on("pageerror", lambda exc: page_errors.append(str(exc)))

            observed_dom = self._run_session(page, "neutral_summary")

            # Clicking Run Again before CSV download should prompt a confirm dialog
            dialogs = []
            def handle_dialog(dialog):
                dialogs.append(dialog.message)
                dialog.dismiss()

            page.once("dialog", handle_dialog)
            page.click("#restart-btn")
            self.assertEqual(len(dialogs), 1)
            self.assertTrue(page.locator("#results-screen").is_visible())

            # Download CSV and verify schema, DOM parity, chose_higher_vol, and RT >= 350ms
            with page.expect_download() as download_info:
                page.click("#download-csv-btn")
            download = download_info.value
            self.assertTrue(download.suggested_filename.endswith(".csv"))

            csv_text = Path(download.path()).read_text(encoding="utf-8")
            rows = list(csv.DictReader(io.StringIO(csv_text)))
            self.assertEqual(list(rows[0].keys()), EXPECTED_COLUMNS)
            self.assertEqual(len(rows), 8)
            self.assertEqual([int(r["display_order"]) for r in rows], list(range(1, 9)))

            for dom, row in zip(observed_dom, rows):
                self.assertEqual(row["condition"], "neutral_summary")
                self.assertAlmostEqual(float(row["p1_exp_ret"]), dom["p1_ret"], places=1)
                self.assertAlmostEqual(float(row["p1_vol"]), dom["p1_vol"], places=1)
                self.assertAlmostEqual(float(row["p2_exp_ret"]), dom["p2_ret"], places=1)
                self.assertAlmostEqual(float(row["p2_vol"]), dom["p2_vol"], places=1)
                self.assertEqual(row["chosen_portfolio"], dom["chosen"])

                expected_high = "1" if dom["chosen"] == row["higher_vol_position"] else "0"
                self.assertEqual(row["chose_higher_vol"], expected_high)
                self.assertGreaterEqual(int(row["reaction_time_ms"]), 350)
            # After downloading CSV, clicking Run Again should NOT prompt a confirm dialog
            post_download_dialogs = []
            page.on("dialog", lambda d: (post_download_dialogs.append(d.message), d.dismiss()))
            page.click("#restart-btn")
            self.assertEqual(post_download_dialogs, [])
            page.locator("#intro-screen").wait_for(state="visible", timeout=3000)
            
            self.assertEqual(page_errors, [])
            browser.close()

    def test_standard_condition_and_mobile_side_by_side_visibility(self):
        with sync_playwright() as p:
            browser = p.chromium.launch()
            context = browser.new_context(viewport={"width": 360, "height": 740})
            page = context.new_page()

            url = urlunparse(("http", f"127.0.0.1:{self.port}", "/index.html", "", "", ""))
            page.goto(url, wait_until="networkidle")
            page.select_option("#condition-select", "standard")
            page.click("#start-btn")

            # Standard condition hides neutral summary box
            self.assertFalse(page.locator("#summary-note-box").is_visible())

            # Both portfolio buttons must be simultaneously visible above the fold at 360x740
            box1 = page.locator("#choose-1-btn").bounding_box()
            box2 = page.locator("#choose-2-btn").bounding_box()
            self.assertIsNotNone(box1)
            self.assertIsNotNone(box2)
            self.assertLessEqual(box1["y"] + box1["height"], 740)
            self.assertLessEqual(box2["y"] + box2["height"], 740)
            # Side-by-side: Portfolio 2 sits to the right of Portfolio 1
            self.assertGreater(box2["x"], box1["x"])

            browser.close()


if __name__ == "__main__":
    unittest.main()
