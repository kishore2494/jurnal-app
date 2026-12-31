// Speed on a weak phone, checked by counts that do not depend on the machine (never milliseconds): how often three years of days are
// parsed at start and per save, when the top bar is measured, what reopening History rebuilds, how much a tick or a mood tap redraws.
//   node tests/speed-flow.mjs [chromium|firefox|webkit]      PLAYWRIGHT=path for a playwright elsewhere. Made-up data only.
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { readFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const pw = await import(process.env.PLAYWRIGHT || 'playwright'), eng = process.argv[2] || 'chromium', ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', woff2: 'font/woff2', svg: 'image/svg+xml', webmanifest: 'application/manifest+json', json: 'application/json', txt: 'text/plain' };
const srv = http.createServer(async (q, r) => { try { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)), b = await readFile(f); r.writeHead(200, { 'Content-Type': T[f.split('.').pop()] || 'application/octet-stream' }); r.end(b); } catch (e) { r.writeHead(404); r.end(); } });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const B = `http://127.0.0.1:${srv.address().port}`;
const WN = /const WHATS_NEW = \{\s*v: '([^']+)'/.exec(readFileSync(path.join(ROOT, 'app.js'), 'utf8'))[1];   // the what's-new pop-up would cover the Log
const R = [], ok = (n, v, x) => { R.push(!!v); console.log((v ? 'ok   ' : 'FAIL ') + n + (v || x === undefined ? '' : ' → ' + JSON.stringify(x))); };
const b = await (pw[eng] || pw.default[eng]).launch(), errs = [];
const c = await b.newContext({ viewport: { width: 360, height: 800 }, serviceWorkers: 'block', isMobile: eng !== 'firefox', hasTouch: true,
  userAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' }), p = await c.newPage();
p.on('pageerror', e => /^ResizeObserver loop/.test(e.message) || errs.push(e.message));
// three years of made-up days, 8 habits, time blocks, memories; nothing that pops up over the Log
await p.goto(B + '/llms.txt');
await p.evaluate(WN => { localStorage.clear(); localStorage.setItem('dp.whatsnew', WN);
  const pad = n => String(n).padStart(2, '0'), ds = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, back = i => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - i); return d; };
  const H = ['workout', 'meditation', 'reading', 'healthyFood', 'water', 'walk', 'noSugar', 'journalH'], e = {}, tl = [], docs = [];
  for (let i = 1100; i >= 1; i--) { const d = ds(back(i)), h = {}; H.forEach((k, j) => { h[k] = (i * 7 + j * 5) % 11 < 7; });
    e[d] = { mood: 3 + (i * 7) % 8, energy: 3 + (i * 5) % 8, sleepHours: 7, habits: h, journal: i % 3 ? 'walked to the park, quiet evening, read a few pages #calm' : '', updatedAt: back(i).toISOString() };
    const d0 = new Date(d + 'T00:00:00').getTime(); tl.push({ id: 'tl' + i, act: 'work', start: d0 + 9 * 3.6e6, end: d0 + 12 * 3.6e6, upd: d0 }); }
  for (let i = 0; i < 200; i++) { const d = ds(back(1 + i * 5)); docs.push({ id: 'mem' + i, kind: 'memory', title: 'Memory ' + i, date: d, place: '', people: [], tags: [], blocks: [{ id: 'b' + i, t: 'p', text: 'a day out' }], created: d, updated: back(i).toISOString() }); }
  localStorage.setItem('dp.entries', JSON.stringify(e)); localStorage.setItem('dp.timelog', JSON.stringify(tl)); localStorage.setItem('dp.docs', JSON.stringify(docs));
  localStorage.setItem('dp.habitcfg', JSON.stringify(H.map(k => ({ key: k, emoji: '⭐', label: k }))));
  ['dp.onboarded', 'dp.toured', 'dp.tourDone'].forEach(k => localStorage.setItem(k, '1')); localStorage.setItem('dp.lastBackup', String(Date.now())); localStorage.setItem('dp.backupNudge', String(Date.now()));
  localStorage.setItem('dp.disc', JSON.stringify({ last: ds(back(0)), shown: {}, off: true })); }, WN);
