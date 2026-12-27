/* Daylog's small language model, off the screen's thread (Settings ▸ Labs ▸ Meaning). Started by mind.js when there is
   something to read, ended by it after a quiet minute, which gives the memory back.
   In:  { k, load: { cache, parts: [url…] } }   |   { k, vec: [text…] }
   Out: { k, head }                             |   { k, v: Int8Array(n × dim) }   |   { k, err } */
importScripts('words.js' + self.location.search);
let model = null;
async function load(o) {
  const c = await caches.open(o.cache), bufs = [];
  for (const u of o.parts) { const r = await c.match(u); if (!r) throw new Error('missing'); bufs.push(await r.arrayBuffer()); }
  const all = new Uint8Array(bufs.reduce((a, b) => a + b.byteLength, 0)); let at = 0;
  for (let i = 0; i < bufs.length; i++) { all.set(new Uint8Array(bufs[i]), at); at += bufs[i].byteLength; bufs[i] = null; }
  model = await DaylogWords.load(all.buffer, { plain: !!o.plain });
  const h = Object.assign({}, model.head); delete h.chars; delete h.parts; delete h.bytes; h.simd = model.simd; return h;
}
function vec(texts) {   // whole numbers from -127 to 127: 384 bytes a sentence, and the same order of closeness
  const D = model.dim, out = new Int8Array(texts.length * D);
  texts.forEach((t, i) => { const v = model.vec(t); let m = 1e-9; for (let k = 0; k < D; k++) m = Math.max(m, Math.abs(v[k])); for (let k = 0; k < D; k++) out[i * D + k] = Math.round(v[k] / m * 127); });
  return out;
}
let line = Promise.resolve();
self.onmessage = e => { line = line.then(async () => { const q = e.data; try {
  if (q.load) self.postMessage({ k: q.k, head: await load(q.load) });
  else { if (!model) throw new Error('no model'); const v = vec(q.vec); self.postMessage({ k: q.k, v }, [v.buffer]); }
} catch (x) { self.postMessage({ k: q.k, err: String(x && x.message || x) }); } }); };
