# Gotchas — hard-won lessons



## Old phones: one `?.` or `??` empties the whole app (v341, AG-827)
- 1 January 2027: a tester at F-Droid (Android 9, whose own WebView is version 66) saw the header and nothing below. `app.js` held `??` at 10 places and `?.` at one; before Chrome 80 that makes
  the whole file unreadable. No error shows in the app, only an empty screen.
- **Scripts stay at ES2019** (Chrome 66): `tools/check-old.mjs` reads every script with the parser inside node and stops a deploy. `english-engine.js` (Mozilla's, in a worker) is the exception.
- `index.html` has one test before `styles.css`; only a browser before Chrome 87 loads `old.js` (missing functions, and "This phone needs one update first" when app.js could not be
  read), `old.css` (inset) and `old-gap.css` (gap in flex boxes, before Chrome 84). A current phone never runs them. The two style files are made by `node tools/old-css.mjs`: run it after
  a change to our styles (check-old says so).
- Tried in real old Chromiums by the workflow "old browsers" (`tests/old-flow.mjs`, old puppeteer versions bring them): 66, 69, 80, 88, 100 work, 65 is told to update. The open edition
  also runs on emulators with Android 9 (WebView 66) and 7 (WebView 52) as they were sold.
- `\p{Extended_Pictographic}` in a pattern is unknown before Chrome 71 and breaks the function around it: use `EMO` in app.js.
- A WebView calls itself `Version/4.0 Chrome/69`: read the Chrome number first.

## Two features, one class name: text on top of text (v256 → v313)
`styles.css` is one file. Settings ▸ Storage, the Stats tiles, the style picker and Screen time all used `st-…`. The picker's `.st-l { height: 5px }` (a drawn line) also hit Storage's labels, so
their text ran over the next row. Kishore saw it on his phone on 2026-12-27; no check did. Rules: a new block gets its own prefix (`grep` it first), and after CSS work run
`node tests/overlap-flow.mjs`: every screen and Settings page, 3 widths, larger phone fonts, 4 styles, about 40 s. It fails on text over text and on text taller than its own box.
Two traps in such a test: cards below the fold hold a guessed height (`content-visibility`), and folded `<details>` still report boxes.

## Deploy / git
- **Personal repos push as kishore2494**, but the macOS keychain defaults to the work account kishore-FP → plain `git push` 403s. Use:
  `gh auth switch --user kishore2494 && git -c credential.helper= -c credential.helper='!gh auth git-credential' push <remote> main && gh auth switch --user kishore-FP`
  Do NOT inline `$TOKEN` in a heredoc-quoted helper — the `\$` escaping breaks. Leave kishore-FP active afterward.
- **Two remotes**: `origin`=jurnal-app (dev), `prod`=daily-pulse (production). Push both for releases.
- **Version bump = run `tools/bump.sh`** — it moves `APP_VERSION` (app.js), `CACHE` (sw.js) and `?v=` (index.html) together; miss one and the service worker or the browser serves stale code.
- GitHub Pages takes ~30-90s to serve a push; verify with `curl … | grep "APP_VERSION = 'vNN'"`.

## Android build
- **Capacitor 7 needs JDK 21** → use Android Studio's JBR: `JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"`. Bubblewrap's bundled JDK 17 fails ("invalid source release: 21").
- Bubblewrap's `@capacitor/assets` icon generator emitted an adaptive-icon XML referencing a missing `mipmap/ic_launcher_background`; fix by pointing `<background>` at `@color/ic_launcher_background`.
- The signing keystore + password live in `daily-pulse-android/` (`android.keystore`, `keystore-password.txt`); the back-up to-do is in backups.md. SHA-256 is in the site's `.well-known/assetlinks.json` (TWA leftover; Capacitor does not use it).
- **`USE_FULL_SCREEN_INTENT`** (full-screen alarm) is a Play-restricted permission on Android 14+ → at submission you must tick the declaration that it's an alarm/reminder app.
- **A `file_paths.xml` line that no Java file of ours uses can still be needed (build 137, 3 Jan 2027).** `external-path` was removed as unused; Capacitor's `BridgeWebChromeClient.createImageFileUri`
  needs it for the camera. The exception is caught inside Capacitor, which falls back to the file picker, so "Camera" opened the photo gallery for everybody and no test noticed. Video has no such file and
  kept working. Before removing something from the native shell, search `node_modules/@capacitor/*` too, and this wiki (features.md said what the line was for). `Build139Test` holds it in place.
- The camera's own full-size file stayed in `Android/data/<app>/files/Pictures` forever, and Android's backup took it along. Build 139 removes files older than an hour when Daylog opens (`CameraFiles`) and
  leaves the folder out of the backup.

## Emulator testing
- The emulator `Medium_Phone_API_36.1` is **SHARED with the user's FieldOps session** — screenshots may show the wrong app; collisions happen. Use `adb -s emulator-5554`.
- Prod emulator images can't `adb root`, and shell can't trigger a non-exported `AlarmReceiver` — so native alarms can't be fire-tested from shell. Cold-booted emulator on software GPU throws "System UI isn't responding" ANRs — that's the emulator, not the app.
- **Real-phone testing is authoritative** for alarms (emulator can't mimic MIUI, can't fast-forward days). Plain notification WAS proven firing with app dead (id 424242).
- Release WebView has no devtools socket → can't inject JS to drive it. Drive via `input tap` or test the web build in the `browse` headless Chromium instead.
  **Better (2026-10-30): drive the web layer on the REAL phone through phone Chrome**, which does
  have a devtools socket: `adb reverse tcp:8471 tcp:8471`, open `http://localhost:8471/index.html`
  in the phone's Chrome, then `adb forward tcp:9222 localabstract:chrome_devtools_remote` and speak
  CDP (`Runtime.evaluate`, `Page.captureScreenshot` — the latter excludes Chrome's own UI and banners).
  Same engine family as the WebView, real width/DPR/fonts, and no native shell to rebuild. Only touch
  the localhost tab — the user's own tabs are in the same browser.

## MIUI / Redmi (the user's phone)
- Blocks `adb install` (INSTALL_FAILED_USER_RESTRICTED) → push the APK to `/sdcard/Download/` and install from the file manager's **Internal storage ▸ Download** (the category tab may not show it until media-scanned).
- Blocks lock-screen takeover by default → user must enable **"Show on lock screen"** + **"Display pop-up windows while running in background"** in the app's MIUI permissions for full-screen alarms.

## Emoji / rendering
- Avoid ZWJ sequences (e.g. 🧑‍🤝‍🧑) and heavy variation-selector emoji — they render broken/tripled on older Android. Prefer single-codepoint (👥, 💪, 💬, 📖). Default configs were cleaned in v50.

## App logic
- `renderToday()` must NOT reload the draft from storage (only `openToday()` does) or in-progress edits get wiped before save.
- `checkReminders()` early-returns in the native shell so the web layer doesn't double-ring over the native alarms.
- Force-stopping the app cancels its AlarmManager alarms — to test alarms survive, use HOME + gentle kill, not force-stop.
- The `browse` gstack daemon wedges on stale state fairly often: `kill -9 $(lsof -ti :9400); rm -f /tmp/browse-server.json` then retry.
- **Browser tests wait for a condition, never for a fixed time.** A step that is green here and red on CI can be the slower machine, but also the faster one: CI reached "the Log is not
  drawn again" before a late redraw, and that redraw was a real one (27 Dec 2026). Find what draws before adding a wait. Two flows at a time on CI; four at once time out.
- Local server for browser testing dies between turns; restart `python3 -m http.server 8471` in the app dir as needed.

## Not part of the app
The website's pages lie next to the app's files in `daily-pulse-app/`: the feature pages, `daily-pulse-vs-*.html`, and 128 `*-for-*.html` files that only redirect — see distribution.md ▸ SEO. Harmless to the app; don't confuse them with app code.


## MIUI / Xiaomi dark mode washes out a light WebView (RESOLVED 2026-08-19)

**Symptom:** with system dark mode ON, the whole app rendered under a uniform grey wash —
background `(165,167,170)` instead of `(243,245,250)`, modals included. With system dark
mode OFF it was perfectly clean. Ruled out first: JS errors (logcat clean), a stuck modal
(Back showed the exit dialog, so nothing was open), low brightness (raised 37→255, no
change), and a stray `values-night` directory (none exists).

**Two real theme defects, both introduced in build 106 during splash work:**
1. `AppTheme` had no `android:forceDarkAllowed` opt-out at all.
2. `AppTheme.NoActionBarLaunch` inherited `Theme.AppCompat.NoActionBar` — the **DARK**
   variant — and `AppTheme.NoActionBar` inherited `DayNight`.

**Fix** (`android/app/src/main/res/values/styles.xml`): every parent → `Theme.AppCompat.Light.*`,
and `<item name="android:forceDarkAllowed" tools:targetApi="q">false</item>` on all three
styles. Plus `WebSettings.setForceDark(FORCE_DARK_OFF)` in `MainActivity.onCreate` for
API 29-32. Shipped as **108/68**.

**The trap that cost the most time:** after installing 108 the app STILL looked dimmed.
It was a stale WebView render. The fix only shows after a genuine cold start with the
WebView HTTP cache cleared:

```
adb shell am force-stop io.github.kishore2494.dailypulse
adb shell "run-as io.github.kishore2494.dailypulse rm -rf /data/data/io.github.kishore2494.dailypulse/cache/WebView"
adb shell monkey -p io.github.kishore2494.dailypulse -c android.intent.category.LAUNCHER 1
```

Verified afterwards: clean `(243,245,250)` with `cmd uimode night yes`, stable across a
dark-mode off→on flip and a cold restart.

**Belt and braces (v120):** the default theme is now **Auto** — it follows
`prefers-color-scheme`, so if a user's phone is dark we render our own navy theme and the
OEM has nothing to force-darken. Note that because the native theme is now `Light` with
force-dark off, the WebView reports `prefers-color-scheme: light` even under MIUI dark
mode, so Auto resolves to light there; users who want dark pick it explicitly.


## Layout: the flex-shrink trap, and where screen height actually goes

**A flex row with a text label + fixed badges needs `min-width: 0` on the label.** Without it
the label refuses to shrink below its content width and *pushes its siblings out of the box*.
That is what made "skipped" overflow the habit chip. The label should be the only
`flex: 1 1 auto; min-width: 0` child; every badge is `flex: 0 0 auto`.

**`grid-auto-rows: 1fr` makes every row as tall as the tallest one.** One long wrapping label
inflated an entire habit grid. Use `auto` unless you genuinely want uniform rows.

**Measure height per card before optimising it.** The Log felt too long, and the instinct was
to shrink the visible chips. The actual culprit was ten *collapsed* deep-log sections at 79px
each (790px, 19% of the page) — each carrying full card padding, a card margin, and the h2's
bottom margin to render one title row. Collapsing them to list rows saved more than every
other tweak combined. `tools/evals/` prints this breakdown; use it.

**Run `tools/evals/run.sh` before and after any UI change.** It catches overflow, clipped
text, unreadable truncation, tiny tap targets and scroll bloat across 320/360/412px — the
class of bug that otherwise reaches the user's phone. Its README lists the two false
positives already fixed and the findings deliberately accepted.

## Two remotes, and only one of them is production (2026-08-26)

`daily-pulse-app` has **two** git remotes and they are not interchangeable:

| remote | repo | role |
|---|---|---|
| `origin` | `kishore2494/jurnal-app` | source mirror |
| `prod` | `kishore2494/daily-pulse` | **what the installed app actually loads** |

`capacitor.config.json` sets `server.url` to `https://kishore2494.github.io/daily-pulse/`,
which is the **prod** remote. `git push origin` therefore succeeds loudly and changes nothing
for a single real user. This happened: v149–v164 (analytics, trophy case, share cards) all
landed on `origin` while the live site kept serving **v146**, and every command reported
success. Nothing in git's output can tell you about it.

**Worse, `on: push` cannot be trusted either.** A push to `prod/main` landed and registered
**no workflow run at all** — the site silently kept serving the old bundle. The Pages
workflow has to be dispatched explicitly.

**Always deploy with `tools/deploy.sh`.** It pushes both remotes, dispatches the workflow,
waits for the build, then polls the LIVE url until it serves the expected `APP_VERSION`, and
exits non-zero otherwise. It refuses to run on a dirty tree. Never report something as
shipped on the strength of a `git push` exit code.

**Low disk on the Mac (under 3,000 MB free):** its checks need about 2 GB of memory each and fill the swap. The checks can run on inbook in a fresh clone (`git clone -c core.autocrlf=false`,
`npm.cmd ci`, Git Bash), but the push cannot when a file in `.github/workflows/` changed since the last deploy: inbook's GitHub login has no `workflow` scope, and prod refuses the push. Then run the
part of the script after the checks from the Mac, in a clean worktree on the same commit (v310, 2026-12-27).

## zsh does not word-split unquoted `$VAR` (again, twice)

Bitten twice more today:
- `set -- $r` inside a `for r in "9:16 st" ...` loop left `$1` as the whole string and `$2`
  empty, so exported files were written to the wrong names and I compared **stale** PNGs
  against new code, concluding a fix hadn't worked when it had.
- `git show "$C:app.js"` applied zsh's `:a` **history modifier** to `$C`, producing
  `/Users/.../<sha>pp.js`. Version extraction silently returned zero results.

`tools/*.sh` have `#!/usr/bin/env bash`, so they are fine. It is the **interactive
Bash-tool** calls that run under zsh. For anything with word-splitting or `$var:suffix`,
wrap it: `bash -c '...'`.

## Wrong entry-field names silently disable features

`deepWork` vs `deepWorkHours` cost three separate bugs in one day:
- Two new health correlations keyed `'focus'` — not a field at all. Zero rows, no error.
- `bestEfforts()` read `e[d].deepWork` — the "Deepest focus day" record was dead for every
  real user.
- **The eval seed itself** wrote `deepWork`, so the fixture agreed with the bug and no test
  or eval run ever noticed. A fixture that shares the code's mistake hides it.

The real keys come from `DEFAULT_CORE_FIELDS` (app.js:102): `mood`, `energy`, `sleepHours`,
`deepWorkHours`, `tasksDone`, `tasksPlanned`. Grep `DEFAULT_CORE_FIELDS` before inventing a key.

## A flat fixture tests nothing

The eval seed wrote `sleepMin: 420` for **every** day — zero variance — so every sensor
correlation and all four health insights were untestable, and the code paths read as "not
firing" rather than "never exercised". A fixture needs real spread and **known**
relationships, generated from a fixed-seed PRNG so runs stay reproducible.

## Hardcoded thresholds silently exclude people

The health insights split on `steps >= 8000` and `sleep >= 420`. Anyone whose average sits
below those lines would **never** see the insight — not "rarely", *never*. Every split now
uses the user's **own median**. Absolute thresholds are only honest when the number itself is
the point (an award tier); for "your active days" they are a bug.

## Passing a function where a string is expected renders its source

`renderDash` builds `{ overview: overviewHTML, time: timeHTML, ... }[dashTab]` where those
are pre-computed **strings**. Adding `awards: awardsHTML` (a function reference) put the
function's own source text on screen, complete with visible `${...}` templates. It looked
like a template-literal escaping bug and was not.

## `prettyDate()` leads with the weekday

`prettyDate('2026-03-05')` → `"Thu, Mar 5"`. `.replace(/,.*$/, '')` — which reads like
"drop the year" — leaves a bare `"Thu"`. Two features shipped with useless dates before this
was spotted. Use `shortDate()` for compact dates; it adds the year only when it is not the
current one.

## Eval probe false positives (rounds 4 and 5)

Two more, both the same shape as the earlier three — the probe cannot see the real ground:
- **`past-viewport` inside a horizontal scroller.** Children of `overflow-x: auto` are
  *supposed* to sit outside the viewport; that is what makes them swipeable. 66 bogus errors
  the moment the Stats tab row was made scrollable. Now exempted (the page-level
  `page-hscroll` check still catches genuine horizontal scroll).
- **`contrast-invisible` on translucent layers.** The probe skipped any background with
  alpha < 0.9 and walked past it, so a chip on `rgba(255,255,255,.07)` over an
  `rgba(6,10,20,.82)` scrim was compared against the *light page body far below* → 1.10:1
  for near-white-on-near-black. Layers are now composited.

And one blind spot: **overlays were never measured at all** — the probe read the screen
behind them. A visible overlay is now the probe root, which is how the share sheet's own
40px chips surfaced. The runner also only ever measured Stats' *default* tab; it now drives
all four sub-tabs plus the share sheet.

## Awards derived on read are not automatically permanent (2026-08-27)

`earned: cur >= t` is correct for a cumulative metric and for `mode: 'peak'` over full
history — but `strength` is an **instantaneous** EMA. Ten quiet days took it 100 → 59 and the
75/90/100 badges silently disappeared, while `dp.awards` still listed them. The ledger was
written and never read back for the display decision; `awardsHTML`'s `seen` was dead code.

The fix is to union the ledger into `earned` AND carry a high-water `hi` for every progress
surface — otherwise a sticky badge renders as regressed ("100% strength", ladder says "tier 2
of 5").

## Anything derived from `habitCfg()` re-scores all of history

`awardSeries('perfect')` keyed off today's config, so **adding one habit un-perfected every
past day** and dropped four badges at once. Old entries have no key for a habit created
later, and `hVal` returns `H_MISS` for a missing key. Judge a day only against habits that
existed on it — inferred from the first date a key appears in the log, and stamped exactly
via `added: todayStr()` on new habits.

## `habitStrength`'s guard truncated the WRONG end

It bailed after 4000 **forward** steps from `dates[0]`, returning a value from ~11 years
before today as if it were current. One entry mis-dated to 2010 (the date input has `max` but
no `min`, and the Android year wheel is easy to mis-scroll) reported strength 0 and erased
every strength award. Clamp the **start** of the walk, never the end — with a 13-day
half-life anything older than ~3.3 years weighs ~1e-28. Self-healing, no migration.

## A todayStr stub must forward its argument

`addDays(str, n)` ends with `return todayStr(d)`. A test stub like `todayStr = () => fake`
therefore makes **addDays return the fake date for every input**, which silently broke a
back-dated assertion and made a working guard look broken. Always
`todayStr = x => (x ? real(x) : fake)`.

## Fill colours are not text colours

`--good` / `--bad` / quadrant colours / `--text-faint` are tuned for fills and card
backgrounds. As small text they fail WCAG: `.wow-delta.down` at 2.77:1, `coachReview`'s delta
at 2.77:1, mood-meter labels at 4.01:1, `--text-faint` at 4.27–4.43:1 on tinted grounds, and
`.scale-labels` at 2.31:1 on the share/save sheets' dark scrim. The `--*-ink` tokens exist
for text; an overlay with its own ground needs its own ink.

## A 44px hit area must not escape its parent

`.gl-del` used `margin: -12px -10px -12px 0` to grow a 44px target, which pushed the button
10px outside the card's content box (`escapes-parent`). Grow vertically with negative
margins; never sideways. For a page indicator that must *look* small, keep the button 44px
and draw the dot with an inset `::after`.

## A rule is only enforced where the test looks (2026-08-27)

`strava-build.md` documents "no loss framing" as a hard rule, and `tests/unit.js` asserts it —
on `freshHTML()` only. Meanwhile `scheduleInactivityReminder()` shipped *"a 60-second log keeps
your streak alive 🔥"*, on by default with no off switch, for weeks. Three other documented
rules were violated the same way.

When a rule is global, **grep for the pattern across the file**, not the one function you were
thinking about when you wrote the rule.

## An empty test run is a failure, not a pass

`tools/evals/run.sh` printed `errors: 0  warns: 0  PENALTY SCORE: 0  (0 = clean)` after the
browse server wedged on port 9400 and **every** boot failed — zero rows measured, reported as
perfect. This is the same success-on-failure bug the suite exists to catch in the app.
`report.py` now exits 2 below a minimum row count. Any harness that can report success without
having run needs that floor.

## Copy that quotes a number will drift (2026-08-27)

What's-new said *"54 awards across 8 families"* for a whole day after a ninth family took it to
60. Nothing broke, nothing failed a test — the app simply told users something false about
itself. Any copy stating a count must be **derived** from the source of truth, or asserted
against it. There is now a test that reads `awardList().length` / `AWARD_FAMILIES.length` and
fails on a mismatch.

## A test can pass for the wrong reason

The "trophy case labels sample data" assertion passed while the feature was broken, because
the store happened to be empty and it hit `awardsHTML`'s early return — a path that skipped
the banner entirely. Green does not mean the code under test ran. When adding a test for a
guard, make sure the fixture actually reaches the guard.

## Always compare signing certs BEFORE `install -r`

Pull the installed APK off the device and compare its SHA-256 to the new build:
`apksigner verify --print-certs`. Matching means `install -r` upgrades in place and preserves
app data; a mismatch forces an uninstall and **destroys every entry**. On a phone with real
user data this check is not optional.

## The installed app can be a whole release behind (2026-08-27)

The POCO was running native 114 but **web v206** while the live site served v208 — so
`timerPlugin()` was undefined and the app silently took the Capacitor fallback path. Every
symptom pointed at "the native plugin is broken"; the plugin was fine, the WebView was
serving a cached bundle.

The service worker is network-first and auto-reloads on `controllerchange`, but that needs a
fetch cycle. **Two force-stop + relaunch rounds** moved it v206 → v208.

Before concluding a native feature does not work, CHECK THE WEB VERSION THE APP IS ACTUALLY
RUNNING (Settings, bottom). A native/web version mismatch is the default state for a few
minutes after every deploy, and it looks exactly like a broken plugin.

## Proving a native notification ran, without seeing it

A notification channel is created lazily inside the code that posts the notification, and it
persists in `dumpsys notification`. So:

    adb shell "dumpsys notification | grep -o \"mId='dp_timer_ongoing'\""

finding the channel — with the exact name/importance/sound config from the source — proves
that code path executed, even when the notification itself is no longer live. That is often
the only evidence available on a shared device.


## A CSS change doesn't reach a browser until `?v=` changes (2026-10-30)

`index.html` loads `styles.css?v=NNN`. Edit the CSS without bumping and any browser that already
has that URL keeps the old file — the change looks like it "didn't work". Run `tools/bump.sh`, or
reload with the cache bypassed (CDP `Page.reload {ignoreCache:true}`) while iterating.

## Off-canvas elements keep painting their shadows

The menu drawer was parked at `translateX(100%)` with `box-shadow: -12px 0 40px`, so its shadow
bled ~50px into the right edge of every screen — and made the clean left gutter look like a
stripe. Closed drawers get `visibility: hidden` (delayed by the slide duration on close), which
also takes their buttons out of the tab order. Measure edges with pixels, not eyes: the "left
stripe" was an illusion caused by the right-hand shadow.

## A sticky glass header must be full-bleed

`.topbar` sat inside the 16px gutter with a gradient fading to transparent under a blur: hard
seams at both sides, a hard blur line at its bottom, and scrolled content smeared into blobs under
the title. It now spans edge to edge (`margin: 0 -16px`) on `color-mix(var(--bg) 90%)` with a
hairline that appears only once scrolled (`.topbar.scrolled`).

## The guided tour fails silently — probe it, don't eyeball it

A step whose selector matches nothing renders a full-screen dim with no highlight; nothing errors.
v246 had: step 1 aimed at `.scale` (the legacy 1–10 row, replaced by the `.mm-card` mood grid);
step 5's spotlight 389px off because `html { scroll-behavior: smooth }` animates `scrollIntoView`
and the old fixed 260ms wait measured mid-scroll; step 7's primary row absent from the default
drawer so it highlighted the whole panel and overflowed the edge; Stats steps landing on whatever
sub-tab the user last viewed. Fixes: retargeted selectors, an instant scroll + rAF poll until the
rect (top AND left — the drawer slides sideways) stops moving, viewport-clamped spotlight,
`dashTab = 'overview'` for Stats steps. Verify by comparing each step's spotlight rect with its
target's rect, started from a non-default state.

## `font: <weight> <size>/<lh> inherit` silently drops the whole rule
A CSS-wide keyword (`inherit`, `initial`…) cannot be combined with other values in a shorthand.
The declaration is thrown away at parse time with no warning, and a `<button>` then renders in
the browser's own font (Arial on Mac, Roboto on Android) at its own size and weight. Nine
styles had this until v250. Use `var(--font-ui)` (defined in :root) in shorthands; check with
`grep -nE "font: [^;]* inherit;" styles.css` — it must print nothing.


## WebKit loses a stored Blob when its record is put back (2026-12-27)
- **What happened:** a photo's record is `{ blob, thumb, caption… }`. A caption change read the record and did `put(record)` again. In WebKit (Safari, and every
  browser on an iPhone or iPad) a Blob read from IndexedDB is a handle to a file; putting that handle back can leave the record without its file. The photo, video or recording was
  then unreadable, with no error (`NotFoundError` only when it is read), and for part of them also after the app was opened again.
- **How often:** app opened three times, then a caption or a name: 7 of 8 kinds of change damaged the file 9 or 10 times out of 10. With a new photo in the same visit: never. Chrome,
  Android and Firefox: never. In the live app since photos came (v251) until the version after v309. Tested with Playwright's WebKit on Linux, not on a real iPhone.
- **The rule:** never put a Blob that came from storage back on WebKit. Use `mediaResave(rec)` for photos, videos and voice notes, `recPut(rec)` for recordings,
  and `local.meta` in drive-media.js for changes from another device. They copy the bytes first (`ownBlobs`), only there and only for blobs that came from storage (`_handles`).
  A new function that reads such records with its own request must pass them through `stored()`.
- **The test:** `node tests/photo-keep.mjs webkit 3` (CI job `drive.yml`). jsdom cannot show it, and a test that adds a photo and changes it without opening the app again does not either.

## An IndexedDB `put()` succeeding is not the write landing (2026-11-01)
A quota failure **aborts the transaction after the request's `onsuccess` has fired**. Reporting
"Photo saved" from the request handler is the same report-success-on-failure bug this app has
fixed in its localStorage savers. `mediaWrite()` resolves on `tx.oncomplete` and rejects on
`onerror`/`onabort`. Use it, or the same pattern, for any new IDB write.

## Headless tests: the What's-new popup eats the first tap after a version bump
Bumping `WHATS_NEW.v` makes the popup open 1.2 s after load. A CDP mouse click then lands on
`.wn-item`, not on the button under it, while `el.click()` from script still "works". Before
driving real taps, set `dp.whatsnew` to `WHATS_NEW.v` and remove `#wn-pop`. Also use
`behavior:'instant'` when scrolling: `html { scroll-behavior: smooth }` means
`getBoundingClientRect()` straight after a `scrollBy` still reads the old position.

## Android WebView has no text share
There is no Web Share API in the shell, and native `DaylogShare.shareImage` sends an image with
no text. A link therefore travels either inside the picture (the QR code on share cards) or
through `wa.me` / `market://`. The shell hands both to Android as intents.


## "Save on hide" plus a screen timeout means the timeout decides (2026-11-01)
Voice notes save when the page is hidden, which is right for leaving the app. But the phone's
screen timeout also hides the page, so a recording stopped at whatever the timeout was
(30 s on many phones) and nobody touched anything. Anything long-running that reacts to
`visibilitychange` needs `navigator.wakeLock.request('screen')` while it runs, released when it
ends. The same applies to the service worker's `controllerchange` → `location.reload()`: defer it
while anything is only in memory (`mediaBusyNow()`).

## Canvas `toBlob('image/webp')` can hand back a PNG (2026-11-01)
Safari's canvas cannot encode WebP. Asked for it, it returns a PNG several times the size and
raises no error. Check the returned `blob.type`, never assume it. `mediaEncode` falls back to
JPEG when the type is not WebP.

## A test that throws skips every test after it (2026-11-01)
In tests/unit.js, `document.querySelector(x).click()` on a missing element throws. That aborts
the whole IIFE, and the harness reports one "suite threw" line, not which checks failed. The
first mutation pass on v252 counted four real breaks as "missed" for this reason. Click through
`tap(sel)`, which records a failed check instead. When checking mutations, treat a non-zero
exit or "threw" as caught, not only lines containing FAIL.

## The Money screen's `.in` / `.out` are global (2026-11-01)
styles.css has bare `.in` and `.out` rules (green and red text). Any other element with class
`in` or `out` gets a coloured row. Use prefixed names (`hd-in`).

## A debounced save must be flushed before anything re-reads storage (2026-11-01)
The Log autosaves 700 ms after the last change. `loadDraft()` re-reads the entry from storage,
so before v253 any re-render inside that window (re-opening the Log, a sync pull landing,
Done after a re-render) showed the stale copy, and the next keystroke saved over the pending
text. The rule: every re-read and every exit (hidden, pagehide, update reload) calls
`flushAutosave()` first. Add any new debounced store to the same places.

## Fixed sleeps in the async tests flake under load (2026-11-01)
`await sleep(40)` after a click that starts an async chain passes on an idle machine and fails
when four timezone runs (or a reviewer's harness) share the CPU. Use `until(() => condition)`
in tests/unit-async.js, which polls for up to 2 s.

## A photo block that points at a missing photo is never pruned (2026-11-01)
Media stay on one phone; articles sync. On another phone the block's photo is "not on this
phone". Pruning it there would sync back and orphan the photo on the phone that has it.

## The emulator needs free disk (2026-11-01)
`Medium_Phone_API_36.1` refused to start ("not enough disk space") with 2 GB free on the Mac.
With no emulator, a native change can be compile-checked (`assembleDebug`) but not run.
Free space first (ask Kishore before deleting anything), or test on the phone through the
internal track.

## Sheets reads a value written from Apps Script like typed input (2026-11-01)
- A string starting with `=` becomes a formula; `+` or `-` before text is a formula parse
  error (`#ERROR!`); a leading `'` is dropped. `setValues` / `appendRow` do this too.
- So `saveState_` cutting the JSON every 45000 characters could start a piece with `-`
  (every date has one) and the next pull got broken JSON. `cut_()` now cuts only where
  neither side of the cut is one of those characters; readState_ is unchanged.
- Text the user typed goes through `text_()`, which prefixes `'` (hidden in the cell).
- `tools/check-sheet-script.mjs` runs Code.gs against a stand-in sheet with these rules,
  and first proves the stand-in reproduces the damage. It also holds the copy embedded in
  `sheets-setup.html` to the file: the page has its own copy, and nothing kept them equal.
- It pins what the script assumes about Sheets; it was never run against Google itself.

## Date-like test stamps get pruned as "older than 90 days"
- Delete records older than 90 days are dropped on merge. A test using `{ b: 200 }` as a
  delete time (200 ms after 1970) had its record pruned and failed for the wrong reason;
  use `Date.now()`-relative stamps.

## Sync review 5 (2026-11-02): the traps the item-by-item merge added
- **A stamp of "now" is a claim that this is the newest version.** `listRestored` stamped every
  restored item "now", so restoring a 3-day-old backup on a new phone made its stale copies
  beat every edit made since, on every phone. Any code that writes `dp.listAt` must stamp with
  the time the DATA is from, never the time the code ran.
- **Adopting a list whole keeps the old stamps.** With no delete record and a live stamp, an
  item missing on one side is "new here", so a delete made on a v252 phone was undone. Any
  whole-list write of a `LIST_SYNC` store must go through `listSave` (it diffs and records).
- **`cut_` must not split a surrogate pair.** Emoji are two UTF-16 units in Apps Script too;
  a cut between them came back as two replacement marks. The stand-in check now fails a
  piece that starts with a low surrogate or ends with a high one.
- **JSONP replies that do not parse** reach `window.onerror` as a bare "Script error." from
  Google's origin, or as the real SyntaxError named after the pull URL from the same origin
  (tests, a local copy). Both are the pull's failure, not a crash — guarded by `_pullsOpen`.
- **Delete records need the same expiry on both sides.** `timelogForget` pruned at 90 days
  but the merge did not, so a 200-day-old record ping-ponged with one extra push per open.

## CSS (learned in the 2026-11-15 visual pass)
- A positioned element with a glow (box-shadow/filter) paints OVER the plain cards below it unless it gets `z-index: -1` (or the cards get their own stacking context).
- `* { box-sizing: border-box }` does NOT reach `::before`/`::after`: the nav's sliding pill drifted 2px per tab until the pseudo-element got its own `box-sizing`.
- The entrance animation (slight scale-up) makes 44px buttons measure under 44px in the layout eval: switch it off while measuring (`tools/evals`).
- `<html>` carries the class `lh-top` while the Log hero is on screen. Never name a component class `.lh-top`: a row styled `display:flex` turned `<html>` into a flex box, the body grew to 720px and every screenshot came back zoomed out (the hero's row is `.lh-head`).
- An element inside the Log hero that needs taps near the top of the screen works only because the top bar is `pointer-events: none` under `html.lh-top`; anything new put in the top bar must opt back in.
- Never toggle a class that switches a `.screen`'s OWN `animation` to `none` and back: when the
  `none` goes away, the original animation (`.screen.on { animation: fade }`) starts again from
  its first keyframe, and the screen blinks. Animate the children once instead (`screenRise`).


- **Date formatting is slow per call** (2026-11-28): `toLocaleDateString(…, opts)` builds a new Intl formatter each time (~30 µs). In anything that runs per row/day, use `fmtDate(d, opts)` (cached `Intl.DateTimeFormat`).

## Caches keyed on the entries object (v279–v281)
- `weekStreak`, `loggedStreak`, `rediscoverPool`, `habitWeek` (`_wkMemo`) keep answers per `DB.entriesRO()`
  object (roParse returns the same object while `dp.entries` is unchanged). Anything else they depend on must
  be in the key or reset elsewhere: today's date, the week start (via `weekStart(todayStr())`), goals and
  schedules (`reloadCfg` resets `_wkMemo` — in a try, because reloadCfg can run before the `let`). Never mutate
  the object `entriesRO()` returns.
- `fmtDate` caches Intl formatters; the key carries `d.getTimezoneOffset()` (a formatter keeps the zone it was
  built in; after a flight with the app open dates read a day out otherwise).

## Network-first with no time limit = white screen on a weak signal (2026-12-08)

- sw.js was network-first for the app's own files with no timeout. Offline was fine (fetch fails at once,
  cache answers), but on a signal that is up and passes no data, the fetch for index.html or the
  render-blocking styles.css just hung: nothing painted, the Play app stayed fully white, and reopening it
  hit the same wait. Kishore saw this "lots of times" (Dec 2026).
- Fix (v286): `NET_WAIT_MS` 3.5 s, then the cached copy if one exists; after one silent request the rest of
  that launch waits only `NET_WAIT_SLOW_MS` 0.3 s (30 s window). The late network answer is still saved
  (`e.waitUntil`), so the next launch is current. Nothing cached → it still waits for the network.
- A fully white screen means nothing loaded at all: a JS error shows the crash screen (#crash-reload) instead.
- Tests: tests/unit-async.js runs the real sw.js with a stalled fake fetch (fails on the old sw.js with
  "WAITING"). Real-Chrome check: local server that stops answering after the SW installs; app painted 4.5 s later.
- Instant workaround on an old build: airplane mode, then open (fetch fails fast, cache answers).

## Play API cannot ship the first release with a new foreground-service type (2026-12-08)

- `play.mjs upload` uploads the bundle, then the edit commit fails with `403 You must let us know whether
  your app uses any Foreground Service permissions`, even after the App content form is saved (123 on
  2 Dec, 125 on 8 Dec with Microphone + Location ticked). Google: permission declarations cannot be completed
  through the Publishing API; the first release carrying them must be created in the Play Console website.
  Once that release is approved, API uploads work again.
- Nothing is committed when this happens: the track stays empty and the versionCode stays free.
- Build 125's merged manifest has only `FOREGROUND_SERVICE_LOCATION` + `FOREGROUND_SERVICE_MICROPHONE`
  (types location, microphone), so the form needs exactly those two.

## Screen time by app: traps (2026-12-08, build 126)

- **One engine for both numbers.** `screenTimeForDay` (the daily total in Health) and `screenTimeApps` (per app)
  must run the same `ScreenTimeCore`, or the apps stop adding up to the total people already see. Change the
  pairing only there, and keep `ScreenTimeCoreTest`'s "same total as before" check (it holds a copy of the
  build 120–125 algorithm on purpose).
- **The `<queries>` HOME intent can lower totals a little.** Before 126, on Android 11+ the launcher lookup in
  `skipPackages` may not have seen every third-party home screen (package visibility), so their time could count
  as screen time. With the HOME query they are all found and skipped: a Nova/Niagara user's daily total may drop
  slightly from 126 on. Expected, not a bug (not verified on a device).
- **Consent is a separate flag.** The first Usage-access notice promised "how long your phone was in use,
  nothing else". Reading which apps without a new yes would break that promise: `dp.usageApps` gates every
  `screenTimeApps` call; the old total keeps working without it.
- **Today is part of a day.** Leave it out of anything that compares days: the mood pairing in `stInsights`
  and the week/month a-day averages (the page says "Today joins these averages when it is over"). A partial
  today in the lowest third made the seed's mood insight pick the wrong category.
- **SVG `<rect>` has no `.click()`** in Chrome: puppeteer scripts must dispatch a MouseEvent to tap the chart
  hit areas (`data-st-hr`, `data-st-day`).
- **Seeded app data must not mirror the health total's workout pattern**, or every category except the one you
  steer correlates with mood and the insight picks "More shopping & money, lower mood" for a store screenshot.

## Canvas: a route coloured along its length (trip share picture, 2026-12-08)

- A stored route is Douglas–Peucker simplified, so a straight street is one long step. Colouring step by step
  then changes colour in visible bands, one per step. Cut long steps into short pieces (≤6 px) before colouring
  (`tripShareRoute`), and corners stay sharp too (midpoint smoothing over long steps rounds a block into a blob).
- A glow drawn as a WIDER translucent stroke under the line shows as a dark fringe beside it. Draw the glow
  stroke at the line's own width (it is hidden under the line) and let `shadowBlur` make the glow.
- A 1080×1920 PNG with a gradient background is ~1.5 MB (gradients compress badly); the sticker (no
  background) is ~0.3 MB. Both are fine for the share bridge (base64 through `shareFile`).
- Seed tracks with white noise per fix look like a shaky hand; a phone's fixes drift slowly. Synthetic routes
  need correlated wander (`e = e * 0.95 + noise`) to look real.

## New version switch and the persona runs (2026-12-08)

- **A feature flag doubles the test surface.** `DAYLOG_LABS=1 node tools/run-unit-tests.mjs` runs the whole suite
  with `dp.labsNew` on. Tests of the CURRENT version's own behaviour (its first-pattern card, its 7-day trend, its
  landmark order) must pin the switch off, or they fail with it on for the right reason. The harness sets the key
  before app.js parses and again after the backup test's `localStorage.clear()`.
- **The Log ring's SVG is rotated −90°** (so the arc starts at 12 o'clock). Anything drawn inside it, like the
  tick, must be rotated back (`transform="rotate(90 40 40)"`) or a ✓ comes out as a chevron.
- **The ring's SVG filter has `x="-30%"`**, so a test like `/\d+%/` on the ring HTML always matches. Test for the
  label (`\d+% of`) or a class, not for a bare percent sign.
- **Simulated days in headless Chrome:** a `Date` subclass injected with `evaluateOnNewDocument` (only the no-arg
  constructor and `Date.now()` shift). A fake Capacitor `LocalNotifications` must behave like the real one:
  `schedule` replaces by id and `cancel` removes, or the record shows every plan the app ever made, not what is
  pending.
- **"Bigger than its noise":** 14 days of moods that only go up and down read "trending up 0.5/week" with a
  fixed 0.3/week threshold; the noise on that slope is ±1.6/week. A trend or a habit gap needs ≥ 2 standard
  errors (`nvSlopeSE`, `nvBeatsNoise`) before it is a pattern.
- **Waiting on a background job:** an `until ! pgrep -f "run-unit-tests.mjs"` loop matches its own command line
  and never ends. Wait on the job's PID (`ps -p <pid>`) or on a line in its output file.

## Story look: colour cards and AA (2026-12-08, new version round 3)

- **Animating a colour that sits inside gradients** needs `@property --nv-day { syntax: '<color>'; inherits: true;
  initial-value: … }`. An unregistered custom property is a string, so a `transition` on it jumps. Older WebViews
  (before Chrome 85) ignore `@property` and simply jump; nothing breaks.
- **Beating the UI styles without `!important`:** Midnight rules such as `:root[data-style="midnight"][data-mode="light"] .x`
  are (0,3,1). The new version's block is at the very END of styles.css and every rule starts with
  `:root.nv[data-style]` (+ `[data-mode="light"]` for light), so at equal specificity it wins by order.
- **A card painted in an arbitrary mood colour must be checked for every colour.** Mood 4 (olive) on the dark card
  gave 3.3:1 for 74 % white text, while blue and violet looked fine. Fix: less colour on the dark card (base
  34/22 %, blobs 22 %) and stronger text (dim 92 %, faint 86 %). Re-check with a script that redoes
  `color-mix(in oklab)` and alpha blending for all 7 mood colours + 4 time-of-day colours at the card's
  brightest point (worst now 5.0:1 dark, 5.1:1 light).
- **`applyTheme()` decides the status bar colour too.** In the new version it comes from `nvBarColor(mode)`,
  not from the stored style, or the Android status bar keeps the old style's colour. Anything `applyTheme()`
  reads must be a hoisted `function`, not a `const`: it runs before later `const`s are initialised (TDZ).
- **Proving "switch off = identical":** screenshots of the Log differ by ~15 % between two runs of the SAME
  build (entrance animations, the top bar's scrolled state). Freeze animations and compare the body HTML plus
  every element's computed style (sorted, ignoring `--nv-day`, which `@property` adds everywhere) against the
  unchanged build. A gated `${on ? x : ''}` on its own template line still adds an empty line with the switch
  off; put it at the end of the line before.
- **Agent worktrees:** a sub-agent isolated in a worktree may not `Write` files outside it, and its Bash refuses
  heredocs or compound commands that touch paths elsewhere. Write into the session scratchpad, then `cp`.

## Health Connect band data: traps (2026-12-10, build 127)

- **Skin temperature is not a runtime permission on Android 14** (Health Connect there has no such type).
  Asking for it anyway would fail the whole request, so `HealthReader.bandTypes()` drops it unless
  `client.features.getFeatureStatus(FEATURE_SKIN_TEMPERATURE)` says available. The UI lists only the `types`
  that `bandPermissionState()` returns.
- **Health Connect shows only the types not yet granted.** "Ask again" with one type missing shows a sheet with
  just that type. On a fresh phone, Health Connect first puts its own "Get started" screen in front of the sheet.
- **connect-client 1.1.0 API changes:** record constructors need a `Metadata` (`Metadata.manualEntry()` etc.);
  `TemperatureDelta` is `.inCelsius`, not `.celsius`.
- **Sleep stages come from one data source.** Two apps writing the same night (phone + band) would double the
  minutes if summed, so the reader keeps the source with the most deep + light + REM.
- **End-to-end test on the emulator (works, 2026-12-10):** a release build has no WebView devtools socket, so
  build `assembleDebug` of the native project (same code, debug key: uninstall the release first, reinstall it
  after). Write made-up records with a tiny test app (connect-client 1.1.0, WRITE_* permissions granted with
  `adb shell pm grant <pkg> android.permission.health.WRITE_…`); grant Daylog's READ_* the same way (`pm revoke`
  kills the app). Then on inbook `adb forward tcp:9229 localabstract:webview_devtools_remote_<pid>`, on the Mac
  `ssh -N -L 9229:127.0.0.1:9229 inbook`, and `Runtime.evaluate`
  `Capacitor.Plugins.HealthConnect.day({date, band: true})` over CDP (node 25 has a global WebSocket). The
  writer project lived in the session scratchpad and was not kept; rebuild it from this description.
- **Browser checks and the service worker:** a page on a port the service worker already controls keeps serving
  the old app.js. Unregister it and clear caches first, or serve with `Cache-Control: no-store` on a fresh port.
- **gstack browse `eval <file>`** resolves a relative path against the daemon's folder (the main checkout), not
  the worktree. Give the absolute path, or you run main's seed script.
- **`color-mix()` inside `box-shadow` on older WebViews (seen on 113, 2026-12-26):** the shadow takes the text colour, so the
  Mood / Energy / Polymath tiles on Stats get dark outlines there. The same colour in `border-color` or `background` is
  right. For a coloured ring, prefer a border or outline, or a plain rgba().
- **Test unreleased web code inside the real app:** copy `daily-pulse-native` to a scratch folder (without `build`, `.gradle`, keystores),
  delete the `signingConfigs` block, set `server.url` to `http://localhost:8791/index.html` + `cleartext: true` in
  `app/src/main/assets/capacitor.config.json`, add a debug manifest with `usesCleartextTraffic`, `./gradlew assembleDebug`.
  Then `ssh -R 8791:127.0.0.1:8791 -L 9229:127.0.0.1:9229 inbook`, `adb reverse tcp:8791 tcp:8791`, and
  drive the WebView over CDP on 9229. The debug build has a devtools socket; the release build does not.
- **Old WebViews scroll smoothly even with `behavior: 'instant'`** in `scrollIntoView` (html has `scroll-behavior: smooth`). Code that
  measures after a scroll must wait for the scroll to end, not for a fixed time.
- **"ResizeObserver loop" errors (2026-12-26):** never observe the box whose size your own callback changes. `desk.js` watches the cards only, and
  a change in the number of columns waits one frame. The app's error handler also ignores that browser note, or it shows the crash pop-up.
- **inbook PowerShell blocks `npm` and `npx`** (script policy). Use `npm.cmd` / `npx.cmd`. Playwright's WebKit does not start there (missing DLLs):
  test Safari's engine on the Mac or in CI.
- **Unit suite memory:** each timezone run takes 1.1 to 1.7 GB. On this 8 GB Mac run the four one after the other when other sessions are open. On inbook start
  two at a time, not four: other sessions render and compute there, and four once left it 0.3 GB free (2026-12-26).
  The sync fuzzer takes 1.1 GB too. On the Mac run one of these programs at a time, and only with more than 3,000 MB free (`df -m /System/Volumes/Data`): two at once took the disk
  down to 386 MB, because macOS moves memory to the disk.
- **Stamps must only go up (2026-12-26, found by the Drive fuzzer):** a removed time summary was stamped with plain `Date.now()`. On a device whose clock
  runs behind, that stamp was older than the line it removed, so the line came back at the next sync. Every stamp is `Math.max(Date.now(), last + 1)`.
- **Google Drive has no "write only if unchanged"** in its v3 docs. Never let two devices write one file; give each its own (drive-sync-plan.md).
- **"The newest wins" is not safe between devices that never met (2026-12-26).** Before a whole store may replace another, know that the winner already contains the loser
  (`has` in drive.js). A time window is not proof: devices can join in the same second.
- **Never stamp a combined store "now" (2026-12-26).** Put together from two old copies, it is as old as they are: stamp it `max(both) + 1`. With "now" it beats an offline edit made
  yesterday on a third device that has not synced yet.
- **A merge that half fits is worse than none (2026-12-26; in the live app up to v309).** `safeSet` returns false on a full phone and the code goes on: the small change times were stored, the long text
  was not, and the old text then won everywhere as "the newest". Merges run inside `mergeWhole()`. New code that writes several stores that belong together needs the same.
- **An answer can arrive after its question no longer applies.** The Sheet's reply (up to 30 s) was merged after the link had been cleared. Check that the link is still the same before using a reply.
- **A random test proves only what its moves can reach.** 660 clean runs missed seven faults that a second reader found, because no random device hid a shipped habit, edited offline before
  joining, or ran an older version. For sync changes: list the kinds of device and move first, then write the random test.
- **A missing IndexedDB record reads as `undefined`, not as an error.** `new Uint8Array(undefined)` is empty, so the "copy" would have been saved as an empty file. Check the size first.
- **A stand-in for IndexedDB must pass an event** (`onsuccess({ target })`). The one in `tests/unit-async.js` did not, code that reads `ev.target.result` threw
  inside a timer, jsdom swallowed it, and the suite hung with no message. If the suite hangs, run the new block alone with a time limit.
- **jsdom never answers for pictures:** `mediaDecode` waits for ever there. Replace it in a test that stores a photo.
- **Playwright's `route.fulfill` hides what matters for uploads:** no CORS, no real `308`, and `postData` of a Blob is empty. Test uploads against a real server
  on another port (`tests/fake-google.mjs`).
- **Playwright's WebKit context is a private window:** it cannot store blobs in IndexedDB. A test that saves photos there needs `launchPersistentContext`.
- **A Play services call can wait for ever (2026-12-26).** On an old Play services (23.18, the inbook emulator) a call that needs a newer feature gives no error:
  the task never completes and retries inside every 5 s. The log says "could not execute call because it requires feature …". Every wait on a Google
  task needs its own time limit, on the native side and in JS.
- **Try a Google API on the emulator before believing a stand-in.** Without any Google account on it, the emulator already showed three real answers of
  `AuthorizationClient`: needs the person, account not on the phone (code 16, the same as "cancelled"), and the person closing Google's screen.
- **The pretend Google works from the emulator:** serve the worktree on 8791 with `swap()` applied to drive.js and `fake-google.mjs` on 8792, `ssh -R` both ports,
  `adb reverse` both. This is how the upload of a file from the app's own recorder was checked.
- **inbook can have a real phone plugged in next to the emulator.** Always name the target: `adb -s emulator-5554`.

## iPhone web app: traps (2026-12-28)

- **Read `Version/26`, never `OS 18_7`.** Safari 26 and 27 report a frozen old iOS number, so a check on the OS shows the wrong taps.
- An iPad says it is a Mac. `Macintosh` plus more than one touch point is an iPad.
- The Home Screen icon starts with empty storage, whatever was in the Safari tab. Never let somebody write for days in the tab.
- `navigator.storage.persist()` answers true in the icon and false in the tab.
- `MediaRecorder.start()` must run inside the tap itself. After `await getUserMedia()` the tap is over and it fails silently.
- The first page of the icon app starts shorter than the screen (793 of 852 points for the first 3 seconds, then full height; WebKit bug 313800).
  Whatever covers the whole screen at start must reach below its own box, as `#splash` does with a shadow.
- iOS makes a letter tile ("D") when the icon has not loaded by the moment of "Add". addhome.js loads it early.
- Simulator: a white picture some seconds after opening proves nothing, a GitHub Mac needs about 5 s for the first paint. Let the page log its own
  frames and take a series of pictures. Elements with `role=radio` are not `buttons` in XCUITest, look in `otherElements`.
- **Seeing it without an iPhone:** a macOS runner on GitHub has Apple's simulator. A small XCUITest app (kept in `daylog/ai-lab/` ▸ `iphone-lab`,
  not a repo) serves the site on localhost, taps through Safari's real menu and takes pictures. Free machines can take an hour to start.
  Playwright's WebKit shows the drawing, not the menus or the separate storage.

