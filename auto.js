/* The day that fills itself in (2026-12-30). Rules and reasons: LLM wiki from karpathy/auto-time.md.

   Daylog already knows a lot about a day: when you slept (band, watch, or the phone lying still), the trips you recorded,
   how you travelled (Android build 135), workouts, when the phone and each computer were in use. This file turns that into
   blocks on the time log, so nobody has to type them.

   Three layers, kept apart on purpose:
   1. FACTS, one store per kind, written by the device that saw them: dp.apps / dp.devapps (app time), dp.trips, and here
      dp.autosrc = { date: { sl: [[a, b, 'b' | 'i', band minutes]], ex: [[kind, a, b]], mv: [[kind, a, b]] } }
      a, b = minutes after that day's midnight (a night starts below 0); 'b' = a band or watch said so, 'i' = the phone lay still.
   2. The PLAN: `plan()`, pure. It fills only time that is still empty. Order: what you logged yourself, then sleep, trips,
      noticed travel, workouts, computers, the phone. Worked out again whenever it is needed, never stored.
   3. YOUR LOG (dp.timelog). Nothing here writes to it by itself. A tap on a block (change, keep) makes it yours.

   Sleep, workouts, travel and trips stay on the phone that saw them: Daylog promises that Health Connect readings and trips never
   leave it. Only app time reaches your other devices, through your own Drive and after a yes (devices.js). So the phone's day is the
   full one, and a computer shows its own use and the phone's.

   dp.autocfg = { off, sleep: 0, …, as: { 'ph:social': 'scroll' }, no: [[kind, from, to]] }  minutes since 1970; synced like a setting.
   dp.autono  = the same list for what stays on the phone (sleep, trips, travel, workouts). */
