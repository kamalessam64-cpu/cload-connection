#!/usr/bin/env python3
"""Turn weekly trainer numbers into scorecards, WhatsApp texts and a summary.

Nothing is sent: the tool only writes files. See README.md.
"""

import argparse
import csv
import html
import io
import json
import re
import sys
from collections import namedtuple
from datetime import date, timedelta
from pathlib import Path

WEEKS_PER_MONTH = 4.3  # same factor as the income formula in the PT analysis
CLOSE_PERCENT = 80  # at least this share of the target counts as "close"
MIN_WOW = 4  # below these, a percentage is too thin to judge
MIN_RENEWALS_DUE = 3

TEXT_COLUMNS = ["week_start", "trainer", "trainer_type", "branch", "level"]
COUNT_COLUMNS = [
    "sessions", "kickstart", "wow_sessions", "wow_conversions",
    "packages_ended", "packages_renewed", "start", "train", "track",
    "active_clients", "packages_sold", "package_sessions_sold", "content_posts",
]
AMOUNT_COLUMNS = ["sales", "session_price", "gx_occupancy", "trainer_share",
                  "base_salary", "work_hours"]
COLUMNS = TEXT_COLUMNS + COUNT_COLUMNS + AMOUNT_COLUMNS
REQUIRED_COLUMNS = TEXT_COLUMNS[:3]  # leave out any other column you don't track

# (part, whole): both filled or both blank, and part can't exceed whole.
PAIRS = [
    ("wow_conversions", "wow_sessions"),
    ("packages_renewed", "packages_ended"),
]

Metric = namedtuple("Metric", "key label unit action")
METRICS = [
    Metric("sales", "المبيعات (معدل شهري)", " ريال",
           "متابعة العملاء المحتملين والتجديدات القريبة كل يوم"),
    Metric("sessions", "جلسات منفذة (معدل شهري)", "",
           "زيادة جلسات العميل في الأسبوع لما يكون ده مناسب ليه"),
    Metric("conversion", "تحويل WOW لعملاء PT", "%",
           "سؤال كل عضو في جلسة الـ WOW عن هدفه بالأرقام، وعرض باكدج مناسب ليه في نفس الجلسة"),
    Metric("renewal", "نسبة التجديد", "%",
           "جلسة مراجعة مع كل عميل قبل نهاية باكدجه بأسبوعين، وقياسات كل 4 أسابيع"),
    Metric("session_price", "سعر الجلسة للعميل", " ريال",
           "عرض باكدج متخصص بقياسات ومتابعة بدل بيع جلسات منفردة"),
    Metric("wow", "جلسات WOW (معدل شهري)", "",
           "حجز جلسات WOW أكتر للأعضاء الجدد كل أسبوع"),
    Metric("kickstart", "Kickstart (معدل شهري)", "",
           "عرض Kickstart على كل عضو جديد مناسب ليه"),
    Metric("start", "FT & YOU START (معدل شهري)", "",
           "التواصل مع كل عضو جديد لحجز جلسة START"),
    Metric("train", "FT & YOU TRAIN (معدل شهري)", "",
           "متابعة الأعضاء اللي خلصوا START لحجز جلسة TRAIN"),
    Metric("track", "FT & YOU TRACK (معدل شهري)", "",
           "متابعة الأعضاء اللي خلصوا TRAIN لحجز جلسة TRACK"),
    Metric("gx_occupancy", "إشغال الكلاسات", "%",
           "تذكير الأعضاء بمواعيد الكلاسات ومراجعة المواعيد الأقل حضورًا"),
    Metric("active_clients", "عملاء PT نشطين", "",
           "عرض التدريب الثنائي على العملاء الحاليين"),
    Metric("package_size", "متوسط حجم الباكدج (جلسات)", "",
           "عرض الباكدجات الأطول على العملاء اللي أهدافهم محتاجة وقت"),
    Metric("work_hours", "ساعات الشغل أسبوعيًا (حد أقصى)", "",
           "تقليل ساعات الشغل الأسبوعية للحفاظ على جودة الجلسات"),
    Metric("posts", "منشورات محتوى (معدل شهري)", "",
           "نشر محتوى ثابت كل أسبوع، بعد موافقة النادي على التصوير"),
    Metric("income", "الدخل الشهري التقديري", " ريال", ""),
]
BY_KEY = {m.key: m for m in METRICS}
TARGET_KEYS = BY_KEY.keys() - {"income"}

