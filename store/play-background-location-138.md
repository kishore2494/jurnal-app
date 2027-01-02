# Play Console: Location permissions, background location (needed for build 140)

Build 140 (138 was never uploaded) = build 139 + **Record my travel by itself**: when the phone notices that the person walks, rides or drives, it
records distance, time and route, also while Daylog is closed. Android calls that background location
(`ACCESS_BACKGROUND_LOCATION`). Google reviews every app that asks for it, by hand, with a video. Until the form is approved
no build with this permission goes to production.

**Everything here needs Kishore's OK before it is sent** (upload, form, video).

## Where

Play Console ▸ Daylog ▸ App content ▸ Sensitive app permissions ▸ **Location permissions**. It appears once a build with the
permission was uploaded to any track. Kishore, 3 January 2027: not internal testing, straight to production. So: a production release with the 140 file in the Play Console website, then the form, then "Send for review".

## What to fill in

**App purpose**

> Daylog is a private journal and day log. It shows people where their day went: sleep, work, travel, phone time. Everything is stored on the phone.

**Location access: the one feature that needs location in the background**

> Record my travel by itself. When the phone's activity recognition reports that the user started walking, cycling or riding in a vehicle, Daylog records the distance, duration and route of that journey and adds it to the user's own daily timeline. Journeys begin at any time of the day, usually with the phone in a pocket and the app closed, so a journey can only be recorded if location is available in the background. With "only while using the app" the user would have to open the app and tap Start before every journey, which is the manual "Trips" feature the app already has, and forgotten journeys would be missing from the day.
>
> It is off by default. The user switches it on under Trips or at the foot of the Time screen, reads a full-screen explanation that says that location data is collected even when the app is closed or not in use, taps Continue, and then chooses "Allow all the time". While a journey is recorded a foreground service shows a notification with the distance and a Stop button. GPS runs only during a journey and stops when the user has arrived. The route is stored on the phone only. It is never uploaded, shared, sold or used for advertising.

**Does the app use location in the foreground too?** Yes: Trips, started by the user with a tap.

**Video** (30 to 60 seconds, unlisted link), in this order, because this is what the reviewers look for:

1. Menu ▸ Trips ▸ the switch "Record my travel by itself" (off).
2. Tap it: the explanation, held long enough to read.
3. Continue ▸ Android's question for physical activity ▸ for location ▸ "Allow all the time".
4. Close the app. The journey begins by itself: the notification with the distance.
5. Open Daylog: the journey in Trips and on the Time screen.
6. The switch again: off.

**Foreground service form (Location):** it says today that the user starts every trip. Add:

> If the user has switched on "Record my travel by itself" and allowed location all the time, a journey that the phone's activity recognition reports starts the same service, with the same notification and Stop button.

**Health apps form (physical activity):** add that the "Travel" information also starts that recording when the user has switched it on.

**Data safety:** no change. Location is not "collected" in Google's sense, because it never leaves the phone.

**Privacy policy:** has its own point for it (privacy.html, "Location in the background"). It must be live before the form is sent.

## If Google says no

The feature is its own switch and its own permission. The next build = 140 without the permission line: everything else stays, and the switch does not show (`autoOn` answers that it is not allowed, so leave the methods out too).
