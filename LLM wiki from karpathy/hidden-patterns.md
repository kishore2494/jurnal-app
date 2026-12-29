# Hidden patterns, "Your week, told" and "Your days as rings"

Three screens behind one switch: Settings ▸ Labs ▸ **Hidden patterns (testing)** (`dp.hidden.on`). With it on, three doors stand at the top of Stats (Overview and Lens). Built 30 December 2026 for v326. Everything runs on the device; nothing is sent.

## What your days know (hidden patterns)
Files: `hidden-engine.js` (pure maths, global `Hidden`), `hidden-worker.js` (runs it off the page), `hidden.js` (table, sentences, screen, global `HP`), `stage.js` (the grains on the canvas, global `Stage`), `hidden.css`. Loaded only when opened (`hidLoad` in app.js).

**The visit:** every logged day is one grain. Hold the button: the engine asks some hundreds of questions. Then, one by one: a guess, the answer, and the same grains flow into the picture that proves it. At the end "how well do you know yourself: 3 of 6", which can be shared as a picture.

**What it can find:** the day after, the night before, two days after, five days added up (load), how uneven a week was (sway), two things that only count together (both), one habit waking another (chain, pair), a day of the week, a wave of N days, a turning point (shift).

**How it stays honest:**
- Slow drift and the day of the week are taken out before anything is asked; "the day after" also takes out how that day already was.
- Benjamini-Hochberg over all questions, Q = 0.04, and lower with under 120 days (`Q * n / 120`, at least 0.4 of it). Counted once more after doubles are merged.
- Must hold in the first half and again in the second half, and be big enough to feel.
- Waves need 90 days, turning points 240 days. A turning point must be a jump (better than a smooth curve, at least 60% of it within three weeks): before that rule, half of those told with 150 to 200 days were only slow drift.
- The texts never say why, never advise, never diagnose. People are named only when it goes well with them. Days with crisis words (`rtHard`) are never shown.

**Measured** (`node tests/hidden-eval.mjs <people> <seed> [--days=] [--gate]`, made-up people whose truth is known; new seeds, not those it was tuned on):

| Days | People with nothing there who see something | Shown findings that are true | Planted effects found |
|---|---|---|---|
| 60 | 4% | 89% | 9% |
| 120 | 7% | 96% | 33% |
| 180 | 6% | 93% | 51% |
| 240 | 3% | 95% | 65% |
| 365 | 3% | 95% | 80% |

**On real people:** LifeSnaps (71 volunteers, 64 to 244 days, CC BY 4.0, Zenodo 6826682). Found in the first part of someone's days, does it go the same way in the rest? About 8 of 10 (25 of 31 over three overlapping splits, so a rough number); any pair picked without looking, 5 of 10. The script and the download helper are in `daylog/ai-lab/hidden/` (not in this repo, nor is the data).

**Weak spots:** with 30 days it finds nearly nothing (on purpose). Uneven weeks (sway) and "only together" are often missed.

## Your week, told
Files: `tell.js` (the kinds of facts and the guard, global `Tell`), `week-facts.js` (facts of seven days, which to tell, how sentences are joined, global `Week`), `week-bank.json` (the sentences), `week.js` (screen, picture, video, global `WK`), `week.css`.

**How a text is made**
1. `Week.facts` finds what the last seven days hold against the four weeks before (28 kinds: mood, sleep, best day, a habit that came back, a line of their own, a pattern that held...).
2. `Week.pick` takes the four or five most worth telling, not all from one corner of life.
3. `Week.compose` joins sentences from the bank: tries 260 ways and keeps the one that flows best (no word twice, no two that start alike).
4. The values go in last. A sentence has places like `{mood}`, never a number, so the text cannot state a wrong one.

**The bank** was written beforehand by Claude, voice by voice, from a list that holds only kinds of facts, never anybody's data. It is app text like every other text in the app; no model is trained on it. (An open model, Gemma 4 26B, was tried first on free computers: slow, and flat lines.) Every sentence passes the guard: right direction, no number or day of its own, no cause, no advice, nothing invented, no pity.

