/* Written down by itself (Recordings ▸ "Write down what I say", off until switched on): a recording becomes text in the journal of
   its day, on this device. The recognizer (speech-worker.js, speech-engine.wasm) and one language file, about 40 MB together, are
   fetched once; no sound and no word is ever sent.
   How a recording (or a voice note) is handled: it joins a queue when it is saved (added()); the queue works through it while Daylog is open, never
   while you record, never below 20% battery, and goes on where it stopped (each piece is kept in the database
   daylog-speech until the recording is done; a piece is about 45 seconds of work, so a slow phone gets short ones). The text goes the way a pasted transcript always went (recSaveTranscript).
   Only the device that recorded it writes it down by itself: a copy that came through Google Drive waits for a tap.
   What is kept: dp.speech (on this device only: the switch, languages, queue, which files are here), on each recording `said`
   (words, language), and dp.voice, per day how it was spoken: { day: { id: [words, seconds of speech, seconds of pauses, language] } }.
   In the Android app from build 136 the phone's own recognizer does the hearing (SpeechPlugin.java), also with Daylog closed; everything
   else stays here: files, queue, text, journal. See "the Android app" below.
   dp.voice is in the backup file and nowhere else. Files: speech.json next to the language model's list, see small-ai-models.md. */
(() => {
  'use strict';
  const CACHE = 'daylog-speech-1', DBN = 'daylog-speech', DAY = 864e5, API = 10;   // API: the version of the files this engine reads
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const BASE = new URL((local && localStorage.getItem('dp.speechBase')) || (window.DAYLOG_EDITION === 'foss' ? 'https://kishore2494.github.io/daylog-models/' : '../daylog-models/'), document.baseURI).href;
  const ENGINE = { 'speech-engine.wasm': [896028, '3383f6a8a8f9b9bcd1fd4bff054faedfde9b1d2b35ea752282dd8ce88c5fc096'], 'speech-engine-relaxed.wasm': [892276, 'cd593217c822fa1d5ccfdebbe3ef3070dc9c9082e736b4b5d619bb514b38ecd5'] };   // bytes, sha256: tools/speech-engine.mjs writes them
  const L = { en: ['English', 'en-ru-uk'], hi: ['Hindi + English', 'hi-mr-ur'], ta: ['Tamil + English', 'ta-te-kn-ml'], te: ['Telugu + English', 'ta-te-kn-ml'], ml: ['Malayalam + English', 'ta-te-kn-ml'], kn: ['Kannada + English', 'ta-te-kn-ml'],
    bn: ['Bengali', 'gu-bn-pa-si-or-as'], mr: ['Marathi', 'hi-mr-ur'], gu: ['Gujarati', 'gu-bn-pa-si-or-as'], pa: ['Punjabi', 'gu-bn-pa-si-or-as'], ur: ['Urdu', 'hi-mr-ur'], or: ['Odia', 'gu-bn-pa-si-or-as'], as: ['Assamese', 'gu-bn-pa-si-or-as'], si: ['Sinhala', 'gu-bn-pa-si-or-as'],
    es: ['Spanish', 'en-es-it-pt'], pt: ['Portuguese', 'en-es-it-pt'], it: ['Italian', 'en-es-it-pt'], fr: ['French', 'fr-de'], de: ['German', 'fr-de'], nl: ['Dutch', 'nl-sv-no-da-is-af'], sv: ['Swedish', 'nl-sv-no-da-is-af'], no: ['Norwegian', 'nl-sv-no-da-is-af', 'no-Bokmål'], da: ['Danish', 'nl-sv-no-da-is-af'], is: ['Icelandic', 'nl-sv-no-da-is-af'], af: ['Afrikaans', 'nl-sv-no-da-is-af'],
    ru: ['Russian', 'en-ru-uk'], uk: ['Ukrainian', 'en-ru-uk'], pl: ['Polish', 'pl-cs-sk'], cs: ['Czech', 'pl-cs-sk'], sk: ['Slovak', 'pl-cs-sk'], hu: ['Hungarian', 'hu-fi-et'], fi: ['Finnish', 'hu-fi-et'], et: ['Estonian', 'hu-fi-et'], ro: ['Romanian', 'ro-sq'], sq: ['Albanian', 'ro-sq'], el: ['Greek', 'el'],
    ar: ['Arabic', 'ar'], fa: ['Persian', 'fa'], he: ['Hebrew', 'he'], tr: ['Turkish', 'tr-az'], az: ['Azerbaijani', 'tr-az'], id: ['Indonesian', 'id-ms'], ms: ['Malay', 'id-ms'], vi: ['Vietnamese', 'vi'], th: ['Thai', 'th-lo'], lo: ['Lao', 'th-lo'], my: ['Burmese', 'my'],
    ja: ['Japanese', 'ja'], ko: ['Korean', 'ko'], zh: ['Chinese, simplified', 'zh', 'zh-Hans'], 'zh-hant': ['Chinese, traditional', 'zh', 'zh-Hant'] };
  const E = s => escapeHtml(String(s)), nap = ms => new Promise(r => setTimeout(r, ms));
  const S = () => { const v = safeParse(localStorage.getItem('dp.speech'), {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };
  const put = o => { const s = Object.assign(S(), o); Object.keys(s).forEach(k => s[k] == null && delete s[k]); safeSet('dp.speech', JSON.stringify(s)); };
  const valid = b => { try { return WebAssembly.validate(new Uint8Array(b)); } catch (e) { return false; } }, W0 = [0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10];
  const simd = () => typeof WebAssembly === 'object' && valid(W0.concat([10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])), relaxed = () => valid(W0.concat([15, 1, 13, 0, 65, 1, 253, 15, 65, 2, 253, 15, 253, 128, 2, 11]));
  const can = () => recSupported() && (!!nat || typeof Worker === 'function' && simd()) && typeof caches !== 'undefined' && !!(self.crypto && crypto.subtle) && typeof DecompressionStream === 'function' && (!!nat || !!(self.OfflineAudioContext || self.webkitOfflineAudioContext));
  const on = () => !!S().on, langs = () => { const a = (S().langs || []).filter(c => L[c]).slice(0, 2); if (a.length) return a; const n = String(navigator.language || 'en').toLowerCase(); return [L[n] ? n : /^zh-(tw|hk|mo|hant)/.test(n) ? 'zh-hant' : L[n.split('-')[0]] ? n.split('-')[0] : 'en']; };
  const packsOf = a => [...new Set(a.map(c => L[c][1]))], have = () => S().files || {}, ready = () => { const h = have(); return on() && !S().off && !!h.engine && !!h.vad && packsOf(langs()).every(p => h[p]) && (langs().length < 2 || !!h.lid); };
  /* The switch is offered only when the language files are really there: the small list on Daylog's own site says so. Asked when the Recordings screen opens or Talk asks what to do, at most every three hours. */
  let nat = null;   // { files: { name: key } } when the Android app can do the hearing
  let looking = null; const open = () => on() || FOSS || !!S().open;   // the F-Droid edition asks nobody before a tap on Download, so it offers it always
  function look() {
    if (looking) return looking; if (FOSS || !navigator.onLine || Date.now() - (S().looked || 0) < 3 * 36e5) return Promise.resolve();
    return looking = (async () => { try { const r = await fetch(BASE + 'speech.json', { cache: 'no-cache' }), j = r.ok ? await r.json() : null, was = open(); put({ looked: Date.now(), open: j && !j.off && j.api === API ? 1 : null }); if (open() !== was) redraw(); } catch (e) {} looking = null; })();
  }
  const offer = async () => can() && (open() || (await Promise.race([look(), nap(2500)]), open()));   // the Talk button on the Log
  let note = '', now = null, busy = false, prog = 0, panel = false, last = '', shown = '';   // now: { id, at } the recording being written down; prog: how much of the download is here, 0 to 1; last: the day a text was added to since the app opened

  /* ---------- the files ---------- */
  const wifi = () => { const c = navigator.connection; return !c || (!c.saveData && c.type !== 'cellular'); }, hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  const say = t => { note = t; paint(); };
  let gen = 0;   // counts every change of the switch or the languages: a download that started before the change stops, and the right one starts
  async function check(tapped) {   // what is needed for the languages chosen, and once a day whether there is something newer
    if (!on() || busy || !navigator.onLine) { if (tapped && on() && !navigator.onLine) say('Waiting for the internet to fetch the language file.'); return; }
    if (!tapped && (ready() ? Date.now() - (S().seen || 0) < DAY : !wifi())) return;
    busy = true; const g = gen;
    try {
      const r = await fetch(BASE + 'speech.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('list ' + r.status); const j = await r.json();
      put({ seen: Date.now(), off: j.off ? 1 : null }); if (j.off) return; if (j.api !== API) { if (!ready()) say('A newer Daylog is needed for this. Close and open the app once.'); return; }
      const en = relaxed() ? 'speech-engine-relaxed.wasm' : 'speech-engine.wasm', want = { engine: { f: new URL(en, document.baseURI).href, parts: [ENGINE[en]], whole: 1 }, vad: j.vad, para: j.para }; if (langs().length > 1) want.lid = j.lid; packsOf(langs()).forEach(p => { want[p] = j.packs[p]; });
      if (Object.values(want).some(x => !x)) throw new Error('not in the list');
      const keys = x => x.parts.map((p, i) => (x.whole ? x.f : new URL(x.f, BASE).href + '.' + i) + '?' + p[1].slice(0, 12)), c = await caches.open(CACHE), next = {}, all = []; Object.keys(want).forEach(n => { next[n] = keys(want[n]); want[n].parts.forEach((p, i) => { if (!(nat && (n === 'engine' || nat.files[n] === next[n].join('|')))) all.push([next[n][i], p]); }); });
      const miss = []; for (const x of all) if (!(await c.match(x[0]))) miss.push(x); const total = miss.reduce((s, x) => s + x[1][0], 0); let got = 0; if (miss.length && !tapped && !wifi()) return;
      for (const [k, [size, sha]] of miss) {
        let buf; for (let n = 0; ; n++) try { const q = await fetch(k, { cache: 'no-store' }); if (!q.ok) throw new Error('part ' + q.status); buf = await q.arrayBuffer(); if (hex(await crypto.subtle.digest('SHA-256', buf)) !== sha) throw new Error('damaged'); break; } catch (e) { if (n > 1 || !on()) throw e; await nap(1500 * (n + 1)); }
        if (!on() || gen !== g) return; await c.put(k, new Response(buf)); got += size; prog = got / total; say(`Fetching the language file: ${Math.round(got / 1e6)} of ${Math.round(total / 1e6)} MB`);
      }
      if (!on() || gen !== g) return;
      if (JSON.stringify(next) !== JSON.stringify(have())) { end(); put({ files: next }); const keep = new Set(Object.values(next).flat()); for (const q of await c.keys()) if (!keep.has(q.url)) await c.delete(q); }
      say(''); await toPhone();
    } catch (e) { say(ready() ? '' : /quota/i.test(e.name + e.message) ? 'There is no room for the language file on this device.' : 'Could not fetch the language file. It tries again when you are online.'); } finally { busy = false; prog = 0; paint(); if (gen !== g && on()) check(true); }
    run();
  }

  /* ---------- the worker, ended after a quiet minute ---------- */
  let wk = null, up = null, n = 0, t0 = 0; const wait = new Map();
  function end() { clearTimeout(t0); if (wk) wk.terminate(); wk = up = null; wait.forEach(x => x[1](new Error('stopped'))); wait.clear(); }
  function ask(o, tr, onAt) {
    clearTimeout(t0); if (!wk) { wk = new Worker('speech-worker.js?v=' + APP_VERSION.slice(1)); wk.onerror = e => { if (e.preventDefault) e.preventDefault(); end(); };
      wk.onmessage = e => { const d = e.data, x = wait.get(d.k); if (!x) return; if (d.at != null) { if (x[2]) x[2](d.at); return; } wait.delete(d.k); if (!wait.size) t0 = setTimeout(end, 60000); d.err ? x[1](new Error(d.err)) : x[0](d); }; }
    return new Promise((ok, no) => { const k = ++n; wait.set(k, [ok, no, onAt]); wk.postMessage(Object.assign({ k }, o), tr || []); });
  }
  function engine() { if (up) return up; const h = have(), packs = {}; packsOf(langs()).forEach(p => { packs[p] = h[p]; }); up = ask({ load: { cache: CACHE, engine: h.engine[0], vad: h.vad, para: h.para, lid: langs().length > 1 ? h.lid : null, packs } }); up.catch(() => end()); return up; }
  async function lost() { end(); const again = Date.now() - (S().lost || 0) < DAY; put({ files: null, lost: Date.now() }); try { await caches.delete(CACHE); } catch (e) {} if (!again) check(true); }   // the browser cleared the files

  /* ---------- pieces already written down, kept until the recording is done ---------- */
  let dbP = null;
  const db = () => dbP || (dbP = new Promise((ok, no) => { const r = indexedDB.open(DBN, 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); dbP = null; }; ok(r.result); }; r.onerror = () => { dbP = null; no(r.error); }; }));
  const tx = async (m, f) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('p', m), r = f(t.objectStore('p')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); }); };
  const span = id => IDBKeyRange.bound(id + '|', id + '|\uffff');

  /* ---------- the Android app, build 136 and later ----------
     Its recognizer cannot read the browser's store, so each language file is handed over once, in parts, and then deleted here. From
     then on a recording is only named (a voice note is handed over), and its words are fetched. The phone starts by itself when a recording ends. */
  const NP = () => { const c = window.Capacitor; return c && c.Plugins && c.Plugins.Speech || null; };
  const names4 = () => ['vad', 'para'].concat(langs().length > 1 ? 'lid' : [], packsOf(langs())), natHas = n => !!nat && !!have()[n] && nat.files[n] === have()[n].join('|'), natReady = () => !!nat && ready() && names4().every(natHas);
  const b64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => no(r.error); r.readAsDataURL(b); });
  async function give(f, o, b) { const M = 1e6, n = Math.max(1, Math.ceil(b.size / M)); for (let i = 0; i < n; i++) await NP()[f](Object.assign({ i, n, data: await b64(b.slice(i * M, (i + 1) * M)) }, o)); }
  let moving = null;
  function toPhone() {   // the switch, the languages and every file it does not have yet
    if (!nat || !on() || !ready()) return Promise.resolve(); if (moving) return moving;
    return moving = (async () => { try {
      const code = langs().map(c => [L[c][2] || c, L[c][1]]), c = await caches.open(CACHE), g = gen;
      for (const n of names4()) { if (natHas(n)) continue; const parts = []; for (const k of have()[n]) { const q = await c.match(k); if (!q) throw new Error('missing'); parts.push(await q.blob()); } if (!on() || gen !== g) return; await give('file', { name: n, key: have()[n].join('|') }, new Blob(parts)); }
      if (!on() || gen !== g) return; await NP().set({ on: true, langs: code, names: names() }); nat.files = (await NP().status()).files || {};
      if (natReady()) { end(); for (const n of names4()) for (const k of have()[n]) await c.delete(k); setTimeout(run, 1000); }
    } catch (e) { if (e.message === 'missing') { moving = null; await lost(); } else try { logErr('speech phone', e); } catch (x) {} } finally { moving = null; } })();
  }
  async function byPhone(id, r, add) {   // the same pieces as from the worker
    const p = NP(), g = gen, go = async () => { if (r.src === 'native') await p.add({ id }); else await give('add', { id }, r.blob); }; await go();
    for (let at = -1, t = Date.now(); ;) {
      const d = await p.take({ id }); if (d.state === 'done') { d.pieces.forEach(add); if (d.x) put({ x: d.x }); return; } if (d.state === 'err') throw new Error('phone: ' + d.err);
      if (!on() || gen !== g || !queue().includes(id)) throw new Error('stopped'); if (await hold()) throw new Error('held');
      if (d.state === 'none' ? Date.now() - t > 3000 : d.at !== at) { if (d.state === 'none') await go(); at = d.at; t = Date.now(); if (now) { now.at = Math.min(.99, at || 0); paint(1); } } else if (Date.now() - t > 60000) { await p.add({ id }); t = Date.now(); }
      await nap(600);
    }
  }
  const clean = id => { if (nat) NP().drop({ id }).catch(() => {}); return tx('readwrite', s => s.delete(span(id))).catch(() => {}); };   // nothing of it is kept once the text is in the journal

  /* ---------- the queue ---------- */
  const queue = () => (S().q || []).filter(x => typeof x === 'string'), leave = id => put({ q: queue().filter(x => x !== id) });
  function added(id) { if (!on() || !id || queue().includes(id)) return; put({ q: [id].concat(queue()) }); setTimeout(run, 1500); }
  const older = () => [..._recs.values()].filter(r => r.state === 'done' && !r.del && !r.missing && !r.cloud && !r.transcript && !r.said && !queue().includes(r.id));
  async function lowBattery() { try { const b = await navigator.getBattery(); return !b.charging && b.level < .2; } catch (e) { return false; } }
  const typing = () => { const a = document.activeElement; return !document.hidden && !!a && (a.isContentEditable || a.matches('textarea, input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button])')); };
  async function hold() { return _lr || _lrStarting || _rec ? 'Waits until you stop recording' : await lowBattery() ? 'Waits until the battery is above 20%' : ''; }
  let again = 0, why = '';
  const later = (t, ms) => { why = t; clearTimeout(again); again = setTimeout(run, ms || 30000); paint(); };
  async function run() {
    if (now || !ready() || !queue().length) return; if (!_mediaReady) return later('', 4000); await recBoot(); if (now) return; const h = await hold(); if (h) return later(h); if (now) return;
    now = { id: '', at: 0 }; why = '';
    const work = async () => {
      for (let id; ready() && (id = queue()[0]);) {
        const h = await hold(); if (h) { later(h); break; }
        now = { id, at: 0 }; paint();
        try { if (await one(id) === false) { later('Waits for room on this device', 3e5); break; } leave(id); }
        catch (e) {
          if (e.message === 'held') { later(await hold() || ''); break; } if (e.message === 'stopped' || !on()) break; if (e.message === 'missing') { lost(); break; }
          const bad = Object.assign({}, S().bad); bad[id] = (bad[id] || 0) + 1; end(); if (bad[id] < 2) { put({ bad }); later('Tries again in a moment', 60000); break; }
          delete bad[id]; put({ bad }); leave(id); await clean(id); await mark(id, { said: { err: 1 } }).catch(() => {}); try { logErr('speech', e); } catch (x) {}
        }
      }
    };
    try { if (navigator.locks && navigator.locks.request) await navigator.locks.request('daylog-speech', { ifAvailable: true }, l => l ? work() : later('', 60000)); else await work(); } finally { now = null; paint(); }
  }
  /* a recording, or a voice note (Photos & voice on the Log, notes, memories); a sealed letter is left alone */
  const vnote = id => { const r = _media.get(id); return r && r.kind === 'voice' && String(r.ctx).indexOf('letter:') !== 0 ? r : null; }, item = id => _recs.get(id) || vnote(id);
  const vblock = (m, text) => recTrBlock({ title: 'Voice note · ' + recClock(m.ts) }, text);
  const inJournal = r => { const has = (d, b) => !!b && String((DB.entry(d) || {}).journal || '').includes(b); return _recs.has(r.id) ? has(r.day, r.trDay === r.day && r.trBlock) : r.ctx !== 'log' || has(r.day, vblock(r, r.transcript)); };   // its paragraph is there, word for word
  async function mark(id, o) { const r = _recs.get(id); if (r) { await recPut(Object.assign({}, r, o)); return; } const m = vnote(id); if (m) { Object.assign(m, o); await mediaResave(m); refreshMediaSlots(); } }
  async function store(id, text, was) {   // false: no room; was: the text there now, when it is only written another way (write-in.js)
    if (_recs.has(id)) { const d = _recs.get(id).day, ok = await recSaveTranscript(id, text, true); if (ok) last = d; return ok; } const m = vnote(id); if (!m) return true;
    if (m.ctx === 'log' && recJournalSet(m.day, was ? vblock(m, was) : '', vblock(m, text)) === false) return false; if (m.ctx === 'log') last = m.day; await mark(id, { transcript: text }); return true;
  }
  /* S().x: how many times faster than talking this device is. A phone of 2021 with 2 GB needs 1.6 minutes for a minute of English and 4 for Tamil, a computer a few seconds. */
  const speed = () => +S().x || 0, piece = () => Math.round(Math.min(300, Math.max(20, (speed() || 1) * 45)));
  async function one(id) {   // true done, false no room
    const r = item(id); if (!r || r.del || r.missing || r.cloud || (r.state && r.state !== 'done') || r.transcript) return true;
    const phone = natReady(); if (!phone && r.src !== 'native' && !r.blob) return true;
    const blob = phone ? r.blob || { size: 0 } : r.src === 'native' ? await fetch(recFileSrc(r.uri)).then(x => { if (!x.ok) throw new Error('file ' + x.status); return x.blob(); }) : r.blob; if (!blob) return true;
    const code = langs().map(c => [L[c][2] || c, L[c][1]]), sig = code.join() + '|' + blob.size, RATE = DaylogSound.RATE, total = (r.dur || 0) / 1000 || 1, words = []; let from = 0, i = 0, lang = code[0][0], said = null;   // from: samples done; said: when the last word ended
    const add = p => { const at = from / RATE; if (said != null && p.w.length && p.w[0][0] !== '\n' && at + p.w[0][1] - said >= 1.5) words.push(['\n', at, at, 1]); p.w.forEach(w => { words.push([w[0], w[1] + at, w[2] + at, w[3]]); if (/\S/.test(w[0])) said = w[2] + at; }); lang = p.l; from += p.n; i++; };
    if (phone) await byPhone(id, r, add); else {
    const kept = await tx('readonly', s => s.getAll(span(id))).catch(() => []) || []; if (kept.every(p => p.sig === sig)) kept.forEach(add); else await tx('readwrite', s => s.delete(span(id))).catch(() => {});
    if (now) now.at = Math.min(.99, from / RATE / total); await engine();
    for await (const pcm of DaylogSound.pieces(blob, r.dur, from, piece())) {
      if (await hold()) throw new Error('held'); if (!on() || !queue().includes(id)) throw new Error('stopped');
      const n0 = pcm.length, sec = n0 / RATE, at0 = from / RATE, t = performance.now(), d = await ask({ hear: { pcm, langs: code, names: names() } }, [pcm.buffer], a => { if (now) { now.at = Math.min(.99, (at0 + a * sec) / total); paint(1); } });
      const x = sec / Math.max(.05, (performance.now() - t) / 1000); if (sec > 4) put({ x: +(speed() ? speed() * .6 + x * .4 : x).toFixed(1) || .1 });
      const p = { sig, n: n0, w: d.words, l: d.lang }; await tx('readwrite', s => s.put(p, id + '|' + String(i).padStart(4, '0'))).catch(() => {}); add(p);
    } }
    while (typing()) await nap(2000);   // the Log is drawn anew when its journal changes: never under somebody's fingers
    const f = item(id); if (!on() || !f || f.del || f.transcript) { await clean(id); return true; }
    const plain = join(words), wi = window.WriteIn ? await WriteIn.first(plain, lang) : { text: plain }, text = wi.text, count = words.filter(w => /[\p{L}\p{N}]/u.test(w[0])).length; if (text && await store(id, text) === false) return false;
    await mark(id, { said: { n: count, l: lang }, orig: wi.orig }).catch(() => {}); if (wi.wait) WriteIn.wait(id); if (count) { const v = voice(), d = f.day; (v[d] = v[d] || {})[id] = how(words).concat(lang); safeSet('dp.voice', JSON.stringify(v)); }
    await clean(id); recRefresh();
    if (!document.hidden && !(text && last === logDate && isOn('today'))) toast(!text ? 'No words found in that recording' : f.kind && f.ctx !== 'log' ? 'Your voice note is written down, under it' : `Your ${f.kind ? 'voice note' : 'recording'} is written down, in ${f.day === todayStr() ? 'today’s journal' : 'the journal of ' + prettyDate(f.day)}`);
    return true;
  }
  /* the words as text; a line break comes as a word of its own */
  /* the words of a sound that is kept nowhere (Your words: tell it again, shorter). It waits its turn like a recording → { text, how, lang } */
  async function once(blob, dur, onAt) {
    if (!ready()) throw new Error('not ready'); while (now) await nap(300); const mine = now = { id: '', at: 0 }, words = [], RATE = DaylogSound.RATE, total = Math.max(1, (dur || 0) / 1000), id = 'once'; let from = 0, lang = langs()[0];
    const tell = x => { if (onAt) onAt(Math.max(0, Math.min(1, x))); }, add = p => { const at = from / RATE; p.w.forEach(w => words.push([w[0], w[1] + at, w[2] + at, w[3]])); lang = p.l; from += p.n; };
    try {
      if (natReady()) {
        const p = NP(); await p.drop({ id }).catch(() => {}); await give('add', { id }, blob);
        for (let t = Date.now(), was = -1; ;) { const d = await p.take({ id }); if (d.state === 'done') { d.pieces.forEach(add); break; } if (d.state === 'err' || (d.state === 'none' && Date.now() - t > 5000)) throw new Error('phone: ' + (d.err || 'none')); if (d.at !== was) { was = d.at; t = Date.now(); tell(was || 0); } else if (Date.now() - t > 90000) throw new Error('phone: slow'); await nap(500); }
      } else {
        await engine(); const code = langs().map(c => [L[c][2] || c, L[c][1]]);
        for await (const pcm of DaylogSound.pieces(blob, dur, 0, piece())) { const n0 = pcm.length, at0 = from / RATE, d = await ask({ hear: { pcm, langs: code, names: names() } }, [pcm.buffer], a => tell((at0 + a * n0 / RATE) / total)); add({ n: n0, w: d.words, l: d.lang }); }
      }
      tell(1); return { text: join(words), how: how(words), lang };
    } finally { if (nat) NP().drop({ id }).catch(() => {}); if (now === mine) now = null; paint(); setTimeout(run, 500); }
  }
  function join(w) { let s = ''; w.forEach(x => { if (/^\n+$/.test(x[0])) s = s.replace(/ +$/, '') + '\n'; else s += (s && !/\n$/.test(s) && !x[3] ? ' ' : '') + x[0]; }); return tidy(s.replace(/\n{2,}/g, '\n').trim()); }
  /* the Tamil file likes to end a sentence with .' although no quote was opened (26 of 30 test texts): that mark goes */
  function tidy(s) { return s.replace(/([.?!…])'\.?(?=\s|$)/g, (m, e, at) => /(^|[\s(])'\S/.test(s.slice(s.lastIndexOf('\n', at) + 1, at)) ? m : e); }
  /* how it was spoken: words, seconds of speech, seconds of pauses (half a second or longer; over ten seconds is not a pause, that is being away) */
  function how(w) { const a = w.filter(x => /[\p{L}\p{N}]/u.test(x[0])); let talk = 0, rest = 0, last = null; a.forEach(x => { const gap = last == null ? 0 : x[1] - last; if (gap >= .5) { if (gap <= 10) rest += gap; } else if (gap > 0) talk += gap; talk += Math.max(0, x[2] - x[1]); last = Math.max(last || 0, x[2]); }); return [a.length, +talk.toFixed(1), +rest.toFixed(1)]; }
  const voice = () => { const v = safeParse(localStorage.getItem('dp.voice'), {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };
  function moved(id, day) {   // a recording went to another day, or (no day) was deleted: its numbers go with it, and it is no longer waited for
    const v = voice(), at = Object.keys(v).find(d => v[d] && v[d][id]); if (at && at !== day) { const x = v[at][id]; delete v[at][id]; if (!Object.keys(v[at]).length) delete v[at]; if (day) (v[day] = v[day] || {})[id] = x; safeSet('dp.voice', JSON.stringify(v)); }
    if (!day && on()) { if (queue().includes(id)) leave(id); clean(id); }
  }
  /* per day for Lens and Hidden patterns: words a minute and the share of pauses, in the language you mostly speak (others are counted differently) */
  function days() {
    const v = voice(), by = {}, out = { vpace: {}, vpause: {} }; Object.values(v).forEach(d => Object.values(d || {}).forEach(x => { if (Array.isArray(x)) by[x[3]] = (by[x[3]] || 0) + (+x[1] || 0); })); const main = Object.keys(by).sort((a, b) => by[b] - by[a])[0];
    Object.keys(v).forEach(d => { let w = 0, s = 0, p = 0; Object.values(v[d] || {}).forEach(x => { if (Array.isArray(x) && x[3] === main) { w += +x[0] || 0; s += +x[1] || 0; p += +x[2] || 0; } }); if (w >= 40 && s >= 15) { out.vpace[d] = Math.round(w / s * 60); out.vpause[d] = Math.round(p / (s + p) * 100); } }); return out;
  }
  /* names it could not know how to spell: people and places of your memories, your habits */
  function names() { const s = new Set(); try { memList().forEach(m => { memArr(m.people).forEach(p => s.add(String(p).trim())); if (m.place) s.add(String(m.place).trim()); }); (habitCfg() || []).forEach(h => h && !h.hidden && s.add(stripLeadEmoji(String(h.label || '')).trim())); } catch (e) {} return [...s].filter(x => x.length > 2 && x.length < 40).slice(0, 80).join(', '); }

  /* ---------- the screen ---------- */
  const bar = x => `<span class="sp-bar" aria-hidden="true"><i style="width:${Math.max(3, Math.round(x * 100))}%"></i></span>`, work = () => `<span>Writing it down: ${Math.round(now.at * 100)}%</span>${bar(now.at)}`;
  function sub() {   // the line under the title, while it is on
    if (S().off) return 'Paused for now by a version check. Your recordings are safe.'; if (note) return note; if (!ready()) return 'Waiting to fetch the language file' + (wifi() ? '.' : ' on Wi-Fi. <button type="button" class="sp-now" data-sp-fetch>Fetch it now</button>');
    const q = queue().length; return now && now.id ? `Writing down ${q > 1 ? '1 of ' + q + ' recordings' : 'your recording'}: ${Math.round(now.at * 100)}%` : q ? `${q === 1 ? '1 recording waits' : q + ' recordings wait'}${why ? '. ' + why : ''}.` : langs().map(c => E(L[c][0])).join(' and ') + ', on this device';
  }
  const tip = () => `It ${nat ? 'goes on when you close Daylog' : 'works while Daylog is open'}.${speed() && speed() < 1.5 ? ' This device needs about ' + (speed() > .8 ? 'a minute' : Math.round(1 / speed()) + ' minutes') + ' for every minute you talk.' : ''} Names and quiet words can come out wrong, so read it once.`;
  /* Off: what it does, as a picture, the language and one button. Being set up: how far it is. Ready: one line; the languages and the switch are behind Change. */
  const WAVE = [8, 15, 24, 12, 28, 18, 9, 21, 30, 14, 23, 11, 17, 7].map(h => `<i style="height:${h}px"></i>`).join('');
  function langsHTML() {
    const a = langs(), opt = (c, s) => `<option value="${c}"${c === s ? ' selected' : ''}>${E(L[c][0])}</option>`, all = s => Object.keys(L).sort((x, y) => L[x][0] < L[y][0] ? -1 : 1).map(c => opt(c, s)).join('');
    return `<div class="sp-langs"><label>I speak<select data-sp-lang="0">${all(a[0])}</select></label><label>and also<select data-sp-lang="1"><option value="">nothing else</option>${all(a[1])}</select></label>${window.WriteIn ? WriteIn.pickHTML() : ''}</div>`;
  }
  function cardHTML() {
    if (!can()) return ''; if (!on()) look(); if (!open()) return ''; const rd = ready(), sel = langsHTML(), old = on() && _recReady ? older().length : 0; shown = [on(), rd, !!S().off].join();
    if (!on()) return `<div class="card sp-card sp-off"><div class="sp-demo" aria-hidden="true"><span class="sp-wave">${WAVE}</span>${icon('chevR', 20)}<span class="sp-paper"><i></i><i></i><i></i><i></i></span></div>
      <h2>Write down what I say</h2><p>Talk, and your words appear in the journal of that day.</p>${sel}
      <button type="button" class="btn btn-primary sp-go" id="sp-set" ${togAria(false, 'Write down what I say')}>Turn on</button>
      <p class="sp-safe">${icon('lock', 15)}<span id="sp-sub">It happens on this device: your voice is sent nowhere. One download of about 40 MB.</span></p></div>`;
    return `<div class="card sp-card"><div class="sp-head"><span class="sp-tick${rd ? ' ok' : ''}" aria-hidden="true">${icon(rd ? 'tick' : S().off ? 'pause' : 'download', 18)}</span><span class="sp-h"><b>${S().off ? 'Not writing for now' : rd ? 'Written down by itself' : 'Getting ready'}</b><span id="sp-sub" aria-live="polite">${sub()}</span></span>${rd ? `<button type="button" class="sp-more" data-sp-more aria-expanded="${panel}">${panel ? 'Close' : 'Change'}</button>` : ''}</div>
      <div id="sp-prog">${prog && !rd ? bar(prog) : ''}</div>
      ${panel || !rd ? `<div class="sp-panel">${sel}<p>${tip()}</p><button type="button" class="btn btn-ghost btn-sm" id="sp-set" ${togAria(true, 'Write down what I say')}>Turn off</button></div>` : ''}
      ${rd && hidOn() && Object.keys(voice()).length ? '<button type="button" class="btn btn-ghost btn-sm sp-old" data-words-open>See how you talk</button>' : ''}
      ${window.WriteIn ? WriteIn.olderHTML() : ''}${old ? `<button type="button" class="btn btn-ghost btn-sm sp-old" data-sp-old>Write down ${old === 1 ? 'the older recording' : 'the ' + old + ' older recordings'} too</button>` : ''}</div>`;
  }
  /* under one recording */
  function rowHTML(r) {
    if (!on() || r.missing || r.cloud) return ''; if (now && now.id === r.id) return `<div class="sp-row" data-sp-at="${r.id}">${work()}</div>`; if (queue().includes(r.id)) return '<div class="sp-row">Waits to be written down</div>';
    return r.transcript ? '' : r.said && r.said.err ? `<div class="sp-row">This one could not be written down. <button type="button" class="sp-now" data-sp-one="${r.id}">Try again</button></div>` : r.said && !r.said.n ? `<div class="sp-row">No words found. <button type="button" class="sp-now" data-sp-one="${r.id}">Try again</button></div>` : '';
  }
  /* under the Talk button of a day */
  function dayHTML(day) {
    if (!on()) return ''; const mine = id => { const r = _recs.get(id), v = r ? null : vnote(id); return r ? r.day === day : !!v && v.ctx === 'log' && v.day === day; };
    if (now && now.id && mine(now.id)) return `<div class="sp-row" data-sp-at="${now.id}">${work()}</div>`;
    if (queue().some(mine)) return `<div class="sp-row"><span>${S().off ? 'Not written down for now. Your recording is safe.' : ready() ? why ? E(why) : 'It is written down in a moment' : note ? E(note) : 'It is written down when the language file is here'}</span>${prog && !ready() ? bar(prog) : ''}</div>`;
    const r = [..._recs.values()].filter(x => x.day === day && x.state === 'done' && !x.del).sort((a, b) => b.ts - a.ts)[0], bad = r && !r.transcript && r.said && !r.missing && !r.cloud ? r.said.err ? 'The last recording could not be written down.' : !r.said.n ? 'No words found in the last recording.' : '' : '';
    if (bad) return `<div class="sp-row"><span>${bad}</span> <button type="button" class="sp-now" data-sp-one="${r.id}">Try again</button></div>`;
    return last === day ? `<div class="sp-row sp-did">${icon('tick', 16)}<span>Added to this day. Read it once: names can come out wrong.</span></div>` : '';
  }
  const actHTML = r => on() && !r.missing && !r.cloud && !r.transcript && !r.said && !queue().includes(r.id) ? `<button type="button" class="rec-act" data-sp-one="${r.id}">${icon('note', 16)} Write it down</button>` : '';
  let pT = 0;
  function paint(light) {
    if (pT && light) return; clearTimeout(pT);
    pT = setTimeout(() => {
      pT = 0; const a = document.activeElement, card = document.getElementById('rec-words'); if (card && shown !== [on(), ready(), !!S().off].join() && !(a && a.tagName === 'SELECT' && card.contains(a))) redraw();
      const s = document.getElementById('sp-sub'), g = document.getElementById('sp-prog'); if (on() && s && s.innerHTML !== sub()) s.innerHTML = sub(); if (g) g.innerHTML = prog && !ready() ? bar(prog) : '';
      if (now) document.querySelectorAll('[data-sp-at]').forEach(x => { if (x.dataset.spAt === now.id) x.innerHTML = work(); }); if (!light) recRefresh();
    }, light ? 250 : 0);
  }
  const redraw = () => { const c = document.getElementById('rec-words'); if (c) c.innerHTML = cardHTML(); };
  async function forget() { end(); if (window.DaylogEnglish) DaylogEnglish.forget(); clearTimeout(again); note = why = ''; try { (await db()).close(); } catch (e) {} dbP = null; try { indexedDB.deleteDatabase(DBN); } catch (e) {} try { await caches.delete(CACHE); } catch (e) {} if (nat) { nat.files = {}; try { await NP().set({ on: false }); } catch (e) {} } return true; }
  async function set(v) {
    gen++;
    panel = false; if (v) safeSet('dp.talk', 'write'); else if (localStorage.getItem('dp.talk') === 'write') localStorage.removeItem('dp.talk');
    if (v) { put({ on: 1, langs: langs() }); redraw(); recRefresh(); toast('On. It fetches the language file once.'); try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {} await check(true); }
    else { const { langs: l, open: o, looked, x, as } = S(); localStorage.removeItem('dp.speech'); put({ langs: l, open: o || 1, looked, x, as }); await forget(); toast('Off. The language file is deleted. What is written down stays.'); }
    redraw(); recRefresh();
  }
  document.addEventListener('click', ev => {
    const t = ev.target.closest && ev.target.closest('[data-sp-fetch],[data-sp-old],[data-sp-one],[data-sp-more],#sp-set'); if (!t) return; ev.stopPropagation(); if (ev.target.closest('[data-sp-fetch]')) { check(true); return; }
    if (t.dataset.spMore !== undefined) { panel = !panel; redraw(); const m = document.querySelector('[data-sp-more]'); if (m) m.focus(); return; }
    if (t.id === 'sp-set') { buzz(12); set(!on()); return; } if (t.dataset.spOne) { const id = t.dataset.spOne; mark(id, { said: null }).catch(() => {}).then(() => { added(id); recRefresh(); }); return; }
    put({ q: queue().concat(older().sort((a, b) => b.ts - a.ts).map(r => r.id)) }); redraw(); recRefresh(); run();
  });
  document.addEventListener('change', ev => { const t = ev.target; if (!t || !t.dataset || t.dataset.spLang == null) return; const a = langs(); if (t.dataset.spLang === '0') a[0] = t.value; else if (t.value) a[1] = t.value; else a.length = 1; put({ langs: [...new Set(a.filter(Boolean))] }); gen++; end(); redraw(); if (on()) check(true); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && on()) { check(); run(); } });
  window.addEventListener('online', () => { if (on() && !ready()) check(); });
  async function start() {
    const p = NP(); if (p) try { const s = await p.status(); if (s.engine && s.api === API) { nat = { files: s.files || {} }; redraw(); } } catch (e) {}
    if (on()) setTimeout(async () => { await toPhone(); check(); run(); }, 5000);
  }
  window.Speech = { on, ready, once, can, set, start, added, moved, check, run, forget, offer, langsHTML, cardHTML, rowHTML, dayHTML, actHTML, days, state: () => ({ note, why, now, busy, s: S() }), _: { join, how, names, langs, older, sub, tip, L, typing, piece, natReady, S, put, item, store, mark, inJournal, redraw } };
})();
