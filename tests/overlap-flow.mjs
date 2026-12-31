// No text on top of other text: every screen, every Settings page and the main sheets, at phone sizes, with normal and with large phone fonts.
//   node tests/overlap-flow.mjs [chromium|firefox|webkit]      PLAYWRIGHT=path for a playwright elsewhere, SHOTS=dir for a picture of each hit
// Written after Settings ▸ Storage showed its labels on top of each other from v256 to v313: two features shared a class name, and every other check passed.
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { readFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const pw = await import(process.env.PLAYWRIGHT || 'playwright'), eng = process.argv[2] || 'chromium', ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), SEED = readFileSync(path.join(ROOT, 'tools/seed-store-data.js'), 'utf8'), OUT = process.env.SHOTS;
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', woff2: 'font/woff2', svg: 'image/svg+xml' };
const srv = http.createServer(async (q, r) => { try { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(ROOT)) throw 0; const b = await readFile(f); r.writeHead(200, { 'Content-Type': T[f.split('.').pop()] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const U = `http://127.0.0.1:${srv.address().port}/index.html`, b = await (pw[eng] || pw.default[eng]).launch();
/* In the page: the boxes of all visible text, and which two lie on each other. Text that something is meant to cover (a fixed bar, a chart label placed
   by hand, a closed or fading element) is left out. */
const find = () => {
  const root = document.querySelector('.screen.on'), vis = e => { if (e.checkVisibility && !e.checkVisibility({ opacityProperty: false })) return false; for (let x = e; x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.1 || c.position === 'absolute' || c.position === 'fixed' || c.position === 'sticky' || x.tagName.toLowerCase() === 'svg' || x.tagName === 'SELECT' || x.tagName === 'TEXTAREA') return false; } return true; };
  const L = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { if (!n.nodeValue.trim() || !vis(n.parentElement)) continue; const r = document.createRange(); r.selectNodeContents(n);
    // the part an ancestor cuts off is not on the screen
    let cl = { l: -1e9, t: -1e9, r: 1e9, b: 1e9 }; for (let x = n.parentElement; x && x !== root; x = x.parentElement) { const c = getComputedStyle(x); if (c.overflowX !== 'visible' || c.overflowY !== 'visible') { const q = x.getBoundingClientRect(); cl = { l: Math.max(cl.l, q.left), t: Math.max(cl.t, q.top), r: Math.min(cl.r, q.right), b: Math.min(cl.b, q.bottom) }; } }
    const fs = parseFloat(getComputedStyle(n.parentElement).fontSize);
    for (const q of r.getClientRects()) { // letters fill about the middle 70% of a line box
      const h = Math.min(q.height, fs * 1.2), m = (q.top + q.bottom) / 2, k = { l: Math.max(q.left, cl.l), r: Math.min(q.right, cl.r), t: Math.max(m - h * .35, cl.t), b: Math.min(m + h * .35, cl.b), n, s: n.nodeValue.trim().slice(0, 24) }; if (k.r - k.l > 2 && k.b - k.t > 2) L.push(k); } }
  L.sort((a, b) => a.t - b.t); const hit = [];
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length && L[j].t < L[i].b; j++) { const a = L[i], c = L[j], x = Math.min(a.r, c.r) - Math.max(a.l, c.l), y = Math.min(a.b, c.b) - Math.max(a.t, c.t); if (a.n !== c.n && x > 3 && y > 3) hit.push({ a: a.s, b: c.s, y: Math.round(a.t + scrollY), px: Math.round(y), cls: (a.n.parentElement.className || a.n.parentElement.tagName) + ' / ' + (c.n.parentElement.className || c.n.parentElement.tagName) }); }
  /* Text taller than the box made for it lands on what comes next as soon as the font is larger or the line longer. That was Storage: 41 px of text in a 5 px box. */
  L.forEach(a => { let e = a.n.parentElement; while (e !== root && getComputedStyle(e).display.startsWith('inline')) e = e.parentElement; const q = e.getBoundingClientRect(), o = Math.max(q.top - a.t, a.b - q.bottom); if (e !== root && o > 4) hit.push({ a: a.s, b: 'outside its own box', y: Math.round(a.t + scrollY), px: Math.round(o), cls: e.className || e.tagName }); });
  return hit.slice(0, 4);
};
const SCREENS = 'today,time,focus,dash,history,memories,settings,tasks,notes,plans,projects,money,meals,ask,gym,habits,cal,awards,write,search,trips,brain,screen,custom,letters,recordings,lift,waves,more'.split(',');
let bad = 0, seen = 0; const errs = [];
async function run([W, H, zoom, style]) {
  const c = await b.newContext({ viewport: { width: W, height: H }, serviceWorkers: 'block', hasTouch: true }), p = await c.newPage(), ev = (f, a) => p.evaluate(f, a), tag = `${W}px${zoom > 1 ? ' font×' + zoom : ''} ${style}`; p.on('pageerror', e => /^ResizeObserver loop/.test(e.message) || errs.push(tag + ': ' + e.message));
  await p.goto(U); await p.waitForTimeout(700); await ev(SEED);
  await ev(style => { localStorage.setItem('dp.whatsnew', WHATS_NEW.v); localStorage.setItem('dp.onboarded', '1'); localStorage.setItem('dp.toured', '1'); localStorage.setItem('dp.disc', JSON.stringify({ last: todayStr(), shown: {}, off: true })); const s = DB.settings(); s.style = style; DB.saveSettings(s); }, style);
  await p.reload(); await p.waitForTimeout(900);
  await p.addStyleTag({ content: '*, *::before, *::after { animation: none !important; transition: none !important } .screen * { content-visibility: visible !important }' });   // cards below the fold hold a guessed height until you scroll there: lay them all out
  // the phone's own font size: Android multiplies every size of text, and nothing else
  const grow = () => zoom > 1 && ev(z => { const l = [...document.querySelectorAll('.screen.on, .screen.on *')].filter(e => !e.closest('svg')).map(e => [e, parseFloat(getComputedStyle(e).fontSize)]); l.forEach(([e, s]) => { e.style.fontSize = (s * z).toFixed(2) + 'px'; }); }, zoom);
  const look = async name => { await p.waitForTimeout(170); await grow(); const h = await ev(find); seen++; if (h.length) { bad++; console.log(`FAIL ${tag} · ${name}: ` + h.map(x => `"${x.a}" on "${x.b}" (${x.px}px, y ${x.y}, ${x.cls})`).join(' · ')); if (OUT) { await ev(y => scrollTo(0, y - 200), h[0].y); await p.screenshot({ path: `${OUT}/hit-${tag.replace(/\W+/g, '_')}-${name.replace(/\W+/g, '_')}.png` }); } } };
  for (const s of SCREENS) { await ev(s => navigateTo(s), s); await look(s); }
  await ev(() => navigateTo('settings')); const pages = await ev(() => [...new Set([...document.querySelectorAll('#s-settings [data-set-page]')].map(e => e.dataset.setPage).concat('storage', 'data', 'lock', 'drive'))]);
  for (const g of pages) { await ev(g => { settingsPage = g; if (g === 'storage') _stCache = 5.2e6; renderSettings(); }, g); await look('settings ▸ ' + g); }
  await ev(() => navigateTo('dash')); for (const t of await ev(() => [...document.querySelectorAll('[data-dashtab]')].map(e => e.dataset.dashtab))) { await ev(t => { dashTab = t; renderDash(); }, t); await look('dash ▸ ' + t); }
  await ev(() => { histDay = addDays(todayStr(), -1); show('history'); }); await look('history ▸ a day');
  await c.close(); return pages.length;
}
const ALL = [[360, 780, 1, 'midnight'], [320, 640, 1, 'midnight'], [360, 780, 1.3, 'midnight'], [412, 900, 1, 'paper'], [360, 780, 1.3, 'clay'], [360, 780, 1, 'dot']];
const n = []; for (let i = 0; i < ALL.length; i += 2) n.push(...await Promise.all(ALL.slice(i, i + 2).map(run)));
if (!n.every(x => x > 5)) { bad++; console.log('FAIL the Settings pages were not found', n); } if (errs.length) { bad++; console.log('FAIL page errors', errs.slice(0, 3)); }
console.log(`${eng}: ${seen} pages looked at, ${bad} with text on text`); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
