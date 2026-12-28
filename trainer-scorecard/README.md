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

It fits beside the FT Manager app rather than replacing it. The app keeps month-to-date numbers,
forecasts and reports. This adds rates over time, one focus, and a separate Arabic message per trainer.
Trainer types and measure names match the app.

## Use it every week

1. Copy `sample/template.csv` to `data/weekly.csv`, and `targets.sample.json` to `data/targets.json`.
   Put your real targets in the copy.
2. Add one row per trainer per week, with **that week's numbers only, not month-to-date**.
   Keep the old rows, because the scorecard compares periods.
3. In Excel, format `week_start` as `yyyy-mm-dd` and save as **CSV UTF-8**.
4. Run `python3 scorecard.py data/weekly.csv`.

By default it covers the newest 4 weeks in the file and compares them with the 4 before.
Use `--weeks 1` for the last week only.

## Columns

Only the first three are required. Leave a cell blank if you don't know the number, and delete
columns you don't track. Blank means "not recorded"; `0` means zero.

| Column | Meaning |
|---|---|
| `week_start` | First day of the week, such as `2026-12-20`. Use the same weekday every time |
| `trainer` | Name, spelled the same way each week |
| `trainer_type` | `Full-time PT`, `2*2 PT`, `Extreme trainer`, `Swimming trainer`, `Floor trainer` or `GX trainer` |
| **PT** | |
| `sales`, `sessions` | Sales in SAR, sessions delivered |
| `kickstart` | Number of Kickstarts |
| `wow_sessions`, `wow_conversions` | WOW sessions, and how many of them became PT clients. Count the conversion in the week of its WOW |
| `packages_ended`, `packages_renewed` | Packages that ended, and how many of them were renewed. Count the renewal in the week the package ended |
| `session_price` | Price the client pays per session, SAR |
| **Floor and GX** | |
| `start`, `train`, `track` | FT & YOU sessions of each kind |
| `gx_occupancy` | Average class occupancy for the week, such as `35` for 35% |
| **Extra** | |
| `branch`, `level` | Shown under the name |
| `active_clients`, `packages_sold`, `package_sessions_sold`, `content_posts`, `work_hours` | Shown on the scorecard |
| `trainer_share`, `base_salary` | SAR per session and per month, for the income estimate |

## How the numbers work

- **Conversion** = WOW conversions ÷ WOW sessions, using totals for the period.
- **Renewal** = packages renewed ÷ packages ended, using totals for the period.
- **Session price** = average weighted by sessions delivered.
- **Counts and sales** are shown as a monthly pace: weekly average × 4.3. The management summary
  shows the period's totals instead.
- **Income** is an estimate: base salary + weekly sessions × trainer share × 4.3. It appears only on
  the scorecard, never in the WhatsApp message or the management summary.
- **Status**: at target, close (80% or more of it), or below. Conversion is not judged under 4
  WOW sessions, nor renewal under 3 ended packages.
- **Focus**: the trainer's main number furthest below its target. Sales are chosen only when the
  numbers that drive them are at target.

## Targets

The tool uses `data/targets.json` if it exists. Otherwise it uses the made-up `targets.sample.json`
and says so. Targets are per month, except `conversion`, `renewal` and `gx_occupancy` (percent),
`session_price` (SAR), `active_clients`, `package_size`, and `work_hours` (weekly maximum).
`default` applies to everyone, and `by_type` adds or overrides targets for one trainer type.

## Tests

```
python3 -m unittest discover tests
```
