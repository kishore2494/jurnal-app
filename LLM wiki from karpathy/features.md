# Features

Nav = **5 pinned tabs + a More overflow grid** (v56). `dp.navcfg` items carry `primary` (pinned to bottom bar — **no cap**, user pins however many they want), `hidden`, `noHide` (Log). renderNav() shows ALL pinned non-hidden tabs (no slice/cap) + a synthetic ⋯ More button → `renderMore()` grid of the rest (incl. Settings). Default opening tab = `settings.defaultTab` (device-local), applied via `navigateTo(defaultTab())` at init. All configurable in Settings ▸ Customize ▸ Tabs (📌 pin any number / 🎯 default / drag order / 👁 hide; a soft tip appears past 5 pins but nothing is blocked). Each screen = a `render*()` in the `RENDER` map, filling `#s-<key>`.

| Tab | key | render fn | storage | notes |
|---|---|---|---|---|
| Log | today | openToday/renderToday | dp.entries | core fields config-driven (`dp.corecfg`): mood, energy, sleep, deep-work, tasks, reflection, journal + deep-log sections (`dp.deepcfg`) + habit checklist (`dp.habitcfg`) |
| Time | time | openTime/renderTime | dp.timelog, dp.timeacts | 24h stopwatch, tap-to-switch, editable timeline, per-activity totals; writes `timeSummary` to the day's entry |
| Tasks | tasks | renderTasks | dp.tasks | carry-over, colors, drag |
| Notes | notes | renderNotes | dp.notes | drag, colors, voice |
| Plans | plans | renderPlans | dp.plans | named plan → own checklist |
| Focus | focus | renderFocus | dp.pomo, dp.timebox | Pomodoro (config cycles, countdown ring, native end-of-phase alarm, optional logs focus time to a Time activity, daily 🍅 count) + Timebox (plan today's blocks, start alarm, one-tap start) |
| Waves | waves | renderWaves | dp.waves | binaural-beat generator (delta/theta/alpha/beta/gamma), offline Web Audio, needs headphones |
| Gym | gym | openGym/renderGym | dp.gym + configs | 6-day split (`dp.daycfg`), exercises (`dp.gymcfg` overrides + `dp.gymgroups` custom), animated demos (workout-anims.js), per-set log; the plan and a 3D body on one screen (see ▸ Muscle map) |
| Habits | habits | renderHabits | dp.entries | streaks + 90-day heatmaps, built from HABITS (=visible `dp.habitcfg`) |
| Stats | dash | renderDash | all | trends, Polymath Index, time analytics (v38), connections graph, weekly auto-review, wellbeing averages (DYNAMIC from deep-log config) |
| Cal | cal | renderCal | dp.entries, dp.gym, dp.timelog, dp.events | month grid tinted by mood + dots; dated events with alarms |
| Write | write | renderWrite | dp.docs | block editor: heading/text/checklist/bullet, dictation, drag; photo/video/voice blocks (v254); lists articles only |
| Memories | memories | renderMemories | dp.docs (`kind:'memory'`) | v254 (unreleased): pages with date/place/people/tags, `[[links]]` + backlinks, timeline, bulk import, videos |
| Meals | meals | renderMeals | dp.meals, dp.meallib, dp.mealshop | live since v259: weekly planner, shopping list, Today's meals on the Log — see ▸ Meals |
| Your words (v333, needs Hidden patterns on) | (sheet over Stats) | `Words.open` in mirror.js | dp.mirror | how you talk, how you think, 20 questions about you: [your-words.md](your-words.md) |
| History | history | renderHistory | dp.entries | (hidden from nav by default; reachable via More) |
| More | settings | renderSettings | dp.settings | sync, reminders, ntfy, data backup, feedback, **Customize** (renderCustom → `#s-custom`), guide link |

## Customization engine (More ▸ Customize, renderCustom)
Everything is editable and hideable: theme mode (navy/black/light) + accent (6 colors), nav tabs (reorder/rename/hide), core Log fields, deep-log sections/fields (add/rename/hide, incl. tick-list options), habits, time activities, gym exercises + sets + custom groups + the 6-day split. Deep-log: add/rename/hide fields AND **add or delete whole custom sections** (v58, ids `cs*`). `reloadCfg()` rebuilds the live `HABITS`, `TIME_ACTS_ALL`, `DEEP_SECTIONS` from their configs. Hidden items keep their history.

## UI styles (Settings ▸ Style & appearance; v256, three more in v268)

`UI_STYLES` in app.js (id, name, tag, fixed `mode` or null, status-bar `tc`, picker preview `pv`) + one CSS block per
style keyed on `<html data-style>`; `applyTheme()` sets data-style/data-mode, and Midnight alone uses the accent picker.
Eight styles: **Midnight** (default), **Paper**, **Luxe** (dark), **Aurora** (dark), **Bloom** (light), and from v268
**Clay** (light; ivory #f4f2ea, terracotta #b5532f, Fraunces titles), **Dot** (dark; pure black, dot grid behind
everything, red #d71921 accent, white pill buttons, Doto dot-matrix only on big text: page titles, greeting, numbers,
the recorder timer) and **Glass** (follows light/dark; grouped grey, white 16px cards, blue #007aff, system font,
frosted top bar, a docked full-width tab bar with no pill). The v268 blocks sit at the very end of styles.css so they
win over the shared polish rules. Names stay neutral on purpose (no brand names, logos or brand fonts; a unit test
checks the list). Fonts are OFL, self-hosted in `fonts/self/` and precached in sw.js (Fraunces 37 KB, Doto 5 KB).
Gotchas: on the Log the top bar must stay transparent while the greeting card is at the top (`:root.lh-top`), so a
style that frosts `.topbar` must use `:not(.lh-top)`; never force `.lh-date` colour (the greeting card is dark at
night in every style); no apostrophes in sw.js comments inside ASSETS (check-release parses that list naively).

## Home-screen widget (Play build 121+, v262 web)
- Native (daily-pulse-native, `WidgetBridgePlugin.java` + `DaylogWidgetProvider.java`, layouts `widget_full` 4x2 /
  `widget_compact` 4x1 / `widget_narrow` 3x1, `xml/daylog_widget_info.xml`): deep-ink card, sunrise mark, "Not logged
  yet / Logged today / Feeling good", 🔥 streak chip, tasks hint, 5 faces 😣😕😐🙂😄 = mood 1/3/5/7/9 (the mood grid's
  MM_COLS). No journal text. Redraws for a new day after midnight without the app (inexact, 3-hour backstop).
- Data in: `pushWidgetData()` → `WidgetBridge.update({streak, mood, logged, day, tasksDone, tasksPlanned, …})` after
  every save, on open, when the app is left, and across midnight (`widgetSync`).
- Taps out: a face opens MainActivity, which queues `{mood, at}` natively (per-install secret on the intent so other
  apps can't inject; newest 20 kept). `drainWidgetActions()` at launch / on return / on the `widgetTap` event →
  `widgetTapsApply`: newest tap per day, saved via `saveDraftNow`; never overwrites a mood saved after the tap;
  energy untouched; dropped during onboarding. Then the Log + "Mood saved 🙂"; the grid says "Mood 🙂 saved · tap a
  square to add your energy too".
- The plugin also has `requestPin` and `status`: an "Add widget to home screen" button can ship web-only later.
- Not yet seen on a real device (as of 2026-11-21). A layout mistake shows as "Problem loading widget".

## Rating asks (native shell only)

- **Two ways, one budget: at most two asks per person, ever, and none after they tap Rate.**
- **Build ≤121 / no plugin:** the older card (`maybeAskForReview`, `dp.rateAsk {asks,last,done}`), shown when a
  celebration closes (7+ day streak or new award) after 7 real days; "Rate Daylog" opens the Play listing.
- **Build 122+:** Play's own in-app sheet via the `InAppReview` plugin (`InAppReviewPlugin.java`,
  `com.google.android.play:review:2.0.2`); the old card stands aside. `maybeAskReview()` runs after each save
  by hand and fires 2.5 s later (after the award scan) when: onboarded, no tour, today logged by hand with mood
  ≥7, 7+ hand-logged days (30+ and 60 days after the last ask for the second), no celebration or card on
  screen, not typing, app visible. `dp.reviewAsk {n,last}` is written before the call. Both keys are
  install-local (BACKUP_EXCLUDED). Google decides whether the sheet actually shows (quota) and never says;
  it only appears in an app installed from Play (internal testing works).
- No "Do you like Daylog?" pre-question and nothing routes unhappy users elsewhere: review gating is against
  Play policy. Mood ≥7 only picks the moment.

