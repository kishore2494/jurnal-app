# The new version against the current one, five personas, two rounds

2026-12-08. Same driver, same five people, same simulated days as [baseline.md](baseline.md) (headless Chrome,
360 × 800, day 0 = Tue 9 Mar 2027, a fake Play shell recording notifications). Three builds:

- **Current**: v289 as it is (commit `d0a60e9`), the switch does not exist.
- **New, round 1**: commit `8af7394`, Settings ▸ Labs ▸ "Try the new version (testing)" on.
- **New, round 2**: commit `2b064e0`, switch on. Changes in round 2 came from measuring round 1 (below).

Raw numbers: `results-base.json`, `results-new1.json`, `results-new.json` (+ `results-basep5.json`,
`results-newp5.json` for persona 5's reminders) in `/private/tmp/claude-501/s/855826598686/scratchpad/retention/`;
`node summarize.mjs base new1 new` there prints the table. Screenshots: `…/scratchpad/shots/ret-base-*.png`,
`ret-new1-*.png`, `ret-new-*.png`. Lasting copies: screenshots in `~/Documents/p/daylog/docs/retention/shots/`,
the driver and all results files in `~/Documents/p/daylog/docs/retention/driver/`.

## What the new version changes (all behind the switch, this phone only)

1. **Logged, not a percentage.** The hero ring closes with a ✓ as soon as anything is logged by hand: "Today is
   logged · mood · 2 habits · a line", and a one-time toast "Today is logged ✓". No required stars.
2. **This week as seven dots** under the ring, each in that day's mood colour; a logged dot opens the day.
3. **Your first week** (days 2–7): one card that follows the person's own days (faces so far, the first pattern
   once there is one) and says plainly what comes next. Replaces the repeated first-pattern card.
4. **Your week in one card** (first three days of a week, after 3+ logged days): days, mood vs the week before,
   best day, most-kept habit, and one pattern with its caveat as the way into Stats.
5. **"Log my day" at your usual time**, learned from when the person logs by themselves (a log within 30 minutes
   after the reminder does not count, so it cannot creep later). Still at most one log notification a day;
   switch in Settings ▸ Reminders.
6. **Honest patterns**: no blind spot from days before the first log, no trend from under 10 days, and (round 2)
   a trend or habit gap only when it is at least two standard errors; no "protect / keep the streak".
7. Round 2: **3- and 5-day milestones are a toast** (7+ still celebrate), the week card is **compact**, and
   **Sleep / Deep work never logged in 14 days are "+ Sleep" chips** instead of two empty tiles.

## Side by side