# The numbers each kind of trainer is measured on. Role names match FT Manager.
PT_MAIN = ["sales", "sessions", "conversion", "renewal", "session_price", "wow",
           "kickstart"]
FT_YOU = ["start", "train", "track"]
MAIN_KEYS = {
    "Full-time PT": PT_MAIN,
    "2*2 PT": PT_MAIN,
    "Extreme trainer": PT_MAIN,
    "Swimming trainer": PT_MAIN,
    "Floor trainer": FT_YOU,
    "GX trainer": ["gx_occupancy", *FT_YOU],
}

STATUS_LABELS = {
    "met": "✅ وصل للهدف",
    "close": "🟡 قريب",
    "below": "🔴 تحت الهدف",
    "few": "⚪ حالات قليلة للحكم",
    "no_target": "بدون هدف",
    "no_data": "مفيش بيانات",
}


class InputError(Exception):
    """A problem in the user's files, worded so they can fix it."""


# ---------- Reading ----------

def parse_number(text, column, where):
    text = (text or "").strip()
    if not text:
        return None  # blank means "not recorded", which is not the same as 0
    try:
        value = int(text) if column in COUNT_COLUMNS else float(text)
    except ValueError:
        kind = "a whole number" if column in COUNT_COLUMNS else "a number"
        raise InputError(f"{where}: {column} must be {kind}, got '{text}'") from None
    if not 0 <= value < float("inf"):
        raise InputError(f"{where}: {column} must be zero or more, got '{text}'")
    return value


def load_rows(path):
    try:
        text = Path(path).read_text(encoding="utf-8-sig")
    except UnicodeDecodeError:
        raise InputError(
            f"{path} is not UTF-8. In Excel use Save As > 'CSV UTF-8'.") from None
    except OSError as error:
        raise InputError(f"Cannot read {path}: {error.strerror}") from None

    first_line = text.partition("\n")[0]
    delimiter = ";" if first_line.count(";") > first_line.count(",") else ","
    reader = csv.DictReader(io.StringIO(text, newline=""), delimiter=delimiter)
    reader.fieldnames = [(name or "").strip() for name in reader.fieldnames or []]
    missing = [c for c in REQUIRED_COLUMNS if c not in reader.fieldnames]
    if missing:
        raise InputError(f"Missing columns: {', '.join(missing)}")
    unknown = [c for c in reader.fieldnames if c and c not in COLUMNS]
    if unknown:
        raise InputError(f"Unknown columns: {', '.join(unknown)}")

    rows, seen = [], set()
    for raw in reader:
        where = f"Line {reader.line_num}"
        if None in raw:
            raise InputError(f"{where}: more values than columns")
        if not any((value or "").strip() for value in raw.values()):
            continue
        row = {c: " ".join((raw.get(c) or "").split()) for c in TEXT_COLUMNS}
        for column in ("trainer", "trainer_type"):
            if not row[column]:
                raise InputError(f"{where}: {column} is empty")
        if row["trainer_type"] not in MAIN_KEYS:
            raise InputError(f"{where}: trainer_type '{row['trainer_type']}' must be "
                             f"one of: {', '.join(MAIN_KEYS)}")
        try:
            row["week_start"] = date.fromisoformat(row["week_start"])
        except ValueError:
            raise InputError(
                f"{where}: week_start must look like 2026-12-20, got "
                f"'{row['week_start']}'. Excel may have changed it: format the "
                "column as yyyy-mm-dd before saving.") from None
        for column in COUNT_COLUMNS + AMOUNT_COLUMNS:
            row[column] = parse_number(raw.get(column), column, where)
        for part, whole in PAIRS:
            if (row[part] is None) != (row[whole] is None):
                raise InputError(f"{where}: fill both {part} and {whole}, or neither")
            if row[part] is not None and row[part] > row[whole]:
                raise InputError(f"{where}: {part} is larger than {whole}")
        key = (row["trainer"], row["week_start"])
        if key in seen:
            raise InputError(f"{where}: {key[0]} already has a row for {key[1]}")
        seen.add(key)
        rows.append(row)

    if not rows:
        raise InputError("The file has no trainer rows")
    first = rows[0]["week_start"]
    for row in rows:
        if (row["week_start"] - first).days % 7:
            raise InputError(
                f"{row['trainer']}, {row['week_start']}: every week_start must be "
                f"the same weekday as {first}")
    return rows


