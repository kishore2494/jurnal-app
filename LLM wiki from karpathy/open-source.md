# Open source, and the edition for F-Droid

Kishore's yes: 1 January 2027, "release it under GPL-3.0 and prepare the F-Droid version". GPL-3.0 **only**, not "or later": that is what he agreed to.

## Two repositories
| | [kishore2494/daylog](https://github.com/kishore2494/daylog) | jurnal-app (this one) |
|---|---|---|
| What | the app as others build it: `web/` (the pages), `android/`, `engine/`, `fastlane/`, `fdroid/`, `tests/` | where the pages are worked on: the website, the tests of the web part, the tools, this wiki |
| Local folder | `~/Documents/p/daylog/daylog-open` | `~/Documents/p/daylog/daily-pulse-app` |
| Author of commits | `kishore2494 <kishore2494@users.noreply.github.com>` | as before |

- **Public since 1 January 2027, 07:05.** Every push to `main` there starts its own "build" (11 jobs: engine, three apps, phones and alarms on Android 11, 14 and 15). Things that may go wrong are tried first on a branch of the private `kishore2494/daylog-try` (remote `try`).
- **A version gets its tag there (`v338`) only after the website has the same version:** the tag starts the F-Droid build, and F-Droid takes tags.
- `node tools/open-source.mjs ~/Documents/p/daylog/daylog-open` copies the app's own files into `web/` (the offline list of `sw.js` and what is loaded later); `--check` only compares. Never edit `web/` there. Two things are different in the copy: the feedback mail address is empty (feedback then goes to GitHub issues), and the built engine cores are left out (Gradle puts them in).
- **History:** one commit for each released version, v337 and older, with its real date and a link to the original commit (made once by `docs/release/open/import-history.py`, private folder; it leaves out the mail address, the name and the built cores). F-Droid wants six months of public work and really refuses apps for it; jurnal-app has been public since 14 June 2026.
- The Android code in `daily-pulse-native/` is the same as `android/` there, sorted into `src/main`, `src/foss` and `src/play`. **Play build 137 is the first one built from the open repository** (flavour `play`): its run "build" leaves the unsigned `bundle-play`; `bash daylog-native-backup/sign.sh <run id> 137 daylog` signs it on the Mac with the upload key. The unsigned file of two separate runs is the same, byte for byte. `versionCode`/`versionName` of the Play edition: `android/app/build.gradle`, flavour `play`.

## Two editions from one source
| | `foss` (F-Droid) | `play` |
|---|---|---|
| Pages | inside the app (`https://localhost`) | loaded from the website |
| Google libraries | none | Billing, Review, sign-in for Drive, activity recognition |
| versionCode | web version × 10 (339 → 3390) | 137 and up |

- The build writes `window.DAYLOG_EDITION = 'foss'` into `index.html`; `app.js` has `FOSS`. Everything that differs hangs on it: no rating card, no Travel switch, no Sheet or Drive, no service worker, AI files from the full address, links to the project page.
- **The F-Droid edition asks the network for nothing before a tap.** `tests/screens.mjs` opens every screen on an emulator without Google and fails if a request leaves the app. It found one on the first day: the AI page fetched `speech.json` by itself.
- No word about Google, Play or Drive on any screen: the same test reads them all. A new text that names one needs a `FOSS ?` variant.
- Moving between the editions: Settings ▸ Backup & restore. They cannot update each other, because Google signs the Play app with its own key.

## What an outside look at the code found (1 January 2027)
A second reader went through everything before it was made public. Fixed in v338:
- **A backup file could bring in a Google Sheet link.** The app loads that address as a script, so a prepared file from a stranger could have read the diary. Now a link other than the one already set
  is shown and asked about, and an address that is no Sheet script is never taken over (`backupLink` in `app.js`, tests "restore: a Sheet link …"). In the F-Droid edition `DB.settings()` never has one.
  **Rule: anything in a backup file that makes the app connect somewhere is asked about.**
- **A backup file could put its own HTML on a screen.** What people write is escaped where it is shown; ids, keys, colours, icons, dates and numbers were not, in some 600 places, because Daylog makes them itself.
  An attack with poisoned backups (every text, number and key replaced by a mark) found 47 kinds of fields. Two answers, see [gotchas.md](gotchas.md) ▸ Data from outside: `tameIn` and the Content-Security-Policy.
  `tests/poison-flow.mjs` is that attack, now a test in the online checks ("website pages" ▸ poison).
- **Android's own backup:** see [gotchas.md](gotchas.md) ▸ Android's own backup.
- Feedback in the F-Droid edition opens an issue on GitHub instead of a mail, and says that everybody can read it.
- The guide has lines marked `data-ed="play"`; the build of the F-Droid edition leaves them out.

## No program without its source
`words.js` and `photo-eye.js` each carry two small WebAssembly programs as text (`const CORES = […]`). Until v337 they came from an AssemblyScript file that was nowhere public: in a GPL app that is a part without its source, and F-Droid refuses it. Since v338:
- The source is Rust, `engine/cores` in the open repository; `engine/build.sh` makes `engine/out/cores/*.wasm`. Every function gives the same result as the old one, bit for bit, at the same speed (1,320 random runs).
- Into this repository: `node tools/cores.mjs <that folder>`. In the open one the line stays `['', '']` and `fossPages` in `app/build.gradle` fills it; the build stops if it stays empty.
- `tests/cores.mjs` there compares them with plain JavaScript in every build.
- **Rule: nothing compiled, packed or minified goes into the app without its source beside it or a link to it in CREDITS.md.**
- **Comments are public too.** No quotes of private messages, no folders of our computers, no notes about the store or other apps in code comments; that belongs in this wiki or the private `docs/`.

## The same file wherever it is built
F-Droid can publish the app with **our** signature if its own build gives the same file, byte for byte. It has to be decided before the first request; later it cannot be switched on. The workflow "F-Droid" builds in F-Droid's own container and on a plain machine and compares.
- `vcsInfo.include = false` and `dependenciesInfo` off in `app/build.gradle`.
- **Rust puts a hash of the folder into the names inside a file** when a crate uses another by a path outside its own workspace. The browser engine differed for that reason, although the native libraries (stripped) were equal. `engine/Cargo.toml` makes both crates one workspace; then the folder does not matter.
- `--remap-path-prefix`: the **last** one that fits counts, so the home folder comes first in the list.
- Without `Cargo.lock` F-Droid's scanner stops the build, also for crates without dependencies.

## A release of the open edition
1. The web version is live (deploy as always). Copy with `tools/open-source.mjs`, set `versionCode`/`versionName` of `defaultConfig`, add `fastlane/metadata/android/en-US/changelogs/<versionCode>.txt` (500 characters at most).
2. Commit, push, wait for "build" (unit tests, device tests, every screen, the three AI files downloaded for real, the release opened without a connection).
3. Tag `v<version>`; "F-Droid" runs lint, scanner, build and the comparison. F-Droid finds new tags by itself.
4. **Every tag needs its release, or F-Droid cannot compare and publishes nothing:** `bash docs/release/open/key.sh sign <run id of "F-Droid" on the tag> <version>` (private folder, on the Mac), then `gh release create v<version> Daylog-<version>.apk --verify-tag --prerelease`, run the workflow "Released file" (old, new, sha256 of the new file), and when it is green `gh release edit v<version> --prerelease=false --latest`. The notes of 339 are the pattern (`docs/release/open/release-339.md`). Publishing needs Kishore's yes.
   After a fresh install the mood from the welcome is saved with "Start logging" on its second page, not before.

## Licences
[licences.html](../licences.html) in the app, `CREDITS.md` in both repositories. The one part that was not free, the Focus photos (Unsplash and Pexels licences), was replaced in v338 by photos from Wikimedia Commons; their authors are named in licences.html and `site/focus/CREDITS.md`. A replaced file there needs a new `MEDIA_CACHE` name in sw.js. Anything new must be under a free licence: CC0, CC BY, CC BY-SA, MIT, Apache 2.0, OFL, BSD. **Not** Unsplash, Pexels, Pixabay, NC or ND.
F-Droid marks two things on the app's page: "NonFreeNet" (the AI files come from GitHub Pages) and "TetheredNet" (the street map comes from one fixed server). That is their rule for every app, not a refusal.
