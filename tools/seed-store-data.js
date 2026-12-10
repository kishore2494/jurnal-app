/* Seed realistic-looking data for Play Store screenshots.
   Rules learned the hard way:
   - insights must come out POSITIVE (a screenshot saying "workout drags your mood" is bad copy)
   - suppress the backup nudge, what's-new popup, onboarding and the tour, or they cover the shot
   - include SKIPPED habit days so the new three-state chip and heatmap tile are visible */
(function () {
  const t = todayStr(), e = {};
  const HAB = ['workout', 'meditation', 'reading', 'healthyFood'];
  const N = 400;                                   // a FULL year, so 'Year in pixels' is full
  // pass 1 - decide workout days (5 of every 7)
  const w = {};
  for (let i = N - 1; i >= 0; i--) w[i] = (i % 7 !== 2 && i % 7 !== 5);
  // pass 2 - mood carries over: a workout lifts today AND tomorrow, so the next-day
  // insight comes out positive (a screenshot must never read "workout drags your mood")
  for (let i = N - 1; i >= 0; i--) {
    const d = addDays(t, -i);
    const wToday = w[i], wPrev = !!w[i + 1];        // i+1 is the PREVIOUS day
    const mood   = 4.6 + (wToday ? 1.7 : 0) + (wPrev ? 1.5 : 0) + ((i % 3) - 1) * 0.3;
    const energy = 4.4 + (wToday ? 1.9 : 0) + (wPrev ? 1.3 : 0) + ((i % 4) - 1) * 0.3;
    const sleep  = (wToday ? 7.6 : 6.2) + ((i % 3) - 1) * 0.2;
    const hab = {};
    HAB.forEach((k, j) => {
      const r = (i + j * 5) % 11;
      hab[k] = r === 0 ? 0 : (r === 7 ? false : true);   // 0 = skipped, false = a real miss
    });
    hab.workout = wToday ? true : (i % 14 === 0 ? 0 : false);
    e[d] = {
      mood: Math.max(3, Math.min(10, Math.round(mood))),
      energy: Math.max(3, Math.min(10, Math.round(energy))),
      sleepHours: Math.round(sleep * 10) / 10,
      deepWork: wToday ? 3 + (i % 3) * 0.5 : 2,
      screenTime: wToday ? 3.1 + (i % 4) * 0.2 : 5.4 + (i % 3) * 0.3,
      habits: hab,
      tasksDone: 3 + (i % 4), tasksPlanned: 5 + (i % 3),
      win: i % 5 === 0 ? 'Shipped the thing I kept postponing.' : '',
      journal: i === 7
        ? 'Finally finished the book I had been putting off for months. Long run this morning too - felt strong all day. #proud #focused'
        : (i === 30 ? 'Slow month but the streak held. #calm' : (i % 6 === 0 ? 'Good day. #grateful' : '')),
    };
  }
  // leave one gap ~185 days back: a 400-day unbroken streak reads as fake in a store
  // screenshot, and one grey pixel in the year mosaic is barely visible.
  delete e[addDays(t, -186)];
  e[t].mood = 8; e[t].energy = 8;
  e[t].journal = 'Long run, then deep work until noon. #energised #proud';
  localStorage.setItem('dp.entries', JSON.stringify(e));
  // today: a filled-in log that shows the mood grid selected
  const today = e[t]; today.mood = 8; today.energy = 8; today.journal = 'Long run, then deep work until noon. #energised #proud';
  e[t] = today; localStorage.setItem('dp.entries', JSON.stringify(e));

  // ---- health store: screen time / steps / sleep for the whole range, so the
  // Health tab charts are full instead of showing "nothing synced yet" ----
  const hs = {};
  for (let i = N - 1; i >= 0; i--) {
    const d = addDays(t, -i), wToday = w[i];
    const steps    = wToday ? 9200 + (i % 5) * 420 : 4600 + (i % 6) * 300;
    const screenMin= wToday ? 175 + (i % 5) * 12 : 322 + (i % 7) * 14;
    const sleepMin = Math.round(((e[d] && e[d].sleepHours) || 7) * 60);   // the one deleted gap day has no entry
    hs[d] = { steps, distanceKm: +(steps * 0.00072).toFixed(2), calories: 1750 + Math.round(steps * 0.06),
      sleepMin, exerciseMin: wToday ? 42 + (i % 4) * 6 : 11 + (i % 5),
      hr: 63 + (i % 9), screenMin, at: new Date().toISOString() };
    // ---- band data (build 127): MADE-UP numbers shaped like a band's, nobody's real readings.
    // HRV and deep sleep follow the night's length, so their patterns read positively; resting HR
    // is a little lower after a training day; VO2 max is written once a week and creeps up.
    const wPrev = !!w[i + 1], slept = sleepMin / 60;
    const awake = 12 + (i % 4) * 4, asleep = sleepMin - awake;
    Object.assign(hs[d], {
      rhr: Math.round(61 - (wPrev ? 1.5 : 0) - (slept - 6.8) * 1.2 + ((i % 5) - 2) * 0.6),
      hrv: Math.round((44 + (slept - 6.2) * 7 + (i % 4) * 1.5) * 10) / 10,
      spo2: Math.round((96.2 + (i % 6) * 0.25) * 10) / 10,
      resp: Math.round((14.6 - (slept - 6.8) * 0.4 + (i % 3) * 0.15) * 10) / 10,
      skinT: Math.round((((i % 7) - 3) * 0.07) * 100) / 100,
      akcal: wToday ? 520 + (i % 5) * 35 : 190 + (i % 4) * 20,
      slDeep: Math.round(asleep * (0.15 + (slept - 6.2) * 0.03)), slRem: Math.round(asleep * (0.21 + (i % 3) * 0.01)), slAwake: awake,
    });
    hs[d].slLight = asleep - hs[d].slDeep - hs[d].slRem;
    if (i % 7 === 3) hs[d].vo2 = Math.round((42 + (N - i) / N * 2.4) * 10) / 10;
  }
  // today: a rested morning, so the recovery line reads "More recovered than usual"
  hs[t].rhr = 55; hs[t].hrv = 61.5;
  localStorage.setItem('dp.health', JSON.stringify(hs));
  { const s = DB.settings(); s.autoTrack = Object.assign({}, s.autoTrack || {}, { on: true, band: true }); localStorage.setItem('dp.settings', JSON.stringify(s)); }

  // ---- screen time by app (build 126): 45 made-up days for the Screen time page. Productive
  // time follows the mood, so "apps and mood" reads positively; the extra time on rest days goes
  // to video and messaging; games come on random days; only rest days reach 23:00 (so no
  // "late nights" line); today stops at the current hour. The day total becomes dp.health's
  // screenMin, as on a phone. ----
  const rnd = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  const H = s => { const o = {}; s.split(' ').forEach(p => { const [h, w2] = p.split(':'); o[+h] = +w2; }); return o; };
  // pkg, name, Android's category, our plan group, share of the group, opens per minute, hours
  const AP = [
    ['com.whatsapp', 'WhatsApp', null, 'msg', 0.8, 1.0, '7:2 8:3 9:2 10:2 11:2 12:2 13:4 14:2 15:2 16:2 17:2 18:3 19:3 20:4 21:4 22:3'],
    ['com.google.android.apps.messaging', 'Messages', null, 'msg', 0.08, 1.5, '10:1 13:1 18:1'],
    ['com.google.android.dialer', 'Phone', null, 'msg', 0.12, 0.8, '11:1 15:1 19:1'],
    ['com.instagram.android', 'Instagram', 'social', 'social', 0.65, 0.45, '7:2 8:2 13:4 19:2 21:4 22:4'],
    ['com.reddit.frontpage', 'Reddit', 'social', 'social', 0.2, 0.3, '8:1 13:2 22:2'],
    ['com.linkedin.android', 'LinkedIn', 'social', 'social', 0.15, 0.5, '9:1 13:1 17:1'],
    ['com.google.android.youtube', 'YouTube', 'video', 'video', 0.7, 0.12, '8:1 13:2 20:3 21:5 22:5'],
    ['com.netflix.mediaclient', 'Netflix', 'video', 'video', 0.2, 0.03, '21:3 22:3'],
    ['com.spotify.music', 'Spotify', 'audio', 'video', 0.1, 0.3, '7:2 18:2'],
    ['com.duolingo', 'Duolingo', null, 'learn', 0.45, 0.15, '7:3 8:1'],
    ['com.nis.app', 'Inshorts', 'news', 'learn', 0.3, 0.3, '8:2 13:1'],
    ['com.amazon.kindle', 'Kindle', null, 'learn', 0.25, 0.1, '21:1 22:2'],
    ['in.swiggy.android', 'Swiggy', null, 'shop', 0.4, 0.3, '13:2 20:2'],
    ['com.phonepe.app', 'PhonePe', null, 'shop', 0.3, 1.2, '12:1 19:1'],
    ['com.amazon.mShop.android.shopping', 'Amazon', null, 'shop', 0.3, 0.3, '14:1 21:1'],
    ['com.android.chrome', 'Chrome', null, 'util', 0.5, 0.5, '10:2 15:2 20:1'],
    ['com.google.android.apps.maps', 'Maps', 'maps', 'util', 0.2, 0.3, '8:1 18:2'],
    ['com.google.android.apps.photos', 'Photos', 'image', 'util', 0.18, 0.6, '19:1 22:1'],
    ['com.google.android.GoogleCamera', 'Camera', 'image', 'util', 0.12, 0.8, '12:1 18:1'],
    ['com.google.android.gm', 'Gmail', 'productivity', 'prod', 0.25, 0.6, '9:3 10:2 14:2 16:1'],
    ['com.notion.id', 'Notion', 'productivity', 'prod', 0.35, 0.2, '10:3 11:3 15:3 16:2'],
    ['com.Slack', 'Slack', 'productivity', 'prod', 0.25, 0.6, '9:2 11:2 14:2 17:2'],
    ['com.google.android.calendar', 'Calendar', 'productivity', 'prod', 0.05, 1.0, '9:1 14:1'],
    ['io.github.kishore2494.dailypulse', 'Daylog', null, 'prod', 0.1, 0.5, '7:1 22:2'],
    ['com.strava', 'Strava', null, 'health', 1, 0.3, '18:3 19:1'],
    ['com.supercell.clashroyale', 'Clash Royale', 'game', 'games', 1, 0.1, '21:2 22:3'],
  ].map(x => ({ pkg: x[0], l: x[1], c: x[2], g: x[3], sh: x[4], op: x[5], hrs: H(x[6]) }));
  const apps = {}, ameta = {}, nowD = new Date(), nowMin = nowD.getHours() * 60 + nowD.getMinutes();
  AP.forEach(a => { ameta[a.pkg] = { l: a.l, c: a.c }; });
  for (let i = 44; i >= 0; i--) {
    const d = addDays(t, -i), wd = w[i], ent = e[d];
    if (!ent || !hs[d]) continue;
    const T = 230 + (wd ? 0 : 50) + 60 * rnd(i, 8);    // the day total; dp.health gets the same below
    const plan = { prod: 30 + 24 * ((+ent.mood || 6) - 5) + rnd(i, 1) * 3,
      health: wd ? 12 + rnd(i, 2) * 6 : (rnd(i, 2) < 0.3 ? 2 : 0),
      games: rnd(i, 3) < 0.3 ? 15 + rnd(i, 4) * 25 : 0 };
    const R = Math.max(30, T - plan.prod - plan.health - plan.games);
    const wt = wd ? { msg: 0.30, social: 0.24, video: 0.16, learn: 0.10, shop: 0.06, util: 0.14 }
                  : { msg: 0.26, social: 0.22, video: 0.30, learn: 0.05, shop: 0.07, util: 0.10 };
    const ks = Object.keys(wt), wsum = ks.reduce((s, k, j) => s + wt[k] * (0.35 + 1.3 * rnd(i, 10 + j)), 0);
    ks.forEach((k, j) => { plan[k] = R * wt[k] * (0.35 + 1.3 * rnd(i, 10 + j)) / wsum; });
    // minutes per app per hour
    const per = {}, dayH = new Array(24).fill(0);
    AP.forEach((a, j) => {
      let share = a.sh;
      if (a.pkg === 'com.netflix.mediaclient' && wd) share = 0;              // films on rest days only
      if (a.pkg === 'com.google.android.youtube' && wd) share = 0.9;
      const m = (plan[a.g] || 0) * share * (0.85 + 0.3 * rnd(i, 40 + j));
      if (!(m > 0.4)) return;
      const hrs = Object.assign({}, a.hrs);
      if (!wd && (a.pkg === 'com.google.android.youtube' || a.pkg === 'com.instagram.android')) hrs[23] = 2;
      const sw = Object.values(hrs).reduce((s, v) => s + v, 0), arr = new Array(24).fill(0);
      Object.keys(hrs).forEach(h => { arr[h] = m * hrs[h] / sw; });
      if (i === 0) for (let h = 0; h < 24; h++) { if (h * 60 >= nowMin) arr[h] = 0; else if (h * 60 + 60 > nowMin) arr[h] *= (nowMin - h * 60) / 60; }
      per[a.pkg] = arr; arr.forEach((v, h) => { dayH[h] += v; });
    });
    for (let h = 0; h < 24; h++) if (dayH[h] > 58) { const f = 58 / dayH[h]; Object.values(per).forEach(arr => { arr[h] *= f; }); dayH[h] = 58; }
    const rec = { t: 0, a: {}, h: stHourEnc(dayH.map(v => v * 60000)), u: Math.round(wd ? 62 + rnd(i, 5) * 18 : 86 + rnd(i, 5) * 24), us: 'k',
      at: i === 0 ? Date.now() : new Date(addDays(d, 1) + 'T09:00:00').getTime() };
    AP.forEach((a, j) => {
      const arr = per[a.pkg]; if (!arr) return;
      const min = arr.reduce((s, v) => s + v, 0); if (min < 0.2) return;
      const sec = Math.round(min * 60), v = [sec, Math.max(1, Math.round(min * a.op * (0.8 + 0.4 * rnd(i, 70 + j))))];
      if (min >= 5) v.push(stHourEnc(arr.map(x => x * 60000)));
      rec.a[a.pkg] = v; rec.t += sec;
    });
    if (!rec.t) { delete hs[d].screenMin; continue; }   // a screenshot before 7 am: nothing yet today
    const used = dayH.map((v, h) => v > 0.3 ? h : -1).filter(h => h >= 0);
    rec.f = Math.min(used[0] * 60 + Math.round(rnd(i, 6) * 25), i === 0 ? nowMin : 1439);
    rec.l = Math.min(used[used.length - 1] * 60 + 25 + Math.round(rnd(i, 7) * 30), i === 0 ? nowMin : 1439);
    apps[d] = rec; hs[d].screenMin = Math.round(rec.t / 60);
  }
  localStorage.setItem('dp.apps', JSON.stringify(apps));
  localStorage.setItem('dp.appmeta', JSON.stringify(ameta));
  localStorage.setItem('dp.usageApps', '1');
  localStorage.setItem('dp.health', JSON.stringify(hs));

  // ---- timelog: a night of sleep + two deep-work blocks + gym per day, so the
  // 24-hour timeline has something to draw ----
  const tl = [];
  for (let i = 20; i >= 0; i--) {
    const d = addDays(t, -i), d0 = new Date(d + 'T00:00:00').getTime();
    const id = 'shot' + d.replace(/-/g, '');
    tl.push({ id: id + 'a', act: 'sleep', start: d0 - 42 * 60000, end: d0 + (6 * 60 + 48) * 60000, upd: d0 });
    tl.push({ id: id + 'b', act: 'work',  start: d0 + 9.4 * 3.6e6, end: d0 + 12.3 * 3.6e6, upd: d0 });
    tl.push({ id: id + 'c', act: 'work',  start: d0 + 14.1 * 3.6e6, end: d0 + 16.7 * 3.6e6, upd: d0 });
    if (w[i]) tl.push({ id: id + 'd', act: 'gym', start: d0 + 18.2 * 3.6e6, end: d0 + 19.3 * 3.6e6, upd: d0 });
    tl.push({ id: id + 'e', act: 'eating', start: d0 + 13 * 3.6e6, end: d0 + 13.7 * 3.6e6, upd: d0 });
  }
  tl.sort((a, b) => a.start - b.start);
  localStorage.setItem('dp.timelog', JSON.stringify(tl));

  // pomodoro history so the Focus stats aren't empty
  const ph = {};
  for (let i = 30; i >= 0; i--) ph[addDays(t, -i)] = 2 + (i % 5);
  localStorage.setItem('dp.pomohist', JSON.stringify(ph));

  // ---- trips: three MADE-UP routes (synthetic shapes near a London park, nobody's real track),
  // so the Trips list, a trip's page and the share picture have something to draw ----
  let trips = 0;
  if (typeof tripMake === 'function') {
    const R = 6371008.8, rad = Math.PI / 180, lat0 = 51.5076, lon0 = -0.1717;
    let sd = 11; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647) - 0.5;
    const ll = (x, y) => [lat0 + y / R / rad, lon0 + x / (R * Math.cos(lat0 * rad)) / rad];
    // one fix a second along waypoints (metres east, north) at about `v` m/s, with GPS wander
    // that drifts slowly (a phone's fixes are filtered: they wander, they do not jitter)
    const fixes = (wps, v, t0, alt) => {
      const seg = []; for (let i = 1; i < wps.length; i++) seg.push(Math.hypot(wps[i][0] - wps[i - 1][0], wps[i][1] - wps[i - 1][1]));
      const tot = seg.reduce((a, b) => a + b, 0), out = [];
      let k = 0, along = 0, t = t0, ex = 0, ey = 0;
      for (let d = 0; d <= tot; d += v * (0.9 + 0.2 * (rnd() + 0.5))) {
        while (k < seg.length - 1 && along + seg[k] < d) { along += seg[k]; k++; }
        const f = seg[k] ? (d - along) / seg[k] : 0, a = wps[k], b = wps[k + 1];
        ex = ex * 0.95 + rnd() * 0.5; ey = ey * 0.95 + rnd() * 0.5;
        const p = ll(a[0] + (b[0] - a[0]) * f + ex, a[1] + (b[1] - a[1]) * f + ey);
        out.push({ t, lat: p[0], lon: p[1], acc: 4 + Math.abs(rnd()) * 6, alt: alt ? alt(d / tot) + rnd() * 1.2 : null, spd: v });
        t += 1000;
      }
      return out;
    };
    const at = (n, h, m) => { const d = new Date(addDays(t, -n) + 'T00:00:00'); d.setHours(h, m, 0, 0); return d.getTime(); };
    const mk = (id, kind, wps, v, start, alt) => { const f = fixes(wps, v, start, alt); return tripMake({ id, kind, start, end: f[f.length - 1].t + 4000, fixes: f, src: 'native' }); };
    // a run: down the street to the park, once round it, and back (a "lollipop")
    const stem = [[0, 0], [0, 170], [230, 170], [230, 400], [360, 520]];
    const loop = []; for (let i = 0; i <= 120; i++) { const th = -Math.PI / 2 + i / 120 * 2 * Math.PI, u = th + Math.PI / 2, r = 400 * (1 + 0.15 * Math.sin(3 * u) + 0.07 * Math.sin(5 * u)); loop.push([360 + 1.3 * r * Math.cos(th), 920 + r * Math.sin(th)]); }
    const run = stem.concat(loop.slice(1), stem.slice(0, -1).reverse());
    // a ride along a winding river path, one way
    const ride = []; for (let i = 0; i <= 90; i++) { const x = i * 100; ride.push([x - 3600, -1400 + 700 * Math.sin(x / 1400) + 220 * Math.sin(x / 470)]); }
    // an evening walk round a few blocks
    const walk = [[0, 0], [0, -250], [-320, -250], [-320, -520], [80, -520], [80, -250], [0, -250], [0, 0]];
    const L = [mk('seedrun', 'run', run, 2.9, at(1, 6, 40), f => 24 + 16 * Math.sin(Math.PI * Math.min(1, Math.max(0, (f - 0.25) / 0.5)))),
      mk('seedride', 'cycle', ride, 5.8, at(3, 17, 55), f => 18 + 9 * Math.sin(f * 7)),
      mk('seedwalk', 'walk', walk, 1.35, at(2, 19, 10))].filter(Boolean);
    tripsSave(L); trips = L.length;
  }

  // quiet everything that would cover a screenshot
  localStorage.setItem('dp.onboarded', '1');
  localStorage.setItem('dp.tourDone', '1');
  localStorage.setItem('dp.whatsnew', WHATS_NEW.v);
  localStorage.setItem('dp.lastBackup', String(Date.now()));
  localStorage.setItem('dp.backupNudge', String(Date.now()));
  localStorage.removeItem('dp.throwbackOff');
  localStorage.removeItem('dp.moodMeterOff');
  return 'seeded ' + Object.keys(e).length + ' days · health ' + Object.keys(hs).length + ' · apps ' + Object.keys(apps).length + ' · timelog ' + tl.length + ' · trips ' + trips;
})();
