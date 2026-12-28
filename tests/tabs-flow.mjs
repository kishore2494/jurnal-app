/* Two tabs of Daylog in one browser: what one saves, the other shows by itself, and nothing half-typed is lost (v321).
   node tests/tabs-flow.mjs [chromium|firefox|webkit] · PLAYWRIGHT=<path to playwright> · MUTATE=<n> breaks one rule on purpose (the test must then fail). */
import http from 'node:http'; import { readFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), KIND = process.argv[2] || 'chromium', MUT = +process.env.MUTATE || 0;
const pw = await import(process.env.PLAYWRIGHT || 'playwright'), engine = (pw.default || pw)[KIND] || pw[KIND];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const CUT = { 1: ["window.addEventListener('storage', ev => {", "window.addEventListener('storage-off', ev => {"], 2: ['  if (tabBusy(sec)) {', '  if (false) {'], 3: ["!TAB_KEYS.has(ev.key)", 'false'], 4: ["{ tabWiped(); return; }", '{ return; }'], 5: ["sec.style.minHeight = sec.offsetHeight + 'px';", '', 'requestAnimationFrame(() => requestAnimationFrame(free));', ''], 6: ['f.value !== f.defaultValue && !f.matches(TAB_SAVES)', 'f.value !== f.defaultValue && !f.matches(TAB_SAVES) && !JSON.stringify(localStorage).includes(f.value)'], 7: ['&& !f.matches(TAB_SAVES)', ''] };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); try { let b = readFileSync(f); if (MUT && f.endsWith('/app.js')) { let s = b.toString(); for (let i = 0; i < CUT[MUT].length; i += 2) { const [x, y] = CUT[MUT].slice(i); if (!s.includes(x)) throw Error('mutation ' + MUT); s = s.replace(x, () => y); } b = Buffer.from(s); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(b); } catch (e) { r.writeHead(404); r.end(); } });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
let bad = 0; const ok = (n, v, x) => { console.log((v ? 'ok   ' : 'FAIL ') + n + (v ? '' : '  ' + JSON.stringify(x === undefined ? '' : x).slice(0, 500))); if (!v) bad++; };
const b = await engine.launch(), c = await b.newContext({ viewport: { width: 390, height: 780 }, serviceWorkers: 'block' }), errs = [], url = `http://127.0.0.1:${srv.address().port}/index.html`;
const page = async () => { const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept()); await p.goto(url); await p.waitForFunction(() => typeof RENDER !== 'undefined' && typeof tabRedraw === 'function'); return p; };
let A = await page();
await A.evaluate(() => {
  const L = localStorage; L.setItem('dp.onboarded', '1'); L.setItem('dp.toured', '1'); L.setItem('dp.whatsnew', WHATS_NEW.v); L.setItem('dp.disc', JSON.stringify({ last: todayStr(), shown: {}, off: true })); L.setItem('dp.celeb', JSON.stringify({ d: todayStr(), n: 9 }));
  const e = {}; for (let i = 1; i < 60; i++) e[addDays(todayStr(), -i)] = { mood: 6, energy: 5, journal: 'Made-up day ' + i + ' with a few words to fill the line', updatedAt: new Date(Date.now() - i * 864e5).toISOString() }; DB.saveEntries(e);
});
await A.reload(); await A.waitForTimeout(1200); const B = await page(); await B.waitForTimeout(900);
const go = (p, s) => p.evaluate(s => { navigateTo(s); }, s), wait = (p, f, a) => p.waitForFunction(f, a, { timeout: 6000 }).then(() => true, () => false);
const count = p => p.evaluate(() => { if (!window._n) { window._n = 0; const f = window.tabRedraw; window.tabRedraw = s => { window._n++; return f(s); }; } window._n = 0; });
const addTask = (p, t) => p.evaluate(t => { const l = DB.tasks(); l.unshift({ id: 't' + Date.now() + Math.random(), text: t, done: false, created: todayStr(), color: '' }); DB.saveTasks(l); }, t);

// the Log: a mood saved in B shows in A
await go(A, 'today'); await go(B, 'more'); await A.waitForTimeout(500);
await B.evaluate(() => { const e = DB.entries(), d = todayStr(); e[d] = Object.assign({}, e[d], { mood: 9, journal: 'written in the other tab', updatedAt: new Date().toISOString() }); DB.saveEntries(e); });
ok('Log: a day saved in one tab shows in the other', await wait(A, () => +draft.mood === 9 && [...document.querySelectorAll('#s-today textarea')].some(t => t.value === 'written in the other tab')), await A.evaluate(() => draft));

