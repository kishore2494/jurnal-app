/* Meaning (Settings ▸ Labs, off): Daylog reads your own words by what they mean, on this phone.
   A small language model (words.js, words-worker.js, one file of about 20 MB) turns a sentence into 384 numbers; sentences
   that mean the same get close numbers. Everything here is that one trick:
     search by meaning · the same thought in other words · your own answer from last time · a tag you already use ·
     three words for a feeling · "make it a task" · "did it happen?" · a good day of yours on a hard day · what you write about
   Rules: it finds and offers, the person decides. It never says how somebody feels, never judges, never advises.
   A sentence with crisis words (rtHard) is never read. Nothing is sent: the only network use is fetching the model file.
   What is kept: dp.mind (which model, on this phone only) and a small database of numbers per sentence (daylog-mind), both
   rebuilt from your entries at any time, never in a backup or a sync, and deleted when this is switched off. Your own
   answers (Did it happen, Fits, Not me) are words in dp.thoughts, so a new model changes nothing about them.
   A new model: see check() below. The plan is in the wiki, small-ai-models.md. */
(() => {
  'use strict';
  const CACHE = 'daylog-model-1', DBN = 'daylog-mind', DAY = 864e5;
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const BASE = new URL((local && localStorage.getItem('dp.mindBase')) || '../daylog-models/', document.baseURI).href;
  const S = () => { const v = safeParse(localStorage.getItem('dp.mind'), {}); return v && typeof v === 'object' ? v : {}; };
  const put = o => { const s = Object.assign(S(), o); Object.keys(s).forEach(k => s[k] == null && delete s[k]); safeSet('dp.mind', JSON.stringify(s)); };
  const on = () => !!S().on, ready = () => on() && !!S().id && !S().off;
  const can = () => typeof Worker === 'function' && typeof caches !== 'undefined' && typeof indexedDB !== 'undefined' && !!(self.crypto && crypto.subtle);
  let note = '';   // what the Labs row says while it works
  const say = t => { if (t === note) return; note = t; const el = document.getElementById('mind-sub'); if (el) el.textContent = subText(); };

  /* ---------- the worker: one per model, ended after a quiet minute ---------- */
  const W = {};
  function worker(m) {   // m: { id, parts }
    let w = W[m.id]; if (w) return w;
    const wk = new Worker('words-worker.js?v=' + APP_VERSION.slice(1)), wait = new Map(); let n = 0;
    w = W[m.id] = { head: null, ask(o) { clearTimeout(w.t); return new Promise((ok, no) => { const k = ++n; wait.set(k, [ok, no]); wk.postMessage(Object.assign({ k }, o)); }); }, end() { clearTimeout(w.t); wk.terminate(); delete W[m.id]; wait.forEach(x => x[1](new Error('ended'))); wait.clear(); } };
    wk.onmessage = e => { const d = e.data, x = wait.get(d.k); wait.delete(d.k); if (!wait.size) w.t = setTimeout(() => w.end(), 60000); if (x) d.err ? x[1](new Error(d.err)) : x[0](d); };
    wk.onerror = e => { if (e.preventDefault) e.preventDefault(); w.end(); };
    w.up = w.ask({ load: { cache: CACHE, parts: m.parts } }).then(d => { w.head = d.head; return w; });
    w.up.catch(e => { if (W[m.id] === w) w.end(); if (/^(missing|not a model file)$/.test(e.message)) lost(m.id); });
    return w;
  }
  const up = m => worker(m).up, cur = () => { const s = S(); return { id: s.id, parts: s.parts || [] }; };
  async function numbers(m, texts) { const w = await up(m), D = w.head.dim, d = await w.ask({ vec: texts.map(plain) }); return texts.map((_, i) => d.v.slice(i * D, i * D + D)); }
  const plain = t => t.normalize('NFC').replace(/#[\p{L}\p{M}\p{N}_-]+/gu, m => m.slice(1).replace(/[_-]/g, ' '));   // a #tag is read as its words
  function near(a, b) { let s = 0, x = 0, y = 0; for (let k = 0; k < a.length; k++) { s += a[k] * b[k]; x += a[k] * a[k]; y += b[k] * b[k]; } return s / Math.sqrt(x * y || 1); }
  const head = async () => (await up(cur())).head;

  /* ---------- the numbers, kept per sentence (not per day: an edit reads only what changed) ---------- */
  let dbP = null; const mem = {};   // model id -> Map(sentence key -> numbers)
  function db() { return dbP || (dbP = new Promise((ok, no) => { const r = indexedDB.open(DBN, 1); r.onupgradeneeded = () => r.result.createObjectStore('v'); r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); dbP = null; Object.values(W).forEach(w => w.end()); Object.keys(mem).forEach(k => delete mem[k]); }; ok(r.result); }; r.onerror = () => { dbP = null; no(r.error); }; })); }   // onversionchange: another tab deletes everything, so this one lets go too
  const tx = async (mode, f) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('v', mode), r = f(t.objectStore('v')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); }); };
  const range = id => IDBKeyRange.bound(id + '|', id + '|\uffff');
  async function kept(id) { if (mem[id]) return mem[id]; const [k, v] = await Promise.all([tx('readonly', s => s.getAllKeys(range(id))), tx('readonly', s => s.getAll(range(id)))]); const m = new Map(); k.forEach((x, i) => m.set(x.slice(id.length + 1), v[i])); return mem[id] || (mem[id] = m); }
  function key(t) { let a = 0xdeadbeef, b = 0x41c6ce57; t = t.toLowerCase(); for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return ((b >>> 0) * 4294967296 + (a >>> 0)).toString(36); }

  /* ---------- your words, cut into sentences ---------- */
  function pieces(text) {
    const t = String(text || '').replace(/(^|\n[ \t]*\n)[ \t]*From my old sheets:[\s\S]*?(?=\n[ \t]*\n|$)/g, '\n').replace(/^[ \t]*Activities:.*$/gm, '').replace(/(?:https?:\/\/|www\.)\S+/gi, ' ')
      .replace(/^[ \t]*(?:[-•*][ \t]*)?(?:[\p{L}\p{M}\p{N}'’]+[ \t]+){0,3}[\p{L}\p{M}\p{N}'’]+[ \t]*:(?!\d)/gmu, ' ');
    const out = [];
    for (const line of t.split(/\n+/)) { let first = out.length; for (let s of line.match(/[^.!?।…]+[.!?।…]*/g) || []) {
      s = s.replace(/\s+/g, ' ').trim(); const w = s.split(' ').filter(x => /[\p{L}\p{N}]/u.test(x)); if (!w.length) continue;
      if (w.length < 3 && out.length > first && out[out.length - 1].split(' ').length < 25) { out[out.length - 1] += ' ' + s; continue; }
      while (s.split(' ').length > 40) { const a = s.split(' '); let c = a.slice(0, 40).join(' ').lastIndexOf(','); if (c < 60) c = a.slice(0, 40).join(' ').length; out.push(s.slice(0, c).trim()); s = s.slice(c + 1).trim(); }
      if (s) out.push(s);
    } }
    return out.filter(s => !rtHard(s) && /[\p{L}\p{M}]{2}/u.test(s));
  }
  let _src = null, _srcRev = '';
  function mine() {   // [{ src, d, f, id, s: [sentence…] }], newest first; samples are not yours
    const rev = _lsRev + '|' + todayStr(); if (_src && _srcRev === rev) return _src;
    const out = [], add = (o, text) => { const s = pieces(text); if (s.length) out.push(Object.assign(o, { s })); }, e = DB.entries();
    Object.keys(e).sort().reverse().forEach(d => { const en = e[d]; if (en && !en.sample) ['journal', 'wentWell', 'win', 'improve', 'weekWins', 'weekFocus'].forEach(f => { if (typeof en[f] === 'string') add({ src: 'log', d, f }, en[f]); }); });
    DB.notes().forEach(n => n && !n.sample && add({ src: 'note', d: String(n.created || '').slice(0, 10), id: n.id }, n.text));
    memList().forEach(m => !m.sample && add({ src: 'mem', d: memDate(m), id: m.id }, [m.title, ...(m.blocks || []).map(b => b && b.text)].filter(x => typeof x === 'string').join('\n')));
    out.sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : 0); _srcRev = rev; return (_src = out);
  }

  /* ---------- reading: newest first, small steps, only while Daylog is open ---------- */
  let reading = null;
  const asleep = ms => new Promise(r => setTimeout(r, ms));
  async function lowBattery() { try { const b = await navigator.getBattery(); return !b.charging && b.level < .2; } catch (e) { return false; } }
  function read() { if (!ready() || reading) return reading; reading = (async () => { try { const s = S(); if (s.next) await readAll(s.next, true); else await readAll(cur(), false); } catch (e) { say(''); } finally { reading = null; } })(); return reading; }
  async function readAll(m, isNext) {
    const have = await kept(m.id), all = []; const seen = new Set();
    mine().forEach(x => x.s.forEach(t => { const k = key(t); if (!seen.has(k)) { seen.add(k); if (!have.has(k)) all.push([k, t]); } }));
    const total = seen.size;
    for (let i = 0; i < all.length;) {
      if (document.hidden || !on() || await lowBattery()) { say(''); return; }
      const step = all.slice(i, i + 8), v = await numbers(m, step.map(x => x[1]));
      await tx('readwrite', s => { step.forEach(([k], j) => s.put(v[j], m.id + '|' + k)); }); step.forEach(([k], j) => have.set(k, v[j])); i += step.length;
      if (all.length > 24) say(`Reading your entries: ${Math.floor((total - all.length + i) / total * 100)}%`);
      await asleep(20);
    }
    const old = [...have.keys()].filter(k => !seen.has(k)); if (old.length) { await tx('readwrite', s => { old.forEach(k => s.delete(m.id + '|' + k)); }); old.forEach(k => have.delete(k)); }   // sentences you deleted
    if (isNext) await swap(m);
    say('');
  }

  /* ---------- the model file: models.json says which one ----------
     { "words": { id, file, parts: [[bytes, sha256]…], minApp, test: [[a, b, c]…] }, "off": false }
     A new model is fetched on Wi-Fi in pieces of 4 MB, each checked against its fingerprint. It must first pass its own test on
     this phone (a closer to b than to c), then it reads your entries in the background while the old one keeps answering, and only then
     takes over. A broken or half-fetched model never does. Going back = models.json names the older one again. "off" stops
     everything on every phone without a new version of the app. */
  const wifi = () => { const c = navigator.connection; return !c || (!c.saveData && c.type !== 'cellular'); };
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  let busy = false;
  async function check(tapped) {
    const s = S(); if (!s.on || busy || !navigator.onLine) return; if (!tapped && (s.id || s.wait || s.bad) && Date.now() - (s.seen || 0) < DAY) return;
    busy = true;
    try {
      const r = await fetch(BASE + 'models.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('list ' + r.status);
      const j = await r.json(), w = j && j.words; put({ seen: Date.now(), off: j && j.off ? 1 : null }); if (!w || j.off) return;
      if (w.id === s.id) { if (s.next) { const n = s.next; put({ next: null }); await drop(n.id, n.parts); } return; }
      if ((w.minApp || 0) > +APP_VERSION.slice(1)) return; if (s.next && s.next.id === w.id) return; if (s.bad === w.id && s.tries > 2 && !tapped) return;
      if (!tapped && !wifi()) return;
      await get(w);
    } catch (e) { say(tapped || !S().id ? 'Could not fetch it. It tries again when you are online.' : ''); } finally { busy = false; }
  }
  async function get(w) {
    const c = await caches.open(CACHE), total = w.parts.reduce((a, p) => a + p[0], 0), urls = w.parts.map((_, i) => BASE + w.file + '.' + i); let got = 0;
    for (let i = 0; i < urls.length; i++) {
      if (!(await c.match(urls[i]))) {
        let buf; for (let n = 0; ; n++) try { const r = await fetch(urls[i], { cache: 'no-store' }); if (!r.ok) throw new Error('part ' + r.status); buf = await r.arrayBuffer(); if (hex(await crypto.subtle.digest('SHA-256', buf)) !== w.parts[i][1]) throw new Error('part does not match'); break; } catch (e) { if (n >= 2 || !on()) throw e; await asleep(1500 * (n + 1)); }
        if (!on()) return; await c.put(urls[i], new Response(buf));
      }
      got += w.parts[i][0]; say(`Fetching: ${Math.round(got / 1e6)} of ${Math.round(total / 1e6)} MB`);
    }
    const m = { id: w.id, parts: urls }; let fine = false, tries = (S().bad === w.id ? S().tries || 0 : 0) + 1;
    try { const t = (w.test || []).flat(), v = t.length ? await numbers(m, t) : []; fine = true; for (let i = 0; i < v.length; i += 3) if (near(v[i], v[i + 1]) <= near(v[i], v[i + 2])) fine = false; if (!fine) tries = 3; } catch (e) { fine = false; }   // a wrong answer is final, a hiccup gets three days
    if (!fine) { put({ bad: w.id, tries }); await drop(m.id, urls); say(S().id ? '' : 'It does not run on this phone. Nothing else changes.'); return; }
    if (S().id) { put({ next: m }); read(); return; }
    put({ id: m.id, parts: urls, bad: null, tries: null, wait: null }); say(''); renderSettingsIfShown(); read();
  }
  async function swap(m) { const s = S(), old = { id: s.id, parts: s.parts || [] }; put({ id: m.id, parts: m.parts, next: null }); if (old.id && old.id !== m.id) await drop(old.id, old.parts); }
  async function drop(id, parts) { if (W[id]) W[id].end(); delete mem[id]; const keep = new Set([...(S().parts || []), ...((S().next || {}).parts || [])]); const c = await caches.open(CACHE); for (const u of parts || []) if (!keep.has(u)) await c.delete(u); await tx('readwrite', s => s.delete(range(id))); }
  // The browser cleared the file (Safari does after some weeks, any browser when the phone is full): fetch it again, but at most
  // once a day on its own. The numbers of your sentences may still be there, they are kept under the model's id.
  async function lost(id) {
    const s = S(); if (s.next && s.next.id === id) return put({ next: null }); if (s.id !== id) return;
    const again = Date.now() - (s.lost || 0) < DAY; put({ id: null, parts: null, next: null, lost: Date.now(), wait: again ? 1 : null, seen: again ? Date.now() : null }); renderSettingsIfShown(); try { await caches.delete(CACHE); } catch (e) {} if (!again) setTimeout(() => check(), 1000);
  }
  async function forget() { note = ''; Object.values(W).forEach(w => w.end()); Object.keys(mem).forEach(k => delete mem[k]); try { (await db()).close(); } catch (e) {} dbP = null; try { indexedDB.deleteDatabase(DBN); } catch (e) {} try { await caches.delete(CACHE); } catch (e) {} }
  /* ---------- 1. search by meaning ---------- */
  const cut = (h, k, d) => h.cut && h.cut[k] != null ? h.cut[k] : d;
  const E = t => escapeHtml(t), short = (t, n) => t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t;
  async function best(v, h, min, skip) {   // the closest sentence of every entry, closest entry first
    const K = await kept(S().id), out = [];
    mine().forEach(x => { if (skip && skip(x)) return; let c = -1, t = ''; x.s.forEach(q => { const y = K.get(key(q)); if (!y) return; const n = near(v, y); if (n > c) { c = n; t = q; } }); if (c >= min) out.push({ src: x.src, d: x.d, id: x.id, t, c }); });
    return out.sort((a, b) => b.c - a.c);
  }
  async function search(q) { const h = await head(), [v] = await numbers(cur(), [q]); return best(v, h, cut(h, 'search', .4)); }
  let sT = 0, sN = 0;
  function onSearch(q) {
    clearTimeout(sT); const n = ++sN; q = String(q || '').trim(); if (!ready() || q.length < 3 || q[0] === '#' || rtHard(q)) return;
    sT = setTimeout(async () => { try {
      const r = await search(q), box = document.getElementById('search-results'); if (n !== sN || !box) return;
      const words = searchWords(q), seen = new Set(); let old = document.getElementById('search-mean'); if (old) old.remove();
      const rows = r.filter(x => { const k = x.src + (x.id || x.d); if (seen.has(k)) return false; seen.add(k); return !words.every(w => x.t.toLowerCase().includes(w)); }).slice(0, 12); if (!rows.length) return;
      const el = document.createElement('div'); el.id = 'search-mean'; el.className = 'card mind-s';
      el.innerHTML = `<h2>Close in meaning</h2>` + rows.map(x => `<div class="sr-row" data-sr="${x.src === 'mem' ? 'memory' : x.src}"${x.src === 'log' ? ` data-d="${x.d}"` : ''}${x.id ? ` data-id="${E(x.id)}"` : ''}><span class="sr-when">${E(prettyDate(x.d).replace(/, \d{4}$/, ''))}</span><span class="sr-snip">${E(short(x.t, 130))}</span></div>`).join('');
      const none = box.querySelector('.empty'); if (none) none.remove(); box.appendChild(el);
    } catch (e) {} }, 350);
  }

  /* ---------- 2. the same thought in other words ---------- */
  function group(V, min, gap, trim) {   // joins the two closest groups until nothing is closer than min, then keeps only groups that stand apart
    const n = V.length, M = V.map(a => V.map(b => near(a, b))), C = V.map((_, i) => [i]), z = V.map(() => 1), on = new Set(C.keys());
    for (;;) { let b = min, x = -1, y = -1; for (const i of on) for (const j of on) if (j > i && M[i][j] > b) { b = M[i][j]; x = i; y = j; } if (x < 0) break;
      for (const k of on) if (k !== x && k !== y) M[x][k] = M[k][x] = (M[x][k] * z[x] + M[y][k] * z[y]) / (z[x] + z[y]); z[x] += z[y]; C[x] = C[x].concat(C[y]); on.delete(y); }
    const N = V.map(a => V.map(b => near(a, b))), own = (c, i) => c.reduce((s, j) => s + (j === i ? 0 : N[i][j]), 0) / (c.length - 1), mean = a => a.reduce((s, x) => s + x, 0) / a.length;
    return [...on].map(i => C[i]).filter(c => c.length > 2).map(c => {
      const o = c.map(i => own(c, i)), m = mean(o); c = c.filter((_, k) => o[k] >= m * (trim || 0)); if (c.length < 3) return null;   // a line that hangs on loosely goes
      const inn = mean(c.map(i => own(c, i))), rest = V.map((_, i) => i).filter(i => !c.includes(i)).map(i => mean(c.map(j => N[i][j]))).sort((a, b) => b - a).slice(0, 5);
      if (gap && rest.length && inn - mean(rest) < gap) return null;   // no closer to each other than to the next best lines: not a thought of its own
      return { c, mid: c.map(i => [i, own(c, i)]).sort((a, b) => b[1] - a[1])[0][0] };
    }).filter(Boolean);
  }
  async function thoughts() {   // [{ say, days: [{ d, t }], fit }]
    const h = await head(), K = await kept(S().id), t0 = todayStr(), win = n => mine().filter(x => x.src === 'log' && x.f === 'journal' && x.d <= t0 && x.d > addDays(t0, -n));
    let src = win(30); if (new Set(src.map(x => x.d)).size < 8) src = win(90); if (new Set(src.map(x => x.d)).size < 8) return [];
    const L = []; src.forEach(x => x.s.forEach(t => { const v = K.get(key(t)); if (v && L.length < 320 && t.split(' ').length > 2) L.push({ d: x.d, t, v }); }));
    const marks = rtList().filter(x => x.id.slice(0, 2) === 'm:' && x.say && x.fit), mv = marks.length ? await numbers(cur(), marks.map(x => x.say)) : [], byWord = rtFind(DB.entries(), t0, rtMarks()).items;
    return group(L.map(x => x.v), cut(h, 'same', .5), cut(h, 'gap', 0), cut(h, 'trim', 0)).map(g => {
      const m = L[g.mid], by = new Map(); g.c.forEach(i => { if (!by.has(L[i].d)) by.set(L[i].d, L[i].t); }); const days = [...by].map(([d, t]) => ({ d, t })).sort((a, b) => a.d < b.d ? 1 : -1);
      let fit = 0, c = cut(h, 'same', .5); mv.forEach((v, i) => { const n = near(v, m.v); if (n > c) { c = n; fit = +marks[i].fit; } }); return { say: m.t, days, fit };
    }).filter(g => g.days.length >= 3 && g.fit >= 0 && !byWord.some(w => g.days.filter(x => w.days.includes(x.d)).length >= g.days.length * .7)).sort((a, b) => b.fit - a.fit || b.days.length - a.days.length).slice(0, 4);
  }
  async function onThoughts() {
    onAreas();
    const el = document.getElementById('mind-rt'); if (!el || !ready()) return;
    try { const g = await thoughts(), now = document.getElementById('mind-rt'); if (!now) return; const none = document.getElementById('rt-none'); if (none) none.hidden = g.length > 0;
      now.innerHTML = g.length ? `<h3 class="mind-h">Said in different words <span class="hint">found by a small language model on this phone</span></h3>` + g.map(x => `<details class="mind-g"><summary><b>“${E(short(x.say.replace(/[.!।]+$/, ''), 70))}”</b>${x.fit > 0 ? ' <i class="rt-fit">Fits</i>' : ''}<span class="rt-n">${x.days.length} days</span></summary>
        ${x.days.slice(0, 8).map(y => `<button type="button" class="th-mention" data-th-day="${y.d}"><span class="th-d">${E(prettyDate(y.d))}</span><span class="th-t">${E(short(y.t, 140))}</span></button>`).join('')}
        <div class="mind-q"><span class="hint">Is this one thought of yours?</span><button type="button" class="btn btn-ghost" data-mind-fit="1" data-t="${E(x.say)}">Fits</button><button type="button" class="btn btn-ghost" data-mind-fit="-1" data-t="${E(x.say)}">Not me</button></div></details>`).join('') : ''; } catch (e) {}
  }

  /* ---------- 3. your own answer from last time, when the words are different ---------- */
  async function back(text, day) {
    const list = rtList(), off = rtMarks(list), own = pieces(text); if (!own.length || rtHard(text)) return null; const h = await head(), ents = DB.entries(), min = cut(h, 'same', .5) + .05;
    const V = await numbers(cur(), own); let r = null; const seen = new Set();
    for (const a of list.filter(x => x.key && x.t && x.d && x.d < day && !(off[x.key] < 0)).sort((x, y) => x.d < y.d ? 1 : -1).slice(0, 40)) {
      if (seen.has(a.key)) continue; seen.add(a.key); const was = [];
      for (const d of Object.keys(ents).filter(d => d <= a.d && ents[d] && !ents[d].sample).sort().reverse().slice(0, 60)) { pieces(ents[d].journal).forEach(s => { if (was.length < 5 && rtAt(s, a.key)) was.push(s); }); if (was.length >= 5) break; }
      if (!was.length) continue; const w = await numbers(cur(), was); V.forEach((v, i) => { const c = w.reduce((s, y) => s + near(v, y), 0) / w.length; if (c > min && (!r || c > r.c)) r = { c, key: a.key, say: own[i], d: a.d, t: a.t }; });
    }
    return r;
  }

  /* ---------- 4. one quiet line under the journal: a feeling, a tag of yours, a task, a worry ---------- */
  const dotp = (w, v, n) => { let s = 0; for (let k = 0; k < v.length; k++) s += w[k] * v[k]; return s / n; };
  function ask(head2, v) { let n = 0; for (const x of v) n += x * x; n = Math.sqrt(n) || 1; return head2.w.map((w, i) => dotp(w, v, n) + head2.b[i]); }
  const soft = a => { const m = Math.max(...a), e = a.map(x => Math.exp(x - m)), s = e.reduce((x, y) => x + y, 0); return e.map(x => x / s); };
  const script = t => /[\u0b80-\u0bff]/.test(t) ? 'ta' : /[\u0900-\u097f]/.test(t) ? 'hi' : 'en';
  async function offers(text, day) {
    const own = pieces(text), h = await head(), out = []; if (!own.length || rtHard(text) || own.join(' ').split(' ').length < 4) return out; const V = await numbers(cur(), own), low = text.toLowerCase(), has = tagsIn(text);
    if (h.kind) { let w = null, t = null; own.forEach((s, i) => { const p = soft(ask(h.kind, V[i])), a = p[h.kind.labels.indexOf('worry')], b = p[h.kind.labels.indexOf('todo')]; if (a > h.kind.cut.worry && (!w || a > w.p)) w = { p: a, s }; if (b > h.kind.cut.todo && (!t || b > t.p)) t = { p: b, s }; });
      const known = rtList().filter(x => x.w).map(x => x.w), tasks = DB.tasks().map(x => x.text);
      if (w && !known.includes(w.s)) out.push({ k: 'worry', s: w.s }); if (t && !tasks.includes(t.s.replace(/[.!]+$/, ''))) out.push({ k: 'todo', s: t.s.replace(/[.!]+$/, '') }); }
    const count = {}, e = DB.entries(); Object.keys(e).forEach(d => { if (d !== day && e[d] && !e[d].sample) new Set(tagsIn(e[d].journal || '')).forEach(t => { (count[t] = count[t] || []).push(d); }); });
    const K = await kept(S().id), by = new Map(mine().filter(x => x.src === 'log' && x.f === 'journal').map(x => [x.d, x])); let tag = null;
    Object.keys(count).filter(t => count[t].length > 2 && !has.includes(t)).sort((a, b) => count[b].length - count[a].length).slice(0, 25).forEach(t => { const w = t.replace(/^#/, '').toLowerCase(), all = []; count[t].slice(-20).forEach(d => ((by.get(d) || {}).s || []).forEach(s => { if (s.toLowerCase().includes(w)) { const v = K.get(key(s)); if (v) V.forEach(x => all.push(near(x, v))); } })); all.sort((a, b) => b - a); if (all.length < 3) return; const c = (all[0] + all[1] + all[2]) / 3; if (c > cut(h, 'tag', .55) && (!tag || c > tag.c)) tag = { k: 'tag', s: t[0] === '#' ? t : '#' + t, c }; });
    if (tag) out.push(tag);
    if (h.feel) { const lang = script(text), names = (h.feel.say[lang] || h.feel.say.en), flat = Object.values(h.feel.say).flat(); if (!flat.some(x => low.includes('#' + x))) { const m = new Float32Array(V[0].length); V.forEach(v => { let n = 0; for (const x of v) n += x * x; n = Math.sqrt(n); v.forEach((x, k) => { m[k] += x / n; }); }); const all = ask(h.feel, m).map((x, i) => [x, i]).sort((a, b) => b[0] - a[0]), sd = h.feel.side || [], s0 = (all.map(x => sd[x[1]]).find(x => x)) || 0, p = all.filter(x => !sd[x[1]] || sd[x[1]] === s0).slice(0, 3); out.push({ k: 'feel', s: p.map(x => names[x[1]]) }); } }
    const good = await goodDay(V, day); if (good) out.push(good);
    return out;
  }
  async function goodDay(V, day) {   // on a day you marked low: your own words from a day you marked high, the one closest to what you wrote
    const e = DB.entries(), low = +(e[day] || {}).mood; if (!(low >= 1 && low <= 4)) return null; const K = await kept(S().id); let r = null;
    mine().forEach(x => { if (x.src !== 'log' || x.d >= day || !['journal', 'wentWell', 'win'].includes(x.f) || !(+(e[x.d] || {}).mood >= 8)) return; x.s.forEach(t => { const y = K.get(key(t)); if (!y || t.split(' ').length < 4) return; const c = V.reduce((m, v) => Math.max(m, near(v, y)), -1); if (!r || c > r.c) r = { k: 'good', s: t, d: x.d, c }; }); });
    return r;
  }

  /* ---------- 4b. what you write about: ten areas of life, without tagging ---------- */
  async function areas() {   // [{ say, days: [{ d, t }], on, off }]
    const h = await head(); if (!h.area) return []; const K = await kept(S().id), t0 = todayStr(), e = DB.entries(), by = {}, all = new Set();
    mine().filter(x => x.src === 'log' && x.d <= t0 && x.d > addDays(t0, -30) && ['journal', 'wentWell', 'win', 'improve'].includes(x.f)).forEach(x => { const vs = x.s.map(s => K.get(key(s))).filter(Boolean); if (!vs.length) return; all.add(x.d); const m = new Float32Array(vs[0].length); vs.forEach(v => { let n = 0; for (const y of v) n += y * y; n = Math.sqrt(n) || 1; v.forEach((y, k) => { m[k] += y / n; }); }); ask(h.area, m).forEach((p, i) => { if (p > h.area.cut[i]) (by[i] = by[i] || new Map()).set(x.d, x.s[0]); }); });
    if (all.size < 7) return []; const avg = ds => { const a = ds.map(d => +(e[d] || {}).mood).filter(x => x >= 1); return a.length >= 3 ? a.reduce((x, y) => x + y, 0) / a.length : null; };
    return Object.keys(by).map(i => { const ds = [...by[i].keys()].sort().reverse(); return { say: h.area.say[i], days: ds.map(d => ({ d, t: by[i].get(d) })), on: avg(ds), off: avg([...all].filter(d => !by[i].has(d))), of: all.size }; }).filter(x => x.days.length >= 3).sort((a, b) => b.days.length - a.days.length).slice(0, 6);
  }
  async function onAreas() {
    const el = document.getElementById('mind-area'); if (!el || !ready()) return;
    try { const a = await areas(), now = document.getElementById('mind-area'); if (!now) return; const f = v => (Math.round(v * 10) / 10).toFixed(1);
      now.innerHTML = a.length < 2 ? '' : `<div class="card"><h2>What you write about <span class="hint">last 30 days</span></h2>` + a.map(x => `<details class="mind-g"><summary><b>${E(x.say)}</b><span class="rt-n">${x.days.length} of ${x.of} days</span></summary><span class="mind-bar" aria-hidden="true"><i style="width:${Math.round(x.days.length / x.of * 100)}%"></i></span>${x.on && x.off ? `<span class="hint">Mood ${f(x.on)} on those days, ${f(x.off)} on the others</span>` : ''}
        ${x.days.slice(0, 8).map(y => `<button type="button" class="th-mention" data-th-day="${y.d}"><span class="th-d">${E(prettyDate(y.d))}</span><span class="th-t">${E(short(y.t, 140))}</span></button>`).join('')}</details>`).join('') + `<div class="hint">Sorted by a small language model on this phone. It can be wrong, and a pattern is not a cause.</div></div>`; } catch (e) {}
  }

  const hush = () => S().hush === todayStr();
  async function onWrite(t, day) {   // when you leave the journal box, never while you type
    const box = t.parentElement && t.parentElement.querySelector('[data-mind-line]'); if (!box || !ready() || hush()) return; const text = t.value; if (box._t === text) return; box._t = text;
    try { const o = await offers(text, day); if (box._t !== text) return; const c = [];
      // the page may have been drawn again while the model was reading: the line goes to the box that holds the same words now
      const to = box.isConnected ? box : [...document.querySelectorAll('[data-mind-line]')].find(b => { const x = b.parentElement.querySelector('textarea'); return x && x.value === text; }); if (!to) return; to._t = text;
      o.forEach(x => { if (x.k === 'feel') c.push(`<div class="mind-row"><span class="hint">Does one of these fit?</span>${x.s.map(w => `<button type="button" class="mind-chip" data-mind-tag="#${E(w)}">${E(w)}</button>`).join('')}</div>`);
        if (x.k === 'tag') c.push(`<div class="mind-row"><span class="hint">Your tag?</span><button type="button" class="mind-chip" data-mind-tag="${E(x.s)}">${E(x.s)}</button></div>`);
        if (x.k === 'todo') c.push(`<div class="mind-row"><span class="hint">“${E(short(x.s, 60))}”</span><button type="button" class="mind-chip" data-mind-task="${E(x.s)}">Make it a task</button></div>`);
        if (x.k === 'good') c.push(`<div class="mind-row"><button type="button" class="rt-back" data-th-day="${x.d}"><span>A good day of yours, ${E(prettyDate(x.d))}:</span><b>${E(short(x.s, 140))}</b></button></div>`);
        if (x.k === 'worry') c.push(`<div class="mind-row"><span class="hint">“${E(short(x.s, 60))}”</span><button type="button" class="mind-chip" data-mind-later="${E(x.s)}" data-d="${day}">Ask me in a week if it happened</button></div>`); });
      to.innerHTML = c.length ? c.join('') + `<button type="button" class="mind-x" data-mind-hush>Not today</button>` : ''; last = { text, html: to.innerHTML }; } catch (e) {}
  }
  let last = null;   // the line on the screen, so a redraw does not take it away
  function line(text) { return ready() && last && last.text === text && !hush() ? last.html : ''; }

  /* ---------- 5. Did it happen? The answers are words in dp.thoughts: { id: 'w:…', w, d, ask, out } ---------- */
  const worries = () => rtList().filter(x => typeof x.w === 'string' && x.w && x.d);
  function askHTML() {
    if (!on()) return ''; const t0 = todayStr(), x = worries().filter(y => !y.out && y.ask && y.ask <= t0).sort((a, b) => a.ask < b.ask ? -1 : 1)[0]; if (!x) return '';
    return `<div class="card mind-ask"><div class="hint">On ${E(prettyDate(x.d))} you wrote</div><b>“${E(short(x.w, 160))}”</b><div class="mind-row"><span class="hint">Did it happen?</span>${[['yes', 'Yes'], ['part', 'Partly'], ['no', 'No'], ['wait', 'Too early']].map(([k, l]) => `<button type="button" class="mind-chip" data-mind-out="${k}" data-id="${E(x.id)}">${l}</button>`).join('')}</div></div>`;
  }
  function tally() { const a = worries().filter(x => x.out); return a.length < 5 ? '' : `<div class="hint mind-tally">You asked Daylog about ${a.length} worries. ${a.filter(x => x.out === 'no').length} did not happen, ${a.filter(x => x.out === 'part').length} did partly, ${a.filter(x => x.out === 'yes').length} did.</div>`; }

  /* ---------- the switch ---------- */
  function subText() { const s = S(); return note || (!s.on ? 'Finds days by what you meant, not only by the words. One download of about ' + (s.mb || 21) + ' MB. It runs on this phone and nothing you write is sent anywhere.' : s.off ? 'Paused for now by a new version check. Nothing is lost.' : s.id ? 'On · search by meaning, the same thought in other words, and small offers under your journal' : 'Waiting to fetch the model'); }
  function labsRow() { if (!can()) return ''; return `<button class="set-row set-labs" id="set-mind" ${togAria(on(), 'Understand meaning (testing)')}><span class="set-ico">${icon('search', 21)}</span><span class="set-txt"><span class="set-lbl">Understand meaning (testing)</span>
      <span class="set-sub" id="mind-sub" aria-live="polite">${E(subText())}</span></span><span class="at-tog ${on() ? 'on' : ''}" aria-hidden="true"><span class="at-knob"></span></span></button>`; }
  async function set(v) { if (v) { put({ on: 1 }); renderSettingsIfShown(); toast('On. It fetches the model once, then reads your entries on this phone.'); await check(true); renderSettingsIfShown(); } else { localStorage.removeItem('dp.mind'); note = ''; await forget(); renderSettingsIfShown(); toast('Off. The model and its numbers are deleted. Your entries are untouched.'); } }
  document.addEventListener('click', ev => {
    const t = ev.target.closest && ev.target.closest('#set-mind,[data-mind-fit],[data-mind-tag],[data-mind-task],[data-mind-later],[data-mind-hush],[data-mind-out]'); if (!t) return; const d = t.dataset;
    if (t.id === 'set-mind') { buzz(12); set(!on()); return; }
    if (d.mindFit) { const id = 'm:' + key(d.t); rtSave(rtList().filter(x => x.id !== id).concat([{ id, say: d.t.slice(0, 200), fit: +d.mindFit }])); toast(+d.mindFit > 0 ? 'Kept as one of yours' : 'Hidden'); onThoughts(); return; }
    const line = t.closest('[data-mind-line]'), gone = () => { const r = t.closest('.mind-row'); if (r) r.remove(); if (line && !line.querySelector('.mind-row')) line.innerHTML = ''; if (line && last) last.html = line.innerHTML; };
    if (d.mindTag) { const box = line.parentElement.querySelector('textarea'); box.value = box.value.replace(/\s*$/, '') + ' ' + d.mindTag; gone(); line._t = box.value; if (last) last.text = box.value; box.dispatchEvent(new Event('input', { bubbles: true })); box.dispatchEvent(new Event('change', { bubbles: true })); return; }
    if (d.mindTask) { gone(); const l = DB.tasks(); l.unshift({ id: 't' + Date.now(), text: d.mindTask, done: false, created: todayStr(), color: '' }); DB.saveTasks(l); toast('Added to your tasks'); return; }
    if (d.mindLater) { gone(); rtSave(rtList().concat([{ id: 'w:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), w: d.mindLater.slice(0, 300), d: d.d, ask: addDays(todayStr(), 7) }])); toast('Daylog asks you on ' + prettyDate(addDays(todayStr(), 7))); return; }
    if ('mindHush' in d) { put({ hush: todayStr() }); if (line) line.innerHTML = ''; return; }
    if (d.mindOut) { rtSave(rtList().map(x => x.id !== d.id ? x : d.mindOut === 'wait' ? Object.assign({}, x, { ask: addDays(todayStr(), 7) }) : Object.assign({}, x, { out: d.mindOut, outD: todayStr() }))); const c = t.closest('.mind-ask'); if (c) c.outerHTML = askHTML(); toast(d.mindOut === 'wait' ? 'Asks again in a week' : 'Kept'); }
  });
  document.addEventListener('focusout', ev => { const t = ev.target; if (!ready() || !t || !t.matches || !t.matches('[data-txt="journal"], #dd-journal')) return;
    const b = t.parentElement && t.parentElement.querySelector('[data-rt-back]'), day = b ? b.dataset.rtBack : todayStr(); onWrite(t, day); changed();
    if (b && !b.innerHTML) { const text = t.value; back(text, day).then(r => { if (r && b.isConnected && !b.innerHTML && t.value === text) b.innerHTML = `<button type="button" class="rt-back" data-th-open="${E(r.key)}"><span>“${E(short(r.say, 90))}” sounds like “${E(r.key)}”. On ${E(prettyDate(r.d))} you wrote:</span><b>${E(r.t)}</b></button>`; }).catch(() => {}); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && on()) { check(); read(); } });
  let rT = 0; function changed() { if (!ready()) return; clearTimeout(rT); rT = setTimeout(read, 4000); }
  function start() { if (!on()) return; setTimeout(() => { check(); read(); }, 6000); }
  window.Mind = { on, ready, can, labsRow, line, set, start, forget, check, read, changed, onSearch, onThoughts, askHTML, tally, search, thoughts, back, offers, areas, group, pieces, plain, mine, near, key, numbers: t => numbers(cur(), t), kept: () => kept(S().id), head, state: () => ({ note, s: S(), busy, reading: !!reading }), end: () => Object.values(W).forEach(w => w.end()) };
})();
