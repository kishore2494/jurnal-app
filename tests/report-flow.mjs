/* The PDF report with names the PDF's own letters do not have (Tamil, Hindi, Arabic, emoji) and with very long ones.
   node tests/report-flow.mjs [chromium|firefox|webkit] · PLAYWRIGHT=<path to playwright> · PDF=<file> keeps the report to look at. */
import http from 'node:http'; import { readFileSync, writeFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), KIND = process.argv[2] || 'chromium';
const pw = await import(process.env.PLAYWRIGHT || 'playwright'), engine = (pw.default || pw)[KIND] || pw[KIND];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); try { const b = readFileSync(f); r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(b); } catch (e) { r.writeHead(404); r.end(); } });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
let bad = 0; const ok = (n, v, x) => { console.log((v ? 'ok   ' : 'FAIL ') + n + (v ? '' : '  ' + JSON.stringify(x || '').slice(0, 700))); if (!v) bad++; };
const b = await engine.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), p = await c.newPage(), errs = [];
p.on('pageerror', e => /^ResizeObserver loop/.test(e.message) || errs.push(e.message));
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await p.waitForFunction(() => typeof WHATS_NEW !== 'undefined' && typeof pdfReady === 'function');
await p.evaluate(() => { localStorage.setItem('dp.onboarded', '1'); localStorage.setItem('dp.toured', '1'); localStorage.setItem('dp.whatsnew', WHATS_NEW.v); }); await p.reload(); await p.waitForFunction(() => typeof generatePdfReport === 'function'); await p.waitForTimeout(600);
ok('the PDF part is not loaded before it is needed, and comes when asked for', await p.evaluate(async () => !window.jspdf && await pdfReady() && !!window.jspdf.jsPDF));
const make = names => p.evaluate(async ({ names, who }) => {
  HABITS.length = 0; names.forEach((l, i) => HABITS.push({ key: 'h' + i, emoji: '•', label: l }));
  const e = {}; for (let i = 0; i < 40; i++) { const h = {}; names.forEach((l, k) => { h['h' + k] = (i + k) % 3 > 0; }); e[addDays(todayStr(), -i)] = { mood: 6, energy: 5, sleepHours: 7, habits: h }; } DB.saveEntries(e);
  const s = DB.settings(); s.name = who; DB.saveSettings(s);
  const calls = [], J = window.jspdf.jsPDF, was = window.saveFile; let bytes = null;
  window.jspdf.jsPDF = function (o) { const d = new J(o), t = d.text.bind(d), im = d.addImage.bind(d);
    d.text = (s, x, y, o2) => { const w = d.getTextWidth(String(s)); calls.push({ k: 't', s: String(s), x: o2 && o2.align === 'right' ? x - w : x, w, y, pg: d.getNumberOfPages() }); return t(s, x, y, o2); };
    d.addImage = (u, f, x, y, w, h, a, z) => { calls.push({ k: 'i', u, x, w, y: y + 1.15 * d.getFontSize(), h, pg: d.getNumberOfPages() }); return im(u, f, x, y, w, h, a, z); }; return d; };
  window.saveFile = async (n, blob) => { bytes = Array.from(new Uint8Array(await blob.arrayBuffer())); return 'saved'; };
  try { await generatePdfReport(); } finally { window.jspdf.jsPDF = J; window.saveFile = was; }
  for (const i of calls.filter(x => x.k === 'i')) { const im = new Image(); im.src = i.u; await im.decode(); const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); const px = g.getImageData(0, 0, im.width, im.height).data; let ink = 0, edge = 0; for (let q = 0; q < px.length; q += 4) { const on = px[q] + px[q + 1] + px[q + 2] < 500; if (on) { ink++; const yy = Math.floor(q / 4 / im.width); if (yy === 0 || yy === im.height - 1) edge++; } } i.ink = ink; i.edge = edge; delete i.u; }
  return { calls, bytes, W: 595.28 };
}, { names, who: names.who || 'Meera மீரா 🌅' });
const rows = r => { const by = {}; r.calls.forEach(x => { const k = x.pg + '|' + Math.round(x.y); (by[k] = by[k] || []).push(x); }); return Object.values(by); };
const clash = r => rows(r).filter(l => l.length > 1).map(l => l.sort((a, b) => a.x - b.x)).filter(l => l.some((x, i) => i && l[i - 1].x + l[i - 1].w > x.x - 4)).map(l => l.map(x => [x.s || 'picture', Math.round(x.x), Math.round(x.w)]));
const LONG = 'Read at least ten pages of a real paper book before I touch my phone in the morning, every single day', ONE = 'Donaudampfschifffahrtselektrizitätenhauptbetriebswerkbauunterbeamtengesellschaft'.repeat(2);
let r = await make(['Water', 'தண்ணீர் குடி', 'पानी पियो', 'اشرب الماء', '早起き', 'Gym 💪', 'Žlutý kůň', 'Café — “quiet” hour…', LONG, ONE, 'தினமும் காலையில் எழுந்தவுடன் பத்து பக்கங்கள் படிக்க வேண்டும், பிறகு தான் தொலைபேசி, மறக்காமல் தண்ணீர் குடிக்க வேண்டும்']);
if (process.env.PDF) writeFileSync(process.env.PDF, Buffer.from(r.bytes));
const texts = r.calls.filter(x => x.k === 't'), pics = r.calls.filter(x => x.k === 'i');
ok('a PDF comes out', r.bytes && String.fromCharCode(...r.bytes.slice(0, 5)) === '%PDF-', r.bytes && r.bytes.length);
ok('no letter the PDF does not have is sent as text', texts.every(x => /^[\x20-\x7e\xa0-\xff€–—‘’“”•…]*$/.test(x.s)), texts.filter(x => !/^[\x20-\x7e\xa0-\xff€–—‘’“”•…]*$/.test(x.s)).map(x => x.s));
ok('nothing was turned into question marks', !texts.some(x => /\?/.test(x.s)), texts.filter(x => /\?/.test(x.s)));
ok('the other names are pictures with ink in them, not cut at the top or bottom', pics.length >= 9 && pics.every(x => x.ink > 60 && !x.edge), pics.map(x => [x.ink, x.edge]));
ok('Western names stay real text', ['Water', 'Café — “quiet” hour…'].every(n => texts.some(x => x.s === n)), texts.map(x => x.s));
ok('a long name wraps and is complete', texts.map(x => x.s).join(' ').includes(LONG), texts.map(x => x.s).slice(8, 30));
ok('one endless word is cut into lines and is complete', texts.map(x => x.s).join('').includes(ONE), texts.map(x => x.s).slice(8, 30));
ok('no name runs into its number', !clash(r).length, clash(r));
ok('nothing leaves the page', r.calls.every(x => x.x >= 40 && x.x + x.w <= r.W - 40 && x.y < 842), r.calls.filter(x => x.x + x.w > r.W - 40 || x.y >= 842).map(x => [x.s, x.x, x.w, x.y]));
ok('the file stays small', r.bytes.length < 400000, r.bytes.length); console.log('     ' + Math.round(r.bytes.length / 1024) + ' KB, ' + pics.length + ' pictures');
r = await make(Array.from({ length: 70 }, (_, i) => i % 2 ? 'பழக்கம் ' + i : 'Habit ' + i));
ok('70 habits: more pages, every habit once, nothing past the bottom margin', Math.max(...r.calls.map(x => x.pg)) >= 2 && r.calls.filter(x => /%  \(/.test(x.s || '')).length === 70 && r.calls.filter(x => !/^Generated/.test(x.s || '')).every(x => x.y <= 842 - 40), r.calls.filter(x => x.y > 802).map(x => [x.s, x.y]));
r = await make(Array.from({ length: 24 }, (_, i) => i % 3 === 2 ? 'நீண்ட பெயர் '.repeat(30) + i : ONE.repeat(1 + i % 3) + i));
ok('names of many lines: each starts a new page when it does not fit', Math.max(...r.calls.map(x => x.pg)) >= 3 && r.calls.filter(x => !/^Generated/.test(x.s || '')).every(x => x.y <= 842 - 40), r.calls.filter(x => x.y > 802).map(x => [(x.s || 'picture').slice(0, 20), x.y]));
ok('no script errors', !errs.length, errs);
console.log(bad ? `\n${bad} FAILED` : '\nall passed'); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