## Onboarding (first run only)
**First screen since v316 (built 2026-12-28): one tap is the app.** "How is today?", five colours (`OB_MOODS`, the values the
widget's faces save) and the year as small squares (`obYearSVG`). The tap lights today's square; the privacy and backup line and the
restore door stay below. Why: 127 people had the app in December and 73 opened it in 28 days, and the old first minute was a slogan, a
warning and "10%". Rules:
- The mood waits in memory (`obMood`) and is saved only at "Start logging". An entry saved earlier would make `needsOnboard()`
  false, so somebody who closes the app at step 2 would never see it again. Restoring from an old phone drops the tap.
- The ring knows that today is logged ("Logged ✓ 1 of 10"), and one line says "Today is logged ✓ See you tomorrow".
- In a Safari tab on an iPhone the Home Screen guide comes before this screen (see iPhone below). "Just look around here first" opens it (`obLook`, v324).
- Test: `tests/first-minute.mjs`.

**2 steps since v262 (was 4):** (1) welcome + privacy + backup note + the restore door; (2) "Make it yours": the 4
starter habits (tap to drop) → "Start logging" (`OB_LAST = 1`; an old step number lands on the last step).
**No reminder in step 2 of the Play app since v324:** its box was ticked, so Android's "Allow notifications?" came up over a
first day nobody had looked at yet, and Android asks only twice, ever. The Log's card "Want a nudge tomorrow?" asks once the
day is logged (`notifAskKind`). In a browser the box is still there, not ticked.  Dropped from onboarding: the style picker (Settings ▸ Style & appearance), the
add-your-own habit/activity rows (Log checklist add row, Settings ▸ Customize). Gated by `needsOnboard()` (no data +
no `dp.onboarded`). Unpicked items are hidden via the same config flags.
**Tour (since v324 only from Settings ▸ Take the app tour, no longer by itself): 4 steps (was 8):** mood card → time tracker → Your patterns → Menu (mentions Settings for looks, reminders,
backups). "Skip tour" first; every exit lands on the Log; after it, "Your turn: tap how today feels" until today
has a mood. The card moves to the top when it would cover its target.

## Alarms & notifications (native shell only, all offline)
- **Reminders** (`dp.reminders`) — daily; mode `alarm` (full-screen) or `notify`.
- **Events** (`dp.events`) — one-time dated, optional alarm.
- **Web (no native shell):** `checkReminders` fires `fireAlarm`. Since v253 a reminder due while
  another is ringing waits in `_alarmQueue` and rings 600 ms after the first is dismissed.
  Before that it was marked notified and dropped. The same label is never queued twice.
- **Full-screen alarm** — `FullScreenAlarmPlugin` → `AlarmActivity` over lock screen (siren/vibrate/Dismiss/Snooze).
- **Running-timer notification** (id 770) — shows active activity + Pause/Stop/Resume (`refreshTimerNotif`).
- **Log notifications — `nudgePlan()`** (since v261; `scheduleInactivityReminder` runs it on every save, open and
  Settings switch; never asks for permission). At most one log notification per day, all tapping through to the Log
  (`extra.go`, `setupNudgeTap`):
  - the **"Log my day" reminder** (`isLogReminder`: label "Log my day", notify mode, i.e. the one onboarding creates)
    is scheduled here, ids 840-846, today + 6 days, skipping today once `loggedByHand` (auto-filled timeSummary /
    workouts don't count). Copy: first-log line → "N more logged days and Stats can show…" (insights unlock at 5) →
    5 rotating lines. In alarm mode it is an ordinary reminder again (scheduleNativeAlarms).
  - **come-back nudges** (ids 760-764, `dp.nudgeOff` = Settings ▸ Log screen widgets ▸ Come-back nudges): days
    1 (brand-new users) or 2, then 5, 10, 20, 30 after the last logged day; the 30-day one says it is the last.
    Days already covered by the reminder are skipped. Time = the reminder's time, else 20:00.
  - Copy rules (tests enforce): no loss framing, no "streak", never quotes an entry on the lock screen.
  - **Mood buttons** (v262): every log notification has action type `dp_log` = 🙂 Good (8) / 😐 Okay (5) / 😕 Low (3)
    (`NOTIF_MOODS`). Capacitor builds actions as activity intents, so a button opens the app; `onNudgeAction` →
    `applyNotifMood(extra.day, v)`: today, or yesterday when last night's reminder is answered after midnight,
    older → today; a mood already set is never overwritten. Registering `dp_log` leaves the timer's types alone
    (Capacitor's writeActionGroup stores per type id).
  - **Sunday recap** (v262): once past 5 logged days, Sunday's "Log my day" reads "This week: N days logged, best
    mood on <weekday>. Log today to round it off." (`weekRecapCopy`, from `nudgeInput().recent`, needs ≥2 days).
- **One-time notification ask** (v262, `notifAskKind`/`notifAskHTML`, slot `#notif-ask-slot` under the Lift card on
  today's Log): after the first entry logged BY HAND today (saved entry, not the draft — loadDraft pre-fills tracked
  sleep). No "Log my day" reminder → "Want a nudge tomorrow?" + time → creates it (→ Android's prompt via
  scheduleNativeAlarms). Reminder set but permission off → "Your reminder can't ring" → requestPermissions, else
  opens Android's notification settings. Never during onboarding/tour, never on the web. One answer per install
  (`dp.notifAsk`, BACKUP_EXCLUDED). `_notifPerm` refreshed at start and on every return to the app.
- **Pomodoro** (id 750) and **Timebox** (ids 800-830) end/start alarms.
- PWA fallbacks (no native shell): in-app foreground alarm, `.ics` calendar export, ntfy push.

## Added 2026-08-26/27 (v164 → v190)

Motivation and review layer, from `DAYLOG-STRAVA-RESEARCH.md`. Full mapping and the rules
each is bound by: `strava-build.md`.

- **Trophy case** (Stats ▸ Awards) — 60 awards across 9 tiered families, derived on read,
  never revocable, earned dates replayed from history.
- **Your best ever** (Stats ▸ Overview) — top-3 lifetime ladder per benchmark plus
  best-this-year; rows open that day.
- **Share cards** — 5 canvas designs at 4:5 and 9:16, drawn on device. Delivery falls through
  a 4-rung ladder because Android WebView has no Web Share API; delivery shipped natively
  (build 113+, live on Play), so `deliverCard()`'s screenshot rung is now only the PWA fallback.
- **You vs you** — temporal self-comparison over week / month / year, 10 measures, per-metric
  direction, today excluded, honest degradation.
- **Habit cues** — an optional when/where plan per habit, shown on the chip while un-ticked.
- **Weekly streaks** — a week counts at 3 of 7 days; the running week can never break it.
- **Month in review** — a 5-card deck for any month ever logged, no expiry.
- **Custom goals** — 9 measures × 3 timeframes, free, with the remaining gap always visible
  and "Suggest" drawn from the user's own last three periods.
- **Post-activity save** — title, 1–10 perceived effort and a note on any time block over two
  minutes; the block is saved before you are asked.
- **Fresh start** — one landmark note on a Monday, the 1st, or New Year's Day.
- **Health Connect insights** — 4 sensor insights and 13 correlations, every split on the
  user's own median.

Supporting: `tools/deploy.sh` (proves the live URL serves the version), unit tests (count: see log.md), and
an eval suite that now measures every Stats sub-tab and all four overlays.


## Photos & voice notes (v251, 2026-11-01)

**Storage:** IndexedDB `daylog-media`, object store `media` (keyPath `id`, indexes `day` and `ctx`).
A record looks like this:
`{ id, kind:'photo'|'voice', mime, blob, thumb?, day, ctx:'log'|'note:<noteId>', ts, w?, h?, dur?, size, caption?, enc? }`.
`enc` is the encoder generation (`MEDIA_ENC`, 2 since v252). A photo without it was saved by v251.
At boot `mediaLoad()` reads every record into the in-memory map `_media`. IDB blobs are
disk-backed handles, so this is cheap. After that, rendering is synchronous.

- **Where it shows:**
  - The Log section `media` ("Photos & voice", after Reflection). `logSecCfg()` now inserts a
    newly added section after its predecessor in the defaults, not at the very bottom.
  - Notes: Photo / Gallery / Voice each create a new note. The note is created only after the
    media is written, so a cancelled camera leaves no empty note. Deleting a note deletes its
    media.
  - An existing note (v253): its camera button (`data-note-attach`, state `openAttachId`) shows
    Photo / Gallery / Voice with `data-mctx="note:<id>"`. Every note now renders its compact
    media slot (empty and hidden by `:empty` until something is added), so an addition or a
    recording bar appears in place through `refreshMediaSlots()`.
  - History row pills (📷 n 🎙 n), History ▸ Photos (by month), "On this day" (photo-only days
    count), and the `photos` share card.
- **Photos:**
  - `mediaPhotoBlobs()` decodes with `createImageBitmap(..., {imageOrientation:'from-image'})`
    and re-encodes on a canvas. Since v252 that is **WebP q0.70 with a 1280px long edge**, plus a
    320px WebP q0.6 thumbnail. `mediaEncode` checks the type that comes back, because Safari
    returns a PNG when asked for WebP, and anything that is not WebP is redone as JPEG.
  - Measured in Chrome on six real 12 MP photos: 181 KB on average with the thumbnail
    (113–282). v251's 1600px JPEG q0.82 averaged 407 KB for the same six; 1440px WebP q0.74
    averaged 223 KB. Lower quality at 1440 saved little. Re-encoding also strips EXIF, so no GPS
    data is kept.
  - **Shrink older photos** (Settings ▸ Storage, `mediaShrinkAll`): re-encodes each photo with
    `enc < MEDIA_ENC` and replaces it only when the result is at least 10% smaller. It always
    stamps `enc`, so a photo is never re-compressed twice. It stops at the first quota abort and
    re-reads IDB afterwards, so the blobs are disk-backed again. On the six test photos the v251
    copies went from 2.4 MB to 901 KB.
  - Sharing converts to JPEG at full size (`mediaShareBlob`), because some apps take a shared
    .webp as a sticker. The backup stores `enc`. On restore, `b64ImageMime` sniffs the
    thumbnail's type from its first bytes (`UklGR` = WebP, `/9j/` = JPEG).
  - Camera = `<input capture=environment>`; gallery = `multiple`.
- **Voice:**
  - MediaRecorder, preferring `audio/webm;codecs=opus` at 24 kbps **mono** since v252
    (`VOICE_BPS`, `channelCount: 1`, AGC on). Measured at 22 kbps, about 180 KB a minute. v251
    used 32 kbps.
  - An AnalyserNode drives a level meter. If the peak stayed below 0.02, the save toast says
    the clip sounds silent.
  - Notes under 0.7 s are dropped; recording stops at 10 minutes.
  - Leaving the screen or the app, or pressing Android back, **saves** the recording.
  - `dur` is stored because webm from MediaRecorder carries no duration.
- **Viewer** (`#media-view`):
  - Swipe left/right to page, swipe down to close.
  - Caption (debounced put), "Open day", Share (native `DaylogShare.shareImage`, else Web Share,
    else a download) and Delete.
  - "Open day" opens the **read-only day page** (History), not the Log editor. It is hidden
    when that day's page or Log is already showing. Closing the viewer, or any
    `refreshMediaSlots()`, redraws an open day page in place (`histDayRefresh`).
  - Android back closes it first. From History ▸ Photos it pages through the whole gallery
    (`data-mset`).
- **Writes:** `mediaWrite()` resolves on transaction **complete**, not on the request. A quota
  abort lands after the request has "succeeded" (gotchas).
- **Backup and wipe:**
  - The backup carries `_media` as base64.
  - Restore validates each item with `mediaItemValid()`, adds only missing ids, never
    overwrites, and stops at the first quota failure. Its result is reported separately.
  - Delete-everything closes the handle and calls `deleteDatabase` before reloading.
- **Native:** no change was needed in build 118.
  - CAMERA is not declared, so Capacitor's file chooser takes the image-capture intent path.
  - RECORD_AUDIO and MODIFY_AUDIO_SETTINGS were already declared, so getUserMedia gets a
    runtime prompt.
  - The camera needs the line `<external-files-path name="camera" path="Pictures/" />` in `file_paths.xml`: that is where Capacitor puts the capture file. Without it Android silently opens the photo picker (build 137; see gotchas.md, "Android build").
- **Open items:** roadmap.md ▸ Photos & voice.


## Recordings (built 2026-11-22; live since web v267)

Kishore, 2026-11-21: "I need to journal a lot but can't type it." Long voice entries: record, pause, leave the app,
come back, stop; share one as an audio file (he gives it to Claude to transcribe) and paste the text back.
Contract with the Android side: `RECORDER-SPEC.md`. Code: app.js `SCREEN: RECORDINGS` block.

- **Text by itself (v328, off by default):** "Write down what I say" on this screen, see [speech-to-text.md](speech-to-text.md).
- **Where:** ☰ Menu ▸ Your tabs ▸ Recordings (always there, like Lift; not a navcfg tab) and **Talk** under
  the journal on the Log (v331), which records there; the list button beside it opens this screen. From a past day's Log, a new recording is saved on that day (`_recFor`).
- **Engines:** `recNative()` = `Capacitor.Plugins.LongRecorder` (build 123+): records with the screen off; at start-up
  and on every return `recNativeAttach()` calls `status()` (reattach, `recovered`) and `list()` (finish records
  stopped while closed, adopt files with no record, refresh uris: `.aac` while recording → `.m4a` after). Without it:
  MediaRecorder, `REC_SLICE_MS` 4 s slices written to IndexedDB as they arrive (chained writes), wake lock,
  "keep Daylog open"; `recRecover()` at start glues a killed recording's slices back (`cut: true`, "saved after
  Daylog closed"). Pausing flushes a slice (`requestData`). One microphone: voice notes refuse to start meanwhile.
- **Limits:** `REC_MAX_MS` 3 h (saves itself), warning at 2 h 50 m; under 0.7 s is dropped (`VOICE_MIN_MS`).
- **Storage:** IndexedDB `daylog-rec`: `recs` {id, src web|native, state live|done, ts, day, title?, mime, blob (web) or
  uri (native), dur, size, transcript?, trBlock?, trDay?, del?, cut?} and `chunks` {k, rid, seq, blob, ms}.
  Never in a backup (not in `_media`, no dp.* key), never synced. A delete hides at once with Undo; the `del` flag
  is saved so a kill inside the 6.5 s window still finishes it at the next start; a native file is removed first.
- **List:** by day, newest first; title (default "Recording · 9:40 pm", `recTitle`), length, size. Tap a row: scrub
  bar, ±15 s, Rename, Day (date input, not after today), Share, Add/Edit transcript, Delete. A webm from
  MediaRecorder has no duration; the player seeks to 1e101 once so Chrome finds it.
- **Share:** native → `LongRecorder.share({id,title})`; web blob → Web Share with files, else a download in a
  browser; the Play app ≤122 cannot share one (its share plugin is image/text only) and says so.
- **Add transcript:** `recTranscriptToDay` → `saveDraftNow` (flushAutosave first; loadDraft if the Log shows that
  day). The paragraph is "🎙️ <title>\n<text>"; saving again replaces it if unchanged by hand, emptying removes it.
- **Widget/shortcut:** `{action:'record', at}` → `widgetRecordRoute`: opens Recordings; starts one recording if a tap
  is ≤2 min old (`REC_STALE_TAP_MS`) and none is running. Mood taps are unaffected.
- **Tests:** unit.js (formatting, names, day moves, grouping, cap, queue routing, recovery plan, journal merge,
  storage/backup exclusion, screen/menu/Log) and unit-async.js (web engine with a fake MediaRecorder, crash
  recovery, Undo, native engine/reattach/notification events with a fake plugin, widget drain, wipe).
- **Edge rules (review, 2026-11-22):** a native record whose file is not in `list()` is marked "The file is not on
  this phone" (Android backup excludes the files), not dropped; a web recording holds a Web Lock so a second tab
  does not recover it; voice typing and voice notes are refused while a recording runs; the native side also stops at
  3 h (`cap`) and on low storage (`storage`).
- **Open:** run in the Play app with build 123; History's day page could list that day's recordings.

## New version switch — Settings ▸ Labs (built 2026-12-08, testing, NOT merged or deployed)

Kishore, 2026-12-08: "build a 'new version' switch … run the current version to see how it is for real humans,
then build the new version and compare… the switch is only in Settings until we finish testing". Retention by
value: no guilt, urgency, loss framing, random rewards or new notifications. Code: app.js `NEW VERSION` block
(after the first-insight / day-5 question block) plus one-line `labsNew()` hooks marked `// NEW VERSION`; CSS
block "New version" at the end of styles.css. Evidence and numbers: `~/Documents/p/daylog/docs/retention/baseline.md`,
`~/Documents/p/daylog/docs/retention/compare.md`.

- **Switch:** Settings home ▸ **Labs** ▸ "Try the new version (testing)" (`#set-labs`, a row with a switch).
  `dp.labsNew = '1'`, this phone only: not in the Sheet sync, in `BACKUP_EXCLUDED` with its state keys
  (`nvFirst`, `nvWeek`, `nvRemAuto`, `nvRang`), so a restore never turns it on elsewhere. Off = the current app
  exactly; nothing is stored differently, so switching either way loses nothing. `labsSet(on)` re-plans
  "Log my day" at once.
- **1. Logged, not a percentage** (`nvRingHTML`, `nvLogged`, `nvLoggedWhat`): the hero ring closes with a tick as
  soon as anything is logged by hand ("Today is logged" + "mood · 2 habits · a line"); empty ring + "one tap
  below" before. `nvLogged` = `entryHasContent` minus ENTRY_AUTO and minus sleep / deep work that loadDraft
  pre-filled from the Time tracker. Toast "Today is logged ✓" once when it turns true (`_ringWasFull` set at
  render). Hero tiles lose the "required" star.
- **2. This week as dots** (`nvWeekHTML`, hero foot, only while the ring section is shown): 7 days from the
  week's first day, a logged day filled with `moodColor(mood)` (no mood: neutral), today outlined, future faint,
  a day off just empty (never red). A logged past dot is a button → `dayOpen(d)`.
- **3. Your first week** (`nvFirstWeekShows`, `nvFirstWeek`, `nvFirstCardHTML`, kind `first`): days 2–7 after
  `firstSeen`, with ≥1 day logged by hand. "Your first week · day N of 7", days so far with mood faces, the first
  pattern (`firstInsight`, kind best) once there is one, and one honest "next" line (3 days → first pattern;
  then "over the next weeks" for Stats links; then the week card). ✕ = `dp.nvFirst` + `dp.insightSeen`. It
  replaces the old first-pattern card in the new version.
- **4. Your week in one card** (`nvWeekSummary` pure, `nvWeekDue`, `nvWeekCardHTML`, kind `week`): first three
  days of a week, after a week with ≥3 days logged by hand (samples never count). One row of up to four small
  figures: days /7, average mood (▲▼ vs the week before when it had ≥3 moods and |Δ| ≥ 0.3), best day (top mood,
  latest of ties, only when moods differ), most-kept habit (≥2 days) or average sleep; then the strongest
  pattern from `computePatterns()` (w ≥ 4) with its caveat, as the link to Stats ▸ Overview ("See your patterns"
  when there is none). Dismiss/open = `dp.nvWeek = '<weekStart>|<day>'`. On the week's first day it replaces
  the "New week" landmark card.
- **Top-slot order in the new version** (`nvCardKind`): landmark (except a week landmark when the week card is
  due) → notification ask → film → year → welcome back → week card → first-week card → day-5 question →
  morning intention. After a ✕ nothing else takes the slot that day.
- **5. "Log my day" at your usual time** (`nvUsualTime` pure, `nvRemTime`, `nvNoteRang`, `nvRemNoteHTML`): the
  75th percentile of the minute each of the last 21 days was first logged ON that day (`nvFirstStamp`: earliest
  `fieldAt` (not ENTRY_AUTO) / `habitsAt` / `hnotesAt`), leaving out logs in the 30 minutes after that day's
  reminder was due (`dp.nvRang` {day: minute}, written from the plan in scheduleInactivityReminder, 30 days
  kept), needs 5 such days, rounded up to a quarter hour, 07:00–23:30. So it rings only on a day later than
  usual and cannot creep later. `nudgeInput().logTime` uses it; nudgePlan's one-a-day rule is untouched.
  Settings ▸ Reminders shows "At my usual time" with a switch (`dp.nvRemAuto = '0'` = off). Early reminders no
  longer promise a sleep insight to someone who never logs sleep (`o.noSleep`).
- **Honest patterns** (computePatterns, new version only): the blind spot counts only days since the first log
  (before: every new user on day 7 read "You missed logging 4 of the last 4 Mondays"); the mood trend needs 10
  days with a mood AND a slope of at least two standard errors (`nvSlopeSE`, `nvBeatsNoise`); a same-day habit
  link needs its gap to be two standard errors (`se` on each `lifts` item); the span is in the words ("Over your
  last 12 days with a mood"); no "protect / keep the streak". The empty card says "N days logged, and nothing
  stands out from the everyday ups and downs yet…" after a week (`nvPatternsEmpty`). **Recommended for
  everyone**: these are bugs, not a design choice.
- **Round 2 (after measuring round 1):** the 3- and 5-day milestones are a toast, not the full-screen
  "Momentum! Keep the chain alive." (`nvQuietMilestone`; 7+ still celebrate); the week card went compact (it
  pushed the check-in to 1055 px); Sleep / Deep work with no value in the last 14 days are slim "+ Sleep" /
  "+ Deep work" chips (`nvHeroSplit`, `nvTileUsed`, `nvChipHTML`, `_nvHero` is a `var` so nvRingHTML can read
  it), which open the same editor and turn back into tiles once used.
- **Round 3: the story look, for the whole app (2026-12-08, worktree branch, NOT merged or deployed).** Kishore:
  "there is no change in UI/UX to attract people". Notes, pictures and the honest critique:
  `~/Documents/p/daylog/docs/redesign/` (`notes.md`, `overview.png`, `compare-*.png`; private, not in the repo).
  - **Its own look:** with the switch on, `applyTheme()` puts class `nv` on `<html>` and uses Midnight as the
    base whatever style is chosen (the chosen style is kept and returns when the switch is off; Settings ▸
    Style says so in an `nv-style-note` card; light/dark and accent still work). All CSS is in the block "New
    version: the story look (round 3)" at the END of styles.css, every rule prefixed `:root.nv[data-style]`
    (light: `…[data-mode="light"]`) so it beats the Midnight rules. Bricolage Grotesque = display
    (`--nv-display`), Fraunces = your own words (`--nv-serif`), DM Sans = UI; all from `fonts/self/`.
  - **Today's colour** `--nv-day` (`nvDayColor`, `nvDaySync`, `nvHourColor`): today's `moodColor`, or before a
    mood the time of day. Set on `<html>` (whole-app glow, dock ring) and per hero / day-page card.
    `@property --nv-day { syntax:'<color>' }` so it fades. `nvBarColor(mode)` = the status bar colour.
  - **One-tap check-in** (`NV_FACES`, `nvFaceOf`, `nvFacesHTML`, `nvQText`): 5 faces in the hero (1/3/5/7/9).
    A tap sets `draft.mood` (a finer value on the same face is kept), ripple (`nvRipple`), pop, `autosaveDraft()`,
    `buzzPattern([12,60,22])` the first time that day else `buzz(8)`. `nvHeroSync()` updates the hero in place
    after any edit (colour, faces, question, logged state, week card); `nvSavedPulse()` flashes a "Saved" pill
    from `saveDraftNow`. Check-in moved from 785 px (under the dock) to 168 px.
  - **Story strip** (`nvStoryHTML`, only on today with the ring section shown, `nvStoryOn`): 3 scroll-snap cards
    and a pager (`nvStoryWire`): Yesterday (`nvStoryYesterday`: face, "Felt okay", first line in serif, fact
    chips; empty = "A blank page…" + "Add yesterday"), From your days (`nvStoryInsight`: a top pattern
    (w ≥ 4), `nvPatternPick(n, day)` = same pick all day), This week (`nvStoryWeek`: n of so-far days, dots,
    mood vs last week when |Δ| ≥ 0.3). Card taps: `data-nv-go` = `stats` / `day:<d>` / `edit:y`. With the
    story on, the hero foot shows only a 2+ day streak (the dots moved into the week card).
  - **Everywhere else:** ink pill buttons, chip second buttons, ink segmented controls, 24 px corners, dark
    floating dock with a white active pill, ink spring toasts, 32 px sheets, coloured icon tiles (Settings,
    menu), day page card in the day's colour, Time dashed idle card, Trips ink kind pills. Reduced motion
    turns off ripple, pop, tick drawing and the fade.
  - **Contrast:** worst faint text 5.1:1 (light) and 5.0:1 (dark) over all 11 day colours, computed in oklab;
    see gotchas "Story look: colour cards and AA".
- **Tests:** tests/unit.js "nv:" (93 checks + 17 for round 3). `DAYLOG_LABS=1 node tools/run-unit-tests.mjs` runs the WHOLE suite
  with the switch on (the harness sets `dp.labsNew` before app.js loads and again after the backup test's
  `localStorage.clear()`; zone lines say "[new version on]"). Three older tests of the current version's own
  behaviour pin the switch off; three hero tests accept a "+" chip where a tile was.
- **Persona driver** (headless Chrome, shifted clock, fake Play shell that records scheduled notifications):
  `~/Documents/p/daylog/docs/retention/driver/` (`persona.mjs`, `summarize.mjs`, `styles-shot.mjs`, results JSON;
  not in the repo). Move it into `tools/` (and the README) if it should run in CI.

## Google Drive sync — Settings ▸ Your data ▸ Google Drive (built 2026-12-26; for everyone since v321; the Play app needs build 134)
`drive.js`, stores `dp.drive`, `dp.driveTok`, `dp.driveClient`, `dp.labsDrive`, `dp.driveWas`, for the Sheet link `dp.sheetHas`, `dp.linkWas` (none in a backup file, none synced). One tap makes a Daylog folder in the
person's own Drive with a Sheet to read and one sync file per device. It replaces the Sheet script on a device that connects (one sync at a time).
Photos, videos, voice notes and recordings go there too (`drive-media.js`), and show on the other devices: photos and voice notes by themselves, videos and
recordings after a tap. Deleting one in Daylog deletes it on all connected devices, and the question says so.
The Play app needs native build 134 for it: older builds have no `DriveAuth` plugin and show nothing.
Everything else (rules, limits, tests, what is still missing) is in [drive-sync-plan.md](drive-sync-plan.md).

## Desk — the computer and big-tablet layout (built 2026-12-26 for v307)
Computers have their own small programs since v323 (29 December 2026: "if they click download, it needs to download it"), see devices-plan.md. The browser-installed web app stays as the second choice, and for Linux. The rule for every app, now and later, is in
architecture.md ▸ "Every app is a shell". The WINDOW picks the shape, live:

| Window | Shape |
|---|---|
| under 760 px wide, or under 480 px tall | the phone layout, untouched |
| 760 px and up | icon rail on the left (84 px), cards in 1–2 columns |
| 1180 px and up | full sidebar (248 px), 2 columns; Stats, Awards, Screen time get 3 from about 1620 px |

- **Files:** `desk.js` (`window.Desk`), `desk.css` (loaded with `media="(min-width: 760px) and (min-height: 480px)"`). Hooks in app.js: `renderNav()`
  → `Desk.nav()`, `handleBack()` → `Desk.close()`, Settings ▸ This device → `Desk.installRow()`. Works in all 8 styles, Story and Dial.
- **Columns:** `place()` works like bricks: next card to the shortest column, full-width items keep the reading order. A card keeps its column
  while the screen stays open. `COLS` lists the screens that may use columns; writing, lists and settings pages stay one 760 px column.
  Items that must span everything go in `FULL`. Cards are only given `grid-row` / `grid-column`; the DOM is never reordered.
- **Install:** `beforeinstallprompt` is kept; "Install app" in the sidebar and in Settings uses it, or shows the steps for that browser
  (`kindOf`). The manifest has jump-list shortcuts and wide screenshots.
  The product page (`landing.html#computer`) has its own Install on Windows / Mac buttons with the same steps; `check-release` keeps the two in step.
- **Keyboard:** 1–9 tabs, / search, ? the list, Esc closes the top pop-up (one press, one thing).
- **Wording:** on a computer the app's small print says "this computer" (`reword`, display only, never in user text).
- **Traps:** watch only the cards with ResizeObserver, not their box (else "ResizeObserver loop" errors, which the crash pop-up showed);
  Stats cards must not be `content-visibility: auto` in columns (their placeholder height moves the bricks).

## Dial — test design no. 2, Settings ▸ Labs (LIVE in v306, 2026-12-26, off by default)

Kishore: "rebuild the UI and UX from scratch … not straight to the app, it is for testing … we already have one testing
UI, like that we need another … a lot of animations". `dp.labsNew`: no key = current app, `'1'` = story look
(`labsNew()`), `'2'` = Dial (`dialOn()`). Never both. Rows `#set-labs` and `#set-labs2`.

- **Idea:** a day is a 24-hour dial, noon up and midnight down, so a sun (a moon at night) travels the ring with the clock.
  The ring fills with Time blocks and sleep, each habit is a bead, the face in the middle is the mood (asleep until you
  set one). A past day is a coin; the shelf shows 7, "All days" (`Dial.wall`) shows every one by month.
- **Files:** `dial.js` (`window.Dial`), `dial.css` (all rules under `:root.dl`), `fonts/self/unbounded.woff2`. Loaded only when
  the switch is on: an inline script in the head of `index.html`, or `dialLoad()` when it is switched on. `bump.sh`
  updates their `?v=`; `sw.js` precaches them, so a tester works offline.
- **Hooks in app.js:** `renderToday` hands its section builders (`SEC`) to `Dial.today()`; `refreshTodayRing` → `Dial.sync()`;
  `refreshHabitChip` → `Dial.habit()`; `show()` → `Dial.enter()`; `renderNav` → `Dial.nav()`; `handleBack` → `Dial.back()`;
  `applyTheme` sets the class and the status-bar colour.
- **Same data, same handlers.** Input goes through `draft` + `autosaveDraft()`. Each Log section opens in a sheet inside
  `#s-today`. Switching back loses nothing. Hidden sections stay hidden, in the person's own order.
- **Trap:** section HTML is a string made at render time. `Dial.open()` calls `freshCtx()` first, or a reopened Write sheet
  would show the old text and overwrite the new. Unit test: "a sheet opened again holds the text just written".
- **Reward rules** (same as the story look): each tap leaves something visible, the day can be closed (`dp.dlClosed`, this
  phone only). No guilt (an empty day is an empty slot, never red), no urgency, no random rewards, no new notifications.
- Motion is transform, opacity, stroke-dashoffset and clip-path; "reduce motion" shows everything at once.

## My day — the page a computer opens on (`deskday.js`, v314, 2026-12-27)

Kishore: "in web we cannot use the same UI as mobile, so make sure you design a UI for desktops". Only from 1180 px (the full sidebar); phones and narrow windows keep the Log.
- **The day as one line**, midnight to midnight: what you did (time tracker; typed bed and wake times when no sleep is tracked), trips, one lane per device (bars per hour, coloured by app
  category, one height scale for all devices), photos where they were taken, a line for now. Pointing at an hour says what it held.
- **Under it:** Write (the journal) · How it went (mood, energy, checklist, tasks; add a task) · Where the time went (tracked time, apps of all devices).
- ← → change the day, T is today, 14 days on top coloured by mood. First in the sidebar, without a number, so 1–9 stay as they were.
- It opens by itself on a computer unless an opening tab was chosen in Settings (`DB.settings().defaultTab`).
- **Writes nothing new:** `edit()` goes through `flushAutosave` + `saveDraftNow`, as the Log does. The journal saves 0.7 s after the last key, on leaving the field, the day, the page or the window.
- Tests: 7 unit checks "day: …", `tests/day-flow.mjs` (22 checks in a real browser with three devices).

## Recurring thoughts — Stats ▸ Lens (LIVE in v306, 2026-12-26)

Words and phrases (1–4 words) that come back in the journal, with their days and the mood on them. No #tags, no AI:
`rtFind(ents, today)` counts, `rtHTML` draws the card, a tap opens the Threads page for that phrase (`tagThread` accepts a phrase).

- Shown at `RT_DAYS` = 3 days or more, once 8 days have text. Looks at 30 days, then 90. The mood line needs 5 days on each side.
- Links, #tags, "Heading:" lines, imported "Activities:" and "From my old sheets:" text do not count.
- **Crisis words (`RT_HARD`) are never shown as a statistic.** The card offers the Lift page instead.
- Known limit: a phrase made only of grammar words ("what she said") is not found.
- What could come next: recurring-thoughts-plan.md.

### Around it, Fits / Not me, What helped (LIVE in v315, 2026-12-27)

- **Data:** `dp.thoughts`, one flat list: `f:<key>` = Fits (1) / Not me (−1), `h:<id>` = an answer to "What helped, or what is one small next step?" with its day. In LIST_SYNC and BACKUP_KEYS.
  Each answer is its own item, so answers from two phones both stay. `rtList` keeps items of a kind it does not know.
- **Not me** leaves the thought out of the card (`rtFind(ents, today, marks)`); it still takes the place of a phrase on mostly the same days, or its other half would pop up. Undo, and a "marked Not me" list with Bring back. **Fits** pins it to the top.
- **What helped:** on the thought's page. When the thought is in the journal on a later day, `rtBack` shows the newest answer under the journal box (Log and My day), only after you leave the box.
- **What was around it** (`thAround`, thought and #tag pages): amounts (energy, steps, screen, unlocks, last use, time, money, deep-log numbers …), the 8 biggest apps, habits, weekday, people and places from memories, other #tags.
  Compared with days within 14 days of one, at least 5 on each side. For a thought only days with writing count.
  Up to 60 things are looked at, so each gets a chance value and only those that pass Benjamini–Hochberg at 10% **and** differ enough are shown (up to 5). The rest is named as "No clear difference". Random days: at most 12 finds in 60 tries (unit test).
- **Crisis words** within 30 days on a day of that thought: no question, no answer shown; the Lift button instead. The page never asks "why".

### Understand meaning (Labs, off by default; live since v316, 28 December 2026)

Since v337: Settings ▸ AI on this phone ▸ "Understands what you write" (before: Labs). Code: `mind.js` (all of it), `words-worker.js`, `words.js` (the engine).
A small language model on the phone turns each sentence into 384 numbers; close numbers mean close meaning. Model choice and
training: [small-ai-training.md](small-ai-training.md). How a model reaches phones: [small-ai-models.md](small-ai-models.md).

| Where | What it adds |
|---|---|
| Search | a card "Close in meaning" under the normal results, across languages |
| Stats ▸ Lens ▸ Recurring thoughts | "Said in different words": a thought on 3 or more days, with Fits / Not me |
| Stats ▸ Lens | "What you write about": areas of life on 3 or more of the last 30 days, with the mood on those days |
| Under the journal, when you leave the box | one quiet line, only when something is found: three feeling words in the language you wrote in, one of your own #tags, "Make it a task", "Ask me in a week if it happened", and on a day marked 4 or lower a good day of yours close to it. "Not today" silences it |
| Log, a week later | "On … you wrote … Did it happen?" Yes, Partly, No, Too early. From 5 answers on, Lens shows the count |
| What helped (v315) | also found when the words are different |

- It offers, the person decides. Nothing is written into an entry without a tap. Sentences with crisis words (`rtHard`) are never read or searched.
- Kept: `dp.mind` (state, this phone only), IndexedDB `daylog-mind` (numbers), cache `daylog-model-1` (the file). None of it in a backup or a sync. Switching off deletes all three.
- The person's answers are words in `dp.thoughts`: `m:…` (Fits / Not me on a meaning group), `w:…` (Did it happen).
- Test: `MODEL=<file> node tests/mind-flow.mjs`. The model file is not in this repo, so CI skips it.

## iPhone — the web app on the Home Screen (built 2026-12-28 for v316)

There is no App Store app (99 USD a year and a review; not decided). What an iPhone gets is this website as an icon.

**No website can add itself.** Apple gives no iPhone browser a way to do it, not even after a "yes", and the menu cannot be opened
from a page. So Daylog shows the exact taps for the phone in hand, with a picture of each button and an arrow to the real one.
- **The arrow** (`point` in addhome.js) names the first button and the rest of the way in one bubble, because Safari's menu then covers the page.
  On iphone.html it comes once by itself; it goes as soon as the page is scrolled, because Safari then hides the button. Its places come
  from the simulator (iOS 26: three dots at 85.6% of the width; iOS 18: Share in the middle).
- `addhome.js`: which phone and browser this is (`info`), which guide fits (`planId`), the steps, the arrow, and the way out of
  another app's browser (Instagram, WhatsApp and so on cannot add icons). Used by `iphone.html` (public page, QR code on a computer)
  and by the app. `site/get.js` turns every "Get it on Google Play" button marked `data-get` into "Get it on your iPhone".
- Taps: iOS 26: three dots ▸ Share ▸ View More ▸ Add to Home Screen ▸ Open as Web App on ▸ Add. iOS 18: Share at the bottom ▸ scroll ▸
  Add to Home Screen ▸ Add. iOS 27: the page button left of the address. Checked in Apple's simulator, not on a real iPhone.
- **Safari and the icon keep separate data** (localStorage, IndexedDB, cookies and cache; seen in the simulator). So the app asks for the
  Home Screen before the first entry, a tab with entries shows how to carry them over (backup, then restore in the icon), and the icon
  says once that it holds the diary. Removing the icon deletes the diary; a second icon is a second, empty diary. Safari may delete a
  tab's data after 7 days without a visit; the icon is not affected.

| Works in the icon | Does not work |
|---|---|
| all logging, Stats, patterns, tasks, plans, trackers, lock | own reminders and alarms (iPhone gives web apps no timer). Instead **Add to my calendar** (first setup and Settings ▸ Reminders): a downloaded `.ics` opens Apple's "Add To Calendar" sheet with the time, "Repeats daily" and the alert filled in (seen in the simulator, also from inside the icon app). Or a sentence for Siri |
| photos, voice notes, recordings (kept in the app), backup by the share sheet | app time, screen time, Health data, widget: Apple gives none of it to a web app |
| offline, badge on the icon | GPS trips with the screen off, vibration |
| Understand meaning (the small AI) | live voice typing is not dependable, so its button is hidden (`html.apple [data-mic]`) |

- **Opening picture:** without one, iOS shows plain white until the page has painted. `startPicture()` in addhome.js draws one in the size of
  this screen (logo on the app's dark colour) and offers it as `apple-touch-startup-image`. iOS takes it at the moment of "Add", so an icon
  added before v316 keeps the white. Seen working in the simulator (iOS 18): dark logo at once, the app after it. Between the two a short white
  can still show; that is Apple's open bug 311569.
- iPhone recorders start only directly inside a tap (WebKit bug 325916): after the permission question the app asks for one more tap
  (`recTap`, `voiceBegin`, `recWebBegin`).
- Google Drive sign-in uses a pop-up window. In the icon it will probably fail; not tested on a phone.
- Texts that promise something an iPhone cannot do are switched by `APPLE` in app.js. Write new promises the same way.
- Tests: `tests/iphone-flow.mjs`. The real taps: Apple's simulator on GitHub (temporary branch, see gotchas.md ▸ iPhone).

## Trips — GPS walks, runs and rides (web side LIVE in v287, 2026-12-08; the Play app needs native build 125; share picture built 2026-12-08, NOT deployed)

Kishore, 2026-12-08: "record trips with phone GPS", "route shape only" (no map tiles, nothing leaves the phone).
Code: app.js `TRIPS` block (between Recordings-era code and CUSTOM GOALS); native `TripPlugin.java` + `TripService.java`.

- **Where:** ☰ Menu ▸ Trips (drawer row like Recordings/Letters, not a navcfg tab: the fresh-menu test caps tabs at 9);
  a **Trips** section on History's day page; a Trips card in Stats ▸ Health (this range's trips, distance and moving time).
- **Kinds:** Walk 🚶 / Run 🏃 / Cycle 🚴 / Scooter 🛵 / Drive 🚗. Each has a speed cap (12/12/30/45/75 m/s) used to drop
  impossible jumps; walk and run show pace (min/km).
- **Engines (`tripMode()`):** `native` = `Capacitor.Plugins.DaylogTrip` (build 125+): records with the screen off, in a
  foreground service with a notification (time, distance, Stop); stops itself after 12 h. `web` = watchPosition in a
  browser, labelled "Keeps recording only while this page is open", wake lock on, accepted fixes saved to
  `dp.tripLive` every 5 s so a closed tab is saved at the next start (heartbeat older than 15 s). `update` = Play build
  ≤124 (native shell, no plugin): the screen says "Trips need the next Daylog update", no Start button, and the
  drawer row is hidden unless trips already exist. `none` = no geolocation.
- **Live view:** elapsed time, distance, speed now (the receiver's own speed, else the last step; 0 after 8 s without a fix), average speed, GPS state, and the route drawn as it grows.
  Native fixes are pulled every 2 s while the screen is open (`points({id, from, limit:1000})`).
- **Stop → saved to the day it started.** Under 10 m or no usable fix → nothing saved ("Nothing to save: the trip had
  no GPS route yet"). A trip ended while Daylog was closed (notification Stop, 12 h cap, process killed) is in
  `status().pending` and saved at the next start or return; the native file is deleted (`discard`) only after the
  trip is in `dp.trips`, so a full phone or a kill in between loses nothing.
- **Detail page:** canvas route on a plain background (north up, green start, red end (on a loop the start becomes a ring around the end), round scale bar), stat tiles
  (distance, duration, moving time, average and top speed, pace for walk/run or time stopped for rides and drives, climb/descent), an SVG height chart when
  the fixes had altitude, "Open the day", "Delete trip" (Undo toast).
- **Maths (pure, tested):** haversine; fixes worse than ±30 m dropped; a step must beat `max(3, min(20, 0.8 × mean
  accuracy))` m (3 m when the receiver says ≥1 m/s, doubled when it says <0.3 m/s), so standing still adds nothing;
  a jump faster than the kind's cap is dropped unless it is the 6th in a row (a real relocation); moving time = steps
  at ≥0.5 m/s; max speed over windows of ≥10 s; climb and descent counted top to bottom once a swing is 5 m tall (smaller GPS height wobble adds nothing; a hill is not cut short at its top); Douglas–Peucker ranked down to ≤800 points.
- **Storage:** `dp.trips` = [{id, kind, start, end, day, dist, moving, maxSpd, gain, loss, alt, n, pts, src}], newest
  first; `pts` is a polyline-style string of lat/lon ×1e5, seconds since start and metres of height (~4–8 KB for 800
  points). The raw track is not kept, so stats are computed once at save. In BACKUP_KEYS; `dp.tripLive` in
  BACKUP_EXCLUDED. **Not synced to the Sheet** (pushState does not send it). Delete everything also stops a native
  trip and discards its files (`tripWipe`).
- **Permissions (native):** fine + coarse location (while in use only, no background location); approximate-only is
  refused with "needs precise location" and a button to Android settings; location off → "Turn on location" button.
- **Share as a picture (2026-12-08, Kishore: "the route can be made into an image people can post as a WhatsApp
  status / Instagram story, with a Daylog watermark"):** a **Share** pill in the trip page's header opens a sheet
  (`#tripshare`, reuses `.sharesheet`'s dark scrim, chips, spinner, so it looks the same in every style and mode):
  live preview, looks **Dark** / **Light** (1080×1920 stories) / **Sticker** (see-through 1080×1350 PNG, route + numbers +
  small mark, for laying over a photo; shown on a checkerboard), and **Hide start and end**, ON every time the sheet
  opens. Picture: kind emoji + `tripTitle` + date and start time, the route (north up, shape kept, smoothed, coloured
  along its length in the icon's sunset colours, glow on Dark/Light, dark edge on Sticker; start/end dots only when
  the ends show), the distance big, then moving time · pace (walk/run) or avg speed · climb if > 0 (whole trip, km;
  the app has no miles setting), and the mark: `icons/icon-192.png` + "Daylog" + "Tracked with Daylog · private
  life log". Stories keep the top 200 px and bottom 160 px free (story name bar, reply field). Fonts: waits for
  `document.fonts` (Sora 800, DM Sans 500–700, Twemoji). Nothing new is stored; the look picked is remembered until
  the app closes (`_tshLook`).
  - **Hiding (`tripTrim`, picture only, the saved trip is never touched):** the line starts where the route first gets
    m metres from where it began (as the crow flies) and ends where it was last m2 metres from where it ended, cut
    exactly there (bisection). m, m2 = 150 + 0–100 m from a hash of the trip id (`tripHideM`): fixed per trip, so the
    picture is stable, but not a known number to count back from. If that keeps under 40% of the route (laps of a park
    by home, a short out-and-back) it cuts along the way instead: m (≤30% of the length) at each end.
  - **Out:** Share → native `DaylogShare.shareFile` (image/png) → else `deliverCard` (shareImage, Web Share with
    files, a download, the "screenshot it" hint). **Save image** = a download, shown only in a browser (the Play
    WebView cannot download); in the Play app the only button is Share (Android's share sheet). Share appears in a
    browser only when `canShare({files:[png]})` says yes. File name `daylog-trip-<day>[-sticker].png`.
  - Code: app.js TRIPS block ▸ "share a trip as a picture" (`tripXY`, `tripFit`, `tripTrim`, `tripHideM`, `tripMix`,
    `tripClock`, `tripShareStats`, `tripShareLayout` are pure and tested; `tripSharePaint` draws). Back closes the
    sheet first (`tripBack`). Seed data (`tools/seed-store-data.js`) now has three made-up trips for screenshots.
  - Not verified: Android's share sheet itself (headless Chrome only: PNGs, the sheet at 360×800, fake shareFile).
- **Tests:** unit.js (distance, filter, jitter, jumps, stats, simplify, encode/decode, record building, storage, backup
  round trip, not in sync, screens at 360 px, share picture: trim, fit, layout, stats, the sheet) and unit-async.js
  (native engine with a fake plugin: start, pulls, stop, pending after a kill, notification stop, permission paths,
  busy; web engine with a fake watchPosition, heartbeat recovery, denial; share: native shareFile, shareImage
  fallback, Web Share, cancel, Save image, the old-build hint).
- **Open:** deploy (Kishore's "deploy") + Play build 125 (FGS Location form first: store/play-fgs-location-125.md).
  Android Auto Backup copies WebView storage, so `dp.trips` is in Google's device backup like the rest of the journal
  (the native trip files are excluded).

## Time screen fills itself in (v327)
Sleep, trips, travel, workouts, computer and phone time as striped blocks in time left empty. `auto.js` (`window.Auto`), `autoEditHTML`, `autoCardHTML`, `autoHelloHTML` in app.js; stores `dp.autosrc`, `dp.autocfg`, `dp.autono`. Shown wherever `segsForDay()` is read; `ownSegsForDay()` is the person's own log. Rules: [auto-time.md](auto-time.md).

## Screen time by app (built 2026-12-08, NOT deployed; native build 126)

Kishore, 2026-12-08: "record exactly which apps people use, categorize them (social, productive, …), we need the exact
app AND its category; screen time must be far more analyzable and visual". Code: app.js `SCREEN TIME` block (right
after `end TRIPS`), styles.css "Screen time" block, native `ScreenTimeCore.java` + `HealthConnectPlugin.screenTimeApps`.

- **Where:** ☰ Menu ▸ **Screen time** (drawer row, peek "1h42m today"; hidden in a browser with no screen-time data);
  "Screen time by app" button on the Log's Health card (and its screen-time cell is a button); the same button
  under Stats ▸ Health ▸ Screen time; a day page's screen-time tile ("by app ›") opens that day, Back returns to it.
- **Page** (`s-screen`, `renderScreen`): Day / Week / Month + ‹ › (never past today). Hero = total (a day: against
  the 7-day average, "· so far today"; week/month: a-day average against the period before) + tiles unlocks · first
  use · last use · late night (23:00–04:00 of that date). Week/month averages leave today out while it is running
  ("Today joins these averages when it is over"). Cards: **By category** (stacked bar + rows with % and minutes, tap
  one to filter the apps), **Apps** (top 10 / Show all: letter or real icon, name, bar, minutes · opens, category
  chip), **When you use it** (24 bars, late hours violet, tap an hour for its minutes, "Busiest: …"), **trend**
  stacked by category (a day: that day and the 6 before; week/month: each day; tap a bar → that day),
  **What stands out** (insights). Footer: privacy line + Stop counting apps + Delete app data (undo toast).
- **App page** (tap an app): 30 days — a day when used, days used, opens a day, a visit avg, share of screen time,
  total; 30 bars with a dashed average line; most-used hours; "its maker files it under …" when Android has a category.
- **Categories (10):** Social, Messaging, Video & music, Games, Productive, Learning & news, Shopping & money, Health,
  Utilities, Other. Order: **your choice** (`dp.appcat`) → built-in list `ST_PKGS` (~200 packages, Indian apps
  included: PhonePe, Paytm, Swiggy, Zepto, Hotstar, JioCinema, Inshorts, PW…) → Android's `ApplicationInfo.category`
  (`ST_ANDROID`) → safe words in the package name (bank/upi/pay/wallet → shopping & money; game; browser; music/video)
  → Other. Tap a chip → 10-button picker → one tap re-files the app on every day; "Back to the default (…)" undoes it.
- **Insights** (`stInsights`, honesty floor like Patterns): week vs week by category (≥ 4 days with app data in each
  week, ≥ 15 min a day and ≥ 25 % change); most opened (≥ 10 opens in the last 7 days); social + video share; late
  nights (≥ 3 of the last 7); category ↔ mood only with **≥ 14 finished days** that have both (thirds ≥ 5, |Δ| ≥ 0.7,
  not low confidence, "not proof" line). Below 14 it says how many days it has. Today never counts for mood.
- **Consent:** the old Usage-access notice said "how long your phone was in use — nothing else", so reading WHICH apps
  needs a new yes: `dp.usageApps = '1'`. Build 126's notice names the apps and its Continue counts; anyone who
  accepted the old one sees a "See which apps you use · Count my apps" card on the page. Stop removes the flag; the
  data stays until Delete.
- **Without build 126:** older Play builds show "Apps and categories need the next Daylog update" + the daily totals
  already in `dp.health`; a browser says screen time comes from the Android app (the note goes to the end of the page
  when there is backed-up app data, so store screenshots look like the phone).
- **Fetching:** `stRefresh` after each health sync and when the page opens (90 s throttle unless forced): today + any
  of the last 7 days not yet read after the following 04:05 (Android keeps events about a week). Never awaited by
  anything; errors become a page note (Usage access missing → "Allow Usage access" button; retries on return).
  Icons: `appIcons` for the last 30 days' top apps, ≤ 64 kept, each < 40 KB.
- **Storage:** see architecture.md ▸ Screen time stores. In the backup file; **not** in the Sheet sync; icons excluded.
- **Seed:** tools/seed-store-data.js writes 45 made-up days (productive time follows mood so the mood insight reads
  "More productive, better mood"; only rest days reach 23:00, so no late-night line; today stops at the current hour).
- **Tests:** unit.js "Screen time by app" (68 checks: category order, hour codec, ingest caps, aggregation, ranges,
  peak hours, insight floors, backup yes / sync no, stores, the page in web/update/native, consent, picker, Back).
  Native: `app/src/test/.../ScreenTimeCoreTest.java` (13 JUnit tests, incl. 300 random days proving the day total is
  identical to the old screenTimeForDay algorithm and that apps and hours add up to it).
- **Proposed What's new line (add only once 126 is on Play):** "Screen time by app: see which apps you use, how long
  and when, sorted into categories you can change with one tap. It all stays on your phone."
- **Open:** on-device check (labels/icons visibility, KEYGUARD_HIDDEN counts per OEM, opens heuristic); Play Data
  safety: data handled only on the phone is not "collected" in Google's definition, so probably no change — Kishore
  to confirm before 126 goes to production (App activity ▸ App interactions / Installed apps would be the rows).

## Band data — more Health Connect types (built 2026-12-10, NOT deployed; the Play app needs native build 127)

For Kishore's screenless band (and any band, ring or watch that writes to Health Connect). Branch
`worktree-agent-ae86f0084f2940823`, not merged.

- **Switch:** Settings ▸ Auto-tracking ▸ "⌚ Band data" (`autoTrack.band`, default **off**). Turning it on is the
  only thing that asks Health Connect for the new types, so nobody gets a surprise permission sheet. The row then
  lists "Allowed" / "Not allowed", with "Ask again" (`#band-ask`) and "Open Health Connect" (`#band-hc`, the
  app's own Health Connect permission page). Toast after asking: "Band data: N of M allowed", or "Nothing
  allowed. To choose later: Open Health Connect". The list refreshes when you come back to the app.
- **Older Play build (≤ 126):** the row says "Needs the latest Daylog update from the Play Store" and stays off.
  If a restored backup has it on, it can still be turned off. In a browser: a note that the band is read by the
  Android app.
- **Types:** resting heart rate, HRV (RMSSD), blood oxygen, breathing rate, skin temperature (only where the
  phone's Health Connect supports it; not on Android 14), active calories, VO₂ max. **Sleep stages** (deep,
  light, REM, awake) come from the sleep permission already granted, so they show whenever Sleep is on.
- **Stored** per day in `dp.health` as `rhr, hrv, spo2, resp, skinT, akcal, vo2, slDeep, slLight, slRem,
  slAwake` (minutes). Impossible values are dropped (e.g. resting HR outside 25–150). Not in the Sheet sync;
  in backups. A type that is later refused leaves past days alone and stops filling new ones.
- **Log ▸ Health card:** one extra line only, the recovery line (below).
- **Recovery line** (Log card, Stats, day page): the day's resting heart rate and HRV against your own median of
  the 28 days before (needs 7 days with a reading; until then "Recovery: learning your usual · N more to go").
  Within one standard deviation (at least 2 bpm or 10 % of HRV) = "About your usual"; lower resting HR / higher
  HRV = "More recovered than usual"; the other way = "Less recovered than usual"; one each way = "Mixed
  signals". Shows the numbers ("Resting HR 55 bpm · usual 60"). No score, no colours that shout; a "How is
  this worked out?" fold explains it and says it is not medical advice.
- **Stats ▸ Health:** "Sleep stages" card (average bar + one column per night, up to 31 nights; deep #4f46e5,
  light #60a5fa, REM #c084fc, awake #f59e0b); "Band data" card with averages, ranges, line charts for resting
  HR and HRV (own scale, dashed median, gaps kept), VO₂ max marked as the band's estimate.
- **Day page:** a "Sleep & body" section (stage bar, recovery line, the other readings).
- **Patterns:** "Higher-HRV mornings: energy +X", resting HR vs mood, deep sleep vs energy, and the matching
  correlations, all behind the usual honesty floor: at least 6 days on each side of the split and a difference
  of at least 2 standard errors and 0.5 points.
- **Code:** app.js block after `healthFor()` (`BAND_TYPES`, `healthExtraFields`, `bandReadiness`,
  `bandStatsHTML`, `bandDayHTML`, `healthSplit`); `syncHealth` passes `band: !!at.band`; styles.css "build 127:
  band data". Native side: architecture.md ▸ Native shell. Privacy text updated (privacy.html, dated 10 Dec
  2026); Play Console Health-apps text for each new permission: `store/play-health-connect-127.md`.

## Sealed letters (v270, live since 2026-11-26)

Kishore picked it from the "be different" list (2026-11-26: "yes build sealed letters").
- **What:** write a letter to future you, seal it until a day you choose (presets: in a month, in 6 months, in a
  year, New Year; or any date after today). Optional photos / voice note via the normal media slot. Menu ▸ Letters
  (its own drawer row like Recordings, NOT a nav tab: a fresh install's menu is capped at 9 by a unit test).
- **Sealed means sealed:** before `openOn` nothing of the letter renders anywhere (list, Log, drawer, read view all
  fall back; unit-tested with a secret string). The Log shows a slim dashed countdown pill, then on the day a
  "A letter from you is ready" card; Open plays a ~1.9 s envelope animation (250 ms with reduced motion) and sets
  `openedAt`. Leaving during the animation leaves it unopened.
- **Store:** `dp.letters` = `[{ id, created, at, openOn, text, sealed, sealedAt?, openedAt }]`, written with
  `safeSet` (not `listSave`), in BACKUP_KEYS, NOT in the Sheet sync (a sheet cell could be read early).
  Drafts (`sealed:false`) save as you type (500 ms debounce, flush on leave/hide); an empty draft is dropped
  1.5 s after leaving (so an in-flight voice note lands first). Delete is two-step ("Delete it without reading it?").
- **Media:** ctx `letter:<id>`; `mediaItemValid` accepts it (backup restore); Search's photo-caption rows skip it.
  `mediaSlot(..., { noEmpty: true })` hides the Log's "A photo of something from today" text.
- **Notification (Play app):** id 791 at 09:00 on the next unopened letter's day, `extra.go = 'letters'` → opens
  Letters. Rescheduled on every `lettersSave` and 4 s after start. Reminders own ids < 700, so their purge skips it.
- **Gotcha:** state vars (`_lt`, `_ltDelArm` …) are `var`, not `let`: `show()`/`handleBack()` read them and must not
  hit the TDZ if they run before that part of app.js is evaluated.

## Month film (v270, live since 2026-11-26)

Kishore 2026-11-26: "good about the video do it" (idea 3, "Your month as a film").
- **What:** a ~30 s stories-style film of one month drawn on a canvas: title → mood calendar (each day pops in its
  mood colour) → best day + its journal line typed in → top 3 habits (bars) → up to 3 numbers counting up (sleep,
  steps, deep work, words, workouts, top activity) → a photo (Ken Burns) → "December starts now." Theme colours are
  resolved per style (probe element → 1 px canvas, so color-mix() works); fonts are the style's display/body fonts.
- **Where:** Log card in the first 7 days of a month for last month (once: `dp.filmSeen`, BACKUP_EXCLUDED; part of
  `nudgeCardKind` 'film', after the landmark and notification ask, before the first-pattern card); a button on the
  1st's new-month landmark card; Stats ▸ Month in review card ("Film"); the month deck. Needs ≥3 hand-logged days
  (demo rows ignored).
- **Best day:** top mood; ties go to the day with the longest journal, then the latest. A journal under 4 words
  ("ok day") is not quoted.
- **Controls:** tap right = next part, tap left = back, hold = pause, ✕ / Back closes (handleBack closes it before
  the month deck). Messages show in the film's own footer (toasts sit underneath the overlay).
- **Video:** "Make a video" replays the film on the same canvas at 720×1280 while MediaRecorder records
  (`video/mp4;codecs=avc1` when supported, else WebM). Tested headless: 720×1280 MP4, 32.7 s, ~5 MB. Then
  "Share video" (needs a fresh tap: Web Share wants user activation) → native `DaylogShare.shareFile` if present →
  Web Share → download. Leaving the app mid-recording aborts it.
- **Play app:** WebView has no Web Share and builds ≤123 have no `shareFile`, so `filmCanVideo()` hides
  "Make a video" there. `shareFile({base64, filename, mime})` was added to SharePlugin.java on 2026-11-26
  (video/audio/image only) and ships with the next native build after 123.

## Muscle map — the Gym's plan and a 3D body as one story (map v287; one-screen redesign 2026-12-10, NOT deployed)

- Kishore saw a training app show load/recovery on a body and picked "a 3D figure you can rotate" over a 2D
  front/back map. Our own figure and look; nothing copied.
- **2026-12-10 redesign** (Kishore: "the 3D body at the bottom and the plan at the top are not connected; people
  get confused"). One vocabulary: *plan day*, *muscles*, *recovery*. No separate map card any more. Gym home,
  top to bottom:
  1. **Top card** (`gyHeroHTML`, id `bm-card`): label *Up next* / *In progress* / *Done* / *Your pick*, a 🔥 gym
     streak (`gymStreak`: workouts in a row, one rest day between two keeps it, two end it), a date chip (the `gym-date` input itself, opacity 0, `showPicker()` on click), the plan day's name,
     "+ ab group · Cardio · N exercises". Below: the 3D figure (47% wide, Front/Back) and, beside it, **Trains**:
     the day's muscles as tappable rows with a colour dot (`data-bm-muscle`), then one status line: *All ready* /
     "Abs still recovering · about 6 h" / *All worked today* / "Worked today: …" / first-use "Tick exercises as you
     go: each muscle lights up, then fades back to green as it recovers". One primary button: *Start workout* /
     *Continue workout · 3/16* / *Done ✓ · open the workout* (`#gy-start`, `data-gy-day`).
  2. **Ready instead** (`gymReadyInstead`): only when the day up next would load one of its MAIN muscles while it
     still recovers, a link "Or Day 2 · Triceps & Wrist: its muscles are ready ›" (`data-gy-pick`) puts that day
     on top ("Your pick", with "← Day 1 · Chest is next in your plan"). `_gyPick` lives for the visit only.
  3. **Your plan** card: one row per day (`gyRowHTML`, a `<button>`): a small flat figure of that day's muscles
     (`Body3D.draw2D` on a 46×56 canvas tinted with the group colour; the emoji until body3d.js loads), "Day 2 ·
     Triceps & Wrist" + badge *Next* / *Today*, "+ 🌀 Sides · last done 3 days ago", and an amber hint when its
     muscles still recover ("Biceps and forearms still recovering · about 17 h"). "✎ Edit plan" is a small button
     on this card's header (`gym-edit-plan`, unchanged target). A footnote says recovery is an estimate.
- **Which day is up next** (`gymUpNext`): the day already started on the open date (most ticks, `gymDayOfDate`);
  else the day after the last plan day done before it (the plan goes round; a day id no longer in the plan is
  skipped); else Day 1. Not recovery-driven on purpose: the plan order stays the user's, the body only advises.
- **Tap a muscle** (figure, or its row beside it): name, recovery bar, "Ready in about 17 h" / "Ready" / "Not
  trained yet", "Last trained … · N sessions this week", then **In your plan**: every plan day whose main or
  ab group trains it, with that group's first exercises ("Day 3 · Shoulder — DB Shoulder Press, DB Lateral
  Raise +2"); tapping one opens that day (`gymMusclePlan`). ✕ or tapping it again goes back to the day's muscles.
- **The workout (day view):** "← Your plan", then a card with the SAME figure (canvas moved in) beside "3/16",
  the day, streak + date, the day's muscles as chips, and "2 of 3 muscles lit" / "Every muscle of this workout is
  lit." Each tick re-renders: the model now counts the tick, so the muscles turn "just trained" red on the figure
  and in the chips. Taps on this figure select nothing. *Finish workout* saves, goes back to the plan (top card on
  today's day, lit) and toasts.
- **Colours on the figure** (`bmPlanColors`): the open day's muscles bright, in their recovery colour or "ready"
  green (never trained and rested 14+ days count as ready); every other muscle coloured only while it still
  recovers (dimmed, `BM_DIM` 0.5; 0.8 when one muscle is tapped); the rest the figure's own tone. The 14+-days
  grey and the dashed "not trained" now only appear in words. The plan rows' small figures use the same rule.
- **Mapping shared by figure, rows and panel:** tick → group `bmExGroup` (+ `bmExGroups` for custom exercises),
  group → areas `bmGroupMuscles` (the group's own area first via `BM_LEAD`: "Triceps, Forearms"), plan day →
  main group's areas then its ab group's (`gymDayMuscles`), worked areas from ticks `gymWorkedMuscles`, day
  status + hint `bmDayStatus` / `bmDayHint` (1 name, "A and b", or "N muscles … · <longest wait>").
- **Turning:** each time the Gym opens, and when the top card shows another day, the figure swings round to the
  side most of that day's muscles are on (`bmSideOf` → `view(side)`) and rests there; the old slow auto-turn
  carried them out of sight within seconds. Drag and Front/Back still turn it; the workout view keeps whatever
  side the plan's figure was on.
- body3d.js gained `setSelected(list, dim)` and `draw2D(…, dim)` with hairlines on thumbnail-sized canvases.
- Clicks are scoped: `#s-gym [data-gy-day]` (the old handler matched ANY `[data-day]` on the page, and the Log's
  photo-count hint carries `data-day`).
- **Also:** a one-line card in Stats ▸ Time under "Gym breakdown" ("💪 Muscles", `bodyMapStatsHTML`, shown only
  with gym data) whose button (`data-bm-open`, "Open in the Gym ›") opens the Gym at the top card.
- **Renderer:** `body3d.js` (~23 KB, no library; three.js would be ~650 KB). WebGL 1, 53 hand-placed
  ellipsoids/rounded boxes (superellipsoids with exact normals, optional taper) on a neutral mannequin, A-pose,
  key + fill + hemisphere + rim light, soft contact shadow. Loaded on first use by `body3dLib()` (`s.src =
  'body3d.js'`, the same pattern as `libs/qrcode.js`, so check-release 2b sees it) and precached in sw.js ASSETS.
  Tones come from the card's own computed background/text colour, so every theme and UI style fits.
- **Interaction:** drag to turn (yaw, a little pitch, gentle fling), Front/Back buttons (marked after a drag
  settles via `onSettle`), tap a muscle (ray–ellipsoid pick) → the panel beside it (see above); tapping it again,
  ✕, or empty space clears. `prefers-reduced-motion`: no auto-turn, no fling, Front/Back jump. The rAF loop runs
  only while something moves AND the canvas is on screen (IntersectionObserver) AND the app is visible; otherwise one frame
  on demand. One canvas + WebGL context for the app's life, moved into each re-render (no context pile-up).
  Canvas `touch-action: pan-y` so the page still scrolls. DPR capped at 3.
- **No WebGL:** the same parts drawn flat, front and back side by side (`Body3D.draw2D`, tappable via
  `pick2D`). Script failed to load: the figure column hides (`nofig`); the muscle rows, hints and plan rows (emoji
  tiles) still say everything. Never a blank box.
- **Model (`bodyMapModel(now, gym, gymAt)`, pure; app.js "GYM ▸ MUSCLE MAP" block):**
  - Ticks only (`dp.gym[date].done`), mapped to groups via `WORKOUT_BY_ID`, custom exercises in
    `gymCfg().custom`, and old `ex_*` ids (`BM_LEGACY`). Un-ticks and future dates ignored.
  - A group colours all its areas together (`BM_MUSCLES`: 15 areas; legs = quads + hamstrings + glutes +
    calves; back = traps, upper back, lats, lower back; core feeds abs, obliques, lower back; forearms from
    Triceps & Wrist and Biceps). Cardio is listed, never drawn.
  - Custom groups land on the figure only when the name/emoji says so (`bmNameMuscles`, specific words first and
    consumed: "Lower back" ≠ all of back; "Push day", "Full body" → listed as "not drawn").
  - Session time = the tick's `dp.gymAt` stamp if it falls on that date, else midday of that date; clamped to now.
  - Recovery hours `BM_GROUP_H`: chest/back/legs 72, shoulder/biceps/triceps 48, core 36, abs/sides 24 (custom
    group: the longest of its areas). An area fed by several groups: the one that needs longer decides.
  - Load: sessions (dates) in the last 7 days; sets only from typed logs starting "N ×"/"Nx".
  - States: never (faint, no colour) · recovering (red → amber → yellow-green by %) · ready (green) ·
    rest = last session 14+ calendar days ago (grey). Text: "Ready in about 18 h" / "about 2½ days" / "Ready".
- Not synced or stored: everything is derived on render, so nothing new to back up. No dp.* key added or renamed.
- Tests: tests/unit.js "Gym ▸ Muscle map" (36 model checks + 40 plan ↔ body checks from 2026-12-10: mapping,
  up next, last done, hints, ready-instead, muscle → plan days, colours, and the screen: top card, plan rows,
  tap a muscle, open a day, tick lights up, Finish, pick and back, Stats way in). Proposed What's new line: see
  log.md 2026-12-10.

## Week starts on Monday or Sunday (v276, 2026-11-28)

- Settings ▸ Make it yours ▸ **Week starts on** (one tap toggles; toast says what follows). Stored as
  `dp.settings.weekStart` (0 = Sunday, 1/absent = Monday). Settings do not sync, so it is per phone.
- One source: `weekFirst()` (cached; `DB.saveSettings` and `reloadCfg` drop the cache), `wdIndex(d)` (0 = the
  week's first day), `weekOrder()` (getDay numbers, first day first), `weekLetters()`, `isWeekEnd(d)`, and
  `weekStart(d)` built on them. Every former Monday-first spot uses these: logging + habit week streaks,
  times-a-week habits (and the schedule sheet's day order + "from Sunday to Saturday" text), the weekly review
  (last day of the week; Customize label now "Weekly review"), Fresh start (first day), the week-recap "Log my
  day" notification (last day), History calendar header/offset, Habits heatmap rows, the month film grid,
  project hours (`pjWeekStartDate`), Money calendar + weekday chart, Meals week. `isSunday` and `WD_ORDER` gone.
- Switching recomputes week streaks on the new boundaries (no stored data changes).
- Tests: tests/unit.js "v276: the week can start on Sunday" (18).

## Habit notes — a note on a habit for one day (v275, 2026-11-28)

- `entry.hnotes = { habitKey: text }` (≤ 300 chars, trimmed; empty deletes the key, an empty map is removed).
  **Since v281 it is stamped per habit** (`entry.hnotesAt[key]`, written by `entryFieldStamp`, merged by
  `mergeHnotes` like `mergeHabits`): as one field, the copy saved later won whole, so notes on two habits from
  two phones lost one. A copy from before v281 has its `fieldAt.hnotes` stand in. It syncs inside entries and
  rides in backups. Not a Sheet "Log" column (Code.gs COLUMNS unchanged).
- Write: **hold** a habit chip on the Log (550 ms; a move > 10 px or a scroll cancels; the click that ends the
  hold is swallowed so it never ticks; `contextmenu` suppressed) → sheet `#hnote-sheet` (copy-modal) for the
  Log's day. Or the **Note** pill on each Habits card (writes today). Save/Delete/Cancel; Back closes it.
  `hnoteSave` = flushAutosave → clone stored day → saveDraftNow → loadDraft if it is the Log's day. Saving a
  note never ticks or unticks the habit.
- Read: a dot on the Log chip (`.has-note`), the last 3 notes under each Habits card, the day's notes under
  Checklist in History ▸ day, and a `habitNotes` column ("Label: note; …") in Export CSV.
- The Habits plan row now wraps: how often · note on one line, the when & where cue on its own line.
- Tests: tests/unit.js "v275: a note on a habit" (22) + unit-async long-press (4).

## Import days from a CSV — Daylio or a spreadsheet (v274, 2026-11-28)

- Settings ▸ Backup & restore ▸ "Import days from a CSV" (`csviCardHTML`, under the backup card). Pick a file →
  preview (days, date range, new vs already-logged, columns used, matched/unmatched activities, unknown moods,
  skipped rows) → Import → toast with **Undo** (`csviUndo`, v320: takes out only what the import filled in and nobody
  changed since, as a stamped edit, so a sync cannot bring it back. A day goes only if the import made it and nothing but stamps is left).
- **Fill-only merge** (`csviApply`): a day already logged keeps every non-empty field; habits already set that
  day (even `false`) are left alone. Each changed day gets `updatedAt`, `entryFieldStamp` field stamps and
  `habitsAt[k]` so the Sheet sync keeps the import. One save. Importing the same file twice changes nothing.
- **Daylio** (header has `full_date` + `activities`): mood names rad/good/meh/bad/awful → 9/7/5/3/1 (custom
  names are reported, not guessed); several check-ins on one day → moods averaged, notes joined (title + note,
  `<br>` → newline); an activity whose name matches a habit key/label ticks it; others go into the note as
  "Activities: …".
- **Any sheet**: column names matched loosely (`date/day`, `mood`, `energy`, `sleep/sleepHours` (h:mm ok),
  `deepWork`, `journal/note/notes/diary/entry`, `wentWell`, `improve`) — Daylog's own CSV export round-trips: since v320 it has a column per
  ticked habit and per used daily field, and its moods are never read as a 1–5 scale. In that file a column named like a daily
  field is the field, not a habit of the same name. Not read back: habit notes, the time summary, tick lists (use a backup).
  A column named like a habit ticks it on yes/1/x/✓/true/done. Numeric moods: if every number is ≤ 5 the file is
  a 1–5 scale → 1, 3, 6, 8, 10. Dates via `csvDate` (ISO, dd/mm/yyyy — US mm/dd with day > 12 is refused, not
  guessed); impossible dates are skipped and counted.
- Tests: tests/unit.js "v274: import days from a CSV" (34 checks) + unit-async file-pick check.

## App lock — PIN (v273, built 2026-11-28, live since 2026-11-28)

- Settings ▸ Your data ▸ **App lock**. A 4–6 digit PIN, asked when Daylog opens and when you come back after
  the chosen time away: right away (10 s grace so a photo picker or share sheet can return), 1 min (default),
  5 or 15 min. Lock now · Change PIN (asks the current one; keeps the recovery code) · New recovery code ·
  Turn off (asks the PIN).
- **What it is:** a privacy screen, not encryption. localStorage is unchanged; backup files and the Sheet open
  without the PIN. The card says so in plain words.
- **Storage:** `dp.lock` = `{v, len, it, salt, hash, rs, rh, after}`; the PIN and the recovery code are kept only
  as salted PBKDF2-SHA256 hashes (120 000 rounds, WebCrypto). `dp.lockFail` = wrong-try count: 5 free, then a
  wait doubling from 30 s to 15 min, kept across reloads. Both are in `BACKUP_EXCLUDED` and not in the sync
  payload: a restore onto a new phone must never lock its owner out.
- **Recovery code:** 10 characters `XXXXX-XXXXX` from 32 unambiguous letters/digits (no 0/O, 1/I), shown once
  when the PIN is first set; the lock is saved only after "I saved it" (Cancel saves nothing). Forgot PIN →
  type the code (any case, spaces fine) → lock turns OFF and Settings ▸ App lock opens to set a new one. Lost
  both: the screen says Android Settings ▸ Apps ▸ Daylog ▸ Storage ▸ Clear storage (web: clear site data).
- **No flash:** an inline script in index.html `<head>` adds `html.locked` when `dp.lock` exists, and CSS hides
  every body child except `#lock` and `#alarm` with `visibility:hidden` (not focusable, not read aloud).
  `lockBoot()` (runs right after `DB`) shows the keypad, or drops the class if the stored value is unusable.
- **Away/back:** on `visibilitychange` hidden (and Capacitor App `pause`), the lock screen goes up at once so the
  recent-apps thumbnail shows it; on return (`resume`) it comes down without a PIN if away < the chosen time.
  A Settings step (verify/change) left open past the time turns into the real lock, so Cancel cannot open
  the app. Both handlers are idempotent.
- A ringing alarm stays on top (`html.locked #alarm` z 400) and can be dismissed without the PIN.
- Back button: on the lock → minimize the app (`App.minimizeApp`); in a Settings step → cancel it; on the
  recovery-code screen → back to the keypad. Physical keyboard: digits, Backspace, Enter; Esc cancels a step.
- Tests: tests/unit-async.js "v273: App lock" (55 checks). The runner gives jsdom Node's real
  `crypto.subtle` (jsdom has none). Also fixed a pre-existing flake there: the recorder "reason cap" check read
  the on-screen toast, which a recovered recording's 1.8 s-delayed toast could overwrite.
- **Fingerprint or face** (native 124 fingerprint; **126 adds face**, Kishore 2026-12-08): Settings ▸ App lock ▸
  "Unlock with fingerprint or face" (setting key unchanged, `dp.lockbio`). `BiometricPlugin` asks Android for
  `BIOMETRIC_STRONG | BIOMETRIC_WEAK` (most face unlock is Class 2) in both `isAvailable` and the prompt, never
  `DEVICE_CREDENTIAL` (the phone's own PIN must not open Daylog); the prompt's button is "Use PIN". All lock-screen
  and Settings wording says "fingerprint or face". Builds 124–125 asked for Class 3 first, so a phone with a
  fingerprint never offered its face there.
- Not done: FLAG_SECURE (block screenshots).

## Habit schedules (v272, live since 2026-11-28)

Asked for by Kishore 2026-11-26 after "no we need streak": streaks stay, but a non-daily habit must not lose its
streak on every day off.
- **Data:** optional `sched` on a habitcfg item: `{days:[1,3,5]}` (getDay numbers, 1–6 of them) or `{week:3}`
  (1–6 a week, Monday–Sunday). Absent = every day; nothing to migrate. Rides along in habitcfg (sync, backup).
  `schedClean` normalises anything from sync/backup (no days / all 7 / junk → every day). Cached in `_schedMap`,
  reset by `reloadCfg()` with `_goalMap`.
- **Core rule:** `hVal(entry, key, day, ents)`. The stored value is `hBase(entry, key)` (the old hVal). When the
  caller passes the DATE and the stored value is a miss, the schedule may turn it into `H_SKIP` (a rest day), the
  meaning a tapped skip already had, so every streak / strength / percentage that treats a skip as neutral works
  unchanged. Without the date nothing changes, so taps and the toggle cycle still read stored values (ticking on a
  rest day works and counts).
  - Weekdays: a day not in `days` rests.
  - N a week (`schedRest`): once the week has its N (done + tapped skips), its other days rest; the current week's
    open days rest while N is still reachable (`weekReachable`); a past week that fell short is a miss.
    Week counts are memoised per entries object (`_wkMemo` WeakMap; `DB.entriesRO()` keeps identity until the
    store changes, `DB.entries()` is a fresh object).
- **Streaks:** weekday habits count done days, rest days neutral (walk bounded at 5000 days). N-a-week habits count
  WEEKS (`habitWeekStreak` — `weekStreak` was already the logging-week streak): a week with N adds one; a week short
  but made up with skips is passed over; this week adds one once N is in and breaks the run only when N can no
  longer be reached. Units: `streakShort` ("8w"), `streakLong` ("8-week streak"). `bestHabitStreak` now counts
  exactly like `habitStreak` (it used to count any truthy value on calendar days, so a skip broke "best" but not
  "now", and 2 of 8 glasses counted) and is never below "now".
- **Percentages:** `habit30(key, ents)` = done / planned days in the last 30 (rest days and tapped skips out), used
  by Stats ▸ Checklist "Habit consistency", the PDF report and the printable report. A 3-a-week habit kept every
  week reads 100 %, not 43 %.
- **UI:** 📅 pill (`schedPillHTML`) on each Habits card (next to the 📍 cue line, `.hab-plan`) and at the end of the
  Customize cue row. Sheet `#sched-editor` ("How often — X"): Every day / Some days (Mon-first weekday chips) /
  Times a week (− N +, 1–6); Save disabled with no day; all 7 saves as every day; back closes it (handleBack also
  closes the goal editor now). Log chip: `rest` badge + dimmed dashed chip on a day off; `n/N` this week for
  N-a-week (the unsaved draft counts), turning into the 🔥 `8w` streak once the week is in. Habits heatmap: rest
  days are outlined empty cells (`.cell.rest`), tapped skips keep the hatch. The day-completion ring
  (`todayCompletion(entry, day)`) counts a resting habit as complete.
- Tests: "v272: habit schedules" block in tests/unit.js (35 checks; 1953 total × 4 zones).

## History ▸ one day, read-only (v252, 2026-11-01)

A History row used to open the Log editor for that day. It now opens `historyDayHTML(d)`, a
read-only page, as a sub-view of History (`histDay`, like `curDoc` in Write).
- **What it shows**, only where the day has something:
  - Hero: the mood-tinted header (hue from mood, red→green), the weekday, full date and
    relative date (`relDay`), mood and energy bars, the mood-grid quadrant, and any mood words
    tagged in the journal. Edit sits top right.
  - Tiles: sleep with bed–wake, deep work, tasks done, checklist x/y, steps, screen time,
    exercises and money spent. 2 or 4 tiles use two columns, so none is left on a row alone.
  - Reflection: the core text fields with the user's own labels and trailing emoji removed, the
    journal with line breaks and #tags, and the Sunday review.
  - Photos (full images, captions overlaid, the first one wide when the count is odd) and
    playable voice notes. They cannot be deleted here (`voiceRowHTML(r, false)`).
  - Checklist (done, then skipped, then missed), a 24-hour time bar with the top 6 activities,
    workout, tasks done and events, money, notes created that day, and the deep log (only the
    fields that hold something).
- **Navigation:**
  - The ‹ › arrows step through the days History lists.
  - Back (on screen or Android) returns to the list at the same scroll position.
  - Edit sets `_editFromHist`. Back or Done on that Log flushes the debounced autosave and
    returns to the day page, which shows the edit. Leaving the Log any other way (`show()` to
    another screen, or `navigateTo`, including the Log tab) forgets the way back.
  - The History tab always opens on the list.
- **Every other "open that day" tap opens this page too**, never the Log: Calendar's "View day →"
  (was "Open log →"), a year-in-pixels square, a personal best, a Search hit in a day, an On
  this day row, and the photo viewer's "Open day". `dayOpen(d)` records `_dayFrom = {screen, y}`;
  the back button then names that screen ("← Calendar", "← Stats", "← Search", "← Log") and
  Back returns there at the same scroll (instant, because `html` has `scroll-behavior: smooth`).
  Edit → Log → Back still comes back to the day page first. `show()` to any screen other than
  the Log or History, and every `navigateTo`, forget `_dayFrom`.
- Money rows use `hd-in`, not `.in`/`.out`. The Money screen's global `.in`/`.out` rules colour
  whole rows.

## Memories (v254, built 2026-11-04, NOT deployed)

Kishore asked for "live documentation" of his memories — photos, videos — "like Notion or
Obsidian". Decided with him: **inside Daylog**; a memory holds videos, a story, a timeline and
bulk import; big files stay **on the phone only** (no Drive, no compression).

- **Model:** a memory is a Write page (`dp.docs`) with `kind:'memory'`, `date` (YYYY-MM-DD, the
  day it happened), `place`, `people[]`, `tags[]`, `blocks`. So it syncs item by item like any
  page (LIST_SYNC `docs`), is in backups, and reaches the Sheet's Articles tab (first line =
  `memPropsLine`). Write's list filters memories out; search opens them on Memories.
- **Blocks:** the shared editor now serves both screens (`docHost`/`docCurId`/`docRerender`).
  Media blocks: `i` photo, `v` video, `a` voice (`isMediaBlk`, `mediaBlockType`,
  `docMediaBlock`). `docMediaActsHTML` = Photo · Video · Gallery · Voice, with a rec-only media
  slot that is empty unless a recording runs there.
- **Read view** (Notion-style): cover (first photo/video still, or `m.cover`), title, property
  rows (date + "N years ago", place/people/tags as filter chips), blocks with consecutive
  photos/videos as a gallery, then **Links to**, **Linked from** (backlinks, articles included)
  and **Same people or place**. `[[Title]]` matches a page title case-insensitively; an
  untitled memory goes by its date (`memTitle`). `memInline` escapes everything else.
- **Edit view:** title, date/place/people/tags (people and tags are comma lists, cleaned by
  `memWords`; suggestion chips from other memories; places via a datalist), the block editor,
  🔗 Link picker (inserts `[[Title]]` into the block last touched), Delete (media first).
- **Timeline:** year → month, 2-column cards (cover, title, date, place, people, snippet,
  counts), search over title/place/people/tags/text/captions, facet chips, and an "On this
  day" strip (same MM-DD, earlier years).
- **Bulk import** (`memImportPrepare` → `memImportRun`): many photos/videos at once, grouped by
  the day each was **taken** — JPEG EXIF DateTimeOriginal (`exifTaken`), MP4/MOV `mvhd`
  creation time (`mp4Taken` walks box headers only, so `moov` at the end costs a few reads),
  else `lastModified`. "One memory per day" or "All in one memory"; progress on the button;
  stops at a full disk; a page whose every file failed is removed. Media `ts`/`day` = taken.
- **Videos** (`kind:'video'`): stored as the File itself (no re-encode; IDB keeps it on disk),
  plus a 320px WebP still from a frame near the start, `w`/`h`/`dur` (`mediaVideoMeta`, gives
  up after `VIDEO_META_WAIT` 8 s — an undecodable HEVC clip still saves, with a plain tile).
  Over 300 MB asks first. Grids show a ▶ length badge; the viewer plays it (`<video controls>`).
  Also allowed in the Log's and notes' gallery picker, and History ▸ Photos shows the Log's.
  - **Not in backups:** `mediaForBackup` skips them (base64 of hundreds of MB would kill the
    WebView) and counts them; export says "videos stay on this phone"; Storage has a Videos
    row "not in backups"; Delete-everything warns; `mediaTotals().bytes` excludes them.
  - **Share:** web = Web Share with files or a download; **the Play app cannot share a video
    yet** (DaylogShare is image-only) — says so.
- **Verified** in headless Chrome with real files (EXIF JPEGs, MP4s with `moov` at end and
  start, a no-EXIF JPEG): 3 memories on the right days, stills + lengths, video plays in the
  viewer, links/backlinks/filters/search, backup = photos only. 44 unit tests (sync + async).
- **Open items:** roadmap.md ▸ Memories.

- **On their day (v277, LIVE 2026-11-28):** History's day page has a "Memories from this day"
  section (cards via `memCardHTML(m, 'data-hday-mem')`, `memsOn(d)`); a day with only memories is not "Nothing
  logged". Opening one sets `_memFromDay = {d, from: _dayFrom, y}`, so its back button reads "← <date>" and
  `memBackToDay()` returns to the day page (scroll and the page's own Back kept); the phone's Back, Delete and
  leaving Memories behave the same (`show()` clears it). The Log's "On this day" strip counts a day with only
  memories, shows the first memory's title (+N more) and uses a memory photo when the Log has none.
  Gotcha found: `list.map(memCardHTML)` passed the array index as the new 2nd argument; call it as `m => memCardHTML(m)`.

## Meals (live since v259)

Kishore: "we may can have the meal planned". A weekly meal planner, in the ☰ menu under More
features (`adv: true`; the fresh-install test caps visible destinations at 9). Code: the
`MEALS` block in app.js (`renderMeals`, `mealsLogCard`, the sheet `mealSheetRender`), CSS: the
`===== Meals =====` block at the end of styles.css.
- **Screen:** week strip (swipe or arrows, today ringed, 4 slot dots per day, `x/28` bar),
  Copy last week (fills only empty slots, Undo), Plan / Shopping list tabs. Plan = the day's
  Breakfast · Lunch · Dinner · Snacks as cards (emoji tile, Indian veg/egg/non-veg mark, tags,
  eaten tick on today and past days); an empty slot offers a one-tap "Again?" (planned 2+ times
  there in 6 weeks) or "Try" (a starter idea for that slot, rotating by date). Then "This week at
  a glance" (7×4 emoji grid) and the insight.
- **Sheet** (`#ml-sheet`, Back steps edit/repeat → previous, else closes): add (slot switch,
  search-or-type, diet/tag filters, your meals favourites → recent → in-slot count, 35
  `MEAL_IDEAS` with ingredients), a meal's options (eaten, swap, repeat on… 14-day picker with
  Next 7 days / Weekdays, edit, remove with Undo), edit a library meal (emoji, name, type, tags,
  comma-separated ingredients; plans from today on follow the edit).
- **Shopping list:** ingredients of un-eaten meals planned today..+6, one line per ingredient
  (`mealIngKey`: case, "onions"/"onion", "tomatoes"/"tomato"), "×n" = meals needing it, plus typed
  items; Clear checked (Undo), Copy list (clipboard).
- **Log:** section `meals` ("Today's meals") after the checklist; hidden until a meal is planned
  (`get off()` in LOG_SECTIONS_DEF, and the first `mealAdd` unhides it). Eaten tick, and ⇄ = "had
  something else instead" (swap + eaten, the planned name kept as `was`).
- **Insight** (`mealInsight`): next-night sleep, else next-day mood, after planned dinners marked
  eaten vs planned dinners not eaten or swapped; only with ≥ 6 days a side (`MEAL_MIN_DAYS`), 15 min
  or 0.5 points, sample sizes in the sentence.
- **Storage:** `dp.meals` (plan items), `dp.meallib` (your meals + ingredients + fav),
  `dp.mealshop` (typed items; ticks on derived items as `g:<ingredient>` with the plan ids they
  covered, so a newly planned meal brings the line back). All three in LIST_SYNC, the push
  payload and BACKUP_KEYS. 60+ unit tests (plan, library, list, copy week, two-phone merge,
  backup round trip, Log card, sheet).
- **CSV export (v336):** `mealsEaten`, `caloriesEaten`, `caloriesFullDay`, also for days with nothing else in them; the import leaves them alone.
- **Deferred:** meals in Search and the PDF export; the Sheet has no Meals tab; an old app
  version's push drops `meals` from the Sheet until this phone saves again (same as every new list).

## Photo to calories (asked and built 2026-12-31, live since v334)

Meals ▸ **Photo to calories**, or **Photo** on the Log's meals card. Photo → five guesses → tap the dish → tap the amount → a range such as
"about 500 kcal, likely between 380 and 630" on the meal. Everything on the device; the photo is not sent and not kept. Typing a dish works without any download.
- **Code:** `food.js` (`Food.open`, loaded on the first tap by `foodOpen()`), `food.css`, `food-table.js` (the dishes), `food-worker.js` + `photo-eye.js` (the reader).
- **Stored:** on the meal, `cal: { d, u, g, q, k, lo, hi }` in `dp.meals`; `dp.food` = which file is here, on this device only. The day's sum counts eaten meals only.
  No goal, no red or green, "Not medical advice".
- **The table:** 295 dishes, 215 to start with plus 80 the picture sets do not have (parotta, thepla, bisi bele bath…). USDA FNDDS (public domain), or a plain recipe of
  its foods where it has no such dish. Source and maker: `tools/food-table/`; check: `tests/food-test.mjs`. The Indian table INDB has no licence and is not used.
- **The reader:** SigLIP 2 base patch32-256 (Google, Apache 2.0), picture half only, 4 bits, 54.7 MB, in an engine of our own (`photo-eye.js`, no library; its heavy sums in Rust, see [open-source.md](open-source.md) ▸ No program without its source).
  Every dish name is a finished list of 768 numbers inside the file, so a new dish is a new line, not a new training.
- **How good:** the finished file in the finished engine, 2,123 photos it was not tuned on. Right first / among five:

  | | 15 Indian dishes (590) | 43 Indian dishes (425) | 101 world dishes (808) |
  |---|---|---|---|
  | the original, full size | 87.3% / 98.6% | 84.2% / 95.8% | 87.3% / 98.1% |
  | **ours, 54.7 MB** | **87.8% / 98.8%** | **83.5% / 95.1%** | **88.4% / 97.8%** |
  | 4 bits rounded the plain way | 75.6% / 94.7% | 73.6% / 91.1% | 75.1% / 92.2% |

  "I do not see a dish" came up for 99.7% of 300 photos without food, and wrongly for 0 to 0.5% of the meals.
- **The rounding is what made it work** (GPTQ: the error of each column is taken up by the columns after it, tuned on 406 other pictures; `tools/photo-eye/make-file.py`).
- **It learns a person's own meals:** the 768 numbers of a confirmed photo stay on the device (up to 150, Cache `daylog-food-1`) and lift that dish next time.
  Measured with 20 dishes a person: 73% first without, 89% after one confirmed photo of a dish, 92% after four.
- **On the realme C11 (2 GB):** 5 to 6 seconds a photo in the real app, 98 MB while it works, given back after a quiet minute. 10 of 10 food photos had the right dish among
  the five. The engine times its four ways of multiplying at the start: relaxed SIMD is slower on that phone and wrong on inbook's processor.
- **Limits:** photos from the internet are well lit; a dark plate at home will be worse. One photo gives one dish at a time ("What else is on the plate?" goes on).
  A picture cannot show oil or the depth of a bowl, so the amount is always the person's tap. Calories straight from a picture were measured and are useless
  (CalorieK, MIT: 181 kcal off on everyday photos that average 233).
- **Tests:** `tests/food-test.mjs` (table, sums, engine source), `tests/food-flow.mjs` (43 checks, three engines, with a small made-up file from `tests/fake-eye.mjs`).

## AI on this phone (v337, live 2027-01-01)

Settings ▸ AI on this phone, `aifiles.js`. One card per helper: what it does, where it is used, its size, Download, how far it is, Ready, Delete (asks once more). "Download all" takes the missing ones one after another.

| Card | Module | Size | Kept in |
|---|---|---|---|
| Calories from a photo | `food.js` (`Food.fetch`) | 55 MB | cache `daylog-food-1`, `dp.food` |
| Your voice becomes text | `speech.js` (`Speech.set`) | 36 to 45 MB, by language | cache `daylog-speech-1`, `dp.speech` |
| Understands what you write | `mind.js` (`Mind.set`) | 21 MB | cache `daylog-model-1`, `dp.mind` |

- The page only shows and starts them; each module still fetches, checks and deletes its own file. A helper that the device cannot run has no card.
- Photo to calories and Talk still offer the download at the first use. The old switch "Understand meaning" in Labs is gone; `Mind.labsRow` too.

## Home (v337, live 2027-01-01, Settings ▸ Labs, off)

`home.js`, `dp.home` (this phone only). While it is on, **Home stands where Log stood in the bottom bar** and Daylog opens on it (`defaultTab()` gives `home`); the Log is the first button on the page, Android's Back ends at Home.
- On it: the mood in one tap (five faces), the last seven days as squares, Log and Talk, the first six habits to tick, and a tile for each part with today's number (`mealCalDays`, running activity, open tasks, focus minutes, screen time, steps). Screens a person added to the menu get a tile as well. The camera on Meals opens Photo to calories.
- Not used on a computer (My day, `deskday.js`) and not in the Dial design.
- Open question: whether it becomes the first page for everybody. Kishore tries it first. New people have the short Log.
- Test: `tests/home-flow.mjs` (both pages, 37 checks, three engines).

## The short Log (v336, live 2027-01-01)

A new person's Log had eight cards and 216 words on day one, most of it empty, and said "10%". The short one has four cards and 118 words (in a browser, 360 px wide: 2,655 → 1,886 px).
- **Shown:** the top panel, mood grid, checklist, journal. **Behind one row, "More you can log":** Tasks, Workout, Steps and sleep (Android app only), Trips, What went well, Photos & voice, Week review.
- A name tapped once stays on the Log (`open`). A section with something in it for that day shows by itself (`easyShows`). "Show everything" ends it.
- **The ring** says "✓ Today is logged" after one tap (`todayRingHTML`, `short`), "– One tap logs today" before it. No red stars (`#s-today.easy .req`). All ten filled in is still "Today fully logged".
- **Who has it:** only people who go through the welcome with an empty diary from v336 on. Everybody else: Customize ▸ Log screen sections ▸ **Short Log** (off).
- `dp.easylog` = `{ on, open: [ids] }`, this phone only (not in backups or sync). A section switched on again in Customize is opened too. Not used by the Dial design.
- Why: two of three people uninstall, and effort is the first reason people stop tracking. Judge it by uninstalls ÷ new installs and by installs kept 7 and 30 days, four to six weeks
  after the release, and not across New Year alone. Test: `tests/easy-flow.mjs`.

## Calories, day after day (v335, live 2026-12-31)

Meals ▸ **Calories** (third tab; `mealCalHTML`), also opened by the day's sum in Meals and on the Log, and from Stats ▸ Health (`mealStatsHTML`).
- **The day:** its sum so far, split by meal, the likely range, and the eaten meals that have no calories yet, one tap each.
- **The week as bars**, the average and how it compares with the week before; twelve weeks once three have two full days; the six dishes most of it came from (30 days).
- **`full` day** (`mealCalDays`): two of the four meals or more, calories on every eaten meal, and the day is over. Only full days go into averages, Lens and Hidden patterns.
  Other days are drawn lighter, and the card says why.
- **A daily number of one's own** (`dp.mealcfg.kcal`, 1,200 to 6,000, off until set): a dashed line. Daylog suggests none and judges none. In CFG_SYNC and BACKUP_KEYS.
- **Less typing:** the photo sheet offers three meals "eaten lately" (same meal of the day first), and a dish that had calories before brings them along when it is planned,
  repeated or swapped in (`mealCalLast`).
- **Elsewhere:** `x_kcal` and `x_kdin` (dinner) in `lensExtraDefs`/`lensExtStores`, so Lens charts them and Hidden patterns may find what they go with. Neither is called good or bad.
- **Test:** `tests/calories-flow.mjs` (27 checks, three engines).

## Write ▸ photos (v253)

- Camera / Photo under the block toolbar save a photo with ctx `doc:<docId>` and append a block
  `{t:'i', mid}` (`docPhotoBlock`). `photoBlockRow` shows it full width with the viewer caption;
  `#blk-list[data-mset]` makes the viewer page in block order.
- Deleting:
  - Removing the block deletes the photo, media first.
  - Deleting the photo in the viewer drops its block (`docDropBlocks`).
  - Deleting the article deletes its photos.
- A block whose photo is missing (synced from another phone) shows "not on this phone" and is
  never pruned automatically: pruning would sync back and orphan the photo on the phone that
  has it.
- Orphans: `mediaOrphanCtxs` includes `doc:` ctxs with no article. Notes ▸ Unattached offers
  "Make it an article again" (`mediaRestoreDoc`, titled "Recovered photos").
- `writeRefresh()` (from `refreshMediaSlots`) redraws the editor only when it holds a photo
  block, so typing elsewhere is not interrupted.
- The Sheet gets a `[photo: caption]` line.
- Backup: `mediaItemValid` accepts `doc:`.

## Settings ▸ Storage (v252, 2026-11-01)

`storagePageHTML()`, on the "Your data" group's Storage row (whose subtitle is the total).
- One card shows the total, a stacked bar and rows biggest first: localStorage grouped by
  `STORE_GROUPS` (logs, health, time, money `dp.fin*`, notes/tasks/plans, workouts, other),
  plus Photos, Voice notes and App files.
  - App files is the service worker cache, summed once per session by `storageMeasure()`. It is
    left out if it cannot be measured.
- **Text space** is the localStorage characters against Chrome/WebView's 10 MiB of UTF-16
  (5 Mi characters). It turns red at 70% and says to export a backup.
- The page says Android's App info shows more, because it also counts the app and its
  temporary files, and that **Clear storage** there deletes everything.
- The Shrink older photos card shows only while `mediaShrinkCount() > 0`.


## Lift — low-mood support (built 2026-11-15, NOT deployed)

Kishore asked for "things to do" when the mood is low. All offline; JS in one block
(`===== Lift (low-mood support) =====`, before SCREEN: CALENDAR), CSS in one block at the end of styles.css.
- **Trigger** (`liftIsLow`): today's mood ≤ 4 (`LIFT_LOW`), or mood 5 / no mood with an unpleasant
  mood-grid word tagged (#sad, #anxious… from `MM_QUAD.red/blue`). The card (`liftSlotHTML`, Log section
  `lift` after the mood grid) appears the moment the mood is tapped (`liftSlotRefresh` from
  `autosaveDraft`, skipped while a text field has focus). "Not today" sets `lift.hide` on the day, with Undo.
  Only on today. No notification, ever.
- **Screen** (`renderLift`, `show('lift')`, drawer row `liftDrawerHTML`, not in NAV_DEF so it does not
  count against the fresh-install menu): hero, Breathe (box 4-4-4-4 ×4 or 4-7-8 ×3, orb + progress ring,
  timer reads `Date.now()` so it cannot drift, stops when you leave), 5-4-3-2-1 grounding (one tap per thing),
  One small thing (10 actions, `LIFT_ACTS`; "I did this" → `lift.did`), From your good days (mood 8+ days
  with words/tags/photos, `liftGoodDays`; memories), Write it out (appends to today's `journal`), Talk to someone.
- **Talk to someone** goes to the top when 3+ of the last 5 days with a mood (within 14 days, sample days
  excluded) are ≤ 4 (`liftEscalate`), or after "I'm not okay" (session only, never stored).
- **Learning line** (`liftLearn`): for hard days (mood ≤ 5) with a mood the next day, the next-day change
  after days WITH the action vs hard days WITHOUT it — not "did the mood rise", which every low day does.
  Needs ≥ 4 days on each side (`LIFT_MIN_N`) and a gap ≥ 0.3; shows only a positive one; says "not proof".
- **Storage:** `entry.lift = { did: [ids], hide: true }` on the day, written via `liftWrite` (flushes the
  Log autosave first, mirrors into the open draft). In `ENTRY_META`, so it never makes a day count as logged.
  Syncs with the day (field-level merge), in backups/import; not a Sheet Log column; not in the CSV.
- **Open items:** use `lift.did` to order the deck beyond the single best action; a Customize list for
  the user's own actions; a WHATS_NEW line when it ships.

## Your year — a six-card year in review (v281, built 2026-11-29, NOT deployed)
- Stats ▸ Overview card (`yearCardHTML`, under Month in review) and a Log top card from 1 Dec to 10 Jan
  (`yrCardY`, nudge kind `year`, dismissed per year in `dp.yrSeen`, per device, not backed up).
- Deck `#yrdeck` reuses the Month in review classes: Your YYYY (days logged, % of year, longest run inside
  the year, habits ticked) · Month by month (12 bars of average mood, best/hardest month need 3 rated days) ·
  Habits (days done) · What you wrote (words, days written, top #tags, best day quoted — `yrOwnText` drops
  an import's "From my old sheets:" block) · Body and mind · vs last year (only if that year has
  `YR_MIN_DAYS` = 14 days logged by hand). ‹ › between years (`yrYears`). Computed on open, nothing stored.

## Rediscover (v281, NOT deployed)
- On this day gains a "Rediscovered" card: a random day 14+ days back with ≥ 8 words of the user's own
  text or a photo, never mood ≤ 3, never a sample. Pick is seeded by today's date (stable across renders);
  "↻ another day" bumps `_rdOffset`. The strip shows even with no anniversary hits. Older-year dates show
  the year. `rediscoverPool` is memoised on the read-only entries object.

## Welcome back (v281, NOT deployed)
- After 3+ days with nothing logged (and nothing today), the Log's top card (nudge kind `back`) says how long
  it has been, that there is no need to fill the gap, and "Write about today" scrolls to the journal. No
  backfill buttons, no streak change (streaks stay as they are, Kishore 2026-11-26). Dismissed per day
  (`dp.backSeen`, per device).

## Year in pixels ‹ › (v281; since v317 right under the streak on Stats ▸ Overview, from the first square)
- Arrows step between the years that have a mood (`ypYears`, `ypYear`); the count moves under the title
  when the arrows show.

## Threads — a page per #tag (v281, NOT deployed)
- Stats ▸ Your topics chips open `thOpen(tag)` (was: Search). `tagThread(tag)`: days with the tag (hasTag,
  case-insensitive), since last, first/last, 12 months, mood/sleep/next-day mood with vs without (TH_MIN = 5
  each side), recent mentions with the words around the tag. "Search every mention" → Search.

## Life chapters (v281, NOT deployed)
- Stats ▸ Chapters (shown once there are 30 logged days or a chapter exists). `dp.chapters` =
  [{ id, name, start, end|'' }] — LIST_SYNC (listSave stamps), BACKUP_KEYS, pushState. Sheet `#chsheet`:
  form (name, from, to / Still going; end before start refused) and page (`chStats`). Delete has Undo.

## Kept copies (built 2026-12-26, live in v310)

What was on the device just before a restore, or before connecting Google Drive, stays for 30 days. Settings ▸ Backup & restore ▸ **Kept copies**: "Go back to it" and "Save as a file".
- **Where:** gzip in IndexedDB `daylog-before`, its times and reasons in `dp.copies` (device only, never in a backup or a sync). At most three: the first of a row and the last two.
- **What:** everything a backup file has, without photos and videos (neither action removes any). `_none` lists the stores that were not there, so going back removes them again. Removed, never
  set to an empty list: without a stored list the built-in one shows (exercises, money accounts).
- **Code:** `copyNow`, `copyBack`, `keptHTML` in drive.js; `importData(file, after, back)` in app.js asks, makes the copy, then restores. No room for the copy, or a database that does not answer in 8 seconds: it asks a second time.
- **Going back is a restore too**, so it makes a copy itself. It refuses while Drive is connected or a Sheet is linked: the other devices would bring everything back.
- "Delete everything" removes the copies.
