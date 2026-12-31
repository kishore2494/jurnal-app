// year-in-pixels.html in a real browser: fill, drag, undo, keys, legend, years, notes, files out and in, picture, print, 360 px, and Daylog reading its CSV.
//   node tests/pixels-flow.mjs [chromium|firefox|webkit]      PLAYWRIGHT=path for a playwright elsewhere, SHOTS=dir for pictures and the PDFs. Made-up days only.
import http from 'node:http'; import path from 'node:path'; import os from 'node:os'; import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises'; import { fileURLToPath } from 'node:url';
const pw = await import(process.env.PLAYWRIGHT || 'playwright'), eng = process.argv[2] || 'chromium', ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = process.env.SHOTS, TMP = await mkdtemp(path.join(os.tmpdir(), 'yip-'));
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/manifest+json' };
const srv = http.createServer(async (q, r) => { try { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); const b = await readFile(f); r.writeHead(200, { 'Content-Type': TYPES[f.split('.').pop()] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const HOST = `http://127.0.0.1:${srv.address().port}`, U = HOST + '/year-in-pixels.html';
const b = await (pw[eng] || pw.default[eng]).launch(), errs = [], away = [];
const R = [], ok = (n, v, x) => { R.push(!!v); console.log((v ? 'ok   ' : 'FAIL ') + n + (v || x === undefined ? '' : ' → ' + JSON.stringify(x))); };
async function page(opt, url = U) {
  const c = await b.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block', acceptDownloads: true, ...opt }), p = await c.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', e => /^ResizeObserver loop/.test(e.message) || errs.push(e.message)); p.on('request', q => { if (!/^(data|blob):/.test(q.url()) && !q.url().startsWith(HOST)) away.push(q.url()); }); p.on('response', r => { if (r.status() >= 400 && url === U) errs.push(r.status() + ' ' + r.url()); });
  await p.clock.setFixedTime(new Date('2027-08-20T19:00:00')); await p.goto(url); await p.waitForTimeout(400); return p;
}
const store = p => p.evaluate(() => JSON.parse(localStorage.getItem('yip.v1'))), days = async (p, k = 'mood') => (await store(p)).t[k].d, D = (p, d) => p.locator(`#grid [data-d="${d}"]`), mid = async l => { const r = await l.boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
const get = async (p, sel, name) => { const [d] = await Promise.all([p.waitForEvent('download'), p.click(sel)]); const f = path.join(OUT || TMP, name || d.suggestedFilename()); await d.saveAs(f); return f; };
const chip = (p, n) => p.locator('#chips .chip', { hasText: n }).click();

/* ---- one day, notes, keys ---- */
let p = await page();
ok('opens on 2027 with 365 squares, 12 across and 31 down', await p.textContent('#yr') === '2027' && await p.locator('#grid .px').count() === 365 && await p.locator('#grid .row').count() === 32);
ok('the grid starts on the first screen', (await p.locator('#grid').boundingBox()).y < 200, await p.locator('#grid').boundingBox());
ok('today is outlined and ready to colour', await p.locator('#grid .px.today').getAttribute('data-d') === '2027-08-20' && /^Today, Friday, 20 August/.test(await p.textContent('#pday')), await p.textContent('#pday'));
await D(p, '2027-01-14').click(); await chip(p, 'Good'); ok('tap a day, tap a colour: saved at once', (await days(p))['2027-01-14'][0] === 'd');
await p.fill('#note', 'First day, "new" job, coffee'); ok('a note is saved with the day', (await days(p))['2027-01-14'][1] === 'First day, "new" job, coffee'); ok('a noted square is marked and says so', await D(p, '2027-01-14').evaluate(e => e.classList.contains('note') && /Good, note: First day/.test(e.getAttribute('aria-label'))));
await p.fill('#note', ''); await p.locator('#note').pressSequentially('x'.repeat(95)); ok('a note stops at 80 characters', (await days(p))['2027-01-14'][1].length === 80); await p.fill('#note', 'First day, "new" job, coffee'); await p.keyboard.press('Enter');
await D(p, '2027-02-27').click(); await p.keyboard.press('5'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('1'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('2'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('3');
let d = await days(p); ok('arrows move, numbers colour, 28 February is followed by 1 March', d['2027-02-27'][0] === 'e' && d['2027-02-28'][0] === 'a' && d['2027-03-01'][0] === 'b' && d['2027-04-01'][0] === 'c', d);
await p.keyboard.press('Delete'); ok('Delete empties the day', !(await days(p))['2027-04-01']); await p.keyboard.press('ControlOrMeta+z'); ok('Ctrl+Z brings it back', (await days(p))['2027-04-01'][0] === 'c');
await D(p, '2027-12-31').click(); await chip(p, 'Great'); ok('a day that has not come yet can be filled', (await days(p))['2027-12-31'][0] === 'e');

/* ---- painting ---- */
await p.click('#paint'); await chip(p, 'Okay'); const n0 = Object.keys(await days(p)).length, a = await mid(D(p, '2027-05-02')), z = await mid(D(p, '2027-05-29'));
await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move(...z, { steps: 2 }); await p.mouse.up(); d = await days(p);
ok('a fast drag paints all 28 squares and nothing else', Object.keys(d).filter(k => /^2027-05/.test(k) && d[k][0] === 'c').length === 28 && Object.keys(d).length === n0 + 28, Object.keys(d).length - n0);
await p.click('#undo'); ok('one undo takes the whole drag back', Object.keys(await days(p)).length === n0);
await D(p, '2027-05-10').click(); await D(p, '2027-01-14').click(); d = await days(p); ok('painting by single clicks, notes stay', d['2027-05-10'][0] === 'c' && d['2027-01-14'][0] === 'c' && /coffee/.test(d['2027-01-14'][1]));
await chip(p, 'Clear'); await D(p, '2027-05-10').click(); await D(p, '2027-01-14').click(); d = await days(p); ok('clearing removes the colour, not the note', !d['2027-05-10'] && d['2027-01-14'][0] === '' && /coffee/.test(d['2027-01-14'][1])); await p.click('#undo'); await p.keyboard.press('Escape'); ok('Esc stops painting', await p.getAttribute('#paint', 'aria-pressed') === 'false');
const keep = JSON.stringify(await days(p)); await p.reload(); await p.waitForTimeout(300); ok('a reload keeps everything', JSON.stringify(await days(p)) === keep && await D(p, '2027-02-27').evaluate(e => e.style.background !== ''));
ok('the count under the grid is right', /^\s*6 of 365 days/.test(await p.textContent('#count')) && /Great 2/.test(await p.textContent('#count')), await p.textContent('#count'));

/* ---- years and layouts ---- */
await p.click('#y-next'); ok('2028 has 366 squares and a 29 February', await p.textContent('#yr') === '2028' && await p.locator('#grid .px').count() === 366 && await D(p, '2028-02-29').count() === 1);
await D(p, '2028-02-29').click(); await p.keyboard.press('4'); await p.keyboard.press('ArrowDown'); ok('29 February is followed by 1 March', await p.evaluate(() => document.activeElement.dataset.d) === '2028-03-01'); await p.click('#y-prev'); await p.click('#y-prev'); ok('2026 is there too, with its own squares', await p.locator('#grid .px').count() === 365 && /^\s*0 of 365/.test(await p.textContent('#count'))); await p.click('#y-next');
await p.click('[data-view-set=rows]'); const row1 = await p.locator('#grid .row').first().locator('.px').evaluateAll(l => [...new Set(l.map(e => Math.round(e.getBoundingClientRect().top)))].length); ok('one row per month: 31 squares on one line on a computer', row1 === 1 && await p.locator('#grid .row').count() === 12);
await D(p, '2027-01-31').click(); await p.keyboard.press('ArrowDown'); ok('arrow down goes to the next month, short months too', await p.evaluate(() => document.activeElement.dataset.d) === '2027-02-28'); await p.click('[data-view-set=cols]');

/* ---- the legend ---- */
await p.click('#edit summary'); await p.locator('#legend .txt').nth(0).fill('Rough'); ok('rename', (await store(p)).t.mood.leg[0].n === 'Rough' && await p.locator('#chips .chip').first().textContent().then(t => /Rough/.test(t)));
await p.locator('#legend input[type=color]').nth(0).fill('#123456'); ok('recolour changes the squares', await D(p, '2027-02-28').evaluate(e => e.style.background) === 'rgb(18, 52, 86)'); await p.click('#undo'); ok('…and undoes', (await store(p)).t.mood.leg[0].c === '#5a4fa3' && (await store(p)).t.mood.leg[0].n === 'Rough');
for (let i = 0; i < 5; i++) await p.click('#add'); ok('ten colours at most', await p.locator('#chips .chip').count() === 11 && await p.locator('#add').isDisabled()); await D(p, '2027-06-01').click(); await p.keyboard.press('0'); ok('key 0 is the tenth colour', (await days(p))['2027-06-01'][0] === 'j');
await p.locator('#legend .lrow').nth(9).locator('button').nth(1).click(); ok('removing a colour empties its days', !(await days(p))['2027-06-01'] && /1 day is empty now/.test(await p.textContent('#toast'))); await p.click('#toast button'); ok('Undo in the message brings both back', (await days(p))['2027-06-01'][0] === 'j' && (await store(p)).t.mood.leg.length === 10);
for (let i = 0; i < 9; i++) if (await p.locator('#legend .lrow').count() > 5) await p.locator('#legend .lrow').last().locator('button').nth(1).click(); await p.locator('.pal', { hasText: 'colour-blind' }).click(); ok('a palette recolours the legend', (await store(p)).t.mood.leg[4].c === '#e8720c');
await p.check('#sym'); ok('a symbol in every coloured square', await p.locator('#grid .px svg').count() === 6, await p.locator('#grid .px svg').count());
if (OUT) await p.screenshot({ path: OUT + '/legend.png' }); await p.uncheck('#sym'); await p.locator('.pal', { hasText: 'Sunset' }).click();
await p.selectOption('#what', 'habit'); ok('a habit has its own squares and two colours', await p.locator('#chips .chip').count() === 3 && /^\s*0 of 365/.test(await p.textContent('#count')) && await p.locator('#legend .ib:not(:disabled)').count() === 1); await D(p, '2027-08-01').click(); await chip(p, /^\d?Done/); await p.selectOption('#what', 'mood'); ok('…and the moods are still there', /^\s*6 of 365/.test(await p.textContent('#count')) && Object.keys(await days(p, 'habit')).length === 1);

/* ---- files ---- */
const csv = await get(p, '#csv'), text = (await readFile(csv, 'utf8')), rows = text.replace(/^\ufeff/, '').trim().split('\r\n');
ok('CSV: date, value, label, note, and the mood column', rows[0] === 'date,value,label,note,mood' && rows[1] === '2027-01-14,3,Okay,"First day, ""new"" job, coffee",3' && rows.length === 7 && rows.every((r, i) => !i || /^2027-/.test(r)), rows);
const copy = await get(p, '#copy'), full = await store(p);
let q = await page(); await q.setInputFiles('#file', csv); await q.waitForTimeout(300); const back = await days(q); d = await days(p); const only27 = Object.keys(d).filter(k => /^2027/.test(k)), word = (s, v) => s.t.mood.leg.find(e => e.i === v[0]).n + '|' + (v[1] || '');
const s2 = await store(q); ok('the CSV comes back whole in another browser', Object.keys(back).length === 6 && only27.every(k => word(s2, back[k]) === word(full, d[k])), back); await q.click('#undo'); ok('…and can be undone', !Object.keys(await days(q)).length);
await q.setInputFiles('#file', copy); await q.waitForTimeout(300); const s3 = await store(q); ok('a copy brings every year, grid, word and colour', JSON.stringify(s3.t) === JSON.stringify(full.t), Object.keys(s3.t));
const put = async (name, s) => { const f = path.join(TMP, name); await writeFile(f, s); await q.setInputFiles('#file', f); await q.waitForTimeout(250); return q.textContent('#toast span'); };
await put('sheet.csv', 'Date;Value;Label;Note\r\n14/02/2027;4;Good;"a; b"\r\n03/04/2027;5;Great;\r\n'); d = await days(q); ok('a CSV re-saved by a spreadsheet (; and 14/02/2027)', d['2027-02-14'][1] === 'a; b' && d['2027-04-03'], d);
ok('dates that could be two things are refused', /2027-01-14/.test(await put('amb.csv', 'date,label\n03/04/2027,Good\n')) && !(await days(q))['2027-03-04']); ok('some other file is refused in words', /not from this page|columns/.test(await put('x.json', '{"a":1}')) && /columns/.test(await put('x.csv', 'hello\nworld\n')));
q.on('dialog', x => x.accept()); await put('evil.json', JSON.stringify({ app: 'year-in-pixels', v: 1, data: { y: 2027, cur: '__proto__', t: { mood: { name: '<img src=x onerror=window.bad=1>', leg: [{ i: 'a', n: '"><img src=x onerror=window.bad=1>', c: '#ff0000', s: 'constructor' }, { i: 'b', n: 'B', c: 'red;background:url(//evil.example)', s: 'x' }, { i: 'c', n: 'C', c: '#00ff00', s: 'x' }], d: { '2027-01-01': ['a', '<b>x</b>'], '2027-02-30': ['a'], nope: ['a'] } } } } }));
await q.locator('#keep').scrollIntoViewIfNeeded(); await q.waitForTimeout(700); const ev = await store(q); ok('a file made to do harm is only text', !(await q.evaluate(() => window.bad)) && ev.t.mood.leg.length === 2 && Object.keys(ev.t.mood.d).join() === '2027-01-01' && await q.locator('main img[src="x"]').count() === 0, ev.t.mood); await q.context().close();

/* ---- picture and paper ---- */
await p.locator('#keep').scrollIntoViewIfNeeded(); await p.waitForTimeout(500); ok('both previews are drawn and described', await p.locator('.prev svg[role=img][aria-label*="2027"]').count() === 2);
for (const [shape, w, h] of [['wall', 1440, 3120], ['square', 2160, 2160], ['a4', 2480, 3508]]) {
  await p.click(`[data-opt=shape] [data-v=${shape}]`); const f = await get(p, '#png', `picture-${shape}.png`), src = 'data:image/png;base64,' + (await readFile(f)).toString('base64');
  const r = await p.evaluate(async s => { const i = new Image(); i.src = s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const a = g.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let k = 0; k < a.length; k += 4) if (a[k] === 255 && a[k + 1] === 220 && a[k + 2] === 122) n++; return [i.width, i.height, n]; }, src);
  ok(`picture ${shape}: ${w} × ${h}, with the colours in it`, r[0] === w && r[1] === h && r[2] > 2000, r);
}
await p.evaluate(() => { window.printed = 0; window.print = () => { window.printed++; }; });
for (const [paper, box] of [['a4', [595, 842]], ['letter', [612, 792]]]) for (const fill of ['mine', 'empty']) {
  await p.click(`[data-opt=paper] [data-v=${paper}]`); await p.click(`[data-opt=fill] [data-v=${fill}]`); await p.click('#print'); await p.waitForTimeout(150);
  const n = await p.evaluate(() => [...document.querySelectorAll('#sheet rect')].filter(r => /^#(5a4fa3|a8559f|ee6a74|ffa25c|ffdc7a)$/.test(r.getAttribute('fill'))).length); ok(`${paper}, ${fill}: ${fill === 'empty' ? 'no colour on it' : 'the colours are on it'}`, fill === 'empty' ? n === 0 : n >= 11, n);
  if (eng === 'chromium') { const pdf = await p.pdf({ preferCSSPageSize: true, ...(OUT ? { path: `${OUT}/sheet-${paper}-${fill}.pdf` } : {}) }), s = pdf.toString('latin1'), m = /\/MediaBox\s*\[0 0 ([\d.]+) ([\d.]+)\]/.exec(s); ok(`${paper}, ${fill}: exactly one page of the right size`, (s.match(/\/Type\s*\/Page[^s]/g) || []).length === 1 && Math.abs(m[1] - box[0]) < 1.5 && Math.abs(m[2] - box[1]) < 1.5, m && m[0]); }
}
ok('Print opened the print window each time', await p.evaluate(() => window.printed) === 4); await p.uncheck('#words'); await p.waitForTimeout(300); await p.click('#print'); await p.waitForTimeout(150); ok('the empty legend can have lines instead of words', !/Rough|Mood/.test(await p.textContent('#sheet')) && await p.locator('#sheet path').count() > 10);
await p.uncheck('#mark'); await p.click('#print'); await p.waitForTimeout(150); ok('“Made with Daylog” can be switched off', !/Daylog/.test(await p.textContent('#sheet')));
ok('the page never touches the app’s own keys', await p.evaluate(() => Object.keys(localStorage).join()) === 'yip.v1');
await p.context().close();

/* ---- a phone ---- */
q = await page({ viewport: { width: 360, height: 800 }, hasTouch: true, ...(eng === 'firefox' ? {} : { isMobile: true }) }); const wide = () => q.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
ok('360 px: no sideways scroll, and the colours are on the first screen', await wide() <= 0 && await q.locator('#chips').evaluate(e => e.getBoundingClientRect().bottom <= innerHeight));
await q.tap('#grid [data-d="2027-01-05"]'); await q.locator('#chips .chip').nth(3).tap(); ok('two taps colour a day', (await days(q))['2027-01-05'][0] === 'd');
await q.tap('[data-view-set=rows]'); const px = await q.locator('#grid .px').first().boundingBox(); ok('one row per month on a phone: squares of 36 px or more, no sideways scroll', px.width >= 36 && await wide() <= 0, px); if (OUT) await q.screenshot({ path: OUT + '/phone-rows.png' }); await q.tap('[data-view-set=cols]');
if (eng === 'chromium') {   // real touches: one finger paints only while painting, otherwise it scrolls
  const cdp = await q.context().newCDPSession(q), drag = async (x, y, dy) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + dy * i / 10 }] }); await q.waitForTimeout(16); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await q.waitForTimeout(400); };
  const at = await mid(D(q, '2027-03-12')), n1 = Object.keys(await days(q)).length; await drag(at[0], at[1], -200); ok('a finger scrolls the page when not painting', await q.evaluate(() => scrollY) > 100 && Object.keys(await days(q)).length === n1, await q.evaluate(() => scrollY));
  await q.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await q.waitForTimeout(200); await q.tap('#paint'); const y0 = await q.evaluate(() => scrollY), f = await mid(D(q, '2027-03-02')); await drag(f[0], f[1], 200); d = await days(q); ok('…and paints a stretch of days when painting', Object.keys(d).filter(k => /^2027-03/.test(k)).length >= 7 && await q.evaluate(() => scrollY) === y0, d);
}
await q.evaluate(() => { document.getElementById('edit').open = true; document.querySelectorAll('.faq details').forEach(e => { e.open = true; }); }); await q.locator('#keep').scrollIntoViewIfNeeded(); await q.waitForTimeout(600);
const small = await q.evaluate(() => [...document.querySelectorAll('button, .btn, select, summary, input[type=color], .txt')].filter(e => !e.closest('#grid,#toast') && e.offsetWidth && (e.offsetHeight < 44 || e.offsetWidth < 44)).map(e => (e.id || e.className || e.textContent) + ' ' + e.offsetWidth + '×' + e.offsetHeight)); ok('every button is 44 px or more', !small.length, small); ok('360 px with everything open: no sideways scroll', await wide() <= 0, await wide()); if (OUT) await q.screenshot({ path: OUT + '/phone-full.png', fullPage: true }); await q.context().close();

/* ---- Daylog reads the CSV: the real import in Settings, on New Year's Eve 2027 ---- */
q = await page({ viewport: { width: 420, height: 860 } }, HOST + '/index.html'); await q.clock.setFixedTime(new Date('2027-12-31T20:00:00')); await q.evaluate(() => { localStorage.setItem('dp.whatsnew', WHATS_NEW.v); ['dp.onboarded', 'dp.toured'].forEach(k => localStorage.setItem(k, '1')); localStorage.setItem('dp.disc', JSON.stringify({ last: todayStr(), shown: {}, off: true })); }); await q.reload(); await q.waitForTimeout(1200);
await q.evaluate(() => navigateTo('settings')); await q.waitForTimeout(400); await q.locator('[data-set-page="data"]').first().click(); await q.waitForTimeout(400); await q.setInputFiles('#csvi-file', csv); await q.waitForTimeout(400);
const said = await q.textContent('.csvi-list'); await q.click('#csvi-go'); await q.waitForTimeout(400); const got = await q.evaluate(() => { const e = DB.entries(), o = {}; Object.keys(e).forEach(k => { o[k] = [e[k].mood, e[k].journal]; }); return o; });
ok('Daylog imports all 6 days, moods as 1, 3, 6, 8, 10 and the note', Object.keys(got).length === 6 && got['2027-02-28'][0] === 1 && got['2027-03-01'][0] === 3 && got['2027-01-14'][0] === 6 && got['2027-02-27'][0] === 10 && got['2027-01-14'][1] === 'First day, "new" job, coffee', { said, got }); if (OUT) await q.screenshot({ path: OUT + '/app.png' });
const low = await q.evaluate(() => entriesFromCSV('date,value,label,note,mood\n2027-01-01,1,Awful,,1\n2027-01-02,2,Low,,2\n').days); ok('…a year with only low days stays low', low['2027-01-01'].mood === 1 && low['2027-01-02'].mood === 3, low);

ok('nothing was asked from another host', !away.length, away.slice(0, 5)); ok('no page errors', !errs.length, errs.slice(0, 5));
console.log(eng + ': ' + R.filter(Boolean).length + ' of ' + R.length + ' passed');
await b.close(); srv.close(); await rm(TMP, { recursive: true, force: true }); process.exit(R.every(Boolean) ? 0 : 1);
