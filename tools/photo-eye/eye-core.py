"""python3 eye-core.py: writes eye-core.ts and eye-core-dot.ts, the fast steps of the engine that looks at a photo (eye.js).
The heavy step is the one of the words engine (make-core.py); the others are the small steps around it, four numbers at a time."""
import os, re
h = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(h, 'make-core.py')).read(); ns = {}; exec(src[src.index('def gen'):src.index('import os; h')], ns)
MORE = r'''
// a row of n weights: 4 bits each in the file, a byte of scale for every blk of them -> whole numbers from -127 to 127, one scale a row
export function row(src: usize, u: usize, n: i32, blk: i32, dst: usize): f32 {
  let top: i32 = 1; const nb = n / blk;
  for (let b: i32 = 0; b < nb; b++) { const us = <i32>load<u8>(u + b); let m: i32 = 0; const s = src + <usize>(b * blk / 2);
    for (let k: usize = 0; k < <usize>(blk / 2); k++) { const v = <i32>load<i8>(s + k), lo = (v << 28) >> 28, hi = v >> 4, a = lo < 0 ? -lo : lo, c = hi < 0 ? -hi : hi; if (a > m) m = a; if (c > m) m = c; }
    if (m * us > top) top = m * us; }
  for (let b: i32 = 0; b < nb; b++) { const f = <f32>load<u8>(u + b) * <f32>127 / <f32>top; const s = src + <usize>(b * blk / 2), d = dst + <usize>(b * blk);
    for (let c: i32 = -8; c < 8; c++) store<i8>(16 + (c & 15), <i8>nearest<f32>(<f32>max(c, -7) * f)); const t = v128.load(16), m = i8x16.splat(15);
    for (let k: usize = 0; k < <usize>(blk / 2); k += 16) { const x = v128.load(s + k), lo = v128.swizzle(t, v128.and(x, m)), hi = v128.swizzle(t, i8x16.shr_u(x, 4)); v128.store(d + 2 * k, v128.shuffle<i8>(lo, hi, 0, 16, 1, 17, 2, 18, 3, 19, 4, 20, 5, 21, 6, 22, 7, 23)); v128.store(d + 2 * k + 16, v128.shuffle<i8>(lo, hi, 8, 24, 9, 25, 10, 26, 11, 27, 12, 28, 13, 29, 14, 30, 15, 31)); } }
  return <f32>top / <f32>127;
}
// n rows of d numbers -> whole numbers with a scale for each row
export function q8(x: usize, n: i32, d: i32, y: usize, sc: usize): void {
  for (let i: i32 = 0; i < n; i++) { const a = x + (<usize>(i * d) << 2), b = y + <usize>(i * d); let m = f32x4.splat(1e-9);
    for (let k: usize = 0; k < <usize>d << 2; k += 16) m = f32x4.max(m, f32x4.abs(v128.load(a + k)));
    const t = max(max(f32x4.extract_lane(m, 0), f32x4.extract_lane(m, 1)), max(f32x4.extract_lane(m, 2), f32x4.extract_lane(m, 3))); store<f32>(sc + (<usize>i << 2), t / 127); const q = f32x4.splat(<f32>127 / t);
    for (let k: usize = 0; k < <usize>d; k += 16) { const p = a + (k << 2); const r = (o: usize): v128 => v128.load(o);
      const i0 = i32x4.trunc_sat_f32x4_s(f32x4.nearest(f32x4.mul(v128.load(p), q))), i1 = i32x4.trunc_sat_f32x4_s(f32x4.nearest(f32x4.mul(v128.load(p + 16), q))), i2 = i32x4.trunc_sat_f32x4_s(f32x4.nearest(f32x4.mul(v128.load(p + 32), q))), i3 = i32x4.trunc_sat_f32x4_s(f32x4.nearest(f32x4.mul(v128.load(p + 48), q)));
      v128.store(b + k, i8x16.narrow_i16x8_s(i16x8.narrow_i32x4_s(i0, i1), i16x8.narrow_i32x4_s(i2, i3))); } }
}
// the sums back to numbers: times the scale of the row and of the column, plus the constant
export function dq(y: usize, n: i32, o: i32, sx: usize, sw: usize, bi: usize): void {
  for (let i: i32 = 0; i < n; i++) { const a = y + (<usize>(i * o) << 2), q = f32x4.splat(load<f32>(sx + (<usize>i << 2)));
    for (let k: usize = 0; k < <usize>o << 2; k += 16) v128.store(a + k, f32x4.add(f32x4.mul(f32x4.mul(f32x4.convert_i32x4_s(v128.load(a + k)), q), v128.load(sw + k)), v128.load(bi + k))); }
}
export function norm(x: usize, y: usize, n: i32, d: i32, g: usize, b: usize, eps: f32): void {
  for (let i: i32 = 0; i < n; i++) { const a = x + (<usize>(i * d) << 2), c = y + (<usize>(i * d) << 2), e = <usize>d << 2; let s = f32x4.splat(0);
    for (let k: usize = 0; k < e; k += 16) s = f32x4.add(s, v128.load(a + k)); const m = (f32x4.extract_lane(s, 0) + f32x4.extract_lane(s, 1) + f32x4.extract_lane(s, 2) + f32x4.extract_lane(s, 3)) / <f32>d, mm = f32x4.splat(m); s = f32x4.splat(0);
    for (let k: usize = 0; k < e; k += 16) { const v = f32x4.sub(v128.load(a + k), mm); s = f32x4.add(s, f32x4.mul(v, v)); } const r = f32x4.splat(<f32>1 / sqrt<f32>((f32x4.extract_lane(s, 0) + f32x4.extract_lane(s, 1) + f32x4.extract_lane(s, 2) + f32x4.extract_lane(s, 3)) / <f32>d + eps));
    for (let k: usize = 0; k < e; k += 16) v128.store(c + k, f32x4.add(f32x4.mul(f32x4.mul(f32x4.sub(v128.load(a + k), mm), r), v128.load(g + k)), v128.load(b + k))); }
}
export function add(x: usize, y: usize, n: i32): void { for (let k: usize = 0; k < <usize>n << 2; k += 16) v128.store(x + k, f32x4.add(v128.load(x + k), v128.load(y + k))); }
// one head: how much place i looks at place j. q, k, v lie w numbers apart; t is room for one row, the caller makes the row add up to 1
export function look(q: usize, k: usize, n: i32, w: i32, d: i32, f: f32, t: usize): f32 { let top: f32 = -1e9;
  for (let j: i32 = 0; j < n; j++) { const b = k + (<usize>(j * w) << 2); let s = f32x4.splat(0); for (let c: usize = 0; c < <usize>d << 2; c += 16) s = f32x4.add(s, f32x4.mul(v128.load(q + c), v128.load(b + c)));
    const z = (f32x4.extract_lane(s, 0) + f32x4.extract_lane(s, 1) + f32x4.extract_lane(s, 2) + f32x4.extract_lane(s, 3)) * f; if (z > top) top = z; store<f32>(t + (<usize>j << 2), z); } return top; }
export function mix(t: usize, v: usize, n: i32, w: i32, d: i32, o: usize): void {
  for (let c: usize = 0; c < <usize>d << 2; c += 16) v128.store(o + c, f32x4.splat(0));
  for (let j: i32 = 0; j < n; j++) { const p = f32x4.splat(load<f32>(t + (<usize>j << 2))), b = v + (<usize>(j * w) << 2); for (let c: usize = 0; c < <usize>d << 2; c += 16) v128.store(o + c, f32x4.add(v128.load(o + c), f32x4.mul(p, v128.load(b + c)))); }
}
'''.replace(" const r = (o: usize): v128 => v128.load(o);", "")
for f, rel in (('eye-core.ts', False), ('eye-core-dot.ts', True)): open(os.path.join(h, f), 'w').write('// Written by eye-core.py, which says what it is.\n' + ns['gen'](2, rel) + ns['gen'](4, rel) + MORE)
