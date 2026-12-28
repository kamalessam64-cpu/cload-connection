# Trainer scorecard

Turns a weekly CSV of trainer numbers into:

- a scorecard page for each trainer (`scorecards/*.html`, opens in any browser)
- a separate short Arabic message for each trainer, ready to paste into WhatsApp (`messages/*.txt`)
- one Arabic summary for upper management, grouped by trainer type (`management-summary.txt`)

It only writes files. **It does not send anything.** Read each message before you send it.

> **Keep real data out of Git.** Put your own files in `data/`. Git ignores `data/` and `output/`.
> Everything in `sample/` is made up.

## Try it

You need Python 3.9 or newer and nothing else. From this folder:

```
python3 scorecard.py sample/sample_weekly.csv
```

On Windows, use `py` instead of `python3`. The files appear in `output/<last day>_<weeks>w/`.

## Use it every week

1. Copy `sample/template.csv` to `data/weekly.csv`.
2. Add one row per trainer per week. Keep the old rows, because the scorecard compares periods.
3. In Excel, format `week_start` as `yyyy-mm-dd` and save as **CSV UTF-8**.
4. Run `python3 scorecard.py data/weekly.csv`.

By default it covers the newest 4 weeks in the file and compares them with the 4 before.
Use `--weeks 1` for the last week only.

## Columns

Leave a cell blank if you don't know the number. Blank means "not recorded"; `0` means zero.

| Column | Meaning |
|---|---|
| `week_start` | First day of the week, such as `2026-12-20`. Use the same weekday every time |
| `trainer`, `trainer_type` | Required. The type can be any wording, but spell it the same way each time |
| `branch`, `level` | الفرع، المستوى الحالي في السلم |
| `active_clients` | عملاء PT نشطين |
| `sessions_delivered` | جلسات منفذة |
| `free_assessments`, `assessments_converted` | تقييمات مجانية، واللي اتحول منها لعملاء. Count a conversion in the week of its assessment |
| `packages_ended`, `packages_renewed` | باكدجات خلصت، واللي اتجدد منها. Count a renewal in the week the package ended |
| `packages_sold`, `package_sessions_sold` | باكدجات اتباعت، ومجموع جلساتها |
| `content_posts` | منشورات محتوى |
| `session_price`, `trainer_share` | سعر الجلسة للعميل، ونصيب المدرب منها (ريال) |
| `base_salary` | الراتب الأساسي الشهري (ريال) |
| `work_hours` | ساعات الشغل في الأسبوع |

## How the numbers work

- **Conversion** = assessments converted ÷ free assessments, using totals for the period.
- **Renewal** = packages renewed ÷ packages ended, using totals for the period.
- **Session price** = average weighted by sessions delivered.
- **Sessions, assessments and posts** are shown as a monthly pace: weekly average × 4.3.
- **Income** is an estimate: base salary + weekly sessions × trainer share × 4.3. It appears only on
  the scorecard, never in the WhatsApp message or the management summary.
- **Status**: at target, close (80% or more of it), or below. Conversion is not judged under 4
  assessments, nor renewal under 3 ended packages.
- **Focus**: the key number (conversion, renewal, price) furthest below its target. If none is below,
  the furthest of the others.

## Targets

Edit `targets.json`. `null` means no target; session price starts that way. To give one trainer type
different targets, use the same wording as in `trainer_type`:

```json
"by_type": {
  "مدرب صالة": { "active_clients": 4, "sessions": 40 }
}
```

## Tests

```
python3 -m unittest discover tests
```
