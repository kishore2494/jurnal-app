# Google Drive sync — plan and state

**State 2026-12-27: switched on for the web in v311.** The client id is in `CLIENT` at the top of `drive.js`, so everybody has the switch Settings ▸ Labs ▸ "Google Drive sync (testing)", off until they turn it on.
Steps 1, 2 and 3 are built (`drive.js`, `drive-media.js`, native `DriveAuthPlugin`), and the web part is tested on the real Google with sample data. The Play app shows nothing before build 134:
it needs the native sign-in. **The Data safety form and 134 (production, full rollout) were sent to Google on 2026-12-27, in review.** Step 4 is still plan.
**The Google Cloud side exists since 2026-12-26** (project, consent page in production, three clients: see "The Google Cloud project").
**Joining safely** (a phone full of data connects to a Drive that already holds a Daylog) was made safe on 2026-12-26 and is live since v310
(2026-12-27). v309 and before had the old way.

Kishore asked: instead of the Google Sheet script, one "Connect Google Drive" that makes the Sheet by itself and also keeps
memories, photos, videos, voice notes and recordings. Answer: **yes, it can be done**, free, with no Daylog server.

## What the person does

1. Settings ▸ Backup & restore ▸ **Connect Google Drive** → pick the Google account → Allow.
2. Nothing else. Daylog makes a folder in their Drive and keeps it up to date.

```
Daylog/
  Daylog data          a Google Sheet to read: Days, Time, Tasks, Money, Trips … one tab each
  Daylog sync (Chrome on Mac).json.gz    what the app itself reads to bring devices together, one file per device
  Photos/  Videos/  Voice notes/  Recordings/     named "2026-12-26 17.50 First steps.mp4"
```

New phone or computer: connect the same account and everything comes back, media too. That is the big gain over today: the
Sheet carries no photos, and backup files carry no videos or recordings.

## What Google allows (their docs, read 2026-12-26)

