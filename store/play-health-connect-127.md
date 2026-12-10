# Play Console: Health Connect declaration for build 127 (band data)

Build 127 = build 126 + **band data**: Daylog can read what a fitness band or ring writes to Health
Connect. It adds **seven read-only Health Connect permissions**. Play checks every Health Connect
permission in a build's manifest against this declaration; a build with an undeclared one can be
refused at upload (as 123 was for the missing foreground-service form) or rejected in review. So fill
in all seven **before** uploading build 127 to any track.

Sleep stages (deep, light, REM, awake) need **no** new permission: they are part of the sleep
sessions that `READ_SLEEP` already covers. Nothing is written to Health Connect (no WRITE permission),
nothing is read in the background (no `READ_HEALTH_DATA_IN_BACKGROUND`) and nothing older than Health
Connect's default 30 days is read (no `READ_HEALTH_DATA_HISTORY`).

## Before you start

1. **The privacy policy must say it first.** The updated `privacy.html` (new "Health Connect" bullet
   listing every type) is in this branch but is **not live** until the web app is deployed. Google
   checks the live policy URL during review, so deploy first (your "deploy"), then fill in the form.
2. Nothing else in the listing changes: keep the category **Productivity**, no medical claims.

## Where

Play Console ▸ Daylog ▸ **App content** (left menu, under "Policy") ▸ **Health apps** ▸ **Manage**.
Go through the steps to **Health data permissions** (the list with a text box per permission; the six
from `store/PASTE-5-health-permissions.txt` are already there). Tick the seven below and paste the
matching text into each box. Then **Save** and submit.

## The seven new permissions (paste exactly)

▸ **READ_RESTING_HEART_RATE** (Vitals: Resting heart rate)

> Daylog is a private daily-log app. When the user turns on "Band data" in Settings, it reads the
> resting heart rate their band or watch writes, shows it on the day's page, and compares it with the
> user's own median of the previous four weeks to show one plain line: "more recovered than usual",
> "about your usual" or "less recovered than usual". It also looks for personal patterns between
> resting heart rate and the mood and energy the user logs themselves. All processing happens on the
> device. The data is never transmitted, uploaded or shared; there is no account and no server, and the
> user can switch Band data off in Settings at any time. Daylog makes no medical claims.

▸ **READ_HEART_RATE_VARIABILITY** (Vitals: Heart rate variability)

> Read only after the user turns on "Band data" in Settings. Daylog shows the overnight HRV (RMSSD)
> written by the user's band or watch, charts its trend, and uses it with resting heart rate for the
> same "compared with your own last four weeks" recovery line. It also finds personal patterns, for
> example whether the user's logged energy is higher after higher-HRV nights. Read-only, processed
> entirely on the device, never transmitted, switchable off in Settings. No medical or diagnostic
> claims.

▸ **READ_OXYGEN_SATURATION** (Vitals: Oxygen saturation)

> Read only after the user turns on "Band data" in Settings. Daylog shows the night's average blood
> oxygen (SpO2) from the user's band on that day's page and its range over time in their stats, so the
> numbers their band measures sit next to the day they logged. Read-only, on-device only, never
> transmitted, switchable off in Settings. Daylog does not detect or diagnose any condition.

▸ **READ_RESPIRATORY_RATE** (Vitals: Respiratory rate)

> Read only after the user turns on "Band data" in Settings. Daylog shows the night's average
> breathing rate from the user's band on that day's page and its range over time in their stats.
> Read-only, on-device only, never transmitted, switchable off in Settings. No medical or diagnostic
> claims.

▸ **READ_SKIN_TEMPERATURE** (Vitals: Skin temperature)

> Read only after the user turns on "Band data" in Settings, and only on phones where Health Connect
> supports skin temperature. Daylog shows the band's overnight skin-temperature change from the
> user's own baseline on that day's page and its average in their stats. Read-only, on-device only,
> never transmitted, switchable off in Settings. Daylog does not detect fever, illness, ovulation or
> any condition.

▸ **READ_ACTIVE_CALORIES_BURNED** (Activity: Active calories burned)

> Read only after the user turns on "Band data" in Settings. Daylog shows the active calories the
> user's band records on that day's page and their average in the user's stats, next to the steps and
> total calories Daylog already reads. Daylog does not track food, diet or weight. Read-only,
> on-device only, never transmitted, switchable off in Settings.

▸ **READ_VO2_MAX** (Activity: VO2 max)

> Read only after the user turns on "Band data" in Settings. Daylog shows the latest VO2 max estimate
> written by the user's band or watch, clearly labelled as the band's estimate, so their fitness trend
> sits with the rest of their daily log. Read-only, on-device only, never transmitted, switchable off
> in Settings. No medical claims.

## If a box has a character limit

> Read-only, and only after the user turns on Band data in Settings. Shows the band's reading on the
> user's daily log and compares it with their own recent days and the mood and energy they log. No
> account, no server; the data never leaves the device. Switchable off at any time.

## Other questions on the form (if asked)

- **Does the app write health data?** No.
- **Does the app access data in the background?** No. Health Connect is read only while Daylog is open.
- **Does the app read historical data (older than 30 days)?** No.
- **Is the app a medical device / used for clinical decisions?** No. (Regional requirements: answer
  NO to all, as in `PASTE-5-health-permissions.txt`.)
- **Data safety:** no change. These readings stay on the phone (`dp.health` is excluded from the
  Sheet sync, and a unit test fails if any band number reaches the sync payload), so they are not
  "collected" in Play's sense. Do not declare them as collected.

## After the form is approved

Upload `builds/Daylog-127.aab` as usual (Internal testing first). Until 127 is live, the web app's
Band data switch shows "Needs the latest Daylog update from the Play Store" on builds 126 and older,
and asks nothing.