## Onboarding: an entry saved too early ends it (2026-12-28)

`needsOnboard()` is "no data and no `dp.onboarded`". Anything that saves an entry before the last step makes the next start skip the
reminder question and the tour. Keep answers in memory until the finish.

## Pop-ups and the focus (a11y pass, 2026-12-28)

- `POP_SEL` counts any `[aria-modal="true"]` as an OPEN pop-up, shown or not. Putting `aria-modal` on a pop-up that stays in the page when closed (the drawer) made
  `popOpenEl()` say "open" forever, and `popBlocks` would then swallow every tap. `popFocusSync` sets `role=dialog` only.
- Opening the menu redraws the bottom bar (`renderNav`), so the button that opened it is gone by the time the focus should return. The opener is kept from the last
  `focusin` and found again by id or its first `data-*` attribute.
- Elements in a hidden `.screen` are `content-visibility: hidden` with `overflow: hidden`: axe reports them as "scrollable region without keyboard access".
  Run axe with `exclude: [['.screen:not(.on)']]`.
- A text-overlap check must measure the words (a Range), not the element: with `white-space: nowrap` and `min-width: 0` the box stays put and the text spills over.
- **A button that draws its own card again loses the focus** (v338): the element is gone, the focus falls to `<body>`, and the next Tab starts at the top of the page. One click listener next to `popFocusSync`
  gives it back (`focusAgain`): the same id or `data-*` value, else the same `data-*` name at the same place, else the control that took its place; on a new screen the title. It runs only for presses without a
  finger or a mouse (`pointerType` empty), so a tap behaves as before. A new control needs an id or a `data-*` attribute, which the app's handlers need anyway.
