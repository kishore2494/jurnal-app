/* Daylog — photos, videos, voice notes and recordings in the person's own Google Drive (part of drive.js).

   The files:  Daylog/Photos, Videos, Voice notes, Recordings. Each item is uploaded once, by its own id.
   The index:  what every item is (day, caption, title …) and which Drive file holds it. It travels inside this device's
               sync file, next to the state, and is merged item by item: the newer change wins.
   The rows:   IndexedDB `daylog-drive`, one row per item: the index entry plus what only this device needs to know.

   Rules this file must never break (tests/media-fuzz.mjs checks them):
     · Nothing is deleted because it is missing. Only a delete the person made (removed()) makes a delete record; a
       photo that vanished any other way is fetched again.
     · A row says "it is in Drive" only after Google said so.
     · The Drive file id is fixed and saved BEFORE the upload starts, so a lost reply cannot make a second copy.
     · A file that is gone from Drive is uploaded again by any device that still has it.
     · A merge counts as read (drive.js `seen`) only when its rows are stored.

   Left out on purpose: a sealed letter's photos (letters are not synced, and a plain file would open the letter early)
   and the Focus photo (it belongs to one device).

   core() has no browser in it: it gets its storage, its clock and its Drive handed in, so the fuzzer can run many devices,
   crash them half way and lose replies. Everything below it is the real storage and the real Google. */