**A sentence must not say more than the numbers do** (found by reading, now tested):
- "Before" is the average of the four weeks before, so no sentence says "last time" or "last week".
- Up and down are only the change. From 9 to 7 is no "heavy week", from 2 to 4 no "great" one: a fact carries `no`, a list of words its sentences must not have this time (`HEAVY`, `BRIGHT`, `DAILY`, `AFTER` in `week-facts.js`).
- "The most kept habit" only when no other habit has as many days; "as usual" only when there is a usual; no best day in a week whose best was under 5.
- "On foot or by bike": trips by scooter and car are left out (`o.trip`), the column `x_trip` has them all.
- A pattern that did not hold: "only 1 of 4 times" or "not once in 3 times".

**Why not a small model that writes on the phone?** Tried first. A writer engine in plain JavaScript works (SmolLM2-135M, 12 to 19 ms a word on a Mac), but it is a 137 MB download, 4 bits broke it, and small models write worse and get facts wrong. Joining sentences of a big model is better writing, 100% checked, and works offline on every phone.

**Voices:** a friend, a nature film, a live match, a poem; each has its own drawn world and font. Every value can be touched: the seven beads then show the days behind it. "Listen" uses only a voice that lives on the device (`localService`); the Android app has none (the WebView has no speech), so the button is not there.

**Where it is met:** the door on Stats, and on the first two days of a week a card on Today, "Your week is ready" (`weekTodayHTML` in `app.js`, in the `fresh` part of the Log, both designs). It needs four logged days of the last seven, and once opened or closed it is gone until the next week (`dp.hidden.wkAt`).

**Fitting the words:** `sizeText()` makes the letters smaller until the text fits its box. Whatever changes the height of the box (the caption `capt()`, turning the phone) must call it again.

**Care:** a week with crisis words is told only in the friend's voice, with only gentle facts, and that day is never quoted or pointed at. Pictures and videos leave out names of people and places, topics, patterns and own lines (`open_`).

**Tests:** `tests/week-test.mjs` (facts, guard, every sentence of the bank, hundreds of whole texts; in the `checks` workflow), `tests/hidden-flow.mjs` and `tests/week-flow.mjs` (real browser; in `computer layout`).

**To change or add sentences:** `daylog/ai-lab/writer/claude-bank/` (one text file a voice, the checker, the reader, the builder), see its README. Then `node tests/week-test.mjs`.

## Your days as rings
Files: `rings.js` (global `Rings`), `rings.css`; `ringsOpen()` in `app.js` loads them. Doors: Stats (with Hidden patterns on) and the Dial design, All days ▸ **Rings**. Test: `tests/rings-flow.mjs` (35 checks, in the "computer layout" workflow).

A tree trunk of days: each day is one ring, the oldest in the middle, the angle is the hour as on the Dial (noon at the top). Waking hours have the colour of the day's mood, sleep is dark; "What you did" shows Time blocks in their colours instead. 365 rings at a time, arrows for the years before.
- Sleep: tracked blocks, else the Log's bed and wake times; the part before midnight is drawn on the ring of the day before.
- Light and dark are drawn side by side, never one over the other: rings are thinner than a pixel and the colour below would shine through.
- The disc is drawn once (up to 2.6 s of growing); a finger only redraws the thin layer above it.
- Lines under it: the middle bedtime and the latest night, bedtime of the last 28 nights against the first 28 (told from 20 minutes on), weekends, the most settled hour. All plain counts, nothing guessed.
- Share: a picture (1080 × 1350) or an eight-second video (720 × 1280, recorded on the device) in which the rings grow day by day. Colours and dates only, no words from the diary.
- `popOpenEl()` now returns the topmost pop-up (highest z-index), not the first in the page: taps on Rings over All days were thrown away before.
