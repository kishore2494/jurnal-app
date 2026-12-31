/* Hidden patterns: looks for things in a person's own days that they did not know, and says only what holds.
   Pure maths: a table in, findings out. No page, no storage, no network. Runs in a worker (hidden-worker.js) and in the tests.

   table = { days: [every calendar day, oldest first, today NOT among them], cols: [{ k, l, g, t: 'num' | 'bin', v: [number | null per day] }] }
   k = key, l = name a person reads, g = group: mood body sleep phone app work habit money people place topic word time.

   How it stays honest (all of it measured on made-up diaries whose truth is known, tests/hidden-eval.mjs):
   - every question is asked of days with the slow drift and the day of the week taken out, so "both went up in June" is no finding;
   - "the day after" also takes out how that day already was;
   - many questions means some answers by luck: Benjamini-Hochberg over ALL questions asked, the likelier ones weighted up;
   - counted once more after doubles are merged, so that about nineteen of twenty findings shown are real (with under four months of days the bar is higher still);
   - it must show in the first half of the days AND again in the second half, and be big enough to feel;
   - nothing here is a cause, and no text says so. */
(function (root) {
  'use strict';
  const Q = 0.04, MIN = 14, SIDE = 5;
  const num = x => typeof x === 'number' && x === x && x !== Infinity && x !== -Infinity;
  const mean = a => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return a.length ? s / a.length : NaN; };
  const sdOf = a => { const m = mean(a); let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length > 1 ? Math.sqrt(s / (a.length - 1)) : 0; };
  const erfc = x => { const z = Math.abs(x), t = 1 / (1 + 0.5 * z), r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); return x >= 0 ? r : 2 - r; };
  const p2 = z => erfc(Math.abs(z) / Math.SQRT2);
  /* the middle of the bell curve backwards (Acklam), for turning ranks into spread */
  const probit = p => { const a = [-39.6968302866538, 220.946098424521, -275.928510446969, 138.357751867269, -30.6647980661472, 2.50662827745924], b = [-54.4760987982241, 161.585836858041, -155.698979859887, 66.8013118877197, -13.2806815528857], c = [-0.00778489400243029, -0.322396458041136, -2.40075827716184, -2.54973253934373, 4.37466414146497, 2.93816398269878], d = [0.00778469570904146, 0.32246712907004, 2.445134137143, 3.75440866190742]; if (p < 0.02425) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); } if (p > 0.97575) return -probit(1 - p); const q = p - 0.5, r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); };
  const rng = seed => { let z = seed >>> 0; return () => { z = z + 0x6D2B79F5 | 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const quant = (s, q) => { const i = (s.length - 1) * q, a = Math.floor(i); return s[a] + (s[Math.min(s.length - 1, a + 1)] - s[a]) * (i - a); };

  /* ---------- the columns, made comparable ---------- */
  /* ranks with ties shared, as spread; yes/no stays 0/1 */
  function spread(v, bin) {
    const n = v.length, o = new Float64Array(n).fill(NaN); if (bin) { for (let i = 0; i < n; i++) if (num(v[i])) o[i] = v[i] ? 1 : 0; return o; }
    const ix = []; for (let i = 0; i < n; i++) if (num(v[i])) ix.push(i); ix.sort((a, b) => v[a] - v[b]);
    for (let a = 0; a < ix.length;) { let b = a; while (b + 1 < ix.length && v[ix[b + 1]] === v[ix[a]]) b++; const z = probit(((a + b) / 2 + 0.5) / ix.length); for (let j = a; j <= b; j++) o[ix[j]] = z; a = b + 1; }
    return o;
  }
  /* takes the slow drift out: a weighted mean of the days around, half width H. Too few values: only the mean. */
  function flat(z, H) {
    const n = z.length, o = new Float64Array(n).fill(NaN); let s = 0, m = 0; for (let i = 0; i < n; i++) if (z[i] === z[i]) { s += z[i]; m++; } if (!m) return o; const g = s / m;
    for (let i = 0; i < n; i++) { if (z[i] !== z[i]) continue; if (m < 28 || !H) { o[i] = z[i] - g; continue; } let a = 0, w = 0; for (let j = Math.max(0, i - H); j <= Math.min(n - 1, i + H); j++) if (z[j] === z[j] && j !== i) { const u = Math.abs(i - j) / (H + 1), k = 1 - u * u; a += k * z[j]; w += k; } o[i] = z[i] - (a + 6 * g) / (w + 6); }   // the day itself is left out, and thin stretches lean on the mean of all
    return o;
  }
  function noWeekday(r, wd) {
    const s = new Float64Array(7), c = new Float64Array(7); for (let i = 0; i < r.length; i++) if (r[i] === r[i]) { s[wd[i]] += r[i]; c[wd[i]]++; }
    const o = new Float64Array(r.length); for (let i = 0; i < r.length; i++) o[i] = r[i] - s[wd[i]] / (c[wd[i]] + 4); return o;
  }
  function unit(r) { let s = 0, m = 0, q = 0; for (let i = 0; i < r.length; i++) if (r[i] === r[i]) { s += r[i]; m++; } s /= m || 1; for (let i = 0; i < r.length; i++) if (r[i] === r[i]) q += (r[i] - s) * (r[i] - s); q = Math.sqrt(q / (m || 1)) || 1; for (let i = 0; i < r.length; i++) r[i] = (r[i] - s) / q; return r; }

  /* ---------- one question: does x (some days earlier) go with y, once ctl is taken out? ---------- */
  let BX = new Float64Array(2048), BY = new Float64Array(2048), BD = new Int32Array(2048);
  function ask(x, y, lag, ctl, from, to) {
    if (y.length > BX.length) { BX = new Float64Array(y.length); BY = new Float64Array(y.length); BD = new Int32Array(y.length); }
    let n = 0; from = Math.max(from || 0, lag); to = to == null ? y.length : to; for (let i = from; i < to; i++) { const a = x[i - lag], b = y[i]; if (a === a && b === b) { BX[n] = a; BY[n] = b; BD[n++] = i; } } if (n < 8) return null;
    for (const c of ctl || []) { let sc = 0, sx = 0, sy = 0, cc = 0, cx = 0, cy = 0; const g = i => { const v = c.v[BD[i] - c.lag]; return v === v && v !== undefined ? v : 0; }; for (let i = 0; i < n; i++) { sc += g(i); sx += BX[i]; sy += BY[i]; } sc /= n; sx /= n; sy /= n; for (let i = 0; i < n; i++) { const d = g(i) - sc; cc += d * d; cx += d * (BX[i] - sx); cy += d * (BY[i] - sy); } if (cc > 1e-9) for (let i = 0; i < n; i++) { const d = g(i) - sc; BX[i] -= cx / cc * d; BY[i] -= cy / cc * d; } }
    let mx = 0, my = 0; for (let i = 0; i < n; i++) { mx += BX[i]; my += BY[i]; } mx /= n; my /= n; let xx = 0, yy = 0, xy = 0; for (let i = 0; i < n; i++) { const a = BX[i] -= mx, b = BY[i] -= my; xx += a * a; yy += b * b; xy += a * b; } if (xx < 1e-9 || yy < 1e-9) return null;
    const r = xy / Math.sqrt(xx * yy); let f = 1; for (let k = 1; k <= 5; k++) { let ax = 0, ay = 0, m = 0; for (let i = 1; i < n; i++) { let j = i - 1; while (j >= 0 && BD[i] - BD[j] < k) j--; if (j >= 0 && BD[i] - BD[j] === k) { ax += BX[i] * BX[j]; ay += BY[i] * BY[j]; m++; } } if (m > 5) f += 2 * (ax / m / (xx / n)) * (ay / m / (yy / n)) * (1 - k / n); }   // days next to each other are alike: fewer free days than it looks
    const ne = Math.max(6, n / Math.min(3, Math.max(1, f)) - (ctl ? ctl.length : 0)); const df = ne - 2, t2 = r * r * df / Math.max(1e-9, 1 - r * r), z = Math.sign(r) * (8 * df + 1) / (8 * df + 3) * Math.sqrt(df * Math.log(1 + t2 / df));   // Wallace
    return { r, z, n };
  }

  /* ---------- what may be asked ---------- */
  /* pairs everybody knows or that are the same thing twice: never asked */
  const KIN = [['steps', 'h_exerciseMin', 'h_akcal', 'h_calories', 'h_fl', 'x_trip'], ['screen', 'a_u', 'a_f', 'a_l'], ['deep', 'x_time', 'x_focus', 'x_tasks', 'e_tasksDone'], ['sleep', 'h_slDeep', 'h_slRem', 'h_slAwake', 'bed'], ['rhr', 'h_hrv', 'h_resp', 'h_skinT', 'h_bodyT'], ['mood', 'energy'], ['habits'], ['x_kcal', 'x_kdin']];
  const kin = (a, b) => { const A = a.of || a.k, B = b.of || b.k; if (A === B) return true; if (KIN.some(s => s.includes(A) && s.includes(B))) return true; const app = c => c.g === 'app' || c.g === 'phone'; if (app(a) && app(b)) return true; if (a.g === 'habit' && B === 'habits' || b.g === 'habit' && A === 'habits') return true; return false; };
  const OUT = ['mood', 'energy', 'sleep', 'deep', 'screen', 'habits', 'rhr', 'h_hrv', 'steps', 'x_bmath', 'x_brecall'], LOAD = ['sleep', 'screen', 'deep', 'steps', 'a_l', 'bed', 'x_spend', 'mood'], SWAY = ['sleep', 'a_l', 'bed', 'screen'];
  /* what most people would guess: +1 = more of it goes with a higher y. A finding the other way round is a surprise. */
  const GUESS = { sleep: { mood: 1, energy: 1, deep: 1, rhr: -1, h_hrv: 1, steps: 1, habits: 1 }, screen: { mood: -1, energy: -1, sleep: -1, deep: -1, habits: -1 }, a_l: { sleep: -1, mood: -1, energy: -1 }, a_u: { mood: -1, energy: -1, deep: -1, sleep: -1 }, steps: { mood: 1, energy: 1, sleep: 1, rhr: -1, h_hrv: 1 }, h_exerciseMin: { mood: 1, energy: 1, sleep: 1 }, deep: { mood: 1, energy: -1 }, x_spend: {}, x_kdin: { sleep: -1, energy: -1 }, x_tasks: { mood: 1 }, mood: { sleep: 1, energy: 1, habits: 1, deep: 1, screen: -1, steps: 1 }, energy: { deep: 1, steps: 1, habits: 1, mood: 1 }, habits: { mood: 1, energy: 1 } };
  const guess = (x, y) => { const k = x.of || x.k; if (x.how === 'sway') return y.k === 'rhr' ? 1 : -1; if (x.g === 'app') return (GUESS.screen[y.k] || 0); if (x.g === 'habit' || x.g === 'people') return ['mood', 'energy', 'deep', 'h_hrv'].includes(y.k) ? 1 : 0; return (GUESS[k] || {})[y.k] || 0; };

  function prepare(table) {
    const n = table.days.length, wd = table.days.map(d => (new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7), cols = [];
    const add = (c, extra) => { const v = c.v, z = spread(v, c.t === 'bin'), H = Math.max(10, Math.min(28, Math.floor(n / 5))), f = flat(z, H); let m = 0, on = 0; for (let i = 0; i < n; i++) if (z[i] === z[i]) { m++; if (v[i]) on++; } if (m < 10 || c.t === 'bin' && (on < SIDE || m - on < SIDE)) return; const all = []; for (let i = 0; i < n; i++) if (num(v[i])) all.push(v[i]); if (c.t !== 'bin' && sdOf(all) < 1e-9) return; cols.push(Object.assign({}, c, extra || {}, { v: Float64Array.from(v, x => num(x) ? x : NaN), z, dr: unit(Float64Array.from(f)), r: unit(noWeekday(f, wd)), m })); };
    table.cols.forEach(c => add(c));
    /* what the days before added up to, and how uneven they were: made from the days up to and including the day itself */
    table.cols.forEach(c => { if (c.t === 'bin') return; const roll = (len, need, fn) => { const o = new Float64Array(n).fill(NaN); for (let i = 0; i < n; i++) { const a = []; for (let j = Math.max(0, i - len + 1); j <= i; j++) if (num(c.v[j])) a.push(c.v[j]); if (a.length >= need) o[i] = fn(a); } return o; };
      if (LOAD.includes(c.k)) add({ k: c.k + '~load', l: c.l, g: c.g, t: 'num', v: roll(5, 4, mean) }, { of: c.k, how: 'load' }); if (SWAY.includes(c.k)) add({ k: c.k + '~sway', l: c.l, g: c.g, t: 'num', v: roll(7, 6, sdOf) }, { of: c.k, how: 'sway' }); });
    return { n, wd, cols, days: table.days };
  }

  /* every question, with its weight: how likely the answer is worth having */
  function questions(P) {
    const L = [], out = P.cols.filter(c => OUT.includes(c.k) && !c.how), small = P.n < 45;
    const night = c => c.g === 'sleep' && !c.how, still = c => !c.how;
    for (const y of out) for (const x of P.cols) {
      if (x === y || kin(x, y)) continue; const core = ['mood', 'energy', 'sleep'].includes(y.k) && ['sleep', 'steps', 'screen', 'a_l', 'a_u', 'deep', 'h_exerciseMin', 'habits', 'mood'].includes(x.k), w0 = (core ? 3 : y.k === 'mood' || y.k === 'energy' ? 1.6 : 0.7) * (x.g === 'word' ? 0.4 : x.g === 'app' ? 0.7 : 1);
      if (x.how) { if (small) continue; L.push({ f: x.how, x, y, lag: y.g === 'sleep' ? 1 : x.g === 'sleep' ? 0 : 1, ctl: [{ v: y.r, lag: 1 }], w: w0 * 0.8 }); continue; }
      if (y.g === 'sleep') { L.push({ f: 'next', x, y, lag: 1, ctl: [{ v: y.r, lag: 1 }], w: w0 }); if (!small && still(x)) L.push({ f: 'two', x, y, lag: 2, ctl: [{ v: y.r, lag: 1 }, { v: x.r, lag: 1 }], w: w0 * 0.3 }); continue; }   // sleep of a day is the night before it: the same day cannot come first
      if (night(x)) { L.push({ f: 'night', x, y, lag: 0, ctl: [{ v: y.r, lag: 1 }], w: w0 * 1.3 }); if (!small) L.push({ f: 'two', x, y, lag: 1, ctl: [{ v: x.r, lag: 0 }, { v: y.r, lag: 1 }], w: w0 * 0.3 }); continue; }
      if (['mood', 'energy', 'rhr', 'h_hrv'].includes(y.k) || x.g === 'habit' || x.g === 'people' || x.g === 'place' || x.g === 'topic' || x.g === 'word') L.push({ f: 'same', x, y, lag: 0, ctl: [], w: w0 });
      L.push({ f: 'next', x, y, lag: 1, ctl: [{ v: y.r, lag: 1 }], w: w0 }); if (!small) L.push({ f: 'two', x, y, lag: 2, ctl: [{ v: y.r, lag: 1 }, { v: x.r, lag: 1 }], w: w0 * 0.3 });
    }
    const hab = P.cols.filter(c => c.g === 'habit' && c.t === 'bin'); if (hab.length > 1) { const good = hab.map(h => { const o = new Float64Array(P.n).fill(NaN); for (let i = 0; i < P.n; i++) { let s = 0, m = 0; for (const g of hab) if (g !== h && g.r[i] === g.r[i]) { s += g.r[i]; m++; } if (m) o[i] = s / m; } return o; });
      hab.forEach((x, a) => hab.forEach((y, b) => { if (a === b) return; const oth = new Float64Array(P.n); for (let i = 0; i < P.n; i++) { let s = 0, m = 0; for (const g of hab) if (g !== x && g !== y && g.r[i] === g.r[i]) { s += g.r[i]; m++; } oth[i] = m ? s / m : 0; } if (a < b) L.push({ f: 'pair', x, y, lag: 0, ctl: [{ v: oth, lag: 0 }], w: 0.8 }); L.push({ f: 'chain', x, y, lag: 1, ctl: [{ v: y.r, lag: 1 }, { v: good[a], lag: 1 }], w: 0.5 }); })); }
    return L;
  }

  /* a number people can hold: 6h 45m, 8,000 steps, 23:30 */
  const STEP = { sleep: 0.25, steps: 500, screen: 0.25, deep: 0.5, a_l: 15, a_f: 15, bed: 15, a_u: 5, x_spend: 0, x_kcal: 100, x_kdin: 50, habits: 0.05 };
  function nice(c, v) { const k = c.of || c.k; if (c.how === 'sway') return v; let s = STEP[k]; if (c.g === 'app' || /Min$|x_time|h_sl/.test(k)) s = 5; if (s == null || s === 0) { const a = Math.abs(v); s = a >= 1000 ? 100 : a >= 200 ? 20 : a >= 50 ? 5 : a >= 5 ? 1 : 0.5; } return Math.round(v / s) * s; }

  /* where the days split best, on a number people can hold. → { cut, hi: [day], lo: [day], edge } */
  function split(P, q) {
    const { x, y, lag } = q, ix = []; for (let i = lag; i < P.n; i++) if (x.v[i - lag] === x.v[i - lag] && y.v[i] === y.v[i]) ix.push(i);
    if (x.t === 'bin') { const hi = ix.filter(i => x.v[i - lag] > 0), lo = ix.filter(i => !(x.v[i - lag] > 0)); return hi.length >= SIDE && lo.length >= SIDE ? { cut: null, hi, lo } : null; }
    const s = ix.map(i => x.v[i - lag]).sort((a, b) => a - b), need = Math.max(SIDE, Math.round(ix.length * 0.18)); let best = null; const seen = new Set();
    for (let k = 4; k <= 16; k++) { const c = nice(x, quant(s, k / 20)); if (seen.has(c)) continue; seen.add(c); let a = 0, b = 0, na = 0, nb = 0; for (const i of ix) if (x.v[i - lag] >= c) { a += y.r[i]; na++; } else { b += y.r[i]; nb++; } if (na < need || nb < need) continue; const t = Math.abs(a / na - b / nb) * Math.sqrt(na * nb / (na + nb)); if (!best || t > best.t) best = { t, c }; }
    if (!best) return null; const hi = ix.filter(i => x.v[i - lag] >= best.c), lo = ix.filter(i => x.v[i - lag] < best.c), lin = Math.abs(ask(x.r, y.r, lag, q.ctl).r) * Math.sqrt(ix.length); return { cut: best.c, hi, lo, edge: best.t > lin * 1.12 };
  }

  /* the yes/no sides in real units, and both halves of the time */
  function weigh(P, q, res) {
    const s = split(P, q); if (!s) return null; const y = q.y, val = a => a.map(i => y.v[i]), hi = mean(val(s.hi)), lo = mean(val(s.lo)), sd = sdOf(val(s.hi.concat(s.lo))) || 1, d = (hi - lo) / sd; if (Math.sign(d) !== Math.sign(res.r) || Math.abs(d) < (y.t === 'bin' ? 0.3 : 0.28)) return null;
    const ix = s.hi.concat(s.lo).sort((a, b) => a - b), mid = ix[Math.floor(ix.length / 2)], yr = q.f === 'week' ? y.dr : y.r, h1 = ask(q.x.r, yr, q.lag, q.ctl, 0, mid), h2 = ask(q.x.r, yr, q.lag, q.ctl, mid, P.n); if (!h1 || !h2 || Math.sign(h1.r) !== Math.sign(res.r) || Math.sign(h2.r) !== Math.sign(res.r)) return null;
    if (Math.min(Math.abs(h1.z), Math.abs(h2.z)) < 0.75) return null;
    return { cut: s.cut, hi: s.hi, lo: s.lo, edge: !!s.edge, mh: hi, ml: lo, d, z1: h1.z, z2: h2.z, n1: h1.n, n2: h2.n, mid };
  }

  /* ---------- two things that only count together ---------- */
  function together(P, tested) {
    const L = []; for (const yk of ['mood', 'energy', 'sleep']) { const y = P.cols.find(c => c.k === yk); if (!y) continue; const best = {}; tested.forEach(t => { if (t.y === y && ['next', 'night', 'same'].includes(t.f) && !t.x.how && (!best[t.x.k] || Math.abs(t.z) > Math.abs(best[t.x.k].z))) best[t.x.k] = t; });
      const top = Object.values(best).filter(t => Math.abs(t.z) > 0.8).sort((a, b) => Math.abs(b.z) - Math.abs(a.z)).slice(0, 8).map(t => { const s = split(P, t); return s && { t, on: new Set(t.r > 0 ? s.hi : s.lo), off: new Set(t.r > 0 ? s.lo : s.hi), cut: s.cut, up: t.r > 0 }; }).filter(Boolean);
      for (let a = 0; a < top.length; a++) for (let b = a + 1; b < top.length; b++) { const A = top[a], B = top[b]; if (kin(A.t.x, B.t.x)) continue; const c = [[], [], [], []]; for (let i = 2; i < P.n; i++) { if (y.r[i] !== y.r[i]) continue; const u = A.on.has(i) ? 1 : A.off.has(i) ? 0 : -1, v = B.on.has(i) ? 1 : B.off.has(i) ? 0 : -1; if (u < 0 || v < 0) continue; c[u * 2 + v].push(i); } if (c.some(g => g.length < 6)) continue;
        const m = c.map(g => mean(g.map(i => y.r[i]))), s = c.map(g => sdOf(g.map(i => y.r[i]))), dif = m[3] - m[2] - m[1] + m[0], se = Math.sqrt(c.reduce((q, g, i) => q + s[i] * s[i] / g.length, 0)), z = dif / (se || 1) * 0.94; if (z <= 0) { L.push({ f: 'both', y, z: 0, r: 0, p: 1, w: 1 }); continue; } const raw = c.map(g => mean(g.map(i => y.v[i]))); L.push({ f: 'both', x: A.t.x, x2: B.t.x, y, z, r: z, p: p2(z), w: 1, cells: c, raw, A, B, alone: Math.max(m[1], m[2]) - m[0], gain: m[3] - Math.max(m[1], m[2]) }); } }
    return L;
  }

  /* ---------- the week, the wave, the break ---------- */
  function weekdays(P) {
    const L = []; for (const y of P.cols) { if (y.how || !(OUT.includes(y.k) || y.g === 'app' || y.k === 'x_spend')) continue; for (let w = 0; w < 7; w++) { const x = new Float64Array(P.n); for (let i = 0; i < P.n; i++) x[i] = P.wd[i] === w ? 1 : 0; const a = ask(x, y.dr, 0, []); if (!a) continue; let c = 0; for (let i = 0; i < P.n; i++) if (P.wd[i] === w && y.dr[i] === y.dr[i]) c++; if (c < 4) continue; L.push({ f: 'week', x: { k: 'wd' + w, g: 'time', t: 'bin', v: x, r: x }, w1: w, y, z: a.z, r: a.r, n: a.n, p: p2(a.z), w: OUT.includes(y.k) ? 1.5 : 0.6, lag: 0, ctl: [] }); } } return L;
  }
  function gauss(R) { return Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(6.283185307 * R()); }
  /* made-up twins of a column: the same days filled, the same "today is like yesterday", nothing else */
  function twins(r, R) { let c = 0, v = 0, m = 0; for (let i = 1; i < r.length; i++) if (r[i] === r[i] && r[i - 1] === r[i - 1]) { c += r[i] * r[i - 1]; m++; } for (let i = 0, k = 0; i < r.length; i++) if (r[i] === r[i]) { v += (r[i] * r[i] - v) / ++k; } const a = Math.max(0, Math.min(0.9, m > 8 ? c / m / (v || 1) * 1.08 + 0.03 : 0.3)), e = Math.sqrt(1 - a * a); return o => { let s = gauss(R); for (let i = 0; i < r.length; i++) { s = a * s + e * gauss(R); o[i] = r[i] === r[i] ? s : NaN; } return o; }; }
  function waves(P, seed) {
    const L = []; for (const yk of ['mood', 'energy', 'sleep', 'deep']) { const y = P.cols.find(c => c.k === yk); if (!y || y.m < 60) continue; const r = unit(noWeekday(flat(y.z, 60), P.wd)), per = []; for (let T = 5; T <= Math.min(40, y.m / 4); T *= 1.022) if (Math.abs(T - 7) > 0.45 && Math.abs(T - 14) > 0.8) per.push(T); if (per.length < 6) continue;
      const ix = []; for (let i = 0; i < P.n; i++) if (r[i] === r[i]) ix.push(i); const C = per.map(T => { const c = new Float64Array(ix.length), s = new Float64Array(ix.length); let cs = 0, cc = 0; ix.forEach((d, j) => { c[j] = Math.cos(6.283185307 * d / T); s[j] = Math.sin(6.283185307 * d / T); cs += s[j] * c[j]; cc += c[j] * c[j]; }); return { c, s, cc, ss: ix.length - cc, cs }; });
      const power = v => { let b = 0, at = 0; const w = new Float64Array(C.length); for (let k = 0; k < C.length; k++) { const q = C[k]; let a = 0, e = 0; for (let j = 0; j < ix.length; j++) { const t = v[ix[j]]; a += t * q.c[j]; e += t * q.s[j]; } const D = q.cc * q.ss - q.cs * q.cs, u = (a * a * q.ss - 2 * a * e * q.cs + e * e * q.cc) / (D || 1); w[k] = u; if (u > b) { b = u; at = k; } } return { b, at, w }; };
      const me = power(r), R = rng(seed + yk.length * 7919), tw = twins(r, R), o = new Float64Array(P.n), B = 60, sum = new Float64Array(C.length), many = []; for (let b = 0; b < B; b++) { const w = power(unit(tw(o))).w; many.push(w); for (let k = 0; k < C.length; k++) sum[k] += w[k] / B; }
      let bz = 0, bk = 0; for (let k = 0; k < C.length; k++) { const q = me.w[k] / sum[k]; if (q > bz) { bz = q; bk = k; } } const nul = many.map(w => { let q = 0; for (let k = 0; k < C.length; k++) q = Math.max(q, w[k] / sum[k]); return q; }), mu = mean(nul), be = sdOf(nul) * 0.7797, p = Math.max(1e-6, 1 - Math.exp(-Math.exp(-(bz - mu + 0.5772 * be) / be)));   // Gumbel: the best of many tries
      const T = per[bk], fit = (a, b) => { let c = 0, s = 0, m = 0; for (let i = a; i < b; i++) if (r[i] === r[i]) { c += r[i] * Math.cos(6.283185307 * i / T); s += r[i] * Math.sin(6.283185307 * i / T); m++; } return { a: 2 * Math.hypot(c, s) / (m || 1), ph: Math.atan2(s, c), m }; }, h = P.n >> 1, f1 = fit(0, h), f2 = fit(h, P.n), f0 = fit(0, P.n); let dp = Math.abs(f1.ph - f2.ph); if (dp > Math.PI) dp = 2 * Math.PI - dp; const hi = [], lo = []; for (let i = 0; i < P.n; i++) if (y.v[i] === y.v[i]) { const c = Math.cos(6.283185307 * i / T - f0.ph); if (c > 0.5) hi.push(i); else if (c < -0.5) lo.push(i); }
      L.push({ f: 'wave', y, x: { k: 'wave', g: 'time', t: 'num' }, z: 0, r: 1, n: y.m, p, w: 6, period: T, amp: f0.a, phase: f0.ph, held: dp < 1.1 && f1.a > 0.22 && f2.a > 0.22 && f0.a > 0.36, hi, lo, mh: mean(hi.map(i => y.v[i])), ml: mean(lo.map(i => y.v[i])), mid: h }); }
    return L;
  }
  function breaks(P, seed) {
    const L = [], G = 18; for (const y of P.cols) { if (y.how || y.t === 'bin' || y.m < 50 || !(OUT.includes(y.k) || y.g === 'app' || y.k === 'a_l' || y.k === 'a_u' || y.k === 'bed')) continue; const r = unit(noWeekday(flat(y.z, 0), P.wd)), W = 70;
      const scan = v => { const cs = new Float64Array(P.n + 1), cn = new Float64Array(P.n + 1); for (let i = 0; i < P.n; i++) { const ok = v[i] === v[i]; cs[i + 1] = cs[i] + (ok ? v[i] : 0); cn[i + 1] = cn[i] + (ok ? 1 : 0); } let b = 0, at = -1, dif = 0; for (let i = G; i <= P.n - G; i++) { const a = Math.max(0, i - W), e = Math.min(P.n, i + W), na = cn[i] - cn[a], nb = cn[e] - cn[i]; if (na < 12 || nb < 12) continue; const d = (cs[e] - cs[i]) / nb - (cs[i] - cs[a]) / na, t = Math.abs(d) * Math.sqrt(na * nb / (na + nb)); if (t > b) { b = t; at = i; dif = d; } } return { b, at, dif }; };
      const me = scan(r); if (me.at < 0) continue; const res = Float64Array.from(r); for (let i = 0; i < P.n; i++) res[i] -= i >= me.at ? me.dif / 2 : -me.dif / 2; unit(res); const R = rng(seed + y.k.length * 104729 + y.m), tw = twins(res, R), o = new Float64Array(P.n), nul = []; for (let b = 0; b < 100; b++) nul.push(scan(tw(o)).b); const sdw = sdOf(Array.from(res).filter(num)), mu = mean(nul), be = sdOf(nul) * 0.7797, p = Math.max(1e-6, 1 - Math.exp(-Math.exp(-(me.b - mu + 0.5772 * be) / be)));
      const a = Math.max(0, me.at - W), e = Math.min(P.n, me.at + W), A = [], B = []; for (let i = a; i < e; i++) if (y.v[i] === y.v[i]) (i < me.at ? A : B).push(i); let sx = 0, sy = 0, m = 0; for (let i = a; i < e; i++) if (r[i] === r[i]) { sx += i; sy += r[i]; m++; } sx /= m; sy /= m; let xx = 0, xy = 0; for (let i = a; i < e; i++) if (r[i] === r[i]) { xx += (i - sx) * (i - sx); xy += (i - sx) * (r[i] - sy); } const b1 = xy / (xx || 1); let line = 0, step = 0; const ma = mean(A.map(i => r[i])), mb = mean(B.map(i => r[i])); for (let i = a; i < e; i++) if (r[i] === r[i]) { line += (r[i] - sy - b1 * (i - sx)) ** 2; step += (r[i] - (i < me.at ? ma : mb)) ** 2; }
      /* …and a jump must describe the days better than a smooth curve does, else it only drifted */
      const M = Array.from({ length: 4 }, () => new Float64Array(5)); for (let i = a; i < e; i++) if (r[i] === r[i]) { const t = (i - (a + e) / 2) / W, q = [1, t, t * t, t * t * t]; for (let j = 0; j < 4; j++) { for (let k = 0; k < 4; k++) M[j][k] += q[j] * q[k]; M[j][4] += q[j] * r[i]; } } for (let j = 0; j < 4; j++) { const d = M[j][j] || 1e-9; for (let k = j; k < 5; k++) M[j][k] /= d; for (let h = 0; h < 4; h++) if (h !== j) { const f = M[h][j]; for (let k = j; k < 5; k++) M[h][k] -= f * M[j][k]; } } let curve = 0; for (let i = a; i < e; i++) if (r[i] === r[i]) { const t = (i - (a + e) / 2) / W; curve += (r[i] - M[0][4] - M[1][4] * t - M[2][4] * t * t - M[3][4] * t * t * t) ** 2; }
      /* the new level must last: the days right after the break and the later ones both sit on the new side */
      const near = mean(B.filter(i => i < me.at + 14).map(i => r[i])) - ma, late = mean(B.filter(i => i >= me.at + 14).map(i => r[i])) - ma; const lasts = near * me.dif > 0 && (late !== late || late * me.dif > 0 && Math.abs(late) > 0.45 * Math.abs(me.dif));
      const side = (p, q) => { const o = []; for (let i = p; i < q; i++) if (r[i] === r[i]) o.push(r[i]); return o; }, sa = side(Math.max(0, me.at - 21), me.at), sb = side(me.at, Math.min(P.n, me.at + 21)), jump = sa.length < 8 || sb.length < 8 ? 0 : (mean(sb) - mean(sa)) / me.dif;   // most of it must have happened there, not over the months
      L.push({ f: 'shift', y, x: { k: 'shift', g: 'time', t: 'num' }, z: 0, r: Math.sign(me.dif), n: y.m, p, w: 6, at: me.at, day: P.days[me.at], hi: B, lo: A, mh: mean(B.map(i => y.v[i])), ml: mean(A.map(i => y.v[i])), held: lasts && p < 0.002 && Math.abs(me.dif) > 1.15 * sdw && step < line * 0.97 && step < curve * 1.03 && jump > 0.6, d: me.dif / (sdw || 1) }); }
    return L;
  }

  /* ---------- all of it ---------- */
  const SURE = { same: 0.85, next: 1.1, night: 1, two: 1.45, load: 1.3, sway: 1.4, both: 1.5, pair: 0.7, chain: 1.25, week: 0.85, wave: 1.8, shift: 1.35 };
  function find(table, opt) {
    opt = opt || {}; const P = prepare(table), seed = opt.seed || 20261230, q0 = opt.q || Q * Math.min(1, Math.max(0.4, P.n / 120)); if (P.n < MIN) return { n: P.n, tried: 0, found: [], forming: [], P };
    const tested = []; for (const q of questions(P)) { const a = ask(q.x.r, q.y.r, q.lag, q.ctl); if (a) tested.push(Object.assign(q, a, { p: p2(a.z) })); }
    const all = tested.concat(P.n >= 45 ? together(P, tested) : [], weekdays(P), P.n >= 90 ? waves(P, seed) : [], P.n >= 240 ? breaks(P, seed) : []); const m = all.length, sw = all.reduce((s, t) => s + t.w, 0) / (m || 1);
    all.forEach(t => { t.q = Math.min(1, t.p / (t.w / sw)); }); all.sort((a, b) => a.q - b.q); let k = 0; all.forEach((t, i) => { if (t.q <= q0 * (i + 1) / m) k = i + 1; }); const line = k ? all[k - 1].q : q0 / m;
    const ok = []; for (const t of all.slice(0, k)) { if (t.f === 'wave' || t.f === 'shift') { if (t.held) ok.push(t); continue; }
      if (t.f === 'both') { if (t.gain < 0.45 || t.gain < t.alone * 0.8) continue; const mid = P.n >> 1, part = (a, b) => { const g = t.cells.map(c => c.filter(i => i >= a && i < b).map(i => t.y.r[i])); return g.some(x => x.length < 2) ? 0 : mean(g[3]) - Math.max(mean(g[1]), mean(g[2])); }; if (part(0, mid) <= 0 || part(mid, P.n) <= 0) continue; t.hi = t.cells[3]; t.lo = t.cells[0].concat(t.cells[1], t.cells[2]); t.mh = t.raw[3]; t.ml = mean(t.lo.map(i => t.y.v[i])); if ((t.mh - t.ml) * (t.up === false ? -1 : 1) <= 0) continue; ok.push(t); continue; }
      const w = weigh(P, t, t); if (!w) continue; ok.push(Object.assign(t, w)); }
    /* the same thing seen through two windows is one finding: a second one must still stand when the first is taken out */
    ok.sort((a, b) => (b.f === 'both') - (a.f === 'both') || a.q - b.q); const keep = [];   // two that only count together go before each of them alone
     for (const t of ok) { const twin = keep.find(s => { if (s.y !== t.y || s.f === 'wave' || t.f === 'wave' || s.f === 'shift' || t.f === 'shift') return s.f === t.f && s.f === 'shift' && Math.abs(s.at - t.at) < 12 && (kin(s.y, t.y)); if (s.f === 'week' || t.f === 'week') return s.f === t.f && s.y === t.y; if (s.f === 'both' || t.f === 'both') return (s.f === 'both' && t.f === 'both') || [s.x, s.x2].includes(t.x) || [t.x, t.x2].includes(s.x); if (s.x === t.x || (s.x.of || s.x.k) === (t.x.of || t.x.k)) return true; const a = ask(t.x.r, t.y.r, t.lag, (t.ctl || []).concat([{ v: s.x.r, lag: s.lag }])); return !a || Math.abs(a.z) < 2 || Math.sign(a.z) !== Math.sign(t.z); }); if (twin) { (twin.also = twin.also || []).push(t); continue; } if (t.f === 'pair' && keep.some(s => s.f === 'chain' && s.x === t.x && s.y === t.y)) continue; keep.push(t); }
    /* one real pattern answers many questions at once, which makes the line above too kind. Counted again on what is left: at most Q of the findings shown may be luck. */
    keep.sort((a, b) => a.q - b.q); let j = 0; keep.forEach((t, i) => { if (m * t.q * 0.75 <= q0 * (i + 1)) j = i + 1; }); const later = keep.splice(j);
    keep.forEach(t => { const g = t.x && t.x.k && !['wave', 'shift', 'both', 'week', 'pair', 'chain'].includes(t.f) ? guess(t.x, t.y) : 0; t.odd = g ? g !== Math.sign(t.r) : false; const known = g && !t.odd ? 0.62 : t.odd ? 1.5 : 1.1; t.score = SURE[t.f] * known * Math.min(1.6, 0.5 + Math.abs(t.d != null ? t.d : (t.mh - t.ml) / (sdOf(Array.from(t.y.v).filter(num)) || 1))) * Math.min(1.3, 0.7 + -Math.log10(Math.max(1e-7, t.q)) / 10); });
    keep.sort((a, b) => b.score - a.score);
    /* taking shape: strong enough to watch, not enough days to say it. Only how many, about what, and roughly how many days more. */
    const have = new Set(keep.concat(later.filter(t => !['same', 'next', 'night'].includes(t.f))).map(t => t.y.k + '|' + (t.x.of || t.x.k))), need = Math.sqrt(2) * inv(q0 * Math.max(1, keep.length) / m / 0.75), forming = []; for (const t of tested) { if (t.p > 0.006 || have.has(t.y.k + '|' + (t.x.of || t.x.k)) || !['same', 'next', 'night'].includes(t.f)) continue; if (!weigh(P, t, t)) continue; have.add(t.y.k + '|' + (t.x.of || t.x.k)); const more = Math.ceil(t.n * (need / Math.abs(t.z)) ** 2 - t.n); if (more > 0 && more < 90) forming.push({ f: t.f, x: t.x, y: t.y, z: t.z, n: t.n, more }); }
    return { n: P.n, tried: m, passed: k, found: keep, forming: forming.sort((a, b) => a.more - b.more).slice(0, 3), P, line };
  }
  function inv(p) { let a = 0, b = 7; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (erfc(c) > p) a = c; else b = c; } return a; }

  /* ---------- days like today, and what tomorrow may be ---------- */
  function twinsOf(P, row, k) {
    const use = P.cols.filter(c => !c.how && num(row[c.k]) && c.m > P.n * 0.3), w = c => ['mood', 'energy', 'sleep'].includes(c.k) ? 2 : c.g === 'habit' ? 0.5 : 1; if (use.length < 3) return []; const sd = use.map(c => sdOf(Array.from(c.v).filter(num)) || 1), L = [];
    for (let i = 0; i < P.n - 1; i++) { let s = 0, m = 0, all = 0; use.forEach((c, j) => { all += w(c); const v = c.v[i]; if (v !== v) return; const d = Math.min(3, Math.abs(v - row[c.k]) / sd[j]); s += w(c) * d * d; m += w(c); }); if (m < all * 0.6) continue; L.push({ i, d: Math.sqrt(s / m) }); } return L.sort((a, b) => a.d - b.d).slice(0, k || 5);
  }
  /* ridge on yesterday, the week so far, the day of the week and what was found. It must beat "the same as usual" on days it had not seen, or it says nothing. */
  function tomorrow(P, key, found) {
    const y = P.cols.find(c => c.k === key && !c.how); if (!y || y.m < 45) return null; const F = [i => y.z[i - 1], i => { let s = 0, m = 0; for (let j = i - 7; j < i; j++) if (j >= 0 && y.z[j] === y.z[j]) { s += y.z[j]; m++; } return m > 2 ? s / m : NaN; }, i => { let s = 0, m = 0; for (let j = i - 28; j < i; j++) if (j >= 0 && y.z[j] === y.z[j]) { s += y.z[j]; m++; } return m > 5 ? s / m : NaN; }];
    for (let w = 0; w < 7; w++) F.push(i => (P.wd ? ((P.wd[0] + i) % 7) === w ? 1 : 0 : 0)); (found || []).forEach(t => { if (t.y === y && t.x && t.x.z && (t.f === 'next' || t.f === 'load' && t.lag === 1 || t.f === 'sway')) F.push(i => t.x.z[i - Math.max(1, t.lag)]); });
    const X = [], Y = [], I = []; const rowOf = i => F.map(f => { const v = f(i); return v === v && v !== undefined ? v : 0; }); for (let i = 7; i < P.n; i++) if (y.v[i] === y.v[i]) { X.push(rowOf(i)); Y.push(y.v[i]); I.push(i); } const p = F.length, fit = (a, b) => { const mu = mean(Y.slice(a, b)), A = Array.from({ length: p }, () => new Float64Array(p + 1)); for (let r = a; r < b; r++) for (let j = 0; j < p; j++) { for (let l = 0; l < p; l++) A[j][l] += X[r][j] * X[r][l]; A[j][p] += X[r][j] * (Y[r] - mu); } for (let j = 0; j < p; j++) A[j][j] += 12; for (let j = 0; j < p; j++) { let q = j; for (let r = j + 1; r < p; r++) if (Math.abs(A[r][j]) > Math.abs(A[q][j])) q = r; [A[j], A[q]] = [A[q], A[j]]; for (let r = 0; r < p; r++) if (r !== j) { const m = A[r][j] / A[j][j]; for (let l = j; l <= p; l++) A[r][l] -= m * A[j][l]; } } return { mu, b: A.map((r, j) => r[p] / r[j]) }; };
    const st = Math.max(30, Math.floor(X.length * 0.5)); if (X.length - st < 12) return null; let e = 0, e0 = 0, hit = 0, m = 0; const errs = []; let M = null; for (let r = st; r < X.length; r++) { if ((r - st) % 5 === 0) M = fit(0, r); const g = M.mu + X[r].reduce((s, v, j) => s + v * M.b[j], 0), u = mean(Y.slice(Math.max(0, r - 28), r)); e += Math.abs(g - Y[r]); e0 += Math.abs(u - Y[r]); if (Math.sign(g - u) === Math.sign(Y[r] - u) && Math.abs(g - u) > 0.15) hit++; if (Math.abs(g - u) > 0.15) m++; errs.push(Math.abs(g - Y[r])); }
    const gain = 1 - e / e0; M = fit(0, X.length); const x = rowOf(P.n), g = M.mu + x.reduce((s, v, j) => s + v * M.b[j], 0); errs.sort((a, b) => a - b); const w = quant(errs, 0.6); return { key, g, lo: g - w, hi: g + w, usual: mean(Y.slice(-28)), gain, tested: X.length - st, hit, of: m, good: gain > 0.04 && X.length - st >= 20 };
  }

  /* what the page needs, light enough to send: no working columns */
  function all(table) {
    const r = find(table), P = r.P, last = P.n - 1, thin = new Map(), c = x => { if (!x) return x; if (!thin.has(x)) thin.set(x, { k: x.k, l: x.l, g: x.g, t: x.t, of: x.of, how: x.how, v: x.v }); return thin.get(x); }, KEEP = ['f', 'lag', 'r', 'z', 'q', 'n', 'n1', 'n2', 'cut', 'hi', 'lo', 'mh', 'ml', 'd', 'odd', 'score', 'w1', 'period', 'phase', 'amp', 'at', 'day', 'raw'], row = {};
    const found = r.found.map(t => { const o = { x: c(t.x), y: c(t.y) }; if (t.x2) o.x2 = c(t.x2); KEEP.forEach(k => { if (t[k] !== undefined) o[k] = t[k]; }); if (t.A) { o.A = { cut: t.A.cut, up: t.A.up }; o.B = { cut: t.B.cut, up: t.B.up }; } return o; }); if (last >= 0) P.cols.forEach(x => { if (!x.how && x.v[last] === x.v[last]) row[x.k] = x.v[last]; });
    return { n: r.n, tried: r.tried, found, forming: r.forming.map(t => ({ f: t.f, x: c(t.x), y: c(t.y), more: t.more })), tomorrow: tomorrow(P, 'mood', r.found), twins: P.n > 40 ? twinsOf(P, row, 6).map(t => t.i).filter(i => i < last - 1) : [] };
  }

  root.Hidden = { all, find, prepare, ask, twinsOf, tomorrow, nice, split, OUT, kin, guess, _: { spread, flat, unit, rng, gauss, mean, sdOf, quant, num, p2, breaks, waves, together } };
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
