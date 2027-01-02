## 2027-01-03 — LIVE: v342, travel that records itself (AG-831, AG-838); camera repair in build 139 (AG-837)

- v342 (`4f31fc1`): the web part of "Record my travel by itself" (auto-time.md) and the privacy page's point "Location in the background". The switch stays hidden until the Android app can do it (build 140).
  Also: mood squares have their colour on a WebView before Chrome 111. All five check groups green; the 11 main files on the site are the same as in the commit.
- **Kishore: "Camera" for a meal photo opened the photo picker.** True for everybody on build 137 (version 97): a line missing in `file_paths.xml` (gotchas.md, "Android build"). Seen on the realme with a
  second app: before, camera opens the picker; with the repair, the camera. Nothing to do in the web part.
- Build numbers: 138 was never uploaded. **139 = 137 + the camera repair** (version 99). **140 = 139 + travel** (version 100). The open edition has the same repair in its source; its version 341 still has the fault.
- Kishore, about travel: "you don't need to do it in the internal testing, do it in the production itself".

## 2027-01-03 — Release 341 of the open edition, answer to the F-Droid tester (AG-827, AG-829)

- **Published:** GitHub release `v341` of `kishore2494/daylog` (signed file SHA-256 `fca84041…d245`), first as pre-release, made "latest" after the real file passed. The recipe in F-Droid merge request 65428 points to 341, and the reply Kishore had read was posted there. F-Droid's own build of 341 is the same as ours, byte for byte (workflow "F-Droid": lint, build, ours, same).
- **New workflow "Released file"** (`released.yml`, `tests/released.py` in the open repo; inputs old, new, sha256): takes the two signed files from the Releases page, installs the old one, finishes the welcome with a mood, installs the new one over it. Green on Android 9, 11 and 14. Run it after every release, before marking it "latest".
- It found one more fault of 339 that 341 had repaired already: on Android 11 as sold (WebView 83) the welcome lay behind the Log, where nobody could tap it. People who have any day logged never see the welcome again (`needsOnboarding` looks at the data too).
- The live site was also opened on a real phone (realme, Chrome 159): v341, no errors, second load from the offline store, `old.js` not asked for.
- Known and left: on a WebView before Chrome 111 there is no `color-mix()`, so tints are missing (the mood squares have no colour). Everything works.
- The Android emulator on inbook has no graphics card: Daylog answered after 14 s there and Android closed it ("not responding", 90 % kernel time). Not a fault of the app. Use the emulators on GitHub.

## 2027-01-02 — LIVE: v341, old Android phones (AG-827, AG-829)
- F-Droid tester (Android 9, WebView 66 as sold): header, then an empty screen, in version 339. Reproduced on an Android 9 emulator with the released file; cause and rules: gotchas.md,
  "Old phones".
- v341 there: welcome page, all screens, entries kept, the small language model downloads; voice to text and the photo reader are not offered (WebView too old for them).
  Android 7 (WebView 52) gets "This phone needs one update first".
- Current phones: no extra file loaded; 32 screens in three looks compared with v340: same content, same pixels (gym and ask flicker in v340 alone too); update v340 to v341 five times with data.

## 2027-01-02 — LIVE: v340, Write it in (AG-818, AG-825)
- Spoken Tamil in Tamil letters, in English letters (Tanglish) or in English; Kishore: "niceee yess deplyoee" (v340 and the translation file). Details and numbers:
  speech-to-text.md, "Write it in". Other Indian languages get English letters too, English only for Tamil.
- daylog-models `9e860cb`: `english.json` and 28 MB in `english/`, built by its pages.yml with our `tools/english-packs.mjs`; `ENGLISH_OFF: 'yes'` there pauses it.
- On the live address, in Chromium on inbook: a made-up recording to Tanglish, to English (14 s with the download) and back to the same Tamil; nothing asked of another site.
- English missed its bar (46 of 60, goal 48; 6 turned around, goal 3) and says "testing". Not seen on a real phone yet.
- Update v339 to v340 replayed five times: fine, nothing lost. On a busy laptop (97 %) the new version takes 6 to 7 s to arrive, as it did before; the replay now looks for 15 s, not 7.
- week-flow failed once because the suggestion pop-up came up at the moment of a tap: the test now switches it off like the others.

## 2027-01-01 — Released: Daylog 339 as an app file on GitHub (AG-804)

- https://github.com/kishore2494/daylog/releases/tag/v339 : `Daylog-339.apk`, 10.3 MB, the open edition, signed with its own key. SHA-256 `e51097a4…a245db47`.
- Before it went out: F-Droid's container and a plain machine gave the same file; installed on the Android 14 emulator; welcome, a mood, closed, opened again without a network: the day was there. Over a copy signed with another key Android refuses it, as it should.
- The recipe now has `Binaries` and `AllowedAPKSigningKeys`, so F-Droid would hand out our file with our signature.

## 2027-01-01 — Play build 137 is live; F-Droid request sent
- Google approved 137 (version 97) the same day; the public store page shows it. What's-new items about Android (alarms, app lock, backup) may go into the next web version.
- F-Droid: merge request https://gitlab.com/fdroid/fdroiddata/-/merge_requests/65428 (recipe for v339). GitLab does not run their CI for our account without an identity check; by F-Droid's own rule nothing was given and a note asks them to start it.

## 2027-01-01 — LIVE: v339, Compass (AG-801)

- Kishore: "yes deploy v339 and publish the release". Web v339 live since 13:37 (commit `df5016f`, tag `web-v339`).
- Checked on the live address: every main screen, Compass from the menu to the card and after a restart, the three AI downloads, calories, the short Log (20 of 20), and the update from v338 to v339 with a diary in it, five times: all green. Not yet seen on a real phone.
- **The public copy is made with `tools/open-source.mjs`, never by hand.** A copy by hand put the feedback mail address into one commit there (`ea094ef`); the next commit took it out, and the build there now stops if it comes back.

## 2027-01-01 — Built: v339, Compass (AG-798)

- Kishore asked about Telos and for questions that open people's minds. Read: Telos, LifeOS, NetworkChuck's prompt, Fabric. Built: Menu ▸ Compass, ten questions, the climbing line, twelve more questions, a text to copy. Everything, with the research: [compass.md](compass.md).
- F-Droid: with the first tag their search for updates took the Play edition's number (137) instead of ours (3380) and would never have found a new version. The recipe now names the line (`UpdateCheckData`).

## 2027-01-01 — LIVE: v338 (open source, safe imports), Play build 137 in review (AG-793)

- Kishore: "yes deploy v338, upload build 137 and create the signing key". Web v338 live since 12:45 (commit `f512bc5`, tag `web-v338`; the public repository has the same state as tag `v338`).
- Checked on the live address: every main screen, the three AI downloads, calories, the short Log, and the update from v337 to v338 with a diary in it, five times: all green. 20 changed pages sent to IndexNow (taken).
- Play build 137 (version 97) uploaded to production for everybody, 12:49. Google reviews it. "What's new" items about Android only once it is live.
- The F-Droid and GitHub edition has its own signing key now (not the Play upload key; its file is never in a repository). Certificate SHA-256 `441835b01b8af654fc6c65380c2322deb632d4eac898a64a36a9d857a16aa6a6`.

## 2027-01-01 — Built: v338, open source under GPL-3.0, and data from outside made harmless (AG-785)

- Kishore: "yes release it under GPL-3.0 and prepare the F-Droid version". Everything about the public repository and the two editions: [open-source.md](open-source.md).
- **An outside read of the whole code found a hole that is in the live app until v338 is deployed:** a prepared backup file could bring in a Google Sheet address, which the app loads as a script. A second attack
  (every text, number and key of a backup replaced by a mark) put its own HTML on a screen through 47 kinds of fields. Now the link is asked about, `tameIn` cleans ids, keys, colours, numbers and dates, and the page
  runs script files only. The attack is a test: `tests/poison-flow.mjs`. Rules: [gotchas.md](gotchas.md) ▸ Data from outside.
- **A second outside read** (damaged data, full storage, links, files) led to: a damaged store is put aside and its readable days come back, words that did not fit on a full phone stay in the Log, `?go=` and `?alarm=` take only our own names,
  and Excel's plain CSV from Windows reads right. Left for later (NEXT list): the Sheet pull by `fetch` instead of a script.
- **A third and a fourth outside read** (the new code; the Android code). The third: one stray quote in a damaged diary cost all later days, and a diary over 2.6 MB had no room for its copy. The fourth: an alarm left with Home
  rang on with no way to stop it, a restart at night lost the morning's alarm, reminders ended after 7 days away. All fixed, with tests ([gotchas.md](gotchas.md) ▸ A damaged store; Reminders and alarms). The numbers of the app
  (streaks, averages, sleep over midnight and summer time) were counted again by other code on 60 made-up histories: no difference.
- **A fifth outside read** (the fixes of the third and fourth, then keyboard, screen readers and large text). My own fixes had eight mistakes (a locked small list read as empty, a restore while one waits, a whole day lost to half a word and so on), all
  corrected. New: one wrong character costs at most one day of a diary; the focus stays on its button after a redraw; the welcome keeps keyboard and screen reader inside it; the year in pixels and the bar charts say their numbers;
  activity names take two lines instead of "Get…" ([gotchas.md](gotchas.md) ▸ Pop-ups and the focus). Left for Kishore because they change the look: white on the blue buttons is 3.1:1 (4.5:1 is the rule), and the edges of text fields in light mode are faint.
- **A sixth outside read** (the public repository, as a stranger sees it) found no secret and no diary text, but four built programs without their source inside `words.js` and `photo-eye.js`. They are written anew in Rust
  (`engine/cores` of the open repository), bit for bit the same results ([open-source.md](open-source.md) ▸ No program without its source). Comments with quotes, folder names and store notes are cleaned. The privacy page now names
  every Health Connect kind the app can read (weight, body fat, blood pressure, body temperature and floors were missing), the licences page the parts inside jsPDF.
- **A seventh outside read** (the whole of `app.js` and the other programs, New Year in three time zones, speed with 1,500 days on a slow phone; `docs/release/open/review7-report.md`). New Year and the leap day are right everywhere. Fixed: five deletes had no way back (time block,
  event, reminder, money record, paragraph: now `deletedToast`), the year in review was hidden behind the film of December for the whole first week of January, a week with only sleep logged was told as "nothing was written" (`e.sleep` is not a field, `sleepHours` is),
  Rings named a day of last year without its year, and picking only the bed time blanked hours that were typed or came from a band.
- **An eighth outside read** (every page of the website; `docs/release/open/review8-report.md`, private folder). No broken link, no wrong number about the app, no page that scrolls sideways. Fixed: pages that jumped while loading
  (year in pixels 0.58 to 0, the privacy table 0.27 to 0, the iPhone page on other devices 0.32 to 0.05), the guide from 945 KB to about 480 (pictures as WebP, loaded when reached), contrast on two pages, each comparison page says in two
  sentences who should take which app, Google Forms and Google Sheets by their names, questions for search engines are now also on the page. **The website no longer carries the five old copies of the app** (`.backups/`: one of them, opened,
  would have written into the same diary), nor test reports and work notes: `PRIVATE_TOP` in `tools/deploy.sh`. Left as they are: the star ratings (read on 31 December, they change daily) and "Your 2026" (the year just over).
- **Speed with years of days:** History 2.7 s → 0.6 s, Stats 3.0 → 1.0, Habits 1.4 → 0.4, Log 1.0 → 0.4 (Chrome slowed down six times). See [gotchas.md](gotchas.md) ▸ Reading the stores.
- **Android:** an alarm whose tone is gone beeps instead of staying silent; after a restart the PIN pad no longer covers its Dismiss button; no emoji font is asked of Google Play services any more ([gotchas.md](gotchas.md) ▸ Reminders and alarms).
- AI on this phone: a download can be stopped.
- **Android's own backup** left out everything as soon as an AI file was downloaded (over 25 MB). Fixed for Play build 137 and the F-Droid edition; the privacy page says what Android copies.
- Stats kept the title of the screen before in the top bar. Settings ▸ Backup & restore ended with "undefined" for a moment on this branch only (`website pages` found it).
- The guide's pictures are new (the old ones were from August and said "Daily Pulse"). The Focus photos came from Unsplash and Pexels, which is not a free licence: replaced, see `site/focus/CREDITS.md`.
- The 31 form tips of the workout plan are written anew in our own words, since nobody could say any more where the old ones came from.
- **A ninth outside read** compared every sentence of the guide, the privacy page and 15 more pages with the code (`docs/release/open/review9-report.md`, private folder). About 170 statements are right; 11 were not and are corrected: names of
  screens that had moved (Awards, Log screen, Customize), the name of the alarm test button, 19 correlations instead of 13, what ntfy gets (label and time), the 3 hours of the computer program while a video plays.
- **The public repository is out** (07:05): github.com/kishore2494/daylog, with its own build (11 jobs) and F-Droid's own build there, both green; F-Droid's file is the same as ours, byte for byte.
- **Play build 137 (version 97) is built, signed and tried, not uploaded** (needs Kishore's OK; notes: `store/PASTE-13-release-notes-137.txt`; the web v338 first, because the app lock asks for the covered picture from there).
  Same permissions and parts as 136. On an Android 14 emulator: a mood, a reminder for 21:00 and a test alarm made in 136, updated to 137 with the phone's screen off and Daylog not opened: the alarm rang, Dismiss worked, mood and
  reminder were there. The same log showed 136 being closed twice because Google Play services restarted (the emoji font); 137 does not hold on to it.

## 2027-01-01 — LIVE: v337, AI on this phone, and Home behind Labs (AG-781)

- v337 live 01:47 (`web-v337`, commit `4035ef6`) on Kishore's "yes deployee". All four check groups were green on that commit first; 11 files on the live site are the same as here.
- On the live site at phone size: the usual screens, Calories, Home (switch on, one tap logs the day), and all three AI files really downloaded one after the other (35 s in all) and ready. No errors.
- **The update v336 → v337, replayed five times:** the new version after about 5 s, the screen away for 0.5 to 0.8 s, all days kept.
- A live update check that runs beside big downloads on the same line can end before the new version is in: `live-up.mjs` said "still v336" while another check fetched the AI files. The next open was v337. Run the update check alone.

## 2027-01-01 — Built: v337, AI on this phone, and a home page to try (AG-778, AG-779)

- Kishore: one page in Settings to download the three models instead of asking at the first use, and "some kind of home page".
- **Settings ▸ AI on this phone** ([features.md](features.md) ▸ AI on this phone). Asking at the first use stays as well: most people never open Settings. "Understand meaning" left Labs for this page.
- **Home page**, behind Settings ▸ Labs ▸ Home page, off ([features.md](features.md) ▸ Home). Not only buttons: a page of buttons would put one more tap before everything.
- The FAQ on `landing.html` and `llms.txt` name all three AI helpers now; before, only one.
- `tools/bump.sh` knows the two new files. New test: `tests/home-flow.mjs`. `tests/mind-flow.mjs` needs the real model (`MODEL=`): join the pieces `daylog-words-1.bin.*` of `daylog-models`.

## 2027-01-01 — LIVE: v336, the short Log for new people (AG-775)

- v336 live 00:38 (`web-v336`, commit `76599f8`) on Kishore's "yes deploy v336". All four check groups were green on that commit first.
- On the live site at phone size: a new person's Log (20 of 20), the usual screens, Calories, no errors. Someone with days from v335 keeps the long Log.
- **Compare uninstalls ÷ new installs, and installs kept 7 and 30 days, between 29 January and 12 February 2027**, with the four weeks before. The Play title test is judged on 29 January too, so do not credit one for the other.
- **The update from one version to the next, replayed** (v335 → v336, new browser profile each time): the old version shows at 0.3 s, about 5 s later the app reloads into the new one and is back
  in 0.6 to 0.8 s. A live check that asks for `APP_VERSION` in that moment gets "not defined": wait for it, it is not a fault.

## 2026-12-31 — Built: v336, the short Log for new people, meals in the CSV (AG-772, AG-773)

- **The short Log:** [features.md](features.md) ▸ The short Log. New people only; nobody who is here already sees a change. It came from the first-days report (change 4), which said to
  ship it alone once "no tour, ask later" (v323, v324) had settled.
- **CSV export:** what was eaten, the day's calories, and whether the day was full.
- **New Year checked before it came:** every screen (2,600 steps), calories, photo and "Your words" at 1 January 2027, 08:00, and running over midnight: no errors. `NOW=2027-01-01T08:00:00`
  now works for `calories-flow`, `food-flow`, `words-flow` and `smoke-flow` too.
- **`desk-flow.mjs` failed in WebKit on "click Stats" three times out of five, on the live version too.** Measured in 32 runs: on a cold GitHub machine the engine stands still for 1 to 3 s
  before the first click reaches the page; Daylog's own part is 0.1 to 0.2 s, and later clicks take 0.2 to 0.8 s. The test now waits up to 20 s. Before calling a failure chance, run the live version beside it.
- **A test that starts a minute before midnight can fail by itself:** `calories-flow` looks for "today's" meal, and today moves on. Not a bug.

## 2026-12-31 — Search engines told, GitHub page filled in, one list asked (AG-766)

- On Kishore's yes: all 31 pages of `sitemap.xml` sent with `tools/ping-search.mjs --send <pages>` (answer 202). From now on only the pages a release changed, after the deploy.
- The public daily-pulse page on GitHub has a description, a link to `landing.html` and 12 topics (it still said "Daily Pulse — production").
- Request 878 at `hemanth/awesome-pwa` is open.
- **Before writing a request to a list, check that it takes any:** `gh api repos/<owner>/<repo> -q .has_pull_requests`. awesome-quantified-self has them switched off.

## 2026-12-31 — LIVE: v335, calories day after day (AG-765)

- v335 live 21:13 (`web-v335`, commit `9bb494e`) on Kishore's "yes deploy v335 once all the checks are green". All four check groups were green on that commit first.
- On the live site at phone size: the Calories tab (day, week, average, dishes), "Eaten lately", the Stats card and the usual screens, no errors.
- **`pages (webkit)` can hang ten minutes on GitHub while it installs the browser.** Cancel the run and rerun only the failed job; nothing is wrong with the commit.
- Not in it: a calories column in the CSV export.

## 2026-12-31 — Built: v335, calories day after day (AG-761)

- Kishore, on v334: "it not only show the calories bro, it need to track it". Meals ▸ **Calories**: [features.md](features.md) ▸ Calories, day after day.
- **A day counts only when it is full** (two meals or more, all with calories, and over). Without that rule one logged tea is a day of 70 kcal and every average is wrong.

## 2026-12-31 — LIVE: v334, Photo to calories, Your words, the privacy comparison (AG-742, AG-744, AG-748)

- v334 live 20:43 (`web-v334`, commit `6ede1bc`) on Kishore's "yes publish the food file and deploy v334". It holds v333 too, which never went out alone.
- The food file went first: `daylog-models` commit `949c550`, `food.json` and 14 pieces, compared byte by byte on the page. A real photo on the live site: right dish, 20 s with the download.
- **Two false alarms on the way:** one piece "differed" because a download was cut (the release script now tries three times), and `rings-flow.mjs` timed out once on Safari's
  engine at GitHub; the same commit passed on the second run and that click works 4 of 4 times on inbook. On inbook's Safari engine another check of that test always fails
  ("the focus is back on the door"); it passes at GitHub.

## 2026-12-31 — Built: v334, Photo to calories (AG-742)

- A photo of the plate gives five guesses, a tap on the dish and the amount gives a range: [features.md](features.md) ▸ Photo to calories. Built on top of v333.
- **Plain rounding to 4 bits cost 12 points, careful rounding (GPTQ) cost nothing.** Before giving up on a small file, round better.
- **Relaxed SIMD is not always the better one:** slower on the realme, inexact on inbook. An engine has to time and check its ways on the device it runs on.
- **Needs before a deploy:** Kishore's yes for v334 and for putting `food.json` and its 14 pieces (54.7 MB) on the public daylog-models page. The pieces go first.
- **Build 136 is live on Google Play** (version 96 on the public page, seen 31 Dec 20:30). Its What's-new line is in v334.
- The Meals planner was still written down as "not deployed"; it has been live since v259. Corrected.

## 2026-12-31 — Built: v333, "Your words" and the privacy comparison (AG-744, AG-748)

- **Your words** behind Hidden patterns: how you talk, how you think, twenty questions about yourself: [your-words.md](your-words.md).
- **A chat assistant that knows Kishore is not a test.** ChatGPT left Daylog out of its five habit apps, praised it once he named it, and said itself that it knew it
  from his chats and does not bring it up for others. Test only in a temporary chat. Three searches the same day did not show Daylog either, not even by name.
- **Gemini does not know him, so it is a test:** Daylog is not in its list either. Asked by name it finds the store page and recommends it, but says "no cloud sync" and
  "Android only" (an old copy of the store page) and mixes it up with other apps of that name. Hence "Which Daylog is this?" and the facts block on the product page.
- So: a comparison page nobody else has (28 apps, facts from Google Play), a README for people instead of an old note, and pings to search engines:
  [distribution.md](distribution.md).
- **A new list in `LIST_SYNC` needs three things:** a place in the sync payload, a save that calls `pushState()`, and its line in the savers map of `tests/unit.js`.
  `mirror` had only the first line, and the unit suite and the Drive test caught it.

## 2026-12-31 — LIVE: v332; build 136 uploaded to production, in review (AG-741)

- v332 live 18:08 (`web-v332`, commit `4cf1392`) and `Daylog-136.aab` uploaded about 18:15 to production, full rollout, on Kishore's "yes deploy v332,
  upload build 136". Release notes: `store/PASTE-12-release-notes-136.txt`. The live site at phone size: 17 checks, no errors.
- Once 136 is live on Play: add the What's-new line to the web app, and close AG-702.
- **Food on the realme** (Chrome, onnxruntime-web, one thread, 4 bits): 16 seconds a photo with patch32-256, 43 with patch16-224, and that engine alone
  is a 15 MB file. Too slow and too big: it needs an engine of its own, as speech has. Next step for AG-742.

## 2026-12-31 — Built: Android build 136 and web v332, recordings are written down with Daylog closed (AG-702)

- **Play build 135 is live** for everybody (version 95, seen on the public Play page 31 Dec 16:50).
- **Build 136** (version 96) has the recognizer as native code; how it works: [speech-to-text.md](speech-to-text.md) ▸ Also with the app closed.
  v332 is the web half (`toPhone`, `byPhone` in `speech.js`). It changes nothing in a browser or in build 135, so v332 goes out first.
  The What's-new line comes when 136 is on Play.
- **Tried on the realme C11** (32-bit, 2 GB) in a second app next to the real one; the numbers are on the same page. Kishore's own first
  spoken recordings, on his phone with the live web version, work well (his words, 31 Dec).
- **Found by reading the code again:** a language changed in the middle of a long recording still gave the old language; a phone that closes
  apps quickly could use up the three tries. Both fixed, the first one with a test.
- **Photo to calories** was asked for and looked up: [features.md](features.md) ▸ Photo to calories.

## 2026-12-31 — LIVE: v331, clearer screens (AG-712)

- Deployed 16:40 (`web-v331`, commit `f2087a1`) on Kishore's "yes deploy v331". Live files are the same as the commit; the live site was opened at
  phone size with made-up days: 17 checks, no errors. Not tried yet: a real phone, a real spoken recording.
- **All checks were also run as if it were 1 January** (a temporary branch with `TZ: Pacific/Kiritimati` in the workflow files). The app was right:
  the year picture stays on last year until the new year has a mood, and a share card needs ten moods in the year. Two tests assumed the running
  year (`tests/unit.js`, `tests/share-flow.mjs`) and would have stopped every deploy on 1 to 9 January; the share test now lives on 20 June.
- **The Mac restarted at 15:54** (memory and swap full; a script of another project took 6.3 GB). `/private/tmp` was emptied. Nothing was lost, because
  every commit was pushed. Keep release scripts and worktrees out of `/private/tmp`. Heavy jobs on the Mac start through `~/bin/mac-slot`.

## 2026-12-31 — Built: v331, clearer screens (AG-712; live, see above)

- Kishore: "write down what I say and kind of these things, you need to improve the UI and UX in a lot of places". 45 screens were
  photographed at 390 px with the store sample data; these were the faults and what was done:
- **Talking had three buttons on the Log** (Speak, Recordings, Record). Now one, **Talk** (`talkHTML`, `talkGo`, `talkAsk` in app.js). It records in
  place; the first tap asks what to do with the words (`dp.talk`, on this device): written down, typed along, or only the sound.
  Under it stands how far the writing is (`Speech.dayHTML`). The words now appear in the open box at once; before, the Log had to be opened again.
- **Recordings:** the card shows what it does as a picture with one button; once ready it is one line, with languages and off behind Change.
- **Empty screens** use one helper, `emptyHTML(icon, title, line, examples, inputId)`: an example fills the box and saves nothing.
- **Settings:** one way back, at the top left (`navBackTo`; a wide window keeps the link in the page). Labs, Backup, CSV and Reminders say less;
  the ntfy setup is folded away. **Time:** arrows for the day. **Stats:** the open tab is scrolled into view. **Awards:** the rank stood on the medal.
- Tests: `tests/talk-flow.mjs` (new, Chromium's stand-in microphone), `tests/speech-flow.mjs`, `tests/unit.js`. Not tried yet: a real phone.

## 2026-12-31 — v330 LIVE: a language picked during the download is fetched

- **v330 live 13:47**, commit `53dc5c1`, tag `web-v330`, on Kishore's "yes deploy v330". Sixteen live files equal the commit.
- The case that failed on v329 (switch on, then another language while the first still downloads) was tried on the live site with Tamil: works.
- The journal box on Log grows with its text, up to 60% of the screen (`field-sizing`; an older browser keeps the fixed box).

## 2026-12-31 — v329 LIVE: recordings become text; the 22 language files are published

- **v329 live 13:20**, commit `418dcf4`, tag `web-v329`, on Kishore's "yes publish the language files and deploy v329". Sixteen live files equal the commit.
- **Language files:** on the daylog-models page, built by its own workflow (207 pieces, 785 MB, every size right; the helper files, English,
  Hindi and the word model compared by fingerprint). How to pause it: [speech-to-text.md](speech-to-text.md) ▸ Changing the language files.
- **Tried on the live site** in a phone-sized browser with public test recordings: English fetched in 20 seconds, a 5-minute m4a in the
  journal after 13 seconds, two Tamil sentences nearly word for word. No page errors, nothing sent out. In the Android app
  (build 132, realme C11): the switch shows, English arrives in under a minute, off again deletes it. Not tried there: a real spoken recording.
- **Found there:** a language picked while the first one is still downloading was not fetched until the app was opened again. Fixed in
  v330 (`gen` in `speech.js`), with a test that fails on v329. The Log's journal box was also too small for a long text.

## 2026-12-31 — v328 LIVE: repairs since v327; speech to text is in it, but hidden

- **v328 live 02:49**, commit `f4f2857`, tag `web-v328`, on Kishore's "deploy v328 once all the checks are green". Seventeen live files
  equal the commit; opened in a phone-sized browser without errors.
- Users get the repairs of 30 December (share card keeps the keyboard focus, a pending tip and a silent Play services say so).
- "Write down what I say" shows no switch yet: its language files are not on the daylog-models page. Publishing them switches
  the offer on by itself. Not done: Kishore's yes for that page, and a measurement of the real engine.

## 2026-12-31 — Built: recordings become text on the device

- Kishore's idea (AG-697): what he says in a recording should become text by itself, in the background, and feed Hidden patterns.
- Recognizer chosen: TinyASR (Apache 2.0). Everything about it: [speech-to-text.md](speech-to-text.md).
- `tests/speech-flow.mjs`: 45 of 45 in Chromium, green in Firefox and WebKit too, with a stand-in recognizer. The engine is built from source (two files, 0.9 MB; it asks the page only for the time) and is in the app. It has not been measured yet.
- Before the switch can show: a measurement with real speech, and Kishore's yes for putting the language files on the
  public daylog-models page.
- Android build 135 went into Google's review with the Health apps form (seen 31 Dec 01:56).

## 2026-12-30 — v327 LIVE: the day that fills itself in; Android build 135 built

- **v327 live 13:52**, commit `0f056b7`, tag `web-v327`, with Kishore's "architect it properly and deploy. Don't ask for me to deploy". Fifteen live files equal the commit.
- **Android build 135** (`builds/Daylog-135.aab` and `.apk`, version name 95, **not uploaded: needs Kishore's yes**): notices travel by itself, exact nights, workouts and phone stretches, and the five repairs from the December audit (a snooze was cancelled when Daylog planned its alarms; alarms become exact as soon as they are allowed; reminders keep their clock time in another time zone; screen time on clock-change days; tips paid while the app was closed). One new permission: `ACTIVITY_RECOGNITION`. Release text: `store/PASTE-10-release-notes-135.txt`.
- Built and tested on GitHub, signed on the Mac (auto-time.md ▸ Building without the Mac): 23 unit tests, 2 device tests with real Play services and Health Connect, and the shrunk release opened on an Android 14 emulator. **Not tested: a real walk or ride with a real phone.**
- The emulator showed that Play services drop a connection while they update themselves: the plugin tries three times.
- Next web version (branch `v328`, not live): the share card keeps the keyboard focus when it is drawn again, a pending tip and a silent Play services say so.


- Kishore: what Daylog collects (phone, computers, travel, sleep from bands) must show in the time tracking by itself, built "long term, universally". Design and rules: [auto-time.md](auto-time.md).
- Now: sleep, recorded trips, workouts, phone and computer time stand on the Time screen as striped blocks, only in time left empty. Never written to the log by themselves; a tap makes one the person's own.
- `segsForDay()` = own + filled in, for pages; `ownSegsForDay()` = own only, for goals, records and the calendar dot.
- Noticing travel by itself, exact nights and exact phone times need Android build 135. The web part is ready for it.
- First design sent sleep and travel to the other devices through Drive. Taken out: Daylog promises that Health Connect readings and trips never leave the phone.
- v326 went live the same day at 12:58 (commit `fb7c356`).

## 2026-12-30 — Build 135: Play wants one more answer in the Health apps form

- Kishore said yes to production. The API upload was refused: 403 "You must complete the health declaration". 134 stays live.
- Cause: `ACTIVITY_RECOGNITION` has its own box in App content > Health apps, step 2 ("6/7 permissions completed"). The 18
  Health Connect answers are complete. Answer text: `store/PASTE-11-health-activity-recognition-135.txt`.
- 135 is saved as an unpublished production draft (release 15). The box only shows with the draft's link:
  `app-content/health?releaseId=15&trackId=4697540632186847677`. Without `trackId` the form looks complete.
- `play.mjs upload --draft` now sends the live release back next to the draft, so it is never left out.
- Kishore said yes to the form too. Box filled (7/7, 19 answers in all), saved, then 135 committed to production by API
  with full rollout. Both went to Google together (Publishing overview: "Changes in review").
- `play.mjs upload` now uses the bundle Play already holds when it is the exact same file (SHA-256), because Play refuses
  the same versionCode twice. So "draft first, form, then upload again" works with one command.

## 2026-12-30 — v326 built: Hidden patterns and "Your week, told" (Labs, not live)

- Kishore: "build the weekly summary model too … find things that they didn't know … same for the UI". Built in one night, both behind one Labs switch. How it works, all numbers and weak spots: [hidden-patterns.md](hidden-patterns.md).
- The engine's first version was too kind: with 60 days a fifth of what it told was luck, and half of its turning points were only slow drift. Now 93 to 96% true from 120 days on, 89% at 60 days, checked online on every push (`hidden-eval --gate`).
- The weekly text is joined on the phone from sentences Claude wrote beforehand; a small model that writes on the phone was built and measured, and was not good enough for its size (137 MB).
- Third screen, **Your days as rings** (`rings.js`): a tree trunk of days, also from the Dial design's All days wall. All three share as a picture or a short video.
- What's new has **Try it now**: one tap switches the Labs row on and opens Hidden patterns.
- Read twice by a second pair of eyes (11 findings, all fixed): a shared picture without its sentence has no labels, no turning point is told within ten days of a hard day, a day that was never logged ends a run.
- `popOpenEl()` gives the topmost pop-up now, so a pop-up over a pop-up gets its taps.
- The four voices were read whole and repaired: 4,200 lines, none that claims more than its numbers. On a small phone the last line of some texts was cut off when the caption above the beads took two lines; the words are fitted again now, and the browser test taps every number in every voice at 320×568 and 360×640.
- Found by a browser test that failed once in Firefox: 2.5 s after the start the app always redrew Settings, and a tap at that moment was lost. It redraws only when the alarm check found something new (`recheckAlarmHealth`).
- Speed: 365 days are searched in 0.2 s and 2,500 days in 0.9 s on a Mac (in a worker). With the processor slowed 6 times: 54 frames a second for Hidden patterns, 30 for the week, 59 for the rings.

## 2026-12-29 — Data safety: "Installed apps" ticked (in review); Mac says "Move to Trash" (v325 LIVE)

- **v325 is live** since 18:25 with Kishore's "yes deploy the new version too". Commit `ac733e5`, tag `web-v325`; every online check green, nine live files equal the commit, both downloads clicked on the live page.
- His screenshot: "Daylog" Not Opened, "Apple could not verify…", with the buttons **Done** and **Move to Bin** (the name in Indian and British English; "Move to Trash" in American English). The page names both. He wants no extra steps at all: that waits for his Apple developer membership.
- **Play Data safety form:** "Installed apps" is now "collected, optional, app functionality, not shared", with Kishore's OK, because a phone can put its app list with times into the person's own Drive. Sent by API (`play.mjs data-safety <csv>`), file `store/data-safety-2026-12-29.csv`. **The API only saves the form: it then waits in Publishing overview until somebody presses "Submit 1 change for review".** The Console's own export was compared with the file first (76 answers, no difference). In review since 18:15.
- **Kishore, opening the Mac program:** "the mac ask me to delete things app when i try to open it", and he wants to install it like every other program. The program is whole (`codesign --verify` passes); macOS refuses every program from the web that Apple has not checked, and offers "Move to Trash". The only full cure is Apple's developer membership (99 USD a year; in India the enrolment is in the Apple Developer app only): then sign with a Developer ID (`SIGN=` in `desktop/mac/build.sh`) and have it notarized. There is no free way around it, and we do not tell people to switch the check off.
- Until then the page and the app say it plainly: choose **Done**, not **Move to Trash**, then System Settings, Privacy & Security, **Open Anyway**.

## 2026-12-29 — v324 LIVE (v323 inside): audit parts 2 to 23, a calmer first day

- Kishore: "yes publish both download files and deploy v324". Commit `d502835`, tag `web-v324`, live 17:39. Every online check green on that commit; nine live files equal the commit.
- The release `desktop-1.0.0` in `kishore2494/daily-pulse` is public (17:37). Clicked on the live product page at 1280 and 390 px: both files are saved, and their sha256 equals the builds in `builds/desktop-1.0.0/`.

Ajay's account read more of the code; every finding was checked in the code before it was fixed.

- **Drive photos, connecting again (high):** the first look after "Disconnect, connect" gave every photo the stamp "now", so photos deleted meanwhile on another device came back everywhere and older captions won. Now an item gets the oldest stamp (1) until this device has read the others (`env.joining`), as lists already did (`joinStamp`).
  The fuzz test got the event "CONNECTS AGAIN" and found two more: two versions with one stamp were compared by the order of their fields, so two devices could keep different ones (`key` in `drive-media.js`); and words brought in from elsewhere could look like an edit made here when another device's file arrived in between (`n` in a row, and `meta(id, m, from)` writes only onto the words that were read). Old code: 26 of 300 runs wrong; new code: 0 of 1,200.
- **Past days:** a day keeps its task text when the list has lost tasks since (`tasksKept`, the twin of `taskCountsKept`).
- **Gym:** an empty or future date is refused; "Last time" reads the history once per change (it was twice per row). **Log:** a future date typed on a computer is refused.
- **Streak:** an empty today no longer celebrates yesterday's run again.
- **Stamps:** habit ticks on Habits and My day follow the rule `Math.max(Date.now(), last + 1)`.
- **Text habits** (`"habits": "yes"` from an old Sheet pull or restore) no longer stop Stats, Habits or the import; the start cleans them.
- **CSV:** cells a spreadsheet reads as formulas go out as text (`csvCell`; `csvParse` takes the `'` off again), UTF-16 files are read (`csvDecode`), counter habits go out and come back as numbers.
- **`habit30`:** days before a habit was added are no misses. The Habits card uses the same function.
- **Reports:** "days logged" counts as Stats does; a value never logged is "–", not "–h".
- **Keyboard:** plans, plan steps and gym ticks; N or the menu key opens a habit's note.
- **My day** on 23- and 25-hour days; the month film stands still with reduced motion; the Back button after "Delete everything" in another tab (`dp.wipeAt`).
- **Delete everything** says that the copy in Google Drive stays and how to remove it.
- **Reminders** are planned again as exact when "Alarms & reminders" is allowed after they were planned.
- **Sample data** keeps out of real health days; before, "Clear sample" deleted a real day that lay under it (`seedSampleData`).
- **Times** are rounded to whole minutes before they are split (`lensHM`): Lens could show "7h60" and "23:60", the natural-night card "6:60am", and `fmtMin` an average of 119.6 minutes as "1h00m".
- A closed month card stays closed (`dp.freshSeen` is trimmed by date, not by name); Recurring thoughts shows the word "constructor".
- **Sample days** no longer make a "first pattern" or a first day (`firstInsight`, `firstSeenDate`). A month film closed while its video is made is let go of. New version: habit names escaped once, dots follow days logged by hand.
- **Focus timer:** with auto-start off every break ended with a Work block of 1 ms in the time log; the ring now follows the length the phase started with (`phaseLen`).
- **First day** (from a study of what new people meet): no tour by itself, and no question for notifications over the first screen. See features.md, Onboarding.
- **Month in review:** a habit with rest days could show "1300%": rest days were counted on days that were not logged. **Awards:** on a new phone everything earned on day 2 went into the trophy case without a word (`dp.awardsInit` was set only on the silent path). **Streak card:** sample days are in none of its numbers. **Goals:** no "average" for a run of weeks. **Emoji** are cleaned where the lists are read (`emojiClean`), so they are never markup and never "undefined".
- **Money:** an emptied sleep, mood or screen-time field counted as 0 in the spending patterns; a CSV date like 31/02 was stored as a day no screen shows (`csvDay`, also for the import of days); an account's history starts with its first record when that is before the chosen date; an import needs an account to go into; an overdrawn account shows its minus. **Projects:** a finished project is not "overdue".
- **Ask:** "last 7" nights and days go by date (a day filled in later was counted as one of them); the weekly run and the weekly review show in the answers (both read fields that do not exist); 28 days are 28.
- **New Year:** a habit is judged from the day it was added in "Your year" and Month in review (`habitDays`; done every day since 1 December read "8%"); the card of 1 January counts logged days, not every stored one; "Your 2026" opened in December is offered again in January, when it is whole (`dp.yrSeen` = "2026p" in December, "2026f" after January); "A year ago" goes by the calendar; lists that mix years show the year (`whenDate`).
- **Second look at this change** by another reader: history brought in by a CSV (or an old backup without awards) is no news of today (`awardsOld`); an "at most" counter logged as 0 survives the CSV (`zeroCounts`).
  In `drive-media.js` an item of a device that connects again now has stamp 2, not 1: 1 is the guess `audit()` makes from a file without an index entry, and it tied with the real photo and could put its old day back. Media fuzz, 400 runs each: all devices on v322 40 wrong, v322 and v324 mixed 19, all on v324 0.
  Screen time in a Daylog added from the browser: "Get Daylog for Windows / Mac" did nothing (`desk.js` `install`).
- **Dial design:** sample days are not kept days; until 04:00 yesterday can still be closed; its spoken label keeps the time blocks. **All devices:** an app called "Constructor" keeps its name.
- **Website told the truth again** (20 pages, `llms.txt`, privacy page, the Drive card): a backup file holds entries, photos and voice notes but **no videos and no long recordings** (three pages said "everything"); app time by app goes to the person's own Drive after a second yes (the privacy page said "never transmitted"); a copy in Drive stays after uninstalling; new people cannot find the Sheet field, so `sheets-setup.html` sends them to Google Drive; the programs for Windows and Mac; 60 awards in 9 families; the gym streak keeps one rest day.
- Open, for the next Play build: five points on the Android side (private `docs/audit-2026-12/NEXT.md`).

## 2026-12-29 — v323 (went live inside v324): the computer buttons download the real programs

- **Kishore, with a screenshot of the product page:** "If they click download, it needs to download it. It cannot be like this." The buttons "Install on Windows / Mac" only showed how to install from the browser's menu. **This ends the decision of 26 December** ("computers install from the browser only"). The browser way stays as a small second choice, and for Linux.
- `landing.html`: the buttons are plain links to `releases/latest/download/Daylog.exe` and `Daylog.dmg` in `kishore2494/daily-pulse`, so they work without the script too. The panel below only says what to do after the download. The same in the app: Settings, the sidebar, and Screen time in a browser on a computer (`desk.js`: `programOf`, `PROGRAM`, `GET`, `getHTML`). Inside the program nothing offers to install it.
- **Both programs are unsigned**, so Windows and macOS warn at the first start and the page says so. On a PC with Smart App Control there is no way on; the page names the browser way. What would end the warnings: a free Microsoft Store account, and Apple's membership (99 US dollars a year).
- The files are built with the Google key (`desktop/README.md`), never by GitHub. **A new release must carry both files with the same names, or the buttons break.**
- `privacy.html` has a section on the program, `llms.txt` names it.
- **Desktop test, red now and then on Windows:** Daylog does not count after 3 minutes without key or mouse, and nobody touches GitHub's machine. The test moves the mouse first.
- **Restore** (`backupClean`): numbers and times saved as text, broken habits and days that are no days are put right before they are written; what cannot be read is counted and told.
- Tests: `tests/download-flow.mjs` (Mac, Windows, Linux, phone; page and app), in CI in three engines.

## 2026-12-29 — v322 LIVE: audit part 1, bug hunt 4, every-screen test; Play title back to "Habit Tracker & Mood"

- Kishore: "yes change the title back and deploy v322", and track whether the title helps; if not, change it again.
- **Play title** is `Daylog: Habit Tracker & Mood` again (sent 13:55 by `play.mjs set-listing`; only the title differs from 28 December, the short and long text and the pictures stay). Title history, needed for any comparison: Habit Tracker & Mood until 21 Nov; Lifelog, Mood & Habits 21 Nov to 26 Dec; Habit Tracker & Mood 26 to 28 Dec; Mood & Year in Pixels 28 to 29 Dec. The `alternateName` on `landing.html` and `guide.html` still said the November title and now says this one: **change those two lines whenever the Play title changes.**
- Commit `f1c083c`, tag `web-v322`, live 14:06. Every online check green; live site opened at 360 px: all 30 screens draw, no script error.
- **Is the title better?** Script, baseline and rule are private: `~/Documents/p/daylog/docs/distribution/title-test/README.md`. First look 15 January, decision 29 January 2027. Change nothing else on the store page until then.
- **Audit part 1** (Ajay's account read app.js lines 1 to 2958): a synced day with a broken `habits` value stopped the Log from opening that day; the deep-work picker opened on "1 h 0 m" for tracked 1 h 36 m and a change of the hour dropped the 36; dates one day out after a flight with the app open; a tick option named "constructor" was always ticked.
- **Bug hunt 4** (Extra's account): Stats hung when a restored backup held time blocks with times as text; My day and the History day page ran out of the window with long names.
- New test `tests/smoke-flow.mjs`: every store full, every screen, look, Settings page and safe button, at 360 and 1366 px. In CI (`screens`).
- **Open:** restore writes a backup's numbers as they are, text included.

## 2026-12-29 — v321 LIVE: Drive for everyone, articles open again, PDF in every script, open tabs refresh

- Kishore: "yes deploy v321 once all the checks are green". Commit `f7ed4b3`, tag `web-v321`, live 00:16. Every online check green (they run the same steps as `deploy.sh --checks-only`, plus the browser flows in three engines), nine live files equal the commit, live site opened at 360 px with no script error.
- Next version: branch `v322` (audit of the whole code, part 1: four fixes with tests).

- **Google Drive** left Labs (Kishore: "there is no drive button in my settings"). `Drive.offered()` is now `on() || can()`; the switch, `labsRow()` and the word "testing" are gone from the app and from 7 web pages. Nothing of Google loads before the person opens that page. The Play app shows the row from build 134 on. `dp.labsDrive` has no use any more.
- **Articles (high, live since 9 November, v256):** `(d.blocks).map(blockRow)` gave the block's number as its placeholder, and `escapeHtml(1)` threw. So an article with two or more blocks did not draw: adding a block saved it but showed nothing. Data was never harmed. Fixed at the call, and `escapeHtml` now takes any value. **Rule: never pass a function with a second, optional parameter straight to `.map()`.** The new two-tab test found it, no user had reported it.
- **PDF report** (`pdfText`, `pdfWrap`): the PDF's own letters are Western European. Any other line is drawn on a canvas by the phone's own fonts and goes in as a small picture. Long names wrap. No font file needed.
- **Open tabs** (`TAB_KEYS`, `tabCatchUp`, `tabRedraw`, `tabBusy`): a save in one tab redraws the others in place, with scroll, focus and caret kept. It waits while something is half-typed, a pop-up is open, or a game, recording or trip runs. "Delete everything" in one tab also stops the others from writing old data back.
  - Only stores a person fills in count. A screen being drawn writes notes for itself, and two tabs would wake each other for ever.
  - Stats and History lay a card out only when it comes near the screen (`content-visibility`). A page drawn again in place was too short at first and fell to the top. In Safari's engine it stayed short for good (found by the online WebKit run). So a screen that is drawn again gets the class `whole` until the person opens another one.
- Corrected in review (Ajay's account read it a second time): half a new task named like an old one was wiped by a save in another tab, because its words were found in the stores. Now every changed field counts as unsaved, except the ones in `TAB_SAVES`. **Rule: a field goes on that list only when its `input` handler saves it.** And a PDF name of many lines starts a new page when it does not fit (`place` in `pdfText`).
- Tests: `tests/report-flow.mjs`, `tests/tabs-flow.mjs` (30 screens in both tabs; `MUTATE=1..7` breaks a rule on purpose), both in CI in three engines; unit tests for the article and the Drive row.
- Not checked: the Google sign-in inside the Play app on a real phone.

## 2026-12-28 — v320 LIVE: bug hunt 3

- Kishore: "and deploye". Commit `71ba588`, tag `web-v320`, live 21:38. All checks passed on inbook and in CI, nine live files equal the commit.

- Extra's account hunted in the parts nobody had tested by using them: import and export, undo, two tabs, letters, app lock, storage, Trips, Recordings, long and non-Latin text. Ajay's account read the fixes a second time.
- **Undo after a CSV import** (high): the import came back with the next sync. Now only what the import filled in is taken out, stamped.
- **Daylog's own CSV** (high): habits and daily fields were not exported, and moods all at 5 or lower came back doubled.
- **Two tabs in the Gym** (medium): a tick in one tab took away the other tab's ticks (`gymRebase`).
- **Search** (medium): read 5 fields of a day, now every text field; Tamil and Hindi in either spelling (NFC).
- **Letters** (low): an opened letter was sealed again when the date went back a day. **Long words** (low): ran over the × in Tasks and Plans. **History**: no half emoji at the cut.
- Corrected in review: the Undo would have deleted days that held only an intention, tasks, a workout or a habit note; an imported workout count came back after an Undo with sync on; a habit called "Water" swallowed the glasses of water.
- Tests: `tests/unit.js` (hunt3 blocks), `tests/longtext-flow.mjs` (in CI, three engines). Tried without finding a bug: Daylio and Excel files, the app lock, a timer in two tabs, made-up Trips routes, Recordings with a reload in the middle.
- **Open:** CSV cells that start with = + - @ open as formulas in Excel. (The PDF letters and the open tab: v321.)
- Not checked: a real Sheet or Drive, real phones, the storage screen's numbers against the disk.

## 2026-12-28 — v319 LIVE: gym streak with rest days, brain game scores

- Kishore said yes to both open points of bug hunt 2.
- Commit `06fc55c`, tag `web-v319`, live 20:59. All checks passed on inbook and in CI, ten live files equal the commit, the live site looked at in 360 px (light, dark) and 1366 px.
- **Gym streak** (`gymStreak`): one rest day between two workouts keeps it, two rest days in a row end it, and today stays open. The number counts workouts, not calendar days, so the label is now "N-workout streak". Same number in Stats, the PDF and the report.
- **Brain games:** a game left in the middle keeps its score (`brainKeep`, `brainLeave`), as Stop already did. This holds for another screen and for closing the app or putting it away. It counts as one game, also when you come back and finish it.
- Tests: `tests/unit.js` (brain: left in the middle; gym streak).

## 2026-12-28 — v318 LIVE

- Kishore: "deploy v318 once all the checks are green". Commit `d86d558`, tag `web-v318`. All checks passed on inbook and in CI, nine live files equal the commit, and the live site was looked at in 360 px (light, dark) and 1366 px without an error.
- It holds the accessibility pass, the speed pass and bug hunt 2 (the three entries below).
- A deploy can now wait for the checks by itself: one background command waits for "all checks passed for <commit>" and "CHECKS-EXIT 0", then runs `tools/deploy.sh --tag` in a worktree of exactly that commit. Push nothing to `origin/main` until it has finished, or its push is refused.
- Two of a kind cannot happen again: `check-release.mjs` refuses two functions with one name in one file.

## 2026-12-28 — v318 grows: bug hunt 2, three fixes (live with v318)

v318 now holds the accessibility pass, the speed pass and these, so that Kishore decides once.

- **Drive, another Google account (high):** signing in again and picking a different account wrote the whole diary into that account's Drive. Now a pass is looked at before it is kept (`passFor()` in drive.js); not the connected account → nothing is stored or synced, and the message says so. The Windows and Mac programs also renewed a wrong account's long pass silently: it is checked and forgotten. Android names the account itself.
- **Sample preview (medium):** the 14 made-up days synced to the other devices and came back after "Clear sample". `syncState` leaves them out; a preview from an older Daylog is ignored, and a real day replaces a preview.
- **My day on the computer (medium):** typing past midnight copied the whole text into the new day. Typing and taps now go to the day that is drawn (`drawn` in deskday.js).
- Tests: `tests/drive-flow.mjs account` (new part, in CI), `tests/unit.js` (hunt2), `tests/day-flow.mjs`.
- **Open for Kishore:** a device whose clock is hours fast wins over later edits elsewhere (by design); leaving a brain game in the middle drops the score, while Stop keeps it.
- Not reproduced: on the two clock-change days My day's hour labels may be one hour off.

## 2026-12-28 — Speed pass (live with v318)

- Measured at 360x800 with the CPU 6x slower and made-up data (0, 60, 1,100 days), median of 5, then a CPU profile and traces. Report: `REPORT-speed.md` in that clone (not committed).
- Fixed, each measured side by side: the top bar read before the Log is built (Log drawn about 2 s sooner on the inbook laptop, 0.35 s on the Mac); History keeps identical rows on its rebuild; Stats skips its rebuild when opened within a minute of the last build, Overview only; `DB.entry` stops parsing all days.
- Test: `tests/speed-flow.mjs` (counts only). Traps: gotchas.md ▸ Speed on a weak phone.
- For Kishore: per-row content-visibility for History and Tasks; the AudioContext made on the first tap (0.2 s at 6x); a smaller app.js (a first visit on slow 3G about 7 s sooner, no clear gain when opened from the cache).
- Changed in review: the skip first held for every tab and as long as storage was the same. With a timer running the Time tab then showed 97h instead of 98h after 45 minutes. Now Overview only, one minute, and the stored copy is dropped after it.
- Measured again on the Mac (6x slower, three years, fresh starts, median of 4): Log usable 2.55 s → 2.2 s, opening Stats 0.52 s → 0.26 s, opening History 1.1 s → 0.7 s. A reload in the same tab skips the logo screen, so it is not a start: use a new page each time.

## 2026-12-28 — v318: accessibility pass (live with v318)

- axe-core on every main screen, the pop-ups and six pages (390/1366 px, light/dark), plus keyboard and screen-reader checks by script. Report: `REPORT-a11y.md` in that clone (not committed).
- Fixed: pop-ups are named dialogs that take the focus, keep Tab inside and give it back (`popFocusSync`, next to `POP_SEL`); the toast is a polite live region; Log habit chips, choice chips and task ticks are `role=checkbox` with Space/Enter; the mood grid is one Tab stop with arrows and words in its names; Customize/Time fields named; contrast (dark `--accent-ink` #7391ff, Lens inks, picked chips, missed habits, idle Time card); text at 200% in Stats/Log tiles; `.app` is `role=main`.
- Test: `tests/a11y-flow.mjs` (fails 28 of 30 on the base, 30 of 30 after). Open for Kishore: white on the primary-button gradient is about 3:1; the month film plays its motion even with reduced motion.
- Two changes in review: the darker picked chips stand in `@supports` (an old WebView would drop the colour and leave white text on nothing), and closing a pop-up never puts the focus back into a text field the person had already left (`isTypingField`: the phone's keyboard would jump up).
- Checked: all release checks on inbook for `2ab52bc`, CI green, mind-flow, pixels-flow, and a11y-flow in Chromium and Firefox. `tests/a11y-flow.mjs` now runs in CI (website pages) in three engines, with axe-core. It waits until the cards have faded in, and when it finds something it looks again 0.6 s later: before that WebKit measured half-faded colours and reported false contrast failures.

## 2026-12-28 — v317 LIVE, new Google Play page sent

- Kishore: "yes deploy v317 and update the Google Play page". Commit `863fc81`, tag `web-v317`, checked in full on inbook and in CI, live files equal the commit, Stats tried on the live site at 360 px (light, dark) and 1366 px.
- **Play listing:** title "Daylog: Mood & Year in Pixels", new short and long text (`store/listing-proposal-2026-12-28.json`), eight new phone pictures and a banner (`store/proposal-2026-12-28/`). Read back from Play after sending; Google reviews it before people see it. Tablet pictures and icon unchanged. The way back is a copy outside the repo: `daylog/docs/distribution/listing-live-2026-12-28/`.
- This ends the store text test that ran since 26 December. Judge the new page 28 days after it shows, against 32% of visitors installing.
- The unit suite no longer runs on the Mac (2.3 GB of memory): only on inbook with one worker, or in CI.
- The gym streak and rest days: built in v319.

## 2026-12-28 — Year in pixels moves to the top of Stats (v317)

- Found while checking 1 January: the picture the store page and the first minute sell ("One square a day") was folded under More stats, and said "Log N more days" for the first ten days.
- Now it stands right under the streak on Stats ▸ Overview, from the first square, with today marked (`.yp-now`). No average and no Share button before 10 days. `ypDefault(min)`: Stats shows last year until the new year has its first mood, a share card until it has 10.
- "Your patterns" no longer tells somebody with 160 moods to "log about a week": with moods only, it says that sleep, a habit or phone time is needed next to them (`nvPatternsEmpty`, now for everybody).

## 2026-12-28 — New-year check (v317)

- Ran the app with a fake clock over 31 Dec 2026 → first week of January 2027 (UTC, Kolkata, Los Angeles, Auckland), made-up entries only. Report: `REPORT-newyear.md` in that clone (not committed).
- Fixed: Year in pixels and the 🎨 Year share card show last year at first (`ypDefault`, see above); History has a heading where an earlier year begins (`.hist-year`); Lens "Time tracked" splits a block at midnight; the Log's photo card says "this computer" in its text too on a computer (`.media-empty` in desk.js's list).
- Open for Kishore: year-in-pixels.html opens on the year last viewed, so on 1 January a 2026 page shows 2026 with no today square.
- Gotcha: Git Bash on inbook drops `TZ=…` for node; set `process.env.TZ` inside the script (the unit runner passes TZ to its children itself, so it is fine).

## 2026-12-28 — After v316: six fixes from two spare accounts (v317)

- Kishore: use Ajay's and the Extra account more. Each got one job with its own branch; the main session checked, tested and merged.
- **Weekly review (Stats):** "Most consistent" and "Needs love" judge a habit against its own plan (planned days, not 7; no rest days, unlogged days, days before it was added, or today while open). One good day does not beat six. "Worked out" counts the Gym log or the Workout habit. Polymath no longer drops on old days when a habit is added.
- **Weekly review (Log):** opens with "Last week's focus: …" (`lastWeekFocus`).
- **First minute:** a mood tapped before midnight stays on that day (`obDay`).
- **screen-time-and-mood.html:** two open tabs no longer overwrite each other.
- **Daylio import:** a file a US spreadsheet saved again (month/day) keeps its days, with the same switch as other sheets; an entry with a title and no note keeps the title.
- **CSV imports (days and money):** files with `;` or tabs between the columns are read (`csvSep`: only when the first two lines have it and the first has no comma).
- **Understand meaning, off:** with Daylog open in a second tab the kept numbers were not deleted until that tab closed. The other tab now lets go at once (`onversionchange` in `mind.js`). Test in `tests/mind-flow.mjs`.
- **Open, needs Kishore:** the gym streak ends on a rest day (the app does not know planned rest days; suggestion: one free day between sessions never breaks it). CSV downloads of the Daylio viewer write notes as they are, so a note starting with `=` or `+` is read as a formula by a spreadsheet. A Daylio file in the old "Year" layout is read by the viewer page, not by the app's import.


## 2026-12-28 — v316 LIVE, and the model page `daylog-models` is public

- Kishore: "yes deploy v316 and create the daylog-models page". Commit `1d4f67f`, tag `web-v316`, checked in full on inbook and in CI before.
- `https://kishore2494.github.io/daylog-models/` (public repo `kishore2494/daylog-models`): model `daylog-words-1`, all six pieces compared by fingerprint after upload. Made with `daylog/ai-lab/publish-models.sh`.
- Tried on the live site with made-up entries: Settings ▸ Labs ▸ Understand meaning fetched the model in 12 s, passed its own test, and put one sleep worry in English and Tamil into one group. No page errors on the new pages, old addresses redirect.
- The entries below that say "NOT deployed" for v316 are live with this. Still waiting for his yes: the new store page.

## 2026-12-28 — Night work for v316: iPhone, first minute, free tools (built, NOT deployed)

- Kishore (28 Dec, 03:10): build the distribution, look at SEO and AI answers, find what winners and losers do, and find a way for iPhones.
- **iPhone:** `iphone.html`, `addhome.js`, a guide in the app, honest texts about what an iPhone cannot do. features.md ▸ iPhone, gotchas.md ▸ iPhone web app.
- **First minute:** one tap on a mood lights today's square, and the day is logged after setup. features.md ▸ Onboarding.
- **Free tools:** Year in pixels 2027, My year in 12 squares, screen time and mood in 14 days, Daylio viewer, moving from Daylio. distribution.md ▸ SEO.
- **Sharing:** buttons on the streak pop-up and Year in pixels, a new share card, the month film ends with where to get the app.
- **Same sentence everywhere:** "One square a day. Then see what changes it: sleep, phone time, habits."
- The app's own address has plain words and links for readers without JavaScript (`<noscript>` in index.html).
- **Honest sentences:** patterns say what goes together, never what causes it. "Your mood runs 1.3 higher on Workout days" instead of
  "Workout lifts your mood", "16 min less sleep after active days" instead of "buy you", no more "can't be explained by mood causing the
  habit" (a good week explains both). App, site, store text and pictures together. distribution.md ▸ Quote insights.
- **iPhone, checked in Apple's simulator (iOS 18; on iOS 26 the arrow, the install, the first opening and the calendar sheet):** arrow on Safari's real button, install, first mood, reminder into the calendar from inside the
  icon app, day still there after reopening. Opening picture and early icon loading added.
- `privacy.html` names the optional model download (effective 28 December).
- **Small model:** round 2 won, final file chosen (small-ai-training.md). Not published.
- The strategy and the research behind it are private and not in this repo: `daylog/docs/distribution/`.

## 2026-12-28 — Website: 128 template pages became 8 real ones (branch `eight-pages`, NOT deployed)

- Why: the `<feature>-for-<audience>.html` pages were near copies of each other, which Google counts as scaled content. Eight hand-written pages take their place, the old addresses redirect. distribution.md ▸ SEO.
- Removed `tools/gen-seo-pages.mjs`, `factory-data.json`, `copy-cache.json`. `check-links.mjs` and `gen-sitemap.mjs` know redirect pages; the sitemap's dates come from git now.
- Rules looked up in app.js while writing: Health Connect sleep covers 18:00 to 14:00 and the day always changes at midnight (matters for night shifts); the weekly review's "Needs love" counts out of 7 even for a times-a-week habit; the gym streak ends on a rest day; ticking exercises does not tick a workout habit; the focus of last week's review is not shown again on Monday. Each page says so. They are also candidates for a change in the app.
- Facts about Daylio checked on its own pages; `daily-pulse-vs-daylio.html` names them.

## 2026-12-27 — Labs: Understand meaning, a small language model on the phone (built, NOT deployed)

- Kishore: use the small AI for everything it helps with, check it properly, fine-tune it, look at the brain science, and plan how a new model reaches phones.
- Built behind Settings ▸ Labs, off by default: features.md ▸ Understand meaning. Pages: small-ai-research.md, small-ai-training.md, small-ai-models.md.
- The model file is not published anywhere yet. It needs a public place (`daylog-models`) and Kishore's OK, together with the v316 deploy.

## 2026-12-27 — v315 LIVE: what was around a thought, Not me, what helped

- Kishore said ok to v315. All release checks passed on inbook, deployed from the Mac, live files equal the commit, the new page tried on the live site.
- `tests/desk-flow.mjs` failed twice in WebKit ("Stats in 3 columns"): not a bug. The third column comes 0.3–0.7 s after a resize on a busy CI machine (12 of 12 timed runs, old and new version alike); the test waited 0.5 s. It now waits for it.

## 2026-12-27 — Windows and Mac programs can sign in to Google Drive (built, nothing published)

- `desktop/mac/Daylog.swift`, `desktop/win/Daylog.cs` (class `Google`), `desktop/bridge.js` (`token`, `forget`, `signIn`), `drive.js` (`desk()`, `app()`). devices-plan.md ▸ Built. Tests: `desktop/test/google.py`, `signin.js`.

## 2026-12-27 — Recurring thoughts: around it, Fits / Not me, What helped (live in v315)

- Kishore: "yes for both": build steps 1–3 of recurring-thoughts-plan.md, and make the "Desktop app" Google sign-in ID.
- Built and tested (3,508 unit tests, looked at in light, dark and at computer size). features.md ▸ Around it, Fits / Not me, What helped.
- `Daylog desktop` client made in the Google Cloud project (drive-sync-plan.md).

## 2026-12-27 — Research: Elseself and repeating thoughts (nothing built)

- Kishore: find out what the reel's app really does, use the real phone, research the topic, see if we can do more. New page recurring-thoughts-plan.md.
- Elseself: iPhone only, 0 ratings, all AI in the cloud, patterns from 2 moments. Its films are the strong part.
- Proposal: what was around a thought + "Not me" + what helped last time, first; the small AI later, behind a Labs switch.
- The small AI on the realme on inbook: 195 ms a sentence, 1,140 ms a 60-word entry (on-device-ai-plan.md).

## 2026-12-27 — v314 LIVE: My day for computers, app time from every device, Storage labels fixed

- **Kishore:** an interface made for computers, not the phone's; and "in the settings there is a storage screen … all the text are overlapping", "make sure it doesn't happen in all the screens".
- **My day** (`deskday.js`): features.md ▸ My day. **App time of all devices** (`devices.js`): the entry below; it reaches people only with Drive on.
- **Storage fixed:** a class name shared with the style picker (gotchas.md ▸ Two features, one class name). Storage now uses `sg-…`; the greeting's `hg-row` became `hgt-row` (same clash with the habit goals sheet).
- **New sweep** `tests/overlap-flow.mjs`: finds the old bug, finds nothing in v314 (270 page views). Runs on GitHub in `desk.yml` with the desktop tests.
- **Daylog for Windows and Mac:** built and passing on GitHub's machines, not published. devices-plan.md ▸ Built.
- `tools/deploy.sh --checks-only` runs the checks on another machine; `CHECKED=<commit>` then deploys exactly that commit without repeating them (inbook cannot push workflow files, the Mac is short of memory).
- Kishore said go to the speed test for Recurring thoughts by meaning (on-device-ai-plan.md, step 1).

## 2026-12-27 — App time from every device, joined through Drive (live in v314)

- Kishore: app time on Mac and Windows too, Drive as "a kind of account" for several devices, the features funded products have, and an interface made for computers. Plan, facts and sources: `devices-plan.md`.
- **Built:** `devices.js`. Each device writes its own small file in Drive (`Daylog app time (…).json`, property `dl=apps`), at most every 10 minutes, only after a yes on that device
  (`dp.appsShare`). The others read it into `dp.devapps`. It is apart from the sync file, because minutes change all day.
- **Screen time page:** chips "All devices / This phone / Mac …", a "By device" card with 24 hours per device, one Chrome for phone and Mac, categories follow you. A browser that counts nothing itself shows the others.
- Tests: 17 unit checks and `tests/drive-flow.mjs ▸ apps` (19 checks: a phone, a Mac and a browser on one pretend Drive).

## 2026-12-27 — v313 LIVE: Install buttons for Windows and Mac on the product page

- Kishore asked for a product page with a Play Store button and buttons for Windows and Mac. Still no `.exe`/`.dmg` (his earlier decision: computers install from the browser).
- `landing.html` ▸ "On your computer": "Install on Windows" and "Install on Mac" (Linux and ChromeOS also get "Install on this computer"). On a computer the first screen shows the button for that computer too; phones do not.
- **Chrome, Edge, Brave:** one click opens the browser's own install window. **Safari, Firefox, or already installed:** the steps for that browser. Pressed on another device: "open this page on your Windows PC / Mac".
- The page now links the app's manifest, so a browser installs Daylog (`index.html`), not the product page. Proved in real Chrome 159: the event comes about 0.4 s after the page opens, with no service worker and no waiting time.
- `tools/check-release.mjs` fails when the manifest link or a button is gone, or when the steps differ from the app's own (`HOW` in `desk.js`).
- Also in v313: the Backup & restore text written after v312.
- **Not tested:** Safari's File ▸ Add to Dock started from this page.

## 2026-12-27 — v312 LIVE: the website and the app no longer say "no cloud"

- Kishore's OK. Changed only what is untrue once somebody turns Drive on ("no cloud", "nothing is ever uploaded", "never leaves your phone"): `landing.html`, `lifelog-app.html`, `photo-voice-journal.html`,
  `guide.html`, `llms.txt`, and in the app the first-run page, the share cards, the empty Money screen and the Sheet card. The website says the Drive copy is being tested and off by default.
- **Left as they are, still true:** "Everything stays on your phone, with no account" on the 128 generated pages, and "computed on your phone, never uploaded" for the patterns.
- **Play pictures, NOT sent, need his OK:** phone screenshot 8 said "No cloud", tablet picture 1 said "never leaves your phone". New ones in `store/brand/out/` (`store-8-private.png`, `tablet-1.png`;
  `tablet-2/3.png` are the live ones, because Play replaces a set as a whole).
- In the code for the next version: Backup & restore no longer says a backup file is "the only way" to move to a new phone.

## 2026-12-27 — Native 134 and the Data safety form sent to Google (production, full rollout, in review)

- Kishore: "yes and yes but push for full production". First the form (13 data types, all optional, nothing shared), then `play.mjs upload` of `Daylog-134.aab`. Both show under "Changes in review".
- **Known gap, told to Kishore:** Google's sign-in was never tried in the Android app with a real account on a real phone. It sits behind the Labs switch, off by default.
- **Play text corrected too, with his OK** (it said "no cloud, no sync, no data collected", against the form): now "works offline", "no Daylog server", an optional copy in the person's own Google Drive.
  Sent, in review with the other two. Title, icon and pictures stay. Text: `store/listing-new-2026-12-27.json`; the one before: `store/listing-live-before-2026-12-27.json`.
- **Then:** Kishore updates Daylog on his phone, saves a backup file, turns on the switch and connects.

## 2026-12-27 — v311 LIVE: Google Drive sync can be switched on (Settings ▸ Labs), web only

- **The client id is in `drive.js`.** On the web, Settings ▸ Labs has "Google Drive sync (testing)", off by default. Nothing of Google is loaded until it is on and the Drive page is opened.
  Not in What's new, because it is a test. The Play app shows nothing before build 134.
- **Tested on the real Google first, with the code of v311** and sample data in Kishore's account (all of it removed from the Drive afterwards, now in its bin): a phone with 300+ days joining second,
  disconnect and connect again, the folder thrown away by hand, "Go back to it". Nothing missing, nothing doubled, files byte for byte the same.
- **Kept copies lists one copy for each time a device connects,** newest on top. To undo everything since the first connect, pick the oldest one.
- **Next, with Kishore's word:** the Data safety form first (`store/PASTE-9-data-safety-drive.txt`), because the switch is visible in the Play app from build 134; then native 134; then he connects his phone.

## 2026-12-27 — v310 LIVE: safe joining, Kept copies, the Sheet and Safari fixes

- **Live:** everything in the two entries below. What's new is w57 (Kept copies; iPhone and Safari). Google Drive is still invisible: `CLIENT` in `drive.js` is empty.
- **Next, each with Kishore's word:** the client id in `CLIENT` (one more deploy), then native 134 on Play, then he connects his phone.
- **Deployed in two halves:** the Mac had 1.9 GB free, too little for the sync fuzzers, so `tools/deploy.sh` ran on inbook in a fresh clone. All checks passed there, then GitHub refused the
  push to prod. The push, tag and live check were then done from the Mac on the same commit. Why, and what to do next time: gotchas.md ▸ Always deploy with `tools/deploy.sh`.
- **A failed check that was no fault:** the Los Angeles unit suite crossed midnight on GitHub. `tools/run-unit-tests.mjs` now runs a zone again, once, only when it failed and the date changed
  there during the run. It also runs zones side by side where there is memory (about 2 GB each, so one at a time on the Mac): 2:24 instead of 4:20 on GitHub.

## 2026-12-27 — Safari lost photos and recordings when a caption or name was changed (fixed, live in v310)

- **An old fault in the live app, Safari and iPhone browsers only** (Android, Chrome and Firefox are fine, tested): a photo, video, voice note or recording whose caption or name was changed
  on a later visit lost its file. Found through one failed step of the Drive test in WebKit. Fixed and tested: old code 7 of 8 cases damaged, new code 0 of 80. Details, and the
  rule for new code: gotchas.md ▸ WebKit loses a stored Blob. A file that was already lost cannot be brought back, except from a backup or the photo library.
- **For What's new in the next version:** "On iPhone and in Safari, a photo or recording keeps its file when you change its caption or name".

## 2026-12-26 — Drive: tested on the real Google, and joining made safe (live in v310)

- **Real Google, two rounds with sample data:** sign-in, sync, photos, voice, an 18 MB video, edits both ways, delete, disconnect, a folder thrown away by hand. Results:
  drive-sync-plan.md ▸ The real Google.
- **Found by asking Kishore's question ("nothing on my phone will get cleared, right?"):** a phone with older data that connects second lost its lists, habits, activities and gym plan.
  Nobody was hit, Drive is invisible. Fixed: both sides are put together, and a copy from before is kept for 30 days. Details: drive-sync-plan.md ▸ Joining.
- **The same loss is in the live app for a Google Sheet link** (v309 and before): a second phone that links to a Sheet lost its own habit list, activities, tabs and gym plan, and its old
  lists. Fixed with the same rule. Phones that are already linked see no change. Goes live with the next deploy.
- **Reviewed by a second reader, who found seven faults in the first version** (used habits could be hidden, an older offline edit lost, deletes made on an older Daylog undone, and more).
  All fixed, each with a test. A second review of the fixes found eight more. Three of them are old faults in the live app (v309 and before), for Sheet users:
  a phone with little free storage could empty the Sheet or send old text as the newest; a late answer from a removed link was still merged; one bad entry in a list broke its screen.
  Fixed too (a merge is now stored whole or not at all). A third review looked only at what gets worse than v309, and found two things: a full phone could still remove the other phone's
  newest days from the Sheet, and a restore could hang when the browser's database never answers. Fixed. Details: drive-sync-plan.md ▸ Joining; the lessons are in gotchas.md.
- **New: Kept copies.** Restoring a backup said "cannot be undone", and it was true: a wrong, old file replaced everything newer. Daylog now keeps what was here before every restore (and
  before connecting Drive) for 30 days, with "Go back to it" on Settings ▸ Backup & restore. Details: features.md ▸ Kept copies.
- **The Drive fuzzer has a new rule** (`tests/sync-fuzz.js`): two phones that change the same habit list without knowing of each other keep both changes. For a Sheet the old rule stays.
- **Also fixed:** files lost right after their upload are looked for again after 11 minutes, not a day.
- **Smoother with Drive on:** every sync round drew the Log's photos and the recordings list again, even with nothing new. Now only when something came or changed (`ghosts()` in drive-media.js says so).
- **Must be deployed before the client id goes into `CLIENT`.** For What's new in that version: "Restored the wrong backup? Daylog now keeps what was here before, for 30 days".

## 2026-12-26 — Google Cloud set up for Drive sync (no app change, nothing deployed)

- **Done in Kishore's personal Google account, with his OK:** project `daylog-518915`, Drive and Sheets services on, consent page in production with only
  `drive.file`, one web client and two Android clients. Ids and settings: drive-sync-plan.md ▸ The Google Cloud project.
- **Checked:** Google opens its sign-in page for the live site and for `localhost:8791`, and refuses another address.
- **Not checked:** a real sign-in and a real sync. The id is not in `CLIENT` yet, so Drive is still invisible in the app.

## 2026-12-26 — v308 live; Google Drive sync, step 2 built: the Play app's sign-in (native 134, NOT uploaded; web side live in v309)

- **v308 deployed** on Kishore's word: videos counted on every day view, and the Drive code for files (still invisible).
- **Built:** `DriveAuthPlugin.java`. The Play app gets the Google pass from Play services: one Allow, then no more taps. Details: drive-sync-plan.md ▸ step 2.
- **`builds/Daylog-134.aab` and `.apk`**, version name 94, same permissions as 133. The upload needs Kishore's OK.
- **v309 deployed** the same evening on Kishore's word: the web side of the sign-in and the privacy page's "Signing in" part. Drive is still invisible.
- **Web side of it:** silent renewal, a refused pass replaced once, the connected account named in every request,
  words for "allow again", "account not on this phone", "Google does not know this version", and "no Play services".
- **Found only on a real Play services (inbook emulator):** a missing account answers like "cancelled", and `clearToken` can wait for ever. Both handled (gotchas.md).
- **Prepared for the day Drive goes on:** the wording to change on the site, the SEO pages and the Play listing (Kishore: private and offline stays, Drive is the
  person's own choice), `store/PASTE-9-data-safety-drive.txt`, and the two Android clients in Kishore's Google Cloud steps, with their fingerprints.
- **Checked:** 3,335 unit tests in 4 timezones, with and without Labs (8 runs, on inbook); all release checks; browser flow in Chromium 123 of 123 (26 new for the
  phone). On the emulator: Google's real account screen opens and closing it is handled; a recording made by the app's own recorder reached the
  pretend Drive byte for byte; the plugin works after code shrinking; the release APK starts with the live site.
- **Not checked:** the real Google (needs the client id), a real phone, a phone with a Google account signed in.
- **New command:** `node play.mjs certs <versionCode> <out.apk>` in `daylog-native-backup` (Play's signing certificate).

## 2026-12-26 — Google Drive sync, step 3 built: photos, videos, voice notes, recordings (NOT deployed)

- **Built:** `drive-media.js`. Each file goes to its own folder in the person's Drive under a readable name. Other devices show it: photos and voice notes
  come by themselves, videos and recordings after a tap. A delete in Daylog reaches every connected device. How it works and what is left out: drive-sync-plan.md.
- **Still invisible** until the Google client id is set. The Play app needs a native sign-in first (step 2).
- **Fixed on the way, for everyone:** the Log card and the day page counted a video as a voice note. "On this day" now also takes a day that has only a video.
- **Privacy page:** says what is sent, what never is, and that a deleted photo sits in the Drive's bin for 30 days.
- **New release check:** `tools/check-media-fuzz.mjs` (deploy.sh, CI, README). It found five real bugs while this was being built, among them a deleted photo that
  came back when a download was running. New CI job `drive.yml`: `tests/drive-flow.mjs` in three browser engines.
- **Checked:** 3,318 unit tests in each of 4 timezones, all release checks, 2,300 fuzz runs, and two devices against a pretend Google in Chromium, Firefox and WebKit
  on Linux: 40 of 40 for days and tasks, 57 of 57 for files (broken connection half way, app closed half way, files and folders deleted by hand, Google full).
- **Not checked:** the real Google, the Play app, a real phone, and recordings made by the Play app's own recorder.

## 2026-12-26 — Google Drive sync, step 1 built (NOT deployed, invisible until a client id is set); v307 live

- **v307 deployed** on Kishore's word: the computer layout is live.
- **Rule from Kishore:** every app, on any system, is only a shell; the interface comes from the live web app. Written in architecture.md ▸ "Every app is a shell".
- **Built:** `drive.js`. Connect with one tap, a Daylog folder in the person's own Drive, a Google Sheet to read, one sync file per device. On a computer a
  "Tap to sync" button in the sidebar. Privacy page has a Drive section. All details, and the clicks Kishore has to do once: drive-sync-plan.md.
- **Changed from the plan:** one file per device instead of one shared file, because Drive has no "write only if unchanged".
- **Bug found by the fuzzer and fixed for the Sheet sync too:** a removed time summary could come back on a device whose clock runs behind (gotchas.md).
- **Checked:** 3,284 unit tests in each of 4 timezones, all release checks, the sync fuzzer with the Sheet and with a pretend Drive, and a two-device run in a real
  browser against a pretend Google (40 of 40).
- **Not checked:** the real Google. That needs the client id.

## 2026-12-26 — Daylog on computers built for v307 (deployed the same day); Google Drive plan written

- **Decision (Kishore):** on Mac, Windows and Linux people install Daylog from the browser. No Play listing for computers, no Microsoft store.
- **Built:** `desk.js` + `desk.css`. The window size picks the shape: phone layout, icon rail, or full sidebar with 2-3 columns. Install button, keyboard
  keys, "this computer" wording, a section and FAQ on the landing page, What's new w55. Details in features.md ▸ Desk.
- **Checked:** 3,252 unit tests in 4 timezones (3,250 in Kiritimati), all release checks. 30 behaviour checks pass on Windows in real Chrome, real Edge and
  Firefox, and on the Mac in Chromium and Safari's engine (WebKit). Every screen at 6 window sizes in the current look, 4 in Story and in Dial: nothing wider
  than the window, no card on another. Opening a screen takes the same time as on a phone width. First-run screens, tour and Dial's sheets looked at.
- **Found and fixed on the way:** the tour card was a full-width bar that hid its own target on wide windows (now a small card beside it); the first-run page
  said "this phone" on a computer and "uninstalling erases it" in a browser, where clearing the browser's data is what does it.
- **Not checked:** a real install on each system, a real Safari, a real tablet (the Play app on a tablet gets this layout too).
- **New test:** `tests/desk-flow.mjs` + `.github/workflows/desk.yml` run the checks on Linux in three engines when the layout files change.
  First run 26 Dec: 34 of 34 in Chromium, Firefox and WebKit on Ubuntu.
- **Drive:** drive-sync-plan.md. Yes, possible with the narrow `drive.file` permission; needs a one-time Google Cloud setup by Kishore.

## 2026-12-26 — TRIBE v2 ran on Kaggle: the "reward" score does NOT work, no verdict on any design

- **It runs now:** Kaggle T4, private kernels `daylog-tribe-run` (4 clips, 278 min) and `daylog-tribe-dial-run` (new 58 s clip of the Dial Log,
  32 min). About 31 s of GPU per second of video. The old failure was a missing `--accelerator NvidiaTeslaT4`.
- **Reward score failed its own check.** The reward-photo feed (meant to be 100) gave +0.016 in the reward network, the plain text page (meant to be
  0) +0.030. Same order after removing the whole-cortex level and after dropping the first 10 s. Region alignment was checked and is right.
  So the numbers for Daylog (old light +0.005, old dark +0.005, Dial +0.023) must not be read as "more or less rewarding".
  Values also drift upward inside a clip, so clips of different length cannot be compared.
- **What did pass:** vision areas behave (feed +0.076, text −0.064). On that 0-100 scale the Log screen scores Dial 55 (90% range 41-78), current
  light 11 (−4 to 22), current dark −8 (−27 to 9). It means the picture is visually stronger, NOT that people like it or come back more. Vision was
  the control in the plan, so treat this as a side finding. One clip per design, different app versions (v29x against v306).
- **Decision aid:** judge Dial with people (Labs switch, then installs and return visits), not with TRIBE.
- **Files in `daylog/tribe/`:** `collect.sh <kernel>` fetches and scores; `score.py` now refuses a scale whose ceiling is not above its floor;
  `parts.py out/kaggle visual` scores each screen; `diag.py` the checks; `recorder/record-dial.mjs`; `kaggle/` the job sources. nilearn's atlas
  download returns a bot-check page, so the Destrieux 2009 atlas comes from TemplateFlow (`atlas/`).

## 2026-12-26 — v306 LIVE: Recurring thoughts + "Dial", a second test design; AI plan; listing test judged

- **Recurring thoughts** (Stats ▸ Lens): words and phrases that come back in the journal, the days, the mood on them. Details in
  features.md. Crisis words are never counted; the card offers Lift instead.
- **Dial** (Settings ▸ Labs ▸ "Try the Dial design (testing)", off by default): the Log rebuilt as a 24-hour dial with
  habit beads, a mood face, past days as coins, sheets, a quick-add button and its own look on every screen. Own files, loaded
  only when on. Design, hooks and the stale-sheet trap are in features.md ▸ Dial.
- **Checked:** 3,237 unit tests in 4 timezones (27 new for Dial, 20 for thoughts), the suite again with the story look on, all release
  checks. Browser at 320, 360, 390 and 1280 px in light, dark and black. On Android 14 (inbook emulator, WebView 113) inside a
  debug APK pointed at the local code: 16 steps with real touch events plus the hardware Back button, all passed. Frame times on a 4x
  slowed desktop CPU: the Dial Log draws in 23 ms, same as the current Log. **Not tested on a physical phone:** the connected
  OnePlus was locked.
- **On-device AI:** plan only, on-device-ai-plan.md. First step would be a speed test of a 23 MB embedding model.
- **Listing test (text changed 21 Nov) judged:** visitors +21%, installs from the listing −18%, conversion 47% → 32%. By Kishore's rule it
  fails. Kishore approved the rollback: the title, short and full text from before 21 Nov were put back 26 Dec with
  `play.mjs set-listing` (Google reviews it before the store shows it; icon and screenshots stay). Numbers in store/metrics-log.md. New option: `play.mjs metrics --split YYYY-MM-DD`.

## 2026-12-19 — v305: Brain gym (3 original quick games) + build 133 approved

- Kishore asked for "brain games like Matiks". Built an ORIGINAL Brain gym (no Matiks names, art or layout):
  ☰ Menu ▸ Brain gym (`#s-brain`, `renderBrain`, `brainDrawerHTML`). Games: Speed maths (60 s, sums get harder:
  level = floor(score/5); + − at levels 0–1, × from 2, ÷ from 4; answers whole and ≥ 0; auto-checks when the
  typed length matches), Number memory (digits shown 700+450·n ms, one more digit per round, 2 lives), Colour clash
  (45 s, does the word match its ink colour, ~50 % matches).
- Storage `dp.brain` = `{day:{math,recall,clash,n}}` (day max, 800 days kept, in the backup list). Streak = days in a
  row with any game. Stop keeps a score above 0. Scores feed Stats ▸ Lens as extra metrics x_bmath / x_brecall /
  x_bclash, so they show up in "Everything you track" and the chance cards. Discover pop-up has a `brain` entry.
- 6 unit tests (sum correctness/levels/difficulty, digits, clash ratio, streak+best). Play-tested at 390×844.
- Build 133 (Trips still-zone fix + 5 Health Connect types) APPROVED, published 16 Dec 2026.

## 2026-12-15 — Build 133 REJECTED (Health Connect declaration) → texts rewritten, resubmitted

- Policy status: "Health Connect by Android Permissions policy: Insufficient Information to Verify Health Connect
  Usage". The declarations for 13 types "do not clearly explain their specific purpose, the corresponding in-app
  feature, and the direct benefit to the user": ActiveCaloriesBurned, BloodPressure, BodyFat, BodyTemperature,
  Distance, FloorsClimbed, HRV, OxygenSaturation, RespiratoryRate, RestingHeartRate, Vo2Max, Weight, SkinTemperature.
  Previous version stays on Google Play.
- Lesson: the approved texts (steps, sleep, heart rate) were 340–500 chars with concrete examples; the rejected ones
  were ~220-char "Daylog shows X on the day's page" lines. Each text must say Purpose / Feature (exact screen:
  Stats > Health 'Band data' / 'Recovery' / 'What your data shows', the day page, Stats > Lens) / an example /
  Benefit / privacy. Field limit is 10,000 chars.
- New texts (14, incl. heart rate for the RHR estimate) in store/PASTE-8-health-declarations-133.json, filled in
  App content > Health apps step 2 over CDP (Chrome profile ~/.config/daylog/play-chrome, port 9334), saved, then
  Publishing overview > Send 2 changes for review (Production 133 + Health apps declaration).
- Console ids: developer 5724262917689037597, app 4972103113300713052 (policy-center, app-content/health, publishing).

## 2026-12-13 — Lens treemaps + screen-time units fix (v304 LIVE); native 133 BUILT

- Lens: "Where your time goes" (time tracker, actTotalsMs over 30 days, activity colours) and "Where your screen
  time goes" (dp.apps a[pkg][0] seconds, stName labels, top 11 + Everything else) as treemaps (lensTreeLayout:
  split where sums are nearest half, cut along the long side).
- BUG fixed: lensDays read dp.apps t as minutes; it is SECONDS (stDayTotalMin divides by 60). Screen time in
  Lens was 60× too high in v301–v303. Falls back to health screenMin.
- Native 133 (versionName 93, tag native-133, builds/Daylog-133.aab): TripService.accept() standing-still rule
  (same as app.js) so the notification distance no longer counts indoor GPS wander. NOT uploaded: 132 is in
  review. UPLOADED to production 2026-12-13 at Kishore's "deploy the latest build" (replaces 132 in review).

## 2026-12-13 — Lens shows every number; "Have you tried…" pop-up (v303 LIVE)

- Lens: lensExtraDefs + lensExtStores + lensAddExtra add every other daily number: Log tasksDone, journal
  words, every Deep-log scale; band exercise min, calories, active kcal, deep/REM/awake sleep, HRV, SpO₂,
  breathing, skin/body temp, VO₂ max, weight, body fat, BP, floors; phone unlocks, first/last use; time tracked
  (dp.timelog), focus sessions (dp.pomohist), tasks ticked (doneDate), gym exercises done, trip distance,
  money spent (fintx dir out). New card "Everything you track" (2-col mini cards: 30-day average, ▲▼ vs the
  30 before, coloured by better/worse, 30-day bars). Chance of a good day now ranks all numbers (not nd ones).
- "Have you tried…" (Kishore: people use only Log/Time/Tasks/Plans, tell them about Projects etc.): show()
  records dp.scrSeen[name]=day; discMaybe (6 s after start, waits out splash/pop-ups) shows a bottom sheet
  (.disc-pop, aria-modal, in POP_SEL) for one screen from DISC_LIST: only after 5 logged days, ≤1 per 4 days,
  never a screen opened in 21 days, each ≤1 per 30 days, "Stop these tips" = dp.disc.off. Lens is suggested
  only to people who never open Stats. Keys scrSeen/disc are BACKUP_EXCLUDED.

## 2026-12-13 — sw.js install fetched stale files (fix v302)

- Kishore could not see Lens after v301 went live. Cause: sw.js install used plain addAll, which can take the
  WebView's HTTP-cache copy (GitHub Pages max-age 600), so the new release cache held the OLD app.js; since
  v299 launches read the cache first, the phone stayed on the old code until the next release. Fix: install
  fetches every asset with `new Request(u, { cache: 'reload' })`. Rule: with cache-first, the precache must
  always bypass the HTTP cache.

## 2026-12-13 — Stats ▸ Lens (v301 LIVE): five new-angle charts

- Kishore asked for analytics of every data we collect, inspired by two Medium posts in ~/Downloads
  ("I made 10 Claude Agents Compete in a Data Viz Contest" has content; the "10 Unusual Data Visualizations"
  save holds only the title, member-only).
- New tab Stats ▸ Lens (second, after Overview). lensDays merges per day: Log mood/energy/sleep/deep work,
  habits done share (hVal, skips excluded), band steps/RHR/sleep, phone screen time (dp.apps t).
  Charts (pure SVG, tests in tests/unit.js "lens:"): annotated weekday heatmap vs own average (teal better,
  coral worse; screen time and RHR inverted), then-and-now dumbbells (30 vs previous 30 days), chance of a
  good day (mood in own top third) across driver quartiles, habit bubble map (frequency × mood lift × days),
  mood ridgeline per month (last 6). Each draws only with enough data (LENS_MIN).
- Next ideas from the post not built yet: treemap (time/screen by app), cumulative "whale" curve, small-multiple
  waterfalls (month-to-month change), parallel coordinates.

## 2026-12-13 — Trips: sitting still adds no distance (web fix ready; native in 133)

- Kishore started a trip sitting in bed: it counted 23–28 m, now pace 28:15 /km, average 11:21 /km. Cause:
  indoor GPS fixes wander 20–30 m and the receiver's own speed reads 0.5–1 m/s, which turned the old
  "speed ≥ 1 → 3 m steps count" shortcut on, and one stray fix counted as a step.
- tripFilterStep now: a trip starts STILL and is still again after TRIP_STILL_MS (20 s) with no step. While
  still, nothing counts until two fixes in a row are ≥ TRIP_ZONE_MIN (25 m) or 1.5 × accuracy from where you
  stood; then that whole way counts (a real walk loses nothing). Moving: need = max(accuracy of the two fixes),
  receiver speed is believed only from a fix ≤ ±15 m (TRIP_SPD_ACC), and a step < 2 × need must be seen twice
  in a row. tripNowSpd shows 0 while still. tripTail adds a pending last step on Stop.
- Tests: 10 min of simulated indoor wander (±12 m drift, 25 m strays, ±14–26 m accuracy, noisy speed) adds
  0 m; walking out the door after it still counts 168 m.
- Native TripService.accept() (notification distance) got the same rule — ships in the next Play build (133).
- Not checked on a phone: the Realme was disconnected.

## 2026-12-12 — v298 + v299 LIVE, native 132 BUILT: no white start, launch never waits on the network

- Native 132 (versionName 92, tag native-132, builds/Daylog-132.aab/.apk): MainActivity sets the WebView and
  window background to #0b1226 and AppTheme.NoActionBar gets windowBackground @color/splashBackground. Checked
  on the Realme (portrait locked) with screenrecord frames: system icon splash, navy, logo screen, app. No white
  frame. Uploaded to production 2026-12-12 with Kishore's OK (replaces 131 in review).
- v299 sw.js: this version's own files are served from its cache at once (cache-first per release cache); only
  files it has not cached go network-first with the 3.5 s limit. Updates still arrive through a new sw.js →
  install → controllerchange auto-reload. Cold start tap→app on the Realme: ~8 s → ~4 s (logo at ~2 s).
- v298: the Log is not rebuilt when nothing changed (openToday compares a key of localStorage write count,
  today, logDate, labs, minute). Hidden screens use content-visibility:hidden instead of display:none
  (@supports-guarded; the pop-up guard skips pop-ups on hidden screens). Log JS on revisit 33 → 6 ms.
- Still left: ~100 ms browser style pass when a screen shows (469 elements against the 447 KB stylesheet).
  Animations and blur are not the cause (A/B tested). The real fix is a smaller stylesheet, a larger job.
- Testing gotcha: the test APK's WebView HTTP cache keeps an old styles.css?v=N from the local server; run
  CDP Network.clearBrowserCache before measuring CSS changes.

## 2026-12-12 — v297 LIVE: opening logo screen; phone locked to portrait for tests

- Kishore asked for a premium 1–2 s logo screen so the app feels smooth. index.html paints #splash (inline
  critical CSS, logo, name, streak/greeting line, loading bar; 4 s failsafe). app.js splashRun: builds Stats and
  History in the background (their first open becomes a swap), fades out after ≥0.9 s (max 2.5 s), skipped on
  a re-open in the same session (sessionStorage dp.splashed, BACKUP_EXCLUDED) and in jsdom.
- Checked on the Realme in portrait with the real 131 build against the live site: white WebView start
  (~1–2 s, native, needs a native background colour to fix), then the logo screen, then the app. No crash.
- Testing rule from Kishore: ALWAYS lock the test phone to portrait first. On the Realme, Daylog's launch
  turns accelerometer_rotation back on; `adb shell wm set-fix-to-user-rotation enabled` + accelerometer_rotation 0
  + user_rotation 0 keeps it portrait.
- Deploy note: deploy.sh reported the DISPATCHED Pages build failed, but the push-triggered build succeeded;
  live app.js/sw.js/index.html all v297.

## 2026-12-12 — v296 LIVE + native 131 to production (in review)

- Kishore: "do all now, test it in the connected mobile before you push, don't ask". Done in one pass:
  - Stats ▸ Screen tab: the screen-time page drawn in place (#dash-st; stInDash/stLive replace isOn('screen')).
    The ☰ Screen time page still exists.
  - Deep insights (deepInsights / deepInsightsHTML, Stats ▸ Health top; the phone ones also on Stats ▸ Screen):
    resting HR up ≥5 bpm 2 days vs 28-day median, body/skin temperature +0.4 °C, sleep debt ≥90 min this week,
    late-night phone (23:00–04:00 from dp.apps hours) → that night's sleep / next resting HR / next-day mood
    (split at 15 min, DEEP_MIN 5 each side, gap > 2 SE), unlock interval, most-opened app, steps → deep sleep.
  - Trips street map: opt-in per phone (dp.tripMap, BACKUP_EXCLUDED), OpenStreetMap tiles in a 640×400
    Mercator frame with the route as an SVG polyline; credit link; checked inside the app (tiles load).
  - Pop-ups: one capture-phase guard (popOpenEl / popBlocks): while a sheet, dialog or the drawer is open, a
    real tap outside it is swallowed (toast, drawer scrim, lock still work). Checked with a real adb tap.
  - Speed, measured INSIDE the app on the Realme RMX3231 over WebView DevTools (test build pointing at the
    Mac via adb reverse; real config restored after): Stats worst frame 750 → ~180 ms (cached Intl date
    formatters via a toLocaleDateString wrapper; "More stats" cards built only when opened; Stats/History
    rebuilt a frame after the switch when they already hold a page); History 384 → ~50 ms; Log script
    414 → 89 ms (logHeroWatch no longer reads offsetHeight: ResizeObserver keeps the top bar height; root
    vars/classes written only on change). Blur, shadows and animations were A/B tested: not the cause.
    Left: one ~100 ms style recalc when the Log is rebuilt (447 KB stylesheet) and GPU time on the new look.
  - What's new w49 (5 lines). Tag web-v296.
- Native 131: the production commit by API got 403 "complete the health declaration"; fix = production DRAFT by
  API (release 11), Console ▸ release 11 ▸ Next ▸ review error link app-content/health?releaseId=11 lists all 18
  types; filled the 5 new boxes (textareas found by nearest READ_ text) ▸ Next ▸ Save; then the API commit
  (completed, full rollout) went through. Publishing overview: "Changes in review": Production 131 + Health
  apps declaration. Watcher running (headless Chrome every 30 min, closed between checks).
- Connected Realme phone: the Play copy (122) was uninstalled to install our builds (test phone; its Daylog
  data there was lost); it now runs the real 131 build.
- Listing mid-read and 130 live are in the entry below.

## 2026-12-12 — 130 LIVE on production (published 11 Dec); listing mid-test read; band hint

- Play Console: no changes in review, "Last published on December 11, 2026"; production track = 130 (90).
  Both FGS demo videos trashed from Kishore's work Drive (1YtDqEB3…, 1Po4XuvaF…) as he asked.
- Kishore saw "Nothing allowed yet" under Band data: his phone ran 129, which has the switch but no band
  permissions (bandTypes empty). Fix (not deployed): an empty type list now says "update Daylog from the Play
  Store". With 130 the band types appear; 131 (5 more types) still to upload (Health apps form needs the 5 lines).
- Listing test mid-read (play.mjs metrics, Nov 10 – Dec 7): visitors 10.5/day (baseline 8.6, +22%), conversion
  39.5% (baseline 47.1%), user installs 131 (baseline 127 acquisitions): more visitors, lower conversion, installs
  flat. Window still has 11 pre-change days; final call on 2026-12-21. Row in store/metrics-log.md.
- Connected test phone = Realme RMX3231 with Play build 122 (not Kishore's daily phone).

## 2026-12-10 — v295 LIVE: band data for any device (web side of native 131)

- Kishore said "deploy". Tag web-v295 on both repos; all checks + 4-timezone tests passed; other session's
  roadmap.md stashed for the deploy and restored unchanged. Live check 360x800: v295, 12 band types, no console
  errors. No What's-new line: it waits until native 131 is on Play (older builds just show nothing new).

## 2026-12-10 — Native 131 BUILT: band data for any device (NOT uploaded, NOT deployed)

- Kishore: "build 131" + "it needs to be universal … work with all the devices possible". Daylog reads Health
  Connect TYPES, not brands, so any band / watch / ring / scale app that writes to Health Connect works (Samsung
  Health, Fitbit, Pixel, Garmin Connect, Zepp/Amazfit, Mi Fitness, Noise, boAt, Pebble …). Stress and other
  brand-only scores are not Health Connect types, so no app can read them.
- 131 = 130 + 5 read permissions (BODY_TEMPERATURE, WEIGHT, BODY_FAT, BLOOD_PRESSURE, FLOORS_CLIMBED), all in
  the Band data set (asked only when Band data is turned on). HealthReader.day(band=true) adds bodyTempC (night,
  else day, average), weightKg + bodyFatPct (day's last), bpSys/bpDia (day's average), floors (aggregate).
- Resting heart rate fallback (no new permission): when no app wrote RestingHeartRateRecord, HeartRateRecord
  samples of the night window (else the day) → 10-minute bins (3+ samples) → mean of the 3 lowest bins; needs
  6+ bins. Returned as restingHeartRate + restingHeartRateEst; stored rhr + rhrEst 1; labelled on the day page
  and the Stats band card.
- Web (commit d1e8950, on main, not deployed): BAND_TYPES 7 → 12; new store fields bodyT, wt, fat, bpSys, bpDia,
  fl, rhrEst; day-page rows (body temperature vs your 28-day usual, blood pressure, weight, body fat, floors);
  Stats band card shows only metrics that have data; Settings ▸ Band data now says "Your device sends: …" and
  "Not sent by your device: …" (last 14 days). +9 tests; 4 timezones + all checks pass.
- Verified: emulator (inbook) installs 131, permissions declared, opens to first-run page, no crash; 360x800
  render of the band card with sample data, no console errors.
- Play: needs the Health apps declaration for the 5 new types (texts: store/PASTE-7-health-permissions-131.txt).
  Upload only AFTER 130 is approved (a new upload would restart the review). Builds: builds/Daylog-131.aab/.apk,
  tag native-131. Web needs "deploy" (no What's-new line yet).

## 2026-12-10 — What the Pebble Qore band writes to Health Connect (Kishore's screenshots)

- Pebble Qore app is allowed to WRITE: Active calories, Distance, Steps, Total calories, Sleep, Body temperature,
  Heart rate, Oxygen saturation. Data actually present on 10 Dec: Active calories, Distance, Steps, Body
  temperature, Heart rate, Oxygen saturation (no Sleep or Total calories records yet). Stress is not a Health
  Connect type, so it can never reach Daylog.
- Daylog match: build 129 reads Steps, Distance, Total calories, Sleep, Heart rate (daily average). Build 130 adds
  Oxygen saturation and Active calories. Gaps: Pebble writes BODY temperature, Daylog reads SKIN temperature
  (SkinTemperatureRecord), so the band's temperature is not read; Pebble writes no Resting heart rate, HRV,
  Respiratory rate or VO2 max, so those stay empty for Pebble users.
- Possible build 131: add READ_BODY_TEMPERATURE (new Play Health apps declaration line) and work out resting heart
  rate from the band's HeartRateRecord samples when no RestingHeartRateRecord exists (no new permission).
  Waiting for Kishore's OK; cannot go up before 130 is approved.

## 2026-12-10 — Trader status: NON-TRADER declared; EEA + UK removed (in review with 130)

- Kishore: "go with non-trader, do it yourself". Done in the Console over CDP:
  - Production AND Closed testing (Alpha, 110) countries: removed 31 (EU 27 + Iceland, Liechtenstein, Norway, UK);
    178 → 147. Sending it RESTARTED the 130 review (Play warns: "cancel and restart this review"); all changes now in
    one review: 130 full rollout + countries (both tracks) + Health apps declaration (+ FGS declaration noted).
  - Manage account ▸ Account details ▸ About you ▸ Declare status ▸ "This is a non-trader account" ▸ consent ▸ Confirm.
    Status now "Non-trader".
- CORRECTION to the earlier advice: legal name, email and address are shown under "App support" on Play for EVERY
  status, and were ALREADY public on the Daylog listing (accounts that take payments). Non-trader only avoids the
  public PHONE number. To change the shown address, change the Google payments profile address (must be a real legal one).
- Open testing has no release (nothing distributed). Internal testing has no country list.

## 2026-12-10 — Trader status: recommendation to Kishore (decision pending)

- Google (answer/17594752, read 10 Dec): declaration required for ALL accounts by 1 Feb 2027, else update blocks and
  global removal. "If you don't distribute apps in the EEA or the UK, you can declare as a non-trader." Traders on a
  personal account show phone + address to users everywhere from 1 Mar 2027. In-app purchases are listed as a trader sign.
- Recommended: after 130 is approved, remove EEA + UK countries (9 of 129 active phones), declare non-trader. Those
  users keep the app and still get web-side features. Reversible later via an organization account + trader.

## 2026-12-10 — Native 130 (Trips + recorder + band data + biometrics) SENT FOR REVIEW on production

- 130 = 127 sources (FGS location + microphone, 7 band Health Connect types, biometric) with versionCode 130 /
  versionName 90. Built on the Mac; inbook emulator: installs, opens, no crash, all permissions present. Tagged native-130.
- The API upload kept failing (403 FGS). The Foreground service form does NOT appear under App content until a release
  needs it. FIX that worked: drive the Play Console website (separate Chrome, profile ~/.config/daylog/play-chrome,
  CDP 127.0.0.1:9334, Kishore signed in): Production ▸ Create new release ▸ upload Daylog-130.aab ▸ Next. The review
  page shows the 2 errors, each with "Go to declaration": FGS form (Location ▸ Background location updates ▸ Other +
  Drive video 1YtDq…; Microphone ▸ Background audio input + Drive video 1Po4X…) and Health apps (all 13 types now
  listed; 7 new texts from store/PASTE-6). Saved both, rollout 100%, Publishing overview ▸ Send 2 changes for review.
- Kishore also filled Location permissions (Live tracking) earlier the same day. 127 sits as an unused internal draft.
- After approval: add What's-new lines for Trips / band data; delete both Drive demo videos (AG-309).

## 2026-12-10 — Play: 127 in the library as an internal DRAFT (unlocks the declaration forms)

- Kishore filled the Location permissions form (Live tracking) and opened Health apps: step 2 listed only the 6
  permissions already on Play, with no way to add the 7 band types. Cause: the declaration forms only list
  permissions of bundles in the Play library, and every earlier API upload of 127/128 failed at commit (edit discarded).
- FIX: `play.mjs upload ../builds/Daylog-127.aab --track internal --draft` committed (a draft release is not checked
  against the declarations). 127 is now in the library; the forms show its permissions. Nothing is rolled out.
- GOTCHA: to unlock a declaration form for new permissions, upload the build as a DRAFT first, fill the forms,
  send for review, then release a higher versionCode (130) to production.
- Paste file for Health apps step 2: `store/PASTE-6-health-permissions-127.txt` (short texts, max 234 chars; box limit is 10000).

## 2026-12-10 — v294 LIVE: Install button when Health Connect is missing (Android 9–13)

- Kishore's band is a **Pebble QoRe**; its app writes to Health Connect. He could not find a Health Connect app:
  on Android 14+ it is built into Settings (no launcher icon); on 9–13 it is a Play Store app. Before, an explicit
  Sync / Band data with it missing said "Enable/Update Health Connect" with no way to get it. Now `hcInstallOffer()`
  shows a toast with **Install** (market:// link with Google's healthconnect://onboarding), only on explicit taps.
- Google Fit: its APIs are shut down; Fit and band apps write to Health Connect, so Daylog reads Health Connect only.
  +2 async tests.

## 2026-12-10 — Native 129 to Play PRODUCTION by API (Claude); Trips / recorder / band data wait for 2 Console forms

- Kishore: "you have access, upload it yourself". 127 → 403 "must let us know whether your app uses any Foreground
  Service permissions". 128 (= 127 minus RecorderService + TripService + FOREGROUND_SERVICE*) → 403 "You must
  complete the health declaration". **129** (= 128 minus the 7 band Health Connect permissions; bandTypes() empty)
  → **committed to production**, full rollout, in Google review. Emulator smoke test of 128 and 129: opens, no crash.
- 129 ships: fingerprint/face unlock (bioOffer), screen time by app, sleep stages (READ_SLEEP), everything up to
  build 124 except the long recorder. NOT in 129: Trips recording (shows "update" mode, hidden), background voice
  recorder, band metrics. These need Kishore to answer, in the Play Console website, (1) App content ▸ Foreground
  service permissions (Microphone + Location) and (2) App content ▸ Health apps (the 7 types,
  store/play-health-connect-127.md). The API cannot fill either form.
- Native source: 128/129 edits are commented in the manifest/MainActivity/HealthReader; tagged native-129 in
  daylog-native. Then the full 127 source was restored with versionCode **130** / "90" (not built yet) for the
  next release once both forms are done. Production still has Kishore's old DRAFT of 125 (harmless).

## 2026-12-10 — v293 LIVE: Gym redesign (plan + 3D body as one screen) + band data web side

- Kishore: "do what is best, merge, deploy; I'll look and say keep or revert". Gym questions decided by Claude:
  up-next follows plan order (with the "ready day" offer), figure turns once then rests, What's new w48 added,
  14+-day grey only in the tap view. Merged both agent branches (log.md conflicts kept both), tag web-v293.
- Checks: 4 timezones 3133 passed (UTC), all 11 check-*.mjs, local 360x800 smoke (Gym, Stats ▸ Health),
  live v293 / w48 with no console errors. Revert path: `git revert` the two merges 8ead845 + 3916b7d, or redeploy web-v292.
- Play: the 403-FGS commit means the API's 126 upload was NOT kept in the library (edit discarded); Kishore uploads
  the .aab file himself. Recommended first Console release = **127** (contains 125+126), after the Health apps
  declaration (store/play-health-connect-127.md; privacy.html with the new bullet is now live).

## 2026-12-10 — v292 LIVE: Trips card on the Log screen + one-time fingerprint/face offer

- Kishore said "deploy". Tag web-v292 on both repos; all checks + 4-timezone tests passed. The other session's
  uncommitted roadmap.md was stashed for the deploy and restored unchanged.
- Live check 360x800 with seed data: v292, Trips card on Log, bioOffer present, no console errors. Both only
  matter on phones once build 126 is on Play. No What's-new line (waits for 126).
- Gym rebuild (plan + 3D body as one screen) is on branch worktree-agent-acd610d4ad833b229 (af648e2), NOT merged:
  waiting for Kishore's review of docs/redesign/gym/*.png and 4 questions.

## 2026-12-10 — Fingerprint / face unlock offers itself (NOT deployed)

- Kishore: "people cannot type the PIN every time". The switch (build 124 fingerprint, 126 face) waited in
  Settings ▸ App lock. Now `bioOffer()` shows a toast with "Turn on" once per phone: 2.5 s after a new lock
  is set, or else after the first PIN unlock, only where DaylogBiometric exists and a fingerprint/face is
  saved. Turning on still needs one successful touch (bioToggle). Flag `dp.lockbioAsked` in BACKUP_EXCLUDED.
  +6 async tests (offer once, Turn on, never again, none-enrolled, old build/browser, backup exclusion).
  Takes effect on phones once build 126 is on Play.

## 2026-12-10 — Trips card on the Log screen; Play still refuses 126 (403 FGS); NOT deployed

- Kishore could not find Trips anywhere. Cause: on Play builds 121–124 (his phone runs 122) Trips is hidden on
  purpose (no GPS plugin), and even where it works it was only in ☰ and Stats ▸ Health. Added a Log section
  `trips` after Health (LOG_SECTIONS_DEF; hideable in Customize): today = today's trips + "Start a trip" (or the
  live trip's distance, kept fresh with the drawer peek, now `querySelectorAll`); a past day = that day's trips.
  Nothing on an older Play build unless trips came in a backup. +5 unit tests. Checked at 360x800 (web mode).
- Build 126 smoke test on the inbook emulator: installs, opens, no crash (the emulator's screen PIN 1111 was
  cleared to get past the lock screen). `play.mjs upload Daylog-126.aab --track production` → bundle accepted
  (126 is in the Play library), commit 403 "You must let us know whether your app uses any Foreground Service
  permissions". Production has a DRAFT of 125 that Kishore made in the Console. The FGS declaration plus the
  release must be sent from the Play Console website; handed Kishore the steps (use 126 from the library).

## 2026-12-10 — Gym redesign: the plan and the 3D body are one screen (merged into main 2026-12-10; deployed in v293)

- Kishore: "the 3D body muscle map at the bottom and the customised workout plan at the top are different, not
  connected; people get confused. Properly architect it." Branch `worktree-agent-acd610d4ad833b229`.
- New Gym home, top to bottom: (1) one top card for the plan day up next (or started today): the 3D figure with
  that day's muscles bright, in recovery colours, and beside it "Trains" = those muscles as tappable rows + one
  status line ("All ready" / "Abs still recovering · about 6 h" / "All worked today"); one button Start /
  Continue workout. (2) "Or Day 2 …: its muscles are ready" only when a MAIN muscle of the day up next still
  recovers. (3) "Your plan": each day with its muscles on a small flat figure, last done, Next/Today badge and an
  amber recovery hint; "✎ Edit plan" on that card. Tap a muscle → when it is ready, last trained, and which plan
  days (with exercises) train it → tap opens that day. The workout view has the same figure beside the count;
  each tick lights its muscles ("just trained" red); Finish returns to the plan. Details: features.md ▸ Muscle map.
- The old separate "Muscle map" card, its "Every group" list and its group rows are gone (no duplicate cards).
  Other muscles on the figure are coloured only while they still recover, so the day's muscles stand out.
- Fixed on the way: the Gym's click handler matched any `[data-day]` on the page (the Log's photo-count hint
  has one); now `#s-gym [data-gy-day]`. No dp.* key added, renamed or migrated; backups unchanged.
- The figure now swings to the side the day's muscles are on each time the Gym opens, then rests (the slow
  auto-turn took them out of view). body3d.js: `setSelected(list, dim)`, `draw2D(…, dim)` + hairlines on
  thumbnails.
- Checked: 4 timezones exit 0 (3056 checks in UTC; the muscle-map block replaced its 8 old screen checks with 40
  new plan ↔ body checks), the suite with the Labs switch on (UTC), every tools/check-*.mjs exit 0. Headless
  Chrome 360×800 with seed + sample gym data: home, tapped muscle, workout in progress, dark after Finish,
  Paper / Clay / Glass / Dot, Labs on (light + dark), no-WebGL flat figure; no console errors, no sideways
  scroll. Pictures: `~/Documents/p/daylog/docs/redesign/gym/` (private).
- Not checked: a real phone (touch on the small figure, Android WebView `showPicker()` on the date chip).
- Proposed What's new line (not added): "💪 <b>Gym</b>: your plan and your body on one screen. The day up next
  shows its muscles on the 3D figure and whether they are ready; tap a muscle to see which day trains it."

## 2026-12-10 — Band data: native build 127 + web side (merged + deployed in v293; build 127 NOT uploaded)

- Kishore bought a screenless band; Daylog now reads what such bands write to Health Connect. Branch
  `worktree-agent-ae86f0084f2940823`. Details: features.md "Band data", architecture.md ▸ Native shell "Band
  data (build 127)", gotchas "Health Connect band data: traps".
- Native 127 / "87" = 126 + resting HR, HRV, SpO₂, breathing rate, skin temperature (where supported), active
  calories, VO₂ max (asked only from Settings ▸ Auto-tracking ▸ Band data) + sleep stages (no new permission);
  connect-client 1.1.0. Built `builds/Daylog-127.aab` + `.apk` (upload-key signed), source backed up, tag
  `native-127`. 126 files untouched.
- Web: recovery line (own 28-day baseline, needs 7 days, no score), Stats ▸ Health sleep-stage and band cards,
  day page "Sleep & body", 3 new patterns behind the honesty floor. `dp.health` only (not Sheet-synced).
  privacy.html updated (dated 10 Dec 2026). Seed data: made-up band values.
- Verified: unit tests 3090 passed in all 4 time zones (exit 0); all 11 `tools/check-*.mjs` rc 0; 360x800
  browser checks light + dark (Log, Stats ▸ Health, day page, Settings in a browser / fake build 127 / fake older
  build), no console errors, no sideways scroll. Emulator (inbook, API 34): 127 installs over 126, opens, no
  crash; with a debug build of the same code and made-up records, `day({band:true})` returned the written values,
  missing permissions came back as null, the permission sheet asked only for the missing type, Open Health Connect
  opened the app's permission page. Release 127 reinstalled afterwards.
- **Before 127 can go to Play:** deploy the web side (privacy.html first), then declare the 7 new permissions in
  Play Console ▸ App content ▸ Health apps (text in `store/play-health-connect-127.md`), then upload.

## 2026-12-08 — New version round 3: the "story look" for the whole app (agent worktree branch, NOT merged or deployed)

- Kishore: "there is no change in UI/UX to attract people" → full-app redesign behind the Labs switch.
  Today's colour (`--nv-day`, the mood colour or the time of day) paints the Log's top card and tints the app;
  5 faces in the top card = one-tap check-in (785 px under the dock → 168 px, in view); 3 swipeable story cards
  (yesterday, a pattern, this week); Bricolage / Fraunces / DM Sans; one set of controls (ink pills, chips,
  dark dock, ink toasts, 32 px sheets, coloured setting tiles) on every screen; day page card in the day's colour.
  The new version has its own look (the chosen style is kept for when it is off). Details: features.md "New
  version switch" ▸ Round 3; gotchas "Story look: colour cards and AA"; pictures and critique in
  `~/Documents/p/daylog/docs/redesign/` (private).
- Contrast pass: dark card had 3.3:1 for faint text on mood 4; toned down to ≥ 5.0:1 for all 11 colours.
- Tests: +17 "nv:" checks (faces, colour, story cards, Settings note, switch off keeps the entry); the v256
  style tests now pin the switch off; the hero-foot test follows the dots into the week card.

## 2026-12-10 — TRIBE v2 baseline for the current app: set up, blocked on a GPU
- Kishore asked for a TRIBE v2 "reward/addiction" score of the CURRENT app. Plan: predicted cortical response in the reward/craving network (vmPFC/mOFC, lateral OFC, pregenual ACC, anterior insula, anterior mid-cingulate, PCC; Destrieux atlas on fsaverage5), scaled 0 = plain text page, 100 = fast food/faces/puppies feed. Not dopamine (subcortical, invisible to fMRI); a cortical proxy.
- Everything lives in `daylog/tribe/` (not a repo): real-time clips (app light 207 s, dark 206 s, floor 73 s, ceiling 42 s; sample data only), `tribe_modal.py`, `score.py`, recorder scripts. Also private Kaggle dataset kishore009/daylog-tribe-clips + kernel daylog-tribe-run.
- GPU blockers: Kaggle queues every job on kishore009 (even CPU; image-gen-sdxl stuck since 8 Dec 15:20). Modal (workspace akishorekumar2494) needs a card for any GPU. inbook: no GPU, Smart App Control blocks new native DLLs. Colab needs a Google sign-in Claude cannot do.

## 2026-12-08 — v291 LIVE: story-look redesign behind the Labs switch
- Deployed on Kishore's "deploy". Merge 476f7e4 + bump 1eff1f5, tag web-v291. No What's-new line (testing-only switch).
- Live check (360x800, seed data): switch off = today's look, unchanged; switch on = mood-coloured Today card with 5 faces, swipe cards, dark dock. Offline reload works, no console errors. Wiki still 404 on the public site.
- Open for Kishore: style variants vs one look, default for new installs, 1-10 mood grid under faces, dark-mode card vividness.

## 2026-12-08 — v290 LIVE: new-version switch (Settings ▸ Labs, off) + honest patterns for everyone; wiki off the site

- Kishore said "deploy". First deploy with the public-tree push: prod commit 52f38a6 = HEAD minus the wiki.
  The dispatched Pages run failed (the push-triggered run was building at the same time), the push run
  succeeded; live check by hand: v290 on app.js/sw.js/index.html (`tools/verify-live.sh v290` OK), the wiki
  URL answers 404. Smoke test with `dp.labsNew=1` on the live site: Log shows "Today logged · mood · 4 habits ·
  …", no console errors, offline reload 0.9 s.

## 2026-12-08 — Honest patterns for everyone; the wiki leaves the public site; deploy.sh stops on failed tests

- Kishore: "yes to both". (1) The new version's pattern fixes now apply with the switch OFF too: no "blind
  spot" from days before the first log, a mood trend needs 10+ days with a mood and must beat its noise (2 SE),
  a habit link must beat its noise. Four tests that pinned the old behaviour now assert the fix.
- (2) The wiki was public: GitHub Pages served `LLM wiki from karpathy/*.md` (install numbers, revenue, notes).
  `tools/deploy.sh` now pushes HEAD unchanged to origin (private) and, to prod (public), a new commit on top of
  prod/main whose tree is HEAD's minus `PRIVATE_TOP` (the wiki). The web-vN tag on prod points at that public
  commit. After the live check it prints whether the wiki URL still answers. NOTE: older prod commits/tags
  still contain the wiki in the public repo's git history; removing that needs a history rewrite (ask first).
  Other internal docs are still public: store/, REPORT.md, DAYLOG-*.md, RECORDER-SPEC.md, tests/, tools/.
- deploy.sh ran the unit tests without checking the result (`set -uo pipefail`, no `-e`): a failing suite
  would have deployed. Now it refuses.
- Retention notes moved out of the repo to `~/Documents/p/daylog/docs/retention/` (they quote install numbers).

## 2026-12-08 — "New version" switch (Settings ▸ Labs, testing): built, measured against five personas, NOT merged or deployed

- Kishore asked for a "new version" switch: run the current version as real people would, build the new one,
  compare and improve; the switch stays in Settings until testing is done. Goal: retention by value, no
  addictive mechanics. Worktree branch `worktree-agent-a60ca17aeb7544a15`, commits `8af7394` (round 1)
  and `2b064e0` (round 2), then docs + wiki. Not merged, not deployed, no native change.
- Baseline (`~/Documents/p/daylog/docs/retention/baseline.md`): headless Chrome at 360×800, five personas with a shifted clock and a
  fake Play shell. Top findings: a normal log reads 10–40 % every day; untrue patterns for new users (blind spot
  from before install, 7-day trend, 3-vs-4-day habit gaps, "protect the streak"); a first week with no rhythm
  (same card 4 days, full-screen "Keep the chain alive" on days 3 and 5); a month in, nothing the data says is on
  the Log; the reminder fixed at 21:00 and promising sleep insights to people who never log sleep.
- New version (features.md ▸ New version switch): logged ✓ instead of %, this week as mood-coloured dots, a
  first-week card, a weekly card, "Log my day" at the learned usual time, honest patterns (≥ 2 standard errors),
  quiet 3/5-day milestones, "+ Sleep" chips for never-used tiles. `dp.labsNew` per phone, excluded from backups.
- Round 1 → round 2 was driven by the measurements: the round-1 week card pushed the check-in to 1055 px on
  day 8 (now 745, the current version 750); day 2 check-in back in full view (613 → 533); 3 full-screen popups in
  week 1 → 1; 3 untrue day-7 patterns → 0. Numbers: `~/Documents/p/daylog/docs/retention/compare.md`.
- Tests: 93 "nv:" checks; `DAYLOG_LABS=1 node tools/run-unit-tests.mjs` runs the whole suite with the switch on.
  4 timezones pass with the switch off and on (3007 checks in UTC); every tools/check-*.mjs passes.
- Open for Kishore: ship the honest-pattern fixes to everyone (they are bugs); make the new version the default for
  new installs only, to measure with Play cohorts; `~/Documents/p/daylog/docs/retention/*.md` would be public on GitHub Pages after a
  deploy (they quote install numbers).

## 2026-12-08 — v289 LIVE: share a trip as a picture; installs by country for the trader decision

- Kishore said "deploy". v289 (tag web-v289), all checks + 4-timezone tests passed. Live smoke test: a seeded
  trip ▸ Share opens the sheet (Dark preview, looks, Hide start and end), no console errors, offline reload 1 s.
- New read-only `node daylog-native-backup/play.mjs countries` (bulk installs reports, last 6 months).
  2026-08-05 → 2026-12-03: 303 user installs, 129 active devices; India 161 installs / 80 active.
  EEA + UK: 19 installs (6%), 9 active (7%: DE 3, NL 2, ES 2, FR 1, IT 1). Input for trader vs non-trader.

## 2026-12-08 — v288 LIVE: Screen time by app (web side) + "fingerprint or face" wording

- Kishore said "deploy". v288 (tag web-v288), all checks + 4-timezone tests passed. Live smoke test at 360x800
  with seed data: v288, service worker in control, ☰ ▸ Screen time renders (day view, categories), offline reload
  0.9 s, no console errors. Per-app counting needs native 126 on Play; older builds show the update note.
- What's new line waits for 126 on Play (text in the 126 entry below).

## 2026-12-08 — Trips: share a trip as a picture (story / sticker), NOT deployed

- Kishore: "Trips can't show maps, but the route can be made into an image people can post as a WhatsApp status /
  Instagram story, with a Daylog watermark so others know which app it is." Built on a worktree branch, not merged
  or deployed. Details: features.md ▸ Trips ▸ Share as a picture.
- Trip page header: **Share** → sheet with a live preview, looks Dark / Light (1080×1920) / Sticker (see-through
  1080×1350), **Hide start and end** (on each time; cuts the line 150–250 m from each end, per-trip amount, picture
  only), Share (native `shareFile` → `deliverCard` ladder) and, in a browser, Save image (download).
- Pure helpers + tests: `tripTrim`, `tripHideM`, `tripXY`, `tripFit`, `tripMix`, `tripClock`, `tripShareStats`,
  `tripShareLayout` (unit.js), the sheet and every way out with fakes (unit-async.js). `tools/seed-store-data.js`
  now seeds three made-up trips (synthetic shapes near a London park) for screenshots.
- Checked in headless Chrome: PNGs of every look, hide on/off, a sticker laid over a made-up photo, the sheet at
  360×800 in light/dark and all 7 UI styles, a fake Play shell (shareFile got image/png) and fake Web Share. Not
  checkable here: Android's own share sheet, and how WhatsApp/Instagram crop the picture.
- What's new: none yet (Trips waits for native 125 on Play). Proposed line for when it ships: "🗺️ **Share a trip as a
  picture**: your route, distance and pace as a story or a see-through sticker, with your start and end hidden."
- Open: a real "Save to gallery" in the Play app needs a native method (MediaStore image), e.g. in 126; until then
  the Play app offers Share only.

## 2026-12-08 — Build 125 tested on an Android 14 emulator in GitHub Actions; Location demo video made

- inbook offline all day, so the emulator ran in GitHub Actions instead: private repo `kishore2494/daylog-native`,
  temporary branch `fgs-demo-ci` (workflow + `ci/demo.sh` + the 125 apk; reactivecircus/android-emulator-runner,
  API 34 google_apis, Pixel 6, simulated GPS via `adb emu geo fix … <knots>` once a second).
- Verified on Android: Start run → route draws live, distance/pace update; "Recording a run · 47 m" notification;
  keeps recording with the app in the background (191 m after 59 s); Stop and save → "Morning run · 234 m" saved
  and listed. Not verified: Stop from the notification (the script could not expand it), process-kill recovery,
  permission denied.
- GOTCHA: in the WebView, `uiautomator dump` sometimes misses overlays (the onboarding was on screen but not in the
  tree), so web content is tapped by position measured in headless Chrome at 411×842 CSS px, DPR 2.625, WebView top
  y=128 px. One run lost the app process to the overloaded emulator (system-wide bg ANRs), not a crash.
- Video: `builds/Daylog-125-fgs-location-demo.mp4` (70 s, 1 MB, cut from the run). Uploaded to Google Drive
  (the connector's account is Kishore's work Google account), shared "anyone with the link", checked it opens
  signed out. Kishore pastes the link into the FGS form's Location video field, saves, then uploads 125 in the
  Play Console website.

## 2026-12-08 — Kishore's decisions: notification ask, face unlock, Focus photo, trader status

- Notification permission: ask ONCE only (no weekly re-ask). Already how it works (`dp.notifAsk`, one answer
  and the card is gone for good), so no code change.
- Face unlock: yes. Goes into native 126 (BiometricPlugin BIOMETRIC_STRONG | BIOMETRIC_WEAK, wording
  "fingerprint or face"), handed to the 126 screen-time agent.
- Focus space Mountain hut photo: keep.
- Trader status (Play, deadline 1 Feb 2027): Play Console ▸ Manage account ▸ Account details ▸ About you.
  Daylog earns from in-app purchases, so Google's criteria point to TRADER; for a personal account that means
  his phone number and address are shown on Play worldwide from 1 Mar 2027 (+ name as "Offered by" in EEA/UK).
  Non-trader is only safe if Daylog is not distributed in the EEA/UK. Asked Kishore which.
  Source: support.google.com/googleplay/android-developer/answer/17594752.

## 2026-12-08 — Screen time by app + face unlock; native build 126 built (NOT deployed, NOT uploaded)

- Kishore: "record exactly which apps people use, categorize them … the exact app AND its category; far more
  analyzable and visual; a small button on the front screen opens a detailed page". Built the Screen time page
  (☰ ▸ Screen time; buttons on the Log's Health card and Stats ▸ Health; a day page's screen-time tile opens that
  day): Day/Week/Month, total vs your usual, unlocks, first/last use, late night, 10 categories (one-tap change,
  applies to every day), top apps, 24-hour chart, trend stacked by category, app pages (30 days, most-used hours),
  insights with the Patterns honesty floor (apps ↔ mood only from 14 finished days). Details: features.md ▸ Screen
  time by app; architecture.md ▸ Screen time stores + the build-126 paragraph; gotchas.md ▸ Screen time traps.
- Native 126 (= 125 + this + face unlock), versionCode 126 / "86": `ScreenTimeCore` (pure Java, shared by
  `screenTimeForDay` and the new `screenTimeApps`, so the old daily number is unchanged — JUnit 13/13, incl. 300
  random days against the old algorithm), `appIcons`, `<queries>` MAIN+LAUNCHER / MAIN+HOME (no
  QUERY_ALL_PACKAGES); same permissions as 125, so the Play FGS form needs nothing new. `builds/Daylog-126.aab`
  (3.1 MB) / `.apk` (2.1 MB). `sync.sh` not run (the lead does it).
- **Face unlock** (Kishore approved 8 Dec): `BiometricPlugin` allows `BIOMETRIC_STRONG | BIOMETRIC_WEAK` in both
  the availability check and the prompt (still no DEVICE_CREDENTIAL); web wording "fingerprint or face" on the lock
  screen, Settings ▸ App lock and its toasts; key `dp.lockbio` unchanged; unit-async bio checks updated.
- Stores `dp.apps` / `dp.appmeta` / `dp.appcat` + flag `dp.usageApps` in the backup, `dp.appicons` excluded; none in the
  Sheet sync. New consent flag because the first Usage-access notice said "nothing else". privacy.html: the Usage
  access bullet now names the app list and says it stays on the phone and out of the Sheet.
- Seed (tools/seed-store-data.js): 45 made-up days of apps. Verified: 4-timezone unit tests (68 new checks), every
  tools/check-*.mjs, headless Chrome 360×800 (day, week, month, today, picker, hour tap, app page, dark, Paper/Clay/
  Glass/Dot, browser, old build, consent, the three entry points, drawer): no console errors, no sideways scroll.
- **Proposed What's new line (only once 126 is on Play):** "Screen time by app: see which apps you use, how long and
  when, sorted into categories you can change with one tap. Fingerprint or face can now unlock Daylog. It all stays
  on your phone."
- Not verified on a phone: app labels/icons visibility, KEYGUARD_HIDDEN counts per maker, the opens rule, the face
  prompt. Open: Play Data safety (on-device-only data is not "collected" by Google's definition, so probably no
  change; Kishore to confirm), and whether users who said yes to the old notice should be asked in a popup rather
  than on the page.

## 2026-12-08 — Play: 125 refused by the API (403 FGS); Kishore uploads it in Play Console

- Kishore added Location to the FGS form and said "upload 125". `play.mjs upload ../builds/Daylog-125.aab
  --track internal` → bundle accepted, commit 403 (same as 123). Google: the first release with a new
  foreground-service permission must be made in the Play Console website; the API works again after it is
  approved. Nothing committed (internal empty, 125 free). Handed Kishore the Console steps. gotchas.md updated.

## 2026-12-08 — v287 LIVE: Muscle map + Trips (web side)

- Kishore said "deploy". Deployed v287 (tag web-v287 on both repos), all checks and 4-timezone tests passed.
  Live smoke test at 360x800 with sample data: version v287, service worker in control, Gym ▸ Muscle map
  draws the 3D figure, ☰ ▸ Trips opens (browser mode: records while the page is open), offline reload from
  cache 0.9 s, no console errors.
- The Play app (121/122) shows "needs the next update" instead of Start until native 125 is on Play. No Trips
  What's-new line yet; add it when 125 is live: "Trips: record a walk, run or ride with your phone's GPS.
  The route is drawn on your phone without maps, and nothing leaves it."
- Still to do: emulator test of 125 on inbook (offline on 8 Dec), Kishore adds Location to the Play FGS form
  (store/play-fgs-location-125.md) and OKs the upload of 125.

## 2026-12-08 — Trips (GPS walks, runs, rides) merged into main + native build 125 built (NOT deployed, NOT uploaded)

- Kishore chose "record trips with phone GPS" and "route shape only". Web: app.js `TRIPS` block (drawer row,
  live view, list, detail page with canvas route + stats + height chart, day page section, Stats ▸ Health card),
  `dp.trips` in the backup but not in the Sheet sync, browser fallback with watchPosition. Native 125 = 124 +
  `TripPlugin`/`TripService` (location foreground service, GPS only, file-backed, 12 h cap). Details:
  features.md ▸ Trips, architecture.md ▸ Native shell. privacy.html gains a Location bullet (effective 8 Dec).
  Play needs the FGS form to list Location before 125 uploads: store/play-fgs-location-125.md.
- Branch `worktree-agent-a149624aaa040e6b7`; merge + deploy need Kishore's word. Build 125 replaces 123/124 for
  upload (it contains both).

## 2026-12-08 — Muscle map merged into main (3D figure of load and recovery; What's new w47; NOT deployed)

- Kishore picked "a 3D figure you can rotate" after seeing a training app show recovery on a body. Built our
  own: `body3d.js` (new, ~23 KB, WebGL, no library, lazy-loaded, precached in sw.js) + one "GYM ▸ MUSCLE MAP"
  block in app.js + one CSS block after the Gym day rows. Hooks: card in `gymHomeHTML`, `bodyMapMount()` in
  `renderGym`, `bodyMapStatsHTML()` after Stats ▸ Time ▸ Gym breakdown. Details: features.md ▸ Muscle map.
- Recovery is an estimate from ticks only: tick time (dp.gymAt) or midday for back-filled days; 72 h legs/back/
  chest, 48 h arms/shoulders, 36 h core, 24 h abs/sides; 14+ days = grey; sets only from logs like "3 × 12".
- No WebGL → flat front/back drawing (tappable); no script → the group list opens. Reduced motion respected;
  render loop only while moving + on screen + app visible.
- Checked: 36 unit tests (two mutations caught), 4 TZ, every check-*.mjs; headless Chrome 360×800 at DPR 3:
  front, back, tapped muscle, group row, Stats card, dark, Paper/Clay/Glass/Dot styles, no-WebGL fallback,
  no page errors.
- Proposed What's new line (not added): "💪 <b>Muscle map</b>: a 3D figure on the Gym screen shows which
  muscles are still recovering and which are ready, from the exercises you tick. Turn it, tap a muscle to see
  when it was last trained and when it is ready again."

## 2026-12-08 — v286 LIVE: no white screen on open (sw.js waited forever on a silent network)

- Kishore: the Play app often opens fully white and stays white, even after closing and reopening. Cause found
  in sw.js: network-first with no time limit, so a weak signal left index.html/styles.css hanging and nothing
  painted. Fix: 3.5 s limit then the cached copy, 0.3 s for the rest of that launch, late answers still cached.
  7 new tests in unit-async.js (proved failing on the old sw.js); real headless Chrome with a server that goes
  silent: app painted in 4.5 s (10.6 s before the 0.3 s rule). 4 TZ pass, all checks pass. gotchas.md has the
  details. No native change needed (Capacitor 8.4.2 restarts the app if the WebView renderer dies).
  Deployed as v286 (tag `web-v286`); reaches the Play app once it opens once on a working connection.

## 2026-12-05 — Ather: can Daylog read data straight from the scooter? (research, nothing built)

- Kishore asked about reading the bike itself instead of the Ather app. No public work on Ather's Bluetooth or CAN;
  only a hobby path (warranty risk). Noted no-hack options (smart plug on charger, Bluetooth-triggered GPS trips) under
  the parked Ather section in roadmap.md.

## 2026-12-03 — v285 LIVE: Patterns screen-time mood line gets the honesty floor (d1fa72e)

- Reddit (r/SideProject, u/MobileXapps) flagged "Heavy screen days cost you −1.2 mood" as possible noise. True: it
  fired at 6 paired days (2 per third) with no count. Now: ≥14 days with screen time + mood, ≥5 days in each third,
  confidence from the same formula as the other insights (high n≥30 & effect/sd≥0.5; medium ≥0.3), low confidence
  hidden, sub-line ends "(N days · X confidence)". 4 unit tests (6/12 days hidden, 20 shown with count). 4 TZ pass.
- Same reader asked about moving phones: already covered by Settings ▸ Backup & restore (one file: days, photos,
  voice notes; recordings excluded). Deployed as v285, tag `web-v285`, live URL confirmed.

## 2026-12-02 — v284 LIVE: Focus tab opens Focus space; fingerprint web side

- Kishore: "make Focus straight Focus space, a small button for plain Pomodoro, keep Timebox a separate tab". Focus tab
  toggle = Focus space | Timebox; the space is docked above the nav (full-screen button hides it); "Simple timer"
  shows the old Pomodoro card ("Back to Focus space"); view remembered in `dp.focusspace.view`. No sound on a tab
  switch; wake lock only while a session runs or in full screen. Fingerprint web side included (no What's new line
  until native 124 is on Play). Tag `web-v284`; live check at 360 px: Focus tab opens the space, no console errors.

## 2026-12-02 — Fingerprint unlock (native 124) built; web side merged, not deployed

- Native `BiometricPlugin` ("DaylogBiometric", androidx.biometric 1.1.0; STRONG first, WEAK only if STRONG is
  unavailable; never rejects). build.gradle 124 / "84". `builds/Daylog-124.aab|apk`; `sync.sh` pushed + tagged native-124.
  124 = 123 (recorder) + fingerprint, so 124 replaces 123 for upload (same Play FGS form).
- Web: Settings ▸ App lock ▸ "Unlock with fingerprint" (only when the plugin reports enrolled; turning on needs one
  touch); auto prompt on resume, retry once if Android interrupts it; PIN always works. `dp.lockbio` {on}, cfg, not
  synced, BACKUP_EXCLUDED. Older builds: no switch, no prompt. Emulator proof: docs/fingerprint-124-emulator/.
- Play: Kishore saved the FGS form, but `play.mjs upload` still gets 403 (form not registered yet / not sent for review).

## 2026-12-02 — v283 LIVE: Focus space

- Kishore said "deploy". Focus space (Focus screen ▸ full-screen scene + sound mixer + Pomodoro + tasks): 8 scenes
  (Unsplash/Pexels photos, licences confirmed, `site/focus/CREDITS.md`) with our own canvas layers, plus "Your photo";
  rain/wind/waves/brown/pink made in Web Audio, café/birds/fire CC0 Freesound loops. `dp.focusspace` (cfg, backed up,
  not synced). Media are cache-first at runtime (`MEDIA_CACHE`), never precached; `check-release` 2e guards it.
  Tag `web-v283`; live check at 360 px opened a scene with no console errors. Open: Kishore listens to café/birds/fire;
  Mountain hut photo shows a real hut (keep or swap).

## 2026-12-02 — website deploy: Google Analytics removed, privacy policy updated

- Kishore chose to remove GA (privacy is the selling point). Tag gone from 140 pages + `tools/gen-seo-pages.mjs` +
  `factory-data.json`. privacy.html: microphone section covers voice notes/recordings (on the phone only, recordings
  not in backups, background only after you start it, with a notification); "Our website has no analytics, ads or
  trackers either"; effective date 2 December 2026. Deployed (app still v282); verified live.

## 2026-12-02 — Play bulk reports readable; build 123 demo video; Reddit post

- `play.mjs metrics` works now (the bulk-report permission took ~3 days to reach the bucket). Nov 1–27: 123 user
  installs (131 device), 129 active devices, listing 9.1 visitors/day at 43.5% conversion; row in store/metrics-log.md.
- Build 123 FGS demo: the 22 Nov emulator recording (inbook) cut to 66 s, `builds/Daylog-123-fgs-demo.mp4`; Kishore
  uploads it unlisted and saves the Play foreground-service form, then 123 can go to internal testing.
- Kishore posted the first Reddit post on r/SideProject (2 Dec).
- Found: privacy.html says the mic never records (false since voice notes/Recordings); Google Analytics on 139 SEO
  pages is not in the policy. Fix proposed, waiting on Kishore.

## 2026-11-30 — v282 LIVE

- Kishore said "deploy". v282 = audit 3 + audit 4 fixes, Morning intention, landing + 137 SEO pages (What's new w44).
  `tools/deploy.sh --tag` passed every check; tag `web-v282` on both remotes; live URL serves v282; live smoke test at
  360 px: no console errors, no sideways scroll.

## 2026-11-30 — Morning intention built (merged, not deployed)

- Optional, off by default; offered once on the Log from 7 hand-logged days (✕ or Try it settles it; `dp.intentcfg`
  {on, asked} in CFG_SYNC + BACKUP_KEYS). Settings ▸ Log screen. Field until 17:00; "Did it happen?" Yes / Partly /
  Not today from 17:00 or once a mood is logged; day page shows and edits it; Stats card from 7 answered.
- Day fields `intent`, `intentDone`, `intentNote` merge per field (existing `fieldAt` stamps); all three in ENTRY_META
  (no ghost days, no streak change); written via `intentWrite` straight to the stored day (the Log draft carries
  tracked sleep and would have made the day count). CSV export/import has the columns; not in the Sheet Log tab
  (would need a Code.gs re-paste). Fuzzer gained an `intent` op. 2475 tests; strict fuzz 1–150 clean.
- What's new text (for the deploy): "Morning intention (optional): one line in the morning, 'Today I want to…', and in
  the evening the Log asks if it happened. Switch it on in Settings ▸ Log screen."

## 2026-11-30 — audit 4 (three parallel agents): 29 fixes merged, not deployed

Kishore: "use the tokens before the reset". Three audit agents in worktrees, merged into main one at a time
(2338 tests in 4 TZ, every check, strict fuzz 300 seeds + 1001–1300). Code.gs unchanged.
- **v281 features (11):** Back closes the year deck / Threads / chapter sheets; Threads closes the deck before
  opening History/Search; `tagsIn()` = one tag reader with `hasTag`'s edges (#self-care, #café, Tamil/Hindi vowel
  signs) — Your topics now counts days per lower-case tag; chapter % of days so far; Rediscover cache keyed on photo
  days; On this day skips ghost days; Year in pixels falls back when a year empties; Your year offer only marked seen
  for the offered year in its window; `yrDefault` for the My year card; Log hero streak redrawn after autosave.
- **Stats / History / Write / Lists (focus + 10):** focus minutes per session (`dp.pomomin` {base, days}, backed up,
  not synced; old sessions frozen at the length at upgrade); ghost days out of Polymath, weekly review, History list,
  Calendar; rest days not "missed" on the day page; patterns: next-day habit effect ignores days without a
  checklist, mood trend uses real day gaps; Lists drag ignored after a pull re-render (was deleting pulled items);
  past-day task counts kept after Clear completed; Write list uses the phone's date; 23:00→07:00 block = last night.
- **Data paths (8):** a restore holds pushes until the Sheet is read (`dp.pullFirst`); CSV: Day-before-Date, stray
  quotes, entity decoding, "constructor", future rows skipped; App lock also compares `performance.now()` (clock set
  back part-way); reminders re-planned on return (other day / 12 h / other TZ), event alarms no longer cancelled,
  event ids capped below 399; `check-backup-keys` now catches stores written through helpers; pulled null/odd days
  skipped; impossible Health readings dropped; list/plan stamps `max(now, last+1)`.
- **Left for Kishore (judgment):** imported "From my old sheets" text counts as writing in Your year; Your year vs
  Awards run (timer-only days, same as the `timeSummary` question); best/hardest month on tiny gaps; habits added
  later count as missed before they existed; ✅ x/N includes rest days; restore replaces settings (sync link) whole;
  Code.gs clear-then-write race (fix with the next Code.gs change); gym ticks and time blocks still plain-time stamps.
- Landing + 137 SEO pages reworked on branch `worktree-agent-afd8f5100cbdccafa` (not merged: needs a 360 px look).
  Found: privacy.html says no audio is recorded (Recordings/voice notes do save audio) and Google Analytics runs on
  the SEO pages undisclosed — both asked of Kishore.

## 2026-11-29 — promo video v3: 57 s with a feature tour

- Kishore: "longer? our unique things are not there". v3 keeps v2's first 27 s, then a 21 s tour of what
  sets Daylog apart, each beat a big caption + a real capture at ~2×: automatic screen time (Health
  tiles) → "Heavy screen days cost you −1.1 mood" (Your patterns) → 24-hour timeline → focus timer →
  letters to your future self → six of the eight looks on the same Log → backup to a file or your own
  Sheet. Claim adds "Every feature free." (true: the tip jar unlocks nothing, no ads).
- The screen-time insight ranks 7th for the seed data and `computePatterns()` returns six, so the
  capture (`SCREEN_FIRST=1 node tools/cap.mjs dashcards "1:patterns-screen"`) reorders the list to put it
  first; wording and numbers are the app's own. Output `promo-video/renders/daylog-promo-v3.mp4`.

## 2026-11-29 — promo video v2: music + captions

- Play's listing autoplays only the first 30 s, muted (Play Console Help 9866151); show the real app in
  the first 10 s, 80%+ real use. So: no longer video; v2 adds big on-screen lines per beat (68–100 px)
  so it reads muted, and a music bed: "Dreamer" by Kevin MacLeod (CC BY 4.0, credit line required in the
  YouTube description; text in `promo-video/YOUTUBE.md`), shaped by `promo-video/tools/make-bed.py`
  (quiet in the "old way" beat, lifts at app-open and the year fill, ducks 5 dB under the voice).
  MusicGen was avoided: its weights are CC BY-NC (non-commercial). Output `promo-video/renders/daylog-promo-v2.mp4`.

## 2026-11-29 — Play promo video v1 built (storyline A, AI voice)

- Kishore picked storyline A ("one evening, one year") and an AI voice. Project: `daylog/promo-video/`
  (HyperFrames; not a git repo). 35 s, 1920×1080: widget tap → a diary abandoned in a week → the widget
  opens the app, mood/checklist/one line lift out at 2× → the phone shrinks onto today's square in
  Year in pixels and the year fills → Patterns card ("Workout today → mood +0.9 tomorrow") →
  "Private. On your phone. No account." → logo + Google Play badge. Output `promo-video/renders/daylog-promo-v1.mp4`.
- Voice: Kokoro `af_heart` 0.95, local (`HYPERFRAMES_PYTHON=~/.cache/hyperframes/ttsvenv/bin/python`).
  No music: no catalog/local model on the Mac (MusicGen needs ~2 GB, 7.5 GB free). Add music in YouTube
  Studio's editor (free Audio Library) after upload.
- Screens: `promo-video/tools/cap.mjs` drives the real app (local server :8791) with
  `tools/seed-store-data.js` sample data, clock shifted to 21:40. Capture gotchas: never freeze CSS
  animations during a tap (the mood grid finishes on animationend); `button.on` also matches the
  selected mood cell; full-page/clip shots over ~5,400 css px come out blank (16k texture limit), and the
  Stats screen does not scroll headless (move the card to the top instead).
- Play listing needs a YouTube URL (public/unlisted, ads off); Kishore uploads, then the listing is set
  only with his OK (ideally after the 2026-12-21 listing-experiment check).

## 2026-11-29 — third audit fixed (ready as v282, not deployed)

- Audit 3 (read-only agent) covered Focus, goals, awards, widget, native bridge, onboarding, Customize, Lift,
  Meals, Recordings, share cards; 13 findings, all fixed in commit 674bece:
  share sheet award→My year froze the app (arg kept across kinds → `yearReview('streak:3')` looped);
  timebox alarms / PDF notification rejected outside try → crash sheet when notifications are off;
  pomodoro phase only moved on the Focus screen and closed Work at *now* (45 min for a 25-min focus);
  Skip counted as a session; 23:55 sessions credited to the next day; onboarding restore timeout kept the
  link so "Start fresh" could push empty state over the Sheet (`dp.pullFirst`, see architecture);
  ghost days in awards days-in-a-row, goal Days logged, month review, share cards; goal/month Perfect
  days now use the Awards rule; goal Time tracked uses `coveredMs`; recording move carries its transcript;
  Meals Undo uses `restoreItems`.
- Known, left: Stats focus minutes multiply all past sessions by the *current* focus length.
- Verified: 2243 assertions in 4 TZ, release checks, strict fuzz 300 seeds, phone-size check of the pomodoro
  moving on while the Log is open.

## 2026-11-29 — v281 LIVE

- Kishore said "deploy" at ~10:00. `tools/deploy.sh --tag` passed every check; tag `web-v281` on both remotes;
  live URL serves v281 (app.js, sw.js, index agree); live smoke test at 360px: no console errors.
- The overnight wait for the 02:20 usage reset never fired (zsh `[ a \> b ]` is an error), so the run
  resumed at 09:50 with a third audit (Focus, goals, awards, widget, native bridge, onboarding, Customize, Lift,
  Meals, Recordings, share cards). Its fixes will ship as v282.

## 2026-11-29 — overnight, part 2: Threads, Life chapters, My year card, second audit

- **Threads** (tap a #tag in Stats ▸ Your topics → its page: days, since last, first/last, 12-month bars, mood /
  sleep / next-day mood with vs without — 5 days each side, small gaps "about the same" — recent mentions).
- **Life chapters** (Stats ▸ Chapters; `dp.chapters` id list in LIST_SYNC + BACKUP_KEYS; page: days logged, % of
  the chapter, mood and sleep vs overall, top tags/habits, words).
- **My year share card** (numbers only) from the Your year deck.
- **Second audit (older areas)** → fixed: restored time blocks vs delete records (`timelogRestored`); card opening
  is a debt (+ idempotent flip of old positive ones in `finCardOpeningFix`); Money CSV Dr/Cr/(brackets), US dates
  (`csvDateOrder` shared), account-aware counted duplicates; `hnotesAt` in ENTRY_META (my v281 ghost-day bug);
  You vs you / Calendar count only days with content; History/Calendar habit counts via hVal.
- Deep check after the sync changes (hnotesAt, cfg stamps, chapters list): strict fuzz seeds 1–300 and 1001–2800
  (2,100 runs, ~58k operations) — every invariant held. (One 2,000-seed process ran out of memory on the 8 GB Mac;
  run it in chunks of 300.)
- **Open, needs Kishore:** (a) linking a Sheet writes `timeSummary` into days that only have timer blocks, and
  `timeSummary` counts as content, so the streak and awards change with the sync setting. Fix = put
  `timeSummary` in ENTRY_META (timer-only days stop counting as logged) — his streak may drop, so asked first.
  Measured on his synced data (28 Nov): 36 of 137 logged days count only through a timer summary; with
  `timeSummary` as meta his longest run would drop 65 → 18. Recommended instead: keep counting tracked time,
  and count timer days the same way when no Sheet is linked (consistent, no one loses a streak).
  (b) ntfy alarms already queued for 3 days are not cancelled when a reminder is turned off/retimed (opt-in
  feature; ntfy has no cancel by id in the free API we use) — documented.

## 2026-11-29 — overnight batch: v281 built (NOT deployed)

Kishore went to sleep: "use the tokens… update the system". Everything committed and pushed to origin; nothing
deployed (needs his "deploy").
- **Speed:** typing on the Log re-walked the whole history per keystroke (refreshTodayRing → weekStreak parsed
  every entry). Memoised on the read-only entries: 3.8 → 0.2 ms per keystroke on 3 seeded years (laptop).
- **Your year** (research pick #1: Wrapped-week timing): six-card year review, Stats + Log offer 1 Dec–10 Jan.
- **Rediscover** (#3), **Welcome back** (#2, no backfill, no streak change), **Year in pixels ‹ ›**.
- **Audit of v270–v280** (subagent, 10 findings, 8 reproduced) → fixed 9: habit notes merge per habit
  (hnotesAt; fuzzer gained a habit-note op, the old merge fails it), cfg stamps max(now, last+1) (clock skew),
  fmtDate keyed on tz offset, lock asks for the PIN when the clock went back, weekly memo reset on cfg change,
  CSV: HTML cleaned only for Daylio, thousands separators, one date order per file with a switch, the 1–5 mood
  spread named with a switch. Left: CSV Undo after a sync does not stick (low; documented), the wrong-PIN wait
  can be skipped by moving the clock forward (needs a monotonic clock across restarts; documented).
- Research list (subagent) for later: tag/person pages ("Threads"), life chapters, morning intention, starter
  mode for new installs — see roadmap.
- Checks: tests in 4 zones (2193), every release check, strict fuzz 300 seeds; each feature looked at, 360 px.

## 2026-11-29 — old sheets imported; archived in a private repo

- Kishore imported `daylog-import-old-sheets.csv` on his phone. Expected totals: 396 dates (4 Nov 2024 → 28 Nov
  2026), 394 "days logged all time" (2 older entries have no content).
- Originals (7 exports), the import file, the per-cell audit and the converter are in the PRIVATE repo
  `kishore2494/daylog-old-sheets` (fresh clone byte-identical). Local copies moved to the Mac's Trash; scratch copies removed.
  An older `Jurnal App Data Sync Log.csv` (Sep 14) is still in Downloads: not part of this set.

## 2026-11-29 — v280 LIVE (deployed same day): CSV import fills every daily field; Kishore's old sheets converted

- Kishore asked to bring his old Google Sheets into Daylog "without losing data". Route chosen: one CSV through
  Settings ▸ Backup & restore ▸ Import CSV (fill-only, preview, field stamps, pushes to the Sheet). Rejected: a
  backup restore (it REPLACES sections) and writing the Sheet with the sync link (the phone's next push wins).
- v280: `entriesFromCSV` also maps any core field or deep metric by key or label (`csviFieldIndex`): scales → int
  1–10, nums ≥ 0, texts join across rows; habit columns keep priority; `workoutDetail` / `workoutsDone` too.
  7 new unit checks; 4 zones + release checks pass; preview checked at 360 px.
- Converter (scratchpad, not in the repo: private data): Google Form (2 versions, 47 responses), Tracker.xlsx (8 tabs),
  Habbit track, War map (template says 2019, real year 2025 — weekday alignment of the months he re-aligned), Content
  planner (✅ platform → Posted content habit). Sheets swapped day/month whenever the day ≤ 12; fixed by sequence and
  the weekday column. Everything without a field goes to that day's journal under "From my old sheets". Checks: every
  source cell present in the output; the real importer reads all 258 days with 0 cell differences in 4 timezones;
  applying it to his 139 synced days changes none of their values.
- **Import only after v280 is live** — v279 ignores the new columns. Not importable: 144 undated content-planner
  topics. 30 May 2026 already has a Daylog journal, so the form's text for that day must be pasted by hand.

## 2026-11-28 — Play vitals readable: zero crash/ANR reports; bulk reports still pending

- Kishore ticked the ACCOUNT-level "View app information and download bulk reports" and enabled the
  Play Developer Reporting API. The API answered within ~2 minutes.
- New `node daylog-native-backup/play.mjs vitals`: crash rate, ANR rate, crash/ANR report count for the
  last 28 days. First read (Oct 30 – Nov 27): no rows for any of them, so zero reports (Play also
  shows no rate when users are too few). errorCountMetricSet needs dimension `reportType`.
- `play.mjs metrics` (bulk-report CSVs in Cloud Storage) still 403 right after the grant. Google says
  it can take up to 24 h for a service account to get the bucket. Retry on 2026-11-29.

## 2026-11-28 — v279 LIVE (Kishore said "deploy")

- `tools/deploy.sh --tag`: all checks green, tag `web-v279` on both remotes, Pages build success,
  live app.js / sw.js / index.html all serve v279.
- Metrics still blocked. Kishore couldn't find "View app information and download bulk reports":
  it is an ACCOUNT permission, not an app one. Path in the 2026 Play Console: leave the app menu →
  Manage account (or Home) → Users and permissions → service-account row → **Account permissions**
  tab. The Reporting API (vitals) also still needs enabling in Cloud project 387412896984.
- His dashboard screenshot (28 days to 28 Nov): 86 device first opens (+16%), ~146 monthly users,
  67 installs on the 21 Nov release.

## 2026-11-28 — v279 built (not deployed): faster with years of data; metrics still blocked

- Kishore asked "what's next" → "measure first". Seeded 3 years (1,095 days, 6,570 time blocks) in
  headless Chromium at 360px and timed each screen (median of 5, laptop; a phone is ~4–6× slower):
  History 53 → 14 ms, Time 17 → 10 ms, Log 15 → 10 ms, Habits 9 ms, Calendar 7 ms.
  - History: `toLocaleDateString` builds an Intl formatter per call (35 ms for 1,095 dates). New
    `fmtDate(d, opts, loc)` caches one `Intl.DateTimeFormat` per option set; used by prettyDate,
    shortDate, monthLong, longDate, weekdayLong, memDateLong, letterDate, mealWeekday, fin month.
    Same text (test compares 2,000+ dates × options); an invalid date still reads "Invalid Date".
  - Log: `weekStreak` bucketed every day ever logged per render; now walks back week by week
    (`weekDaysLogged`) and stops at the first missed week. Test: 60 random logs equal the old answer.
  - Time: `gapModel` / `gapHistoryDays` looped the whole time log for each of 90 look-back days;
    now filter to the window first. Test: identical model vs the old code.
  - `firstInsight` costs ~7 ms but only until the first-pattern card is dismissed; left alone.
  - Version went v277 → v279 (two bumps while beating the browser cache; v278 never shipped).
- Metrics (Kishore: "see the metrics too"): `play.mjs metrics` still 403 (service account lacks
  "View app information and download bulk reports"); the Play Developer Reporting API (crash/ANR
  rate, daily users) is DISABLED in Cloud project 387412896984. Both need Kishore. Readable now:
  production = 122 (completed); reviews all replied.
- Answered peer session daylog-8a with the Reddit warm-up facts (plan file, rules; username,
  karma and commented posts are not recorded anywhere).

## 2026-11-28 — v277 LIVE: memories on their day + settings sync by own stamp

- Deployed on Kishore's "deploy" (web-v277 on both remotes; live app.js/sw.js/index agree; 360px live smoke, no console errors).

### Built earlier the same day

- Kishore asked "what's next". Built the roadmap's Memories item: History's day page lists that day's memories,
  Back from one returns to the day, and the Log's "On this day" shows them (features.md ▸ Memories ▸ On their day).
- Verified: 4-timezone unit tests (+19 checks, "memday:"), every release check, 360px browser walk (strip →
  day page → memory → back), no console errors. Bumped to v277, What's New w40. Waiting on "deploy".
- Review check the same day: no unreplied reviews.
- **Sync fix folded into v277: settings-like stores by their own change time.** The roadmap's "gym
  untick doesn't propagate" was stale (fixed 2026-11-02, `dp.gymAt`), but its neighbour was real: habit
  list, tabs, fields, budgets etc. adopted the WHOLE copy of whichever phone changed anything later,
  so a habit renamed on phone A was undone by a gym tick on phone B. The fuzzer got a `cfg` step
  (rename a habit; truth = latest save wins whole) and reproduced it in 3 moves; fixed with
  `CFG_SYNC` + `cfgSave()` + `dp.cfgAt` (pushed, merged per store, `cfgRestored` on restore at the
  backup's time, excluded from backups). First version re-pushed forever under clock skew (a phone
  with no stored copy compared `null` to the other's defaults); now only a newer local stamp pushes.
  Verified: 16 unit checks (a mutation back to the old rule fails 3), STRICT fuzz 300 seeds clean,
  4 timezones, all release checks, browser smoke.

## 2026-11-28 — v276 LIVE; fingerprint unlock parked (no device)

- v276 deployed (web-v276, live check, no console errors). Night batch done: v273 App lock, v274 CSV import,
  v275 habit notes, v276 week start — all live.
- Fingerprint unlock (native build 124: androidx.biometric BiometricPrompt, BIOMETRIC_STRONG only, the Daylog
  PIN as fallback) NOT built: inbook was offline (Tailscale: last seen 2 days ago) and this Mac cannot run the
  emulator, so it could not be tested on a device. Build + test it when inbook is back.
- Other sessions checked before stopping: hollpack-cf (FieldProxy backfill) done; kishore-10 (FieldProxy app
  test) done.

## 2026-11-28 — v275 LIVE (habit notes); v276 built: week starts on Sunday or Monday

- v275 deployed (web-v275, live check, no console errors). v276 (features.md ▸ Week starts on): one helper set
  behind every week boundary. Tests 4 zones + every release check pass; checked at 360 px with Sunday first
  (Settings row, Calendar header/offset, Habits heatmap, schedule sheet).

## 2026-11-28 — v274 LIVE (CSV import); v275 built: habit notes

- v274 deployed (web-v274, live check, no console errors). v275: notes on a habit for one day (features.md ▸
  Habit notes). Tests 4 zones + every release check pass; checked at 360 px (Log chip dot, the sheet, Habits card
  with notes, History day). Deploying under Kishore's overnight "and deploy".

## 2026-11-28 — v273 LIVE (App lock); v274 built: import days from a CSV (Daylio / sheets)

- Kishore (going to sleep): "do all things 1 by 1 … and deploy … test every thing". Deployed v273 (web-v273,
  live check + no console errors). Built v274: CSV import (features.md ▸ Import days from a CSV). Tests 4 zones +
  every release check pass; checked at 360 px (card, preview, import → History shows the days, Undo).

## 2026-11-28 — v273 built: App lock (PIN) (NOT deployed)

- Kishore: "what's next … there are tokens you need to complete" → built the next roadmap item, the PIN lock
  (features.md ▸ App lock). PIN + recovery code stored only as PBKDF2 hashes; per-device (not synced, not
  backed up); no flash on open; locks again after a chosen time away; alarms still ring on top.
- Tests 4 zones + every release check pass; checked at 360 px (Settings row + page, set/confirm, recovery code,
  wrong PIN, recovery screen, reload while locked, alarm over the lock). `🔒` card emoji now maps to the new
  `lock` icon (was `dot`). Waits for Kishore's "deploy".

## 2026-11-28 — v272 LIVE (habit schedules); review reply

- Kishore said "deploy". v272 deployed with `tools/deploy.sh --tag`: every check passed, both remotes have
  `web-v272`, live app.js + sw.js report v272, no console errors at 360 px.
- Play review (Harsh kumar, ★5, 2026-11-26, Hinglish): loves the app and its "editable format", says everyone
  should try it. Reply posted: "Bahut shukriya Harsh ji! 🙏 Jaan kar khushi hui ki editable format aapko pasand
  aaya. Sab data aapke phone par hi rehta hai. Dosto ko bhi batayein, aur koi sujhav ho to zaroor likhiye.
  — Kishore, Daylog"

## 2026-11-26 — v272 built: habit schedules (NOT deployed); Sheet box still yellow for Kishore

- Kishore: "yes build habit schedules". Built (features.md ▸ Habit schedules): weekdays or N-a-week per habit, rest
  days never break a streak, N-a-week streaks count weeks, Stats/report percentages count planned days only,
  `bestHabitStreak` fixed to count like the current streak. Tests 4 zones + every release check pass; checked at
  360 px (Log chips, Habits cards, the sheet, Customize, Stats). Waits for Kishore's "deploy".
- Kishore re-pasted Code.gs but the yellow "Sheet script is out of date" box stayed. The app and Code.gs v2 are
  right (the box clears only when a pull answers `{script: 2}`), so his link still serves the old copy: most likely
  the deployment was not edited to **New version** (or a New deployment was made, which gets a new link). The box
  now says how to check: open the link in a browser; the new script's reply ends with `"script":2`.

## 2026-11-26 — decision: streaks stay

- Proposed replacing the top-bar 🔥 streak with an only-up "days remembered" count (roadmap idea 4, plus a middle
  path: keep habit streaks, one free missed day a week). Kishore: "no we need streak". Idea 4 dropped; don't
  re-propose removing or softening the streak.

## 2026-11-26 — web v271 LIVE (film footer button fix)

- Kishore said "deploy". `deploy.sh --tag` passed every check; Pages built first time; live app.js/sw.js/index.html
  say v271 and the live styles.css carries the `.film-btns .btn-ghost` fix.

## 2026-11-26 — web v270 LIVE (sealed letters + month film); v271 fix ready, not deployed

- Kishore said "deploy". `deploy.sh --tag` passed every check, pushed both remotes, tagged `web-v270`; the Pages
  build succeeded first time and the live app.js/sw.js/index.html all say v270.
- **Live test (360×800, live URL):** What's new shows the two new items to a returning user; a letter written and
  sealed live never shows its text; the Log pill reads "Your letter opens in 1 month"; the film plays; no console
  errors. Checked Capacitor's bridge: `Capacitor.Plugins.X` only carries methods the native build really has, so
  build 123 has no `shareFile` and the Play app hides "Make a video" (as designed).
- **Found:** in light styles the film footer's "Restart" was white on white (the styles' own `.btn-ghost` fill).
  Fixed with `!important` on `.film-btns .btn-ghost`, checked in Midnight light, Glass light, Dot, Clay →
  **v271 (a010452), committed and backed up, waiting for "deploy".**

## 2026-11-26 — v270 built: sealed letters + month film (NOT deployed; waiting for "deploy")

- Kishore (2026-11-26): "yes build sealed letters / good about the video do it.. do it…". Built both as web v270
  (d23bdaf): **Letters** (Menu ▸ Letters: write, seal until a day, countdown pill on the Log, ready card + envelope
  opening on the day, notification id 791 in the Play app) and **Month film** (30 s canvas story of a month, Log card
  in the first week, Stats + month deck buttons, "Make a video" → 720×1280 MP4). Details + gotchas in features.md.
- Checks: 1918 unit tests × 4 zones (44 new) + 11/11 release checks. Looked at 360×800: Letters in Midnight, Paper,
  Dot (list, draft, sealed, ready card, opening, read, drawer); film in Midnight and Clay (every scene, recording,
  ready-to-share); Log film card; Stats "Film" button. Headless video export: MP4 720×1280, 32.7 s, 5 MB.
- Fixed during the look: menu cap (Letters became a drawer row, not a tab); faint unselected date chips; bold letter
  text (Sora has no 400); backup-nudge banner over the film (film messages now in its own footer); ▶ emoji box.
- Native: `DaylogShare.shareFile` added to SharePlugin.java for the video share (daylog-native b83001d). Not in any
  build yet: the next native build after 123 carries it; until then the Play app hides "Make a video".
- Reddit drafts refreshed for v269 / build 122 (store/reddit-plan-2026-11.md); Kishore starts the warm-up today.

## 2026-11-23 (03:55) — web v269 LIVE (v268 styles + v269 first pattern / day-5 question)

- Deployed overnight on Kishore's go-ahead before sleeping ("Yes, deploy it and then test it… I give you the
  permission"). `deploy.sh --tag` passed every check, pushed both remotes, tagged `web-v269`. Both the push-triggered
  and the dispatched Pages runs then failed with the GitHub flake "No artifacts named github-pages" (this time BOTH
  failed, so the site stayed on v267); one re-dispatch of pages.yml succeeded and the live app.js/sw.js say v269,
  fonts/self/fraunces.woff2 and doto.woff2 serve 200.
- **Live test (04:00):** headless browser at 360×800 on the live URL: APP_VERSION v269, the What's-new popup shows
  the two new items to a returning user, Clay / Dot / Glass light / Glass dark each render the Log and open Recordings,
  no console errors. Android: the inbook emulator's Daylog (build 123) loaded the live site and showed the v269
  What's-new popup. Emulator stopped afterwards.

## 2026-11-23 (03:10) — v269 built: first pattern + day-5 question; review replies tooling; Play stats still 403

- **v269** (b3e79a0, on top of v268 styles): after the 3rd day logged by hand a one-time Log card shows the best mood
  day so far and what differed (sleep, habits ticked, deep work; at most 3 lines; a plain line if data is thin or flat).
  From day 5 after the first open (`dp.firstSeen`, new; existing users dated from their first entry) one card asks
  "What would make Daylog worth opening every day?"; Send opens the mail app prefilled (FEEDBACK_EMAIL, FEEDBACK_URL is
  still empty), Not now / Send = never again (`dp.checkin`). Both sit in the Log's top `fresh` slot, today only, one
  card at a time (landmark card, notification ask, tour each win). New flags are in BACKUP_EXCLUDED. 17 new tests;
  1874 × 4 zones + 11/11 checks; looked at both cards at 360×800 in Midnight, Clay, Glass. Not built: "time on top
  activity" in the insight (timelog shape is complex; add later if wanted).
- **Reviews:** `play.mjs reviews` / `reply <id> <text>` added (daylog-native 2446b9a). The API returned no reviews: it
  only shows reviews with text from the last 7 days. Older ones must be answered in Play Console ▸ Ratings and reviews.
  A session cron checks daily at 10:13 for 7 days and replies to new ones (Kishore: "Reply to every review. yea do it").
- **Play stats (AG-85):** still 403 at 03:30 on the reports bucket. Kishore must tick "View app information and
  download bulk reports" on the service account's ACCOUNT permissions tab; Google can take up to a day to apply it.

## 2026-11-23 (03:20) — v268 built: three new UI styles, Clay, Dot and Glass (NOT deployed yet)

- Kishore asked for styles in the spirit of Claude, Nothing and Apple; built as **Clay**, **Dot** and **Glass** with
  neutral names (details + gotchas in features.md "UI styles"). WHATS_NEW w33, bump → v268, tests 4 zones (1857) +
  11/11 checks green; looked at every new style at 360×800 (Log + picker, Glass light and dark).
- Found and fixed during the look: Glass frosted the Log top bar over the greeting; the forced date colour was grey on
  the night card; dot-matrix page titles were too big for long titles.
- Ran from the session schedule after the weekly usage reset. Kishore said before sleeping (00:57): "Yes, deploy it
  and then test it… I give you the permission", so the 03:47 job deploys after the 02:53 features job.

## 2026-11-22 (21:25) — Play demo video recorded on an emulator on inbook; recorder verified on Android 14

- Kishore: "inbook emulator". Set up user-level on the Windows laptop (no admin needed in the end: WHPX was already
  usable, so the queued reboot was dropped): `tools/inbook-emu/` has the setup, boot and demo scripts + README.
  Boot ~2 min, taps instant — the Mac could not do this.
- **Build 123 verified on Android 14 (x86_64):** installs, loads v267, first-run pages + tour, Recordings screen,
  RecorderService notification with a running timer, keeps recording on the home screen, Stop and save → a 1:30
  / 725 KB .m4a appears in the list. First native run of the recorder outside unit tests.
- **Video:** `docs/daylog-123-fgs-demo.mp4` (1080×2400, 103 s): start in app → timer → notification shade on the
  home screen → save. Pause/Resume via the notification is not shown (the collapsed notification hides its
  buttons; a second take mis-tapped). Good enough for the Play form. Kishore uploads it unlisted and fills the
  Foreground service permissions form (`store/play-fgs-microphone-123.md`), then the 123 internal upload is re-queued.

## 2026-11-22 (20:35) — second emulator attempt for the Play demo video: still unusable on this Mac

- Kishore asked to "use the emulator". Retried `ciena_phone` with hw.ramSize 1024 / 2 cores / host GPU, first at
  720×1600 (display never composed: screencap black, host-side `adb emu screenrecord` showed a stale launcher
  frame), then at the stock 1080×2400 (renders, but guest load 40–60 from host paging: a tap took up to 9 minutes
  to show, `input tap` landed as long-presses, uiautomator dumps timed out). Build 123 itself ran fine on
  Android 16 (installs, launches, loads v267 from the live site, onboarding shows). AVD config restored from
  backup; `hide_error_dialogs=1` and stay-awake remain set inside the AVD. Verdict unchanged: needs a phone, or
  an x86_64 emulator on inbook (admin: Windows Hypervisor Platform + reboot, ~2 GB download).

## 2026-11-22 (15:45) — v267 LIVE (Recordings); Play refused build 123 until the Foreground-service form is filled

- **v267 live** via board cmd 13 (`run 13`, Kishore). `deploy.sh` reported a failed Pages build, but that was the
  *dispatched* run hitting GitHub's "No artifacts named github-pages" flake; the push-triggered run 4 s earlier
  had already deployed. Live app.js / sw.js / index.html all say v267. Tag `web-v267` on both repos.
- **Build 123 → internal testing refused** (board cmd 14): Play accepted the bundle and the internal release, then
  the edit commit came back `403 You must let us know whether your app uses any Foreground Service permissions`.
  `play.mjs` deletes an uncommitted edit, so nothing changed on Play and versionCode 123 is still free. This is
  the Play Console ▸ App content ▸ Foreground service permissions declaration (`store/play-fgs-microphone-123.md`);
  it blocks even internal-testing uploads, and it wants a demo video — which needs build 123 running somewhere.
  Tried to make the video on this Mac's Android 16 emulator (`ciena_phone`, arm64, headless, host GPU, build 123
  sideloaded): unusable — the 8 GB host had ~100 MB free and 3.3 GB compressed, the kernel spent 60 % CPU paging,
  guest load sat at 45–50 and System UI kept ANR-ing. Stopped it. Internal app sharing is no way round either
  (Play re-signs those builds with its own key). **Path now:** Kishore sideloads `builds/Daylog-123.apk` on a phone
  he can reset (Sync now → uninstall → install), records the video, saves the form, then the internal upload
  is re-queued. `store/play-fgs-microphone-123.md` has the corrected order.

## 2026-11-22 (14:10) — v266 LIVE (hotfix + SEO sweep); v267 (Recordings) committed, deploy queued

- **v266 live** (Kishore: "deploy"): the stale-draft data-loss fix + Lamport-style stamps + the SEO claims sweep.
- Branch `recorder` merged into main (union merge on log.md), WHATS_NEW.v → `w32` (the Recordings item leads the
  popup), bump → **v267** (993edf1, pushed to origin only). Tests + 11 checks green on the merged tree.
  **Not live:** the auto-mode safety check blocked `deploy.sh` and the Play upload; both are queued on the
  board as cmd 13 (deploy v267) and cmd 14 (upload 123 to internal testing). Kishore runs them with `run 13` /
  `run 14`. Kishore's words: "do other things too i give the permission".

## 2026-11-22 (13:40) — recorder review fixes done; native build 123 built (NOT uploaded)

- Review of both halves: no audio-loss bugs; 1 medium (Android Auto Backup copied `files/recordings/` and
  would blow the 25 MB quota, silently stopping the app's whole cloud backup) + 8 low. All fixed: native
  `data_extraction_rules.xml` + `full_backup_content.xml` exclude `recordings/` and `dp_recorder.xml`; native
  60 s watchdog ends with reason `cap` (3 h) / `storage` (<30 MB) / `error` (writer stalled 30 s) plus a "Recording
  stopped" notice; remux keeps the .aac unless the .m4a is complete. Web: reconcile races, widget start always on
  today, Speak blocked while recording, reload guard, `removed:false`, Web Locks across tabs, missing-file rows,
  one start retry. Branch `recorder` @ 34c1d72 (1846 tests × 4 zones, 11/11 checks); native backup branch
  `recorder-native` @ 591b7b1.
- **Build 123** (versionName 83) = live native folder incl. the recorder: `builds/Daylog-123.aab/.apk`, signed
  with the same upload key as 122 (SHA256 14:4D:1F…), `sync.sh` → daylog-native main 1d0aef6, tag `native-123`.
- Play needs the Foreground service permissions form (Microphone) before review: exact answers and the video
  script in `store/play-fgs-microphone-123.md`. Ship order: v266 hotfix → merge `recorder`, deploy v267 → upload
  123 to internal testing → Kishore records the video + fills the form → promote 123 to production.

## 2026-11-22 (13:10) — recorder built on branches (web `recorder`, native in the live folder); NOT released

- **Web half:** branch `recorder` (pushed to origin; main merged in). Recordings screen, both engines, widget/shortcut
  `record` tap, transcript into the journal. 1816 tests. Details in that branch's log.md/features.md/RECORDER-SPEC.md.
- **Native half:** written straight into `daily-pulse-native/` (LongRecorderPlugin, RecorderService (FGS type
  microphone), RecordShortcutActivity, widget mic, manifest perms FOREGROUND_SERVICE(_MICROPHONE)). versionCode
  still 122. assembleDebug OK, emulator-tested. Backed up on `daylog-native` branch **`recorder-native`** (0af0595);
  `daylog-native` main still = released 122. Pre-change snapshot: session scratchpad `native-src-before-recorder.tgz`.
- **⚠ Any native build from the live folder now includes the recorder** and its microphone foreground service, so
  Play will require the App content ▸ Foreground service permissions form (Microphone, "Background Audio Access",
  description + a 30-60 s video) before review. Needed for 123 anyway.
- An independent review of both halves is running; ship order: v266 hotfix → review fixes → merge `recorder` →
  build 123 (Kishore's OK + the FGS form) → deploy web.

## 2026-11-22 (16:30) — Recordings web half: review fixes (branch `recorder`, NOT merged, NOT deployed)

Independent review: no audio-loss bugs; fixed its 8 items + Luxe wrap (3224dbd), each with a test that fails without
the fix (mutation-checked): reconcile skips finishing / list-`recording` ids and never forgets live records when
status() failed or a start is pending; widget start clears `_recFor`; 🎤 Speak refused while recording; reload
waits on a native stop; `removed:false` confirmed via list(); Web Lock per web recording (two tabs); native
records with no file marked "not on this phone"; `start_failed` retried once (300 ms); toasts for the native
side's new `storage`/`cap` reasons. 1846 tests × 4 zones, 11/11 checks.

## 2026-11-22 (13:30) — native recorder: review fixes (backup exclusion, native cap, safer remux)

- Auto Backup / device transfer now exclude `files/recordings/` and `shared_prefs/dp_recorder.xml`
  (`res/xml/data_extraction_rules.xml` for 12+, `full_backup_content.xml` for ≤11, wired in the manifest); all else
  backed up as before. Before: recordings went to Google backup, and ~50 min of audio blew the 25 MB quota, stopping
  the whole app backup (journal included).
- `RecorderService.watch()` every 60 s on the worker: ends with reason `cap` at 3 h recorded, `storage` under 30 MB
  free, `error` when 30 s of recording added no bytes (the ADTS writer dies silently on write errors). Plus an
  OnInfoListener for platform size/duration limits and a one-time "Recording stopped" notification for these endings.
- `remux` returns the copied payload; the .aac is deleted only if the .m4a holds at least that, and the copy is
  skipped (the .aac kept) when free space < source + 8 MB. Spec updated with the new reasons.

## 2026-11-22 (14:00) — long-form recorder, WEB half (branch `recorder`, NOT merged, NOT deployed, no version bump)

Contract: `RECORDER-SPEC.md` (branch root). Details: features.md ▸ Recordings.
- **Recordings screen** (`s-recordings`, `renderRecordings`), in ☰ Menu ▸ Your tabs (`recDrawerHTML`, fixed like Lift,
  not in navcfg) and a **Recordings** button beside 🎤 Speak under the journal (`recLogBtnHTML`; shows "● Recording
  m:ss" while one runs). Not called "Record": the Photos & voice card already has a Record button (voice notes).
- Two engines: native `LongRecorder` when present (feature-detected per method; `status()` + `list()` reconcile at
  start and on every return; `recorderState` drives Pause/Resume/Stop from the notification; final uri always from
  stop()/event/`status().recovered`/list(), never start()'s .aac), else MediaRecorder (24 kbps opus, 4 s slices to
  IndexedDB, wake lock re-asked on return, "keep Daylog open"). Three-hour cap with a ten-minute warning.
- Storage: own IndexedDB `daylog-rec` (stores `recs`, `chunks`), so backups/restore/History never see recordings.
  No dp.* key, nothing synced. Export toast, Storage row ("not in backups") and Delete everything say so; Delete
  everything also removes the native files (`recWipe`).
- Widget/shortcut `{action:'record'}`: routed apart in `drainWidgetActions` (`widgetRecordRoute`); mood taps go
  through `widgetTapsApply` unchanged; fresh tap (≤2 min) starts one recording, a stale one only opens the screen.
- Add transcript → `recTranscriptToDay` → `saveDraftNow` (flushAutosave first, loadDraft if the Log is on that day);
  saved again it replaces its own paragraph (`recJournalMerge`), emptied it takes it out.
- Verified: +116 tests (1816) × 4 timezones, every tools/check-*.mjs. Headless Chromium at 360×800 with a fake mic
  (oscillator → MediaStream; the browse daemon has no fake-media flags): record, pause/resume, a reload mid-recording
  came back as "saved after Daylog closed" (34.5 of 35.5 s), playback + ±15 s seek on the duration-less webm, rename,
  move day, transcript into the journal, share (download), delete + Undo; five styles looked right.
- **Not done / open:** never run inside the Play app or against the real plugin (only a fake shaped like the spec);
  a web-made recording cannot be shared from the Play app (DaylogShare is image/text only); History's day page does
  not list recordings yet.

## 2026-11-22 (12:30) — long-form recorder, NATIVE half (daily-pulse-native, build 123; not built for release, not synced)

Contract: `RECORDER-SPEC.md` (updated with everything below; the web half reads it).
- **Plugin `LongRecorder`** (`LongRecorderPlugin.java`, registered in MainActivity) over **`RecorderService.java`**
  (foreground service, `foregroundServiceType="microphone"`, + `FOREGROUND_SERVICE` / `FOREGROUND_SERVICE_MICROPHONE`).
  start/pause/resume/stop/status/list/remove/share + event `recorderState`. Rejections are `reject(msg, code)`:
  invalid, permission, busy, exists, storage (<50 MB), start_failed, not_recording, empty, not_found, share_failed.
  All recorder work on one worker thread; nothing blocks the main or Capacitor plugin thread.
- **Container: ADTS `.aac` while recording, copied (no re-encode) into `.m4a` on stop** (MediaExtractor → MediaMuxer;
  the copy is refused, and the .aac kept, if it would hold <97% of the source). ADTS survives a killed process
  (OEM killer, Android's active-apps "Stop", crash, power off); .m4a gives exact duration, seeking and works with
  every transcriber. The `uri` from start() is the .aac; the final one comes from stop()/the ending event/list().
  A recording cut short is finished on the next status()/list() (`status().recovered`, event reason `recovered`),
  from a `dp_recorder` SharedPreferences record written with commit(). Mono AAC-LC 44.1 kHz 64 kbps ≈ 29 MB/h.
- Notification (channel `dp_recorder`, id 912, LOW): system chronometer = recorded time; Paused shows "Paused at
  m:ss"; Pause/Resume + Stop; re-posted if swiped away (Android 14+ allows that); never shows the title.
- Android 14+: started with startService + startForeground(type MICROPHONE) only from the visible app; a refusal
  rejects `start_failed` with no crash (startForegroundService would risk the 5 s crash). START_NOT_STICKY.
  Swiping from Recents keeps recording (onTaskRemoved saves state). No app wake lock (Play's wake-lock vital).
- **Shortcut "Record"**: `res/xml/shortcuts.xml` → non-exported trampoline `RecordShortcutActivity` (own
  taskAffinity, Theme.NoDisplay) → `WidgetBridgePlugin.queueTap(ctx, "record")` + widgetTap, then MainActivity
  comes forward without the reload a static shortcut's CLEAR_TASK would cause.
- **Widget mic** (`w_mic`, `widget_mic` + `widget_mic_bg`) in all three layouts: full = top right of the header
  (28dp with -4dp margins, row height unchanged), compact/narrow = 32dp after the faces. Token-checked
  `WIDGET_RECORD` intent → `{action:'record'}`. Mood faces unchanged; at 3x1 minimum the faces are ~27dp wide.
- FileProvider: `file_paths.xml` + `<files-path name="recordings" path="recordings/">`; share names the file
  `<title>.m4a` via a hard link (copy if refused) in `cache/recshare/`.
- Verified: `:app:assembleDebug` succeeds; javac -Xlint and Android lint report nothing in the new code (lint's 28
  errors are old: HealthReader java.time NewApi, requestPinAppWidget). No phone attached; **API 36 emulator
  (`ciena_phone`) run, debug APK uninstalled after**: start → busy → pause → resume → stop gave a valid .m4a
  (afinfo: AAC mono 44.1 kHz 64 kbps), events at every step, list/share/not_found/invalid OK, share sheet opened
  with the named copy (the hard link was refused there; the copy fallback ran); crash recovery (planted cut-short
  .aac + live record) → `status().recovered` once, .m4a 46.8 s; mic failure → `start_failed`, nothing left behind;
  widget intent with a wrong token queues nothing, right token and the shortcut trampoline (launcher flags) each
  queue `{action:'record'}` + widgetTap with no WebView reload. The emulator was starved by host swap (dropped
  audio: 123 s wall time gave 47 s of audio; its system_server watchdog-restarted once), so timings mean nothing.
  NOT tested: a real phone, the notification's buttons, the widget drawn on a home screen, a real launcher
  long-press, OEM battery killers, stop() time on an hour-long file.
- **Play: before build 123 can go to review, Kishore fills App content ▸ Foreground service permissions**
  (microphone ▸ "Background Audio Access", description, impact if deferred/interrupted, a video link showing a
  recording started in the app). versionCode NOT bumped; `daylog-native-backup/sync.sh` NOT run.
## 2026-11-22 (12:55) — HIGH data-loss bug found in live v265, fixed on main (needs "deploy")

Adversarial review of the v265 per-field sync (repro harness + scenarios in the session scratchpad `review/`).
- **HIGH (live):** `syncHealth` saved the GLOBAL Log draft into today. The draft is `{}` after a cold start on a
  non-Log default tab (only `openToday`/a changed pull/habit or notification taps load it) and still yesterday's
  after midnight with the Log off screen. With `fieldAt` a missing field is a removal, so the day's mood, journal
  etc. were deleted on every phone and the Sheet (v264 lost them only on that phone; a single phone loses them
  in both). **Fix:** `syncHealth` decides from the stored day and saves a fresh copy of it (and never overwrites a
  stored sleep value); plus a general guard, `draftRebase` in `saveDraftNow`: `loadDraft` records the stored day
  each draft came from (`_draftBase`, a WeakMap) and every field/habit the draft has not changed since then takes
  the day as stored now. Also fixes **two tabs of one browser** (tab 1's mood tap deleted tab 2's journal) and the
  **midnight rollover** variant. Drafts not made by `loadDraft` (widget, Lift, gym…) have no base and save as is.
- **Clock skew:** `entryFieldStamp`, `entryAutoSet`, `habitTouch` stamp `max(now, old + 1)` so an edit made after
  seeing a value wins even on a phone whose clock is behind. The fuzzer oracle now reads the app's own
  `fieldAt`/`habitsAt` for day fields/habits (it used the writer's skewed clock and flagged the correct result).
- Rollout-only effects accepted: a v264 phone counts a day holding only `fieldAt` as logged; v264 edits can lose
  to v265 stamps until every phone updates.
- Tests: section 8 in the two-phones block (never-loaded draft, two tabs, rollover, skew); 4 fail with the rebase
  commented out. 1707 × 4 timezones, 11/11 checks, `STRICT=1 SEEDS=200` fuzz green. Reviewer's scenarios s1/s3/s4/s5
  all correct on main.

## 2026-11-22 (13:00) — SEO pages: iOS, Sheet-sync and habit-count claims removed (branch `seo-sweep`, NOT merged, NOT deployed)

Closes the open item from the landing-refresh entry. A scripted sweep (counted exact-string rules; nothing
written unless every count matched) changed 140 files: 128 factory pages, 8 `daily-pulse-vs-*`, use-cases.html,
llms.txt, and the generator inputs `factory-data.json` + `copy-cache.json`.
- **iOS:** `operatingSystem` "Android, iOS, Web" → "Android, Web" (128 JSON-LD blocks); comparison Platform row
  "Android, iOS, web" → Android (Google Play) + any modern browser, no iOS app, add to the iPhone home screen (8).
- **Sheet sync:** new users are not offered it (`SHOW_SYNC = !!s.syncUrl`; only reconnect doors for old users),
  so it is gone from the one-liner (→ "private on your device, with no account"), the offline / private FAQs
  (→ export a backup file; no account, no Daylog server), "Private by default", the comparison rows/FAQs
  (→ backup or CSV export) and 10 hand-written persona lines. It also said "one-way"; the sync is two-way.
- **Other:** "10-habit checklist" / "up to ten habits" → a checklist of your own habits (4 starters, no cap);
  two "lock screen" claims dropped; llms.txt privacy line no longer says the Sheet is the only network feature
  (ntfy too) and points to the privacy policy. Kept: sheets-setup.html, privacy.html, the photo pages' "not sent
  to the Sheet" lines. Rules + a lint grep in distribution.md ▸ Rules.
11/11 checks, 1700 unit tests (UTC), sitemap check, 264 JSON-LD blocks parse; 3 pages looked at 360 px.

## 2026-11-22 (12:10) — web v265 DEPLOYED (Kishore: "deploy")

Live and confirmed (app.js, sw.js, index.html all v265; tag `web-v265` on both repos). Contents: per-field day
sync (`fieldAt`), gym re-derive after a pull, persisted `dp.tlDirty`, stale-draft reload after a pull, the 9
review fixes, midnight timebox "now" + coverage never over 100%, landing refresh. One WHATS_NEW line added to w31
("Two phones, field by field") without bumping `WHATS_NEW.v` (fixes don't warrant a popup). Play production track
shows 122 "completed" (the API doesn't say whether Google's review has finished). Metrics bucket still 403.
Started on branches (not merged): recorder (web + native, spec in the `recorder` worktree's RECORDER-SPEC.md),
an adversarial review of the v265 sync, and the SEO-page claims sweep (`seo-sweep`).

## 2026-11-22 (04:50) — the 4 fuzzer sync bugs fixed (main, NOT deployed); one extra guard added in review

Helper branch `sync-fixes` merged: per-field day stamps `fieldAt` (`entryFieldStamp` in DB.putEntry/liftWrite,
`mergeFields` in the pull; unstamped sides fall back to `updatedAt`), `gymRederive` after a pull, `dp.tlDirty`
persisted so a kill before the re-sum can't strand a summary. Fuzzer `KNOWN` is empty; STRICT runs pass.
**My review found a hole and closed it:** removals now travel, so a stale Log draft saved in the background
(syncHealth saves the global draft while the Log is off screen) deleted the other phone's journal — reproduced
in a test (fails without the fix), fixed by `loadDraft()` after any pull that changed data (63d023d).
1700 tests × 4 timezones, 11/11 checks, STRICT fuzz 200 seeds green. Known limit: during rollout an older app's
edits don't stamp `fieldAt`, the same weakness habitsAt/autoAt have.

## 2026-11-22 (06:30) — the four fuzzer sync bugs fixed (branch `sync-fixes`, NOT merged, NOT deployed)

- **day-lww-stale-save + day-lww-gap-fill:** every day field (not habits / ENTRY_AUTO / updatedAt) has its own
  stamp `fieldAt[field]`. `entryFieldStamp(prev, next)` in `DB.putEntry` and `liftWrite` diffs against the stored
  day (changed/removed → now; unchanged keeps its stamp; first save since stamps → the day's old updatedAt).
  `mergeFields` merges per field, unstamped side falls back to its updatedAt (as `mergeAuto`).
- **gym-count-not-rederived:** `gymRederive(days)` after a pull, for days whose gym ticks the pull changed.
- **summary-stale-after-kill:** dirty days also kept on disk in `dp.tlDirty` (BACKUP_EXCLUDED), taken by
  `syncTimelogNow`, re-summed at start-up when present.
- Fuzzer `KNOWN` is empty; `STRICT=1` passes 300 seeds (1–300) and 600 (5000–5599); plain 500 passes.

## 2026-11-22 (04:00) — the 9 review findings fixed + sync fuzzer merged (main, NOT deployed)

- **review-fixes** (helper; each finding test-first, one commit each): #5 today's "Log my day" kept when
  rescheduled in the last minute; #2 saveDraftNow copies-or-deletes ENTRY_AUTO + autoAt from the stored day; #3 the
  ask card waits for Android's answer — a refusal no longer spends `dp.notifAsk` or says "Reminder set", and an
  existing "Log my day" is reused (an alarm-mode one becomes a notification); #4 sample days/blocks ignored by
  nudgeInput/lastActiveDay; #6 tip ask reachable on 122+ (combined rating budget); #1 replayed notification
  presses ignored (`dp.notifDone`, last 50, BACKUP_EXCLUDED); #7 a second "Log my day" rings as a normal reminder;
  #8 Health Connect sleep fill saved only into a day already logged by hand; #9 `updateTimeSummaries(days)`:
  one pass, one read, one write — 3 years of data 4.1 s → 0.07 s, identical output. Not done: phones in different
  time zones still overwrite each other's summaries.
- **sync-fuzz**: `tools/check-sync-fuzz.mjs` (50 seeds, ~8 s; in deploy.sh and CI; `SEEDS=500`, `STRICT=1`,
  `SEED=n TRACE=1`). Found 4 sync bugs → roadmap.md (not fixed).
1662 tests × 4 timezones, 11/11 checks on main. With the time fixes + landing refresh, ships as v265 on "deploy".

## 2026-11-22 (00:05) — review of v260..v264: 9 findings, NOT fixed yet (fix next session)

Helper review (read-only; scratch repros in the session scratchpad). Ranked:
1. Notification mood button REPLAYS on a later cold start (launch intent re-delivered; `onNudgeAction` ~13659):
   stray toast, or an old mood saved to today. Fix: remember handled `notifId|extra.day|actionId`. PLAUSIBLE.
2. Deleted time summary comes back from a stale Log draft (`saveDraftNow` ~2986 copies ENTRY_AUTO only when the
   stored entry has them). Fix: copy-or-delete each ENTRY_AUTO key + autoAt from the stored entry. CONFIRMED.
3. Ask card toasts "Reminder set" when permission is denied, and spends `dp.notifAsk`. Re-check after the request. CONFIRMED.
4. Sample data counts as logged days in `nudgeInput`/`lastActiveDay` (recap from demo rows). Filter `.sample`. CONFIRMED.
5. Today's "Log my day" dropped when rescheduled in the minute before (`at <= now + 60000`, ~13579). Use `<= now`. CONFIRMED.
6. Tip ask never appears on build 122+ (rate card returns early, `asks` never grows). Settle on combined budget. CONFIRMED.
7. Two synced "Log my day" reminders: only one rings. Exclude only the one nudgeInput picked, by id. PLAUSIBLE.
8. Health Connect sleep fill makes `loggedByHand` true for Sheet users. Persist fill only if already hand-logged. PLAUSIBLE.
9. Time re-sum slow with years of data (3 y ≈ 7–9 s on a Mac); phones in different time zones overwrite summaries.
Clean: planner DST/midnight, ids, widget taps, onboarding exits, recap weekdays, rating budget math.

## 2026-11-22 (00:00) — merged to main, NOT deployed: time-tracker fixes + website refresh

- `time-fixes-2` (helper, reviewed): midnight time boxes are "now" (`tbLive`; last night's block leads Today as
  "● now · since yesterday"); day totals use the union of blocks (`coveredMs`, `actTotalsMs`): Stats coverage
  was 250% / "60h" on an overlapped day, the same activity counted twice in summaries and in the Log's sleep /
  deep-work fill-in. +25 tests (1620). No phone-width browser look yet (the visible change is the Today label).
- `landing-refresh` (helper, checked at 360/1280 px): "Widget & reminders" section, lifelog title/meta, meals
  card, two-screen setup; small fixes in lifelog-app.html, guide.html (old Play title, "Health Connect coming
  next"), llms.txt. **Open:** 136 factory pages claim "Android, iOS, Web" in structured data (never claim iOS)
  and pitch Sheet sync that new users can't see — a sed sweep, not done.
4 timezones + 10/10 checks on main after both merges. Ship as v265 on Kishore's "deploy".

## 2026-11-21 (23:40) — build 122 uploaded to Play production; Hindi listing drafted

- Kishore: "upload 122". `play.mjs upload builds/Daylog-122.aab --track production --name "122 (82)"`, same notes
  as 121 (most phones go 120 → 122). `status`: production = 122. In Google review.
- `store/listing-hi-IN-draft.json` + `listing-hi-IN-notes.md` (helper): title `Daylog: डायरी, मूड और आदतें` (27),
  short 77, full 3846; says on line 2 that the app's screens are English. NOT published — needs Kishore's call
  (the app itself is English-only) and a native speaker's read (questions in the notes, §6).
## 2026-11-22 — Sync fuzz harness (branch sync-fuzz, not merged): four known sync bugs found

`tools/check-sync-fuzz.mjs` + `tests/sync-fuzz.js` (ported from the parked agent-ae6722… WIP onto v264): 2–3
phones, fake Sheet (last push wins), fake clock with skew, seeded random edits through the real save paths and
random sync orders (late pull replies, stale pulls, offline, out-of-order pushes); then every phone syncs and it
checks converge / no-loss / no-zombie / dup-id / derived / settle / quiet. Failing seeds shrink to minimal repros.
Wired into deploy.sh and CI; known bugs are reported, not failed (`STRICT=1` fails them). Found, NOT fixed:
1. **day-lww-stale-save** — mood/journal share one `updatedAt`; a save of the day on a phone that has not pulled
   (most often one Habits-screen tick → saveDraftNow) carries its old mood/journal over the other phone's newer
   typing. Repro: C types journal; A (not pulled) ticks a habit on that day → journal lost on all phones.
2. **day-lww-gap-fill** (3 phones) — the day merge fills a field the newer copy lacks from the older copy but
   stamps it with the newer `updatedAt`, so it then beats a later edit on the third phone. Repro: A mood=4,
   B mood=10 (neither pulled), C ticks a habit on that (to C, empty) day → mood 4 everywhere.
3. **gym-count-not-rederived** — gym ticks merge per tick, but `workoutsDone`/`workoutDetail` are not re-derived
   after a pull (v263 did this for timeSummary only): A ticks e1, B ticks e2 → day holds 2 ticks, count says 1.
4. **summary-stale-after-kill** — deleting a day's last block and closing the app within 1.5 s (before
   syncTimelogNow) loses `_tlDirty`; the emptied day keeps its old timeSummary on every phone.
Bite proof: 9 of 10 injected merge bugs caught in 40 seeds; the list half of `remoteBehind` survived 600 seeds.

## 2026-11-21 (23:30) — Play listing approved and live; build 122 upload waits for Kishore's OK

Public Play page (fetched 23:28 IST): title "Daylog: Lifelog, Mood & Habits", the sunset icon, the new
description (mentions the home-screen widget), "Updated on 21 Nov 2026" — so the listing change and, most
likely, build 121 are approved. Reports bucket found from the developer id in the notes:
`pubsite_prod_5724262917689037597` (saved in daylog-native-backup/play-config.json); it answers 403 for now,
i.e. the new "download bulk reports" permission had not propagated yet (Google says up to a day). Uploading 122
was stopped by the session's safety check: a production upload needs Kishore's explicit OK for that build.
## 2026-11-21 — Time review's last two bugs fixed on branch `time-fixes-2` (NOT merged / NOT deployed)

- **Midnight time boxes are "now":** `tbLive(b, now)` — an end before the start (23:00–01:00) ends the next
  morning; equal start/end is an empty block, not 24 h. After midnight the Today view lists last night's
  block first while it is still on ("● now · since yesterday"). `timeboxHTML(now)` takes the moment for tests.
- **Overlapping blocks count once:** `coveredMs(clips, lo, hi)` (union, clamped) and `actTotalsMs(clips)`
  (per activity: the SAME activity's overlaps once; DIFFERENT activities over one hour each keep it — only
  day totals are a union). Used by Stats coverage % + tracked h (was 250% on a doubled day), the Time
  screen's Tracked/untracked line, `updateTimeSummary`, `trackedHours`/`trackedSleepHours` (Log fill-in),
  the day page, Best days, both reports, the month wrap-up and compare-periods.
+25 tests, written first (on old main 16 fail: 14 asserts + 2 "helper missing"). Closes the Nov 2 Time review.

## 2026-11-21 — v264 LIVE (tag web-v264): rating sheet web side

Deployed on Kishore's "deploy". Only change since v263: the in-app rating code (features.md ▸ Rating asks), inert
until build 122 is installed. No What's new item (nothing visible to announce). Build 122 upload waits for 121's approval.

## 2026-11-21 — Reddit launch plan written (store/reddit-plan-2026-11.md)

Kishore asked for exact subreddits and exact posts that won't get him banned. A helper wrote the plan; I checked it
(no blanks, 11 distinct referrer links, accurate claims: no "without opening the app", no sync mention since
`SHOW_SYNC` hides it). Reddit blocked every automated read, so no rule is verified first-hand: the plan has a
2-minute sidebar check before each post. The r/SideProject draft shares real numbers (200+ installs, 47%
conversion, ~9 visitors/day); Kishore decides whether to publish those. distribution.md ▸ Reddit launch.

## 2026-11-21 — Play in-app rating sheet: native 122 built, web side on main (NOT deployed / NOT uploaded)

Kishore said yes to asking happy users for a rating. A helper built it; I reviewed and merged:
- **Native 122 / "82":** `InAppReviewPlugin.java` (`request()` → requestReviewFlow + launchReviewFlow, never
  rejects), registered in MainActivity, `com.google.android.play:review:2.0.2`. `builds/Daylog-122.aab/.apk`,
  cert SHA-256 144d1f76…d728 (same as 121), 0 .so, no new permissions; backup commit 47ea4aa, tag native-122.
- **Web (merged 29a77be):** `maybeAskReview` and friends — see features.md ▸ Rating asks.
- **My change on top:** the app already had a rate card (`maybeAskForReview`, `dp.rateAsk`) that promised "at
  most twice, ever"; with both, one person could be asked 4 times. Now one budget of two across both, none
  after a tap on Rate, and the card stands aside when the plugin exists. +5 tests.
1595 tests × 4 timezones, 10/10 checks. Web side is inert without the plugin, so it can deploy before 122.
**Upload 122 only after 121 is approved** — a new production upload replaces the release under review.

## 2026-11-21 — Play title + descriptions changed by API (1-month experiment); metrics log started

Kishore: push the ASO text now, log the metrics locally, roll back after a month if it underperforms.
- Saved what Play served first: `store/listing-live-before-2026-11-21.json` (title `Daylog: Habit Tracker & Mood`).
- Pushed `store/listing-new-2026-11-21.json`: title `Daylog: Lifelog, Mood & Habits`, short + full from
  `aso-2026-11.md`, updated for v263 (widget + notification buttons as "New", Memories, meal planner, five looks).
  Read back from the API: 30/30, 80/80, 3575/4000. Under Google review.
- `store/metrics-log.md`: experiment notes, rollback command, judge date 2026-12-21, and the Nov 21 baseline row.
- Reading metrics automatically: the Reporting API is not enabled on project `daylog-publish` and only gives
  vitals anyway. Installs/uninstalls/active devices/store visitors come from the bulk-report bucket:
  `play.mjs metrics` is written and its UTF-16 CSV parsing tested, but it needs Kishore to (1) give
  daylog-publisher "download bulk reports" access and (2) paste the bucket's Cloud Storage URI. DAU/MAU stay Console-only.

## 2026-11-21 — v263 LIVE (tag web-v263): two-phone time summary fixed

Kishore: "fix the two phone time bug". The bug the Nov 2 review flagged (a timer re-sum bumping
`updatedAt`, so a stale phone's mood won) was already fixed in v257 (`autoAt`); memory still called it
open. What was still wrong, both reproduced in tests that fail on the old code:
- **Both phones track the same day before syncing:** the blocks merged, but the summary was the one
  written last, so it lacked the other phone's activities until a block changed again. Now a pull
  re-sums each day whose blocks it changed (`timelogChangedDays`, at the end of `applyRemoteState`).
- **Deleting the last block of a day** (on either phone) left its summary for good. Now
  `updateTimeSummary` drops it with an `autoAt` stamp (the deletion syncs; the Sheet cell blanks),
  and `DB.saveTimelog` records changed days in `_tlDirty` so emptied/moved-from days get re-summed.
Deployed on Kishore's "deploy"; deploy.sh confirmed app.js, sw.js and index.html all serve v263. What's new: one line
added as item 4 of w31 (no new popup for a small sync fix).
+15 tests (two-phone cases 5–6, helper cases). 1572 × 4 timezones, 10/10 checks. No UI change, so
no browser check. Still open from that review: midnight time boxes never "now"; coverage >100% with
overlapping blocks. architecture.md ▸ "Day fields other screens fill in".

## 2026-11-21 — Play phone screenshots replaced with store/brand/out/store-1..8 (by API)

Kishore: "screenshots too". `play.mjs set-image phoneScreenshots store-1-memories … store-8-private` (1080×1920,
8 files); `images` afterwards lists the 8 local sha256s in order; production still 121. The 3 tablet screenshots
(sevenInch/tenInch) are still the old set — nothing new was made for tablets. Under Google review like the icon.
Also at 19:50 Kishore said stop; two background agents (v262 bug review, fix-time clobber fix) were started and
stopped unfinished — nothing from them landed.

## 2026-11-21 — Play listing icon + feature graphic replaced with the sunset brand (by API)

Kishore: "update the logo too … OK do it". The store still showed the old pulse-line icon and the old "Habits,
mood & screen time" feature graphic. `play.mjs set-image icon store/brand/out/play-icon-512.png` and
`set-image featureGraphic store/brand/out/feature-graphic.png`; `images` afterwards shows both with the local
files' exact sha256 (ba7a2843…, 699c0006…). Each was its own committed edit; listing changes go through Google
review. Production track still 121 afterwards. **Left alone:** the 8 phone screenshots (an older design set,
no logo in them) and the 3 tablet ones — `store/brand/out/store-1..8` is the newer set, swap only if Kishore asks.

## 2026-11-21 — native 121 uploaded to Play production (first upload by API)

Kishore picked "production, everyone at once" over a 20% rollout or internal first. `play.mjs upload
../builds/Daylog-121.aab --track production --name "121 (81)"` (bundle sha256 7ab5d72f… = the gradle output).
Play accepted versionCode 121; commit went through without `changesNotSentForReview`, so it was sent for
review automatically. `status` afterwards: production = 121 completed. The API says "completed" while Google is
still reviewing — it reaches phones after review. Release notes: widget, mood from the notification, Sunday
recap, quicker setup. Not yet verified on a real phone: the widget and the notification mood buttons.

## 2026-11-21 — Play API upload works: `daylog-native-backup/play.mjs`

Kishore: "you don't have direct access to upload this?" … "I think I have already done it". He had: a prior
session created service account `daylog-publisher` and committed its key to `daylog-native-backup/signing/
play-publisher.json` (2026-10-14) but never wrote an uploader. Wrote `play.mjs` (no deps: JWT → token →
androidpublisher v3 edits). `status` verified the key: **production = 120** (so the Nov 15 release was 120),
alpha = 110, internal empty, **121 not uploaded**. play-store.md banner updated with the commands.

## 2026-11-21 — v262 LIVE (tag web-v262); Kishore uploads native 121 next

Deployed on Kishore's "deploy" (he then uploads `builds/Daylog-121.aab` himself). deploy.sh passed every check and
pushed both remotes + tags, but **the Pages build failed on GitHub's side** ("No artifacts named github-pages were
found" — both the push-triggered and the dispatched run, same minute). Re-dispatching `pages.yml` once fixed it
(run 44902647643, success); the live app.js, sw.js cache and index.html `?v=` all say v262. Pitfall worth
remembering: that artifact error is a GitHub flake, not our build — re-dispatch before debugging anything.

## 2026-11-21 — v262 + native 121 BUILT (NOT deployed / NOT uploaded): the daily-users push

Kishore: "there are lots of tokens, can you use that to build it" (the DAU plan in roadmap.md). Built in parallel,
merged one at a time into main:
- **Mine (notifications):** 🙂/😐/😕 mood buttons on every log notification (`NOTIF_MOODS`, `applyNotifMood`);
  Sunday "Log my day" = week recap (`weekRecapCopy`); one-time Log card after the first real log asking for a
  reminder / to switch notifications on (`notifAskKind`, `dp.notifAsk`). features.md ▸ Alarms & notifications.
- **Agent: onboarding 2 steps (was 4), tour 4 steps (was 8).** Style picker and add-your-own rows left onboarding.
  features.md ▸ Onboarding. Open question for Kishore: keep the style picker out?
- **Agent: home-screen widget**, native build **121 / versionName 81** (`builds/Daylog-121.aab/.apk`, same signing
  cert as 120, no .so files, backed up + tagged `native-121`). features.md ▸ Home-screen widget.
- What's new w31 (widget, log from the notification + Sunday recap). APP_VERSION v262.
Verified: 1557 unit tests × 4 timezones, every tools/check-*.mjs; agents checked onboarding at 360/412 px and the
widget's web side at 412 px with a fake plugin. NOT verified: the widget on a real phone; the notification buttons
on a real phone. **Order:** deploy web v262 first (or together), then upload 121 — otherwise widget taps wait in the
native queue until the web side arrives.

## 2026-11-21 — v261 LIVE (tag web-v261): come-back nudges + smarter "Log my day"

Deployed on Kishore's "deploy" 2026-11-21; deploy.sh confirmed the live URL serves v261 (app.js, sw.js, index.html agree).
Not yet confirmed on a phone that the notifications fire.


Kishore, after the Play stats (DAU ≈ 16% of MAU, uninstalls +60%): "push the notification 1 day after… it needs to
trigger them to open it"; "we need to increase the every day users". Found two leaks: the daily "Log my day"
reminder was only scheduled 7 days ahead (on each open), so a user who stopped opening heard nothing after a week;
and the come-back nudge fired once (day 2) and never again. Now one planner, `nudgePlan()` (features.md ▸ Alarms &
notifications): the reminder's next 7 days with day-to-day copy, skipped today once logged by hand; come-back
nudges at day 1 (new users) or 2, then 5, 10, 20, 30; one per day max; every tap opens the Log. Web-only, no Play
build needed. Settings row renamed "Come-back nudges" (it used to promise "nothing else ever"); What's new w30.
Limits worth knowing: nothing can reach someone who never opened the app or never granted notifications
(Android 13+): permission is asked only at the end of onboarding when the reminder box is ticked.
Verified: 1446 unit tests × 4 timezones (24 new), every tools/check-*.mjs. NOT checked in a phone-sized browser
(the browser step was blocked by the session's safety check); the visible change is one Settings row's text and
one What's new item.

## 2026-11-21 — Play Console snapshot (Oct 23 – Nov 19) + the "16 KB devices" warning

From Kishore's screenshots of the Play Console dashboard (28 days vs the previous 28):
- Device acquisitions 127 (+59%), first opens 73 (+38%): only ~57% of new installs open the app.
- Total installs 232 (+122), active devices ~82: about 35% of everyone who ever installed still has it.
- DAU 18.2 avg, MAU 113: DAU/MAU ≈ 16% (a daily log should aim for 30%+).
- User loss 2.96/day (+60%) against 4.61/day acquisitions.
- Store listing: 8.6 visitors/day, 47.1% conversion (+15.3 pp). The listing converts well; traffic is the limit.
- Rating 5★. Crash and ANR rates show "Data unavailable" (too few users). Revenue ₹50 (first tip).
- Latest production release dated 2026-11-15, 100% rollout, 63 installs, 62.4% install base
  (which versionCode it was is not confirmed yet; build 120 is the likely one).
- **"Your app may crash on 16 KB devices" does not apply to our builds:** none of them contains any `.so`
  native library (checked every .aab/.apk in `builds/` 113–120 and the old TWA build in
  `daily-pulse-android/`). 16 KB page alignment only matters for native libraries. If the warning
  stays, open it in Play Console to see which versionCode it names; it is probably an old bundle.

## 2026-11-16 (evening) — v260 LIVE (tag web-v260): blink fix + greeting on any opening tab

- **Every screen blinked once** ~0.8s after opening (Kishore, on his Realme RMX3231). Cause: v259's
  entrance put `.enter` on the screen with `.screen.enter { animation: none }`; removing the class at
  900ms re-armed `.screen.on { animation: fade }`, so the whole screen replayed its fade from opacity 0.
  Fix: `screenRise(sec)` marks the screen's top-level children `.rise` once, after the render, and
  `.screen.on { animation: none }` for good. Proven on the phone (Chrome over adb reverse + CDP):
  live v259 showed `fade` with screen opacity 0.00 on every screen; the fix shows none, and no child
  ever drops back below 0.5. Screen recordings agree (no frame change at +0.8s). gotchas.md ▸ CSS.
- **Greeting on any opening tab** (Kishore: "what if the user sets another first screen?"):
  `homeGreetHTML`/`homeGreetSync` put a compact hero (date, greeting, today's % as a ring button
  that opens the Log, streak) in `#home-greet`, outside the screens, only on the `defaultTab()`
  screen when that is not the Log. 7 unit tests.
- Deployed on Kishore's "deploy". Verified after deploy on his phone: live site in Chrome (CDP probe: no
  screen animation, opacity stays 1.00 on 6 screens) and the real Daylog app (Settings shows v260;
  screen recordings of Stats/Time/Focus/Log taps: no frame change later than 0.4s after navigation).
- Tests ran on **inbook** (repo cloned to `C:\Users\gskee\projects\p\daylog\daily-pulse-app`;
  in PowerShell use `npm.cmd`, not `npm`, since script execution is disabled).

## 2026-11-16 — v259 LIVE (tag web-v259): Lift, Meals, premium look (two rounds)

Kishore (2026-11-15): "the UI is not modern… we need to wow the users"; "if the mood feels low give
them things to do"; "we may can have the meal planned". Four worktree agents, merged one at a time:
- Lift (low-mood support) and Meals (planner, shopping list, Today's meals on the Log): entries below.
- Visual pass round 1: greeting hero, gradient ring, colour mood field, tick pop, floating frosted nav,
  Stats/Habits polish (CSS block at the end of styles.css).
- Round 2: the top of the Log is ONE hero panel (date chip holding #log-date, greeting, ring, sleep and
  deep-work tiles, streak/week line); On this day is a swipeable mood-tinted strip; an empty Tasks
  section is a slim "+ Add a task" row. Past day: "Editing Friday" + Back to today.
- Mine: Search finds planned meals (and the planned name after a swap); What's new w29; bump v259.
Verified: 1412+ unit tests in 4 timezones, every tools/check-*.mjs, browser at 412 and 360 px (no
overflow, no console errors). Meals stays `adv` (☰ ▸ More features) because of the ≤9 fresh-install
destinations rule. Deployed on Kishore's "deploy" 2026-11-16; deploy.sh confirmed the live URL serves v259.

## 2026-11-16 — Log hero round 2 (branch worktree-agent-a8d33da650b032e09, NOT merged/deployed)

Kishore: "not a polished wow UI". The top of the Log was 4 cards (greeting, ring card, tall On this day
card, date pill + Sleep/Deep work figures) and said the date twice. Now ONE panel, `logHeroHTML(tiles)`:
eyebrow date + "Today ▾" chip (holds `#log-date`), greeting, the ring beside the glance tiles (still
`[data-gl]` tap-to-edit; the pickers open as `.card.gl-edit` right under the hero), streak + week line
in `.lh-foot` (`logHeroFootHTML`, refreshed by `refreshTodayRing`). Past day: "Editing Friday", the chip
shows the day, `[data-lh-today]` "Back to today" fires the normal date change. Section rules: `ring`
draws nothing in place — it is in the hero whenever shown, whatever its order; `core` keeps only scale /
plain-number fields as `.card.core-more`. On this day = scroll-snap strip of mood-tinted `.otd-c` cards
(all 4 marks, not 2). No tasks = `.task-slim` "+ Add a task" row (same ids; TOUR step targets it).
While the hero is on screen the top bar is click-through and hides its flame badge. CSS: one block at
the end of styles.css, per-style `--hx-*` tokens; Midnight is a night-sky panel in light AND dark.
Verified: 1412 tests × 4 timezones, every check, shots in all 6 looks + past day / ring hidden / fresh
install / 360px. No version bump, no WHATS_NEW item (add when merging).

## 2026-11-15 — Lift: low-mood support (branch worktree-agent-a42815294431461c7, NOT merged/deployed)

Kishore: "if the mood feels low we need to give them some kind of things like that". Built as a new
screen `lift` (features.md ▸ Lift). A low mood on today's Log shows a warm card under the mood grid
(Log section `lift`); the drawer always has a "Lift" row. No new dp.* key: `entry.lift = {did, hide}`.
Talk to someone lists Tele-MANAS (14416 / 1-800-891-4416) and findahelpline.com. 46 unit tests.
Verified at 412px in midnight light/dark, paper, luxe, aurora, bloom. Not in WHATS_NEW yet.

## 2026-11-15 — Meals: weekly planner, shopping list, Today's meals on the Log (branch, NOT merged)

Built in worktree branch `worktree-agent-a7d95bec3ba692ed9` (parallel with a low-mood support feature
and a visual polish pass). New screen `meals` (☰ ▸ More features), three new LIST_SYNC stores
`dp.meals` / `dp.meallib` / `dp.mealshop`, Log section `meals` (hidden until a meal is planned).
Details and deferred items: features.md ▸ Meals. Verified: 1344 unit tests in 4 timezones, every
`tools/check-*.mjs`, and screenshots at 412×900 in midnight light/dark, paper light/dark, luxe,
aurora, bloom. No version bump, no WHATS_NEW item yet (add both when merging).

## 2026-11-15 — native 120 rebuilt with R8 (Play "Obfuscation 1%" warning, fix by Feb 2027)

minifyEnabled + shrinkResources ON. Runtime-verified on the emulator (Medium_Phone_API_36.1, headless):
app renders; FullScreenAlarm.status/openFullScreenSettings, HealthConnect.isAvailable/day/screenTimeForDay,
LocalNotifications, DaylogShare, DaylogBilling all answer through the WebView (checked via adb-forwarded
webview_devtools_remote). APK 5.4 → 1.8 MB; mapping ships in the .aab. Also: screenTimeForDay now ends open
stretches at screen-off (an app left in front while the phone sleeps was counted to midnight).
`builds/Daylog-120.aab` replaced with this build; tag native-120 moved to it. Still NOT uploaded.
**How to verify a native build on the emulator:** boot `-no-window`, install the release APK, `adb forward
tcp:9555 localabstract:webview_devtools_remote_<pid>`, then CDP Runtime.evaluate `Capacitor.Plugins.X.method()`.

## 2026-11-15 — everything Daylog moved into one folder: ~/Documents/p/daylog/

Kishore wants one folder to open in Claude and run several sessions on. Moved `daily-pulse-app`,
`daily-pulse-native`, `daily-pulse-android`, `daylog-native-backup` into `~/Documents/p/daylog/`
(names unchanged), the `.aab/.apk` builds into `daylog/builds/`, the device test reports into
`daylog/docs/`. Updated hard-coded paths: native `build.gradle` signing (keystore), `daylog-native-backup/sync.sh`
SRC_ROOT, `tools/test-alarm.sh`, README, backups.md, play-store.md, KEYSTORE.md, the old TWA files.
`git worktree repair` run; the five merged 2026-11-09 helper worktrees removed (branches kept).
New `daylog/CLAUDE.md` = folder map + commands + rules; Claude memory seeded at
`~/.claude/projects/-Users-kishore-Documents-p-daylog/memory/`; permissions copied to `daylog/.claude/`.
Verified after the move: 1282 tests, all checks, Gradle signing config resolves.

## 2026-11-15 — v258 + native 120: alarm Fix page, Deep log switch, whole-day health, Log glance card

Kishore reported: full-screen alarm always "off", Deep log missing, screen time lower than the phone's,
sleep/distance blank, and the Log's date/sleep/deep-work card looking dated.
- **Alarm:** the 'fsi' Fix opened app notification settings; the Android 14+ switch is Special app access ▸
  Full screen notifications. New native `FullScreenAlarm.openFullScreenSettings` (ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT);
  JS uses it, older builds get the path in a toast.
- **Deep log:** off on the Log by default (`LOG_SECTIONS_DEF` off:true) and Customize ▸ Deep log never said so.
  It now has a "Show on the Log screen" switch (`data-deep-show`).
- **Health:** only "today so far" was ever stored, so a day kept its value from the last sync. Native 120 adds
  `HealthConnect.day({date})` (full day; sleep window 18:00 prev → 14:00) and `screenTimeForDay({date})`
  (pairs per activity class, reads from 6 h before midnight, clips to the day, skips launcher + systemui;
  also returns the longest overnight screen-off gap ≥3 h as `idleSleepMinutes`). `syncHealth` re-reads
  today + 2 previous days when those exist. Fallbacks marked `distEst` (steps × 0.76 m) and `sleepEst` (phone idle).
- **Log:** the core card is now "at a glance": date pill over a hidden date input, Sleep / Deep work figures
  with their source (`glanceTileHTML`, `_glanceOpen`); pickers open on tap.
- Native 120 (versionName 80) also carries the new sunrise launcher icon. Built, backed up (`native-120`),
  NOT uploaded. Files: `~/Documents/p/Daylog-120.aab/.apk`.

## 2026-11-09 (morning) — v257 built: overnight helper work merged (NOT deployed)

Five worktree helpers, each reviewed, merged, tested (1276 × 4 timezones, all checks, every screen × 5 styles clean):
- **Sync:** Time tracker / Gym fields carry their own `autoAt` stamps (`ENTRY_AUTO`, `entryAutoSet`, `mergeAuto`) and no longer bump `updatedAt` — a stale phone's timer/gym tick could overwrite the other phone's mood and journal. (`fix-time` branch had no real fix; written fresh.)
- **Stats:** plain words instead of `r=`, "N vs M days logged", Polymath explained, every card names its period, "More stats" fold.
- **Inline edit** of task / plan-step / project-step text (`inlineEdit`); **Timebox** Today/Tomorrow, copy plan, edit block, alarms soonest-first.
- **Web Back:** history guard stack (`hbInit`, 6 guards, `popstate` → `handleBack`), web-only; Exit goes back past Daylog. Verify on a real phone browser.
- **Memories** import starts with a story block, tile grid + sticky toolbar in edit; **Money** Record on top, category from note/last used (`finGuessCat`); **Ask** names ignored words, filters money by note.

## 2026-11-09 (overnight) — new brand, Play Store set and landing page (committed, NOT uploaded/deployed)

Kishore: "we need distribution… improve the logo and banners and images", then "do whatever you want
to improve this system" before sleeping. Done:
- **Logo:** a sunrise half-sun (amber→coral→rose) over three cream journal lines on deep ink
  (`store/brand/daylog-logo.svg`). Replaced the heartbeat line (read as a health/ECG app). Installed as
  `icons/icon-192/512/maskable-512.png` (web app, manifest, landing, favicon) and in `og-card.png`
  (`tools/make-og-card.py` accent now #ff8a4c). Two rejected concepts: a fitness-style "day ring", a
  document-icon "day page".
- **Native launcher icon:** `store/brand/android-res/` (adaptive foreground per density, legacy + round,
  background #15172F). NOT applied — copying it into daily-pulse-native needs a native build + upload.
- **Play set** in `store/brand/out/`: play-icon-512, feature-graphic (1024×500), store-1..8 (1080×1920).
  Each frame shows a real screen in one of the five styles, headline type matching that style;
  generator `store/brand/store-frames.html`, captures in `store/brand/screens/`, how-to in its README.
- **Listing text draft:** `store/listing-2026-11-08.md` (short 77, full 2,379, notes 389 chars). Title
  change still Kishore's call.
- **landing.html rebuilt** in the new brand (self-hosted fonts, real v256 screens as webp in `site/img/`,
  same Play referrer campaigns and footer links). guide.html no longer calls Google Fonts.
- Fixed `tools/seed-store-data.js` crashing on the gap day it deletes.
**Kishore must:** upload the icon, feature graphic and 8 screenshots in Play Console (remove the August
set); OK a native build for the launcher icon; say "deploy" for the web icon/landing to go live.

## 2026-11-08 — v256: five UI styles the user picks (DEPLOYED, tag web-v256)

Kishore: "the UI was not rich and classy and not fancy… and let the users choose the UI too".
Added `UI_STYLES` + `<html data-style>`: **Midnight** (unchanged default), **Paper** (Notion-like:
ink on white / Notion dark, Newsreader serif headings, flat hairline cards; follows light/dark),
**Luxe** (warm black + champagne gold, Cormorant Garamond, uppercase tracked labels/buttons, 3px
radius; always dark), **Aurora** (animated aurora behind glass cards, Bricolage Grotesque, 24px
radius; always dark; motion off under prefers-reduced-motion), **Bloom** (cream + coral, Fredoka,
pill buttons, floating rounded bottom bar; always light). Picker with live preview tiles in
Settings ▸ "Style & appearance" (new first row), Customize ▸ "Style & dark mode", and a new
onboarding step 1 "Pick your look" (onboarding is now 4 steps). Accent colours apply to Midnight
only (`applyTheme` removes the inline accent vars otherwise). Fonts self-hosted in fonts/self
(+167 KB, precached — check-release requires it). Rules: a style may FORCE the mode
(`mode: 'dark'|'light'`); hard-coded Midnight light fixes still apply under data-mode=light.
Tests 1110 × 4 timezones (+12); all 20 screens × 5 styles: no overflow, no page errors.
Play listing (public): 100+ downloads, 5.0★ from 10 reviews (2026-11-08).

## 2026-11-07 — v255: the real-user UX pass (built, tested, deploying)

Kishore: "lots of UI and UX gaps … think like a real user", then "deploy and test it properly".
Three auditor agents clicked through every screen at 360/390px, dark and light, new user and
day-40 user (~45 findings). **Fixed in v255:**
- **Undo** (`undoToast`, `restoreItems`) for task / plan-step / project-step / note / timebox
  deletes, Clear completed, and hiding a Log card. A restore re-stamps the item newer than its
  delete record, so sync keeps it. Time blocks have no undo (separate `timelogDel` tombstones).
- **Habits screen**: "Mark done" per habit (`habitTodayToggle`, writes today's entry, reloads the
  Log draft), "Edit habits", empty state, week-column heatmap with today outlined. Habit tap is
  now tick ↔ untick; skip is the toast's "Skip today" (was done → SKIP → clear).
- **Today ring**: default 0s no longer count; the mood grid counts (mood/energy are hidden fields).
  Past-day edit says "This day", no streak/week lines.
- **Nav**: History + Search not advanced (one-time `dp.navmig255` unhide for existing installs);
  "Cal" → "Calendar". Fresh install now shows 9 destinations (test threshold raised to 9).
- **Reminders**: catch-up skips a reminder whose `listAt` stamp is after its time today (adding a
  21:00 reminder at 22:46 rang a MISSED alarm at once; web/PWA only).
- **Stats**: storage `.st-row` CSS was unscoped and squashed the Mood tile to 18px — scoped to `.st-rows`.
- **What's new**: 4 newest + "Earlier changes", list scrolls inside the box, ✕ and backdrop close.
- **Search**: every word must match (not the phrase), whole-word snippets, all words bolded,
  clear ✕; memories' place/people/tags searchable.
- **Memories/Write**: `docRenameLinks` rewrites `[[old]]` on title change (and an untitled memory's
  date change); `docDiscardIfEmpty` drops a page left blank on Back/Done/leaving.
- **Back**: open project → list; Customize opened from Habits/Gym → back there; Money forms close.
- **Smaller**: tour skips absent Health steps and targets `#patterns-card`; contradictory patterns
  hidden; untyped inputs styled (`input:not([type])`); 44px hit areas on checkboxes/×/drag;
  Enter adds in Projects/Time; Time "All blocks" list + nearest-block tap; Focus "⏹ End" needs two
  taps, clamped values shown, (min) labels; Waves solid Stop + a "playing" bar on every screen;
  timebox defaults to the next half hour; Gym "Finish workout", last reps as placeholder, "last done"
  tag, Edit link; project "No activity yet"/"Needs you"; feedback draft kept; backup nudge is a
  neutral toast with "Back up" (and never for sample data); exports named `daylog-*`; History mood
  emoji matches the mood; onboarding says Settings ▸ not More ▸.
Tests 1098 × 4 timezones (+31 new; 9/10 mutations caught). Both browser passes: no page errors,
no sideways scroll.
**Deferred (not done):** Log screen reorder (mood first, date in header); Stats jargon (r=…,
Polymath, Range picker scope); inline edit of task/step text; one add/back pattern across
Tasks/Plans/Projects; Tabs & navigation labelled controls; web/PWA history-based Back
(popstate); imported memories' story block first; Money sticky Record + last-used category;
Ask admitting ignored words; delete-everything counting memories/notes/money; timebox
tomorrow/copy-yesterday; Settings Appearance row (Theme renamed "Theme & dark mode" only).

## 2026-11-04 — v254 DEPLOYED (Memories + every fix since v253)

Kishore: "then pushed to live", then "try noww". Two deploy attempts failed on a GitHub outage
(git pushes returned 500, 15:20 IST onward); the background retry got origin through, and
`tools/deploy.sh --tag` then passed every check (1066 tests × 4 timezones), pushed prod
370ec07..76749fd, tagged `web-v254` on both remotes, and the live app.js, sw.js and index.html
all serve v254. Live files checked for Memories, SHEET_SCRIPT 2 and the setup page's update
section. **Kishore must re-paste the Sheet script (SCRIPT_VERSION 2) and deploy a new version.**
Native 119 still not uploaded.

## 2026-11-04 — Memories: a Notion-style page per moment, with videos (built, NOT deployed)

Kishore: "I need this to be live documentation … document the memories that I have, photos,
videos … like if we do this in notion or obsidian". Asked three questions; answers: inside
Daylog; videos + a story per memory + a timeline + bulk import, Notion/Obsidian style; big files
on the phone only. Built as features.md ▸ Memories describes: memory = a Write page with
`kind:'memory'` and properties; shared block editor gains video and voice blocks; read view
with cover, property chips, `[[links]]`, backlinks and "same people or place"; timeline with
search, facets and On this day; bulk import grouped by the taken date (EXIF / MP4 `mvhd` /
file date). Videos are kept as recorded and are NOT in backups (said everywhere it matters).
Fixed on the way: the viewer counted a memory's cover twice. Verified in headless Chrome with
real files; 1065 tests (UTC). Not deployed; no version bump yet.

## 2026-11-02 (01:25) — the sprint hit the weekly limit; what landed and what is parked

Kishore: "now it was reseted don't use just finish what is in progress". Nothing new started.
**On main (pushed, NOT deployed, no version bump yet):**
- Backup & restore: nine fixes from review 6 (7767db1, 532fa40): a sync reply landing after
  "Delete everything" no longer restores it all; a pending push no longer posts the empty
  state; sample rows cleared before a restore; `dp.touched` set from the backup; a partial
  restore no longer ends onboarding; `lastBackup` not stamped on copy-only/partial exports;
  the backup's delete records honoured; future `_at` clamped; list/object shape refused;
  CSV quotes `\r` and skips sample days. Tests for these are NOT written yet (branch
  `tests-backup` holds the reviewer's start). 1021 tests, 4 timezones, all checks pass.
- Wiki lint commits 1 and 2 (76d59eb, ed28c50). Commit 3 (play-store history section,
  log.md reorder) was not done.
**Parked in worktree branches (WIP commits, untested, do not merge as is):**
- `worktree-agent-ae099bcea5a6daba1` — settings-like stores merge per entry (code + tests
  in progress).
- `fix-time` — the Time-tracker review's fixes (findings: `updateTimeSummary` bumps
  `updatedAt` so a stale phone's mood beats the other's — REAL two-phone bug, unfixed on
  main; a deleted last block keeps its timeSummary; midnight time boxes never "now";
  coverage >100% with overlaps). Repros in the session scratchpad `review-time/`.
- `tests-backup` — unit tests for the review-6 fixes.
- `worktree-agent-a907a6abb6c0c8a1a` — a11y labelling edits, mid-batch.
- `worktree-agent-ae6722ffd04046f39` — fuzz harness for the sync merge, nearly runnable.
- `worktree-agent-a85ff139d97c6486f` — perf pass, measurement script only.
- The sync reviewer's third pass (plans/gym merge) never reported.
**Next session:** finish `fix-time` first (real bug), then `tests-backup`, then decide on
the rest; then `tools/bump.sh` and Kishore's "deploy".

## 2026-11-02 (01:15) — wiki lint 2/3: deduplicate

Each repeated to-do now lives on one page; the others point to it:
- keystore back-up → backups.md (roadmap, gotchas, play-store pointed).
- Code.gs / Feedback.gs deploy → roadmap.md ▸ User action items (play-store's "Still on the
  USER" list replaced by a pointer; its testers item was obsolete).
- version-bump rule → gotchas.md ▸ Deploy / git, rewritten as "run tools/bump.sh" (architecture,
  index pointed).
- the 128 SEO pages → distribution.md ▸ SEO (gotchas, roadmap pointed).
- photos/voice open items → roadmap.md ▸ Photos & voice (features pointed).
- features.md table: the Pomodoro/Timebox notes cell moved from the Waves row to the Focus row.

## 2026-11-02 (01:15) — wiki lint 1/3: contradictions and stale facts

Lint report applied (facts re-checked against app.js, the native project and git tags):
- features/roadmap: Write image block + note media are done (v253); the three v253 sync
  bullets (un-tick, dropped block, last-1.2 s save) deleted; one-tap share shipped natively
  (113+) — strava-build.md too; test count no longer stated (see this log).
- play-store: header now "LIVE since 2026-08-26, native 118, web v253"; `SHOW_SYNC` is
  `!!s.syncUrl` (not false); sync plan is Google sign-in + Cloudflare, not Firebase (index too);
  tip-jar products replace the ₹9/₹99 idea; build 118 published (date: Kishore to confirm).
- roadmap: tab-count item rewritten (5 pinned + menu since v250); BOOT receiver +
  POST_NOTIFICATIONS done (build 109); `dp.exercises` is live, not dead; Pixels / mood grid /
  gallery marked shipped (competitors.md too); "v254" → unreleased (on origin after v253),
  architecture.md too; build-119 notes in past tense; no `daily-pulse-factory/` folder (gotchas too).
- architecture: real line counts, 75 `dp.*` keys with the missing 14 in the table, full native
  plugin list, release = bump.sh + deploy.sh.
- gotchas: assetlinks is a TWA leftover; `DEFAULT_CORE_FIELDS` (no `FIELDS`). backups: tags
  web-v30…web-v253 (152), native-112…119. distribution: insight line is app.js:4313.
  behaviour-audit: attention volume fixed v241. schema: topic-page list complete.
  index: one link style.

## 2026-11-02 (01:10) — plans merge step by step, gym per key (merged); the 01:01 sprint

Kishore set a trigger for 01:01 to spend the whole window before the weekly reset at 02:00.
- **Merged the builder branch** (6396c2d): plan checklists merge per step (`planItems`,
  `planFields` sub-maps inside listAt/listDel; `mergePlans`, `planSide` for stamp-less sides);
  gym days per key (`dp.gymAt`, `gymMerge`, `flushGymSave` before a pull / on day switch /
  pagehide). 78 tests, 77/77 mutations caught by the builder. Resolved against main; the
  two restore helpers now stamp at the backup's time, the review-5 rule. 1020 tests.
- A restore link that only *times out* is kept for a retry instead of being cleared.
- Seven agents launched in parallel in worktrees: settings-store per-entry merge; adversarial
  reviews of backup/restore and the Time tracker; a11y/phone-width audit; a fuzz harness for
  the sync merge wired into the release checks; wiki lint; performance pass. The sync reviewer
  is attacking the plans/gym merge. Results are folded in below as they land.

## 2026-11-02 (00:30) — review 5, second pass: restore stamps per item; adoption keeps unseen adds

The reviewer's second pass on the fixes (fuzzers clean, five repros pass) found three more:
- **A backup's `_at` beat an edit older than the file but newer than its contents** (a phone
  that had not pulled exports stale items under a fresh time). Backups now carry `_stamps`
  (listAt/listDel at export) and each item is restored at its own change time; `_at` is only
  the fallback. Commit 428587c.
- **Adopting a v252 list deleted an item the old phone never saw** (my fix for finding 2 of
  pass 1). Reverted to no delete records for dropped items — a resurrected delete beats a lost
  addition — and an item stamped after the old phone's save is now kept outright (`adoptList`).
- **A restore undoes a delete synced from the other phone.** KEPT as a trade-off: restoring is
  the person's explicit act; the alternative is a restore that undoes itself on the next pull.
  Documented in `listRestored`.
942 tests. Pending: builder agent (plans items + gym per-key merge); Kishore's 01:01 trigger
to spend the remaining window.

## 2026-11-02 (early) — review 5: five real v253 sync bugs fixed (not deployed)

An adversarial review agent (fuzzed 2- and 3-phone sims, ±10 min clock skew, malformed
data; all repros under the session scratchpad `review/`) found five bugs; all reproduced
against the `web-v253` tag, all fixed on main, all repros pass against main.
1. **Restoring a backup on a new phone rolled back later edits on every phone** (data loss,
   LIVE in v253). `listRestored` stamped restored items "now". Now stamped at the backup's
   time: `_at` (new in backups), else the newest day/time block in it. Unchanged items keep
   their stamp. See architecture.md ▸ Restore.
2. **A delete on a phone still on v252 came back everywhere.** Whole-list adoption now goes
   through `listSave(…, remote.touched)`.
3. **`cut_` could split an emoji** in `_State` → two replacement marks, spread by the merge.
   Fixed in Code.gs (script version stays 2 — the version bump was in the same unreleased
   batch); the setup-page copy and `check-sheet-script` (12 cases) follow.
4. **A day whose `habits` was not an object aborted the whole pull.** `mergeHabits` guards.
5. **Time-block delete records never expired in the merge** → one extra push per open.
Sound per the review: no item lost or resurrected across 170 random runs, no ping-pong,
latest edit wins, malformed items tolerated, 20k entries merge in 46 ms.
937 unit tests; 14/14 mutations caught (one by `check-backup-keys`).

## 2026-11-02 (early) — the app says when a Sheet script is old; a failed pull says why

Kishore: "you have to use more... broo". Two sync gaps, committed on origin (20c0ae3,
1bfbc6b), NOT deployed; no version bump yet.
- **Old Sheet script detected.** Code.gs `SCRIPT_VERSION = 2`, passed as a second JSONP
  argument on every pull (a copy from before passes none, read as v1). The app keeps which
  version answered per link and per device (`dp.sheetScript`, excluded from backups) and,
  when it is below `SHEET_SCRIPT`, toasts once, marks the Backup & restore row, and shows
  the four update steps in the sync card. The setup page has a new "Updating the script you
  already have" section (`#update`): Manage deployments, not New deployment, or the link
  changes. `check-sheet-script` holds the two version constants together and runs the pull
  end to end. 12 tests, 10/10 mutations caught.
- **A failed pull says why.** `pullState(done)` now calls `done(ok, why)` exactly once:
  offline / unreachable / unreadable / timeout (30 s). Before, a reply that loaded but did
  not parse, or a merge that threw, never called done — the restore screens sat on
  "Connecting…" — and Sync now said "Synced ✅" after any failure, offline included, and
  pushed anyway. "Script error." from a pull no longer raises the crash sheet. 21 tests,
  13/13 mutations caught.
- Stale wording fixed: the sync card and setup page no longer say "newest edit wins; nothing
  is deleted" (untrue since v253); step 7 names the real Settings path.
- Two agents in flight: an adversarial review of the v253 sync code, and a worktree build of
  plans-items and gym per-key merges (both lost once when the session died; resumed).

## 2026-11-01 (late night) — v253 DEPLOYED

Kishore said "deplye". `tools/deploy.sh --tag`: all checks and 888 tests × 4 timezones
passed; prod 3664df2..370ec07; tag `web-v253` on both remotes; the Pages build succeeded and
the live app.js, sw.js and index.html all serve v253. The live setup page carries the new
Code.gs (`cut_`, `text_`). Kishore still has to re-paste and redeploy his own Sheet script.
Native build 119 is still not uploaded.

## 2026-11-01 (late night) — lists sync item by item; the Sheet script stops mangling text

Kishore: "still the tokens are left". Took the biggest open roadmap item.
- **Lists merge item by item** (v253, not deployed). Tasks, notes, plans, projects,
  reminders, exercises, activities, events, articles, time boxes, goals, money accounts,
  transactions and balance marks used to sync whole, the phone that saved last winning, so
  a note added on one phone was lost when the other saved before seeing it.
  - `listSave()` stamps changes and records deletes at save time (`dp.listAt`,
    `dp.listDel`); `mergeList()` merges on pull; details in architecture.md.
  - Items older than the stamps, and states from older app versions, keep the old rule.
  - A pull that brings nothing new now pushes when the Sheet's copy lacks something this
    phone has (lists, entries, time log), compared key-order-blind so two phones never push
    in turn forever.
  - Restore: items the backup brings back count as new, items it rolls back as old.
  - Side fix: the day merge no longer adds an empty `habits: {}` to a day that had none
    (it made the day differ from both phones' copies; v252 did it too).
- **Code.gs** (needs a re-paste + redeploy by each user, Kishore included):
  - `_State` pieces are cut only where Sheets will not change them (`cut_`). A piece
    starting with `-`, `=`, `+` or `'` came back changed, so the next pull got broken JSON.
  - Typed text goes through `text_()`: "- ran 5k" no longer shows as #ERROR! in Log,
    Notes, Events, Articles, Reminders, Time Log.
  - `sheets-setup.html` carries its own copy of the script; updated to match.
  - New release check `tools/check-sheet-script.mjs` (deploy.sh + CI + README). Against
    the old script it reports 14 failures; against the new one, none. It uses a stand-in
    sheet, not Google.
- **Verified:** 888 unit tests × 4 timezones; 19 deliberate breaks of the new code, all
  caught; all release checks pass. In headless Chrome with 3 years of data at 4x CPU, a note
  keystroke's save went 0.6 → 1.0 ms (articles 3.3 → 3.5, money 2.1 → 2.3); two simulated
  phones converged through a fake Sheet (both new notes kept, a delete and an edit both
  arrived), no page errors.
- **Still open:** settings-like stores sync whole; a plan merges as one item; gym is a
  union; the app cannot tell a user that their Sheet script is old.

## 2026-11-01 (night) — the four deferred items, fixed: sync merge + native build 119

Kishore asked why four items were left unfixed ("do it then"). All four are done.
- **Habits merge per habit.** Every habit change stamps `entry.habitsAt[key]`, and
  `mergeHabits` keeps the newest change, so an un-tick no longer comes back from the other
  phone. A side that never touched a habit has no say, so a stale machine write still can't
  drop a tick. Entries from older versions fall back to `updatedAt` and the old union.
  `habitsAt` is in `ENTRY_META`, and the Sheet ignores it (fixed `COLUMNS`).
- **Time-log tombstones** (`dp.timelogDel`, id → deletedAt, kept 90 days, sent with every
  push).
  - A block missing on the side that saved last is no longer treated as deleted, so an
    unsynced running timer survives a pull. A deleted block no longer comes back.
  - A state from an older version (no `timelogDel`) still uses the old rule, so its
    deletions arrive.
- **The last save syncs.** A pull that brings nothing down still pushes when local `touched`
  is newer than the remote's. Hiding or closing the app sends a push that is still in its
  1.2 s debounce (`flushPush`).
- **Native build 119 / 79** (daily-pulse-native; backed up as daylog-native `native-119`):
  - `TimerNotifPlugin` queues every tap with its time (`consumeActions` → `[{action, at}]`).
    `drainTimerAction` applies them oldest first at their own times, and a tap older than
    the running block is ignored. `consumeAction` is kept for older web builds and clears the
    queue too.
  - `SharePlugin.shareTextFile` waits. The chooser's IntentSender → `ShareChosenReceiver`
    (not exported) says an app was picked; resuming without one means the sheet was
    dismissed. It resolves `{ok, chosen, target?}`, and `saveFile` returns 'cancel' on
    `chosen:false`, so no backup date is stamped.
  - Both orders are safe: native 119 + web v252 behaves as before, and web v253 + native 118
    uses the fallbacks (both tested).
- **Verified:**
  - 852 tests × 4 timezones; every new rule mutation-checked.
  - The debug and release builds compile; the release manifest has `ShareChosenReceiver`.
  - `.aab`/`.apk` copied to `store/assets/`.
  - **Not run on a device:** the emulator refused to start with only 2 GB free on disk. The
    first real-phone check is the internal test track.
- **Not done (needs Kishore):**
  - Uploading build 119 to Play.
  - Deploying web v253.

## 2026-11-01 (evening) — v253 built, not deployed: spare-budget session

Kishore asked me to use the spare weekly budget usefully and log it. This is not deployed;
each change is committed and pushed to origin only.
- **Notes:** photos and voice can be added to an existing note, not just a new one
  (features.md, "Photos & voice"). 10 tests.
- **Web reminders:** of two reminders due in the same minute, the second never rang (old
  bug-hunt item #7). It now waits its turn. 5 tests. This only affects the browser PWA; the
  Play app's alarms are native.
- **Push all to Sheet** now also sends Calendar events and Write articles (`resyncAll` never
  called `syncEvents`/`syncDocs`). Async test.
- **Checked and already fixed, so dropped from the open lists:** `loggedStreak` counting
  empty entries (fixed by `entryHasContent`), the midnight-crossing manual time block (v71),
  the habit chip's streak badge not refreshing (`refreshHabitChip` re-renders it), and custom
  number fields in Stats (`numAvgRows`).
- All 6 + 1 mutations were caught.
- **Two independent reviews (fresh subagents, not given my conclusions), with all findings
  fixed except two sync items.**
  - **Review 1, v252 code (now live):**
    - "On this day" → Edit → Done → "← Log" left the Log on the OLD day, so the next thing
      typed was saved there. `dayOpen` now stores `logDate` and restores it.
    - Shrink could bring back a photo deleted while it ran. It now re-checks before the put,
      and deletes again after the put if a delete was already queued.
    - History ▸ Photos → Open day → Back went to Days at the wrong scroll.
    - A second Shrink tap said "already small". The Storage page now shows the running shrink
      (`_shrinkNow`), and a non-quota error reports as a failure.
    - A steps-only day said "Nothing was logged".
    - Changing `#log-date` mid-Edit broke Done.
    - History ▸ Photos kept revoked object URLs.
  - **Review 2, the Log's save path (seven fixed, two deferred):**
    - `flushAutosave()`: a pending 700 ms autosave was lost when anything re-read the entry
      (`loadDraft` on re-opening the Log, a sync pull, Done after a re-render). It is now run
      first: in `loadDraft`, `applyRemoteState`, Done (when it is for another day/draft),
      `visibilitychange` hidden, `pagehide`, and before an update reload.
    - `logRollover()`: the Log left open overnight still showed yesterday as "Today" and saved
      the morning to it. It now moves to the new day on resume and once a minute, but not for a
      past day opened on purpose and not while a field has focus.
    - Dictation that started on one day overwrote another day's journal after a date switch
      (`dictStaleCheck`, for both web and native).
    - Mood-word tags: tapping "Content" treated `#contentcreation` as tagged and cut text out of
      the journal (`hasTag`, whole-tag match).
    - Editing a sample day now drops `sample`, so "Clear sample" no longer deletes real writing.
    - The Log's workout button on a past day opened today's gym.
  - **Deferred (sync design, documented in roadmap.md):**
    - An un-ticked habit comes back from an older device, because the habits merge is a union
      and clearing deletes the key.
    - An edit saved within ~1.2 s of the app being killed never reaches the other device.
  - Each reviewer's repro scripts were re-run against the fixed code: all fixed cases now
    behave correctly.
  - **Review 3, backup / restore / delete (6 fixed, 1 native deferred):**
    - Restore no longer runs `pushState(true)`. It stamped the restored file newer than every
      phone, and the Sheet's `saveState_` replaces its whole state, so restoring an old backup
      on one phone wiped newer notes, tasks and articles on the others. It now calls
      `pullState()` when a Sheet is set up.
    - `mediaForExport` asks the database (`mediaReadAll`) when `_media` is empty. A failed or
      slow start-up read had produced photo-less backups, and `dp.lastBackup` is no longer
      stamped when media could not be read.
    - `setupReminders` with nothing left calls `clearNativeReminderAlarms()`, using
      `checkPermissions`, never request. Up to 7 days of alarms for a deleted reminder kept
      ringing.
    - `BACKUP_FLAG_KEYS`: the seven on/off flags (stored as '1', exported as the number 1)
      were dropped on restore. tools/check-import.mjs now supplies the list and tests it.
    - `backupDropSample`: sample-preview rows stay out of backups, and a restore removes
      `dp.sampleMeta`.
    - `mediaRestore` holds `_mediaBusy`, so an update reload waits for it.
    - Deferred (native): SharePlugin.shareTextFile reports success when the sheet opens, so
      `dp.lastBackup` can be stamped after a cancel on Android ≤9 or a failed Downloads save.
  - **Review 4, Time tracker (9 fixed, 2 deferred):**
    - `stopRunning()`: Stop on a project timer opened a new untagged block, because
      `startAct(act)` without the pid takes the switch path. The fix covers the in-app Stop,
      the pomodoro break and stop sites, and the notification actions (`timerAction`, with
      `dp.pausedPid` so Resume keeps the project).
    - `startAct` clears a stale pause and never writes a negative block; deleting a block
      refreshes the notification.
    - `drainTimerAction()` also runs at launch. A Stop tapped while the app was closed was
      undone by the start-up notification refresh.
    - Block time edits choose the day (−1/0/+1) that keeps the block between 0 and 24 h, and
      warn about overlaps. A cross-midnight fix had made 30.5 h blocks, and a running block
      could get a future start.
    - Daylight saving: `dayStartMs` / `dayEndMs` replace `d0 + 86400000` in segsForDay,
      trackedSleepHours, every timeline, gaps, the export split and coverage. Manual add now
      uses the wall clock (`new Date(ds + 'T' + hh:mm)`).
    - Pomodoro catch-up closes the linked block at the focus phase's `endsAt`
      (`stopRunningAt`).
    - The gap card's project choice logs `pj:<id>` with its pid, not `act:'pj'`.
    - A timebox ▶ for the activity already running no longer stops it.
    - `rememberActNames()`: a deleted activity (Customize or a sync) keeps its name in
      history (`dp.actnames`, backed up).
    - **Deferred (native):** notification taps carry no timestamp, so one is applied when the
      app next opens; a Stop at 18:00 seen at 22:00 counts to 22:00. This needs a queue of
      `{action, atMillis}` in TimerNotifPlugin.
    - **Deferred (sync):** a pull deletes a block the other device has never seen (an
      unsynced running timer) and resurrects deleted ones. This needs tombstones; see the
      roadmap.
  - **Perf:** `roParse`/`DB.entriesRO`/`DB.timelogRO`. Stats tabs went from ~540 to ~225 ms
    and the Calendar from 292 to 51 ms (3 years of data, 4× throttled CPU, medians of 5).
    Textarea auto-sizing is batched (`autoSizeAll`).
- **Write: photo blocks** (features.md, "Write ▸ photos"). Backups accept `doc:` media; older
  versions skip and count those items.
- **Tests:** 797 sync+async × 4 timezones. Every fix was mutation-checked, and one survivor led
  to an extra "never written back" test. The async suite now waits on conditions instead of
  fixed sleeps; two old tests flaked under load.

## 2026-11-01 — v252 deployed (live)

Kishore said "deploy". `tools/deploy.sh --tag` pushed 8ce2df9..3664df2 to prod and tagged
`web-v252` on both remotes. The Pages build succeeded on the third poll, and app.js, sw.js and
index.html all serve v252. Spot-checked: the live app.js contains `dayOpen`, `historyDayHTML`,
`storagePageHTML` and "View day →". Phones pick it up the next time the app is reopened, after
the service worker updates.

## 2026-11-01 (later) — v252: every day tap opens the read-only page, not just History

Kishore saw the filling screen when opening a day and asked again for a separate view. Two
causes. First, v252 was not live (prod was still v251). Second, even in v252 only History rows
went to the day page: Calendar's "Open log", year in pixels, personal bests, Search hits and On
this day still opened the Log editor.
- All of these now call `dayOpen(d)`; details are in features.md, "History ▸ one day".
- Back returns to the screen the tap came from, at the same scroll position, with no animation.
  The list restore is instant as well; it used to animate because of the page's smooth scrolling.
- Tests: 733 in 4 timezones, with 15 new checks covering the five routes, the back labels,
  Edit → Back → Back, and `_dayFrom` being cleared by a tab tap or any other screen. All 9
  mutations were caught (one only after adding the "any other screen" check).
- Verified in headless Chrome with real taps on each route. Back from Stats returned to the
  same scrollY (6299). There were no page errors.
- Still not deployed. This waits for Kishore's "deploy".

## 2026-11-01 — v252: read-only day page in History, Settings ▸ Storage, smaller photos and voice

Kishore asked for three things: compress the photos and audio, show how much storage the app
takes, and make tapping a History day open a proper detail view, with Edit as the way into the
editor.
- **Day page:** see features.md, "History ▸ one day". "Open day" in the photo viewer now opens
  it too.
- **Storage page:** see features.md, "Settings ▸ Storage".
- **Compression:**
  - Photos went from 1600px JPEG q0.82 to 1280px WebP q0.70 (a 320px thumbnail): 44% of the
    old size on real 12 MP photos. Shrink older photos re-encodes v251 photos; the test set went
    from 2.4 MB to 901 KB.
  - Voice went from 32 kbps to 24 kbps mono.
  - Shared photos leave as JPEG.
- **Tests:** 718 unit tests in 4 timezones, including a new async shrink suite (quota, decode
  failure, idempotence, backup `enc`, WebP thumbnail sniffing). Every new behaviour was
  mutation-checked. Clicks in the sync suite go through `tap()`, so a missing button is a
  failed check, not a crash that silently skips everything after it. A crash had hidden four
  mutations on the first pass.
- **Not deployed yet:** committed as 8b10955 and pushed to origin. The production deploy was
  blocked pending Kishore's explicit "deploy"; live is still v251.
- **Verified in real Chrome at 360 and 320 px, dark and light:** the day page, Edit → Back
  showing the edit, voice playback, the viewer, Storage before and after Shrink, a reload, and
  all 21 screens.

## 2026-11-01 — v250 + v251 deployed (live)

Kishore said "deploy". `tools/deploy.sh --tag` pushed 17 commits (3432f0d..8ce2df9) to prod, tagged
`web-v251` on both remotes, and confirmed that app.js, sw.js and index.html all serve v251. The
gate passed (649 tests in 4 timezones). Spot-checked on the live site: `libs/qrcode.js`, the two
new SEO pages, llms.txt and the photos screenshot all return 200, and landing.html no longer says
"Coming soon". check-release warns "precached but referenced nowhere: libs/qrcode.js". That is a
false positive: app.js loads it through a dynamic `s.src = 'libs/qrcode.js'`.
Next: the Play listing (ASO), screenshot 8 and the launch calendar can now start (see distribution.md).

## 2026-11-01 (overnight, later) — v251: ten media defects from an independent review, async tests

A read-only review agent went through the photos, voice and sharing commits. All ten findings
are fixed (details in commit 94f0e96). The two worth remembering:
- **The screen timeout decided where voice notes ended.** Hiding the page saves the note, and
  nothing kept the screen on, so on a 30 s timeout every note stopped at 0:30. Fixed with a
  wake lock while recording.
- **An app update could reload the page in the middle of a recording.**

Also fixed:
- note media orphaned by delete order, sync or restore (now listed as "Unattached" on Notes)
- backups with no size limit, plus an old build's copy-paste fallback that would have
  "copied" megabytes
- a double-tap starting two recorders
- caption autosave bringing a deleted photo back
- delete-everything reloading before the database was gone

New: `tests/unit-async.js` (33 tests) drives the real IndexedDB code against an in-memory shim
that fails like a full phone. Tests: 649.

## 2026-11-01 (overnight) — v251: photos & voice notes, memories, distribution

Kishore asked for photos and audio ("yes we need this"), then left the session overnight with
"think out of the box … do something for distribution too … need ppl to install more".
**Not deployed** (production is still v249; v250 + v251 wait for "deploy"). Every commit went to
`origin` (jurnal-app mirror) as a backup; `prod` was not touched.

- **Photos & voice notes** (features.md ▸ Photos & voice notes): IndexedDB `daylog-media`, a
  Log section after Reflection, Notes Photo/Voice buttons, a full-screen viewer, backup as
  `_media` (declared in the new `BACKUP_EXTRA`; check-backup-keys verifies both export and
  import), and delete-everything removes the database. Works in Play build 118 with no native
  change: camera capture uses Capacitor's file chooser intent (CAMERA not declared), and
  RECORD_AUDIO was already declared. Verified end to end in headless Chrome with a fake camera
  and mic.
- **Memories:** "On this day" counts photo-only days and shows their photos; History has Days |
  Photos tabs; there is a "month in photos" share card.
- **Review of v250** (an independent agent): choosing Settings again kept you on a sub-page with
  a delete still armed; two row subtitles were untrue; "Edit tabs" copy was stale; a second
  resume listener wiped the feedback box; late async replies painted Settings over other
  screens. All fixed, with tests that fail without the fix.
- **Distribution** (distribution.md): QR code + "Daylog · on Google Play" on story share cards;
  Invite card + Settings ▸ Support ▸ Tell a friend (WhatsApp / copy link); install referrers on
  every Play link; landing.html had no Play link and still said "Coming soon" — fixed; Android
  browser users get a one-time "Install the app" card; Play becomes the primary CTA on Android
  across the 128 SEO pages; two new pages (lifelog-app, photo-voice-journal); llms.txt rewritten
  (it still said "Daily Pulse").
- **Store docs (proposals, nothing applied or posted):** `store/aso-2026-11.md` (live Play search:
  Daylog is outside the top 30 for every target term after ten weeks; suggests the title
  "Daylog: Lifelog, Mood & Habits") and `store/distribution-plan-2026-11.md` (ranked channels,
  drafts, 14-day calendar).

Tests 550 → 613 (4 timezones). Layout eval 926 → 864.

## 2026-10-31 — v250: grouped Settings, a proper side menu, the app's own font on buttons

Kishore: the side bar "was not good", Settings needed people to "know the difference", and "it all
looks small". Settings home is now labelled groups (Make it yours · Reminders & tracking · Your
data · Help · Support) of big rows; each row opens one page (`settingsPage`: widgets, reminders,
tracking, data, wipe, feedback) with "← All settings"; Android back and leaving Settings return
to the home. Inner pages got bigger type (h2 17px, hints 14px). Drawer: logo + streak header,
"Your tabs" / "Add more" sections, Settings + Edit pinned in a footer, 54px rows.
Found while doing it: `font: 600 13px/1 inherit` is invalid CSS, so 9 button styles (drawer
rows, seg tabs, chips…) fell back to Arial/Roboto at the browser's size — now `var(--font-ui)`
(see gotchas). Also: Android back now closes the tip and review sheets. Layout eval vs v247:
penalty 1029 → 926, no new errors after the privacy-link fix; Money seg-btn "44x44" flags are
the known sub-pixel noise. Tests 547 → 550.

## 2026-10-31 — v249: the tip card is a real bottom sheet

Kishore: "the page was not good". The v246 card floated text on a full-screen blur with the lower
half empty, showed Play's "₹49.00", and pre-highlighted an amount that meant nothing because the
first tap bought immediately. Now a bottom sheet: heart badge, short copy (keeps "free and stays
free" and "changes nothing in the app", both unit-tested), pick an amount → one "Tip ₹99" button
pays it, monthly as a quiet link, "Not now", fine print. `tipPrice()` drops only a trailing zero
fraction. Checked at 360 and 320px in navy, light and black with a stubbed DaylogBilling plugin
(headless Chrome + CDP, phone not connected).

## 2026-10-31 — v248: Support Daylog row in Settings

Kishore couldn't find a donate button anywhere — by design the only entry was the post-celebration
ask. Added a Settings row (Play app only) that opens the same tip card without the "asked at most
twice" line and without counting as an ask. Tested with a stubbed DaylogBilling plugin: row hidden
without the plugin, card opens, buy marks `gave`, empty product list toasts. Also fixed two Money
chart unit tests that failed on the 1st of every month (fixture stops at yesterday) — they now
check last month.

## 2026-10-31 — Play merchant setup + web v247 live

v247 (tour + polish) deployed and verified live (tag web-v247). Kishore linked the Play payments
profile and created the account group; recorded the IDs and what is still open (15% terms,
products, BillDesk KYC) in play-store.md ▸ Merchant setup.

## 2026-10-30 — v247: tour fixes + real-device polish pass

Kishore called the tour "messy and amateur, lots of bugs" and asked to refine the app. Audited on
a Realme RMX3231 (Android 11, 360px) via phone Chrome + CDP (see gotchas).

Tour (all 8 steps measured — spotlight vs target rect, delta now 0 on every step, including when
started from a non-default Stats sub-tab): step 1 retargeted from the dead `.scale` to `.mm-card`;
scroll settle polls the rect instead of a fixed 260ms; spotlight clamped to the viewport; step 7
points at "More features"; Stats steps force the Overview sub-tab; tour ends back on Log; no
"Skip" beside "Done" on the last step.

Polish: full-bleed header with scroll hairline; drawer shadow no longer bleeds when closed (right
edge brightness 177 -> 246); Stats tabs fit at 360px (were cut at "Heal"), icons drop below that;
straight menu divider + aligned "Edit tabs" label; placeholders no longer cut mid-word; Time
"Activities" header no longer reads as one garbled sentence; empty sleep readout muted; 4-tile stat
grids go 2x2; "avg deep work h"; tour row gets a line icon (new `play` icon, 🎓 mapped).

Gates: 547 unit tests x4 timezones, all 9 tools/check-*.mjs, layout eval 1008 -> 1029 — the delta
is sub-pixel `< 44` noise on 44.00px tabs (measured on device), not new small targets.
Flagged, not changed (judgment calls): What's-new popup reads as a developer changelog; the 🔥
pill shows the day streak while Today shows a week streak; app-wide 36px chips under 44px.

## 2026-09-11 — v241: ghost days and celebration fatigue (behaviour-audit items closed)

The two integrity items open since the audit. An entry with no content — reachable by
tapping a habit and untapping it — counted as a logged day (streak, milestones, days-logged
awards). `entryHasContent()`/`contentDates()` now define a logged day everywhere: daily
streak, weekly cadence, days-logged family, Stats hero, review-ask gate. Skip (0) counts;
all-false habits / whitespace / mirrored zeros don't; a ghost mid-run breaks the chain.
Existing streaks may drop — that's the fix working.

Celebrations budgeted: one full-screen per day (dp.celeb, BACKUP_EXCLUDED — the new
check-backup-keys guard from the parallel sessions caught it unregistered); overflow becomes
a toast, awards still land in the case, budgeted-out milestones still marked shown.

Note for future sessions: this repo advanced v223→v240 in parallel sessions (CI harness in
.github/workflows/check.yml, tools/run-unit-tests.mjs runs the suite in 4 timezones,
tools/bump.sh is now the ONLY sanctioned version bump). Fetch before assuming the version.

## 2026-09-02 — data model section rewritten for v220

Ingested the current storage reality into `architecture.md`. The old section predated
Projects, the gap filler and the whole Money module, and listed neither `safeSet`'s
quota-failure contract nor the derived-never-stored principle.

Added: the two storage shapes (date-keyed object vs id'd array) with real dumps from a live
store; why money is integer minor units; the full 63-key table grouped by purpose; the
`dp.health`-never-syncs guarantee that the Play Data Safety answer rests on; the backup
format; and the four-list checklist extended to note that `awards`/`gapskip` union rather
than adopt.

Measured, not estimated: ~17 KB total on a two-week sample store, 0.3% of a 5 MB quota,
`dp.timelog` the largest single key at 9.1 KB for 84 blocks.


**Daylog is published on Google Play.** Production access granted 08-23, released 08-26.

### Health Connect auto-capture is now REAL (web v148 + bundle 112/72)
Before this, `HealthConnectPlugin.today()` returned **hardcoded nulls** for every sensor
metric — six switches in Settings ▸ Auto-tracking (Sleep, Steps, Calories, Workouts, Heart
rate) **controlled nothing**. Only screen time was ever real. That was a live defect: five
toggles that looked functional and did nothing. The Play listing luckily never claimed them.

- Added **Kotlin 2.1.0** to the project (the HC client exposes only suspend functions) plus
  `androidx.health.connect:connect-client` and coroutines.
- **`HealthReader.kt`** aggregates today's steps / distance / calories / exercise / heart rate,
  and reads **sleep over an 18-hour look-back** — a night's sleep does not sit inside today's
  calendar window, so a midnight→now query would miss it entirely.
- **Each metric is fetched independently.** One ungranted permission cannot wipe the rest.
  Absent stays **null, never 0** — "no data" and "zero steps" are different facts to the
  insight engine.
- **minSdk stayed 24.** HC declares 26; rather than dropping Android 7 users days after
  launch, we use `tools:overrideLibrary` and guard every call behind `SDK_INT >= 26`, with
  **all HC imports isolated in HealthReader.kt** so lazy class loading means old devices never
  load it. That isolation is the whole reason the override is safe.
- Manifest: 6 read permissions, the `HEALTH_PERMISSIONS` rationale alias (HC requires a
  rationale target), and the `healthdata` `<queries>` entry for pre-Android-14.
- **The web consumer side needed no rework** — `syncHealth()` already read `t.steps`,
  `t.sleepMinutes` and honoured each toggle. It was only ever receiving nulls. Added the HC
  permission flow (a separate grant from Usage access), a Connect button **gated on the native
  method existing** so older bundles don't show a dead control, and honest copy.
- APK **2.99 → 4.28 MB** (Kotlin stdlib + HC client).

**⚠️ BEFORE UPLOADING 112:** reading Health Connect data requires the **Health apps
declaration** in Play Console, and Google reviews it. Do not ship 112 without completing it.

### Strava research → `DAYLOG-STRAVA-RESEARCH.md`
5 research dimensions, **111 findings**, 53 rated *build*, 13 adversarial verifications
(2 refuted). Both research workflows hit the session limit before their synthesis agents ran,
so the synthesis was done by hand from the journals — the work was recovered, not lost.

**The finding that reshapes the roadmap, verified against our own code:** Android WebView has
**no Web Share API at all**. `saveFile()` (app.js:2665) gates on `navigator.canShare`, so
inside the shell that branch is **dead code** and a PNG falls through to a blob viewer with no
share sheet. Confirmed independently: `grep -c canvas app.js` → **0** (card rendering is
greenfield) and `@capacitor/share` is **not installed**.
So image *generation* is pure web and ships instantly; image *delivery* needs one rebuild with
`@capacitor/share`. Don't promise "share to WhatsApp" before that lands.

**Also notable:** two of Strava's most-praised mechanics — consistency-over-performance and a
forgiving streak cadence — Daylog already implements in a *more* humane form (EMA strength
score, skip state). And Strava **paywalls custom goals and most of the recap layer**, which a
free private tracker can simply give away.

### Behaviour-design audit — PARTIAL
2 of 4 research areas completed (evidence base, dark patterns) before the session limit; the
ethical-design and retention areas, all 13 verifications and the final grading did not run.
**Re-run after the limit resets** — the script is cached, so completed agents replay free:
`Workflow({scriptPath: '.../behaviour-design-audit-daylog-wf_d9f8a6cb-91a.js', resumeFromRunId: 'wf_d9f8a6cb-91a'})`

## 2026-08-26 — 🚀 LIVE ON GOOGLE PLAY · real Health Connect auto-capture · Strava research

## 2026-08-26 (later) — in-app alarm sound picker · web v146 + bundle 111/71

Kishore asked for an in-app sound change, in the Customize section. Built it using
**Android's own ringtone picker** rather than bundling audio: the user gets every alarm tone
already on their phone plus their own files, at zero app-size cost and with no licensing
questions.

**Design point worth keeping:** the chosen tone lives in **SharedPreferences**, not in the
WebView, because both `AlarmActivity` *and* the fallback notification channel must read it
while the app process is dead. That also means **this is the only native change the sound
feature will ever need** — the web layer can change tone/vibration freely from here on.

- `pickAlarmSound()` → `ACTION_RINGTONE_PICKER` on the alarm stream, via `@ActivityCallback`
- `getAlarmSound()` / `setAlarmSound()` → tone, display name, vibrate flag
- `previewAlarmSound()` / `stopPreview()` → hear it before committing
- `AlarmActivity` plays the chosen tone and honours the vibrate switch
- Web: **Customize ▸ Alarm sound** — current tone, Choose, Preview/Stop, vibrate toggle,
  reset to phone default; degrades to an explanatory hint in a browser tab

**Android gotcha handled:** a `NotificationChannel`'s sound is **frozen at creation** — you
cannot change it later. So the audible channel's id is derived from
`hash(soundUri + vibrateFlag)`, and stale `dp_alarm_audible*` channels are deleted on each
fire. Without this, changing the sound would silently keep ringing the old one through the
fallback path (the path that matters most on Android 14+).

**Verified:** every JS path in the harness (pick / preview / stop / vibrate toggle / reset /
browser fallback), 55/55 tests, 17 screens clean; 111/71 builds, installs on the POCO
(versionCode confirmed 111), launches with zero logcat errors, and
`ACTION_RINGTONE_PICKER` resolves to 12 activities on-device.
**Not yet verified:** the picker round-trip by hand on a real device — both phones went to
sleep and stopped responding to `KEYCODE_WAKEUP` before I could tap through it.

### ⚠️ Another session is committing to this repo
Commits `740e0b1` and `5894c0e` ("PIS sync — push your days straight into the Personal
Intelligence System", plus its own v144 bump) were made by a different session, not me. They
are ancestors of my HEAD so nothing was lost, but **assume concurrent edits**: my What's-new
insert failed once because its anchor text had moved. Re-read `app.js` before anchored edits,
and prefer `tools/bump.sh` over hand-editing versions.

**Pages deployment lock recurred again** (74cd465 failed: "in progress deployment ... cancel
0b7c15a first"). One `workflow_dispatch` re-dispatch fixed it, as documented.

## 2026-08-26 — ALARM FIX VERIFIED ON ANDROID 15 (Samsung SM-M146B) — the platform that was broken

Tested 110/70 on Kishore's personal Samsung Galaxy M14 (SM-M146B, **Android 15 / API 35**),
paired over wireless debugging. This is the first test on a platform where the bug can
actually reproduce — the POCO and realme are both Android 11, where `canScheduleExactAlarms()`
does not exist and exact alarms are always granted.

**Every one of the three fixes was proven load-bearing, in one run.**

1. **The bug condition was present.** `canScheduleExactAlarms()` returned **false** — the app's
   own warning card appeared in Settings ("need one more tap" / "Exact alarms are not
   allowed"). So the new health check correctly detects the real-world denial.

2. **`setAndAllowWhileIdle` fired while the phone was dozing.** The registration showed
   `type=RTC_WAKEUP`, `window=+44s`, and critically **`flags=0x20` (FLAG_ALLOW_WHILE_IDLE)**
   with `policyWhenElapsed: device_idle=--` — Doze was not deferring it. Phone was locked and
   `mWakefulness=Dozing` for ~100s, then:
   `13:56:15.226 Received BROADCAST ... act=...ALARM.399 cmp=.../.AlarmReceiver`
   The 109 `setWindow()` version would have been held until the screen came on — exactly the
   reported symptom.

3. **Android 15 blocked the direct activity launch, as predicted:**
   ```
   E ActivityTaskManager: Background activity launch blocked!
     [... intent: .../.AlarmActivity ... resultIfPiSenderAllowsBal: BAL_BLOCK]
   E ActivityTaskManager: Abort background activity starts from 10615
   ```
   With 109's silent channel that would have been **total silence** — the tester's exact
   experience. Instead the notification went out on **`channel=dp_alarm_audible`**
   (`category=alarm`, `HIGH_PRIORITY`, USAGE_ALARM sound + vibration), and its full-screen
   intent then launched AlarmActivity anyway: screen went **Awake**, `AlarmActivity` resumed.

**Conclusion: the chain now degrades correctly at every step.** Doze → fires anyway;
direct launch blocked → notification still rings; FSI available → screen takes over.

### Incidental findings on that phone
- It had **versionCode 2 / name 47 from 2026-07-19** installed — an early Capacitor build with
  **zero alarm components**. Alarms could never have worked there, independent of the bug.
- **Signing keys matched** (`144d1f76…d728`, verified by pulling the installed APK and
  comparing), so `install -r` upgraded in place and preserved data. Checked *before* installing,
  precisely because a mismatch would have forced an uninstall and destroyed his entries.
- The phone was **100% full** (453 MB free of 110 GB) and refused the install. Freed **8.14 GB**
  by deleting only provably-junk Samsung diagnostics: `/sdcard/log/ewlogd` (2,498 rolling logs
  spanning 2024-05 → 2026-08) and `/sdcard/log/batterystats` (2024 dumps).
  **Did NOT touch the "Telegram cache" he asked about** — inspection showed the 13.6 GB is in
  `files/Telegram/` (7.7 GB `Telegram Video`, 5.9 GB `Telegram Files`), i.e. **saved media, not
  cache** (actual cache was 1 MB). Clearing it would have deleted his videos, so it was left
  alone and reported instead. His login was never at risk either way — Telegram's session lives
  in internal `/data/data`, unreachable from `/sdcard`.

### Test-harness lessons
- **Wireless debugging on Android 11+ uses a random port**, so scanning 5555 never finds it.
  `adb pair <ip>:<pairport> <code>` then it appears as an `_adb-tls-connect` device.
- A MAC address is useless for this, and Android randomises it per network anyway. The one
  Kishore sent was the **router's second radio** (one digit off `192.168.1.1`'s MAC).
- Don't blind-tap a personal phone. Coordinate guesses opened a date picker, a Google search
  and his work app's login screen before I switched to reading bounds from `uiautomator dump`.
- `$UID` is read-only in zsh — using it as a variable name kills the shell.

### Documentation (Kishore's request)
`guide.html` grew from 12 to **19 sections**, adding every feature shipped since v119: today
ring, On this day, mood grid + emotion words, counted habits, skip days, habit strength, habit
ideas, **the exact-alarm permission and what happens without it**, boot survival, OEM autostart
guidance, Year in Pixels, journal prompts, Log-section reordering, Auto theme, Focus/Waves/Gym,
next-day mood effects. Also fixed pre-existing duplicate section numbers (two 8s and two 9s)
and gave text-only sections a `.full` class so they aren't squeezed into the 220px screenshot
column.

## 2026-08-23 — tester on Android 16: alarm silent while asleep + invisible Snooze button

Two real bugs from one test session on an Android 16 phone. Web **v143**, bundle **110/70**.

### 1. "I set the alarm, turned the phone off, nothing happened; I turned it on and the alarm appeared"
That sentence is the whole diagnosis. Two independent faults stacked:

**a) The fallback did not pierce Doze.** 109 fell back to `setWindow(RTC_WAKEUP, at, 10min)`
when exact alarms are denied. **`setWindow` is deferred by idle maintenance** — the alarm sat
there until the device left Doze, which is exactly what happens when you turn the screen on.
Hence "nothing, then it fired the moment I woke it".
**Fix: `setAndAllowWhileIdle()`.** Still inexact (OS rate-limits to ~1 per 9 min per app) but
it *does* fire while dozing, and needs no permission.

**b) The sound lived in the Activity.** `AlarmReceiver` chose the silent channel whenever
`canUseFullScreenIntent()` was true, assuming `AlarmActivity` would open and ring. On Android
14+ **having the permission is not the same as being allowed to launch** — OEM keyguard policy
and background-activity-start rules can still refuse, and then nothing makes any noise at all.
We already had proof of this on the POCO, where MIUI logged
`MIUILOG- Permission Denied Activity KeyguardLocked` and only the FSI notification got through.
**Fix: always post on the audible channel** (`dp_alarm_audible`, USAGE_ALARM sound +
vibration). The notification is now the guaranteed delivery path; `AlarmActivity` cancels it in
`onCreate` when it does win, so the two never overlap.

**Rule: never let the only audible path depend on an Activity that the OS may refuse to start.**

Also fixed: snooze called `setAlarmClock()` directly, which throws on Android 14+ — it now
routes through `scheduleOne()` and inherits the same permission check and fallback.

**Proactive permission ask.** The passive warning card was not enough — the tester never saw
it. `maybeAskExactAlarm()` now fires right after a reminder is saved, once per install, with a
one-tap deep link, plus a `visibilitychange` re-check so returning from system settings
refreshes the state.

### 2. Snooze button invisible in light mode — a CSS specificity collision
`:root[data-mode="light"] .btn-ghost` (specificity **0,3,0**) beat
`.alarm-btns .btn-ghost` (**0,2,0**) and applied `background:#eef1f7`, while the overlay's
`color:#fff` still applied. **White on near-white, ~1.1:1.** Invisible. It only reproduced in
light mode, which is why every earlier on-device test (navy theme) missed it.
Fixed with id specificity (`#alarm .btn-ghost`, 1,1,0) so no theme rule can reach it. Now
4.86:1 in light, navy and black alike.

### That bug class is now caught mechanically
Added a **WCAG contrast check** to `tools/evals/checks.js`. It immediately exposed a systemic
problem: `--warn`, `--good`, `--bad` and `--accent` were tuned for the dark theme and **never
given light-mode values**, so the 🔥 streak number sat at **1.48:1** on light chips, and
counters/totals/deltas at 2.7-3.1:1.

Fix: separate **`--good-ink` / `--warn-ink` / `--bad-ink` / `--accent-ink`** tokens for TEXT,
with dark light-mode values (`#047857`, `#a3560c`, `#b91c1c`, `#3b5bdb`). The fill colours are
unchanged, because they pair with hard-coded dark glyph colours on `.check` elements — a
straight retint would have broken those. Also darkened light `--text-faint` #8b95ab → #6b7280
(3.01 → ~4.8:1).

**Probe false positive worth remembering (the third one):** a gradient background reports
`backgroundColor: transparent`, so the first version walked past it and reported white-on-white
**1.00:1 for all 19 gradient buttons**. It now returns null and skips when any ancestor paints
a background-image.

**Eval movement:** 80 errors / penalty 3524 → **8 errors / 923**, contrast-invisible **72 → 0**,
contrast-low **621 → 42**. The 8 remaining errors are the previously documented tap-target
cases. 55/55 unit tests.

## 2026-08-23 — PRODUCTION ACCESS GRANTED

Applied 2026-08-22 21:07, granted within a day. Open testing is now available too.
Production track is still Inactive — access is a permission, not a release.

**Next action: create the production release from 109 (69).** Not 108 — it still has the
alarm bug, and version codes only increase, so shipping 108 would require an immediate
follow-up update.

**Recommendation recorded: staged rollout rather than 100%.** The alarm fix is verified
firing on the POCO (Android 11) and verified in the shipped dex, but the Android 14+ path —
the only place the original bug exists — has never been confirmed on a real device, because
Android 11 cannot reproduce it. A low initial percentage limits exposure if that path is
still wrong; ramp after a real Android 14+ confirmation.

## 2026-08-22 — applied for production access (109/69 in review)

Rolled out **109 (69)** to the closed "Alpha" track (in review at time of writing) and
**submitted the production-access application at 21:07**. Google reviews the form and emails
the owner, "usually 7 days or less". Production track is still Inactive.

**Critical when access is granted: promote 109, not 108.** Only 108 is currently promotable
(109 was still in review), and 108 contains the alarm bug. Version codes must increase, so
promoting 108 first would ship the bug *and* force an immediate follow-up.

**"Apply for production" does not release anything** — it is an eligibility/permission
request only. The build is chosen later, at the promote step. Applying while 109 was in
review was deliberate: the two reviews run in parallel instead of serially.

### Production form answers (field limit is 300 CHARACTERS, not words)
- **Recruit:** friends/family/colleagues, direct, no paid provider; opt-in link over WhatsApp
  and in person, targeted at people who would genuinely use a daily tracker.
- **Ease of recruiting:** "Difficult" (multiple choice) — installs were reachable but keeping
  testers opted in and actually logging daily took repeated follow-up and per-person help
  with the opt-in flow.
- **Engagement:** ~5-6 daily users giving repeated detailed feedback; the rest intermittent.
  Noted that defects like reminders-not-firing only surface after several consecutive days.
- **Feedback + collection:** in-app form, chat, in person. Fixes listed: Android 14+ reminders,
  navigation rebuild, cramped text, voice typing, PDF export, MIUI theme.
- **Audience:** adults wanting a private offline tracker, no account, uneasy about cloud
  wellbeing apps.
- **Value:** one offline app replacing several trackers, with on-device insights (sleep sweet
  spot, which habits lift mood, peak focus hours, screen-time cost); nothing uploaded or
  paywalled.
- **Expected first-year installs:** 0-10K (honest: niche, no ads, organic only).
- **Changes from testing / readiness:** as above, plus 55 unit tests, layout evals at
  320/360/412px, and on-device verification.

### The one gap to close
The alarm fix is verified on the POCO (Android 11) but **not on Android 14+**, which is where
the original bug lives — Android 11 cannot reproduce it. The tester who reported it should
confirm on 109. Worth closing before any reviewer follow-up.

## 2026-08-21 (later) — alarm fix VERIFIED on the real POCO (109/69)

Tested on the POCO C31 (`VWQCY5HEYHUCYPZP`, Android 11, MIUI) over wireless adb. The cabled
realme was excluded throughout.

**Result: the native alarm fired over the locked screen.** Timeline from `dumpsys`/logcat:

- `FullScreenAlarm.schedule()` registered `*walarm*:io.github.kishore2494.dailypulse.ALARM.399`
- It was accepted as a real **exact alarm clock**: `window=0`,
  `expectedWhenElapsed == maxWhenElapsed`, and it showed up as the OS's
  **"Next alarm clock information"** *and* **"Next wake from idle"** — i.e. Doze-exempt
- Phone: Asleep → Dozing → at `12:32:00.470` the receiver ran, screen went **Awake**,
  `AlarmActivity` became the resumed activity, logcat shows
  `Activity requesting to dismiss Keyguard`
- Audio device left standby while ringing, and returned to standby after dismissal
- The user's 8 real reminders were still scheduled afterwards — the test did not disturb them

**Both notification channels were created exactly as designed**, and the *correct* one was
chosen: on Android 11 `canUseFullScreenIntent()` is true, so the notification went out on the
quiet `dp_fullscreen_alarm` channel and let AlarmActivity own the sound. The fallback channel
`dp_alarm_audible` exists with `sound=content://settings/system/alarm_alert`,
`usage=USAGE_ALARM`, `vibration=[0,500,300,500,300,500]`.

### The most valuable thing this test revealed
MIUI **blocked** the receiver's direct `startActivity()`:

```
W ActivityTaskManager: Background activity start [... isBgStartWhitelisted: false ...]
D ActivityTaskManagerServiceInjector: MIUILOG- Permission Denied Activity KeyguardLocked
```

…and then a **second** START succeeded 400 ms later — that was the **full-screen-intent
notification** path. So on MIUI the FSI notification is what actually delivers the alarm; the
direct activity start is decorative.

**This is the proof that the Android 14+ fallback matters.** On Android 14+ a tracker does not
get `USE_FULL_SCREEN_INTENT` auto-granted, so *both* of those paths fail — which is precisely
the tester's bug — and the only thing left is the notification itself. That is exactly why the
audible `dp_alarm_audible` channel was added. Without it the "alarm" on his phone would be a
silent, non-vibrating notification even after the exact-alarm permission is granted.

### Test-harness notes (for next time)
- `AlarmActivity` is `exported=false`, so `am start` from adb is refused — drive it through the
  app's own **"⏰ Test full-screen alarm (1 min)"** button (`rem-fs-test`), which is the only
  control that exercises the native plugin. **"Test in 15 sec" is JS-only** (`setTimeout` +
  `fireAlarm`) and dies when the screen sleeps — it proves nothing about the native path.
- `BOOT_COMPLETED` is a protected broadcast; shell cannot send it, and `MY_PACKAGE_REPLACED`
  was not delivered to a manifest receiver either. **BootReceiver still needs a real reboot to
  verify** — it is registered on-device (confirmed in `dumpsys package`) but unproven at runtime.
- In `dumpsys alarm`, grep the **tag** (`*walarm*:<pkg>.ALARM.<id>`), not the intent action.
- Drive the UI from `uiautomator dump` bounds, never fixed coordinates — blind taps here opened
  a date picker, a Google search, and the user's work-app login before I switched.
- zsh does not word-split unquoted `$VAR`; `set -- $R` kept "305 286" as one argument and the
  tap silently failed. Use `awk` to split.

### Still unverified
An alarm ringing on **Android 14+** — the POCO is Android 11, where `canScheduleExactAlarms()`
does not exist and exact alarms are always granted, so the original bug cannot reproduce there.
That confirmation has to come from the tester's own phone on build 109.

## 2026-08-21 — ALARM BUG (tester report) — root-caused and fixed · web v139 + bundle 109/69

A tester said his alarm never fired. It was real, and it was three stacked defects. All
required a native rebuild — **bundle 109/69 must be uploaded**; the web part is v139.

### 1. The actual cause: SCHEDULE_EXACT_ALARM is denied by default on Android 14+
We target SDK 36 and declare `SCHEDULE_EXACT_ALARM`. On **Android 14+ (API 34) that
permission is NOT granted at install** — the user has to toggle "Alarms & reminders" in App
info. `AlarmManager.setAlarmClock()` without it throws `SecurityException` on API 31+.

The old `FullScreenAlarmPlugin.schedule()` had ONE try/catch around the whole loop, so:
- the first alarm threw → **every remaining alarm was skipped**, and
- `cancelAllInternal()` had already run → **previously working alarms were wiped too**, and
- JS did `if (nativeShell()) { scheduleNativeAlarms(); ... }` — **discarding the result** —
  and `scheduleNativeAlarms()` itself ended in `catch (e) { return false; }`.

Net effect: the user sets an alarm, sees a success toast, and nothing ever rings. Perfectly
silent failure at three layers.

**Fix:** check `canScheduleExactAlarms()`; when not allowed fall back to
`setWindow(RTC_WAKEUP, at, 10min)` — inexact but it *fires*. Per-alarm try/catch so one
failure can't take out the batch. `schedule()` now returns
`{scheduled, exact, failed, exactAllowed, fullScreenAllowed}`.

**Deliberately NOT using `USE_EXACT_ALARM`** (which is auto-granted): Play restricts it to
apps whose core function is an alarm clock or calendar, and a habit tracker claiming that is
a policy risk.

### 2. Alarms did not survive a reboot
No `RECEIVE_BOOT_COMPLETED`, no boot receiver. Restart the phone → every pending alarm gone
until the app was next opened. The alarm list lives in the WebView's localStorage, which a
receiver cannot read, so `schedule()` now mirrors it into SharedPreferences and the new
`BootReceiver` replays it on `BOOT_COMPLETED` / `QUICKBOOT_POWERON` / `MY_PACKAGE_REPLACED`.

### 3. The fallback alarm was silent
On Android 14+ the full-screen intent is only auto-granted to real alarm/calling apps — ours
is declared "Other", so we don't get it. Android 10+ *also* blocks the receiver's direct
`startActivity()`. So the notification IS the alarm on those phones — and its channel had
`setSound(null,null)` + `enableVibration(false)`, because `AlarmActivity` was assumed to own
the sound. Result: a silent, non-vibrating "alarm". Added a second channel
(`dp_alarm_audible`, `USAGE_ALARM` sound + vibration pattern) used when
`canUseFullScreenIntent()` is false, and `setOngoing` is now conditional on FSI so no stuck
notification is left behind.

### 4. The user could never find out — now they can
New `dp.alarmHealth` + `FullScreenAlarm.status()` + a warning card on Settings ▸ Reminders
that appears **only when something is actually wrong**, each line with a one-tap **Fix**
button deep-linking to `ACTION_REQUEST_SCHEDULE_EXACT_ALARM` or the app's notification
settings. Xiaomi/Redmi/POCO/realme/OPPO/vivo/OnePlus phones additionally get an Autostart +
battery-restriction hint, since those OEMs kill alarms regardless of permissions.

**Rule learned: a scheduling API that can be silently refused must report back, and the
caller must not discard the result. Never `catch { return false }` on a user-visible
promise.**

**Verified:** APK 109/69 builds clean, `RECEIVE_BOOT_COMPLETED` + BootReceiver +
BOOT_COMPLETED filter confirmed merged in the built manifest, signature matches the release
keystore, all four banner states correct (exact denied / notifications off / all healthy /
Fix button calls the right native method), 55/55 unit tests, layout eval unchanged at 8
errors, all 17 screens clean.

**Still needs a real-device check** of an actual alarm firing on an Android 14+ phone — the
POCO was off-network and the only adb device was the cabled Realme, which must not be touched.

## 2026-08-19 (v131-v137) — layout eval suite; habit chip overflow + Log height fixed

Kishore reported "skipped" overflowing the habit chip and the chips being too tall. Rather
than eyeball it, built **`tools/evals/`** — a scored layout probe run across 3 phone widths
x 16 screens (48 combos) with deliberately adversarial seed data. See its README.

**Baseline 103 errors / penalty 1684 → 8 / 797.** Every real breakage class now zero:
`escapes-parent` 50→0, `past-viewport` 10→0, `text-clipped` 10→0, `escapes-parent-left` 4→0,
`tap-tiny` 33→8 (the 8 are documented accepted cases).

### Root cause of the reported bug — a flex-shrink mistake
`.habit` is a flex row; its label `<span>` had **no `min-width: 0`**, so it refused to shrink
below its content width and pushed the "skipped" badge and the streak badge out of the chip.
Fix: the label is the only flexible child (`.hlbl`, `flex:1 1 auto; min-width:0`) and every
badge is `flex: 0 0 auto`.
**Rule: in a flex row with a text label plus fixed badges, the label needs
`min-width:0` or it will push its siblings out of the box.**

Two more, found by the probe rather than reported:
- `.habits` used **`grid-auto-rows: 1fr`**, so ONE wrapping label inflated *every* row in the
  grid. That was the real height multiplier. Rows now size independently.
- Quantity chips cannot fit check+emoji+label+counter+button in a 143px half-column at any
  font size — they now take a full row (`grid-column: 1 / -1`).
- Dropped the "skipped" word: the ⤳ glyph + dashed border + greyscale already say it.

### The height win was not where it looked
Measured the Log's height budget per card instead of guessing. The biggest block was **the
deep log: ten COLLAPSED sections at 79px each = 790px, 19% of the page, to show ten title
rows** — full card padding (17px) + card margin (14px) + the h2's own bottom margin, all
while displaying nothing. Collapsed sections now read as list rows (52px). Plus chip padding
12→9px and min-height 52→46px. **Net: Log -10% at 320/360px, -13% at 412px.**

### A judgment call worth recording
Kishore suggested smaller text to keep two habit columns. Measured it: at 360px a 2-up chip
leaves ~43px of label, and no readable font size fits "No phone in the first hour" in 43px —
even a 2-line clamp cut it. So the grid goes **single-column below 400px**. Costs ~0.13
screens; a habit tracker whose habit names are unreadable is worse. Verified 0/7 truncated
labels at 320/360/412/480.

### Two probe false positives it took a round to learn
1. `text-overflow: ellipsis` legitimately makes `scrollWidth > clientWidth` — v1 flagged every
   correctly-truncating label. Now reports `label-squeezed` only when the width left is
   genuinely unreadable.
2. An `<input>` inside a `<label>` inherits the label's clickable area; measuring the 18px
   checkbox alone was wrong.

### CSS class collision found (third one in this codebase)
`.habit` is shared by the Daily-checklist chips **and** the deep-log `checksField` chips (24
`.habit` elements on the Log, only 7 with labels). Harmless here — both wanted the same
padding/height — but it's the same trap as `.tb-row` (timebox vs throwback). **Still true:
grep styles.css before naming a class.**

Also fixed from eval findings: `.scale` clipped the "10" at 320px; `.act-chip` emoji squeezed;
`.seg-btn` clipped (icons hidden ≤360px); history mood pills escaped their row; 25x16 text
links and 13x13 checkboxes untappable; Waves range slider had a 16px grab area.

**Verified:** 55/55 unit tests, all 17 screens error-free, boolean tap-cycle and the quantity
counter still correct after the markup change. **NOT verified on device** — the POCO was off
the network and the only adb device present was the cabled Realme (`0461B081222138A5`), which
must not be touched.

## 2026-08-19 (v130) — sync UI hidden for production; deploy-lock recurrence note

`SHOW_SYNC=false` shipped (production checklist item #1 done — the Settings sync/login card
is hidden so the "collects no data" Data Safety answer stays unambiguous; a saved `syncUrl`
keeps working silently). 

**Deploy-lock note:** the Pages deployment lock recurred — two pushes ~30 min apart, and the
second Actions run failed with "in progress deployment, cancel <prev-sha> first". No cancel
needed: by the time you react the lock has usually released, so just **re-dispatch**
(`POST /actions/workflows/pages.yml/dispatches {"ref":"main"}`) and it deploys clean. If a
run fails with that error, re-dispatch once before investigating anything else.

## 2026-08-19 (later) — sync plan REVISED to Kishore's design

Kishore overruled the sync-code/zero-knowledge design, correctly: normal users lose secret
codes, and a lost code = lost data. **Decided:** Google Sign-In (native one-tap) →
pay-what-you-want monthly sub (₹9/₹49/₹99, identical feature — "pick what it's worth") →
sync pauses on lapse. One exception negotiated in: **lapsed users can always restore
(read-only) their cloud copy** — guards the broken-phone case that generates Journey's worst
reviews. Accounts trigger Play's mandatory account-deletion requirement (in-app + web) —
scheduled for phase 1. Full spec in roadmap.md.

## 2026-08-19 — sync architecture decided (plan only, nothing built)

Replaced the old "Firebase accounts" roadmap item with a concrete design: **zero-knowledge
encrypted-blob sync on a Cloudflare Worker + R2** — no accounts, the sync code is the login
(hash = storage key, PBKDF2 = encryption key), one opaque blob per user, existing
`applyRemoteState` merge reused unchanged, `If-Match: rev` optimistic concurrency. Billing via
Play Billing + RevenueCat later. Full rationale and phases in `roadmap.md`. Two launch notes:
`SHOW_SYNC` is still `true` in app.js and must go `false` before production; the Data Safety
form changes in the same release that ships sync.

## 2026-08-19 (v129) — quantity habits, habit gallery, journal templates, mood-word highlight

The last big functional gap from `competitors.md` (#3 "quantity habits with At least /
Exactly / Less than" — HabitNow's differentiator) plus two cheap wins, shipped as one batch:

- **Counted habits.** A habit may carry `goal: {n, cmp:'atleast'|'atmost', unit}` in
  `dp.habitcfg`. Its day value is then a **number** (the count); `hVal()` interprets it
  against the goal, and a cached `goalFor()` map keeps the per-day loops fast (the cache
  invalidates in `reloadCfg()`). The Log chip becomes a tap counter: tap +1, − to undo,
  and "at most" chips get a **0** button to log a clean zero (absent ≠ zero: an unlogged
  day is a miss, so streaks aren't free). Exceeding an at-most limit shows red.
  `habitStrength()` now uses **fractional credit** (`hFrac` = min(1, n/target)), Loop's
  partial-credit model — verified: 20 days at half target scores 33 vs ~65 for full.
- **Important data-model note:** for goal habits, a stored `0` means *count zero*, NOT
  skip — `hVal` checks the goal first, so the legacy `0 = skipped` boolean encoding is
  untouched. Quantity habits have no skip state in v1.
- Converted the last raw `e[d].habits[key]` truthy checks (day-detail hb(), discipline,
  weekly counts, search index, PDF report) to `hVal()` — a count of 3 below target no
  longer reads as "done" in secondary stats. Zero raw checks remain.
- **Habit ideas gallery** (`HABIT_PRESETS`, ~20 curated across Health / Mind /
  Productivity / Cut down) — "✨ Browse habit ideas" under the checklist. Kills the
  empty-state stall; the Cut-down section makes at-most goals discoverable.
- **Goal editor** — revived the orphaned `habits` Customize page (it existed but was
  removed from `CUSTOM_PAGES`) and added a 🎯 button per row → at-least/at-most + n +
  unit editor.
- **Journal templates** (Daylio paywalls these): Gratitude / Brain dump / Highlights /
  Idea chips above the journal box, appending with a blank line between.
- **Bug (Kishore):** mood-grid words wrote the #tag but never highlighted. Words now
  render filled with the quadrant colour when their tag is in the journal, and tap
  **toggles** — second tap removes the tag.

Verified: gallery add → 8-tap water counter → done at target; − undoes; coffee ≤2 flow
(unlogged=miss, 0=done, 2=done, 3=miss+red); goal editor save/remove; boolean cycle
unchanged; word highlight round-trip; 55/55 tests; 17 screens error-free.

## 2026-08-19 (v127) — the Log screen is now fully customizable

Kishore: "the log screen customization was not fully customizable." Correct — **Customize ▸
Log screen fields** only ever covered `coreCfg` *fields* (mood, energy, sleep, reflection
questions). The Log's *cards* — Tasks, Daily checklist, Workout, Health, Reflection, Deep log,
Sunday review — were hard-coded in `renderToday()` and could not be hidden or reordered at all.

**New: `dp.logsec` + Customize ▸ Log screen sections.** `renderToday()` no longer contains a
fixed template; it builds a `SEC` map of section-id -> HTML thunk and emits
`logSecCfg().filter(!hidden).map(...)`. Eleven sections, drag to reorder (reuses `enableDrag`),
eye button to hide. `core` carries `lock: true` — reorderable but not hideable, since that card
holds the entry itself.

`logSecCfg()` merges the saved order with `LOG_SECTIONS_DEF`, so **a section added in a future
release automatically appears at the end of an existing user's saved order** instead of
vanishing. That merge is the important part — a naive `saved || default` would silently drop
new sections for everyone who had ever reordered.

**Removed a second source of truth.** v126 shipped ring / On-this-day / mood-grid visibility as
three separate `dp.*Off` localStorage flags. Those are now section flags in `dp.logsec`, with a
one-time migration (`dp.logsecMigrated`) that folds any existing `*Off` flag in and deletes it.
Settings ▸ Log screen widgets stays as a convenience shortcut but reads and writes the same
config, so a card can never be hidden in one place and shown in another.

**Rule: when a feature grows a second place to configure it, migrate to one store rather than
keeping both in sync.**

**Verified:** 11 sections in order, hide/unhide of a mid-list card, core lock respected,
reorder (deep log to top actually renders first), reset-to-default, and the old-flag
migration. 55/55 tests, all 17 screens error-free.

## 2026-08-19 (v125/v126) — CSS class collision, Year in Pixels moved, hide is now reversible

**Bug: "On this day" rows were squashed into three cramped columns.** Cause was a **CSS class
collision** — `.tb-row` was already defined at styles.css:592 for the **timebox** feature with
`display:flex; align-items:center; gap:11px`. My throwback markup reused `tb-*` and silently
inherited that flex row, so when / stats / quote laid out side-by-side instead of stacking.
Renamed every throwback class to `otd-*` ("on this day") and made `.otd-row` an explicit
`display:block`. Timebox's `.tb-row` is untouched.

**Rule: this codebase has one flat global stylesheet with ~1100 lines and no scoping.
Before naming a new CSS class, `grep -n "\.your-class" styles.css`.** A two-letter prefix
is not unique enough — `tb` already meant timebox.

**Year in Pixels moved to the END of Stats ▸ Overview** (Kishore's call). It was the first
card; it's a look-back widget, so it belongs after the numbers and insights, not before them.

**Hide was a one-way door.** The `hide` links on "On this day" and the mood grid set
`dp.throwbackOff` / `dp.moodMeterOff` and toasted "re-enable in Settings" — but no such
Settings control existed. Added a **🎛 Log screen widgets** card in Settings with four
toggles (`dp.ringOff`, `dp.throwbackOff`, `dp.moodMeterOff`, `dp.hapticsOff`), reusing the
existing `.at-row` / `.at-tog` markup and a new `data-widget-toggle` handler. Flags are
inverted (`*Off`), so the switch renders `!flag`.

**Rule: never ship a hide/dismiss affordance without the control that undoes it, and don't
write a toast that names a setting that doesn't exist.**

**Verified:** all four hide → Settings → restore round-trips, `display:block` on `.otd-row`
with stats below when (not beside), 55/55 tests, all 17 screens error-free, screenshots
regenerated.

## 2026-08-19 (late) — Pages deploys fixed properly: it was a stuck deployment LOCK

Supersedes the "Pages builds are flaky, just re-queue" note below. Re-queueing was treating
a symptom. The actual cause, from the first real error message we got all day:

```
Deployment request failed for 618565c... due to in progress deployment.
Please cancel a823d7ef... first or wait for it to complete.
```

**One wedged legacy build (the v123 commit) held the Pages deployment lock, and every
later deploy queued behind it failed or hung.** That is why three commits "errored" with a
generic `Page build failed.`, why one sat at `building` with `updated_at == created_at` for
20+ minutes, and why ~15 re-queues all did nothing — they were all blocked on the same lock.
GitHub's status page reported Pages as fully operational throughout.

**What actually fixed it:** switching Pages from the **legacy** builder to the
**GitHub Actions** pipeline (`.github/workflows/pages.yml`, standard
`configure-pages` -> `upload-pages-artifact` -> `deploy-pages`), then
`PUT /repos/:o/:r/pages -d '{"build_type":"workflow"}'`. First dispatch after the lock
released: **completed/success**, v124 live.

**Why this is the better pipeline, permanently:**
- Real, readable logs. The legacy builder only ever said `Page build failed.` — the Actions
  run named the blocking deployment in one line.
- Re-runnable and dispatchable: `POST /actions/workflows/pages.yml/dispatches -d '{"ref":"main"}'`.
- `concurrency: {group: pages, cancel-in-progress: false}` serialises deploys instead of
  letting them pile onto a lock.

**Diagnostics worth keeping:**
```
T=$(gh auth token -u kishore2494)
# which run, and why it failed
curl -s -H "Authorization: token $T" .../actions/runs?per_page=1
curl -sL -H "Authorization: token $T" .../actions/runs/<id>/logs -o /tmp/l.zip   # real errors
# cancel a stuck deployment (400 if it is already releasing)
curl -s -X POST -H "Authorization: token $T" .../pages/deployments/<sha>/cancel
```

If a deploy ever hangs again: read the Actions log first, and look for a blocking deployment
sha before assuming flakiness.

## 2026-08-19 (late) — v124: Year in Pixels made compact + release versions now bump together

**Kishore's feedback: the pixel grid was too big.** It was. Transposed it from 12 columns x
31 rows to **31 columns (days) x 12 rows (months)** with month labels down the left, and set
a fixed 9px cell height instead of `aspect-ratio`. The card went **1050px -> 234px**, and the
whole Stats overview (year mosaic + stat tiles + insights) now fits one screen. It also reads
like a calendar, which the tall version never did.

### The cache bug this uncovered — read this before shipping a CSS-only change
The compact grid was live on Pages but the phone kept rendering the old square cells, even
after force-stop + clearing `cache/WebView` + deleting the service-worker directory. Root
cause: `index.html` linked `styles.css` and `app.js` **unversioned**, so the WebView HTTP
cache and the Pages edge cache could both serve stale CSS indefinitely. Bumping
`APP_VERSION` and the SW `CACHE` key does nothing for that — neither changes the asset URL.

**Fix, now permanent:** `tools/bump.sh [n]` bumps all three in lockstep —
`app.js APP_VERSION`, `sw.js CACHE`, and the `?v=` query on every local css/js tag in
`index.html`. **Use it for every release; never hand-edit those three.**

Second-order fix: the service worker precaches assets *unversioned*, so a request for
`styles.css?v=124` would have missed the cache and an offline launch would have rendered
unstyled. `sw.js` now matches with `{ ignoreSearch: true }`.

**Verified:** card 234px, 12 rows x 31 cells, 230 pixels coloured, `styles.css?v=124`
confirmed as the loaded stylesheet, deep-link still opens the tapped day, 55/55 tests,
all 17 screens error-free. Store screenshots regenerated for the new layout.

## 2026-08-19 (evening) — v122/v123: reward widgets + a reusable screenshot pipeline

Direction from Kishore: stop adding plain form widgets, add ones that "hit dopamine".
The mood grid worked because it *rewards* the tap; these follow the same rule.

**Shipped:**
- **Today ring** — one dial at the top of the Log showing how complete the day is
  (`todayCompletion()` counts visible core fields + habits + any written reflection;
  a skipped habit counts as answered). Re-rendered on every `autosaveDraft()`, so the arc
  visibly moves as you fill the form, and it buzzes + turns green the moment it closes.
- **Year in Pixels** — 12x31 mosaic of the year coloured by mood (Daylio's most-shared
  screen). Tap a pixel to open that day. Hidden behind a hint until 10 days are logged,
  because a 372-cell empty grid is a terrible first impression.
- **`buzz()`** haptics on habit tick/skip and ring completion, opt-out `dp.hapticsOff`.
  Never fires on routine taps — only completions.
- Shared **`MOOD_SCALE` / `moodColor()`** so every reward widget speaks one colour language.

**Bug found and fixed:** `navigateTo('today')` force-resets `logDate` to today (app.js
~line 5255). The Year-in-Pixels deep link used it and so silently opened *today* instead of
the tapped day. The other deep links (calendar, history, search) all use `show('today')`.
**Rule: deep-linking to a past day must use `show()`, never `navigateTo()`.**

### New: a reusable store-screenshot pipeline
`tools/shots.sh <outdir>` + `tools/seed-store-data.js` + `tools/crop.py`. Replaces the
ad-hoc process that had to be redone by hand every release. Three traps it encodes:
1. `browse screenshot` captures the **full page**, so `position:fixed` chrome (`.topbar`,
   `#nav`) renders at its document offset rather than pinned. The script hides both, measures
   the target element's offset, shoots, then crops to 412x820.
2. **The seed must produce positive insights.** An earlier seed generated "Workout drags your
   mood by 1.0" — arithmetically true, unusable as store copy. Mood now depends on workouts
   *today and yesterday*, which is both realistic and makes the next-day insight read well.
3. **Don't seed an unbroken 400-day streak** — it reads as fake. The seed leaves one gap
   ~186 days back, which is one barely-visible grey pixel in the mosaic.

Empty states also have to be seeded away: the first run showed "nothing synced yet" for
screen time and "Nothing running" for the timeline, so the seed now fills `dp.health`,
`dp.timelog` and `dp.pomohist` too.

**Store assets:** 8 phone shots (412x820, ratio 1.990 — inside Play's 2:1 cap) reordered so
the three most distinctive lead: today ring -> year in pixels -> insights. 3 tablet shots at
1920x1200. Old set archived in `store/assets/.old-screenshots-v121/`.

**Verified:** 55/55 unit tests, all 17 screens error-free, and on-device (POCO, MIUI, system
dark mode ON) the ring, mood grid and year mosaic all render clean with no logcat errors.

## 2026-08-19 (later) — v121: the mood grid

Shipped the top-ranked item from `competitors.md`: **How We Feel's Mood Meter**. A 4x4
pleasantness x energy grid; one tap sets mood AND energy (they were already our two axes),
the quadrant then offers 10 precise emotion words, and tapping a word appends it to the
journal as a `#tag` so it's searchable by the existing tag search. Bidirectional — using
the 1-10 rows re-renders the grid and vice versa. Hideable via `dp.moodMeterOff`.

Also fixed: two `↔` characters in the What's-new copy rendered as tofu boxes in the
Android WebView (the bundled twemoji subset doesn't cover U+2194). Rule: **keep What's-new
and any in-app copy to ASCII punctuation plus emoji that exist in the subset.**

### GitHub Pages builds are flaky — always verify, and re-queue on failure
v120 was pushed and appeared to deploy, but the site kept serving v119 for ~15 minutes.
`build_type` is **legacy**, and the API showed two `errored` builds plus one wedged at
`building` with `updated_at == created_at`. GitHub reported Pages as fully operational, and
an unrelated earlier commit had also errored, so this is builder flakiness, not our content
(`.nojekyll` is present; no Liquid syntax anywhere).

```
T=$(gh auth token -u kishore2494)
curl -s -H "Authorization: token $T" \
  https://api.github.com/repos/kishore2494/daily-pulse/pages/builds?per_page=5
curl -s -X POST -H "Authorization: token $T" \
  https://api.github.com/repos/kishore2494/daily-pulse/pages/builds     # re-queue
```
One re-queue fixed it. **Never assume a push deployed — check `APP_VERSION` on the live
cache-busted URL, and if it lags, check the build status rather than waiting on the cache.**

**Verified on the POCO (Android 11, MIUI, system dark mode ON):** mood grid, emotion chips,
skipped-habit chip, strength bars, "On this day" — all render clean, no OEM dimming, no
logcat errors. 55/55 unit tests; all 17 screens error-free.

**Bundle staged for upload: `store/assets/DailyPulse.aab` is now 108/68** (was 107/67 —
107 did not contain the MIUI theme fix).

## 2026-08-19 — v120: competitor-gap features + MIUI dimming resolved

**Ingested:** teardown of 14 competitor trackers (Daylio, Loop, HabitNow, StayFree, Forest,
Habitica, Finch, How We Feel, Journey, Daybook, Routinery, Habitify, HabitKit, TickTick,
YourHour, Regain) → new page `competitors.md`.

**Shipped (v120, web-only — reaches installed apps without a new .aab):**
- Three-state habits: tap cycles done → skipped → clear. Skips are streak-neutral and
  excluded from the 30-day rate and from mood correlation. Stored as `0` (falsy) so every
  pre-existing truthy check still reads "not done" — no migration needed.
- Habit strength 0-100: EMA, 13-day half-life (Loop's model). Verified against their
  published curve — 96 at 60 perfect days vs their 95.9.
- "On this day" throwback card on the Log (a week / month / 3 months / year ago, tap to open).
- Next-day mood influence in Stats with High/Medium/Low confidence.
- Fixed `ico: 'trend'` — not a real ICONS key, so one existing insight rendered a blank icon.
- Removed a duplicate CSS block referencing the undefined `--muted` token.

**Shipped (v119):** default theme is now **Auto** (follows `prefers-color-scheme`); explicit
Light / Dark navy / Black still available.

**Resolved:** the MIUI grey-wash bug. Root cause was two theme defects from build 106
(no `forceDarkAllowed` opt-out on `AppTheme`; the launch theme inherited AppCompat's DARK
variant). Fixed in **108/68**. The reason it looked unfixed for an hour was a stale WebView
render — see `gotchas.md` for the cold-start + cache-clear procedure.

**Verified:** 55/55 unit tests; all 17 screens render with zero runtime errors; on-device
cold start under system dark mode renders clean `(243,245,250)` and survives a dark-mode
off→on flip.

**Note:** the bundle to upload is **108/68**, not 107/67 as an earlier note in
`play-store.md` said.

# Log (reverse-chronological)

## 2026-08-19 — RENAMED: "Daily Pulse" → **Daylog** (v118) + full ASO keyword plan
User rejected coined names ("Dayvault" felt unfamiliar) and set the real goal plainly:
**people must be able to FIND the app in Play search**; trademark = a note, not a veto.

**Research (4 passes, live Play SERPs in IN + US, + Google's own policy pages) converged:**
the winning shape is **(b) short familiar real-word brand + keyword suffix** — not a coined
name (invisible) and not a bare keyword title (Google explicitly advises titles "be unique…
avoid common terms"). Play's 30-char title is the heaviest keyword field; Play has **no**
hidden keyword field and **fully indexes** the 4000-char description; developer name and
reviews are indexed too.

**Chosen: `Daylog`** — two familiar words, spellable after one hearing; only 6 chars so
"Habit Tracker" fits verbatim; existing Play "Daylog" apps are a **D-day countdown widget
and a watch face** → no wellness rival (unlike Daybook 1M+ or Journey 5M+ which would bury us).
Rejected with evidence: Dayvault/Innerlog (coined + iOS niche clones), Momentum/Ledger/Tally
(live trademarks, wrong intent), Daybook/Journey/Compass (buried by 1M–10M incumbents).

**SHIPPED:** title `Daylog: Habit Tracker & Mood` (28/30) · short `Private habit tracker,
mood log, screen time & focus timer. 100% offline.` (73/80) · long description rewritten
(3141/4000, "habit tracker" 4×, front-loads habit+mood+screen-time for Ask Play, policy-clean).

**Keyword plan saved in store/play-listing.md.** Key measured findings:
- **Winnable at ZERO installs** (each has an unrated/sub-1k app in its top 8): `streak tracker`,
  `routine tracker`, `habit tracker offline`, `habit tracker no ads`, `private journal`
  ("Private Offline Journal" ranks #2 with NO rating), `app usage tracker`, `daily time tracker`
  (thinnest SERP measured — 14 apps), `time log`, `phone usage tracker`.
- **Hopeless:** habit tracker head (Loop 7.6M), mood tracker (Daylio 10M+), screen time
  (StayFree 20M), focus timer/pomodoro (Forest 48M), diary app, time tracker (Toggl B2B).
- **TRAP:** bare privacy words are dead ends — `offline app`/`no internet app` return offline
  **games**/maps. Privacy words only work appended to a category noun.
- **Mechanism:** exact-match titling — every winnable term has a literal title-match app top-5.
- **Underrated (sourced traffic/difficulty):** mental health diary 64/37, emotional tracker 64/38,
  emotional journal 68/42 — only sourced terms with real traffic AND beatable difficulty.
- **User phrasing** (r/androidapps verbatim): they stack negations — "completely offline, no cloud,
  no ads", "no registration required", "100% private" — used verbatim in the description.
- **India:** 22.1% of global Play installs, SERPs markedly softer (unrated single-dev apps rank
  top-8; US payroll/parental incumbents drop out). Indian devs already winning this niche:
  YourHour (Indore 1M+), Engross (Indore 500K+), **Regain (Bengaluru, unfunded, inc. May 2023 →
  1M+ installs / 148K reviews in ~2 years)**. Category is NOT closed.
  Monetization note: IN skews ad-tolerant; Android ARPU ~$72 vs iOS ~$138 → subscription-only
  won't carry an India-skewed base.

**Mechanics:** `tools/rename-app.sh "New Name"` renames 151 files in one command and
**deliberately preserves** the hosting URL (`github.io/daily-pulse/` — the native shell loads it,
so changing it would break every installed app), package id, bundle filenames and SW cache key;
the wiki keeps the old name as historical record. Verified live: title/drawer show "Daylog",
0 stale refs, canonical URL unchanged. Native rebuilt **107/67** with `application-label:'Daylog'`
(verified in the APK) — **this is the bundle to upload**. Device install pending (POCO dropped
off wireless ADB).

## 2026-08-18 (pt 8) — v117: Play REJECTION-RISK audit + compliance fixes (pre-launch)
User asked: "do we need to do anything new, or are there chances Google rejects us?" → audited the shipping bundle against Play policy and found TWO high-severity rejection risks, both fixed:
1. **PACKAGE_USAGE_STATS is a restricted permission** — Play requires a *prominent disclosure BEFORE* requesting it. We were requesting it with only a post-hoc toast. Added a pre-request sheet (what's read: "how long your phone was in use today"; stays on-device; why; how to turn off) with Not now / Continue; the native request now fires only after explicit consent (`dp.usageDisclosure`), and silent background syncs never prompt. All 4 paths verified.
2. **privacy.html disclosed none of it** — zero mentions of screen time, usage access, microphone or health data (it predated those features); a policy/behaviour mismatch is a classic rejection + Data-safety violation. Added "Device permissions and what they're used for" (usage access, mic, notifications/alarms, boot, internet) + "Health-related data" (not a medical device, nothing shared); fixed a stale backup-path reference.
Also recorded a full 8-row **rejection-risk table** + ready-to-paste **review notes** in play-store.md (remaining items are Console-side: sensitive-permissions declaration, data-safety re-verify, keep Productivity category, rename resolves the duplicate-title risk).
Earlier in the session: v116 crash-net + storage-quota guard; Play listing rewritten (2649/4000 chars, title/short-desc options with counts). 55/55 tests throughout.

## 2026-08-18 (pt 7) — v116 launch hardening + listing rewrite + NAME RESEARCH (rename recommended)
3–4 days from publishing, so: harden for strangers, then fix discoverability.
- **v116 — crash safety net**: global error + unhandledrejection handlers show a recovery sheet (Reload / Export backup / Report) instead of a dead blank screen; last 10 errors stored LOCALLY only (`dp.errlog`), Report opens mail with details. **Storage-quota guard**: `safeSet()` wraps all major writes (entries/tasks/notes/docs/timelog/gym/plans) — QuotaExceeded now shows a throttled "storage full, export a backup" toast instead of a silent lost save or crash. Verified: sheet+3 actions+logging, quota no longer throws, every screen has a real empty state, 55/55 tests, 16 screens 0 errors, device-verified on POCO.
- **Play listing rewritten for launch** (`store/play-listing.md`): title/short-desc options with exact char counts; full description rebuilt around the differentiators (insights engine with example sentences, automatic screen time, one-tap time tracker, streak celebrations, search, voice typing, themes, true privacy) — 2649/4000 chars.
- **NAME RESEARCH (subagent) → RENAME RECOMMENDED, keep the icon.** FOUR live Play apps already named "Daily Pulse" (one is a privacy-focused local-only mood tracker in Health & Fitness; another is a feature near-clone in Productivity). Worse: "Pulse" semantically = heart-rate/BP on Play, mis-filing us; "Daily Pulse" has ~zero search demand yet consumes the 30-char title (highest-weight ASO field). PULSE trademark exists in software services (Reg #5235848) — low-moderate risk, but identical-title-in-category adds review risk. Clean candidates: **Innerlog** (cleanest), **Dayvault** (privacy signal), Vitalog, Rhythmlog, Tallyday; keep-Pulse options SteadyPulse/Pulseboard/Pulsecraft. Keyword economics: habit tracker = top value; mood tracker = saturated (Daylio); **screen time = our unique edge**; offline/no-account = low-volume high-convert. Ranking levers 2026: retention/conversion > keywords, free Store Listing Experiments, localize title+short desc. Full details + candidate table saved in play-listing.md. **DECISION NEEDED FROM USER before publishing** (package name never changes — only the store title).

## 2026-08-18 (pt 6) — v113–v115: systematic RESPONSIVE audit (no per-device hacks)
User reported the Log ▸ Health card overflowing, then correctly pushed back: "don't configure for THIS mobile — make it responsive for ALL mobiles properly."
- **Root cause**: the health card reused `.task-summary` (flex row) → 6 cells crushed into one row and clipped values ("4h15m" cut off). Fixed as a real `minmax(0,1fr)` 3-col grid (`.health-grid`).
- **Then built an automated overflow detector** (headless): for widths **320/360/412/480/600/768** it walks every element of every screen + all four Stats tabs, flags `scrollWidth-clientWidth>6px`, excluding native input scroll and intentional ellipsis. Found and fixed with FLUID rules only: habit grid + chips `minmax(0,1fr)`/`min-width:0` (chips crushed at 320px), `.h2-icon` wrap + `.section-collapsible>h2` clip (deep-log chevron poked out on every width), `.corr-row`/`.wow-row` wrap, act-chip label ellipsis, stat grids minmax, `.screen svg{max-width:100%}`, and finally the Connections graph: SVG `<text>` can't be constrained by CSS → node labels clamped to the plot area + truncated to 14 chars, `#graph-wrap{overflow:hidden}`.
- **Result: CLEAN at every audited width (320→768) across all screens and Stats tabs.** 55/55 tests. Device-verified on the POCO: health card now a tidy 3×2 grid with "4h37m SCREEN TIME" fully visible.
- LESSON: prefer `grid + minmax(0,1fr)` + `min-width:0` over flex rows for any multi-cell card; audit by measurement across widths, never by eyeballing one device.

## 2026-08-18 (pt 5) — v110–v112: guided tour, What's-new popup, SEO'd docs (all device-verified)
User: "we need to show them and take a tour of all these functionalities" + "What's-new must be a popup, I never saw the ✕" + "document everything permanently + make the doc page SEO-able".
- **v110 — 🎓 Guided tour**: 8-step coach-mark walkthrough (mood/checklist → auto tasks → auto-tracking → time tracker → Your patterns → Health analytics → Menu/search/pin-tabs → wrap). Spotlight = .tour-spot with 9999px box-shadow cutout over the live element; per-step navigation incl. opening the drawer; auto-starts once after onboarding; replayable via Settings ▸ 'Take the app tour'; hardware back closes.
- **v111**: tour Settings row needed closest() not exact id — real touches land on child spans; headless .click() masked it (LESSON: always use closest() for rows with children).
- **v112**: tour card **pinned to bottom** every step (element-relative positioning could land off-screen — found on device); **What's-new → modal popup** with '🎓 Take the tour' / 'Got it ✓' buttons (w6), shows once per wave 1.2s after boot for onboarded users, back dismisses; **guide.html now documents every feature** (new sections: Your patterns, Auto-tracking, Search & Menu w/ real device screenshots) and is **SEO-ready**: descriptive title, meta description, robots index, canonical, OpenGraph, JSON-LD SoftwareApplication + FAQPage (private/offline/screen-time/free).
- **Native 106/66**: designed splash screen — brand-navy bg + centered rounded logo (layer-list windowBackground, launch theme Theme.AppCompat.NoActionBar + forceDarkAllowed:false; light splash was force-dark-dimmed by MIUI pre-code, so brand-dark = OEM-proof). `store/assets/DailyPulse.aab` = **106/66 — THE bundle to upload** (splash + force-dark fix + speech + screen time).
- **Device-verified**: popup w/ buttons, popup→tour, tour step 1 spotlight on mood scale, step 4 cross-screen on Time tab, splash. Accidentally also verified the on-screen report modal. Ops: phone WebView caches app.js ~10 min (plain URL) — wait TTL or pm clear before device re-verification.

## 2026-08-18 (pt 4) — v107–v109: insight engine, graph explorer, device photo shoot
- **v107 — 🧠 'Your patterns' engine** (the Play-Store differentiator): on-device pattern mining with honest sample guards — sleep sweet spot (mood by sleep bucket), biggest habit mood-lift, mood trend slope, natural bed→wake ±consistency (from tracked sleep), peak 2h focus window (from tracked work), heavy-screen mood cost (terciles), weekday logging blind spot, sleep-regularity score. Pure helpers dpMedian/dpStd/dpSlope; top card in Stats Overview; sample seeder now also writes sleep/work timelog segments so ALL patterns demo. **Connections graph**: pan (1-finger), pinch + wheel zoom via viewBox; pan suppresses node-tap. **BUG: .bar-fill/.bar-track inline spans ignored width/height → Stats bars were NEVER rendering** (user caught it in light mode) → display:block. Tests 44→55. Play-listing gained the insights paragraph.
- **v108** — box typography: reminder time selects no longer clip ('9:00 pr'), stat/health cells clamp() + nowrap ('69 bpm' one line), comfortable select fonts.
- **v109** — pin cap REMOVED (user decision: user's choice; soft tip past 5); '✎ Edit tabs & this menu…' discoverability row at the drawer bottom → Customize▸Tabs.
- **Real-device photo shoot (POCO, v108)**: `store/assets/device-shots/{light,dark}/` — raw 720×1600 + play-ready 720×1440 (2:1, status bar cropped) for log/patterns/health/time/focus/menu in BOTH themes. Patterns card verified on-device in both themes with 6 mined insights. Theme restored to light after the dark set.
- Play note: build 105 upload showed only the harmless deobfuscation warning → safe to roll out.

## 2026-08-18 (pt 3) — v105/v106: sample-data preview for auto-tracking (live, demoed on POCO)
User: "add sample data for all the auto tracking things so I can see how it looks."
- **'👀 Preview with sample data'** on the Stats Health tab (shown when empty OR <5 real days): `seedSampleData()` writes 14 realistic PAST days — health metrics (steps/screen/calories/sleep/active/HR), pomodoro history, and sample entries whose mood/energy honestly correlate with the health story (+ tagged journals so Topics fills). Safety: skips yesterday & day-before (**loggedStreak can't be faked** — verified stays 1), every record `sample:true`, exact removal via `dp.sampleMeta` + **Clear sample** button (yellow banner), direct localStorage writes (no sync/pushState).
- **Demoed on the POCO:** averages grid (6,948 steps · 4h04m screen · 2167 kcal · 7h27m sleep · 69bpm), populated charts incl. today's REAL screen-time bar (2h27m — auto-sync kept updating all day), **Health ↔ You: screen→mood r=-0.68 strong↘, steps→energy r=0.85 strong↗**, "screen = 1.4× your deep work" note; Overview: mood/energy charts + Connected insights (sleep→mood r=0.78). Sample left loaded on the device for the user to browse.
- 44/44 tests; range auto-switches to 30d on seed. Ops: phone screen sleeps during long CDN waits (keyevent 224 + 82 to wake); plain-URL cache ~10min — poll before device checks.

## 2026-08-18 (pt 2) — Theme overhaul + FULL functional pass on the POCO (v103/v104 web, native 105/65)
User demands: light theme broken → make LIGHT the DEFAULT; reminders card boxes overflowing; guide must follow the app theme; test everything end-to-end.
- **v103:** light = default theme (fallback navy→light, THEME_MODES reordered, meta theme-color follows mode); **reminders card redesigned** (row = bell·time·label·× + full-width mode pill; add-row/test-buttons wrap at 360px); **guide.html follows the app theme** (reads dp.settings.mode pre-paint; full light palette + light backbar).
- **"Light theme not working" ROOT CAUSE:** the POCO's system dark mode → **WebView force-dark auto-inversion** (bg rendered #202226, not our navy — the tell). v104 declared color-scheme (CSS+meta+JS) — required but NOT sufficient on MIUI. **Native 105/65:** `forceDarkAllowed=false` in the activity theme + `WebSettings.setForceDark(FORCE_DARK_OFF)` (API 29–32) in MainActivity → **verified: system dark ON + app light = renders #f4f6fb exactly.** Fixes OEM force-dark on ALL devices. → **UPLOAD 105/65** (supersedes 104; also contains speech + screen-time modules).
- **Full functional pass on-device (light, system-dark ON), all PASS:** 5-step onboarding → Log (mood tap → streak 1 live; task add → 0/1 auto-cells; habit ✓); Time (Work timer runs w/ Stop; **ongoing notification id=770 w/ 2 actions confirmed in shade**); Focus (pomodoro round 1/4 counting); Reminders (onboarding-created 9:00pm present; **Test alarm → full-screen red takeover; hardware back CANNOT dismiss it** (v94 guard)); guide light + back→Settings; **Search 'milk' → 1 result, highlighted, found the task created mid-test**; exit dialog Stay.
- Ops learnings: GitHub Pages plain-URL cache = max-age 600 (phone fetches unbusted URLs — wait for the PLAIN url to flip before device verification); wireless adb drops on idle (adb connect re-attaches); `cmd uimode night yes|no` toggles system dark for testing (restored to yes).

## 2026-08-18 — REAL-DEVICE E2E (POCO C31 via wireless ADB) + v100–v102 fix loop + competitor research
First full end-to-end session on real hardware (192.168.1.6:5555, Android 11, WebView 150; cabled Realme left untouched). Installed build 104 via adb; granted RECORD_AUDIO (pm grant) + usage access (appops set android:get_usage_stats allow).
**VERIFIED WORKING on-device:** 5-step onboarding (privacy badge → habits → activities → deep-log picker → reminder step, native time input); auto task counts; icon system (nav/drawer/cards/checklist); Menu drawer; **native voice typing** (logcat: GoogleRecognitionService onStartListening, VOICE_RECOGNITION audio source; Speak button red rec state); **REAL screen time** — 0h28m auto-synced at boot with no user action → Health card cell + Stats▸Health orange bar chart w/ date axis; hardware back (Stats→home→'Exit Daily Pulse?' dialog); exit Stay.
**UI bugs found on-device → fixed (v100, v102 batches):** (1) gradient-clip titles mispaint on Android WebView even at 0% stops (compositing offset — 'Today'/'Pick your'/'Daily Pulse' part-invisible) → ALL gradient text replaced with solid colors (topbar/ob/guide h1, pm-score, ms-num; light variants too); (2) bed/wake time inputs rendered blank → '--:--' overlay via .bw-cell.bw-empty (toggled on change) + .bw-dur spacing; (3) 'Journal entry 📓' glyph broken in Twemoji → label now plain (default+backfill); (4) Stats segment tabs + Range label emoji → line icons (.seg-btn flex). Process per user: collect all issues → one batch → one deploy → re-verify (Pages build was slow/stuck once; POST /pages/builds re-queued it).
**v101** (same session): onboarding privacy headline card + deep-log picker step (obHideD default-hides health/finance/digital/growth/haircare/skincare).
**Competitor research** (subagent, Daylio/Loop/HabitNow/Me+/Forest/Journey…): top web-shippable gaps = Year in Pixels (S), streak grace + flexible schedules 3x/wk (M), PIN lock (S), CSV import (S), notes per check-in + week-start config (S). Monetization norm: freemium subs or one-time unlock; free/one-time fits our privacy positioning. Our differentiators for listing copy: all-in-one (replaces 3–4 apps), truly private (no account/cloud/ads), built-in time tracker + pomodoro.
**Play track note:** testers still get Speak/screen-time only after the user uploads build 104 to closed testing (POCO got it via adb).

## 2026-08-16 — v99 + native 104/64: REAL screen-time tracking (aab awaiting upload)
User: auto-tracking must show real data with analysis. Shipped phase 1 of the native module:
- **Native build 104/64**: `HealthConnectPlugin.java` (Java, registered in MainActivity) — `screenTimeToday()` via UsageStatsManager **event pairing** (ACTIVITY_RESUMED→PAUSED/STOPPED per package + open tail to now — the accurate method, not the lossy daily-bucket sum); `requestPermissions()` checks AppOps OPSTR_GET_USAGE_STATS and auto-opens ACTION_USAGE_ACCESS_SETTINGS; `today()` returns nulls (HC client = phase 2); `isAvailable()` reports {screenTime:true, healthConnect:false}. Manifest: PACKAGE_USAGE_STATS (tools:ignore=ProtectedPermissions). Compiled clean; verified in .apk. In store/assets, **user must upload**.
- **Web v99**: silent syncs skip requestPermissions entirely (native may open a settings page — must never happen in background); explicit Sync guides to Usage access; all-null days never stored; **auto-sync on app open (4s) + resume** so screen time flows into the Health card/tab/correlations/WoW hands-free.
- Play note for production: PACKAGE_USAGE_STATS is a sensitive permission — production review will ask for a declaration; Daily Pulse fits the permitted "digital wellbeing" use case. Phase 2 = Health Connect client (Kotlin, minSdk 24→26 bump, HC permission contract) for steps/sleep/calories/HR.

## 2026-08-16 — v98: auto-collected data surfaced in Stats (live)
User: "we collect automatically — where is it shown in Stats? show it properly." Found + fixed a real gap: **pomodoro history was being discarded** (only today's count in `p.done`). Now `pomoAdvance` persists `dp.pomohist[date]=n`; Stats Overview gained three "auto" cards: 🍅 Focus sessions (chart + total + total focus time from cfg.focus), ✅ Tasks completed/day (the v76 auto counts, first time charted), ✍️ Words written/day (journal+reflections word counts). Cards hide with no data. `dp.pomohist` + `dp.health` added to BACKUP_KEYS. Sensor metrics (steps/screen/etc.) already have the v95 Health tab — still awaiting the native module for real data. 44/44 tests.
Harness note: browse-daemon page context does NOT survive across separate Bash invocations — always run server+goto+js in ONE block.

## 2026-08-16 — v97: 44-test suite + light onboarding fix (live)
- tests/unit.js grew 26→44: safeParse, pearson (±1/degenerate), snippet (highlight/escape/truncate), bestHabitStreak, trackedSleepHours (cross-midnight + ended-only), fmtMin. All green.
- Light-mode: `.ob-inner h1` used the white gradient → invisible on light (same class of bug as pm-score/nav-label); added the dark-gradient override.
- Learned (harness): headless Chromium doesn't advance CSS animations without painted frames — a screenshot right after `navigateTo` can catch `.screen.on` at opacity 0. Force a paint (extra screenshot / delay) before judging "blank screen" from a shot; verify via DOM.

## 2026-08-16 — v96: global Search + onboarding reminder + backup nudge (live)
- **🔍 Search screen** (`s-search`, in the Menu drawer; NAV_DEF k:'search'): searches entries (journal/wentWell/improve/weekWins/weekFocus), tasks, notes, plans (name+items), Write docs (title+blocks), events. Debounced input, grouped cards with counts, highlighted snippets (`snippet()`), deep links per type (log→that day, plan→curPlan, doc→curDoc, event→calendar day). Stats "Your topics" tag chips are now buttons (`data-searchtag`) that jump into a tag search.
- **⏰ Onboarding step 4** (dots now 0-3): "Never miss a day" — checkbox (default on) + time (default 21:00) creates a 'Log my day' notify-mode reminder on finish + web Notification permission request. Retention lever for production.
- **💾 Backup nudge:** boot check (2.5s delayed) — ≥10 entries & no backup 14d+ → weekly toast pointing at Settings ▸ Backup (`dp.backupNudge` throttle).
- Verified: 5 result groups/highlights/deep-links, tag→search, onboarding reminder creation (20:30 test); 26/26 unit tests; 16 screens 0 errors.

## 2026-08-16 — v95: Stats surfaces everything we track (live)
User: "we track screen time and more — where is it shown?" — the dp.health store was only visible on the Log's today card. Shipped:
- **New ❤️ Health tab in Stats** (4th segment): averages grid (steps/screen/kcal/sleep/active/HR), per-metric date-axis bar charts gated by the Auto-tracking toggles, **Health ↔ You** correlations (screenMin→mood, steps→mood, steps→energy, exerciseMin→energy via `hPairs`+pearson, ≥5 paired days), and a screen-vs-deep-work ratio note ("4h45m/day — 1.7× your deep work"). Distinct states: master-off → "switched off in Settings"; no data → "coming in a Play update".
- **Overview additions:** 🏅 Best days (best mood / most deep work / most steps / most tracked, dated, range-scoped) + #️⃣ Your topics (journal #tag counts, top 8 chips). Week-over-week gained 📱 screen-time and 👟 steps deltas.
- **Checklist tab:** 🏆 Streak leaderboard (current 🔥 vs best-ever per habit, medal-ranked; `bestHabitStreak()`).
Verified with seeded health data (6 stats, 5 charts, corr rows, off/empty states); 26/26 unit tests; 15 screens clean.

## 2026-08-16 — v92–v94: asset refresh, What's-new, pre-production hardening (live)
8 days left of closed testing (production apply ~Aug 24). Full-speed session per user.
- **v92:** ALL visual assets regenerated from the live app (old ones showed the pre-v82 emoji design): Play phone screenshots 412x820 (log-with-tracked-chips / time / stats-analytics / habits / 21-day-streak-celebration hero), tablet 1920x1200 ×3, all 9 guide images (more.png now = side drawer). **USER: upload to Play listing.** +21-day milestone message tier.
- **v93:** What's-new card — one dismissible card per release wave (`dp.whatsnew`, WHATS_NEW.v='w3') at the top of Log; brand-new users skip it (onboarding sets the flag).
- **v94 — third bug-hunt (subagent) fixes, 10 findings:** [HIGH] Android date-dialog **Clear** stored a ''-keyed entry → permanently crashed Stats (validate + boot migration purges invalid keys + NaN guard in weekday agg); [HIGH] sync re-render on an unpinned screen called `show('__menu')` → blank app (now re-renders the visible screen); [HIGH] running work timer froze partial hours into deep-work (ended-segments only) + a Health sync alone created a logged day → phantom streak credit (persist only when the entry exists); [MED] `safeParse()` at 24 storage sites — corrupted localStorage no longer white-screens boot, cfg getters reject non-arrays; [MED] Enter-to-add left the nav hidden (kbd-open cleared + MutationObserver safety net); [MED] dictation double-tap race (post-start stop check) + textareas re-queried by selector so re-renders don't lose speech; [LOW] unhide can't demote a visible pin; minutes-only duration = 0.5h; alarm-first handleBack; renderMore icons/hint. All verified; 26/26 unit tests; 15 screens clean.
- **play-store.md** gained the PRODUCTION CHECKLIST (SHOW_SYNC off, upload v92 shots, promote 103/63, content re-check) + drafted answers for Google's production-access questions.

## 2026-08-16 — v91: tracker→Log connection, real analytics, streak rewards, widget bridge (live)
Backup: `backup/v90-preanalytics` (pushed). Four user asks in one release, all browser-verified + 26/26 unit tests:
- **Sleep/deep-work duplication FIXED (one source of truth):** Log auto-fills sleep/deep-work from Time-tracker Sleep/Work segments when empty (`trackedSleepHours`/`trackedHours` + `trackedInfo` in loadDraft); a `tracked-chip` shows "from your Time tracker", and when a manual value differs, "tracked 7h — tap to use" adopts it (`data-use-tracked`). Sleep semantics: the FULL night that ENDS on this date (23:00→07:00 = 8h, no midnight clipping; 16h/segment cap).
- **Stats "Connected insights" card (Overview):** `pearson()` correlations (sleep→mood, sleep→energy, deep-work→mood, energy→deep-work; requires ≥5 paired days; shows strong/moderate/weak, ↗/↘, r, sample size), workout-day vs rest-day mood diff, and a **This week vs last week** table (mood/sleep/deep-work/tracked-time/workouts, ▲▼ colored deltas). Placeholder card invites logging ~5 days when data is thin.
- **Streak milestone rewards:** full-screen confetti overlay (`#milestone`, 44 CSS-animated pieces, gradient number, per-tier message, vibration) at 3/5/7/10/14/21/30/50/75/100/150/200/365-day logging streaks; shown once per milestone per streak run (`dp.milestones` keyed `n:runStartDate`); triggered from `saveDraftNow` (today only); hardware back + tap closes; reduced-motion respected.
- **Widgets:** Android home-screen widgets are pure native (RemoteViews — can't run web code). Web side is ready: `pushWidgetData()` after every save sends {streak, mood, tasksDone/planned, steps, sleepMin, running-timer, updated} to a future `WidgetBridge` native plugin (no-op today). Native widget joins the rebuild list.
- **NATIVE PHASE queue (device session):** Health Connect (sleep/steps/cal/cardio/HR), UsageStats screen time, WidgetBridge + AppWidget, on-device Speak test (build 103/63 uploaded).

## 2026-08-09 — v90: Auto-tracking toggles + screen time contract (live)
User: auto-tracking (sleep/cardio/etc.) must be enable/disable-able from Settings; also asked for **screen time** capture. Shipped **Settings ▸ 📈 Auto-tracking**: master switch + per-signal toggles (sleep, steps&distance, calories, workouts/cardio, heart-rate, screen time), stored in `DB.settings().autoTrack` (`autoTrackCfg()`/`saveAutoTrack()`, defaults all-on). Semantics: OFF = **not collected** (syncHealth stores null for disabled signals, no sleep auto-fill when sleep off, master off = no sync + no Health card on Log). Screen time added to the native plugin contract — `HealthConnect.screenTimeToday() → {screenTimeMinutes}` (Android **UsageStatsManager**, needs the special "Usage access" grant — native rebuild, like HC). Health card shows only enabled metrics incl. screen time (fmtMin). All behaviours verified with a mocked plugin; 0 JS errors. NOTE: the actual sensor data still needs the Health Connect / UsageStats native modules (device-testing phase) — these toggles gate what the app is ALLOWED to collect once that ships.

## 2026-08-09 — v89: tab customization restored (live)
User asked for tab customization back after v78 removed it. Re-added **Customize ▸ Tabs & navigation**: choose WHICH 4 tabs fill the fixed bottom bar (drag order, rename, hide, 🎯 default tab) — the bar itself stays 4 + ☰ Menu. Pin cap enforced with a toast (was silently dropping the 5th pin); NAV_DEF default pins trimmed 5→4 (`cal` unpinned) so defaults agree with the cap; `navCfg()` now always takes `ico` from NAV_DEF (fixes existing users' stored emoji-era configs showing emoji in the bar after v82) and clamps legacy >4-pin configs. Browser-verified end-to-end + 26/26 unit tests. Also earlier (v88, 2026-08-04): native speech build **103/63** uploaded to closed testing — only warning was the harmless deobfuscation note; awaiting on-device Speak test.

## 2026-08-03/04 — Big rework: v75→v85 (all live on web = live in native app too)
Native app loads the remote GitHub Pages URL, so ALL of this reached the installed app with NO rebuild. Backups: `backup/v74-prerework`, `backup/v82-preicons` (both pushed).
- **v75** dedup Settings in menu · bottom nav hides while typing (keyboard overlap) · How-to back→Settings (`index.html?go=settings`).
- **v76** Log: task done/planned now AUTO from the Tasks list (read-only `taskCounts`) · quick-add task + quick-add checklist item on the Log home.
- **v77** Sleep = Bed→Wake time → duration (cross-midnight, `bedwakeHours`) · Deep-work = hours+minutes duration picker. `DEFAULT_CORE_FIELDS` gained `bedwake`/`dur` flags (backfilled).
- **v78** Bottom nav is now FIXED; side menu lists only non-bottom screens; removed Tabs & Daily-checklist from Customize.
- **v79** 💪 Workout card on Log opens the logger · Stats range is a DROPDOWN (Today/7/14/30/90, default 7) · bar charts show date-axis labels.
- **v80** Removed the verbose "your data lives on device" card; kept a compact Backup & restore (export/import is the ONLY restore path — PDF is read-only).
- **v81** Fixed Log layout — sleep/deep-work pickers now full-width rows (were crammed into the 2-col grid).
- **v82–v84 — PROFESSIONAL ICON SYSTEM (replaces emoji chrome):** `icon()` + Lucide-style inline SVG set; nav + drawer use line icons; rich accent-tinted `hicon()` chips on every card/section header; default habit chips use icons; a global `decorateHeaders()` + MutationObserver swaps a leading emoji in ANY h2/menu-icon → mapped icon (EMOJI_ICON) across all 14 screens (33 header icons, 0 leftover). Emoji kept only for user-typed custom content. Twemoji font (v74) still loads for any remaining user emoji.
- **v85** Real **PDF report** via self-hosted jsPDF (`generatePdfReport`, SW-precached) — saves via share sheet/download + toast + native notification (window.print didn't work in WebView); `saveFile()` now handles binary blobs. **Re-enabled `SHOW_SYNC=true`** (Google Sheet sync/login) for testing — ⚠️ **set back to false before PRODUCTION**.
- **Unit tests**: `tests/unit.js` — 26 tests on pure logic, all pass (re-run after each batch).
- **STILL PENDING**: Health Connect native scaffold (sleep/steps/distance/calories/workouts/HR — needs rebuild + Play health-data declaration); the 3 tester "previous errors" (deep-log/time/reminders) — NO JS crash reproduces, need screenshots.

## 2026-08-02 — v74: light-mode drawer/modals + professional Twemoji emojis (live)
Tester report: opening the side drawer in light mode showed a black panel with invisible text; also wants consistent/professional emojis instead of each device's own ("junkie/amateur").
- **Light-mode drawer/modal bug:** `.drawer`, `.copy-box` (export modal) and the exit-confirm used `background: var(--card, #141c2e)` — but there is NO `--card` variable (it's `--bg-card`), so they ALWAYS fell back to the hardcoded dark `#141c2e`. Fine in dark mode, but in light mode = dark bg + (correct) dark text → invisible. Fixed all three to `--bg-card`/`--border`/`--text`; drawer/rows/modals now correct in navy/black/light.
- **Professional emojis:** self-hosted **Twemoji COLR** font (`fonts/twemoji.woff2`, 493KB, converted from Mozilla's 1.47MB ttf via fonttools; COLR because Chromium/WebView don't support SVGinOT). Added `@font-face 'Twemoji Mozilla'` + appended it to every font stack (`--font-display`, body, all `'DM Sans'` spots) as the emoji fallback — emoji-only font so text still uses DM Sans/Sora. Precached in `sw.js` ASSETS for offline. Result: one clean flat emoji set on every device. NOTE: app already loads Google Fonts from CDN, so a self-hosted font is consistent with existing behaviour and actually MORE offline-safe.
- **Tested end-to-end (user demanded):** 15 screens × 3 themes = 0 JS errors; drawer + copy + exit modals readable in light (white bg, dark text); `document.fonts.check('Twemoji Mozilla')`=true and applied on `.habit .emoji`; full regression battery all PASS — autosave cross-day (no loss), gym-field preserve, surgical scale tap, back sub-view, pomodoro catch-up (no overflow), cross-midnight block, export→import round trip.

## 2026-08-02 — Autonomous session: v73 (2nd bug-hunt: edit flows) (live)
Second read-only bug-hunt subagent covered Customize/Gym/Calendar/Reminders/Write/Focus/Waves. Fixed (browser-verified):
- **[HIGH data-loss] Gym note lost on date-switch mid-debounce:** the gym log-input autosave read global `gymDate`/`gymDraft` at fire time (Log had this fixed, Gym didn't). Now `persistGym(silent, date, draft)` and the debounce captures `(capDate, capDraft)` at schedule time.
- **[MED freeze] Pomodoro catch-up recursion:** `renderFocus`→`pomoAdvance`→`renderFocus` recursed one frame per elapsed phase (the `guard<20` reset every call, useless) → stack-overflow with short phases + long absence. Now a **silent bounded loop** (`pomoAdvance(true)` skips chime/toast/segments/alarm/recursion; `guard<1000`); after the loop it chimes once + schedules one alarm for the final phase. Verified: 8h away on 1-min phases survives in ~1.5s, lands on the correct future phase.
- **[LOW-MED] Calendar event alarm w/o time:** showed ⏰ but could never ring → now requires a time when the alarm box is ticked.
- **[LOW] Back from Customize hub:** now goes to Settings (mirrors the on-screen "← Back to Settings") instead of the home tab.
- **Deferred (documented):** #2 web-only same-minute reminder swallow (native schedules each reminder as a separate alarm id, so testers on the app are unaffected); #4 gym `workoutsDone`/`workoutDetail` counts orphaned `dayId/exId` ticks after a day's group is reassigned in Customize (uncommon); #6 native alarm `seq++` ids can cross the reserved-700 boundary only at unrealistic reminder volume. Agent confirmed Write editor, drag-reorder, deep-log/gym config editors, waves audio, .ics export all sound.
- Regression: normal Focus render + active-phase (no premature reconcile) + all-screens smoke = ZERO JS errors.

## 2026-08-02 — Autonomous session: v71 cross-midnight, v72 Done merge-safe + QA (live)
- **v71:** manual "forgot to track" time block can now cross midnight (`b<=a` → `+24h`, e.g. 23:00→07:00 sleep); rejects identical start/end. (bug-hunt #6)
- **v72:** the manual **Done** button had the same blind-`putEntry` clobber risk as autosave + left the debounced timer running → now clears the timer and routes through `saveDraftNow()`, so it preserves Gym/Time fields identically.
- **QA verified this session:** full **export→wipe→import round trip** restores all data (entries/tasks/habits/journal) — restore path is safe. **All 15 screens** (today/time/tasks/notes/plans/gym/habits/dash/cal/write/history/settings/focus/waves/custom) render with **ZERO JS errors** after v67–v72. No horizontal overflow anywhere; all 3 themes clean.
- Net this session: v67→v72, 6 releases. Everything web (auto to testers). Backup `backup/v66-autonomous` pushed.

## 2026-08-02 — Autonomous session: v69 theme fixes, v70 bug-hunt fixes (live)
- **v69 — light-theme contrast:** `.pm-score` (Polymath hero) used a `#fff→#b9c8ff` gradient invisible on white cards → now `var(--grad-accent)`. Active bottom-nav label was `#fff`, invisible on the white light-mode nav → added `:root[data-mode="light"] .nav button.on { color: var(--accent) }`. Caught in a light-mode screenshot QA. All 3 themes (navy/black/light) verified clean.
- **v70 — fixes from a read-only bug-hunt subagent** (browser-verified):
  - **[HIGH data-loss]** debounced `autosaveDraft` read the `draft`/`logDate` globals at *fire* time; editing a past entry then switching day/tab within 700ms lost the edit or wrote it to the wrong date. Fixed: capture `targetDate`+`targetDraft` at schedule time (loadDraft deep-clones so the ref stays intact) → `saveDraftNow(date,d)`. Added `flushAutosave()`.
  - **[MED data-loss]** autosave blindly overwrote the whole entry, clobbering Gym/Time fields. Fixed: `saveDraftNow` preserves `workoutsDone`/`workoutDetail`/`timeSummary` from the stored entry.
  - **[MED nav]** hardware back ignored sub-views. Fixed: `handleBack` now steps back within Write article (`curDoc`), Plan detail (`curPlan`), Gym day (`gymView`), Customize sub-page (`customPage`) before leaving the screen.
  - **[self-XSS]** escaped config-derived labels on the Log screen (scale/num/text/checklist labels + options, habit label/emoji) — the last unescaped `innerHTML` sites.
  - **DEFERRED (documented):** #3 timelog-merge heuristic can drop a device's un-pushed segments — sync-gated (SHOW_SYNC=false), fold into the existing sync-hardening item. #6 manual "forgot to track" block can't cross midnight (`b<=a` rejected). #7 two reminders at the same minute: the 2nd is marked notified but `fireAlarm` early-returns if the overlay's already up → never rings. #8 the v68 surgical habit tap doesn't live-refresh the `🔥streak` badge (self-heals on next full render). Bug-hunt confirmed all other user free-text is consistently escaped; SW + pomodoro math sound.

## 2026-08-02 — Autonomous session: v67 how-to, v68 smoothness (live)
User asked to "go hard" autonomously for a few hours with backups. Backup: tag `backup-v66-live` + branch `backup/v66-autonomous` (pushed) + `.backups/v66-<sha>/`.
- **v67 — How-to "unnamed button" fixed:** the guide opened via `target="_blank"`, which inside the installed WebView spawned an in-app browser whose **unlabeled close button** was the "unnamed button" testers saw. Now the menu row (`app.js` ~2916) opens `guide.html` in-place (no `_blank`), and `guide.html` has a sticky, clearly-labeled "← Back to Daily Pulse" bar at the top (plus the existing bottom CTA).
- Confirmed already-built (discoverability, not missing): **timer start alert** (▶ toast in `startAct`) + **ongoing timer notification** (`refreshTimerNotif` schedules an ongoing LocalNotification w/ Pause/Stop, native + POST_NOTIFICATIONS); **custom deep-log** sections/fields (Customize ▸ Deep log, `cfg-add-deepsec`). The side drawer (v63) improves discovery.
- **v68 — smoother Log + accessibility:** scale/checklist/habit taps now do **surgical class toggles** instead of `renderToday()` full rebuilds — kills the flicker/scroll-jump on the most common interactions (the "not smooth vs Focus Plant" feel). Added `@media (prefers-reduced-motion: reduce)` + `scroll-behavior:smooth`. Browser-verified taps persist correctly.
- QA: no horizontal overflow on any screen (today/time/dash/habits/gym/history/settings/cal/write all 0px); **light theme verified fully light** via screenshot (white bg/cards, dark text, centered footer, working time picker) — resolves the earlier "make it fully white" ask. A read-only bug-hunt subagent ran over app.js in parallel.

## 2026-08-02 — Batch 5: Suri's feedback (v66, live)
Tanglish tester feedback, all web (no rebuild — back button uses the already-bundled @capacitor/app plugin, confirmed `include ':capacitor-app'` in native settings.gradle). Browser-verified.
- **Uniform habit cards:** `.habits { grid-auto-rows: 1fr }` — all cards equal height, clean grid (was ragged with multi-line labels like "Project — Space tech").
- **No nav flash on open:** static index.html nav updated to match the default render (Log/Time/Focus/Stats/Menu) so there's no button-swap; plus `.nav{visibility:hidden}` until JS adds `.ready` after first `renderNav()`.
- **Android back button** (`handleBack` + `@capacitor/app` `backButton` listener): closes any open overlay (drawer/copy-modal/report/exit-confirm) → else navigates to the home/default tab → else shows an "Exit Daily Pulse?" confirm (Stay/Exit; Exit → `App.exitApp()`). Ignores back while alarm ringing or onboarding.
- **Centered Log footer:** wrapped the auto-save hint + Done button in `.log-footer` (flex column, centered).
- Note on the screenshot: onboarding still showed 12 habits on Suri's device because that's their STORED `dp.habitcfg` from a pre-v62 install; new installs get the trimmed 4. Not a bug.

## 2026-08-02 — Batch 4: Stats redesign (v65, live) + native 101/61 uploaded
- **v65 Stats redesign (web, live):** replaced the 17-card scroll-wall with a **segmented control** (`dashTab`: Overview / Time / Checklist) — directly answers testers' "simplify, remove clutter, separate time vs checklist". Overview = key stats + Polymath + mood/energy + insights + connections graph; Time = time analysis + sleep + deep-work + workout volume + gym breakdown; Checklist = habits + tasks + wellbeing scales + tracked numbers + mood calendar/weekday. New **`barChart(values,color,{max})`** — daily trends (mood/energy/sleep/deep-work/workout/polymath) now render as bar charts instead of line charts. Range row hidden on Checklist. Browser + screenshot verified.
- **Native build 101/61 UPLOADED by user** to Play closed testing (was awaiting upload in batch 3). Play showed 2 harmless warnings at Preview&confirm: (1) "no longer supports 20 devices" — RECORD_AUDIO implies an `android.hardware.microphone` feature req, dropping ~20 mic-less devices (~0%, mostly TVs); safe to proceed. Optional future fix: add `<uses-feature android:name="android.hardware.microphone" android:required="false"/>` (needs rebuild → 102). (2) no-deobfuscation-file — expected, we don't obfuscate. User advised to roll out.

## 2026-08-02 — Batch 3: web export fix (v64, live) + native rebuild 101/61 (awaiting upload)
- **v64 (web, live on both repos):** universal `saveFile(filename,content,mime)` — CSV / full-backup JSON / reminders ICS now work INSIDE the app (they silently failed before: WebView has no download manager). Path: Web Share API file → Android share sheet; else a copy-out modal (`showCopyModal`, textarea + Copy/Share). Browser still does a real download. Fixes testers' "export/backup/CSV not working" with no rebuild. Browser-verified all three routes.
- **Native rebuild (NOT web):** `daily-pulse-native` versionCode 100→**101**, versionName 60→**61**; built signed `bundleRelease assembleRelease` (BUILD SUCCESSFUL, ~1m22s). Verified .apk has RECORD_AUDIO + POST_NOTIFICATIONS + USE_FULL_SCREEN_INTENT + AlarmActivity/AlarmReceiver. Copied to `store/assets/DailyPulse.aab`. **USER ACTION: upload this .aab to Play closed testing** → testers get an in-app update (mic needs this; downloads/notifications already handled via web). Mic on-device behaviour untested (no device) — may need manual permission grant first time.
- Clarified to user: web changes need NO tester update (auto); a new .aab DOES (Play update). Production is gated by Google's 14-day closed-testing rule — earliest apply ~Aug 13 (testing started ~Jul 30). Cannot skip.

## 2026-08-02 — Tester feedback batch 2: side-nav drawer + polish (v63, live)
Backup taken first (user asked): tag `backup-v62-live`, branch `backup/v62-pre-navdrawer` (pushed to prod), file snapshot in `.backups/v62-<sha>/`. All below browser-verified, pushed to both repos.
- **Nav overhaul (the big recurring ask — user + 2 testers).** Bottom bar now **capped at 5**: up to `NAV_PRIMARY_MAX = 4` pinned tabs + a **☰ Menu** button. Menu opens a **slide-out side drawer** (right side, `#drawer`/`#drawer-scrim`, `renderDrawer/openDrawer/closeDrawer`) listing **every** screen one tap away, current highlighted, "pinned" badges, + a Settings row. A **'‹ Menu' back button** (`#nav-back` in topbar) appears on any screen that isn't a pinned tab and re-opens the drawer. NOTE: this reverses the earlier "no cap, user chooses count" (v55) — testers explicitly wanted max-5 + side nav; user confirmed "do both". Old `s-more` grid screen is now unreachable/dead (harmless).
- **Clock time picker** for Sleep hrs / Deep-work hrs: `time:true` flag on those DEFAULT_CORE_FIELDS (backfilled onto stored configs in `coreCfg()`); renders `<input type=time>`, converts HH:MM⇄decimal via `hoursToHM`/`hmToHours` (7:30⇄7.5), shows an "x h" hint. Handler branch on `[data-numtime]`.
- **Gym auto-saves** on exercise toggle + debounced as you type each log (new `persistGym(silent)` helper; mirrors count/detail into the day's entry). No more Save-trip.
- **Default habits trimmed 12→4** (Workout, Meditation, Reading, Healthy food) for NEW users; existing testers keep their stored set. Onboarding still lets you add more.
STILL PENDING: unnamed How-to button (need a screenshot to locate), NATIVE rebuild batch (downloads/CSV/PDF via Filesystem+Share, running-timer notification, mic in WebView), Stats redesign (simplify + bar charts, separate time vs checklist).

## 2026-08-02 — Tester feedback batch 1 (v62, live)
App is LIVE in Play closed testing; testers (Kishore's friends) sent ~25 feedback items. Batch 1 shipped (web push → both repos `kishore2494/daily-pulse` prod + `jurnal-app` origin; testers get it on next open). Browser-verified all six:
- **Auto-save on Log** — entries persist on-the-go (700ms debounce via `autosaveDraft()` wired into scale/check/habit/num/txt handlers); Save button relabeled "Done" + "Saves automatically" hint (`.autosave-hint`/`.autosave-dot` CSS).
- **Feedback** — opens mail (`mailto:akishorekumar2494@gmail.com`) instead of GitHub login; `sendFeedback` no longer references github. Still falls back to POST if `FEEDBACK_URL` set.
- **Duplicate History removed** from Settings (kept in More).
- **Mic** — `dictateInto` now `await`s `getUserMedia({audio:true})` to trigger the OS prompt; error toasts point to Settings › Apps › Permissions. Native manifest gained RECORD_AUDIO + MODIFY_AUDIO_SETTINGS (needs native rebuild+reupload to take effect in the installed app).
- **Custom activity emoji** — `emojiSplit()` parses "🍳 Cooking" → {emoji,name}; applied to 3 activity-add sites; placeholder updated.
- **Checklist alignment** — `.habit{min-height:52px}`; reminders row spacing.
STILL PENDING from the batch (bigger/deferred): 5-tab nav + side drawer (recurring ask), Stats redesign, native downloads/CSV/PDF (Filesystem+Share rebuild), running-timer notification, sleep-hrs time picker, fewer default habits, professional icon set, unnamed How-to button (needs a screenshot to locate).

## 2026-07-24 — Wiki bootstrapped
Created the wiki at v52 during an overnight autonomous QA session. Pages: architecture, features, gotchas, play-store, roadmap, schema, index. Facts verified against code (v52, 3455-line app.js, 13 nav tabs, ~24 dp.* keys). A parallel multi-agent audit was running; its verified findings + fixes are recorded in the session REPORT and folded here as applied.

## Backdrop (condensed history to v52)
- v35→v52 built in one long session. Milestones: Time tracker (v36), Sheet Time-Log sync (v37), Stats time analytics (v38), Calendar+events (v40), UI redesign "dark instrument panel" (v41), Write block-editor + Customize v1 (v42), deep-log/gym customizable (v43), EVERYTHING customizable incl. nav/theme/core-fields/gym-split (v44), onboarding + privacy + store prep (v45), data-loss education + feedback form (v46), native full-screen alarm via Capacitor (v47-v49), Play-Store prep, onboarding add-your-own + emoji fixes + guide page (v50), running-timer notification + 2-day inactivity nudge (v51), Focus tab: Pomodoro + Timebox (v52).
- Production repo `kishore2494/daily-pulse` created 2026-07-16; Capacitor native shell replaced the earlier TWA.

## 2026-07-24 — Overnight audit + hardening (v52 → v54)
60-agent adversarial audit (8 dims) + independent runtime QA. 42 confirmed findings (0 crit / 5 high / 20 med / 17 low). Full list in REPORT.md.
FIXED & shipped (v53/v54, browser-verified): field-level entry merge (HIGH data-loss), stored-XSS escaping across Log/Habits/Stats/Gym (2×HIGH), reminder-reschedule no longer cancels pomo/timer/timebox alarms, double-open timelog guard, pomo settings sync (live run stays local), a11y (pinch-zoom, 40px scale tap targets, safe-area-top, nav contrast), polymath NaN guard when all habits hidden.
DEFERRED (see REPORT.md + roadmap): sync-auth/JSONP hardening, list-store concurrent-edit convergence (tombstones), gym union-merge edits, ntfy plaintext labels, perf (full re-renders / layoutGraph / pushState serialize), no boot receiver, exact-alarm Play declaration, custom number/text deep-log fields absent from Stats, 12-tab nav crowding.

## 2026-07-25 — Nav overhaul (v55–v56)
v55: enlarged small icon-button tap targets (40px) + color-mix() fallback (nav layout unchanged per user pref at the time). v56: replaced the crammed 12-tab bar with **5 pinned tabs + More overflow grid**. navCfg gained `primary`; new `renderMore()` launcher screen (`s-more`); default-opening-tab setting (`settings.defaultTab`); Customize ▸ Tabs now has 📌 pin (max 5, enforced), 🎯 default, drag-order, 👁 hide. Legacy navcfg auto-migrates (seeds pins from NAV_DEF). Bottom bar went 12×33px → 6×~65px.

## 2026-07-25 — Nav: remove the 5-tab cap (v57)
Per user: don't force 5 pinned tabs — let them choose how many. Removed MAX_PRIMARY hard cap in renderNav + the pin-cap block in the handler; kept a non-blocking "4-5 stays easiest to tap" tip past 5 pins. Customize labels updated to "pin as many as you like".

## 2026-07-25 — Deep-log: add whole new sections (v58)
Customize ▸ Deep log now has a "New section…" input (emoji-aware) + delete (×) on custom sections (ids `cs*`). Previously you could only add FIELDS to existing sections. New sections render on Log; their scale (1-10) fields flow into Stats wellbeing averages. Verified end-to-end.

## 2026-07-26 — Big customize/stats/report/waves batch (v59)
- Customize is now a HUB of cards (customPage state) → each opens its own sub-page (tabs/log/habits/acts/deep/gym/theme).
- Settings reorganized into menu-rows (Customize / Download report / History / How-to). Sync & login HIDDEN behind `SHOW_SYNC=false` (kept for a future paid feature). ntfy already native-hidden. Feedback: email field removed (goes to owner-only Feedback.gs sheet).
- Nav active tab: stronger highlight (accent-gradient pill + top indicator bar + bold white label).
- Stats completeness: added 🔢 Tracked-numbers card (numeric deep-log field averages) + 🍅 pomodoro-today stat. (Custom habits/activities/scale-fields already flowed in.)
- NEW **Waves** tab: binaural-beat generator (`dp.waves`), 5 presets, ChannelMerger L/R oscillators, auto-stop timer + volume. Non-primary tab (lives in More).
- NEW **Download report (PDF)**: `downloadReport()` builds #print-report + window.print() → Save as PDF (offline). Print CSS hides the app while printing.

## 2026-07-26 — Fixes (v60)
- Settings menu rows: navigated only when the arrow was tapped (handlers used `ev.target.id===` which missed child spans) → switched to `ev.target.closest('#id')`; whole row is tappable now.
- PDF report printed the Settings page instead of the report (print-media class timing). Reworked: report now shows as an on-screen full-screen overlay (`body.reporting`, #print-report) with its own "Save as PDF / Print" + Close buttons; print CSS just hides the action bar. Reliable + testable.

## 2026-07-26 — Marketing landing page
Added landing.html (showcase front page: hero + phone shot, 9-feature grid, screenshot gallery from guide/img, privacy banner, CTAs). Served at /daily-pulse/landing.html — use as the Play Console website URL (can't be the app root, that's the PWA). Reuses guide/img screenshots.

## 2026-07-29 — v59/v60 batch + Play Console submission (handoff written)
Shipped v59 (Customize→hub of sub-pages; Settings reorg w/ menu-rows, Sync hidden via SHOW_SYNC=false, feedback email removed; stronger nav active highlight; Stats numeric-deep-log averages + 🍅 pomodoro stat; NEW Waves binaural-beat tab dp.waves; NEW Download-report-as-PDF via body.reporting overlay + window.print) and v60 (fix: settings menu rows tappable via closest(); report overlay instead of print-media so it stops printing the settings page). Added landing.html marketing page (/daily-pulse/landing.html) + store/assets/ (feature graphic, 5 phone shots 412×820, 3 tablet 1920×1200, DailyPulse.aab/.apk git-ignored). Rebuilt Capacitor bundle to versionCode 100/versionName 60 (targetSdk 36) — replaced the wrong TWA bundle that was uploaded. Play Console: app created, verified, closed-test release with bundle 100 submitting for review; declarations done (data safety=none, ad-ID=no, full-screen-intent core=Other). SHA-256/assetlinks confirmed NOT needed for Capacitor. See play-store.md for the full launch handoff + next steps.

## 2026-07-30 — Theme modes + overflow fix (v61)
Added appearance MODES (settings.mode: navy default / black AMOLED / light) on top of the 6 accent colours. applyTheme() sets data-mode on <html>; CSS overrides base vars per mode + fixes hard-coded dark bits in light (topbar bg/gradient-title, nav, btn-ghost). Selector in Customize ▸ Theme. Also fixed stray horizontal scroll on some screens via overflow-x:clip on .app/.screen (clip, not hidden, to preserve the sticky topbar). Verified all 7 screens overflow-free + light/black render clean.

## 2026-08-26 — analytics depth, trophy case, share cards, and a deploy that lies

**Ingested:** this session's work and its failures.

- **Analytics.** Health-Connect insights wired up for real (4 insights, 13 correlations),
  Best Efforts podium added. Three wrong-field bugs found (`deepWork` vs `deepWorkHours`,
  `'focus'` as a field), plus a **causality bug** — the screen-time insight compared a day's
  screen time against the night that had already *ended* that morning.
- **Thresholds.** Fixed 8,000-step / 7-hour splits meant anyone below those lines would
  never see the insight at all. Everything now splits on the user's own median.
- **Trophy case + share cards.** 54 tiered awards derived from the log (nothing storable,
  nothing losable), five canvas share designs at two ratios, four-rung delivery ladder
  because Android WebView has no Web Share API. `SharePlugin.java` added for the native rung.
- **Eval probe.** Two more false-positive classes (horizontal-scroller `past-viewport`;
  un-composited translucent backgrounds) and one blind spot (overlays never measured).
  Runner now covers all four Stats sub-tabs and the share sheet. Errors held at 8 documented
  accepted cases; penalty 878 vs a 923 baseline while measuring five new surfaces.
- **The important one:** all of v149–v164 was pushed to `origin` while the live app loads
  from `prod`. The site served **v146** the whole time and every command reported success.
  `on: push` also failed to trigger a run at all. `tools/deploy.sh` now proves deployment by
  polling the live URL. See `gotchas.md`.
- **Backups.** `daily-pulse-native` and `daily-pulse-android` had **no backup of any kind**.
  New private repo `kishore2494/daylog-native` + `sync.sh`. 109 retroactive `web-vN` tags on
  both web remotes. **The upload keystore is still unbacked** — new `backups.md` and
  `KEYSTORE.md` state the risk and the fix.

**New pages:** `backups.md`. **Updated:** `gotchas.md` (7 entries), `index.md`, `log.md`.

## 2026-08-27 — the whole Strava build list, and 27 defects found by reviewing my own work

**Ingested:** an overnight autonomous run, v164 → v190.

- **A 40-agent review fleet** over the awards/share-card code: 32 claimed defects, 27
  confirmed, 5 refuted. All 27 fixed. The worst were mine and live: awards were silently
  revocable (the ledger existed but was never unioned into `earned`, so a decayed EMA dropped
  badges), `perfect` re-scored all of history against TODAY's habit config, and one entry
  mis-dated to 2010 zeroed every strength award. See `gotchas.md`.
- **All 12 research items shipped** — see `strava-build.md`. Highlights: "You vs you"
  temporal comparison (which replaced a week-over-week strip that painted *more screen time*
  green and included a half-logged today), habit cues, weekly streaks, the month deck,
  free custom goals, post-activity save with perceived effort, fresh-start landmarks.
- **Tests 55 → 159.** Eval extended from "the dash default tab" to four Stats sub-tabs, the
  share sheet, the save sheet, the month deck and the goals form. Two more probe
  false-positive classes fixed and one blind spot closed (overlays were never measured).
- **The deploy trap.** v149–v164 were pushed to `origin` while the live app loads from
  `prod`; the site served v146 the whole time and every command reported success. `on: push`
  also failed to register a run. `tools/deploy.sh` now proves deployment by polling the live
  URL and exits non-zero otherwise.
- **Backups.** `daylog-native` private repo created (the native half had none), 109
  retroactive `web-vN` tags on both web remotes. **The upload keystore is still unbacked** —
  `backups.md` and `KEYSTORE.md` state the risk and the fix; it needs a human decision.

**New pages:** `strava-build.md`, `backups.md`. **Updated:** `gotchas.md`, `features.md`,
`index.md`, `log.md`.

## 2026-08-27 (later) — audit fixes shipped, and verified on real hardware

- **The behaviour audit's findings were all real.** Honesty scored 4.5/10 and earned it: a
  fabricated statistic in onboarding ("streak 3x longer" — no telemetry exists that could
  measure it), "last backup: today ✅" after a CANCELLED share, "Saved 🎉" over a write that
  failed on a full phone, "Report PDF ready" on every failure path, and a loss-framed
  re-engagement push with no off switch that violated a rule this wiki documents. All fixed
  in v194–v199. See `behaviour-audit.md`.
- **Device test on the POCO C31, USB and wireless** (report:
  `DAYLOG-DEVICE-TEST-2026-08-27.md`). Native share **works** — the chooser launched with
  `flg=0x10000001` (`GRANT_READ_URI_PERMISSION | ACTIVITY_NEW_TASK`), exactly what
  `SharePlugin.java` sets. Certs were compared before installing so `install -r` preserved his
  17 days of real data.
- **The sample-data banner added hours earlier fired on his phone** — he had sample data
  loaded, and without it he would have read those awards as his own history.
- **Two bugs only a device found:** What's-new hardcoded "54 awards across 8 families" after a
  ninth family shipped, and `awardsHTML`'s empty-store early return skipped the sample banner
  — with its own test passing only because it hit that same early return.
- Tests 159 → 194. `report.py` now refuses to score a run that measured nothing (it printed
  "PENALTY 0 (0 = clean)" after every boot failed).

