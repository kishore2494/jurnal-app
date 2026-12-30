# All your devices: computer app time, Drive as the account, a desktop interface

Asked by Kishore on 2026-12-27: app time on Mac and Windows too (hours, which apps, when), Google Drive as "a kind of account" that joins several
devices and shows how each is used, the features that validated and funded products have, and an interface made for computers.

## The one hard fact
**A browser cannot see other apps.** Not Chrome, Edge or Safari, installed or not. Counting app time on a computer needs a small Daylog program there.
This changes the decision of 2026-12-26 ("computers install from the browser only"): the browser install stays for people who do not want app time;
the download adds app time. It follows the rule in architecture.md ▸ "Every app is a shell": a thin window that opens the live address.

## What each part does
| Part | What it is | State |
|---|---|---|
| Phone | counts app time already (`dp.apps`, native 126+) | live |
| Drive | each device writes only its own app time into its own sync file; the others read it | see "Built" |
| Screen time page | a switch: All devices, or one of them | see "Built" |
| Daylog for Windows / Mac | window on the live site + a counter that runs quietly from sign-in | see "Built" |
| Desktop interface | designed for a wide screen and a mouse | see "Desktop interface" |

## Rules for app time from a computer
- Counted: which app is in front, for how long, how often it was opened, first and last use, per hour. Same record as the phone (`dp.apps`).
- **Never:** window titles, page addresses, what is typed, pictures of the screen. So neither system needs a special permission: macOS gives the front
  app's name (`NSWorkspace.frontmostApplication`) and the idle time without one; Windows gives both with `GetForegroundWindow` and `GetLastInputInfo`.
- No key or mouse for 3 minutes, a locked screen or sleep = not counted.
- Off until the person says yes on that computer. Kept on the computer, and in their own Google Drive only when they connect it.
- All devices added up is *device* time: a phone and a laptop used together for an hour count as two.

## Google Drive as the account
- Works today for days, habits, photos and recordings (drive-sync-plan.md). One file per device, so nobody overwrites anybody.
- Google refuses its sign-in inside a program's own window (`disallowed_useragent`, since 2021). The computer program must open the normal browser and
  listen on `http://127.0.0.1:<port>` for the answer, with its own OAuth client of type "Desktop app" in the same Google Cloud project.

## What the funded and validated products do (read 2026-12-27)
| Product | Proof | What people come for | Daylog |
|---|---|---|---|
| Bevel | $10M Series A, Oct 2025 (General Catalyst) | sleep, body and training explained together | has the data (band, Health Connect) and Patterns |
| Time Atlas | €1.8M, Sept 2025; made by the founder of Moves | a diary that writes itself: places, movement, photos; imports Day One and Google Timeline | the day that fills itself in: v327, [auto-time.md](auto-time.md); places are missing |
| Limitless / Rewind | over $33M raised; bought by Meta, Dec 2025; Rewind for computers was closed | "what was I doing?" on a computer | **missing**; its users lost their app |
| Opal | $4.3M seed; $99.99 a year | limits and blocks for apps | missing: limits |
| Rize | sells teams at $29.99–39.99 a seat a month; no round found | computer time without a timer, focus, breaks | **missing: computer time** |
| Timing, RescueTime | long-running paid apps | every app counted, rules that sort them | **missing: computer time** |
| ActivityWatch | 20,000 GitHub stars, free, local | private app time on every system | the closest in spirit; hard to set up, no diary |
| StayFree | 10M+ installs | use on all devices together | **missing: all devices together** |

Nobody in this list joins app time on every device with mood, sleep, habits and a diary, privately. That is the place for Daylog.

## Built (2026-12-27)
- **All devices through Drive:** `devices.js`, in web v314. Shown only to people who turned on Drive (Labs) and said yes on that device.
- **Daylog for Windows and Mac:** `desktop/` (README there). One window on the live site plus a counter that starts at sign-in, only after a yes. Windows 1.1 MB `.exe` that installs itself
  per person (C#, WebView2); Mac 0.7 MB `.dmg` (Swift, WKWebView, Apple and Intel). `.github/workflows/desktop.yml` builds both, runs their self-tests, opens the app in them, and on
  Windows installs and removes it: all passed (run 52102197375). Published with v323 (29 December 2026): the buttons on `landing.html` and in the app download them from the releases of `kishore2494/daily-pulse`.
- **Windows Smart App Control blocks an unsigned program outright** ("An Application Control policy has blocked this file", seen on inbook), with no "run anyway". So a plain download is not
  enough for every PC: the Microsoft Store is the way. We did not work around it; the program was tested on GitHub's Windows machine.
- **Drive sign-in inside the programs: built 2026-12-27.** The program opens the normal browser and waits on 127.0.0.1; the page gets only the one-hour pass; what renews it is in the Keychain (Mac) or DPAPI (Windows). How to build and test: `desktop/README.md`.
  Mac: passed against a pretend Google (15 checks) and against the **real Google** with Kishore's account (signed in, pass renewed without a tap, the files made by the web app are visible to it). Windows: pretend Google only, on GitHub's machine.
  Google's page calls the client's key "Optional"; the real server refuses a "Desktop app" client without it (`client_secret is missing`). It is put in at build time and is not in the repo.
- **Still missing, so both systems warn at the first start:** the Store listing, Apple's membership. A Mac build without Apple's certificate asks for the Keychain again after every update.

## Desktop interface (2026-12-27, v314)
"My day" (`deskday.js`), the page a computer opens on. See features.md ▸ My day.

## Order of work
1. **App time per device**, joined through Drive, on the Screen time page.
2. **Daylog for Windows and Mac** with the counter.
3. **Desktop interface.**
4. The day that fills itself in: one line per device, trips, sleep, time blocks and photos on one timeline.
5. Gentle limits and break reminders on computers and phone.
6. Sites inside a browser (needs a browser extension); only if people ask.

## What costs money (Kishore decides, only when the programs go public)
- **Windows:** free through the Microsoft Store (individual accounts are free since Sept 2025 and the Store signs the package). A file downloaded from our own page
  without a paid certificate shows a "Windows protected your PC" warning. Microsoft's cheap signing service takes individuals from the USA and Canada only.
- **Mac:** without Apple's yearly developer membership (99 US dollars) macOS blocks the first start; the person must allow it in Privacy & Security.

## Sources
[Bevel](https://techcrunch.com/2025/10/30/bevel-raises-10m-series-a-from-general-catalyst-for-its-ai-health-companion) ·
[Time Atlas](https://tech.eu/2025/09/17/time-atlas-labs-raises-eur18m-to-help-people-track-and-learn-from-lifes-moments/) ·
[Limitless](https://9to5mac.com/2025/12/05/rewind-limitless-meta-acquisition/) · [Rize](https://www.rize.io/teams) ·
[ActivityWatch](https://activitywatch.net/blog/comparing-time-trackers/) ·
[Google sign-in](https://developers.googleblog.com/2021/06/upcoming-security-changes-to-googles-oauth-2.0-authorization-endpoint.html), [desktop flow](https://developers.google.com/accounts/docs/OAuth2InstalledApp) ·
[Microsoft Store](https://blogs.windows.com/windowsdeveloper/2025/09/10/free-developer-registration-for-individual-developers-on-microsoft-store/), [signing](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/code-signing-options) ·
[Apple](https://support.apple.com/en-au/102445)
