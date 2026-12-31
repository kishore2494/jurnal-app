/* My day — the page a computer opens on (27 Dec 2026). The maker: "in web we cannot use the same UI as mobile, so make sure you
   design a UI for desktops". A phone asks one thing at a time; a computer has the width of a whole day and a real keyboard. So:

     the day as one line, midnight to midnight: what you did, where you were, and every device you used, hour by hour
     under it, side by side: write · how it went · where the time went

   Only from 1180 px (desk.js, the full sidebar). It writes through the same way as the Log (saveDraftNow), so nothing new is stored.
   Point at an hour and the line under the day says what it held. ← and → change the day, T is today. */
(function () {
  const $ = id => document.getElementById(id), full = () => !!window.Desk && Desk.on() && innerWidth >= 1180;
  let day = null, saveT = null, allH = false, sig = '', drawn = null;   // drawn: the day on the screen (past midnight it is not today any more)
  const cur = () => day || todayStr();
  const mins = m => fmtMin(Math.round(m)) || '0m';
  const at = s => { const m = /^(\d{1,2}):(\d\d)/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; };
  /* The line is laid out in real minutes from midnight. On the two days the clocks change the day is 23 or 25 hours long,
     so a clock hour is not h × 60 minutes in: clockAt says where h o'clock stands (an hour the clocks skip stands where the
     next one does), and hourAt which clock hour a minute of the line is in. */
  const lenOf = d => (dayEndMs(d) - dayStartMs(d)) / 60000;
  const clockAt = (d, h) => { const [y, mo, dd] = d.split('-').map(Number); return Math.max(0, Math.min(lenOf(d), (new Date(y, mo - 1, dd, h).getTime() - dayStartMs(d)) / 60000)); };
  const hourAt = (d, m) => new Date(dayStartMs(d) + m * 60000).getHours();

  /* Change one thing of a day the way the Log does: what is still being typed there first, then this on top of it. */
  function edit(d, f) {
    flushAutosave(); const en = JSON.parse(JSON.stringify(DB.entry(d) || { habits: {} })); if (!en.habits) en.habits = {};
    f(en); saveDraftNow(d, en); if (logDate === d) loadDraft(); _todayKey = null;
  }

  /* ---------- the day as one line ---------- */
  /* Minutes per category in each hour, from the apps whose hours are kept; the rest of the hour is "other". Pure, for the tests. */
  function hoursOf(r, meta, over) {
    const tot = r.hs || stHourDec(r.h), out = tot.map(() => ({}));
    Object.keys(r.a).forEach(p => { const h = r.a[p][2]; if (!h) return; const c = stCatOf(p, meta, over); stHourDec(h).forEach((m, i) => { if (m) out[i][c] = (out[i][c] || 0) + m; }); });
    return out.map((o, i) => { let s = 0; Object.keys(o).forEach(c => { s += o[c]; }); if (s > tot[i] && s > 0) Object.keys(o).forEach(c => { o[c] *= tot[i] / s; }); else if (tot[i] - s > 0.5) o.other = (o.other || 0) + tot[i] - s; return o; });
  }
  /* Everything the day's line shows: [{ k, name, ico, segs: [{a, b, c, t}] }] with a and b in minutes, or cells for a device. */
  function lanes(d) {
    const d0 = dayStartMs(d), len = (dayEndMs(d) - d0) / 60000, m = ms => Math.max(0, Math.min(len, (ms - d0) / 60000)), en = DB.entry(d) || {}, next = DB.entry(addDays(d, 1)) || {}, out = [];
    const segs = [], bed = at(en.bedTime), wake = at(en.wakeTime), bed2 = at(next.bedTime);
    const wall = v => Math.min(len, clockAt(d, Math.floor(v / 60)) + v % 60);   // bed and wake times are by the clock
    if (wake != null && bed != null && wake > 0) segs.push({ a: bed < wake ? wall(bed) : 0, b: wall(wake), c: '#7c83d8', t: 'Sleep' });
    if (bed2 != null && bed2 >= 18 * 60) segs.push({ a: wall(bed2), b: len, c: '#7c83d8', t: 'Sleep' });
    const did = segsForDay(d).map(x => { const a = actById(x.seg.act) || {}; return { a: m(x.a), b: m(x.b), c: a.color || 'var(--accent)', t: a.name || 'Time', s: /sleep/i.test(a.name || ''), au: !!x.seg.auto }; });
    const typed = segs.filter(g => !did.some(x => x.s && x.a < g.b && x.b > g.a));   // a typed bed time counts only where no sleep stands already
    out.push({ k: 'did', name: 'Your day', ico: 'clock', segs: typed.concat(did).sort((x, y) => x.a - y.a) });
    tripsOn(d).filter(t => t.end > t.start).forEach(t => { let l = out.find(x => x.k === 'out'); if (!l) out.push(l = { k: 'out', name: 'Out', ico: 'route', segs: [] }); l.segs.push({ a: m(t.start), b: m(t.end), c: 'var(--st-health, #22a06b)', t: 'Trip' }); });
    const over = stOver(), D = window.Devices, L = D ? D._t.list() : [], all = D ? D._t.all() : {};
    (D ? D._t.rows(d) : []).filter(x => x.r.h).forEach(({ id, r }) => { const x = L.find(y => y.id === id), k = x ? x.k : D.kind(), o = {}; const mt = x ? all[id].m : null; if (mt) Object.keys(mt).forEach(p => { o[p] = { l: mt[p][0], c: mt[p][1] }; });
      const meta = x ? o : stMeta(); out.push({ k: 'dev', name: x ? x.name : stPlugin() ? D.here() : 'Screen time', ico: (x || stPlugin()) && k !== 'phone' && k !== 'tablet' ? 'monitor' : 'phone', cells: hoursOf(r, meta, over), r, meta, total: r.t }); });
    return out;
  }
  const moments = d => mediaList('log', d).filter(r => r.ts >= dayStartMs(d) && r.ts < dayEndMs(d));
  /* How tall a full bar is: the busiest hour of the day on any device, at least half an hour. One scale for every device, so they compare. */
  const topOf = L => Math.max(30, ...L.filter(l => l.cells).map(l => Math.max(0, ...l.cells.map(o => Object.keys(o).reduce((s, c) => s + o[c], 0)))));
  function laneHTML(l, len, top, d) {
    const p = v => (v / len * 100).toFixed(3) + '%';
    const cols = l.cells && len !== 1440 ? ` style="grid-template-columns:${l.cells.map((_, h) => p(clockAt(d, h + 1) - clockAt(d, h))).join(' ')}"` : '';   // a device's hours are clock hours
    const body = l.cells ? `<div class="dd-cells"${cols}>${l.cells.map(o => `<span>${ST_STACK.filter(c => o[c] > 0.4).map(c => `<i class="st-c-${c}" style="height:${(Math.min(top, o[c]) / top * 100).toFixed(1)}%"></i>`).join('')}</span>`).join('')}</div>`
      : l.segs.map(s => `<span class="dd-seg${s.au ? ' au' : ''}" style="left:${p(s.a)};width:${p(Math.max(2, s.b - s.a))};--c:${escapeHtml(s.c)}">${(s.b - s.a) / len > 0.045 ? `<b>${escapeHtml(s.t)}</b>` : ''}</span>`).join('');
    return `<div class="dd-lane dd-${l.k}"><div class="dd-ln">${icon(l.ico, 16)}<span>${escapeHtml(l.name)}</span>${l.total ? `<em>${escapeHtml(stMins(l.total))}</em>` : ''}</div><div class="dd-lt">${body}</div></div>`;
  }
  /* What one hour held, in words: the i-th hour of the line, from its real start (hours of a device by the clock). */
  function hourText(d, L, i) {
    const a = i * 60, b = Math.min(lenOf(d), a + 60), hc = hourAt(d, a), bits = [];
    L.forEach(l => {
      if (l.segs) { const by = {}; l.segs.forEach(s => { const m = Math.min(b, s.b) - Math.max(a, s.a); if (m > 0) by[s.t] = (by[s.t] || 0) + m; }); Object.keys(by).sort((x, y) => by[y] - by[x]).slice(0, 2).forEach(t => bits.push(`<b>${escapeHtml(t)}</b> ${mins(by[t])}`)); return; }
      const apps = Object.keys(l.r.a).map(p => [p, l.r.a[p][2] ? stHourDec(l.r.a[p][2])[hc] : 0]).filter(x => x[1] >= 1).sort((x, y) => y[1] - x[1]).slice(0, 2), t = (l.r.hs || stHourDec(l.r.h))[hc];
      if (t >= 1) bits.push(`${escapeHtml(l.name)} ${mins(t)}${apps.length ? ' <span>(' + apps.map(x => escapeHtml(stName(x[0], l.meta)) + ' ' + mins(x[1])).join(', ') + ')</span>' : ''}`);
    });
    return `<em>${stHourLbl(hc)} – ${stHourLbl(hourAt(d, b))}</em> ${bits.length ? bits.join(' · ') : 'Nothing recorded'}`;
  }

  /* ---------- the parts ---------- */
  function strip(d) {
    const t = todayStr(), from = addDays(d > addDays(t, -7) ? t : addDays(d, 7), -13), E = DB.entriesRO();
    return Array.from({ length: 14 }, (_, i) => addDays(from, i)).map(x => { const mo = E[x] && +E[x].mood;
      return `<button type="button" class="dd-d${x === d ? ' on' : ''}" data-dd-day="${x}" ${x > t ? 'disabled' : ''} title="${escapeHtml(prettyDate(x))}${mo ? ': mood ' + mo : ''}"${x === d ? ' aria-current="date"' : ''}><span>${escapeHtml(weekdayLong(x).slice(0, 1))}</span><b>${+x.slice(8)}</b><i${mo ? ` style="background:${moodColor(mo)}"` : ''}></i></button>`; }).join('');
  }
  function scale(k, label, v) { return `<div class="dd-sc"><div class="dd-sl"><span>${label}</span><b>${v || '–'}</b></div><div class="dd-sb" role="group" aria-label="${label}, 1 to 10">${Array.from({ length: 10 }, (_, i) => i + 1).map(n => `<button type="button" data-dd-set="${k}" data-n="${n}" class="${v && n <= v ? 'f' : ''}" aria-pressed="${n === v}" aria-label="${label} ${n}"${v && n <= v ? ` style="background:${moodColor(v)}"` : ''}></button>`).join('')}</div></div>`; }
  function habits(d, en) {
    const list = HABITS.map(h => ({ h, st: hVal(en, h.key, d) })), show = allH ? list : list.slice(0, 7);
    if (!list.length) return '';
    return `<div class="dd-h3">Checklist <em>${list.filter(x => x.st === H_DONE).length} of ${list.length}</em></div><div class="dd-hs">${show.map(({ h, st }) => { const g = goalFor(h.key), raw = en.habits ? en.habits[h.key] : null;
      return `<button type="button" class="dd-hb ${st === H_DONE ? 'on' : st === H_SKIP ? 'skip' : ''}" data-dd-habit="${escapeHtml(h.key)}" aria-pressed="${st === H_DONE}" style="--hc:${escapeHtml(h.color || 'var(--accent)')}"><i>${st === H_DONE ? icon('check', 13) : ''}</i><span>${escapeHtml(h.label)}</span>${g ? `<em>${typeof raw === 'number' ? raw : raw === true ? g.n : 0}/${g.n}${g.unit ? ' ' + escapeHtml(g.unit) : ''}</em>` : ''}</button>`; }).join('')}</div>
      ${list.length > 7 ? `<button type="button" class="dd-more" data-dd-all>${allH ? 'Show fewer' : 'Show all ' + list.length}</button>` : ''}`;
  }
  /* Today: what is open, to tick, and a line to add one. A past day: what was done on it. */
  function tasks(d) {
    const now = d === todayStr(), T = DB.tasks(), l = T.filter(t => t.done ? t.doneDate === d : now), n = l.filter(t => t.done).length;
    if (!now && !l.length) return '';
    return `<div class="dd-h3">Tasks ${l.length ? `<em>${now ? n + ' of ' + l.length : n + ' done'}</em>` : ''}</div><div class="dd-hs">${l.sort((a, b) => !!a.done - !!b.done).slice(0, 6).map(t => `<button type="button" class="dd-hb ${t.done ? 'on' : ''}" data-dd-task="${escapeHtml(t.id)}" aria-pressed="${!!t.done}" style="--hc:var(--accent)" ${now ? '' : 'disabled'}><i>${t.done ? icon('check', 13) : ''}</i><span>${escapeHtml(t.text)}</span></button>`).join('')}</div>
      ${now ? `<input id="dd-task" type="text" placeholder="Add a task, then Enter" aria-label="Add a task" autocomplete="off">` : ''}${l.length > 6 ? `<button type="button" class="dd-more" data-dd-go="tasks">All ${l.length} tasks</button>` : ''}`;
  }
  function where(d) {
    const v = window.Devices ? (() => { const s = Devices.cur(); Devices.pick('all'); const w = Devices.view(); Devices.pick(s || null); return w; })() : { store: stStore(), meta: stMeta() }, r = v.store[d], over = stOver(), acts = actTotalsMs(segsForDay(d));
    const a = Object.keys(acts).map(k => ({ n: (actById(k) || {}).name || 'Time', c: (actById(k) || {}).color || 'var(--accent)', m: acts[k] / 60000 })).sort((x, y) => y.m - x.m).slice(0, 4), top = a.length ? a[0].m : 1;
    const bar = (n, c, m, w, cls) => `<div class="dd-bar"><span>${escapeHtml(n)}</span><b>${mins(m)}</b><i><u class="${cls || ''}" style="width:${Math.max(3, w * 100).toFixed(1)}%${c ? `;background:${escapeHtml(c)}` : ''}"></u></i></div>`;
    let h = a.length ? `<div class="dd-h3">Tracked</div>${a.map(x => bar(x.n, x.c, x.m, x.m / top)).join('')}` : '';
    if (stValidRec(r) && Object.keys(r.a).length) { const l = Object.keys(r.a).map(p => ({ p, s: r.a[p][0] })).sort((x, y) => y.s - x.s).slice(0, a.length ? 5 : 8); h += `<div class="dd-h3">Apps <em>${stMins(r.t)}</em></div>${l.map(x => bar(stName(x.p, v.meta), '', x.s / 60, x.s / l[0].s, 'st-c-' + stCatOf(x.p, v.meta, over))).join('')}<button type="button" class="dd-more" data-st-open data-st-date="${d}">All apps and devices</button>`; }
    return h || `<p class="dd-none">Track a block in Time, or let Daylog count your apps, and this fills itself in.</p><button type="button" class="dd-more" data-dd-go="time">Open Time</button>`;
  }
  function facts(d, en) {
    const f = [], hl = healthFor(d) || {}, tc = taskCountsKept(d, en), add = (i, t, l) => f.push(`<span>${icon(i, 15)}<b>${t}</b> ${l}</span>`);
    if (+en.sleepHours > 0) add('moon', fmtHours(en.sleepHours), 'sleep'); if (+en.deepWorkHours > 0) add('target', fmtHours(en.deepWorkHours), 'deep work'); if (+hl.steps > 0) add('trending', Math.round(hl.steps).toLocaleString(), 'steps'); if (tc.done) add('check', tc.done + (tc.planned ? '/' + tc.planned : ''), 'tasks');
    return f.join('');
  }
  function html(d) {
    const en = DB.entry(d) || {}, t = todayStr(), L = lanes(d), len = (dayEndMs(d) - dayStartMs(d)) / 60000, ph = moments(d), pics = mediaList('log', d).filter(mediaVisual), now = d === t ? (Date.now() - dayStartMs(d)) / 60000 / len * 100 : null, empty = !L.some(l => (l.segs || l.cells).length);
    return `<header class="dd-top"><div class="dd-when"><h1>${escapeHtml(d === t ? 'Today' : d === addDays(t, -1) ? 'Yesterday' : weekdayLong(d))}</h1><p>${escapeHtml(longDate(d))}</p></div>
        <div class="dd-nav"><button type="button" class="dd-ar" data-dd-step="-1" aria-label="The day before">${icon('chevL', 19)}</button><div class="dd-strip">${strip(d)}</div><button type="button" class="dd-ar" data-dd-step="1" aria-label="The day after" ${d >= t ? 'disabled' : ''}>${icon('chevR', 19)}</button></div></header>
      <section class="card dd-line" aria-label="The day, hour by hour"><div class="dd-facts">${facts(d, en)}</div>
        <div class="dd-map"><div class="dd-ax" aria-hidden="true"><span></span><div>${[0, 3, 6, 9, 12, 15, 18, 21].map(h => `<i style="left:${(clockAt(d, h) / len * 100).toFixed(3)}%">${stHourLbl(h)}</i>`).join('')}</div></div>
          ${L.map(l => laneHTML(l, len, topOf(L), d)).join('')}
          ${ph.length ? `<div class="dd-lane dd-ph"><div class="dd-ln">${icon('image', 16)}<span>Photos</span></div><div class="dd-lt">${ph.filter(mediaVisual).map(r => `<i style="left:${((r.ts - dayStartMs(d)) / 60000 / len * 100).toFixed(2)}%"><img src="${mediaUrl(r)}" alt="" loading="lazy"></i>`).join('')}</div></div>` : ''}
          <div class="dd-over" data-dd-over>${now != null ? `<u class="dd-now" style="left:${now.toFixed(2)}%"></u>` : ''}<u class="dd-cross" hidden></u></div></div>
        <div class="dd-read" id="dd-read" aria-live="off">${empty ? 'Nothing recorded for this day yet.' : 'Point at an hour to see what it held.'}</div></section>
      <div class="dd-cols">
        <section class="card dd-write"><h2>Write</h2><textarea id="dd-journal" placeholder="What happened, and what will you want to remember?" aria-label="Journal">${escapeHtml(en.journal || '')}</textarea><div data-rt-back="${d}">${rtBackHTML(en.journal, d)}</div><div data-mind-line>${window.Mind ? Mind.line(en.journal || '') : ''}</div><div class="dd-wf"><span id="dd-saved"></span><button type="button" class="dd-more" data-dd-log>Open the full Log</button></div>
          ${pics.length ? `<div class="dd-pics" data-mset="day">${pics.slice(0, 5).map(r => `<button class="mthumb" data-mview="${r.id}" aria-label="Photo"><img src="${mediaUrl(r)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}</section>
        <section class="card dd-went"><h2>How it went</h2>${scale('mood', 'Mood', +en.mood || 0)}${scale('energy', 'Energy', +en.energy || 0)}${habits(d, en)}${tasks(d)}</section>
        <section class="card dd-where"><h2>Where the time went</h2>${where(d)}</section>
      </div>`;
  }
  function render() {
    const s = $('s-day'); if (!s) return; if (!full()) { show('today'); return; }
    if (document.activeElement && document.activeElement.id === 'dd-journal' && saveT) return;   // a sync came in while typing: the text on the screen is the newer one
    if (cur() > todayStr()) day = null; $('screen-title').textContent = 'My day'; $('screen-sub').textContent = '';
    const h = html(cur()), y = scrollY; if (h === sig && s.childElementCount) return;
    const a = document.activeElement, c = a && a.id === 'dd-journal' ? [a.selectionStart, a.selectionEnd] : null;   // the cursor stays where it was
    s.innerHTML = sig = h; drawn = cur(); if (c) { const j = $('dd-journal'); j.focus({ preventScroll: true }); j.setSelectionRange(c[0], c[1]); } if (y) scrollTo(0, y);
  }
  function go(d) { flush(); day = d >= todayStr() ? null : d; allH = false; render(); }
  function flush() { if (!saveT) return; clearTimeout(saveT[0]); const [, d, v] = saveT; saveT = null; edit(d, en => { if (v.trim() || en.journal) en.journal = v; }); const e = $('dd-saved'); if (e) e.textContent = 'Saved'; sig = ''; }

  document.addEventListener('input', ev => { if (ev.target.id !== 'dd-journal') return; if (saveT) clearTimeout(saveT[0]); saveT = [setTimeout(flush, 700), drawn || cur(), ev.target.value]; const e = $('dd-saved'); if (e) e.textContent = ''; });
  document.addEventListener('focusout', ev => { if (ev.target.id === 'dd-journal') flush(); });
  window.addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  document.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('#s-day button'); if (!b) return; const x = b.dataset;
    if (x.ddDay) go(x.ddDay); else if (x.ddStep) go(addDays(cur(), +x.ddStep));
    else if ('ddAll' in x) { allH = !allH; render(); } else if (x.ddGo) navigateTo(x.ddGo);
    else if ('ddLog' in x) { flush(); logDate = drawn || cur(); show('today'); }
    else if (x.ddTask) { const ts = DB.tasks(), t = ts.find(y => y.id === x.ddTask); if (t) { t.done = !t.done; t.doneDate = t.done ? todayStr() : null; DB.saveTasks(ts); syncTodayTasks(); } render(); }
    else if (x.ddSet) { flush(); const n = +x.n; edit(drawn || cur(), en => { if (+en[x.ddSet] === n) delete en[x.ddSet]; else en[x.ddSet] = n; }); render(); }
    else if (x.ddHabit) { flush(); const k = x.ddHabit, d = drawn || cur(); edit(d, en => { const was = hVal(en, k, d), g = goalFor(k); if (g) en.habits[k] = (typeof en.habits[k] === 'number' ? en.habits[k] : en.habits[k] === true ? g.n : 0) + 1; else if (was === H_DONE) delete en.habits[k]; else en.habits[k] = true; en.habitsAt = en.habitsAt || {}; en.habitsAt[k] = Math.max(Date.now(), (+en.habitsAt[k] || 0) + 1); }); render(); const f = document.querySelector(`#s-day [data-dd-habit="${CSS.escape(k)}"]`); if (f) f.focus(); }
  });
  let over = -1, OL = null;
  document.addEventListener('mousemove', ev => {
    const m = ev.target.closest && ev.target.closest('#s-day .dd-map'), o = m && m.querySelector('[data-dd-over]'), read = $('dd-read'); if (!read) return;
    const r = o && o.getBoundingClientRect(), len = lenOf(cur()), i = r && ev.clientX >= r.left && ev.clientX < r.right ? Math.floor((ev.clientX - r.left) / r.width * len / 60) : -1; if (i === over && i >= 0) return;   // the i-th real hour
    const c = document.querySelector('.dd-cross'); if (i < 0) { if (over >= 0 && c) { c.hidden = true; read.textContent = 'Point at an hour to see what it held.'; } over = -1; OL = null; return; }
    if (!OL || OL.d !== cur()) OL = { d: cur(), l: lanes(cur()) }; over = i; c.hidden = false; c.style.left = (i * 60 / len * 100) + '%'; c.style.width = (Math.min(60, len - i * 60) / len * 100) + '%'; read.innerHTML = hourText(cur(), OL.l, i);
  }, { passive: true });
  document.addEventListener('keydown', ev => {
    if (ev.target.id === 'dd-task' && ev.key === 'Enter' && !ev.isComposing) { const v = ev.target.value.trim(); if (!v) return; const ts = DB.tasks(); ts.unshift({ id: 't' + Date.now(), text: v, done: false, created: todayStr(), color: '' }); DB.saveTasks(ts); syncTodayTasks(); render(); const i = $('dd-task'); if (i) i.focus({ preventScroll: true }); return; }
    if (!$('s-day') || !$('s-day').classList.contains('on') || ev.ctrlKey || ev.metaKey || ev.altKey || /INPUT|TEXTAREA|SELECT/.test((ev.target || {}).tagName || '') || popOpenEl()) return;
    if (ev.key === 'ArrowLeft') { ev.preventDefault(); go(addDays(cur(), -1)); } else if (ev.key === 'ArrowRight' && cur() < todayStr()) { ev.preventDefault(); go(addDays(cur(), 1)); } else if (ev.key === 't' || ev.key === 'T') go(todayStr());
  });
  setInterval(() => { const s = $('s-day'); if (s && s.classList.contains('on') && !document.hidden && !saveT && !s.contains(document.activeElement)) render(); }, 60000);
  // a window made narrow gets the Log for the same day, not an empty page
  try { matchMedia('(min-width: 1180px)').addEventListener('change', () => { const s = $('s-day'); if (s && s.classList.contains('on') && !full()) { flush(); logDate = cur(); show('today'); } }); } catch (e) {}
  window.DeskDay = { render, reset: () => { flush(); day = null; allH = false; }, go, full, day: cur, flush, _t: { hoursOf, lanes, hourText, edit, clockAt, hourAt, html } };
})();
