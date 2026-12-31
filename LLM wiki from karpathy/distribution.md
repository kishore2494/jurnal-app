# Distribution — how people find Daylog

Started 2026-11-01. Daylog has no marketing budget, so installs come from the Play listing, the
website's SEO pages, and people sharing things from inside the app. This page records what is
wired up and the rules for adding more. The research behind it is in `store/aso-2026-11.md` and
`store/distribution-plan-2026-11.md`, both proposals Kishore has not acted on yet.

**Brand & store images (2026-11-09):** `store/brand/` — the sunrise logo, the Play icon, feature graphic and 8 screenshots in `out/`, and their generator. See its README.

## Install referrers: the naming scheme

Every Play link carries `&referrer=` with URL-encoded UTM values, built in one place:
`playLink(source, medium, campaign)` in app.js. Keep using these names so Play Console's report
stays readable.

| utm_source | utm_medium | campaign | Where it comes from |
|---|---|---|---|
| `card` | `qr` | — | QR code on story-shaped share cards (`cardFooter`) |
| `invite` | `qr` | — | QR code on the Invite card |
| `whatsapp` | `invite` | — | "Send the link on WhatsApp" in the invite sheet |
| `copy` | `invite` | — | "Copy link" in the invite sheet |
| `pwa` | `web` | `nudge` | "Install the app" card for Android browser users |
| `landing` | `web` | `header` / `hero` / `final` / `footer` | landing.html buttons |
| `seo` | `web` | page slug (new pages add `-hero` / `-footer`) | the feature pages, the comparison pages and the two guides |
| `llms` | `web` | — | llms.txt |

iPhones and iPads get `iphone.html` in place of the Play link everywhere: `getLink()` in the app, `data-get` + `site/get.js` on the website.
A shared card made on an iPhone carries that page's address, which serves both kinds of phone.

**Where to read it:** Play Console ▸ Grow users ▸ Store performance, with traffic source filtered
to "Ads and referrals".

**Limits:**
- Only visits inside the Play Store app are counted. A desktop click on play.google.com is not.
- Since July 2026 the report counts listing clicks, not installs.
- Small numbers are grouped as "Other".
- If a link you know was used shows nothing after a week, test plain top-level `&utm_source=`
  on one channel. Google documents the referrer form but shows no example of it.

## What is wired up (v251)

- **Share cards.** Story cards (9:16, the default) get a 176px QR code and
  "Daylog · on Google Play" in the space under the body. 4:5 cards have no room and keep the
  plain footer. The QR comes from the vendored `libs/qrcode.js` (qrcode-generator 1.4.4, MIT),
  which is lazy-loaded and precached. It was decoded with Chrome's BarcodeDetector at full size
  and after a WhatsApp-like 720px JPEG at quality 0.6.
- **Invite card + Settings ▸ Support ▸ Tell a friend** (shown to everyone, not only the Play app).
  - It shows what the app does, plus the number of days logged once there are 7 or more.
  - The sheet adds WhatsApp (`wa.me`, which the shell hands to WhatsApp) and Copy link.
  - Android WebView has no Web Share API, and the native `shareImage` cannot attach text. That
    is why the link travels on the card as a QR code, and separately through wa.me.
- **Web → Play.**
  - Android browser users see a one-time card on the Log. "Not now" hides it for 30 days and
    "Install" hides it for good. State is in `dp.playNudge`, which is BACKUP_EXCLUDED.
  - The card tells anyone with entries how to carry their data across: Export, then Import.
  - landing.html leads with Play; it used to have no Play link at all.
  - The SEO pages make Play the primary button on Android.