- **The welcome** makes the page behind it `inert` and puts the focus on the heading of each of its pages (`welcomeSync`). A new element at the end of `<body>` is made inert too, unless it is one of `POP_ROOT`.
- **`overflow: hidden` makes a Tab stop in Chrome** (a scroll container without focusable content): the empty Log was one on every screen. Hidden screens use `overflow: clip`. Not `visibility: hidden`: it is inherited, so every switch would compute the whole screen again.
- **A key listener on `document` also sees Enter on a focused button.** In the brain game Enter on "7" meant "done" first; the pad was drawn again and the press never came.
- Pictures made of `<i>` or `<rect>` need `role="img"` and an `aria-label` with their numbers (`barChart`, Year in pixels); a `title` on an `<i>` is not read out.

## Speed on a weak phone: traps (speed pass, 2026-12-28)

- **Measure as a phone, not as this PC.** Headless Chrome reports a Windows user agent, and `desk.js` then turns on its whole-page MutationObserver
  (`reword`). Give Playwright an Android user agent with `isMobile`/`hasTouch`, or the numbers include desktop-only work.
- **This machine is noisy.** The same build differed by 25% between runs. Compare base and change side by side, run by run (two servers, A then B), median of 5.
- **One `offsetHeight` can cost a second.** The first read of the top bar's height ran after the Log was built and laid out the whole Log (`lhTopbarH`);
  read before `navigateTo` the screens are empty. Look for forced layouts with the trace category `disabled-by-default-devtools.timeline.stack`.
