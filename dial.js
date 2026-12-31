/* ============================================================
   DIAL — test design no. 2 (Settings ▸ Labs ▸ "Try the Dial design"), 2026-12-26

   The maker: "rebuild the UI and UX from scratch ... for testing, like the one testing UI we
   already have ... a lot of animations". This is a second design next to the story look, behind
   dp.labsNew = '2' (story = '1', the current app = no key). Never both.

   The idea: a day is a dial. Noon is at the top and midnight at the bottom, so the sun travels
   over the top of the ring and under the horizon at night (the Daylog logo). The ring fills with what
   you did (Time blocks, sleep), every habit is a bead that drops into its socket, and the face in
   the middle is your mood. A finished day becomes a coin on the shelf above the dial, and all your
   coins are one tap away (All days).

   What makes it feel good is that every tap leaves something you can see, and that it ends: the day
   can be closed. The rules of the first test version hold here too: no guilt (an empty day is an
   empty slot, never red), no urgency, no random rewards, nothing new that notifies.

   How it is built:
   - This file and dial.css load only while the design is on (the loader in index.html, or
     dialSet() in app.js the moment it is switched on). app.js calls in through `dialOn()`:
     renderToday, refreshTodayRing, refreshHabitChip, show, renderNav, applyTheme, handleBack.
   - It stores nothing of its own but dp.dlClosed (the day you closed, this phone only). All input
     goes through the same `draft` + autosaveDraft() and the same Log sections (SEC) as the
     current Log, so switching back loses nothing.
   - Motion is transform, opacity and stroke-dashoffset only. With "reduce motion" on, everything
     simply appears.
   Globals of app.js (draft, logDate, HABITS, DB, icon ...) are read when a function runs, never
   while this file loads: it loads first.
   ============================================================ */
