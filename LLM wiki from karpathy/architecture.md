# Architecture

## Stack
Vanilla HTML/CSS/JS — **no framework, no build step**. Three core files in `daily-pulse-app/`:
- `index.html` — shell: topbar, one empty `<section class="screen" id="s-*">` per screen, `<nav id="nav">`, alarm overlay, onboarding overlay, toast. Screens are filled by JS.
- `app.js` (~14,600 lines) — everything: storage, screens, sync, native bridges. Single file, section-commented (`SCREEN: …`).
- `styles.css` (~2,480 lines) — "dark instrument panel" theme (Sora + DM Sans, glassy nav, gradient accents, glow + grain background). Revert-safe: `git checkout pre-ux-v40 -- styles.css`.
- `deskday.js` — My day, the wide page a computer opens on (from 1180 px). See features.md ▸ My day.
- `desk.js` + `desk.css` — the computer and big-tablet layout (sidebar, card columns, install, keys). The CSS only loads its rules at 760×480 px and up. See features.md ▸ Desk.
- `drive.js` + `drive-media.js` — Google Drive sync: days and the Sheet, then photos, videos, voice notes and recordings. See drive-sync-plan.md.
- `sw.js` — network-first service worker + cache-bust on `controllerchange`. Bumped by `tools/bump.sh` — see gotchas.md ▸ Deploy / git.
- `manifest.webmanifest`, `icons/`, `guide.html` (how-to), `privacy.html`, `google-apps-script/Code.gs`.

## Data model — local-first

Everything is `localStorage`, one key per store, all prefixed `dp.`. There is no server.
**The one exception (v251):** photos and voice notes live in IndexedDB (`daylog-media`, store
`media`), because one photo is bigger than localStorage's whole budget. They are in no `dp.*`
key, are never synced to the Sheet, and reach the backup file as `_media` (see `BACKUP_EXTRA`
and features.md ▸ Photos & voice notes). **75 keys** as of v253, totalling ~17 KB on a store with two weeks of
sample data — about **0.3% of the typical 5 MB origin quota**.

### How a read and a write actually work

```js
// read  — always via safeParse with a typed fallback, so a corrupt value degrades to empty
entries() { return safeParse(localStorage.getItem('dp.entries'), {}); }

// write — always via safeSet, which RETURNS FALSE on quota failure
saveEntries(e) { const ok = safeSet('dp.entries', JSON.stringify(e)); pushState(); return ok; }
```

Two rules the whole app depends on:

1. **`safeSet` returns a boolean and callers must honour it.** localStorage throws
   `QuotaExceeded` on a full phone. Before this existed the app showed "Saved 🎉" over a write
   that never landed. Any code path that tells the user something was saved has to check.
2. **`safeParse(raw, fallback)` never throws.** A truncated or hand-edited value returns the
   fallback shape (`{}` or `[]`) rather than crashing the render.

Every save calls `pushState()` — the debounced (1.2 s) multi-device push.

### The two storage shapes

Everything is one of exactly two shapes, and which one is chosen matters:

**Date-keyed object** — one record per calendar day, key `YYYY-MM-DD`:

```json
"2026-08-30": {
  "mood": 5, "energy": 7, "sleepHours": 7.23, "deepWorkHours": 1.6,
  "tasksDone": 3, "tasksPlanned": 3,
  "journal": "Too much scrolling today, need to cut down #digital",
  "habits": { "workout": false, "meditation": false, "healthyFood": true },
  "updatedAt": "2026-08-30T18:04:11.220Z"
}
```

Used by `dp.entries`, `dp.gym`, `dp.health`. Chosen because a day is the natural unit and
because it makes the sync merge *field-level*: two devices editing the same day keep both
sides' fields, and `habits` merges key-by-key so a tick can never be lost.

**Array of records with an `id`** — one item per thing, ordered:

```json
{ "id": "ts1786903440000", "act": "sleep",
  "start": 1786903440000, "end": 1786930860000, "upd": 1786905000000 }
```

Used by `dp.timelog`, `dp.tasks`, `dp.notes`, `dp.plans`, `dp.projects`, `dp.fintx`,
`dp.finaccts`, `dp.finmarks`, `dp.reminders`, `dp.events`, `dp.docs`, and every config store.
Times are **epoch milliseconds** in the time log (a block can cross midnight, so a date string
cannot hold it) and **`YYYY-MM-DD` strings** everywhere a thing belongs to a day.