| Point | Fact | Source |
|---|---|---|
| Permission | `drive.file`: Daylog sees only the files it made, never the rest of the Drive. Non-sensitive, no security audit | [Drive scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth) |
| Sheets | the same permission is enough to make and edit our own Sheet | [Sheets scopes](https://developers.google.com/workspace/sheets/api/scopes) |
| User cap | the 100-user cap and the "unverified app" page are for sensitive permissions only | [cap](https://support.google.com/cloud/answer/15549945), [unverified apps](https://support.google.com/cloud/answer/7454865) |
| Name and logo on the consent page | need brand verification: a homepage and privacy page on a domain we own. Without it only the domain shows. **Not settled: whether a github.io address counts** | [branding](https://support.google.com/cloud/answer/15549049) |
| Cost and limits | free; Sheets 60 writes a minute per user; uploads over 5 MB must be resumable | [Drive limits](https://developers.google.com/workspace/drive/api/guides/limits), [Sheets limits](https://developers.google.com/workspace/sheets/api/limits) |
| File ids | `files.generateIds` hands out ids before the upload (max 1000 a call, fine with `drive.file`). Creating with an id that is used answers `409`, so a lost reply cannot make a second copy | [generateIds](https://developers.google.com/workspace/drive/api/reference/rest/v3/files/generateIds) |
| Big uploads | resumable: pieces are multiples of 256 KB, the address lives one week, `308` + `Range` says how much arrived, `404` = address over | [uploads](https://developers.google.com/workspace/drive/api/guides/manage-uploads) |
| Free space | `about.get` `storageQuota(limit, usage)` is allowed with `drive.file`; no `limit` = unlimited | [about](https://developers.google.com/workspace/drive/api/reference/rest/v3/about) |
| Testing mode | sign-ins expire after 7 days, so the project must be set to "In production" | [publishing status](https://support.google.com/cloud/answer/15549945) |

## The one real difference between phone and computer

- **Play app:** Google does not allow its sign-in inside a WebView
  ([policy](https://developers.google.com/identity/protocols/oauth2/policies)). It needs a small native plugin
  ([AuthorizationClient](https://developer.android.com/identity/authorization)) and so a new Play build. After the first Allow it
  renews by itself, with no more taps.
- **Browser / installed on a computer:** a pass lasts about an hour, and a new one needs a tap
  ([token model](https://developers.google.com/identity/oauth2/web/guides/use-token-model)). So on a computer sync runs for an hour after a
  tap, then shows "Tap to sync". Silent sync there would need a server of ours; not planned, it breaks "no Daylog server".

## How it fits the code

- The merge already works on one state object (`architecture.md` ▸ Multi-device sync). Drive is a second carrier for the same state
  (`syncState()` in app.js makes it, `applyRemoteState()` merges it).
- **Changed from the first plan:** not one shared file. Drive v3 documents no "write only if unchanged", so two devices saving at once would lose one
  side's changes. Each device writes only its own file and reads the others'.
- The Sheet is written one way, for reading. Edits made in it are not read back, same as today.
- Media: each photo, video or recording is uploaded once, by its id; deletes go to the Drive's bin. Videos and recordings wait for Wi-Fi by default.
- The Sheet script keeps working for people who use it. One of the two at a time, with a "move to Drive" button.
- Delete everything asks separately about the Drive folder.

## What is built (step 1, web only)

- **`drive.js` (`window.Drive`)**: connect, disconnect, sync, the Sheet, the Settings page and the Labs row. On a computer a "Tap to sync" button shows
  in the sidebar when Google's one-hour pass has run out.
- **Since v321 (28 Dec 2026) everybody sees the row Settings ▸ Your data ▸ Google Drive; the Labs switch is gone.** Before that, who saw it: nobody while `CLIENT` is empty (until v310). With an id (since v311): Settings ▸ Labs ▸ "Google Drive sync (testing)", then Your data ▸ Google Drive. The Play
  app shows nothing until a build has the native `DriveAuth` plugin (`token({interactive})` returns `{token, expiresIn}`).
- **For a test id without a code change:** `localStorage['dp.driveClient']`.
- **Files are found by public `properties`**, not by name: `dl` = `root` / `sheet` / `state`, `dev` (device), `t` (counter, base 36), `s_<dev>` (what that
  device had already merged). Google allows 30 public properties of 124 bytes each, so `SAW_MAX` is 24.
- **Skipping files:** a file that a newer kept file has already merged is not read. This also stops an old forgotten device file from bringing back things
  deleted more than 90 days ago (delete records live 90 days).
- **`round()` is a generator** that yields `list / get / put / mark / drop`. The app answers with `fetch`, the fuzzer with a pretend Drive.
- **Rules it keeps:** a new device reads before it writes; a merge that did not fit in the storage does not count as read; a file from a newer Daylog is not
  half read; its own damaged or deleted file is written again; a merge waits while somebody is typing.
- **Timing:** 8 s after a change, every 3 min while the window is open, the Sheet at most once a minute.
- **The Sheet:** one `batchUpdate` (all or nothing), fixed tab numbers from 7100, values only, never formulas. Tabs the person adds are never touched.
- **Sign-in:** Google's own script (`accounts.google.com/gsi/client`), loaded only on the Drive page or when connected. Google's docs call the plain
  redirect endpoints "only for legacy support".
- **Not in it:** Health Connect readings, trips, screen time, the App lock and letters.
- **Tests:** `MODE=drive node tools/check-sync-fuzz.mjs` (failed requests, lost replies, stale lists, files deleted by hand, devices interleaved),
  the Drive block in `tests/unit.js`, and `node tests/drive-flow.mjs`: two devices in a real browser on a strict pretend Google (`tests/fake-google.mjs`, a
  real web server on another port, so the browser's own CORS, `308` and `Range` rules count). CI runs it in Chromium, Firefox and WebKit (`drive.yml`).

## What is built (step 3, web only): photos, videos, voice notes, recordings

- **`drive-media.js` (`window.DriveMedia`)**, loaded after `drive.js`. `core(env)` has no browser in it, so the fuzzer can run many devices, crash them half way
  and lose replies.
- **The index** (what each item is, and which Drive file holds it) travels inside this device's sync file as `media`, next to `state`. It is merged item by
  item: the newer change wins, a delete wins a tie. The file id has its own stamp (`f`, `fa`), so an upload never overwrites a caption.
- **The rows** are the index plus what only this device needs. They live in IndexedDB `daylog-drive`, which Disconnect and Delete everything remove.
- **Changed from the plan:** no month folders. One folder per kind, and the name starts with the date, so Drive sorts them by itself.
- **On another device:** photos and voice notes come by themselves. Videos and recordings show at once as a tile with a cloud and are fetched on a tap. Such
  a stand-in (`cloud: 1` in `_media` / `_recs`) is only in memory: never stored, not in a backup, not counted as used space.
- **Only a delete the person made deletes.** A missing photo is fetched again. A file somebody removed in Drive by hand is sent again by any device that has it
  (noticed when a device wants it, or at the daily look).
- **Uploads:** up to 4.5 MB in one request, four at a time. Larger ones in 8 MB pieces that go on where they stopped, also after the app was closed. Where a
  browser may not read `Range`, the file goes in one piece (`S().whole`).
- **Space:** 300 MB of the Google account always stays free, because a full account also stops its Gmail. Small photos are still sent then.
- **Switches on the Drive page:** "Copy videos and recordings too" (on), "Also on mobile data" (off; shown only where the browser knows the connection).
- **Left out on purpose:** the photos of a letter to yourself (a plain file would open the letter early) and the Focus photo (it belongs to one device).
- **Lost phone:** each file carries what it is in its `properties`, so a file whose phone never told the others is taken in after a day.
- **Tests:** `node tools/check-media-fuzz.mjs` (what it proves is at its top; it runs with the release checks), the "drive files" parts of `tests/unit.js` and
  `tests/unit-async.js`, and the files half of `tests/drive-flow.mjs`.


## What is built (step 2): the Play app's sign-in, native build 134

- **`DriveAuthPlugin.java` (`DriveAuth`)**: `token({interactive, account?})` and `clear({token})`, on Google Play services' `AuthorizationClient`
  (`play-services-auth:22.0.0`). It only fetches the pass; every Drive request is still made by `drive.js`. Same permissions in the manifest as build 133.
- **After the first Allow there are no more taps.** `quiet()` in drive.js asks silently when there is no pass; four uploads at once ask once.
- **Android never says how old a pass is** (`AuthorizationResult` has no expiry; Google says one hour). So the plugin vouches for 5 minutes only, and asking
  again is a local call. A pass Google's servers refuse (401) is forgotten on the phone (`clear`) and replaced once, without a tap.
- **Which account:** the first connect always shows the account list. Later calls name the connected account, so a second Google account on the phone cannot
  get a second Daylog folder by accident.
- **When Google wants the person again** (permission taken away): the Drive page says "Google asks you to allow Daylog again", nothing opens by itself,
  and Sync now opens Google's screen.
- **Codes the plugin gives:** closed, denied, tap, offline, account, setup, noplay, signin. `setup` = Google does not know this build: the Android client below is
  missing or has the wrong SHA-1.
- **Two things only a real Play services showed (emulator, version 23.18):** an account that is not on the phone comes back as "16: Cannot find a matching
  credential", the same code as a person closing the screen; and `clearToken` never answers there, so both sides stop waiting after a few seconds.
- **Tests:** "drive phone" in `tests/unit-async.js`, and `node tests/drive-flow.mjs chromium phone` (the app's page with a stand-in for Play services).

**Not known yet:** how it behaves on the real Google; whether files made by the web client are visible to the Android client of the same project; whether
a github.io address counts as an own domain for the logo on the consent page (the console accepted `kishore2494.github.io` as an authorized domain).

## Joining: a device that already has a Daylog connects (built 2026-12-26, live in v310)

Kishore: "If I connect the same Drive in my mobile too, all the data and videos will stay safe, nothing will get cleared, right?" With the code of v309 the answer
was **no** for a phone with older data: items saved before v263 have no change time, the side that saved last then decided, and the phone's lists (tasks, notes, plans,
money …), habits, activities and gym plan were replaced by the other device's. Nobody was hit: Drive is invisible. Days, gym history, photos and videos were never at risk.

- **Lists:** an item without a change time gets the oldest one there is, `1` (`joinStamp` / `joinStampHere` in app.js). A real change or a delete still beats it; being
  missing on the other side does not. Done when Drive connects, on every state that arrives from Drive, and when a Google Sheet link is set.
- **Settings-like stores** (habit list, activities, own fields, gym plan, tabs; `CFG_SYNC`) travel whole and the newest wins, so they need more. Every sync file says
  in **`has`** whose set-ups are already part of its own. A newer one wins whole only if it has everything the other has. Otherwise `bring()` puts the two together, item by
  item and field by field against what Daylog ships. So nothing is lost when devices have not met yet, and a habit deleted after they met stays deleted. A file
  without `has` counts as having only its own device.
- **Shipped items one side removed or hid** (`USED`, `sideOf`, `mySide`): they go only if the *other* side never used them (no day, time block or opened tab with it). What a
  device did use stays in sight. Both sides are judged by their own days, never by the merged ones.
- **Changes made at the same time, after they met** (`ed`, `kn`, `mark()`; Drive only): each file also says, store by store, the last change of every device that is part of its copy. If neither
  copy holds the other's change (one device was offline), the two are put together instead of the newest winning whole. So a habit added on one is not lost to a habit added on the other. The price:
  if one device removes a habit while another, not yet synced, changes the same list, the removed habit comes back once. Losing something is worse than removing it twice.
  If both had already renamed the same item before, the newer list's name is used: items are never lost, a renaming can be. `mark()` runs before every file is read, this device's own too.
- **The stamp of two stores put together is `max(both) + 1`, never "now".** A change made offline on a third device before the joining is newer than the old stores, and must stay newer.
- **Damaged input:** entries of the keyed lists (`KEYED`) that are not objects are dropped, `has` is cut at 200 names, and an error inside the joining gives "bad file", not a crash. If any write
  fails (storage full), the joining reports it and does not record that the two have met.
- **`dp.driveWas`** (this Drive's folder and a hash of the set-up, written by Disconnect, only if that same set-up was really uploaded: `up` in the Drive record), with its `has` and `ed`: a device that comes back unchanged has nothing of its own to bring, so it does
  not bring back what was deleted meanwhile. One that changed something brings it.
- **The copy from before:** connecting with data first stores a kept copy (features.md ▸ Kept copies). The Drive page shows "Before you connected" with a button that saves it as a
  normal backup file; Settings ▸ Backup & restore has "Go back to it" once Drive is disconnected. Cancel leaves no copy.
- **The Google Sheet link joins the same way** (`sheetLink`, `sheetMeet` in drive.js, `sheetTake` in app.js). All devices share one state there, so `has` is in the state, and
  `dp.sheetHas` holds this device's own. Devices linked before this existed count as one group, `sheet`: nothing changes between them. Only a device that links from now
  on brings its own set-up. `dp.linkWas` is to a Sheet what `driveWas` is to a Drive. No "copy from before" there.
  - **An older Daylog on another phone** takes the joined list but cannot write `has`. `dp.sheetHas.j` keeps the ids of what joined; a state without `has` that contains them counts as met.
    One of them is enough (the others were deleted there), and ids that are gone here too do not count. Without it, everything deleted on that phone would come back.
  - **`dp.sheetHas.h`** is the hash of the set-up at the last read that showed the Sheet holds all of it. `linkWas` is written only if it still matches, so a change that never reached the Sheet is
    brought again at the next link. `dp.sheetHas.a` holds the change times of that read.
  - **From a Sheet to Drive:** the phones of one Sheet move one by one and are no strangers. `viaSheet` starts the Drive record with the names of the Sheet (the group `sheet` becomes the link's own
    id), and what changed here since the last good read counts as a change of this phone.
  - **Not changed for a Sheet:** two linked phones that both change the same settings store offline still follow "the newest list wins", as since v277. Drive does better, see `ed`.
  - **The first read** gives the Sheet's items without a change time the stamp `1` too, and an empty delete record for time blocks if there is none.
- **Stored whole or not at all** (`mergeWhole`, `mergeStored` in app.js; Sheet and Drive): if any write of a merge does not fit, everything is put back and nothing is sent. Before, a phone with little
  free storage could replace a Sheet full of days with its own few, or send an old note as the newest. On Drive its own changes still go up; the screen says that the storage is full.
  On a Sheet it sends nothing until a read works again (`sheetHeld`, `sheetFull` in app.js), because a push replaces the Sheet's copy whole; a message says so when Daylog opens.
- **Three independent reviews (2026-12-26) found seven, eight, then four faults**, each in the fixes for the ones before; the fixes are the rules above, except the Sheet rule noted there. The first version had passed
  660 random runs: its random devices never hid a shipped habit, edited offline, ran out of storage, or used an older version. "drive life" in `tests/unit.js` now plays daily life with offline changes, a full storage, late lists and a device that leaves and comes back:
  the code before the second review fails within 3 runs.
- **Tried and dropped:** a saved "joining" set-up, and a 10-minute window. Both lost a habit when two devices joined in the same second.
- **Proof:** the "drive join" and "drive bring" parts of `tests/unit.js` (the old code fails 23 of the first 26), random runs with three devices joining in any order, on Drive and on a Sheet (with shipped habits used, hidden and removed, and an older offline edit), "sheet link" in the same file, and
  `node tests/drive-flow.mjs chromium join`.

## The real Google, tested 2026-12-26 (sample data, Kishore's personal account)

Two "devices": `localhost:8791` and `kishore2494.github.io` in one browser.
- The consent screen says "Daylog", asks only for its own files, and shows no "unverified" warning. First sync 10–14 s. The second device needs one click and no second permission.
- Files are byte for byte the same (photo, voice note, recording, an 18 MB video). The Sheet is right; a task starting with `=` stays text.
- A phone full of data joined second: nothing missing on either side, nothing doubled.
- **Google's file list lags** for a moment after a change. The daily look skips files sent in the last 10 minutes, so files lost right after their upload used to wait a day.
  Now the look comes again after 11 minutes (`audit()` returns `late`).
- **Done again on 2026-12-27 with the code of v311** (the id from the code, joining after the review fixes): a phone with 300+ days joins second, a habit deleted afterwards, disconnect and
  connect again, the folder thrown away by hand, "Go back to it" after disconnecting. Nothing missing, nothing doubled, all files byte for byte the same.
- Not tested yet: native build 134 on a real phone with a Google account.
- **To test again without touching the live site:** serve the app on port 8791, open the live address in the same test browser and answer its requests from the local
  folder (CDP `Fetch.enable` plus `Network.setBypassServiceWorker`). Clean up with the app's own "Delete the copy in Drive".

## The Google Cloud project (made 2026-12-26 in Kishore's personal account, with his OK)

| Thing | Value |
|---|---|
| Project | `Daylog`, id `daylog-518915`. The older project `daylog-publish` belongs to the Play upload key: leave it alone |
| Services on | Google Drive API, Google Sheets API |
| Consent page | External, **In production**, no logo, only `drive.file` (Google lists it as non-sensitive), so no review was asked for |
| `Daylog web` (goes in `CLIENT`) | `1030444332596-c3p2o8fmb67jvh6970vuqa9mhee29gjm.apps.googleusercontent.com` |
| `Daylog Play` | `1030444332596-s6fu3jpuf61hevgvqb48ui3s18ne74ft.apps.googleusercontent.com` |
| `Daylog direct` | `1030444332596-1oegcbhdcb8u41gsio6j2r005mf135bo.apps.googleusercontent.com` |
| `Daylog desktop` (type "Desktop app", made 2026-12-27) | `1030444332596-4n7q572uvb66ao1vprafepnkskbnkar3.apps.googleusercontent.com`. Its key is only on the Mac, `~/.config/daylog/google-desktop-client.json` (Google shows it once). Never in a repo |

Client ids are public. Google also made a client secret for the web client; Daylog does not use it and it was not saved anywhere.
Checked without signing in: Google's sign-in page opens for `https://kishore2494.github.io` and `http://localhost:8791`; an address that is not on the
list gets `redirect_uri_mismatch`.
Console habit: put `?project=daylog-518915` on every address, or it may open the other project. "Enable" on a service can silently not take: reload the
page and look for "Manage" and "API Enabled".

## How it was set up (all done; kept for a second project or a repair)

Labels from Google's own guides, read 2026-12-26 ([project](https://developers.google.com/workspace/guides/create-project),
[APIs](https://developers.google.com/workspace/guides/enable-apis), [consent](https://developers.google.com/workspace/guides/configure-oauth-consent),
[client](https://developers.google.com/workspace/guides/create-credentials)). Use the personal Google account, not the work one.

1. console.cloud.google.com ▸ Menu ▸ IAM & Admin ▸ Create a Project. Name `Daylog` ▸ Create. Then select that project at the top.
2. Menu ▸ APIs & Services ▸ Library. Open **Google Drive API** ▸ Enable. The same for **Google Sheets API**.
3. Menu ▸ Google Auth platform ▸ Branding ▸ Get Started. App name `Daylog`, support email ▸ Next ▸ **External** ▸ Next ▸ contact email ▸ Next ▸ tick the policy ▸
   Continue ▸ Create.
4. Branding: home page `https://kishore2494.github.io/daily-pulse/landing.html`, privacy policy `https://kishore2494.github.io/daily-pulse/privacy.html`,
   authorized domain `kishore2494.github.io` ▸ Save. No logo (a logo starts a review).
5. Data Access ▸ Add or Remove Scopes ▸ tick only `.../auth/drive.file` ▸ Update ▸ Save.
6. Audience ▸ **Publish app** ▸ Confirm. (While it says "Testing", sign-ins stop after 7 days.)
7. Clients ▸ Create Client ▸ Web application, name `Daylog web`. Authorized JavaScript origins ▸ Add URI: `https://kishore2494.github.io`, and again
   `http://localhost:8791` ▸ Create. No redirect URI.
8. For the Play app: Create Client ▸ **Android**, name `Daylog Play`. Package name `io.github.kishore2494.dailypulse`, SHA-1
   `AD:F7:D2:A7:73:BD:7A:BC:F3:61:CE:C6:6E:B4:26:E7:34:99:D5:07` ▸ Create. (This is the certificate Play signs the app with.)
9. For builds installed by hand: the same once more, name `Daylog direct`, same package name, SHA-1
   `C9:4E:1E:91:67:26:CF:C8:F6:19:66:0A:4E:4E:BE:7D:3D:3A:5A:8C` ▸ Create. (This is our own upload certificate.)
10. Only the client id of `Daylog web` goes in the code. The client secret is not needed. The two Android ids only have to exist.

Where the SHA-1s come from: `node play.mjs certs 133 out.apk` in `daylog-native-backup`, then `apksigner verify --print-certs`; the second from our own APK.
Certificate fingerprints are public (anyone can read them from an installed app).

## Order of work

1. **Built 2026-12-26.** Connect + state file + Sheet, on the web, behind a Labs switch. Tested on the real Google 2026-12-26. Joining made safe is live in v310, the client id in v311.
2. **Built 2026-12-26 as native build 134.** Privacy page updated. Still to do: the upload (Kishore's OK), the real Google, and the Data safety form
   (`store/PASTE-9-data-safety-drive.txt`).
3. **Built 2026-12-26 for the web.** Photos, voice notes, videos and recordings. Tested on the real Google 2026-12-26. Still to do: the Play app after step 2.
4. **Done in v321:** out of Labs, with the new wording below in the same deploy.

## Wording to change on the day it leaves Labs

**Done on 2026-12-27 (v312):** every "no cloud" on the website, in the guide and on the first-run page, in a form that is true while Drive is a test. On the day it leaves Labs: take out "being tested",
and change the two rows about the generated pages and `index.html`.

Rule: Daylog stays "private and offline"; Drive is "optional, to your own Google Drive". Never "fully", "100%" or "no cloud" without that.

| Where | Now | Then |
|---|---|---|
| `landing.html` first lines | No account and no cloud: it all stays on your phone. | No account and no Daylog server: it stays on your phone, and if you want, a copy in your own Google Drive. |
| `landing.html` Photos card | They stay on your phone and go into your backup file. | They stay on your phone and go into your backup file, and into your own Google Drive if you connect it. |
| `landing.html` privacy part | No account. No cloud. No ads. | No account. No Daylog server. No ads. |
| `landing.html` ▸ What happens if I change phones? | There is no cloud copy, so uninstalling without a backup erases your data. | Or connect your own Google Drive on both phones and everything comes across. With neither, uninstalling erases your data. |
| `app.js` first-run page | No account. No sign-up. No cloud. … all kept on this phone. | No account. No sign-up. No Daylog server. … all kept on this phone, unless you connect your own Google Drive later. |
| `app.js` first-run page ▸ One thing to know | Export a backup now and then (Settings ▸ Backup). | Export a backup now and then, or connect your own Google Drive (Settings). |
| `mood-tracker.html`, `tasks-and-plans.html`, `daily-pulse-vs-daylio.html` | A copy in your own Google Drive is being tested and is off. | An optional copy in your own Google Drive. |
| `index.html` descriptions | Your data stays on your device. | Your data stays on your device, with an optional copy in your own Google Drive. |
| `llms.txt` ▸ Privacy | stay on the device | stay on the device, or also in the person's own Google Drive if they connect it |
| Play short description | 100% offline. | Works offline. |
| Play full description | completely offline, with no account and no cloud · No account, no cloud, no sync, no data collected · Works 100% offline | offline, with no account and no Daylog server · No account, no ads, optional sync to your own Google Drive · Works offline |

**The two Play rows are done:** sent to Google on 2026-12-27 with Kishore's OK (`store/listing-new-2026-12-27.json`), because the new Data safety form contradicted the old text. The rows about the website and the app are still open.
It restarts the listing measurement (next reading about 2027-01-26).

## Data safety form (sent 2026-12-27, again 2026-12-29 with "Installed apps")

**Faster since 2026-12-29:** `node play.mjs data-safety <csv>` in `daylog-native-backup/`, then Publishing overview, "Submit for review" (the API does not submit). Newest file: `store/data-safety-2026-12-29.csv`.

Collected, not shared, optional, app functionality only, encrypted: name, other personal info, purchase history, other financial info, photos, videos, voice or sound recordings, health info,
fitness info, calendar events, other user-generated content, other actions, device or other IDs. No accounts. Data deletion: yes, with the privacy page as its link.
- Two types more than PASTE-9 first said: **purchase history** (the Money log holds the person's transactions) and **device or other IDs** (`dev`, the random id of each device in the sync file).
- Not ticked: location (trips are never sent; the street map asks OpenStreetMap for map pictures, never sends the route), email address (stays on the phone), contacts, messages.
- **How:** Play Console ▸ App content ▸ Data safety has Export and Import CSV. Files: `store/data-safety-before-2026-12-27.csv`, `store/data-safety-2026-12-27.csv`. Change the CSV, import, read all five pages, save,
  then Publishing overview ▸ submit. A survey box can cover the Next button: a click then does nothing and says nothing.

Biggest risk is data loss in the merge or a half-finished upload, so step 1 ships only when the fuzzer is clean with Drive's own
failure cases (expired pass mid-write, two devices writing at once, a file deleted by hand in Drive).
