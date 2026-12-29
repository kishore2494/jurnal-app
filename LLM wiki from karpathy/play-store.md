# Play Store launch — status & handoff

> **LIVE on Google Play since 2026-08-26. Production = native 121 / "81" (widget), uploaded via play.mjs
> 2026-11-21, full rollout, in Google review. Before that 120. Alpha = 110, internal empty. Web v263.
> Build 122 / "82" (Play in-app rating sheet) UPLOADED to production 2026-11-21 23:40, in review.**
>
> **Uploading without the Console:** `node daylog-native-backup/play.mjs status` (read-only: what is on every
> track), `... upload builds/Daylog-<code>.aab --track internal|production [--rollout 0.2] [--notes "…"]`,
> `... images [--urls]` (read-only) and `... set-image icon|featureGraphic|phoneScreenshots <files…>` (replaces).
> Store text: `... listing [--save f.json]` (read-only) / `... set-listing f.json`. Installs + store visitors:
> `... metrics` once `play-config.json` holds the reports bucket (see store/metrics-log.md; DAU/MAU are Console-only).
> Key: `daylog-native-backup/signing/play-publisher.json`, service account `daylog-publisher` (made 2026-10-14,
> committed to the private repo on purpose; revocable in Google Cloud ▸ IAM ▸ Service Accounts). Never print it.
> Uploads only on Kishore's explicit OK for that build. The broad "find key files on the Mac" searches are
> blocked by the safety check; the key is in the project, so look there.
>
> Play title: `Daylog: Habit Tracker & Mood` · package `io.github.kishore2494.dailypulse`
> (the "dailypulse" id and the hosting URL deliberately keep the old name — changing either
> breaks every install).

## Where we are RIGHT NOW
- Google Play Console account: **kishore_ (Personal)**, identity **verified**. One app: **Daily Pulse**, package **`io.github.kishore2494.dailypulse`**, status **Draft → first closed-test release being submitted for review**.
- **versionCode 105 / versionName 65** (2026-08-18) — adds OEM force-dark opt-out (theme flag + setForceDark OFF): light theme renders correctly under system dark mode on all devices; includes everything from 103/104 (speech, screen time). `store/assets/DailyPulse.aab` = 105. **⏳ UPLOAD THIS ONE.**
- Prior: **versionCode 103 / versionName 63** (2026-08-04) — adds the native **@capacitor-community/speech-recognition@7.0.1** plugin so **Voice typing ("Speak") works inside the app** (Android WebView has NO Web Speech API, so it only ever worked in Chrome/PWA before). Keeps RECORD_AUDIO + mic-optional + native alarms. Built via `npm i` + `npx cap sync android` + gradle (BUILD SUCCESSFUL); verified the RecognitionService `<queries>` merged. File: `store/assets/DailyPulse.aab`. **⏳ UPLOAD to closed testing to test Speak + mic on device.** app.js `dictateNative()` targets `window.Capacitor.Plugins.SpeechRecognition` (available/requestPermissions/start{partialResults}/addListener('partialResults')/stop). Native project backup: `daily-pulse-native/.backup-prespeech/`. Runtime NOT verifiable here (no device) — test on phone.
- Prior built bundle: **versionCode 102 / versionName 62** (2026-08-02) — adds **RECORD_AUDIO + MODIFY_AUDIO_SETTINGS** for mic/dictation, **plus `<uses-feature android:name="android.hardware.microphone" android:required="false"/>`** so NO devices are dropped (verified .apk shows `uses-feature-not-required: microphone`). Keeps native alarms. File: `store/assets/DailyPulse.aab`. **⏳ Upload this to closed testing** — testers get an in-app update; only native changes need a re-upload (web pushes are automatic).
  - History: 100/60 was the first uploaded build. 101/61 (mic, but WITHOUT the optional-feature flag) was uploaded → Play warned it dropped ~20 mic-less devices (6 phones/11 tablets/3 TVs, ~0%). Refixed as 102/62 with the mic marked optional → that warning is gone; user should **Discard the 101 draft** and upload 102.
  - Native project `daily-pulse-native/` is NOT under git (regenerable from Capacitor; loads the remote GitHub Pages URL, so a rebuild only ships manifest/version changes). versionCode lives in `android/app/build.gradle`.
  - ⚠️ Mic caveat: RECORD_AUDIO is declared, but I couldn't test on a real device. Capacitor's WebView *should* grant getUserMedia once the OS permission is held; if the prompt doesn't appear, the user enables it manually in Settings › Apps › Daily Pulse › Permissions (the in-app error toast already says this).
  - ⚠️ An earlier upload was the WRONG bundle (old TWA "2 (47)", no native alarms). It was replaced with 100. If a future release shows a low versionCode, re-upload `store/assets/DailyPulse.aab` (rebuild first — see below).