(function () {
  'use strict';
  const DEAD_MAX = 5000, HOUR = 3600000, DAY = 24 * HOUR;
  const bad = (why, more) => Object.assign(new Error('drive media: ' + why + (more ? ' ' + more : '')), { why });

  /* m, what an item is: k photo|video|voice|rec, d day, ts, mi mime, sz bytes, w, h, du ms, en encoder, th tiny still (video) …
     and what the person can change: c where it belongs, cp caption, ti title, tr transcript, tb + td its paragraph in a journal,
     og what was said, when the text is written in another form: 'latin:…' or 'en:…' (write-in.js) */
  const EDIT = ['d', 'c', 'cp', 'ti', 'tr', 'tb', 'td', 'og'];
  const sig = m => m ? JSON.stringify(EDIT.slice(0, m.og ? 8 : 7).map(k => m[k] || '')) : '';   // without og as it always was: an item from before v340 is not taken for a changed one
  const edited = (m, from) => { const o = Object.assign({}, m); EDIT.forEach(k => { if (from[k]) o[k] = from[k]; else delete o[k]; }); return o; };
  /* Two different versions with the same stamp (the same millisecond, or both "oldest", see scan): every device must pick the same one, and a delete wins.
     The words first, then everything else by name: the order of the fields differs between the device that made the item and one that read it. */
  const key = r => r.x ? '~' : sig(r.m) + JSON.stringify(Object.keys(r.m).sort().map(k => [k, r.m[k]]));
  const small = m => m.k === 'photo' || m.k === 'voice';
  const inDrive = r => !!(r && !r.x && r.f && r.w !== r.f);   // w: the file (by its id, not by a time) that somebody looked for and did not find

  function kill(r, at) {
    const bin = (r.bin || []).concat(r.f || [], r.p || []);
    return Object.assign({ id: r.id, at, x: 1, f: '', fa: at, w: '' }, bin.length ? { bin: [...new Set(bin)] } : {}, r.dl ? { dl: r.dl } : {});
  }
  /* One incoming entry into my row. Any order, any number of times, gives the same result on every device. */
  function join(a, b) {
    let r = a ? Object.assign({}, a) : { id: b.id, at: 0, f: '', fa: 0, w: '' };
    if (b.at > r.at || (b.at === r.at && key(b) > key(r))) {
      if (b.x) r = kill(r, b.at);
      else { if (r.x) r = Object.assign({ id: r.id, f: '', fa: r.fa, w: '' }, r.bin ? { bin: r.bin } : {}); r.at = b.at; r.m = b.m; }
    }
    if (!r.x && !b.x) {
      if (b.fa > r.fa || (b.fa === r.fa && b.f && (!r.f || b.f < r.f))) { r.f = b.f; r.fa = b.fa; r.w = b.w; }
      else if (b.fa === r.fa && b.f === r.f && b.w === b.f) r.w = b.w;
    }
    return r;
  }
  /* What a file in Drive says is not trusted blindly: these ids and types end up in the page. */
  function clean(e) {
    if (!e || typeof e !== 'object' || !/^[\w-]{1,40}$/.test(e.id) || !(+e.at > 0)) return null;
    if (e.x) return { id: e.id, at: +e.at, x: 1, f: '', fa: +e.at, w: '' };
    const m = e.m; if (!m || typeof m !== 'object' || !['photo', 'video', 'voice', 'rec'].includes(m.k) || !/^\d{4}-\d\d-\d\d$/.test(m.d)) return null;
    if (m.k === 'rec' ? m.c : !/^(log|(note|doc):[\w-]{1,40})$/.test(m.c)) return null;
    if (!/^(image|video|audio)\/[\w.+-]+(;[\w=.,+ -]*)?$/.test(m.mi) || !/^[\w-]{1,120}$/.test(e.f)) return null;
    const o = { k: m.k, d: m.d, mi: m.mi };
    ['c', 'cp', 'ti', 'tr', 'tb', 'td', 'og'].forEach(k => { if (m[k] && typeof m[k] === 'string') o[k] = m[k].slice(0, 200000); });
    ['ts', 'sz', 'w', 'h', 'du', 'en'].forEach(k => { if (+m[k] > 0) o[k] = +m[k]; });
    if (typeof m.th === 'string' && /^data:image\/(webp|jpeg|png);base64,[\w+/=]+$/.test(m.th) && m.th.length < 9000) o.th = m.th;
    return { id: e.id, at: +e.at, m: o, f: e.f, fa: +e.fa || 0, w: e.w === e.f ? e.f : '' };
  }

  /* env: now(), stopped(), joining() has this connection not read the others yet?, big() may big files go now?, room(bytes) is there space in Drive?
     rows   { all(), update([[id, fn]]) }  fn gets the stored row or null and returns the new row, or null to drop it
     local  { list() → [{ id, m, busy }], blob(id), tiny(id), put(id, m, blob), meta(id, m, from) → false when its words are no longer `from`, remove([ids]) }
     drive  { newId(), put({…}) → id, head(id), get(id, m, step), bin(id), list() → [{ id, mid, made, m }] }
     tell() something here changed (screens, and the index to publish) */
  function core(env) {
    const rows = new Map(), fails = new Map(), want = new Set(), pct = new Map();
    let here = new Map(), rev = 0, news = 0, upStop = '', downStop = '', doing = null, chain = Promise.resolve();
    /* Reading what is here and changing it must not overlap: a scan that started before a delete would bring the item back. */
    const solo = f => { const p = chain.then(f); chain = p.catch(() => {}); return p; };
    const pub = r => !r ? '' : r.x ? 'x' + r.at : r.f ? [r.at, r.f, r.fa, r.w || ''].join() : '';   // the part other devices care about

    async function load() { const all = await env.rows.all(); rows.clear(); all.forEach(r => rows.set(r.id, r)); rev++; }
    async function set(list) {
      if (!list.length) return [];
      const out = await env.rows.update(list);
      list.forEach(([id], i) => { if (pub(out[i]) !== pub(rows.get(id))) news++; if (out[i]) rows.set(id, out[i]); else rows.delete(id); });
      rev++; return out;
    }
    const one = async (id, fn) => (await set([[id, fn]]))[0];
    const at = r => Math.max(env.now(), (r && r.at || 0) + 1);

    /* The part that travels. Only what is in Drive, and the delete records. */
    let idx = null, idxRev = -1;
    function index() {
      if (idxRev === rev) return idx;
      const dead = [], live = [];
      rows.forEach(r => { if (r.x) dead.push({ id: r.id, at: r.at, x: 1 }); else if (r.f) live.push({ id: r.id, at: r.at, m: r.m, f: r.f, fa: r.fa, w: r.w || '' }); });
      dead.sort((a, b) => b.at - a.at || (a.id < b.id ? -1 : 1)).splice(DEAD_MAX);
      idxRev = rev; return idx = live.concat(dead).sort((a, b) => a.id < b.id ? -1 : 1);
    }
    async function keep(list) {
      const by = new Map((Array.isArray(list) ? list : []).map(clean).filter(Boolean).map(b => [b.id, b]));   // each id once: two changes to one row in one transaction would lose the first
      const some = [...by.values()].filter(b => { const a = rows.get(b.id); return JSON.stringify(join(a, b)) !== JSON.stringify(a); });
      if (some.length) { await set(some.map(b => [b.id, a => join(a, b)])); env.tell(); }
      return some.length;
    }

    /* Compare what is on this device with the rows: find what the person added or changed, then bring in what others changed.
       `l` in a row is the text of the item as this device last agreed on it, `n` the text that is being written onto it now. */
    const scan = () => solo(async () => {
      const list = await env.local.list(); here = new Map(list.map(x => [x.id, x]));
      const ups = [];
      list.forEach(({ id, m }) => {
        const s = sig(m), r = rows.get(id), dead = !!(r && r.x);
        if (r && (r.x ? !r.gone || r.dl : r.l === s || (r.l == null && s !== sig(r.m)))) return;
        ups.push([id, q => {
          /* Before this device has read the others (just connected, or connected again) nobody knows how old its item is: it gets the oldest
             stamp a real item can have (2; 1 is audit()'s guess from a file, which must lose to this), so a delete or a newer caption from elsewhere wins. "Now" brought deleted photos back everywhere. */
          if (!q) return { id, at: env.joining && env.joining() ? 2 : env.now(), m, f: '', fa: 0, w: '', l: s };
          if (q.x) return dead && q.gone && !q.dl ? Object.assign({ id, at: at(q), m, f: '', fa: Math.max(env.now(), q.fa + 1), w: '', l: s }, q.bin ? { bin: q.bin } : {}) : q;   // put back on purpose, from a backup file
          if (q.l === s) return q;
          if (q.n === s) { q = Object.assign({}, q, { l: s }); delete q.n; return q; }   // written here from another device a moment ago, and the row was changed since: not an edit
          if (s === sig(q.m)) return Object.assign({}, q, { l: s });
          if (q.l == null) return q;   // it came here some other way: the index knows better, see below
          return Object.assign({}, q, { at: at(q), m: edited(q.m, m), l: s });
        }]);
      });
      await set(ups);
      const drop = [], tidy = [], due = [];
      for (const r of [...rows.values()]) {
        const x = here.get(r.id);
        /* `dl`: a download was being stored here when it was deleted. If the item is there, that is what it is, not something put back. */
        if (r.x) { if (!r.gone || (r.dl && (x || env.now() - r.dl > 10 * 60000))) { if (x) drop.push(r.id); tidy.push([r.id, q => { if (!q || !q.x) return q; q = Object.assign({}, q, { gone: 1 }); if (x || env.now() - q.dl > 10 * 60000) delete q.dl; return q; }]); } continue; }
        if (!x) { if (!r.f) tidy.push([r.id, q => q && !q.x && !q.f ? null : q]); else if (r.l != null) tidy.push([r.id, q => { if (!q || q.x) return q; q = Object.assign({}, q); delete q.l; return q; }]); continue; }
        const s = sig(x.m), t = sig(r.m);
        if (s === t || x.busy || !(r.l == null || r.l === s)) continue;
        due.push({ r, x, s, t });
      }
      /* The row says first what will be written, then the item, then the row again. A crash, another window or another device's file in between
         must not make our own writing look like an edit made here: that would undo the newer words everywhere. */
      if (due.length) await set(due.map(({ r, t }) => [r.id, q => q && !q.x ? Object.assign({}, q, { n: t }) : q]));
      for (const { r, x, s, t } of due) {
        const done = await env.local.meta(r.id, r.m, s), was = r.l;
        if (done) x.m = edited(x.m, r.m);
        tidy.push([r.id, q => { if (!q || q.x) return q; const mine = q.n === t; q = Object.assign({}, q, done && (mine || q.l === was || sig(q.m) === t) ? { l: t } : {}); if (mine) delete q.n; return q; }]);
      }
      if (drop.length) { await env.local.remove(drop); drop.forEach(id => here.delete(id)); }
      await set(tidy);
      if (ups.length || drop.length || tidy.length) env.tell();
    });
    /* The person deleted these. */
    const removed = ids => solo(async () => {
      ids.forEach(id => { here.delete(id); want.delete(id); });
      await set(ids.map(id => [id, q => kill(q || { id }, at(q))]));
      await env.local.remove(ids);   // once more: a download may have put it back between the delete and this record
      await set(ids.map(id => [id, q => q && q.x ? Object.assign({}, q, { gone: 1 }) : q]));
      env.tell();
    });

    /* ---------- moving files ---------- */
    const rest = id => { const f = fails.get(id); return !!f && f.until > env.now(); };
    function fail(id) { const n = ((fails.get(id) || {}).n || 0) + 1; fails.set(id, { n, until: env.now() + Math.min(DAY, HOUR * 2 ** (n - 1)) }); }
    const needsUp = r => !r.x && here.has(r.id) && !inDrive(r);
    const needsDown = r => inDrive(r) && !here.has(r.id);
    function plan() {
      const bins = [], up = [], down = [], big = [], asked = [], held = [], B = env.big();
      want.forEach(id => { const r = rows.get(id); if (!r || !needsDown(r)) want.delete(id); });
      rows.forEach(r => {
        if (r.bin && r.bin.length) bins.push(r);
        if (r.x || rest(r.id) && !want.has(r.id)) return;
        if (needsUp(r)) { if (upStop) return; if (small(r.m)) up.push(r); else if (B) big.push(r); else held.push(r); }
        else if (needsDown(r)) { if (want.has(r.id)) asked.push(r); else if (small(r.m) && !downStop) down.push(r); }
      });
      const late = (a, b) => (b.m.ts || 0) - (a.m.ts || 0) || (a.id < b.id ? -1 : 1);
      big.sort((a, b) => (a.m.k === 'video') - (b.m.k === 'video') || late(a, b));   // recordings before videos
      return { bins, asked, up: up.sort(late), down: down.sort(late), big, held };
    }
    async function upload(id) {
      let r = rows.get(id); if (!r || !needsUp(r)) return;
      const blob = await env.local.blob(id); if (!blob || !blob.size) throw bad('unreadable');
      if (!small(r.m) && !(await env.room(blob.size))) throw bad('driveFull');
      const th = r.m.k === 'video' && !r.m.th ? await env.local.tiny(id) : r.m.th;
      let f = '';
      for (let n = 0; n < 2 && !f; n++) {
        if (!r.p) { const p = await env.drive.newId(); r = await one(id, q => q && !q.x ? Object.assign({}, q, { p, u: '' }) : q); if (!r || r.x) return; }
        const p = r.p;
        try { f = await env.drive.put({ id: p, mid: id, m: r.m, blob, u: r.u, keep: u => one(id, q => q && q.p === p ? Object.assign({}, q, { u }) : q), step: v => { pct.set(id, v); env.step(); } }); }
        catch (e) {
          if (e.why !== 'exists') throw e;
          const h = await env.drive.head(p);   // sent before, and only the reply was lost
          if (h && !h.trashed && h.size === blob.size) f = p; else r = await one(id, q => q && q.p === p ? Object.assign({}, q, { p: '', u: '' }) : q);
          if (!r || r.x) return;
        }
      }
      if (!f) throw bad('http', 'no free id');
      await one(id, q => {
        if (!q) return q;
        if (q.x) return Object.assign({}, q, { bin: [...new Set((q.bin || []).concat(f))] });   // deleted while it went up
        q = Object.assign({}, q, { f, fa: Math.max(env.now(), q.fa + 1), w: '', m: Object.assign({}, q.m, { sz: blob.size }, th ? { th } : {}) });
        delete q.p; delete q.u; return q;
      });
    }
    async function download(id) {
      let r = rows.get(id); if (!r || !needsDown(r)) return;
      const f = r.f, blob = await env.drive.get(f, r.m, v => { pct.set(id, v); env.step(); });
      if (!blob) { await one(id, q => q && !q.x && q.f === f ? Object.assign({}, q, { w: f }) : q); return; }   // gone from Drive: whoever still has it sends it again
      await solo(async () => {
        if (here.has(id)) return;
        r = await one(id, q => q && !q.x ? Object.assign({}, q, { dl: env.now(), l: sig(q.m) }) : q); if (!r || r.x) return;   // noted first: after a crash, a caption typed on it is still seen as a change
        const m = r.m, s = sig(m); await env.local.put(id, m, blob); here.set(id, { id, m });
        r = await one(id, q => { if (!q || q.x) return q; q = Object.assign({}, q, { l: s }); delete q.dl; return q; });
        if (!r || r.x) { await env.local.remove([id]); here.delete(id); await one(id, q => { if (q) { q = Object.assign({}, q); delete q.dl; } return q; }); }   // deleted while it came down
      });
    }
    /* One job. Returns true to go on, false to stop here (did.why says why). */
    async function job(k, id, big, did) {
      if (env.stopped()) { did.why = 'off'; return false; }
      if ((k === 'up' && upStop) || (k === 'down' && downStop && !want.has(id)) || (big && !env.big())) return true;
      doing = [k, id];
      try {
        if (k === 'bin') { for (const f of (rows.get(id) || {}).bin || []) { await env.drive.bin(f); did.bin++; await one(id, q => { if (!q || !q.bin) return q; q = Object.assign({}, q, { bin: q.bin.filter(x => x !== f) }); if (!q.bin.length) delete q.bin; return q; }); } }
        else if (k === 'up') { await upload(id); did.up++; }
        else { await download(id); did.down++; want.delete(id); }
        fails.delete(id); did.row = 0;
      } catch (e) {
        const why = e && e.why || 'bug';
        if (why === 'driveFull') { upStop = why; did.why = why; }
        else if (why === 'full') { downStop = why; did.why = did.why || why; want.delete(id); }
        else if (why === 'tap' || why === 'offline' || why === 'off') { did.why = why; return false; }
        else if (why !== 'wifi') { fail(id); want.delete(id); if (why === 'bug') env.crash(e); if (++did.row >= 5) { did.why = why; return false; } }   // five in a row: it is not the file
      } finally { pct.delete(id); doing = null; }
      env.tell(k); return true;
    }
    async function work() {
      const did = { up: 0, down: 0, bin: 0, row: 0, why: '' }; upStop = ''; downStop = '';
      for (let turn = 0; turn < 50; turn++) {
        const p = plan(), few = [...p.bins.map(r => ['bin', r.id]), ...p.asked.map(r => ['down', r.id])], many = [...p.up.map(r => ['up', r.id]), ...p.down.map(r => ['down', r.id])], big = p.big.map(r => ['up', r.id, 1]);
        if (!few.length && !many.length && !big.length) break;
        for (const j of few) if (!(await job(...j, 0, did))) return did;
        for (let i = 0; i < many.length; i += 4) {   // small files: four at a time
          if (!(await Promise.all(many.slice(i, i + 4).map(j => job(...j, 0, did)))).every(Boolean)) return did;
          if (want.size) break;
        }
        if (want.size) continue;   // somebody is waiting for a file: a new plan puts it first
        for (const [k, id, b] of big) { if (!(await job(k, id, b, did))) return did; if (want.size) break; }
      }
      return did;
    }
    /* Once a day, and whenever the Daylog folder is a new one: is every file the rows name really there? */
    async function audit() {
      const files = await env.drive.list(), by = new Map(), ids = new Set(files.map(f => f.id)), now = env.now(), ups = [], bin = []; let late = false;
      files.forEach(f => { if (!by.has(f.mid)) by.set(f.mid, []); by.get(f.mid).push(f); });
      const other = r => (by.get(r.id) || []).map(f => f.id).filter(x => !(r.bin || []).includes(x)).sort()[0];
      rows.forEach(r => {
        if (r.x) { const l = (by.get(r.id) || []).map(f => f.id); if (l.length) ups.push([r.id, q => q && q.x ? Object.assign({}, q, { bin: [...new Set((q.bin || []).concat(l))] }) : q]); return; }
        if (r.f && ids.has(r.f)) { if (r.w === r.f) ups.push([r.id, q => q && !q.x && q.f === r.f ? Object.assign({}, q, { fa: Math.max(now, q.fa + 1), w: '' }) : q]); return; }   // it is there after all
        if (!r.f) return;
        if (now - r.fa < 10 * 60000) { late = true; return; }   // a list can lag behind an upload of a moment ago: look again soon
        const f = other(r); if (!f && r.w === r.f) return;   // known to be missing, and still is
        ups.push([r.id, q => !q || q.x || q.f !== r.f ? q : Object.assign({}, q, f ? { f, fa: Math.max(now, q.fa + 1), w: '' } : { w: q.f })]);
      });
      /* A file nobody knows: its phone was lost before it could tell the others. The file itself says what it is (`tag`).
         After a day, so that nobody can still be about to; and as the oldest possible change, so any real entry wins. */
      by.forEach((l, mid) => {
        const f = l.slice().sort((a, b) => a.id < b.id ? -1 : 1)[0], e = !rows.has(mid) && now - f.made > DAY && clean({ id: mid, at: 1, m: f.m, f: f.id, fa: 1 });
        if (e) ups.push([mid, q => q || e]);
      });
      await set(ups);
      // a second copy of the same item, old enough that no device can still be about to name it
      by.forEach((l, mid) => { const r = rows.get(mid); if (r && !r.x && inDrive(r) && l.some(f => f.id === r.f)) l.forEach(f => { if (f.id !== r.f && f.id !== r.p && now - f.made > DAY) bin.push(f.id); }); });
      for (const f of bin) await env.drive.bin(f);
      if (ups.length) env.tell();
      return late;
    }
    function counts() {
      const B = env.big(), o = { files: 0, bytes: 0, up: 0, upBytes: 0, held: 0, heldBytes: 0, down: 0, ask: 0, askBytes: 0, stuck: 0, lost: 0, upStop, downStop };
      rows.forEach(r => {
        if (r.x) return;
        const n = r.m.sz || 0;
        if (inDrive(r)) { o.files++; o.bytes += n; if (!here.has(r.id)) { if (small(r.m)) o.down++; else { o.ask++; o.askBytes += n; } } }
        else if (here.has(r.id)) { if (rest(r.id)) o.stuck++; else if (small(r.m) || B) { o.up++; o.upBytes += n; } else { o.held++; o.heldBytes += n; } }
        else o.lost++;
      });
      return o;
    }
    return { load, index, keep, scan, removed, work, audit, counts, plan, rows, pct, want, inDrive, has: id => here.has(id), news: () => news, doing: () => doing, retry: id => id ? fails.delete(id) : fails.clear() };
  }

  /* ============================================================ the browser side ============================================================ */
  const w = typeof window === 'undefined' ? {} : window;
  w.DriveMedia = { core, _t: { join, clean, sig, kill } };
  if (!w.Drive) return;
  const { S, patch, api, bad: dbad, token, nap, root, API, UP, q } = w.Drive._t;

  /* ---------- the rows ---------- */
  const DB_NAME = 'daylog-drive';
  let dbP = null;
  const can = () => mediaSupported();
  function open() {
    if (!dbP) dbP = new Promise((res, rej) => {
      let rq; try { rq = indexedDB.open(DB_NAME, 1); } catch (e) { dbP = null; rej(e); return; }
      rq.onupgradeneeded = () => rq.result.createObjectStore('rows', { keyPath: 'id' });
      rq.onsuccess = () => { const db = rq.result; db.onversionchange = () => { db.close(); dbP = null; }; res(db); };
      rq.onerror = () => { dbP = null; rej(rq.error); };
    });
    return dbP;
  }
  const full = e => /quota/i.test(String(e && (e.name || '') + (e.message || '')));
  async function tx(mode, fn) {
    if (_wiped) throw bad('off');
    const db = await open();
    return new Promise((res, rej) => {
      const t = db.transaction('rows', mode), out = fn(t.objectStore('rows'));
      t.oncomplete = () => res(out); t.onerror = () => rej(full(t.error) ? bad('full') : t.error); t.onabort = () => rej(full(t.error) ? bad('full') : t.error || new Error('aborted'));
    });
  }
  const MARK = '_dev';   // whose rows these are: a new connection, or rows the browser threw away, start from nothing
  const rowStore = {
    async all() { const r = await tx('readonly', s => { const o = {}; s.getAll().onsuccess = ev => { o.v = ev.target.result; }; return o; }); return r.v.filter(x => x.id !== MARK); },
    update: list => tx('readwrite', s => {
      const out = [];
      list.forEach(([id, fn], i) => { s.get(id).onsuccess = ev => { const v = fn(ev.target.result || null); out[i] = v; if (v) s.put(v); else s.delete(id); }; });
      return out;
    }),
  };
  async function mine() {   // are the stored rows this connection's? If not, empty them and read every device's file again
    const r = await tx('readonly', s => { const o = {}; s.get(MARK).onsuccess = ev => { o.v = ev.target.result; }; return o; });
    if (r.v && r.v.dev === S().dev) return;
    await tx('readwrite', s => { s.clear(); s.put({ id: MARK, dev: S().dev }); });
    if (Object.keys(S().seen || {}).length) patch({ seen: {}, pulled: false });
  }
  function wipe() {
    C = null; ready = null;
    if (typeof indexedDB === 'undefined' || !indexedDB) return Promise.resolve(true);
    const closing = dbP ? dbP.then(db => db.close()).catch(() => {}) : Promise.resolve(); dbP = null;
    return closing.then(() => new Promise(res => { try { const rq = indexedDB.deleteDatabase(DB_NAME); rq.onsuccess = () => res(true); rq.onerror = () => res(false); } catch (e) { res(false); } }));
  }

  /* ---------- the photos, videos, voice notes and recordings on this device ---------- */
  const goes = r => !!r && !!r.blob && /^(log|(note|doc):)/.test(r.ctx || '') && r.ctx !== 'note:new' && !r.cloud;
  const recGoes = r => !!r && r.state === 'done' && !r.missing && !r.cloud && !!(r.src === 'native' ? r.uri : r.blob);
  const slim = o => { Object.keys(o).forEach(k => { if (!o[k]) delete o[k]; }); return o; };
  const mOf = r => slim({ k: r.kind, d: r.day, c: r.ctx, ts: r.ts, mi: r.mime || r.blob.type, sz: r.blob.size, w: r.w, h: r.h, du: r.dur, cp: r.caption, en: r.enc });
  const og = r => r.orig && r.transcript && r.orig.out === r.transcript ? r.orig.as + ':' + r.orig.t : undefined;
  const mOfRec = r => slim({ k: 'rec', d: r.day, ts: r.ts, mi: r.mime || (r.blob && r.blob.type) || 'audio/webm', sz: r.blob ? r.blob.size : r.size, du: r.dur, ti: r.title, tr: r.transcript, tb: r.trBlock, td: r.trDay, og: og(r) });
  const onRec = (r, m) => { [['day', 'd'], ['title', 'ti'], ['transcript', 'tr'], ['trBlock', 'tb'], ['trDay', 'td']].forEach(([a, b]) => { if (m[b]) r[a] = m[b]; else delete r[a]; }); const o = /^(latin|en):([\s\S]+)$/.exec(m.og || ''); if (o && m.tr) r.orig = { t: o[2], out: m.tr, as: o[1] }; else delete r.orig; return r; };
  const onMedia = (r, m) => { r.day = m.d; r.ctx = m.c; if (m.cp) r.caption = m.cp; else delete r.caption; return r; };
  const words = (r, rec) => rec ? { d: r.day, ti: r.title, tr: r.transcript, tb: r.trBlock, td: r.trDay, og: og(r) } : { d: r.day, c: r.ctx, cp: r.caption };   // the fields of EDIT in a stored item
  const isRec = id => { const r = C && C.rows.get(id); return r && r.m ? r.m.k === 'rec' : _recs.has(id); };
  async function getOne(id, rec) {
    const db = await (rec ? recDbOpen() : mediaOpen()), st = rec ? 'recs' : 'media';
    return new Promise((res, rej) => { const rq = db.transaction(st, 'readonly').objectStore(st).get(id); rq.onsuccess = () => res(stored(rq.result || null)); rq.onerror = () => rej(rq.error); });
  }
  const local = {
    async list() {
      const [a, b] = await Promise.all([mediaReadAll(), recGetAll('recs')]);
      return a.filter(goes).map(r => ({ id: r.id, m: mOf(r), busy: _capTimers.has(r.id) })).concat(b.filter(recGoes).map(r => ({ id: r.id, m: mOfRec(r), busy: !!r.del || !!(_recEdit && _recEdit.id === r.id) })));
    },
    async blob(id) {
      try {
        const rec = isRec(id), r = await getOne(id, rec); if (!r) return null;
        if (rec && r.src === 'native') { const x = await fetch(recFileSrc(r.uri)); return x.ok ? x.blob() : null; }
        return r.blob || null;
      } catch (e) { return null; }
    },
    async tiny(id) {   // about 2 KB: what another device shows for a video it has not fetched
      try {
        const r = await getOne(id, false); if (!r || !r.thumb) return '';
        const src = await mediaDecode(r.thumb), f = mediaFit(src.width || src.naturalWidth, src.height || src.naturalHeight, 128), b = await mediaEncode(src, f.w, f.h, 0.45);
        const s = b ? `data:${b.type};base64,` + await blobToB64(b) : ''; return s.length < 9000 ? s : '';
      } catch (e) { return ''; }
    },
    async put(id, m, blob) {
      const b = blob.type === m.mi ? blob : blob.slice(0, blob.size, m.mi);
      try {
        if (m.k === 'rec') {
          const r = onRec(slim({ id, src: 'web', state: 'done', ts: m.ts || Date.now(), mime: m.mi, blob: b, dur: m.du, size: b.size }), m);
          await recTx('recs', s => s.put(r)); _recs.set(id, await getOne(id, true) || r); return;
        }
        const r = onMedia(slim({ id, kind: m.k, mime: m.mi, blob: b, ts: m.ts || Date.now(), w: m.w, h: m.h, dur: m.du, enc: m.en, size: b.size }), m);
        if (m.k === 'photo') { try { const src = await mediaDecode(b), f = mediaFit(src.width || src.naturalWidth, src.height || src.naturalHeight, MEDIA_THUMB_EDGE), t = await mediaEncode(src, f.w, f.h, MEDIA_THUMB_Q); if (src.close) src.close(); if (t) { r.thumb = t; r.size += t.size; } } catch (e) {} }
        if (m.k === 'video') { const v = await mediaVideoMeta(b); ['w', 'h', 'dur', 'thumb'].forEach(k => { if (v[k] && !r[k]) r[k] = v[k]; }); }
        await mediaWrite(s => s.put(r));
        mediaRevoke(id); _media.set(id, await getOne(id, false) || r);   // read back: the stored copy is on disk, the fetched one in memory
      } catch (e) { throw full(e) ? bad('full') : e; }
    },
    async meta(id, m, from) {
      const rec = m.k === 'rec', on = rec ? onRec : onMedia, live = (rec ? _recs : _media).get(id);
      const was = _webkit ? await getOne(id, rec) : null, own = was ? await ownBlobs(was, rec) : {}; let other = false, done = false;   // WebKit: a stored blob is not put back, see ownBlobs in app.js
      await (rec ? f => recTx('recs', f) : mediaWrite)(s => { s.get(id).onsuccess = ev => {
        const r = ev.target.result; if (!r || sig(words(r, rec)) !== from) return;   // deleted or changed by the person since it was read
        if (own.blob && r.blob && r.blob.size !== own.blob.size) { other = true; return; }   // made smaller just now
        s.put(useBlobs(on(r, m), own)); done = true;
      }; });
      if (other) return local.meta(id, m, from);
      if (done && live) { on(live, m); useBlobs(live, own); }
      return done;
    },
    async remove(ids) {
      const a = ids.filter(id => !_recs.has(id)), b = ids.filter(id => _recs.has(id));
      if (a.length) { await mediaWrite(s => a.forEach(id => s.delete(id))); a.forEach(id => { if (_play && _play.id === id) voiceHalt(); mediaRevoke(id); _media.delete(id); }); }
      for (const id of b) await recHardDelete(id, true);
    },
  };

  /* ---------- the files in Drive ---------- */
  const DIRS = { photo: 'Photos', video: 'Videos', voice: 'Voice notes', rec: 'Recordings' };
  const PART = 8 * 1024 * 1024, ONE = 4.5 * 1024 * 1024, SPARE = 300 * 1024 * 1024;
  let spare = [];
  let dirP = Promise.resolve();
  const dir = k => { const p = dirP.then(() => dirNow(k)); dirP = p.catch(() => {}); return p; };   // one after the other, or four uploads would make four folders
  async function dirNow(k) {
    const d = S().dirs || {}; if (d[k]) return d[k];
    const f = await api('POST', API + '/files?fields=id', { json: { name: DIRS[k], mimeType: 'application/vnd.google-apps.folder', parents: [await root()], properties: { dl: 'dir', k } } });
    patch({ dirs: Object.assign({}, S().dirs, { [k]: f.id }) }); return f.id;
  }
  function fileName(m) {
    const t = new Date(m.ts || 0), two = n => String(n).padStart(2, '0'), say = String(m.ti || m.cp || '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
    const ext = m.k === 'video' ? mediaVideoExt(m.mi) : m.k === 'photo' ? '.' + (m.mi.split('/')[1] || 'jpg').replace('jpeg', 'jpg').replace(/[^\w].*/, '') : '.' + recExt({ mime: m.mi });
    return `${m.d} ${two(t.getHours())}.${two(t.getMinutes())}${say ? ' ' + say : ''}${ext}`;
  }
  const TAG = ['k', 'd', 'c', 'ts', 'du', 'w', 'h', 'en'];   // on the file itself: enough to know what it is without the index
  const tag = m => { const o = {}; TAG.forEach(k => { if (m[k]) o[k] = String(m[k]); }); return o; };
  const read = async b => { try { return await b.arrayBuffer(); } catch (e) { throw bad('unreadable'); } };
  /* One piece of a big file. → { id } finished · { pos } how much Google has · { dead } the session is over · { blind } it will not say */
  async function piece(u, body, from, size) {
    let r; try { r = await fetch(u, { method: 'PUT', headers: { 'Content-Range': body ? `bytes ${from}-${from + body.byteLength - 1}/${size}` : `bytes */${size}` }, body: body || undefined }); } catch (e) { throw dbad('offline'); }
    if (r.status === 308) { const g = r.headers.get('Range'), n = g && /-(\d+)$/.exec(g); return n ? { pos: +n[1] + 1 } : body ? { blind: true } : { pos: 0 }; }
    const j = await r.json().catch(() => null);
    if (r.ok) return { id: j && j.id || true };
    const why = j && j.error && (j.error.errors && j.error.errors[0] && j.error.errors[0].reason || j.error.status) || '';
    if (/storageQuota/i.test(why)) throw dbad('driveFull');
    if (r.status === 409) throw dbad('exists');
    if (r.status >= 500 || r.status === 429 || /rateLimit/i.test(why)) return { again: true };
    return { dead: true };
  }
  async function bigPut(o, meta, type) {
    const size = o.blob.size; let u = o.u, pos = 0, tries = 0, deaths = 0, whole = !!S().whole;
    if (u) { const r = await piece(u, null, 0, size); if (r.id) return o.id; if (r.pos != null) pos = r.pos; else u = ''; }
    for (;;) {
      if (env.stopped()) throw bad('off');
      if (!env.big()) throw bad('wifi');   // off Wi-Fi half way: the address is kept, and it goes on from here later
      if (!u) {
        const r = await api('POST', UP + '/files?uploadType=resumable&fields=id', { raw: true, json: meta, headers: { 'X-Upload-Content-Type': type, 'X-Upload-Content-Length': String(size) } });
        u = r.headers.get('Location'); if (!u) throw bad('http', 'no upload address'); pos = 0; await o.keep(u);
      }
      const r = pos >= size ? await piece(u, null, 0, size) : await piece(u, await read(whole ? o.blob.slice(pos) : o.blob.slice(pos, pos + PART)), pos, size);
      if (r.id) return o.id;
      if (r.blind) { patch({ whole: true }); whole = true; u = ''; continue; }   // this browser may not read how far it got: send such files in one go
      if (r.pos != null) { if (r.pos <= pos && ++tries > 4) throw bad('http', 'no progress'); if (r.pos > pos) tries = 0; pos = r.pos; o.step(pos / size); continue; }
      if (r.dead) { if (++deaths > 2) throw bad('http', 'upload address refused'); u = ''; continue; }
      if (++tries > 4) throw dbad('offline');
      await nap(1000 * 2 ** tries); const s = await piece(u, null, 0, size); if (s.id) return o.id; if (s.pos != null) pos = s.pos; else if (s.dead) u = '';
    }
  }
  const drive = {
    async newId() { if (!spare.length) spare = (await api('GET', API + '/files/generateIds?count=50&space=drive&type=files')).ids.slice(); return spare.pop(); },
    async put(o) {
      const type = (o.m.mi || 'application/octet-stream').split(';')[0], small = o.blob.size <= ONE, buf = small ? await read(o.blob) : null;
      const send = async () => {
        const meta = { id: o.id, name: fileName(o.m), mimeType: type, parents: [await dir(o.m.k)], properties: Object.assign(tag(o.m), { dl: 'media', mid: o.mid }) };
        if (!small) return bigPut(o, meta, type);
        const b = 'daylog' + o.id;
        await api('POST', UP + '/files?uploadType=multipart&fields=id', { headers: { 'Content-Type': 'multipart/related; boundary=' + b },
          body: new Blob([`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: ${type}\r\n\r\n`, buf, `\r\n--${b}--`]) });
        return o.id;
      };
      try { return await send(); }
      catch (e) { if (e.why !== 'gone') throw e; }
      patch({ dirs: {} });   // the folder was deleted by hand…
      try { return await send(); }
      catch (e) { if (e.why !== 'gone') throw e; patch({ root: '', dirs: {} }); return send(); }   // …or all of Daylog's
    },
    async head(id) { try { const f = await api('GET', `${API}/files/${id}?fields=id,size,trashed`); return { size: +f.size, trashed: !!f.trashed }; } catch (e) { if (e.why === 'gone') return null; throw e; } },
    async get(id, m, step) {
      const url = `${API}/files/${id}?alt=media`, body = async r => { try { return await r.arrayBuffer(); } catch (e) { throw dbad('offline'); } };
      try {
        if (small(m) && !(m.sz > PART)) { const b = await body(await api('GET', url, { raw: true })); if (!b.byteLength) throw bad('http', 'empty'); return new Blob([b], { type: m.mi }); }
        const h = await drive.head(id); if (!h) return null;
        const parts = []; let pos = 0;
        while (pos < h.size) {
          if (env.stopped()) throw bad('off');
          const end = Math.min(h.size, pos + PART) - 1, r = await api('GET', url, { raw: true, headers: { Range: `bytes=${pos}-${end}` } }), b = await body(r);
          if (r.status === 200 && pos === 0 && b.byteLength === h.size) return new Blob([b], { type: m.mi });
          if (r.status !== 206 || b.byteLength !== end - pos + 1) throw bad('http', 'wrong part');
          parts.push(new Blob([b])); pos = end + 1; step(pos / h.size);
        }
        if (!pos) throw bad('http', 'empty');
        return new Blob(parts, { type: m.mi });
      } catch (e) { if (e.why === 'gone') return null; throw e; }
    },
    async bin(id) { try { await api('PATCH', `${API}/files/${id}?fields=id`, { json: { trashed: true } }); } catch (e) { if (e.why !== 'gone') throw e; } },
    async list() {
      const all = []; let page = '';
      do {
        const j = await api('GET', API + '/files?' + q(Object.assign({ q: "trashed=false and (properties has { key='dl' and value='media' })", spaces: 'drive', pageSize: '1000', fields: 'nextPageToken,files(id,createdTime,mimeType,size,properties)' }, page ? { pageToken: page } : {})));
        (j.files || []).forEach(f => { const pr = f.properties || {}; all.push({ id: f.id, mid: pr.mid, made: Date.parse(f.createdTime) || 0, m: Object.assign({}, pr, { mi: f.mimeType, sz: f.size }) }); }); page = j.nextPageToken || '';
      } while (page);
      return all;
    },
  };

  /* ---------- when ---------- */
  /* Big files (videos, recordings) wait for Wi-Fi where the browser can tell; Safari and Firefox cannot, so there they just go. */
  const cell = () => { const c = navigator.connection; return !!c && (c.type === 'cellular' || c.saveData === true); };
  const big = () => S().big !== false && (S().cell === true || !cell());
  let roomAt = 0, roomLeft = Infinity;
  let C = null, ready = null, lane = null, dirty = true, pubT = null, pubbed = -1;
  const env = {
    now: () => Date.now(), stopped: () => _wiped || !w.Drive.on(), joining: () => !w.Drive.pulled(), big, rows: rowStore, local, drive,
    async room(n) {   // a full Google account also stops its Gmail, so some space is always left
      if (Date.now() - roomAt > 10 * 60000) { const s = (await api('GET', API + '/about?fields=storageQuota(limit,usage)')).storageQuota || {}; roomAt = Date.now(); roomLeft = s.limit ? s.limit - s.usage : Infinity; }
      if (roomLeft - n < SPARE) { roomAt = 0; return false; }
      roomLeft -= n; return true;
    },
    crash: e => reportCrash('drive media: ' + (e && e.message || e), 'work'),
    step: () => paintSoon(), tell: k => {
      paintSoon(k !== 'up' && k !== 'bin');   // an upload changes nothing on the screens
      if (C && C.news() !== pubbed && !pubT) pubT = setTimeout(() => { pubT = null; if (C && C.news() !== pubbed) w.Drive.changed(); }, lane ? 45000 : 1500);
    },
  };
  let paintT = null, redraw = false;
  function paintSoon(all) { redraw = redraw || !!all; if (!paintT) paintT = setTimeout(() => { paintT = null; const r = redraw; redraw = false; try { if (r) screens(); w.Drive._t.paintMedia(); } catch (e) {} }, lane ? 2000 : 500); }
  const typing = () => { const a = document.activeElement; return !!(a && a.closest && a.closest('input, textarea, [contenteditable=""], [contenteditable="true"]')); };
  function screens() { ghosts(); refreshMediaSlots(); recRefresh(); if (!typing()) mediaAfterNote(); if (_mview) { const r = _media.get(_mview.ids[_mview.i]); if (!r || (!r.cloud && document.querySelector('#media-view [data-mget]'))) mediaViewPaint(); } }

  const same = (a, b) => { const k = Object.keys(b); return !!a && Object.keys(a).length === k.length && k.every(x => a[x] === b[x] || (typeof b[x] === 'object' && JSON.stringify(a[x]) === JSON.stringify(b[x]))); };
  /* What is in Drive and not here shows on the screens as a stand-in record: { cloud: 1 }, never stored.
     Says whether that changed anything: a round that brought nothing must not draw the Log again. */
  function ghosts() {
    let news = false;
    if (!C) return news;
    C.rows.forEach((r, id) => {
      const rec = r.m ? r.m.k === 'rec' : null;
      if (r.x || !r.f || C.has(id)) return;
      const M = rec ? _recs : _media, old = M.get(id); if (old && !old.cloud) return;
      const g = rec ? onRec(slim({ id, src: 'web', state: 'done', cloud: 1, ts: r.m.ts, mime: r.m.mi, dur: r.m.du, size: r.m.sz }), r.m)
        : onMedia(slim({ id, kind: r.m.k, cloud: 1, th: r.m.th, mime: r.m.mi, ts: r.m.ts, w: r.m.w, h: r.m.h, dur: r.m.du, size: r.m.sz }), r.m);
      if (!same(old, g)) { M.set(id, g); news = true; }
    });
    [_media, _recs].forEach(M => [...M.values()].forEach(r => { if (r.cloud) { const x = C.rows.get(r.id); if (!x || x.x || !x.f) { M.delete(r.id); news = true; } } }));
    return news;
  }
  function noGhosts() { [_media, _recs].forEach(M => [...M.values()].forEach(r => { if (r.cloud) M.delete(r.id); })); }

  /* Before a round and before the files: this device's rows, and what changed here since. */
  async function prepare(force) {
    if (!can() || !w.Drive.on()) return false;
    if (!ready) ready = (async () => { await mine(); if (!C) C = core(env); })().catch(e => { ready = null; throw e; });
    await ready; await recBoot();
    await C.load(); if (dirty || force) { dirty = false; try { await C.scan(); } catch (e) { dirty = true; throw e; } }
    if (ghosts()) paintSoon(true);
    return true;
  }
  const lock = f => navigator.locks && navigator.locks.request ? navigator.locks.request('daylog-drive-files', { ifAvailable: true }, l => l ? f() : null) : f();   // another window is at it already
  function kick() {
    if (lane || env.stopped() || !can() || !w.Drive._t.ready()) return lane || Promise.resolve();
    lane = lock(async () => {
      if (!(await prepare())) return;
      const s = S(), r = s.root || '';
      if (s.checkedIn !== r || Date.now() - (s.checked || 0) > DAY) { const late = await C.audit(); if (!env.stopped()) patch({ checked: Date.now() - (late ? DAY - 11 * 60000 : 0), checkedIn: S().root || '' }); }
      const did = await C.work();
      if (!env.stopped()) patch({ mwhy: did.why });
    }).catch(e => { if (!env.stopped()) { patch({ mwhy: e && e.why || 'bug' }); if (!(e && e.why)) env.crash(e); } })
      .then(() => { lane = null; if (pubT) { clearTimeout(pubT); pubT = null; } env.tell('up'); });   // the words on the Drive page; what came has drawn itself
    paintSoon(); return lane;
  }
  let dirtyT = null;
  function touched() {   // something was added, changed or deleted here
    dirty = true; if (!w.Drive.on() || _wiped) return;
    clearTimeout(dirtyT); dirtyT = setTimeout(() => prepare().then(kick).catch(() => {}), 2000);
  }
  const shared = ids => w.Drive.on() ? [].concat(ids).filter(id => { const r = _media.get(id) || _recs.get(id); return !!r && (r.cloud || (r.kind ? goes(r) : true)); }) : [];   // asked BEFORE the delete
  async function removed(ids) {
    if (!ids.length || !w.Drive.on() || _wiped || !can()) return;
    try { if (!C) await prepare(); await C.removed([].concat(ids)); } catch (e) { return; }
    touched();
  }
  /* The person tapped a file that is only in Drive. */
  async function fetchOne(id) {
    let ask = !w.Drive._t.ready();
    if (!ask && !token()) { try { await w.Drive._t.quiet(); } catch (e) { ask = e.why === 'tap'; } }   // the Play app
    if (ask) { try { await w.Drive._t.ask(); } catch (e) { toast(w.Drive._t.msg(e.why), true); return false; } w.Drive.run(); }
    if (!C) await prepare();
    if (!C || C.has(id)) return !!C;
    C.want.add(id); C.retry(id); paintSoon(true);
    for (let n = 0; n < 3 && C && C.want.has(id); n++) await kick();
    const ok = !!C && C.has(id), r = C && C.rows.get(id);
    if (!ok) { if (C) C.want.delete(id); toast(!r || r.x || !C.inDrive(r) ? 'This file is not in your Google Drive any more' : w.Drive._t.msg(S().mwhy || 'offline'), true); }
    screens(); return ok;
  }

  /* ---------- words ---------- */
  const n1 = (n, a, b) => n + ' ' + (n === 1 ? a : b);
  function status() {
    if (!C) return '';
    const c = C.counts(), out = [];
    out.push(c.files ? `${n1(c.files, 'file', 'files')} in your Drive · ${fmtBytes(c.bytes)}` : 'Nothing copied yet');
    const d = C.doing(), p = d && d[0] === 'up' ? C.pct.get(d[1]) : 0, going = !!lane;
    if (c.up) out.push(`${going ? 'Copying' : 'Waiting to copy'}: ${n1(c.up, 'file', 'files')} · ${fmtBytes(c.upBytes)}${going && p ? ` (this one ${Math.floor(p * 100)}%)` : ''}`);
    if (c.held) out.push(`${n1(c.held, 'video or recording', 'videos and recordings')} (${fmtBytes(c.heldBytes)}) ${S().big === false ? 'not copied: switched off below' : 'waiting for Wi-Fi'}`);
    if (c.down) out.push(c.downStop ? `${n1(c.down, 'photo or voice note is', 'photos and voice notes are')} only in your Drive: this device is full` : `Fetching ${n1(c.down, 'photo or voice note', 'photos and voice notes')}`);
    if (c.ask) out.push(`${n1(c.ask, 'video or recording is', 'videos and recordings are')} only in your Drive (${fmtBytes(c.askBytes)}). Tap one to fetch it`);
    if (c.upStop) out.push('Your Google Drive is almost full, so copying has stopped. A full account also stops its Gmail');
    if (c.stuck) out.push(`${n1(c.stuck, 'file', 'files')} could not be copied. Daylog tries again later`);
    if (c.lost) out.push(`${n1(c.lost, 'file is', 'files are')} missing from your Drive. A device that still has ${c.lost === 1 ? 'it' : 'them'} will send ${c.lost === 1 ? 'it' : 'them'} again`);
    return out.map(x => `<div>${escapeHtml(x)}</div>`).join('');
  }
  function cardHTML() {
    if (!can()) return '';
    const s = S(), sw = (id, on, t, sub) => `<button class="set-row" id="${id}" ${togAria(on, t)}><span class="set-txt"><span class="set-lbl">${t}</span><span class="set-sub">${sub}</span></span><span class="at-tog ${on ? 'on' : ''}" aria-hidden="true"><span class="at-knob"></span></span></button>`;
    return `<div class="card" id="drv-files"><h2>Photos, videos and recordings</h2><div class="hint" id="drv-mline" role="status">${status() || 'Looking…'}</div>
      <div style="margin-top:9px">${sw('drv-big', s.big !== false, 'Copy videos and recordings too', 'They are large and use your Google storage')}
      ${s.big !== false && navigator.connection && 'type' in navigator.connection ? sw('drv-cell', s.cell === true, 'Also on mobile data', 'Off: large files wait for Wi-Fi') : ''}</div>
      <p class="hint" style="margin-top:9px">To remove a photo everywhere, delete it in Daylog. A file you delete in Drive is copied there again while a device still has it.</p></div>`;
  }
  document.addEventListener('click', ev => {
    const t = ev.target.closest && ev.target.closest('#drv-big, #drv-cell, [data-mget]'); if (!t) return;
    if (t.dataset.mget) { ev.preventDefault(); if (t.disabled) return; t.disabled = true; t.textContent = 'Fetching…'; fetchOne(t.dataset.mget).then(ok => { if (!ok && t.isConnected) screens(); }); return; }
    if (t.id === 'drv-big') patch({ big: S().big === false }); else patch({ cell: S().cell !== true });
    w.Drive._t.paintMedia(true); kick();
  });
  const CLOUD = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#8a93a8" fill-opacity=".22"/><path d="M76 78H50a18 18 0 1 1 17-23h6a11.500 11.500 0 0 1 3 23Z" fill="none" stroke="#8a93a8" stroke-width="4" stroke-linejoin="round"/></svg>');
  function getHTML(r) {   // the button on a file that is not here yet
    const x = C && C.rows.get(r.id), p = C && C.pct.get(r.id), on = C && C.want.has(r.id), lost = x && !C.inDrive(x);
    return `<button class="btn btn-primary btn-sm" data-mget="${escapeHtml(r.id)}"${on || lost ? ' disabled' : ''}>${lost ? 'Not in your Drive any more' : on ? 'Fetching' + (p ? ' ' + Math.floor(p * 100) + '%' : '…') : 'Get it from Google Drive' + (r.size ? ' · ' + fmtBytes(r.size) : '')}</button>`;
  }
  function paintGets() { document.querySelectorAll('[data-mget]').forEach(b => { const r = _media.get(b.dataset.mget) || _recs.get(b.dataset.mget); if (r && r.cloud) b.outerHTML = getHTML(r); }); }
  /* The list of files for the Sheet. */
  function sheetRows() {
    if (!C) return [['date']];
    const kind = { photo: 'Photo', video: 'Video', voice: 'Voice note', rec: 'Recording' }, hm = t => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
    return [['date', 'time', 'kind', 'title', 'length', 'file']].concat([...C.rows.values()].filter(C.inDrive).sort((a, b) => a.m.d < b.m.d ? -1 : a.m.d > b.m.d ? 1 : (a.m.ts || 0) - (b.m.ts || 0) || (a.id < b.id ? -1 : 1))
      .map(r => [r.m.d, r.m.ts ? hm(r.m.ts) : '', kind[r.m.k], r.m.ti || r.m.cp || '', r.m.du ? fmtClipLen(r.m.du) : '', 'https://drive.google.com/file/d/' + r.f + '/view']));
  }

  Object.assign(w.DriveMedia, {
    can, prepare, kick, touched, removed, shared, wipe, paintGets, ghosts, noGhosts, fetchOne, cardHTML, status, getHTML, sheetRows, CLOUD, on: () => !!C && w.Drive.on(),
    index: () => { if (C) pubbed = C.news(); return C ? C.index() : []; }, keep: async l => { const n = await C.keep(l); if (n) dirty = true; return n; },   // dirty: the next look brings it to the photos themselves
    counts: () => C && C.counts(),
    off() { clearTimeout(dirtyT); clearTimeout(pubT); pubT = null; noGhosts(); dirty = true; return wipe().then(() => { try { refreshMediaSlots(); recRefresh(); } catch (e) {} }); },
  });
  Object.assign(w.DriveMedia._t, { env, drive, local, rows: rowStore, fileName, core: () => C, lane: () => lane, big });
})();