- **`show()` rebuilds Stats and History a frame after switching** to the page the logo screen built. History leaves the same HTML over the same rows alone;
  Stats skips the rebuild only for the Overview, within a minute of the last build, while `dashSig()` (every stored value except `dp.scrSeen`, day, hour, photo
  count, range, tab, fold) is unchanged. Do not widen it: the Time tab counts a running timer up to now, Lens waits for `Mind.ready()`, Phone for the plugin.
- **`DB.entry(date)` copies one day out of `entriesRO()`.** Still a fresh object. Read-only code should use `entriesRO()`; `DB.entries()` is for code that edits.
- **What is left is layout, not script:** 1,100 History rows and 420 done tasks are laid out and painted in full on first open (several seconds at 6x).
  Per-row `content-visibility: auto` would fix it but guesses row heights (66, 83, 113 px), so the scroll position back from a day moves: Kishore's call.
- `tests/speed-flow.mjs` checks counts (parses, nodes, rebuilds), never milliseconds.

## Google passes: check the account before keeping one (2026-12-28)

- `keepToken()` writes to localStorage and a sync that waits uses it at once. Go through `passFor()`, which asks Google whose pass it is first.
- A new part of `tests/drive-flow.mjs` must also go into the list near its top (`row([...])`), or CI never runs it.
- Two functions with one name in a file: the later one wins and nothing complains. A second `take()` in drive.js switched off the merge of the other devices' data
  (28 Dec 2026, caught by the join and apps parts of drive-flow). `tools/check-release.mjs` now refuses it.

