import contextlib
import io
import sys
import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import scorecard as sc  # noqa: E402

TARGETS = sc.load_targets(ROOT / "targets.json")
MONDAY = date(2026, 1, 5)


def row(week=0, trainer="Sample A", **changes):
    base = {
        "week_start": MONDAY + timedelta(weeks=week), "trainer": trainer,
        "trainer_type": "PT", "branch": "", "level": "",
        "active_clients": 10, "sessions_delivered": 20, "free_assessments": 4,
        "assessments_converted": 1, "packages_ended": 4, "packages_renewed": 3,
        "packages_sold": 2, "package_sessions_sold": 36, "content_posts": 2,
        "session_price": 200.0, "trainer_share": 80.0, "base_salary": 4000.0,
        "work_hours": 40.0,
    }
    return {**base, **changes}


def cards_for(rows, weeks=4, targets=TARGETS):
    return sc.build_cards(rows, targets, weeks)


class Calculations(unittest.TestCase):
    def test_single_week(self):
        self.assertEqual(sc.calculate([row()]), {
            "conversion": 25.0, "renewal": 75.0, "session_price": 200.0,
            "active_clients": 10, "sessions": 86.0, "assessments": 17.2,
            "package_size": 18.0, "work_hours": 40.0, "posts": 8.6,
            "income": 10880.0})  # 4000 + 20 * 80 * 4.3

    def test_rates_use_totals_not_an_average_of_weekly_rates(self):
        values = sc.calculate([
            row(0, free_assessments=1, assessments_converted=1),
            row(1, free_assessments=9, assessments_converted=0)])
        self.assertEqual(values["conversion"], 10.0)

    def test_price_is_weighted_by_sessions(self):
        values = sc.calculate([row(0, session_price=100.0, sessions_delivered=30),
                               row(1, session_price=200.0, sessions_delivered=10)])
        self.assertEqual(values["session_price"], 125.0)

    def test_blank_is_not_zero(self):
        values = sc.calculate([row(0, sessions_delivered=10),
                               row(1, sessions_delivered=None)])
        self.assertEqual(values["sessions"], 43.0)

    def test_nothing_due_is_no_data(self):
        values = sc.calculate([row(packages_ended=0, packages_renewed=0)])
        self.assertIsNone(values["renewal"])

    def test_active_clients_is_the_latest_recorded(self):
        values = sc.calculate([row(0, active_clients=8), row(1, active_clients=11),
                               row(2, active_clients=None)])
        self.assertEqual(values["active_clients"], 11)


class Judging(unittest.TestCase):
    def test_status_boundaries(self):
        rows = [row()]
        self.assertEqual(sc.status_of("renewal", 70.0, 70, rows), "met")
        self.assertEqual(sc.status_of("renewal", 56.0, 70, rows), "close")
        self.assertEqual(sc.status_of("renewal", 55.9, 70, rows), "below")
        self.assertEqual(sc.status_of("session_price", 200.0, None, rows), "no_target")

    def test_work_hours_is_a_cap(self):
        self.assertEqual(sc.status_of("work_hours", 45.0, 45, []), "met")
        self.assertEqual(sc.status_of("work_hours", 50.0, 45, []), "close")

    def test_few_cases_are_not_judged_or_chosen_as_focus(self):
        rows = [row(free_assessments=3, assessments_converted=0,
                    packages_ended=2, packages_renewed=0)]
        card = cards_for(rows)[0][0]
        self.assertEqual(card["status"]["conversion"], "few")
        self.assertEqual(card["status"]["renewal"], "few")
        self.assertNotIn(card["focus"].key, ("conversion", "renewal"))

    def test_focus_prefers_key_numbers_then_the_furthest(self):
        rows = [row(free_assessments=10, assessments_converted=2,
                    packages_ended=10, packages_renewed=3, content_posts=0)]
        self.assertEqual(cards_for(rows)[0][0]["focus"].key, "renewal")

    def test_targets_by_type_override_the_default(self):
        targets = {"default": {"renewal": 70}, "by_type": {"PT": {"renewal": 80}}}
        card = cards_for([row()], targets=targets)[0][0]
        self.assertEqual(card["targets"]["renewal"], 80)


