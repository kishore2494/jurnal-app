/* A recording as pieces of plain sound (16 kHz, one channel), at most five minutes each, so that three hours never have to fit in
   memory at once. It can start anywhere (from), without opening what lies before. The browser does the decoding; here a file is only cut where it can be cut:
     .m4a / .aac from the Android recorder → AAC frames in ADTS wrapping   ·   .webm from a browser → whole clusters
   Any other file, and a short one, is decoded in one go. Used by speech.js; global DaylogSound. */
(() => {
  'use strict';
  const RATE = 16000, PIECE = 120, WHOLE = 4 * 60e3;   // seconds opened at a time; ms up to which a file is opened at once
  async function pcm(buf) {
    const C = self.OfflineAudioContext || self.webkitOfflineAudioContext, a = await new C(1, 1, RATE).decodeAudioData(buf);
    const n = a.numberOfChannels, x = a.getChannelData(0); if (n < 2) return x;
    const y = a.getChannelData(1), o = new Float32Array(x.length); for (let i = 0; i < o.length; i++) o[i] = (x[i] + y[i]) / 2; return o;
  }
  /* ---------- AAC ---------- */
  const RATES = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
  function adts(len, ri, ch) { const n = len + 7; return [0xff, 0xf1, 0x40 | ri << 2 | ch >> 2, (ch & 3) << 6 | n >> 11, n >> 3 & 255, (n & 7) << 5 | 0x1f, 0xfc]; }
  function adtsFrames(u) {   // [{ at, len }] with the seven header bytes inside; null when it is not that
    const f = []; let i = 0, ri = 0; while (i + 7 <= u.length) { if (u[i] !== 0xff || (u[i + 1] & 0xf6) !== 0xf0) { if (!f.length) return null; i++; continue; } const n = (u[i + 3] & 3) << 11 | u[i + 4] << 3 | u[i + 5] >> 5; if (n < 7 || i + n > u.length) break; ri = u[i + 2] >> 2 & 15; f.push([i, n]); i += n; }
    return f.length && RATES[ri] ? { f, rate: RATES[ri], head: null } : null;
  }
  function mp4Frames(u) {
    const v = new DataView(u.buffer, u.byteOffset, u.length), name = p => String.fromCharCode(u[p + 4], u[p + 5], u[p + 6], u[p + 7]);
    const kids = (a, b) => { const o = []; while (a + 8 <= b) { let n = v.getUint32(a), h = 8; if (n === 1) { n = Number(v.getBigUint64(a + 8)); h = 16; } if (n === 0) n = b - a; if (n < h || a + n > b) break; o.push({ t: name(a), a: a + h, b: a + n }); a += n; } return o; };
    const get = (b, path) => path.split('/').reduce((x, t) => x && kids(x.a, x.b).find(k => k.t === t), b), moov = kids(0, u.length).find(k => k.t === 'moov'); if (!moov) return null;
    for (const trak of kids(moov.a, moov.b).filter(k => k.t === 'trak')) {
      const st = get(trak, 'mdia/minf/stbl'); if (!st) continue; const box = t => kids(st.a, st.b).find(k => k.t === t), sd = box('stsd'), sz = box('stsz'), sc = box('stsc'), co = box('stco') || box('co64'); if (!sd || !sz || !sc || !co || name(sd.a + 8) !== 'mp4a') continue;
      // esds: the decoder's own description of the sound (kind, rate, channels) stands behind tag 5
      let e = -1; for (let i = sd.a + 16; i + 4 < sd.b; i++) if (name(i - 4) === 'esds') { e = i + 4; break; } if (e < 0) return null;
      let q = e + 4, asc = -1; while (q < sd.b) { const tag = u[q++]; let n = 0, c; do { c = u[q++]; n = n << 7 | c & 127; } while (c & 128); if (tag === 3) q += 3; else if (tag === 4) q += 13; else if (tag === 5) { asc = q; break; } else q += n; }
      if (asc < 0) return null; const kind = u[asc] >> 3, ri = (u[asc] & 7) << 1 | u[asc + 1] >> 7, ch = u[asc + 1] >> 3 & 15; if (kind !== 2 || !RATES[ri] || !ch || ch > 2) return null;   // plain AAC only
      const one = v.getUint32(sz.a + 4), n = v.getUint32(sz.a + 8), big = co.t === 'co64', nc = v.getUint32(co.a + 4), ns = v.getUint32(sc.a + 4); if (!n) return null;
      const f = []; let s = 0, r = 0; for (let c = 0; c < nc && s < n; c++) { while (r + 1 < ns && v.getUint32(sc.a + 8 + (r + 1) * 12) <= c + 1) r++; let p = big ? Number(v.getBigUint64(co.a + 8 + c * 8)) : v.getUint32(co.a + 8 + c * 4); for (let k = v.getUint32(sc.a + 12 + r * 12); k > 0 && s < n; k--, s++) { const len = one || v.getUint32(sz.a + 12 + s * 4); if (p + len > u.length) return f.length ? { f, rate: RATES[ri], head: [ri, ch] } : null; f.push([p, len]); p += len; } }
      return { f, rate: RATES[ri], head: [ri, ch] };
    }
    return null;
  }
  async function* aac(u, t, from) {   // each piece starts two frames early: a frame needs the one before it, those two are cut off again
    const per = Math.floor(PIECE * t.rate / 1024), at = i => Math.round(i * 1024 * RATE / t.rate), i0 = Math.floor(from / at(per)) * per;
    for (let i = i0; i < t.f.length; i += per) {
      const a = Math.max(0, i - 2), fr = t.f.slice(a, i + per), o = new Uint8Array(fr.reduce((s, x) => s + x[1] + (t.head ? 7 : 0), 0)); let p = 0;
      fr.forEach(([at, len]) => { if (t.head) { o.set(adts(len, t.head[0], t.head[1]), p); p += 7; } o.set(u.subarray(at, at + len), p); p += len; });
      const x = await pcm(o.buffer); yield x.subarray(at(i - a) + (i === i0 ? from - at(i) : 0));
    }
  }
  /* ---------- WebM: header, then clusters; a cluster may not say how long it is ---------- */
  function clusters(u) {
    const id = p => { const n = Math.clz32(u[p]) - 23; if (n < 1 || n > 4 || p + n > u.length) return null; let v = 0; for (let i = 0; i < n; i++) v = v * 256 + u[p + i]; return [v, n]; };
    const size = p => { const n = Math.clz32(u[p]) - 23; if (n < 1 || n > 8 || p + n > u.length) return null; let v = u[p] & (1 << 8 - n) - 1, all = v === (1 << 8 - n) - 1; for (let i = 1; i < n; i++) { v = v * 256 + u[p + i]; if (u[p + i] !== 255) all = false; } return [all ? -1 : v, n]; };
    let p = 0; const e = id(0); if (!e || e[0] !== 0x1A45DFA3) return null; const es = size(4); if (!es) return null; p = 4 + es[1] + es[0]; const s = id(p); if (!s || s[0] !== 0x18538067) return null; const ss = size(p + 4); if (!ss) return null; p += 4 + ss[1];
    const at = [], ms = []; let inC = false; while (p < u.length) { const i = id(p); if (!i) break; const z = size(p + i[1]); if (!z) break; const body = p + i[1] + z[1];
      if (i[0] === 0x1F43B675) { at.push(p); ms.push(0); inC = true; p = body; continue; }                                    // go in: its first child says when it starts
      if (inC && i[0] === 0xE7) { let v = 0; for (let k = 0; k < z[0]; k++) v = v * 256 + u[body + k]; ms[ms.length - 1] = v; }
      if (z[0] < 0) break; p = body + z[0]; }
    return at.length > 1 ? { at, ms } : null;
  }
  async function* webm(u, c, from) {
    const head = u.subarray(0, c.at[0]), t = i => (c.ms[i] - c.ms[0]) * RATE / 1000; let a = 0; while (a + 1 < c.at.length && t(a + 1) <= from) a++; let skip = Math.round(from - t(a));
    for (let i = a + 1; i <= c.at.length; i++) if (i === c.at.length || c.ms[i] - c.ms[a] >= PIECE * 1000) { const x = await pcm(await new Blob([head, u.subarray(c.at[a], i < c.at.length ? c.at[i] : u.length)]).arrayBuffer()); yield x.subarray(skip); skip = 0; a = i; }
  }
  /* → pieces of sound of at most `len` seconds, one after the other, each ending in the quietest moment of its last 20 seconds (15 in short ones), so no
     word is cut in two. from: samples (16 kHz) that were handed out before. */
  async function* pieces(blob, ms, from = 0, len = 300) {
    const buf = await blob.arrayBuffer(), u = new Uint8Array(buf); let src = null;
    if (!(ms > 0 && ms <= WHOLE)) { const m = u.length > 8 && String.fromCharCode(u[4], u[5], u[6], u[7]) === 'ftyp' ? mp4Frames(u) : u[0] === 0xff ? adtsFrames(u) : null, c = m ? null : clusters(u); src = m ? aac(u, m, from) : c ? webm(u, c, from) : null; }
    if (!src) src = (async function* () { yield (await pcm(buf)).subarray(from); })();
    let rest = new Float32Array(0);
    for await (const x of src) {
      const all = new Float32Array(rest.length + x.length); all.set(rest); all.set(x, rest.length); rest = all;
      while (rest.length > len * 1.2 * RATE) { const cut = quiet(rest, len * RATE, Math.min(20, len / 3)); yield rest.slice(0, cut); rest = rest.slice(cut); }
    }
    if (rest.length) yield rest;
  }
  function quiet(x, end, back = 20) { const W = 4800, H = 1600; let best = Infinity, at = end; for (let i = Math.max(0, end - back * RATE); i + W <= end; i += H) { let s = 0; for (let j = i; j < i + W; j += 4) s += Math.abs(x[j]); if (s < best) { best = s; at = i + W / 2; } } return at; }
  self.DaylogSound = { pieces, RATE, _: { adtsFrames, mp4Frames, clusters, quiet, adts } };
})();
