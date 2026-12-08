# Retention baseline: the current Daylog (v289) walked as five people

2026-12-08. Phase 1 of the "new version" work (Kishore: "first run the current version to see how it is for real
humans"). The goal is retention by value: people come back because Daylog helps them, never because it pulls.
The side-by-side with the new version is in [compare.md](compare.md).

## How it was measured

- The real app (commit `d0a60e9`, v289) on a local static server, driven in headless Chrome
  (chrome-headless-shell 152, puppeteer-core) at **360 × 800**, device scale 2. Every tap is a real click at the
  element's centre and is counted (closing a popup counts too).
- One fresh browser profile per persona. Each "app open" is a new page at a simulated time: a `Date` shim shifts
  the clock, starting **Tue 9 Mar 2027 = day 0** (a Tuesday, so no week card on day 1).
- A fake Play shell (Capacitor `LocalNotifications`) records what the app would schedule; notification
  permission is granted. The service worker is bypassed, so every open runs the current code.
- "In view" = inside the first 800 px above the tab bar (the tab bar starts at about 730 px).
- Driver: `persona.mjs` in the session scratchpad (`/private/tmp/claude-501/s/855826598686/scratchpad/retention/`);
  raw numbers in `results-base.json` there. Screenshots: `…/scratchpad/shots/ret-base-*.png`. The scratchpad is
  temporary: copies of the screenshots are in `~/Documents/p/daylog/docs/retention/shots/`, and the driver,
  `summarize.mjs` and every results file in `~/Documents/p/daylog/docs/retention/driver/` (it imports
  puppeteer-core by a scratchpad path; point that line at any puppeteer-core install).
- What a regular logs each day: one mood square, 0–3 habit ticks, sometimes a line of journal.

## Play numbers (the real people)

5 Aug → 3 Dec 2026 (bulk installs reports, `node daylog-native-backup/play.mjs countries`): **303 user installs,
129 active devices (≈ 43 %)**; India 161 installs / 80 active (≈ 50 %). D1 / D7 retention is not in the bulk
reports (Play Console ▸ Statistics only), so it is not here.

## P1: brand-new person (day 0, 20:40)

| | |
|---|---|
| Taps to the first saved log | **4** (Get started → Start logging → Skip tour → one mood square); **7** with the 4-card tour |
| Words to read on the way | welcome 123, "Make it yours" 139, tour card ≈ 30 |
| Load | 1.2 s (local server) |
| Ring after the first mood tap | **"10 % · 1 of 10 logged"**; after two habits **"30 % · 3 of 10"** |
| Permission asks | 1 (in onboarding, with a reason) |
| Notifications planned | 21:00 daily × 6 (ids 841–846), then come-back nudges at +10, +20, +30 days (762–764). One a day. |

Screens: `ret-base-p1-01-welcome.png`, `-02-make-it-yours.png`, `-03-tour1.png`, `-04-log.png`,
`-05-first-log.png`, `-06-after-habits.png`, `-07-log-full.png` (and `-t` versions with the full tour).

Friction:
1. The first log reads **10 %**. The app's own promise ("two taps and today is logged") and the ring disagree.
2. Sleep and Deep work are big hero tiles with a red **required star** and "— tap to add", on day 0.
3. Every reminder says "**4 more logged days and Stats can show how your sleep shapes your mood**" to a person
   who has never logged sleep (and in P4 never does).
4. 123 + 139 words before the first tap (acceptable; the "uninstalling erases it" line is important).

## P2: day 2 (21:00, after the reminder)

- No card, nothing about yesterday: the hero says **"0 % · 0 of 10 logged"**, Sleep * / Deep work * "tap to
  add", "This week 1 of 7 · 2 more to count it". Yesterday's log is invisible on the Log.
- 2 taps to log (mood + one habit). Ring after the mood: 10 %.
- The check-in starts at 430 px: fully in view. Screens: `ret-base-p2-01-open.png`, `-02-logged.png`.

## P3: days 3–7, then the morning of day 8

| Day | On opening | After logging |
|---|---|---|
| 3 (Thu) | nothing new | **full-screen confetti "3 day streak! Momentum! Keep the chain alive."** (1 extra tap) |
| 4 (Fri) | "🔎 Your first pattern: your best day so far was …" | |
| 5 (Sat) | the same card | **full-screen "5 day streak! Momentum! Keep the chain alive."** |
| 6 (Sun) | the same card | |
| 7 (Mon) | "🌅 New week · Last week you logged 6 of 7 days" | full-screen "7 day streak! A whole week, every single day!" |
| 8 (Tue 08:15) | **the same first-pattern card a 4th time** + On this day | |

- The ring after a full regular log (mood, two habits, a line): **"40 % · 4 of 10"**, every day.
- Stats on day 7 (`ret-base-p3-04-day7-patterns.png`), from 7 days of data:
  - "Your mood runs 1.8 lower on Workout days" (3 days against 4: inside the noise);
  - "**Mood trending down 4.5/week** · Sliding for about two weeks…" (the person is one week old);
  - "**Mondays are your blind spot** · You missed logging 4 of the last 4 Mondays — a reminder on that day could
    protect the streak." The person started on a Tuesday and logged the only Monday they had.
- Day 8 morning: the check-in starts at **750 px, under the tab bar**: not visible without scrolling.
- Reminders rotate kind copy at 21:00 (`What went well today?`, `Two taps, mood and energy…`).

## P4: lapsed four days (logged days 0–2, back on day 7 at 20:15)

- During the gap: 21:00 every day, the same line, "How was today? 2 more logged days and Stats can show how your
  sleep shapes your mood." (never logged sleep). Come-back nudges would follow at +10/+20/+30 days.
- On return: "👋 Welcome back · It has been 4 days. No need to fill them in: one line about today is a fine
  place to start again." Kind, no guilt: **this one works.**
- The check-in starts at **761 px** (under the tab bar). 2 taps to log; the ring then says 10 %.
- Screens: `ret-base-p4-01-return.png`, `-02-logged.png`.

## P5: a month in (25 of 30 days logged, day 30 = Thu 21:00)

- First view (`ret-base-p5-01-month-open.png`): **"0 % · 0 of 10 logged"**, Sleep * / Deep work * "tap to add"
  (never used in 30 days), "4-day streak", "Week counted · 5-week streak", On this day (a week ago, a month ago).
  **Nothing that 25 days of data say is on the Log.** The check-in starts at 612 px (partly in view).
- Stats (`ret-base-p5-03-month-stats.png`): "Reading today → mood +0.6 tomorrow (20 days · medium confidence)"
  (honest, useful) and "**Mood trending up 0.5/week** · Whatever you changed recently — it's working. Keep the
  streak." The persona's moods cycle with no trend; 0.5/week is well inside the noise (± 1.6/week). The
  overview above it says "Mood 5.7 ▼ 1.3" (this week against last), so the two lines read as a contradiction.

## Reasons to come back

| Exists and works | Missing or working against it |
|---|---|
| One reminder a day, kind copy, quiet after 3 come-back nudges | A normal log is never "done": 10–40 % every day, for every persona |
| Welcome back after a gap (no guilt) | The first week: nothing on days 2–3, then the same card four days running |
| On this day | Nothing on the Log about what the data says, after the first pattern |
| Streak and week streak (Kishore: streaks stay) | No view of the week's days (only counts) |
| Stats ▸ patterns, next-day effects with confidence | Patterns that are not true for new users (blind spot, 7-day trend, noise lifts) |
| New week card on Mondays | Full-screen "Keep the chain alive" on days 3 and 5 (loss framing, covers the Log) |
| | Reminder fixed at 21:00 whatever time the person logs; a sleep promise to people who don't log sleep |
| | Empty "required" Sleep / Deep work tiles every day for people who never use them |
| | On card days the check-in is pushed under the tab bar (750 / 761 px) |

## Top five findings (what the new version should change)

1. **The ring tells regulars they are behind, every day.** A complete normal log reads 10–40 %; the 100 % state
   needs sleep, deep work, tasks planned and done, every habit and a line.
2. **Untrue patterns for new users**: the blind spot counts days before install, a 7-day "trend", same-day habit
   gaps from 3 days against 4, plus "protect / keep the streak" copy.
3. **The first week has no rhythm**: nothing on days 2–3, then one card repeated four days, and two
   full-screen "Keep the chain alive" popups.
4. **The value stays on Stats**: a month in, the Log's first view is 0 %, two empty required tiles and counts.
   Yesterday and this week are invisible on the Log.
5. **The reminder ignores the person**: fixed 21:00, the same line through a gap, and a promise about sleep to
   someone who never logs it.
