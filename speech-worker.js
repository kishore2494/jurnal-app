/* Speech to text, off the screen's thread and on this device only. Started by speech.js while there is something to write down,
   ended by it after a quiet minute, which gives the memory back. The recognizer is tinyasr (Apache 2.0, github.com/dkaraush/tinyasr):
   speech-engine.wasm, built from its source, takes no network and no files: it gets sound and gives words.
   In:  { k, load: { cache, engine, vad: [key…], para: [key…], lid: [key…] | null, packs: { name: [key…] } } }     → { k, ok }
        { k, hear: { pcm: Float32Array (16 kHz, one channel), langs: [[code, pack]…], names } }  → { k, at: 0..1 }…, then { k, words: [[text, from, to, join]…], lang }
   An error: { k, err }. "missing" = the browser threw a file away. */
'use strict';
let ex = null, set = null, lid = 0, lidL = []; const packs = {};
const mem = () => new Uint8Array(ex.memory.buffer), enc = new TextEncoder(), dec = new TextDecoder();
const put = b => { const p = ex.tinyasr_alloc(b.length); mem().set(b, p); return [p, b.length]; }, free = a => ex.tinyasr_dealloc(a[0], a[1]), cstr = s => put(enc.encode(s + '\0'));
const str = p => { const m = mem(); let e = p; while (m[e]) e++; return dec.decode(m.slice(p, e)); };
function sound(a, f) { const p = ex.tinyasr_alloc(a.length * 4); new Float32Array(ex.memory.buffer, p, a.length).set(a); try { return f(p); } finally { ex.tinyasr_dealloc(p, a.length * 4); } }
function fails(make) { const e = ex.tinyasr_alloc(512); mem()[e] = 0; try { const p = make(e, 512); if (!p) throw new Error(str(e) || 'did not start'); return p; } finally { ex.tinyasr_dealloc(e, 512); } }
async function bytes(keys, zipped) {
  const c = await caches.open(set.cache), parts = [];
  for (const k of keys) { const r = await c.match(k); if (!r) throw new Error('missing'); parts.push(await r.blob()); }
  const b = new Blob(parts); return new Uint8Array(await (zipped ? new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))) : b).arrayBuffer());
}
async function load(o) {
  set = o; ex = (await WebAssembly.instantiate(await bytes([o.engine]), { env: { now: () => performance.now() / 1000 } })).instance.exports;
  if (o.lid) { const b = await bytes(o.lid, true), a = put(b); lid = ex.tinylid_load(a[0], a[1]); free(a); if (!lid) throw new Error('language file'); const n = ex.tinylid_num_languages(lid); for (let i = 0; i < n; i++) lidL.push(str(ex.tinylid_language(lid, i))); }
}
async function pack(name) {
  if (packs[name]) return packs[name];
  const m = put(await bytes(set.packs[name], true)), v = put(await bytes(set.vad, true));
  const h = fails((e, n) => ex.tinyasr_load(m[0], m[1], v[0], v[1], e, n)); free(m); free(v);
  if (set.para) { const p = put(await bytes(set.para, true)), e = ex.tinyasr_alloc(256); ex.tinyasr_set_para(h, p[0], p[1], e, 256); free(p); ex.tinyasr_dealloc(e, 256); }   // without paragraphs it still works
  return (packs[name] = h);
}
/* two languages chosen: which of them is this? Asked of the half minute with the most sound in it. */
function which(pcm, langs) {
  if (langs.length < 2 || !lid) return langs[0];
  const N = 30 * 16000; let at = 0, best = -1; for (let i = 0; i < pcm.length; i += N) { let s = 0; for (let j = i; j < Math.min(i + N, pcm.length); j += 16) s += Math.abs(pcm[j]); if (s > best) { best = s; at = i; } }
  const x = pcm.subarray(at, at + N), out = ex.tinyasr_alloc(lidL.length * 4);
  const rc = sound(x, p => ex.tinylid_predict(lid, p, x.length, 16000, 0, out)), P = new Float32Array(ex.memory.buffer, out, lidL.length).slice(); ex.tinyasr_dealloc(out, lidL.length * 4); if (rc !== 0) return langs[0];
  const root = c => c.toLowerCase().split(/[-_]/)[0], how = l => Math.max(0, ...lidL.map((c, i) => root(c) === root(l[0]) ? P[i] : 0));
  return langs.slice().sort((a, b) => how(b) - how(a))[0];
}
async function hear(o, k) {
  const L = which(o.pcm, o.langs), m = await pack(L[1]), l = cstr(L[0]), words = [], n = o.pcm.length;
  let f; try { f = fails((e, z) => ex.tinyasr_file_new(m, l[0], 0, e, z)); } finally { free(l); }
  try {
    if (o.names) { const c = cstr(o.names); ex.tinyasr_file_set_context(f, 0, c[0], 0, 0); free(c); }
    const take = () => { for (let r; (r = ex.tinyasr_file_next(f));) JSON.parse(str(r)).forEach(w => words.push([w.text, w.start, w.end, w.join ? 1 : 0])); };
    for (let i = 0; i < n; i += 80000) { const x = o.pcm.subarray(i, Math.min(n, i + 80000)); sound(x, p => ex.tinyasr_file_push(f, p, x.length)); take(); self.postMessage({ k, at: Math.min(1, (i + x.length) / n) }); }
    ex.tinyasr_file_finish(f); take();
  } finally { ex.tinyasr_file_free(f); }
  return { words, lang: L[0] };
}
let line = Promise.resolve();
self.onmessage = e => { line = line.then(async () => { const q = e.data; try {
  if (q.load) { await load(q.load); self.postMessage({ k: q.k, ok: 1 }); } else self.postMessage(Object.assign({ k: q.k }, await hear(q.hear, q.k)));
} catch (x) { self.postMessage({ k: q.k, err: String(x && x.message || x) }); } }); };
