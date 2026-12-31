// Share buttons where people are proud: the streak pop-up, Year in pixels (for the year on screen) and the month film's ending.
//   node tests/share-flow.mjs [chromium|firefox|webkit]      PLAYWRIGHT=path for a playwright elsewhere, SHOTS=dir for pictures. Sample data only.
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { readFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const pw = await import(process.env.PLAYWRIGHT || 'playwright'); const eng = process.argv[2] || 'chromium', ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), SEED = readFileSync(path.join(ROOT, 'tools/seed-store-data.js'), 'utf8'), OUT = process.env.SHOTS;
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', woff2: 'font/woff2', svg: 'image/svg+xml' };
const srv = http.createServer(async (q, r) => { try { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); const b = await readFile(f); r.writeHead(200, { 'Content-Type': T[f.split('.').pop()] || 'application/octet-stream' }); r.end(b); } catch (e) { r.writeHead(404); r.end(); } });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const U = `http://127.0.0.1:${srv.address().port}/index.html`;
const b = await (pw[eng] || pw.default[eng]).launch(); const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' }); const p = await c.newPage(); const errs = []; p.on('pageerror', e => /^ResizeObserver loop/.test(e.message) || errs.push(e.message));
const R = [], ok = (n, v, x) => { R.push(!!v); console.log((v ? 'ok   ' : 'FAIL ') + n + (v || x === undefined ? '' : ' → ' + JSON.stringify(x))); }, ev = (f, a) => p.evaluate(f, a), w = n => p.waitForTimeout(n);
const shot = async n => { if (OUT) await p.screenshot({ path: `${OUT}/${n}.png` }); };
// a share card needs ten moods in the year, which the first days of January cannot have: the test lives on 20 June of this year
await p.clock.setFixedTime(new Date(new Date().getFullYear(), 5, 20, 12, 0));
await p.goto(U); await w(900); await ev(SEED);
await ev(() => { localStorage.setItem('dp.whatsnew', WHATS_NEW.v); localStorage.setItem('dp.onboarded', '1'); localStorage.setItem('dp.toured', '1'); localStorage.setItem('dp.disc', JSON.stringify({ last: todayStr(), shown: {}, off: true }));
  // twelve days with a mood in the year before, so that the card has two years to show
  const e = DB.entries(), y = new Date().getFullYear() - 1; for (let i = 1; i <= 12; i++) e[`${y}-06-${String(i).padStart(2, '0')}`] = { date: `${y}-06-${String(i).padStart(2, '0')}`, mood: 1 + (i % 10), habits: {}, updatedAt: 1 }; localStorage.setItem('dp.entries', JSON.stringify(e)); });
await p.reload(); await w(1200);
// what a card says is read from the words drawn on the canvas
await ev(() => { window._said = []; const f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t) { window._said.push(String(t)); return f.apply(this, arguments); }; });
const said = async () => { await p.waitForFunction(() => cardState.blob && !cardState.busy, null, { timeout: 15000 }); return ev(() => window._said.splice(0).join(' | ')); };
const Y = new Date().getFullYear();

await ev(() => showMilestone(7)); await w(300); await shot('1-streak');
ok('the streak pop-up offers a card, after "Keep going"', await p.locator('#milestone button').allTextContents().then(l => /Keep going/.test(l[0]) && /share card/.test(l[1])));
await p.click('#milestone [data-share-card]'); const s1 = await said();
ok('it closes the pop-up and draws the streak card', !await ev(() => document.getElementById('milestone').classList.contains('on')) && await ev(() => cardState.kind) === 'streak' && /streak/i.test(s1), s1.slice(0, 200)); await p.click('#ss-close');

await ev(() => { navigateTo('dash'); }); await w(500); await ev(() => { document.querySelectorAll('details').forEach(d => { d.open = true; }); if (!document.querySelector('.yp-card')) { const d = document.createElement('div'); d.innerHTML = yearPixelsHTML(); document.querySelector('.screen.on').prepend(d.firstElementChild); } });
await p.locator('.yp-share').first().scrollIntoViewIfNeeded(); await shot('2-pixels');
ok('Year in pixels has a share button inside the card', await ev(() => { const c = document.querySelector('.yp-card').getBoundingClientRect(), s = document.querySelector('.yp-share').getBoundingClientRect(); return s.width > 40 && s.height >= 36 && s.right <= c.right && s.bottom <= c.bottom; }));
await p.locator('.yp-share').first().click(); let s2 = await said(); ok('this year’s card', s2.includes('My ' + Y + ' in pixels') && / days logged · average mood /.test(s2), s2.slice(0, 300)); await shot('3-card');
await p.click('[data-card-ratio="4:5"]'); s2 = await said(); ok('the shorter post says the same', s2.includes('My ' + Y + ' in pixels') && s2.includes('days logged this year') && /average mood/.test(s2), s2.slice(0, 300)); await shot('3-post'); await p.click('[data-card-ratio="9:16"]'); await said(); await p.click('#ss-close');
await ev(y => { ypYear = y; const d = document.createElement('div'); d.innerHTML = yearPixelsHTML(); document.querySelector('.yp-card').replaceWith(d.firstElementChild); }, Y - 1);
await p.locator('.yp-share').first().click(); s2 = await said(); ok('last year on screen: last year on the card', s2.includes('My ' + (Y - 1) + ' in pixels') && !s2.includes(String(Y)), s2.slice(0, 300)); await p.click('#ss-close');

const ym = await ev(() => { const l = Object.keys(DB.entries()).map(d => d.slice(0, 7)).filter((x, i, a) => a.indexOf(x) === i && filmMonthOk(x)).sort(); return l[l.length - 1]; });
await ev(ym => filmOpen(ym), ym); await p.waitForFunction(() => _film && _film.playing, null, { timeout: 9000 });
const end = await ev(() => { const F = _film; F.playing = false; window._said.length = 0; F.t = F.total - 0.05; filmFrame(); const z = window._said.join(' | '); window._said.length = 0; F.t = 1.5; filmFrame(); const a = window._said.join(' | '); F.t = F.total - 0.05; filmFrame(); return { z, a, logo: !!F.logo }; });
await w(200); await shot('4-film');
ok('the film ends with what made it, and the icon', /Made with Daylog/.test(end.z) && /Google Play/.test(end.z) && end.logo, end); ok('and says so only at the end', !/Google Play/.test(end.a), end.a);
ok('no page errors', !errs.length, errs.slice(0, 3)); console.log(eng + ': ' + R.filter(Boolean).length + ' of ' + R.length + ' passed'); await b.close(); srv.close(); process.exit(R.every(Boolean) ? 0 : 1);