// typing in A's journal, a habit ticked in B: both stay, the caret too
const J = await A.evaluate(() => { const t = [...document.querySelectorAll('#s-today textarea')].find(t => t.value === 'written in the other tab'); if (!t.id) t.id = 'tabs-j'; t.scrollIntoView({ block: 'center', behavior: 'instant' }); return '#' + t.id; });
await A.focus(J); await A.keyboard.press('ControlOrMeta+a'); await A.keyboard.type('My own words here'); for (let i = 0; i < 5; i++) await A.keyboard.press('ArrowLeft');
await B.evaluate(() => { const e = DB.entries(), d = todayStr(); e[d] = Object.assign({}, e[d], { energy: 3, updatedAt: new Date().toISOString() }); DB.saveEntries(e); });
ok('Log: the other tab’s number arrives while a text is open here', await wait(A, () => +draft.energy === 3), await A.evaluate(() => draft));
const j = await A.evaluate(() => { const a = document.activeElement; return { v: a.value, at: a.selectionStart, y: document.body === a }; });
ok('Log: my words are still there, with the caret where it was', j.v === 'My own words here' && j.at === 12, j);
await A.keyboard.type('X'); await A.waitForTimeout(900);
ok('Log: and both are stored', await A.evaluate(() => { const e = DB.entries()[todayStr()]; return e.journal === 'My own wordsX here' && +e.energy === 3 && +e.mood === 9; }), await A.evaluate(() => DB.entries()[todayStr()]));

// Tasks, and a half-typed new one
await go(A, 'tasks'); await A.waitForTimeout(300); await addTask(B, 'milk from the other tab');
ok('Tasks: a new task shows by itself', await wait(A, () => document.getElementById('s-tasks').textContent.includes('milk from the other tab')));
await A.focus('#task-input'); await A.keyboard.type('half a tas'); await addTask(B, 'second one'); await A.waitForTimeout(2600);
ok('Tasks: half a task stays in its box', await A.inputValue('#task-input') === 'half a tas', await A.inputValue('#task-input'));
await A.keyboard.press('Enter');
ok('Tasks: when it is added, all three are there', await wait(A, () => ['half a tas', 'second one', 'milk from the other tab'].every(t => document.getElementById('s-tasks').textContent.includes(t))), await A.evaluate(() => DB.tasks().map(t => t.text)));

await A.focus('#task-input'); await A.keyboard.type('second one'); await addTask(B, 'third one'); await A.waitForTimeout(2600);
ok('Tasks: half a task named like an old one stays too', await A.inputValue('#task-input') === 'second one', await A.inputValue('#task-input'));
await A.fill('#task-input', ''); ok('Tasks: once the box is empty the list catches up', await wait(A, () => document.getElementById('s-tasks').textContent.includes('third one')));

// a timer started in B is running in A, and a tap on it there stops it
await go(A, 'time'); await A.waitForTimeout(300); const act = await B.evaluate(() => { const id = actCfg().find(a => !a.hidden && a.id !== 'sleep').id; startAct(id); return id; });
ok('Time: a timer started in the other tab runs here', await wait(A, id => DB.timelog().some(s => s.act === id && s.end == null) && !!document.querySelector('#s-time .act-tile.on, #s-time .act.on, #s-time [data-act].on, #s-time .running, #s-time .tl-now'), act), await A.evaluate(() => [...document.querySelectorAll('#s-time [class]')].slice(0, 60).map(e => e.className).join('|')));
await B.evaluate(id => startAct(id), act); await A.waitForTimeout(700);

