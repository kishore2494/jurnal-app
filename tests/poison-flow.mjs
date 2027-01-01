/* Poisoned backups: a backup file with every kind of thing in it, where every text, number and key is replaced by HTML, by a script or by CSS with a number in it.
   It is restored, then every screen, Settings page, item and share card is opened, at phone and computer width and in every look. If one of those marks becomes an element
   or runs, a file from a stranger could do the same: "HIT" names the field. What to do then: tameIn() / WRITTEN in app.js, or escapeHtml() where it is shown.
   node tests/poison-flow.mjs [chromium|firefox|webkit] · PLAYWRIGHT=<path to playwright> · CHANNEL=chrome uses the installed Chrome · PART=2/3 runs the second third
   ROOT_DIR=<folder> tests other pages, OUT=<file.json> keeps every hit with the HTML around it. (1 January 2027; written from an attack that found 47 such fields.) */
import http from 'node:http'; import { readFileSync, writeFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), WEB = path.resolve(process.env.ROOT_DIR || path.join(HERE, '..')), KIND = process.argv[2] || 'chromium', T0 = Date.now();
const pw = await import(process.env.PLAYWRIGHT || 'playwright'), engine = (pw.default || pw)[KIND] || pw[KIND];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/json' };
const served = []; // marker requests seen by the server: /__i/N (img), /__c/N (css url)
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]); const m = u.match(/^\/__([ic])\/(\d+)/);
  if (m) { served.push({ kind: m[1], n: +m[2] }); r.writeHead(404); r.end(); return; }
  const f = path.join(WEB, u.replace(/\/$/, '/index.html'));
  if (!f.startsWith(WEB)) { r.writeHead(403); r.end(); return; }
  try { const b = readFileSync(f); r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); } catch (e) { r.writeHead(404); r.end(); }
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const ORIGIN = `http://127.0.0.1:${srv.address().port}`, URL0 = ORIGIN + '/index.html';

const browser = await engine.launch(process.env.CHANNEL ? { channel: process.env.CHANNEL } : {});
let ctx, page;
const fired = [];   // __hit(N) calls: { n, step }
let curStep = '';
async function newPage(w, h) {
  if (ctx) await ctx.close();
  ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
  await ctx.route('**/*', rt => rt.request().url().startsWith(ORIGIN) ? rt.continue() : rt.abort());   // nothing leaves this computer
  await ctx.exposeBinding('__hitN', (_, n) => { fired.push({ n: +n, step: curStep }); });
  await ctx.exposeBinding('__hitStep', (_, s) => { curStep = s; });
  await ctx.addInitScript(() => {
    window.__hit = n => { try { window.__hitN(String(n)); } catch (e) {} };
    window.confirm = () => true; window.alert = () => {}; window.prompt = () => null; window.open = () => null;
    window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.message)));
  });
  page = await ctx.newPage();
  page.on('dialog', d => d.accept().catch(() => {}));
}
const ready = () => page.waitForFunction(() => typeof RENDER !== 'undefined' && typeof navigateTo === 'function' && typeof importData === 'function', null, { timeout: 30000 });
async function fresh(look) {   // empty storage, the opening flags set, optionally a look; then loaded
  await page.goto(URL0); await ready();
  await page.evaluate(lk => { localStorage.clear(); sessionStorage.clear(); try { indexedDB.databases().then(l => l.forEach(d => indexedDB.deleteDatabase(d.name))); } catch (e) {}
    ['onboarded', 'toured', 'tourDone'].forEach(k => localStorage.setItem('dp.' + k, '1')); localStorage.setItem('dp.whatsnew', WHATS_NEW.v);
    localStorage.setItem('dp.disc', JSON.stringify({ last: todayStr(), shown: {}, off: true })); localStorage.setItem('dp.lastBackup', String(Date.now())); localStorage.setItem('dp.backupNudge', String(Date.now()));
    if (lk) localStorage.setItem('dp.labsNew', lk); }, look || '');
  await page.goto(URL0); await ready(); await page.waitForTimeout(300);
}

/* ---------- 1. a healthy backup, made by the app itself from made-up days ---------- */
await newPage(412, 900); await fresh();
await page.evaluate(readFileSync(path.join(HERE, '..', 'tools', 'seed-store-data.js'), 'utf8'));
await page.evaluate(readFileSync(path.join(HERE, 'poison-seed.js'), 'utf8'));
const healthy = JSON.parse(await page.evaluate(async () => { let out = null; window.saveFile = async (n, t) => { out = t; return 'download'; }; await exportData(); return out; }));
console.log(`healthy backup: ${Object.keys(healthy).length} sections`);