def load_targets(path):
    try:
        data = json.loads(Path(path).read_text(encoding="utf-8-sig"))
    except OSError as error:
        raise InputError(f"Cannot read {path}: {error.strerror}") from None
    except ValueError as error:
        raise InputError(f"{path} is not valid JSON: {error}") from None
    if (not isinstance(data, dict) or not isinstance(data.get("default"), dict)
            or not isinstance(data.get("by_type", {}), dict)):
        raise InputError(f"{path} needs a 'default' section and an optional 'by_type'")
    data.setdefault("by_type", {})
    unknown = data["by_type"].keys() - MAIN_KEYS.keys()
    if unknown:
        raise InputError(f"{path}: unknown trainer types: {', '.join(sorted(unknown))}")
    for name, section in [("default", data["default"]), *data["by_type"].items()]:
        if not isinstance(section, dict):
            raise InputError(f"{path}, {name}: expected a list of targets in {{ }}")
        for key, value in section.items():
            if key not in TARGET_KEYS:
                raise InputError(f"{path}, {name}: unknown target '{key}'")
            valid = isinstance(value, (int, float)) and not isinstance(value, bool)
            if value is not None and not (valid and value > 0):
                raise InputError(f"{path}, {name}: {key} must be above 0, or null")
    return data


# ---------- Calculating ----------

def recorded(rows, column):
    return [row[column] for row in rows if row[column] is not None]


def latest(rows, column):
    values = recorded(rows, column)
    return values[-1] if values else None


def mean(values):
    return sum(values) / len(values) if values else None


def monthly_pace(rows, column):
    average = mean(recorded(rows, column))
    return None if average is None else average * WEEKS_PER_MONTH


def ratio(rows, part, whole):
    """Total part / total whole, over weeks where both were recorded."""
    pairs = [(r[part], r[whole]) for r in rows
             if r[part] is not None and r[whole] is not None]
    total = sum(w for _, w in pairs)
    return sum(p for p, _ in pairs) / total if total else None


def percent(value):
    return None if value is None else value * 100


def average_price(rows):
    """Average weighted by sessions, so a busy week counts for more."""
    pairs = [(r["session_price"], r["sessions"]) for r in rows
             if r["session_price"] is not None and r["sessions"] is not None]
    sessions = sum(s for _, s in pairs)
    if sessions:
        return sum(p * s for p, s in pairs) / sessions
    return mean(recorded(rows, "session_price"))


def monthly_income(rows):
    base = latest(rows, "base_salary")
    commission = mean([r["sessions"] * r["trainer_share"] for r in rows
                       if r["sessions"] is not None
                       and r["trainer_share"] is not None])
    if base is None or commission is None:
        return None
    return base + commission * WEEKS_PER_MONTH


def calculate(rows):
    """All metrics for one trainer's rows (oldest first), rounded to 1 decimal."""
    values = {
        "sales": monthly_pace(rows, "sales"),
        "sessions": monthly_pace(rows, "sessions"),
        "conversion": percent(ratio(rows, "wow_conversions", "wow_sessions")),
        "renewal": percent(ratio(rows, "packages_renewed", "packages_ended")),
        "session_price": average_price(rows),
        "wow": monthly_pace(rows, "wow_sessions"),
        "kickstart": monthly_pace(rows, "kickstart"),
        "start": monthly_pace(rows, "start"),
        "train": monthly_pace(rows, "train"),
        "track": monthly_pace(rows, "track"),
        "gx_occupancy": mean(recorded(rows, "gx_occupancy")),
        "active_clients": latest(rows, "active_clients"),
        "package_size": ratio(rows, "package_sessions_sold", "packages_sold"),
        "work_hours": mean(recorded(rows, "work_hours")),
        "posts": monthly_pace(rows, "content_posts"),
        "income": monthly_income(rows),
    }
    return {k: None if v is None else round(v, 1) for k, v in values.items()}


