// For weak eyes, shaky hands, a screen reader or only a keyboard: pop-ups take and give back the focus, ticks work with Space, the mood grid with arrows, toasts are read out, text at 200% stays in its box, less motion when asked, and axe finds nothing serious.
//   node tests/a11y-flow.mjs [chromium|firefox|webkit]      PLAYWRIGHT=path for a playwright elsewhere. Made-up entries only.
//   axe-core is not a dependency: `npm i --no-save axe-core` for the axe part. Without it that part says so and is skipped, not failed.
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { readFileSync, existsSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const pw = await import(process.env.PLAYWRIGHT || 'playwright'), eng = process.argv[2] || 'chromium', ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), SEED = readFileSync(path.join(ROOT, 'tools/seed-store-data.js'), 'utf8');
const AXE_F = path.join(ROOT, 'node_modules/axe-core/axe.min.js'), AXE = existsSync(AXE_F) ? readFileSync(AXE_F, 'utf8') : null;
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', woff2: 'font/woff2', svg: 'image/svg+xml', webmanifest: 'application/manifest+json', json: 'application/json' };
const srv = http.createServer(async (q, r) => { try { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(ROOT)) throw 0; const b = await readFile(f); r.writeHead(200, { 'Content-Type': T[f.split('.').pop()] || 'application/octet-stream' }); r.end(b); } catch (e) { r.writeHead(404); r.end(); } });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const B = `http://127.0.0.1:${srv.address().port}/`;
const b = await (pw[eng] || pw.default[eng]).launch(), errs = [], R = [], ok = (n, v, x) => { R.push(!!v); console.log((v ? 'ok   ' : 'FAIL ') + n + (v || x === undefined ? '' : ' → ' + JSON.stringify(x))); };
async function open(w = 390, h = 844, scheme = 'light', motion = 'no-preference') {
  const c = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', colorScheme: scheme, reducedMotion: motion }), p = await c.newPage(); p.on('pageerror', e => /^ResizeObserver loop/.test(e.message) || errs.push(e.message));
  await p.goto(B + 'index.html'); await p.waitForTimeout(900); await p.evaluate(SEED);
  await p.evaluate(() => { localStorage.setItem('dp.whatsnew', WHATS_NEW.v); localStorage.setItem('dp.onboarded', '1'); localStorage.setItem('dp.toured', '1'); localStorage.setItem('dp.disc', JSON.stringify({ last: todayStr(), shown: {}, off: true }));
    const t = DB.tasks(); t.push({ id: 'a11y-t', text: 'Water the plants', done: false, created: todayStr() }); DB.saveTasks(t); });
  await p.reload(); await p.waitForTimeout(1300);
  return { p, c };
}
const w = (p, n) => p.waitForTimeout(n);
const focused = p => p.evaluate(() => { const e = document.activeElement; return e && e !== document.body ? (e.id ? '#' + e.id : '') + '.' + String(e.className).split(' ')[0] + ' ' + (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30) : 'body'; });

