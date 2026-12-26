# Google Drive sync — the plan (written 2026-12-26, nothing built)

Kishore asked: instead of the Google Sheet script, one "Connect Google Drive" that makes the Sheet by itself and also keeps
memories, photos, videos, voice notes and recordings. Answer: **yes, it can be done**, free, with no Daylog server.

## What the person does

1. Settings ▸ Backup & restore ▸ **Connect Google Drive** → pick the Google account → Allow.
2. Nothing else. Daylog makes a folder in their Drive and keeps it up to date.

```
Daylog/
  Daylog data          a Google Sheet to read: Days, Time, Tasks, Money, Trips … one tab each
  daylog-state.json    what the app itself reads to bring two devices together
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

- The merge already works on one state object (`architecture.md` ▸ Multi-device sync). Drive is a second carrier for the same state:
  read `daylog-state.json`, run the same merge, write it back only if its version is unchanged (else read and merge again).
- The Sheet is written one way, for reading. Edits made in it are not read back, same as today.
- Media: each photo, video or recording is uploaded once, by its id; deletes go to the Drive's bin. Videos on Wi-Fi only by default.
- The Sheet script keeps working for people who use it. One of the two at a time, with a "move to Drive" button.
- Delete everything asks separately about the Drive folder.

## Before it can start (Kishore, once, about 10 minutes)

A Google Cloud project with the Drive and Sheets APIs on, a consent page set to "In production", and two client ids (web, and
Android with the Play signing fingerprint). No secret goes into the app. Claude gives the exact clicks.

## Order of work

1. Connect + state file + Sheet, on the web, behind a Labs switch. Test with two browsers and the sync fuzzer.
2. Native plugin, new Play build, Data safety form and privacy page: with Drive on, data leaves the phone, to the person's own Drive.
3. Photos and voice notes, then videos and recordings (resumable, with progress and a size warning: it uses their 15 GB).
4. Out of Labs. The listing says "100% offline": that line needs "unless you connect your own Drive".

Biggest risk is data loss in the merge or a half-finished upload, so step 1 ships only when the fuzzer is clean with Drive's own
failure cases (expired pass mid-write, two devices writing at once, a file deleted by hand in Drive).