Ids are `<prefix><Date.now()>` with a collision suffix (`ts1786…-1`). The suffix is not
cosmetic: every lookup in app.js is `list.find(x => x.id === id)`, so a duplicate id makes an
edit or delete hit the wrong record.

### Money is stored as integers

`dp.fintx` amounts are **integer minor units** (paise), never decimals. A hundred 10-paise
entries sum to exactly `1000`; the same sum in floats gives `9.99999999999998`. `parseAmt()`
converts on the way in and returns **`null` on unparseable input — a failure, never 0** —
and `finFmt()` converts on the way out.

### Derived, never stored

The single most important principle. These are computed on every render and never written:
balances, net worth, streaks, progress percentages, award eligibility, all insights, all
charts. Storing them means two sources of truth that drift; deriving them means a corrected
calculation fixes history retroactively and nothing can disagree.

The exceptions are deliberate and each has a reason:
- `dp.awards` — the *earned date* ledger. Derivable state can be re-derived; the moment you
  earned something cannot, and the ledger is what stops an award being revoked.
- `dp.health` — a cache of Health Connect readings, because the sensor is not always readable.
- `dp.pomohist`, `dp.finmarks` — point-in-time facts with no other source.

### Current key list (v253)

| Group | Keys |
|---|---|
| Daily records | `entries`, `gym`, `health` |
| Lists | `tasks`, `notes`, `plans`, `docs`, `events`, `reminders`, `timelog`, `timeacts`, `timebox`, `waves`, `goals`, `projects`, `milestones`, `exercises` |
| Money | `finaccts`, `fintx`, `finmarks`, `finbudget`, `fincats`, `finset` |
| Meals (unreleased, 2026-11-15) | `meals`, `meallib`, `mealshop` — all three LIST_SYNC (see features.md ▸ Meals) |
| Config | `habitcfg`, `actcfg`, `deepcfg`, `gymcfg`, `gymgroups`, `daycfg`, `corecfg`, `navcfg`, `logsec`, `pomo`, `settings` |
| Ledgers / caches | `awards`, `awardsInit`, `pomohist`, `pjnames` (deleted-project name tombstones), `actnames` (deleted-activity names), `gapskip` |
| Sync stamps (install state, BACKUP_EXCLUDED) | `listAt`, `listDel`, `timelogDel`, `gymAt`, `sheetScript` (Sheet script version per link), `sheetHas` / `linkWas` / `driveWas` (who has met whom, drive-sync-plan.md ▸ Joining), `copies` (list of kept copies) |
| Per-device prefs | `cardratio`, `hapticsOff`, `moodMeterOff`, `nudgeOff`, `ringOff`, `throwbackOff`, `alarmSound` |
| Bookkeeping | `touched` (last-write ms), `onboarded`, `toured`, `whatsnew`, `lastBackup`, `backupNudge`, `quotaWarn`, `sampleMeta`, `errlog`, `pausedAct`, `pausedPid`, `usageDisclosure`, `exactAsked`, `alarmHealth`, `freshSeen`, `celeb` (one full-screen celebration a day), `tip`, `rateAsk`, `playNudge`, `mediaWipe`, and migration flags (`logsecMigrated`, `moodInputMigrated`) |

`dp.health` is deliberately **absent from the sync payload** — Health Connect readings never
leave the device, and the Play Data Safety answer depends on that staying true. There is a
test that fails if any health reading appears in a push.

`dp.trips` (GPS trips, built 2026-12-08, native build 125) is **also absent from the sync payload** on
purpose: where you went does not belong in a Sheet cell. It is in `BACKUP_KEYS` (the backup file has it);
`dp.tripLive` (a browser trip still recording) is `BACKUP_EXCLUDED`. Tests in unit.js check both. If a
future version syncs trips, the Play Data safety answers for Location must change first.

### Backup / export format

`exportData()` walks `BACKUP_KEYS` and produces one flat JSON object — key without the `dp.`
prefix, value already parsed:

```json
{ "entries": { "2026-08-30": { … } }, "timelog": [ … ], "fintx": [ … ], "settings": { … } }
```

`importData()` writes each key straight back. Anything not in `BACKUP_KEYS` is not in the
backup, which is why adding a store means editing that list.