class Periods(unittest.TestCase):
    def test_period_previous_period_and_absent_trainer(self):
        rows = [row(w, active_clients=w) for w in range(4)] + [row(0, "Sample B")]
        cards, absent, start, end = cards_for(rows, weeks=2)
        self.assertEqual((start, end), (date(2026, 1, 19), date(2026, 2, 1)))
        self.assertEqual(absent, ["Sample B"])
        self.assertEqual(cards[0]["previous"]["active_clients"], 1)
        self.assertEqual(sc.change(cards[0], "active_clients"), "▲ 2")

    def test_missing_weeks_ignores_short_files_and_new_trainers(self):
        rows = [row(0), row(2), row(2, "Sample New")]
        cards = {c["name"]: c for c in cards_for(rows, weeks=4)[0]}
        self.assertEqual(cards["Sample A"]["missing_weeks"], 1)
        self.assertEqual(cards["Sample New"]["missing_weeks"], 0)


class Files(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name)

    def write(self, *changes, delimiter=",", encoding="utf-8-sig"):
        lines = [delimiter.join(sc.COLUMNS)]
        for change in changes:
            lines.append(delimiter.join(
                "" if v is None else str(v) for v in
                (({**row(), **change})[c] for c in sc.COLUMNS)))
        path = self.folder / "weekly.csv"
        path.write_text("\n".join(lines), encoding=encoding)
        return path

    def assert_rejected(self, words, *changes, **options):
        with self.assertRaisesRegex(sc.InputError, words):
            sc.load_rows(self.write(*changes, **options))

    def test_reads_semicolon_files(self):
        self.assertEqual(sc.load_rows(self.write({}, delimiter=";"))[0], row())

    def test_rejects_bad_input(self):
        self.assert_rejected("larger than", {"assessments_converted": 5})
        self.assert_rejected("or neither", {"packages_renewed": None})
        self.assert_rejected("whole number", {"active_clients": "ten"})
        self.assert_rejected("zero or more", {"session_price": "nan"})
        self.assert_rejected("zero or more", {"work_hours": -1})
        self.assert_rejected("yyyy-mm-dd", {"week_start": "1/5/2026"})
        self.assert_rejected("already has a row", {}, {})
        self.assert_rejected("same weekday", {}, {"week_start": "2026-01-13"})
        self.assert_rejected("trainer is empty", {"trainer": ""})
        self.assert_rejected("not UTF-8", {"trainer": "مدرب"}, encoding="cp1256")

    def test_rejects_unknown_target(self):
        path = self.folder / "targets.json"
        path.write_text('{"default": {"renewals": 70}}', encoding="utf-8")
        with self.assertRaisesRegex(sc.InputError, "unknown target"):
            sc.load_targets(path)

    def run_tool(self, csv_file):
        with contextlib.redirect_stdout(io.StringIO()):
            code = sc.main([str(csv_file), "--out", str(self.folder / "out")])
        self.assertEqual(code, 0)
        return next((self.folder / "out").iterdir())

    def test_sample_run(self):
        out = self.run_tool(ROOT / "sample" / "sample_weekly.csv")
        messages = sorted((out / "messages").glob("*.txt"))
        self.assertEqual(len(messages), 5)
        self.assertEqual(len(list((out / "scorecards").glob("*.html"))), 5)
        summary = (out / "management-summary.txt").read_text(encoding="utf-8")
        for number, path in enumerate(messages, 1):
            text = path.read_text(encoding="utf-8")
            self.assertIn(f"مدرب تجريبي {number}", text)
            self.assertEqual(text.count("مدرب تجريبي"), 1)  # nobody else's name
            self.assertNotIn("الدخل", text)
        self.assertEqual(summary.count("• مدرب تجريبي"), 5)
        self.assertNotIn("الدخل", summary)

    def test_rerun_leaves_no_stale_files(self):
        self.run_tool(self.write({}, {"trainer": "Sample B"}))
        out = self.run_tool(self.write({}))
        self.assertEqual(len(list((out / "messages").iterdir())), 1)
        self.assertEqual(len(list((out / "scorecards").iterdir())), 1)

    def test_names_are_escaped_and_stay_inside_the_folder(self):
        out = self.run_tool(self.write({"trainer": "../<b>x"}))
        page = next((out / "scorecards").iterdir()).read_text(encoding="utf-8")
        self.assertIn("../&lt;b&gt;x", page)
        self.assertNotIn("<b>", page)


if __name__ == "__main__":
    unittest.main()
