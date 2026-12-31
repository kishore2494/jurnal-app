// Google Drive sync in real browsers: two or three devices on one pretend Google Drive, through the real screens.
//   node tests/drive-flow.mjs [chromium|firefox|webkit] [state|files|phone|join|apps|account]      needs: npm i --no-save playwright
//   state = days, tasks, the Sheet · files = photos, videos, voice notes, recordings ·
//   phone = the Play app: Google's Android sign-in, its own recorder's files ·
//   apps = app time of a phone, a computer and a browser, each its own file ·
//   account = signing in again with another Google account: nothing may go there ·
//   join = a phone that already has a Daylog connects to a Drive that holds another one: nothing of either may go · none named = all, side by side
// CI runs it on Linux in all three engines (.github/workflows/drive.yml). Sample data only. SHOTS=dir keeps pictures.
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { google, listen, swap, G, states, live } from './fake-google.mjs';
const ME = fileURLToPath(import.meta.url), ROOT = path.join(path.dirname(ME), '..'), eng = process.argv[2] || 'chromium', part = process.argv[3], SHOTS = process.env.SHOTS;
if (!part) {
  const run = p => new Promise(f => { const c = spawn(process.execPath, [ME, eng, p], { env: process.env }); let o = ''; c.stdout.on('data', d => o += d); c.stderr.on('data', d => o += d); c.on('close', n => { console.log(`--- ${p}\n${o}`); f(n); }); });
  const row = async l => { let bad = 0; for (const p of l) bad |= await run(p) ? 1 : 0; return bad; };   // two at a time: four browsers at once are too much for a CI machine
  process.exit((await Promise.all([row(['files']), row(['state', 'phone', 'join', 'apps', 'account'])])).some(Boolean) ? 1 : 0);
}
const pw = await import(process.env.PLAYWRIGHT || 'playwright'), engine = (pw.default || pw)[eng];
const SEED = readFileSync(path.join(ROOT, 'tools/seed-store-data.js'), 'utf8');
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2', webmanifest: 'application/manifest+json', json: 'application/json' };
const NATIVE = Buffer.from(Array.from({ length: 6 * 1048576 }, (_, i) => (i * 31 + (i >> 9)) & 255));
const NATIVE_SUM = createHash('sha1').update(NATIVE).digest('hex');
const srv = http.createServer(async (q, r) => {
  if (q.url.startsWith('/_capacitor_file_/')) { r.writeHead(200, { 'Content-Type': 'audio/mp4' }); return r.end(NATIVE); }   // a file of the phone's own recorder, as Capacitor serves it
  try { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(ROOT)) throw 0; let b = await readFile(f); if (path.basename(f) === 'drive.js') b = swap(b.toString()); r.writeHead(200, { 'Content-Type': TYPES[f.split('.').pop()] || 'application/octet-stream' }); r.end(b); }
  catch { r.writeHead(404); r.end(); }
});
await new Promise(res => srv.listen(0, '127.0.0.1', res)); const gs = await listen();
// WebKit's usual test context is a private window, and those cannot store files (blobs) in IndexedDB: there each device gets a real profile
const own = eng === 'webkit', b = own ? null : await engine.launch(), R = [], open = [];
const ok = (n, v, x) => { R.push(!!v); console.log((v ? 'ok   ' : 'FAIL ') + n + (v || x === undefined ? '' : ' → ' + JSON.stringify(x).slice(0, 500))); };
const shot = async (p, n) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${n}.png`) }); };
async function dev(name, w, h, seed, phone) {
  const o = { viewport: { width: w, height: h }, serviceWorkers: 'block', ...(phone ? { userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 6; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0 Mobile Safari/537.36' } : {}) }, dir = own ? mkdtempSync(path.join(tmpdir(), 'daylog-')) : '';
  const c = own ? await engine.launchPersistentContext(dir, o) : await b.newContext(o); if (own) open.push([c, dir]); await google(c); if (phone) await phone(c); const p = await c.newPage(); p.errs = []; p.nm = name; p.setDefaultTimeout(25000);
  p.on('pageerror', e => /^ResizeObserver loop/.test(e.message) || p.errs.push(e.message)); p.on('dialog', d => { p.dlg = d.message(); d.accept().catch(() => {}); });   // Firefox can close a dialog itself ("already handled"); what it asked is checked below
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await p.waitForFunction(() => typeof WHATS_NEW !== 'undefined' && window.DriveMedia); await p.waitForTimeout(500); if (seed) await p.evaluate(SEED);
  await p.evaluate(() => { const L = localStorage; L.setItem('dp.onboarded', '1'); L.setItem('dp.toured', '1'); L.setItem('dp.whatsnew', WHATS_NEW.v); L.setItem('dp.disc', JSON.stringify({ last: todayStr(), shown: {}, off: true })); L.setItem('dp.celeb', JSON.stringify({ d: todayStr(), n: 9 })); L.setItem('dp.driveClient', 'test-client'); });
  await p.reload(); await p.waitForTimeout(1200); return p;
}
const toDrive = async p => { await p.evaluate(() => { settingsPage = null; navigateTo('settings'); }); await p.waitForTimeout(200); };
const drivePage = async p => { await p.evaluate(() => { navigateTo('settings'); settingsPage = 'drive'; renderSettings(); }); await p.waitForTimeout(250); };
const settle = p => p.waitForFunction(() => Drive.state() !== 'busy', null, { timeout: 15000 });
// a fixed wait after this tap was too short on a busy machine: with data here Daylog first keeps a copy of it, then connects
const link = async p => { await p.click('#drv-connect'); await p.waitForFunction(() => Drive.on() && Drive.state() !== 'busy', null, { timeout: 20000 }); };

async function stateFlow() {
  const [A, B] = await Promise.all([dev('A', 1366, 768, true), dev('B', 390, 844, false)]); 
  ok('everybody has the Google Drive row, no switch first', await A.evaluate(()=>{ settingsPage=null; navigateTo('settings'); return !!document.querySelector('[data-set-page=drive]')&&!document.getElementById('set-labs-drive'); }));
  ok('no request to Google before connecting', G.calls.length===0, G.calls);
  for(const p of [A,B]){ await toDrive(p); await p.click('[data-set-page=drive]'); await p.waitForTimeout(400); }
  await shot(A, 'off-A');
  G.signin='closed'; await A.click('#drv-connect'); await A.waitForTimeout(500); ok('window closed: nothing connected', await A.evaluate(()=>!Drive.on()&&/closed/.test(document.getElementById('toast').textContent)));
  G.signin='denied'; await A.click('#drv-connect'); await A.waitForTimeout(500); ok('permission refused: nothing connected', await A.evaluate(()=>!Drive.on())&&G.files.size===0); G.signin='ok';
  await A.evaluate(()=>{ DB.saveTasks([{id:'t1',text:'=buy "milk"',done:false,created:todayStr(),color:''}]); DB.saveNotes([{id:'n1',text:'- note one',color:'',created:todayStr()}]); mnAddTx({d:todayStr(),a:12550,dir:'out',ac:'x',c:'food',n:'tea'}); });
  await link(A); await A.waitForTimeout(500);
  const sf=()=>live('sheet')[0], grid=n=>{ const s=G.sheets.get(sf().id).find(x=>x.title===n); return s&&s.cells; };
  ok('one folder, one Sheet, one file for this device', live('root').length===1&&live('sheet').length===1&&states().length===1, [...G.files.values()].map(f=>f.name));
  ok('they are inside the Daylog folder', [...live('sheet'),...live('state')].every(f=>f.parents[0]===live('root')[0].id));
  const tabs=G.sheets.get(sf().id).map(x=>x.title); ok('the Sheet has its tabs, not the empty one', tabs.includes('Days')&&tabs.includes('Tasks')&&tabs.includes('Read me')&&!tabs.includes('Sheet1'), tabs);
  const days=grid('Days'); ok('Days: a row per day, habits by name', days.length===await A.evaluate(()=>Object.keys(DB.entries()).length)+1&&days[0].includes('Workout')&&typeof days[5][1]==='number', [days.length,days[0]]);
  ok('a task starting with = is text', grid('Tasks')[1][0]==='=buy "milk"', grid('Tasks')); ok('money is a number in rupees', grid('Money')[1][2]===125.5, grid('Money'));
  ok('the state holds no health, trips or lock', !/"(health|trips|lock|driveTok|apps)"\s*:/.test(JSON.stringify(Object.keys(states()[0].body.state)))&&!JSON.stringify(states()[0].body).includes('tok1'), Object.keys(states()[0].body.state));
  ok('the Sheet and folder buttons are there after the first sync', await A.locator('#drv-card a.btn').count()===2); await shot(A, 'on-A');
  // device B connects: it gets everything
  await link(B); await B.waitForTimeout(400);
  ok('B asked nothing (it had no days of its own)', !B.dlg, B.dlg);
  const same=async(k)=>{ const f=k=>JSON.stringify(k==='days'?DB.entries():k==='tasks'?DB.tasks():DB.notes()); return (await A.evaluate(f,k)).length===(await B.evaluate(f,k)).length; };
  ok('B holds A’s days, tasks and notes', await B.evaluate(()=>Object.keys(DB.entries()).length>300&&DB.tasks()[0].text==='=buy "milk"'&&DB.notes().length===1));
  ok('two device files now', states().length===2, states().map(x=>x.name)); await shot(B, 'on-B');
  // both change things without seeing each other
  await A.evaluate(()=>{ const t=DB.tasks(); t.push({id:'t2',text:'from A',done:false,created:todayStr(),color:''}); DB.saveTasks(t); }); await B.evaluate(()=>{ const t=DB.tasks(); t[0].done=true; t.push({id:'t3',text:'from B',done:false,created:todayStr(),color:''}); DB.saveTasks(t); DB.saveNotes([]); });
  await Promise.all([A.evaluate(()=>Drive.run()),B.evaluate(()=>Drive.run())]); for(const p of [A,B,A,B]) await p.evaluate(()=>Drive.run());
  const L=p=>p.evaluate(()=>[DB.tasks().map(t=>t.id+(t.done?'✓':'')).sort().join(),DB.notes().length]); const la=await L(A), lb=await L(B);
  ok('both at once: every change from both kept', JSON.stringify(la)===JSON.stringify(lb)&&la[0]==='t1✓,t2,t3'&&la[1]===0, [la,lb]);
  const n0=G.calls.filter(c=>/^(POST|PATCH)/.test(c)).length; for(const p of [A,B]) await p.evaluate(()=>Drive.run()); ok('nothing new: nothing written', G.calls.filter(c=>/^(POST|PATCH)/.test(c)).length===n0, G.calls.slice(-6));
  await A.evaluate(()=>Drive._t.writeSheet(true)); ok('the Sheet follows: 3 tasks, and the empty Notes tab is gone', grid('Tasks').length===4&&!grid('Notes'), [grid('Tasks'),!!grid('Notes')]);
  // a change saves by itself
  await A.evaluate(()=>{ const t=DB.tasks(); t[0].text='edited'; DB.saveTasks(t); }); await A.waitForTimeout(9500); await settle(A); ok('a change goes up by itself after a few seconds', states().some(s=>s.body.state.tasks.some(t=>t.text==='edited')));
  // the pass runs out
  G.valid.clear(); await A.evaluate(()=>{ const t=DB.tasks(); t[1].text='offline edit'; DB.saveTasks(t); return Drive.run(); }); await A.waitForTimeout(300);
  ok('pass over: says tap to sync, nothing lost', await A.evaluate(()=>Drive.state()==='tap'&&DB.tasks()[1].text==='offline edit')); await A.evaluate(()=>{navigateTo('settings');settingsPage='drive';renderSettings();}); await A.waitForTimeout(300); await shot(A, 'tap-A');
  ok('the sidebar offers the tap too', await A.locator('#side [data-side=__drive]').count()===1); await A.click('#side [data-side=__drive]'); await A.waitForTimeout(700); await settle(A); ok('the sidebar button goes again', await A.locator('#side [data-side=__drive]').count()===0); ok('one tap: signed in again and the change went up', await A.evaluate(()=>Drive.state()==='ok')&&states().some(s=>s.body.state.tasks.some(t=>t.text==='offline edit')));
  // errors from Google
  G.expected=true; let k=0; G.fail=()=>k++<1?[429,'rateLimitExceeded']:null; ok('too many requests: waits and tries again', ['same','sent'].includes(await A.evaluate(()=>Drive.run())));
  G.fail=(m)=>m!=='GET'?[403,'storageQuotaExceeded']:null; await A.evaluate(()=>{ const t=DB.tasks(); t[1].text='x1'; DB.saveTasks(t); }); ok('Drive full: says so', await A.evaluate(()=>Drive.run())==='driveFull'&&/full/.test(await A.evaluate(()=>document.getElementById('drv-line').textContent)));
  G.fail=()=>'net'; ok('no connection: says so', await A.evaluate(()=>Drive.run())==='offline'); G.fail=null; G.expected=false; ok('and then it goes up', await A.evaluate(()=>Drive.run())==='sent');
  // files deleted by hand
  await B.evaluate(()=>{ const s=JSON.parse(localStorage.getItem('dp.driveTok')); return 1; }); G.pass++; G.valid.add('tb'); await B.evaluate(()=>localStorage.setItem('dp.driveTok',JSON.stringify({a:'tb',e:Date.now()+3e6})));
  G.files.get(live('root')[0].id).trashed=true; await A.evaluate(()=>{ const t=DB.tasks(); t[1].text='after the bin'; DB.saveTasks(t); return Drive.run({now:true}); }); await B.evaluate(()=>Drive.run({now:true}));
  ok('folder binned by hand: made again, both devices back in it', live('root').length===1&&states().length===2&&live('sheet').length===1, [live('root').length,states().length,live('sheet').length]); await A.evaluate(()=>Drive.run()); await B.evaluate(()=>Drive.run());
  ok('and still in step', JSON.stringify(await L(A))===JSON.stringify(await L(B))&&await B.evaluate(()=>DB.tasks().some(t=>t.text==='after the bin')));
  G.files.get(sf().id).trashed=true; await A.evaluate(()=>Drive.run({now:true})); ok('Sheet binned by hand: made again', live('sheet').length===1&&!!grid('Days'));
  // a broken file from somewhere must not stop or damage anything
  const bf=live('state').find(f=>f.properties.dev!==undefined); const keep=bf.content; bf.content=Buffer.from('{"app":"daylog","t":'); bf.properties={...bf.properties,t:(Date.now()+9e5).toString(36)}; const before=await L(A), rr=await A.evaluate(()=>Drive.run()); ok('a damaged file is skipped, the data stays', JSON.stringify(await L(A))===JSON.stringify(before)&&['same','sent'].includes(rr), rr);
  await B.evaluate(()=>Drive.run()); await A.evaluate(()=>Drive.run()); ok('its owner writes it again', states().every(s=>s.body)&&states().length===2, states().map(s=>!!s.body));
  // typing is not disturbed
  await A.evaluate(()=>navigateTo('notes')); ok('typing: a merge waits', await A.evaluate(()=>{ const i=document.createElement('input'); document.body.append(i); i.focus(); Drive.changed(); return document.activeElement===i; }));
  // restore reads again, wipe leaves the Drive alone
  await A.evaluate(()=>Drive.reread()); ok('after a restore everything is read again', await A.evaluate(()=>!Drive.pulled()&&!Object.keys(Drive._t.S().seen).length)); await A.evaluate(()=>Drive.run()); ok('…and it settles', await A.evaluate(()=>Drive.pulled()));
  await toDrive(B); ok('Settings row on the phone', /synced|Tap/.test(await B.evaluate(()=>document.getElementById('drv-row').textContent))); await shot(B, 'row-B');
  await B.click('[data-set-page=drive]'); await B.waitForTimeout(200); const nb=states().length; await B.click('#drv-off'); await B.waitForTimeout(300); ok('Disconnect: this device forgets, the Drive keeps everything', await B.evaluate(()=>!Drive.on()&&!localStorage.getItem('dp.driveTok')&&DB.tasks().length===3)&&states().length===nb);
  await A.evaluate(()=>{navigateTo('settings');settingsPage='drive';renderSettings();}); await A.click('#drv-erase'); await A.waitForTimeout(600); ok('Delete the copy in Drive: folder in the bin, data here stays', live('root').length===0&&await A.evaluate(()=>!Drive.on()&&DB.tasks().length===3));
  return [A, B];
}

const make = (p, o) => p.evaluate(async o => {   // o: k photo|video|voice|rec, ctx, mb, seed, cap
  const day = todayStr(), bytes = n => { const a = new Uint32Array(Math.ceil(n / 4)); for (let i = 0; i < a.length; i++) a[i] = Math.imul(i + 1, 2654435761) ^ (o.seed * 7919); return new Uint8Array(a.buffer, 0, n); };
  const pic = async (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), l = g.createLinearGradient(0, 0, w, h); l.addColorStop(0, `hsl(${o.seed * 47 % 360} 70% 60%)`); l.addColorStop(1, `hsl(${(o.seed * 47 + 90) % 360} 70% 35%)`); g.fillStyle = l; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `${h / 3}px sans-serif`; g.fillText(o.cap || o.k, w / 10, h / 2); return new Promise(f => c.toBlob(f, 'image/png')); };
  if (o.k === 'rec') { const r = { id: recId(), src: 'web', state: 'done', ts: Date.now(), day, mime: 'audio/webm', blob: new Blob([bytes(o.mb * 1048576)], { type: 'audio/webm' }), dur: 754000, size: o.mb * 1048576, title: o.cap }; await recBoot(); await recPut(r); return r.id; }
  let r;
  if (o.k === 'photo') r = await mediaPhotoRecord(new File([await pic(900, 700)], 'a.png', { type: 'image/png' }), o.ctx || 'log', day);
  else { const B = new Blob([bytes(o.mb * 1048576)], { type: o.k === 'video' ? 'video/mp4' : 'audio/webm' }); r = { id: mediaId(), kind: o.k, mime: B.type, blob: B, day, ctx: o.ctx || 'log', ts: Date.now(), size: B.size, dur: 42000 }; if (o.k === 'video') { r.w = 1280; r.h = 720; r.thumb = (await mediaPhotoBlobs(new File([await pic(320, 180)], 't.png', { type: 'image/png' }))).thumb || await pic(320, 180); } }
  if (o.cap) r.caption = o.cap; await mediaAdd(r); refreshMediaSlots(); return r.id;
}, o);
const sum = (p, id) => p.evaluate(async id => { const r = _media.get(id) || _recs.get(id); if (!r) return 'none'; if (r.cloud) return 'cloud'; const h = await crypto.subtle.digest('SHA-1', await r.blob.arrayBuffer()); return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join(''); }, id);
const inDrive = id => live('media').filter(f => f.properties.mid === id), sha = f => createHash('sha1').update(f.content).digest('hex');
const sync = (...ps) => ps.reduce((q, p) => q.then(() => p.evaluate(async () => { await DriveMedia.prepare(true); await DriveMedia.kick(); await Drive.run({ now: true }); await DriveMedia.kick(); await Drive.run({ now: true }); })), Promise.resolve());
const old = p => p.evaluate(async () => { const R = DriveMedia._t.rows, l = await R.all(); await R.update(l.map(r => [r.id, q => ({ ...q, fa: q.fa - 3600000 })])); });   // as if the uploads were an hour ago: the look skips fresh ones, because a list can lag
const text = (p, s) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText : ''; }, s);

async function filesFlow() {
  const [A, B] = await Promise.all([dev('A', 1366, 768, true), dev('B', 390, 844, false)]);
  await A.evaluate(() => { DB.saveNotes([{ id: 'n77', text: 'a note with a photo', color: '', created: todayStr() }]); });
  const id = { p1: await make(A, { k: 'photo', seed: 1, cap: 'Beach / day' }), p2: await make(A, { k: 'photo', seed: 2, ctx: 'note:n77' }), v1: await make(A, { k: 'video', seed: 3, mb: 18, cap: 'First steps' }), a1: await make(A, { k: 'voice', seed: 4, mb: 0.1 }), r1: await make(A, { k: 'rec', seed: 5, mb: 6, cap: 'Walk home' }), l1: await make(A, { k: 'photo', seed: 6, ctx: 'letter:x1' }) };
  ok('no request to Google before connecting', G.calls.length === 0, G.calls);
  await drivePage(A); await link(A); await sync(A);
  const want = ['p1', 'p2', 'v1', 'a1', 'r1'];
  ok('photo, note photo, video, voice note and recording: one file each', want.every(k => inDrive(id[k]).length === 1) && live('media').length === 5, live('media').map(f => f.name));
  for (const k of want) ok(`${k}: the file in Drive is the same, byte for byte`, sha(inDrive(id[k])[0]) === await sum(A, id[k]));
  ok('the photo of a sealed letter was not sent', !inDrive(id.l1).length);
  const dirOf = k => { const f = G.files.get(inDrive(id[k])[0].parents[0]); return [f.name, G.files.get(f.parents[0]).name].join(' < '); };
  ok('each in its own folder', ['p1', 'v1', 'a1', 'r1'].map(dirOf).join() === 'Photos < Daylog,Videos < Daylog,Voice notes < Daylog,Recordings < Daylog', ['p1', 'v1', 'a1', 'r1'].map(dirOf)); ok('one folder of each kind', live('dir').length === 4, live('dir').map(f => f.name));
  const nm = k => inDrive(id[k])[0].name; ok('names a person can read', /^\d{4}-\d\d-\d\d \d\d\.\d\d Beach day\.(webp|jpg)$/.test(nm('p1')) && /First steps\.mp4$/.test(nm('v1')) && /Walk home\.\w+$/.test(nm('r1')), want.map(nm));
  ok('the big one went in pieces', [...G.sessions.values()].some(s => s.meta.properties.mid === id.v1 && s.pieces === 3), [...G.sessions.values()].map(s => s.pieces));
  ok('the sync file lists them, and holds no picture', (() => { const m = states()[0].body.media; return m.length === 5 && !JSON.stringify(m).includes('blob'); })(), states()[0] && states()[0].body && states()[0].body.media);
  await drivePage(A); ok('the Drive page says 5 files', /5 files in your Drive/.test(await text(A, '#drv-mline')), await text(A, '#drv-mline')); await shot(A, 'files-A');
  const n0 = G.calls.filter(c => /^(POST|PATCH|PUT)/.test(c)).length; await A.evaluate(async () => { for (let i = 0; i < 2; i++) { await DriveMedia.prepare(true); await DriveMedia.kick(); await Drive.run(); } }); ok('nothing new: nothing sent', G.calls.filter(c => /^(POST|PATCH|PUT)/.test(c)).length === n0, G.calls.slice(-5));

  await drivePage(B); await link(B); await sync(B);
  for (const k of ['p1', 'p2', 'a1']) ok(`B: ${k} came by itself, the same`, await sum(B, id[k]) === sha(inDrive(id[k])[0]), await sum(B, id[k]));
  ok('B: the video and the recording wait for a tap', await sum(B, id.v1) === 'cloud' && await sum(B, id.r1) === 'cloud', [await sum(B, id.v1), await sum(B, id.r1)]);
  ok('B: the stand-ins are not stored', await B.evaluate(async () => !(await mediaReadAll()).concat(await recGetAll('recs')).some(r => r.cloud)));
  ok('B: storage counts only what is here', await B.evaluate(() => mediaTotals().videos === undefined || mediaTotals().videos === 0), await B.evaluate(() => mediaTotals()));
  await drivePage(B); ok('B: the Drive page says what is only in Drive', /only in your Drive/.test(await text(B, '#drv-mline')), await text(B, '#drv-mline')); await shot(B, 'files-B');
  await B.evaluate(() => navigateTo('today')); await B.waitForTimeout(2200);   // what came is drawn up to 2 s later (paintSoon)
  const drawn = await B.evaluate(async () => { let n = 0; const o = new MutationObserver(l => { n += l.length; }); o.observe(document.getElementById('s-today'), { childList: true, subtree: true }); for (let i = 0; i < 2; i++) { await Drive.run({ now: true }); await DriveMedia.kick(); } await new Promise(f => setTimeout(f, 3000)); o.disconnect(); return n; }); ok('B: with nothing new, the Log is not drawn again', drawn === 0, drawn);
  const tile = B.locator(`#s-today [data-mview="${id.v1}"]`).first(); ok('B: the video has a tile on the Log', await tile.count() === 1);
  await B.reload(); await B.evaluate(() => navigateTo('today')); ok('B: opened again: the tile of the video that is only in Drive is there', await tile.waitFor({ state: 'attached', timeout: 8000 }).then(() => true, () => false));
  await tile.evaluate(e => e.scrollIntoView({ block: 'center' })); await B.waitForTimeout(300); await shot(B, 'log-B'); await tile.click(); await B.waitForTimeout(400); ok('B: the viewer says where it is', /in your Google Drive, not on this (phone|computer)/.test(await text(B, '#media-view')), await text(B, '#media-view')); await shot(B, 'viewer-B');
  G.slow = 250; await B.click('#media-view [data-mget]'); await B.waitForTimeout(700); await shot(B, 'fetching-B'); await B.waitForFunction(i => _media.get(i) && !_media.get(i).cloud, id.v1); G.slow = 0;
  ok('B: one tap fetched it, the same', await sum(B, id.v1) === sha(inDrive(id.v1)[0])); await B.waitForTimeout(700); ok('B: the viewer now plays it', await B.locator('#media-view video').count() === 1 && await B.locator('#media-view [data-mget]').count() === 0); await B.evaluate(() => mediaViewClose());
  await B.evaluate(() => navigateTo('recordings')); await B.waitForTimeout(500); ok('B: the recording is listed', /Walk home/.test(await text(B, '#rec-list')) && /in your Google Drive/.test(await text(B, '#rec-list')), await text(B, '#rec-list')); await B.click(`[data-rec-toggle="${id.r1}"]`); await B.waitForTimeout(300); await shot(B, 'rec-B');
  await B.click('#rec-list [data-mget]'); await B.waitForFunction(i => _recs.get(i) && !_recs.get(i).cloud, id.r1); ok('B: the recording came, the same', await sum(B, id.r1) === sha(inDrive(id.r1)[0])); await B.waitForTimeout(700); await shot(B, 'rec-here-B');

  // changes
  await B.evaluate(i => { mediaSaveCaption(i, 'Sunset'); }, id.p1); await A.evaluate(i => recRename(i, 'Walk home, Friday'), id.r1); await B.waitForTimeout(900); await sync(B, A, B);
  ok('a caption typed on B shows on A', await A.evaluate(i => _media.get(i).caption, id.p1) === 'Sunset'); ok('a name given on A shows on B', await B.evaluate(i => _recs.get(i).title, id.r1) === 'Walk home, Friday');
  ok('…and it is stored, not only shown', await A.evaluate(async i => (await mediaReadAll()).find(r => r.id === i).caption, id.p1) === 'Sunset');
  const f2 = inDrive(id.p2)[0]; await B.evaluate(i => { mediaConfirmDelete(i); }, id.p2); await B.waitForTimeout(300); ok('delete: it says all devices', /on all your devices/.test(B.dlg || ''), B.dlg); await sync(B, A);
  ok('deleted on B: gone on both, its file is in the bin', await sum(B, id.p2) === 'none' && await sum(A, id.p2) === 'none' && f2.trashed === true, [await sum(B, id.p2), await sum(A, id.p2), f2.trashed]); await sync(A, B); ok('…and it stays gone', await sum(A, id.p2) === 'none' && await sum(B, id.p2) === 'none');

  // a connection that breaks
  const ses = m => [...G.sessions.values()].filter(s => s.meta.properties.mid === m); let n = 0;
  G.part = (s, body) => body.length && ++n === 2 ? 'lost' : null; id.v2 = await make(A, { k: 'video', seed: 11, mb: 18 }); await sync(A); if (!inDrive(id.v2).length) { await A.evaluate(() => DriveMedia._t.core().retry()); await sync(A); } G.part = null;
  ok('a reply lost half way: goes on from there, one file', inDrive(id.v2).length === 1 && ses(id.v2).length === 1 && ses(id.v2)[0].pieces === 3 && sha(inDrive(id.v2)[0]) === await sum(A, id.v2), [inDrive(id.v2).length, ses(id.v2).map(s => s.pieces)]);
  n = 0; G.part = () => ++n > 1 ? 'net' : null; id.v3 = await make(A, { k: 'video', seed: 12, mb: 18 }); await sync(A); ok('no connection half way: waits', !inDrive(id.v3).length && ses(id.v3).length === 1 && ses(id.v3)[0].got.length === 8 * 1048576, ses(id.v3).map(s => s.got.length)); await drivePage(A); await shot(A, 'waiting-A');
  G.part = null; await A.reload(); await A.waitForTimeout(1500); await sync(A); ok('the page was closed meanwhile: the same upload goes on', inDrive(id.v3).length === 1 && ses(id.v3).length === 1 && ses(id.v3)[0].pieces === 3 && sha(inDrive(id.v3)[0]) === await sum(A, id.v3), [inDrive(id.v3).length, ses(id.v3).map(s => s.pieces)]);
  n = 0; G.part = s => { if (++n === 2) s.dead = true; return null; }; id.v4 = await make(A, { k: 'video', seed: 13, mb: 18 }); await sync(A); G.part = null; ok('the upload address ran out: a new one, one file', inDrive(id.v4).length === 1 && ses(id.v4).length === 2 && sha(inDrive(id.v4)[0]) === await sum(A, id.v4), ses(id.v4).map(s => s.pieces));
  G.hideRange = true; id.v5 = await make(A, { k: 'video', seed: 14, mb: 10 }); await sync(A); G.hideRange = false; ok('a browser that may not see how far it got: sent in one go', inDrive(id.v5).length === 1 && sha(inDrive(id.v5)[0]) === await sum(A, id.v5), ses(id.v5).map(s => s.pieces));

  // files deleted by hand
  await sync(B); G.files.delete(inDrive(id.v2)[0].id); const got = await B.evaluate(i => DriveMedia.fetchOne(i), id.v2); await B.waitForTimeout(100);
  ok('a video deleted for good in Drive by hand: B says it is not there', got === false && /not in your Google Drive any more/.test(await text(B, '#toast')), [got, await text(B, '#toast')]);
  await sync(B, A, B); ok('A still has it and sends it again', inDrive(id.v2).length === 1); ok('…and now B gets it', await B.evaluate(i => DriveMedia.fetchOne(i), id.v2) && await sum(B, id.v2) === sha(inDrive(id.v2)[0]));
  G.files.get(inDrive(id.v3)[0].id).trashed = true; await sync(A); ok('one binned by hand: not noticed at once', !inDrive(id.v3).length); await old(A); await A.evaluate(() => Drive._t.patch({ checked: 0 })); await sync(A); ok('…but by the daily look: there again', inDrive(id.v3).length === 1 && sha(inDrive(id.v3)[0]) === await sum(A, id.v3));
  const all = live('media').length; await old(A); G.files.get(live('root')[0].id).trashed = true; await sync(A, A, B, A); ok('the whole folder binned by hand: everything is there again', live('root').length === 1 && live('media').length === all && live('dir').length === 4, [live('root').length, live('media').length, all, live('dir').map(f => f.name)]);

  // one binned a moment after it went up: Google's list may be behind, so the look skips it, and looks again soon instead of a day later
  id.v8 = await make(A, { k: 'photo', seed: 21 }); await sync(A); G.files.get(inDrive(id.v8)[0].id).trashed = true; await A.evaluate(() => Drive._t.patch({ checked: 0 })); await sync(A);
  const next = await A.evaluate(() => Drive._t.S().checked + 86400000 - Date.now()); ok('a file binned right after it went up: looked at again within 11 minutes', !inDrive(id.v8).length && next > 9 * 60000 && next <= 11 * 60000, next);
  await old(A); await A.evaluate(() => Drive._t.patch({ checked: Drive._t.S().checked - 12 * 60000 })); await sync(A); ok('…and then it is there again', inDrive(id.v8).length === 1 && sha(inDrive(id.v8)[0]) === await sum(A, id.v8));

  // no space
  G.quota = { limit: '16106127360', usage: String(16106127360 - 200 * 1048576) }; await A.reload(); await A.waitForTimeout(1500); id.v6 = await make(A, { k: 'video', seed: 15, mb: 6 }); id.p3 = await make(A, { k: 'photo', seed: 16 }); await sync(A);
  ok('Google almost full: the video waits, the photo goes', !inDrive(id.v6).length && inDrive(id.p3).length === 1, [inDrive(id.v6).length, inDrive(id.p3).length]); await drivePage(A); await A.waitForFunction(() => /almost full/.test((document.querySelector('#drv-mline') || {}).innerText || '')).catch(() => {}); ok('…and the page says so', /almost full/.test(await text(A, '#drv-mline')), await text(A, '#drv-mline')); await shot(A, 'full-A');
  G.quota = { limit: '16106127360', usage: '1000' }; await sync(A); ok('space again: the video goes', inDrive(id.v6).length === 1);
  await drivePage(A); await A.click('#drv-big'); id.v7 = await make(A, { k: 'video', seed: 17, mb: 5 }); await sync(A); ok('switched off: videos are not sent', !inDrive(id.v7).length && /switched off/.test(await text(A, '#drv-mline')), await text(A, '#drv-mline')); await A.click('#drv-big'); await sync(A); ok('switched on: it goes', inDrive(id.v7).length === 1);

  // leaving
  await sync(B); const had = await B.evaluate(() => [..._media.values()].filter(r => !r.cloud).length), files = live('media').length; ok('B has stand-ins before it leaves', await B.evaluate(() => [..._media.values()].some(r => r.cloud)));
  await drivePage(B); await B.click('#drv-off'); await B.waitForTimeout(600); ok('Disconnect: the stand-ins go, the photos here stay, Drive keeps all', await B.evaluate(() => ![..._media.values()].some(r => r.cloud) && [..._media.values()].length) === had && live('media').length === files && !(await dbs(B)).includes('daylog-drive'), [had, await dbs(B)]);
  const p1 = await sum(B, id.p1); await B.evaluate(i => mediaDelete(i), id.p1); await B.waitForTimeout(300); await sync(A); ok('a photo deleted on a disconnected phone stays in Drive and on A', p1 !== 'none' && await sum(A, id.p1) !== 'none' && inDrive(id.p1).length === 1);
  await drivePage(B); await link(B); await sync(B); ok('connected again: the photo comes back, nothing is doubled', await sum(B, id.p1) === sha(inDrive(id.p1)[0]) && live('media').length === files, [await sum(B, id.p1), live('media').length, files]);
  return [A, B];
}
/* The Play app: the same page, with Google Play services behind `DriveAuth` instead of Google's sign-in window. This stand-in answers as
   DriveAuthPlugin.java does: silent once allowed, the same pass until it is told to forget it, and it never says how old a pass is. */