/* ---------- 1. Pop-ups: a named dialog, the focus goes in, Tab stays in, Esc closes, the focus comes back ---------- */
{ const { p, c } = await open();
  for (const [name, sel, openIt] of [
    ['What’s new', '#wn-pop', async () => p.evaluate(() => { localStorage.removeItem('dp.whatsnew'); showWhatsNewPopup(); })],
    ['the share card', '#sharesheet', async () => p.evaluate(() => shareSheetOpen('streak'))],
    ['the streak', '#milestone', async () => p.evaluate(() => showMilestone(7))],
    ['the menu', '#drawer', async () => { await p.focus('#nav [data-screen="__menu"]'); await p.keyboard.press('Enter'); }]]) {
    await p.evaluate(() => navigateTo('today')); await w(p, 300);
    const opener = name === 'the menu' ? '#nav [data-screen="__menu"]' : '#nav [data-screen="dash"]'; await p.focus(opener);
    await openIt(); await w(p, 700);
    const d = await p.evaluate(s => { const r = document.querySelector(s), x = r && (r.matches('[role=dialog]') ? r : r.querySelector('[role=dialog]')); return { inside: !!(r && r.contains(document.activeElement)), name: x ? x.getAttribute('aria-label') || '' : null }; }, sel);
    ok(`${name}: a dialog with a name, and the focus is in it`, d.inside && !!d.name, d);
    let out = 0; for (let i = 0; i < 14; i++) { await p.keyboard.press('Tab'); if (!await p.evaluate(s => document.querySelector(s).contains(document.activeElement), sel)) out++; }
    if (name === 'the share card') { const kept = await p.evaluate(() => { const b = document.querySelector('#sharesheet [data-card-ratio]:not(.on)'); b.focus(); const k = b.dataset.cardRatio; b.click(); const a = document.activeElement; return a !== b && a.dataset.cardRatio === k; }); ok('the share card: drawn again, the focus stays on the same button', kept); await w(p, 1500); }
    ok(`${name}: Tab stays inside`, out === 0, out);
    await p.keyboard.press('Escape'); await w(p, 450);
    const gone = await p.evaluate(s => { const e = document.querySelector(s); return !e || !(e.classList.contains('on') || e.id === 'wn-pop'); }, sel), back = await p.evaluate(s => document.activeElement === document.querySelector(s), opener);
    ok(`${name}: Esc closes it and the focus is back on the button that opened it`, gone && back, { gone, at: await focused(p) });
  }
  await p.evaluate(() => { const t = document.createElement('textarea'); t.id = 'left-field'; document.querySelector('.screen.on').append(t); t.focus(); t.blur(); shareSheetOpen('streak'); }); await w(p, 600);
  await p.keyboard.press('Escape'); await w(p, 450);
  ok('closing a pop-up never goes back into a text field that was already left (the phone keyboard would open)', await p.evaluate(() => { const t = document.getElementById('left-field'), y = !!t && document.activeElement !== t; if (t) t.remove(); return y; }), await focused(p));
  ok('the toast is a polite live region', await p.evaluate(() => { const t = document.getElementById('toast'); toast('Saved'); return t.getAttribute('role') === 'status' && t.getAttribute('aria-live') === 'polite' && t.textContent === 'Saved'; }));
  await p.evaluate(() => undoToast('Task deleted', () => {})); await w(p, 6500);
  ok('the Undo of a faded toast cannot be reached with Tab', await p.evaluate(() => { const u = document.querySelector('.toast-undo'); return !u || getComputedStyle(u).visibility === 'hidden'; }));
  await c.close(); }

/* ---------- 2. The Log: habits, the mood grid, the feeling words ---------- */
{ const { p, c } = await open(); await p.evaluate(() => navigateTo('today')); await w(p, 400);
  const chip = () => p.evaluate(() => { const e = document.activeElement; return { k: e.dataset.habit, role: e.getAttribute('role'), on: e.getAttribute('aria-checked'), cls: e.classList.contains('on'), saved: hVal(draft, e.dataset.habit) === H_DONE }; });
  const first = p.locator('#s-today [data-habit]').first(); const key = await first.getAttribute('data-habit');
  ok('a habit chip is a checkbox with a Tab stop', await p.evaluate(k => { const e = document.querySelector(`#s-today [data-habit="${k}"]`); return e.getAttribute('role') === 'checkbox' && e.tabIndex === 0; }, key));
  await first.focus(); const a = await chip(); await p.keyboard.press('Space'); await w(p, 250); const b1 = await chip(); await p.keyboard.press('Enter'); await w(p, 250); const b2 = await chip();
  ok('Space and Enter tick and untick it, its state is said, and the focus stays on it', b1.k === key && b2.k === key && b1.on === String(b1.cls) && b2.on === String(b2.cls) && b1.saved === b1.cls && b1.on !== a.on && b2.on === a.on, { a, b1, b2 });
  ok('the mood grid is one Tab stop', await p.locator('.mm-grid [data-mm]:not([tabindex="-1"])').count() === 1);
  await p.locator('.mm-grid [data-mm]:not([tabindex="-1"])').first().focus(); const at0 = await p.evaluate(() => document.activeElement.dataset.mm);
  await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowDown'); const at1 = await p.evaluate(() => document.activeElement.dataset.mm);
  const [m0, e0] = at0.split(',').map(Number), [m1, e1] = at1.split(',').map(Number);
  ok('the arrows move between the squares', (m1 === m0 - 2 || m0 === 1) && (e1 === e0 - 2 || e0 === 1), [at0, at1]);
  await p.keyboard.press('Enter'); await w(p, 300);
  const cell = await p.evaluate(() => { const e = document.activeElement; return { mm: e.dataset.mm, name: e.getAttribute('aria-label'), pressed: e.getAttribute('aria-pressed'), mood: draft.mood, energy: draft.energy }; });
  ok('Enter picks it, the focus stays, and it says the feeling in words and that it is picked', cell.mm === at1 && cell.pressed === 'true' && /(pleasant|unpleasant)/.test(cell.name) && /energy/.test(cell.name) && `${cell.mood},${cell.energy}` === at1, cell);
  const word = p.locator('.mm-word').first(); await word.focus(); const wp = await word.getAttribute('aria-pressed'); await p.keyboard.press('Enter'); await w(p, 300);
  ok('a feeling word says whether it is on, and the focus stays on it', await p.evaluate(was => { const e = document.activeElement; return e.classList.contains('mm-word') && e.getAttribute('aria-pressed') === String(was !== 'true'); }, wp), wp);
  await c.close(); }

