/* Devices — app time from every device of one person, next to each other and added up (2026-12-27).
   Plan and rules: LLM wiki from karpathy/devices-plan.md.

   Each device counts its own apps (Screen time in app.js, `dp.apps`): the phone through the Play app, a computer through
   Daylog for Windows / Mac. With Google Drive connected and one more yes, a device puts its own count in its own small file
   there (`Daylog app time (…).json`); the others read it into `dp.devapps`. A device writes only its own file, so nothing
   can be overwritten and there is nothing to merge. It is not part of the sync state: minutes change all day, and that
   would send the whole Daylog again each time.

   dp.devapps  = { device id: { t: which version of its file, n: name, k: kind, d: { date: record as in dp.apps }, m: { app: [name, category] } } }
   dp.appsShare = '1': this device may put its app time in the person's Drive. */
(function () {
  const KEY = 'dp.devapps', SHARE = 'dp.appsShare', CAT_AT = 'dp.appcatAt', FMT = 1;
  const DAYS = 92, TOP = 30, HOUR_DAYS = 31, MAX_DEV = 8, EVERY = 10 * 60000;
  const KINDS = { phone: ['Phone', 'phone'], tablet: ['Tablet', 'phone'], mac: ['Mac', 'monitor'], win: ['Windows PC', 'monitor'], pc: ['Computer', 'monitor'] };
  const isO = v => !!v && typeof v === 'object' && !Array.isArray(v);

  /* ---------- the computer program's side of the bridge ---------- */
  const desk = () => window.DaylogDesktop && typeof window.DaylogDesktop.apps === 'function' ? window.DaylogDesktop : null;
  /* An app's id as dp.apps wants it: "chrome.exe" → "win.chrome", "com.google.Chrome" → "mac.com.google.Chrome". */
  const appId = (kind, id) => kind + '.' + (kind === 'win' ? String(id || '').toLowerCase() : String(id || '')).replace(/\.(exe|app)$/i, '').replace(/[^A-Za-z0-9_.]+/g, '_').replace(/^[._]+|[._]+$/g, '').replace(/\.{2,}/g, '.').slice(0, 140);
  /* What Screen time asks a phone's plugin, answered by the computer. */
  function plugin() {
    const D = desk(); if (!D) return null;
    return { desk: true, backDays: 60, setCounting: on => D.setCounting(on), async screenTimeApps(o) {
      const r = await D.apps(o.date); if (!r) return null;
      return Object.assign({}, r, { apps: (r.apps || []).map(a => ({ pkg: appId(D.kind, a.id), label: a.label, ms: a.ms, opens: a.opens, hours: a.hours })) }); } };
  }
  function kind() {
    const D = desk(); if (D) return D.kind === 'mac' ? 'mac' : 'win';
    if (window.Desk && Desk._t.isComputer(navigator.userAgent)) return /Macintosh/.test(navigator.userAgent) ? 'mac' : /Windows/.test(navigator.userAgent) ? 'win' : 'pc';
    return Math.min(screen.width || 0, screen.height || 0) >= 600 ? 'tablet' : 'phone';
  }

  /* ---------- the others ---------- */
  function all() { const v = safeParse(localStorage.getItem(KEY), {}); return isO(v) ? v : {}; }
  const list = () => { const a = all(), n = {}; return Object.keys(a).sort((x, y) => last(a[y]).localeCompare(last(a[x]))).map(id => {
    const k = KINDS[a[id].k] ? a[id].k : 'pc'; n[k] = (n[k] || 0) + 1; return { id, k, name: KINDS[k][0] + (n[k] > 1 ? ' ' + n[k] : ''), ico: KINDS[k][1], last: last(a[id]) }; }); };
  const last = d => Object.keys(isO(d.d) ? d.d : {}).sort().pop() || '';
  const some = () => Object.keys(all()).length > 0;
  const HRS = /^[0-9a-zA-Z]{24}$/, num = (v, max) => Number.isFinite(+v) && +v >= 0 && +v <= max;
  /* A file from Drive is somebody's data, but it is still only a file: take what has the right shape, nothing else. */
  function clean(p) {
    if (!isO(p) || p.app !== 'daylog-apps' || !(+p.fmt <= FMT) || !isO(p.d)) return null;
    const out = { n: String(p.n || '').slice(0, 60), k: KINDS[p.k] ? p.k : 'pc', d: {}, m: {} };
    Object.keys(p.d).filter(d => /^\d{4}-\d\d-\d\d$/.test(d)).sort().slice(-DAYS).forEach(d => {
      const r = p.d[d]; if (!isO(r) || !isO(r.a) || !num(r.t, 100000)) return;
      const q = { t: Math.round(+r.t), a: {} };
      Object.keys(r.a).slice(0, 80).forEach(id => { const v = r.a[id]; if (!stPkgOk(id) || !Array.isArray(v) || !num(v[0], 100000)) return;
        q.a[id] = [Math.round(+v[0]), num(v[1], 5000) ? Math.round(+v[1]) : 0]; if (typeof v[2] === 'string' && HRS.test(v[2])) q.a[id].push(v[2]); });
      if (Array.isArray(r.o) && r.o.length === 3 && r.o.every(x => num(x, 100000))) q.o = r.o.map(x => Math.round(+x));
      if (typeof r.h === 'string' && HRS.test(r.h)) q.h = r.h;
      [['u', 5000], ['f', 1440], ['l', 1680]].forEach(([k, m]) => { if (r[k] != null && num(r[k], m)) q[k] = Math.round(+r[k]); });
      if (r.us === 'k' || r.us === 's') q.us = r.us;
      if (Array.isArray(r.s) && r.s.length <= 400 && r.s.length % 2 === 0 && r.s.every((v, i) => num(v, 1500) && (!i || v >= r.s[i - 1]))) q.s = r.s.map(v => Math.round(+v));   // exact stretches (build 135)
      out.d[d] = q;
    });
    if (isO(p.m)) Object.keys(p.m).slice(0, 2000).forEach(id => { const v = p.m[id]; if (stPkgOk(id) && Array.isArray(v)) out.m[id] = [typeof v[0] === 'string' ? v[0].slice(0, 80) : null, typeof v[1] === 'string' ? v[1].slice(0, 30) : null]; });
    if (isO(p.c) && +p.c.at > 0 && isO(p.c.o)) { out.c = { at: +p.c.at, o: {} }; Object.keys(p.c.o).slice(0, 2000).forEach(id => { if (stPkgOk(id) && ST_CATS.some(c => c.k === p.c.o[id])) out.c.o[id] = p.c.o[id]; }); }
    return out;
  }

  /* ---------- this device's file ---------- */
  const sharing = () => localStorage.getItem(SHARE) === '1' && !!stPlugin() && stConsented();
  function mine() {
    const s = stStore(), meta = stMeta(), from = addDays(todayStr(), -(DAYS - 1)), hrs = addDays(todayStr(), -(HOUR_DAYS - 1)), d = {}, m = {};
    Object.keys(s).filter(x => x >= from && stValidRec(s[x])).forEach(x => {
      const r = s[x], q = { t: r.t, a: {} }, o = Array.isArray(r.o) ? r.o.slice() : [0, 0, 0];
      Object.keys(r.a).sort((a, b) => r.a[b][0] - r.a[a][0]).forEach((id, i) => { const v = r.a[id];
        if (i < TOP) { q.a[id] = x >= hrs ? v : v.slice(0, 2); const n = meta[id]; if (n && (n.l || n.c)) m[id] = [n.l || null, n.c || null]; } else { o[0] += v[0]; o[1] += v[1]; o[2]++; } });
      if (o[2]) q.o = o; ['h', 'u', 'us', 'f', 'l'].forEach(k => { if (r[k] != null) q[k] = r[k]; });
      if (Array.isArray(r.s) && x >= hrs) q.s = r.s;
      d[x] = q;
    });
    return { app: 'daylog-apps', fmt: FMT, k: kind(), d, m, c: { at: +localStorage.getItem(CAT_AT) || 0, o: stOver() } };
  }

  /* One look at Drive, after each full sync. x: { dev, name, files: [{ id, dev, t }], get(id), put(id, text, t), mem: {h, t}, keep({h, t}), drop(ids), hash } */
  async function sync(x) {
    let changed = false;
    for (const f of x.files.filter(f => f.dev && f.dev !== x.dev)) {
      const had = all()[f.dev]; if (had && had.t >= f.t) continue;
      let p = null; const text = await x.get(f.id); if (text == null) continue;
      try { p = clean(JSON.parse(text)); } catch (e) {}
      if (!p) continue;
      if (p.c && p.c.at > (+localStorage.getItem(CAT_AT) || 0)) { safeSet('dp.appcat', JSON.stringify(p.c.o)); safeSet(CAT_AT, String(p.c.at)); }   // your categories: the newest set is yours everywhere
      delete p.c;
      const a = all(); a[f.dev] = Object.assign(p, { t: f.t });
      Object.keys(a).sort((m, n) => last(a[n]).localeCompare(last(a[m]))).slice(MAX_DEV).forEach(k => { delete a[k]; });
      if (safeSet(KEY, JSON.stringify(a))) changed = true;
    }
    const a = all(), gone = Object.keys(a).filter(k => !x.files.some(f => f.dev === k));   // its file was removed: that device no longer shares
    if (gone.length) { gone.forEach(k => { delete a[k]; }); if (Object.keys(a).length) safeSet(KEY, JSON.stringify(a)); else localStorage.removeItem(KEY); changed = true; }
    const own = x.files.filter(f => f.dev === x.dev).sort((m, n) => n.t - m.t);
    if (sharing()) {
      const p = mine(), h = x.hash(JSON.stringify(p)), was = x.mem || {};
      if (Object.keys(p.d).length && (!own.length || (h !== was.h && Date.now() - (was.t || 0) >= EVERY))) {
        const t = Math.max(Date.now(), own.length ? own[0].t + 1 : 0);
        await x.put(own.length ? own[0].id : null, JSON.stringify(Object.assign({ n: x.name }, p)), t); x.keep({ h, t });
      }
      if (own.length > 1) await x.drop(own.slice(1).map(f => f.id));
    } else if (own.length && localStorage.getItem(SHARE) === '0') { await x.drop(own.map(f => f.id)); x.keep({}); }   // switched off here: its file goes to the bin
    if (changed && typeof stLive === 'function' && stLive()) renderScreen();
    return changed;
  }
  function forget() { localStorage.removeItem(KEY); localStorage.removeItem(SHARE); }
  function share(on) { safeSet(SHARE, on ? '1' : '0'); if (window.Drive && Drive.on()) Drive.changed(); }

  /* ---------- the page: one device, or all of them ---------- */
  let sel = null;   // null: not chosen yet · '' this device · 'all' · a device id
  const ownData = () => Object.keys(stStore()).length > 0;
  function cur() { if (!some()) return ''; if (sel === null || (sel && sel !== 'all' && !all()[sel])) return 'all'; return sel === '' && !ownData() && !stPlugin() ? 'all' : sel; }
  const pick = v => { sel = v; };
  /* The same app on two devices is one app here: "Google Chrome" on a Mac and "Chrome" on a phone. */
  const same = l => String(l || '').toLowerCase().replace(/^(google|microsoft)\s+/, '').replace(/\s+(desktop|for (windows|mac)|beta)$/, '').replace(/[^a-z0-9\u0080-\uffff]+/g, '');
  const sumH = (x, y) => { const p = stHourDec(x), q = stHourDec(y); return p.map((v, i) => v + q[i]); };
  function rows(d) {   // every device's record of one day, this one first; a phone restored from a backup must not count twice
    const a = all(), out = [], own = stStore()[d];
    if (stValidRec(own)) out.push({ id: '', r: own }); else { const h = healthFor(d); if (h && +h.screenMin > 0) out.push({ id: '', r: { t: Math.round(h.screenMin * 60), a: {}, o: [Math.round(h.screenMin * 60), 0, 1] } }); }
    list().forEach(x => { const r = a[x.id].d[d]; if (stValidRec(r) && !out.some(o => o.r.t === r.t && o.r.f === r.f && o.r.l === r.l && o.r.h === r.h)) out.push({ id: x.id, r }); });
    return out;
  }
  function view() {
    const v = cur(); if (!v) return { sel: '', store: stStore(), meta: stMeta() };
    const a = all(), meta = {}; Object.keys(a).forEach(id => { if (v === 'all' || v === id) Object.keys(a[id].m).forEach(p => { const n = a[id].m[p]; meta[p] = { l: n[0], c: n[1] }; }); });
    if (v !== 'all') return { sel: v, store: a[v].d, meta };
    Object.assign(meta, stMeta());
    const store = {}, first = Object.create(null), days = new Set(Object.keys(stStore()).concat(Object.keys(healthStore()).filter(d => healthStore()[d] && healthStore()[d].screenMin > 0))); Object.keys(a).forEach(id => Object.keys(a[id].d).forEach(d => days.add(d)));
    const key = p => { const n = same(stName(p, meta)); return n ? first[n] || (first[n] = p) : p; };
    [...days].sort().reverse().forEach(d => {
      const rs = rows(d); if (!rs.length) return;
      const q = { t: 0, a: {} }; let h = null;
      rs.forEach(({ r }) => {
        q.t += r.t; Object.keys(r.a).forEach(p => { const k = key(p), x = q.a[k], y = r.a[p]; if (!x) q.a[k] = y.slice(); else { x[0] += y[0]; x[1] += y[1]; if (y[2]) x[2] = x[2] ? stHourEnc(sumH(x[2], y[2]).map(m => m * 60000)) : y[2]; } });
        if (r.o) q.o = q.o ? q.o.map((n, i) => n + r.o[i]) : r.o.slice();
        if (r.h) h = h ? h.map((n, i) => n + stHourDec(r.h)[i]) : stHourDec(r.h);
        if (r.u != null) { q.u = (q.u || 0) + r.u; q.us = r.us; }
        if (r.f != null) q.f = q.f == null ? r.f : Math.min(q.f, r.f);
        if (r.l != null) q.l = q.l == null ? r.l : Math.max(q.l, r.l);
      });
      if (h) q.hs = h;   // minutes per hour of all devices; may pass 60, which the 24-letter form cannot say
      store[d] = q;
    });
    return { sel: 'all', store, meta };
  }
  const word = () => { const v = cur(); if (v === 'all') return 'your devices'; const k = v ? (all()[v] || {}).k : kind(); return k === 'phone' ? 'your phone' : k === 'tablet' ? 'your tablet' : k === 'mac' ? 'your Mac' : 'your computer'; };
  const here = () => { const k = kind(); return k === 'phone' ? 'This phone' : k === 'tablet' ? 'This tablet' : k === 'mac' ? 'This Mac' : k === 'win' ? 'This PC' : 'This computer'; };
  function chips() {
    if (!some()) return '';
    const v = cur(), b = (id, l, ico) => `<button type="button" class="dv-chip${v === id ? ' on' : ''}" data-dv="${escapeHtml(id)}" aria-pressed="${v === id}">${icon(ico, 16)}<span>${escapeHtml(l)}</span></button>`;
    return `<div class="dv-chips" role="group" aria-label="Which device">${b('all', 'All devices', 'layers')}${ownData() || stPlugin() ? b('', here(), KINDS[kind()][1]) : ''}${list().map(x => b(x.id, x.name, x.ico)).join('')}</div>`;
  }
  /* All devices: how long each was used, and at which hours. */
  function card(days, day) {
    if (cur() !== 'all') return '';
    const L = [{ id: '', name: here(), ico: KINDS[kind()][1] }].concat(list()).map(x => Object.assign(x, { s: 0, n: 0, h: new Array(24).fill(0) })), by = {}; L.forEach(x => { by[x.id] = x; });
    let n = 0; days.forEach(d => { const rs = rows(d); if (rs.length) n++; rs.forEach(({ id, r }) => { const x = by[id]; if (!x) return; x.s += r.t; x.n++; stHourDec(r.h).forEach((m, i) => { x.h[i] += m; }); }); });
    const used = L.filter(x => x.s > 0).sort((a, b) => b.s - a.s); if (!used.length) return '';
    const tot = used.reduce((a, x) => a + x.s, 0);
    return `<div class="card dv-card"><h2 class="h2-icon">${hicon('layers')}<span>By device</span> <span class="hint">${day ? 'and at which hours' : 'a day, avg · and at which hours'}</span></h2>
      ${used.map(x => { const top = 60 * (day ? 1 : n); return `<button type="button" class="dv-row" data-dv="${escapeHtml(x.id)}" aria-label="${escapeHtml(x.name)}: ${escapeHtml(stMins(x.s / (day ? 1 : n)))}, ${Math.round(x.s / tot * 100)}%">
        <span class="dv-n">${icon(x.ico, 18)}<b>${escapeHtml(x.name)}</b></span><span class="dv-v"><b>${escapeHtml(stMins(x.s / (day ? 1 : n)))}</b><i>${Math.round(x.s / tot * 100)}%</i></span>
        <span class="dv-h" aria-hidden="true">${x.h.map((m, i) => `<i style="--v:${Math.min(1, m / top).toFixed(2)}" title="${stHourLbl(i)}: ${Math.round(m / (day ? 1 : n))}m"></i>`).join('')}</span></button>`; }).join('')}
      <div class="dv-ax" aria-hidden="true"><span>12 am</span><span>6 am</span><span>12 pm</span><span>6 pm</span><span>12 am</span></div>
      <div class="st-fine">Darker = used more in that hour. Two devices used at the same time both count.</div></div>`;
  }
  /* The offer to join this device's app time with the others: only with Drive connected, and answered once. */
  function offer() {
    if (!window.Drive || !Drive.on() || !stPlugin() || !stConsented() || localStorage.getItem(SHARE) != null) return '';
    const t = here().toLowerCase();
    return `<div class="card"><div class="st-note"><b>See all your devices together</b><span>Daylog can keep ${t}’s app time in your own Google Drive, so your other devices show it next to theirs. It is the list of apps with their times, and only your Daylog reads it.</span>
      <span class="dv-ask"><button class="btn btn-primary btn-sm" data-dv-share="1">Share ${t}</button><button class="btn btn-ghost btn-sm" data-dv-share="0">Not now</button></span></div></div>`;
  }
  const foot = () => (window.Drive && Drive.on() && stPlugin() && stConsented() ? `<button type="button" class="btn btn-ghost btn-sm" data-dv-share="${sharing() ? 0 : 1}">${sharing() ? 'Stop sharing with my devices' : 'Share with my devices'}</button>` : '');
  document.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('[data-dv],[data-dv-share]'); if (!b) return;
    if (b.dataset.dvShare != null) { const on = b.dataset.dvShare === '1'; share(on); renderScreen(); toast(on ? 'Your other devices show it after their next sync.' : 'Not shared. ' + here() + '’s app time stays here.'); return; }
    pick(b.dataset.dv); _stCat = null; _stPick = null; _stHr = null; _stAll = false; _stApp = null; renderScreen();
  });

  window.Devices = { plugin, desk, sync, forget, some, view, cur, pick, chips, card, offer, foot, word, here, sharing, kind, _t: { clean, mine, all, list, rows, appId, same, KEY, SHARE, CAT_AT, DAYS, TOP, EVERY } };
})();
