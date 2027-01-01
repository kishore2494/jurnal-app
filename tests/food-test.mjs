// The table and the sums of Photo to calories, without a browser: node tests/food-test.mjs
import vm from 'node:vm'; import { readFileSync } from 'node:fs';
const R = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), bad = []; let n = 0; const ok = (what, v, x) => { n++; if (!v) bad.push(what + (x === undefined ? '' : ': ' + JSON.stringify(x))); };
const mem = {}, box = { window: {}, document: { baseURI: 'https://x.test/daily-pulse/', getElementById: () => null }, location: { hostname: 'x.test' }, localStorage: { getItem: k => mem[k] ?? null }, safeParse: (s, d) => { try { return s ? JSON.parse(s) : d; } catch (e) { return d; } }, escapeHtml: s => s, URL, WebAssembly, atob, btoa, self: {}, console };
vm.createContext(box); vm.runInContext(R('food-table.js') + '\n' + R('food.js'), box); const T = box.window.Food._t, by = q => T.LIST.find(f => f.n === q);
ok('about 295 dishes', T.LIST.length >= 290, T.LIST.length); ok('no dish twice', new Set(T.LIST.map(f => f.n)).size === T.LIST.length);
for (const f of T.LIST) {
  ok('calories per 100 g ' + f.n, f.k >= 0 && f.k <= 720, f.k); ok('how far off ' + f.n, f.s >= 5 && f.s <= 50, f.s); ok('amounts ' + f.n, f.a.length && f.a.every(a => a[0] && a[1] > 0 && a[1] <= 1000), f.a);
  const c = T.calc(f, f.a[0][1], 1); ok('low, middle, high ' + f.n, c.lo <= c.k && c.k <= c.hi, c); ok('the usual amount is a sane meal ' + f.n, c.k <= 1500, c.k); ok('it finds itself ' + f.n, T.find(f.n).some(x => x.n === f.n));
}
const pics = Object.values(T.PIC).join(',').split(','); ok('a picture for every dish it names, none twice', pics.every(by) && new Set(pics).size === pics.length, pics.filter((d, i) => !by(d) || pics.indexOf(d) !== i));
/* what a person would expect, to within a third */
for (const [d, amount, kcal] of [['idli', 'idli', 55], ['chapati', 'chapati', 120], ['samosa', null, 250], ['banana', null, 105], ['biryani', 'plate', 500], ['pizza', null, 285], ['white rice', null, 210], ['masala dosa', null, 390]]) {
  const f = by(d); ok('in the table ' + d, f); if (!f) continue; const a = amount ? f.a.find(x => x[0] === amount) : f.a[0]; ok('amount of ' + d, a, f.a); const k = T.calc(f, (a || f.a[0])[1], 1).k; ok(d + ' is about ' + kcal, k > kcal * .67 && k < kcal * 1.34, k); }
ok('two are twice one', T.calc(by('chapati'), 40, 2).k === 240); ok('roti is chapati', T.find('roti')[0].n === 'chapati'); ok('a planned meal by its name', T.match('Aloo paratha & curd').n === 'aloo paratha', T.match('Aloo paratha & curd')); ok('nonsense finds nothing', !T.find('qzx').length);
const told = /names the dish: (\d+) of them/.exec(R('app.js')); ok('What’s new names the real number of dishes', !told || +told[1] === T.LIST.length, told && told[1]);
/* the fast steps of both engines are in the app, with and without relaxed SIMD (tools/cores.mjs) */
for (const [f, want] of [['words.js', 'm2 m4'], ['photo-eye.js', 'add dq look m2 m4 mix norm q8 row']]) for (const k of R(f).match(/^const CORES = \['([^']*)', '([^']*)'\];/m).slice(1)) {
  let got = ''; try { got = WebAssembly.Module.exports(new WebAssembly.Module(Buffer.from(k, 'base64'))).filter(x => x.kind === 'function').map(x => x.name).sort().join(' '); } catch (e) { got = e.message; } ok(f + ' has its fast steps', got === want, got); }
console.log(bad.length ? 'FAIL\n' + bad.slice(0, 30).join('\n') : `food: ${n} checks, ${T.LIST.length} dishes`); process.exit(bad.length ? 1 : 0);
