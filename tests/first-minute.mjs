// The first minute of a new person: tap a mood, see today's square light up in the year, start, and find the day already logged.
//   node tests/first-minute.mjs [chromium|firefox|webkit]      PLAYWRIGHT=path for a playwright elsewhere, SHOTS=dir for pictures.
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { fileURLToPath } from 'node:url';
const pw = await import(process.env.PLAYWRIGHT || 'playwright'), eng = process.argv[2] || 'chromium', ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = process.env.SHOTS;
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', woff2: 'font/woff2', svg: 'image/svg+xml', webmanifest: 'application/manifest+json', json: 'application/json' };
const srv = http.createServer(async (q, r) => { try { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)), b = await readFile(f); r.writeHead(200, { 'Content-Type': T[f.split('.').pop()] || 'application/octet-stream' }); r.end(b); } catch (e) { r.writeHead(404); r.end(); } });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const U = `http://127.0.0.1:${srv.address().port}/index.html`;
const b = await (pw[eng] || pw.default[eng]).launch(), errs = [], R = [], ok = (n, v, x) => { R.push(!!v); console.log((v ? 'ok   ' : 'FAIL ') + n + (v || x === undefined ? '' : ' → ' + JSON.stringify(x))); };
async function open(w, h, scheme = 'light') {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, serviceWorkers: 'block', colorScheme: scheme }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(U); await p.waitForSelector('#onboard.on [data-ob-mood]'); await p.waitForTimeout(500);
  return { p, c, shot: async n => { if (OUT) await p.screenshot({ path: `${OUT}/${n}.png` }); } };
}
const today = p => p.evaluate(() => (DB.entry(todayStr()) || {}).mood ?? null), days = new Date(new Date().getFullYear(), 1, 29).getMonth() === 1 ? 366 : 365;

{ const { p, c, shot } = await open(360, 740); await shot('1-welcome');
  ok('the first screen asks one question with five answers', /How is today\?/.test(await p.textContent('#onboard h1')) && await p.locator('[data-ob-mood]').count() === 5);
  ok('the whole year is drawn, today marked', await p.locator('.ob-year rect').count() === days && await p.locator('.ob-year .ob-now').count() === 1, await p.locator('.ob-year rect').count());
  const yy = () => p.evaluate(() => document.querySelector('[data-ob-mood="7"]').offsetTop), y0 = await yy(); await p.click('[data-ob-mood="7"]'); await p.waitForTimeout(900); await shot('2-tapped');
  ok('the faces stay where the finger is', Math.abs(await yy() - y0) <= 2, [y0, await yy()]);
  ok('a tap lights today’s square in the colour of that mood', await p.evaluate(() => document.querySelector('.ob-lit') && getComputedStyle(document.querySelector('.ob-lit')).fill === getComputedStyle(document.querySelector('[data-ob-mood="7"] i')).backgroundColor) && await p.locator('.ob-year rect').count() === days);
  ok('…and says so', /Day 1/.test(await p.textContent('#onboard h1')) && await p.getAttribute('[data-ob-mood="7"]', 'aria-checked') === 'true');
  ok('nothing is saved before the start: closing here shows this screen again', await today(p) === null && await p.evaluate(() => needsOnboard()));
  await p.click('[data-ob-mood="5"]'); await p.click('[data-ob-mood="7"]'); await p.click('[data-ob-next]'); await p.waitForTimeout(250); await shot('3-setup');
  await p.click('#onboard [data-ob-back]'); await p.waitForTimeout(150); ok('going back keeps the answer', await p.locator('.ob-mood.on').getAttribute('data-ob-mood') === '7'); await p.click('[data-ob-next]'); await p.waitForTimeout(150);
  await p.click('#onboard [data-ob-next]'); await p.waitForTimeout(1500); await shot('4-tour');
  ok('after the start the day is logged with that mood', await today(p) === 7 && !(await p.evaluate(() => needsOnboard())), await today(p));
  const tour = await p.evaluate(() => { const e = document.querySelector('#tour, .tour, .tour-card'); return e ? e.textContent : ''; }); ok('the tour starts from there', /Today is logged/.test(tour) && !/Nothing is required/.test(tour), tour.slice(0, 160));
  await p.evaluate(() => { const s = document.querySelector('[data-tour-skip], [data-tskip], .tour-skip'); if (s) s.click(); }); await p.waitForTimeout(600); await shot('5-log');
  const cap = await p.evaluate(() => (document.querySelector('.ring-cap') || {}).textContent || ''); ok('the ring says the day is logged, not that it is 10% done', /^Logged ✓ 1 of \d+$/.test(cap.trim()), cap);
  ok('the Log shows the mood as chosen', await p.evaluate(() => draft.mood === 7));
  await p.reload(); await p.waitForTimeout(900); ok('it is still there after a restart, without the welcome', await today(p) === 7 && !(await p.locator('#onboard.on').count())); await c.close(); }
{ const { p, c } = await open(360, 740); ok('without an answer the way on is “Answer later”', /Answer later/.test(await p.textContent('[data-ob-next]'))); await p.click('[data-ob-next]'); await p.waitForTimeout(150); await p.click('#onboard [data-ob-next]'); await p.waitForTimeout(900);
  ok('…and nothing is made up', await today(p) === null); await c.close(); }
{ const { p, c } = await open(360, 740); await p.click('[data-ob-mood="3"]'); await p.click('[data-ob-restore]'); await p.waitForTimeout(200); ok('restoring from an old phone drops the tap: the old day wins', await p.evaluate(() => obMood === 0)); await c.close(); }
{ // the answer belongs to the day it was given: tapped at 23:59 on 31 December, setup finished after midnight
  const c = await b.newContext({ viewport: { width: 360, height: 740 }, serviceWorkers: 'block' }); await c.clock.install({ time: new Date(2026, 11, 31, 23, 59, 30) }); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(U); await p.waitForSelector('#onboard.on [data-ob-mood]'); await p.click('[data-ob-mood="7"]'); await c.clock.fastForward('01:00');
  await p.click('[data-ob-next]'); await p.waitForTimeout(150); await p.click('#onboard [data-ob-next]'); await p.waitForTimeout(900);
  const m = await p.evaluate(() => [(DB.entry('2026-12-31') || {}).mood ?? null, (DB.entry('2027-01-01') || {}).mood ?? null]);
  ok('a mood tapped on 31 December just before midnight is kept on 31 December, not on 1 January', m[0] === 7 && m[1] === null, m); await c.close(); }
for (const [w, h, s] of [[320, 568, 'light'], [360, 640, 'dark'], [390, 844, 'light'], [820, 1100, 'light'], [1280, 800, 'dark']]) {
  const { p, c, shot } = await open(w, h, s); await p.click('[data-ob-mood="9"]'); await p.waitForTimeout(800); await shot(`w-${w}-${s}`);
  const g = await p.evaluate(() => { const o = document.getElementById('onboard'), r = document.querySelector('[data-ob-next]').getBoundingClientRect(), m = [...document.querySelectorAll('.ob-mood')].map(e => e.getBoundingClientRect()); return { wide: o.scrollWidth <= innerWidth, next: r.bottom, small: Math.min(...m.map(x => Math.min(x.width, x.height))) }; });
  ok(`${w} × ${h}: nothing wider than the screen, faces big enough to tap, the button in view`, g.wide && g.small >= 44 && g.next <= h, g); await c.close();
}
ok('no errors', !errs.length, errs); await b.close(); srv.close(); console.log(`${eng}: ${R.filter(Boolean).length} of ${R.length} passed`); process.exit(R.every(Boolean) ? 0 : 1);
