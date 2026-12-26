// Google Drive sync in real browsers: two or three devices on one pretend Google Drive, through the real screens.
//   node tests/drive-flow.mjs [chromium|firefox|webkit] [state|files]      needs: npm i --no-save playwright
//   state = days, tasks, the Sheet · files = photos, videos, voice notes, recordings · neither = both, side by side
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
  process.exit((await Promise.all([run('state'), run('files')])).some(Boolean) ? 1 : 0);
}
const pw = await import(process.env.PLAYWRIGHT || 'playwright'), engine = (pw.default || pw)[eng];
const SEED = readFileSync(path.join(ROOT, 'tools/seed-store-data.js'), 'utf8');
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2', webmanifest: 'application/manifest+json', json: 'application/json' };
const srv = http.createServer(async (q, r) => {
  try { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(ROOT)) throw 0; let b = await readFile(f); if (f.endsWith('/drive.js')) b = swap(b.toString()); r.writeHead(200, { 'Content-Type': TYPES[f.split('.').pop()] || 'application/octet-stream' }); r.end(b); }
  catch { r.writeHead(404); r.end(); }
});
await new Promise(res => srv.listen(0, '127.0.0.1', res)); const gs = await listen();
// WebKit's usual test context is a private window, and those cannot store files (blobs) in IndexedDB: there each device gets a real profile
const own = eng === 'webkit', b = own ? null : await engine.launch(), R = [], open = [];
const ok = (n, v, x) => { R.push(!!v); console.log((v ? 'ok   ' : 'FAIL ') + n + (v || x === undefined ? '' : ' → ' + JSON.stringify(x).slice(0, 500))); };
const shot = async (p, n) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${n}.png`) }); };
async function dev(name, w, h, seed) {
  const o = { viewport: { width: w, height: h }, serviceWorkers: 'block' }, dir = own ? mkdtempSync(path.join(tmpdir(), 'daylog-')) : '';
  const c = own ? await engine.launchPersistentContext(dir, o) : await b.newContext(o); if (own) open.push([c, dir]); await google(c); const p = await c.newPage(); p.errs = []; p.nm = name; p.setDefaultTimeout(8000);
  p.on('pageerror', e => p.errs.push(e.message)); p.on('dialog', d => { p.dlg = d.message(); d.accept(); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await p.waitForFunction(() => typeof WHATS_NEW !== 'undefined' && window.DriveMedia); await p.waitForTimeout(500); if (seed) await p.evaluate(SEED);
  await p.evaluate(() => { const L = localStorage; L.setItem('dp.onboarded', '1'); L.setItem('dp.toured', '1'); L.setItem('dp.whatsnew', WHATS_NEW.v); L.setItem('dp.disc', JSON.stringify({ last: todayStr(), shown: {}, off: true })); L.setItem('dp.celeb', JSON.stringify({ d: todayStr(), n: 9 })); L.setItem('dp.driveClient', 'test-client'); L.setItem('dp.labsDrive', '1'); });
  await p.reload(); await p.waitForTimeout(1200); return p;
}
const toDrive = async p => { await p.evaluate(() => { settingsPage = null; navigateTo('settings'); }); await p.waitForTimeout(200); };
const drivePage = async p => { await p.evaluate(() => { navigateTo('settings'); settingsPage = 'drive'; renderSettings(); }); await p.waitForTimeout(250); };
const settle = p => p.waitForFunction(() => Drive.state() !== 'busy', null, { timeout: 15000 });

async function stateFlow() {
  const [A, B] = await Promise.all([dev('A', 1366, 768, true), dev('B', 390, 844, false)]); for (const p of [A, B]) await p.evaluate(() => { localStorage.removeItem('dp.labsDrive'); });
  ok('nothing about Drive until the Labs switch', await A.evaluate(()=>{ settingsPage=null; navigateTo('settings'); return !document.querySelector('[data-set-page=drive]')&&!!document.getElementById('set-labs-drive'); }));
  ok('no request to Google before connecting', G.calls.length===0, G.calls);
  for(const p of [A,B]){ await toDrive(p); await p.click('#set-labs-drive'); await p.click('[data-set-page=drive]'); await p.waitForTimeout(400); }
  await shot(A, 'off-A');
  G.signin='closed'; await A.click('#drv-connect'); await A.waitForTimeout(500); ok('window closed: nothing connected', await A.evaluate(()=>!Drive.on()&&/closed/.test(document.getElementById('toast').textContent)));
  G.signin='denied'; await A.click('#drv-connect'); await A.waitForTimeout(500); ok('permission refused: nothing connected', await A.evaluate(()=>!Drive.on())&&G.files.size===0); G.signin='ok';
  await A.evaluate(()=>{ DB.saveTasks([{id:'t1',text:'=buy "milk"',done:false,created:todayStr(),color:''}]); DB.saveNotes([{id:'n1',text:'- note one',color:'',created:todayStr()}]); mnAddTx({d:todayStr(),a:12550,dir:'out',ac:'x',c:'food',n:'tea'}); });
  await A.click('#drv-connect'); await A.waitForTimeout(600); await settle(A); await A.waitForTimeout(500);
  const sf=()=>live('sheet')[0], grid=n=>{ const s=G.sheets.get(sf().id).find(x=>x.title===n); return s&&s.cells; };
  ok('one folder, one Sheet, one file for this device', live('root').length===1&&live('sheet').length===1&&states().length===1, [...G.files.values()].map(f=>f.name));
  ok('they are inside the Daylog folder', [...live('sheet'),...live('state')].every(f=>f.parents[0]===live('root')[0].id));
  const tabs=G.sheets.get(sf().id).map(x=>x.title); ok('the Sheet has its tabs, not the empty one', tabs.includes('Days')&&tabs.includes('Tasks')&&tabs.includes('Read me')&&!tabs.includes('Sheet1'), tabs);
  const days=grid('Days'); ok('Days: a row per day, habits by name', days.length===await A.evaluate(()=>Object.keys(DB.entries()).length)+1&&days[0].includes('Workout')&&typeof days[5][1]==='number', [days.length,days[0]]);
  ok('a task starting with = is text', grid('Tasks')[1][0]==='=buy "milk"', grid('Tasks')); ok('money is a number in rupees', grid('Money')[1][2]===125.5, grid('Money'));
  ok('the state holds no health, trips or lock', !/"(health|trips|lock|driveTok|apps)"\s*:/.test(JSON.stringify(Object.keys(states()[0].body.state)))&&!JSON.stringify(states()[0].body).includes('tok1'), Object.keys(states()[0].body.state));
  ok('the Sheet and folder buttons are there after the first sync', await A.locator('#drv-card a.btn').count()===2); await shot(A, 'on-A');
  // device B connects: it gets everything
  await B.click('#drv-connect'); await B.waitForTimeout(700); await settle(B); await B.waitForTimeout(400);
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
  await drivePage(A); await A.click('#drv-connect'); await A.waitForTimeout(500); await settle(A); await sync(A);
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

  await drivePage(B); await B.click('#drv-connect'); await B.waitForTimeout(500); await settle(B); await sync(B);
  for (const k of ['p1', 'p2', 'a1']) ok(`B: ${k} came by itself, the same`, await sum(B, id[k]) === sha(inDrive(id[k])[0]), await sum(B, id[k]));
  ok('B: the video and the recording wait for a tap', await sum(B, id.v1) === 'cloud' && await sum(B, id.r1) === 'cloud', [await sum(B, id.v1), await sum(B, id.r1)]);
  ok('B: the stand-ins are not stored', await B.evaluate(async () => !(await mediaReadAll()).concat(await recGetAll('recs')).some(r => r.cloud)));
  ok('B: storage counts only what is here', await B.evaluate(() => mediaTotals().videos === undefined || mediaTotals().videos === 0), await B.evaluate(() => mediaTotals()));
  await drivePage(B); ok('B: the Drive page says what is only in Drive', /only in your Drive/.test(await text(B, '#drv-mline')), await text(B, '#drv-mline')); await shot(B, 'files-B');
  await B.evaluate(() => navigateTo('today')); await B.waitForTimeout(3000);
  const drawn = await B.evaluate(() => new Promise(f => { let n = 0; const o = new MutationObserver(l => { n += l.length; }); o.observe(document.getElementById('s-today'), { childList: true, subtree: true }); setTimeout(() => { o.disconnect(); f(n); }, 5000); })); ok('B: with nothing new, the Log is not drawn again', drawn === 0, drawn);
  const tile = B.locator(`#s-today [data-mview="${id.v1}"]`).first(); ok('B: the video has a tile on the Log', await tile.count() === 1);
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

  // no space
  G.quota = { limit: '16106127360', usage: String(16106127360 - 200 * 1048576) }; await A.reload(); await A.waitForTimeout(1500); id.v6 = await make(A, { k: 'video', seed: 15, mb: 6 }); id.p3 = await make(A, { k: 'photo', seed: 16 }); await sync(A);
  ok('Google almost full: the video waits, the photo goes', !inDrive(id.v6).length && inDrive(id.p3).length === 1, [inDrive(id.v6).length, inDrive(id.p3).length]); await drivePage(A); ok('…and the page says so', /almost full/.test(await text(A, '#drv-mline')), await text(A, '#drv-mline')); await shot(A, 'full-A');
  G.quota = { limit: '16106127360', usage: '1000' }; await sync(A); ok('space again: the video goes', inDrive(id.v6).length === 1);
  await drivePage(A); await A.click('#drv-big'); id.v7 = await make(A, { k: 'video', seed: 17, mb: 5 }); await sync(A); ok('switched off: videos are not sent', !inDrive(id.v7).length && /switched off/.test(await text(A, '#drv-mline')), await text(A, '#drv-mline')); await A.click('#drv-big'); await sync(A); ok('switched on: it goes', inDrive(id.v7).length === 1);

  // leaving
  await sync(B); const had = await B.evaluate(() => [..._media.values()].filter(r => !r.cloud).length), files = live('media').length; ok('B has stand-ins before it leaves', await B.evaluate(() => [..._media.values()].some(r => r.cloud)));
  await drivePage(B); await B.click('#drv-off'); await B.waitForTimeout(600); ok('Disconnect: the stand-ins go, the photos here stay, Drive keeps all', await B.evaluate(() => ![..._media.values()].some(r => r.cloud) && [..._media.values()].length) === had && live('media').length === files && !(await dbs(B)).includes('daylog-drive'), [had, await dbs(B)]);
  const p1 = await sum(B, id.p1); await B.evaluate(i => mediaDelete(i), id.p1); await B.waitForTimeout(300); await sync(A); ok('a photo deleted on a disconnected phone stays in Drive and on A', p1 !== 'none' && await sum(A, id.p1) !== 'none' && inDrive(id.p1).length === 1);
  await drivePage(B); await B.click('#drv-connect'); await B.waitForTimeout(500); await settle(B); await sync(B); ok('connected again: the photo comes back, nothing is doubled', await sum(B, id.p1) === sha(inDrive(id.p1)[0]) && live('media').length === files, [await sum(B, id.p1), live('media').length, files]);
  return [A, B];
}
const dbs = p => p.evaluate(async () => indexedDB.databases ? (await indexedDB.databases()).map(d => d.name) : []);

let ps = [];
try { ps = await (part === 'state' ? stateFlow : filesFlow)(); } catch (e) { ok('the run finished', false, String(e && e.stack || e)); }
ok('Google refused no request', !G.bad.length, G.bad); ok('no page errors', !ps.some(p => p.errs.length), ps.map(p => p.errs));
console.log(R.filter(Boolean).length + ' of ' + R.length + ' passed'); if (b) await b.close(); for (const [c, dir] of open) { await c.close(); rmSync(dir, { recursive: true, force: true }); } srv.close(); gs.close(); process.exit(R.every(Boolean) ? 0 : 1);
