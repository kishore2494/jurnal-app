/* Daylog's eye: a photo goes in, a list of 768 numbers comes out; a dish whose name gives a close list is what is on the plate.
   The network is the picture half of SigLIP 2 (Google, Apache 2.0), kept in 4 bits and worked out here with whole numbers. No library, no server.
   File: "DFM1", header length (u32), header (JSON), then the parts the header names. */
(function (root) {
const CORES = ['/*DOT*/', '/*CORE*/'];   // the fast steps as WebAssembly: eye-core-dot (relaxed SIMD, Chrome 114), eye-core (SIMD, Chrome 91)
  const TOP = 6, STEP = 512, gt = new Float32Array(2 * TOP * STEP + 2); for (let i = 0; i < gt.length; i++) { const x = i / STEP - TOP; gt[i] = .5 * x * (1 + Math.tanh(Math.sqrt(2 / Math.PI) * (x + .044715 * x * x * x))); }
  async function load(buf, opt) {
    opt = opt || {}; const u8 = new Uint8Array(buf); if (String.fromCharCode(u8[0], u8[1], u8[2], u8[3]) !== 'DFM1') throw new Error('not an eye file');
    const hn = new DataView(buf).getUint32(4, true), h = JSON.parse(new TextDecoder().decode(u8.subarray(8, 8 + hn))), base = 8 + hn + (8 - (8 + hn) % 8) % 8, part = (n, T) => { const p = h.parts[n]; if (!p) throw new Error('part ' + n); return new T(buf, base + p[0], p[1]); };
    const D = h.dim, H = h.heads, F = h.ff, hd = D / H, side = h.size / h.patch, N = side * side, PD = 3 * h.patch * h.patch, blk = h.blk;
    // name, outputs, inputs
    const LIN = [['pe', D, PD]]; for (let i = 0; i < h.layers; i++) LIN.push([i + '.qkv', 3 * D, D], [i + '.wo', D, D], [i + '.f1', F, D], [i + '.f2', D, F]); LIN.push(['h.kv', 2 * D, D], ['h.wo', D, D], ['h.f1', F, D], ['h.f2', D, F]);
    const need = LIN.reduce((s, l) => s + l[1] * l[2] + 8 * l[1] + 64, 0), work = 4 * N * (6 * D + F + PD) + N * Math.max(F, PD) + 2 * PD * blk + 4 * D * (4 * h.layers + 12) + 400000, bytes = 65536 + need + work;
    // both cores, two ways of multiplying each: the quickest of those that are exact on this processor (relaxed SIMD is slower on some phones, and wrong on some laptops)
    let x = null, mul = null, best = 1e9; const X0 = 65536, W0 = X0 + 4 * D, Y0 = W0 + 32 * D;
    for (const [n, k] of [['dot', CORES[0]], ['simd', CORES[1]]]) { if (opt.core && !opt.core.startsWith(n)) continue;
      let y; try { const bin = Uint8Array.from(atob(k), c => c.charCodeAt(0)); if (k.length < 20 || !WebAssembly.validate(bin)) continue; y = (await WebAssembly.instantiate(bin, { env: { abort() { throw new Error('core'); } } })).instance.exports; } catch (e) { continue; }
      y.memory.grow(2); const b = new Int8Array(y.memory.buffer), r = new Int32Array(y.memory.buffer); for (let k = 0; k < 4 * D; k++) b[X0 + k] = k % 3 ? -127 : (k * 31) % 255 - 127; for (let k = 0; k < 32 * D; k++) b[W0 + k] = k % 5 ? (k * 7919) % 255 - 127 : -127;
      const exact = f => { y[f](X0, 4, D, W0, 32, Y0); for (let i = 0; i < 4; i++) for (let o = 0; o < 32; o++) { let s = 0; for (let k = 0; k < D; k++) s += b[X0 + i * D + k] * b[W0 + o * D + k]; if (s !== r[(Y0 >> 2) + i * 32 + o]) return false; } return true; };
      for (const f of ['m2', 'm4']) { if ((opt.core && !(n + f).startsWith(opt.core)) || !exact(f)) continue;
        for (let z = 0; z < 40; z++) y[f](X0, 4, D, W0, 32, Y0); for (let g = 0; g < 4; g++) { const t = performance.now(); for (let z = 0; z < 50; z++) y[f](X0, 4, D, W0, 32, Y0); const e = performance.now() - t; if (e < best) { best = e; x = y; mul = y[f]; h.core = n + f; } } } }
    if (!x) throw new Error('no SIMD'); const mem = x.memory, more = Math.ceil((bytes - mem.buffer.byteLength) / 65536); if (more > 0) mem.grow(more);
    const f32 = new Float32Array(mem.buffer), i32 = new Int32Array(mem.buffer), i8 = new Int8Array(mem.buffer), b8 = new Uint8Array(mem.buffer); let at = 65536; const room = n => { const a = at; at = Math.ceil((at + n) / 16) * 16; return a; }, put = a => { const o = room(a.length * 4); f32.set(a, o >> 2); return o; };
    const W = {}, tmp = room(PD * 2), tmu = room(4096);
    for (const [n, o, d] of LIN) { const w = { o, d, at: room(o * d), b: put(part(n + '.b', Float32Array)) }, s = Float32Array.from(part(n + '.s', Float32Array));
      if (!h.parts[n + '.u']) i8.set(part(n, Int8Array), w.at); else { const c = part(n, Uint8Array), u = part(n + '.u', Uint8Array), nb = d / blk, hb = d / 2; for (let r = 0; r < o; r++) { b8.set(c.subarray(r * hb, (r + 1) * hb), tmp); b8.set(u.subarray(r * nb, (r + 1) * nb), tmu); s[r] *= x.row(tmp, tmu, d, blk, w.at + r * d); } }
      w.s = put(s); W[n] = w; }
    const LN = n => [put(part(n, Float32Array)), put(part(n + '.b', Float32Array))], ln = []; for (let i = 0; i < h.layers; i++) ln.push([LN(i + '.n1'), LN(i + '.n2')]); const pn = LN('pn'), hn2 = LN('h.n'), pos = put(part('pos', Float32Array)), probe = put(part('probe', Float32Array));
    const sc = room(4 * N), XI = room(N * Math.max(F, PD)), X = room(4 * N * PD), A = room(4 * N * D), Q = room(4 * N * 3 * D), G = room(4 * N * F), O = room(4 * N * D), T = room(4 * N);
    const times = (w, a, n, y) => { x.q8(a, n, w.d, XI, sc); mul(XI, n, w.d, w.at, w.o, y); x.dq(y, n, w.o, sc, w.s, w.b); };
    const gelu = (a, n) => { for (let i = a >> 2, e = i + n; i < e; i++) { const v = f32[i]; if (v >= TOP) continue; if (v <= -TOP) { f32[i] = 0; continue; } const p = (v + TOP) * STEP, j = p | 0; f32[i] = gt[j] + (gt[j + 1] - gt[j]) * (p - j); } };
    const soft = (top, n) => { let s = 0; const t = T >> 2; for (let j = 0; j < n; j++) s += f32[t + j] = Math.exp(f32[t + j] - top); s = 1 / s; for (let j = 0; j < n; j++) f32[t + j] *= s; }, f = 1 / Math.sqrt(hd);
    /* rgba: size × size × 4 bytes, as a canvas gives them. step(done) is called from 0 to 1 */
    function see(rgba, step) {
      const P = h.patch, S = h.size, x0 = X >> 2; for (let c = 0; c < 3; c++) for (let r = 0; r < S; r++) for (let q = 0; q < S; q++) f32[x0 + ((r / P | 0) * side + (q / P | 0)) * PD + c * P * P + (r % P) * P + q % P] = rgba[(r * S + q) * 4 + c] / 127.5 - 1;
      times(W.pe, X, N, A); x.add(A, pos, N * D);
      for (let i = 0; i < h.layers; i++) { const [n1, n2] = ln[i];
        x.norm(A, O, N, D, n1[0], n1[1], h.eps); times(W[i + '.qkv'], O, N, Q);
        for (let a = 0; a < H; a++) for (let j = 0; j < N; j++) { const q = Q + 4 * (j * 3 * D + a * hd); soft(x.look(q, Q + 4 * (D + a * hd), N, 3 * D, hd, f, T), N); x.mix(T, Q + 4 * (2 * D + a * hd), N, 3 * D, hd, X + 4 * (j * D + a * hd)); }
        times(W[i + '.wo'], X, N, O); x.add(A, O, N * D); x.norm(A, O, N, D, n2[0], n2[1], h.eps); times(W[i + '.f1'], O, N, G); gelu(G, N * F); times(W[i + '.f2'], G, N, O); x.add(A, O, N * D); if (step) step((i + 1) / (h.layers + 1)); }
      x.norm(A, O, N, D, pn[0], pn[1], h.eps); times(W['h.kv'], O, N, Q);
      for (let a = 0; a < H; a++) { soft(x.look(probe + 4 * a * hd, Q + 4 * a * hd, N, 2 * D, hd, f, T), N); x.mix(T, Q + 4 * (D + a * hd), N, 2 * D, hd, X + 4 * a * hd); }
      times(W['h.wo'], X, 1, A); x.norm(A, O, 1, D, hn2[0], hn2[1], h.eps); times(W['h.f1'], O, 1, G); gelu(G, F); times(W['h.f2'], G, 1, O); x.add(A, O, D);
      const v = f32.slice(A >> 2, (A >> 2) + D); let z = 0; for (const k of v) z += k * k; z = 1 / Math.sqrt(z || 1); return v.map(k => k * z);
    }
    const nv = h.names ? Int8Array.from(part('nv', Int8Array)) : null, all = nv ? nv.length / D : 0;   // the names, dishes first, then things that are not food
    /* how close a picture's numbers are to every name, -1 to 1 */
    const near = v => { const out = new Float32Array(all); for (let i = 0; i < all; i++) { let s = 0, z = 0; for (let k = 0, o = i * D; k < D; k++) { s += v[k] * nv[o + k]; z += nv[o + k] * nv[o + k]; } out[i] = s / Math.sqrt(z || 1); } return out; };
    return { id: h.id, size: h.size, dim: D, core: h.core, names: h.names || [], foods: (h.names || []).length, near, see, bytes: mem.buffer.byteLength };
  }
  const api = { load }; if (typeof module === 'object' && module.exports) module.exports = api; else root.DaylogEye = api;
})(typeof self !== 'undefined' ? self : globalThis);