/* ---------- 3. Tasks, Time, Customize ---------- */
{ const { p, c } = await open(); await p.evaluate(() => navigateTo('tasks')); await w(p, 400);
  const t = p.locator('#s-tasks [data-toggle="a11y-t"]'); ok('a task tick is a named checkbox with a Tab stop', await t.getAttribute('role') === 'checkbox' && await t.evaluate(e => e.tabIndex === 0 && /Water the plants/.test(e.getAttribute('aria-label'))));
  await t.focus(); await p.keyboard.press('Space'); await w(p, 300);
  ok('Space ticks the task and the focus stays on its tick', await p.evaluate(() => DB.tasks().find(x => x.id === 'a11y-t').done === true && document.activeElement.dataset.toggle === 'a11y-t' && document.activeElement.getAttribute('aria-checked') === 'true'));
  await p.evaluate(() => navigateTo('time')); await w(p, 400);
  ok('Time’s Date field has its label', await p.evaluate(() => { const i = document.getElementById('tt-date'); return !i || (i.labels && i.labels.length === 1); }));
  await p.evaluate(() => { customPage = 'habits'; _customFrom = 'habits'; show('custom'); }); await w(p, 400);
  ok('each habit row in Customize names its fields and buttons', await p.evaluate(() => { const r = [...document.querySelectorAll('#s-custom .cfg-row')]; return r.length > 0 && r.every(x => [...x.querySelectorAll('input, button')].every(e => (e.getAttribute('aria-label') || e.textContent.trim().match(/[A-Za-z0-9]/)) )); }));
  await c.close(); }

/* ---------- 4. Text at 200% on a 320 px screen: the Log and Stats numbers stay in their box ---------- */
{ const { p, c } = await open(320, 640);
  for (const n of ['today', 'dash']) { await p.evaluate(n => navigateTo(n), n); await w(p, 500);
    const hits = await p.evaluate(() => { [...document.querySelectorAll('.screen.on, .screen.on *')].filter(e => !e.closest('svg')).map(e => [e, parseFloat(getComputedStyle(e).fontSize)]).forEach(([e, s]) => { e.style.fontSize = (s * 2) + 'px'; });
      const l = [...document.querySelectorAll('.screen.on .ts-n, .screen.on .ts-l, .screen.on .st-val, .screen.on .st-delta')].filter(e => e.getClientRects().length), out = [];
      const box = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };   // the words themselves: text can spill out of a box that does not grow
      for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = box(l[i]), b = box(l[j]); if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push(l[i].textContent.trim() + ' / ' + l[j].textContent.trim()); }
      return { n: l.length, out: out.slice(0, 4), wide: document.documentElement.scrollWidth <= innerWidth }; });
    ok(`${n === 'today' ? 'Log' : 'Stats'} at 200% text and 320 px: no number on another, nothing wider than the screen`, hits.n > 0 && !hits.out.length && hits.wide, hits); }
  await c.close(); }

/* ---------- 5. Less motion when the phone asks for it ---------- */
{ const { p, c } = await open(390, 844, 'light', 'reduce');
  const moving = () => p.evaluate(() => document.getAnimations().filter(a => { const t = a.effect && a.effect.getComputedTiming(); return a.playState === 'running' && t && (t.duration > 50 || t.iterations === Infinity); }).length);
  let n = 0; for (const s of ['today', 'dash', 'time', 'focus']) { await p.evaluate(s => navigateTo(s), s); await w(p, 120); n += await moving(); }
  await p.evaluate(() => showMilestone(7)); await w(p, 200); n += await moving();
  ok('with reduced motion nothing on the main screens or the streak keeps moving', n === 0, n); await c.close(); }