def target_percent(key, value, target):
    """How much of the target is reached. Work hours are a cap, so inverted."""
    if key == "work_hours":
        return 100 if value <= target else target / value * 100
    return value / target * 100


def status_of(key, value, target, rows):
    if value is None:
        return "no_data"
    if target is None:
        return "no_target"
    if key == "conversion" and sum(recorded(rows, "wow_sessions")) < MIN_WOW:
        return "few"
    if key == "renewal" and sum(recorded(rows, "packages_ended")) < MIN_RENEWALS_DUE:
        return "few"
    reached = target_percent(key, value, target)
    if reached >= 100:
        return "met"
    return "close" if reached >= CLOSE_PERCENT else "below"


def pick_focus(card):
    """The one number to work on: furthest from target.

    Sales come second, because they follow from the other main numbers.
    """
    main = [k for k in card["main"] if k != "sales"]
    others = [m.key for m in METRICS if m.key not in card["main"]]
    for group in (main, ["sales"], others):
        behind = [k for k in group if card["status"][k] in ("close", "below")]
        if behind:
            return BY_KEY[min(behind, key=lambda k: target_percent(
                k, card["values"][k], card["targets"][k]))]
    return None


def build_cards(rows, targets, weeks):
    """Return (cards, trainers without rows in the period, start, end)."""
    last_week = max(r["week_start"] for r in rows)
    # A file shorter than the period is not a gap in anyone's data.
    start = max(last_week - timedelta(weeks=weeks - 1),
                min(r["week_start"] for r in rows))
    previous_start = start - timedelta(weeks=weeks)
    by_trainer = {}
    for row in sorted(rows, key=lambda r: r["week_start"]):
        by_trainer.setdefault(row["trainer"], []).append(row)

    cards, absent = [], []
    for name, all_rows in by_trainer.items():
        current = [r for r in all_rows if r["week_start"] >= start]
        if not current:
            absent.append(name)
            continue
        previous = [r for r in all_rows if previous_start <= r["week_start"] < start]
        kind = current[-1]["trainer_type"]
        # Weeks before a trainer's first row are not missing: they may be new.
        expected = (last_week - max(start, all_rows[0]["week_start"])).days // 7 + 1
        goals = {**targets["default"], **targets["by_type"].get(kind, {})}
        values = calculate(current)
        card = {
            "name": name, "type": kind, "main": MAIN_KEYS[kind], "rows": current, "values": values,
            "branch": current[-1]["branch"], "level": current[-1]["level"],
            "previous": calculate(previous) if previous else {},
            "targets": {m.key: goals.get(m.key) for m in METRICS},
            "missing_weeks": expected - len(current),
        }
        card["status"] = {m.key: status_of(m.key, values[m.key], card["targets"][m.key],
                                           current) for m in METRICS}
        card["focus"] = pick_focus(card)
        cards.append(card)
    order = list(MAIN_KEYS)
    cards.sort(key=lambda c: (order.index(c["type"]), c["name"]))
    return cards, sorted(absent), start, last_week + timedelta(days=6)


# ---------- Writing ----------

def show(value, unit=""):
    if value is None:
        return "—"
    return f"{value:,.1f}".removesuffix(".0") + unit


def change(card, key):
    now, before = card["values"][key], card["previous"].get(key)
    if now is None or before is None:
        return "—"
    difference = round(now - before, 1)
    if not difference:
        return "ثابت"
    return f"{'▲' if difference > 0 else '▼'} {show(abs(difference))}"


def period_text(start, end):
    return f"من {start:%d/%m/%Y} إلى {end:%d/%m/%Y}"