/* ---------- 2. poison ---------- */
const FORMS = {
  html: n => `</textarea></style></title>'"><img src=/__i/${n} onerror=__hit(${n})>`,
  attr: n => `x" onmouseover="__hit(${n})" ' onmouseover=__hit(${n}) x='`,
  js:   n => `'-__hit(${n})-'"-__hit(${n})-"`,
  url:  n => `javascript:__hit(${n})`,
  css:  n => `red;background:url(/__c/${n})`,
};
/* objects whose KEYS are data (dates, habit keys people chose, package names, categories, award keys …) */
const MAPS = new Set(['entries', 'habits', 'habitsAt', 'hnotes', 'hnotesAt', 'topics', 'hairRoutine', 'fieldAt', 'autoAt', 'done', 'log', 'gym', 'finbudget', 'awards', 'milestones', 'pomohist', 'days',
  'brain', 'apps', 'a', 'appmeta', 'appcat', 'health', 'voice', 'pjnames', 'actnames', 'ex', 'custom', 'freshSeen', 'gapskip', 'autosrc', 'at', 'del', 'cfg']);
const paths = [];   // n → path
function poison(v, form, p, keyName, inMapDepth) {
  const mk = () => { paths.push(p); return FORMS[form](paths.length - 1); };
  if (typeof v === 'string') return mk();
  if (typeof v === 'number') return mk();
  if (Array.isArray(v)) return v.map((x, i) => poison(x, form, `${p}[${i}]`, keyName));
  if (v && typeof v === 'object') {
    const out = {}, isMap = MAPS.has(keyName) || Object.keys(v).some(k => /^\d{4}-\d{2}-\d{2}/.test(k) || /[^A-Za-z0-9_]/.test(k));
    Object.keys(v).forEach((k, i) => {
      const val = poison(v[k], form, `${p}.${k}`, k);
      if (isMap && i < 3) { paths.push(`${p}{key ${k}}`); out[FORMS[form](paths.length - 1)] = val; }   // the first three keys of every map become markers too
      else out[k] = val;
    });
    return out;
  }
  return v;
}
const GROUPS = [
  ['entries', 'habitcfg', 'corecfg', 'deepcfg', 'logsec', 'intentcfg', 'settings'],
  ['tasks', 'notes', 'plans', 'projects', 'pjnames', 'docs', 'events', 'reminders', 'chapters'],
  ['timelog', 'timeacts', 'actcfg', 'actnames', 'timebox', 'pomo', 'pomohist', 'pomomin', 'focusspace', 'autosrc', 'autocfg', 'autono', 'waves'],
  ['finaccts', 'fintx', 'finmarks', 'finbudget', 'fincats', 'finset'],
  ['gym', 'exercises', 'gymcfg', 'gymgroups', 'daycfg', 'trips', 'health', 'apps', 'appmeta', 'appcat', 'brain'],
  ['meals', 'meallib', 'mealshop', 'mealcfg', 'goals', 'awards', 'milestones', 'letters', 'thoughts', 'mirror', 'compass', 'voice'],
];
const inGroups = new Set(GROUPS.flat()); GROUPS.push(Object.keys(healthy).filter(k => !inGroups.has(k) && k !== '_media'));
function poisoned(form, keys) {
  const d = JSON.parse(JSON.stringify(healthy));
  for (const k of keys) if (k in d) d[k] = (k === '_at') ? d[k] : poison(d[k], form, k, k);   // _at stays a time, or the restore stamps go odd; it is read with +at
  return d;
}

/* ---------- 3. in the page: restore, then walk ---------- */
const restore = d => page.evaluate(txt => new Promise(res => {
  const t = setTimeout(() => res('timeout'), 20000);
  try { importData(new File([txt], 'b.json', { type: 'application/json' }), ok => { clearTimeout(t); res(ok ? 'ok' : 'refused'); }); } catch (e) { res('threw ' + e); }
}), JSON.stringify(d));