**Four lists must stay in sync — edit ALL of them when adding a store:**
1. `pushState()` payload — what goes to the Sheet
2. `applyRemoteState()` merge — how it comes back. Lists with ids (`LIST_SYNC`: tasks, notes,
   plans, projects, reminders, exercises, timeacts, events, docs, timebox, goals, finaccts,
   fintx, finmarks) merge **item by item** (`mergeList`, since v253); settings-like stores
   (`CFG_SYNC`: habitcfg, actcfg, deepcfg, gymcfg, corecfg, daycfg, gymgroups, navcfg, pjnames,
   finbudget, fincats, finset) sync whole, **each by its own change time** (`dp.cfgAt`, since v277; devices that never met put
  them together first, see drive-sync-plan.md ▸ Joining):
   save them through `cfgSave()`, which stamps only while a sync link is set (like `dp.touched`) and, since
   v281, stamps `max(now, last + 1)` so a phone whose clock runs behind still wins with its later edit, so
   a new phone's pre-link defaults never beat the Sheet. Unstamped on both sides, or from an older
   app, falls back to newest-device-wins; entries / gym / timelog merge per record; `awards` and `gapskip`
   **union**, because a stale second phone must never be able to un-earn an award. A new list
   with ids goes in `LIST_SYNC` and is saved through `listSave()`, never raw `safeSet`.
   **Read before write (v282):** a link set on this phone (onboarding restore or Settings ▸ save)
   is held in `dp.pullFirst`; `pushState` sends nothing for that link until one pull has succeeded
   (the Sheet's `saveState_` replaces `_State` whole, so an empty fresh phone could wipe it).
   "Push all" clears the hold on purpose. Links set before v282 never get the flag.
3. `BACKUP_KEYS` — export / import
4. `reloadCfg()` if it is a customization config

Plus `google-apps-script/Code.gs` if it needs a human-readable Sheet tab.

## Multi-device sync (optional)
Two carriers for the same state, one at a time per device: the Google Sheet script (below) and Google Drive (`drive.js`, see drive-sync-plan.md, in testing).
`syncState(touched)` builds the state, `applyRemoteState()` merges it, `syncOn()` says whether either is on. A new store that should sync goes into
`syncState` and then travels with both.
Photos, videos, voice notes and recordings travel only with Drive (`drive-media.js`), item by item, with their list in IndexedDB `daylog-drive`. Code that walks
`_media` or `_recs` must expect stand-ins with `cloud: 1` and no `blob`: skip them where the file itself is needed.

The Google Sheet **link is the login**. `google-apps-script/Code.gs` is a Web App (Execute as Me, access Anyone). Full-state snapshot chunked into a hidden `_State` tab (cut by `cut_()` only where neither side is a character Sheets changes — see gotchas); pulled via **JSONP** (`pullState`) to dodge CORS; pushed via `no-cors` POST (`pushState`, debounced 1.2s). Readable tabs also written: `Log`, `Time Log`, `Events`, `Articles`, `Notes`, `Reminders`, `Feedback`. **When Code.gs changes, the user must re-paste it and redeploy a new version** — the Sheet's Log columns are FIXED, so brand-new custom fields sync between devices but don't auto-create Sheet columns.

### Day fields other screens fill in, and the time summary (v257, v263)
- `ENTRY_AUTO` (timeSummary, workoutsDone, workoutDetail) carry their own stamps `autoAt[field]`
  (`entryAutoSet`) and never move `updatedAt`; `mergeAuto` gives each field to the newer stamp, and
  a newer stamp WITHOUT the field deletes it on the other side.
- `timeSummary` is derived from the time log, so it is re-summed, not just merged: on every local
  time-log save (`syncTimelogNow`, all days with a block plus `_tlDirty`), and after a pull for
  each day whose blocks the pull changed (`timelogChangedDays(before, merged)` → `updateTimeSummary`,
  run after `reloadCfg` so new activity names are used). A day left with no block loses its
  summary, stamped, so the deletion travels. Summaries exist only when a Sheet is linked.

- (branch `sync-fixes`) Every other day field has `fieldAt[field]` (`entryFieldStamp` at save in `DB.putEntry` /
  `liftWrite`, `mergeFields` on pull, unstamped side → its updatedAt). Gym count/list re-derived after a pull
  (`gymRederive`); time-summary dirty days survive a kill in `dp.tlDirty`.

### How lists sync item by item (v253)
- **Stamps at save time.** `listSave(store, list)` diffs against what is stored and records,
  per list, `dp.listAt[list][id]` = when that item last changed and `dp.listDel[list][id]` =
  when it was deleted (kept 90 days). No screen has to remember to do it. A per-session memo
  (`_listSeen`, checked against the stored text) keeps a keystroke from re-serialising the
  list twice: 0.6 → 1.0 ms per note keystroke at 4x CPU with 3 years of data.
- **Merge on pull** (`mergeList`): the later stamp wins an item; an item on one side only is
  new unless a delete record is at least as new as its stamp; an item with **no stamp on
  either side** (older than v253) follows the old rule, the side that saved last, because
  "missing" could still mean "deleted by an older version". The side that saved last sets
  the order; the other side's new items go after the item they followed there.
- **Older app versions:** a pushed state without `listAt` gets the old whole-list adoption.
- **The Sheet is behind:** a pull that brings nothing new still pushes when this phone holds
  something the Sheet's copy lacks (`remoteBehind`: entries, time log, lists). Compared with
  `canonJSON` (sorted keys), or two phones with different key orders would push in turn on
  every open.
- **Restore** (`listIds` before, `listRestored(before, backupTime)` after): an item the
  backup changed or brought back is stamped at the BACKUP'S time (`_at` in backups from the unreleased build (on origin after v253)
  on; the newest day or time block inside an older one; 1 with neither), so an edit made
  anywhere after the backup still wins and the backup beats what is older. An item the
  restore left unchanged keeps its stamp. An item this phone deleted since the backup is
  stamped just past that delete and the record dropped. (v253 stamped everything "now", so a
  backup restored on a new phone rolled back later edits on every phone — review 5.)
