/* A stored photo or recording that is saved again (a caption, a name, a smaller copy, a change from another device) must still be
   readable, also after the app was opened again. WebKit lost it until 27 Dec 2026: see ownBlobs in app.js. Only a real browser shows this.
     node tests/photo-keep.mjs [webkit|chromium|firefox] [rounds] */
import http from 'http'; import { readFileSync, mkdtempSync, rmSync } from 'fs'; import path from 'path'; import os from 'os'; import { fileURLToPath } from 'url';
const eng = process.argv[2] || 'webkit', N = +process.argv[3] || 3, only = process.argv[4] || '', engine = (await import(process.env.PLAYWRIGHT || 'playwright'))[eng];
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/json' };
const srv = http.createServer((q, r) => { try { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])), b = readFileSync(f); r.setHeader('content-type', TY[path.extname(f)] || 'application/octet-stream'); r.end(b); } catch (e) { r.statusCode = 404; r.end(); } });
await new Promise(f => srv.listen(0, '127.0.0.1', f));

const LIB = () => {
  window.sleep = ms => new Promise(f => setTimeout(f, ms));
  const rd = async b => { if (!b) return 'none'; try { const a = new Uint8Array(await b.arrayBuffer()); let h = 7; for (let i = 0; i < a.length; i++) h = (h * 31 + a[i]) >>> 0; return a.length + ':' + h; } catch (e) { return e.name; } };
  const pic = seed => new Promise(f => { const c = document.createElement('canvas'); c.width = 900; c.height = 700; const x = c.getContext('2d'); for (let i = 0; i < 400; i++) { x.fillStyle = `hsl(${(i * 37 + seed * 91) % 360} 80% 50%)`; x.fillRect((i * 53 + seed) % 900, (i * 71) % 700, 60, 60); } c.toBlob(f, 'image/png'); });
  window.photo = async n => { const r = await mediaPhotoRecord(new File([await pic(n)], 'a.png', { type: 'image/png' }), 'log', todayStr()); await mediaAdd(r); refreshMediaSlots(); return r.id; };
  window.sound = async () => { const id = mediaId(), blob = new Blob([new Uint8Array(300000).map((_, i) => i * 7)], { type: 'audio/webm' }); await recPut({ id, src: 'web', state: 'done', day: todayStr(), ts: Date.now(), mime: blob.type, blob, size: blob.size, dur: 5000 }); return id; };
  window.look = async id => {   // on the screens, and in storage
    const r = (await mediaReadAll()).concat(await recGetAll('recs')).find(x => x.id === id), m = _media.get(id) || _recs.get(id); if (!r || !m) return 'not there';
    return { mem: await rd(m.blob), disk: await rd(r.blob), thumb: await rd(m.thumb) + ' ' + await rd(r.thumb), words: r.caption || r.title || '', enc: r.enc };
  };
  // as a scan does it: read what is here, then write onto exactly those words
  window.meta = async (id, m, between) => { const T = DriveMedia._t, x = (await T.local.list()).find(r => r.id === id); if (between) await between(); return T.local.meta(id, m, T.sig(x.m)); };
};
const say = [], CASES = {
  caption: { add: () => photo(1), act: async id => { await mediaSaveCaption(id, 'Lake'); await sleep(600); }, words: 'Lake' },
  'caption, twice': { add: () => photo(1), act: async id => { await mediaSaveCaption(id, 'La'); await sleep(600); await mediaSaveCaption(id, 'Lake'); await sleep(600); }, words: 'Lake' },
  'caption from another device': { add: () => photo(1), act: async id => { const r = _media.get(id); await meta(id, { k: 'photo', d: r.day, c: r.ctx, cp: 'Lake' }); }, words: 'Lake' },
  'caption typed here while another device’s came in': { add: () => photo(1), act: async id => { const r = _media.get(id); if (await meta(id, { k: 'photo', d: r.day, c: r.ctx, cp: 'theirs' }, async () => { await mediaSaveCaption(id, 'Lake'); await sleep(600); })) throw new Error('it was written over'); }, words: 'Lake' },
  'photo looked at for a smaller copy': { add: () => photo(1), act: async id => { _media.get(id).caption = 'Lake'; const r = Object.assign({}, _media.get(id), { enc: 77 }); if (window.mediaResave) await mediaResave(r); else await mediaWrite(s => s.put(r)); _media.set(id, r); }, words: 'Lake' },
  'recording renamed': { add: () => sound(), act: async id => { await recRename(id, 'Walk'); await sleep(200); }, words: 'Walk' },
  'recording renamed twice at once': { add: () => sound(), act: async id => { recRename(id, 'Wa'); recRename(id, 'Walk'); await sleep(900); }, words: 'Walk' },
  'recording named on another device': { add: () => sound(), act: async id => { const r = _recs.get(id); await meta(id, { k: 'rec', d: r.day, ti: 'Walk' }); }, words: 'Walk' },
  'recording renamed here while another device’s name came in': { add: () => sound(), act: async id => { const r = _recs.get(id); if (await meta(id, { k: 'rec', d: r.day, ti: 'theirs' }, async () => { await recRename(id, 'Walk'); await sleep(200); })) throw new Error('it was written over'); }, words: 'Walk' },
  'others added and deleted': { add: async () => { const a = await photo(1); window.b = await photo(2); await photo(3); return a; }, act: async id => { const o = [..._media.keys()].filter(x => x !== id); await mediaDelete(o[0]); await photo(4); await mediaSaveCaption(o[1], 'x'); await sleep(600); }, words: '' },
};
for (const [name, c] of Object.entries(CASES)) {
  if (only && !name.startsWith(only)) continue;
  let bad = 0, why = '';
  for (let n = 0; n < N; n++) {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'daylog-')), x = await engine.launchPersistentContext(dir, { serviceWorkers: 'block' }), p = await x.newPage();
    const open = async () => { await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await p.waitForFunction(() => typeof _mediaReady !== 'undefined' && _mediaReady && window.DriveMedia); await p.waitForTimeout(400); await p.evaluate(LIB); };
    try {
      await open(); const id = await p.evaluate(c.add), was = await p.evaluate(i => look(i), id);
      for (let i = 0; i < 3; i++) await open();   // the fault needs an app that was opened a few times
      await p.evaluate(c.act, id); const now = await p.evaluate(i => look(i), id); await open(); const then = await p.evaluate(i => look(i), id);
      const good = s => s.mem === was.mem && s.disk === was.disk && s.thumb === was.thumb && s.words === c.words;
      if (!good(now) || !good(then)) { bad++; why = why || JSON.stringify({ was, now, then }); }
    } catch (e) { bad++; why = why || String(e.message).split('\n')[0]; }
    await x.close(); try { rmSync(dir, { recursive: true, force: true }); } catch (e) {}
  }
  say.push(!bad); console.log(`${bad ? 'FAIL' : 'ok  '} ${eng}: ${name}${bad ? ` → ${bad} of ${N} damaged ${why}` : ''}`);
}
srv.close(); console.log(`${say.filter(Boolean).length} of ${say.length} passed`); process.exit(say.every(Boolean) ? 0 : 1);