def feedback_message(card, start, end):
    lines = [f"السلام عليكم كابتن {card['name']} 👋",
             f"دي أرقامك {period_text(start, end)}:", ""]
    for metric in (BY_KEY[key] for key in card["main"]):
        value = card["values"][metric.key]
        if value is None:
            continue
        target = card["targets"][metric.key]
        goal = f" (الهدف {show(target, metric.unit)})" if target is not None else ""
        few = "، حالات قليلة للحكم" if card["status"][metric.key] == "few" else ""
        lines.append(f"• {metric.label}: *{show(value, metric.unit)}*{goal}{few}")
    if lines[-1] == "":
        lines.append("• لسه مفيش بيانات كفاية للأرقام الأساسية.")
    lines.append("")

    # Staying under the hours cap is expected, not a strength to praise.
    met = [m for m in METRICS
           if card["status"][m.key] == "met" and m.key != "work_hours"]
    if met:
        best = max(met, key=lambda m: target_percent(
            m.key, card["values"][m.key], card["targets"][m.key]))
        lines.append(f"💪 نقطة قوة: {best.label} "
                     f"{show(card['values'][best.key], best.unit)}. شغل ممتاز.")
    focus = card["focus"]
    if focus:
        lines += [
            f"🎯 التركيز الجاي: {focus.label} "
            f"{show(card['values'][focus.key], focus.unit)}، "
            f"والهدف {show(card['targets'][focus.key], focus.unit)}.",
            f"الخطوة الجاية: {focus.action}."]
    elif met:
        lines.append("🎯 التركيز الجاي: الحفاظ على نفس المستوى.")
    if card["missing_weeks"]:
        lines.append(f"📝 أسابيع بياناتها ناقصة في الفترة دي: "
                     f"{card['missing_weeks']}. محتاجين نكملها.")
    lines += ["", "لو محتاج أي دعم أنا موجود. 🙏"]
    return "\n".join(lines) + "\n"


def group_line(rows, main):
    """Period totals for counts and SAR, plus the rates."""
    values = calculate(rows)
    parts = []
    for column, label in (("sales", "مبيعات"), ("sessions", "جلسات"),
                          ("wow_sessions", "WOW"), ("kickstart", "Kickstart"),
                          ("start", "START"), ("train", "TRAIN"), ("track", "TRACK")):
        numbers = recorded(rows, column)
        if numbers and column.removesuffix("_sessions") in main:
            unit = " ريال" if column == "sales" else ""
            parts.append(f"{label} {show(sum(numbers), unit)}")
    for key, label in (("conversion", "تحويل"), ("renewal", "تجديد"),
                       ("session_price", "سعر الجلسة"), ("gx_occupancy", "إشغال")):
        if key in main and values[key] is not None:
            parts.append(f"{label} {show(values[key], BY_KEY[key].unit)}")
    return " | ".join(parts) or "مفيش بيانات"


def management_summary(cards, absent, start, end):
    """Totals per trainer type, then a line per trainer. Income is left out."""
    everyone = [row for card in cards for row in card["rows"]]
    lines = ["*ملخص أداء المدربين*", period_text(start, end), "",
             f"*الفريق كله ({len(cards)})*", group_line(everyone, BY_KEY)]
    for kind in dict.fromkeys(card["type"] for card in cards):
        group = [card for card in cards if card["type"] == kind]
        rows = [row for card in group for row in card["rows"]]
        lines += ["", f"*{kind} ({len(group)})*", group_line(rows, group[0]["main"])]
        for card in group:
            focus = card["focus"].label if card["focus"] else "الحفاظ على المستوى"
            if not card["focus"] and "met" not in card["status"].values():
                focus = "استكمال البيانات"
            lines.append(f"• {card['name']}: {group_line(card['rows'], card['main'])} | "
                         f"التركيز: {focus}")
    gaps = [f"{c['name']} (أسابيع: {c['missing_weeks']})" for c in cards if c["missing_weeks"]]
    gaps += [f"{name} (الفترة كلها)" for name in absent]
    if gaps:
        lines += ["", "*بيانات ناقصة:* " + "، ".join(gaps)]
    return "\n".join(lines) + "\n"