- **A list adopted whole** from an older app's save (no `listAt` in the remote): `adoptList`
  stamps changed items at that save, keeps an item whose stamp is newer than that save (the
  old phone cannot have seen it), and drops the rest with NO delete record — the other v253
  phone brings a dropped item back. A resurrected delete beats a lost addition; both are
  rollout-only (old phones update on next open).
- Backups carry `_at` (export time) and `_stamps` (listAt/listDel); restore uses each item's
  own stamp, `_at` only when the file has none. A restore overrides delete records this phone
  holds (trade-off, see `listRestored`).
- **Time-block delete records** expire after 90 days in the merge too, not only in
  `timelogForget`; otherwise the other phone sent each dropped record back, with a push.
- `dp.listAt` / `dp.listDel` are install state: in `BACKUP_EXCLUDED`, sent with every push.

### The pull itself (unreleased, on origin after v253)
- **Script version.** Code.gs answers a pull with `callback(state, {script: SCRIPT_VERSION})`.
  The app records `{url, v}` in `dp.sheetScript` (v1 when the second argument is missing, i.e.
  a copy pasted before versions) and compares with `SHEET_SCRIPT` in app.js. Raise BOTH when
  Code.gs changes; `tools/check-sheet-script.mjs` fails if they differ. Old copy → one toast,
  a marked Backup & restore row, and the update steps in the sync card (`sheetScriptOld`).
- **Failure reasons.** `pullState(done)` → `done(ok, why)` exactly once; `why` is `offline`,
  `unreachable` (script did not load), `unreadable` (loaded but never called back, or the
  merge threw — logged to `dp.errlog`) or `timeout` (`PULL_WAIT`, 30 s). `syncFailMsg(why)`
  is the user wording. While a pull is open (`_pullsOpen`), a bare "Script error." does not
  raise the crash sheet — it is the pull's failure. A failed Sync now does not push.

## Every app is a shell (rule from Kishore, 2026-12-26)
Android, Windows, Mac, Linux and any later app work the same way: the app on the device is only a capsule, and its whole interface comes from the live
web app. So one web deploy updates every platform, and no screen is ever built twice.
- **Android:** the Capacitor shell below. Native code only for what a web page cannot do (alarms, Health Connect, billing …).
- **Windows, Mac, Linux:** the web app installed from the browser (features.md ▸ Desk). It already works this way.
- If a computer ever needs its own installer, it must be a thin window that opens the live address, never a bundled copy of the interface.

