/* Into English, off the screen's thread and on this device only. Started by english.js, ended by it after a quiet minute.
   The translator is Firefox Translations (Mozilla, MPL 2.0): english-engine.js is Mozilla's glue for bergamot-translator, unchanged;
   its wasm and one model per language come from the Cache API, gzipped, in parts, as in speech-worker.js. Nothing here uses the network.
   In:  { k, load: { cache, engine: [key…], model: [key…], lex: [key…], vocab: [key…], from } }  → { k, ok }   (one language at a time)
        { k, tr: text, from: 'ta' }  → { k, out }   line breaks kept, lines without Indian letters left as they are
   An error: { k, err }. "missing" = the browser threw a file away. */
'use strict';
importScripts('english-engine.js', 'spoken.js');
/* as Firefox's translations-engine.worker.js sets it; these models are int8 with alphas */
const CONFIG = '\n' + Object.entries({ 'beam-size': 1, normalize: '1.0', 'word-penalty': 0, 'max-length-break': 128, 'mini-batch-words': 1024, workspace: 128,
  'max-length-factor': '2.0', 'skip-cost': 'true', 'cpu-threads': 0, quiet: 'true', 'quiet-translation': 'true', 'gemm-precision': 'int8shiftAlphaAll', alignment: 'soft' })
  .map(([k, v]) => `            ${k}: ${v}\n`).join('') + '            ';
const INDIC = /[ऀ-෿]/, LONG = 60;   // Devanagari to Sinhala; a piece of more words than LONG is cut at its commas
let B = null, svc = null, model = null, from = '';

async function bytes(cache, keys) {
  const c = await caches.open(cache), parts = [];
  for (const k of keys) { const r = await c.match(k); if (!r) throw new Error('missing'); parts.push(await r.blob()); }
  return new Uint8Array(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
async function load(o) {
  if (!B) {
    const wasmBinary = await bytes(o.cache, o.engine);
    B = await new Promise((ok, no) => { const m = loadBergamot({ INITIAL_MEMORY: 41943040, print() {}, printErr() {}, wasmBinary, onAbort: () => no(new Error('the engine did not start')), onRuntimeInitialized: () => Promise.resolve().then(() => ok(m)) }); });
    svc = new B.BlockingService({ cacheSize: 0 });
  }
  if (model) { model.delete(); model = null; from = ''; }
  const mem = (b, align) => { const m = new B.AlignedMemory(b.length, align); m.getByteArrayView().set(b); return m; }, vocab = new B.AlignedMemoryList();
  vocab.push_back(mem(await bytes(o.cache, o.vocab), 64));
  model = new B.TranslationModel(o.from, 'en', CONFIG, mem(await bytes(o.cache, o.model), 256), mem(await bytes(o.cache, o.lex), 64), vocab, null);
  from = o.from;
}
/* sentences of a line; one longer than LONG words is cut at its commas */
function pieces(s) {
  const out = [];
  for (const x of s.match(/[^.!?।॥]+[.!?।॥]*\s*/g) || []) {
    if (x.split(/\s+/).length <= LONG) { out.push(x.trim()); continue; }
    let cur = ''; for (const c of x.split(/(?:,\s*)/)) { if (cur && (cur + ' ' + c).split(/\s+/).length > LONG) { out.push(cur + ','); cur = c; } else cur = cur ? cur + ', ' + c : c; }
    if (cur) out.push(cur.trim());
  }
  return out.filter(Boolean);
}
function run(texts) {
  if (!texts.length) return [];
  const msg = new B.VectorString(), opt = new B.VectorResponseOptions(), out = [];
  try {
    for (const t of texts) { msg.push_back(t); opt.push_back({ qualityScores: false, alignment: false, html: false }); }
    const r = svc.translate(model, msg, opt); for (let i = 0; i < texts.length; i++) out.push(r.get(i).getTranslatedText()); r.delete();
  } finally { msg.delete(); opt.delete(); }
  return out;
}
function tr(text, lang) {
  if (!model || lang !== from) throw new Error('not loaded');
  const S = self.DaylogSpoken, lines = String(text).split('\n'), todo = [];
  lines.forEach((l, i) => { if (INDIC.test(l)) todo.push([i, pieces(S.text(l.trim(), lang))]); });
  const all = run(todo.flatMap(x => x[1])); let at = 0;
  for (const [i, p] of todo) {
    const l = lines[i], en = S.after(all.slice(at, at += p.length).join(' '), l.trim(), lang);
    lines[i] = l.slice(0, l.length - l.trimStart().length) + en + l.slice(l.trimEnd().length);   // the line's own spaces stay
  }
  return lines.join('\n');
}
let line = Promise.resolve();
self.onmessage = e => { line = line.then(async () => { const q = e.data; try {
  if (q.load) { await load(q.load); self.postMessage({ k: q.k, ok: 1 }); } else self.postMessage({ k: q.k, out: tr(q.tr, q.from) });
} catch (x) { self.postMessage({ k: q.k, err: String(x && x.message || x) }); } }); };
