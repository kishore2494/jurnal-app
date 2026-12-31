// My day (deskday.js), the page a computer opens on: three devices, pointing, writing, mood, tasks, narrow windows, phones.
//   node tests/day-flow.mjs [chromium|firefox|webkit]      PLAYWRIGHT=path for a playwright elsewhere, SHOTS=dir for pictures. Sample data only.
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { readFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const pw = await import(process.env.PLAYWRIGHT || 'playwright'); const eng = process.argv[2] || 'chromium', ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), SEED = readFileSync(path.join(ROOT, 'tools/seed-store-data.js'), 'utf8'), OUT = process.env.SHOTS;
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', woff2: 'font/woff2', svg: 'image/svg+xml' };
const srv = http.createServer(async (q, r) => { try { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); const b = await readFile(f); r.writeHead(200, { 'Content-Type': T[f.split('.').pop()] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const U = `http://127.0.0.1:${srv.address().port}/index.html`;
const b = await (pw[eng] || pw.default[eng]).launch(); const c = await b.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' }); const p = await c.newPage(); const errs = []; p.on('pageerror', e => /^ResizeObserver loop/.test(e.message) || errs.push(e.message));
const R = [], ok = (n, v, x) => { R.push(!!v); console.log((v ? 'ok   ' : 'FAIL ') + n + (v || x === undefined ? '' : ' → ' + JSON.stringify(x))); }, ev = (f, a) => p.evaluate(f, a), w = n => p.waitForTimeout(n);
await p.goto(U); await w(900); await ev(SEED);
await ev(() => { localStorage.setItem('dp.whatsnew', WHATS_NEW.v); localStorage.setItem('dp.onboarded', '1'); localStorage.setItem('dp.toured', '1'); localStorage.setItem('dp.disc', JSON.stringify({ last: todayStr(), shown: {}, off: true })); const s = DB.settings(); delete s.defaultTab; DB.saveSettings(s);
  // the sample's phone becomes a phone that came through Drive; this computer and a PC get programs of their own
  const T = todayStr(), Y = addDays(T, -1), ph = JSON.parse(localStorage.getItem('dp.apps')), meta = JSON.parse(localStorage.getItem('dp.appmeta') || '{}'), m = {}; Object.keys(meta).forEach(k => { m[k] = [meta[k].l, meta[k].c]; });
  const H = o => { const a = new Array(24).fill(0); Object.keys(o).forEach(h => { a[h] = o[h] * 60000; }); return stHourEnc(a); }, sum = o => Object.values(o).reduce((x, y) => x + y, 0) * 60;
  const rec = apps => { const a = {}, tot = {}; Object.keys(apps).forEach(k => { a[k] = [sum(apps[k]), 7, H(apps[k])]; Object.keys(apps[k]).forEach(h => { tot[h] = (tot[h] || 0) + apps[k][h]; }); }); return { t: sum(tot), a, h: H(tot), f: 540, l: 1290 }; };
  const mac = rec({ 'mac.com.microsoft.vscode': { 9: 38, 10: 52, 11: 41, 14: 47, 15: 30 }, 'mac.com.google.chrome': { 9: 12, 11: 15, 14: 9, 15: 22, 20: 25 }, 'mac.com.spotify.client': { 15: 6, 20: 14 } }), pc = rec({ 'win.excel': { 12: 20, 16: 44, 17: 31 }, 'win.chrome': { 16: 10, 17: 18 } });
  localStorage.setItem('dp.apps', JSON.stringify({ [Y]: mac, [T]: mac })); localStorage.setItem('dp.appmeta', JSON.stringify({ 'mac.com.microsoft.vscode': { l: 'Visual Studio Code', c: null }, 'mac.com.google.chrome': { l: 'Google Chrome', c: null }, 'mac.com.spotify.client': { l: 'Spotify', c: null } }));
  localStorage.setItem('dp.devapps', JSON.stringify({ ph1: { t: 5, n: 'Daylog on Android', k: 'phone', d: { [Y]: ph[Y], [T]: ph[T] }, m }, pc1: { t: 5, n: 'Office PC', k: 'win', d: { [Y]: pc }, m: { 'win.excel': ['Excel', null], 'win.chrome': ['Google Chrome', null] } } }));
});
await p.reload(); await w(1400);
ok('a computer opens on My day', await ev(() => document.querySelector('.screen.on').id) === 's-day');
ok('sidebar: My day first, marked, keys 1–9 unchanged', await ev(() => { const l = [...document.querySelectorAll('#side .sd-list .sd-b')]; return l[0].dataset.side === 'day' && l[0].classList.contains('on') && !l[0].querySelector('kbd') && l[1].dataset.side === 'today' && l[1].querySelector('kbd').textContent === '1'; }));
await p.keyboard.press('ArrowLeft'); await w(1200); const Y = await ev(() => addDays(todayStr(), -1));
ok('← goes to yesterday', await ev(() => DeskDay.day()) === Y && /Yesterday/.test(await p.textContent('#s-day h1')));
if (OUT) await p.screenshot({ path: `${OUT}/a.png` });
ok('one lane per device', (await p.locator('#s-day .dd-dev').allTextContents()).length === 3, await p.locator('#s-day .dd-dev .dd-ln').allTextContents());
const box = await p.locator('[data-dd-over]').boundingBox(); await p.mouse.move(box.x + box.width * (9.5 / 24), box.y + 40); await w(100); const read = await p.textContent('#dd-read'); ok('pointing at 9–10 says what it held', /^9 am – 10 am/.test(read) && /Visual Studio Code 38m/.test(read), read);
await p.mouse.move(5, 5); await w(60); ok('…and goes when the pointer leaves', /Point at an hour/.test(await p.textContent('#dd-read')));
// writing, mood, habit: saved in the same places as the Log
await p.click('#dd-journal'); await p.keyboard.type('Wrote this on the computer. t 1'); await w(100); ok('typing t or 1 stays in the text', await ev(() => DeskDay.day()) === Y); await w(900);
ok('the text is saved for that day', await ev(Y => DB.entry(Y).journal, Y) === 'Wrote this on the computer. t 1' && await p.textContent('#dd-saved') === 'Saved');
await ev(() => DeskDay.render()); ok('a redraw keeps the cursor in the text', await ev(() => document.activeElement.id === 'dd-journal' && document.activeElement.selectionStart === 31), await ev(() => [document.activeElement.id, document.activeElement.selectionStart]));
const before = await ev(Y => JSON.stringify(DB.entry(Y).habits), Y); await p.click('[data-dd-set=mood][data-n="9"]'); await p.click('#s-day [data-dd-habit] >> nth=1'); await w(100);
ok('mood and a habit are saved, the rest of the day stays', await ev(([Y, b]) => { const e = DB.entry(Y); return e.mood === 9 && JSON.stringify(e.habits) !== b && e.journal.startsWith('Wrote') && +e.sleepHours > 0; }, [Y, before]));
await p.click('[data-dd-log]'); await w(700); ok('Open the full Log: the same day, the same text', await ev(Y => document.querySelector('.screen.on').id === 's-today' && logDate === Y && [...document.querySelectorAll('#s-today textarea')].some(t => t.value.startsWith('Wrote this on the computer')), Y));
await p.click('#side [data-side=day]'); await w(900); ok('My day from the sidebar: today', /Today/.test(await p.textContent('#s-day h1')) && await p.locator('.dd-now').count() === 1);
const n0 = await ev(() => DB.tasks().length); await p.fill('#dd-task', 'Call the bank'); await p.keyboard.press('Enter'); await w(200); ok('a task is added and the cursor stays', await ev(n => DB.tasks().length === n + 1 && document.activeElement.id === 'dd-task', n0));
await p.click('#s-day [data-dd-task] >> nth=0'); await w(100); ok('and ticked', await ev(() => { const t = DB.tasks().find(x => x.text === 'Call the bank'); return t.done && t.doneDate === todayStr(); }));
await p.setViewportSize({ width: 1920, height: 1080 }); await w(500); if (OUT) await p.screenshot({ path: `${OUT}/b.png` });
// unsaved typing, then another day or another screen
await p.click('#dd-journal'); await p.keyboard.press('End'); await p.keyboard.type(' quick'); await p.click('#side [data-side=dash]'); await w(500); ok('typing, then another screen at once: nothing lost', / quick$/.test(await ev(() => DB.entry(todayStr()).journal)));
await p.click('#side [data-side=day]'); await w(500); await p.setViewportSize({ width: 1000, height: 700 }); await w(500); ok('window made narrow: the Log', await ev(() => document.querySelector('.screen.on').id) === 's-today');
await p.setViewportSize({ width: 390, height: 844 }); await p.reload(); await w(1200); ok('a phone still opens on the Log', await ev(() => document.querySelector('.screen.on').id) === 's-today' && await ev(() => document.getElementById('s-day').childElementCount) === 0);
await ev(() => { const s = DB.settings(); s.defaultTab = 'dash'; DB.saveSettings(s); }); await p.setViewportSize({ width: 1366, height: 768 }); await p.reload(); await w(1200); ok('an opening tab you chose wins', await ev(() => document.querySelector('.screen.on').id) === 's-dash');
// writing past midnight: the text in the box is the day the box shows, not the new one
await ev(() => navigateTo('day')); await w(400); const T0 = await ev(() => todayStr()); await p.click('#dd-journal'); await p.keyboard.press('End'); await p.keyboard.type(' late'); await w(900);
await ev(() => { window.__realToday = todayStr; window.todayStr = d => d ? __realToday(d) : addDays(__realToday(), 1); }); await p.keyboard.type(' after twelve'); await w(900); await ev(() => document.activeElement.blur()); await w(100);
const mid = await ev(T0 => [DB.entry(T0).journal, (DB.entry(addDays(T0, 1)) || {}).journal || ''], T0); await ev(() => { window.todayStr = __realToday; });
ok('typing on past midnight: it stays with the day on the screen, nothing copied to the new day', / late after twelve$/.test(mid[0]) && !mid[1], mid.map(s => s.slice(-40)));
await ev(() => { window.todayStr = d => d ? __realToday(d) : addDays(__realToday(), 1); }); await p.click('[data-dd-set=mood][data-n="4"]'); await w(100); const mm = await ev(T0 => [DB.entry(T0).mood, (DB.entry(addDays(T0, 1)) || {}).mood], T0); await ev(() => { window.todayStr = __realToday; });
ok('…and so does a mood tapped there', mm[0] === 4 && mm[1] == null, mm);
for (const [W, H] of [[1180, 720], [1366, 768], [2560, 1300]]) { await p.setViewportSize({ width: W, height: H }); await ev(() => navigateTo('day')); await w(350); ok(`${W} px: nothing wider than the window`, await ev(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)); }
ok('no page errors', !errs.length, errs.slice(0, 3)); console.log(eng + ': ' + R.filter(Boolean).length + ' of ' + R.length + ' passed'); await b.close(); srv.close(); process.exit(R.every(Boolean) ? 0 : 1);