## Undo, two tabs and text: what bug hunt 3 taught (2026-12-28)

- **Undo is an edit, not a copy put back.** Putting an old copy of a store back has no newer stamps: with sync on, the next pull brings the
  undone thing back, and an edit made during the toast is lost. Take out what was added, and stamp the removal (`csviUndo`).
- **"Empty day" is not "only `ENTRY_META` and `ENTRY_STAMPED` keys".** Those lists hold intentions, tasks, habit notes and workouts. Two versions of
  the import Undo would have deleted such days. Only real stamps count as nothing (`CSVI_STAMPS`).
- **`ENTRY_AUTO` fields carry `autoAt`, not `fieldAt`.** Code that writes or removes `workoutsDone`, `workoutDetail` or `timeSummary` must stamp `autoAt` itself.
- **A screen that holds a draft must rebase it before saving** (`draftRebase` for the Log, `gymRebase` for the Gym): another tab may have saved since.
- **Compare text in NFC.** Tamil ொ and Hindi क़ exist as one character and as two. In a test, write such a letter as `\u0958`, or the editor may store the split form and the test proves nothing.
- A fix's own test must fail without the fix. The second reader found one that did not, and two real holes, only by reading what calls the changed functions.

## Tests that fail by the clock (31 Dec 2026)

- `speed-flow.mjs` failed once in WebKit with "the first Stats is not built a second time": the page was opened at 20:59:58 and
  Stats at 21:00:00. `dashSig()` holds the hour on purpose. Before hunting a bug in a one-off failure, compare the log's
  times with a full hour or midnight. The test now waits past the change of the hour.
