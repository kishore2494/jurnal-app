# Daylog: a private habit tracker, mood journal and life log

Habits, mood, sleep, screen time, a journal and your time, side by side on your phone. Daylog shows
which of them go together with your good days. Free, no account, no ads, works offline.

**[Get it on Google Play](https://play.google.com/store/apps/details?id=io.github.kishore2494.dailypulse&referrer=utm_source%3Dgithub%26utm_medium%3Dweb%26utm_campaign%3Dreadme)** · **[Open it in your browser](https://kishore2494.github.io/daily-pulse/)** · [What it looks like](https://kishore2494.github.io/daily-pulse/landing.html) · [iPhone](https://kishore2494.github.io/daily-pulse/iphone.html) · [Windows and Mac](https://kishore2494.github.io/daily-pulse/landing.html#computer)

<p>
<img src="site/img/s3-habits.webp" width="24%" alt="Habits with streaks and a strength score">
<img src="site/img/s4-patterns.webp" width="24%" alt="Patterns: what goes together with good days">
<img src="site/img/s5-time.webp" width="24%" alt="A day as a coloured timeline">
<img src="site/img/s10-year.webp" width="24%" alt="A year in pixels">
</p>

## What it does

- **Habits:** a daily checklist, streaks that survive a skip day, times-a-week habits, counted habits and a strength score from 0 to 100.
- **Mood and journal:** mood and energy in one tap, a journal with search and #tags, photos, voice notes. Recordings can be written down as text on the phone itself.
- **Measured by itself on Android:** screen time, and steps, sleep, workouts and heart rate from Health Connect. Each one has its own switch.
- **Patterns:** what your better days have in common, with a minimum number of days and the size of the difference. Worked out on the phone.
- **Time, focus, gym, money, meals, tasks and plans,** for those who want them. Hide what you don't use.
- **Looking back:** year in pixels, On this day, a weekly story, a month in review.

## Where your data is

On your device. There is no Daylog server, no sign-up, no analytics, no ads and no tracker.
It leaves the device only if you switch one of these on: a copy in **your own** Google Drive or Google Sheet,
or background reminders through ntfy.sh (the reminder's name and time). Health Connect readings and the routes
of your walks are never sent at all. The [privacy policy](https://kishore2494.github.io/daily-pulse/privacy.html) lists every switch.

You can take everything with you at any time: a backup file, or CSV for Excel.

How does that compare? [28 Android habit, mood and journal apps by what they declare on Google Play](https://kishore2494.github.io/daily-pulse/private-habit-trackers.html)
(the data is in [`data/habit-app-privacy.csv`](data/habit-app-privacy.csv), free to use).

## Free tools without the app

[Year in pixels](https://kishore2494.github.io/daily-pulse/year-in-pixels.html) · [My year in 12 squares](https://kishore2494.github.io/daily-pulse/year.html) · [Does screen time affect your mood? A 14-day test](https://kishore2494.github.io/daily-pulse/screen-time-and-mood.html) · [Daylio CSV viewer](https://kishore2494.github.io/daily-pulse/daylio-csv-viewer.html)

---

# For developers

Plain JavaScript, no framework and no build step. `index.html`, `styles.css` and `app.js` are the app,
`sw.js` keeps it offline, larger parts (`hidden.js`, `speech.js`, `mirror.js`, …) load when they are opened.
Data is in `localStorage` under `dp.*`; photos, recordings and downloaded files are in IndexedDB and the cache.

```bash
python3 -m http.server 8077        # then open http://127.0.0.1:8077
node tools/run-unit-tests.mjs      # the unit suite in four timezones (npm ci first)
```

- `node tools/open-source.mjs <folder>` copies the app's own files into the open source project [daylog](https://github.com/kishore2494/daylog), which also has the Android code and builds the edition for F-Droid (`--check` only compares).
- `google-apps-script/Code.gs` is the older copy to a Google Sheet; the setup is in `sheets-setup.html`.
- `node tools/play-facts.mjs` reads Google Play again and refreshes the privacy comparison (page, CSV, JSON). `--check` runs in every release.
- `node tools/ping-search.mjs` tells search engines about changed pages after a release (`--send`).

## Releasing a version

Never edit the version by hand — three files carry it and they went out of step once, leaving
offline users on a v214 shell for thirteen releases while the site looked fine.

```
bash tools/bump.sh 236     # app.js APP_VERSION + sw.js CACHE + every index.html ?v=
bash tools/deploy.sh --tag # checks, pushes both remotes, tags, waits, then PROVES it is live
```

`deploy.sh` refuses to run on a dirty tree and runs these first, so a bad release cannot reach
the remotes:

| check | what it stops |
|---|---|
| `tools/run-unit-tests.mjs` | the unit suite rotting unseen. Runs `tests/unit.js` — 439 assertions against the real `app.js` functions — headlessly in jsdom against the real `index.html`. It was browser-only and nothing ran it, so `backupBlob()` could change shape in v230 and leave six assertions failing behind a green wall. Runs the suite under four timezones, because the weekday/weekend spending pattern only appears when the seeded dates land on enough of both — the first CI run was green in IST and red in UTC for that reason. Fails if jsdom is missing, rather than reporting a pass it did not earn. |
| `tools/check-release.mjs` | the three version stamps disagreeing; a precache entry missing from disk (`cache.addAll` is atomic — one 404 kills offline mode); a script or font the page loads that `sw.js` does not precache; any third-party asset |
| `tools/check-backup-keys.mjs` | a stored key that is in neither `BACKUP_KEYS` nor `BACKUP_EXCLUDED`, and user data written with raw `localStorage.setItem` instead of `safeSet` |
| `tools/check-old.mjs` | Every script can be read by Chrome 66, or an old Android phone shows an empty screen; `old.css` and `old-gap.css` (made by `old-css.mjs`) are up to date |
| `tools/check-import.mjs` | a backup-restore that accepts a file which is not a Daylog backup. Runs `validateBackup()` from `app.js` for real against nine payloads — an array, `{}`, another app's JSON — because the dangerous case is not a crash but a file with none of our keys writing nothing while the app says "Backup restored". |
| `tools/check-export.mjs` | the hand-rolled CSV escaper in `exportCSV()` breaking. Runs it for real on nine cases plus four properties — a journal entry containing a comma, a quote or a newline must not shift columns. It also *reports* (without failing) that free-text columns export unprefixed, so a line starting `= + - @` is read as a formula by Excel/Sheets. |
| `tools/gen-sitemap.mjs` | the sitemap drifting from the pages on disk. It was hand-maintained and had lost 13 pages, including a closed island — the eight `daily-pulse-vs-*` comparison pages plus `use-cases.html` — that no listed page linked to. Now generated from the directory, without the pages that only redirect; `--check` runs in deploy and CI and compares URL sets, not bytes, so a touched file does not fail a release. |
| `tools/check-links.mjs` | a website page linking somewhere that does not exist, or a page nobody links to. It also checks the 128 redirect pages (old `<feature>-for-<audience>.html` addresses): each must go in one step to a real page, and no page of ours may link to one. It resolves this site's ABSOLUTE urls to local files — the comparison pages link to the hub that way, and a checker that treats them as external calls the hub an orphan and the links unverifiable, which is wrong twice. Orphans are allowed only by name, with a reason. |
| `tools/check-overlap.mjs` | manual time entry silently double-counting. Runs `overlappingBlocks()` from `app.js` over eleven cases. The boundary is the point: blocks that merely *touch* (09:00–10:00 then 10:00–11:00) are a normal day and must not be flagged, or the warning fires constantly and gets ignored. |
| `tools/check-money.mjs` | a typed amount turning into the wrong money. Runs `parseAmt()` from `app.js` over 25 cases — `1.5k`, `2.5L`, `1,00,000`, `₹250`, refusals — and asserts everything comes back as whole paise, never a float. Two quirks (`1.005` truncates, `1e3` becomes ₹13) are pinned deliberately so changing them is a decision. |
| `tools/check-sync.mjs` | a misconfigured sync endpoint corrupting the store. `remote.entries = "oops"` used to write 13 junk day-keys into the journal; `remote.tasks = "garbage"` was adopted wholesale, so `DB.tasks()` returned a string and the next `.filter()` threw. Runs `remoteSectionOk()` over 13 payloads, and asserts it is actually CALLED — matched as a call, not as the declaration. |
| `tools/check-sync-fuzz.mjs` | a sync merge that loses, resurrects or ping-pongs data between phones. Runs `tests/sync-fuzz.js` in jsdom: two or three phones (swapped `dp.*` localStorage), a fake Sheet that keeps the last push, a fake clock with per-phone skew, and seeded random edits through the real save paths (mood, journal, habits, tasks, notes, time blocks and timers, gym ticks) interleaved with pulls, late pull replies, stale pulls, offline spells and pushes delivered out of order. Afterwards every phone must push the identical state, keep each latest write (by stamp), keep every delete, hold no duplicate id, keep derived lines (time summary, gym count) true to the merged data, and stop pushing. Violations the app is known to have are listed in `KNOWN` and reported without failing (`STRICT=1` fails them). A failing seed is shrunk to its fewest operations and printed with the line that replays it. Default 50 seeds (about 10 s); `SEEDS=500` for a long run. Proved by ten deliberate merge bugs, nine caught within 40 seeds (the tenth, the list half of "the Sheet is behind", is redundant with the `touched` check in every interleaving it generates). |
| `tools/check-media-fuzz.mjs` | a photo, video or recording that the Google Drive sync loses, brings back after a delete, or uploads twice. Runs the core of `drive-media.js` with pretend devices that crash, lose replies and get replaced. `SEEDS=2000 node tools/check-media-fuzz.mjs` for a long run |
| `tools/check-sheet-script.mjs` | the Google Sheet script (`google-apps-script/Code.gs`) changing what it stores. Sheets reads a value starting with `=` `+` or `-` as a formula and drops a leading `'`, so a `_State` piece cut at a dash (every date has one) came back changed and broke every pull after it, and a journal written as "- ran 5k" showed as #ERROR! in the Log tab. Runs the script for real against a stand-in sheet with those rules (proved to reproduce the damage first), and holds the copy in `sheets-setup.html` to the file. |
| `tools/speech-engine.mjs --check` | shipping a speech engine that is not the one `speech.js` names (bytes and SHA-256). Without `--check` it puts a newly built engine into the app; `.github/workflows/speech-engine.yml` builds it from pinned source |
| `tools/check-readme.mjs` | this table drifting from `tools/`: a release tool nobody documents, or a documented one that no longer exists. The tool list is derived from the directory, so a new guard is covered the day it is written. |

Afterwards `tools/verify-live.sh` confirms `app.js`, `sw.js` and `index.html` all serve the same
version. Run it any time:

```
bash tools/verify-live.sh        # checks the version in app.js
bash tools/verify-live.sh v234   # or a specific one
```

## Licence

Copyright (C) 2026-2027 kishore2494. The code in this repository is free software under the [GNU General Public License, version 3](LICENSE), from version 338 on.
Parts made by others keep their own licences: [CREDITS.md](CREDITS.md) and [site/focus/CREDITS.md](site/focus/CREDITS.md). Not under that licence: the name Daylog and its logo, and the pictures in `store/`.
