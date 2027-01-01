/* Your days as rings (Settings ▸ Labs: in the Dial design under All days, and a door on Stats with Hidden patterns).
   A tree trunk of days: every day is one ring, the oldest in the middle, today on the outside. The angle is the hour, as on
   the Dial: noon at the top, midnight at the bottom. Waking hours are light in the colour of that day's mood, sleep is a dark
   bite, so bedtimes that move, weekends and journeys can be seen as the shape of the edge.
   A finger on the disc brings one day out to the rim; the line under it says what that day and that hour were.
   Sleep comes from tracked blocks, else from the Log's bed and wake times (bed before midnight belongs to the day before).
   Only reads; stores nothing. The disc is drawn once, ring by ring; after that only the thin overlay is redrawn.
   Loads only when opened (app.js: ringsOpen). */
window.Rings = (() => {
  'use strict';
  const TAU = Math.PI * 2, BG = '#0b1030', INK = '#f6f1e6', GOLD = '#ffb719', NIGHT = '#232b66', PLAIN = '#5a6494', SPAN = 365;
  const E = s => escapeHtml(String(s)), calm = () => bmReduced(), $ = s => el && el.querySelector(s);
  const day = d => new Date(d + 'T12:00:00'), long = d => fmtDate(day(d), { weekday: 'long', day: 'numeric', month: 'long', ...(d.slice(0, 4) === todayStr().slice(0, 4) ? null : { year: 'numeric' }) }), mon = d => fmtDate(day(d), { month: 'short', year: 'numeric' });
  const ck = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  const mins = v => /^\d\d:\d\d$/.test(v || '') ? +v.slice(0, 2) * 60 + +v.slice(3) : null, ang = m => Math.PI / 2 + m / 1440 * TAU, med = a => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const dur = m => { m = Math.round(m); return m < 60 ? m + ' minutes' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : ''); };
  let el = null, D = null, page = 0, view = 'mood', pick = null, G = null, raf = 0, grown = false, back = null, turn = 0, pic = null, mov = null, vid = null;

  /* ---------- the days: [{ d, mood, logged, bed, wake, segs: [{ a, b, act, sleep }] }], oldest first ---------- */
  function read() {
    const ents = DB.entriesRO(), log = DB.timelog().concat(window.Auto ? Auto.nights() : []), by = {}, now = Date.now(), today = todayStr(), days = {};
    (log || []).forEach(s => {
      if (!s || !s.start || s.sample) return; const end = s.end == null ? now : s.end;
      for (let d = todayStr(new Date(s.start)), i = 0; i < 4 && d <= today; d = addDays(d, 1), i++) {
        const t0 = new Date(d + 'T00:00:00').getTime(), t1 = new Date(addDays(d, 1) + 'T00:00:00').getTime(); if (t0 >= end) break;
        const at = ms => { const x = new Date(ms); return x.getHours() * 60 + x.getMinutes(); }, a = s.start <= t0 ? 0 : at(s.start), b = end >= t1 ? 1440 : at(end);
        if (b - a >= 1) (by[d] = by[d] || []).push({ a, b, act: s.act, sleep: s.act === 'sleep' });
      }
    });
    contentDates(ents).forEach(d => { if (!ents[d].sample && d <= today) days[d] = 1; }); Object.keys(by).forEach(d => { days[d] = 1; });
    const keys = Object.keys(days).sort(); if (!keys.length) return [];
    const out = []; for (let d = keys[0], i = 0; d <= today && i < 20000; d = addDays(d, 1), i++) { const e = ents[d] || {}, m = +e.mood; out.push({ d, mood: m >= 1 ? m : null, logged: !!days[d], segs: (by[d] || []).sort((x, y) => x.a - y.a), bed: null, wake: null }); }
    out.forEach((o, i) => {   // the night that ends on this day
      const e = ents[o.d] || {}, w = mins(e.wakeTime), b = mins(e.bedTime), prev = out[i - 1];
      const tracked = o.segs.some(s => s.sleep && s.a < 720) || (prev && prev.segs.some(s => s.sleep && s.a >= 1080)); if (tracked || w == null || b == null || b === w) return;
      if (b < w) o.segs.unshift({ a: b, b: w, sleep: true }); else { if (w > 0) o.segs.unshift({ a: 0, b: w, sleep: true }); if (prev && b >= 720) { prev.segs.push({ a: b, b: 1440, sleep: true }); } }
    });
    out.forEach((o, i) => { const s = o.segs.filter(x => x.sleep), m = s.filter(x => x.a < 720 && x.b - x.a > 60).sort((x, y) => (y.a === 0) - (x.a === 0) || (y.b - y.a) - (x.b - x.a))[0], prev = out[i - 1], late = prev && prev.segs.filter(x => x.sleep && x.b === 1440 && x.a >= 1020)[0]; if (!m) return; o.wake = m.b; o.bed = m.a > 0 ? m.a : late ? late.a - 1440 : null; });   // bed: minutes from this day's midnight, below 0 = the evening before
    return out;
  }
  const when = L => { const a = L.length ? mon(L[0].d) : '', b = L.length ? mon(L[L.length - 1].d) : ''; return a === b ? a : a + ' to ' + b; };
  const pages = () => Math.max(1, Math.ceil(D.length / SPAN)), cut = () => { const e = D.length - page * SPAN; return D.slice(Math.max(0, e - SPAN), e); };

  /* ---------- drawing ---------- */
  const actC = id => { const a = actById(id); return (a && a.color) || '#8aa0b8'; };
  function base(o) { return o.mood != null ? moodColor(o.mood) : o.logged ? PLAIN : null; }
  function ring(g, cx, cy, r, w, o, k, v) {   // k: how much of the ring, 0 to 1
    const arc = (a, b, c) => { if (b - a < 0.5 || a >= 1440 * k) return; g.strokeStyle = c; g.beginPath(); g.arc(cx, cy, r, ang(a), ang(Math.min(b, 1440 * k))); g.stroke(); }, c = base(o); g.lineWidth = w;
    const end = o.d === todayStr() ? new Date().getHours() * 60 + new Date().getMinutes() : 1440;
    if (v === 'time') { if (o.logged) arc(0, end, 'rgba(120,132,190,.16)'); o.segs.forEach(s => arc(s.a, s.b, s.sleep ? NIGHT : actC(s.act))); return; }
    let at = 0; o.segs.filter(s => s.sleep).sort((x, y) => x.a - y.a).forEach(s => { if (c) arc(at, Math.min(s.a, end), c); arc(Math.max(at, s.a), s.b, NIGHT); at = Math.max(at, s.b); }); if (c) arc(at, end, c);   // never one colour over the other: the thin rings would shine through
  }
  function geo(S, n) { const r1 = S / 2 - Math.max(26, S * 0.056), r0 = Math.max(S * 0.125, r1 - n * 7); return { S, c: S / 2, r0, r1, step: (r1 - r0) / Math.max(1, n) }; }
  const wide = s => s > 2.4 ? s * 0.84 : s + 0.35;
  function face(g, q, ink) {   // the clock around the disc
    g.save(); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 ${Math.max(11, q.S * 0.031)}px 'DM Sans', system-ui, sans-serif`;
    [[720, '12'], [1080, '18'], [0, '0'], [360, '6']].forEach(([m, t]) => g.fillText(t, q.c + (q.r1 + Math.max(13, q.S * 0.03)) * Math.cos(ang(m)), q.c + (q.r1 + Math.max(13, q.S * 0.03)) * Math.sin(ang(m)))); g.restore();
  }
  function grow() {
    cancelAnimationFrame(raf); const my = ++turn, L = cut(), cv = $('canvas.a'), box = $('.rg-disc'), dpr = Math.min(3, devicePixelRatio || 1), S = box.clientWidth; if (!S) return;
    [cv, $('canvas.b')].forEach(c => { c.width = c.height = Math.round(S * dpr); }); const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); G = Object.assign(geo(S, L.length), { L, dpr }); face(g, G, 'rgba(246,241,230,.62)');
    const one = i => ring(g, G.c, G.c, G.r0 + (i + 0.5) * G.step, wide(G.step), L[i], 1, view), lab = $('.rg-mid'), tell = i => { lab.innerHTML = `<b>${E(day(L[i].d).getDate())}</b><span>${E(fmtDate(day(L[i].d), { month: 'short' }))}</span>`; };
    pick = null; over(); say(); const done = () => { grown = true; lab.innerHTML = total(); el.classList.add('grown'); };
    el.classList.remove('grown'); grown = false; if (calm()) { L.forEach((_, i) => one(i)); done(); return; }
    let at = 0; const t0 = performance.now(), T = Math.min(2600, 700 + L.length * 7);
    const f = t => { if (!el || my !== turn) return; const p = Math.min(1, (t - t0) / T), to = Math.round(L.length * (p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2)); while (at < to) one(at++); if (at) tell(at - 1); if (p < 1) raf = requestAnimationFrame(f); else done(); }; raf = requestAnimationFrame(f);
  }
  const total = () => { const n = G.L.filter(o => o.logged).length; return `<b>${n}</b><span>${n === 1 ? 'day' : 'days'}</span>`; };
  /* the day under the finger: a brighter ring in place, and the whole day at the rim */
  function over() {
    const cv = $('canvas.b'); if (!cv || !G) return; const g = cv.getContext('2d'); g.setTransform(G.dpr, 0, 0, G.dpr, 0, 0); g.clearRect(0, 0, G.S, G.S); if (!pick) return; const o = G.L[pick.i], r = G.r0 + (pick.i + 0.5) * G.step;
    g.fillStyle = 'rgba(11,16,48,.58)'; g.beginPath(); g.arc(G.c, G.c, G.r1 + 0.5, 0, TAU); g.arc(G.c, G.c, G.r0 - 1, 0, TAU, true); g.fill(); g.strokeStyle = BG; g.lineWidth = Math.max(7, G.step + 4); g.beginPath(); g.arc(G.c, G.c, r, 0, TAU); g.stroke(); ring(g, G.c, G.c, r, Math.max(3.4, G.step), o, 1, view);
    const room = G.S / 2 - G.r1, rim = Math.max(15, room * 0.58), rr = G.r1 + room * 0.52; g.strokeStyle = BG; g.lineWidth = room; g.beginPath(); g.arc(G.c, G.c, G.r1 + room / 2 + 0.5, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(246,241,230,.13)'; g.lineWidth = rim; g.beginPath(); g.arc(G.c, G.c, rr, 0, TAU); g.stroke(); ring(g, G.c, G.c, rr, rim, o, 1, view);   // covers the numbers of the clock
    if (pick.m != null) { const a = ang(pick.m), c = Math.cos(a), s = Math.sin(a); g.strokeStyle = INK; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(G.c + (G.r0 + 2) * c, G.c + (G.r0 + 2) * s); g.lineTo(G.c + (rr + rim / 2) * c, G.c + (rr + rim / 2) * s); g.stroke(); g.lineCap = 'butt'; }
  }

  /* ---------- words ---------- */
  function facts() {
    const L = cut(), out = [], N = L.filter(o => o.bed != null), W = L.filter(o => o.wake != null);
    if (N.length >= 14) {
      const b = N.map(o => o.bed), m = med(b), late = N.reduce((a, o) => o.bed > a.bed ? o : a); out.push(`Half your nights began before <b>${ck(Math.round(m / 5) * 5)}</b>. The latest: <b>${ck(late.bed)}</b>, on ${E(long(late.bed < 0 ? addDays(late.d, -1) : late.d))}.`);
      if (N.length >= 84) { const k = 28, d = med(b.slice(-k)) - med(b.slice(0, k)); if (Math.abs(d) >= 20) out.push(`You now go to bed <b>${dur(Math.abs(d))} ${d > 0 ? 'later' : 'earlier'}</b> than in the first of these rings.`); }
    }
    const we = W.filter(o => [0, 6].includes(day(o.d).getDay())), wd = W.filter(o => ![0, 6].includes(day(o.d).getDay())); if (we.length >= 6 && wd.length >= 14) { const d = med(we.map(o => o.wake)) - med(wd.map(o => o.wake)); if (Math.abs(d) >= 20) out.push(`On weekends you wake <b>${dur(Math.abs(d))} ${d > 0 ? 'later' : 'earlier'}</b>. Those are the small teeth on the edge of the night.`); }
    const T = L.filter(o => o.segs.some(s => !s.sleep)); if (T.length >= 14) { let best = null; for (let h = 5; h < 24; h++) { const c = {}; T.forEach(o => { const s = o.segs.find(x => !x.sleep && x.a <= h * 60 + 30 && x.b > h * 60 + 30); if (s) c[s.act] = (c[s.act] || 0) + 1; }); Object.keys(c).forEach(k => { if (!best || c[k] > best.n) best = { h, k, n: c[k] }; }); } if (best && best.n >= 7) out.push(`Your most settled hour is <b>${ck(best.h * 60)}</b>: ${E((actById(best.k) || {}).name || 'the same thing')} on ${best.n} of ${T.length} days.`); }
    return out.slice(0, 3);
  }
  function line(o, m) {
    const at = m == null ? null : o.segs.find(s => s.a <= m && s.b > m), p = []; if (m != null && (at || o.logged)) p.push(`<b>${ck(Math.floor(m / 10) * 10)}</b> ${at ? at.sleep ? 'asleep' : E((actById(at.act) || {}).name || 'busy') : 'awake'}`);
    if (o.mood != null) p.push(`mood ${o.mood}`); if (o.wake != null) p.push(o.bed != null ? `slept ${ck(o.bed)} to ${ck(o.wake)}` : `up at ${ck(o.wake)}`); return p.length ? p.join(' · ') : 'Nothing logged';
  }
  function say() {
    const t = $('.rg-say'), st = $('.rg-disc'); if (!t) return; const o = pick && G.L[pick.i]; el.classList.toggle('pick', !!o);
    if (o) { t.innerHTML = `<h3>${E(long(o.d))}</h3><p>${line(o, pick.m)}</p>`; $('.rg-mid').innerHTML = `<b style="color:${o.mood != null ? moodColor(o.mood) : INK}">${o.mood != null ? o.mood : '·'}</b><span>${o.mood != null ? 'mood' : ''}</span>`; st.setAttribute('aria-valuenow', pick.i + 1); st.setAttribute('aria-valuetext', long(o.d) + ', ' + line(o, null).replace(/<[^>]+>/g, '')); }
    else { const f = facts(); t.innerHTML = f.length ? f.map(x => `<p>${x}</p>`).join('') : '<p>Every ring is one day, the oldest in the middle. Noon is at the top, midnight at the bottom.</p><p>Add bed and wake times, or time blocks, and the nights appear as a dark bite.</p>'; st.setAttribute('aria-valuetext', cut().length + ' days'); }
    const b = $('[data-rg="see"]'); b.hidden = !o; $('[data-rg="share"]').hidden = !!o;
  }

  /* ---------- a picture to send: colours only, no words from the diary ---------- */
  async function share() {
    const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), L = cut(), n = L.filter(o => o.logged).length, F = (w, s) => `${w} ${s}px 'DM Sans', system-ui, sans-serif`;
    g.fillStyle = BG; g.fillRect(0, 0, W, H); g.fillStyle = INK; g.font = F(700, 70); g.fillText(`${n.toLocaleString()} ${n === 1 ? 'day' : 'days'} of my life.`, 72, 138); g.font = F(500, 32); g.fillStyle = 'rgba(246,241,230,.76)'; g.fillText('One ring each. Noon at the top, night at the bottom.', 72, 192);
    const S = 980, q = geo(S, L.length); g.save(); g.translate((W - S) / 2, 244); L.forEach((o, i) => ring(g, q.c, q.c, q.r0 + (i + 0.5) * q.step, wide(q.step), o, 1, view)); face(g, q, 'rgba(246,241,230,.62)'); g.restore();
    g.font = F(500, 28); g.fillStyle = 'rgba(246,241,230,.74)'; g.fillText(when(L), 72, H - 56); g.textAlign = 'right'; g.fillStyle = GOLD; g.font = F(700, 32); g.fillText('Daylog', W - 72, H - 78); g.font = F(500, 23); g.fillStyle = 'rgba(246,241,230,.74)'; g.fillText('free ' + getWhere(), W - 72, H - 46);
    const blob = await new Promise(r => c.toBlob(r, 'image/png')); if (!el) return; pic = blob;
    sheet(`<h3>Share your rings?</h3><img alt="${n} days as rings, colours only" src="${keep(URL.createObjectURL(blob))}"><p>Colours and dates only. Nothing you wrote is on it.</p><div class="rg-row"><button class="rg-b gold" data-rg="send">${icon('share', 18)} Share picture</button>${canVid() ? `<button class="rg-b" data-rg="film">${icon('video', 18)} Make a video</button>` : ''}<button class="rg-b" data-rg="unpic">Close</button></div>`);
  }
  let urls = []; const keep = u => { urls.push(u); return u; };
  const canVid = () => { try { if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream || !filmMime()) return false; if (!window.Capacitor) return true; const sp = Capacitor.Plugins && Capacitor.Plugins.DaylogShare; return !!(sp && typeof sp.shareFile === 'function'); } catch (e) { return false; } };
  /* 9:16, about eight seconds: the rings grow day by day, then the hand goes round once */
  function film() {
    const W = 720, H = 1280, L = cut(), n = L.filter(o => o.logged).length, S = 700, q = geo(S, L.length), F = (w, s) => `${w} ${s}px 'DM Sans', system-ui, sans-serif`, x = document.createElement('canvas'), dc = document.createElement('canvas'), mime = filmMime(), look = view; x.width = W; x.height = H; dc.width = dc.height = S; const g = x.getContext('2d'), d = dc.getContext('2d'), GROW = 5200, ALL = GROW + 2900, ox = (W - S) / 2, oy = 300; let mr, chunks = [], t = 0, last = 0, at = 0, seen = 0; face(d, q, 'rgba(246,241,230,.62)');
    try { mr = new MediaRecorder(x.captureStream(30), Object.assign({ videoBitsPerSecond: 5000000 }, mime ? { mimeType: mime } : {})); } catch (e) { toast('This phone cannot make videos here'); return; }
    const me = vid = { stop() { vid = null; try { mr.ondataavailable = null; mr.onstop = null; mr.stop(); } catch (e) {} } }; mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); }; sheet(`<h3>Making your video…</h3><div class="rg-vid"></div><p role="status">Keep Daylog open. <b class="rg-left"></b></p><button class="rg-b" data-rg="unpic">Cancel</button>`); $('.rg-vid').appendChild(x); mr.start(500);
    const frame = now => {
      if (vid !== me || !el) return; const dt = last ? Math.min(100, now - last) : 16; last = now; t += dt; const p = Math.min(1, Math.max(0, (t - 350) / GROW)), to = Math.round(L.length * (p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2)); while (at < to) { if (L[at].logged) seen++; ring(d, q.c, q.c, q.r0 + (at + 0.5) * q.step, wide(q.step), L[at], 1, look); at++; }
      g.fillStyle = BG; g.fillRect(0, 0, W, H); g.drawImage(dc, ox, oy); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = INK; g.font = F(700, 60); g.fillText(`${seen.toLocaleString()} ${seen === 1 ? 'day' : 'days'} of my life.`, W / 2, 168); g.font = F(500, 29); g.fillStyle = 'rgba(246,241,230,.78)'; g.fillText('One ring each. Noon at the top, night below.', W / 2, 222);
      const o = L[Math.max(0, at - 1)]; g.fillStyle = INK; if (p < 1) { g.font = F(700, 50); g.fillText(String(day(o.d).getDate()), W / 2, oy + q.c + 6); g.font = F(600, 24); g.fillText(fmtDate(day(o.d), { month: 'short' }), W / 2, oy + q.c + 38); } else { g.font = F(700, 44); g.fillText(String(n), W / 2, oy + q.c + 6); g.font = F(600, 24); g.fillText(n === 1 ? 'day' : 'days', W / 2, oy + q.c + 38); }
      const h = Math.min(1, Math.max(0, (t - 350 - GROW - 200) / 1900)); if (h > 0 && h < 1) { const a = Math.PI / 2 + (h < .5 ? 2 * h * h : 1 - Math.pow(-2 * h + 2, 2) / 2) * TAU; g.strokeStyle = GOLD; g.globalAlpha = Math.min(1, h * 10, (1 - h) * 10); g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2 + q.r0 * Math.cos(a), oy + q.c + q.r0 * Math.sin(a)); g.lineTo(W / 2 + (q.r1 + 14) * Math.cos(a), oy + q.c + (q.r1 + 14) * Math.sin(a)); g.stroke(); g.globalAlpha = 1; }
      g.font = F(500, 27); g.fillStyle = 'rgba(246,241,230,.74)'; g.fillText(when(L), W / 2, H - 190); g.font = F(700, 36); g.fillStyle = GOLD; g.fillText('Daylog', W / 2, H - 138); g.font = F(500, 25); g.fillStyle = 'rgba(246,241,230,.74)'; g.fillText('free ' + getWhere(), W / 2, H - 100); const l = $('.rg-left'); if (l) l.textContent = Math.max(0, Math.ceil((ALL - t) / 1000)) + ' s'; if (t < ALL) { requestAnimationFrame(frame); return; }
      mr.onstop = () => { if (vid !== me) return; vid = null; const blob = new Blob(chunks, { type: (mr.mimeType || mime || 'video/webm').split(';')[0] }); if (!blob.size) { ACT.unpic(); toast('The video came out empty. Try again.'); return; } mov = { blob, name: `daylog-rings.${/mp4/.test(blob.type) ? 'mp4' : 'webm'}` }; sheet(`<h3>Your video</h3><video src="${keep(URL.createObjectURL(blob))}" playsinline autoplay loop muted></video><div class="rg-row"><button class="rg-b gold" data-rg="sendfilm">${icon('share', 18)} Share video</button><button class="rg-b" data-rg="unpic">Close</button></div>`); }; mr.stop();
    }; requestAnimationFrame(frame);
  }
  async function sendFilm() { const { blob, name } = mov, sp = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.DaylogShare; if (sp && typeof sp.shareFile === 'function') { try { const r = await sp.shareFile({ base64: await blobToB64(blob), filename: name, mime: blob.type }); if (r && r.ok !== false) return; } catch (e) {} } try { const f = new File([blob], name, { type: blob.type }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } const a = Object.assign(document.createElement('a'), { href: keep(URL.createObjectURL(blob)), download: name }); document.body.appendChild(a); a.click(); a.remove(); }
  function sheet(html) { let x = $('.rg-pic'); if (!x) { x = document.createElement('div'); x.className = 'rg-pic'; x.setAttribute('role', 'group'); x.setAttribute('aria-label', 'Share your rings'); el.appendChild(x); } x.innerHTML = html; const f = x.querySelector('button'); if (f) f.focus({ preventScroll: true }); }

  /* ---------- the screen ---------- */
  function chrome() {
    const L = cut(), P = pages(), T = D.some(o => o.segs.some(s => !s.sleep)); $('.rg-when').textContent = when(L);
    const nav = $('.rg-nav'); nav.innerHTML = `${P > 1 ? `<button class="rg-b sq" data-rg="old" aria-label="The year before"${page >= P - 1 ? ' disabled' : ''}>${icon('chevL', 20)}</button>` : ''}${T ? `<div class="rg-seg" role="group" aria-label="Colour by"><button data-rg="mood" aria-pressed="${view === 'mood'}">Mood</button><button data-rg="time" aria-pressed="${view === 'time'}">What you did</button></div>` : ''}${P > 1 ? `<button class="rg-b sq" data-rg="new" aria-label="The year after"${page ? '' : ' disabled'}>${icon('chevR', 20)}</button>` : ''}`; nav.hidden = !nav.innerHTML;
    const st = $('.rg-disc'); st.setAttribute('aria-valuemax', L.length); st.setAttribute('aria-valuenow', L.length);
  }
  function hit(ev) {
    const b = $('.rg-disc').getBoundingClientRect(), x = ev.clientX - b.left - b.width / 2, y = ev.clientY - b.top - b.height / 2, r = Math.hypot(x, y); if (!G || !grown) return;
    if (r < G.r0 * 0.8) { if (pick) { pick = null; over(); say(); $('.rg-mid').innerHTML = total(); } return; }
    const i = Math.max(0, Math.min(G.L.length - 1, Math.floor((r - G.r0) / G.step))), m = ((Math.atan2(y, x) - Math.PI / 2) / TAU * 1440 + 2880) % 1440; if (pick && pick.i !== i && G.step > 3) buzz(3); pick = { i, m }; over(); say();
  }
  const ACT = { close: () => close(), share: () => share(), see: () => { const d = G.L[pick.i].d; close(); if (window.Dial && Dial.wallClose) try { Dial.wallClose(); } catch (e) {} dayOpen(d); }, old: () => { page++; chrome(); grow(); }, new: () => { page--; chrome(); grow(); }, mood: () => { view = 'mood'; chrome(); grow(); }, time: () => { view = 'time'; chrome(); grow(); }, unpic: () => { if (vid) vid.stop(); const p = $('.rg-pic'); if (p) p.remove(); const b = $('[data-rg="share"]'); if (b) b.focus({ preventScroll: true }); }, send: async () => { if (await deliverCard(pic, 'daylog-rings.png') === 'viewer') toast('Press and hold the picture to save it.'); }, film: () => film(), sendfilm: () => sendFilm() };
  function onKey(ev) {
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); goBack(); return; }
    if (ev.key === 'Tab') { const f = [...($('.rg-pic') || el).querySelectorAll('button:not([hidden]):not([disabled]), [tabindex="0"]')].filter(x => x.offsetParent !== null || x === document.activeElement), i = f.indexOf(document.activeElement); if (ev.shiftKey && i <= 0) { ev.preventDefault(); f[f.length - 1].focus(); } else if (!ev.shiftKey && i === f.length - 1) { ev.preventDefault(); f[0].focus(); } return; }
    const k = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 7, PageDown: -7, Home: -1e6, End: 1e6 }[ev.key]; if (!k || !grown || !ev.target.closest('.rg-disc')) return; ev.preventDefault(); const n = G.L.length; pick = { i: Math.max(0, Math.min(n - 1, (pick ? pick.i : n) + k)), m: pick ? pick.m : null }; over(); say();
  }
  let sz = 0; const onSize = () => { clearTimeout(sz); sz = setTimeout(() => { if (el && $('.rg-disc').clientWidth !== (G || {}).S) grow(); }, 160); };
  function open() {
    if (el) return; D = read(); if (!D.length) { toast('Your first ring appears here once a day is logged'); return; } back = document.activeElement; page = 0; pick = null; G = null; grown = false; view = 'mood';
    el = document.createElement('div'); el.id = 'rg'; el.className = 'rg'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Your days as rings');
    el.innerHTML = `<div class="rg-top"><div><h2>Your days as rings</h2><p class="rg-when"></p></div><button class="rg-x" data-rg="close" aria-label="Close">${icon('x', 20)}</button></div>
      <div class="rg-disc" role="slider" tabindex="0" aria-label="Your days, one ring each" aria-valuemin="1" aria-valuemax="1" aria-valuenow="1"><canvas class="a" aria-hidden="true"></canvas><canvas class="b" aria-hidden="true"></canvas><i class="rg-hand" aria-hidden="true"></i><div class="rg-mid" aria-hidden="true"></div></div>
      <div class="rg-low"><div class="rg-nav"></div><div class="rg-say" aria-live="polite"></div><div class="rg-act"><button class="rg-b gold" data-rg="see" hidden>Open this day</button><button class="rg-b gold" data-rg="share">${icon('share', 18)} Share this picture</button></div></div>`;
    document.body.appendChild(el); document.documentElement.classList.add('rg-open'); el.addEventListener('click', ev => { const b = ev.target.closest('[data-rg]'); if (!b) return; ev.stopPropagation(); buzz(8); ACT[b.dataset.rg](); }); el.addEventListener('keydown', onKey);
    const st = $('.rg-disc'); let down = false; st.addEventListener('pointerdown', ev => { down = true; try { st.setPointerCapture(ev.pointerId); } catch (e) {} hit(ev); }); st.addEventListener('pointermove', ev => { if (down || ev.pointerType === 'mouse') hit(ev); }); ['pointerup', 'pointercancel'].forEach(k => st.addEventListener(k, () => { down = false; }));
    addEventListener('resize', onSize); chrome(); $('.rg-x').focus({ preventScroll: true }); requestAnimationFrame(() => { if (!el) return; el.classList.add('on'); grow(); });
  }
  function close() { if (!el) return; if (vid) vid.stop(); urls.forEach(u => URL.revokeObjectURL(u)); urls = []; cancelAnimationFrame(raf); turn++; removeEventListener('resize', onSize); const x = el; el = null; G = null; document.documentElement.classList.remove('rg-open'); x.classList.remove('on'); setTimeout(() => x.remove(), 240); if (back && back.isConnected) try { back.focus({ preventScroll: true }); } catch (e) {} }
  function goBack() { if (!el) return false; if ($('.rg-pic')) { ACT.unpic(); return true; } if (pick) { pick = null; over(); say(); $('.rg-mid').innerHTML = total(); return true; } close(); return true; }
  return { open, close, back: goBack, isOpen: () => !!el, _: { read, facts, share, line, ck, at: (i, m) => { pick = { i, m }; over(); say(); }, st: () => ({ n: G && G.L.length, grown, pick, page, pages: D && pages(), step: G && G.step }) } };
})();
