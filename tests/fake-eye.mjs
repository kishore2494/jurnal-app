// A small made-up file for the photo reader (photo-eye.js), so the tests can go the whole way without the real 50 MB: the same kind of file, one layer,
// numbers from a dice. A picture of one plain colour always gives the same answer, so a dish can be tied to a colour.
import { createHash } from 'node:crypto';
await import('../photo-eye.js'); const Eye = globalThis.DaylogEye;
export async function fakeEye(names, no, ties) {   // ties: { 'biryani': [r, g, b] }, for a name of either list
  const D = 64, H = 2, F = 128, P = 32, S = 256, PD = 3 * P * P, N = 64, BLK = 64, parts = {}, blob = []; let at = 0, seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const put = (n, a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (8 - at % 8) % 8; if (pad) { blob.push(Buffer.alloc(pad)); at += pad; } parts[n] = [at, a.length]; blob.push(b); at += b.length; };
  const f = (n, g) => Float32Array.from({ length: n }, g), lin = (n, o, d) => { put(n, Uint8Array.from({ length: o * d / 2 }, () => rnd() * 256 | 0).map(x => ((x & 15) === 8 ? x ^ 1 : x) >> 4 === 8 ? x ^ 16 : x)); put(n + '.u', Uint8Array.from({ length: o * d / BLK }, () => 120 + rnd() * 130 | 0)); put(n + '.s', f(o, () => .0002 + rnd() * .0002)); put(n + '.b', f(o, () => rnd() * .2 - .1)); };
  put('pe', Int8Array.from({ length: D * PD }, () => rnd() * 200 - 100 | 0)); put('pe.s', f(D, () => .0002)); put('pe.b', f(D, () => rnd() - .5)); put('pos', f(N * D, () => rnd() * .4 - .2)); put('probe', f(D, () => rnd() - .5));
  lin('0.qkv', 3 * D, D); lin('0.wo', D, D); lin('0.f1', F, D); lin('0.f2', D, F); lin('h.kv', 2 * D, D); lin('h.wo', D, D); lin('h.f1', F, D); lin('h.f2', D, F);
  for (const n of ['0.n1', '0.n2', 'pn', 'h.n']) { put(n, f(D, () => .8 + rnd() * .4)); put(n + '.b', f(D, () => rnd() * .2 - .1)); }
  const all = names.concat(no), nv = Int8Array.from({ length: all.length * D }, () => rnd() * 254 - 127 | 0), build = () => { const save = [blob.length, at]; put('nv', nv); const h = Buffer.from(JSON.stringify({ id: 'eye-test', names, no: no.length, patch: P, size: S, dim: D, heads: H, layers: 1, ff: F, eps: 1e-6, blk: BLK, parts })), pad = (8 - (8 + h.length) % 8) % 8, len = Buffer.alloc(4); len.writeUInt32LE(h.length); const b = Buffer.concat([Buffer.from('DFM1'), len, h, Buffer.alloc(pad), ...blob]); blob.length = save[0]; at = save[1]; return b; };
  let b = build(); const eye = await Eye.load(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  for (const [n, c] of Object.entries(ties)) { const px = new Uint8Array(S * S * 4); for (let i = 0; i < px.length; i += 4) { px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255; } const v = eye.see(px), m = Math.max(...v.map(Math.abs)), i = all.indexOf(n); if (i < 0) throw new Error(n); for (let k = 0; k < D; k++) nv[i * D + k] = Math.round(v[k] / m * 127); }
  b = build(); const cut = Math.ceil(b.length / 3), P3 = [0, 1, 2].map(i => b.subarray(i * cut, (i + 1) * cut));
  return { files: P3, list: { api: 1, eye: { id: 'eye-test', sees: 'test', file: 'food/eye-test', parts: P3.map(x => [x.length, createHash('sha256').update(x).digest('hex')]) } }, whole: b };
}
