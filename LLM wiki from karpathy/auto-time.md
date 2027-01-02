# The day that fills itself in (auto.js, v327)

Asked by Kishore on 2026-12-30: "we are collecting data … we need to show that in the time tracking, instead of user manually doing that everything … automatically capture when we are traveling … sleeping data from the bands … think long term, think universally, just not for me."

## The three layers
| Layer | What | Where |
|---|---|---|
| 1. Facts | what a device saw, one store per kind, written only by that device | app time `dp.apps` / `dp.devapps`, trips `dp.trips`, nights + workouts + noticed travel `dp.autosrc` |
| 2. The plan | facts → blocks, only in time that is still empty | `Auto._.plan()`, pure, worked out when a page needs it, **never stored** |
| 3. Your log | what the person logged | `dp.timelog`; nothing writes here by itself |

A tap makes a block the person's own (`Auto.keep`): only then is it in the log, in goals, streaks and the Google Sheet. So a wrong guess can never spoil what somebody logged, and a better rule tomorrow repairs all old days.

**A new source needs:** one entry in `KINDS`, one line in `facts()`, an activity in `DEF`. The Time screen, Stats, My day, the Dial and the rings follow without a change, because they all read `segsForDay()` (own + filled in). What must count only the person's own work reads `ownSegsForDay()`: goals that fill from the timer, the best-day record, the calendar dot.

## Who gets the time
Own blocks, then sleep, trips, noticed travel, workouts, computer, phone. A later one gets what is left; pieces shorter than the kind's `min` are dropped (sleep 60, trip 3, travel 5, workout 5, computer and phone 10 minutes).

- **Sleep:** typed bed and wake times, else a band or watch (exact times from Android build 135), else the phone lying still. A phone lying still is a guess (`~`): the band's length is put in the middle of it, and hours at a computer are cut off.
- **Travel:** vehicle to vehicle within 12 minutes is one way (a bus waits, you change trains). A walk needs 8 minutes, or every way to the kitchen would be one.
- **Phone and computer:** today only minutes per hour are known, so `fromHours()` makes a block from hours with 35 minutes or more and reads the ends off the hours before and after. The block is about as long as the real use. Build 135 gives the exact stretches (`rec.s`); looks less than 5 minutes apart are one.
- **What it counts as:** social, video and games on the phone = Scrolling; work apps on a computer = Work; anything else = Phone or Computer, two activities only Daylog uses. "Always count … like this" changes it for all days (`dp.autocfg.as`).

## What leaves the phone
Nothing new. App time already reaches the person's other devices through their own Drive, after a yes. **Sleep, workouts, noticed travel and trips stay on the phone**: Daylog promises that Health Connect readings and trips never leave it. So the phone shows the full day; a computer shows its own use and the phone's. `dp.autosrc` is in the backup *file* only. Sending it through Drive would need a new yes from the person and a change of the Play Data safety form.

## Android build 135 (what auto.js waits for)
- `hc.day` also gives `sleepSessions: [[startMs, endMs]]` and `exerciseSessions: [[type, startMs, endMs]]`.
- `screenTimeApps` also gives `spans: [from, to, …]`, minutes of the day.
- Plugin `DaylogMove`: `state()`, `enable()` → `{ on, supported }`, `disable()`, `spans({ from })` → `{ spans: [['walk' | 'run' | 'cycle' | 'vehicle', startMs, endMs]] }`. Android's activity recognition; needs "Physical activity", never the location.

Older builds keep working: every field is optional.

**Play's rules for `ACTIVITY_RECOGNITION`** (read 2026-12-30): it counts as health-related sensitive data (support.google.com/googleplay/android-developer/answer/13996367). So before Android's own question the app must say what is read and why and get a yes: `moveDisclosure()`. The privacy policy names it. The Health apps declaration must name it: Play refused build 135 on 2026-12-30 (403 "complete the health declaration") because step 2 of that form has one box more, "Activity recognition" (text: `store/PASTE-11-health-activity-recognition-135.txt`); there is no separate form for this permission. Data that never leaves the phone is not "collected" in the Data safety form, so that form stays as it is.

**How it notices travel:** `MoveReceiver` gets Android's "started / stopped walking, running, cycling, vehicle, still" (Activity Recognition Transition API of Play services, no battery-hungry polling, works while Daylog is closed) and writes the moments into private storage; `MoveCore` (plain Java, unit tests) makes stretches of them: one thing at a time, a lost end is closed by the next thing, a stretch longer than is believable is not told. Kept ten days there; the web app copies it into `dp.autosrc` whenever Daylog opens. The registration is made again after a restart, an update and at every opening. A phone without Play services says so.

**Distance and route of noticed travel (Android build 138, 2027-01-03, AG-831):** a second switch, off by default ("Distance and route too" under Travel, and "Record my travel by itself" under Trips), because it needs the location "all the time" and noticing alone does not.
- *Native:* the "started walking / riding" event starts `TripService` from the background (Android allows that only for this event, and a service of type location only with `ACCESS_BACKGROUND_LOCATION`). One journey is one recording of kind `auto`, a fix every 3 s. `TravelCore` (plain Java, tested) says when it is over: 6 minutes at one place, 20 while Android still says "in a vehicle" (jams, red lights), 6 or 45 minutes without a signal (a building, a metro). A journey that never got 250 m away leaves nothing behind, and then walking is left alone for 15 minutes. After Stop everything is left alone for 30 minutes.
- *Plugin `DaylogTrip`:* `auto()`, `autoOn()`, `autoOff()` -> `{ on, always, precise, gps }`. `status()` has `auto: true` while one runs. Pending recordings have kind `auto` and reason `arrived`, `lost`, `nofix`, `off` or `taken`.
- *Web:* `tripLegs(points, spans)` cuts the journey into walks and rides: what Android said, corrected by speed (from 27 km/h it is a vehicle, whatever it said), and a piece under 3 minutes or 150 m belongs to its neighbour. The legs are ordinary records in `dp.trips` with `auto: 1`, 120 points each (your own trips: 800), 30 points after 60 days (`tripThin`), because there are several a day and the browser store is small. Kind `vehicle` = "Car, bus or train"; the trip's page can change it. The Time screen shows them like trips, with the distance.
- *Google:* `routeDisclosure()` has the sentence Google asks for ("collects location data … even when the app is closed or not in use"), before Android's questions. Form, video and order: `store/play-background-location-138.md`. Background location is reviewed by hand, so it must never be in the same build as an urgent repair.
- "Delete everything" now also switches the noticing off on the phone (before, it went on until the next start of the switch).

**Building without the Mac:** push to a branch named `b<number>` in the private repo `daylog-native`; the workflow "android build" compiles, runs the unit tests and tries it on an Android 14 emulator with Play services and Health Connect. It never sees the upload key. `bash sign.sh <run id> <versionCode>` on the Mac signs the result and puts it into `builds/`.

## Tests
`tests/travel-flow.mjs` (same workflow): a made-up phone; the switch, its explanation, one journey into walk, bus, walk, the live card, Stop, off.
`tests/auto-flow.mjs` (in `computer layout`, three browser engines): 3,000 random days where no two blocks may overlap or touch an own block, hours → blocks, a made-up day, every button, travel, the rings, 320 and 1366 px, speed.