| | Current | New, round 1 | New, round 2 |
|---|---|---|---|
| **P1** taps to the first saved log (skip tour / full tour) | 4 / 7 | 4 / 7 | 4 / 7 |
| P1 the Log after one mood tap | "10 % · 1 of 10 logged" | "Today logged · mood" + toast | "Today is logged · mood" + toast |
| P1 after mood + 2 habits | "30 % · 3 of 10" | "Today logged · mood · 2 habits" | same |
| P1 check-in top on the Log (px; tab bar ≈ 730) | 430 | 476 | **396** |
| P1 reminder copy (never logged sleep) | "…Stats can show how your sleep shapes your mood" | "…Stats can start comparing your days" | same |
| **P2** what is waiting on day 2 | nothing; "0 % · 0 of 10" | first-week card, week dots (yesterday's dot) | same |
| P2 value items in the first view | 2 | 4 | 4 |
| P2 check-in top / fully in view | 430 / yes | 613 / **no** | 533 / yes |
| P2 taps to log | 2 | 2 | 2 |
| **P3** cards days 3–7 | none, first pattern ×3, New week | first-week card ×4 (new each day), week card | same |
| P3 full-screen popups in week 1 (extra taps) | 3 (days 3, 5, 7) | 3 | **1** (day 7) |
| P3 "Keep the chain alive" | days 3 and 5 | days 3 and 5 | **never** |
| P3 the Log after a full regular log (day 7) | "40 % · 4 of 10" | "Today logged · mood · 2 habits · a line" | same |
| P3 untrue patterns on Stats, day 7 | 3 (blind spot from before install, 7-day "trend −4.5/week", 3-vs-4-day habit gap) | 1 (the habit gap, also quoted on the week card) | **0**: "7 days logged, and nothing stands out from the everyday ups and downs yet…" |
| P3 day-8 morning card | the same first-pattern card, 4th day | week card | compact week card |
| P3 day-8 check-in top | 750 | **1055** | 745 |
| **P4** during the 4-day gap | 1 a day, 21:00, same line | 1 a day, 21:00 | same |
| P4 on return (a Tuesday) | Welcome back (kind) | Welcome back + week dots: the missed Monday is a plain empty dot, nothing red | same |
| P4 check-in top / taps / the Log after | 761 / 2 / "10 %" | 807 / 2 / "Today logged" | 727 / 2 / "Today is logged" |
| **P5** first view (day 30, not logged yet) | "0 % · 0 of 10", Sleep * / Deep work * "tap to add" | "Not logged yet · one tap below", week dots, the two empty tiles | ring + "+ Sleep / + Deep work" chips, week dots |
| P5 check-in top | 612 | 658 | **578** |
| P5 Stats, first view | next-day Reading effect (true) + "trending up 0.5/week · Keep the streak" (noise) | same trend, honest words | Reading effect + the true "Saturdays are your blind spot" (3 of 4 skipped) moves up; no noise trend |
| P5 "Log my day" | 21:00 fixed | – | **21:45**, learned (this persona logs 20:00–22:59) |
| Most notifications on any day | 1 | 1 | 1 |
| Console errors across all runs | 0 | 0 | 0 |

"Value items in the first view" counts what is on screen before scrolling: streak, week line, week dots, ring,
first-pattern / first-week / week card, On this day, Welcome back.

## Round 1 → round 2: what the measurements showed, and what changed

| Round 1 showed | Round 2 change | Re-measured |
|---|---|---|
| The week card (four big tiles, a sentence, a button) pushed the check-in to **1055 px** on day 8, a screen and a half down (current version: 750) | One row of four small figures; the pattern line is the link to Stats | 745 px (as the current version) |
| The first-week card pushed the check-in out of full view on day 2 (613 px) | Sleep / Deep work with no value in 14 days are slim "+" chips; the ring's words sit beside it | 533 px, fully in view; day 1: 396 px |
| Full-screen "Momentum! Keep the chain alive." still on days 3 and 5 | Toast "🔥 3 days in a row" for 3 and 5; 7+ keep the celebration | 1 popup in week 1 instead of 3 |
| "Your mood runs 1.8 lower on Workout days" from 3 days against 4, now quoted on the week card too; persona 5's trendless month read "trending up 0.5/week" | A trend or habit gap must be ≥ 2 standard errors | Day 7: no pattern, and the empty card says why; day 30: the noise trend is gone, the true next-day effect stays |
| With no pattern after a week, the Stats card said "Log about a week of days…" to someone who had | Says "7 days logged, and nothing stands out from the everyday ups and downs yet…" | ✓ |

Checked in all 8 UI styles, light and dark (`ret-new-styles-light.png`, `ret-new-styles-dark.png`): the dots,
chips and week card read in each.

## Not shown by these runs

- Real people. The personas are scripted; "value items" and pixel positions stand in for "is there a reason to
  open the app, and is the check-in where the thumb is".
- Real Android notification timing (the fake shell records what is scheduled, not what the phone delivers).
- The day-8 check-in is still under the tab bar on week-card mornings when On this day is also shown (745 px),
  as in the current version (750). Making it reachable means reordering the Log's sections, which are the
  user's own order (Customize ▸ Log screen sections), so it was left alone.

## How to measure it with real people (proposal, not built)

Daylog has no analytics and must keep it that way, so every number below either stays on the phone or is
something Play already reports.

1. **A local "days opened" counter, readable only on the phone.** `dp.opens` = `{ first, days: { 'YYYY-MM-DD':
   [opens, logged 0/1, version 'cur'|'new'] } }`, last 120 days, never synced, never in a backup, never sent.
   Settings ▸ Labs shows one line under the switch: "This phone: opened on 23 of the last 30 days, logged 21;
   since the new version: 12 of 14". Kishore reads it on his own phones; testers can screenshot it if they want
   to. It gives D1 / D7 / D30 for a phone and the same numbers before and after the switch.
2. **Play's own numbers, weekly.** `node daylog-native-backup/play.mjs countries` every Monday into a dated line
   in the wiki. Watch active devices ÷ user installs (baseline 129 ÷ 303 ≈ 43 % for 5 Aug – 3 Dec 2026; India
   80 ÷ 161 ≈ 50 %). D1/D7/D30 are not in the bulk reports: read them in Play Console ▸ Statistics (screenshot).
   While the switch is only in Settings, Play's numbers cannot move (almost nobody will find it). They become the
   test once the new version is the default **for new installs only** (installs whose `firstSeen` is after the
   release): then compare four weeks of new-install cohorts before and after.
3. **Ask a few people.** 3–5 testers (friends, family, the Reddit commenters who offered) switch it on for two
   weeks. At the end one question, through the existing day-5 mail mechanism (nothing is sent unless they tap
   Send): "Did the new version make Daylog more worth opening? What did you look at most?"
4. **Optional later: a local coin flip.** On a fresh install, half get the new version (`dp.labsNew` set by a
   random draw at first open), and the day-5 mail subject says which half ("…(v290, new)"), so answers can be
   split by version without any tracking. Only if (2) is too noisy.

What not to do: no remote analytics SDK, no per-user IDs, no server counters, no "you've been away" pings to
collect data.