## Native shell (Android)
Two wrappers exist; **Capacitor is current**:
- `daily-pulse-native/` (Capacitor) — loads the live site remotely (`server.url`), so web pushes update the app instantly. Adds native plugins: `@capacitor/local-notifications`, `@capacitor-community/speech-recognition`, and custom Java plugins `FullScreenAlarmPlugin` (lock-screen alarms), `SharePlugin`, `BillingPlugin`, `TimerNotifPlugin`, `HealthConnectPlugin` (+ `BootReceiver`, re-arms alarms after reboot). This builds the `.aab` for the Play Store.
- `daily-pulse-android/` (older TWA/Bubblewrap) — superseded; keep only for `android.keystore` + `keystore-password.txt` (the shared signing identity — back these up, never lose them).

**Google sign-in for Drive (build 134, 2026-12-26):** `DriveAuthPlugin` (JS `Capacitor.Plugins.DriveAuth`) only fetches the Google pass from Play services;
all Drive requests stay in `drive.js`. See drive-sync-plan.md ▸ step 2.

**GPS trips (build 125, 2026-12-08):** `TripPlugin` (JS `Capacitor.Plugins.DaylogTrip`) + `TripService`, a
foreground service of type `location` (permissions `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`,
`FOREGROUND_SERVICE_LOCATION`; deliberately **no** `ACCESS_BACKGROUND_LOCATION`: it is started only from a tap
while Daylog is on screen, which keeps while-in-use access for the whole trip). `LocationManager.GPS_PROVIDER`
at 1 s / 0 m (no Play services; no distance threshold, because one would make "standing still" look like "no
signal"); every fix appended to `<filesDir>/trips/<id>.csv` (`t,lat,lon,acc,alt,spd`) with `<id>.json` meta
(written .tmp + rename); fsync every 30 fixes. Notification 914 on channel `dp_trip` (chronometer, distance,
Stop; re-posted if swiped on Android 14), notice 915 when it stops by itself (12 h cap, Android, write error).
START_NOT_STICKY; a trip whose process died is closed as `killed` at the next `status()` and saved by the web
side then. All engine work runs on one HandlerThread. `files/trips/` is excluded from Auto Backup and device
transfer. The web side deletes a file (`discard`) only after the trip is in `dp.trips`. API list: top of
TripPlugin.java; web side: app.js `TRIPS` block; Play form: `store/play-fgs-location-125.md`.

**Screen time by app (build 126, 2026-12-08):** `HealthConnectPlugin` (JS `Capacitor.Plugins.HealthConnect`) gains
`screenTimeApps({date})` → `{date, totalMs, screenTimeMinutes, hours[24], unlocks, unlockSource 'keyguard'|'screen',
screenOns, firstUseMin, lastUseMin, apps:[{pkg, label, cat, ms, opens, hours[24]}]}` and `appIcons({pkgs, size})` →
`{icons:{pkg: data URL}}` (≤ 80 per call, 24–96 px, WebP). Both screen-time methods now run one pure-Java engine,
**`ScreenTimeCore`** (no Android imports, so JUnit runs it on the JVM): the same pairing as before (events from 6 h
before midnight; RESUMED/PAUSED/STOPPED per activity; screen-off ends every open stretch; home screens and systemui
excluded), clipped to the day and split into local hours (DST-safe bounds), per app. So
`screenTimeForDay`'s number is unchanged and the apps add up to it (JUnit: 300 random event streams against a copy
of the old code). Unlocks = KEYGUARD_HIDDEN (18), else SCREEN_INTERACTIVE (15) on phones without a lock screen.
Opens = coming to an app from somewhere else (same app again within 2 s = same visit; home screen or screen-off in
between = new open). First use from 04:00 on; last use read on to 04:00 next day (`tailEnd`), so it can pass 1440.
`label` = PackageManager label, `cat` = `ApplicationInfo.category` name (API 26+). Manifest `<queries>`: intents
MAIN+LAUNCHER and MAIN+HOME (names/icons of launcher apps + finding home screens on Android 11+); **no
QUERY_ALL_PACKAGES**, no new permission, no new foreground service. Build 126 = 125 + this + face unlock
(`BiometricPlugin` STRONG|WEAK), versionCode 126 / "86".

