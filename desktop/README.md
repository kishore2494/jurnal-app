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