- WebKit's private window keeps no recordings or photos (storing them fails with an empty error). Tests that store sound use a real
  profile: `launchPersistentContext`, as in `speech-flow.mjs`, `mind-flow.mjs`, `photo-keep.mjs`.
- `tools/bump.sh` names every script twice: in the line that replaces the version and in the loop that checks it. A new file goes
  into both (`auto.js` was only in the second until v328).

## Android's bars, and testing in a WebView (1 Jan 2027)

- **Capacitor colours the clock and the icons after the phone's light or dark setting, not after the page.** On Android 14 and older the bars are not over the page but over the navy
  window, so with a light phone they were dark on dark (seen on the emulator; Play build 136 has the same code). `barsSync()` tells the `SystemBars` plugin what fits; `--safe-area-inset-top` above 0 means that the page lies under the bar.
- **Playwright cannot attach to an Android WebView** ("Browser context management is not supported"). `tests/webview.mjs` in kishore2494/daylog is a small client for it: Node's own WebSocket, no package.

## Data from outside: a backup file, another device's copy (1 January 2027)
- **`tameIn(d)`** (app.js) runs over everything a restore, the Sheet or Drive brings in: `< > "` become look-alikes in every field and key that people do not write in themselves, odd colours and links are emptied.
  **A new field that people write in belongs into `WRITTEN` (or `WRITTEN_IN` for one store); otherwise a `"` in it comes back as `”` after a restore.** Fields in `WRITTEN` must be escaped (`escapeHtml`) wherever they are shown.