**Screen time stores (web, app.js `SCREEN TIME` block):** `dp.apps` = `{date: {t: s, a: {pkg: [s, opens, hours?]},
o: [s, opens, n]?, h, u, us, f, l, at}}` — top 60 apps a day (rest summed into `o`), hours = 24 chars of minutes
in `0-9a-zA-Z` (per app only from 5 min, dropped after 120 days); `dp.appmeta` = `{pkg: {l: name, c: android cat}}`
(names survive an uninstall); `dp.appcat` = `{pkg: category}` (your choices); `dp.appicons` = `{pkg: data URL}`
(≤ 64). apps/appmeta/appcat/usageApps are in `BACKUP_KEYS` (usageApps also a flag key), appicons in
`BACKUP_EXCLUDED`; **none is in the Sheet sync** (unit test checks `pushState`). Settings ▸ Storage counts them
under Health. Size: the seed's 45 days × 24 apps = 57 KB; per-app hour strings are most of it, hence the 120-day cut.

**App time of the other devices (`devices.js`, 2026-12-27):** `dp.devapps` = `{device: {t, n, k: phone|tablet|mac|win|pc, d: {date: record as in dp.apps}, m: {pkg: [name, category]}}}`,
at most 8 devices, 92 days and 30 apps a day each; `dp.appsShare` = '1'/'0' (this device's answer), `dp.appcatAt` = when a category last changed. None is in a backup.
A computer program answers through `window.DaylogDesktop = {kind: 'mac'|'win', version, apps(date), setCounting(on)}`; its app ids become `mac.<bundle id>` / `win.<file name>`.

**Band data (build 127, 2026-12-10, NOT uploaded):** `androidx.health.connect:connect-client` 1.1.0-alpha07 →
**1.1.0** (`variables.gradle`; needs compileSdk 36 + AGP 8.9.1+, both already true; record constructors now take a
`Metadata`, `TemperatureDelta.inCelsius`). `HealthReader.kt` keeps the base six permissions (`PERMS`) and adds a
separate `BAND` set: READ_RESTING_HEART_RATE, READ_HEART_RATE_VARIABILITY, READ_OXYGEN_SATURATION,
READ_RESPIRATORY_RATE, READ_SKIN_TEMPERATURE (only when `client.features` says FEATURE_SKIN_TEMPERATURE is
available), READ_ACTIVE_CALORIES_BURNED, READ_VO2_MAX (all in the manifest). Plugin methods:
`requestBandPermissions()` and `bandPermissionState()` → `{supported, types[], granted[], sleep}` (keys
restingHeartRate, hrv, spo2, respiratoryRate, skinTemp, activeCalories, vo2Max); `openHealthSettings()` (API 34+:
the app's page in Health Connect permissions, else Health Connect settings); `day({date, band})` also returns
`sleepDeepMin/LightMin/RemMin/AwakeMin` (whenever READ_SLEEP is granted; stages clipped to the night window
d-1 18:00 → d 14:00, from the one data source with the most staged sleep; awake = AWAKE + AWAKE_IN_BED +
OUT_OF_BED) and, only with `band: true` and the type granted, `restingHeartRate` (day average),
`hrvRmssdMs`, `spo2Pct`, `respiratoryRate` (night average, else day), `skinTempDeltaC`, `activeCaloriesKcal`
(day total), `vo2Max` (latest that day); `null` when missing. The base `requestHealthPermissions` is unchanged, so
existing users see no new sheet. JS detects build 127 by `typeof plugin.requestBandPermissions === 'function'`.
Build 127 = 126 + this, versionCode 127 / "87".

Because the shell loads the remote URL, **web-only features need no rebuild** (they reach the installed app on next open). Only native-code changes (new plugin, permission, icon) need a Gradle rebuild with JDK 21 (Android Studio's JBR).

## Deploy
Two GitHub repos, both GitHub Pages, both owned by personal account **kishore2494** (git keychain defaults to work account kishore-FP — see gotchas for the push helper):
- `kishore2494/daily-pulse` → **production** URL. Push here for stable releases.
- `kishore2494/jurnal-app` → **dev** URL. First/original repo.
Git remotes in `daily-pulse-app/`: `origin` = jurnal-app, `prod` = daily-pulse. Release = `tools/bump.sh`, then `tools/deploy.sh --tag`.