(function () {
  const SRC = 'dp.autosrc', CFG = 'dp.autocfg', NO = 'dp.autono', M = 60000, KEEP = 400;
  const isO = v => !!v && typeof v === 'object' && !Array.isArray(v), num = v => typeof v === 'number' && isFinite(v);
  /* In the order they get the time. `min`: a shorter piece is not worth a block. */
  const KINDS = [
    { k: 'sleep', l: 'Sleep', ico: 'moon', min: 60 }, { k: 'trip', l: 'Trips', ico: 'route', min: 3 }, { k: 'move', l: 'Travel', ico: 'compass', min: 5 },
    { k: 'ex', l: 'Workouts', ico: 'dumbbell', min: 5 }, { k: 'pc', l: 'Computer', ico: 'monitor', min: 10 }, { k: 'ph', l: 'Phone', ico: 'phone', min: 10 }];
  const kindOf = k => KINDS.find(x => x.k === k);
  /* Activities only Daylog uses, until you pick another one. Not in the list to start from. */
  const ACTS = [
    { id: 'au-phone', emoji: '📱', name: 'Phone', color: '#f59e6c' }, { id: 'au-desk', emoji: '💻', name: 'Computer', color: '#60a5fa' },
    { id: 'au-walk', emoji: '🚶', name: 'Walk', color: '#4ade80' }, { id: 'au-run', emoji: '🏃', name: 'Run', color: '#22c55e' }, { id: 'au-ride', emoji: '🚴', name: 'Cycling', color: '#84cc16' }];
  const DEF = { sleep: 'sleep', walk: 'au-walk', run: 'au-run', cycle: 'au-ride', scooter: 'travel', drive: 'travel', vehicle: 'travel',
    'ph:social': 'scroll', 'ph:video': 'scroll', 'ph:games': 'scroll', 'pc:prod': 'work' };

  /* ---------- settings ---------- */
  const cfg = () => { const v = roParse(CFG, null); return isO(v) ? v : {}; };
  const on = k => { const c = cfg(); return !c.off && (!k || c[k] !== 0); };
  const fresh = l => l.filter(x => x[2] > Date.now() / M - KEEP * 1440).slice(-400);
  function setCfg(f) { const c = JSON.parse(JSON.stringify(cfg())); f(c); if (Array.isArray(c.no)) c.no = fresh(c.no); const ok = cfgSave(CFG, c); pushState(); return ok; }

  /* ---------- facts ---------- */
  const store = () => { const v = roParse(SRC, null); return isO(v) ? v : {}; };
  const at = (d, m) => { const x = new Date(d + 'T00:00:00'); x.setHours(0, m, 0, 0); return x.getTime(); };   // the clock's minute m of day d, also when the clocks change
  const rel = (d, ms) => Math.round((ms - dayStartMs(d)) / M);
  const span = (d, a, b) => { a = rel(d, +a); b = rel(d, +b); return b > a && a > -1440 && b <= 2880 ? [a, b] : null; };
  const EX = { walking: 'walk', hiking: 'walk', running: 'run', running_treadmill: 'run', biking: 'cycle', cycling: 'cycle' };
  /* What a sync of the phone found for one day. Only what is given is replaced: a day that is read again without a band keeps its night. */
  function take(d, x) {
    const s = JSON.parse(JSON.stringify(store())), r = isO(s[d]) ? s[d] : {}, was = JSON.stringify(r);
    if (Array.isArray(x.sleep) && x.sleep.length) { const l = x.sleep.map(v => span(d, v[0], v[1])).filter(v => v && v[1] - v[0] >= 20 && v[1] - v[0] <= 16 * 60).slice(0, 6); if (l.length) r.sl = l.map(v => v.concat('b')); }
    else if (Array.isArray(x.idle) && !(r.sl || []).some(v => v[2] === 'b')) { const v = span(d, x.idle[0], x.idle[1]); if (v && v[1] - v[0] >= 180 && v[1] - v[0] <= 16 * 60) r.sl = [v.concat('i', num(x.band) ? x.band : 0)]; }
    if (Array.isArray(x.ex)) { const l = x.ex.map(v => { const q = span(d, v[1], v[2]); return q && q[1] - q[0] >= 3 && q[1] - q[0] <= 1440 ? [String(v[0] || 'workout').slice(0, 30)].concat(q) : null; }).filter(Boolean).slice(0, 12); if (l.length) r.ex = l; }
    if (Array.isArray(x.mv)) { const l = x.mv.map(v => { const q = span(d, v[1], v[2]); return q && DEF[v[0]] ? [v[0]].concat(q) : null; }).filter(Boolean).slice(0, 80); if (l.length) r.mv = l; }
    if (JSON.stringify(r) === was) return false;
    s[d] = r; const min = addDays(todayStr(), -KEEP); Object.keys(s).forEach(k => { if (k < min) delete s[k]; });
    return safeSet(SRC, JSON.stringify(s));
  }

  /* ---------- facts → pieces of time ---------- */
  const TITLES = { walk: 'Walk', run: 'Run', cycle: 'Ride', scooter: 'Scooter ride', drive: 'Drive', vehicle: 'By car, bus or train' };
  const nice = s => { const t = String(s).replace(/_/g, ' ').trim(); return t ? t[0].toUpperCase() + t.slice(1) : 'Workout'; };
  /* The night that ended on day d. What you typed counts most, then a band, then the phone lying still. */
  function nights(d) {
    const e = DB.entriesRO()[d], hm = v => /^\d\d:\d\d$/.test(v || '') ? +v.slice(0, 2) * 60 + +v.slice(3) : null, bed = hm(e && e.bedTime), wake = hm(e && e.wakeTime);
    if (bed != null && wake != null && bed !== wake) { const a = bed < wake ? at(d, bed) : at(addDays(d, -1), bed), b = at(d, wake); if (b - a <= 16 * 60 * M) return [{ a, b, q: 't' }]; }
    const z = dayStartMs(d); return (objOf(store()[d]).sl || []).map(v => ({ a: z + v[0] * M, b: z + v[1] * M, q: v[2], n: v[3] || 0 }));
  }
  /* The phone lay still from 22:10 to 07:30 and the band counted 7h 50m: the night sits in the middle of that. And whoever sat at a
     computer until midnight was not asleep, wherever the phone lay. */
  function still(n, d, H) {
    let { a, b } = n; const spare = (b - a) / M - n.n; if (n.n >= 180 && spare > 0) { a += spare / 2 * M; b -= spare / 2 * M; }
    H.forEach(h => { if (h.m >= 20 && h.a < b && h.b > a && h.b - a < (b - a) / 2) a = Math.max(a, h.b); });
    return b - a >= 180 * M ? { a: Math.round(a / M) * M, b: Math.round(b / M) * M } : null;
  }
  /* Noticed travel comes in bits: a bus waits, you change trains. Vehicle to vehicle within 12 minutes is one way; a walk needs 8 minutes. */
  function ways(L) {
    const out = []; L.slice().sort((x, y) => x[1] - y[1]).forEach(v => {
      const veh = v[0] === 'vehicle', p = out.slice().reverse().find(x => x[0] === v[0]);
      if (p && v[1] - p[2] <= (veh ? 12 : 4)) { p[2] = Math.max(p[2], v[2]); return; } out.push(v.slice()); });
    const V = out.filter(v => v[0] === 'vehicle' && v[2] - v[1] >= 5);
    return V.concat(out.filter(v => v[0] !== 'vehicle' && v[2] - v[1] >= (v[0] === 'walk' ? 8 : 5) && !V.some(w => v[1] >= w[1] && v[2] <= w[2])));
  }
  /* Only the minutes in each hour are known (Android builds before 135, the computer programs): hours used for 35 minutes or more make a
     block, and the hours before and after give its ends. A block is then about as long as the time really used. m: 24 numbers. */
  function fromHours(m, first, last) {
    const out = [];
    for (let i = 0; i < 24; i++) {
      if (m[i] < 35) continue; let j = i; while (j < 23 && m[j + 1] >= 35) j++;
      const pre = i > 0 && m[i - 1] >= 10 ? m[i - 1] : 0, post = j < 23 && m[j + 1] >= 10 ? m[j + 1] : 0;
      let a = pre ? i * 60 - pre : j > i || post ? i * 60 + 60 - m[i] : i * 60, b = post ? (j + 1) * 60 + post : j > i || pre ? j * 60 + m[j] : i * 60 + m[i];
      if (num(first) && first > a && first < b) { if (j === i && !pre && !post) b = Math.min(i * 60 + 60, b + first - a); a = first; }
      if (num(last) && last < b && last > a) b = last;
      out.push({ a, b, used: m.slice(i, j + 1).reduce((s, v) => s + v, 0) + pre + post, h: [pre ? i - 1 : i, post ? j + 1 : j] }); i = j;
    }
    return out;
  }
  /* What it was used for: the kind of app that filled at least half, and up to two names. */
  function what(r, meta, over, h) {
    const by = {}, ap = {}; let tot = 0;
    Object.keys(r.a || {}).forEach(p => { const v = r.a[p]; if (!v[2]) return; let s = 0; const H = stHourDec(v[2]); for (let i = h[0]; i <= h[1]; i++) s += H[i]; if (!s) return; const c = stCatOf(p, meta, over); by[c] = (by[c] || 0) + s; const n = stName(p, meta); ap[n] = (ap[n] || 0) + s; tot += s; });
    const c = Object.keys(by).sort((x, y) => by[y] - by[x])[0], names = Object.keys(ap).sort((x, y) => ap[y] - ap[x]).filter((n, i) => i < 2 && ap[n] >= tot * 0.2);
    return { cat: c && by[c] >= tot / 2 ? c : '', t: names.join(', ') };
  }
  /* Every device's use of day d as pieces; `H`: a computer's hours, for the nights. */
  function used(d, now) {
    const D = window.Devices, out = [], H = []; if (!D) return { out, H };
    const L = D._t.list(), all = D._t.all(), over = stOver(), cur = d === todayStr(new Date(now)) ? new Date(now).getHours() : 24;
    D._t.rows(d).forEach(({ id, r }) => {
      const x = L.find(y => y.id === id), hand = v => v === 'phone' || v === 'tablet', own = Object.keys(r.a || {}).some(p => /^(win|mac)\./.test(p)) ? 'pc' : 'ph', k = x ? (hand(x.k) ? 'ph' : 'pc') : own, gen = k === 'ph' ? 'au-phone' : 'au-desk'; if (!r.h && !r.s) return;
      let meta = stMeta(); if (x) { meta = {}; const n = all[id].m || {}; Object.keys(n).forEach(p => { meta[p] = { l: n[p][0], c: n[p][1] }; }); }
      const m = stHourDec(r.h).map((v, i) => i < cur ? v : 0), dev = x ? x.name : (own === 'ph') === hand(D.kind()) ? D.here() : own === 'ph' ? 'Your phone' : 'Your computer', exact = Array.isArray(r.s);
      if (k === 'pc') m.forEach((v, i) => { if (v) H.push({ a: at(d, i * 60), b: at(d, i * 60 + 60), m: v }); });
      const P = exact ? joined(r.s).map(v => ({ a: v[0], b: v[1], used: v[2], h: [Math.floor(v[0] / 60), Math.min(23, Math.floor((v[1] - 1) / 60))] })) : fromHours(m, r.f, r.l);
      P.forEach(p => { const w = what(r, meta, over, p.h), key = k + ':' + (w.cat || 'any'); out.push({ k, a: at(d, p.a), b: at(d, p.b), key, act: DEF[key] || gen, t: w.t, used: Math.round(p.used), dev, est: !exact, cat: w.cat }); });
    });
    return { out, H };
  }
  /* Exact stretches [from, to, from, to, …]: looks less than 5 minutes apart are one. → [a, b, minutes used] */
  function joined(s) { const o = []; for (let i = 0; i + 1 < s.length; i += 2) { const p = o[o.length - 1]; if (p && s[i] - p[1] <= 5) { p[1] = Math.max(p[1], s[i + 1]); p[2] += s[i + 1] - s[i]; } else o.push([s[i], s[i + 1], s[i + 1] - s[i]]); } return o.filter(v => v[1] - v[0] >= 10); }

  let tripRef = null, tripList = []; const trips = () => { const v = roParse('dp.trips', []); if (v !== tripRef) { tripRef = v; tripList = (Array.isArray(v) ? v : []).filter(t => tripOk(t) && t.end > t.start); } return tripList; };   // their routes are long: read once
  function facts(d, now) {
    const out = [], add = (k, a, b, o) => { if (b > a) out.push(Object.assign({ k, a, b }, o)); }, days = [addDays(d, -1), d, addDays(d, 1)];
    const u = used(d, now);
    if (on('sleep')) [d, days[2]].forEach(x => nights(x).forEach(n => { const s = n.q === 'i' ? still(n, x, x === d ? used(days[0], now).H.concat(u.H) : u.H.concat(used(x, now).H)) : n; if (s) add('sleep', s.a, s.b, { key: 'sleep', act: 'sleep', est: n.q === 'i', src: n.q }); }));
    if (on('trip')) trips().filter(t => days.includes(t.day)).forEach(t => add('trip', t.start, t.end, { key: t.kind, act: DEF[t.kind] || 'travel', t: `${TITLES[t.kind] || 'Trip'} · ${tripDist(t.dist)}`, id: t.id, src: t.auto ? 'a' : '' }));
    days.slice(0, 2).forEach(x => { const z = dayStartMs(x), r = objOf(store()[x]), abs = v => [z + v[1] * M, z + v[2] * M];
      if (on('move')) ways(r.mv || []).forEach(v => { const [a, b] = abs(v); add('move', a, b, { key: v[0], act: DEF[v[0]], t: TITLES[v[0]] }); });
      if (on('ex')) (r.ex || []).forEach(v => { const [a, b] = abs(v), k = EX[v[0]]; add('ex', a, b, { key: k || 'ex:' + v[0], act: k ? DEF[k] : 'gymt', t: k ? TITLES[k] : nice(v[0]) }); }); });
    u.out.forEach(p => { if (on(p.k)) out.push(p); });
    return out;
  }

  /* ---------- the plan ---------- */
  /* facts: [{ k, a, b, … }] · own: [[a, b]] your blocks · no: [[k, from, to]] in minutes. → blocks that touch nothing of yours and not each other. */
  function plan(list, own, no, now) {
    const occ = own.filter(v => v[1] > v[0]).map(v => v.slice()), out = [], rank = p => KINDS.findIndex(x => x.k === p.k);
    list.filter(p => rank(p) >= 0).sort((x, y) => rank(x) - rank(y) || (y.est ? 0 : 1) - (x.est ? 0 : 1) || x.a - y.a).forEach(p => {
      let bits = [[p.a, Math.min(p.b, now)]];
      occ.concat(no.filter(n => n[0] === p.k).map(n => [n[1] * M, n[2] * M])).forEach(([x, y]) => { bits = bits.reduce((r, [a, b]) => { if (y <= a || x >= b) r.push([a, b]); else { if (x > a) r.push([a, x]); if (y < b) r.push([y, b]); } return r; }, []); });
      bits.filter(([a, b]) => b - a >= kindOf(p.k).min * M).forEach(([a, b]) => { occ.push([a, b]); out.push(Object.assign({}, p, { a, b })); });
    });
    return out.sort((x, y) => x.a - y.a);
  }

  /* ---------- one day, remembered until something it was made of changes ---------- */
  const memo = new Map(); let ownRef = null, ownBy = null;
  function ownOn(d) {   // your blocks by day, sorted out once for each version of the log
    const log = DB.timelogRO(), now = Date.now();
    if (ownRef !== log) { ownRef = log; ownBy = new Map(); (Array.isArray(log) ? log : []).forEach(s => { if (!s || !(+s.start > 0)) return; const run = s.end == null; let x = todayStr(new Date(+s.start)), z = todayStr(new Date(run ? now : +s.end)); for (let i = 0; i < 60 && x <= z; i++, x = addDays(x, 1)) { if (!ownBy.has(x)) ownBy.set(x, []); ownBy.get(x).push(s); } }); }
    return ownBy.get(d) || [];
  }
  function day(d) {
    if (!on()) return []; const now = Date.now(), today = d >= addDays(todayStr(), -1);
    const refs = [DB.timelogRO(), roParse(SRC, null), roParse(CFG, null), roParse(NO, null), roParse('dp.apps', {}), roParse('dp.devapps', {}), roParse('dp.trips', []), roParse('dp.appcat', {}), DB.entriesRO(), today ? Math.floor(now / M) : 0, todayStr()], m = memo.get(d);
    if (m && m.refs.every((x, i) => x === refs[i])) return m.v;
    const as = isO(cfg().as) ? cfg().as : {}, no = [cfg().no, roParse(NO, null)].reduce((l, x) => l.concat(Array.isArray(x) ? x : []), []), own = [];
    [addDays(d, -1), d, addDays(d, 1)].forEach(x => ownOn(x).forEach(s => { const v = [+s.start, s.end == null ? now : +s.end]; if (!own.some(o => o[0] === v[0] && o[1] === v[1])) own.push(v); }));
    const v = plan(facts(d, now), own, no, now).map(p => ({ id: `au:${p.k}:${Math.round(p.a / M)}`, act: as[p.key] || p.act, start: p.a, end: p.b, auto: p.k, key: p.key, t: p.t || '', est: !!p.est, used: p.used, dev: p.dev, cat: p.cat, src: p.src, trip: p.id }));
    if (memo.size > 500) memo.clear(); memo.set(d, { refs, v }); return v;
  }
  /* For the readers of the time log: the same shape as segsForDay gives. */
  function clips(d) { const a = dayStartMs(d), b = dayEndMs(d); return day(d).map(s => ({ seg: s, a: Math.max(s.start, a), b: Math.min(s.end, b) })).filter(x => x.b > x.a); }
  const segs = d => clips(d).map(x => x.seg);
  function find(id) { const v = /^au:[a-z]+:(\d+)$/.exec(id || ''); if (!v) return null; const d = todayStr(new Date(+v[1] * M)); return day(d).concat(day(addDays(d, 1))).find(s => s.id === id) || null; }
  /* Nights a band, a watch or the resting phone gave, for pages that look at sleep only. Typed bed times are not in here. */
  function nightsAll() { if (!on('sleep')) return []; const o = []; Object.keys(store()).sort().forEach(d => day(d).forEach(s => { if (s.auto === 'sleep' && s.src !== 't' && todayStr(new Date(s.end)) === d) o.push(s); })); return o; }

  /* ---------- what a tap does ---------- */
  function keep(id, patch) {   // it becomes a block of your own: from then on Daylog leaves it alone
    const s = find(id); if (!s) return null; const log = DB.timelog(), now = Date.now(); let nid = 'ts' + s.start, n = 0; while (log.some(x => x.id === nid)) nid = 'ts' + s.start + '-' + (++n);
    const b = Object.assign({ id: nid, act: s.act, start: s.start, end: s.end, upd: now, from: s.auto }, patch || {}); if (String(b.act).indexOf('pj:') === 0) b.pid = b.act.slice(3);
    log.push(b); log.sort((x, y) => x.start - y.start); return DB.saveTimelog(log) === false ? null : nid;
  }
  function not(id) {
    const s = find(id); if (!s) return false; const x = [s.auto, Math.floor(s.start / M), Math.ceil(s.end / M)];
    if (s.auto === 'ph' || s.auto === 'pc') return setCfg(c => { (c.no = Array.isArray(c.no) ? c.no : []).push(x); });
    const l = roParse(NO, null); return safeSet(NO, JSON.stringify(fresh((Array.isArray(l) ? l : []).concat([x]))));
  }
  function always(key, act) { return setCfg(c => { c.as = isO(c.as) ? c.as : {}; c.as[key] = act; }); }
  const flip = k => setCfg(c => { if (!k) { if (c.off) delete c.off; else c.off = 1; } else if (c[k] === 0) delete c[k]; else c[k] = 0; });

  /* In words: where a block comes from. */
  const WHERE = { sleep: s => s.src === 't' ? 'From the bed and wake times you typed' : s.src === 'b' ? 'From your band or watch' : 'Your phone lay still. Times are a guess', trip: s => s.src === 'a' ? 'Your phone noticed it and measured the way' : 'A trip you recorded', move: () => 'Your phone noticed it', ex: () => 'From your band, watch or fitness app' };
  function why(s) { if (WHERE[s.auto]) return WHERE[s.auto](s); return `${s.dev}: ${s.used >= 60 ? Math.floor(s.used / 60) + 'h ' + String(s.used % 60).padStart(2, '0') + 'm' : s.used + ' min'} in use${s.t ? ', mostly ' + s.t : ''}${s.est ? '. Start and end are a guess' : ''}`; }
  /* What the key of a block is called when you say "always". */
  function keyName(s) { const c = s.cat ? stCatDef(s.cat).l.toLowerCase() : 'mixed'; return s.auto === 'ph' ? `${c} apps on the phone` : s.auto === 'pc' ? `${c} apps on the computer` : s.auto === 'sleep' ? 'sleep' : (s.t || 'this').split(' · ')[0].toLowerCase(); }

  /* ---------- a phone that notices travel (Android build 135) ---------- */
  const mover = () => { const p = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.DaylogMove; return p && typeof p.spans === 'function' ? p : null; };
  async function moves() {   // after every health sync and when Daylog opens: what was noticed since
    const p = mover(); if (!p || !on('move')) return false;
    try { if (typeof p.state === 'function' && localStorage.getItem('dp.moveOn') === '1') { const q = await p.state(); if (q && q.on === false) safeSet('dp.moveOn', '0'); }   // the permission was taken back in Android's settings
      const t = todayStr(), r = await p.spans({ from: dayStartMs(addDays(t, -6)) }); let ch = false; if (!r || !Array.isArray(r.spans)) return false;
      const by = {}; r.spans.forEach(v => { const d = todayStr(new Date(v[1])); (by[d] = by[d] || []).push(v); }); Object.keys(by).forEach(d => { if (take(d, { mv: by[d] })) ch = true; }); return ch; } catch (e) { return false; }
  }

  window.Auto = { KINDS, ACTS, on, flip, cfg, take, clips, segs, find, keep, not, always, why, keyName, nights: nightsAll, mover, moves,
    _: { plan, fromHours, joined, ways, still, nights, facts, day, store, SRC, CFG, NO, KEEP } };
})();