// counters, before any app code: parses of the stored days, and the first read of the top bar's height
await p.addInitScript(() => { const C = window.__sp = { parse: 0, bar: null };
  const gi = Storage.prototype.getItem; let raw = null; Storage.prototype.getItem = function (k) { const v = gi.call(this, k); if (k === 'dp.entries') raw = v; return v; };
  const jp = JSON.parse; JSON.parse = function (s, r) { if (raw && s === raw) C.parse++; return jp.call(this, s, r); };
  const d = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get() { if (C.bar === null && this.classList && this.classList.contains('topbar')) { const l = document.getElementById('s-today'); C.bar = l ? l.childElementCount : -1; } return d.get.call(this); } }); });
{ const t = new Date(); if (t.getMinutes() === 59 && t.getSeconds() > 30) await p.waitForTimeout((61 - t.getSeconds()) * 1000); }   // Stats is rightly built again when the hour turns: not in the middle of this test
await p.goto(B + '/index.html'); await p.waitForFunction(() => !document.getElementById('splash') && document.querySelector('#s-today.on [data-habit]'), null, { timeout: 30000 });
await p.waitForTimeout(1500);
const ev = (f, a) => p.evaluate(f, a), parses = () => ev(() => window.__sp.parse);

// 1. the start: three years are parsed a few times, not once per day looked up
const atStart = await parses();
ok('three years of days are parsed at most 15 times while the app opens (was 20)', atStart <= 15, atStart);
ok('the top bar is measured before the Log is built (that read used to lay out the whole Log)', await ev(() => window.__sp.bar) === 0, await ev(() => window.__sp.bar));
let n0 = await parses(); const same = await ev(() => { const d = addDays(todayStr(), -3), a = DB.entry(d); for (let i = 0; i < 20; i++) DB.entry(d); return a && a.mood > 0; });
ok('DB.entry reads one day without parsing all of them', same && await parses() === n0, await parses() - n0);
ok('…and still gives a copy that can be changed freely', await ev(() => { const d = addDays(todayStr(), -3), a = DB.entry(d); a.mood = 99; a.habits.workout = 'x'; return DB.entry(d).mood !== 99 && DB.entriesRO()[d].mood !== 99 && DB.entry(d).habits.workout !== 'x'; }));

// 1b. Stats: built behind the logo screen; opening it uses that page unless something it is drawn from changed
const statsOpen = () => ev(() => new Promise(r => { let n = 0; const o = RENDER.dash; RENDER.dash = function () { n++; return o.apply(this, arguments); };
  const first = document.querySelector('#s-dash .card'); navigateTo('dash');
  requestAnimationFrame(() => setTimeout(() => setTimeout(() => { RENDER.dash = o; r({ n, kept: !!first && first === document.querySelector('#s-dash .card') }); }, 50), 0)); }));
let so = await statsOpen(); ok('the first Stats after opening the app is not built a second time', so.n === 0 && so.kept, so);
await ev(() => navigateTo('today')); await ev(() => { const s = DB.settings(); s.statsSpeedTest = 1; DB.saveSettings(s); });
so = await statsOpen(); ok('…but it is built again after any change', so.n === 1 && !so.kept, so);
await ev(() => { const s = DB.settings(); delete s.statsSpeedTest; DB.saveSettings(s); navigateTo('today'); });
// a running timer changes nothing in storage: the Time tab and a page older than a minute are always built again
await ev(() => { navigateTo('dash'); document.querySelector('#s-dash [data-dashtab="time"]').click(); navigateTo('today'); }); so = await statsOpen();
ok('the Time tab is built again on every opening (a running timer is counted up to now)', so.n === 1, so);
await ev(() => { document.querySelector('#s-dash [data-dashtab="overview"]').click(); navigateTo('today'); }); so = await statsOpen(); ok('the Overview built a moment ago is kept', so.n === 0, so);
so = await ev(() => document.getElementById('screen-title').textContent + ' · ' + document.getElementById('screen-sub').textContent); ok('…and the top bar still says where you are', /^Stats · Your trends/.test(so), so);
await ev(() => { navigateTo('today'); document.getElementById('s-dash')._sigAt -= 61000; }); so = await statsOpen(); ok('…and built again when it is older than a minute', so.n === 1, so);
await ev(() => navigateTo('today'));
await ev(() => { navigateTo('dash'); const r = document.getElementById('dash-range'); if (r) { r.value = '30'; r.dispatchEvent(new Event('change', { bubbles: true })); } });
ok('the range picker still redraws Stats', await ev(() => dashRange === 30 && /last 30 days/.test(document.getElementById('s-dash').textContent)));
await ev(() => { const r = document.getElementById('dash-range'); r.value = '7'; r.dispatchEvent(new Event('change', { bubbles: true })); navigateTo('today'); });