const PS = { allowed: false, on: 'ok', pass: null, asked: [], cleared: [] };
const playServices = async c => {
  await c.exposeFunction('__ps', (m, o) => {
    if (m === 'clear') { PS.cleared.push(o.token); if (PS.pass === o.token) PS.pass = null; return {}; }
    PS.asked.push(o); const no = code => ({ no: code });
    if (PS.on === 'offline') return no('offline');
    if (!PS.allowed) { if (!o.interactive) return no('tap'); if (PS.on !== 'ok') return no(PS.on); PS.allowed = true; }
    if (!PS.pass) { PS.pass = 'phone' + (++G.pass); G.valid.add(PS.pass); }
    return { token: PS.pass, expiresIn: 300 };
  });
  await c.addInitScript(() => {
    const ask = async (m, o) => { const r = await window.__ps(m, o || {}); if (r.no) throw Object.assign(new Error(r.no), { code: r.no }); return r; };
    window.Capacitor = { isNativePlatform: () => true, convertFileSrc: u => location.origin + '/_capacitor_file_' + u.replace('file://', ''), Plugins: { DriveAuth: { token: o => ask('token', o), clear: o => ask('clear', o) } } };
  });
};
async function phoneFlow() {
  const [P, B] = await Promise.all([dev('P', 390, 844, true, playServices), dev('B', 1366, 768, false)]), toast = p => text(p, '#toast');
  const shown = () => PS.asked.filter(a => a.interactive).length, quiet = () => PS.asked.filter(a => !a.interactive).length;
  await drivePage(P); ok('nothing is asked of Google before the tap', !PS.asked.length && !G.calls.length);
  ok('Google’s web sign-in is never loaded in the app', await P.evaluate(() => !document.querySelector('script[src*="accounts.google"]')));
  for (const [how, say] of [['closed', /closed/], ['denied', /did not get permission/], ['setup', /does not know this version/], ['noplay', /Google Play services/]]) {
    PS.on = how; await P.click('#drv-connect'); await P.waitForFunction(re => new RegExp(re).test(document.getElementById('toast').innerText), say.source).catch(() => {}); ok(`${how}: nothing connected, and it says why`, !(await P.evaluate(() => Drive.on())) && say.test(await toast(P)) && !G.files.size, await toast(P));
  }
  PS.on = 'ok'; ok('before it is connected Google always shows the account list', PS.asked.every(a => a.interactive && !a.account), PS.asked);
  const uri = 'file:///data/rec/r9.m4a'; await P.evaluate(async u => { const r = { id: 'r9', src: 'native', state: 'done', uri: u, ts: Date.now() - 9e5, day: todayStr(), mime: 'audio/mp4', dur: 60000, size: 6 * 1048576, title: 'Long talk' }; await recBoot(); await recTx('recs', s => s.put(r)); _recs.set('r9', r); }, uri);
  await link(P); await sync(P);
  ok('connected: the days are in Drive', states().length === 1 && Object.keys(states()[0].body.state.entries || {}).length > 300, states().length); await shot(P, 'phone-on');
  ok('a recording of the phone’s own recorder is in Drive, byte for byte', inDrive('r9').length === 1 && sha(inDrive('r9')[0]) === NATIVE_SUM, inDrive('r9').map(f => [f.name, f.size]));
  ok('the pass is not kept longer than the phone vouches for it', await P.evaluate(() => JSON.parse(localStorage.getItem('dp.driveTok')).e - Date.now() <= 300000));

  // the pass runs out here: a new one comes without a word
  let s0 = shown(), q0 = quiet(); await P.evaluate(() => { localStorage.removeItem('dp.driveTok'); }); ok('no pass: the page does not ask for a tap', await P.evaluate(() => Drive.state()) === 'ok');
  await P.evaluate(() => { const t = DB.tasks(); t.push({ id: 'q1', text: 'silent', done: false, created: todayStr(), color: '' }); DB.saveTasks(t); return Drive.run(); });
  ok('it syncs by itself, and Google shows nothing', shown() === s0 && quiet() > q0 && states()[0].body.state.tasks.some(t => t.id === 'q1')); ok('…for the account that was connected', PS.asked[PS.asked.length - 1].account === 'test@example.com', PS.asked.slice(-1));
  // Google's servers refuse the pass, and the phone does not know that
  const old1 = PS.pass; G.valid.delete(old1); s0 = shown(); let r = await P.evaluate(() => { const t = DB.tasks(); t.push({ id: 'q2', text: 'refused once', done: false, created: todayStr(), color: '' }); DB.saveTasks(t); return Drive.run(); });
  ok('a refused pass is forgotten on the phone and replaced, without a tap', r === 'sent' && PS.cleared.join() === old1 && PS.pass !== old1 && shown() === s0 && await P.evaluate(() => Drive.state()) === 'ok', [r, PS.cleared, PS.pass]);
  // no connection
  await P.evaluate(() => { localStorage.removeItem('dp.driveTok'); }); PS.on = 'offline'; r = await P.evaluate(() => Drive.run()); await drivePage(P); ok('no connection is not called a missing permission', r === 'offline' && /online again/.test(await text(P, '#drv-line')), [r, await text(P, '#drv-line')]); PS.on = 'ok';
  // the person took the permission away in their Google account
  PS.allowed = false; PS.pass = null; s0 = shown(); r = await P.evaluate(() => { localStorage.removeItem('dp.driveTok'); return Drive.run(); }); await drivePage(P);
  ok('permission taken away: it says so and waits, no screen opens by itself', r === 'tap' && shown() === s0 && /allow Daylog again/.test(await text(P, '#drv-card')) && !/an hour/.test(await text(P, '#drv-card')), [r, await text(P, '#drv-card')]); await shot(P, 'phone-tap');
  PS.on = 'closed'; await P.click('#drv-sync'); await P.waitForTimeout(400); ok('Sync now opens Google’s screen; closing it changes nothing', shown() === s0 + 1 && /closed/.test(await toast(P)) && await P.evaluate(() => Drive.on()), [shown() - s0, await toast(P)]);
  PS.on = 'account'; await P.click('#drv-sync'); await P.waitForTimeout(400); ok('the account is gone from the phone: it says what to do', /not on this phone any more/.test(await toast(P)), await toast(P));
  PS.on = 'ok'; await P.click('#drv-sync'); await P.waitForTimeout(500); await settle(P); ok('allowed again: synced, with the same account', await P.evaluate(() => Drive.state()) === 'ok' && PS.asked.filter(a => a.interactive).pop().account === 'test@example.com' && states().length === 1, [await P.evaluate(() => Drive.state()), states().length]);

  // the phone and a computer
  await drivePage(B); await link(B); await sync(B, P, B);
  ok('a computer on the same account has the phone’s days and tasks', await B.evaluate(() => Object.keys(DB.entries()).length > 300 && DB.tasks().some(t => t.id === 'q2'))); ok('…and fetches the phone’s recording, the same', await B.evaluate(() => DriveMedia.fetchOne('r9')) && await sum(B, 'r9') === NATIVE_SUM, await sum(B, 'r9'));
  await drivePage(P); await P.click('#drv-off'); await P.waitForTimeout(400); ok('Disconnect on the phone: the pass is gone, the recording stays', await P.evaluate(() => !Drive.on() && !localStorage.getItem('dp.driveTok') && _recs.has('r9')));
  await link(P); ok('connecting again lets the person choose an account', PS.asked.filter(a => a.interactive).pop().account === '', PS.asked.filter(a => a.interactive).pop()); await sync(P); ok('…and nothing is doubled', inDrive('r9').length === 1);
  return [P, B];
}
/* Kishore, 2026-12-26: "if I connect the same Drive in my mobile too, all the data and videos will stay safe, nothing will get cleared, right?"
   A is a computer whose Daylog is in the Drive. P is the phone: a year of days, every list, its own habits, tabs and gym plan, photos, a video, the
   recorder's files, all saved before anything carried a change time. */
