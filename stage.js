/* Stage: every logged day is one grain. The grains never go away; each finding moves the same grains
   into a new arrangement that shows the sentence on screen. Plain global window.Stage, no dependencies. */
(function (root) {
'use strict';
const DT = 1 / 120, TAU = Math.PI * 2, GOLD = '#ffb719', INK = '#f6f1e6', GREY = '#8f95a8';
const FONT = "'DM Sans', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const HALO = 'rgba(7,10,28,.82)';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = p => p <= 0 ? 0 : p >= 1 ? 1 : 1 - (1 - p) * (1 - p) * (1 - p);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ok = v => v != null && v !== '' && isFinite(v);
// same data must always move the same way, so jitter comes from a hash of the index, not Math.random
const hash = i => { let h = Math.imul((i | 0) ^ 0x2545f491, 0x9e3779b1); h ^= h >>> 15; h = Math.imul(h, 0x85ebca77); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
function rgb(c) {
  c = String(c || GREY).trim();
  if (c[0] === '#') { if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]; const n = parseInt(c.slice(1, 7), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  const m = c.match(/[\d.]+/g); return m && m.length > 2 ? [+m[0], +m[1], +m[2]] : [143, 149, 168];
}
const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return 'rgb(' + Math.round(p[0] + (q[0] - p[0]) * t) + ',' + Math.round(p[1] + (q[1] - p[1]) * t) + ',' + Math.round(p[2] + (q[2] - p[2]) * t) + ')'; };
const avg = (ids, v) => { let s = 0, k = 0; for (let j = 0; j < ids.length; j++) { const x = v[ids[j]]; if (ok(x)) { s += +x; k++; } } return k ? s / k : null; };
const dayNum = d => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(d || ''); return m ? Date.UTC(+m[1], m[2] - 1, +m[3]) / 864e5 : null; };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// A bead: flat disc, lighter upper-left rim, short soft shadow. Blur is spent here once, never per frame.
function bead(col, R, px, glow) {
  const rp = Math.max(1.5, R * px), pad = Math.ceil(rp * (glow ? 1.15 : .75)) + 2, S = Math.ceil(rp * 2) + pad * 2, m = S / 2;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  if (glow) { const h = g.createRadialGradient(m, m, rp * .7, m, m, rp * 2.1); h.addColorStop(0, 'rgba(255,183,25,.30)'); h.addColorStop(1, 'rgba(255,183,25,0)'); g.fillStyle = h; g.fillRect(0, 0, S, S); }
  g.save(); g.shadowColor = 'rgba(2,3,14,.62)'; g.shadowBlur = rp * .5; g.shadowOffsetX = rp * .12; g.shadowOffsetY = rp * .3;
  g.fillStyle = mix(col, '#000', .35); g.beginPath(); g.arc(m, m, rp * .97, 0, TAU); g.fill(); g.restore();
  g.fillStyle = mix(col, '#fff', .48); g.beginPath(); g.arc(m, m, rp, 0, TAU); g.fill();
  g.save(); g.beginPath(); g.arc(m, m, rp, 0, TAU); g.clip();
  g.fillStyle = col; g.beginPath(); g.arc(m + rp * .1, m + rp * .13, rp * .97, 0, TAU); g.fill();
  const s = g.createRadialGradient(m - rp * .35, m - rp * .4, 0, m, m, rp * 1.08);
  s.addColorStop(0, 'rgba(255,255,255,.14)'); s.addColorStop(.55, 'rgba(255,255,255,0)'); s.addColorStop(1, 'rgba(0,0,0,.24)');
  g.fillStyle = s; g.fillRect(0, 0, S, S); g.restore();
  return { c, e: m / rp };
}

function ground(g, w, h) {
  const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#0d1236'); l.addColorStop(.55, '#0b1030'); l.addColorStop(1, '#070a1c');
  g.fillStyle = l; g.fillRect(0, 0, w, h);
  const R = Math.hypot(w, h) * .62;
  const lamp = g.createRadialGradient(w * .5, h * .42, 0, w * .5, h * .42, R * .7);   // a lamp over the cloth
  lamp.addColorStop(0, 'rgba(246,241,230,.045)'); lamp.addColorStop(1, 'rgba(246,241,230,0)');
  g.fillStyle = lamp; g.fillRect(0, 0, w, h);
  const v = g.createRadialGradient(w * .5, h * .46, R * .45, w * .5, h * .46, R);
  v.addColorStop(0, 'rgba(3,4,14,0)'); v.addColorStop(1, 'rgba(3,4,14,.42)');
  g.fillStyle = v; g.fillRect(0, 0, w, h);
}

function wrap(g, s, mw) {
  const words = String(s).split(' '), out = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (cur && g.measureText(t).width > mw) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur);
  return out;
}

// Grow x from the centre line for points sorted by y, no circle closer than sp. Gives up early when too wide.
function bee(yv, m, hw, sp, out, lo, hi) {
  let worst = 0;
  for (let a = 0; a < m; a++) {
    const y = yv[a]; let k = 0;
    for (let b = a - 1; b >= 0; b--) {
      const dy = Math.abs(y - yv[b]); if (dy >= sp) break;   // yv is monotonic, either direction
      const w = Math.sqrt(sp * sp - dy * dy); lo[k] = out[b] - w; hi[k] = out[b] + w; k++;
    }
    let best = 0, bd = Infinity;
    for (let c = -1; c < k * 2; c++) {
      const x = c < 0 ? 0 : (c & 1 ? hi[c >> 1] : lo[c >> 1]), ax = Math.abs(x);
      if (ax >= bd) continue;
      let free = true;
      for (let j = 0; j < k; j++) if (x > lo[j] + 1e-6 && x < hi[j] - 1e-6) { free = false; break; }
      if (free) { best = x; bd = ax; }
    }
    out[a] = best; if (bd > worst) { worst = bd; if (worst > hw) return false; }
  }
  return true;
}

// Push overlapping circles apart while softly holding each near where its value says. Run once per to().
function relax(px, py, ax, ay, m, sep, x0, x1, y0, y1, kx, ky, it) {
  const cs = Math.max(sep, 1), gw = Math.ceil((x1 - x0) / cs) + 2, gh = Math.ceil((y1 - y0) / cs) + 2;
  const head = new Int32Array(gw * gh), nxt = new Int32Array(m), s2 = sep * sep;
  for (let k = 0; k < it; k++) {
    const hold = k < it - 10;
    head.fill(-1);
    for (let a = 0; a < m; a++) { const c = clamp(((py[a] - y0) / cs) | 0, 0, gh - 1) * gw + clamp(((px[a] - x0) / cs) | 0, 0, gw - 1); nxt[a] = head[c]; head[c] = a; }
    for (let a = 0; a < m; a++) {
      const gx = clamp(((px[a] - x0) / cs) | 0, 0, gw - 1), gy = clamp(((py[a] - y0) / cs) | 0, 0, gh - 1);
      for (let oy = -1; oy <= 1; oy++) { const yy = gy + oy; if (yy < 0 || yy >= gh) continue;
        for (let ox = -1; ox <= 1; ox++) { const xx = gx + ox; if (xx < 0 || xx >= gw) continue;
          for (let b = head[yy * gw + xx]; b >= 0; b = nxt[b]) {
            if (b <= a) continue;
            let dx = px[b] - px[a], dy = py[b] - py[a], d2 = dx * dx + dy * dy;
            if (d2 >= s2) continue;
            if (d2 < 1e-6) { const t = hash(a * 31 + b) * TAU; dx = Math.cos(t) * .01; dy = Math.sin(t) * .01; d2 = 1e-4; }
            const d = Math.sqrt(d2), p = (sep - d) / d * .5;
            px[a] -= dx * p; py[a] -= dy * p; px[b] += dx * p; py[b] += dy * p;
          } } }
    }
    for (let a = 0; a < m; a++) {
      if (hold) { px[a] += (ax[a] - px[a]) * kx; py[a] += (ay[a] - py[a]) * ky; }
      px[a] = clamp(px[a], x0, x1); py[a] = clamp(py[a], y0, y1);
    }
  }
}

// smallest distance between any two points (grid of cell c); used to check that beads do not pile up
function closest(px, py, m, c) {
  const cells = new Map(); let best = Infinity;
  for (let a = 0; a < m; a++) {
    const gx = Math.floor(px[a] / c), gy = Math.floor(py[a] / c);
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) { const l = cells.get((gx + ox) * 73856 + (gy + oy)); if (l) for (const b of l) { const d = Math.hypot(px[a] - px[b], py[a] - py[b]); if (d < best) best = d; } }
    const k = gx * 73856 + gy; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(a);
  }
  return best;
}