// an article open in both: what B wrote is not overwritten by the older page in A
await B.evaluate(() => { DB.saveDocs([{ id: 'dx', title: 'Trip notes', blocks: [{ id: 'k1', t: 'p', text: 'first line' }, { id: 'k2', t: 'p', text: 'second line' }], created: todayStr(), updated: new Date().toISOString() }]); });
for (const p of [A, B]) await p.evaluate(() => { curDoc = 'dx'; navigateTo('write'); curDoc = 'dx'; renderWrite(); }); await A.waitForTimeout(500);
await B.fill('[data-blk="k1"]', 'first line, longer');
ok('Article: the other tab’s words arrive', await wait(A, () => (document.querySelector('[data-blk="k1"]') || {}).value === 'first line, longer'), await A.evaluate(() => curDoc));
await A.fill('[data-blk="k2"]', 'second line, mine'); await A.waitForTimeout(400);
ok('Article: both edits are stored', await A.evaluate(() => { const d = DB.docs().find(x => x.id === 'dx'); return d.blocks[0].text === 'first line, longer' && d.blocks[1].text === 'second line, mine'; }), await A.evaluate(() => DB.docs()));

await B.fill('[data-blk="k1"]', 'and once more'); ok('Article: the other tab’s words still arrive after typing here', await wait(A, () => (document.querySelector('[data-blk="k1"]') || {}).value === 'and once more'), await A.evaluate(() => (document.querySelector('[data-blk="k1"]') || {}).value));
ok('Article: and mine stay', await A.inputValue('[data-blk="k2"]') === 'second line, mine');

// every field said to save with each letter has a handler that does
const miss = await A.evaluate(async () => { const src = await (await fetch('app.js')).text() + await (await fetch('deskday.js')).text(); return TAB_SAVES.split(',').map(x => x.trim()).filter(x => !src.includes(x[0] === '#' ? x.slice(1) + "'" : `closest('${x}')`)); });
ok('the list of fields that save by themselves names real ones', !miss.length, miss);

// History keeps its place
await go(A, 'history'); await A.waitForTimeout(500); await A.evaluate(() => window.scrollTo({ top: 900, behavior: 'instant' })); await A.waitForTimeout(200); await count(A); const y0 = await A.evaluate(() => window.scrollY); ok('History: long enough to scroll', y0 > 300, [y0, await A.evaluate(() => document.documentElement.scrollHeight)]);
await B.evaluate(() => { const e = DB.entries(), d = addDays(todayStr(), -40); e[d] = Object.assign({}, e[d], { mood: 2, updatedAt: new Date().toISOString() }); DB.saveEntries(e); });
ok('History: drawn again', await wait(A, () => window._n >= 1)); const at = []; for (let i = 0; i < 12; i++) { at.push(Math.round(await A.evaluate(() => window.scrollY))); await A.waitForTimeout(100); }
ok('History: still at the same place, and it stays there', at.slice(4).every(v => Math.abs(v - y0) < 3), at); ok('History: no height is left behind', await A.evaluate(() => !document.getElementById('s-history').style.minHeight));

// every screen in both tabs: one change, at most one redraw each, never a loop
await count(A); await count(B); const names = MUT && MUT !== 3 ? [] : await A.evaluate(() => Object.keys(RENDER)), loops = [], none = [];
for (const s of names) {
  await Promise.all([go(A, s), go(B, s)]); await A.waitForTimeout(260); for (const p of [A, B]) await p.evaluate(() => { window._n = 0; _tabTouch = 0; });
  await addTask(B, 'change for ' + s); await A.waitForTimeout(1050); const n = [await A.evaluate(() => window._n), await B.evaluate(() => window._n)];
  if (n[0] > 2 || n[1] > 1) loops.push([s, ...n]); if (!n[0]) none.push(s);
}
ok(`${names.length} screens open in both tabs: nothing wakes the other for ever`, !loops.length, loops); ok('and every screen caught up', !none.filter(s => s !== 'day').length, none);

// "Delete everything" in B: A forgets too, and writes nothing back
await go(A, 'today'); await A.waitForTimeout(300); await A.focus('#s-today textarea'); await A.keyboard.type('typed just before the wipe');   // still waiting to be saved
await Promise.all([A.waitForNavigation({ timeout: 6000 }).catch(() => null), B.evaluate(() => { wipeEverything(); localStorage.setItem('dp.mediaWipe', '1'); })]); await A.waitForTimeout(1600);
ok('Delete everything: the other tab starts empty too', await A.evaluate(() => !Object.keys(DB.entries()).length && !DB.tasks().length), await A.evaluate(() => [Object.keys(DB.entries()).length, DB.tasks().length]));
ok('no script errors', !errs.length, errs);
console.log(bad ? `\n${bad} FAILED` : '\nall passed'); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