async function joinFlow() {
  const [A, P] = await Promise.all([dev('A', 1366, 768, false), dev('P', 390, 844, true, playServices)]); PS.on = 'ok';
  await A.evaluate(() => { saveHabitCfg([{ key: 'walk', emoji: '🚶', label: 'Walk' }, { key: 'reading', emoji: '📖', label: 'Read' }]); DB.saveTasks([{ id: 'at', text: 'from the computer', done: false, created: todayStr() }]); DB.saveNotes([{ id: 'an', text: 'computer note', color: '', created: todayStr() }]);
    const e = DB.entries(); e[todayStr()] = { mood: 9, journal: 'written on the computer', updatedAt: new Date().toISOString() }; DB.saveEntries(e); });
  const aPhoto = await make(A, { k: 'photo', seed: 31, cap: 'Computer photo' });
  await P.evaluate(() => {
    const L = localStorage, T = todayStr(), one = k => ({ id: 'ph-' + k, name: 'phone ' + k, text: 'phone ' + k, title: 'phone ' + k, date: T, d: T, day: T, start: T, a: 100, dir: 'out', ac: 'x', c: 'food', n: 'tea', time: '10:00', slot: 'lunch', created: T, blocks: [{ id: 'b', type: 'text', text: 'x' }], items: [{ id: 'i1', text: 'step' }] });
    LIST_SYNC.forEach(k => { const v = JSON.parse(L.getItem('dp.' + k) || '[]'); L.setItem('dp.' + k, JSON.stringify((Array.isArray(v) ? v : []).concat(one(k)))); });
    L.setItem('dp.habitcfg', JSON.stringify([{ key: 'workout', emoji: '🏋️', label: 'Gym' }, { key: 'chess', emoji: '♟️', label: 'Chess' }]));
    L.setItem('dp.gymgroups', JSON.stringify([{ id: 'neck', name: 'Neck', emoji: '🦒', color: '#fff' }]));
    L.setItem('dp.actcfg', JSON.stringify(actCfg().concat({ id: 'violin', emoji: '🎻', name: 'Violin', color: '#abc' })));
    ['listAt', 'listDel', 'cfgAt', 'touched'].forEach(k => L.removeItem('dp.' + k)); reloadCfg();
  });
  await P.reload(); await P.waitForTimeout(1200);
  const uri = 'file:///data/rec/r9.m4a'; await P.evaluate(async u => { const r = { id: 'r9', src: 'native', state: 'done', uri: u, ts: Date.now() - 9e5, day: todayStr(), mime: 'audio/mp4', dur: 60000, size: 6 * 1048576, title: 'Long talk' }; await recBoot(); await recTx('recs', s => s.put(r)); _recs.set('r9', r); }, uri);
  const id = { p1: await make(P, { k: 'photo', seed: 41, cap: 'Phone photo' }), p2: await make(P, { k: 'photo', seed: 42 }), v1: await make(P, { k: 'video', seed: 43, mb: 18, cap: 'Phone video' }), a1: await make(P, { k: 'voice', seed: 44, mb: 1 }) }, bytes = {}; for (const k in id) bytes[k] = await sum(P, id[k]);
  await drivePage(A); await link(A); await sync(A);

  const snap = p => p.evaluate(() => ({ days: DB.entries(), lists: Object.fromEntries(LIST_SYNC.map(k => [k, JSON.parse(localStorage.getItem('dp.' + k) || '[]').map(x => x.id)])), habits: habitCfg().map(h => h.label), acts: actCfg().map(a => a.name), gym: (JSON.parse(localStorage.getItem('dp.gymgroups') || '[]')).map(g => g.name), tl: DB.timelog().length, gymlog: Object.keys(DB.gym()).length }));
  const was = await snap(P); ok('the phone is full: a year of days, an item in every list', Object.keys(was.days).length > 300 && Object.values(was.lists).every(l => l.length), Object.keys(was.days).length);
  // first the person says no
  P.removeAllListeners('dialog'); P.once('dialog', d => { P.dlg = d.message(); d.dismiss(); }); await drivePage(P); await P.click('#drv-connect'); for (let i = 0; i < 250 && !P.dlg; i++) await P.waitForTimeout(100); await P.waitForTimeout(400);
  ok('it asks first, and says that nothing is deleted and that a copy is kept', /already holds a Daylog/.test(P.dlg || '') && /Nothing is deleted/.test(P.dlg) && /kept here for 30 days/.test(P.dlg), P.dlg);
  ok('Cancel: not connected, nothing changed, no copy offered', await P.evaluate(() => !Drive.on() && !document.getElementById('drv-copies') && !Drive._t.copies().length) && JSON.stringify(await snap(P)) === JSON.stringify(was));
  P.on('dialog', d => { P.dlg = d.message(); d.accept().catch(() => {}); });
  await drivePage(P); await link(P); await sync(P, A, P, A);
  const missing = (now, who) => { const m = []; for (const d in was.days) for (const f in was.days[d]) { const a = was.days[d][f], b = (now.days[d] || {})[f]; if (f === 'updatedAt' || a === '' || a == null) continue; if (d === Object.keys(was.days).sort().pop() && (f === 'mood' || f === 'journal')) continue; if (f === 'habits' ? Object.keys(a).some(h => !(h in (b || {}))) : JSON.stringify(a) !== JSON.stringify(b)) m.push(who + ' ' + d + '.' + f); }
    for (const k in was.lists) was.lists[k].forEach(i => { if (!now.lists[k].includes(i)) m.push(`${who} ${k}:${i}`); }); for (const k of ['habits', 'acts', 'gym']) was[k].forEach(i => { if (!now[k].includes(i)) m.push(`${who} ${k}:${i}`); }); if (now.tl < was.tl || now.gymlog < was.gymlog) m.push(who + ' time or gym'); return m; };
  const p1 = await snap(P), a1 = await snap(A), mp = missing(p1, 'P'), ma = missing(a1, 'A');
  ok('the phone still has everything it had: days, lists, habits, activities, gym', !mp.length, mp.slice(0, 12)); ok('…and the computer now has it too', !ma.length, ma.slice(0, 12));
  ok('what the computer had is on both', [p1, a1].every(s => s.lists.tasks.includes('at') && s.lists.notes.includes('an') && s.habits.includes('Walk') && s.habits.includes('Chess')), [p1.habits, a1.habits]);
  const today = await P.evaluate(() => DB.entries()[todayStr()].journal); ok('the same day written on both: the newer text, as with any two devices', today === await A.evaluate(() => DB.entries()[todayStr()].journal), today);
  for (const k in id) ok(`${k} on the phone is untouched, and in Drive`, await sum(P, id[k]) === bytes[k] && inDrive(id[k]).length === 1 && sha(inDrive(id[k])[0]) === bytes[k], [await sum(P, id[k]), bytes[k]]);
  ok('the recorder’s file is still on the phone’s own storage, and in Drive', await P.evaluate(() => { const r = _recs.get('r9'); return r.uri === 'file:///data/rec/r9.m4a' && !r.cloud; }) && inDrive('r9').length === 1 && sha(inDrive('r9')[0]) === NATIVE_SUM);
  ok('the computer’s photo came to the phone', await sum(P, aPhoto) === await sum(A, aPhoto) && await sum(P, aPhoto) !== 'none');
  await P.reload(); await P.waitForTimeout(1500); const p2 = await snap(P); ok('after opening the app again it is all still there', !missing(p2, 'P').length && await sum(P, id.v1) === bytes.v1, missing(p2, 'P').slice(0, 5));
  await P.evaluate(() => navigateTo('today')); await P.waitForTimeout(400); ok('both sides’ habits are on the Log', await P.evaluate(() => /Chess/.test(document.getElementById('s-today').innerText) && /Walk/.test(document.getElementById('s-today').innerText))); await shot(P, 'join-log');

  // the copy from before
  await drivePage(P); await P.evaluate(() => document.getElementById('drv-copies').scrollIntoView({ block: 'center', behavior: 'instant' })); await P.waitForTimeout(500); await shot(P, 'join-copy'); const n = await P.locator('#drv-copies [data-copy-save]').count(); ok('the page offers the copy from before connecting, one', n === 1, n);
  ok('nothing runs out of the screen', await P.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#drv-copies button')].every(b => b.getBoundingClientRect().right <= innerWidth)));
  const file = await P.evaluate(async () => { let out; const real = window.saveFile; window.saveFile = async (n, t) => { out = [n, t]; return 'saved'; }; document.querySelector('#drv-copies [data-copy-save]:last-child').click(); for (let i = 0; i < 40 && !out; i++) await new Promise(f => setTimeout(f, 50)); window.saveFile = real; return out; });
  const cp = file && JSON.parse(file[1]); ok('the copy is a backup file with exactly what the phone had', cp && Object.keys(cp.entries).length === Object.keys(was.days).length && cp.tasks.map(t => t.id).join() === was.lists.tasks.join() && !cp.tasks.some(t => t.id === 'at'), file && file[0]);

  // later on the two behave as ever: a habit deleted is deleted, on both
  await A.evaluate(() => saveHabitCfg(habitCfg().filter(h => h.key !== 'walk'))); await sync(A, P, A); ok('a habit deleted afterwards is gone on both and does not come back', !(await snap(A)).habits.includes('Walk') && !(await snap(P)).habits.includes('Walk') && (await snap(P)).habits.includes('Chess'), (await snap(P)).habits);
  await drivePage(P); await P.click('#drv-off'); await P.waitForTimeout(500); const p3 = await snap(P); ok('Disconnect: everything stays on the phone', JSON.stringify(p3.lists) === JSON.stringify((await snap(A)).lists) && await sum(P, id.v1) === bytes.v1 && await sum(P, id.p1) === bytes.p1);
  return [A, P];
}
/* App time per device: a phone (its plugin is pretended), a computer with Daylog's own program (pretended bridge), and a plain browser. */
async function appsFlow() {
  const [P, M, B] = await Promise.all([dev('P', 390, 844, true, async c => { await c.addInitScript(() => { window.Capacitor = undefined; }); }), dev('M', 1366, 768, false), dev('B', 1280, 800, false)]);
  const bridge = () => { const H = h => { const a = new Array(24).fill(0); Object.keys(h).forEach(k => { a[k] = h[k] * 60000; }); return a; }; window._counts = []; window._ms = window._ms || 3000000;
    window.DaylogDesktop = { kind: 'mac', setCounting: on => { window._counts.push(on); }, apps: async d => d < addDays(todayStr(), -2) ? null : { date: d, totalMs: window._ms + 600000, hours: H({ 0: 30, 1: 30 }), firstUseMin: 5, lastUseMin: 90, apps: [{ id: 'com.microsoft.VSCode', label: 'Visual Studio Code', ms: window._ms, opens: 6, hours: H({ 0: 30, 1: 20 }) }, { id: 'com.google.Chrome', label: 'Google Chrome', ms: 600000, opens: 9, hours: H({ 1: 10 }) }] } }; };
  await M.addInitScript(bridge); await M.reload(); await M.waitForTimeout(900);
  const cap = () => { localStorage.setItem('dp.usageApps', '1'); window.Devices.plugin = () => ({ screenTimeApps: async () => null }); }; await P.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { if (window.Devices) window.Devices.plugin = () => ({ screenTimeApps: async () => null }); }); }); await P.evaluate(cap);
  const page = async p => { await p.evaluate(() => { Devices.pick(null); stOpen(); }); await p.waitForTimeout(400); }, apps = () => live('apps'), sync = async (...l) => { for (const p of l) { await p.evaluate(() => Drive.run({ now: true })); await settle(p); } };

  await page(M); ok('the computer asks before it counts', await M.evaluate(() => /also while this window is closed/.test(document.getElementById('s-screen').innerText) && !_counts.length && !Object.keys(stStore()).length)); await shot(M, 'apps-M-ask');
  await M.click('[data-st-consent]'); await M.waitForFunction(() => Object.keys(stStore()).length === 3); ok('after the yes it counts, and shows its days', await M.evaluate(() => _counts.join() === 'true' && /Visual Studio Code/.test(document.getElementById('s-screen').innerText)));
  for (const p of [P, M, B]) { await drivePage(p); await link(p); }
  ok('connected, but no app time leaves a device without a yes', !apps().length && !(await M.evaluate(() => localStorage.getItem('dp.appsShare'))));
  for (const p of [P, M]) { await page(p); await shot(p, 'apps-offer-' + (p === P ? 'P' : 'M')); await p.click('[data-dv-share="1"]'); }
  await sync(P, M, P, B); ok('each device has its own small file, in the Daylog folder', apps().length === 2 && apps().every(f => f.parents[0] === live('root')[0].id), apps().map(f => f.name));
  ok('app time is not in the sync files', states().every(s => !JSON.stringify(s.body).includes('VSCode')) );
  const sum = p => p.evaluate(() => { Devices.pick('all'); const v = Devices.view(), y = addDays(todayStr(), -1), own = d => d.d[y] ? d.d[y].t : 0; return { sel: v.sel, y: v.store[y] && v.store[y].t, n: Object.keys(Devices._t.all()).length }; });
  const [sp, sm, sb] = [await sum(P), await sum(M), await sum(B)]; ok('phone, computer and browser show the same total for yesterday', sp.y > 3600 && sp.y === sm.y && sm.y === sb.y, [sp, sm, sb]); ok('a device keeps only the others here', sp.n === 1 && sm.n === 1 && sb.n === 2);
  await B.evaluate(() => { Devices.pick('all'); stOpen(addDays(todayStr(), -1)); }); await B.waitForTimeout(400); ok('a browser that counts nothing itself shows all of them, and each one', await B.evaluate(() => document.querySelectorAll('.dv-row').length === 2 && document.querySelectorAll('.dv-chip').length === 3 && !/A browser cannot see/.test(document.getElementById('s-screen').innerText)));
  await shot(B, 'apps-B-all'); await P.evaluate(() => { Devices.pick('all'); stOpen(addDays(todayStr(), -1)); }); await P.waitForTimeout(400); await shot(P, 'apps-P-all'); ok('nothing runs out of the phone’s screen', await P.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await B.click('.dv-chip:last-child'); await B.waitForTimeout(200); ok('one tap: one device', await B.evaluate(() => !document.querySelector('.dv-row') && document.querySelector('.dv-chip.on:last-child')));

  const v0 = apps().map(f => f.properties.t).join(), st0 = states().map(s => s.props.t).join(); await M.evaluate(() => { _ms = 4000000; _stTodayAt = 0; return stRefresh({ force: true }); }); await sync(M);
  ok('new minutes do not send a file every time', apps().map(f => f.properties.t).join() === v0); await M.evaluate(() => { const s = JSON.parse(localStorage.getItem('dp.drive')); s.apps.t -= 11 * 60000; localStorage.setItem('dp.drive', JSON.stringify(s)); }); await sync(M, B);
  ok('ten minutes later they go, and the big sync file stays as it was', apps().map(f => f.properties.t).join() !== v0 && states().map(s => s.props.t).join() === st0); ok('the browser has the new minutes', await B.evaluate(() => Object.values(Devices._t.all()).some(d => d.k === 'mac' && d.d[todayStr()].t === 4600)));
  await M.evaluate(() => stSetCat('mac.com.microsoft.VSCode', 'games')); await M.evaluate(() => { const s = JSON.parse(localStorage.getItem('dp.drive')); s.apps.t = 0; localStorage.setItem('dp.drive', JSON.stringify(s)); }); await sync(M, P); ok('a category changed on one device is changed on the others', await P.evaluate(() => stOver()['mac.com.microsoft.VSCode'] === 'games'));
  await page(M); await M.evaluate(() => { Devices.pick(''); renderScreen(); }); await M.click('.st-foot [data-dv-share="0"]'); await sync(M, P, B); ok('stop sharing: its file goes, and the others forget it', apps().length === 1 && await P.evaluate(() => !Devices.some()) && await B.evaluate(() => Object.keys(Devices._t.all()).length === 1)); ok('…and the computer still has its own days', await M.evaluate(() => Object.keys(stStore()).length === 3));
  await B.evaluate(() => Drive.disconnect()); ok('Disconnect: the other devices’ app time is gone from this browser', await B.evaluate(() => localStorage.getItem('dp.devapps') === null));
  return [P, M, B];
}
/* The pass runs out in a browser, and in Google's window the person picks another of their Google accounts (a work one, say).
   That account's Drive must not get this diary, and its Daylog must not come into this one without the question a join asks. */
