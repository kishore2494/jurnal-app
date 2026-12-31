// Long words, emoji, Tamil, Hindi and right-to-left text at 320 and 360 px: no word runs over the buttons next to it,
// and every row's delete button can still be tapped (bug hunt 3).
//   node tests/longtext-flow.mjs [chromium|firefox|webkit]      PLAYWRIGHT=path for a playwright elsewhere. Made-up text only.
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { fileURLToPath } from 'node:url';
const pw = await import(process.env.PLAYWRIGHT || 'playwright'), eng = process.argv[2] || 'chromium', ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', woff2: 'font/woff2', svg: 'image/svg+xml' };
const srv = http.createServer(async (q, r) => { try { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(ROOT)) throw 0; const b = await readFile(f); r.writeHead(200, { 'Content-Type': T[f.split('.').pop()] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const U = `http://127.0.0.1:${srv.address().port}/index.html`, b = await (pw[eng] || pw.default[eng]).launch();
const R = [], ok = (n, v, x) => { R.push(!!v); console.log((v ? 'ok   ' : 'FAIL ') + n + (v || x === undefined ? '' : ' → ' + JSON.stringify(x))); }, errs = [];
const LONG = 'Supercalifragilisticexpialidocious'.repeat(4), EMO = '😀👩‍👩‍👧‍👦🏳️‍🌈'.repeat(10), TA = 'தமிழ்நாட்டுக்காரர்களின்'.repeat(4), AR = 'مرحبابالعالمالكبير'.repeat(4);
// In the page: rows whose text is wider than its own box (it then lies over the buttons beside it), and delete buttons a tap cannot reach.
const look = sel => [...document.querySelectorAll(sel)].map(row => {
  const txt = row.querySelector('.txt, .hist-meta'), del = row.querySelector('.del'), card = row.closest('.card').getBoundingClientRect(), out = [];
  if (txt && txt.scrollWidth > txt.clientWidth + 1) out.push('text wider than its box by ' + (txt.scrollWidth - txt.clientWidth));
  [...row.querySelectorAll('*')].forEach(e => { const q = e.getBoundingClientRect(); if (q.width && q.right > card.right + 1) out.push((e.className || e.tagName) + ' past the card by ' + Math.round(q.right - card.right)); });
  if (del) { del.scrollIntoView({ block: 'center', behavior: 'instant' }); const q = del.getBoundingClientRect(), hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); if (!hit || !del.contains(hit)) out.push('delete button covered by ' + (hit ? hit.className || hit.tagName : 'nothing')); }
  return out.length ? (row.textContent.trim().slice(0, 12) + ': ' + out.slice(0, 2).join(', ')) : '';
}).filter(Boolean);
for (const W of [320, 360]) {
  const c = await b.newContext({ viewport: { width: W, height: 800 }, serviceWorkers: 'block', hasTouch: true }), p = await c.newPage(), ev = (f, a) => p.evaluate(f, a); p.on('pageerror', e => /^ResizeObserver loop/.test(e.message) || errs.push(e.message));
  await p.goto(U); await p.waitForTimeout(700);
  await ev(([LONG, EMO, TA, AR]) => {
    localStorage.setItem('dp.whatsnew', WHATS_NEW.v); localStorage.setItem('dp.onboarded', '1'); localStorage.setItem('dp.toured', '1'); localStorage.setItem('dp.disc', JSON.stringify({ last: todayStr(), shown: {}, off: true }));
    const T = todayStr(), now = new Date().toISOString();
    localStorage.setItem('dp.entries', JSON.stringify({ [addDays(T, -1)]: { mood: 7, journal: LONG, updatedAt: now }, [addDays(T, -2)]: { mood: 4, energy: 6, journal: AR, updatedAt: now }, [addDays(T, -3)]: { mood: 8, journal: EMO, updatedAt: now } }));
    localStorage.setItem('dp.tasks', JSON.stringify([LONG, EMO, TA, AR].map((t, i) => ({ id: 't' + i, text: t, done: i === 3, doneDate: i === 3 ? T : null, created: T }))));
    localStorage.setItem('dp.plans', JSON.stringify([{ id: 'p1', name: TA, items: [{ id: 'i1', text: LONG }] }, { id: 'p2', name: EMO, items: [] }]));
  }, [LONG, EMO, TA, AR]);
  await p.reload(); await p.waitForTimeout(1000);
  await p.addStyleTag({ content: '*, *::before, *::after { animation: none !important; transition: none !important }' });
  await ev(() => navigateTo('tasks')); await p.waitForTimeout(300);
  let bad = await ev(look, '#s-tasks .lrow-main'); ok(`${W} px Tasks: long words stay in their row, every × can be tapped`, !bad.length, bad);
  await ev(() => navigateTo('plans')); await p.waitForTimeout(300);
  bad = await ev(look, '#s-plans .lrow-main'); ok(`${W} px Plans: a long plan name stays in its row`, !bad.length, bad);
  await ev(() => { histDay = null; navigateTo('history'); }); await p.waitForTimeout(300);
  bad = await ev(look, '#s-history .hist-item'); ok(`${W} px History: a long first line stays inside the card`, !bad.length, bad);
  ok(`${W} px: nothing wider than the screen`, await ev(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
  await c.close();
}
ok('no page errors', !errs.length, errs.slice(0, 3)); console.log(eng + ': ' + R.filter(Boolean).length + ' of ' + R.length + ' passed'); await b.close(); srv.close(); process.exit(R.every(Boolean) ? 0 : 1);