function make(cv, opt) {
  opt = opt || {};
  const calm = !!opt.calm, ctx = cv.getContext('2d');
  let Wc = 1, Hc = 1, dpr = 1, bgc = null;
  let n = 0, items = [], colIx = [], palette = [], spr = [], gspr = null, sprR = 0, sprPx = 0;
  let X, Y, VX, VY, TX, TY, BX, BY, K, DM, DL, SZ, CS, AL, CA, LT, CL, PU, CI, A1, A2;
  let U = 1, mode = '', mo = {}, T = 0, T0 = 0, marks = [], mEnd = 0, fsign = 1, busy = false, base = 4, floorY = 0;
  let bare = false, raf = 0, last = 0, acc = 0, keep = 0, pend = null;
  let foc = -1, fd = 1, fdT = 1, fz = 1, fzT = 1, tiltX = 0, tiltY = 0;
  const area = { top: 0, right: 0, bottom: 0, left: 0 };
  let sweep = null, spiral = null, swirl = null, cues = null, cueAt = 0;

  function alloc(m) {
    const F = () => new Float32Array(m);
    X = F(); Y = F(); VX = F(); VY = F(); TX = F(); TY = F(); BX = F(); BY = F(); K = F(); DM = F(); DL = F();
    SZ = F(); CS = F(); AL = F(); CA = F(); LT = F(); CL = F(); PU = F(); A1 = F(); A2 = F(); CI = new Uint16Array(m);
  }

  function measure() {
    const b = cv.getBoundingClientRect();
    Wc = Math.max(1, b.width || cv.clientWidth || 360); Hc = Math.max(1, b.height || cv.clientHeight || 640);
    dpr = Math.min(2, root.devicePixelRatio || 1);
    cv.width = Math.round(Wc * dpr); cv.height = Math.round(Hc * dpr);
    bgc = document.createElement('canvas'); bgc.width = cv.width; bgc.height = cv.height; ground(bgc.getContext('2d'), cv.width, cv.height);
  }

  function sprites(force) {
    let mx = 1; for (let i = 0; i < n; i++) { if (SZ[i] > mx) mx = SZ[i]; if (CS[i] > mx) mx = CS[i]; }
    mx = Math.min(mx * 1.25, 26);
    if (!force && sprPx === dpr && mx <= sprR && mx > sprR * .45) return;
    sprR = mx; sprPx = dpr;
    spr = palette.map(c => bead(c, mx, dpr, false)); gspr = bead(GOLD, mx, dpr, true);
  }

  function box() {
    const pad = Wc < 520 ? 16 : 32, T = area.top + pad * .75, B = Hc - area.bottom - pad * .75;
    let L = area.left + pad, R = Wc - area.right - pad;
    const mw = mode === 'years' || mode === 'river' ? 1180 : 980;   // on a wide screen the picture stays a picture, not a dashboard
    if (R - L > mw) { const c = (L + R) / 2; L = c - mw / 2; R = c + mw / 2; }
    const W = Math.max(40, R - L), H = Math.max(40, B - T);
    U = clamp(Math.min(W, H) / 380, 1, 1.7);
    return { L, R, T, B, W, H, cx: (L + R) / 2, cy: (T + B) / 2 };
  }

  // ---------- marks: lines and words that belong to an arrangement ----------
  const txt = (s, x, y, o) => { o = o || {}; const f = o.f || 14; marks.push({ k: 't', s: String(s), x, y, al: o.al || 'center', c: o.c || INK, a: o.a == null ? 1 : o.a, f, font: (o.wt || 500) + ' ' + f + 'px ' + FONT, t0: o.t0 || 0, d: o.d || .35, dir: o.dir || 1, mw: o.mw || 0, lines: null, px: x, py: y }); };
  const ln = (x1, y1, x2, y2, o) => { o = o || {}; marks.push({ k: 'l', x1, y1, x2, y2, c: o.c || INK, w: o.w || 2, a: o.a == null ? 1 : o.a, t0: o.t0 || 0, d: o.d || .4 }); };

  function placeLabels() {
    const placed = [];
    for (let q = 0; q < marks.length; q++) {
      const m = marks[q]; if (m.k !== 't') continue;
      ctx.font = m.font;
      m.lines = m.mw && ctx.measureText(m.s).width > m.mw ? wrap(ctx, m.s, m.mw) : [m.s];
      let w = 0; for (const l of m.lines) w = Math.max(w, ctx.measureText(l).width);
      const lh = m.f * 1.2, h = (m.lines.length - 1) * lh + m.f * 1.05;
      let x0 = m.al === 'center' ? m.x - w / 2 : m.al === 'right' ? m.x - w : m.x;
      x0 = clamp(x0, 6, Math.max(6, Wc - 6 - w));
      let top = m.y - m.f * .8;
      for (let k = 0; k < 10; k++) {
        let hit = null;
        for (const p of placed) if (x0 < p.x1 + 4 && x0 + w > p.x0 - 4 && top < p.y1 + 2 && top + h > p.y0 - 2) { hit = p; break; }
        if (!hit) break;
        top = m.dir > 0 ? hit.y1 + 3 : hit.y0 - 3 - h;
      }
      top = clamp(top, 3, Math.max(3, Hc - 3 - h));
      m.px = m.al === 'center' ? x0 + w / 2 : m.al === 'right' ? x0 + w : x0; m.py = top + m.f * .8; m.lh = lh; m.box = [x0, top, x0 + w, top + h];
      placed.push({ x0, y0: top, x1: x0 + w, y1: top + h });
    }
  }

  function put(i, x, y, s, a, l) { BX[i] = TX[i] = x; BY[i] = TY[i] = y; SZ[i] = s; AL[i] = a; LT[i] = l; }
  // delay follows an order that means something; the hash only breaks ties so it never looks mechanical
  function order(ids, span, from, kk) {
    const m = ids.length;
    for (let j = 0; j < m; j++) { const i = ids[j]; DL[i] = (from || 0) + span * (m > 1 ? j / (m - 1) : 0) + hash(i * 7 + 3) * .05;
      const k = (kk || 110) * (.85 + .3 * hash(i * 13 + 1)); K[i] = k; DM[i] = 2 * .82 * Math.sqrt(k); }
  }
  const all = () => { const a = new Array(n); for (let i = 0; i < n; i++) a[i] = i; return a; };
  const offs = () => { const o = new Float32Array(n); const d0 = n ? dayNum(items[0].d) : null; let prev = -1;
    for (let i = 0; i < n; i++) { const d = d0 == null ? null : dayNum(items[i].d); o[i] = d == null ? prev + 1 : Math.max(prev + 1, d - d0); prev = o[i]; } return o; };

  // days that are not part of a finding settle as a dim bed along the bottom
  function rest(ids, b) {
    if (!ids.length) return b.B;
    ids.sort((p, q) => p - q);
    const rr = ids.length > 700 ? 1.35 : ids.length > 250 ? 1.7 : 2.3, sp = rr * 2.35, per = Math.max(1, Math.floor((b.W - sp) / sp)), rows = Math.ceil(ids.length / per);
    for (let j = 0; j < ids.length; j++) {
      const row = (j / per) | 0, col = j % per, cnt = Math.min(per, ids.length - row * per);
      put(ids[j], b.cx + (col - (cnt - 1) / 2) * sp + (row & 1 ? sp * .25 : -sp * .25), b.B - rr - row * sp * .87, rr, .24, 0);
    }
    return b.B - rr * 2 - (rows - 1) * sp * .87 - 12;
  }

  // Columns of beads where height = value. Beeswarm first; when values repeat too much to fit, a held relax.
  function columns(groups, cxs, hw, yTop, yBot, lo, hi) {
    const big = Math.max(1, ...groups.map(g => g.ids.length)), Hp = yBot - yTop;
    let rr = clamp(Math.sqrt(hw * 2 * Hp * .42 / (big * Math.PI)), 1.4, 7.5 * U);
    const yOf = (v, r) => yBot - r - (clamp(v, lo, hi) - lo) / (hi - lo || 1) * (Hp - 2 * r);
    const lo2 = new Float64Array(big), hi2 = new Float64Array(big), out = new Float64Array(big), yv = new Float64Array(big);
    const sorted = groups.map(g => g.ids.slice().sort((p, q) => g.v[p] - g.v[q] || p - q));
    const lv = [...new Set([].concat(...groups.map(g => g.ids.map(i => +g.v[i]))))].sort((p, q) => p - q);
    const total = groups.reduce((t, g) => t + g.ids.length, 0);
    if (lv.length > 1 && lv.length <= 24 && total >= lv.length * 2) {   // few distinct values (a 1-10 mood): beads stack in neat bars around their value, no overlap
      let md = Infinity; for (let j = 1; j < lv.length; j++) md = Math.min(md, lv[j] - lv[j - 1]);
      const counts = groups.map(g => { const c = new Map(); g.ids.forEach(i => c.set(+g.v[i], (c.get(+g.v[i]) || 0) + 1)); return Math.max(0, ...c.values()); });
      const need = Math.max(...counts);
      for (let r = 7.5 * U; r >= 1.2; r *= .94) {
        const gap = md / (hi - lo || 1) * (Hp - 2 * r), rowH = r * 1.8, maxRows = Math.max(1, Math.floor((gap * .9 - 2 * r) / rowH) + 1), per = Math.max(1, Math.floor((2 * hw) / (r * 2.15)));
        if (need > maxRows * per || gap < r * 2.1) continue;
        groups.forEach((g, gi) => {
          const by = new Map(); sorted[gi].forEach(i => { const v = +g.v[i]; if (!by.has(v)) by.set(v, []); by.get(v).push(i); });
          by.forEach((ids, v) => {
            ids.sort((p, q) => p - q);
            const rows = Math.ceil(ids.length / per), pr = Math.ceil(ids.length / rows), y0 = yOf(v, r);
            ids.forEach((i, j) => { const k = (j / pr) | 0, cnt = Math.min(pr, ids.length - k * pr), off = k === 0 ? 0 : (k & 1 ? -(k + 1) / 2 : k / 2);
              put(i, cxs[gi] + (j - k * pr - (cnt - 1) / 2) * r * 2.15 + (k & 1 ? r * .5 : 0), y0 + off * rowH, r, 1, 0); });
          });
        });
        return { rr: r, yOf: v => yOf(v, r) };
      }
    }
    for (let tries = 0; tries < 16 && rr >= 1.4; tries++) {
      for (const f of [2, 1.7, 1.38]) {
        const res = [];
        for (let gi = 0; gi < groups.length; gi++) {
          const ids = sorted[gi], m = ids.length; for (let j = 0; j < m; j++) yv[j] = yOf(+groups[gi].v[ids[j]], rr);
          if (!bee(yv, m, hw - rr, f * rr, out, lo2, hi2)) break;
          res.push(ids.map((i, j) => [i, cxs[gi] + out[j], yv[j]]));
        }
        if (res.length === groups.length) { res.forEach(g => g.forEach(p => put(p[0], p[1], p[2], rr, 1, 0))); return { rr, yOf: v => yOf(v, rr) }; }
      }
      rr *= .86;
    }
    rr = clamp(Math.sqrt(hw * 2 * Hp * .5 / (big * Math.PI)), 1.2, 6);
    groups.forEach((g, gi) => {
      const ids = g.ids, m = ids.length, px = new Float32Array(m), py = new Float32Array(m), ax = new Float32Array(m), ay = new Float32Array(m);
      for (let j = 0; j < m; j++) { ax[j] = cxs[gi]; ay[j] = yOf(+g.v[ids[j]], rr); px[j] = cxs[gi] + (hash(ids[j]) - .5) * hw; py[j] = ay[j]; }
      relax(px, py, ax, ay, m, rr * 1.9, cxs[gi] - hw + rr, cxs[gi] + hw - rr, yTop + rr, yBot - rr, .02, .12, 70);
      for (let j = 0; j < m; j++) put(ids[j], px[j], py[j], rr, 1, 0);
    });
    return { rr, yOf: v => yOf(v, rr) };
  }

  function range(ids, v, lo, hi) {
    let a = Infinity, b = -Infinity; for (const i of ids) { const x = +v[i]; if (x < a) a = x; if (x > b) b = x; }
    if (!isFinite(a)) { a = 0; b = 1; }
    if (lo == null) lo = a; if (hi == null) hi = b; if (hi <= lo) { lo -= .5; hi += .5; }
    return [lo, hi];
  }

  // ---------- arrangements ----------
  const LAY = {
    heap(b) {
      const bw0 = Math.min(b.W, b.H * 2.4) * .94, hm0 = Math.min(b.H * .72, bw0 * .6);
      let bw = bw0, hm = hm0, s = Math.sqrt(bw * hm * (2 / 3) * .9 / (n * .866));
      const smax = 2 * 8.5 * 1.1 * U;
      if (s > smax) { const f = Math.sqrt(n * smax * smax * .866 / .9 / (bw * hm * 2 / 3)); bw *= f; hm *= f; s = smax; }
      let cells;
      for (let g = 0; g < 60; g++) {
        cells = [];
        for (let j = 0; ; j++) {
          const y = b.B - s / 2 - j * s * .866, h = (b.B - y) / hm; if (h > 1) break;
          const hw = bw / 2 * Math.sqrt(1 - h) - s / 2, row = [];
          for (let k = -Math.ceil(hw / s) - 1; k <= Math.ceil(hw / s) + 1; k++) { const x = k * s + (j & 1) * s / 2; if (Math.abs(x) <= hw) row.push(x); }
          row.sort((p, q) => Math.abs(p) - Math.abs(q) || p - q);
          for (const x of row) cells.push([x, y]);
        }
        if (cells.length >= n) break;
        s *= .97;
      }
      const rr = s / 2 / 1.1; base = rr; floorY = b.B;
      cells.length = n; const ty = cells[n - 1][1], top = cells.filter(c => c[1] === ty).reverse(); cells.splice(n - top.length, top.length, ...top);   // newest day lands in the middle of the top
      for (let i = 0; i < n; i++) { const c = cells[i]; put(i, b.cx + c[0] + (hash(i) - .5) * s * .12, c[1] + (hash(i + 9) - .5) * s * .08, rr * (.92 + .16 * hash(i + 5)), 1, 0); }
      order(all(), .6);   // oldest first: the heap is laid down in time, latest days on top
      LT[n - 1] = .9; txt(mo.today || 'today', BX[n - 1], BY[n - 1] - rr * 2 - 10, { c: GOLD, f: 13, wt: 600, t0: .9, dir: -1 });
      let py = null;   // the heap is laid down in time, so its layers are years: name them like strata
      for (let i = 0; i < n; i++) {
        const d = dayNum(items[i].d); if (d == null) continue;
        const y = new Date(d * 864e5).getUTCFullYear();
        if (py != null && y !== py) { const cy = cells[i][1]; let mx = 0; for (const c of cells) if (c[1] === cy && c[0] < mx) mx = c[0]; txt(String(y), b.cx + mx - s * .9, cy + 4, { al: 'right', f: 13, a: .55, t0: .3 + DL[i] }); }
        py = y;
      }
      lean();
    },
    swirl(b) {
      const rr = clamp(Math.sqrt(b.W * b.H * .1 / (n * Math.PI)), 1.3, 5.5 * U);
      swirl = { cx: b.cx, cy: b.cy, R: Math.min(b.W, b.H) * .34, w: b.W, h: b.H };
      for (let i = 0; i < n; i++) { const p = Math.sqrt((i + .5) / n), f = i * 2.39996; A1[i] = p * Math.cos(f); A2[i] = p * Math.sin(f); put(i, b.cx, b.cy, rr, 1, 0); }
      order(all(), 0, 0, 16);
      swirlAt(T);
    },
    split(b, o) {
      const val = o.val || [], tag = new Uint8Array(n), A = [], B = [], Rs = [];
      for (const i of o.a || []) if (i >= 0 && i < n) tag[i] = 1;
      for (const i of o.b || []) if (i >= 0 && i < n && !tag[i]) tag[i] = 2;
      for (let i = 0; i < n; i++) (tag[i] && ok(val[i]) ? (tag[i] === 1 ? A : B) : Rs).push(i);
      const bot = rest(Rs, b), [lo, hi] = range(A.concat(B), val, o.lo, o.hi);
      const gap = Math.max(16, b.W * .07), mg = b.W < 500 ? 30 : 44, cw = (b.W - gap - mg * 2) / 2, cxA = b.L + mg + cw / 2, cxB = b.R - mg - cw / 2;
      const yTop = b.T + 26, yBot = bot - 58;
      const c = columns([{ ids: A, v: val }, { ids: B, v: val }], [cxA, cxB], cw / 2, yTop, yBot, lo, hi);
      order(all(), .55);
      const fmt = o.fmt || (v => v.toFixed(1)), mA = avg(A, val), mB = avg(B, val);
      ln(cxA - cw / 2, yBot + 2, cxA + cw / 2, yBot + 2, { a: .14, w: 1, t0: .3 }); ln(cxB - cw / 2, yBot + 2, cxB + cw / 2, yBot + 2, { a: .14, w: 1, t0: .3 });
      if (mA != null) { const y = c.yOf(mA); ln(b.L, y, cxA + cw / 2 + 2, y, { c: GOLD, w: 2.2, t0: 1.0, d: .45 }); txt(fmt(mA), b.L, y - 8, { al: 'left', c: GOLD, f: 15, wt: 700, t0: 1.3, dir: -1 }); }
      if (mB != null) { const y = c.yOf(mB); ln(b.R, y, cxB - cw / 2 - 2, y, { c: INK, w: 2.2, t0: 1.05, d: .45 }); txt(fmt(mB), b.R, y - 8, { al: 'right', c: INK, f: 15, wt: 700, t0: 1.35, dir: -1 }); }
      txt(o.la || '', cxA, yBot + 22, { mw: cw - 6, c: GOLD, t0: .5 }); txt(A.length + (A.length === 1 ? ' day' : ' days'), cxA, yBot + 40, { f: 13, a: .6, t0: .6 });
      txt(o.lb || '', cxB, yBot + 22, { mw: cw - 6, t0: .5 }); txt(B.length + (B.length === 1 ? ' day' : ' days'), cxB, yBot + 40, { f: 13, a: .6, t0: .6 });
    },
    slope(b, o) {
      const xv = o.x || [], yv = o.y || [], P = [], Rs = [];
      for (let i = 0; i < n; i++) (ok(xv[i]) && ok(yv[i]) ? P : Rs).push(i);
      const bot = rest(Rs, b), L = b.L + 4, R = b.R - 4, top = b.T + 34, bottom = bot - 40, m = P.length;
      let [x0, x1] = range(P, xv), [y0, y1] = range(P, yv, o.lo, o.hi);
      const cut = ok(o.cut) ? +o.cut : (x0 + x1) / 2; x0 = Math.min(x0, cut); x1 = Math.max(x1, cut);
      let rr = clamp(Math.sqrt((R - L) * (bottom - top) * .3 / (Math.max(1, m) * Math.PI)), 1.4, 6.5 * U);
      const mx = v => L + rr + (v - x0) / (x1 - x0) * (R - L - 2 * rr), my = v => bottom - rr - (v - y0) / (y1 - y0) * (bottom - top - 2 * rr);
      const px = new Float32Array(m), py = new Float32Array(m), ax = new Float32Array(m), ay = new Float32Array(m);
      for (let tries = 0; tries < 6; tries++) {
        for (let j = 0; j < m; j++) { const i = P[j]; ax[j] = mx(+xv[i]); ay[j] = my(+yv[i]); px[j] = ax[j] + (hash(i) - .5) * rr; py[j] = ay[j] + (hash(i + 1) - .5) * rr; }
        relax(px, py, ax, ay, m, rr * 1.75, L + rr, R - rr, top + rr, bottom - rr, .05, .05, 60);
        if (closest(px, py, m, rr * 4) >= rr * 1.34 || rr < 1.3) break;
        rr *= .85;
      }
      for (let j = 0; j < m; j++) put(P[j], px[j], py[j], rr, 1, 0);
      order(P.slice().sort((p, q) => xv[p] - xv[q] || p - q), .45); order(Rs, .3, .1);
      const fx = o.fx || (v => (+v).toFixed(1)), fy = o.fy || o.fmt || (v => (+v).toFixed(1)), cx = mx(cut);
      const lft = P.filter(i => +xv[i] < cut), rgt = P.filter(i => +xv[i] >= cut), mL = avg(lft, yv), mR = avg(rgt, yv);
      ln(L, bottom + 3, R, bottom + 3, { a: .16, w: 1, t0: .2 });
      txt(fx(x0), L, bottom + 18, { al: 'left', f: 13, a: .6, t0: .4 }); txt(fx(x1), R, bottom + 18, { al: 'right', f: 13, a: .6, t0: .4 });
      if (o.xlab) txt(o.xlab, (L + R) / 2, bottom + 33, { f: 13, a: .75, t0: .4, mw: R - L - 90 });
      if (o.ylab) txt(o.ylab, L, top - 18, { al: 'left', f: 13, a: .75, t0: .4, mw: (R - L) * .6 });
      const v0 = Math.max(120, (cx - L) / .42), t0 = .72, tEnd = t0 + (cx - L) / v0 + .2;
      sweep = { x: L, v: v0, x0: L, x1: cx, y0: top - 4, y1: bottom + 3, t0, ph: 0, P };
      txt(fx(cut), cx, top - 18, { c: GOLD, f: 14, wt: 700, t0: tEnd - .1, dir: -1 });
      if (mL != null) { const y = my(mL); ln(L, y, cx - 4, y, { t0: tEnd, d: .3 }); txt(fy(mL), L, y - 8, { al: 'left', f: 15, wt: 700, t0: tEnd + .15, dir: -1 }); }
      if (mR != null) { const y = my(mR); ln(R, y, cx + 4, y, { t0: tEnd + .05, d: .3 }); txt(fy(mR), R, y - 8, { al: 'right', f: 15, wt: 700, t0: tEnd + .2, dir: -1 }); }
      marks.push({ k: 'sweep', t0: 0, d: tEnd + .1 });
    },
    spiral(b, o) {
      const P = +o.period || 7, from = ok(o.from) ? +o.from : Math.max(2, P * .4), val = o.val || items.map(d => d.v);
      const off = offs(), om = Math.max(1, off[n - 1]), cy = b.cy - 14, Rm = Math.max(30, Math.min(b.W, b.H - 40) / 2 - 4), r0 = Rm * .1;
      const V = []; for (let i = 0; i < n; i++) if (ok(val[i])) V.push(i);
      V.sort((p, q) => val[p] - val[q]); const q = new Float32Array(n).fill(-1); V.forEach((i, j) => { q[i] = V.length > 1 ? j / (V.length - 1) : .5; });
      const rr = clamp((Rm - r0) * P / n * .5, 1.3, 5.5 * U);
      for (let i = 0; i < n; i++) {
        A1[i] = r0 + (Rm - r0) * off[i] / om; A2[i] = off[i];
        const v = q[i]; v < 0 ? put(i, b.cx, cy, rr * .5, .2, 0) : put(i, b.cx, cy, rr * (.55 + .95 * v), .3 + .7 * v, smooth(.62, .93, v));
      }
      spiral = { P, from, cur: from, ts: .6, te: calm ? .6 : 3.3, cx: b.cx, cy, tw: .85, Rm, done: false };
      spiralAt(from);
      order(all(), .5, 0, 150);
      marks.push({ k: 'live', x: b.cx, y: Math.min(b.B - 6, cy + Rm + 30), t0: .2, d: .4 });
    },
    river(b, o) {
      const val = o.val || items.map(d => d.v), at = clamp(o.at | 0, 1, n - 1), off = offs(), om = Math.max(1, off[n - 1]);
      const gap = 18, L = b.L + 2, R = b.R - 2, top = b.T + 40, bottom = b.B - 26, V = [];
      for (let i = 0; i < n; i++) if (ok(val[i])) V.push(i);
      const [lo, hi] = range(V, val, o.lo, o.hi), m = V.length;
      const rr = clamp(Math.sqrt((R - L) * (bottom - top) * .16 / (n * Math.PI)), 1.3, 4.6 * U);
      const xo = i => L + rr + off[i] / om * (R - L - gap - 2 * rr) + (i >= at ? gap : 0), yo = v => bottom - rr - (v - lo) / (hi - lo) * (bottom - top - 2 * rr);
      const px = new Float32Array(m), py = new Float32Array(m), ax = new Float32Array(m), ay = new Float32Array(m);
      const lv = [...new Set(V.map(i => +val[i]))].sort((p, q) => p - q); let md = hi - lo; for (let j = 1; j < lv.length; j++) md = Math.min(md, lv[j] - lv[j - 1]);
      const jit = lv.length <= 24 && m >= lv.length * 2 ? md / (hi - lo) * (bottom - top - 2 * rr) * .8 : rr;
      const lvl = new Float32Array(m);
      for (let j = 0; j < m; j++) { let s2 = 0, c2 = 0; for (let q = Math.max(0, j - 7); q <= Math.min(m - 1, j + 7); q++) if ((V[q] >= at) === (V[j] >= at)) { s2 += +val[V[q]]; c2++; } lvl[j] = s2 / c2; }
      for (let j = 0; j < m; j++) { const i = V[j]; ax[j] = px[j] = xo(i); ay[j] = yo(lvl[j] + (+val[i] - lvl[j]) * .6) + (hash(i) - .5) * jit * .6; py[j] = ay[j]; }
      relax(px, py, ax, ay, m, rr * 1.8, L, R, top, bottom, .35, .08, 50);
      for (let j = 0; j < m; j++) put(V[j], px[j], py[j], rr, 1, 0);
      for (let i = 0; i < n; i++) if (!ok(val[i])) put(i, xo(i), bottom + 10, rr * .7, .25, 0);
      const ord = all(); order(ord, .6);
      const xb = (xo(at - 1) + xo(at)) / 2, fmt = o.fmt || (v => (+v).toFixed(1));
      ln(xb, top - 6, xb, bottom + 4, { c: GOLD, w: 1.6, t0: .95, d: .35 });
      marks.push({ k: 'dot', x: xb, y: top - 6, r: 3.2, c: GOLD, t0: 1.1, d: .25 });
      const dd = items[at] && items[at].d, dn = dayNum(dd);
      if (dn != null) { const dt = new Date(dn * 864e5); txt('since ' + dt.getUTCDate() + ' ' + MON[dt.getUTCMonth()], xb, top - 18, { c: GOLD, f: 13, wt: 600, t0: 1.15, dir: -1 }); }
      if (ok(o.before)) { const y = yo(+o.before); ln(L, y, xb - 6, y, { t0: 1.2, d: .4 }); txt(fmt(+o.before), L, y - 9, { al: 'left', f: 15, wt: 700, t0: 1.45, dir: -1 }); }
      if (ok(o.after)) { const y = yo(+o.after); ln(xb + 6, y, R, y, { c: GOLD, t0: 1.35, d: .4 }); txt(fmt(+o.after), R, y - 9, { al: 'right', c: GOLD, f: 15, wt: 700, t0: 1.6, dir: -1 }); }
      if (o.la) txt(o.la, L, bottom + 22, { al: 'left', f: 13, a: .6, t0: .5 });
      if (o.lb) txt(o.lb, R, bottom + 22, { al: 'right', f: 13, a: .6, t0: .5 });
    },
    lead(b, o) {
      const val = o.val || items.map(d => d.v), back = clamp(o.back == null ? 3 : o.back | 0, 1, 6), C = back + 1;
      const ev = (o.events || []).filter(i => i >= 0 && i < n), slot = new Int8Array(n).fill(-1);
      for (const e of ev) slot[e] = back;
      for (let k = 1; k <= back; k++) for (const e of ev) if (e - k >= 0 && slot[e - k] < 0) slot[e - k] = back - k;
      const G = []; for (let c = 0; c < C; c++) G.push({ ids: [], v: val }); const Rs = [];
      for (let i = 0; i < n; i++) (slot[i] >= 0 && ok(val[i]) ? G[slot[i]].ids : Rs).push(i);
      const bot = rest(Rs, b), cw = b.W / C, cxs = G.map((g, c) => b.L + cw * (c + .5)), yTop = b.T + 30, yBot = bot - 50;
      const means = []; for (let c = 0; c < C; c++) means.push(avg(ev.map(e => e - (back - c)).filter(j => j >= 0), val));
      const pool = []; G.forEach(g => pool.push(...g.ids));
      const [lo, hi] = range(pool, val, o.lo, o.hi), c = columns(G, cxs, cw / 2 - 3, yTop, yBot, lo, hi);
      for (const i of G[back].ids) LT[i] = .85;
      const ord = []; for (let k = 0; k < C; k++) ord.push(...G[k].ids); order(ord, .6); order(Rs, .3, .1);
      const fmt = o.fmt || (v => (+v).toFixed(1)), pts = [];
      for (let k = 0; k < C; k++) if (means[k] != null) pts.push(cxs[k], c.yOf(means[k]));
      marks.push({ k: 'poly', p: pts, c: INK, w: 2, t0: 1.0, d: .55 });
      for (let k = 0; k < C; k++) {
        if (means[k] != null) { marks.push({ k: 'dot', x: cxs[k], y: c.yOf(means[k]), r: 3.6, c: k === back ? GOLD : INK, t0: 1.0 + .55 * k / Math.max(1, C - 1), d: .2 }); txt(fmt(means[k]), cxs[k], c.yOf(means[k]) - 11, { f: 14, wt: 700, c: k === back ? GOLD : INK, t0: 1.15 + .5 * k / C, dir: -1 }); }
        const d = back - k, lab = d === 0 ? (o.la || 'the day') : d + (d === 1 ? ' day before' : ' days before');
        txt(lab, cxs[k], yBot + 22, { f: 13, mw: cw - 6, c: k === back ? GOLD : INK, a: k === back ? 1 : .8, t0: .5 });
      }
    },
    // two round heaps: the days with it and the others. In each the gold core is how often the second thing happened too.
    mix(b, o) {
      const wide = b.W > b.H * 1.05, on = o.on || [], G = [[o.a || [], o.la, o.pa], [o.b || [], o.lb, o.pb]], big = Math.max(1, G[0][0].length, G[1][0].length), room = Math.min(b.W / 2 - 10, b.H - 74), used = new Set();
      const sp = Math.min(room / 2 / Math.sqrt(big), 8.5 * U * 1.05), rr = Math.max(1.3, sp * .82), cy = b.T + (b.H - 74) / 2 + 6; void wide;
      G.forEach((g, k) => { const cx = b.cx + (k ? 1 : -1) * Math.min(b.W / 4, room / 2 + 34), ids = g[0].slice().sort((p, q) => (on[q] > 0) - (on[p] > 0) || p - q), R = sp * Math.sqrt(ids.length) + rr;
        ids.forEach((i, j) => { used.add(i); const a = j * 2.399963, r = sp * Math.sqrt(j + .4), y = on[i] > 0; put(i, cx + r * Math.cos(a), cy + r * Math.sin(a), rr, y ? 1 : .42, y ? 1 : 0); });
        txt(Math.round(g[2] * 100) + '%', cx, cy + Math.max(R, 34) + 26, { c: k ? INK : GOLD, wt: 700, f: 24, t0: 1.1 + k * .15 }); txt(g[1] || '', cx, cy + Math.max(R, 34) + 48, { c: k ? INK : GOLD, wt: 600, f: 13, t0: 1.1 + k * .15 }); });
      const other = all().filter(i => !used.has(i)); rest(other, b); order((G[1][0]).concat(G[0][0]), .8); if (o.lon) txt('gold: ' + o.lon, b.cx, b.T + 6, { c: GREY, wt: 500, f: 13, t0: .9 });
    },
    chain(b, o) {
      const pr = (o.pairs || []).filter(p => p && p[0] >= 0 && p[0] < n && p[1] >= 0 && p[1] < n), used = new Uint8Array(n), Pp = [];
      for (const p of pr) if (!used[p[0]] && !used[p[1]] && p[0] !== p[1]) { used[p[0]] = used[p[1]] = 1; Pp.push(p); }
      const Rs = []; for (let i = 0; i < n; i++) if (!used[i]) Rs.push(i);
      const bot = rest(Rs, b), top = b.T + 44, H = bot - top - 8, m = Math.max(1, Pp.length);
      let rr = 9 * U, cols = 1, rows = 1;
      for (; rr > 1.6; rr *= .93) { cols = Math.max(1, Math.min(Math.floor(b.W / (rr * 9)), Math.ceil(Math.sqrt(m * 1.8)))); rows = Math.ceil(m / cols); if (rows * rr * 6.2 <= H) break; }
      const cw = b.W / cols, rh = Math.min(rr * 9, H / rows), y0 = top + (H - rows * rh) / 2 + rh / 2;
      cues = []; cueAt = 0;
      Pp.forEach((p, k) => {
        const col = k % cols, row = (k / cols) | 0, cnt = Math.min(cols, m - row * cols), cx = b.cx + (col - (cnt - 1) / 2) * cw, y = y0 + row * rh;
        const tk = .45 + .65 * (Pp.length > 1 ? k / (Pp.length - 1) : 0), ax = cx - rr * 1.9, bx = cx + rr * 1.9;
        put(p[0], ax, y - rr * 2.4, rr, 1, 0); put(p[1], bx, y, rr, .28, 0);
        cues.push({ t: tk, i: p[0], y, l: -1 }, { t: tk + .26, i: p[1], y, l: 1 });
        marks.push({ k: 'arc', x1: ax + rr * .6, y1: y - rr * 1.2, x2: bx - rr * .4, y2: y - rr * 1.1, h: rr * 2.6, c: GOLD, w: 1.3, a: .8, t0: tk + .06, d: .24 });
      });
      cues.sort((p, q) => p.t - q.t);
      order(Pp.map(p => p[0]).concat(Pp.map(p => p[1])), .4); order(Rs, .3, .1);
      const ly = b.T + 18, cx = b.cx;
      txt(o.la || 'this', cx - 20, ly, { al: 'right', mw: b.W / 2 - 30, t0: .3 });
      txt(o.lb || 'then this', cx + 20, ly, { al: 'left', c: GOLD, mw: b.W / 2 - 30, t0: .3 });
      marks.push({ k: 'arc', key: 1, x1: cx - 13, y1: ly - 3, x2: cx + 13, y2: ly - 3, h: 9, c: GOLD, w: 1.3, a: .9, t0: .35, d: .3 });
    },
    twin(b, o) {
      const a = clamp(o.a == null ? n - 1 : o.a | 0, 0, n - 1), used = new Uint8Array(n); used[a] = 1;
      const Bs = (o.b || []).filter(i => i >= 0 && i < n && !used[i] && (used[i] = 1)), Nx = o.next || [];
      const nx = Bs.map((_, j) => (Nx[j] >= 0 && Nx[j] < n && !used[Nx[j]]) ? (used[Nx[j]] = 1, Nx[j]) : -1);
      const Rs = []; for (let i = 0; i < n; i++) if (!used[i]) Rs.push(i);
      const bot = rest(Rs, b), k = Math.max(1, Bs.length), H = bot - b.T, rr = clamp(Math.min(b.W / (k * 5.5), H / 30), 4.5, 10 * U);
      const ay = b.T + 26 + rr * 2, gy = Math.min(H * .3, 170), by = ay + gy, ny = by + Math.min(H * .32, 180), sp = Math.min(b.W / k, rr * 14);
      const fmt = o.fmt || (v => String(v)), when = i => { const d = dayNum(items[i].d); if (d == null) return ''; const t = new Date(d * 864e5); return t.getUTCDate() + ' ' + MON[t.getUTCMonth()]; };
      put(a, b.cx, ay, rr * 1.9, 1, 1);
      Bs.forEach((i, j) => {
        const x = b.cx + (j - (k - 1) / 2) * sp; put(i, x, by, rr * 1.2, 1, 0);
        marks.push({ k: 'l', x1: b.cx, y1: ay, x2: x, y2: by, c: GOLD, w: 1.2, a: .45, t0: .7 + .08 * j, d: .3, trim: rr * 2.4, trim2: rr * 1.7 });
        const w = when(i); if (w) txt(w, x, by + rr * 1.2 + 18, { f: 13, a: .65, t0: .8 + .08 * j });
        const q = nx[j]; if (q < 0) return;
        put(q, x, ny, rr * 1.5, 1, 0);
        marks.push({ k: 'l', x1: x, y1: by, x2: x, y2: ny, c: INK, w: 1.2, a: .35, t0: 1.0 + .12 * j, d: .3, trim: rr * 1.2 + 26, trim2: rr * 1.5 + 6 });
        const v = items[q].v; txt(ok(v) ? fmt(v) : '–', x, ny + rr * 1.5 + 20, { f: 15, wt: 700, t0: 1.25 + .12 * j });
        txt(o.lc || 'next day', x, ny + rr * 1.5 + 38, { f: 13, a: .6, t0: 1.3 + .12 * j });
      });
      order([a], 0, 0, 110); order(Bs, .25, .15); order(nx.filter(i => i >= 0), .25, .4); order(Rs, .3, 0);
      txt(o.la || 'today', b.cx, ay - rr * 2.4 - 8, { c: GOLD, wt: 700, t0: .3, dir: -1 });
    },
    years(b) {
      const dn = items.map(d => dayNum(d.d)), any = dn.some(v => v != null), today = Math.floor(Date.now() / 864e5);
      for (let i = 0; i < n; i++) if (!any) dn[i] = today - (n - 1 - i); else if (dn[i] == null) dn[i] = i ? dn[i - 1] + 1 : today - n;
      const yr = dn.map(v => new Date(v * 864e5).getUTCFullYear()), ys = [...new Set(yr)].sort(), ny = ys.length;
      const wk = i => { const j1 = Date.UTC(yr[i], 0, 1) / 864e5; return Math.floor((dn[i] - j1 + (new Date(j1 * 864e5).getUTCDay() + 6) % 7) / 7); };
      let w0 = 54, w1 = 0; for (let i = 0; i < n; i++) { const w = wk(i); if (w < w0) w0 = w; if (w > w1) w1 = w; }
      if (ny > 1) { w0 = 0; w1 = 53; }
      // a year can fold into 2 or 3 bands on a narrow screen, so the beads stay big enough to see; empty bands are left out
      const W8 = new Int32Array(n); for (let i = 0; i < n; i++) W8[i] = wk(i) - w0;
      const plan = f => { const cols = Math.ceil((w1 - w0 + 1) / f), used = new Map(); for (let i = 0; i < n; i++) { const key = ys.indexOf(yr[i]) * 8 + Math.floor(W8[i] / cols); if (!used.has(key)) used.set(key, 0); } const keys = [...used.keys()].sort((p, q) => p - q); keys.forEach((k2, j) => used.set(k2, j)); return { cols, used, slots: keys.length }; };
      let best = null;
      for (let f = 1; f <= 4; f++) {
        const pl = plan(f), cell = Math.min(b.W / pl.cols, (b.H - pl.slots * 24 - ny * 8) / (pl.slots * 7), 24);
        if (!best || cell > best.cell * 1.08) best = Object.assign(pl, { f, cell });
      }
      const { f, cols, cell, used, slots } = best, bh = cell * 7 + 24, tot = slots * bh + ny * 8, y0 = b.T + Math.max(0, (b.H - tot) / 2), x0 = b.cx - cols * cell / 2;
      const bandY = (yi, k) => { const j = used.get(yi * 8 + k); return j == null ? null : y0 + j * bh + yi * 8; };
      for (let i = 0; i < n; i++) {
        const w = W8[i], k = Math.floor(w / cols), col = w - k * cols, row = (new Date(dn[i] * 864e5).getUTCDay() + 6) % 7, yi = ys.indexOf(yr[i]);
        put(i, x0 + col * cell + cell / 2, bandY(yi, k) + 18 + row * cell + cell / 2, cell * .42, 1, 0);
      }
      const m0 = new Date(dn[0] * 864e5).getUTCMonth();
      ys.forEach((y, yi) => {
        let first = true;
        for (let m = 0; m < 12; m++) {
          const j1 = Date.UTC(y, 0, 1) / 864e5, d = Date.UTC(y, m, 1) / 864e5; let w = Math.floor((d - j1 + (new Date(j1 * 864e5).getUTCDay() + 6) % 7) / 7) - w0;
          if (yi === 0 && m < m0) continue;
          if (yi === 0 && m === m0) w = Math.max(w, W8[0]);   // the log starts mid-month: name that month where it starts
          if (w < 0 || w >= cols * f) continue;
          const k = Math.floor(w / cols), x = x0 + (w - k * cols) * cell, by = bandY(yi, k);
          if (by == null) continue;
          if (!first && cell * 4.3 < 30 && m % 3) continue;
          txt(first ? MON[m] + ' ' + y : MON[m], Math.max(x, x0), by + 12, { al: 'left', f: 13, a: first ? .8 : .5, t0: .2 + .05 * m });
          if (first && cell * 4.3 < 60) m++;   // room for the year after the first month name
          first = false;
        }
      });
      LT[n - 1] = .9;
      order(all(), .65, 0, 110);
    },
  };

  function lean() {
    if (mode !== 'heap') return;
    for (let i = 0; i < n; i++) { const h = floorY - BY[i]; TX[i] = BX[i] + tiltX * h * .45; TY[i] = BY[i] - Math.abs(tiltX) * h * .06 + tiltY * h * .05; }
  }

  function swirlAt(t) {
    const s = swirl; if (!s) return;
    const cx = s.cx + s.w * .16 * Math.sin(t * .23), cy = s.cy + s.h * .08 * Math.sin(t * .31 + 1), ro = t * .13, cr = Math.cos(ro), sr = Math.sin(ro);
    const sa = 1 + .32 * Math.sin(t * .37), sb = 1 / sa, R = s.R;
    for (let i = 0; i < n; i++) {
      const u = A1[i], v = A2[i];
      const f = Math.sin(u * 1.7 - t * .55);
      const px = (u + Math.cos(v * 2.2 + t * .8) * .14) * sa * R, py = (v * (.55 + .45 * f * f) + Math.sin(u * 2.6 + t * 1.1) * .3) * sb * R * .62;
      TX[i] = cx + px * cr - py * sr; TY[i] = cy + px * sr + py * cr;
    }
  }

  function spiralAt(Pc) {
    const s = spiral; s.cur = Pc;
    for (let i = 0; i < n; i++) { const th = TAU * A2[i] / Pc + s.tw * A1[i] / s.Rm - Math.PI / 2; BX[i] = TX[i] = s.cx + A1[i] * Math.cos(th); BY[i] = TY[i] = s.cy + A1[i] * Math.sin(th); }
  }

  function lay(fresh) {
    const t = T - T0, oldSweep = sweep, oldSpiral = spiral;
    marks = []; sweep = spiral = swirl = cues = null;
    const b = box();
    if (!n || !LAY[mode]) return;
    for (let i = 0; i < n; i++) { SZ[i] = 3; AL[i] = 1; LT[i] = 0; }
    const savedD = fresh ? null : DL.slice(), savedK = fresh ? null : K.slice(), savedM = fresh ? null : DM.slice();
    LAY[mode](b, mo || {});
    if (!fresh) { DL.set(savedD); K.set(savedK); DM.set(savedM); }
    if (!fresh && oldSweep && sweep && oldSweep.ph === 2) { sweep.ph = 2; sweep.x = sweep.x1; }
    if (!fresh && oldSpiral && spiral && t > spiral.te) { spiral.done = true; spiralAt(spiral.P); }
    if (cues) { cueAt = 0; if (!fresh) for (; cueAt < cues.length && cues[cueAt].t <= t; cueAt++) cue(cues[cueAt], false); }
    placeLabels();
    mEnd = 0; for (const m of marks) mEnd = Math.max(mEnd, m.t0 + m.d);
    if (!spiral && mEnd > 1.7) {   // everything must rest within 1.8 s, so a crowded scene tells its story faster
      const f = 1.7 / mEnd; for (const m of marks) { m.t0 *= f; m.d *= f; }
      if (sweep) { sweep.t0 *= f; sweep.v /= f; } if (cues) for (const c of cues) c.t *= f; mEnd = 1.7;
    }
    if (spiral) mEnd = Math.max(mEnd, spiral.te + .1);
    sprites(false);
  }

  function cue(c, kick) {
    const i = c.i;
    if (c.l < 0) { BY[i] = TY[i] = c.y; if (kick) VY[i] += 30; }
    else { AL[i] = 1; if (kick) PU[i] = 1; }
  }

  // ---------- motion ----------
  function step() {
    T += DT; const t = T - T0;
    busy = false;
    if (swirl) { swirlAt(T); busy = true; }
    if (spiral && !spiral.done) {
      busy = true;
      if (t >= spiral.te) { spiral.done = true; spiralAt(spiral.P); for (let i = 0; i < n; i++) if (LT[i] > .4) PU[i] = .9; }
      else if (t > spiral.ts) { const u = (t - spiral.ts) / (spiral.te - spiral.ts); spiralAt(spiral.from + (spiral.P - spiral.from) * (1 - Math.pow(1 - u, 3.2))); }
    }
    if (cues) for (; cueAt < cues.length && cues[cueAt].t <= t; cueAt++) cue(cues[cueAt], true);
    if (sweep && sweep.ph < 2 && t >= sweep.t0) {
      const s = sweep, x0 = s.x;
      busy = true;
      if (s.ph === 0) { s.x += s.v * DT; if (s.x >= s.x1) s.ph = 1; }
      if (s.ph === 1) { s.v += (2000 * (s.x1 - s.x) - 2 * .32 * 44.7 * s.v) * DT; s.x += s.v * DT; if (Math.abs(s.v) < 2 && Math.abs(s.x - s.x1) < .2) { s.ph = 2; s.x = s.x1; } }
      if (s.v > 0) for (let j = 0; j < s.P.length; j++) { const i = s.P[j]; if (TX[i] > x0 && TX[i] <= s.x) PU[i] = 1; }
    }
    fd += (fdT - fd) * .1; fz += (fzT - fz) * .12; if (Math.abs(fd - fdT) > .005 || Math.abs(fz - fzT) > .005) busy = true;
    const fs = fsign, tt = T, lock = spiral && !spiral.done ? smooth(spiral.ts, spiral.ts + .35, t) : 0;
    for (let i = 0; i < n; i++) {
      let e = SZ[i] - CS[i]; CS[i] += e * .09; if (e > .02 || e < -.02) busy = true;
      e = AL[i] - CA[i]; CA[i] += e * .08; if (e > .01 || e < -.01) busy = true;
      e = LT[i] - CL[i]; CL[i] += e * .07; if (e > .01 || e < -.01) busy = true;
      if (PU[i] > 0) { PU[i] *= .925; if (PU[i] < .02) PU[i] = 0; busy = true; }
      if (t < DL[i]) { VX[i] *= .9; VY[i] *= .9; X[i] += VX[i] * DT; Y[i] += VY[i] * DT; busy = true; continue; }
      const dx = TX[i] - X[i], dy = TY[i] - Y[i], d2 = dx * dx + dy * dy, k = K[i], c = DM[i];
      let ax = k * dx - c * VX[i], ay = k * dy - c * VY[i];
      if (d2 > 9) {   // while flying: bend the path sideways and through one shared slow field, so the flock turns together
        const d = Math.sqrt(d2), w = d / (d + 70);
        ax += -dy * fs * k * .3 * w + Math.sin(Y[i] * .011 + tt * 1.3) * 160 * w;
        ay += dx * fs * k * .3 * w + Math.cos(X[i] * .012 - tt * 1.1) * 160 * w;
      }
      VX[i] += ax * DT; VY[i] += ay * DT; X[i] += VX[i] * DT; Y[i] += VY[i] * DT;
      if (lock > 0) { X[i] += (TX[i] - X[i]) * lock; Y[i] += (TY[i] - Y[i]) * lock; if (lock > .5) { VX[i] = VY[i] = 0; } }
      if (d2 > .09 || VX[i] * VX[i] + VY[i] * VY[i] > 4) busy = true;
    }
  }

  function snap() {
    for (let i = 0; i < n; i++) { X[i] = TX[i]; Y[i] = TY[i]; VX[i] = VY[i] = 0; CS[i] = SZ[i]; CA[i] = AL[i]; CL[i] = LT[i]; PU[i] = 0; }
    fd = fdT; fz = fzT;
  }

  function frame(now) {
    raf = 0;
    let el = last ? (now - last) / 1000 : DT; last = now; if (el > .1) el = .1;
    acc += el; let k = 0;
    while (acc >= DT && k < 14) { step(); acc -= DT; k++; }
    paint(ctx, dpr, 0, 0, spr, gspr, bgc);
    if (busy || T - T0 < mEnd || now < keep) raf = requestAnimationFrame(frame);
    else { snap(); paint(ctx, dpr, 0, 0, spr, gspr, bgc); last = 0; acc = 0; sprites(false); if (pend) { const p = pend; pend = null; p(true); } }
  }
  function wake() { if (!raf && n) { last = 0; raf = requestAnimationFrame(frame); } }

  // ---------- drawing ----------
  function paint(g, s, ox, oy, S, Gs, bg, w, h) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    if (bg) g.drawImage(bg, 0, 0); else ground(g, w, h);
    g.setTransform(s, 0, 0, s, ox, oy);
    const t = T - T0;
    for (let q = 0; q < marks.length; q++) if (marks[q].under) mark(g, marks[q], t);
    let la = -1;
    for (let i = 0; i < n; i++) {
      if (i === foc) continue;
      const a = CA[i] * fd; if (a < .01) continue;
      const rr = CS[i] * (1 + .55 * PU[i]), sp = S[CI[i]], hw = rr * sp.e;
      if (a !== la) { g.globalAlpha = a > 1 ? 1 : a; la = a; }
      g.drawImage(sp.c, X[i] - hw, Y[i] - hw, hw * 2, hw * 2);
      if (CL[i] > .03) { const gw = rr * Gs.e; g.globalAlpha = a * CL[i]; la = -1; g.drawImage(Gs.c, X[i] - gw, Y[i] - gw, gw * 2, gw * 2); }
    }
    for (let q = 0; q < marks.length; q++) if (!marks[q].under) mark(g, marks[q], t);
    if (foc >= 0 && foc < n) {
      const i = foc, rr = Math.max(CS[i], 3) * fz, sp = S[CI[i]], hw = rr * sp.e;
      g.globalAlpha = 1; g.drawImage(sp.c, X[i] - hw, Y[i] - hw - (fz - 1) * 3, hw * 2, hw * 2);
      if (CL[i] > .03) { const gw = rr * Gs.e; g.globalAlpha = CL[i]; g.drawImage(Gs.c, X[i] - gw, Y[i] - gw - (fz - 1) * 3, gw * 2, gw * 2); }
      g.globalAlpha = .9 * (fz - 1) / 1.2; g.strokeStyle = INK; g.lineWidth = 1.2; g.beginPath(); g.arc(X[i], Y[i] - (fz - 1) * 3, rr + 3, 0, TAU); g.stroke();
    }
    g.globalAlpha = 1;
  }

  function mark(g, m, t) {
    const p = (t - m.t0) / m.d; if (p <= 0) return;
    const e = ease(p);
    if (m.k === 'sweep') {
      const s = sweep; if (!s || t < s.t0) return;
      g.globalAlpha = 1; g.strokeStyle = GOLD; g.lineWidth = 1.6; g.beginPath(); g.moveTo(s.x, s.y0); g.lineTo(s.x, s.y1); g.stroke();
      g.fillStyle = GOLD; g.beginPath(); g.moveTo(s.x - 4.5, s.y0 - 6); g.lineTo(s.x + 4.5, s.y0 - 6); g.lineTo(s.x, s.y0); g.closePath(); g.fill();
      return;
    }
    if (m.k === 'live') {
      const s = spiral; if (!s) return;
      const P = s.done ? s.P : s.cur, show = Math.abs(P - Math.round(P)) < .05 ? String(Math.round(P)) : P.toFixed(1);
      if (show !== m.shown) { m.shown = show; m.s = 'one turn = ' + (mo.turn && spiral.done ? mo.turn : Math.round(show) + ' days'); }
      g.globalAlpha = e; g.font = '600 15px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.fillStyle = s.done ? GOLD : INK; g.fillText(m.s || '', m.x, m.y);
      return;
    }
    g.globalAlpha = (m.a == null ? 1 : m.a) * (m.k === 't' || m.k === 'band' ? e : 1);
    if (bare && m.key) return;   // the arrow between two names
    if (m.k === 'l') {
      let x1 = m.x1, y1 = m.y1, x2 = m.x2, y2 = m.y2;
      if (m.trim) { const L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; x1 += ux * m.trim; y1 += uy * m.trim; x2 -= ux * m.trim2; y2 -= uy * m.trim2; }
      g.strokeStyle = m.c; g.lineWidth = m.w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 + (x2 - x1) * e, y1 + (y2 - y1) * e); g.stroke();
    } else if (m.k === 't') { if (bare) return;
      if (!m.lines) return;
      g.font = m.font; g.textAlign = m.al; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = HALO; g.fillStyle = m.c;
      for (let j = 0; j < m.lines.length; j++) { const y = m.py + j * m.lh; g.strokeText(m.lines[j], m.px, y); g.fillText(m.lines[j], m.px, y); }
    } else if (m.k === 'dot') {
      g.fillStyle = m.c; g.beginPath(); g.arc(m.x, m.y, m.r * e, 0, TAU); g.fill();
    } else if (m.k === 'band') {
      g.fillStyle = m.c; g.fillRect(m.x, m.y, m.w, m.h);
    } else if (m.k === 'poly') {
      const P = m.p, segs = P.length / 2 - 1; if (segs < 1) return;
      const upto = e * segs; g.strokeStyle = m.c; g.lineWidth = m.w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(P[0], P[1]);
      for (let j = 0; j < segs && j < upto; j++) { const f = Math.min(1, upto - j); g.lineTo(P[j * 2] + (P[j * 2 + 2] - P[j * 2]) * f, P[j * 2 + 1] + (P[j * 2 + 3] - P[j * 2 + 1]) * f); }
      g.stroke();
    } else if (m.k === 'arc') {
      const cx = (m.x1 + m.x2) / 2, cy = Math.min(m.y1, m.y2) - m.h;
      g.strokeStyle = m.c; g.lineWidth = m.w; g.lineCap = 'round'; g.beginPath(); g.moveTo(m.x1, m.y1);
      const N = 12; let ex = m.x1, ey = m.y1, px = m.x1, py = m.y1;
      for (let j = 1; j <= N; j++) { const u = j / N * e, v = 1 - u; ex = v * v * m.x1 + 2 * v * u * cx + u * u * m.x2; ey = v * v * m.y1 + 2 * v * u * cy + u * u * m.y2; g.lineTo(ex, ey); if (j === N - 1) { px = ex; py = ey; } }
      g.stroke();
      if (e > .98) { const a = Math.atan2(ey - py, ex - px), L = 4.5; g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex - L * Math.cos(a - .5), ey - L * Math.sin(a - .5)); g.moveTo(ex, ey); g.lineTo(ex - L * Math.cos(a + .5), ey - L * Math.sin(a + .5)); g.stroke(); }
    }
  }

  // ---------- public ----------
  const api = {
    days(list) {
      items = (list || []).slice(0, 4000); const m = items.length, old = n ? { X, Y, VX, VY, CS, CA } : null, on = n;
      if (m !== n) {
        alloc(m); n = m; const b = box();
        for (let i = 0; i < n; i++) {
          if (old && i < on) { X[i] = old.X[i]; Y[i] = old.Y[i]; CS[i] = old.CS[i]; CA[i] = old.CA[i]; continue; }
          const a = hash(i) * TAU, rr = Math.sqrt(hash(i + 77)) * Math.min(b.W, b.H) * .18;
          X[i] = b.cx + Math.cos(a) * rr; Y[i] = b.cy + Math.sin(a) * rr; CS[i] = 0; CA[i] = 0;
        }
      }
      const ix = new Map(); palette = [];
      for (let i = 0; i < n; i++) { const c = items[i] && items[i].c || GREY; if (!ix.has(c)) { ix.set(c, palette.length); palette.push(c); } CI[i] = ix.get(c); }
      sprR = 0; if (mode) lay(false); sprites(true); wake();
      return api;
    },
    to(m, o) {
      if (pend) { const p = pend; pend = null; p(false); }
      mode = LAY[m] ? m : 'heap'; mo = o || {}; T0 = T; fsign = -fsign; foc = -1; fdT = 1; fzT = 1;
      lay(true);
      if (calm) {
        T0 = T - (mode === 'swirl' ? 0 : 60);
        if (spiral) { spiral.done = true; spiralAt(spiral.P); }
        if (sweep) { sweep.ph = 2; sweep.x = sweep.x1; }
        if (cues) for (; cueAt < cues.length; cueAt++) cue(cues[cueAt], false);
        snap(); sprites(false); paint(ctx, dpr, 0, 0, spr, gspr, bgc);
        return Promise.resolve(true);
      }
      wake();
      if (mode === 'swirl' || !n) return Promise.resolve(true);   // a search has no end of its own; it runs until the next to()
      return new Promise(res => { pend = res; });
    },
    hit(x, y) {
      let best = -1, bd = Infinity;
      for (let i = 0; i < n; i++) { if (CA[i] < .15) continue; const dx = X[i] - x, dy = Y[i] - y, d = dx * dx + dy * dy, lim = Math.max(22, CS[i] * 3); if (d < lim * lim && d < bd) { bd = d; best = i; } }
      return best;
    },
    focus(i) { foc = i >= 0 && i < n ? i : -1; fdT = foc >= 0 ? .55 : 1; fzT = foc >= 0 ? 2.2 : 1; if (calm) { fd = fdT; fz = fzT; paint(ctx, dpr, 0, 0, spr, gspr, bgc); } else wake(); },
    push(x, y, vx, vy) {
      if (calm || !n) return;
      const R = 64, sp = Math.min(2400, Math.hypot(vx || 0, vy || 0));
      for (let i = 0; i < n; i++) {
        const dx = X[i] - x, dy = Y[i] - y, d2 = dx * dx + dy * dy; if (d2 > R * R) continue;
        const d = Math.sqrt(d2) || 1, f = (1 - d / R) * (1 - d / R);
        VX[i] += dx / d * f * (260 + sp * .35) + (vx || 0) * .2 * f; VY[i] += dy / d * f * (260 + sp * .35) + (vy || 0) * .2 * f;
      }
      wake();
    },
    tilt(gx, gy) { tiltX = clamp(+gx || 0, -1, 1); tiltY = clamp(+gy || 0, -1, 1); if (mode === 'heap' && !calm) { lean(); wake(); } },
    area(a) { Object.assign(area, a || {}); if (mode) { lay(false); if (calm) { snap(); paint(ctx, dpr, 0, 0, spr, gspr, bgc); } else wake(); } return api; },
    resize() {
      const ow = Wc, oh = Hc; measure();
      if (ow > 1) for (let i = 0; i < n; i++) { X[i] *= Wc / ow; Y[i] *= Hc / oh; }
      sprPx = 0; if (mode) lay(false); sprites(true);
      if (calm) { snap(); paint(ctx, dpr, 0, 0, spr, gspr, bgc); } else { paint(ctx, dpr, 0, 0, spr, gspr, bgc); wake(); }
      return api;
    },
    // A new picture drawn sharp, not a scaled screenshot: the arrangement is cropped to what is in it and fitted
    // under the words the page shows (o.title, o.sub), so a shared picture still says what it proves.
    shot(w, h, o) {
      o = o || {};
      const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0);
      const g = c.getContext('2d'), k = Math.min(c.width / 400, c.height / 520), pad = 22 * k;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      const inc = (a, b, cc, d) => { if (a < x0) x0 = a; if (b < y0) y0 = b; if (cc > x1) x1 = cc; if (d > y1) y1 = d; };
      for (let i = 0; i < n; i++) if (CA[i] * fd > .15) { const r = CS[i] * 1.6; inc(X[i] - r, Y[i] - r, X[i] + r, Y[i] + r); }
      for (const m of marks) {
        if (m.k === 't') { if (m.box && !o.bare) inc(m.box[0], m.box[1], m.box[2], m.box[3]); }
        else if (m.k === 'l' || m.k === 'arc') { inc(Math.min(m.x1, m.x2), Math.min(m.y1, m.y2) - (m.h || 0), Math.max(m.x1, m.x2), Math.max(m.y1, m.y2)); }
        else if (m.k === 'live') inc(m.x - 90, m.y - 18, m.x + 90, m.y + 5);
        else if (m.k === 'dot') inc(m.x - m.r, m.y - m.r, m.x + m.r, m.y + m.r);
        else if (m.k === 'sweep' && sweep) inc(sweep.x0, sweep.y0 - 8, sweep.x1 + 6, sweep.y1);
      }
      if (!isFinite(x0)) { x0 = 0; y0 = 0; x1 = Wc; y1 = Hc; }
      x0 -= 10; y0 -= 10; x1 += 10; y1 += 10;
      let ty = pad + 26 * k; const lines = [];
      g.textBaseline = 'alphabetic';
      if (o.title) { g.font = '600 ' + 26 * k + 'px ' + FONT; for (const l of wrap(g, o.title, c.width - pad * 2)) { lines.push([l, ty, g.font, INK]); ty += 32 * k; } }
      if (o.sub) { g.font = '400 ' + 15 * k + 'px ' + FONT; ty += 2 * k; for (const l of wrap(g, o.sub, c.width - pad * 2)) { lines.push([l, ty, g.font, 'rgba(246,241,230,.68)']); ty += 21 * k; } }
      const top = o.top || (lines.length ? ty + 8 * k : pad), bot = c.height - (o.bottom || (o.brand ? 40 * k : pad)), aw = c.width - pad * 2, ah = Math.max(10, bot - top);
      const s = Math.min(aw / (x1 - x0), ah / (y1 - y0), 4 * k), ox = (c.width - (x1 - x0) * s) / 2 - x0 * s, oy = top + (ah - (y1 - y0) * s) / 2 - y0 * s;
      const mx = Math.max(sprR, 2), S = palette.map(col => bead(col, mx, s, false)), Gs = bead(GOLD, mx, s, true);
      bare = !!o.bare; try { paint(g, s, ox, oy, S, Gs, null, c.width, c.height); } finally { bare = false; }   // bare: no label at all, they can hold names
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.textAlign = 'left';
      for (const l of lines) { g.font = l[2]; g.fillStyle = l[3]; g.fillText(l[0], pad, l[1]); }
      if (o.brand) { g.font = '600 ' + 14 * k + 'px ' + FONT; g.fillStyle = GOLD; g.textAlign = 'right'; g.fillText(o.brand, c.width - pad, c.height - pad); }
      return c;
    },
    film(sec, fps) {
      sec = sec || 6; fps = fps || 30;
      if (!cv.captureStream || !root.MediaRecorder) return Promise.resolve(null);
      const types = ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
      const type = types.find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t));
      let rec, stream;
      try { stream = cv.captureStream(fps); rec = new MediaRecorder(stream, type ? { mimeType: type, videoBitsPerSecond: 5e6 } : undefined); } catch (e) { return Promise.resolve(null); }
      const chunks = [], m = mode, o = mo;
      rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      return new Promise(res => {
        rec.onstop = () => { stream.getTracks().forEach(t => t.stop()); res(chunks.length ? new Blob(chunks, { type: rec.mimeType || type || 'video/webm' }) : null); };
        rec.onerror = () => res(null);
        try { rec.start(250); } catch (e) { res(null); return; }
        keep = performance.now() + sec * 1000;
        // the film tells the story from the start: the plain heap first, then the grains walking into the finding
        if (m && m !== 'heap' && m !== 'swirl' && !calm) { mode = 'heap'; mo = {}; T0 = T; lay(true); snap(); setTimeout(() => api.to(m, o), 700); }
        else if (m) api.to(m, o);
        wake();
        setTimeout(() => { try { rec.stop(); } catch (e) { res(null); } }, sec * 1000);
      });
    },
    stop() { if (raf) cancelAnimationFrame(raf); raf = 0; keep = 0; if (pend) { const p = pend; pend = null; p(false); } },
    // for tests and tuning only
    _debug() { return { n, mode, X, Y, TX, TY, CS, SZ, CA, AL, CL, marks, sprR, Wc, Hc, t: T - T0, busy, running: !!raf }; },
    _bench(frames, part) {
      const t0 = performance.now();
      for (let f = 0; f < frames; f++) { if (part !== 'draw') { step(); step(); } if (part !== 'move') paint(ctx, dpr, 0, 0, spr, gspr, bgc); }
      if (part !== 'move') ctx.getImageData(0, 0, 1, 1);   // wait for the raster too, not only the recorded commands
      return (performance.now() - t0) / frames;
    },
  };
  measure();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (marks.length) { placeLabels(); if (!raf) paint(ctx, dpr, 0, 0, spr, gspr, bgc); } });
  return api;
}

root.Stage = { make };
})(window);