const WALK = async ({ deep, extras }) => {
  const tick = ms => new Promise(r => requestAnimationFrame(() => setTimeout(r, ms || 0)));
  const found = [];
  const snip = el => { const p = el.parentElement || el; return (p.outerHTML || '').replace(/\s+/g, ' ').slice(0, 300); };
  const scan = step => {
    document.querySelectorAll('img[src*="/__i/"]').forEach(el => { if (el.__seen) return; el.__seen = 1; found.push({ n: +(el.getAttribute('src').match(/__i\/(\d+)/) || [])[1], how: 'img element in the DOM', step, snip: snip(el) }); });
    const ON = ['onclick', 'onmouseover', 'onfocus', 'onerror', 'onload', 'oninput', 'onchange', 'onkeydown', 'onkeyup', 'onsubmit', 'ontoggle', 'onpointerdown', 'onpointerup', 'onblur', 'onanimationend'];
    document.querySelectorAll(ON.map(a => `[${a}*="__hit"]`).concat('[href*="__hit"]', '[src^="javascript" i]', '[action*="__hit"]', '[formaction*="__hit"]', '[style*="/__c/"]').join(',')).forEach(el => {
      for (const a of el.attributes) {
        const name = a.name.toLowerCase(), v = a.value;
        if (/^on/.test(name) && /__hit\(\d+\)/.test(v)) {
          if (el.__seenA && el.__seenA.includes(name)) continue; (el.__seenA = el.__seenA || []).push(name);
          found.push({ n: +v.match(/__hit\((\d+)\)/)[1], how: 'event attribute ' + name, step, snip: snip(el), attr: name });
          // prove it runs: fire that event once (the hit is counted only when __hit really ran)
          try { const ev = name.slice(2); if (ev === 'click') el.click(); else el.dispatchEvent(new Event(ev, { bubbles: false })); } catch (e) {}
        }
        if ((name === 'href' || name === 'src' || name === 'action' || name === 'formaction' || name === 'xlink:href') && /^\s*javascript:/i.test(v) && /__hit\(\d+\)/.test(v)) {
          if (el.__seenJ) continue; el.__seenJ = 1;
          found.push({ n: +v.match(/__hit\((\d+)\)/)[1], how: 'javascript: in ' + name, step, snip: snip(el), attr: name });
          try { if (el.tagName === 'A') { el.removeAttribute('target'); el.click(); } } catch (e) {}
        }
        if (name === 'style' && /\/__c\/\d+/.test(v)) {
          if (el.__seenS) continue; el.__seenS = 1;
          found.push({ n: +v.match(/__c\/(\d+)/)[1], how: 'style attribute carries the marker', step, snip: snip(el), attr: 'style' });
        }
      }
    });
  };
  const step = async (name, fn, ms) => { window.__step = name; try { window.__hitStep && window.__hitStep(name); } catch (e) {} try { const r = fn(); if (r && r.then) await Promise.race([r, tick(1500)]); } catch (e) {} await tick(ms || 10); scan(name); };
  const cur = () => (document.querySelector('.screen.on') || {}).id || '';
  const screens = Object.keys(RENDER).filter(s => s !== 'day' || innerWidth >= 1180);
  for (const s of screens) await step('screen ' + s, () => navigateTo(s));
  for (const pg of ['widgets', 'reminders', 'tracking', 'data', 'drive', 'storage', 'ai', 'lock', 'wipe', 'feedback']) await step('settings ' + pg, () => { navigateTo('settings'); settingsPage = pg; renderSettings(); });
  for (const p of (typeof CUSTOM_PAGES !== 'undefined' ? CUSTOM_PAGES : [])) await step('customize ' + p.id, () => { navigateTo('custom'); customPage = p.id; renderCustom(); });
  const ls = k => { const v = safeParse(localStorage.getItem(k), []); return Array.isArray(v) ? v : []; };
  const items = [];
  const D = DB.docs();
  D.filter(d => d.kind !== 'memory').slice(0, 2).forEach(d => items.push(['article', () => { navigateTo('write'); curDoc = d.id; renderWrite(); }]));
  D.filter(d => d.kind === 'memory').slice(0, 2).forEach(d => items.push(['memory', () => { navigateTo('memories'); curMem = d.id; renderMemories(); }]));
  DB.plans().slice(0, 2).forEach(p => items.push(['plan', () => { navigateTo('plans'); curPlan = p.id; renderPlans(); }]));
  DB.projects().slice(0, 2).forEach(p => items.push(['project', () => { navigateTo('projects'); pjOpen = p.id; renderProjects(); }]));
  ls('dp.letters').forEach(l => items.push(['letter', () => { navigateTo('letters'); _lt = { mode: 'read', id: l.id }; renderLetters(); }]));
  ls('dp.trips').slice(0, 2).forEach(t => items.push(['trip', () => { navigateTo('trips'); try { _tripOpen = t.id; } catch (e) {} renderTrips(); }]));
  Object.keys(DB.entries()).sort().slice(-3).forEach(d => {
    items.push(['history day', () => { navigateTo('history'); histDayOpen(d); }]);
    items.push(['log of day', () => { navigateTo('today'); logDate = d; renderToday(); }]);
    items.push(['calendar day', () => { navigateTo('cal'); calSel = d; renderCal(); }]);
  });
  Object.keys(DB.gym()).sort().slice(-2).forEach(d => items.push(['gym day', () => { navigateTo('gym'); gymDate = d; renderGym(); }]));
  for (const [n, f] of items) await step('open ' + n, f);
  await step('compass', async () => { navigateTo('compass'); for (let i = 0; i < 40 && !(window.Compass && Compass.render); i++) await tick(50); navigateTo('compass'); }, 60);   // loaded when first opened
  for (const q of ['edit', 'q', 'life']) await step('compass ' + q, () => { navigateTo('compass'); const b = document.querySelector('#s-compass [data-cp="' + q + '"]'); if (b) b.click(); });
  await step('search', () => { navigateTo('search'); searchQ = 'onerror'; renderSearch(); });
  await step('search 2', () => { navigateTo('search'); searchQ = 'hit'; renderSearch(); });
  await step('search 3', () => { navigateTo('search'); searchQ = 'a'; renderSearch(); });
  if (extras) {
    for (const k of (typeof CARD_KINDS !== 'undefined' ? CARD_KINDS : []).map(c => c.k)) await step('share card ' + k, () => { shareSheetOpen(k); return tick(400); }, 200);
    try { shareSheetClose(); } catch (e) {}
    await step('pdf report', async () => { window.saveFile = async () => 'download'; return generatePdfReport(); }, 400);
    await step('widget data', () => { window.Capacitor = window.Capacitor || {}; Capacitor.Plugins = Capacitor.Plugins || {}; Capacitor.Plugins.WidgetBridge = { update: o => { window.__widget = o; return Promise.resolve(); } }; pushWidgetData(); });
  }
  if (deep) {   // tap rows once: one element per kind of data-* attribute, per screen
    const NOT = /delet|remov|wipe|erase|reset|share|export|download|restore|sign|connect|google|drive|install|micro|record|camera|photo|video|voice|location|gps|import|upload|file|print|pdf|copy|mail|feedback|send|discard|lock|pin\b|sync|pull|push|update|reload|sample|labs|new version|rate|donat|buy|pay\b|seal|clear|archive|end trip|🗑/i;
    const ATT = /del|rm\b|remove|wipe|share|export|download|backup|restore|import|file|mic|rec\b|photo|cam\b|video|voice|sync|drive|sheet|lock|pin\b|sample|labs|clear|reset|trash|copy|pdf|print|mail|send|feedback|install|notif|perm|gps/i;
    for (const s of screens) {
      const done = new Set(); const t0 = Date.now(); let k = 0;
      await step('tap ' + s, () => navigateTo(s));
      while (k < 30 && Date.now() - t0 < 1500) {
        if (cur() !== 's-' + s) { navigateTo(s); await tick(); }
        const root = document.querySelector('.popup.on,.sheet.on,.modal.on,[role=dialog]:not([hidden])') || document.querySelector('.screen.on'); if (!root) break;
        const el = [...root.querySelectorAll('[data-id],[data-open],[data-edit],[data-k],[data-key],[data-date],[data-d],button,[role=button]')].find(e => {
          if (!e.getClientRects().length || e.disabled) return false;
          const sig = Object.keys(e.dataset).sort().join(',') + '|' + e.tagName + (e.dataset && Object.keys(e.dataset).length ? '' : '|' + (e.id || e.className));
          if (done.has(sig)) return false;
          const t = (e.getAttribute('aria-label') || '') + ' ' + (e.innerText || '').slice(0, 60);
          if (NOT.test(t) || ATT.test(Object.keys(e.dataset).join(' ') + ' ' + e.id + ' ' + (typeof e.className === 'string' ? e.className : ''))) { done.add(sig); return false; }
          done.add(sig); return true; });
        if (!el) break; k++;
        await step('tap ' + s + ' ▸ ' + ((el.getAttribute('aria-label') || el.innerText || el.tagName).replace(/\s+/g, ' ').slice(0, 30)), () => el.click());
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      }
    }
  }
  return { found, errs: window.__errs || [] };
};