// 2. a habit tick and a mood tap: what they redraw and how often the save parses the days
await ev(() => { window.__mut = 0; window.__mo = new MutationObserver(ms => ms.forEach(m => { window.__mut += m.addedNodes.length + m.removedNodes.length; })); window.__mo.observe(document.getElementById('s-today'), { childList: true, subtree: true }); });
n0 = await parses(); await p.click('#s-today [data-habit] >> nth=0'); await p.waitForTimeout(1200);
const tickMut = await ev(() => { const v = window.__mut; window.__mut = 0; return v; }), tickParse = await parses() - n0;
ok('a habit tick adds or removes at most 40 nodes on the Log (the chip, the ring), not the page', tickMut > 0 && tickMut <= 40, tickMut);
ok('a tick and its save parse the stored days at most 3 times (was 5)', tickParse <= 3, tickParse);
n0 = await parses(); await p.click('#s-today [data-mm] >> nth=7'); await p.waitForTimeout(1200);
const moodMut = await ev(() => { const v = window.__mut; window.__mo.disconnect(); return v; }), moodParse = await parses() - n0;
ok('a mood tap redraws the mood card and the ring only (at most 200 nodes)', moodMut > 0 && moodMut <= 200, moodMut);
ok('a mood tap and its save parse the stored days at most 3 times (was 5)', moodParse <= 3, moodParse);
ok('and both are saved', await ev(() => { const e = DB.entry(todayStr()); return !!(e && e.mood > 0 && Object.values(e.habits || {}).some(Boolean)); }));

// 3. History: opening it again keeps the rows built behind the logo screen; a change or a day page rebuilds them
const rows = () => ev(() => document.querySelectorAll('#s-history .hist-item').length), frames = () => ev(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 50)))));
await ev(() => navigateTo('history')); await frames(); await ev(() => navigateTo('today')); await frames();   // the tick and the mood changed today: drawn again once
await ev(() => { window.__h0 = document.querySelector('#s-history .hist-item'); navigateTo('history'); }); await frames(); await p.waitForTimeout(300);
ok('History lists every day, today too', await rows() === 1101, await rows());
ok('opening History again rebuilds none of its 1,101 rows', await ev(() => !!window.__h0 && window.__h0 === document.querySelector('#s-history .hist-item') && window.__h0.isConnected));
await ev(() => { navigateTo('today'); const e = DB.entry(todayStr()) || { habits: {} }; e.journal = 'A new line for today'; DB.putEntry(todayStr(), e); window.__h0 = document.querySelector('#s-history .hist-item'); navigateTo('history'); }); await frames(); await p.waitForTimeout(300);
ok('after a change History is drawn again, with the new day on top', await ev(() => window.__h0 !== document.querySelector('#s-history .hist-item') && /A new line/.test(document.querySelector('#s-history .hist-item').textContent)));
await p.click('#s-history .hist-item >> nth=2'); await p.waitForTimeout(500); ok('a row opens its day', await ev(() => !!histDay && !document.querySelector('#s-history .hist-item')));
await p.goBack().catch(() => {}); await ev(() => { if (histDay) { histDay = null; renderHistory(); } }); await p.waitForTimeout(300);
ok('back from the day: the list is there again', await rows() === 1101, await rows());

ok('no page errors', !errs.length, errs.slice(0, 3)); console.log(eng + ': ' + R.filter(Boolean).length + ' of ' + R.length + ' passed'); await b.close(); srv.close(); process.exit(R.every(Boolean) ? 0 : 1);