- **SEO.**
  - **Eight feature pages, written by hand (2026-12-28):** habit-tracker, mood-tracker, journal,
    sleep-tracker, focus-timer, tasks-and-plans, weekly-review, workout-log (`.html`). Each has the
    exact rules of that part, one worked sample, the limits with the name of a better app, 4 to 5
    questions, and screenshots `site/img/feat-*.webp` (made-up data). Their numbers come from the
    code: when a rule changes in app.js (a threshold, the skip rule, a recovery time), change the page.
  - They replaced 128 factory pages (`<feature>-for-<audience>.html`), which said the same thing
    sixteen times and fell under Google's scaled-content and doorway rules. The old files stay as
    redirects (meta refresh + canonical, no noindex) because old links must work. Never add text to
    them and never link to one: `tools/check-links.mjs` refuses it, `tools/gen-sitemap.mjs` leaves
    them out. The generator and its two JSON inputs are gone; all pages are edited by hand now.
  - No page per audience again. A group gets a short section in the fitting page, only where the app
    has something real for it (night shifts in sleep-tracker, terms in weekly-review, client hours in
    tasks-and-plans).
  - 8 comparison pages (`daily-pulse-vs-*.html`, file names kept for their URLs). Daylio's was
    checked against Daylio's own pages on 2026-12-28 and names its sources. The other seven got
    facts in their "Your data" row the same day (Loop's privacy page and FAQ, the App Store page of Streaks); Fabulous has no
    such row, because its policy could not be found.
  - `use-cases.html` is the short list of all of these.
  - **Free tools (2026-12-28), useful without the app:** `year-in-pixels.html` (colour a year, keep it in the browser, save a picture),
    `daylio-csv-viewer.html` (a Daylio export as charts, read in the browser, nothing is uploaded), `move-from-daylio.html` (how to
    move, what comes over and what does not), `year.html` (made by the Videos session),
    `screen-time-and-mood.html` (a 14-day test on one person: light and normal phone days drawn by lot in pairs, the answer stays closed
    until the end, an exact swap test says how often luck alone would do the same). Tests: `tests/pixels-flow.mjs`,
    `tests/daylio-flow.mjs`, `tests/screenmood-flow.mjs`; all run in three browsers in `pages-flow.yml`. They share the app's import rules: when the CSV import changes, look at both Daylio pages.
  - `index.html` has a `<noscript>` with words and links. Most AI crawlers run no JavaScript; without it the app's address is an empty page.
  - **One sentence everywhere:** "One square a day. Then see what changes it: sleep, phone time, habits." Site, llms.txt, first screen.
    Do not write "one colour a day": the app Pixels says that.
  - `lifelog-app.html` targets "lifelog", the softest term in the 2026-11-01 Play search.
  - `photo-voice-journal.html` covers the new feature.
  - llms.txt is the summary that AI assistants and Ask Play read. Keep it in step with features.

## Rules

- **Never claim:**
  - open source (no license is declared)
  - an iOS app or the App Store. "Works on iPhone from the Home Screen" is right; say what does not work there (features.md ▸ iPhone).
  - AI, while Understand meaning is a test in Labs (insights are on-device statistics; the FAQ says "Not unless you switch it on")
  - "nothing ever leaves the phone": the optional Google Sheet sync and ntfy reminders do send
    data. Use "stays on your phone" or "no account".
  - Google Sheet sync as a feature a new user can turn on. It is not offered to new users:
    `SHOW_SYNC = !!s.syncUrl` (renderSettings) shows the Sync card only once a link is saved, until
    the Play Data Safety form ("collects no data") is updated. New users only see the reconnect
    doors for people who used it before (onboarding "Already used Daylog? Restore your data" and
    Settings ▸ Backup & restore ▸ "Used Google Sheet sync on an old phone? Reconnect"). Pitch
    Export backup / Export CSV instead. Saying photos are *not* sent to the Sheet (privacy copy) is fine.
    When SHOW_SYNC goes back to `true`, the pitch can come back, as two-way sync (it was never one-way).
  - A habit count ("10-habit checklist", "up to ten habits"): there are 4 starter habits and no cap.
  - Lock-screen habit logging (does not exist; the widget is on the home screen).
- **The privacy comparison (v333):** `private-habit-trackers.html`, 28 Android apps by what Google Play shows about them. `node tools/play-facts.mjs` reads
  Play again (3 seconds) and writes the table, `data/habit-app-privacy.csv` and `.json`; `--check` runs in every deploy. Refresh it every month: it prints which app
  changed. The order is a rule in the tool (no internet access, then shares nothing, then fewer kinds); Daylog stands where the rule puts it. Never move it up by hand.
- **Search engines:** `node tools/ping-search.mjs --send` after a deploy tells Bing and others (IndexNow) about changed pages. Google reads the sitemap.
- **Lint grep before shipping SEO copy** (all must find nothing in `*.html llms.txt`,
  except sheets-setup.html / privacy.html / photo-voice-journal.html's "not sent to the Sheet"):
  `"operatingSystem":"[^"]*iOS`, `Android, iOS`, `one-way sync`, `optional Google Sheet sync`,
  `(10|ten)[-‑ ](habit|item)`, `up to ten`.
- **Quote insights in the app's actual wording.**
  - "Your mood is +1.4 higher on workout days" (app.js:4313)
  - "Your mood runs 1.2 lower on heavy screen days" and "Your mood runs 1.4 higher on Workout days". Until v315 the app said
    "cost you" and "lifts your mood". That names a cause the data cannot show, so it was changed in the app, on the site and in
    the store text together (2026-12-28). Write "goes with", never "lifts", "costs" or "boosts".
  - "Your mood runs 0.7 higher the day after more walking". The arrow form "Walking today → mood +0.7 tomorrow" was dropped the
    same day (2026-12-28): an arrow reads as a cause too. Old store texts and pictures still show it.
  - The drafts once said "workout days lift your mood +1.4", which the app never shows.
- **Marketing pages rot silently.** landing.html said "Coming soon to Google Play" for two months
  after launch, and llms.txt still said "Daily Pulse" ten weeks after the rename. When a feature
  ships, grep the site for the old wording.
- **Don't touch the review ask.** Nothing posts or shares without the user tapping, and nothing
  is offered in return for a rating (Play policy). The one-time review ask after a celebration
  stays as it is.
- **Where not to post:** see the "Skip" list in `store/distribution-plan-2026-11.md`. The big one
  is r/androidapps, which moved all self-promotion to r/droidappshowcase on 27 May 2026.

## Reddit launch (plan written 2026-11-21)

`store/reddit-plan-2026-11.md`: account-safety checklist, a 20-day schedule (5 warm-up days, then one sub every
other day: r/droidappshowcase, r/TestMyApp, r/alphaandbetausers, r/SideProject, r/ProductivityApps,
r/QuantifiedSelf, then r/IndiaTech and r/habits only if mods agree), exact titles/bodies/replies, weekly threads
(r/androiddev, r/developersIndia Showcase Sunday) and a do-not-post list. Referrers: `utm_source=reddit`,
`utm_medium=forum`, `utm_campaign=<sub>` (or `<sub>-thread`). **Every sub's rules are UNVERIFIED** — Reddit blocks
automated reading (403), so Kishore checks each sidebar before posting. Kishore posts; agents never do.

## Open (Kishore's calls)

- ~~Play title~~ **Applied 2026-11-21 by API** (Kishore: "push it, roll back after a month if it does worse"):
  `Daylog: Lifelog, Mood & Habits` + new short/full text (`store/listing-new-2026-11-21.json`; old text
  `store/listing-live-before-2026-11-21.json`). **Judge 2026-12-21** against the baseline in `store/metrics-log.md`.
- The developer name is `kishore_`. Kishore said 2026-11-21 he will change it himself (Console ▸ Settings ▸ Developer account).
- When to start the 14-day launch calendar. v250 + v251 are live as of 2026-11-01, so the
  drafts that mention photos and voice notes are now accurate.
- ~~New Play screenshots~~ uploaded 2026-11-21 (store/brand/out/store-1..8) with the new icon and feature graphic.