PAGE = """<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{name}</title><style>
body{{font-family:"Segoe UI",Tahoma,Arial,sans-serif;max-width:760px;margin:24px auto;padding:0 16px;color:#1c2430;background:#fff}}
h1{{font-size:1.5rem;margin-bottom:4px}}p{{line-height:1.7}}
table{{border-collapse:collapse;width:100%}}
th,td{{text-align:right;padding:9px 8px;border-bottom:1px solid #d9dee5}}
th{{background:#f1f4f8}}tr.key td:first-child{{font-weight:bold}}
.focus{{background:#fff6e0;padding:12px 16px;border-radius:6px}}
</style></head><body>
<h1>{name}</h1><p>{details}<br>{period}</p>
<table><thead><tr><th>المؤشر</th><th>الفعلي</th><th>الهدف</th><th>التغير عن الفترة السابقة</th><th>الحالة</th></tr></thead>
<tbody>
{rows}
</tbody></table>
{notes}
</body></html>
"""


def scorecard_html(card, start, end):
    esc = html.escape
    rows = []
    main = [BY_KEY[key] for key in card["main"]]
    for metric in main + [m for m in METRICS if m not in main]:
        if card["values"][metric.key] is None and card["targets"][metric.key] is None:
            continue  # not tracked for this trainer
        cells = [metric.label, show(card["values"][metric.key], metric.unit),
                 show(card["targets"][metric.key], metric.unit),
                 change(card, metric.key), STATUS_LABELS[card["status"][metric.key]]]
        css = ' class="key"' if metric in main else ""
        rows.append(f"<tr{css}>" + "".join(f"<td>{esc(c)}</td>" for c in cells) + "</tr>")
    notes = ""
    if card["focus"]:
        notes += (f'<p class="focus"><strong>التركيز الجاي: {esc(card["focus"].label)}'
                  f'</strong><br>{esc(card["focus"].action)}.</p>')
    if card["missing_weeks"]:
        notes += f"<p>أسابيع بياناتها ناقصة: {card['missing_weeks']}</p>"
    details = " · ".join(filter(None, [card["type"], card["branch"], card["level"]]))
    return PAGE.format(name=esc(card["name"]), details=esc(details),
                       period=period_text(start, end), rows="\n".join(rows), notes=notes)


def write_outputs(cards, absent, start, end, weeks, out):
    folder = Path(out) / f"{end}_{weeks}w"
    # Clear this period's earlier files, so a removed trainer leaves none behind.
    for name, pattern in (("scorecards", "*.html"), ("messages", "*.txt")):
        (folder / name).mkdir(parents=True, exist_ok=True)
        for old in (folder / name).glob(pattern):
            old.unlink()
    for number, card in enumerate(cards, 1):
        stem = f"{number:02d}-" + re.sub(r"[^\w-]+", "-", card["name"])[:60].strip("-")
        (folder / "scorecards" / f"{stem}.html").write_text(
            scorecard_html(card, start, end), encoding="utf-8")
        (folder / "messages" / f"{stem}.txt").write_text(
            feedback_message(card, start, end), encoding="utf-8")
    (folder / "management-summary.txt").write_text(
        management_summary(cards, absent, start, end), encoding="utf-8")
    return folder


def positive_int(text):
    value = int(text)
    if not 1 <= value <= 52:
        raise argparse.ArgumentTypeError("must be between 1 and 52")
    return value


def main(argv=None):
    for stream in (sys.stdout, sys.stderr):  # Windows consoles may lack Arabic
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(errors="replace")
    here = Path(__file__).resolve().parent
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("csv_file", help="weekly numbers, see sample/")
    parser.add_argument("--weeks", type=positive_int, default=4,
                        help="weeks to cover, ending at the newest in the file (default 4)")
    parser.add_argument("--targets",
                        help="default: data/targets.json, or the sample targets")
    parser.add_argument("--out", default=here / "output")
    args = parser.parse_args(argv)
    targets_file = args.targets or here / "data" / "targets.json"
    if not args.targets and not targets_file.exists():
        targets_file = here / "targets.sample.json"
        print("Note: using the made-up targets in targets.sample.json")
    try:
        rows = load_rows(args.csv_file)
        targets = load_targets(targets_file)
        cards, absent, start, end = build_cards(rows, targets, args.weeks)
        folder = write_outputs(cards, absent, start, end, args.weeks, args.out)
    except (InputError, OSError) as error:
        print(f"Error: {error}", file=sys.stderr)
        return 1
    print(f"{len(cards)} trainers, {start} to {end}. Files are in {folder}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