/* ---------- 4. the passes ---------- */
const hits = new Map();   // n → hit
const norm = p => p.replace(/\[\d+\]/g, '[]').replace(/\.\d{4}-\d\d-\d\d/g, '.<day>').replace(/\{key [^}]*\}/g, '{key}');
const addHit = (n, form, pass, h) => { if (!Number.isFinite(n) || !paths[n]) return; const k = norm(paths[n]) + ' [' + form + ']'; if (hits.has(k)) return; hits.set(k, Object.assign({ n, place: norm(paths[n]), path: paths[n], form, pass }, h)); };
async function pass(name, form, keys, opt) {
  const t = Date.now(), base = paths.length; const d = poisoned(form, keys);
  await fresh(opt.look);
  const f0 = fired.length, s0 = served.length;
  const tr = Date.now(); const r = await restore(d); const trs = ((Date.now() - tr) / 1000).toFixed(1);
  if (r !== 'ok') { console.log(`  ${name}: restore said ${r}`); }
  await page.waitForTimeout(200);
  let res = { found: [], errs: [] };
  try { res = await page.evaluate(WALK, { deep: !!opt.deep, extras: !!opt.extras }); } catch (e) { console.log('  walk broke: ' + String(e).slice(0, 200)); }
  await page.waitForTimeout(300);
  for (const f of res.found) {
    // an element or attribute made from the text counts, whether its script ran or not: the page's Content-Security-Policy stops the script, this test is about the layer before it
    addHit(f.n, form, name, { how: f.how + (fired.slice(f0).some(x => x.n === f.n) ? ' · its script RAN' : ''), step: f.step, snip: f.snip });
  }
  for (const x of fired.slice(f0)) addHit(x.n, form, name, { how: '__hit ran', step: x.step, ran: true });
  for (const x of served.slice(s0)) addHit(x.n, form, name, { how: x.kind === 'c' ? 'CSS url() loaded by the browser' : 'img loaded by the browser', step: '' });
  console.log(`  ${name} [${form}] ${keys.length} sections, ${paths.length - base} markers, restore ${r} in ${trs} s, ${res.errs.length} script errors${process.env.ERRS ? ' ' + JSON.stringify([...new Set(res.errs)]) : ''}, hits so far ${hits.size} (${((Date.now() - t) / 1000).toFixed(1)} s)`);
  return res;
}
const ALL = Object.keys(healthy).filter(k => k !== '_media');
const PASSES = [   // name, form, sections, options; ordered so that PART=1/3, 2/3 and 3/3 take about as long
  ['all', 'html', ALL, { deep: true, extras: true }], ['all', 'attr', ALL, { deep: true }], ['all, 1366 px (desk, My day)', 'html', ALL, { wide: true }],
  ['all', 'js', ALL, {}], ['all', 'url', ALL, {}], ['all, new version (labsNew 1)', 'html', ALL, { look: '1' }],
  ['all', 'css', ALL, {}], ['all, Dial (labsNew 2)', 'html', ALL, { look: '2' }],
  ...GROUPS.map((g, i) => ['group ' + (i + 1), 'html', g, {}]),
];
const [part, parts] = (process.env.PART || '1/1').split('/').map(Number), mine = PASSES.filter((x, i) => i % parts === part - 1);
for (const [name, form, keys, opt] of mine) { await newPage(opt.wide ? 1366 : 412, 900); await pass(name, form, keys, opt); }

await ctx.close(); await browser.close(); srv.close();
const list = [...hits.values()].sort((a, b) => a.place < b.place ? -1 : 1);
if (process.env.OUT) writeFileSync(process.env.OUT, JSON.stringify(list, null, 1));
for (const h of list) console.log(`HIT ${h.place}  [${h.form}]  e.g. ${h.path}  ${h.how}  @ ${h.step || '?'}`);
console.log(`${mine.length} of ${PASSES.length} passes, ${list.length} hits  (${((Date.now() - T0) / 1000).toFixed(0)} s)`);
process.exit(list.length ? 1 : 0);