async function accountFlow() {
  const [A] = await Promise.all([dev('A', 1366, 768, true)]); await drivePage(A); await link(A); await A.evaluate(() => Drive.run({ now: true }));
  ok('connected to the first account', states().length === 1 && await A.evaluate(() => JSON.parse(localStorage.getItem('dp.drive')).email) === 'test@example.com');
  const first = G.files; G.files = new Map(); G.email = 'work@example.com'; G.valid.clear();
  await A.evaluate(() => { const t = DB.tasks(); t.push({ id: 'w1', text: 'private', done: false, created: todayStr(), color: '' }); DB.saveTasks(t); return Drive.run(); });
  await drivePage(A); await A.evaluate(() => { window._kept = 0; const f = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'dp.driveTok') window._kept++; return f.call(this, k, v); }; });
  await A.click('#drv-sync'); await A.waitForTimeout(1500); await settle(A);
  ok('the pass of another account is never stored, not even for a moment (a waiting sync would use it)', await A.evaluate(() => window._kept) === 0, await A.evaluate(() => window._kept));
  ok('another account chosen: nothing of this diary goes into its Drive', G.files.size === 0, [...G.files.values()].map(f => f.name));
  ok('…it says so, and stays with the first account', /another Google account/.test(await text(A, '#toast')) && await A.evaluate(() => Drive.on() && JSON.parse(localStorage.getItem('dp.drive')).email === 'test@example.com' && Drive.state() === 'tap'), [await text(A, '#toast'), await A.evaluate(() => Drive.state())]);
  G.files = first; G.email = 'test@example.com'; await A.click('#drv-sync'); await A.waitForTimeout(800); await settle(A);
  ok('the first account again: synced, the new task went up', await A.evaluate(() => Drive.state()) === 'ok' && states()[0].body.state.tasks.some(t => t.id === 'w1'), await A.evaluate(() => Drive.state()));
  // the Windows and Mac programs renew a pass silently: one of another account must not be used either, and the program forgets it
  G.files = new Map(); G.email = 'work@example.com'; G.valid.clear(); G.valid.add('desk1');
  await A.evaluate(() => { localStorage.removeItem('dp.driveTok'); window._kept = 0; window._forgot = 0; window.DaylogDesktop = { kind: 'mac', signIn: true, token: async () => ({ token: 'desk1', expiresIn: 3600 }), clear: async () => {}, forget: async () => { window._forgot++; }, apps: async () => null }; });
  const why = await A.evaluate(() => Drive.run());
  ok('a silent renewal for another account: nothing is synced, the program forgets that account', why === 'other' && G.files.size === 0 && await A.evaluate(() => window._kept === 0 && window._forgot >= 1), [why, G.files.size, await A.evaluate(() => [window._kept, window._forgot])]);
  G.files = first; G.email = 'test@example.com'; const back = await A.evaluate(() => Drive.run()); ok('…and with the right account it syncs again', back === 'sent' || back === 'same', back);
  return [A];
}
const dbs = p => p.evaluate(async () => indexedDB.databases ? (await indexedDB.databases()).map(d => d.name) : []);

let ps = [];
try { ps = await ({ state: stateFlow, phone: phoneFlow, join: joinFlow, apps: appsFlow, account: accountFlow }[part] || filesFlow)(); } catch (e) { ok('the run finished', false, String(e && e.stack || e)); }
ok('Google refused no request', !G.bad.length, G.bad); ok('no page errors', !ps.some(p => p.errs.length), ps.map(p => p.errs));
console.log(R.filter(Boolean).length + ' of ' + R.length + ' passed'); if (b) await b.close(); for (const [c, dir] of open) { await c.close(); rmSync(dir, { recursive: true, force: true }); } srv.close(); gs.close(); process.exit(R.every(Boolean) ? 0 : 1);