/* ---------- 6. axe on the main screens and pages: nothing serious or critical ---------- */
if (!AXE) console.log('skip axe: axe-core is not installed here (npm i --no-save axe-core to run this part)');
else {
  const still = () => !document.getAnimations().some(a => a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations !== Infinity);
  const look = p => p.evaluate(async () => (await axe.run({ include: [document], exclude: [['.screen:not(.on)']] }, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => v.id + ': ' + v.nodes.slice(0, 2).map(n => n.target.join(' ') + ((n.any[0] || {}).data && n.any[0].data.contrastRatio ? ' ' + n.any[0].data.contrastRatio + ':1' : '')).join(', ')));
  // something found: look again 0.6 s later, and that second look counts: a card or pop-up that is fading in has a weak colour for a moment (seen in WebKit on CI)
  const run = async (p, where) => { await p.waitForFunction(still, null, { timeout: 8000 }).catch(() => {}); await p.addScriptTag({ content: AXE });
    let l = await look(p); if (l.length) { await w(p, 600); l = await look(p); }
    return l.map(x => where + ' ' + x); };
  for (const [wd, ht, scheme] of [[390, 844, 'light'], [1366, 800, 'dark']]) {
    const bad = [];
    { const c = await b.newContext({ viewport: { width: wd, height: ht }, serviceWorkers: 'block', colorScheme: scheme }), p = await c.newPage(); p.on('pageerror', e => /^ResizeObserver loop/.test(e.message) || errs.push(e.message));
      await p.goto(B + 'index.html'); await p.waitForSelector('#onboard.on [data-ob-mood]'); await w(p, 500); bad.push(...await run(p, 'welcome')); await c.close(); }
    const { p, c } = await open(wd, ht, scheme);
    for (const [s, x, lbl] of [['today'], ['history'], ['habits'], ['dash', 'overview'], ['dash', 'lens'], ['dash', 'time'], ['dash', 'check'], ['dash', 'health'], ['time'], ['focus'], ['tasks'], ['settings']]) {
      await p.evaluate(([s, x]) => { navigateTo(s); if (x) { dashTab = x; renderDash(); } }, [s, x]); await w(p, 450); await p.evaluate(() => document.querySelectorAll('.screen.on details').forEach(d => { d.open = true; })); await w(p, 150);
      bad.push(...await run(p, x ? 'stats-' + x : s));
    }
    for (const [lbl, f, close] of [['what’s new', () => { localStorage.removeItem('dp.whatsnew'); showWhatsNewPopup(); }, () => document.getElementById('wn-pop')?.remove()], ['share', () => shareSheetOpen('streak'), () => shareSheetClose()],
      ['streak', () => showMilestone(7), () => document.getElementById('milestone').classList.remove('on')], ['menu', () => openDrawer(), () => closeDrawer()],
      ['day page', () => dayOpen(addDays(todayStr(), -2)), () => {}], ['add a habit', () => { customPage = 'habits'; _customFrom = 'habits'; show('custom'); }, () => {}]]) {
      await p.evaluate(() => navigateTo('today')); await w(p, 250); await p.evaluate(f); await w(p, lbl === 'share' ? 1500 : 500); bad.push(...await run(p, lbl)); await p.evaluate(close); await w(p, 200);
    }
    await c.close();
    if (wd === 390) for (const pg of ['landing.html', 'iphone.html', 'year-in-pixels.html', 'year.html', 'screen-time-and-mood.html', 'daylio-csv-viewer.html', 'private-habit-trackers.html']) {
      const c2 = await b.newContext({ viewport: { width: wd, height: ht }, serviceWorkers: 'block', colorScheme: scheme }), p2 = await c2.newPage(); await p2.goto(B + pg); await w(p2, 700); bad.push(...await run(p2, pg)); await c2.close();
    }
    ok(`axe at ${wd} px, ${scheme}: no serious or critical finding on the main screens, pop-ups${wd === 390 ? ' and pages' : ''}`, !bad.length, bad.slice(0, 8));
  }
}
ok('no page errors', !errs.length, errs.slice(0, 3)); await b.close(); srv.close(); console.log(`${eng}: ${R.filter(Boolean).length} of ${R.length} passed`); process.exit(R.every(Boolean) ? 0 : 1);
