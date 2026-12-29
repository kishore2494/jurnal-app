# Daylog metrics log

Play numbers over time, so a listing or product change can be judged against what came before.
Newest at the bottom. Each row says where the numbers came from. "28d" = the Play Console's
last-28-days view against the 28 days before it.

## The listing-text experiment (started 2026-11-21)

- **Changed 2026-11-21:** title `Daylog: Habit Tracker & Mood` → `Daylog: Lifelog, Mood & Habits`;
  short and full description rewritten (from `aso-2026-11.md`, updated for v263).
- **Old text, for rollback:** `listing-live-before-2026-11-21.json` (exactly what Play served).
  **New text:** `listing-new-2026-11-21.json`.
  Rollback = `node daylog-native-backup/play.mjs set-listing daily-pulse-app/store/listing-live-before-2026-11-21.json`.
- **Same day, also changed (so not all of a move is the text):** new icon, feature graphic and 8
  screenshots (sunset brand); build 121 (widget) in review; web v262/v263 (notification mood
  buttons, Sunday recap, shorter setup, one-time notification ask).
- **Judge on 2026-12-21** (Kishore: "if it underperforms, push back the older one after 1 month"):
  compare store listing visitors/day (search traffic is what the title changes) and conversion.
  Keep the new text if visitors/day are up and conversion has not fallen by more than ~5 points.
  Weekly visitor numbers this small swing a lot; read the 28-day figure, not a single week.

- **Changed again 2026-12-27:** short and full description only (offline and data claims corrected for Google Drive sync), title the same. In the same review: build 134 and a Data safety form that
  now lists data types instead of "no data collected", which may move conversion by itself. Count from the day Google publishes it.

## Snapshots

| Date read | Period | Source | Listing visitors/day | Conversion | Acquisitions | First opens | Total installs | Active devices | DAU (avg) | MAU | User loss/day | Rating |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2026-11-21 | Oct 23 – Nov 19 (28d) | Kishore's Play Console screenshots | 8.6 | 47.1% (+15.3 pp) | 127 (+59%) | 73 (+38%) | 232 | ~82 | 18.2 | 113 | 2.96 (+60%) | 5★ |
| 2026-11-23 | all-time | Kishore (chat) | | | | | 242 | 84 (installed audience) | | | | |
| 2026-11-28 | last 28d to Nov 28 | Kishore's Play Console screenshots (Home + app dashboard) | | | 137 (+32%) | 86 (+16%) | | | | 146 monthly active devices (+51%) | | | (also: revenue ₹50.0 in 28d; 67 installs on the Nov 21 release) |
| 2026-11-28 | Oct 30 – Nov 27 | `play.mjs vitals` (Reporting API, first read) | | | | | | | | | | | crash rate: no rows, ANR rate: no rows, crash/ANR reports: 0 |
| 2026-12-02 | Nov 1 – Nov 27 (27d) | `play.mjs metrics` (bulk reports, first successful read) | 9.1 | 43.5% | 123 user installs (131 device) | | | 129 | | | 0 device uninstalls reported | |
| 2026-12-12 | Nov 10 – Dec 7 (28d) | `play.mjs metrics` | 10.5 | 39.5% | 131 user installs (135 device) | | | 136 | | | 0 device uninstalls reported | | (mid-test read: listing changed Nov 21; judge Dec 21) |
| 2026-12-19 | Nov 17 – Dec 14 (28d) | `play.mjs metrics` (+ new `--weeks 14`) | 11.2 | 35.7% | 120 user installs (122 device) | | | 130 | | | 0 device uninstalls reported | | crash/ANR/errors: none (vitals Nov 20 – Dec 18). Weekly: installs ~33/wk Oct 13 – Nov 30, 22 in Dec 8 wk; visitors 15.9/day in Dec 1 wk with conversion 25%; EEA+UK removed Dec 10 (confound). Reports lag ~5 days. |
| 2026-12-26 | Nov 24 – Dec 21 (28d) | `play.mjs metrics` (+ `--weeks 8`, `--split 2026-11-21`) | 9.9 | 32.4% | 96 user installs (97 device) | | | 131 | | | 0 device uninstalls reported | | **The judgement read.** Same-length windows either side of the change (Oct 24 – Nov 20 against Nov 22 – Dec 19): visitors 251 → 304 (+21%), installs from the listing 118 → 97 (−18%), conversion 47% → 32%. By the rule (conversion may fall ~5 points at most) the new text FAILS. Muddied by EEA+UK removed Dec 10 and a visitor spike in the Dec 1 week (15.9/day at 25%), but conversion was already ~34% in Nov 24 – Dec 7, before the removal. Play lumps countries and sources into "Other" at this volume, so no split. **Rolled back 2026-12-26** (Kishore's OK): text only, from `listing-live-before-2026-11-21.json`; icon and screenshots stay. Next read about 2027-01-26. |
| 2026-12-28 | Dec 1 – Dec 28 (28d, against the 28 before) | Play Console website + bulk reports | 9.2 (0%) | 25.6% (−21.9 pp) | 72 device acquisitions (−50%) | 53 (−45%) | 353 | 137 monthly (−16%) | 19.5 | 175 | 2.5 | 5.0 (13) | Installs halved from Dec 11, in every country at once: 4.3 a day before, 0.9 after. Impressions +47%. The split by source is in the private `docs/distribution/` folder. **Correction to the rows above: "0 device uninstalls reported" was wrong.** That column is always empty in Play's file. "Uninstall events" says 243 of 365 installs (Aug 5 – Dec 24). |

## 2026-12-28 — new store page sent to Google

Title, short and long text, eight phone pictures and the banner changed on the same day (see the wiki log). Before: 9.9 visitors a day, 32% of them install (24 Nov to 21 Dec). Compare 28 days after the store shows it. With about 10 visitors a day only a big change can be seen, and what caused it cannot be told apart.

## 2026-12-29 — title back to "Daylog: Habit Tracker & Mood"

Only the title changed (`store/listing-title-2026-12-29.json`). Before: 28 days to 24 December, 9.0 visitors a day, 30.8% install; the last 7 of those days 2.0 a day, 29%. The new pictures of 28 December are one day older, so title and pictures are judged together.
