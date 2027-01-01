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

    def test_full_8_round_flow_lockout_and_csv_download(self):
        url = urlunparse(("http", f"127.0.0.1:{self.port}", "/index.html", "", "", ""))
        with sync_playwright() as p:
            browser = p.chromium.launch()
            context = browser.new_context(accept_downloads=True)
            page = context.new_page()

            page_errors = []
            page.on("pageerror", lambda exc: page_errors.append(str(exc)))

            page.goto(url, wait_until="networkidle")

            # Verify auto-generated session ID and start demo
            session_id = page.locator("#session-id").input_value()
            self.assertTrue(session_id.startswith("DEMO-"))
            page.click("#start-btn")

            # Complete all 8 rounds, verifying 350ms inter-trial lockout on round 1
            for round_num in range(1, 9):
                self.assertEqual(
                    page.locator("#trial-counter").text_content(),
                    f"Round {round_num} of 8",
                )
                btn1 = page.locator("#choose-1-btn")
                btn2 = page.locator("#choose-2-btn")

                if round_num == 1:
                    # Immediately after render, both choice buttons must be locked
                    self.assertTrue(btn1.is_disabled())
                    self.assertTrue(btn2.is_disabled())

                # Wait for 350ms lockout to clear before clicking
                page.wait_for_function(
                    "() => !document.getElementById('choose-1-btn').disabled",
                    timeout=3000,
                )
                target_btn = btn1 if round_num % 2 == 1 else btn2
                target_btn.click()

            # Verify results screen and 8 recorded rows
            page.locator("#results-screen").wait_for(state="visible", timeout=3000)
            self.assertEqual(page.locator("#results-tbody tr").count(), 8)

            # Verify real CSV download schema and row count
            with page.expect_download() as download_info:
                page.click("#download-csv-btn")
            download = download_info.value
            self.assertTrue(download.suggested_filename.endswith(".csv"))

            csv_text = Path(download.path()).read_text(encoding="utf-8")
            rows = list(csv.DictReader(io.StringIO(csv_text)))
            self.assertEqual(list(rows[0].keys()), EXPECTED_COLUMNS)
            self.assertEqual(len(rows), 8)
            self.assertEqual([int(r["display_order"]) for r in rows], list(range(1, 9)))

            self.assertEqual(page_errors, [])
            browser.close()


if __name__ == "__main__":
    unittest.main()
