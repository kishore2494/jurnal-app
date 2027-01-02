/* Saved in English: what was said in an Indian language, as text, put into English on this device. The translator is Firefox
   Translations (english-worker.js, english-engine.js; Mozilla, MPL 2.0) with spoken.js in front of it, which puts talk into written form.
   Its files (engine and one model per language, about 17 to 28 MB) are fetched once from the daylog-models page; no text is ever sent.
   What is kept: dp.english (this device only) = { open, looked, seen, off, mb: { lang: MB }, files: { lang: { engine, model, lex, vocab } } }.
   window.DaylogEnglish = { can, ready, get, turn, hint, forget }. Files: english.json, made by tools/english-packs.mjs. */
(() => {
  'use strict';
  const CACHE = 'daylog-english-1', API = 1, DAY = 864e5;
  /* Only languages that reached the goal (at least 48 of 60 talked diary sentences usable, at most 3 with the person or a "not"
     turned around; REPORT-english-2.md, 2 Jan 2027). None did yet:
       ta: 46 of 60 usable with spoken.js (37 without), 6 turned around      hi: 46 of 60 (45 without), 7 turned around
       te: 12 of 30, kn: 13 of 30, ml: 16 of 30 usable, without spoken.js rules for them */
  const LANGS = { ta: 'Tamil' };   // offered as "testing" although it missed the goal by two sentences: Kishore asked for it, it says how often it is wrong, and the Tamil stays
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const BASE = new URL((local && localStorage.getItem('dp.speechBase')) || (window.DAYLOG_EDITION === 'foss' ? 'https://kishore2494.github.io/daylog-models/' : '../daylog-models/'), document.baseURI).href;
  const S = () => { let v = null; try { v = JSON.parse(localStorage.getItem('dp.english')); } catch (e) {} return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };
  const put = o => { const s = Object.assign(S(), o); Object.keys(s).forEach(k => s[k] == null && delete s[k]); try { localStorage.setItem('dp.english', JSON.stringify(s)); } catch (e) {} };
  const nap = ms => new Promise(r => setTimeout(r, ms)), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  const redraw = () => { try { const sp = window.Speech; if (sp && sp._ && typeof sp._.redraw === 'function') sp._.redraw(); } catch (e) {} };
  const say = t => { if (t && typeof toast === 'function') toast(t, true); };
  const simd = () => { try { return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])); } catch (e) { return false; } };
  const device = () => typeof WebAssembly === 'object' && simd() && typeof Worker === 'function' && typeof caches !== 'undefined' && !!(self.crypto && crypto.subtle) && typeof DecompressionStream === 'function';

  /* The list english.json on the models page says whether the files are there. Asked at most every three hours, as look() in speech.js. */
  let looking = null;
  function look() {
    if (looking) return looking; if (!navigator.onLine || Date.now() - (S().looked || 0) < 3 * 36e5) return Promise.resolve();
    return looking = (async () => {
      try {
        const r = await fetch(BASE + 'english.json', { cache: 'no-cache' }), j = r.ok ? await r.json() : null, was = !!S().open, open = !!(j && !j.off && j.api === API);
        const mb = {}; if (open) Object.keys(j.langs || {}).forEach(l => { mb[l] = Math.max(1, Math.round([j.engine, j.langs[l].model, j.langs[l].lex, j.langs[l].vocab].reduce((s, x) => s + x.parts.reduce((t, p) => t + p[0], 0), 0) / 1e6)); });
        put({ looked: Date.now(), open: open ? 1 : null, off: j && j.off ? 1 : null, mb: open ? mb : null }); if (open !== was) redraw();
      } catch (e) {}
      looking = null;
    })();
  }
  const can = lang => !!LANGS[lang] && window.DAYLOG_EDITION !== 'foss' && device() && (look(), !!S().open);
  const ready = lang => { const f = (S().files || {})[lang]; return !!(f && f.engine && f.model && f.lex && f.vocab); };

  /* ---------- the files ---------- */
  let busy = null, got = 0, total = 0;
  const keys = x => x.parts.map((p, i) => new URL(x.f, BASE).href + '.' + i + '?' + p[1].slice(0, 12));
  function get(langs) {
    if (busy) return busy;
    return busy = (async () => {
      try {
        const r = await fetch(BASE + 'english.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('list ' + r.status); const j = await r.json();
        put({ seen: Date.now(), off: j.off ? 1 : null }); if (j.off) throw new Error('paused');
        if (j.api !== API) throw new Error('newer');
        const want = [...new Set(langs)].filter(l => LANGS[l]), files = {}, all = [];
        for (const l of want) { const x = j.langs && j.langs[l]; if (!x) throw new Error('not in the list'); files[l] = { engine: keys(j.engine), model: keys(x.model), lex: keys(x.lex), vocab: keys(x.vocab) }; }
        want.forEach(l => ['engine', 'model', 'lex', 'vocab'].forEach(n => files[l][n].forEach((k, i) => all.push([k, (n === 'engine' ? j.engine : j.langs[l][n]).parts[i]]))));
        const c = await caches.open(CACHE), miss = [], seen = new Set();
        for (const x of all) if (!seen.has(x[0]) && (seen.add(x[0]), !(await c.match(x[0])))) miss.push(x);
        total = miss.reduce((s, x) => s + x[1][0], 0); got = 0;
        for (const [k, [size, sha]] of miss) {   // each part is kept as soon as it is checked, so a new try goes on where this one stopped
          let buf; for (let n = 0; ; n++) try { const q = await fetch(k, { cache: 'no-store' }); if (!q.ok) throw new Error('part ' + q.status); buf = await q.arrayBuffer(); if (buf.byteLength !== size || hex(await crypto.subtle.digest('SHA-256', buf)) !== sha) throw new Error('damaged'); break; } catch (e) { if (n >= 3) throw e; await nap(1500 * (n + 1)); }   // three more tries
          await c.put(k, new Response(buf)); got += size; redraw();
        }
        put({ files }); const keep = new Set(Object.values(files).flatMap(f => Object.values(f).flat()));
        for (const q of await c.keys()) if (!keep.has(q.url)) await c.delete(q);   // languages no longer chosen
        if (wk && !want.includes(from)) end();
      } catch (e) {
        const m = String(e && (e.name + ' ' + e.message));
        say(/quota/i.test(m) ? 'There is no room for the English files on this device.' : /paused/.test(m) ? 'Saving in English is paused for now.' : /newer/.test(m) ? 'A newer Daylog is needed for this. Close and open the app once.' : 'Could not fetch the English files. It tries again when you are online.');
        throw e;
      } finally { busy = null; got = total = 0; redraw(); }
    })();
  }

  /* ---------- the worker, ended after a quiet minute ---------- */
  let wk = null, from = '', up = null, n = 0, t0 = 0; const wait = new Map();
  function end() { clearTimeout(t0); if (wk) wk.terminate(); wk = up = null; from = ''; wait.forEach(x => x[1](new Error('stopped'))); wait.clear(); }
  function ask(o) {
    clearTimeout(t0);
    if (!wk) { wk = new Worker('english-worker.js?v=' + (typeof APP_VERSION === 'string' ? APP_VERSION.slice(1) : '0')); wk.onerror = e => { if (e.preventDefault) e.preventDefault(); end(); };
      wk.onmessage = e => { const d = e.data, x = wait.get(d.k); if (!x) return; wait.delete(d.k); if (!wait.size) t0 = setTimeout(end, 60000); d.err ? x[1](new Error(d.err)) : x[0](d); }; }
    return new Promise((ok, no) => { const k = ++n; wait.set(k, [ok, no]); wk.postMessage(Object.assign({ k }, o)); });
  }
  function load(lang) {
    if (up && from === lang) return up;
    const f = S().files[lang]; from = lang;
    up = ask({ load: { cache: CACHE, engine: f.engine, model: f.model, lex: f.lex, vocab: f.vocab, from: lang } }); up.catch(() => end()); return up;
  }
  async function turn(text, lang) {
    if (!LANGS[lang]) throw new Error('not offered');
    if (!ready(lang)) throw new Error('not ready');
    try { await load(lang); return (await ask({ tr: String(text), from: lang })).out; }
    catch (e) { if (/missing/.test(e.message)) { end(); const f = S().files || {}; delete f[lang]; put({ files: f }); say('The English files were cleared by the browser. They are fetched again when you are online.'); } throw e; }
  }

  function hint(langs) {
    const a = (langs || []).filter(l => LANGS[l]); if (!a.length) return '';
    const kept = 'About one sentence in four comes out wrong, so what you said is kept under the recording: one tap brings it back.';
    if (busy && total) return `Fetching the English files: ${Math.round(got / 1e6)} of ${Math.round(total / 1e6)} MB.`;
    if (a.every(ready)) return `Translated on this device. ${kept}`;
    const mb = S().mb || {}, size = Math.max(...a.map(l => mb[l] || 25));
    return `Translated on this device, with one more download of about ${size} MB. ${kept}`;
  }
  async function forget() { end(); try { await caches.delete(CACHE); } catch (e) {} try { localStorage.removeItem('dp.english'); } catch (e) {} redraw(); }

  window.DaylogEnglish = { can, ready, get, turn, hint, forget, _: { LANGS, look, S, keys, BASE } };
})();
