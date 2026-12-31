// "Download for Windows / Mac" must save a file at the first click, on the product page and in the app. (On 29 Dec 2026 the button only
// showed how to install from the browser menu, and Kishore was rightly angry.) A second server
// here stands in for GitHub and answers as it does (sent on once, then a file to save); a made-up answer inside the browser is no download in Safari's engine.
//   node tests/download-flow.mjs [chromium|firefox|webkit]      PLAYWRIGHT=path for a playwright elsewhere, SHOTS=dir for pictures. Sample data only.
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { fileURLToPath } from 'node:url';
const pw = await import(process.env.PLAYWRIGHT || 'playwright'); const eng = process.argv[2] || 'chromium', ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = process.env.SHOTS;
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2', svg: 'image/svg+xml', webmanifest: 'application/manifest+json' };
const srv = http.createServer(async (q, r) => { try { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); const b = await readFile(f); r.writeHead(200, { 'Content-Type': T[f.split('.').pop()] || 'application/octet-stream' }); r.end(b); } catch (e) { r.writeHead(404); r.end(); } });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const U = `http://127.0.0.1:${srv.address().port}/`;
const asked = [], hub = http.createServer((q, r) => { if (q.url.startsWith('/file/')) { r.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Disposition': 'attachment; filename=' + q.url.split('/').pop() }); return r.end('x'); } asked.push(q.url); r.writeHead(302, { Location: '/file/' + q.url.split('/').pop() }); r.end(); });
await new Promise(r => hub.listen(0, '127.0.0.1', r)); const HUB = `http://127.0.0.1:${hub.address().port}/`;
const b = await (pw[eng] || pw.default[eng]).launch(), R = [], ok = (n, v, x) => { R.push(!!v); console.log((v ? 'ok   ' : 'FAIL ') + n + (v || x === undefined ? '' : ' → ' + JSON.stringify(x))); };
const C = 'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0', UA = { mac: `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${C} Safari/537.36`, win: `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${C} Safari/537.36`,
  safari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.4 Safari/605.1.15', firefox: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:146.0) Gecko/20100101 Firefox/146.0',
  linux: 'Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0', phone: `Mozilla/5.0 (Linux; Android 14; Pixel 8) ${C} Mobile Safari/537.36` };
const FILE = { win: 'Daylog.exe', mac: 'Daylog.dmg' }, SITE = 'https://github.com/kishore2494/daily-pulse/releases/latest/download/';
for (const [k, os] of [['mac', 'mac'], ['safari', 'mac'], ['win', 'win'], ['firefox', 'win'], ['linux', ''], ['phone', '']]) {
  const c = await b.newContext({ userAgent: UA[k], viewport: k === 'phone' ? { width: 360, height: 780 } : { width: 1366, height: 860 }, acceptDownloads: true, serviceWorkers: 'block' }), p = await c.newPage(), er = []; asked.length = 0;
  p.on('pageerror', e => /^ResizeObserver loop/.test(e.message) || er.push(e.message)); await p.addInitScript(() => { try { Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => 0, configurable: true }); } catch (e) {} });
  await c.route(/github\.com/, r => { asked.push(r.request().url()); return r.abort(); });   // never the real one
  await p.addInitScript(hub => addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href^="https://github.com/"]'); if (a) a.href = a.href.replace('https://github.com/', hub); }, true), HUB);
  const saves = async tap => { const d = p.waitForEvent('download', { timeout: 6000 }).then(x => x.suggestedFilename(), () => null); await tap(); return d; };
  await p.goto(U + 'landing.html'); await p.waitForTimeout(300);
  const links = await p.locator('#computer [data-dl]').evaluateAll(a => a.map(x => x.href)); ok(`${k}: both buttons are plain links to the files`, links.join() === SITE + 'Daylog.exe,' + SITE + 'Daylog.dmg', links);
  if (os) {
    ok(`${k}: one click saves ${FILE[os]}`, await saves(() => p.locator(`#computer [data-dl="${os}"]`).click()) === FILE[os]);
    const how = await p.locator('#how').innerText(); ok(`${k}: the page stays and says what to do next`, p.url().endsWith('landing.html') && /Daylog is downloading/.test(how) && (os === 'mac' ? /Open Anyway/ : /Run anyway/).test(how) && /empty diary/.test(how), how);
    ok(`${k}: the button at the top saves it too`, await saves(() => p.locator('#inst-hero').click()) === FILE[os]);
    await p.locator(`#computer .card .alt[data-inst="${os}"]`).click(); ok(`${k}: the browser way is still there`, /steps in your browser|clicks in Safari/i.test(await p.locator('#how').innerText()));
    if (OUT) { await p.locator('#computer .inst').scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(OUT, `download-${k}-${eng}.png`) }); }
    await p.goto(U + 'index.html'); await p.waitForFunction(() => window.Desk && typeof renderSettings === 'function'); await p.evaluate(() => { localStorage.setItem('dp.onboarded', '1'); localStorage.setItem('dp.toured', '1'); localStorage.setItem('dp.whatsnew', WHATS_NEW.v); });
    await p.reload(); await p.waitForFunction(() => window.Desk && typeof renderSettings === 'function'); await p.waitForTimeout(600); await p.evaluate(() => navigateTo('settings'));
    await p.locator('#s-settings #set-install').click(); ok(`${k}: in the app one click saves it`, await saves(() => p.locator('[data-dk-get]').click()) === FILE[os]);
    await p.evaluate(() => { Desk.close && Desk.close(); stOpen(); }); await p.waitForTimeout(300); ok(`${k}: Screen time says what counts the apps here`, /Get Daylog for (Mac|Windows)/.test(await p.locator('#s-screen').innerText()));
  } else if (k === 'phone') {
    ok('phone: a computer file is not saved on a phone, the page says where to go', await saves(() => p.locator('#computer [data-dl="win"]').click()) === null && /On your Windows PC/.test(await p.locator('#how').innerText()) && !asked.length, asked);
    ok('phone: no computer button at the top', !(await p.locator('#inst-hero').isVisible()));
  } else { await p.locator('#inst-hero').click(); ok('linux: the browser way', await p.locator('#how').isVisible() && !asked.length); }
  ok(`${k}: nothing wider than the window, no script error`, !(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) && !er.length, er); await c.close();
}
await b.close(); srv.close(); hub.close(); const bad = R.filter(x => !x).length; console.log(bad ? `${bad} of ${R.length} FAILED` : `all ${R.length} passed`); process.exit(bad ? 1 : 0);
