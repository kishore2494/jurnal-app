/* The photo reader of Photo to calories, off the screen's thread. Started by food.js, ended by it after a quiet minute.
   In:  { k, load: { cache, parts: [url…] } }   |   { k, see: Uint8ClampedArray (256 × 256 × 4) }
   Out: { k, at: 0…1 } while it looks, { k, v: the picture's own numbers (Int8Array), s: how close every name is, names, foods: how many of them are dishes }, { k, err } */
importScripts('photo-eye.js' + self.location.search);
let eye = null;
async function load(o) {
  const c = await caches.open(o.cache), bufs = []; for (const u of o.parts) { const r = await c.match(u); if (!r) throw new Error('missing'); bufs.push(await r.arrayBuffer()); }
  const all = new Uint8Array(bufs.reduce((a, b) => a + b.byteLength, 0)); let at = 0; for (let i = 0; i < bufs.length; i++) { all.set(new Uint8Array(bufs[i]), at); at += bufs[i].byteLength; bufs[i] = null; }
  eye = await DaylogEye.load(all.buffer); return { core: eye.core, bytes: eye.bytes };
}
function see(rgba, step) {
  const v = eye.see(rgba, step); let m = 1e-9; for (const x of v) m = Math.max(m, Math.abs(x));
  return { v: Int8Array.from(v, x => Math.round(x / m * 127)), s: eye.near(v), names: eye.names, foods: eye.foods };
}
let line = Promise.resolve();
self.onmessage = e => { line = line.then(async () => { const q = e.data; try {
  if (q.load) self.postMessage(Object.assign({ k: q.k }, await load(q.load)));
  else { if (!eye) throw new Error('missing'); self.postMessage(Object.assign({ k: q.k }, see(q.see, x => self.postMessage({ k: q.k, at: x })))); }
} catch (x) { self.postMessage({ k: q.k, err: String(x && x.message || x) }); } }); };
