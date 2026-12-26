# Google Drive sync — plan and state

**State 2026-12-26: step 1 is built (`drive.js`), tested against a pretend Google only, and invisible in the app** until a Google client id is put in
`CLIENT` at the top of `drive.js`. See "What is built" below. Steps 2 to 4 are still plan.

Kishore asked: instead of the Google Sheet script, one "Connect Google Drive" that makes the Sheet by itself and also keeps
memories, photos, videos, voice notes and recordings. Answer: **yes, it can be done**, free, with no Daylog server.

## What the person does

1. Settings ▸ Backup & restore ▸ **Connect Google Drive** → pick the Google account → Allow.
2. Nothing else. Daylog makes a folder in their Drive and keeps it up to date.

```
Daylog/
  Daylog data          a Google Sheet to read: Days, Time, Tasks, Money, Trips … one tab each
  Daylog sync (Chrome on Mac).json.gz    what the app itself reads to bring devices together, one file per device
  Photos/  Videos/  Voice notes/  Recordings/     by month, named by day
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
- Media: each photo, video or recording is uploaded once, by its id; deletes go to the Drive's bin. Videos on Wi-Fi only by default.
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
- **Not in it:** Health Connect readings, trips, screen time, the App lock, letters, and all photos, videos and voice notes (step 3).
- **Tests:** `MODE=drive node tools/check-sync-fuzz.mjs` (failed requests, lost replies, stale lists, files deleted by hand, devices interleaved),
  the Drive block in `tests/unit.js`, and a two-device browser run against a strict pretend Google (scratch only, not in the repo).

**Not known yet:** how it behaves on the real Google; whether files made by the web client are visible to the Android client of the same project; whether
a github.io address counts as an own domain for the name and logo on the consent page.

## Before it can go on (Kishore, once, about 10 minutes)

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
8. Send the **Client ID** (ends in `.apps.googleusercontent.com`). It is not a secret. The client secret is not needed: do not send it.

The Android client id comes later, with the native plugin.

## Order of work

1. **Built 2026-12-26.** Connect + state file + Sheet, on the web, behind a Labs switch. Still to do: a run on the real Google.
2. Native plugin, new Play build, Data safety form and privacy page: with Drive on, data leaves the phone, to the person's own Drive.
3. Photos and voice notes, then videos and recordings (resumable, with progress and a size warning: it uses their 15 GB).
4. Out of Labs. The listing says "100% offline": that line needs "unless you connect your own Drive".

Biggest risk is data loss in the merge or a half-finished upload, so step 1 ships only when the fuzzer is clean with Drive's own
failure cases (expired pass mid-write, two devices writing at once, a file deleted by hand in Drive).
