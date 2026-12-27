# Daylog for Windows and Mac

A thin window on the live web app plus one counter: which app is in front, for how long. The interface is never built here.
Reasons, rules and costs: `LLM wiki from karpathy/devices-plan.md`.

| | |
|---|---|
| `bridge.js` | what the web app sees: `window.DaylogDesktop` (used by `devices.js`) |
| `mac/Daylog.swift`, `mac/build.sh` | the Mac program and its `.dmg` (Apple's command line tools only) |
| `win/Daylog.cs`, `win/build.ps1` | the Windows program, one `.exe` (the C# compiler that is part of Windows) |
| `test/*.js` | run inside the page by `--probe`; `.github/workflows/desktop.yml` does it on GitHub's machines |

For tests: `--selftest` (counting rules) · `--url <address>` · `--data <folder>` (its own data, no start at sign-in) · `--probe <file.js>` (Windows: also `--out <file>`).

**Google sign-in (Drive):** Google refuses its sign-in page in a program's window, so the program opens the normal browser, waits on `127.0.0.1`, and gives the page
only the one-hour pass (`DaylogDesktop.token`). What renews it stays in the Keychain (Mac) or locked to the Windows user (DPAPI).
The id and key of the "Daylog desktop" client are **not in this repo**: `build.sh` and `build.ps1` take them from `~/.config/daylog/google-desktop-client.json` (or `GOOGLE_CLIENT=<file>`).
Without that file the program works, and Drive is not offered in it. GitHub builds have no key: use them for tests, never to hand out.
Test: `python3 desktop/test/google.py 8795` (a pretend Google), then `--data <folder> --url … --google http://127.0.0.1:8795 --probe desktop/test/signin.js`.
With `--data` and no `--google`, the sign-in address is written to `<folder>/open.txt` instead of opening a browser.