- **Content-Security-Policy** in `index.html`: only script files of the app (and Google's sign-in and Sheet) run. No `onclick="…"`, no `<script>` written into a page; an inline script in `index.html` must stand above that line.
  `tools/check-release.mjs` checks both. Playwright's `addScriptTag({ content })` is refused too: use `evaluate`. jsdom (unit tests) knows no CSP, so it is tested in `tests/inject-flow.mjs`.
- `tests/poison-flow.mjs`: after a new screen or a new store, add a made-up item to `tests/poison-seed.js`, or the attack does not reach it.
- **The title of the top bar must be set on every way to a screen.** Stats kept the title of the screen before when its page was not built again (in the live app from 28 December to v338); `dashTitle()`, test in `tests/speed-flow.mjs`.

## A damaged store, a full phone (1 January 2027)
- **`safeParse` turns unreadable text into "empty", and the next save wrote that emptiness over the diary.** `rescueStores()` (top of app.js) runs before anything reads a store: the original goes to `dp.damaged.<key>`, everything that
  still parses goes back (`salvageJSON`), and the person is told. Settings ▸ Backup shows the copy (save, remove). It is not in backups and not in a sync. Every store is parsed once at the start (the two big ones are kept for `roParse`).
- **localStorage holds about 5 million characters, so beside a diary of more than 2.6 MB no copy fits.** Then the store is locked (`_storeLocked`: `safeSet` refuses it), reads get what still reads (`safeParse` looks the damaged text up in `_salvaged`), the original goes to
  IndexedDB (`daylog-damaged`, `rescueAside`), and only then the readable days are written and the page loads again. If IndexedDB refuses too, Settings offers the original as a file and "Go on with what reads".
- **`salvageJSON`: a stray quote turns everything after it inside out**, so the reading never finds the end of that day. It goes on at the next `"YYYY-MM-DD":{` (in a list: the next `{"id":`), and one day is lost, not all later ones.
- **A new store that is plain text belongs into `RAW_STORES`** if a person can type into it: "[1] The timer …" was taken for a damaged list.
- **`saveDraftNow` returning `false`** = the phone is full: the draft stays in `_unsaved` for its day, the Log shows "Not saved: storage is full", and opening the day tries again. `_draftBase` must only move on after a write that worked, otherwise the next `draftRebase` throws the typed words away.
  Home, a habit note and the widget save a whole copy of the day without a base: when that fails, the stored day becomes its base, or the old day would later be written over newer words. Two waiting saves of one day are joined.
- **App lock and Android's recent apps:** `lockShield()` tells the shell (`DaylogBiometric.shield({on})`) whether the lock is on; then the list of recent apps shows no picture of the diary. In the F-Droid edition and Play build 137 on; older builds have no `shield` and are left alone.
- `?alarm=<text>` shows only names of the person's own reminders and events; `?go=` only own keys of `RENDER`.

## Reading the stores (1 January 2027)
- `DB.entries()`, `DB.timelog()` and `healthStore()` parse the whole store **on every call**. A screen that only reads takes `DB.entriesRO()`, `DB.timelogRO()`, `healthRO()` (one shared copy, parsed again only when the text changed). **Never write into what an RO call gave you.**
  The worst was `healthFor(d)` inside a loop over all days. Check after a change: open every screen and compare `_roCache` with the stored text (`try7/ro.mjs` of review 7 did that for all 31 screens).
- `addDays` looks slow in a profile only because it is called some ten thousand times. A version that counts in UTC was written, measured and thrown away: it was slower.
- jsPDF is loaded when a report is made (`pdfReady`), not at the start. History rows have `content-visibility: auto`.
- **Every delete has an Undo** (`deletedToast(ok, msg, before, id, list, save, draw)`) or asks first. A time block that comes back needs a newer `upd` than its record in `dp.timelogDel`, or the other phone deletes it again.

## Reminders and alarms on Android (1 January 2027)
- **Only opening the app plans reminders further.** With 7 days ahead, somebody away for a week was not reminded any more. Now up to 30 days, about 90 in all (`scheduleNativeAlarms`).
- **The alarm screen is in no list of open apps**, so whoever left it with Home could not stop the sound. It stops now when one leaves it, and after 10 minutes, and leaves a quiet notification (F-Droid edition, Play build 137).
- **A tone can be gone** (deleted, on a card that was taken out, a picked one before the first unlock): `MediaPlayer` then throws, and the alarm only shook. Now it tries the phone's alarm, its ringtone, and last a beep made by us that needs no file
  (`AlarmActivity.beep`). Found by the emulator, whose own tone was not there yet in the first minutes.
- **After a restart, `BOOT_COMPLETED` comes only when the PIN was typed.** The times of the alarms are therefore also in the storage that is readable before that (`FullScreenAlarmPlugin.mirror`), without what they say. That copy is written at every plan, every restart and every update.
- **Never `requestDismissKeyguard` when an alarm opens.** `setShowWhenLocked` is enough to show it over the lock. The request made Android put the PIN pad over the alarm after a restart (Android 14 and 15): it rang on, and Dismiss was out of reach.
- **AndroidX asks Google Play services for an emoji font at every start** (`EmojiCompatInitializer`, comes with appcompat). When Play services hang, Android closes the app together with them ("depends on provider … in dying proc"). The manifest takes the
  initializer out; the pages have their own emoji font. Found because the Play edition vanished in the middle of a test on an emulator.
- **A Handler's time stands still while the phone sleeps**: a limit of hours belongs on `AlarmManager` with `ELAPSED_REALTIME_WAKEUP` (the 12 hours of a trip).

## A phone whose web engine never got an update (1 January 2027)
- Android 11 without Google (the emulator image) shows pages with Chrome 83: no flex `gap`, no `aspect-ratio`, no `color-mix`. The app runs, the mood grid was thin lines. Fallback heights stand at the end of styles.css (`@supports not (aspect-ratio: 1)`):
  **a new element that gets its height only from `aspect-ratio` belongs there too.** `oldEngineNote()` tells the person once to update "Android System WebView". The job `phone (30)` of the open repository opens every screen on it.
- There `can()` of food.js is false (no SIMD), and voice to text works through the phone's own engine.

## Android's own backup (1 January 2027)
- With `allowBackup="true"` Android copies the app's data to the person's Google account, the WebView storage with the whole journal and `dp.health` included. From Android 9 on, with a screen lock set, the copy is encrypted
  with that lock. `privacy.html` says so since v338; before, it said nothing about it.
- **Over 25 MB Android makes no copy at all, and says nothing.** The files of the AI helpers lie in Cache Storage, `app_webview/Default/Service Worker/` (up to 45 MB): whoever downloaded one had no Android backup any more. That folder is
  left out from Play build 137 on, and in the F-Droid edition.
- The F-Droid edition takes part only when the copy is encrypted (`disableIfNoEncryptionCapabilities`, and `requireFlags="clientSideEncryption"` for Android 9 to 11). For the Play edition that is Kishore's decision.
- To test it: `bmgr transport com.android.localtransport/.LocalTransport` and `settings put secure backup_local_transport_parameters is_encrypted=true` on an emulator with `adb root` (`tests/phone.sh` in the open repository).
