/* Your week, told, the part without a page: which facts seven days hold (from the same table hidden-engine.js reads),
   which of them are worth telling, and how the sentences are put together. tell.js has the kinds of facts and the guard.
   Pure: a table in, a text out. Runs on the phone and in the tests.

   bank = { voice: { 'mood.up.big': { O: [..], M: [..], E: [..] }, 'mood.up+sleep.down': { P: [..] } } }
   Sentences have slots like {mood}: the value is put in here, last, so no sentence can carry a wrong number. */
(function (root) {
  'use strict';
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], num = v => typeof v === 'number' && isFinite(v);
  const mean = a => a.reduce((s, v) => s + v, 0) / a.length, sd = a => { const m = mean(a); return a.length > 1 ? Math.sqrt(a.reduce((s, v) => s + (v - m) * (v - m), 0) / (a.length - 1)) : 0; };
  const hm = min => { const m = Math.round(min); return m < 60 ? m + ' minutes' : Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + m % 60 + 'm' : ''); }, nice = n => Math.round(n).toLocaleString('en-US'), plural = (n, w) => nice(n) + ' ' + w + (n === 1 ? '' : 's');
  const rng = seed => { let z = seed >>> 0; return () => { z = z + 0x6D2B79F5 | 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  const weekday = d => (new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7;
  const BACK = 28;   // "before" = the four weeks before
  /* f.no: words a sentence of this fact must not have this time. "Down" is the change; from 8 to 7 was no heavy week. */
  const HEAVY = /\b(?:heav(?:y|ier|iest)|hard(?:er|est)?|rough(?:er)?|tough(?:er)?|difficult|low-energy|low (?:week|water|tide|ebb|ground)|weigh\w*|carry|carried|grey|gray|dark\w*|storm\w*|bleak|gloom\w*|not an easy|empty|exhaust\w*|bruis\w*|battered|ache\w*|slow, |tank|yards?|on the ropes)/i, BRIGHT = /\b(?:great|bright|glor\w+|triumph\w*|high(?!er)|sunny|golden|best|wonderful|brilliant|shin\w+|shone|full|what a week|flying|on fire|roar\w*|bloom\w*)\b/i;
  const DAILY = /\b(?:(?:each|every) (?:single |new |passing )?(?:day|dawn|morning|step|round|sunrise)|day (?:by|after|on) day|one day after|never (?:once|looked))\b/i, AFTER = /\b(?:then|moved on|after(?:wards?)?|came back|recover\w*|since|next day|the days that followed|and it passed|the rest)\b/i;
  const ONCE = /\b(?:keeps?|kept|again|regular|favou?rite|plenty|always|every|each|familiar|loyal|them|days|times)\b/i;   // said of one single day
  const level = (way, v) => way === 'down' && v >= 6 ? HEAVY : way === 'up' && v < 5.5 ? BRIGHT : null;

  /* → [{ k, a, s, w: how much it is worth telling, on: [days it is about], c: column }]
     o: { money(cents-free number) → text, line(day) → a line of that day fit to quote or null, hard(day) → true when the day is not to be pointed at,
          logged: how many days were logged before the first of these seven, isLogged(day), weekly(habit key) → true when it is not a daily habit, found: hidden patterns, half(t, c) → text } */
  function facts(T, a, o) {
    o = o || {}; const n = T.days.length, L = [], b = Math.min(n, a + 7), W = T.days.slice(a, b), col = k => T.cols.find(c => c.k === k), wk = c => c.v.slice(a, b), was = c => c.v.slice(Math.max(0, a - BACK), a).filter(num), hard = d => !!(o.hard && o.hard(d));
    const add = (k, way, s, w, on, c, no) => L.push({ k, a: way, s, w, on: on || W, c: c || null, no: no || null });
    const cmp = (c, need) => { const now = wk(c).filter(num), old = was(c); if (now.length < (need || 3)) return null; const m = mean(now); if (old.length < 7) return { m, now, alone: true }; const p = mean(old), s = Math.max(sd(old), Math.abs(p) * 0.04, 1e-6), d = (m - p) / s; return { m, p, d, now, old, way: d > 0 ? 'up' : 'down', n: now.length }; };
    const logged = W.filter((d, i) => o.isLogged ? o.isLogged(d) : T.cols.some(c => ['mood', 'sleep', 'energy'].includes(c.k) && num(c.v[a + i]))).length;
    if (!logged) return L;
    add('days', [logged >= W.length ? 'all' : logged >= 5 ? 'most' : logged >= 3 ? 'some' : 'few'], { days: plural(logged, 'day') }, logged >= W.length ? 0.75 : logged < 3 ? 1.6 : 0.2, W, null, logged === 1 ? ONCE : null);

    /* mood: how high, what shape, the best and the hardest day */
    const M = col('mood');
    if (M) {
      const c = cmp(M), v = wk(M), ix = v.map((x, i) => i).filter(i => num(v[i])), one = x => x.toFixed(1).replace(/\.0$/, '');
      if (c && !c.alone) { if (Math.abs(c.d) < 0.2 || one(c.m) === one(c.p)) add('mood', ['same'], { mood: one(c.m), mood_was: one(c.p) }, 0.8, W, 'mood'); else add('mood', [c.way, Math.abs(c.m - c.p) >= 0.9 ? 'big' : 'little'], { mood: one(c.m), mood_was: one(c.p) }, 1.3 + Math.min(1.4, Math.abs(c.d)), W, 'mood', level(c.way, c.m)); }
      if (ix.length >= 5) {
        const y = ix.map(i => v[i]), s = sd(y), m = mean(y), t = ix.map(i => i - 3), tt = t.reduce((q, x) => q + x * x, 0), sl = t.reduce((q, x, j) => q + (x - mean(t)) * (y[j] - m), 0) / tt, e = ix.filter(i => i < 2).concat(ix.filter(i => i > 4)).map(i => v[i]), mid = ix.filter(i => i > 1 && i < 5).map(i => v[i]), steps = y.slice(1).map((x, j) => Math.abs(x - y[j]));
        const trend = Math.abs(sl) * 2.16 / (s || 1); let sh = null, w = 0; if (s < 0.75) { sh = 'steady'; w = 0.9; } else if (trend > 0.78) { sh = sl > 0 ? 'rise' : 'fall'; w = 1.3; } else if (e.length > 1 && mid.length > 1 && Math.abs(mean(mid) - mean(e)) > 1.15 * s) { sh = mean(mid) < mean(e) ? 'dip' : 'peak'; w = 1.2; } else if (mean(steps) > 2.4) { sh = 'jumpy'; w = 1.1; } if (sh) add('shape', [sh], {}, w, W, 'mood', (sh === 'rise' && y.some((x, j) => j && x <= y[j - 1])) || (sh === 'fall' && y.some((x, j) => j && x >= y[j - 1])) ? DAILY : null); }
      if (ix.length >= 4) {
        const top = Math.max(...ix.map(i => v[i])), low = Math.min(...ix.map(i => v[i])), T1 = ix.filter(i => v[i] === top), L1 = ix.filter(i => v[i] === low), m = mean(ix.map(i => v[i]));
        if (T1.length === 1 && top >= m + 0.8 && top >= 5) { const i = T1[0], d = W[i], with_ = T.cols.filter(x => x.t === 'bin' && ['habit', 'people', 'place'].includes(x.g) && x.v[a + i] === 1 && wk(x).filter(q => q === 1).length <= 3).sort((p, q) => (({ people: 0, place: 1, habit: 2 })[p.g] - ({ people: 0, place: 1, habit: 2 })[q.g])); if (with_.length) add('bestwith', [], { best_day: DAYS[weekday(d)], best_thing: with_[0].l }, 1.7 + 0.2 * (top - m), [d], 'mood'); else add('best', [], { best_day: DAYS[weekday(d)] }, 1.3 + 0.2 * (top - m), [d], 'mood'); }
        if (L1.length === 1 && low <= m - 1.3 && low <= 6 && !hard(W[L1[0]])) add('low', [], { low_day: DAYS[weekday(W[L1[0]])] }, 0.9 + 0.15 * (m - low), [W[L1[0]]], 'mood', L1[0] === ix[ix.length - 1] ? AFTER : null);
      }
    }
    /* big: what a reader would call "a lot", in hours and steps, not in spread: "slightly, by 2h 56m" is no sentence */
    const moved = (k, kind, f, w, floor, big) => { const c0 = col(k), c = c0 && cmp(c0); if (!c || c.alone) return; const gap = Math.abs(c.m - c.p); if (Math.abs(c.d) < 0.25 || gap < floor) { if (kind === 'sleep' && Math.abs(c.d) < 0.18) add('sleep', ['same'], f(c, gap), 0.45, W, k); return; } add(kind, [c.way, gap >= big && gap >= c.p * 0.12 ? 'big' : 'little'], f(c, gap), w + Math.min(1.3, Math.abs(c.d)), W, k, kind === 'energy' ? level(c.way, c.m) : null); };
    moved('energy', 'energy', c => ({ energy: c.m.toFixed(1).replace(/\.0$/, ''), energy_was: c.p.toFixed(1).replace(/\.0$/, '') }), 0.8, 0.3, 0.9);
    moved('sleep', 'sleep', (c, g) => ({ sleep: hm(c.m * 60), sleep_gap: hm(g * 60) }), 1.1, 0.16, 0.6);
    moved('screen', 'screen', (c, g) => ({ screen: hm(c.m * 60), screen_gap: hm(g * 60) }), 1.0, 0.2, 0.65);
    moved('steps', 'steps', (c, g) => ({ steps: nice(Math.round(c.m / 100) * 100) + ' steps', steps_gap: nice(Math.max(1, Math.round(g / 100)) * 100) + ' steps' }), 0.9, 400, 1500);
    const S = col('sleep'); if (S) { const v = wk(S), own = was(S), lim = Math.min(6, own.length > 6 ? mean(own) - 0.9 : 6), k = v.filter(x => num(x) && x < lim).length; if (k >= 2) add('short', [], { short_nights: plural(k, 'night') }, 0.7 + 0.25 * k, W.filter((d, i) => num(v[i]) && v[i] < lim), 'sleep'); }
    /* sums of the week, against as many usual days */
    const sum = (k, need) => { const c = col(k); if (!c) return null; const v = wk(c).filter(num), old = was(c); if (!v.length) return null; const s = v.reduce((p, q) => p + q, 0); if (s < need) return null; return { s, c, base: old.length >= 7 ? mean(old) * v.length : null, sd: old.length >= 7 ? sd(old) * Math.sqrt(v.length) : 0 }; };
    { const f = sum('deep', 2); if (f && f.base > 1) { const g = f.s - f.base, d = g / (f.sd || 1); if (Math.abs(d) > 0.7 && Math.abs(g) >= 1) add('focus', [g > 0 ? 'up' : 'down', Math.abs(g) >= Math.max(2, f.base * 0.15) ? 'big' : 'little'], { focus: hm(f.s * 60), focus_gap: hm(Math.abs(g) * 60) }, 1 + Math.min(1.2, Math.abs(d) * 0.4), W, 'deep'); } }
    { const f = sum('x_spend', 1); if (f && f.base > 0 && o.money) { const r = f.s / f.base - 1; if (Math.abs(r) > 0.15) add('money', [r > 0 ? 'up' : 'down', Math.abs(r) > 0.45 ? 'big' : 'little'], { money: o.money(f.s), money_gap: (r > 9.99 ? 999 : Math.round(Math.abs(r) * 100)) + '%' }, 0.5 + Math.min(0.9, Math.abs(r)), W, 'x_spend'); } }
    const t = sum('e_tasksDone', 3) || sum('x_tasks', 3); if (t && t.base) { const r = t.s / t.base; add('tasks', [r > 1.25 ? 'up' : r < 0.75 ? 'down' : 'same'], { tasks: plural(Math.round(t.s), 'task') }, 0.5 + (r > 1.25 ? 0.6 : 0), W, t.c.k); }
    const wo = sum('words', 80); if (wo && wo.base) { const r = wo.s / wo.base; add('words', [r > 1.3 ? 'up' : r < 0.7 ? 'down' : 'same'], { words: plural(Math.round(wo.s), 'word') }, 0.45 + (r > 1.3 ? 0.7 : 0), W, 'words'); }
    const gy = col('x_gym'); if (gy) { const k = wk(gy).filter(x => x > 0).length; if (k >= 2) add('gym', [], { gym: plural(k, 'session') }, 0.7 + 0.12 * k, W.filter((d, i) => wk(gy)[i] > 0), 'x_gym'); }
    /* o.trip(day): metres on foot or by bike. The column has drives in it too, and the sentences say "no engine". */
    { const m = o.trip ? W.map(d => o.trip(d) || 0) : [], tot = m.reduce((p, q) => p + q, 0); if (tot >= 2000) add('trip', [], { trip: (tot / 1000).toFixed(1).replace(/\.0$/, '') + ' km' }, 1 + Math.min(0.8, tot / 40000), W.filter((d, i) => m[i] > 0), 'x_trip'); }

    /* the apps */
    const apps = T.cols.filter(c => c.g === 'app').map(c => { const v = wk(c).filter(num), old = was(c); return v.length < 4 ? null : { c, s: v.reduce((p, q) => p + q, 0), base: old.length >= 7 ? mean(old) * v.length : null }; }).filter(Boolean).sort((p, q) => q.s - p.s);
    if (apps.length) { const mv = apps.filter(x => x.base > 60 && Math.abs(x.s / x.base - 1) > 0.4 && Math.abs(x.s - x.base) > 60).sort((p, q) => Math.abs(q.s - q.base) - Math.abs(p.s - p.base))[0]; if (mv) add('app', [mv.s > mv.base ? 'up' : 'down'], { app: mv.c.l, app_time: hm(mv.s) }, 1.25, W, mv.c.k); else if (apps[0].s > 150) add('app', ['top'], { app: apps[0].c.l, app_time: hm(apps[0].s) }, 0.75, W, apps[0].c.k); }

    /* habits: kept, more, less, back after a while, a run (a day that was never logged ends a run) */
    const gone = i => !!(o.isLogged && !o.isLogged(T.days[i]));
    const H = T.cols.filter(c => c.g === 'habit' && c.t === 'bin').map(c => { const v = wk(c), k = v.filter(x => x === 1).length, old = was(c), r = old.length >= 10 ? mean(old) * Math.max(1, v.filter(num).length) : null, before = []; for (let i = a - 1; i >= 0 && before.length < 400; i--) if (c.v[i] != null) before.push(i); const last = before.find(i => c.v[i] === 1), first = a + v.indexOf(1); let run = 0, from = b; for (let i = b - 1; i >= 0; i--) { if (c.v[i] == null) { if (gone(i)) break; continue; } if (c.v[i] !== 1) break; run++; from = i; } return { c, k, r, gap: last == null || v.indexOf(1) < 0 ? 0 : first - last, run, from, on: W.filter((d, i) => v[i] === 1) }; });
    const daily = x => !(o.weekly && o.weekly(x.c.k)), dy = k => plural(k, 'day');
    const bk = H.filter(x => x.gap >= 14).sort((p, q) => q.gap - p.gap)[0]; if (bk) add('back', [], { back: bk.c.l, back_gap: bk.gap >= 21 ? plural(Math.round(bk.gap / 7), 'week') : dy(bk.gap) }, 1.9, bk.on, bk.c.k);
    const rn = H.filter(x => x.run >= 7 && daily(x)).sort((p, q) => q.run - p.run)[0]; if (rn) { const old = longest(rn.c, rn.from, gone), rec = rn.run >= 10 && old >= 3 && rn.run > old; add('run', [rec ? 'record' : 'now'], { run_habit: rn.c.l, run: dy(rn.run) }, rec ? 2 : 1.2, rn.on, rn.c.k); }
    const used = new Set([bk && bk.c.k, rn && rn.c.k]), rest = H.filter(x => !used.has(x.c.k));
    const up = rest.filter(x => x.r != null && x.k - x.r >= 1.8 && x.k >= 2).sort((p, q) => q.k - q.r - p.k + p.r)[0], dn = rest.filter(x => x.r != null && x.r - x.k >= 2 && x.k >= 1).sort((p, q) => p.k - p.r - q.k + q.r)[0], kp = rest.filter(x => x.k >= 5 && H.every(y => y === x || y.k < x.k))[0];   // "the most kept habit": no other one, told or not, has as many days
    if (up) add('habit', ['up'], { habit: up.c.l, habit_days: dy(up.k) }, 1.3, up.on, up.c.k); else if (kp) add('habit', ['kept'], { habit: kp.c.l, habit_days: dy(kp.k) }, 1, kp.on, kp.c.k); else if (dn) add('habit', ['down'], { habit: dn.c.l, habit_days: dy(dn.k) }, 0.7, dn.on, dn.c.k);

    /* people (only when it goes well with them), places, what they wrote about */
    const md = M ? wk(M) : [], avg = ds => { const q = ds.map(d => md[W.indexOf(d)]).filter(num); return q.length ? mean(q) : null; }, all = M ? md.filter(num) : [], onDays = c => W.filter((d, i) => c.v[a + i] === 1);
    const ppl = T.cols.filter(c => c.g === 'people').map(c => ({ c, on: onDays(c), old: was(c) })).filter(x => x.on.length && (avg(x.on) == null || !all.length || avg(x.on) >= mean(all) - 0.2)).sort((p, q) => q.on.length - p.on.length)[0]; if (ppl) add('person', [], { person: ppl.c.l, person_days: dy(ppl.on.length) }, ppl.on.length > 1 ? 1.35 : 1.05, ppl.on, ppl.c.k, ppl.on.length > 1 ? null : ONCE);
    const pla = T.cols.filter(c => c.g === 'place' && onDays(c).length).sort((p, q) => mean(was(p).concat(0)) - mean(was(q).concat(0)))[0]; if (pla) { const f = pla.v.indexOf(1); if (f >= a && a > 45) add('first', [], { first: `your first time at ${pla.l} in this diary` }, 1.8, onDays(pla), pla.k); else add('place', [], { place: pla.l }, 1.0, onDays(pla), pla.k); }
    const top = T.cols.filter(c => c.g === 'topic').map(c => ({ c, on: onDays(c), r: was(c).length > 6 ? mean(was(c)) * 7 : 0 })).filter(x => x.on.length >= 3).sort((p, q) => q.on.length - q.r - p.on.length + p.r)[0]; if (top) add('topic', [], { topic: top.c.l, topic_days: dy(top.on.length) }, 0.9, top.on, top.c.k);

    /* one line of their own, from a day that was at least as good as the week */
    if (o.line) { const c = W.map((d, i) => ({ d, i, l: hard(d) ? null : o.line(d) })).filter(x => x.l && (!num(md[x.i]) || !all.length || md[x.i] >= mean(all) - 0.3)).sort((p, q) => q.l.w - p.l.w)[0]; if (c) add('quote', [], { quote_day: DAYS[weekday(c.d)], quote: '“' + c.l.t + '”' }, 1.55, [c.d]); }
    /* a round number of days */
    if (num(o.logged)) { let c = o.logged, hit = 0, day = null; W.forEach(d => { if (o.isLogged && !o.isLogged(d)) return; c++; if ([7, 14, 30, 50, 75, 100, 150, 200, 250, 300, 365, 400, 500, 600, 700, 730, 800, 900, 1000, 1200, 1500, 2000].includes(c)) { hit = c; day = d; } }); if (hit) add('mark', [], { mark: `your ${hit}${hit % 100 > 10 && hit % 100 < 14 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[hit % 10] || 'th'} day in Daylog` }, 1.9, [day]); }
    /* what the hidden patterns said: did it hold these days? */
    const pats = (o.found || []).filter(q => ['next', 'night', 'same', 'two'].includes(q.f) && o.half && !q.x2).map(q => { const X = col(q.x.k), Y = col(q.y.k); if (!X || !Y || q.x.how) return null; const cut = q.cut, hiUp = q.mh > q.ml, mid = (q.mh + q.ml) / 2; const s = X.t === 'bin' ? true : q.hi.length <= q.lo.length; let k = 0, h = 0; const on = []; for (let i = a; i < b; i++) { const x = X.v[i - q.lag], y = Y.v[i]; if (!num(x) || !num(y)) continue; const hi = cut == null ? x > 0 : x >= cut; if (hi !== s) continue; k++; on.push(T.days[i]); if (y > mid === (s ? hiUp : !hiUp)) h++; } if (k < 3) return null; const r = h / k; return r >= 0.7 ? { q, k, h, on, way: 'held' } : r <= 0.34 ? { q, k, h, on, way: 'broke' } : null; }).filter(Boolean), held = pats.filter(x => x.way === 'held'), turn = Math.floor(Date.parse(W[0] + 'T12:00:00Z') / 6048e5), pat = held.length ? held[turn % held.length] : pats[0];   // not the same one every week
    if (pat) add('pattern', [pat.way], { pattern: o.half(pat.q), pattern_times: pat.way === 'held' ? `${pat.h} of ${pat.k} times` : pat.h ? `only ${pat.h} of ${pat.k} times` : `not once in ${pat.k} times` }, pat.way === 'held' ? 1.75 : 1.1, pat.on, pat.q.x.k);
    return L;
  }
  /* the longest run of a yes/no column before day i */
  function longest(c, to, gone) { let b = 0, r = 0; for (let i = 0; i < to; i++) { if (c.v[i] == null) { if (gone(i)) r = 0; continue; } r = c.v[i] === 1 ? r + 1 : 0; b = Math.max(b, r); } return b; }

  /* ---------- which ones to tell ---------- */
  const FAM = { mood: 'm', shape: 'm', energy: 'm', best: 'd', bestwith: 'd', low: 'd', sleep: 's', short: 's', screen: 'p', app: 'p', habit: 'h', back: 'h', run: 'h', focus: 'w', tasks: 'w', steps: 'b', gym: 'b', trip: 'b', days: 'n', words: 'n', topic: 'n', quote: 'q', person: 'l', place: 'l', first: 'l', mark: 'k', pattern: 'x', money: 'e' }, WARM = { quote: 3, mark: 2.6, pattern: 2.2, run: 2.4, back: 2.4, first: 2.3, person: 2.1, bestwith: 1.8, best: 1.4, trip: 1.2, days: 1 };
  function pick(L, n, o) {
    const rest = L.filter(f => !(o && o.skip && o.skip.includes(f.k))).slice(), out = [], fam = {}, rnd = rng(o && o.seed || 1); rest.forEach(f => { f.v = f.w * (0.9 + 0.2 * rnd()); });
    while (out.length < n && rest.length) { rest.sort((p, q) => q.v / (1 + 1.1 * (fam[FAM[q.k]] || 0)) - p.v / (1 + 1.1 * (fam[FAM[p.k]] || 0))); const f = rest.shift(); if ((fam[FAM[f.k]] || 0) >= 2 || out.length >= 3 && f.w < 0.4) continue; out.push(f); fam[FAM[f.k]] = (fam[FAM[f.k]] || 0) + 1; }
    return out;
  }

  /* ---------- the sentences ---------- */
  const key = f => [f.k].concat(f.a).join('.'), pair = (f, g) => [f, g].map(x => key(x).replace(/\.(?:little|big|clear)$/, '')).join('+'), STOP = new Set('a an and are as at be been but by for from had has have in into is it its of off on one or own over so than that the their them then there they this through to up was were while with you your yours week days day'.split(' '));
  const stems = t => (t.replace(/\{[^}]*\}/g, ' ').toLowerCase().match(/[a-z']+/g) || []).filter(w => w.length > 2 && !STOP.has(w)).map(w => w.replace(/(?:ing|ed|es|s|ly)$/, '').slice(0, 7)), wc = t => (t.match(/[A-Za-z{][^\s]*/g) || []).length;
  /* how well some sentences go together: no word twice, no two that start alike, not all of one length */
  function flow(P) {
    let s = 0; const seen = {}, st = {}; P.forEach((p, i) => { new Set(stems(p.t)).forEach(w => { if (seen[w] != null) s -= w.length > 4 ? 1.1 : 0.7; seen[w] = i; }); const h = p.t.replace(/[^A-Za-z{} ]/g, '').split(' ').slice(0, 2); if (st[h[0]]) s -= 0.6; if (st[h.join(' ')]) s -= 0.8; st[h[0]] = st[h.join(' ')] = 1; }); const len = P.map(p => wc(p.t)); for (let i = 1; i < len.length; i++) s -= Math.max(0, 4 - Math.abs(len[i] - len[i - 1])) * 0.09; const tot = len.reduce((p, q) => p + q, 0); s -= Math.max(0, tot - 74) * 0.09 + Math.max(0, 34 - tot) * 0.09; return s;
  }
  /* the film speaks of "them": the few values that are half a sentence have "you" in them */
  const they = f => { const k = ['pattern', 'mark', 'first'].find(q => f.s[q]); if (!k) return f; const v = k === 'pattern' ? f.s[k].replace(/\byours\b/g, 'theirs').replace(/\byourself\b/g, 'themselves').replace(/\byour\b/g, 'their').replace(/\byou\b/g, 'they') : f.s[k].replace(/^your\b/, k === 'mark' ? 'the' : 'a'); return Object.assign({}, f, { s: Object.assign({}, f.s, { [k]: v }) }); };
  /* → { parts: [{ t, f: [facts] }], voice } or null. The most telling fact opens, a warm one closes. */
  function compose(F, voice, bank, seed, tries) {
    if (voice === 'nature') F = F.map(they);
    const B0 = bank && bank[voice]; if (!B0 || !F.length) return null; const R = rng(hash(voice) ^ seed), take = a => a[Math.floor(R() * a.length)], B = {}, ok = (a, fs) => (a || []).filter(t => !fs.some(f => f.no && f.no.test(t.replace(/\{[^}]*\}/g, ' '))));
    F.forEach(f => { const b = B0[key(f)]; if (b) B[key(f)] = { O: ok(b.O, [f]), M: ok(b.M, [f]), E: ok(b.E, [f]) }; }); const has = (f, p) => B[key(f)] && B[key(f)][p].length;
    const can = F.filter(f => has(f, 'M') || has(f, 'O')); if (!can.length) return null; const pairs = []; can.forEach((f, i) => can.forEach((g, j) => { if (i !== j) { const x = ok((B0[pair(f, g)] || {}).P, [f, g]); if (x.length) pairs.push([f, g, x]); } })); let best = null;
    for (let i = 0; i < (tries || 260); i++) {
      const left = can.slice().sort((p, q) => q.w - p.w), P = []; const warm = left.filter(f => WARM[f.k] && has(f, 'E')).sort((p, q) => WARM[q.k] * (0.8 + 0.4 * R()) - WARM[p.k] * (0.8 + 0.4 * R()))[0], end = left.length > 2 ? warm : null, body = left.filter(f => f !== end), k = Math.floor(R() * Math.min(2.4, body.length)); let open = body[k]; if (!has(open, 'O')) open = body.find(f => has(f, 'O')) || body[0];
      const pr = pairs.filter(p => p[0] !== end && p[1] !== end), use = pr.length && R() < 0.75 ? take(pr) : null; let mid = body.filter(f => f !== open);
      if (use && use.slice(0, 2).includes(open)) { P.push({ t: take(use[2]), f: use.slice(0, 2) }); mid = mid.filter(f => !use.includes(f)); } else P.push({ t: take(B[key(open)][has(open, 'O') ? 'O' : 'M']), f: [open] });
      if (use && !use.slice(0, 2).includes(open)) { mid = mid.filter(f => !use.includes(f)); mid.splice(Math.floor(R() * (mid.length + 1)), 0, use); }
      if (R() < 0.5) mid.reverse(); mid.forEach(f => { if (Array.isArray(f)) P.push({ t: take(f[2]), f: f.slice(0, 2) }); else if (has(f, 'M')) P.push({ t: take(B[key(f)].M), f: [f] }); }); if (end) P.push({ t: take(B[key(end)].E), f: [end] });
      const s = flow(P) + 0.35 * P.reduce((q, p) => q + p.f.length, 0); if (!best || s > best.s) best = { s, P };
    }
    return { parts: best.P, voice, s: best.s };
  }
  const text = (c, sep) => c.parts.map(p => p.t).join(sep || (c.voice === 'poem' ? '\n' : ' '));
  root.Week = { facts, pick, compose, flow, text, key, pair, hash, rng, DAYS, hm, FAM };
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