window.Dial = (function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const C = 170, R_RING = 149, W_RING = 24, R_BEAD = 118, R_FACE = 74;
  const WORDS = ['', 'Rough', 'Rough', 'Low', 'Low', 'Okay', 'Okay', 'Good', 'Good', 'Great', 'Great'];
  const BEADS = ['#ffb719', '#ff6047', '#22a06b', '#2f86eb', '#e0559a', '#12a5a5', '#8b6be0', '#f07a28'];
  const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const $ = (s, r) => (r || document).querySelector(s);
  const has = v => v != null && v !== '' && !isNaN(+v);
  const minOf = ms => { const d = new Date(ms); return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60; };
  const esc = s => escapeHtml(String(s == null ? '' : s));

  let S = { day: null, mood: null, done: new Set(), sheet: null, played: null, dir: 0, face: null, raf: 0, ctx: null, fan: false, wall: false };

  /* ---------- geometry: minutes of the day → a point on the ring (noon up, midnight down) ---------- */
  const ang = m => (m / 1440 * 360 - 180) * Math.PI / 180;
  const pt = (r, m) => [C + r * Math.sin(ang(m)), C - r * Math.cos(ang(m))];
  function arc(r, a, b) {
    if (b - a >= 1439.5) b = a + 1439.5;
    const [x1, y1] = pt(r, a), [x2, y2] = pt(r, b);
    return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${r} ${r} 0 ${b - a > 720 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
  }
  /* What the ring shows for a day: [{ a, b, c, n }] in minutes, cut to the day, in order. Time blocks
     first; without a tracked sleep, the night comes from the Log's bed and wake times. */
  function blocks(day, en, log) {
    const t0 = new Date(day + 'T00:00:00').getTime(), t1 = new Date(addDays(day, 1) + 'T00:00:00').getTime(), now = Date.now(), out = [];
    (log || DB.timelog()).concat(window.Auto ? Auto.segs(day) : []).forEach(s => {
      if (!s || !s.start) return;
      const a = Math.max(s.start, t0), b = Math.min(s.end == null ? now : s.end, t1); if (b - a < 60000) return;
      const act = actById(s.act) || {};
      out.push({ a: a === t0 ? 0 : minOf(a), b: b === t1 ? 1440 : minOf(b), c: act.color || '#8aa0b8', n: act.name || '', act: s.act, live: s.end == null });
    });
    if (en && !out.some(x => x.act === 'sleep') && /^\d\d:\d\d$/.test(en.wakeTime || '')) {
      const hm = v => +v.slice(0, 2) * 60 + +v.slice(3), w = hm(en.wakeTime), b = /^\d\d:\d\d$/.test(en.bedTime || '') ? hm(en.bedTime) : null;
      const a = b != null && b < w ? b : 0; if (w - a > 1) out.push({ a, b: w, c: (actById('sleep') || {}).color || '#a78bfa', n: 'Sleep', act: 'sleep' });
    }
    return out.filter(x => x.b > x.a).sort((x, y) => x.a - y.a);
  }
  const habitsShown = () => (typeof HABITS !== 'undefined' ? HABITS : []);
  const beadColor = (h, i) => h.color || BEADS[i % BEADS.length];

  /* ---------- the face: one number (mood 1–10) drives eyes, brows and mouth ---------- */
  function faceParts(m) {
    if (m == null) return { mouth: 'M-9 21Q0 27 9 21', fill: false, eye: 1.4, brow: 0, by: -28, browOn: false };   // no mood yet: asleep
    const t = m == null ? 0.5 : (m - 1) / 9;                    // 0 rough … 1 great
    const my = 24 - t * 4, bend = m == null ? 0 : (t - 0.42) * 46, half = 20 + t * 8;
    const open = Math.max(0, (t - 0.72) / 0.28);                 // great: the mouth opens
    const mouth = `M${-half} ${my}Q0 ${my + bend} ${half} ${my}` + (open > 0.02 ? `Q0 ${my + bend + open * 22} ${-half} ${my}Z` : '');
    const eye = m == null ? 1.6 : 7.5 + t * 2.5 - Math.max(0, t - 0.8) * 14;
    return { mouth, fill: open > 0.02, eye, brow: (0.42 - t) * 22, by: -26 - t * 5, browOn: m != null && t < 0.45 };
  }
  function drawFace(m) {
    const f = $('#dl-face'); if (!f) return; const p = faceParts(m);
    const mo = f.querySelector('.dl-mouth'); mo.setAttribute('d', p.mouth); mo.classList.toggle('open', p.fill);
    f.querySelectorAll('.dl-eye').forEach(e => e.setAttribute('ry', Math.max(1.4, p.eye).toFixed(2)));
    f.querySelectorAll('.dl-brow').forEach((b, i) => { b.setAttribute('transform', `translate(${i ? 23 : -23} ${p.by.toFixed(1)}) rotate(${(i ? 1 : -1) * p.brow})`); b.style.opacity = p.browOn ? 1 : 0; });
  }
  /* A spring to the new mood, so the face passes through every expression on the way. */
  function faceTo(m) {
    cancelAnimationFrame(S.raf);
    if (m == null || S.face == null || calm()) { S.face = m; drawFace(m); return; }
    let v = 0, x = S.face, last = performance.now();
    const step = t => {
      const dt = Math.min(0.032, (t - last) / 1000); last = t;
      v += ((m - x) * 210 - v * 17) * dt; x += v * dt; S.face = x; drawFace(Math.max(0.4, Math.min(10.6, x)));
      if (Math.abs(m - x) > 0.01 || Math.abs(v) > 0.02) S.raf = requestAnimationFrame(step); else { S.face = m; drawFace(m); }
    };
    S.raf = requestAnimationFrame(step);
  }

  /* ---------- the dial ---------- */
  function sunSVG(min) {
    const day = min >= 360 && min < 1080;
    return day ? `<circle r="17" class="dl-sun-r"/>${[...Array(8)].map((_, i) => `<rect x="-1.6" y="-15" width="3.2" height="5" rx="1.6" class="dl-ray" transform="rotate(${i * 45})"/>`).join('')}<circle r="8" class="dl-sun-c"/>`
      : `<circle r="17" class="dl-moon-r"/><path class="dl-moon-c" d="M4.5 -8.6A9.4 9.4 0 1 0 8.6 4.4A7.4 7.4 0 0 1 4.5 -8.6Z"/>`;
  }
  function dialSVG(day, en, play) {
    const today = day === todayStr(), now = today ? minOf(Date.now()) : 1440, bl = blocks(day, en), hs = habitsShown();
    const ticks = [...Array(24)].map((_, h) => { const [x1, y1] = pt(166, h * 60), [x2, y2] = pt(h % 6 ? 163.5 : 168.5, h * 60); return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="dl-tick"/>`; }).join('');
    const num = [[720, '12'], [1080, '18'], [0, '0'], [360, '6']].map(([m, t]) => { const [x, y] = pt(m === 0 ? 90 : 95, m); return `<text x="${x.toFixed(1)}" y="${(y + (m === 360 || m === 1080 ? -7 : 4.5)).toFixed(1)}" class="dl-num${m === 0 ? ' n' : ''}">${t}</text>`; }).join('');
    const span = Math.max(60, now), dly = m => play ? (m / span * 620).toFixed(0) : 0;
    const arcs = bl.map(b => `<path d="${arc(R_RING, b.a + (b.a ? 1.5 : 0), Math.max(b.a + 3, b.b - 1.5))}" pathLength="1" class="dl-arc${b.live ? ' live' : ''}" style="stroke:${esc(b.c)};--d:${dly(b.a)}ms;--t:${Math.max(160, Math.round((b.b - b.a) / span * 620))}ms"><title>${esc(b.n)}</title></path>`).join('');
    const n = hs.length, beads = hs.map((h, i) => {
      const a = (i + 0.5) / n * 2 * Math.PI, x = C + R_BEAD * Math.sin(a), y = C - R_BEAD * Math.cos(a), on = S.done.has(h.key), r = n > 14 ? 6 : n > 9 ? 7.5 : 9;
      return `<g class="dl-bead${on ? ' on' : ''}" data-bead="${esc(h.key)}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="${r}" class="dl-sock"/><circle r="${r}" class="dl-fill" style="fill:${esc(beadColor(h, i))};--d:${play ? 420 + i * 45 : 0}ms"/></g>`;
    }).join('');
    const lines = [0, 1, 2].map(i => `<rect x="${C - 44 + i * 13}" y="${C + 103 + i * 9}" width="${88 - i * 26}" height="4" rx="2" class="dl-hz"/>`).join('');
    const c = has(en.mood) ? moodColor(en.mood) : '';
    return `<svg class="dl-svg${play ? ' play' : ''}" viewBox="0 0 340 340" role="img" aria-label="${esc(dialSay(day, en, bl))}">
      <defs><clipPath id="dl-low"><rect x="0" y="${C}" width="340" height="${C}"/></clipPath></defs>
      <g class="dl-ticks">${ticks}</g>
      <circle cx="${C}" cy="${C}" r="${R_RING}" class="dl-track" stroke-width="${W_RING}"/>
      ${now > 2 ? `<path d="${arc(R_RING, 0, now)}" class="dl-past" stroke-width="${W_RING}"/>` : ''}
      <circle cx="${C}" cy="${C}" r="133" class="dl-sky"/><circle cx="${C}" cy="${C}" r="133" class="dl-night" clip-path="url(#dl-low)"/>
      ${lines}${num}
      <g class="dl-arcs" stroke-width="${W_RING}" data-dl-go="time">${arcs}</g>
      <g class="dl-beads">${beads}</g>
      <circle cx="${C}" cy="${C}" r="${R_FACE}" class="dl-pulse"/>
      <g class="dl-head"><circle cx="${C}" cy="${C}" r="${R_FACE}" class="dl-disc${c ? '' : ' none'}" style="${c ? 'fill:' + c : ''}"/>
        <g id="dl-face" transform="translate(${C} ${C})"><ellipse cx="-23" cy="-8" rx="6.2" ry="8" class="dl-eye"/><ellipse cx="23" cy="-8" rx="6.2" ry="8" class="dl-eye"/>
          <rect x="-10" y="-2" width="20" height="4" rx="2" class="dl-brow"/><rect x="-10" y="-2" width="20" height="4" rx="2" class="dl-brow"/><path class="dl-lid" d="M-33 -9Q-24 0 -15 -9M15 -9Q24 0 33 -9"/><path class="dl-mouth" d="M-20 24Q0 24 20 24"/></g></g>
      ${today ? `<g class="dl-now" style="--from:${play ? -180 : now / 1440 * 360 - 180}deg;--to:${(now / 1440 * 360 - 180).toFixed(2)}deg"><g transform="translate(${C} ${C - R_RING})"><g class="dl-orb" style="--up:${(180 - now / 1440 * 360).toFixed(2)}deg">${sunSVG(now)}</g></g></g>` : ''}
    </svg>`;
  }
  function dialSay(day, en, bl) {
    const h = habitsShown(), p = [day === todayStr() ? 'Today' : prettyDate(day)];
    p.push(has(en.mood) ? 'mood ' + en.mood + ' of 10' : 'no mood yet');
    if (h.length) p.push(S.done.size + ' of ' + h.length + ' habits');
    if (bl.length) p.push(bl.length + (bl.length === 1 ? ' time block' : ' time blocks'));
    return p.join(', ');
  }

  /* ---------- a coin: a whole day in 44 px ---------- */
  function coin(day, en, log, size) {
    const logged = en && !en.sample && entryHasContent(en), bl = logged || day <= todayStr() ? blocks(day, en, log) : [];
    if (!logged && !bl.length) return `<svg class="dl-coin dl-blank" viewBox="0 0 44 44" width="${size}" height="${size}" aria-hidden="true"><circle cx="22" cy="22" r="17"/></svg>`;
    const s = 19 / R_RING, hs = habitsShown(), dn = hs.filter(h => hVal(en || {}, h.key) === H_DONE).length;
    const ring = bl.length ? bl.map(b => `<path d="${arc(R_RING, b.a, Math.max(b.b, b.a + 12))}" style="stroke:${esc(b.c)}"/>`).join('')
      : dn ? `<path d="${arc(R_RING, 0, dn / hs.length * 1440)}" style="stroke:#ffb719"/>` : '';
    return `<svg class="dl-coin" viewBox="0 0 44 44" width="${size}" height="${size}" aria-hidden="true"><circle cx="22" cy="22" r="19" class="dl-c-t"/>
      <g transform="translate(22 22) scale(${s.toFixed(4)}) translate(${-C} ${-C})" class="dl-c-a">${ring}</g>
      <circle cx="22" cy="22" r="13" class="dl-c-m" style="${en && has(en.mood) ? 'fill:' + moodColor(en.mood) : ''}"/>${en && has(en.mood) ? miniFace(+en.mood) : ''}</svg>`;
  }
  function miniFace(m) { const t = (m - 1) / 9; return `<g class="dl-c-f"><circle cx="18" cy="20.5" r="1.4"/><circle cx="26" cy="20.5" r="1.4"/><path d="M17.5 25.5Q22 ${(25.5 + (t - 0.42) * 8).toFixed(1)} 26.5 25.5"/></g>`; }
  function shelfHTML() {
    const t = todayStr(), e = DB.entriesRO(), log = DB.timelog();
    let end = addDays(logDate, 3); if (end > t) end = t;
    let out = '';
    for (let i = 6; i >= 0; i--) {
      const d = addDays(end, -i), en = d === logDate ? draft : e[d], on = d === logDate;
      out += `<button type="button" class="dl-slot${on ? ' on' : ''}" data-dl-day="${d}" style="--i:${6 - i}" aria-label="${esc(prettyDate(d))}"${on ? ' aria-current="date"' : ''}><span class="dl-wd">${esc(new Date(d + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'narrow' }))}</span><span class="dl-cw">${coin(d, en, log, 40)}</span></button>`;
    }
    return `<div class="dl-shelf" role="group" aria-label="Your days">${out}</div>`;
  }

  /* ---------- the Log ---------- */
  const fmtH = v => { const h = Math.floor(+v), m = Math.round((+v - h) * 60); return m === 60 ? (h + 1) + 'h' : m ? `${h}h ${m}m` : h + 'h'; };
  const words = s => String(s || '').trim().split(/\s+/).filter(Boolean).length;
  /* The tiles under the dial: one per Log section that is switched on, in the person's own order. */
  function tiles() {
    const c = S.ctx, on = new Set(logSecCfg().filter(s => !s.hidden).map(s => s.id)), out = [];
    c.wide.forEach(f => out.push({ id: 'f:' + f.key, ico: f.key === 'sleepHours' ? 'moon' : 'target', t: f.label, v: has(draft[f.key]) && +draft[f.key] > 0 ? fmtH(draft[f.key]) : '', add: 'Add' }));
    const push = (id, ico, t, v, add) => { if (on.has(id)) out.push({ id, ico, t, v, add }); };
    const tc = taskCountsKept(logDate, DB.entry(logDate)), w = words(draft.journal), wd = (DB.entry(logDate) || {}).workoutsDone;
    logSecCfg().forEach(s => {
      if (s.id === 'reflection') push('reflection', 'pencil', 'Write', w ? w + (w === 1 ? ' word' : ' words') : '', 'A line about today');
      else if (s.id === 'tasks') push('tasks', 'check', 'Tasks', tc.planned ? `${tc.done} of ${tc.planned}` : '', 'Add a task');
      else if (s.id === 'media') push('media', 'camera', 'Photos & voice', '', 'Keep a picture');
      else if (s.id === 'workout') push('workout', 'dumbbell', 'Workout', wd ? wd + (wd > 1 ? ' exercises' : ' exercise') : '', 'Log it');
      else if (s.id === 'health' && c.html('health')) push('health', 'heart', 'Body', '', 'Steps, sleep, screen');
      else if (s.id === 'trips' && c.html('trips')) push('trips', 'route', 'Trips', '', 'Record a route');
      else if (s.id === 'meals' && c.html('meals')) push('meals', 'utensils', 'Meals', '', 'What you planned');
      else if (s.id === 'moodgrid') push('moodgrid', 'smile', 'Name the feeling', '', 'More than a number');
      else if (s.id === 'core' && c.html('core')) push('core', 'chart', 'Numbers', '', 'Your own fields');
      else if (s.id === 'deep') push('deep', 'layers', 'Deep log', '', 'The long version');
      else if (s.id === 'weekly' && c.html('weekly')) push('weekly', 'calendar', 'Weekly review', '', 'Wins and focus');
    });
    return out;
  }
  const TINT = { 'f:sleepHours': '#8b6be0', 'f:deepWorkHours': '#2f86eb', reflection: '#ff6047', tasks: '#22a06b', media: '#e0559a', workout: '#f07a28', health: '#e2475f', trips: '#12a5a5', meals: '#d99400', moodgrid: '#ffb719', core: '#2f86eb', deep: '#5b6b80', weekly: '#12a5a5' };
  const ico = (n, z) => { const s = icon(n, z); return /^<svg/.test(s) ? s : icon('sparkle', z); };
  function deckHTML() {
    return tiles().map((x, i) => `<button type="button" class="dl-tile${x.v ? ' has' : ''}" data-dl-open="${esc(x.id)}" style="--c:${TINT[x.id] || '#2f86eb'};--i:${i}"><span class="dl-ti">${ico(x.ico, 20)}</span><span class="dl-tt">${esc(stripLeadEmoji(x.t))}</span><span class="dl-tv">${esc(x.v || x.add || 'Add')}</span></button>`).join('');
  }
  function habitsHTML() {
    const hs = habitsShown(); if (!hs.length || logSecHidden('checklist')) return '';
    return `<section class="dl-habits"><div class="dl-row-h"><h2>Habits</h2><button type="button" class="dl-link" data-dl-open="checklist">Edit</button></div>
      <div class="dl-hs">${hs.map((h, i) => habitBtn(h, i)).join('')}</div></section>`;
  }
  function habitBtn(h, i) {
    const st = hVal(draft, h.key), g = goalFor(h.key), raw = (draft.habits || {})[h.key], n = typeof raw === 'number' ? raw : raw === true && g ? g.n : 0;
    const e = typeof HABIT_ICON !== 'undefined' && HABIT_ICON[h.key] ? icon(HABIT_ICON[h.key], 24) : `<span class="dl-emo">${esc(h.emoji || '•')}</span>`;
    const part = g && raw != null && st !== H_DONE ? Math.max(0.06, Math.min(1, n / (g.n || 1))) : 0;
    return `<button type="button" class="dl-h${st === H_DONE ? ' on' : ''}${st === H_SKIP ? ' skip' : ''}" data-habit="${esc(h.key)}" aria-pressed="${st === H_DONE}" aria-label="${esc(h.label)}${g ? `, ${n} of ${g.n}` : ''}">
      <span class="dl-hb" style="--c:${esc(beadColor(h, i))};--p:${part}"><i></i>${e}<b class="dl-hk"><svg viewBox="0 0 16 16" width="14" height="14"><path d="M3 8.6 6.6 12 13 4.6"/></svg></b></span>
      <span class="dl-hl">${esc(h.label)}</span>${g ? `<span class="dl-hn">${raw != null ? n : 0}/${g.n}</span>` : ''}</button>`;
  }
  const RAIL = { mood: ['How is today?', 'Mood'], energy: ['And your energy?', 'Energy'] };
  function railHTML(k) {
    // the rail stands in for the mood & energy sliders and for the mood grid: it goes only when both are off
  if (!coreCfg().some(f => f.key === k && (!f.hidden || !logSecHidden('moodgrid')))) return '';
    const v = draft[k], set = has(v) && +v >= 1;
    if (k === 'energy' && !set && !(has(draft.mood) && +draft.mood >= 1)) return `<div class="dl-rail wait" data-dl-rail="${k}"></div>`;
    return `<div class="dl-rail${set ? ' set' : ''}" data-dl-rail="${k}">${railIn(k)}</div>`;
  }
  function railIn(k) {
    const v = +draft[k] || 0, set = v >= 1;
    return `<div class="dl-rq"><span class="dl-rt">${set ? (k === 'mood' ? `<b>${WORDS[Math.round(v)]}</b>` : '<b>Energy</b>') : RAIL[k][0]}</span><span class="dl-rv">${set ? v : ''}</span></div>
      <div class="dl-slide" style="--v:${set ? (v - 1) / 9 : 0.5};--c:${k === 'mood' && set ? moodColor(v) : 'var(--dl-sea)'}"><span class="dl-sl-t">${[...Array(10)].map(() => '<i></i>').join('')}</span><span class="dl-sl-f"></span><span class="dl-sl-k"></span>
      <input type="range" min="1" max="10" step="1" value="${set ? v : 5}" data-dl-range="${k}" aria-label="${RAIL[k][1]}, 1 to 10"${set ? '' : ' aria-valuetext="not set"'}></div>`;
  }
  /* The day a person can close: today, and until 04:00 also the evening that is just ending. */
  const closable = () => logDate === todayStr() || (new Date().getHours() < 4 && logDate === addDays(todayStr(), -1) && nvLogged(draft, logDate));
  function closeHTML() {
    if (!closable()) return `<button type="button" class="dl-close alt" data-dl-day="${todayStr()}">Back to today</button>`;
    if (localStorage.getItem('dp.dlClosed') === logDate) return `<div class="dl-closed">${icon('check', 16)} ${logDate === todayStr() ? 'Today' : 'This day'} is kept. Anything you add still counts.</div>`;
    const h = new Date().getHours();
    return nvLogged(draft, logDate) && (h >= 18 || h < 4) ? `<button type="button" class="dl-close" data-dl-close>Close the day</button>` : '';
  }
  /* The sections are strings built from the draft when renderToday() ran. A sheet opened later must hold
     what is in the draft NOW (a stale journal box would overwrite the text typed a minute ago), so
     open() asks for a new set first and draws nothing else. */
  function freshCtx() { S.grab = true; try { renderToday(); } finally { S.grab = false; } }
  const daysKept = () => { const e = DB.entriesRO(), n = contentDates(e).filter(d => d !== logDate && !e[d].sample).length; return n + (nvLogged(draft, logDate) ? 1 : 0); };
  function today(ctx) {
    S.ctx = ctx; if (S.grab) return; const root = document.getElementById('s-today'), t = todayStr();
    const same = S.day === logDate, play = !calm() && !S.sheet && (!same || S.played !== t);
    if (!same) { S.sheet = null; }
    S.day = logDate; S.played = t; S.mood = has(draft.mood) ? +draft.mood : null; S.face = S.mood;
    S.done = new Set(habitsShown().filter(h => hVal(draft, h.key) === H_DONE).map(h => h.key));
    const d = new Date(logDate + 'T12:00:00'), days = daysKept(), scroll = ($('.dl-panel') || {}).scrollTop || 0;
    root.innerHTML = `
      <div class="dl-top"><div class="dl-ttl"><h1>${esc(d.toLocaleDateString(undefined, { weekday: 'long' }))}</h1>
          <label class="dl-date">${esc(d.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: logDate.slice(0, 4) === t.slice(0, 4) ? undefined : 'numeric' }))}<input type="date" id="log-date" value="${logDate}" max="${t}" aria-label="Change day"></label></div>
        <button type="button" class="dl-all" data-dl-wall><b>${days}</b><span>${days === 1 ? 'day' : 'days'}</span></button></div>
      ${shelfHTML()}
      <div class="dl-stage${S.dir ? (S.dir > 0 ? ' from-r' : ' from-l') : ''}">${dialSVG(logDate, draft, play)}</div>
      <div class="dl-rails">${railHTML('mood')}${railHTML('energy')}</div>
      ${habitsHTML()}
      <div class="dl-end">${closeHTML()}</div>
      <section class="dl-deck-w"><div class="dl-row-h"><h2>Add to this day</h2></div><div class="dl-deck">${deckHTML()}</div></section>
      <div class="dl-inline">${ctx.html('fresh')}${ctx.html('lift')}${ctx.extra}${ctx.html('onthisday')}</div>
      <div class="dl-saved"><span id="autosave-dot" class="autosave-dot"></span>Saves as you go</div>
      ${S.sheet ? sheetHTML(S.sheet, true) : ''}`;
    S.dir = 0; drawFace(S.face);
    if (S.sheet) { const p = $('.dl-panel'); if (p) p.scrollTop = scroll; decorateHeaders(p); }
  }

  /* After every edit (refreshTodayRing): compare with what is on screen and animate only the change. */
  function sync() {
    const svg = $('#s-today .dl-svg'); if (!svg || S.day !== logDate) return;
    const m = has(draft.mood) && +draft.mood >= 1 ? +draft.mood : null;
    if (m !== S.mood) {
      S.mood = m; faceTo(m);
      const disc = svg.querySelector('.dl-disc'); disc.classList.toggle('none', m == null); disc.style.fill = m == null ? '' : moodColor(m);
    }
    ['mood', 'energy'].forEach(k => { const r = $(`[data-dl-rail="${k}"]`); if (!r) return; const v = draft[k], set = has(v) && +v >= 1;
      if (r.classList.contains('wait')) { if (S.mood != null) { r.outerHTML = railHTML(k).replace('dl-rail', 'dl-rail grow'); } return; }
      if (!r.classList.contains('drag') && String(r.dataset.v || '') !== String(v || '')) { r.dataset.v = v || ''; r.classList.toggle('set', set); r.innerHTML = railIn(k); } });
    const now = new Set(habitsShown().filter(h => hVal(draft, h.key) === H_DONE).map(h => h.key)), hs = habitsShown();
    hs.forEach((h, i) => {
      const b = $(`#s-today .dl-h[data-habit="${CSS.escape(h.key)}"]`), bead = svg.querySelector(`[data-bead="${CSS.escape(h.key)}"]`);
      if (now.has(h.key) && !S.done.has(h.key)) fly(b, bead, beadColor(h, i), () => { if (now.size === hs.length && hs.length > 1) full(svg); });
      else if (!now.has(h.key) && S.done.has(h.key) && bead) { bead.classList.remove('on', 'pop'); }
      if (b) { b.classList.toggle('on', now.has(h.key)); b.classList.toggle('skip', hVal(draft, h.key) === H_SKIP); b.setAttribute('aria-pressed', now.has(h.key)); }
    });
    S.done = now;
    const sl = $('#s-today .dl-slot.on .dl-cw'); if (sl) sl.innerHTML = coin(logDate, draft, null, 40);
    const dk = $('#s-today .dl-deck'); if (dk && !S.sheet) { const h = deckHTML(); if (dk._h !== h) { dk._h = h; dk.innerHTML = h; dk.classList.add('still'); } }
    const dc = $('#s-today .dl-all b'), dn = daysKept(); if (dc && +dc.textContent !== dn) { const up = dn > +dc.textContent; dc.textContent = dn; dc.nextElementSibling.textContent = dn === 1 ? 'day' : 'days'; if (up) { dc.classList.remove('bump'); void dc.offsetWidth; dc.classList.add('bump'); } }
    const en = $('#s-today .dl-end'); if (en) { const h = closeHTML(); if (en._h !== h) { en._h = h; en.innerHTML = h; } }
    svg.setAttribute('aria-label', dialSay(logDate, draft, blocks(logDate, draft)));
  }
  function habit(key) {
    const i = habitsShown().findIndex(h => h.key === key), el = $(`#s-today .dl-h[data-habit="${CSS.escape(key)}"]`); if (i < 0 || !el) return;
    const t = document.createElement('div'); t.innerHTML = habitBtn(habitsShown()[i], i); const n = t.firstElementChild;
    if (!S.done.has(key)) n.classList.remove('on');                // sync() turns it on, with the bead
    n.classList.add('nudge'); el.replaceWith(n);
  }

  /* ---------- the good part: a bead jumps from the button into the ring ---------- */
  function fly(from, bead, color, then) {
    const land = () => { if (bead) { bead.classList.add('on', 'pop'); ringAt(bead, color); } buzz(16); then && then(); };
    if (!from || !bead || calm() || !document.body.animate) { land(); return; }
    const a = from.querySelector('.dl-hb').getBoundingClientRect(), b = bead.getBoundingClientRect();
    if (b.bottom < 0 || b.top > innerHeight) { land(); return; }      // the dial is scrolled away: no flight to nowhere
    const s = document.createElement('span'); s.className = 'dl-fly'; s.style.background = color; document.body.appendChild(s);
    const x0 = a.left + a.width / 2 - 9, y0 = a.top + a.height / 2 - 9, x1 = b.left + b.width / 2 - 9, y1 = b.top + b.height / 2 - 9;
    const mx = (x0 + x1) / 2 + (x1 > x0 ? -34 : 34), my = Math.min(y0, y1) - 46, K = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12, u = 1 - t; K.push({ transform: `translate(${(u * u * x0 + 2 * u * t * mx + t * t * x1).toFixed(1)}px,${(u * u * y0 + 2 * u * t * my + t * t * y1).toFixed(1)}px) scale(${(1.9 - 0.9 * t).toFixed(2)})` }); }
    const an = s.animate(K, { duration: 430, easing: 'cubic-bezier(.45,.05,.55,1)' });
    an.onfinish = an.oncancel = () => { s.remove(); land(); };
  }
  function ringAt(bead, color) {
    if (calm()) return; const c = document.createElementNS(NS, 'circle'); c.setAttribute('r', 9); c.setAttribute('class', 'dl-wave'); c.style.stroke = color; bead.appendChild(c); setTimeout(() => c.remove(), 620);
  }
  /* every habit done: a light runs round the beads, once */
  function full(svg) {
    buzzPattern([14, 50, 14, 50, 30]); toast(`All ${habitsShown().length} habits, done`);
    if (calm()) return; svg.querySelectorAll('.dl-bead').forEach((b, i) => { b.classList.remove('pop'); setTimeout(() => { b.classList.add('run'); setTimeout(() => b.classList.remove('run'), 520); }, i * 55); });
    burst(svg.getBoundingClientRect(), 22);
  }
  function burst(r, n, color) {
    if (calm() || !document.body.animate) return; const cx = r.left + r.width / 2, cy = r.top + r.height / 2, box = document.createElement('div'); box.className = 'dl-burst'; document.body.appendChild(box);
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i'), a = i / n * 2 * Math.PI + (i % 2) * 0.12, d0 = r.width * 0.3, d1 = r.width * (i % 2 ? 0.62 : 0.5); s.style.background = color || BEADS[i % BEADS.length]; box.appendChild(s);
      s.animate([{ transform: `translate(${cx + d0 * Math.cos(a)}px,${cy + d0 * Math.sin(a)}px) rotate(${a}rad) scale(0,1)`, opacity: 1 }, { transform: `translate(${cx + (d0 + d1) / 2 * Math.cos(a)}px,${cy + (d0 + d1) / 2 * Math.sin(a)}px) rotate(${a}rad) scale(1.6,1)`, opacity: 1, offset: 0.45 }, { transform: `translate(${cx + d1 * Math.cos(a)}px,${cy + d1 * Math.sin(a)}px) rotate(${a}rad) scale(0,1)`, opacity: 0 }], { duration: 640, delay: (i % 4) * 18, easing: 'cubic-bezier(.15,.7,.3,1)', fill: 'both' });
    }
    setTimeout(() => box.remove(), 800);
  }

  /* ---------- the mood rail ---------- */
  function onRange(inp, done) {
    const k = inp.dataset.dlRange, v = +inp.value, r = inp.closest('.dl-rail'), first = !(has(draft[k]) && +draft[k] >= 1), was = +draft[k] || 0;
    r.classList.add('drag', 'set'); r.dataset.v = v;
    const sl = inp.closest('.dl-slide'); sl.style.setProperty('--v', (v - 1) / 9); if (k === 'mood') sl.style.setProperty('--c', moodColor(v));
    inp.removeAttribute('aria-valuetext');
    const q = r.querySelector('.dl-rt'); q.innerHTML = k === 'mood' ? `<b>${WORDS[v]}</b>` : '<b>Energy</b>'; r.querySelector('.dl-rv').textContent = v;
    if (v !== was || first) { draft[k] = v; buzz(6); if (first && k === 'mood') sunUp(); autosaveDraft(); }
    if (done) { r.classList.remove('drag'); if (k === 'mood') headPop(); }
  }
  function headPop() { const h = $('#s-today .dl-head'); if (!h || calm()) return; h.classList.remove('pop'); void h.getBoundingClientRect(); h.classList.add('pop'); }
  function sunUp() { const p = $('#s-today .dl-pulse'); if (!p || calm()) return; p.style.stroke = moodColor(draft.mood); p.classList.remove('go'); void p.getBoundingClientRect(); p.classList.add('go'); }

  /* ---------- sheets: every Log section opens here, over the dial ---------- */
  function sheetBody(id) {
    const c = S.ctx; if (id.indexOf('f:') === 0) { const f = c.wide.find(x => x.key === id.slice(2)); return f ? `<div class="card">${c.cell(f)}</div>` : ''; }
    return c.html(id);
  }
  function sheetHTML(id, still) {
    const t = tiles().find(x => x.id === id), name = id === 'checklist' ? 'Habits' : t ? stripLeadEmoji(t.t) : '';
    return `<div class="dl-modal${still ? ' still' : ''}" role="dialog" aria-modal="true" aria-label="${esc(name)}"><div class="dl-scrim" data-dl-x></div><div class="dl-panel"><div class="dl-grab" aria-hidden="true"></div>
      <div class="dl-ph"><h2>${esc(name)}</h2><button type="button" class="dl-done" data-dl-x>Done</button></div><div class="dl-pb">${sheetBody(id)}</div></div></div>`;
  }
  function open(id) {
    if (!S.ctx) return; freshCtx(); S.sheet = id; const root = document.getElementById('s-today'), o = $('.dl-modal', root); if (o) o.remove();
    root.insertAdjacentHTML('beforeend', sheetHTML(id)); decorateHeaders($('.dl-panel', root)); document.documentElement.classList.add('dl-lock'); buzz(8);
    const ta = id === 'reflection' && $('.dl-panel textarea[data-txt=journal]', root); if (ta) setTimeout(() => ta.focus({ preventScroll: true }), 340);
  }
  function close() {
    const o = $('#s-today .dl-modal'); S.sheet = null; document.documentElement.classList.remove('dl-lock'); if (!o) return false;
    if (document.activeElement && o.contains(document.activeElement)) document.activeElement.blur();
    o.classList.remove('still'); o.classList.add('out'); setTimeout(() => o.remove(), calm() ? 0 : 230); try { sync(); } catch (e) {} return true;
  }

  /* ---------- close the day: the dial shrinks into its coin ---------- */
  function closeDay() {
    safeSet('dp.dlClosed', logDate); try { flushAutosave(); } catch (e) {}
    const st = $('#s-today .dl-stage'), slot = $('#s-today .dl-slot.on .dl-cw'), hs = habitsShown();
    const facts = [has(draft.mood) ? `${WORDS[Math.round(+draft.mood)]} day` : '', S.done.size ? `${S.done.size} of ${hs.length} habits` : '', words(draft.journal) ? `${words(draft.journal)} words` : ''].filter(Boolean);
    const end = $('#s-today .dl-end'); const say = () => { if (end) { end.innerHTML = `<div class="dl-kept"><b>${esc(new Date(logDate + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'long' }))}, kept.</b><span>${esc(facts.join(' · '))}</span></div>`; end._h = closeHTML(); } };
    if (!st || !slot || calm() || !st.animate) { buzz(28); say(); return; }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const t0 = performance.now(), go = () => {
      if (scrollY > 2 && performance.now() - t0 < 1200) { requestAnimationFrame(go); return; }   // measured only once the page has arrived at the top
      const a = st.getBoundingClientRect(), b = slot.getBoundingClientRect(), k = b.width / Math.min(a.width, 340);
      const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
      const an = st.animate([{ transform: 'none' }, { transform: 'scale(1.05)', offset: 0.18 }, { transform: `translate(${dx * 0.5}px,${dy * 0.35}px) scale(.42) rotate(200deg)`, offset: 0.6 }, { transform: `translate(${dx}px,${dy}px) scale(${k}) rotate(360deg)` }], { duration: 900, easing: 'cubic-bezier(.5,0,.3,1)' });
      an.onfinish = () => {
        slot.innerHTML = coin(logDate, draft, null, 40); slot.classList.remove('clink'); void slot.offsetWidth; slot.classList.add('clink'); buzzPattern([26, 40, 12]); burst(slot.getBoundingClientRect(), 12); say();
        st.animate([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 260, fill: 'backwards', easing: 'cubic-bezier(.2,.9,.3,1)' });
      };
    };
    go();
  }

  /* ---------- All days: every coin you have ===== */
  function wall() {
    const e = DB.entriesRO(), days = contentDates(e).filter(d => !e[d].sample); if (!days.length) { toast('Your first coin appears here once a day is logged'); return; }
    const log = DB.timelog(), by = {}; log.forEach(s => { if (!s || !s.start) return; for (let d = todayStr(new Date(s.start)), z = todayStr(new Date(s.end || Date.now())), i = 0; d <= z && i < 4; d = addDays(d, 1), i++) (by[d] = by[d] || []).push(s); });
    const months = []; for (let y = +days[0].slice(0, 4), m = +days[0].slice(5, 7), t = todayStr().slice(0, 7); ;) { const k = y + '-' + String(m).padStart(2, '0'); months.push(k); if (k >= t || months.length > 600) break; if (++m > 12) { m = 1; y++; } }
    let el = $('#dl-wall'); if (el) el.remove(); el = document.createElement('div'); el.id = 'dl-wall'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'All days');
    el.innerHTML = `<div class="dl-wh"><div><b class="dl-count" data-n="${days.length}">${calm() ? days.length : 0}</b><span>${days.length === 1 ? 'day kept' : 'days kept'}</span></div><div class="dl-wa"><button type="button" class="dl-rings" data-dl-rings aria-label="See them as rings"><svg viewBox="0 0 40 40" width="26" height="26" aria-hidden="true"><path d="M17 25.2A6 6 0 1 1 23 25.2M14.5 29.5A11 11 0 1 1 25.5 29.5M12 33.9A16 16 0 1 1 28 33.9"/></svg>Rings</button><button type="button" class="dl-done" data-dl-wx>Done</button></div></div><div class="dl-wb"></div>`;
    document.body.appendChild(el); S.wall = true; document.documentElement.classList.add('dl-lock');
    const wb = el.querySelector('.dl-wb'), rev = months.reverse(); let at = 0;
    const monthHTML = k => {
      const y = +k.slice(0, 4), m = +k.slice(5), n = new Date(y, m, 0).getDate(), pad = wdIndex(k + '-01'), kept = days.filter(d => d.slice(0, 7) === k).length;
      let cells = '<span></span>'.repeat(pad);
      for (let i = 1; i <= n; i++) { const d = k + '-' + String(i).padStart(2, '0'); cells += d > todayStr() ? '<span></span>' : `<button type="button" data-dl-see="${d}" style="--i:${i}" aria-label="${esc(prettyDate(d))}">${coin(d, e[d], by[d] || [], 38)}</button>`; }
      return `<section class="dl-mo"><h3>${esc(new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }))}<span>${kept || ''}</span></h3><div class="dl-mg">${cells}</div></section>`;
    };
    const more = () => { wb.insertAdjacentHTML('beforeend', rev.slice(at, at + 3).map(monthHTML).join('')); at += 3; };
    more(); wb.addEventListener('scroll', () => { if (at < rev.length && wb.scrollTop + wb.clientHeight > wb.scrollHeight - 700) more(); }, { passive: true });
    count(el.querySelector('.dl-count'), days.length, 900); buzz(8);
  }
  function wallClose() { const el = $('#dl-wall'); S.wall = false; document.documentElement.classList.remove('dl-lock'); if (!el) return false; el.classList.add('out'); setTimeout(() => el.remove(), calm() ? 0 : 220); return true; }
  function count(el, to, ms) {
    if (!el || calm() || to < 2) { if (el) el.textContent = to; return; } const t0 = performance.now();
    const f = t => { const p = Math.min(1, (t - t0) / ms), q = 1 - Math.pow(1 - p, 4); el.textContent = Math.round(to * q); if (p < 1 && el.isConnected) requestAnimationFrame(f); }; requestAnimationFrame(f);
  }

  /* ---------- every other screen ---------- */
  const FAN = [['mood', 'smile', 'Mood', '#ffb719'], ['checklist', 'check', 'Habit', '#22a06b'], ['reflection', 'pencil', 'Write', '#ff6047'], ['time', 'clock', 'Timer', '#2f86eb'], ['tasks', 'plus', 'Task', '#e0559a']];
  /* The quick-add button: log from anywhere without going to the Log first. */
  function plus(name) {
    let p = $('#dl-plus'); const show = !/^(today|focus|brain|settings|custom|write|waves|recordings)$/.test(name);
    if (!show) { if (p) p.remove(); S.fan = false; return; }
    if (p) return;
    p = document.createElement('div'); p.id = 'dl-plus';
    p.innerHTML = `<div class="dl-fscrim" data-dl-fx></div><div class="dl-fan" aria-hidden="true">${FAN.map(([id, ic, t, c], i) => `<button type="button" data-dl-quick="${id}" style="--c:${c};--i:${i}" tabindex="-1"><span>${ico(ic, 20)}</span>${t}</button>`).join('')}</div><button type="button" class="dl-pb1" data-dl-plus aria-expanded="false" aria-label="Quick add">${icon('plus', 26)}</button>`;
    document.body.appendChild(p);
  }
  function fan(on) {
    const p = $('#dl-plus'); if (!p) return false; const was = S.fan; S.fan = on; p.classList.toggle('on', on); if (on) { p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true'); p.setAttribute('aria-label', 'Quick add'); } else ['role', 'aria-modal', 'aria-label'].forEach(k => p.removeAttribute(k)); $('.dl-pb1', p).setAttribute('aria-expanded', on); const f = $('.dl-fan', p); f.setAttribute('aria-hidden', !on); f.querySelectorAll('button').forEach(b => { b.tabIndex = on ? 0 : -1; }); if (on) buzz(8); return was;
  }
  function quick(id) {
    fan(false); if (id === 'time') { navigateTo('time'); return; } navigateTo('today');
    if (id === 'mood') { const r = $('[data-dl-rail="mood"]'); if (r) { r.classList.add('look'); setTimeout(() => r.classList.remove('look'), 1300); } } else open(id);
  }
  let last = 0;
  /* The dock: the sun hops from the tab you leave to the tab you open. */
  function nav(el) {
    const i = Math.max(0, [...el.children].findIndex(b => b.classList.contains('on')));
    if (i !== last && !calm()) { el.style.setProperty('--nav-from', last); el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop'); }
    last = i;
  }
  let io = null;
  /* A screen opens: its cards spring in one after another, plain numbers count up, wide charts wipe in when you reach them. */
  function enter(name, sec, fresh) {
    document.documentElement.classList.toggle('dl-home', name === 'today'); if (name !== 'today') { S.sheet = null; } document.documentElement.classList.toggle('dl-lock', !!S.sheet || S.wall);
    plus(name); fan(false); if (io) { io.disconnect(); io = null; }
    if (fresh && name === 'today' && !calm()) { const st = $('#s-today .dl-stage'); if (st && !$('.dl-svg.play', st)) { st.classList.remove('from-l', 'from-r', 'back'); void st.offsetWidth; st.classList.add('back'); } }
    if (!fresh || !sec || calm() || name === 'today') return;
    let k = 0; sec.querySelectorAll('.mr-v,.ts-n,.ov-v,.kpi-v,.stat-n,.ph-n,.g-n').forEach(x => { const t = x.textContent.trim(); if (k < 14 && !x.childElementCount && /^\d{1,5}$/.test(t)) { k++; count(x, +t, 620); } });
    if (typeof IntersectionObserver !== 'function') return;
    io = new IntersectionObserver(es => es.forEach(v => { if (v.isIntersecting) { io && io.unobserve(v.target); v.target.classList.add('dl-wipe'); } }), { threshold: 0.18 });
    setTimeout(() => { if (io) sec.querySelectorAll('.card svg[viewBox]').forEach(s => { if (s.clientWidth > 180) io.observe(s); }); }, 60);
  }
  function back() { if (S.fan) { fan(false); return true; } if (S.wall) return wallClose(); if (S.sheet) return close(); return false; }
  function off() { close(); wallClose(); const p = $('#dl-plus'); if (p) p.remove(); document.documentElement.classList.remove('dl', 'dl-home', 'dl-lock'); }
  function goDay(d) { if (d === logDate || d > todayStr()) return; S.dir = d > logDate ? 1 : -1; const ld = document.getElementById('log-date'); if (!ld) return; ld.value = d; ld.dispatchEvent(new Event('change', { bubbles: true })); buzz(8); }

  /* ---------- wiring ---------- */
  const live = () => typeof dialOn === 'function' && dialOn();
  document.addEventListener('click', ev => {
    const t = ev.target && ev.target.closest ? ev.target : null; if (!t || !live()) return; let b;
    if (t.closest('[data-dl-x]')) { close(); return; }
    if (t.closest('[data-dl-wx]')) { wallClose(); return; }
    if (t.closest('[data-dl-rings]')) { ringsOpen(); return; }
    if (t.closest('[data-dl-close]')) { closeDay(); return; }
    if (t.closest('[data-dl-wall]')) { wall(); return; }
    if ((b = t.closest('[data-dl-open]'))) { open(b.dataset.dlOpen); return; }
    if ((b = t.closest('[data-dl-day]'))) { goDay(b.dataset.dlDay); return; }
    if ((b = t.closest('[data-dl-see]'))) { const d = b.dataset.dlSee; wallClose(); if (isOn('today')) goDay(d); else dayOpen(d); return; }
    if ((b = t.closest('[data-dl-go]'))) { navigateTo(b.dataset.dlGo); return; }
    if ((b = t.closest('[data-dl-quick]'))) { quick(b.dataset.dlQuick); return; }
    if (t.closest('[data-dl-plus]')) { fan(!S.fan); return; }
    if (S.fan) fan(false);
  });
  document.addEventListener('input', ev => { const i = ev.target.closest && ev.target.closest('[data-dl-range]'); if (i && live()) onRange(i, false); });
  document.addEventListener('change', ev => { const i = ev.target.closest && ev.target.closest('[data-dl-range]'); if (i && live()) onRange(i, true); });
  /* A tap exactly on the resting middle of an unset rail changes nothing for the browser (no input event, and on
     a phone no click either: the slider swallows the touch), but it is an answer. A finger that was scrolling the
     page ends in pointercancel, so it never counts. The click is for a mouse and for screen readers. */
  const restTap = ev => { const i = ev.target.closest && ev.target.closest('[data-dl-range]'); if (!i || !live()) return;
    setTimeout(() => { if (i.isConnected && !(has(draft[i.dataset.dlRange]) && +draft[i.dataset.dlRange] >= 1)) onRange(i, true); }, 0); };
  document.addEventListener('pointerup', restTap); document.addEventListener('click', restTap);
  // swipe the dial: the day before, the day after · drag a sheet down to close it
  let g = null;
  document.addEventListener('touchstart', ev => { g = null; if (!live() || ev.touches.length !== 1) return; const t = ev.target.closest && ev.target.closest('.dl-stage, .dl-grab, .dl-ph'); if (t) g = { x: ev.touches[0].clientX, y: ev.touches[0].clientY, s: t.classList.contains('dl-stage'), p: t.closest('.dl-panel') }; }, { passive: true });
  document.addEventListener('touchmove', ev => { if (!g || g.s || !g.p) return; const dy = Math.max(0, ev.touches[0].clientY - g.y); g.p.style.transition = 'none'; g.p.style.transform = `translateY(${dy}px)`; }, { passive: true });
  document.addEventListener('touchend', ev => {
    if (!g) return; const q = g, c = ev.changedTouches[0], dx = c.clientX - q.x, dy = c.clientY - q.y; g = null;
    if (q.s) { if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.6) goDay(addDays(logDate, dx < 0 ? 1 : -1)); return; }
    if (q.p) { q.p.style.transition = ''; if (dy > 90) close(); else q.p.style.transform = ''; }
  }, { passive: true });
  // the sun moves with the clock
  setInterval(() => { try { if (!document.hidden && live() && isOn('today') && logDate === todayStr()) { const n = $('.dl-now'), m = minOf(Date.now()); if (n) { n.style.setProperty('--to', (m / 1440 * 360 - 180).toFixed(2) + 'deg'); n.querySelector('.dl-orb').style.setProperty('--up', (180 - m / 1440 * 360).toFixed(2) + 'deg'); } } } catch (e) {} }, 60000);

  return { today, sync, habit, nav, enter, back, off, open, close, wall, wallClose, closeDay, bar: m => ({ light: '#dfeaf3', navy: '#0b1726', black: '#000000' }[m] || '#dfeaf3'), _t: { arc, pt, blocks, faceParts, coin, tiles: () => tiles(), state: S } };
})();
