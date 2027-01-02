# Daylog — Wiki Index

One-line catalog of every page. Start here.

> **Running test (29 Dec 2026 to 29 Jan 2027): the Play title.** Change nothing on the store page. How to read it, the dates and the rule: `~/Documents/p/daylog/docs/distribution/title-test/README.md` (private folder). Delete this line after the decision.

- **[architecture.md](architecture.md)** — how the app is built: files, storage keys, sync model, native shell, service worker, build & deploy.
- **[features.md](features.md)** — every screen/feature, its storage key, render function, and how it flows into Stats/sync/backup.
- **[competitors.md](competitors.md)** — teardown of 14 rival trackers: the mechanic behind each, where we already win, what we shipped from it, what NOT to copy.
- **[gotchas.md](gotchas.md)** — hard-won lessons and traps (MIUI, emoji, push auth, keystore, full-screen-intent policy, cache bumps, shared emulator…).
- **[play-store.md](play-store.md)** — Play Store launch status, listing, policy notes, and the exact remaining steps.
- **[roadmap.md](roadmap.md)** — decided-but-not-built work (Google sign-in + Cloudflare blob sync, pay-what-you-want sub, foreground service, feedback endpoint) and open questions.
- [devices-plan.md](devices-plan.md) — app time on Mac and Windows, all devices joined through Drive, the desktop interface: facts, research on funded products, order of work, costs
- [drive-sync-plan.md](drive-sync-plan.md) — one-tap Google Drive sync: what is built (days, Sheet, photos, videos, voice notes, recordings, and the Play app's sign-in in build 134; not switched on), how a device with its own data joins without losing any, the test on the real Google, what Google allows, the Google Cloud project and its client ids, and the wording to change on the day it goes on
- **[recurring-thoughts-plan.md](recurring-thoughts-plan.md)** — steps 1–3 built, 4–5 proposals: what the reel's app Elseself really does, the research on repeating thoughts, five steps for Daylog in order.
- **[small-ai-research.md](small-ai-research.md)** — the small language model: ten uses with the brain science behind them, and what was left out.
- **[small-ai-training.md](small-ai-training.md)** — which model, all comparisons, how it is trained and on what text, how good it is.
- **[small-ai-models.md](small-ai-models.md)** — how a model file reaches phones by itself, what a new model changes, going back, the off switch; the photo file too.
- **[on-device-ai-plan.md](on-device-ai-plan.md)** — the first plan (26 Dec). Step 1 is replaced by the three pages above; step 2, a small writer, became "Your week, told" ([hidden-patterns.md](hidden-patterns.md)).
- **[hidden-patterns.md](hidden-patterns.md)** — "What your days know" and "Your week, told" (Labs, v326): how patterns are found and kept honest, the numbers, how a week becomes a text.
- **[auto-time.md](auto-time.md)** — the Time screen that fills itself in (v327): the three layers, who gets the time, what stays on the phone, how to add a source, what Android build 135 adds.
- **[speech-to-text.md](speech-to-text.md)** — "Write down what I say": recordings become journal text on the device; the recognizer, the files, the queue, Tanglish and English, what Hidden patterns gets.
- [your-words.md](your-words.md) — "Your words" (v333): how you talk, how you think: what the science allows, what was measured, what is built
- [compass.md](compass.md) — Compass (v339): ten questions after Telos, what research says about goals, the line from the days
- **[open-source.md](open-source.md)** — the public repository kishore2494/daylog (GPL-3.0), the edition for F-Droid, how both are built and released, what may go in.
- **[schema.md](schema.md)** — the rules this wiki follows (ingest / query / lint).
- **[log.md](log.md)** — reverse-chronological timeline of changes and decisions.

**Folder:** everything Daylog is in `~/Documents/p/daylog/` (see its CLAUDE.md).
**Current build:** v260 LIVE (2026-11-16: blink fix, greeting on any opening tab) · v259 · native 120 built with R8, NOT uploaded yet (Kishore uploads; notes in store/PASTE-4-release-notes.txt) · v259 = Lift (low-mood support), Meals planner, premium Log hero + visual pass · v256 (UI styles, 2026-11-08) · v255 (UX pass, 2026-11-07 — see log) · was v253 (4 independent reviews' fixes: Log save path, v252, backup/restore, Time tracker; perf; Write photo blocks; note media; lists sync item by item; Sheet script no longer mangles text), LIVE since 2026-11-01 (late night, tag `web-v253`); v252 before it. Code.gs changed too: each user must re-paste + redeploy it (Kishore's own sheet included). Deploy state is in log.md. **v254 LIVE since 2026-11-04 (tag web-v254):** Memories (features.md ▸ Memories) and the 2026-11-02 fixes. Earlier note, now shipped: old-Sheet-script detection and pull failure reasons (see architecture.md ▸ The pull itself); Kishore's word "deploy" is needed to ship them. Version bumps: gotchas.md ▸ Deploy / git.
**Live:** production https://kishore2494.github.io/daily-pulse/ · dev https://kishore2494.github.io/jurnal-app/
- **[backups.md](backups.md)** — where every version lives, how snapshots are made, and the one unbacked file that matters
- **[strava-build.md](strava-build.md)** — the 12 ranked research items, what each shipped as, and the rules they are bound by
- **[distribution.md](distribution.md)** — how people find Daylog: install referrers, in-app share loops, web → Play, SEO pages, and pointers to the ASO proposal and launch drafts
- **[behaviour-audit.md](behaviour-audit.md)** — the six-dimension audit, its scores, what got fixed, and what is still open
- **[~/Documents/p/daylog/docs/retention/](../../docs/retention/)** (outside the wiki) — `baseline.md` and `compare.md`: the five-persona retention study behind the new-version switch (2026-12-08); the feature itself is in features.md ▸ New version switch