- Declarations done in Console: **Data safety: since 2026-12-27 "collects, optional, not shared"** for 13 types because of Google Drive sync (before: no data; see drive-sync-plan.md ▸ Data safety form); **Advertising ID = No**; **Full-screen intent = core functionality "Other"** (NOT "Alarm clock" — declaring a tracker as an alarm clock is a misdeclaration risk; so FSI is NOT pre-granted on Android 14+, alarm still fires as a high-priority notification and users can enable full-screen manually). **Category = Productivity**.
- **assetlinks/SHA-256 NOT needed** — that was only for the abandoned TWA approach. Capacitor loads the site in a native WebView (always fullscreen). The `.well-known/assetlinks.json` in the repo is harmless leftover.

## Immediate next steps (to actually launch)
1. **Submit the closed-test release for review** (0 errors; the "no deobfuscation file" warning is harmless — we don't obfuscate). Google reviews first release: hours–2 days.
2. **Add ≥12 testers** — Test and release ▸ Testing ▸ Closed testing ▸ your track ▸ **Testers** tab → email list (12 real Google accounts) + share the opt-in link. They must stay opted in **14 continuous days**.
3. After 14 days → **Apply for production** → answer the closed-test questions → Google review → live.
4. Verify the "Finish setting up your app" checklist is all green (privacy policy, content rating=Everyone, target audience 18+, store listing, category, contact).

## Store listing content (all prepared)
- App name: **Daylog: Habit Tracker & Mood**. Short/full description + data-safety answers: `store/play-listing.md`.
- Privacy policy URL: `https://kishore2494.github.io/daily-pulse/privacy.html`
- Website URL (for Console contact): `https://kishore2494.github.io/daily-pulse/landing.html` (the marketing landing page).
- Graphics in `store/assets/` (committed to git except the binaries):
  - `feature-graphic.png` 1024×500 · `screenshot-1..5-*.png` 412×820 (≤2:1) · `tablet-1..3.png` 1920×1200 (upload the SAME 3 to BOTH 7-inch and 10-inch slots) · app icon `icons/icon-512.png`.
  - `DailyPulse.aab` / `DailyPulse.apk` — git-IGNORED (rebuildable), sit in `store/assets/` on disk.

## Rebuild the bundle (if needed)
```
cd daily-pulse-native/android
# bump versionCode ABOVE the last uploaded (currently 100) in app/build.gradle
JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home" ./gradlew bundleRelease assembleRelease
cp app/build/outputs/bundle/release/app-release.aab ../../daily-pulse-app/store/assets/DailyPulse.aab
cp app/build/outputs/apk/release/app-release.apk  ../../daily-pulse-app/store/assets/DailyPulse.apk
```
Verify it has native alarms: `aapt dump xmltree DailyPulse.apk AndroidManifest.xml | grep -iE "AlarmActivity|USE_FULL_SCREEN_INTENT"`.

## Decisions locked
- **Free launch.** Later: optional cloud sync = Google sign-in + Cloudflare blob sync, pay-what-you-want sub — see roadmap. Sync/accounts = the premium feature. The Sheet sync card shows only when a syncUrl is set (`SHOW_SYNC = !!s.syncUrl` in renderSettings).
- Feedback: email field removed; posts to owner-only `Feedback.gs` sheet.

## Still on the USER (only they can do)
See roadmap.md ▸ User action items (Code.gs / Feedback.gs deploy, keystore back-up, real-phone alarm test).


## 🚨 REJECTION-RISK AUDIT (2026-08-18) — do these before submitting
Audited the shipping bundle (106/66) against Play policy. Findings and status:

| # | Risk | Severity | Status |
|---|---|---|---|
| 1 | **PACKAGE_USAGE_STATS** is a *restricted* permission. Play requires (a) a **prominent in-app disclosure BEFORE** the request, (b) the policy page to disclose it, (c) core-functionality use only. Missing = likely rejection. | HIGH | ✅ FIXED v117 (pre-request disclosure sheet w/ Not-now/Continue; native request only after consent; silent syncs never prompt) |
| 2 | privacy.html had **zero mentions** of screen time / usage access / microphone / health data (predated those features). Mismatch between declared behaviour and app behaviour = rejection + Data-safety violation. | HIGH | ✅ FIXED v117 (new "Device permissions" + "Health-related data" sections) |
| 3 | **Permissions declaration form** in Console must be filled for SCHEDULE_EXACT_ALARM + USE_FULL_SCREEN_INTENT (already answered "Other") and now **usage access** if asked. | MED | ⏳ USER: re-check "App content ▸ Sensitive permissions" after uploading 106 |
| 4 | **Data safety form** must stay accurate: until 2026-12-27 "collects no data / shares no data"; since then it declares what Google Drive sync sends (`store/data-safety-2026-12-29.csv`). | MED | ⏳ USER: re-verify, no change expected |
| 5 | **Health & Fitness category = avoid.** Personal dev accounts get extra scrutiny; keep **Productivity**. App makes no medical claims (now stated in the policy too). | MED | ✅ Documented; keep Productivity |
| 6 | RECORD_AUDIO: mic is foreground-only, user-initiated, marked `required=false`. Must be explained in the listing/policy. | LOW | ✅ FIXED v117 (policy) |
| 7 | Duplicate/misleading title: an identical "Daily Pulse" already exists in Health & Fitness. | MED | ⏳ Resolves with the rename (in progress) |
| 8 | targetSdk 36, minSdk 24, signed, no obfuscation → the deobfuscation warning is benign. | NONE | ✅ Fine |

**Review-notes text to paste in Console (helps a human reviewer approve fast):**
> Daylog is a private, offline personal-tracking app. There is no login — all
> functionality is available immediately. Usage access (PACKAGE_USAGE_STATS) is used
> only for the app's optional digital-wellbeing feature: it shows the user their own
> daily screen time on-device and charts it against their mood. The user sees a
> prominent in-app disclosure and must explicitly opt in; the value never leaves the
> device. The microphone is used only while the user taps the on-screen "Speak"
> button to dictate a journal entry, via Android's own speech service. No data is
> collected, transmitted, sold or shared. Not a medical app; no health claims.

## PRODUCTION CHECKLIST (109/69 rolled out 2026-08-22; applying for production)
1. Store listing: **upload the v92 screenshots** (`store/assets/screenshot-1-log…5-streak.png` + `tablet-1..3.png` to BOTH tablet slots) — old ones show the pre-icon design.
2. Verify latest closed-testing build is the one to promote (currently 103/63 with the speech plugin).
3. Re-check "App content": data safety (no collection — still true), ads (none), target audience, privacy policy URL live.
4. Landing page: swap "coming soon" pill → Get-it-on-Google-Play badge after approval.

### Draft answers for Google's production-access questions
- **How did you recruit testers?** "12+ personal contacts (friends/colleagues) recruited directly; they installed via the closed-testing opt-in link and used the app daily as their personal life tracker."
- **How did you collect feedback?** "In-app feedback form (opens the developer's email), plus direct chat messages. Feedback was triaged into a public changelog; ~40 improvements shipped during testing."
- **What did you change based on testing?** "Testers reported: unclear navigation → rebuilt as a fixed 5-tab bar + side menu; manual data entry duplication → time-tracker now auto-fills sleep/deep-work; export/PDF not working on-device → replaced with share-sheet + in-app PDF generation; voice typing not working → added a native speech plugin; plus dark/light theme fixes, streak rewards, and data-loss/stability fixes found via automated audits."
- **Who is the app for?** "Adults who want a private, offline-first daily life tracker (mood, habits, time, workouts, journaling) with all data stored on-device."
- **Expected installs?** modest/organic — personal-productivity niche, no ads.

## When the app goes live
- Swap the landing page's "Coming soon to Google Play" pill for a real **Get it on Google Play** badge + set `product.play_url`.

## Build 113 / versionName 73 — ready, not uploaded (2026-08-27)

Adds `SharePlugin.java` (`DaylogShare`), which is what lights up one-tap share for the
generated cards. Built and verified:

- `app-release.aab` 4.2MB, `app-release.apk` 4.3MB — staged at `~/Documents/p/Daylog-113-share.*`
- Signing cert SHA-256 `144d1f76…d728` — the SAME key as the installed build, so a sideload
  upgrades in place and preserves data
- `SharePlugin`, `shareImage` and `DaylogShare` confirmed present in the built dex, not just
  in the source tree

**Blocked on one thing before upload: the Play Console Health apps declaration.** The app
reads Health Connect, so the declaration is mandatory. This blocked 112 too.

**112 was never uploaded** and is superseded — go straight to 113.

The listing copy deliberately does not mention sharing. Generation ships over the web and is
already live at v190; delivery needs THIS build. Do not promise a share sheet the installed
app cannot open. Add that paragraph once 113 is live and tested.

## Build 117 / versionName 77 — built and device-tested, NOT uploaded (2026-10-30)
First build carrying `BillingPlugin` (`DaylogBilling`), the native half of the v246 tip jar.
Confirmed in the dex: 117 has it, 116 (then live) does not — so **no donation can happen for
anyone until 117 is live**. The manifest gains `com.android.vending.BILLING` (billing 7.1.1).
- Staged: `~/Documents/p/Daylog-117.aab` (4.72 MB, for Play) and `Daylog-117.apk` (4.91 MB).
- Upload key `144d1f76…d728` = 116's upload key, so Play will accept it. The copy installed on
  the user's phone is **Play-signed** (`9feb77ab…`), so a local build can never `install -r` over
  it — testing was done side-by-side with a temporary `.sidetest` applicationId (reverted).
- Device-tested on Realme RMX3231 (Android 11): launches, renders, no plugin errors, entries
  survive force-stop. Billing itself was NOT testable: it needs a Play-distributed build and
  live products.
- **Donations stay invisible (by design) until, in Play Console:** a payments profile is linked;
  one-time products `daylog_tip_small`, `daylog_tip_medium`, `daylog_tip_large` and subscription
  `daylog_support_monthly` exist with those exact IDs and are **active**; 117 is live on a track.
- Two entry points: `maybeAskForTip()` after a celebration is dismissed (≥14 logged days, max 2
  asks a month apart, never after giving), and since v248 a **Support Daylog** row in Settings
  (`tipOpen()`, Play app only — no plugin, no row; doesn't count as an ask; toasts if Play
  returns no products).
- Uploads have always been manual in Play Console; there is no API publishing pipeline.

## Build 118 / versionName 78 — supersedes 117 (2026-10-31)
Play Console **refused 117**: "uses Play Billing Library 7.1.1 and must update to at least 8.0.0".
118 moves to `billing:8.3.0` (newest 8.x; 9.x exists but is not required). Billing-8 changes made
in `BillingPlugin.java`: `enablePendingPurchases(PendingPurchasesParams…enableOneTimeProducts())`
replaces the removed no-arg form; `queryProductDetailsAsync` now yields a
`QueryProductDetailsResult` (`.getProductDetailsList()`); added `enableAutoServiceReconnection()`.
Staged `~/Documents/p/Daylog-118.aab` (4.75 MB); dex contains `QueryProductDetailsResult` and
`DaylogBilling`; upload key `144d1f76…d728`. Not device-tested (phone was disconnected).
The "no deobfuscation file" warning is expected — R8 is off (see app/build.gradle).
An uploaded versionCode can never be reused, so a rejected build always means a bump.
Published on Play (date: Kishore to confirm).

## Merchant setup (2026-10-31)
- Developer account: personal, ID `5724262917689037597`, owner/developer email
  `akishorekumar2494@gmail.com` (use it as the support email). Console:
  `https://play.google.com/console/u/0/developers/5724262917689037597`.
- Payments profile linked: "Individual profile for Play" (8366-7427-2294), not the Cloud one.
  Public merchant name **Daylog**, category Computer Software, statement name DAYLOG.
- Account group created (no other accounts) for the **15% service fee**; terms still to accept.
- BillDesk PA-CB KYC **not started** — until done, only India can pay.
- Earning money makes the legal address public on Play. A personal account's legal address is
  ID-verified, so it is not a free-text field to swap.
- Products CREATED and active (Kishore, 2026-10-31): one-time `daylog_tip_small` ₹49,
  `daylog_tip_medium` ₹99, `daylog_tip_large` ₹299 (purchase option ID `buy`, backwards
  compatible), subscription `daylog_support_monthly` base plan `monthly` ₹49, no offers.
  Donations are live for Play installs now that build 118 is published.
