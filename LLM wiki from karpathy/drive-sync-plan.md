# Google Drive sync — plan and state

**State 2026-12-26: steps 1, 2 and 3 are built (`drive.js`, `drive-media.js`, native `DriveAuthPlugin`), tested against a pretend Google only, and
invisible in the app** until a Google client id is put in `CLIENT` at the top of `drive.js`. See the "What is built" parts below. Steps 1 and 3 are live since
v308 (still invisible). Step 2: its web side is live since v309, its native side is build 134, not uploaded. Step 4 is still plan.
**The Google Cloud side exists since 2026-12-26** (project, consent page in production, three clients: see "The Google Cloud project"). Its web client id is not in
the code yet, and nobody has signed in with it yet.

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
- **Who sees it:** nobody while `CLIENT` is empty. With an id: Settings ▸ Labs ▸ "Google Drive sync (testing)", then Your data ▸ Google Drive. The Play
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

## The Google Cloud project (made 2026-12-26 in Kishore's personal account, with his OK)

| Thing | Value |
|---|---|
| Project | `Daylog`, id `daylog-518915`. The older project `daylog-publish` belongs to the Play upload key: leave it alone |
| Services on | Google Drive API, Google Sheets API |
| Consent page | External, **In production**, no logo, only `drive.file` (Google lists it as non-sensitive), so no review was asked for |
| `Daylog web` (goes in `CLIENT`) | `1030444332596-c3p2o8fmb67jvh6970vuqa9mhee29gjm.apps.googleusercontent.com` |
| `Daylog Play` | `1030444332596-s6fu3jpuf61hevgvqb48ui3s18ne74ft.apps.googleusercontent.com` |
| `Daylog direct` | `1030444332596-1oegcbhdcb8u41gsio6j2r005mf135bo.apps.googleusercontent.com` |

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

1. **Built 2026-12-26.** Connect + state file + Sheet, on the web, behind a Labs switch. Still to do: a run on the real Google.
2. **Built 2026-12-26 as native build 134.** Privacy page updated. Still to do: the upload (Kishore's OK), the real Google, and the Data safety form
   (`store/PASTE-9-data-safety-drive.txt`).
3. **Built 2026-12-26 for the web.** Photos, voice notes, videos and recordings. Still to do: the real Google, and the Play app after step 2.
4. Out of Labs, with the new wording below in the same deploy.

## Wording to change on the day it leaves Labs (not before: until then nobody can use it, and the old lines are true)

Rule: Daylog stays "private and offline"; Drive is "optional, to your own Google Drive". Never "fully", "100%" or "no cloud" without that.

| Where | Now | Then |
|---|---|---|
| `landing.html` first lines | No account and no cloud: it all stays on your phone. | No account and no Daylog server: it stays on your phone, and if you want, a copy in your own Google Drive. |
| `landing.html` Photos card | They stay on your phone and go into your backup file. | They stay on your phone and go into your backup file, and into your own Google Drive if you connect it. |
| `landing.html` privacy part | No account. No cloud. No ads. | No account. No Daylog server. No ads. |
| `landing.html` ▸ What happens if I change phones? | There is no cloud copy, so uninstalling without a backup erases your data. | Or connect your own Google Drive on both phones and everything comes across. With neither, uninstalling erases your data. |
| `app.js` first-run page | No account. No sign-up. No cloud. … all kept on this phone. | No account. No sign-up. No Daylog server. … all kept on this phone, unless you connect your own Google Drive later. |
| `app.js` first-run page ▸ One thing to know | Export a backup now and then (Settings ▸ Backup). | Export a backup now and then, or connect your own Google Drive (Settings). |
| `tools/gen-seo-pages.mjs` (all SEO pages) | Everything stays on your phone, with no account. | Everything stays on your phone, with no account and an optional copy in your own Google Drive. |
| `index.html` descriptions | Your data stays on your device. | Your data stays on your device, with an optional copy in your own Google Drive. |
| `llms.txt` ▸ Privacy | stay on the device | stay on the device, or also in the person's own Google Drive if they connect it |
| Play short description | 100% offline. | Works offline. |
| Play full description | completely offline, with no account and no cloud · No account, no cloud, no sync, no data collected · Works 100% offline | offline, with no account and no Daylog server · No account, no ads, optional sync to your own Google Drive · Works offline |

The Play text needs Kishore's OK, and it restarts the listing measurement (next reading about 2027-01-26).

Biggest risk is data loss in the merge or a half-finished upload, so step 1 ships only when the fuzzer is clean with Drive's own
failure cases (expired pass mid-write, two devices writing at once, a file deleted by hand in Drive).
