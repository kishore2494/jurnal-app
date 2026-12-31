/* Daylog — async tests for photos & voice notes (v251).

   tests/unit.js is synchronous, so everything that touches IndexedDB, FileReader or the
   recorder was only ever tested by putting records straight into _media. That proved the
   rendering and nothing about whether a photo actually survives. This suite drives the real
   functions against a small in-memory IndexedDB that can be told to fail the way a full phone
   fails: the request SUCCEEDS and the transaction then aborts with QuotaExceededError.

   jsdom has no IndexedDB, and fake-indexeddb clones values with Node's structuredClone, which
   cannot clone jsdom's Blob — so the shim stores values by reference. It is only as faithful
   as the behaviours the app relies on: keyPath stores, put/delete/getAll, transaction
   complete/error/abort, and deleteDatabase.

   Run by tools/run-unit-tests.mjs after the synchronous suite; returns a Promise of
   { pass, fail, results }. */
(async function () {
  const R = []; let pass = 0, fail = 0;
  const ok = (name, cond, got) => {
    if (cond) { pass++; R.push('PASS ' + name); }
    else { fail++; R.push('FAIL ' + name + (got !== undefined ? ' → got ' + JSON.stringify(got) : '')); }
  };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  // wait for an async chain started by a click, up to a limit (a fixed sleep flakes on a busy machine)
  const until = async (f, ms = 2000) => { const t0 = Date.now(); while (!f() && Date.now() - t0 < ms) await sleep(5); };
  const T = todayStr();

  /* ---------- the shim ---------- */
  const shim = { dbs: new Map(), failNext: null, opens: 0 };
  const later = f => setTimeout(f, 0);
  function req() { return { onsuccess: null, onerror: null, result: undefined, error: null }; }
  function makeDB(name) {
    const stores = new Map();
    const db = {
      name, onversionchange: null,
      get objectStoreNames() { return { contains: n => stores.has(n) }; },
      createObjectStore(n, opts) { const m = new Map(); m.keyPath = opts && opts.keyPath; stores.set(n, m); return { createIndex() {} }; },
      close() { db.closed = true; },
      transaction(n, mode) {
        const data = stores.get(n);
        const tx = { oncomplete: null, onerror: null, onabort: null, error: null };
        const ops = [];
        const failWith = shim.failNext; shim.failNext = null;
        tx.objectStore = () => ({
          put(v, key) { const r = req(), k = data.keyPath ? v[data.keyPath] : key; ops.push(() => { data.set(k, v); r.result = k; }); ops.push(r); return r; },
          delete(k) { const r = req(); ops.push(() => { data.delete(k); }); ops.push(r); return r; },
          get(k) { const r = req(); ops.push(() => { r.result = data.get(k); }); ops.push(r); return r; },
          clear() { const r = req(); ops.push(() => { data.clear(); }); ops.push(r); return r; },
          getAllKeys() { const r = req(); ops.push(() => { r.result = [...data.keys()]; }); ops.push(r); return r; },
          getAll() { const r = req(); ops.push(() => { r.result = [...data.values()]; }); ops.push(r); return r; },
        });
        later(() => {
          const snapshot = new Map(data);
          for (let i = 0; i < ops.length; i += 2) { ops[i](); const r = ops[i + 1]; r.onsuccess && r.onsuccess({ target: r }); }
          if (failWith) {
            // the requests "succeeded"; the transaction now aborts and nothing is kept
            data.clear(); snapshot.forEach((v, k) => data.set(k, v));
            tx.error = { name: failWith, message: failWith };
            tx.onabort && tx.onabort();
            return;
          }
          tx.oncomplete && tx.oncomplete();
        });
        return tx;
      },
    };
    return { db, stores };
  }
  const fakeIDB = {
    open(name) {
      const r = req(); r.onupgradeneeded = null; shim.opens++;
      later(() => {
        let e = shim.dbs.get(name), fresh = false;
        if (!e) { e = makeDB(name); shim.dbs.set(name, e); fresh = true; }
        e.db.closed = false;
        r.result = e.db;
        if (fresh && r.onupgradeneeded) r.onupgradeneeded();
        r.onsuccess && r.onsuccess();
      });
      return r;
    },
    deleteDatabase(name) {
      const r = req();
      later(() => { shim.dbs.delete(name); r.onsuccess && r.onsuccess(); });
      return r;
    },
  };

  // jsdom has no object URLs; the app only needs a string back.
  const urlC = URL.createObjectURL, urlR = URL.revokeObjectURL;
  URL.createObjectURL = () => 'blob:test'; URL.revokeObjectURL = () => {};
  const idbSnap = window.indexedDB, capSnap = window.Capacitor, confSnap = window.confirm;
  const notesSnap = localStorage.getItem('dp.notes');
  window.indexedDB = fakeIDB;
  _mediaDbP = null; _mediaReady = false; _media.clear();
  const rec = (id, ctx, kind, extra) => Object.assign({ id, kind: kind || 'photo', mime: kind === 'voice' ? 'audio/webm' : 'image/jpeg',
    blob: new Blob(['abc']), day: T, ctx, ts: Date.now(), size: 3 }, extra || {});
  const reread = async () => { _media.clear(); await mediaLoad(); };

  try {
    await mediaLoad();
    ok('media loads from an empty database', _mediaReady && _media.size === 0);

    /* ---- add / quota / delete ---- */
    ok('mediaAdd saves', (await mediaAdd(rec('a1', 'log'))) === true && _media.has('a1'));
    await reread();
    ok('…and it is really in the database', _media.has('a1'));
    shim.failNext = 'QuotaExceededError';
    ok('a full phone is reported as NOT saved', (await mediaAdd(rec('a2', 'log'))) === false && !_media.has('a2'));
    await reread();
    ok('…and nothing half-written is left behind', !_media.has('a2') && _media.has('a1'));
    ok('mediaDelete removes', (await mediaDelete('a1')) === true && !_media.has('a1'));
    await reread();
    ok('…from the database too', !_media.has('a1'));

    /* ---- a caption typed just before Delete must not resurrect the photo ---- */
    await mediaAdd(rec('c1', 'log'));
    mediaSaveCaption('c1', 'about to delete');
    await mediaDelete('c1');
    await sleep(500);
    await reread();
    ok('a pending caption save does not bring a deleted photo back', !_media.has('c1'));
    await mediaAdd(rec('c2', 'log')); await mediaAdd(rec('c3', 'log'));
    mediaSaveCaption('c2', 'first'); mediaSaveCaption('c3', 'second');
    await sleep(500); await reread();
    ok('editing a second caption does not drop the first', _media.get('c2').caption === 'first' && _media.get('c3').caption === 'second');
    await mediaDelete(['c2', 'c3']);

    /* ---- WebKit: a blob read from storage is copied before it is stored again (ownBlobs; the real loss shows only in tests/photo-keep.mjs) ---- */
    {
      const bytes = window.blobBytes, dead = new Set(), text = async b => new TextDecoder().decode(new Uint8Array(await bytes(b)));
      window.blobBytes = b => dead.has(b) ? Promise.reject(Object.assign(new Error('gone'), { name: 'NotFoundError' })) : bytes(b);
      const disk = async id => (await mediaReadAll()).find(r => r.id === id);
      try {
        const old = new Blob(['big-1'], { type: 'image/webp' }), th = new Blob(['small-1'], { type: 'image/webp' });
        await mediaAdd(rec('w1', 'log', 'photo', { blob: old, thumb: th })); await reread();
        let r = _media.get('w1'); await mediaResave(r);
        ok('not WebKit: nothing is copied', r.blob === old && r.thumb === th);
        _webkit = true; r = _media.get('w1'); await mediaResave(r);
        ok('WebKit: a photo that was not read from storage is not copied', r.blob === old);
        await reread(); r = _media.get('w1'); r.caption = 'Lake'; mediaUrl(r, 'f'); mediaUrl(r, 't'); await mediaResave(r);
        const d = await disk('w1');
        ok('WebKit: a stored photo gets a copy of its bytes', d.blob !== old && d.thumb !== th && await text(d.blob) === 'big-1' && await text(d.thumb) === 'small-1' && d.blob.type === 'image/webp' && d.caption === 'Lake', [d.caption, d.blob && d.blob.size]);
        ok('…the screens use the copy too, with new addresses', _media.get('w1').blob === d.blob && !_mediaUrls.has('w1:f') && !_mediaUrls.has('w1:t'));
        // deleted while it was copied
        await mediaAdd(rec('w2', 'log', 'photo')); await reread(); const w2 = _media.get('w2'), p = mediaResave(w2); _media.delete('w2'); await mediaWrite(s => s.delete('w2'));
        ok('WebKit: deleted while it was copied: it stays deleted', (await p) === false && !(await disk('w2')));
        await mediaAdd(rec('w5', 'log', 'photo')); await reread(); const p5 = mediaResave(_media.get('w5')), d5 = mediaDelete('w5'); await Promise.all([p5, d5]);
        ok('…and a delete that is under way at the same time wins', !_media.has('w5') && !(await disk('w5')));
        // a small picture that is lost already
        await mediaAdd(rec('w3', 'log', 'photo', { blob: new Blob(['big-3']), thumb: new Blob(['small-3']) })); await reread(); r = _media.get('w3'); dead.add(r.thumb); await mediaResave(r);
        ok('WebKit: a lost small picture does not stop the save, the photo is shown instead', !('thumb' in r) && await text(r.blob) === 'big-3');
        // a photo that is lost already
        await mediaAdd(rec('w4', 'log', 'photo')); await reread(); r = _media.get('w4'); dead.add(r.blob); let why = ''; await mediaResave(r).catch(e => { why = e.name; });
        ok('WebKit: a photo that cannot be read is not stored over', why === 'NotFoundError' && !!(await disk('w4')));
      } finally { _webkit = false; window.blobBytes = bytes; await mediaDelete(['w1', 'w3', 'w4']); }
    }

    /* ---- backup round trip ---- */
    await mediaAdd(rec('b1', 'log', 'photo', { caption: 'lake', w: 10, h: 8, thumb: new Blob(['t']) }));
    await mediaAdd(rec('b2', 'note:nZ', 'voice', { dur: 4200 }));
    const bk = await mediaForBackup();
    ok('the backup carries every item', bk.items.length === 2 && bk.skipped === 0, bk.items.length);
    ok('…as valid items', bk.items.every(mediaItemValid));
    await mediaWipe();
    ok('delete-everything empties the store', _media.size === 0 && !shim.dbs.has(MEDIA_DB));
    const r1 = await mediaRestore(bk.items);
    ok('restore brings them back', r1.added === 2 && _media.has('b1') && _media.has('b2'), r1);
    ok('…with caption, size and duration', _media.get('b1').caption === 'lake' && _media.get('b1').w === 10 && _media.get('b2').dur === 4200);
    const r2 = await mediaRestore(bk.items);
    ok('restoring the same backup twice adds nothing', r2.added === 0 && r2.had === 2, r2);
    const r3 = await mediaRestore([{ id: 'x/y', kind: 'photo', day: T, ctx: 'log', data: 'AAAA' }, null]);
    ok('a damaged item is skipped, not written', r3.bad === 2 && r3.added === 0, r3);

    /* ---- media whose note is gone ---- */
    localStorage.setItem('dp.notes', '[]');
    ok('note media with no note is listed as unattached', mediaOrphanCtxs().includes('note:nZ'));
    show('notes');
    ok('…and the Notes screen shows it', !!document.querySelector('#s-notes [data-orphan-note="nZ"]'));
    document.querySelector('#s-notes [data-orphan-note="nZ"]').click();
    ok('"Make it a note again" fixes it', !mediaOrphanCtxs().includes('note:nZ') && DB.notes().some(n => n.id === 'nZ'));

    /* ---- deleting a note: media first, so a failure leaves the note to retry from ---- */
    window.confirm = () => true;
    show('notes');
    shim.failNext = 'UnknownError';
    document.querySelector('#s-notes [data-delnote="nZ"]').click();
    await sleep(30);
    ok('if its media cannot be deleted, the note stays', DB.notes().some(n => n.id === 'nZ') && _media.has('b2'));
    show('notes');
    document.querySelector('#s-notes [data-delnote="nZ"]').click();
    await until(() => !DB.notes().some(n => n.id === 'nZ'));
    ok('…and when it can, both go', !DB.notes().some(n => n.id === 'nZ') && !_media.has('b2'));

    /* ---- what goes into an export ---- */
    window.Capacitor = { Plugins: { DaylogShare: { shareImage() {} } } };      // an old build: no file writer
    let ex = await mediaForExport();
    ok('an old build leaves photos out of a copy-paste backup, and says so', ex.items.length === 0 && /Play Store/.test(ex.note), ex.note);
    window.Capacitor = capSnap;
    if (window.Capacitor === undefined) delete window.Capacitor;
    const big = _media.get('b1'), sz = big.size; big.size = 40 * 1048576;
    window.confirm = () => false;
    ex = await mediaForExport();
    ok('a very large backup asks first, and Cancel leaves the photos out', ex.items.length === 0 && /WITHOUT/.test(ex.note), ex.note);
    window.confirm = () => true;
    ex = await mediaForExport();
    ok('…and OK includes them', ex.items.length === 1 && !ex.note);
    big.size = sz;

    /* ---- the recorder ---- */
    let gum = 0, gumArgs = null, mrOpts = null;
    const stopped = [];
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: {
      getUserMedia: (c) => { gum++; gumArgs = c; return new Promise(r => setTimeout(() => r({ getTracks: () => [{ stop() { stopped.push(1); } }] }), 20)); } } });
    class FakeMR {
      constructor(stream, opts) { this.state = 'inactive'; this.mimeType = 'audio/webm;codecs=opus'; mrOpts = opts; }
      static isTypeSupported(m) { return m === 'audio/webm;codecs=opus'; }
      start() { this.state = 'recording'; }
      stop() { this.state = 'inactive'; if (this.ondataavailable) this.ondataavailable({ data: new Blob(['x'.repeat(200)]) }); setTimeout(() => this.onstop && this.onstop(), 0); }
    }
    const mrSnap = window.MediaRecorder; window.MediaRecorder = FakeMR;
    voiceStart('log', T); voiceStart('log', T);                  // a fast double-tap
    await until(() => !!_rec); await sleep(20);
    ok('a double-tap on Record opens the microphone once', gum === 1 && !!_rec, gum);
    ok('…and nothing is busy-reloadable while it records', mediaBusyNow());
    ok('voice is recorded in mono (v252)', !!gumArgs && gumArgs.audio && gumArgs.audio.channelCount === 1, gumArgs);
    ok('…at 24 kbps, not 32', !!mrOpts && mrOpts.audioBitsPerSecond === 24000, mrOpts);
    _rec.t0 = Date.now() - 3000;
    voiceStop(false);
    await until(() => [..._media.values()].filter(r => r.kind === 'voice').length === 1 && !mediaBusyNow());
    const v1 = [..._media.values()].filter(r => r.kind === 'voice');
    ok('Stop saves the voice note with its length', v1.length === 1 && v1[0].dur >= 2900 && v1[0].ctx === 'log', v1.map(r => r.dur));
    ok('…and releases the microphone', stopped.length === 1 && !_rec && !mediaBusyNow());

    voiceStart('log', T); await until(() => !!_rec);
    const r0 = _rec; r0.t0 = Date.now() - 2000;
    r0.mr.stop();                                                // the recorder stops BY ITSELF
    await until(() => [..._media.values()].filter(r => r.kind === 'voice').length === 2 && !_rec);
    const v2 = [..._media.values()].filter(r => r.kind === 'voice' && r.id !== v1[0].id);
    ok('a recorder that stops on its own still saves, with a duration', v2.length === 1 && v2[0].dur >= 1900, v2.map(r => r.dur));
    ok('…and its timers are cleared', !_rec);

    voiceStart('note:new', T); await until(() => !!_rec);
    const nBefore = DB.notes().length;
    voiceStop(true);
    await until(() => !_rec && !mediaBusyNow()); await sleep(20);
    ok('Discard saves nothing and makes no note', DB.notes().length === nBefore && [..._media.values()].filter(r => r.kind === 'voice').length === 2);

    voiceStart('note:new', T); await until(() => !!_rec);
    _rec.t0 = Date.now() - 1500;
    voiceStop(false); await until(() => DB.notes().length === nBefore + 1 && !mediaBusyNow());
    const nn = DB.notes()[0];
    ok('a voice note from Notes becomes a new note holding it', DB.notes().length === nBefore + 1 && mediaList('note:' + nn.id, null).length === 1);

    voiceStart('log', addDays(T, -1)); await until(() => !!_rec);
    _rec.t0 = Date.now() - 1500;
    logDate = T; renderToday();                                  // switching day mid-recording
    await until(() => !_rec && [..._media.values()].filter(r => r.kind === 'voice').some(r => r.day === addDays(T, -1)));
    ok('switching the Log to another day saves the recording to the day it began', !_rec && [..._media.values()].some(r => r.kind === 'voice' && r.day === addDays(T, -1)));

    window.MediaRecorder = mrSnap;

    /* ---- v252: shrinking photos saved before the better compression ----
       jsdom cannot decode an image, so the encoder is replaced; what is under test is which
       photos are touched, what is kept, and what happens when the phone fills up. */
    await mediaWipe(); await mediaLoad();
    const encSnap = window.mediaPhotoBlobs;
    const webp = n => new Blob(['RIFF' + 'w'.repeat(n - 4)], { type: 'image/webp' });   // RIFF: a WebP's first bytes
    window.mediaPhotoBlobs = async (b) => {
      if (b.size === 777) throw new Error('decode');                       // an image that will not decode
      const n = b.size === 999 ? 900 : 400;                                // 999 → 950 in all: under 10% smaller, so kept
      return { blob: webp(n), thumb: webp(50), mime: 'image/webp', w: 1440, h: 1080, size: n + 50 };
    };
    await mediaAdd(rec('s1', 'log', 'photo', { blob: new Blob(['j'.repeat(1000)], { type: 'image/jpeg' }), size: 1000, caption: 'keep me' }));
    await mediaAdd(rec('s2', 'log', 'photo', { blob: new Blob(['j'.repeat(999)], { type: 'image/jpeg' }), size: 999 }));
    await mediaAdd(rec('s3', 'log', 'photo', { blob: new Blob(['j'.repeat(777)], { type: 'image/jpeg' }), size: 777 }));
    await mediaAdd(rec('s4', 'log', 'photo', { enc: MEDIA_ENC, size: 3 }));
    await mediaAdd(rec('s5', 'log', 'voice'));
    ok('only older photos are offered for shrinking', mediaShrinkCount() === 3, mediaShrinkCount());
    const steps = [];
    const sr = await mediaShrinkAll(r => steps.push(r.done));
    ok('shrinking reports what it did', sr.total === 3 && sr.done === 3 && sr.changed === 1 && sr.saved === 550, sr);
    ok('…and counts up as it goes', steps.join() === '1,2,3', steps);
    await reread();
    const s1 = _media.get('s1');
    ok('a shrunk photo is replaced, keeping its caption', s1.mime === 'image/webp' && s1.size === 450 && s1.w === 1440 && s1.caption === 'keep me', s1);
    ok('a photo that would barely shrink is left as it was', _media.get('s2').size === 999 && _media.get('s2').mime === 'image/jpeg');
    ok('a photo that cannot be decoded is left as it was', _media.get('s3').size === 777);
    ok('…and none of them is offered again', mediaShrinkCount() === 0 && ['s1', 's2', 's3'].every(id => _media.get(id).enc === MEDIA_ENC));
    ok('newer photos and voice notes are untouched', _media.get('s4').size === 3 && !_media.get('s5').enc);
    ok('running it again does nothing', (await mediaShrinkAll()).total === 0);
    ok('nothing is left busy afterwards', !mediaBusyNow());

    await mediaAdd(rec('s6', 'log', 'photo', { blob: new Blob(['j'.repeat(1000)]), size: 1000 }));
    await mediaAdd(rec('s7', 'log', 'photo', { blob: new Blob(['j'.repeat(1000)]), size: 1000 }));
    shim.failNext = 'QuotaExceededError';
    const sf = await mediaShrinkAll();
    ok('a full phone stops the shrink and says so', sf.full === true && sf.done === 0, sf);
    await reread();
    ok('…leaving the photo it was on exactly as it was', _media.get('s6').size === 1000 && _media.get('s7').size === 1000 && mediaShrinkCount() === 2);
    await mediaShrinkAll();
    ok('…and it finishes once there is room', mediaShrinkCount() === 0);

    /* v253: a photo deleted while the shrink is on it stays deleted (independent review) */
    const enc1 = window.mediaPhotoBlobs; let gate = null;
    window.mediaPhotoBlobs = async (b) => { await new Promise(r => { gate = r; }); return enc1(b); };
    await mediaAdd(rec('s8', 'log', 'photo', { blob: new Blob(['j'.repeat(1000)]), size: 1000 }));
    await mediaAdd(rec('s9', 'log', 'photo', { blob: new Blob(['j'.repeat(1000)]), size: 1000 }));
    const mwSnap = window.mediaWrite, puts = [];
    window.mediaWrite = fn => mwSnap(st => fn({ put: r => { puts.push(r.id); return st.put(r); }, delete: id => st.delete(id) }));
    const run = mediaShrinkAll(); await sleep(5);              // s8 is being re-encoded
    const again = await mediaShrinkAll();
    ok('a second Shrink while one runs says it is busy, not "already small"', again.busy === true && again.total === 0, again);
    ok('…and the Storage page, drawn again meanwhile, shows the running shrink', /id="st-shrink" disabled>Shrinking 0 of 2/.test(storagePageHTML()));
    await mediaDelete(['s8']);
    gate(); await sleep(5); gate();
    await run; await reread();
    window.mediaWrite = mwSnap;
    ok('a photo deleted while it was being shrunk stays deleted', !_media.has('s8'), [..._media.keys()]);
    ok('…and is never written back, not even for a moment (an app kill then would resurrect it)', !puts.includes('s8') && puts.includes('s9'), puts);
    ok('…and the next one is still shrunk', _media.get('s9').enc === MEDIA_ENC && _media.get('s9').size === 450);
    window.mediaPhotoBlobs = async (b) => { if (b.size === 1001) mediaDelete(['s10']); return enc1(b); };   // delete queued just before the put
    await mediaAdd(rec('s10', 'log', 'photo', { blob: new Blob(['j'.repeat(1001)]), size: 1001 }));
    await mediaShrinkAll(); await reread();
    ok('…even when the delete was queued just before the smaller copy was saved', !_media.has('s10'), [..._media.keys()]);
    window.mediaPhotoBlobs = enc1;
    await mediaAdd(rec('s11', 'log', 'photo', { blob: new Blob(['j'.repeat(1000)]), size: 1000 }));
    shim.failNext = 'UnknownError';
    const sx = await mediaShrinkAll();
    ok('a storage error that is not "full" is reported as a failure, not as success', sx.failed === true && sx.full === false, sx);
    await mediaShrinkAll();
    window.mediaPhotoBlobs = encSnap;

    /* the backup keeps which encoder made a photo, and a WebP thumbnail comes back as WebP */
    const bk2 = await mediaForBackup();
    const it1 = bk2.items.find(x => x.id === 's1');
    ok('the backup records that a photo is already shrunk', it1 && it1.enc === MEDIA_ENC);
    await mediaWipe();
    await mediaRestore(bk2.items);
    ok('…so a restored photo is not shrunk a second time', _media.get('s1').enc === MEDIA_ENC && mediaShrinkCount() === 0);
    ok('a WebP thumbnail is restored as WebP', _media.get('s1').thumb.type === 'image/webp', _media.get('s1').thumb.type);
    ok('an old JPEG thumbnail is restored as JPEG', b64ImageMime('/9j/4AAQ') === 'image/jpeg' && b64ImageMime('UklGRiQ') === 'image/webp');

    /* v253: photos in a Write article */
    {
      const docsSnap = localStorage.getItem('dp.docs'), encW = window.mediaPhotoBlobs, supW = window.mediaSupported;
      window.mediaSupported = () => true;
      window.mediaPhotoBlobs = async () => ({ blob: new Blob(['RIFF' + 'w'.repeat(396)], { type: 'image/webp' }), thumb: new Blob(['RIFFtt']), mime: 'image/webp', w: 1280, h: 960, size: 406 });
      window.confirm = () => true;
      try {
        await mediaWipe(); await mediaLoad();
        localStorage.setItem('dp.docs', JSON.stringify([{ id: 'docW1', title: 'Trip', blocks: [{ id: 'bkA', t: 'p', text: 'We drove north.' }], created: T, updated: '' }]));
        curDoc = 'docW1'; show('write');
        const acts = [...document.querySelectorAll('#s-write [data-madd]')];
        ok('the article editor offers photo, video and gallery for THAT article, and a voice note', acts.map(b => b.dataset.madd).join() === 'camera,video,gallery' && acts.every(b => b.dataset.mctx === 'doc:docW1')
          && document.querySelector('#s-write [data-mrec]').dataset.mctx === 'doc:docW1', acts.map(b => b.dataset.madd + '@' + b.dataset.mctx));
        _mediaTarget = { ctx: 'doc:docW1', day: T };
        await mediaTakeFiles([new File(['jpg1'], 'a.jpg', { type: 'image/jpeg' }), new File(['jpg2'], 'b.jpg', { type: 'image/jpeg' })]);
        let doc = DB.docs()[0];
        const pb = doc.blocks.filter(b => b.t === 'i');
        ok('two picked photos become two photo blocks after the text', doc.blocks.length === 3 && doc.blocks[0].id === 'bkA' && pb.length === 2 && pb.every(b => _media.get(b.mid) && _media.get(b.mid).ctx === 'doc:docW1'), doc.blocks);
        ok('…and show in the open editor at once', document.querySelectorAll('#s-write .blk-photo [data-mview]').length === 2);
        ok('…in a set the viewer pages through in block order', !!document.querySelector('#blk-list[data-mset]'));
        await reread();
        const bk = await mediaForBackup();
        ok('article photos are valid backup items', bk.items.filter(x => x.ctx === 'doc:docW1').length === 2 && bk.items.every(mediaItemValid));
        // delete one block: its photo goes too
        document.querySelector(`#s-write [data-blkdel="${pb[0].id}"]`).click(); await until(() => !DB.docs()[0].blocks.some(b => b.id === pb[0].id));
        doc = DB.docs()[0];
        ok('removing a photo block deletes its photo', !_media.has(pb[0].mid) && !doc.blocks.some(b => b.id === pb[0].id));
        // delete the other in the viewer: its block leaves the article
        await mediaConfirmDelete(pb[1].mid);
        doc = DB.docs()[0];
        ok('deleting an article photo in the viewer removes its block', !_media.has(pb[1].mid) && !doc.blocks.some(b => b.t === 'i') && doc.blocks.length === 1, doc.blocks);
        // a block whose photo is not on this phone (synced from another) says so and is left alone
        doc.blocks.push({ id: 'bkX', t: 'i', mid: 'not-here', text: '' }); localStorage.setItem('dp.docs', JSON.stringify([doc])); renderWrite();
        ok('a photo block from another phone says the photo is not here', /This photo is not on this phone/.test(document.getElementById('s-write').innerHTML));
        refreshMediaSlots();
        ok('…and is never pruned automatically', DB.docs()[0].blocks.some(b => b.id === 'bkX'));
        // deleting the article deletes its photos
        _mediaTarget = { ctx: 'doc:docW1', day: T }; await mediaTakeFiles([new File(['jpg3'], 'c.jpg', { type: 'image/jpeg' })]);
        ok('(a third photo for the delete test)', mediaList('doc:docW1', null).length === 1);
        document.getElementById('doc-del').click(); await until(() => !DB.docs().length);
        ok('deleting the article deletes its photos too', !DB.docs().length && !mediaList('doc:docW1', null).length && curDoc === null);
        // an article deleted on another phone: its photos are listed, and can come back as an article
        await mediaAdd(rec('wo1', 'doc:docGone', 'photo'));
        ok('photos of an article that is gone are listed as unattached', mediaOrphanCtxs().includes('doc:docGone'));
        navigateTo('notes');
        const btn = document.querySelector('[data-orphan-doc="doc:docGone"]');
        ok('…with "Make it an article again"', !!btn && /article again/.test(btn.textContent));
        btn.click();
        const rd = DB.docs().find(d => d.id === 'docGone');
        ok('…which brings back an article holding them', rd && rd.blocks.length === 1 && rd.blocks[0].t === 'i' && rd.blocks[0].mid === 'wo1' && !mediaOrphanCtxs().length);
      } finally {
        window.mediaPhotoBlobs = encW; window.mediaSupported = supW; window.confirm = confSnap; curDoc = null;
        if (docsSnap != null) localStorage.setItem('dp.docs', docsSnap); else localStorage.removeItem('dp.docs');
        await mediaWipe(); await mediaLoad();
      }
    }

    /* v253: backup and restore (independent review 3) */
    {
      const snaps = {}; ['dp.entries', 'dp.sampleMeta', 'dp.pomohist', 'dp.timelog', 'dp.health', 'dp.hapticsOff', 'dp.settings', 'dp.lastBackup', 'dp.reminders', 'dp.events'].forEach(k => { snaps[k] = localStorage.getItem(k); });
      const capSnap2 = window.Capacitor, rasSnap = window.mediaReadAll, pushSnap = window.pushState, pullSnap = window.pullState;
      try {
        // flags restore
        const vb = validateBackup({ hapticsOff: 1, nudgeOff: 1, entries: {} });
        ok('on/off choices (stored as 1) are accepted on restore', vb.ok && vb.keys.includes('hapticsOff') && vb.keys.includes('nudgeOff'), vb.keys);
        ok('…but a number where a collection belongs is still refused', !validateBackup({ entries: 5, notes: [] }).keys.includes('entries'));
        // sample rows never go into a backup
        localStorage.removeItem('dp.sampleMeta'); localStorage.setItem('dp.entries', JSON.stringify({ [T]: { mood: 7, journal: 'real', habits: {} } }));
        seedSampleData();
        const meta = JSON.parse(localStorage.getItem('dp.sampleMeta'));
        const bb = backupBlob().data;
        ok('a backup taken during the sample preview leaves the sample days out', meta.entries.length > 0 && meta.entries.every(d => !bb.entries[d] || !bb.entries[d].sample) && bb.entries[T] && bb.entries[T].journal === 'real');
        ok('…and the sample time blocks and pomodoro days', (bb.timelog || []).every(s => !s.sample) && (meta.pomo || []).every(d => !(bb.pomohist || {})[d]));
        // restore: no push over the Sheet, a pull instead; this install's sample markers dropped
        let pushed = 0, pulled = 0;
        window.pushState = () => { pushed++; }; window.pullState = () => { pulled++; };
        const st = DB.settings(); st.syncUrl = 'https://example.invalid/exec'; DB.saveSettings(st);
        window.confirm = () => true;
        const file = new File([JSON.stringify({ notes: [{ id: 'nR1', text: 'from backup', color: '', created: T }], hapticsOff: 1 })], 'b.json', { type: 'application/json' });
        let restored = null; importData(file, okk => { restored = okk; });
        await until(() => restored !== null);
        ok('restoring does not push the old file over the Sheet (it wiped newer data on other phones)', restored === true && pushed === 0, { pushed });
        ok('…it pulls first, so the normal merge decides what is newer', pulled === 1);
        ok('…restores the on/off choices', localStorage.getItem('dp.hapticsOff') === '1');
        ok('…and drops this install\'s sample markers, so "Clear sample" cannot delete restored days', localStorage.getItem('dp.sampleMeta') === null);
        // export: an empty in-memory list is checked against the database
        await mediaWipe(); await mediaLoad();
        await mediaAdd(rec('ex1', 'log', 'photo')); await mediaAdd(rec('ex2', 'log', 'voice'));
        _media.clear();                                           // as if the start-up read had failed
        const mx = await mediaForExport();
        ok('a backup still includes photos the start-up read missed', mx.items.length === 2, mx.items.length);
        _media.clear(); window.mediaReadAll = () => Promise.reject(new Error('io'));
        const my = await mediaForExport();
        ok('…and says so when the database cannot be read at all', my.items.length === 0 && my.skipped === -1, my);
        window.mediaReadAll = rasSnap; await mediaLoad();
        // the last reminder gone: native alarms are cancelled, without asking for permission
        const calls = []; let asked = 0;
        window.Capacitor = { Plugins: {
          LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => { asked++; return { display: 'granted' }; },
            getPending: async () => ({ notifications: [{ id: 1 }, { id: 2 }, { id: 750 }] }), cancel: async (o) => { calls.push(['cancel', o.notifications.map(n => n.id)]); }, schedule: async () => {} },
          FullScreenAlarm: { schedule: async (o) => { calls.push(['fs', o.alarms.length]); return {}; } } } };
        localStorage.setItem('dp.reminders', '[]'); localStorage.setItem('dp.events', '[]');
        setupReminders(); await sleep(20);
        ok('with no reminders left, their scheduled alarms are cancelled', calls.some(c => c[0] === 'cancel' && c[1].join() === '1,2') && calls.some(c => c[0] === 'fs' && c[1] === 0), calls);
        ok('…other features\' notifications are kept, and no permission is asked for', !calls.some(c => c[0] === 'cancel' && c[1].includes(750)) && asked === 0);
      } finally {
        window.Capacitor = capSnap2; window.mediaReadAll = rasSnap; window.pushState = pushSnap; window.pullState = pullSnap; window.confirm = confSnap;
        Object.keys(snaps).forEach(k => { if (snaps[k] != null) localStorage.setItem(k, snaps[k]); else localStorage.removeItem(k); });
        localStorage.removeItem('dp.notes');
      }
    }

    /* a restore of plans and gym days: what it brings back is stamped new, the rest loses its stamps */
    {
      const ks = ['dp.gym', 'dp.gymAt', 'dp.plans', 'dp.listAt', 'dp.listDel', 'dp.settings'];
      const sn = {}; ks.forEach(k => { sn[k] = localStorage.getItem(k); });
      const pushSnap = window.pushState, pullSnap = window.pullState, confSnap2 = window.confirm;
      try {
        window.pushState = () => {}; window.pullState = () => {}; window.confirm = () => true;
        localStorage.setItem('dp.gym', JSON.stringify({ [T]: { done: { 'day1/x': false, 'day1/y': true }, log: {} } }));
        localStorage.setItem('dp.gymAt', JSON.stringify({ [T]: { done: { 'day1/x': 5, 'day1/y': 5 } } }));
        localStorage.setItem('dp.plans', JSON.stringify([{ id: 'pR', name: 'R', items: [{ id: 'a', done: false }] }]));
        localStorage.setItem('dp.listAt', JSON.stringify({ plans: { pR: 5 }, planFields: { pR: 5 }, planItems: { pR: { a: 5 } } }));
        localStorage.setItem('dp.listDel', '{}');
        const t0 = Date.now();
        const file = new File([JSON.stringify({ _at: t0, gym: { [T]: { done: { 'day1/x': true, 'day1/y': true }, log: {} } },
          plans: [{ id: 'pR', name: 'R', items: [{ id: 'a', done: true }, { id: 'b', done: false }] }] })], 'b.json', { type: 'application/json' });
        let restored = null; importData(file, okk => { restored = okk; });
        await until(() => restored !== null);
        const ga = JSON.parse(localStorage.getItem('dp.gymAt') || '{}'), la = JSON.parse(localStorage.getItem('dp.listAt') || '{}');
        ok('a restore stamps the gym ticks it brings back, and drops the other gym stamps', restored === true && ((ga[T] || {}).done || {})['day1/x'] >= t0 && !('day1/y' in ((ga[T] || {}).done || {})), ga);
        ok('…and the plan steps it brings back, while the rest of the plan loses its stamps', ((la.planItems || {}).pR || {}).b >= t0 && !('a' in ((la.planItems || {}).pR || {})) && (la.planFields || {}).pR === 0, la);
      } finally {
        window.pushState = pushSnap; window.pullState = pullSnap; window.confirm = confSnap2;
        ks.forEach(k => { if (sn[k] != null) localStorage.setItem(k, sn[k]); else localStorage.removeItem(k); });
      }
    }

    /* the morning intention survives a backup and a restore: the day's three fields and the switch */
    {
      const ks = ['dp.entries', 'dp.intentcfg', 'dp.cfgAt', 'dp.settings', 'dp.touched', 'dp.sampleMeta'];
      const sn = {}; ks.forEach(k => { sn[k] = localStorage.getItem(k); });
      const pushSnap = window.pushState, pullSnap = window.pullState, confSnap3 = window.confirm;
      try {
        window.pushState = () => {}; window.pullState = () => {}; window.confirm = () => true;
        const D = addDays(T, -3);
        localStorage.setItem('dp.entries', JSON.stringify({ [D]: { intent: 'call the dentist', intentDone: 'partly', intentNote: 'left a message', habits: {}, updatedAt: new Date().toISOString(), fieldAt: { intent: 5, intentDone: 6, intentNote: 7 } },
          [addDays(T, -2)]: { mood: 7, intent: 'a walk', habits: {} } }));
        localStorage.setItem('dp.intentcfg', JSON.stringify({ on: true, asked: D }));
        const file = new File([JSON.stringify(Object.assign({ _at: Date.now() }, backupBlob().data))], 'b.json', { type: 'application/json' });
        localStorage.setItem('dp.entries', '{}'); localStorage.removeItem('dp.intentcfg');   // a new phone
        ok('(before the restore: nothing here, and the feature is off)', !intentOn() && !DB.entry(D));
        let restored = null; importData(file, okk => { restored = okk; });
        await until(() => restored !== null);
        ok('restore: the day comes back with its intention, answer and note', restored === true && JSON.stringify(intentOf(DB.entry(D))) === JSON.stringify({ text: 'call the dentist', done: 'partly', note: 'left a message' }), DB.entry(D));
        ok('…with the stamps it was saved with', JSON.stringify((DB.entry(D) || {}).fieldAt) === JSON.stringify({ intent: 5, intentDone: 6, intentNote: 7 }), (DB.entry(D) || {}).fieldAt);
        ok('…the switch comes back on, and the offer stays settled', intentOn() && intentCfg().asked === D, intentCfg());
        ok('…and a restored intention-only day is still not a logged day', contentDates().join() === addDays(T, -2), contentDates());
      } finally {
        window.pushState = pushSnap; window.pullState = pullSnap; window.confirm = confSnap3;
        ks.forEach(k => { if (sn[k] != null) localStorage.setItem(k, sn[k]); else localStorage.removeItem(k); });
        navigateTo('today');
      }
    }

    /* v253: native build 119 — notification taps applied at their own time; a dismissed share sheet is not a backup */
    {
      const capSnap3 = window.Capacitor, tlSnap = localStorage.getItem('dp.timelog'), lbSnap = localStorage.getItem('dp.lastBackup');
      let queue = [], legacy = '';
      const H = 3600000, t0 = Date.now() - 13 * H;
      const shareRes = { v: null };
      window.Capacitor = { Plugins: {
        DaylogTimer: { show: async () => ({}), hide: async () => ({}),
          consumeActions: async () => { const a = queue; queue = []; return { actions: a }; } },
        DaylogShare: { shareImage: async () => ({ ok: true }), saveTextFile: async () => ({ saved: false }), shareTextFile: async () => shareRes.v } } };
      try {
        localStorage.setItem('dp.timelog', JSON.stringify([{ id: 'nq1', act: 'work', start: t0, end: null, upd: t0 }]));
        queue = [{ action: 'stop', at: t0 + 9 * H }];                   // tapped 9 h in, app opened 13 h in
        await drainTimerAction();
        let b = DB.timelog().find(s => s.id === 'nq1');
        ok('a Stop tapped in the notification ends the block when it was tapped, not when the app opened', b.end === t0 + 9 * H, (b.end - t0) / H);
        localStorage.setItem('dp.timelog', JSON.stringify([{ id: 'nq2', act: 'work', start: t0, end: null, upd: t0 }]));
        queue = [{ action: 'resume', at: t0 + 4 * H }, { action: 'pause', at: t0 + 3 * H }];   // out of order on purpose
        await drainTimerAction();
        const L = DB.timelog();
        ok('Pause then Resume both apply, each at its own time — the paused hour is not counted', L.find(s => s.id === 'nq2').end === t0 + 3 * H && L.some(s => s.end == null && s.start === t0 + 4 * H && s.act === 'work'), L.map(s => [(s.start - t0) / H, s.end == null ? null : (s.end - t0) / H]));
        stopRunning();
        localStorage.setItem('dp.timelog', JSON.stringify([{ id: 'nq3', act: 'sleep', start: t0 + 10 * H, end: null, upd: t0 }]));
        queue = [{ action: 'stop', at: t0 + 9 * H }];                   // about an earlier block
        await drainTimerAction();
        ok('a tap older than the running block leaves it running', DB.timelog().find(s => s.id === 'nq3').end == null);
        stopRunning();
        // an older Play build: one untimed action
        delete window.Capacitor.Plugins.DaylogTimer.consumeActions;
        window.Capacitor.Plugins.DaylogTimer.consumeAction = async () => { const a = legacy; legacy = ''; return { action: a }; };
        localStorage.setItem('dp.timelog', JSON.stringify([{ id: 'nq4', act: 'work', start: t0, end: null, upd: t0 }]));
        legacy = 'stop'; await drainTimerAction();
        ok('an older native build (one untimed action) still works', DB.timelog().find(s => s.id === 'nq4').end != null);
        // share sheet
        localStorage.removeItem('dp.lastBackup');
        shareRes.v = { ok: true, chosen: false };
        let r = await saveFile('b.json', '{}', 'application/json');
        ok('a share sheet closed without picking an app is not a save', r === 'cancel' && !saveOk(r));
        shareRes.v = { ok: true, chosen: true, target: 'com.google.android.apps.docs' };
        r = await saveFile('b.json', '{}', 'application/json');
        ok('…picking an app is', r === 'shared' && saveOk(r));
        shareRes.v = { ok: true };                                       // an older build cannot tell
        ok('…and an older build that cannot tell keeps the old behaviour', (await saveFile('b.json', '{}', 'application/json')) === 'shared');
      } finally {
        window.Capacitor = capSnap3;
        if (tlSnap != null) localStorage.setItem('dp.timelog', tlSnap); else localStorage.removeItem('dp.timelog');
        if (lbSnap != null) localStorage.setItem('dp.lastBackup', lbSnap); else localStorage.removeItem('dp.lastBackup');
      }
    }

    /* Play build 121: the home-screen widget's one-tap mood, drained at launch and on return */
    {
      const capSnap4 = window.Capacitor, eSnap4 = localStorage.getItem('dp.entries'), obSnap4 = localStorage.getItem('dp.onboarded');
      const errSnap4 = localStorage.getItem('dp.errlog'), ob4 = document.getElementById('onboard'), obWas4 = ob4.classList.contains('on');
      let queue = [];
      const sent = [];
      window.Capacitor = { Plugins: { WidgetBridge: {
        update: async o => { sent.push(o); throw new Error('widget-refused'); },   // a refusal must not raise the crash sheet
        consumeActions: async () => { const a = queue; queue = []; return { actions: a }; } } } };
      try {
        localStorage.setItem('dp.onboarded', '1'); ob4.classList.remove('on');
        localStorage.removeItem('dp.errlog');
        flushAutosave();
        let n = Date.now(); if (todayStr(new Date(n - 10000)) !== todayStr(new Date(n))) { await sleep(11000); n = Date.now(); }
        const D = todayStr();
        const e = DB.entries(); delete e[D]; localStorage.setItem('dp.entries', JSON.stringify(e));
        navigateTo('settings');
        queue = [{ action: 'mood', mood: 9, at: n - 2000 }];
        await drainWidgetActions();
        ok('widget: a face tapped while the app was closed is saved when it opens', (DB.entry(D) || {}).mood === 9, DB.entry(D));
        ok('…the app opens on the Log, on today', document.getElementById('s-today').classList.contains('on') && logDate === D);
        ok('…the Log shows the mood just saved (no stale draft over it)', draft.mood === 9, draft.mood);
        const mmh = document.querySelector('#s-today .mm-card .mm-head');
        ok('…and the mood grid says the mood is saved, energy still to add', !!mmh && /Mood .+ saved/.test(mmh.textContent), mmh && mmh.textContent);
        ok('…says so in a short toast', /Mood saved/.test(document.getElementById('toast').textContent), document.getElementById('toast').textContent);
        ok('…and the queue is emptied, so a tap applies once', queue.length === 0);
        ok('every open refreshes the widget', sent.length > 0 && sent[sent.length - 1].mood === 9 && sent[sent.length - 1].day === D, sent[sent.length - 1]);
        await sleep(30);
        ok('a refused widget update never raises the crash sheet', !/widget-refused/.test(localStorage.getItem('dp.errlog') || ''), localStorage.getItem('dp.errlog'));

        // a return with nothing queued: no navigation, still a refresh
        navigateTo('settings'); const k = sent.length;
        await drainWidgetActions();
        ok('…a return with no taps stays where it was and only refreshes the widget', document.getElementById('s-settings').classList.contains('on') && sent.length > k);

        // an "open" tap (the widget's body) lands on the Log without saving anything
        const before = JSON.stringify(DB.entries());
        queue = [{ action: 'open', at: Date.now() }];
        await drainWidgetActions();
        ok('widget: tapping its body opens the Log and changes nothing', document.getElementById('s-today').classList.contains('on') && JSON.stringify(DB.entries()) === before);

        // not before onboarding: a mood saved under the welcome screen would skip it for good
        localStorage.removeItem('dp.onboarded'); ob4.classList.add('on');
        const e2 = DB.entries(); delete e2[D]; localStorage.setItem('dp.entries', JSON.stringify(e2));
        queue = [{ action: 'mood', mood: 3, at: Date.now() }];
        await drainWidgetActions();
        ok('widget: a tap during onboarding saves nothing, and is not kept for later', !DB.entry(D) && queue.length === 0, DB.entry(D));
        localStorage.setItem('dp.onboarded', '1'); ob4.classList.remove('on');

        // an older native build: a WidgetBridge with update() but no consumeActions
        delete window.Capacitor.Plugins.WidgetBridge.consumeActions;
        let threw = false; try { await drainWidgetActions(); } catch (x) { threw = true; }
        ok('…an older native build without consumeActions is left alone', !threw);
      } catch (err) {
        fail++; R.push('FAIL the widget block threw: ' + (err && err.stack || err));
      } finally {
        window.Capacitor = capSnap4;
        if (eSnap4 != null) localStorage.setItem('dp.entries', eSnap4); else localStorage.removeItem('dp.entries');
        if (obSnap4 != null) localStorage.setItem('dp.onboarded', obSnap4); else localStorage.removeItem('dp.onboarded');
        if (errSnap4 != null) localStorage.setItem('dp.errlog', errSnap4); else localStorage.removeItem('dp.errlog');
        if (obWas4) ob4.classList.add('on'); else ob4.classList.remove('on');
        navigateTo('today');
      }
    }

    // v253: "Push all to Sheet" sends every tab the Sheet has, Calendar events and articles included
    {
      const fSnap = window.fetch, setSnap = localStorage.getItem('dp.settings'), entSnap = localStorage.getItem('dp.entries'), sent = [];
      localStorage.setItem('dp.entries', JSON.stringify({ [T]: { mood: 6, habits: {} } }));
      window.fetch = (u, o) => { try { sent.push(JSON.parse(o.body).type); } catch (e) {} return Promise.resolve({ ok: true }); };
      try {
        const s = DB.settings(); s.syncUrl = 'https://example.invalid/exec'; DB.saveSettings(s);
        await resyncAll(); await sleep(2200);    // articles and the time log go out on a short debounce
        ok('Push all sends days, notes, reminders, the time log and the full state', ['entry', 'notes', 'reminders', 'timelog', 'state'].every(t => sent.includes(t)), [...new Set(sent)]);
        ok('…and Calendar events and Write articles, which it used to leave out', sent.includes('events') && sent.includes('docs'), [...new Set(sent)]);
      } finally {
        window.fetch = fSnap;
        if (setSnap != null) localStorage.setItem('dp.settings', setSnap); else localStorage.removeItem('dp.settings');
        if (entSnap != null) localStorage.setItem('dp.entries', entSnap); else localStorage.removeItem('dp.entries');
      }
    }
    /* ---- v254: memories — bulk import, videos, and what a backup carries ---- */
    {
      const docsSnap = localStorage.getItem('dp.docs'), metaWait = VIDEO_META_WAIT, photoRecSnap = window.mediaPhotoRecord;
      VIDEO_META_WAIT = 30;   // jsdom never decodes a video
      // jsdom has no image decoder; the photo path itself is tested above
      window.mediaPhotoRecord = async (f, ctx, day) => ({ id: mediaId(), kind: 'photo', mime: 'image/webp', blob: new Blob(['p']), day, ctx, ts: Date.now(), size: 1 });
      try {
        await mediaWipe(); await mediaLoad();
        localStorage.setItem('dp.docs', '[]');
        const mk = (name, type, when) => new File(['x'.repeat(10)], name, { type, lastModified: when });
        const d1 = new Date(2024, 4, 12, 9, 0).getTime(), d2 = new Date(2024, 4, 12, 20, 0).getTime(), d3 = new Date(2023, 11, 31, 23, 0).getTime();
        await memImportPrepare([mk('a.jpg', 'image/jpeg', d1), mk('b.mp4', 'video/mp4', d2), mk('c.jpg', 'image/jpeg', d3), mk('notes.txt', 'text/plain', d1)]);
        ok('import: files are grouped by the day each was taken, oldest first, and a non-media file is left out',
          !!_memImport && _memImport.groups.map(g => g.day + ':' + g.items.length).join() === '2023-12-31:1,2024-05-12:2', _memImport && _memImport.groups.map(g => g.day));
        await memImportRun();
        const ms = memSorted(memList());
        ok('…one memory per day, dated that day', ms.map(m => m.date).join() === '2024-05-12,2023-12-31', ms.map(m => m.date));
        ok('…holding an empty story block first, then its photo and video in the order they were taken', ms[0] && ms[0].blocks.map(b => b.t).join('') === 'piv' && ms[0].blocks[0].text === '', ms[0] && ms[0].blocks);
        const vid = ms[0] && memMedia(ms[0]).find(r => r.kind === 'video');
        ok('…the video kept as the file itself, stamped when it was taken', !!vid && vid.mime === 'video/mp4' && vid.size === 10 && vid.ts === d2 && vid.ctx === 'doc:' + ms[0].id, vid && { mime: vid.mime, ts: vid.ts });
        ok('…and it is really in the database', (await mediaReadAll()).some(r => r.kind === 'video'));
        const bk = await mediaForBackup();
        ok('a backup carries the photos and leaves the video out, and counts it', bk.items.length === 2 && bk.items.every(i => i.kind === 'photo') && bk.videos === 1, { n: bk.items.length, v: bk.videos });
        await mediaDelete(memMedia(ms[0]).concat(memMedia(ms[1])).filter(r => r.kind === 'photo').map(r => r.id));
        const ex2 = await mediaForExport();
        ok('with only videos on the phone, an export carries no media and reports no failure', ex2.items.length === 0 && ex2.skipped === 0 && !ex2.note, ex2);
        await memImportPrepare([mk('x.jpg', 'image/jpeg', d1), mk('y.jpg', 'image/jpeg', d3)]);
        _memImport.mode = 'one'; await memImportRun();
        ok('"All in one memory" makes one page, dated the first day', memList().length === 3 && memList().some(m => m.date === '2023-12-31' && m.blocks.map(b => b.t).join('') === 'pii'), memList().map(m => m.date + ':' + m.blocks.map(b => b.t).join('')));
        window.mediaPhotoRecord = async () => { throw new Error('unreadable'); };
        await memImportPrepare([mk('bad.jpg', 'image/jpeg', d1)]); await memImportRun();
        ok('an import whose every file fails leaves no empty memory behind', memList().length === 3, memList().length);
        window.confirm = () => true;
        curMem = ms[0].id; memEdit = true; show('memories');
        document.querySelector('#s-memories [data-mem-del]').click();
        for (let i = 0; i < 40 && memList().some(m => m.id === ms[0].id); i++) await sleep(25);
        ok('deleting a memory deletes its video too', !memList().some(m => m.id === ms[0].id) && !_media.has(vid.id));
      } finally {
        VIDEO_META_WAIT = metaWait; window.mediaPhotoRecord = photoRecSnap; window.confirm = confSnap;
        curMem = null; memEdit = false; _memImport = null;
        if (docsSnap != null) localStorage.setItem('dp.docs', docsSnap); else localStorage.removeItem('dp.docs');
      }
    }
    /* Timebox alarms ring for tomorrow's plan too (the Today / Tomorrow switch) */
    {
      const tbSnap = localStorage.getItem('dp.timebox'), capSnap3 = window.Capacitor;
      const sched = [];
      window.Capacitor = { Plugins: { LocalNotifications: { cancel: async () => {}, schedule: async (o) => { sched.push(...o.notifications); } } } };
      const TM = addDays(T, 1), atOf = (d, hm) => new Date(d + 'T' + hm + ':00').getTime();
      try {
        localStorage.setItem('dp.timebox', '[]');
        focusMode = 'timebox'; tbDay = 1; tbEdit = null; show('focus');
        document.getElementById('tb-label').value = 'Plan the week'; document.getElementById('tb-start').value = '08:00'; document.getElementById('tb-end').value = '09:00';
        document.getElementById('tb-alarm').checked = true;
        document.getElementById('tb-add').click();
        await until(() => sched.length > 0);
        ok('a block added on Tomorrow gets its alarm, at 08:00 tomorrow', sched.length === 1 && new Date(sched[0].schedule.at).getTime() === atOf(TM, '08:00') && /Plan the week/.test(sched[0].title), sched.map(n => [n.title, String(n.schedule.at)]));
        const b = DB.timebox()[0];
        tbEdit = b.id; renderFocus();
        document.getElementById('tb-e-start').value = '07:15';
        sched.length = 0; document.querySelector('[data-tb-save]').click();
        await until(() => sched.length > 0);
        ok('…and editing its start moves the alarm', sched.length === 1 && new Date(sched[0].schedule.at).getTime() === atOf(TM, '07:15'), sched.map(n => String(n.schedule.at)));
        // more future blocks than the 31 reserved ids: the soonest get them, whatever order they were added in
        const far = []; for (let i = 0; i < 31; i++) far.push({ id: 'f' + i, date: addDays(T, 20), start: '10:' + String(i).padStart(2, '0'), end: '11:00', label: 'far ' + i, alarm: true });
        localStorage.setItem('dp.timebox', JSON.stringify(far.concat([{ id: 'soon', date: TM, start: '06:00', end: '07:00', label: 'soon', alarm: true }])));
        sched.length = 0; await scheduleTimeboxAlarms();
        ok('with more than 31 future blocks, tomorrow\'s still rings (the furthest one misses out)', sched.length === 31 && sched.some(n => n.title === '📦 soon') && !sched.some(n => n.title === '📦 far 30'), sched.length);
        ok('…and every alarm id stays in the timebox range', sched.every(n => n.id >= 800 && n.id <= 830));
      } finally {
        window.Capacitor = capSnap3; if (window.Capacitor === undefined) delete window.Capacitor;
        focusMode = 'pomo'; tbDay = 0; tbEdit = null;
        if (tbSnap != null) localStorage.setItem('dp.timebox', tbSnap); else localStorage.removeItem('dp.timebox');
      }
    }
    /* ---- Focus space: Your photo, a restore, and the space following the screen ---- */
    {
      const fsSnap = localStorage.getItem('dp.focusspace'), touchSnap = localStorage.getItem('dp.touched'), photoRecSnap = window.mediaPhotoRecord;
      const pushSnap = window.pushState, pullSnap = window.pullState;
      // jsdom has no image decoder; the photo path itself is tested above
      window.mediaPhotoRecord = async (f, ctx, day) => ({ id: mediaId(), kind: 'photo', mime: 'image/webp', blob: new Blob(['p']), thumb: new Blob(['t']), day, ctx, ts: Date.now(), size: 1 });
      try {
        await mediaWipe(); await mediaLoad();
        localStorage.removeItem('dp.focusspace');
        await fsPhotoTake(new File(['x'], 'me.jpg', { type: 'image/jpeg' }));
        const c1 = fsCfg(), r1 = _media.get(c1.photo);
        ok('Your photo: stored like any photo, with ctx "focus", and made the scene', !!r1 && r1.ctx === 'focus' && r1.kind === 'photo' && c1.scene === 'photo', c1);
        await fsPhotoTake(new File(['y'], 'me2.jpg', { type: 'image/jpeg' }));
        const c2 = fsCfg(), mine = [..._media.values()].filter(r => r.ctx === 'focus');
        ok('…a new one replaces it: only one is kept', c2.photo !== c1.photo && !_media.has(c1.photo) && mine.length === 1 && mine[0].id === c2.photo);
        await reread();
        ok('…and it is really in the database', _media.has(c2.photo));
        const bk = await mediaForBackup();
        ok('…and rides the backup\'s photos', bk.items.length === 1 && bk.items[0].ctx === 'focus' && bk.items.every(mediaItemValid), bk.items.map(i => i.ctx));
        focusMode = 'space'; show('focus');
        ok('the space opens on Your photo', fsIsOpen() && _fs.scene === 'photo' && _fs.el.querySelector('.fs-scene-n').textContent === 'Your photo');
        _fs.el.querySelector('.fs-bar [data-fs-panel="scenes"]').click();
        ok('…with its moving-layer choices, and Change / Remove', _fs.el.querySelectorAll('[data-fs-layer]').length === FS_LAYERS.length && !!_fs.el.querySelector('[data-fs-photo]') && !!_fs.el.querySelector('[data-fs-photo-del]') && !_fs.el.querySelector('[data-fs-scene="photo"]').classList.contains('add'));
        _fs.el.querySelector('[data-fs-layer="snow"]').click();
        ok('…a layer picked for it is remembered and shown', fsCfg().photoLayer === 'snow' && _fs.fx.layer === 'snow');
        _fs.el.querySelector('[data-fs-photo-del]').click();
        await until(() => !fsCfg().photo);
        ok('Remove it: the photo is deleted and the space goes back to the library', fsCfg().photo === '' && ![..._media.values()].some(r => r.ctx === 'focus') && _fs.scene === 'library' && fsCfg().scene === 'library');
        fsClose();
        // a restored backup naming a photo this phone does not have
        localStorage.setItem('dp.focusspace', JSON.stringify({ scene: 'photo', photo: 'gone1' }));
        renderFocus();   // the Focus tab is still showing: it opens the space again
        ok('a saved Your photo that is not on this phone falls back to a photo scene', fsIsOpen() && _fs.scene === 'library');
        // something moving the app on underneath it (a widget or notification tap)
        navigateTo('today');
        await until(() => !fsIsOpen(), 2500);
        ok('the space closes itself when the app moves to another screen underneath', !fsIsOpen());
        // a backup file restores the choices
        window.pushState = () => {}; window.pullState = () => {}; window.confirm = () => true;
        localStorage.removeItem('dp.focusspace');
        const file = new File([JSON.stringify({ focusspace: { scene: 'forest', master: 0.3, muted: false, mixes: { forest: { birds: { on: true, v: 0.8 } } }, photo: '', photoLayer: 'rain' } })], 'b.json', { type: 'application/json' });
        let restored = null; importData(file, okk => { restored = okk; });
        await until(() => restored !== null);
        ok('restoring a backup file brings the Focus space choices back', restored === true && fsCfg().scene === 'forest' && fsCfg().master === 0.3 && fsMix(fsCfg(), 'forest').birds.v === 0.8 && !fsMix(fsCfg(), 'forest').wind.on, fsCfg());
      } finally {
        try { if (fsIsOpen()) fsClose(); } catch (e) {}
        window.mediaPhotoRecord = photoRecSnap; window.pushState = pushSnap; window.pullState = pullSnap; window.confirm = confSnap;
        if (fsSnap != null) localStorage.setItem('dp.focusspace', fsSnap); else localStorage.removeItem('dp.focusspace');
        if (touchSnap != null) localStorage.setItem('dp.touched', touchSnap); else localStorage.removeItem('dp.touched');
      }
    }
    /* ---- Focus space docked: sound, the moving layer and the wake lock follow the tab ---- */
    {
      const KEYS = ['dp.pomo', 'dp.focusspace', 'dp.pomohist', 'dp.pomomin', 'dp.timelog', 'dp.cfgAt', 'dp.touched'], snapK = {};
      KEYS.forEach(k => { snapK[k] = localStorage.getItem(k); });
      const AC0 = window.AudioContext, WL0 = Object.getOwnPropertyDescriptor(navigator, 'wakeLock'), GC0 = HTMLCanvasElement.prototype.getContext, fm0 = focusMode;
      const au = { made: 0 }, wl = { req: 0, rel: 0 };
      const nd = () => ({ connect() {}, disconnect() {}, start() {}, stop() {}, gain: { value: 0, setTargetAtTime() {} }, frequency: { value: 0 }, Q: { value: 0 }, threshold: { value: 0 }, knee: { value: 0 }, ratio: { value: 0 }, attack: { value: 0 }, release: { value: 0 } });
      function FakeAC() { au.made++; this.state = 'running'; this.currentTime = 0; this.sampleRate = 2000; this.destination = {}; }
      Object.assign(FakeAC.prototype, { resume() { this.state = 'running'; return Promise.resolve(); }, suspend() { this.state = 'suspended'; return Promise.resolve(); },
        createDynamicsCompressor: nd, createGain: nd, createBiquadFilter: nd, createOscillator: nd, createBufferSource: nd,
        createBuffer(ch, len) { const d = new Float32Array(len); return { getChannelData: () => d }; } });
      const grad = { addColorStop() {} }, ctx2d = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => grad), set: (o, k, v) => { o[k] = v; return true; } });
      const flush = () => new Promise(r => setTimeout(r, 0));
      const tap = el => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      const q = s => _fs && _fs.el.querySelector(s), sfx = () => document.getElementById('s-focus'), voices = () => Object.keys((_fsAu || {}).voices || {}).length;
      const spk = () => q('.fs-top [data-fs-mute]').getAttribute('aria-pressed');   // "Mute sounds" pressed = you hear nothing
      try {
        window.AudioContext = FakeAC; _fsAu = null; _fsArmed = false;
        Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: () => { wl.req++; return Promise.resolve({ release() { wl.rel++; return Promise.resolve(); }, addEventListener() {} }); } } });
        HTMLCanvasElement.prototype.getContext = function () { return ctx2d; };
        localStorage.setItem('dp.pomo', JSON.stringify({ cfg: Object.assign({}, POMO_DEFAULTS, { act: '' }), run: null, done: { d: todayStr(), n: 0 } }));
        fsSaveCfg(Object.assign(fsCfg(), { scene: 'ocean', mixes: {}, muted: false, view: 'space' }));   // Ocean pier: waves and wind, both made here
        navigateTo('today'); const mb0 = _mediaBusy; focusMode = null; navigateTo('focus'); await flush();
        ok('switching to the Focus tab starts no sound: no audio at all with no session running', fsIsOpen() && au.made === 0 && _fsAu === null && !_fs.audible && spk() === 'true', au);
        ok('…and holds no wake lock (docked with no session, the screen may sleep like on any tab)', wl.req === 0 && !_fs.wake);
        ok('…the Sounds panel says when sound plays', (tap(q('.fs-bar [data-fs-panel="sounds"]')), /during a focus session/.test(q('.fs-shint').textContent)));
        tap(q('.fs-bar [data-fs-panel="sounds"]'));
        fsFxLayer(_fs, 'rain');   // what the scene's picture load does (jsdom loads no images)
        const F1 = _fs;
        ok('…while its moving layer runs', !!F1.fx.raf);
        tap(q('[data-fsp="start"]')); await flush();
        ok('Start focus brings the scene\'s sounds in (the tap lets the browser play them)', F1.audible && au.made === 1 && voices() === 2 && spk() === 'false', voices());
        ok('…and holds the wake lock while the session runs', wl.req === 1 && !!F1.wake);
        const gen = _fsAu.gen;
        navigateTo('tasks'); await flush();
        ok('leaving the tab puts the space away: moving layer stopped, canvas freed', !fsIsOpen() && !F1.el.isConnected && F1.fx.raf === 0 && F1.fx.cv.width === 0);
        ok('…sound faded out to be suspended, wake lock let go', !F1.audible && _fsAu.gen > gen && wl.rel === 1 && !F1.wake);
        await new Promise(r => setTimeout(r, 520));
        ok('…and then suspended, its sounds stopped', _fsAu.ctx.state === 'suspended' && voices() === 0);
        ok('…while the session keeps running, as before', !!pomoState().run && !pomoState().run.paused);
        navigateTo('focus'); await flush();
        ok('coming back while the session runs brings the sound back (same context) and the wake lock', _fs.audible && au.made === 1 && _fsAu.ctx.state === 'running' && voices() === 2 && wl.req === 2);
        tap(q('[data-fsp="pause"]')); await flush();
        ok('pausing lets the sound go (it comes with a running session) and the wake lock', !_fs.audible && wl.rel === 2 && pomoState().run.paused && spk() === 'true');
        tap(q('.fs-top [data-fs-mute]')); await flush();
        ok('the speaker switches sound on by hand, even paused', _fs.audible && fsCfg().muted === false && spk() === 'false' && wl.req === 2);
        tap(q('.fs-mid [data-focusmode="pomo"]')); await flush();
        ok('Simple timer puts the space and its sound away', !fsIsOpen() && !!sfx().querySelector('.pomo-card') && !document.querySelector('.fspace'));
        tap(sfx().querySelector('.pomo-card [data-focusmode="space"]')); await flush();
        ok('…and on the space again, the sound you switched on comes back', fsIsOpen() && _fs.audible && au.made === 1);
        tap(q('.fs-top [data-fs-mute]')); await flush();
        ok('the speaker mutes again, remembered', !_fs.audible && fsCfg().muted === true && spk() === 'true');
        tap(q('[data-fsp="resume"]')); await flush();
        ok('muted, a running session stays silent (but keeps the screen on)', !!pomoState().run && !pomoState().run.paused && !_fs.audible && wl.req === 3);
        pomoReset(); await flush();
        navigateTo('today'); navigateTo('focus'); await flush();
        ok('nothing running and muted: the tab is silent, no wake lock', fsIsOpen() && !_fs.audible && !_fs.wake);
        const r0 = wl.req;
        tap(q('[data-fs-full]')); await flush();
        ok('full screen holds the wake lock even with no session', _fs.full && wl.req === r0 + 1 && !!_fs.wake);
        const sv = document.getElementById('savesheet'); if (sv && sv.classList.contains('on')) saveSheetClose();   // left by an earlier test: Back would close it first
        handleBack(); await flush();
        ok('…and back to docked lets it go', !_fs.full && !_fs.wake && wl.rel === wl.req, [_fs.full, !!_fs.wake, wl]);
        ok('every space put away gave back its app-update hold', (fsClose(), _mediaBusy === mb0), [_mediaBusy, mb0]);
      } finally {
        try { if (fsIsOpen()) fsClose(); } catch (e) {}
        window.AudioContext = AC0; if (AC0 === undefined) delete window.AudioContext;
        if (WL0) Object.defineProperty(navigator, 'wakeLock', WL0); else delete navigator.wakeLock;
        HTMLCanvasElement.prototype.getContext = GC0;
        _fsAu = null; _fsArmed = false; focusMode = fm0;
        KEYS.forEach(k => { if (snapK[k] != null) localStorage.setItem(k, snapK[k]); else localStorage.removeItem(k); });
        navigateTo('today');
      }
    }
    if (mrSnap === undefined) delete window.MediaRecorder;
    delete navigator.mediaDevices;
  } catch (e) {
    fail++; R.push('FAIL the async suite threw: ' + (e && e.stack || e));
  } finally {
    try { await mediaWipe(); } catch (e) {}
    window.confirm = confSnap;
    URL.createObjectURL = urlC; URL.revokeObjectURL = urlR;
    if (idbSnap === undefined) delete window.indexedDB; else window.indexedDB = idbSnap;
    _mediaDbP = null; _media.clear(); _mediaReady = false;
    if (notesSnap != null) localStorage.setItem('dp.notes', notesSnap); else localStorage.removeItem('dp.notes');
  }

  /* ---------- v257: Back in a browser / installed web app ----------
     The real session history, walked with history.back(): jsdom fires popstate for
     same-document entries the way a browser does, so this is the back gesture end to end. */
  {
    const ob = document.getElementById('onboard'), obWas = ob.classList.contains('on'), tSnap = window.toast;
    const on = id => document.getElementById('s-' + id).classList.contains('on');
    const exitOn = () => !!document.querySelector('#confirm-exit.on');
    const at = () => (history.state || {}).dlBack;
    const toasts = [];
    try {
      ob.classList.remove('on'); saveSheetClose(); shareSheetClose(); window.toast = m => toasts.push(m);
      document.body.click(); await sleep(10);   // a tap tops the guards up
      const len = history.length, top = at();
      ok('browser Back: Daylog sits on its top guard entry', typeof top === 'number' && top >= 3, history.state);
      navigateTo('settings'); settingsPage = 'data'; renderSettings();
      history.back(); await until(() => settingsPage === null, 1000);
      ok('browser Back leaves a Settings page for Settings home', on('settings') && settingsPage === null);
      ok('…by spending one guard, never adding one', history.length === len && at() === top - 1, [history.length, len, history.state]);
      openDrawer();
      history.back(); await until(() => !document.getElementById('drawer').classList.contains('on'), 1000);
      ok('browser Back closes the drawer', !document.getElementById('drawer').classList.contains('on') && on('settings'));
      history.back(); await until(() => on(defaultTab()), 1000);
      ok('browser Back from a tab goes to the home tab', on(defaultTab()));
      history.back(); await until(exitOn, 1000);
      ok('browser Back on the home tab asks before leaving', exitOn() && history.length === len);
      history.back(); await until(() => !exitOn(), 1000);
      ok('browser Back with the question open answers Stay', !exitOn());
      document.body.click(); await sleep(10);
      ok('a tap tops the guards back up, history the same length', at() === top && history.length === len, [history.state, history.length, len]);
      // jsdom's tab starts on Daylog, like a launch from the home-screen icon: nothing before it
      showExitConfirm(); document.querySelector('#confirm-exit [data-exit-yes]').click();
      await until(() => at() === 0, 1000); await sleep(20);
      ok('Exit with nothing before Daylog drops to its own entry and stays there', at() === 0 && !exitOn(), history.state);
      ok('…telling them one more Back closes it', toasts.some(m => /once more/.test(m)), toasts);
      document.body.click(); await sleep(10);
      ok('…and a tap instead re-arms it, without growing history', at() === top && history.length === len, [history.state, history.length, len]);
    } catch (e) {
      fail++; R.push('FAIL the browser-Back block threw: ' + (e && e.stack || e));
    } finally {
      window.toast = tSnap;
      if (obWas) ob.classList.add('on');
      const ce = document.getElementById('confirm-exit'); if (ce) ce.classList.remove('on');
      closeDrawer(); navigateTo('today');
    }
  }

  /* ---------- v324: "Alarms & reminders" allowed after the reminders were planned: planned again, once ---------- */
  {
    const capSnap = window.Capacitor, rSnap = window.refreshAlarmHealth, sSnap = window.setupReminders, hSnap = JSON.stringify(alarmHealth()); let plans = 0, now = false;
    try {
      window.Capacitor = { Plugins: { LocalNotifications: {} } }; window.setupReminders = () => { plans++; }; window.refreshAlarmHealth = async () => alarmHealth({ exactAllowed: now });
      alarmHealth({ exactAllowed: false }); await recheckAlarmHealth(); ok('alarms: still not allowed, nothing is planned again', plans === 0, plans);
      now = true; await recheckAlarmHealth(); ok('alarms: allowed on coming back, the plan is made again as exact', plans === 1, plans);
      await recheckAlarmHealth(); ok('alarms: …once', plans === 1, plans);
    } finally { window.Capacitor = capSnap; window.refreshAlarmHealth = rSnap; window.setupReminders = sSnap; alarmHealth(JSON.parse(hSnap)); }
  }

  /* ---------- review #3: the one-time notification ask, when Android says no ----------
     "Remind me" toasted "Reminder set" and spent dp.notifAsk even when the permission prompt was
     refused, so the "can't ring" card could never show. The real card, the real click handler. */
  {
    const capSnap = window.Capacitor, permSnap = _notifPerm, tSnap = window.toast, tourSnap = tourIdx;
    const ks = ['dp.entries', 'dp.reminders', 'dp.notifAsk', 'dp.onboarded'];
    const sn = ks.map(k => [k, localStorage.getItem(k)]);
    const toasts = [];
    let answer = 'denied', asked = 0;
    const LN = {
      requestPermissions: () => { asked++; return Promise.resolve({ display: answer }); },
      checkPermissions: () => Promise.resolve({ display: answer }),
      getPending: () => Promise.resolve({ notifications: [] }), cancel: () => Promise.resolve(),
      schedule: () => Promise.resolve(), registerActionTypes: () => Promise.resolve(), addListener: () => {},
    };
    const logRems = () => DB.reminders().filter(r => /^log my day$/i.test(String(r.label || '').trim()));
    const tap = async (which) => {
      toasts.length = 0; renderToday();
      const b = document.querySelector(`#notif-ask-slot [data-notif-ask="${which}"]`);
      if (!b) return false;
      b.click(); await until(() => toasts.length > 0); await sleep(20);
      return true;
    };
    try {
      window.Capacitor = { Plugins: { LocalNotifications: LN } }; window.toast = m => toasts.push(m);
      localStorage.setItem('dp.onboarded', '1'); localStorage.removeItem('dp.notifAsk'); tourIdx = -1;
      localStorage.setItem('dp.entries', JSON.stringify({ [T]: { mood: 7 } }));
      localStorage.setItem('dp.reminders', '[]');
      navigateTo('today'); _notifPerm = 'prompt';

      // Android's prompt refused
      ok('(the ask offers a reminder)', await tap('yes') || notifAskKind() === 'remind');
      ok('review #3: "Remind me" with notifications refused does not say "Reminder set"',
         asked > 0 && !toasts.some(m => /Reminder set/.test(m)) && toasts.some(m => /notifications are off/i.test(m)), toasts);
      ok('review #3: …and does not spend the one-time ask', localStorage.getItem('dp.notifAsk') === null);
      ok('review #3: …so the "can\'t ring" card shows next', logRems().length === 1 && notifAskKind() === 'enable'
         && /can't ring/.test((document.getElementById('notif-ask-slot') || {}).textContent || ''), [logRems(), notifAskKind()]);
      ok('review #3: "Turn on notifications" still refused: says so, ask not spent',
         await tap('on') && toasts.some(m => /off/i.test(m)) && localStorage.getItem('dp.notifAsk') === null && notifAskKind() === 'enable', toasts);
      answer = 'granted';
      ok('review #3: …allowed this time: "Notifications on", the ask is spent',
         await tap('on') && toasts.some(m => /Notifications on/.test(m)) && /^on:/.test(localStorage.getItem('dp.notifAsk') || ''), toasts);

      // a "Log my day" that exists but is switched off, or in alarm mode: reused, never a second one
      for (const old of [{ id: 'old', time: '20:00', label: 'Log my day', enabled: false, mode: 'notify' },
                         { id: 'old', time: '07:30', label: 'Log my day', enabled: true, mode: 'alarm' }]) {
        localStorage.removeItem('dp.notifAsk'); _notifPerm = 'granted';
        localStorage.setItem('dp.reminders', JSON.stringify([old]));
        ok('(the ask offers a reminder: ' + (old.enabled ? 'alarm mode' : 'switched off') + ')', notifAskKind() === 'remind');
        await tap('yes');
        const lr = logRems();
        ok('review #3: "Remind me" reuses the existing Log my day (' + (old.enabled ? 'alarm mode' : 'switched off') + '), no duplicate',
           lr.length === 1 && lr[0].id === 'old' && lr[0].enabled && lr[0].time === '21:00' && isLogReminder(lr[0]), lr);
        ok('review #3: …allowed: "Reminder set", the ask is spent', toasts.some(m => /Reminder set for 21:00/.test(m)) && /^yes:/.test(localStorage.getItem('dp.notifAsk') || ''), toasts);
      }
    } catch (e) {
      fail++; R.push('FAIL the notification-ask block threw: ' + (e && e.stack || e));
    } finally {
      clearInterval(reminderInterval); reminderTimeouts.forEach(clearTimeout); reminderTimeouts = [];
      window.Capacitor = capSnap; if (window.Capacitor === undefined) delete window.Capacitor;
      _notifPerm = permSnap; window.toast = tSnap; tourIdx = tourSnap;
      sn.forEach(([k, v]) => { if (v != null) localStorage.setItem(k, v); else localStorage.removeItem(k); });
      navigateTo('today');
    }
  }

  /* ---------- review #6: the tip ask on build 122+ ----------
     A celebration's dismissal offers the rating first and the tip only once the rating budget is
     settled. With Play's in-app sheet the old card stands aside, so dp.rateAsk never grew and the
     tip never came. The real celebration, the real Close button, the real timers. */
  {
    const capSnap = window.Capacitor, armSnap = _rateArm;
    const ks = ['dp.entries', 'dp.tip', 'dp.rateAsk', 'dp.reviewAsk'];
    const sn = ks.map(k => [k, localStorage.getItem(k)]);
    const on = id => { const e = document.getElementById(id); return !!e && e.classList.contains('on'); };
    const off = () => ['tip-ask', 'rate-ask', 'milestone'].forEach(id => { const e = document.getElementById(id); if (e) e.classList.remove('on'); });
    const LN = { checkPermissions: () => Promise.resolve({ display: 'denied' }), cancel: () => Promise.resolve(), schedule: () => Promise.resolve() };
    const BILL = { products: () => Promise.resolve({ available: true, products: [{ id: 'daylog_tip_small', type: 'once', price: '₹99', micros: 99000000 }] }) };
    const IAR = { request: () => Promise.resolve({}) };
    const dismiss = async (setup) => {
      off(); localStorage.removeItem('dp.tip'); setup();
      showMilestone(7); _rateArm = true;
      document.getElementById('ms-close').click();
      await until(() => on('tip-ask') || on('rate-ask'), 1200); await sleep(20);
      return on('tip-ask') ? 'tip' : on('rate-ask') ? 'rate' : null;
    };
    try {
      const many = {}; for (let i = 0; i < 40; i++) many[addDays(T, -i)] = { mood: 7 };
      localStorage.setItem('dp.entries', JSON.stringify(many));
      window.Capacitor = { Plugins: { LocalNotifications: LN, DaylogBilling: BILL, InAppReview: IAR } };
      let got = await dismiss(() => { localStorage.removeItem('dp.rateAsk'); localStorage.setItem('dp.reviewAsk', JSON.stringify({ n: 2, last: Date.now() - 90 * 864e5 })); });
      ok('review #6: build 122+, both rating sheets spent: a celebration\'s dismissal offers the tip', got === 'tip', got);
      got = await dismiss(() => { localStorage.setItem('dp.rateAsk', JSON.stringify({ asks: 1, last: Date.now() - 90 * 864e5, done: false })); localStorage.setItem('dp.reviewAsk', JSON.stringify({ n: 1, last: Date.now() - 70 * 864e5 })); });
      ok('review #6: …one old card + one sheet is the same budget of two: the tip', got === 'tip', got);
      got = await dismiss(() => { localStorage.removeItem('dp.rateAsk'); localStorage.setItem('dp.reviewAsk', JSON.stringify({ n: 1, last: Date.now() - 70 * 864e5 })); });
      ok('review #6: …budget not spent yet: no tip and no old card (the sheet asks after a save)', got === null && rateState().asks === 0, [got, rateState()]);
      window.Capacitor = { Plugins: { LocalNotifications: LN, DaylogBilling: BILL } };
      got = await dismiss(() => { localStorage.removeItem('dp.rateAsk'); localStorage.removeItem('dp.reviewAsk'); });
      ok('review #6: build ≤121 (no sheet): the old rate card still comes first', got === 'rate', got);
    } catch (e) {
      fail++; R.push('FAIL the tip-ask block threw: ' + (e && e.stack || e));
    } finally {
      off(); _rateArm = armSnap;
      window.Capacitor = capSnap; if (window.Capacitor === undefined) delete window.Capacitor;
      sn.forEach(([k, v]) => { if (v != null) localStorage.setItem(k, v); else localStorage.removeItem(k); });
    }
  }

  /* ---------- a damaged diary too big for a copy beside it: the original goes to IndexedDB first (rescueAside) ---------- */
  {
    const eSnap = localStorage.getItem('dp.entries'), setW = Storage.prototype.setItem, was = _rescued, all = {}, idb = window.indexedDB; window.indexedDB = fakeIDB; shim.failNext = null;
    for (let i = 1; i <= 9; i++) all['2026-02-0' + i] = { mood: i, journal: 'Day ' + i + ' \ud800', habits: {} };
    const cut = JSON.stringify(all).slice(0, -30); let went = 0;
    const lose = () => { localStorage.setItem('dp.entries', cut); _rescued = null; Storage.prototype.setItem = function (k, v) { if (!k.indexOf('dp.damaged.') && v.length > 99) throw new Error('QuotaExceeded'); return setW.call(this, k, v); }; return rescueStores(); };
    try {
      lose(); shim.failNext = 'QuotaExceededError'; const no = await rescueAside(() => went++);
      ok('rescue aside: when the browser refuses the copy too, the original stays and saving stays locked', no === false && went === 0 && localStorage.getItem('dp.entries') === cut && safeSet('dp.entries', '{}') === false && Object.keys(DB.entries()).length >= 8);
      const yes = await rescueAside(() => went++), k = 'dp.damaged.entries';
      ok('rescue aside: the original is kept letter for letter, then what reads is written', yes === true && went === 1 && await asideText(k) === cut && localStorage.getItem(k) === '@' + cut.length && Object.keys(JSON.parse(localStorage.getItem('dp.entries'))).length >= 8 && !_storeLocked.size, localStorage.getItem(k));
      ok('rescue aside: the notice comes after the reload', (safeParse(sessionStorage.getItem('dp.rescued'), {}) || {}).days >= 8);
    } catch (e) { fail++; R.push('FAIL the rescue-aside block threw: ' + (e && e.stack || e)); } finally {
      Storage.prototype.setItem = setW; _storeLocked.clear(); _salvaged.clear(); _aside.length = 0; _rescued = was; sessionStorage.removeItem('dp.rescued'); if (idb === undefined) delete window.indexedDB; else window.indexedDB = idb; damagedKeys().forEach(k => localStorage.removeItem(k));
      if (eSnap == null) localStorage.removeItem('dp.entries'); else localStorage.setItem('dp.entries', eSnap);
    }
  }

  /* ---------- review #7: two "Log my day" reminders (e.g. one synced from another phone) ----------
     nudgePlan schedules only the FIRST one (nudgeInput's find); scheduleNativeAlarms skipped
     EVERY reminder matching isLogReminder, so the second never rang at all. */
  {
    const capSnap = window.Capacitor, rSnap = localStorage.getItem('dp.reminders'), eSnap = localStorage.getItem('dp.events');
    const sched = [];
    const LN = {
      requestPermissions: () => Promise.resolve({ display: 'granted' }), checkPermissions: () => Promise.resolve({ display: 'granted' }),
      getPending: () => Promise.resolve({ notifications: [] }), cancel: () => Promise.resolve(),
      schedule: (o) => { sched.push(...o.notifications); return Promise.resolve(); },
    };
    try {
      window.Capacitor = { Plugins: { LocalNotifications: LN } };
      localStorage.setItem('dp.events', '[]');
      localStorage.setItem('dp.reminders', JSON.stringify([
        { id: 'lmA', time: '21:00', label: 'Log my day', enabled: true, mode: 'notify' },
        { id: 'lmB', time: '07:45', label: 'Log my day', enabled: true, mode: 'notify' }]));
      await scheduleNativeAlarms(); await until(() => sched.some(n => n.id >= 840)); await sleep(20);
      const hm = n => { const d = new Date(n.schedule.at); return d.getHours() + ':' + d.getMinutes(); };
      const plain = sched.filter(n => n.id < 700), planned = sched.filter(n => n.id >= 840 && n.id <= 846);
      ok('review #7: the first Log my day stays with nudgePlan (not scheduled twice)', planned.length >= 6 && planned.every(n => hm(n) === '21:0') && !plain.some(n => hm(n) === '21:0'), sched.map(n => n.id + '@' + hm(n)));
      ok('review #7: the second Log my day still rings, as an ordinary reminder', plain.length >= 6 && plain.every(n => hm(n) === '7:45' && /Log my day/.test(n.title)), plain.map(hm));
    } catch (e) {
      fail++; R.push('FAIL the two-reminders block threw: ' + (e && e.stack || e));
    } finally {
      window.Capacitor = capSnap; if (window.Capacitor === undefined) delete window.Capacitor;
      if (rSnap != null) localStorage.setItem('dp.reminders', rSnap); else localStorage.removeItem('dp.reminders');
      if (eSnap != null) localStorage.setItem('dp.events', eSnap); else localStorage.removeItem('dp.events');
    }
  }

  /* ---------- review #8: Health Connect's sleep fill is not a log by hand ----------
     syncHealth persisted the sleep it read into any entry that existed for today. A day holding
     only auto-filled fields (a time summary, e.g. pulled from the Sheet) then counted as logged
     by hand: the evening "Log my day" was skipped and the asks fired. */
  {
    const capSnap = window.Capacitor, logSnap = logDate;
    const ks = ['dp.entries', 'dp.health', 'dp.settings', 'dp.timelog'];
    const sn = ks.map(k => [k, localStorage.getItem(k)]);
    const LN = { checkPermissions: () => Promise.resolve({ display: 'denied' }), cancel: () => Promise.resolve(), schedule: () => Promise.resolve() };
    const HC = { today: () => Promise.resolve({ sleepMinutes: 450, steps: 3000 }) };
    try {
      window.Capacitor = { Plugins: { LocalNotifications: LN, HealthConnect: HC } };
      const st = DB.settings(); st.autoTrack = Object.assign({}, st.autoTrack || {}, { on: true, sleep: true, steps: true }); DB.saveSettings(st);
      localStorage.setItem('dp.timelog', '[]'); localStorage.setItem('dp.health', '{}');
      localStorage.setItem('dp.entries', JSON.stringify({ [T]: { habits: {}, timeSummary: '💼 Work 1h 00m', autoAt: { timeSummary: Date.now() - 1000 } } }));
      logDate = T; loadDraft();
      ok('(today holds only an auto-filled time summary)', !loggedByHand(DB.entry(T)));
      await syncHealth({ silent: true });
      ok('review #8: the sleep fill shows in the Log draft', +draft.sleepHours === 7.5, draft.sleepHours);
      ok('review #8: …but is not saved into a day nobody logged by hand, so it stays unlogged',
         !loggedByHand(DB.entry(T)) && !('sleepHours' in (DB.entry(T) || {})), DB.entry(T));
      localStorage.setItem('dp.entries', JSON.stringify({ [T]: { mood: 6, habits: {}, updatedAt: new Date(Date.now() - 5000).toISOString() } }));
      loadDraft(); await syncHealth({ silent: true });
      ok('review #8: a day already logged by hand still gets its sleep filled', +(DB.entry(T) || {}).sleepHours === 7.5 && DB.entry(T).mood === 6, DB.entry(T));
    } catch (e) {
      fail++; R.push('FAIL the health-fill block threw: ' + (e && e.stack || e));
    } finally {
      window.Capacitor = capSnap; if (window.Capacitor === undefined) delete window.Capacitor;
      sn.forEach(([k, v]) => { if (v != null) localStorage.setItem(k, v); else localStorage.removeItem(k); });
      logDate = logSnap; loadDraft();
    }
  }
  /* ---------- Recordings (2026-11-22): long recordings, both engines ----------
     Real recorder code against the in-memory IndexedDB, a fake MediaRecorder that hands over
     slices when told to, and a fake LongRecorder plugin shaped like RECORDER-SPEC.md. */
  {
    const capSnap = window.Capacitor, idbSnap2 = window.indexedDB, mrSnap2 = window.MediaRecorder, confSnap2 = window.confirm;
    const eSnap = localStorage.getItem('dp.entries'), obSnap = localStorage.getItem('dp.onboarded');
    const urlC2 = URL.createObjectURL, urlR2 = URL.revokeObjectURL;
    URL.createObjectURL = () => 'blob:test'; URL.revokeObjectURL = () => {};
    const resetRec = () => { recTickStop(); _lr = null; _lrStarting = false; _recSaving = 0; _recs.clear(); _recBootP = null; _recDbP = null; _recReady = false; _recNativeHooked = false; _recOpen = null; _recEdit = null; _lrCapped = null; };
    let gum = 0;
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: {
      getUserMedia: () => { gum++; return Promise.resolve({ getTracks: () => [{ stop() {} }] }); } } });
    class SliceMR {
      constructor(stream, opts) { this.state = 'inactive'; this.mimeType = 'audio/webm;codecs=opus'; this.opts = opts; SliceMR.last = this; }
      static isTypeSupported(m) { return m === 'audio/webm;codecs=opus'; }
      start(slice) { this.state = 'recording'; this.slice = slice; }
      pause() { this.state = 'paused'; }
      resume() { this.state = 'recording'; }
      requestData() { this.emit('p'); }
      emit(s) { if (this.ondataavailable) this.ondataavailable({ data: new Blob([s]) }); }
      stop() { this.state = 'inactive'; this.emit('end'); setTimeout(() => this.onstop && this.onstop(), 0); }
    }
    const chunksOnDisk = async () => (await recGetAll('chunks')).length;
    try {
      resetRec();
      window.indexedDB = fakeIDB; delete window.Capacitor; window.MediaRecorder = SliceMR;
      localStorage.setItem('dp.onboarded', '1');
      await recBoot();
      ok('recordings: boots on an empty database', _recReady && _recs.size === 0);

      /* ---- the web engine ---- */
      recStart(); recStart();                                   // a double tap
      await until(() => !!_lr && _lr.src === 'web');
      ok('web recorder: a double tap opens the microphone once and starts one recording', gum === 1 && !!_lr && _recs.size === 1, gum);
      ok('…in slices of a few seconds, mono at 24 kbps', SliceMR.last.slice === REC_SLICE_MS && SliceMR.last.opts.audioBitsPerSecond === VOICE_BPS);
      ok('…marked live in the database, on today', _recs.get(_lr.id).state === 'live' && _recs.get(_lr.id).day === todayStr());
      ok('…and an app-update reload waits for it', mediaBusyNow());
      voiceStart('log', todayStr()); await sleep(10);
      ok('a voice note cannot start while a recording holds the microphone', !_rec);
      const id1 = _lr.id;
      SliceMR.last.emit('aaaa'); SliceMR.last.emit('bbbb');
      await sleep(60);
      ok('each slice is on disk as it arrives', (await chunksOnDisk()) === 2, await chunksOnDisk());
      _lr.acc = 4000; _lr.from = Date.now();                    // pretend 4 s went by
      await recPause();
      const frozen = recElapsed(_lr);
      ok('pause: the timer stops and what was said so far goes to disk', _lr.state === 'paused' && frozen >= 4000 && (await (async () => { await sleep(30); return chunksOnDisk(); })()) === 3);
      await sleep(30);
      ok('…paused time does not count', recElapsed(_lr) === frozen);
      await recResume();
      ok('resume: recording again', _lr.state === 'recording' && SliceMR.last.state === 'recording');
      await recStop();
      await until(() => !_lr && !_recSaving && (_recs.get(id1) || {}).state === 'done');
      const done1 = _recs.get(id1);
      ok('stop: saved as one recording with its length and size', !!done1 && done1.state === 'done' && done1.dur >= 4000 && done1.size === 'aaaabbbbpend'.length && done1.blob.size === done1.size, done1 && [done1.dur, done1.size]);
      ok('…its slices are cleaned up', (await chunksOnDisk()) === 0);
      ok('…and nothing is busy any more', !mediaBusyNow());
      _recs.clear(); (await recGetAll('recs')).forEach(r => _recs.set(r.id, r));
      ok('…and it is really in the database', (_recs.get(id1) || {}).state === 'done');

      recStart(); await until(() => !!_lr);
      const id2 = _lr.id; SliceMR.last.emit('x'); await sleep(20);
      await recStop(); await until(() => !_lr && !_recSaving);
      ok('a mis-tap (under 0.7 s) keeps nothing, not even its slices', !_recs.has(id2) && (await chunksOnDisk()) === 0);

      /* ---- a recording cut off by a kill comes back at the next start ---- */
      const T0 = Date.now() - 600000;
      await recTx('recs', s => s.put({ id: 'rK', src: 'web', state: 'live', ts: T0, day: todayStr(), mime: 'audio/webm' }));
      await recTx('chunks', s => { s.put({ k: 'rK:000001', rid: 'rK', seq: 1, blob: new Blob(['22']), ms: 8000 }); s.put({ k: 'rK:000000', rid: 'rK', seq: 0, blob: new Blob(['111']), ms: 4000 }); });
      await recTx('recs', s => s.put({ id: 'rE', src: 'web', state: 'live', ts: T0, day: todayStr(), mime: 'audio/webm' }));   // killed before any slice
      await recTx('chunks', s => s.put({ k: 'rGone:000000', rid: 'rGone', seq: 0, blob: new Blob(['zz']), ms: 4000 }));            // of a deleted recording
      await recTx('recs', s => s.put({ id: 'rD', src: 'web', state: 'done', ts: T0, day: todayStr(), blob: new Blob(['d']), size: 1, dur: 5000, del: Date.now() - 60000 }));
      resetRec(); await recBoot();
      const rk = _recs.get('rK');
      ok('crash recovery: the slices come back as one recording, in order', !!rk && rk.state === 'done' && rk.size === 5 && rk.cut === true && rk.dur === 8000, rk && [rk.state, rk.size, rk.dur]);
      ok('…a recording killed before its first slice is dropped', !_recs.has('rE'));
      ok('…slices of no recording are deleted, not brought back', (await chunksOnDisk()) === 0 && !_recs.has('rGone'));
      ok('…and a delete whose Undo time ran out while the app was closed is finished', !_recs.has('rD') && !(await recGetAll('recs')).some(r => r.id === 'rD'));

      /* ---- rename, move, transcript, delete with Undo ---- */
      await recRename('rK', '  Morning  pages ');
      ok('rename is saved', _recs.get('rK').title === 'Morning pages' && (await recGetAll('recs')).find(r => r.id === 'rK').title === 'Morning pages');
      {   // WebKit: see ownBlobs
        const was = _recs.get('rK'), size = was.blob.size; _webkit = true;
        try {
          await recBoot(); (await recGetAll('recs')).forEach(r => { if (r.id === 'rK') _recs.set('rK', r); });
          const h = _recs.get('rK').blob; recRename('rK', 'One'); recMove('rK', addDays(todayStr(), -2)); await recRename('rK', 'Two');
          let d = (await recGetAll('recs')).find(r => r.id === 'rK');
          ok('WebKit: three changes at once are all kept, the last name wins', d.title === 'Two' && d.day === addDays(todayStr(), -2) && _recs.get('rK').title === 'Two', [d.title, d.day]);
          ok('…with a copy of the sound', d.blob !== h && d.blob.size === size && _recs.get('rK').blob === d.blob);
          _recs.set('rK', d); const bb = window.blobBytes; window.blobBytes = () => Promise.reject(new Error('no')); await recRename('rK', 'Three'); window.blobBytes = bb;
          ok('WebKit: a sound that cannot be read is not stored over, and the old name stays', _recs.get('rK').title === 'Two' && (await recGetAll('recs')).find(r => r.id === 'rK').title === 'Two', _recs.get('rK').title);
        } finally { _webkit = false; await recMove('rK', todayStr()); await recRename('rK', 'Morning pages'); }
      }
      const Dm = addDays(todayStr(), -1);
      ok('move to yesterday', (await recMove('rK', Dm)) && _recs.get('rK').day === Dm);
      ok('…not to tomorrow', !(await recMove('rK', addDays(todayStr(), 1))) && _recs.get('rK').day === Dm);
      const ents = DB.entries(); delete ents[Dm]; DB.saveEntries(ents);
      await recSaveTranscript('rK', 'Went for a run.');
      ok('add transcript: kept on the recording and in that day\'s journal', _recs.get('rK').transcript === 'Went for a run.' && /Morning pages\nWent for a run\./.test((DB.entry(Dm) || {}).journal || ''), DB.entry(Dm));
      await recSaveTranscript('rK', 'Went for a long run.');
      ok('…saved again, it replaces its paragraph', (DB.entry(Dm).journal.match(/Morning pages/g) || []).length === 1 && /long run/.test(DB.entry(Dm).journal));
      // audit 3: moving it takes its transcript paragraph along, and a later clear removes it from the new day
      const Dm2 = addDays(todayStr(), -2), e2 = DB.entries(); delete e2[Dm2]; DB.saveEntries(e2);
      await recMove('rK', Dm2);
      ok('move: the transcript paragraph leaves the old day and lands on the new one', !/long run/.test((DB.entry(Dm) || {}).journal || '') && /long run/.test((DB.entry(Dm2) || {}).journal || '') && _recs.get('rK').trDay === Dm2, [DB.entry(Dm), DB.entry(Dm2)]);
      await recSaveTranscript('rK', '');
      ok('…and clearing it then takes it out of the new day', !/long run/.test((DB.entry(Dm2) || {}).journal || '') && !_recs.get('rK').trBlock);
      await recMove('rK', Dm); await recSaveTranscript('rK', 'Went for a long run.');
      show('recordings'); _recOpen = 'rK'; recRefresh();
      ok('the open recording shows its player, ±15 s and its actions', !!document.querySelector('[data-rec-id="rK"] [data-rec-scrub]') && document.querySelectorAll('[data-rec-id="rK"] [data-rec-skip]').length === 2
        && !!document.querySelector('[data-rec-id="rK"] [data-rec-share]') && !!document.querySelector('[data-rec-id="rK"] input[type=date][data-rec-day]'));
      ok('…and its transcript under it', /long run/.test((document.querySelector('[data-rec-id="rK"] .rec-tr') || {}).textContent || ''));
      await recDelete('rK');
      ok('delete: gone from the list at once', !document.querySelector('[data-rec-id="rK"]') && !!_recs.get('rK').del);
      document.querySelector('#toast .toast-undo').click(); await sleep(20);
      ok('…Undo brings it back', !_recs.get('rK').del && !!document.querySelector('[data-rec-id="rK"]'));
      await recDelete('rK'); await recHardDelete('rK');
      ok('…and once final, it is gone from the database', !_recs.has('rK') && !(await recGetAll('recs')).some(r => r.id === 'rK'));

      /* ---- backups never carry a recording ---- */
      await recPut({ id: 'rB', src: 'web', state: 'done', ts: Date.now(), day: todayStr(), blob: new Blob(['bbb']), size: 3, dur: 9000, mime: 'audio/webm' });
      const mb = await mediaForBackup();
      ok('backup: no recording among the media', !mb.items.some(i => i.id === 'rB') && !JSON.stringify(backupBlob().data).includes('rB'));

      /* ---- the native engine (Play build 123+) ---- */
      const calls = [], NOW = Date.now();
      let listener = null, status = { state: 'idle' }, files = [];
      const LR = {
        start: async (o) => { calls.push(['start', o]); return { id: o.id, uri: 'file:///data/rec/' + o.id + '.m4a' }; },
        pause: async () => { calls.push(['pause']); return { state: 'paused', id: _lr && _lr.id, elapsedMs: 42000 }; },
        resume: async () => { calls.push(['resume']); return { state: 'recording', id: _lr && _lr.id, elapsedMs: 42000 }; },
        stop: async () => { calls.push(['stop']); const id = _lr.id; return { id, uri: 'file:///data/rec/' + id + '.m4a', durationMs: 65000, bytes: 520000 }; },
        status: async () => status, list: async () => ({ items: files }),
        remove: async (o) => { calls.push(['remove', o.id]); files = files.filter(f => f.id !== o.id); return {}; },
        share: async (o) => { calls.push(['share', o]); return {}; },
        addListener: (ev, fn) => { if (ev === 'recorderState') listener = fn; return Promise.resolve({ remove() {} }); },
      };
      window.Capacitor = { Plugins: { LongRecorder: LR }, convertFileSrc: u => 'https://localhost/_capacitor_file_' + u.replace('file://', '') };
      resetRec(); await recBoot();
      ok('native: listens for the notification\'s buttons', typeof listener === 'function');
      gum = 0; recStart(); recStart();
      await until(() => !!_lr && calls.some(c => c[0] === 'start'));
      const st = calls.filter(c => c[0] === 'start');
      ok('native: start is called once, with the id and its name', st.length === 1 && /^r[a-z0-9]+$/.test(st[0][1].id) && /^Recording · /.test(st[0][1].title), st.map(c => c[1]));
      ok('…after asking for the microphone through the web (that grants it to the app)', gum === 1);
      const nid = _lr.id;
      ok('…its record keeps the file\'s uri', _recs.get(nid).uri === 'file:///data/rec/' + nid + '.m4a' && _recs.get(nid).src === 'native');
      ok('…and a native recording does not hold up an app update (the service keeps it)', !mediaBusyNow());
      await recPause();
      ok('native pause: the plugin pauses and the timer shows its time', calls.some(c => c[0] === 'pause') && _lr.state === 'paused' && recElapsed(_lr) === 42000);
      listener({ state: 'recording', id: nid, elapsedMs: 43000 });
      ok('Resume pressed on the notification: the screen follows', _lr.state === 'recording' && recElapsed(_lr) >= 43000);
      await recStop();
      await until(() => (_recs.get(nid) || {}).state === 'done');
      ok('native stop: saved with the length and size the plugin reports', _recs.get(nid).dur === 65000 && _recs.get(nid).size === 520000 && !_lr, _recs.get(nid));
      await recShare(nid);
      ok('native share: the plugin\'s share sheet, for that recording', calls.some(c => c[0] === 'share' && c[1].id === nid));

      // started, then stopped from the notification
      recStart(); await until(() => !!_lr && _lr.id !== nid);
      const nid2 = _lr.id;
      listener({ state: 'idle', id: nid2, uri: 'file:///data/rec/' + nid2 + '.m4a', durationMs: 120000, bytes: 960000 });
      await until(() => (_recs.get(nid2) || {}).state === 'done');
      ok('Stop pressed on the notification: saved, and the screen is idle again', !_lr && _recs.get(nid2).dur === 120000 && _recs.get(nid2).size === 960000);

      // a cold start while the service is still recording, plus what changed while the app was closed
      await recPut({ id: 'rY', src: 'native', state: 'live', ts: NOW - 7200000, day: todayStr(), uri: 'file:///data/rec/rY.m4a' });   // stopped from the notification while closed
      await recPut({ id: 'rW', src: 'native', state: 'live', ts: NOW - 7200000, day: todayStr() });                                // its file never made it
      await recPut({ id: 'rV', src: 'native', state: 'live', ts: NOW - 9000000, day: todayStr(), uri: 'file:///data/rec/rV.aac' });   // cut short by an OEM killer
      status = { state: 'recording', id: 'rX', elapsedMs: 600000, startedAt: NOW - 700000, uri: 'file:///data/rec/rX.aac',
        recovered: { id: 'rV', uri: 'file:///data/rec/rV.m4a', durationMs: 90000, bytes: 700000, mime: 'audio/mp4', modifiedAt: NOW - 8000000, startedAt: NOW - 9000000 } };
      files = [{ id: 'rX', uri: 'file:///data/rec/rX.aac', bytes: 3000, modifiedAt: NOW, recording: true },
        { id: 'rY', uri: 'file:///data/rec/rY.m4a', bytes: 5000, modifiedAt: NOW - 3600000 }, { id: 'rZ', uri: 'file:///data/rec/rZ.aac', bytes: 7000, modifiedAt: NOW - 1000 },
        { id: 'rV', uri: 'file:///data/rec/rV.m4a', bytes: 700000, modifiedAt: NOW - 8000000 },
        { id: nid, uri: 'file:///data/rec/' + nid + '.m4a', bytes: 520000, modifiedAt: NOW }, { id: nid2, uri: 'file:///data/rec/' + nid2 + '.m4a', bytes: 960000, modifiedAt: NOW }];
      calls.length = 0;
      resetRec(); await recBoot();
      ok('cold start: reattached to the recording that kept going, with its time', !!_lr && _lr.id === 'rX' && _lr.src === 'native' && recElapsed(_lr) >= 600000 && !calls.some(c => c[0] === 'start'));
      await until(() => _recs.has('rX'));
      ok('…which gets a record if it had none, and is not taken for a finished file', _recs.get('rX').state === 'live');
      ok('…one cut short by the process dying is finished from status().recovered, with its length and final file', (_recs.get('rV') || {}).state === 'done' && _recs.get('rV').dur === 90000
        && _recs.get('rV').uri === 'file:///data/rec/rV.m4a' && _recs.get('rV').cut === true, _recs.get('rV'));
      ok('…one stopped while the app was closed is finished from the file list', _recs.get('rY').state === 'done' && _recs.get('rY').size === 5000);
      ok('…one whose file is missing is dropped', !_recs.has('rW'));
      ok('…and a file with no record is listed, not left invisible', (_recs.get('rZ') || {}).state === 'done' && _recs.get('rZ').size === 7000);
      recStart(); await sleep(30);
      ok('a widget/shortcut start while one is going starts no second recording', !calls.some(c => c[0] === 'start') && _lr.id === 'rX');
      await recStop(); await until(() => !_lr);

      // stop() says nothing was captured
      const stopReal = LR.stop;
      recStart(); await until(() => !!_lr);
      const nid3 = _lr.id;
      LR.stop = async () => { const e = new Error('Nothing was recorded.'); e.code = 'empty'; throw e; };
      await recStop();
      ok('native stop that captured nothing: no recording kept, the screen is idle', !_lr && !_recs.has(nid3));
      LR.stop = stopReal;
      // the ending event says nothing was captured
      recStart(); await until(() => !!_lr);
      const nid4 = _lr.id;
      listener({ state: 'idle', id: nid4, elapsedMs: 50, reason: 'notification', empty: true });
      await sleep(20);
      ok('…the same when it ends from the notification with nothing captured', !_lr && !_recs.has(nid4));

      // delete a native recording: the file goes once the Undo time is up
      await recDelete('rY'); await recHardDelete('rY');
      ok('native delete: the plugin removes the file, then the record goes', calls.some(c => c[0] === 'remove' && c[1] === 'rY') && !_recs.has('rY'));

      /* ---- the widget's mic and the launcher shortcut ---- */
      let queue = [];
      window.Capacitor.Plugins.WidgetBridge = { consumeActions: async () => { const a = queue; queue = []; return { actions: a }; }, update: () => Promise.resolve({}) };
      calls.length = 0; navigateTo('today');
      queue = [{ action: 'record', at: Date.now() - 1000 }, { action: 'record', at: Date.now() - 500 }];
      await drainWidgetActions(); await until(() => calls.some(c => c[0] === 'start'));
      ok('widget/shortcut tap: opens Recordings and starts ONE recording', isOn('recordings') && calls.filter(c => c[0] === 'start').length === 1 && !!_lr);
      await recStop(); await until(() => !_lr);
      calls.length = 0; navigateTo('today');
      queue = [{ action: 'record', at: Date.now() - 5 * 60000 }];
      await drainWidgetActions(); await sleep(30);
      ok('…a stale tap only opens the screen', isOn('recordings') && !calls.some(c => c[0] === 'start') && !_lr);
      let n3 = Date.now(); if (todayStr(new Date(n3 - 10000)) !== todayStr(new Date(n3))) n3 -= 11000;
      const D3 = todayStr(new Date(n3)), e3 = DB.entries(); delete e3[D3]; DB.saveEntries(e3);
      calls.length = 0; navigateTo('today');
      queue = [{ action: 'mood', mood: 9, at: n3 - 3000 }, { action: 'record', at: Date.now() - 1000 }];
      await drainWidgetActions(); await until(() => calls.some(c => c[0] === 'start'));
      ok('…a mood tap in the same queue is still saved, and Recordings opens', (DB.entry(D3) || {}).mood === 9 && isOn('recordings') && !!_lr);
      await recStop(); await until(() => !_lr);

      /* ---- delete everything ---- */
      files = [{ id: 'rQ', uri: 'q', bytes: 10 }];
      await recWipe();
      ok('delete everything: every recording file is removed and the database is gone', calls.some(c => c[0] === 'remove' && c[1] === 'rQ') && !shim.dbs.has(REC_DB) && _recs.size === 0);

      /* ---- review fixes (2026-11-22) ---- */
      resetRec(); files = []; status = { state: 'idle' }; await recBoot();
      // #4 start-up reconcile races
      await recPut({ id: 'rF', src: 'native', state: 'live', ts: NOW, day: todayStr() });
      files = [{ id: 'rF', uri: 'file:///data/rec/rF.m4a', bytes: 9000, modifiedAt: NOW }];
      _recFinishing.add('rF'); await recNativeAttach(); _recFinishing.delete('rF');
      ok('#4 a stop still saving is not finished by the reconcile (its real length comes from stop())', _recs.get('rF').state === 'live' && !_recs.get('rF').dur);
      await recForget('rF');
      const statusOk = LR.status;
      LR.status = async () => { throw new Error('no'); };
      await recPut({ id: 'rR', src: 'native', state: 'live', ts: NOW, day: addDays(todayStr(), -2) });
      await recPut({ id: 'rS', src: 'native', state: 'live', ts: NOW, day: todayStr() });
      files = [{ id: 'rR', uri: 'file:///data/rec/rR.aac', bytes: 3000, modifiedAt: NOW, recording: true }];
      await recNativeAttach();
      ok('#4 status() failing: one the list says is still recording is left alone', (_recs.get('rR') || {}).state === 'live' && _recs.get('rR').day === addDays(todayStr(), -2));
      ok('#4 …and no live record is forgotten when status() could not be read', (_recs.get('rS') || {}).state === 'live');
      LR.status = statusOk; files = [];
      _lrStarting = true; await recNativeAttach(); _lrStarting = false;
      ok('#4 nor while a start is pending (it may be the one starting, with its chosen day)', _recs.has('rR') && _recs.has('rS'));
      await recNativeAttach();
      ok('#4 …with status() known and nothing starting, a live record with no file is dropped as before', !_recs.has('rR') && !_recs.has('rS'));

      // #5 a widget start is today's, whatever Log day opened Recordings last
      let queue2 = [];
      window.Capacitor.Plugins.WidgetBridge = { consumeActions: async () => { const a = queue2; queue2 = []; return { actions: a }; }, update: () => Promise.resolve({}) };
      _recFor = addDays(todayStr(), -3); show('recordings');
      queue2 = [{ action: 'record', at: Date.now() - 500 }]; calls.length = 0;
      await drainWidgetActions(); await until(() => !!_lr && _recs.has(_lr.id));
      ok('#5 a widget/shortcut recording lands on today, not on an old Log day', _recs.get(_lr.id).day === todayStr(), _recs.get(_lr.id).day);

      // #6 voice typing waits while a recording holds the microphone
      navigateTo('today');
      await dictateInto('[data-txt=journal]', null);
      ok('#6 🎤 Speak is refused while a recording runs', /recording is going/.test(document.getElementById('toast').textContent) && !_recogOn, document.getElementById('toast').textContent);

      // #7 a native stop in flight holds off an app-update reload
      const stopSlow = LR.stop; let release;
      LR.stop = () => new Promise(r => { release = () => r({ id: _lr ? _lr.id : 'x', uri: 'file:///data/rec/s.m4a', durationMs: 5000, bytes: 4000 }); });
      const stopping = recStop(); await sleep(10);
      ok('#7 an app-update reload waits while a native stop is saving', mediaBusyNow() && !!_lr && _lr.stopping);
      release(); await stopping; LR.stop = stopSlow;
      ok('#7 …and not after', !mediaBusyNow());

      // #8 remove() answering removed:false is not a delete
      const rmOk = LR.remove;
      await recPut({ id: 'rH', src: 'native', state: 'done', ts: NOW, day: todayStr(), uri: 'file:///data/rec/rH.m4a', size: 10, dur: 5000 });
      files = [{ id: 'rH', uri: 'file:///data/rec/rH.m4a', bytes: 10, modifiedAt: NOW }];
      LR.remove = async () => ({ removed: false });
      await recHardDelete('rH');
      ok('#8 remove() saying removed:false with the file still there keeps the record (tried again later)', _recs.has('rH'));
      files = [];
      await recHardDelete('rH');
      ok('#8 …and once the list no longer has the file, the record goes', !_recs.has('rH'));
      LR.remove = rmOk;

      // #10 a finished recording whose file is not on this phone is marked, not dropped
      await recPut({ id: 'rM', src: 'native', state: 'done', ts: NOW, day: todayStr(), uri: 'file:///data/rec/rM.m4a', size: 5000, dur: 60000, title: 'Kept name', transcript: 'kept words' });
      files = []; await recNativeAttach();
      ok('#10 its file missing: kept and marked, with its name and transcript', _recs.get('rM').missing === true && _recs.get('rM').title === 'Kept name' && recShown([..._recs.values()]).some(r => r.id === 'rM'));
      ok('#10 …not counted as space used', recTotals().bytes === [..._recs.values()].filter(r => r.state === 'done' && !r.del && !r.missing).reduce((a, r) => a + (r.size || 0), 0));
      show('recordings'); _recOpen = 'rM'; recRefresh();
      ok('#10 …the row says so, with no player or Share, and Delete still there', /not on this phone/.test(document.querySelector('[data-rec-id="rM"]').textContent)
        && !document.querySelector('[data-rec-id="rM"] [data-rec-scrub]') && !document.querySelector('[data-rec-id="rM"] [data-rec-share]') && !!document.querySelector('[data-rec-id="rM"] [data-rec-del]'));
      files = [{ id: 'rM', uri: 'file:///data/rec/rM.m4a', bytes: 5000, modifiedAt: NOW }]; await recNativeAttach();
      ok('#10 …and the mark goes when the file is back', !_recs.get('rM').missing);
      _recOpen = null;

      // #11 Android 7-9: start_failed right after the web mic probe is tried once more
      let fails = 1; const startOk = LR.start;
      LR.start = async (o) => { calls.push(['start', o]); if (fails-- > 0) { const e = new Error('refused'); e.code = 'start_failed'; throw e; } return { id: o.id, uri: 'file:///data/rec/' + o.id + '.aac' }; };
      calls.length = 0; recStart(); await until(() => !!_lr, 3000);
      ok('#11 start_failed once: retried after a moment, and recording', !!_lr && calls.filter(c => c[0] === 'start').length === 2 && calls[0][1].id === calls[1][1].id);
      await recStop(); await until(() => !_lr);
      fails = 2; calls.length = 0; const before = _recs.size;
      await recStart();
      ok('#11 …refused twice: says so, and keeps no empty record', !_lr && calls.filter(c => c[0] === 'start').length === 2 && _recs.size === before && /would not start/.test(document.getElementById('toast').textContent));
      LR.start = startOk;

      // the native side's new ending reasons. Every toast is recorded rather than reading the one on
      // screen: a recovered recording's own toast fires 1.8 s after recovery and could land on top.
      const recToasts = [], recT0 = window.toast; window.toast = (m, e) => { recToasts.push(m); return recT0(m, e); };
      recStart(); await until(() => !!_lr);
      const nS = _lr.id; listener({ state: 'idle', id: nS, uri: 'file:///data/rec/' + nS + '.m4a', durationMs: 70000, bytes: 9000, reason: 'storage' });
      await until(() => (_recs.get(nS) || {}).state === 'done');
      ok('reason storage: "Recording stopped: phone storage is almost full"', recToasts.some(m => /^Recording stopped: phone storage is almost full/.test(m)), recToasts);
      recStart(); await until(() => !!_lr);
      const nC = _lr.id; listener({ state: 'idle', id: nC, uri: 'file:///data/rec/' + nC + '.m4a', durationMs: REC_MAX_MS, bytes: 9000, reason: 'cap' });
      await until(() => (_recs.get(nC) || {}).state === 'done');
      ok('reason cap: "Recording stopped at 3 hours"', recToasts.some(m => /^Recording stopped at 3 hours/.test(m)), recToasts);
      window.toast = recT0;

      // #9 browser, two tabs: a web recording holds a Web Lock; another tab's start-up leaves it alone
      delete window.Capacitor;
      const held = new Set(), requested = [];
      Object.defineProperty(navigator, 'locks', { configurable: true, value: {
        request: (name, fn) => { requested.push(name); held.add(name); return Promise.resolve(fn({ name })).then(() => { held.delete(name); }); },
        query: async () => ({ held: [...held].map(name => ({ name })) }) } });
      try {
        recStart(); await until(() => !!_lr && _lr.src === 'web');
        const wid = _lr.id; SliceMR.last.emit('qq'); await sleep(30);
        ok('#9 a web recording takes a lock named after it', requested.includes(REC_LOCK + wid) && held.has(REC_LOCK + wid));
        // a second tab boots now: same database, this recording still going
        const lrKeep = _lr; _lr = null; _recs.clear(); _recBootP = null; _recReady = false;
        await recBoot();
        ok('#9 another tab starting up does not "recover" it or delete its slices', (_recs.get(wid) || {}).state === 'live' && (await recGetAll('chunks')).some(c => c.rid === wid));
        _lr = lrKeep; _recs.set(wid, Object.assign({}, _recs.get(wid)));
        await recStop(); await until(() => !_lr && !_recSaving && (_recs.get(wid) || {}).state === 'done');
        await sleep(10);
        ok('#9 …and the lock is let go once it is saved', !held.has(REC_LOCK + wid));
        // a recording whose lock nobody holds (its tab was killed) is recovered as before
        await recTx('recs', st2 => st2.put({ id: 'rL', src: 'web', state: 'live', ts: NOW, day: todayStr(), mime: 'audio/webm' }));
        await recTx('chunks', st2 => st2.put({ k: 'rL:000000', rid: 'rL', seq: 0, blob: new Blob(['zzzz']), ms: 4000 }));
        resetRec(); await recBoot();
        ok('#9 …while one with no lock held (its tab died) is recovered', (_recs.get('rL') || {}).state === 'done' && _recs.get('rL').cut === true);
      } finally { delete navigator.locks; }
    } catch (e) {
      fail++; R.push('FAIL the recordings block threw: ' + (e && e.stack || e));
    } finally {
      resetRec();
      window.Capacitor = capSnap; if (window.Capacitor === undefined) delete window.Capacitor;
      if (idbSnap2 === undefined) delete window.indexedDB; else window.indexedDB = idbSnap2;
      if (mrSnap2 === undefined) delete window.MediaRecorder; else window.MediaRecorder = mrSnap2;
      delete navigator.mediaDevices; window.confirm = confSnap2;
      URL.createObjectURL = urlC2; URL.revokeObjectURL = urlR2;
      if (eSnap != null) localStorage.setItem('dp.entries', eSnap); else localStorage.removeItem('dp.entries');
      if (obSnap != null) localStorage.setItem('dp.onboarded', obSnap); else localStorage.removeItem('dp.onboarded');
      shim.dbs.delete(REC_DB);
      navigateTo('today');
    }
  }
  /* ---------- audit 3: timebox alarms with notifications refused ---------- */
  {
    const capSnap = window.Capacitor, tbSnap = localStorage.getItem('dp.timebox');
    let perm = 'denied', calls = [], escaped = 0;
    const onRej = () => { escaped++; };
    window.addEventListener('unhandledrejection', onRej);
    const LN = { checkPermissions: () => Promise.resolve({ display: perm }), cancel: () => Promise.resolve(),
      schedule: (o) => { calls.push(o); return perm === 'granted' ? Promise.resolve() : Promise.reject(new Error('Notifications not enabled on this device')); } };
    try {
      window.Capacitor = { Plugins: { LocalNotifications: LN } };
      const tm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
      const soon = new Date(Date.now() + 3 * 3600000), soon2 = new Date(Date.now() + 4 * 3600000);
      localStorage.setItem('dp.timebox', JSON.stringify([
        { id: 'a1', date: todayStr(soon), start: tm(soon), end: tm(soon), label: 'Write', alarm: true },
        { id: 'a2', date: todayStr(soon2), start: tm(soon2), end: tm(soon2), label: 'Read', alarm: true }]));
      await scheduleTimeboxAlarms(); await sleep(20);
      ok('timebox alarms: notifications refused, nothing is scheduled and nothing escapes to the crash sheet', calls.length === 0 && escaped === 0, { calls: calls.length, escaped });
      perm = 'granted'; await scheduleTimeboxAlarms(); await sleep(20);
      ok('…allowed, one call carries every future block', calls.length === 1 && calls[0].notifications.length === 2, calls.map(c => c.notifications.length));
    } finally {
      window.removeEventListener('unhandledrejection', onRej);
      if (capSnap === undefined) delete window.Capacitor; else window.Capacitor = capSnap;
      if (tbSnap != null) localStorage.setItem('dp.timebox', tbSnap); else localStorage.removeItem('dp.timebox');
    }
  }

  /* ---------- v273: App lock ---------- */
  {
    const lkSnap = localStorage.getItem('dp.lock'), lfSnap = localStorage.getItem('dp.lockFail'), tSnap = window.toast;
    const toasts = []; window.toast = m => toasts.push(m);
    const $ = s => document.querySelector(s);
    const tap = s => { const b = $(s); if (b) b.click(); return !!b; };
    const keys = async str => { for (const d of (str === 'ok' ? ['ok'] : str)) { const b = $(`[data-lk-key="${d}"]`); if (b) b.click(); await sleep(0); } };
    const open = () => !!(_lk) && $('#lock').classList.contains('on') && document.documentElement.classList.contains('locked');
    const settled = () => until(() => !_lk || !_lk.busy, 4000);
    const page = () => { navigateTo('settings'); settingsPage = 'lock'; renderSettings(); };
    try {
      localStorage.removeItem('dp.lock'); localStorage.removeItem('dp.lockFail'); lockHide();
      ok('lock: off by default, and the page offers "Set a PIN"', !lockOn() && (page(), !!$('#lock-set')));
      settingsPage = null; renderSettings();
      ok('lock: Settings row says it is off', /App lock/.test($('#s-settings').textContent) && /Off · set a PIN/.test($('#s-settings').textContent));
      page(); tap('#lock-set');
      ok('lock: Set a PIN opens the keypad over everything', open() && _lk.mode === 'set1');
      await keys('123');
      ok('lock: OK stays off below 4 digits', $('[data-lk-key="ok"]').disabled);
      await keys('4');
      ok('lock: …and turns on at 4', !$('[data-lk-key="ok"]').disabled);
      await keys('ok');
      ok('lock: OK asks for the PIN again', _lk.mode === 'set2' && $('.lk-h').textContent === 'Type it again');
      await keys('1235');
      ok('lock: a mismatch starts over and says why', _lk.mode === 'set1' && /did not match/.test($('.lk-msg').textContent));
      await keys('1234'); await keys('ok'); await keys('1234'); await until(() => _lk && _lk.mode === 'code', 4000);
      const code = _lk && _lk.code;
      ok('lock: a recovery code follows, 10 clear characters', /^[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$/.test(code || ''), code);
      ok('lock: nothing is saved before "I saved it"', !lockOn());
      tap('#lk-saved');
      const cfg = lockCfg();
      ok('lock: "I saved it" turns the lock on and closes the keypad', lockOn() && !open() && toasts.some(m => /App lock is on/.test(m)));
      ok('lock: only salted hashes are stored, never the PIN or the code',
        cfg.len === 4 && cfg.salt && cfg.hash && cfg.rs && cfg.rh && !/1234/.test(localStorage.getItem('dp.lock')) && localStorage.getItem('dp.lock').indexOf(code.replace('-', '')) < 0);
      ok('lock: the page now shows the choices', !!$('#lock-off') && $('[data-lock-after].on').dataset.lockAfter === '1');
      settingsPage = null; renderSettings();
      ok('lock: Settings row says when it asks', /On · asks for your PIN after 1 minute away/.test($('#s-settings').textContent));

      // unlocking
      tap('#open-style'); lockShow('unlock');
      await keys('9999'); await settled();
      ok('lock: a wrong PIN keeps it locked and says so', open() && /Wrong PIN/.test($('.lk-msg').textContent) && lockFails().n === 1);
      await keys('1234'); await settled();
      ok('lock: the right PIN opens Daylog and clears the count', !open() && !localStorage.getItem('dp.lockFail'));
      ok('lock: an unlock screen has "Forgot PIN?"', (lockShow('unlock'), !!$('#lk-forgot')) && !$('#lk-cancel'));
      // throttle
      for (let i = 0; i < 5; i++) { await keys('0000'); await settled(); }
      ok('lock: five wrong tries make it wait', lockWaitMs() > 20000 && /Try again in 0:[0-9]{2}/.test($('.lk-msg').textContent), $('.lk-msg').textContent);
      ok('lock: …with the keypad switched off', $('[data-lk-key="1"]').disabled);
      await keys('1234'); await sleep(30);
      ok('lock: …so even the right PIN waits', open());
      localStorage.removeItem('dp.lockFail'); lockRender(); await keys('1234'); await settled();
      ok('lock: after the wait it opens', !open());
      // keyboard
      lockShow('unlock');
      for (const k of '1234') document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
      await settled();
      ok('lock: a keyboard works too', !open());

      // leaving and coming back
      lockAway();
      ok('lock: leaving puts the lock screen up at once (recent-apps thumbnail)', open() && _lk.soft);
      lockBack();
      ok('lock: back within a minute, it comes down without a PIN', !open());
      lockAway(); _lockAway = Date.now() - 2 * 60000; lockBack();
      ok('lock: back after 2 minutes, it asks for the PIN', open() && !_lk.soft);
      await keys('1234'); await settled();
      lockShow('verify', { then: 'off' }); lockAway(); _lockAway = Date.now() - 2 * 60000; lockBack();
      ok('lock: a Settings step left open turns into the real lock (Cancel must not open the app)', open() && _lk.mode === 'unlock' && !$('#lk-cancel'));
      await keys('1234'); await settled();
      page(); tap('[data-lock-after="0"]');
      ok('lock: "Right away" is saved', lockCfg().after === 0 && lockAfterMin() === 0);
      lockAway(); _lockAway = Date.now() - 3000; lockBack();
      ok('lock: right away still lets a photo picker come back (10 s grace)', !open());
      lockAway(); _lockAway = Date.now() - 11000; lockBack();
      ok('lock: right away asks after 11 s', open());
      await keys('1234'); await settled();
      page(); tap('[data-lock-after="1"]');

      // back button
      lockShow('unlock'); handleBack();
      ok('lock: Back on the lock screen never opens the app', open());
      await keys('1234'); await settled();
      lockShow('verify', { then: 'off' }); handleBack();
      ok('lock: Back cancels a Settings step, and the lock stays on', !open() && lockOn());

      // change PIN (keeps the recovery code)
      const rh0 = lockCfg().rh;
      page(); tap('#lock-change');
      ok('lock: Change PIN asks for the current one first', open() && _lk.mode === 'verify');
      await keys('1111'); await settled();
      ok('lock: …and a wrong one is refused', _lk.mode === 'verify' && /Wrong PIN/.test($('.lk-msg').textContent));
      await keys('1234'); await settled();
      ok('lock: …then asks for the new one', _lk.mode === 'set1' && /new PIN/.test($('.lk-h').textContent));
      await keys('567890');
      ok('lock: 6 digits move on without OK', _lk.mode === 'set2');
      await keys('567890'); await until(() => !open(), 4000);
      ok('lock: the new PIN is saved, the recovery code kept', lockCfg().len === 6 && lockCfg().rh === rh0 && toasts.some(m => /PIN changed/.test(m)));
      lockShow('unlock'); await keys('1234');
      ok('lock: the old PIN is no longer accepted as complete', open());
      await keys('90'); await settled();
      ok('lock: …and 6 digits of the old one are wrong', open() && /Wrong PIN/.test($('.lk-msg').textContent));
      await keys('567890'); await settled();
      ok('lock: the new one opens it', !open());
      localStorage.removeItem('dp.lockFail');

      // recovery code
      lockShow('unlock'); tap('#lk-forgot');
      ok('lock: Forgot PIN asks for the recovery code', _lk.mode === 'recover' && !!$('#lk-codein'));
      $('#lk-codein').value = 'ABCDE-FGHJK'; $('#lk-codein').dispatchEvent(new Event('input', { bubbles: true })); tap('#lk-recover'); await settled();
      ok('lock: a wrong code is refused', open() && /does not match/.test($('.lk-msg').textContent));
      $('#lk-codein').value = '12'; tap('#lk-recover'); await settled();
      ok('lock: a short code says what a code looks like', /10 letters and numbers/.test($('.lk-msg').textContent));
      handleBack();
      ok('lock: Back from the code goes back to the PIN, still locked', open() && _lk.mode === 'unlock');
      tap('#lk-forgot');
      $('#lk-codein').value = ' ' + code.toLowerCase().replace('-', ' ') + ' '; tap('#lk-recover'); await until(() => !open(), 4000);
      ok('lock: the saved code (any case, spaces) unlocks and turns the lock off', !open() && !lockOn());
      ok('lock: …and lands on App lock to set a new PIN', settingsPage === 'lock' && !!$('#lock-set') && toasts.some(m => /set a new PIN/.test(m)));

      // a new recovery code; turning it off
      tap('#lock-set'); await keys('2468'); await keys('ok'); await keys('2468'); await until(() => _lk && _lk.mode === 'code', 4000);
      ok('lock: Cancel on a first recovery code saves nothing', (tap('#lk-cancel'), !lockOn() && !open()));
      tap('#lock-set'); await keys('2468'); await keys('ok'); await keys('2468'); await until(() => _lk && _lk.mode === 'code', 4000); tap('#lk-saved');
      const rh1 = lockCfg().rh;
      tap('#lock-code'); await keys('2468'); await until(() => _lk && _lk.mode === 'code', 4000);
      const code2 = _lk.code; tap('#lk-cancel');
      ok('lock: Cancel on a new recovery code keeps the old one', lockCfg().rh === rh1);
      tap('#lock-code'); await keys('2468'); await until(() => _lk && _lk.mode === 'code', 4000);
      ok('lock: each new recovery code is different', _lk.code !== code2);
      tap('#lk-saved');
      ok('lock: …and saving it replaces the old one', lockCfg().rh !== rh1 && toasts.some(m => /old one no longer works/.test(m)));
      tap('#lock-off'); await keys('2468'); await until(() => !open(), 4000);
      ok('lock: Turn off asks for the PIN, then turns it off', !lockOn() && toasts.some(m => /App lock is off/.test(m)));

      // not synced, not backed up; bad stored values
      localStorage.setItem('dp.lock', JSON.stringify({ v: 1, len: 4, it: 1000, salt: 'AAAA', hash: 'AAAA', after: 1 }));
      ok('lock: backups leave the lock out', BACKUP_EXCLUDED.includes('lock') && BACKUP_EXCLUDED.includes('lockFail') && !('lock' in backupBlob().data));
      ok('lock: the sync payload builder never names it', !/dp\.lock|lockCfg/.test(pushState.toString()));
      localStorage.setItem('dp.lock', '{broken');
      ok('lock: a broken stored value is "off", not a locked-out app', !lockOn());
      localStorage.setItem('dp.lock', JSON.stringify({ hash: 'x', salt: 'y', len: 9 }));
      ok('lock: an impossible PIN length is "off" too', !lockOn());
      ok('lock: index.html hides the app before the first paint when a lock is set',
        /localStorage\.getItem\('dp\.lock'\)\) document\.documentElement\.classList\.add\('locked'\)/.test(document.documentElement.innerHTML));
    } catch (e) {
      ok('lock: suite ran without throwing', false, String(e && e.stack || e).slice(0, 300));
    } finally {
      lockHide();
      if (lkSnap != null) localStorage.setItem('dp.lock', lkSnap); else localStorage.removeItem('dp.lock');
      if (lfSnap != null) localStorage.setItem('dp.lockFail', lfSnap); else localStorage.removeItem('dp.lockFail');
      window.toast = tSnap; settingsPage = null; navigateTo('today');
    }
  }
  /* ---------- build 124: fingerprint unlock (a mocked DaylogBiometric plugin) ---------- */
  {
    const snap = {}; ['dp.lock', 'dp.lockFail', 'dp.lockbio', 'dp.lockbioAsked', 'dp.cfgAt'].forEach(k => { snap[k] = localStorage.getItem(k); });
    const tSnap = window.toast, capSnap = window.Capacitor;
    const toasts = []; window.toast = m => toasts.push(m);
    const $ = s => document.querySelector(s);
    const tap = s => { const b = $(s); if (b) b.click(); return !!b; };
    const keys = async str => { for (const d of str) { const b = $(`[data-lk-key="${d}"]`); if (b) b.click(); await sleep(0); } };
    const open = () => !!(_lk) && $('#lock').classList.contains('on');
    const settled = () => until(() => !_lk || !_lk.busy, 4000);
    const page = () => { navigateTo('settings'); settingsPage = 'lock'; renderSettings(); };
    const resetBio = () => { _bio.avail = null; _bio.checking = false; _bio.busy = false; _bio.closedAt = null; };
    const away = ms => { lockAway(); _lockAway = Date.now() - ms; lockBack(); };
    // The mock answers from a queue (default: a cancel); `hold` keeps a prompt open until released;
    // `delay` answers after that many ms (a person's cancel takes longer than BIO_QUICK_MS).
    const B = { avail: { available: true, enrolled: true, strong: true, reason: '' }, next: [], calls: 0, availCalls: 0, hold: false, delay: 0, last: null, release: null,
      async isAvailable() { B.availCalls++; return Object.assign({}, B.avail); },
      async authenticate(o) {
        B.calls++; B.last = o;
        if (B.hold) return new Promise(res => { B.release = res; });
        const n = B.next.shift();
        if (B.delay) await sleep(B.delay);
        if (n === 'throw') throw new Error('native blew up');
        return n || { ok: false, reason: 'canceled' };
      } };
    const human = BIO_QUICK_MS + 100;
    const withPlugin = () => { window.Capacitor = { Plugins: { LocalNotifications: { addListener() {} }, DaylogBiometric: B } }; };
    const oldBuild = () => { window.Capacitor = { Plugins: { LocalNotifications: { addListener() {} }, DaylogShare: { shareImage() {} } } }; };
    try {
      // a PIN lock (1234) with a recovery code, hashed with few rounds so this stays fast
      const salt = lockSalt(), rs = lockSalt();
      localStorage.setItem('dp.lock', JSON.stringify({ v: 1, len: 4, it: 1000, salt, hash: await lockHash('1234', salt, 1000), rs, rh: await lockHash('ABCDE23456', rs, 1000), after: 1 }));
      localStorage.removeItem('dp.lockFail'); localStorage.removeItem('dp.lockbio'); lockHide(); resetBio();
      localStorage.setItem('dp.lockbioAsked', '1');   // the one-time offer has its own tests below

      // no plugin: a browser, or the older native builds 121–123 that load this same site
      delete window.Capacitor;
      page();
      ok('bio: a browser shows no fingerprint switch', !!$('#lock-off') && !$('[data-lock-bio]') && !/fingerprint/i.test($('#s-settings').textContent));
      oldBuild(); localStorage.setItem('dp.lockbio', JSON.stringify({ on: true })); page();
      ok('bio: an older native build (no DaylogBiometric) shows no switch either', !$('[data-lock-bio]') && !bioOn());
      lockShow('unlock'); bioAuto(); await sleep(BIO_DELAY_MS + 50);
      ok('bio: …and its lock screen is today\'s keypad: no fingerprint key, no prompt, even with the setting left on',
        open() && !$('#lk-bio') && $('.lk-pad').children.length === 12 && $('.lk-pad').children[9].tagName === 'SPAN' && B.calls === 0);
      await keys('1234'); await settled();
      ok('bio: …and the PIN opens it as before', !open());
      localStorage.removeItem('dp.lockbio');

      // v338: with the lock on, no picture of the diary in Android's recent apps (shield exists from the F-Droid edition and Play build 137 on)
      { const told = [], c0 = localStorage.getItem('dp.lock');
        withPlugin(); lockShield();
        ok('lock shield: a build without it is left alone', told.length === 0);
        B.shield = async o => { told.push(o.on); };
        lockSave(JSON.parse(c0)); localStorage.removeItem('dp.lock'); bioOff(); delete B.shield;
        ok('lock shield: on with the lock, off without it', JSON.stringify(told) === '[true,false]', told);
        localStorage.setItem('dp.lock', c0); }

      // the plugin, but no usable sensor
      withPlugin(); resetBio(); B.avail = { available: false, enrolled: false, strong: false, reason: 'no-hardware' };
      page(); await until(() => B.availCalls > 0 && _bio.avail, 2000); await sleep(10);
      ok('bio: a phone with no sensor gets no switch', B.availCalls === 1 && !$('[data-lock-bio]'));
      resetBio(); B.avail = { available: true, enrolled: false, strong: false, reason: 'none-enrolled' };
      page(); await until(() => _bio.avail, 2000); await sleep(10);
      ok('bio: a sensor with no fingerprint or face saved: no switch, a hint where to add one', !$('[data-lock-bio]') && /Add a fingerprint or face unlock in your phone's Settings/.test($('#s-settings').textContent));
      resetBio(); B.avail = { available: true, enrolled: true, strong: true, reason: '' };
      page(); await until(() => _bio.avail, 2000); await sleep(10);
      const sw = () => $('[data-lock-bio]');
      ok('bio: available + enrolled: the switch shows, off', !!sw() && sw().getAttribute('aria-checked') === 'false' && /Unlock with fingerprint or face/.test($('#s-settings').textContent));
      ok('bio (build 126): the switch names face as well as fingerprint', sw().getAttribute('aria-label') === 'Unlock with fingerprint or face' || /fingerprint or face/.test(sw().outerHTML));
      ok('bio: the PIN controls are all still there beside it', !!$('#lock-change') && !!$('#lock-code') && !!$('#lock-off'));

      // turning it on needs one successful touch
      B.next = [{ ok: false, reason: 'canceled' }]; const c0 = B.calls;
      sw().click(); await until(() => B.calls > c0 && !_bio.busy, 2000); await sleep(10);
      ok('bio: turning it on asks for a fingerprint or face first', B.calls === c0 + 1 && /Turn on fingerprint or face unlock/.test(B.last.title) && /fingerprint or face/.test(B.last.subtitle));
      ok('bio: …a cancel leaves it off', !bioOn() && !localStorage.getItem('dp.lockbio') && sw().getAttribute('aria-checked') === 'false' && toasts.some(m => /stays off$/.test(m)));
      B.next = [{ ok: false, reason: 'lockout' }]; sw().click(); await until(() => !_bio.busy, 2000); await sleep(10);
      ok('bio: …a lockout leaves it off and says why', !bioOn() && toasts.some(m => /stays off: too many tries/.test(m)));
      B.next = [{ ok: true }]; sw().click(); await until(() => bioOn(), 2000); await sleep(10);
      ok('bio: …one success turns it on', bioOn() && JSON.parse(localStorage.getItem('dp.lockbio')).on === true && sw().getAttribute('aria-checked') === 'true' && toasts.some(m => /Fingerprint or face unlock is on/.test(m)));
      ok('bio: the PIN lock itself is untouched', lockOn() && lockCfg().len === 4);

      // phone-local: not synced, not backed up, never stamped for sync
      ok('bio: not a synced store, and not in the sync payload', !CFG_SYNC.some(x => x[1] === 'dp.lockbio') && !/lockbio/.test(pushState.toString()));
      ok('bio: backups leave it out (fingerprints are per phone)', BACKUP_EXCLUDED.includes('lockbio') && !BACKUP_KEYS.includes('lockbio') && !('lockbio' in backupBlob().data));
      ok('bio: …and cfgSave gave it no sync stamp', !('lockbio' in safeParse(localStorage.getItem('dp.cfgAt'), {})));

      // the lock screen
      lockShow('unlock');
      ok('bio: the lock screen has a fingerprint key, and the whole PIN keypad', !!$('#lk-bio') && $('#lk-bio').getAttribute('aria-label') === 'Unlock with fingerprint or face' && !!$('[data-lk-key="0"]') && !!$('#lk-forgot'));
      B.next = [{ ok: true }]; tap('#lk-bio'); await until(() => !open(), 2000);
      ok('bio: a fingerprint opens Daylog', !open() && B.last.title === 'Unlock Daylog');
      ok('bio: Settings steps still ask for the PIN (no fingerprint key there)',
        (lockShow('verify', { then: 'off' }), !$('#lk-bio')) && (lockShow('verify', { then: 'change' }), !$('#lk-bio')) && (lockShow('set1'), !$('#lk-bio')));
      lockHide();

      // on resume
      let c1 = B.calls; away(10000);
      ok('bio: back within the time: no prompt, no lock', !open() && (await sleep(BIO_DELAY_MS + 60), B.calls === c1));
      _bio.closedAt = null; B.next = [{ ok: true }]; away(2 * 60000);
      ok('bio: back after the time: the lock is up…', open() && !_lk.soft);
      await until(() => !open(), 3000);
      ok('bio: …the prompt opens by itself and a fingerprint opens Daylog', !open() && B.calls === c1 + 1);
      c1 = B.calls; _bio.closedAt = null; B.next = [{ ok: false, reason: 'use-pin' }]; away(2 * 60000);
      await until(() => B.calls > c1 && !_bio.busy, 3000); await sleep(10);
      ok('bio: "Use PIN" (or a cancel) leaves the keypad, quietly', open() && _lk.mode === 'unlock' && $('.lk-msg').textContent === '');
      await keys('1234'); await settled();
      ok('bio: …and the PIN opens it', !open());

      // a prompt that pauses the app behind it must not bring itself back (a loop of prompts)
      c1 = B.calls; _bio.closedAt = null; B.delay = human; B.next = [{ ok: false, reason: 'canceled' }];
      lockShow('unlock'); bioAuto(); await until(() => B.calls > c1 && !_bio.busy, 3000);
      lockAway(); lockBack(); await sleep(BIO_DELAY_MS + 60);
      ok('bio: no new prompt straight after one closed (the app was only paused behind it)', B.calls === c1 + 1 && open());
      _bio.closedAt = lockMono() - 5000; B.next = [{ ok: true }]; lockAway(); lockBack(); await until(() => !open(), 3000);
      ok('bio: …but a real return to the lock screen prompts again', !open() && B.calls === c1 + 2);
      B.delay = 0;

      // one prompt at a time; the PIN is never blocked by one
      c1 = B.calls; B.hold = true; lockShow('unlock'); tap('#lk-bio'); tap('#lk-bio'); await sleep(10);
      ok('bio: a second tap while the prompt is open does not open another', B.calls === c1 + 1 && bioBusy());
      await keys('1234'); await settled();
      ok('bio: the PIN works while a prompt is pending', !open());
      B.release({ ok: true }); B.hold = false; await until(() => !_bio.busy, 2000);
      ok('bio: a late answer after the PIN won changes nothing', !open() && !_lk);

      // errors never throw and never block the PIN
      lockShow('unlock'); B.next = [{ ok: false, reason: 'lockout' }]; tap('#lk-bio'); await until(() => !_bio.busy, 2000); await sleep(10);
      ok('bio: a lockout says to use the PIN', open() && /Too many tries with fingerprint or face\. Use your PIN\./.test($('.lk-msg').textContent));
      B.next = ['throw']; tap('#lk-bio'); await until(() => !_bio.busy, 2000); await sleep(10);
      ok('bio: a plugin that throws leaves the lock up with the keypad', open() && /did not work this time/.test($('.lk-msg').textContent) && !$('[data-lk-key="5"]').disabled);
      B.next = [{ ok: false, reason: 'none-enrolled' }]; tap('#lk-bio'); await until(() => !_bio.busy, 2000); await sleep(10);
      ok('bio: fingerprints and faces removed from the phone: says so, PIN still there', open() && /no fingerprint or face saved now/.test($('.lk-msg').textContent));
      await keys('1234'); await settled();
      ok('bio: …and the PIN opens it', !open());

      // native not ready yet on resume: one quiet retry
      c1 = B.calls; _bio.closedAt = null; B.next = [{ ok: false, reason: 'not-ready' }, { ok: true }];
      lockShow('unlock'); bioAuto(); await until(() => !open(), 4000);
      ok('bio: a prompt that could not show yet is retried once', !open() && B.calls === c1 + 2);
      // an auto prompt closed at once (another window came up over Daylog: Android evicts it) is retried once
      c1 = B.calls; _bio.closedAt = null; B.next = [{ ok: false, reason: 'canceled' }, { ok: true }];
      lockShow('unlock'); bioAuto(); await until(() => !open(), 4000);
      ok('bio: an auto prompt evicted at once is retried, and the retry can open Daylog', !open() && B.calls === c1 + 2);
      c1 = B.calls; _bio.closedAt = null; B.next = [{ ok: false, reason: 'canceled' }, { ok: false, reason: 'canceled' }, { ok: true }];
      lockShow('unlock'); bioAuto(); await until(() => B.calls >= c1 + 2 && !_bio.busy, 4000); await sleep(1000);
      ok('bio: …only once: a second quick close leaves the keypad', open() && B.calls === c1 + 2 && $('.lk-msg').textContent === '');
      c1 = B.calls; B.next = [{ ok: false, reason: 'canceled' }]; tap('#lk-bio'); await until(() => !_bio.busy, 2000); await sleep(1000);
      ok('bio: a quick cancel of a prompt the person opened is not retried', open() && B.calls === c1 + 1);
      c1 = B.calls; _bio.closedAt = null; B.delay = human; B.next = [{ ok: false, reason: 'canceled' }];
      lockAway(); lockBack(); await until(() => B.calls > c1 && !_bio.busy, 3000); await sleep(1000);
      ok('bio: a person\'s cancel of an auto prompt is not retried', open() && B.calls === c1 + 1);
      // paused while an auto prompt is open (seen on the emulator: the notification-permission ask at
      // launch evicts the prompt, and the cancel only arrives when Daylog is back in front, 3.3 s later)
      c1 = B.calls; _bio.closedAt = null; B.hold = true;
      lockShow('unlock'); bioAuto(); await until(() => B.calls > c1, 2000);
      lockAway(); B.hold = false; B.next = [{ ok: true }]; B.release({ ok: false, reason: 'canceled', ms: 3272 }); lockBack();
      await until(() => !open(), 4000);
      ok('bio: a cancel while Daylog was paused behind the prompt is retried once, and the retry can open it', !open() && B.calls === c1 + 2);
      c1 = B.calls; _bio.closedAt = null; B.hold = true;
      lockShow('unlock'); bioAuto(); await until(() => B.calls > c1, 2000);
      lockAway(); B.hold = false; B.release({ ok: false, reason: 'use-pin', ms: 3000 }); lockBack(); await sleep(1200);
      ok('bio: …but "Use PIN" while paused is not retried', open() && B.calls === c1 + 1);
      c1 = B.calls; _bio.closedAt = null; B.hold = true;
      lockShow('unlock'); bioAuto(); await until(() => B.calls > c1, 2000);
      lockAway(); B.release({ ok: false, reason: 'canceled', ms: 3000 }); lockBack(); await until(() => B.calls > c1 + 1, 2000);
      lockAway(); B.hold = false; B.release({ ok: false, reason: 'canceled', ms: 3000 }); lockBack(); await sleep(1200);
      ok('bio: …and only once: a second interrupted prompt leaves the keypad', open() && B.calls === c1 + 2 && !bioBusy());
      await keys('1234'); await settled();
      // the native side's own measure wins over this page's clock (late while the page is still loading)
      c1 = B.calls; _bio.closedAt = null; B.delay = human; B.next = [{ ok: false, reason: 'canceled', ms: 300 }, { ok: true }];
      lockShow('unlock'); bioAuto(); await until(() => !open(), 5000);
      ok('bio: evicted 0.3 s in by the native clock, though the page saw it late: retried', !open() && B.calls === c1 + 2);
      c1 = B.calls; _bio.closedAt = null; B.delay = 0; B.next = [{ ok: false, reason: 'canceled', ms: 2500 }];
      lockShow('unlock'); bioAuto(); await until(() => B.calls > c1 && !_bio.busy, 3000); await sleep(1000);
      ok('bio: a prompt up for 2.5 s by the native clock was a person: not retried', open() && B.calls === c1 + 1);
      B.delay = 0; B.next = []; await keys('1234'); await settled();

      // during a PIN wait (too many wrong PINs) the fingerprint still works
      localStorage.setItem('dp.lockFail', JSON.stringify({ n: 5, until: Date.now() + 60000 }));
      lockShow('unlock');
      ok('bio: during a PIN wait the keypad is off but the fingerprint key is not', $('[data-lk-key="1"]').disabled && !$('#lk-bio').disabled);
      B.next = [{ ok: true }]; tap('#lk-bio'); await until(() => !open(), 2000);
      ok('bio: …a fingerprint opens it and clears the wrong-PIN count', !open() && !localStorage.getItem('dp.lockFail'));

      // the clock-back check still decides that the lock is up; the fingerprint is only a way through
      c1 = B.calls; B.delay = human; B.next = [{ ok: false, reason: 'canceled' }]; _bio.closedAt = null;
      lockAway(); _lockAway = Date.now() + 10 * 60000; lockBack();
      ok('bio: a clock set back while away still brings the lock up', open() && !_lk.soft);
      await until(() => B.calls > c1 && !_bio.busy, 3000); await sleep(10);
      ok('bio: …the prompt offered, a cancel leaves it locked', open() && B.calls === c1 + 1);
      B.delay = 0; await keys('1234'); await settled();

      // cold start: lockBoot puts the lock up and offers the prompt
      ok('bio: a cold start with the lock on offers the prompt', /lockShow\('unlock'\); bioAuto\(\);/.test(lockBoot.toString()));

      // turning it off; the lock going away takes it along
      c1 = B.calls; page(); await sleep(10); sw().click();
      ok('bio: turning it off needs no fingerprint, and the PIN lock stays', !bioOn() && lockOn() && B.calls === c1 && toasts.some(m => /Fingerprint or face unlock is off/.test(m)));
      B.next = [{ ok: true }]; sw().click(); await until(() => bioOn(), 2000);
      lockShow('unlock'); tap('#lk-forgot'); $('#lk-codein').value = 'abcde 23456'; tap('#lk-recover'); await until(() => !open(), 4000);
      ok('bio: the recovery code turns the lock off and fingerprint with it', !lockOn() && !localStorage.getItem('dp.lockbio'));
      ok('bio: no lock, no switch', (page(), !$('[data-lock-bio]')));
      localStorage.setItem('dp.lock', JSON.stringify({ v: 1, len: 4, it: 1000, salt, hash: await lockHash('1234', salt, 1000), after: 1 }));
      localStorage.setItem('dp.lockbio', JSON.stringify({ on: true })); page(); await sleep(10);
      tap('#lock-off'); await keys('1234'); await until(() => !open(), 4000);
      ok('bio: Turn the lock off (with the PIN) removes the fingerprint setting too', !lockOn() && !localStorage.getItem('dp.lockbio'));
      localStorage.setItem('dp.lockbio', JSON.stringify({ on: true }));
      ok('bio: a stray setting with no PIN lock is off', !bioOn());

      // 2026-12-10: the one-time offer after a PIN unlock (Kishore: nobody wants the PIN every time)
      localStorage.setItem('dp.lock', JSON.stringify({ v: 1, len: 4, it: 1000, salt, hash: await lockHash('1234', salt, 1000), after: 1 }));
      bioOff(); localStorage.removeItem('dp.lockbioAsked'); withPlugin(); resetBio(); B.avail = { available: true, enrolled: true, strong: true, reason: '' };
      document.getElementById('toast').className = 'toast';
      const undoBtn = () => document.querySelector('#toast.show .toast-undo');
      lockShow('unlock'); await keys('1234'); await settled(); await until(() => !!undoBtn(), 2000);
      ok('bio offer: the first PIN unlock offers fingerprint or face, once', !open() && !!undoBtn() && undoBtn().textContent === 'Turn on' && /fingerprint or face/.test(document.getElementById('toast').textContent) && localStorage.getItem('dp.lockbioAsked') === '1');
      B.next = [{ ok: true }]; undoBtn().click(); await until(() => bioOn(), 2000);
      ok('bio offer: …Turn on asks for one touch and switches it on', bioOn());
      bioOff(); document.getElementById('toast').className = 'toast';
      lockShow('unlock'); await keys('1234'); await settled(); await sleep(50);
      ok('bio offer: …and never again on this phone', !undoBtn() && !bioOn());
      localStorage.removeItem('dp.lockbioAsked'); resetBio(); B.avail = { available: true, enrolled: false, strong: false, reason: 'none-enrolled' };
      lockShow('unlock'); await keys('1234'); await settled(); await sleep(50);
      ok('bio offer: no offer on a phone with no fingerprint or face saved', !undoBtn() && !localStorage.getItem('dp.lockbioAsked'));
      oldBuild(); lockShow('unlock'); await keys('1234'); await settled(); await sleep(50);
      ok('bio offer: …nor on an older build or a browser', !undoBtn() && !localStorage.getItem('dp.lockbioAsked'));
      ok('bio offer: the flag is per phone, never in a backup', BACKUP_EXCLUDED.includes('lockbioAsked'));
    } catch (e) {
      ok('bio: suite ran without throwing', false, String(e && e.stack || e).slice(0, 300));
    } finally {
      lockHide(); B.hold = false; B.delay = 0;
      Object.keys(snap).forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
      window.Capacitor = capSnap; if (window.Capacitor === undefined) delete window.Capacitor;
      _bio.avail = null; _bio.busy = false; _bio.closedAt = null;
      window.toast = tSnap; settingsPage = null; navigateTo('today');
    }
  }
  /* ---------- audit 4: a restore is read-before-write too (dp.pullFirst) ----------
     The pull a restore starts can fail (offline, a slow script). The next save then pushed the
     restored, older state, and the Sheet's saveState_ replaces _State whole: days logged since the
     backup were gone from the Sheet, which on a new phone was their only copy. */
  {
    const ks = ['dp.settings', 'dp.pullFirst', 'dp.notes', 'dp.listAt', 'dp.listDel', 'dp.touched', 'dp.cfgAt', 'dp.sampleMeta'];
    const sn = {}; ks.forEach(k => { sn[k] = localStorage.getItem(k); });
    const pullSnap = window.pullState, fetchSnap = window.fetch, confSnapR = window.confirm;
    let posts = 0;
    try {
      window.pullState = () => {};   // the restore's pull never lands (offline)
      window.fetch = () => { posts++; return Promise.resolve(); };
      window.confirm = () => true;
      const URL1 = 'https://script.google.com/macros/s/RESTORE1/exec', URL2 = 'https://script.google.com/macros/s/RESTORE2/exec';
      localStorage.removeItem('dp.pullFirst');
      localStorage.setItem('dp.settings', JSON.stringify({ syncUrl: URL1 }));
      const restore = async obj => { let r = null; importData(new File([JSON.stringify(obj)], 'b.json', { type: 'application/json' }), okk => { r = okk; }); await until(() => r !== null); return r; };
      const r1 = await restore({ _at: Date.now() - 864e5, notes: [{ id: 'nA4', text: 'from the backup', color: '', created: T }] });
      posts = 0; pushState(true);
      ok('audit 4 restore: a linked phone holds its pushes until the Sheet has been read', r1 === true && localStorage.getItem('dp.pullFirst') === URL1 && posts === 0, { r1, hold: localStorage.getItem('dp.pullFirst'), posts });
      localStorage.removeItem('dp.pullFirst');
      localStorage.setItem('dp.settings', JSON.stringify({ syncUrl: '' }));
      const r2 = await restore({ _at: Date.now() - 864e5, settings: { syncUrl: URL2, name: 'Me' }, notes: [{ id: 'nA5', text: 'x', color: '', created: T }] });
      posts = 0; pushState(true);
      ok('audit 4 restore: …and so does a link that arrives inside the backup', r2 === true && DB.settings().syncUrl === URL2 && localStorage.getItem('dp.pullFirst') === URL2 && posts === 0, { r2, hold: localStorage.getItem('dp.pullFirst'), posts });
      localStorage.setItem('dp.settings', JSON.stringify({ syncUrl: '' })); localStorage.removeItem('dp.pullFirst');
      const r3 = await restore({ notes: [{ id: 'nA6', text: 'y', color: '', created: T }] });
      ok('audit 4 restore: …while a phone with no link gets no hold', r3 === true && !localStorage.getItem('dp.pullFirst'));
      /* A backup file from somebody else: the app would load the link in it as a script and send the journal there. */
      const said = [], URL9 = 'https://script.google.com/macros/s/SOMEBODY/exec'; let yes = true, pulls = 0; window.pullState = () => { pulls++; };
      window.confirm = q => { said.push(q); return /linked to a Google Sheet/.test(q) ? yes : true; };
      const link = async (mine, theirs, answer) => { said.length = 0; pulls = 0; yes = answer; localStorage.removeItem('dp.pullFirst'); localStorage.setItem('dp.settings', JSON.stringify({ syncUrl: mine }));
        const r = await restore({ _at: Date.now() - 864e5, settings: { syncUrl: theirs, name: 'Me' }, notes: [{ id: 'nA7', text: 'z', color: '', created: T }] });
        return { r, url: DB.settings().syncUrl, name: DB.settings().name, asked: said.filter(q => /linked to a Google Sheet/.test(q)).length, shown: typeof theirs === 'string' && said.some(q => q.includes(theirs)), pulls, hold: localStorage.getItem('dp.pullFirst') }; };
      let L = await link('', URL9, false);
      ok('restore: a Sheet link inside the file is asked about, with the address, and a No restores without it', L.r === true && L.asked === 1 && L.shown && L.url === '' && L.name === 'Me' && L.pulls === 0 && !L.hold, L);
      L = await link(URL1, URL9, false);
      ok('restore: …and the link that was set here stays', L.url === URL1 && L.hold === URL1, L);
      L = await link(URL1, URL1, false);
      ok('restore: the same link as here is not asked about', L.asked === 0 && L.url === URL1, L);
      L = await link('', URL9, true);
      ok('restore: a Yes keeps it, and it is read before anything is sent', L.asked === 1 && L.url === URL9 && L.hold === URL9, L);
      const bad = []; for (const u of ['https://evil.example/x', 'http://script.google.com/macros/s/A/exec', 'https://script.google.com.evil.example/macros/s/A/exec', 'javascript:alert(1)', 'data:text/javascript,alert(1)', { toString: 1 }, ['https://evil.example/exec']]) { const x = await link('', u, true); if (x.url || x.asked || x.pulls || x.r !== true) bad.push([JSON.stringify(u), x]); }
      ok('restore: an address that is no Sheet script is never taken over, nor asked about', !bad.length, bad);
    } finally {
      window.pullState = pullSnap; window.fetch = fetchSnap; window.confirm = confSnapR;
      ks.forEach(k => { if (sn[k] != null) localStorage.setItem(k, sn[k]); else localStorage.removeItem(k); });
    }
  }
  /* ---------- audit 4: native reminder scheduling ---------- */
  {
    const ks = ['dp.reminders', 'dp.events', 'dp.listAt', 'dp.listDel'];
    const sn = {}; ks.forEach(k => { sn[k] = localStorage.getItem(k); });
    const capSnapA = window.Capacitor;
    let fs = [], ln = [], asked = 0, perm = 'granted';
    window.Capacitor = { Plugins: {
      LocalNotifications: { checkPermissions: async () => ({ display: perm }), requestPermissions: async () => { asked++; return { display: perm }; },
        getPending: async () => ({ notifications: [] }), cancel: async () => {}, schedule: async (o) => { ln.push(o.notifications); } },
      FullScreenAlarm: { schedule: async (o) => { fs.push(o.alarms); return {}; } } } };
    try {
      // an event next week, no daily reminder: its alarm must be planned, not wiped
      const nd = addDays(T, 3);
      localStorage.setItem('dp.reminders', '[]');
      localStorage.setItem('dp.events', JSON.stringify([{ id: 'evA4', date: nd, time: '09:00', label: 'Dentist', alarm: true }]));
      fs = []; await setupReminders(); await sleep(20);
      ok('audit 4 reminders: with no daily reminder, a later day\'s event alarm is still scheduled', fs.length > 0 && fs[fs.length - 1].length === 1 && fs[fs.length - 1][0].title.includes('Dentist'), fs);
      // the plan is kept fresh while the app stays alive: a day later, or in another time zone
      localStorage.setItem('dp.reminders', JSON.stringify([{ id: 'rA4', time: '07:30', label: 'Stretch', enabled: true, mode: 'notify' }]));
      const plans = () => ln.filter(x => x.some(n => /Stretch/.test(n.title))).length;   // the reminder's own schedule calls
      ln = []; await setupReminders(); await sleep(20);
      const n0 = plans();
      ok('audit 4 reminders: a fresh plan is not redone on every return to the app', n0 === 1 && (await remRefreshIfStale()) === false && plans() === n0, n0);
      _remPlan.at -= 13 * 3600000;
      ok('audit 4 reminders: a plan 13 h old is redone on return (a week ahead, from today)', (await remRefreshIfStale()) === true && plans() === n0 + 1, plans());
      _remPlan.tz += 330;
      ok('audit 4 reminders: …and so is one made in another time zone', (await remRefreshIfStale()) === true && plans() === n0 + 2);
      perm = 'denied'; asked = 0; _remPlan.at -= 13 * 3600000;
      ok('audit 4 reminders: …but never by asking for notification permission', (await remRefreshIfStale()) === false && asked === 0);
      // a year of timed events: ids stay under the ones other features own (399, 700+), nearest first
      perm = 'granted';
      const evs = []; for (let i = 1; i <= 420; i++) evs.push({ id: 'evY' + i, date: addDays(T, i), time: '08:00', label: 'Class ' + i, alarm: false });
      localStorage.setItem('dp.events', JSON.stringify(evs.reverse()));   // stored farthest first
      ln = []; await setupReminders(); await sleep(20);
      const mine = [].concat(...ln.filter(x => x.some(n => /Class|Stretch/.test(n.title))));
      ok('audit 4 reminders: hundreds of future events never take an id another feature owns (399, 700+)', mine.length > 0 && mine.length <= 398 && mine.every(n => n.id >= 1 && n.id < 399), { n: mine.length, max: Math.max(...mine.map(n => n.id)) });
      ok('audit 4 reminders: …and the nearest ones are the ones planned', mine.some(n => /Class 1$/.test(n.title)) && !mine.some(n => /Class 420$/.test(n.title)));
    } finally {
      window.Capacitor = capSnapA; _remPlan = null;
      ks.forEach(k => { if (sn[k] != null) localStorage.setItem(k, sn[k]); else localStorage.removeItem(k); });
    }
  }
  /* ---------- audit 4: Health Connect / screen time readings that cannot be true ----------
     The native screen-time count pairs open/close per activity, so two activities open at once (split
     screen, a picture-in-picture player) can add up past 24 h; a plugin bug can hand back a string or
     a negative. They were stored as they came: "26h40m screen time" on the Log and in Stats, and a
     33-hour night filled into the Log's sleep. */
  {
    const capSnapH = window.Capacitor, logSnapH = logDate;
    const ks = ['dp.entries', 'dp.health', 'dp.settings'];
    const sn = ks.map(k => [k, localStorage.getItem(k)]);
    const LN = { checkPermissions: () => Promise.resolve({ display: 'denied' }), cancel: () => Promise.resolve(), schedule: () => Promise.resolve() };
    const HC = {
      day: ({ date }) => Promise.resolve(date === T ? { steps: -40, distanceMeters: 'lots', caloriesKcal: 2100.6, sleepMinutes: 2000, exerciseMinutes: 35, heartRateAvg: 0 } : { steps: 5000, sleepMinutes: 420 }),
      screenTimeForDay: ({ date }) => Promise.resolve(date === T ? { screenTimeMinutes: 1600, idleSleepMinutes: 9999 } : { screenTimeMinutes: 200 }),
    };
    try {
      window.Capacitor = { Plugins: { LocalNotifications: LN, HealthConnect: HC } };
      const st = DB.settings(); st.autoTrack = Object.assign({}, AUTOTRACK_DEF); DB.saveSettings(st);
      localStorage.setItem('dp.health', '{}');
      localStorage.setItem('dp.entries', JSON.stringify({ [T]: { mood: 6, habits: {}, updatedAt: new Date(Date.now() - 5000).toISOString() } }));
      logDate = T; loadDraft();
      await syncHealth({ silent: true });
      const h = healthStore()[T] || {};
      ok('audit 4 health: screen time over 24 h, a 33-hour sleep and a negative step count are not stored', h.screenMin == null && h.sleepMin == null && h.steps == null, h);
      ok('audit 4 health: …nor a distance that is not a number or a heart rate of 0, while the believable readings are kept', h.distanceKm == null && h.hr == null && h.calories === 2101 && h.exerciseMin === 35, h);
      ok('audit 4 health: …and no impossible night is filled into the Log', !('sleepHours' in (DB.entry(T) || {})) && (draft.sleepHours == null || draft.sleepHours === ''), { e: DB.entry(T), d: draft.sleepHours });
      ok('audit 4 health: past days still read normally', (healthStore()[addDays(T, -1)] || {}).steps === 5000 && (healthStore()[addDays(T, -1)] || {}).screenMin === 200);
    } catch (e) {
      fail++; R.push('FAIL the audit 4 health block threw: ' + (e && e.stack || e));
    } finally {
      window.Capacitor = capSnapH; if (window.Capacitor === undefined) delete window.Capacitor;
      sn.forEach(([k, v]) => { if (v != null) localStorage.setItem(k, v); else localStorage.removeItem(k); });
      logDate = logSnapH; loadDraft();
    }
  }
  /* ---------- v274: CSV import reads the picked file ---------- */
  {
    const spSnap = settingsPage;
    try {
      navigateTo('settings'); settingsPage = 'data'; renderSettings();
      const inp = document.getElementById('csvi-file');
      Object.defineProperty(inp, 'files', { configurable: true, value: [new File(['date,mood\n2026-01-05,7\n'], 'mine.csv', { type: 'text/csv' })] });
      inp.dispatchEvent(new Event('change', { bubbles: true }));
      await until(() => !!_csvImp, 2000);
      ok('csv: picking a file reads it and shows the preview', !!_csvImp && _csvImp.name === 'mine.csv' && /mine\.csv/.test(document.getElementById('s-settings').textContent) && !!document.getElementById('csvi-go'), _csvImp);
    } finally { _csvImp = null; settingsPage = spSnap; navigateTo('today'); }
  }
  /* ---------- v275: hold a habit on the Log to write its note ---------- */
  {
    const eSnap = localStorage.getItem('dp.entries'), hSnap = localStorage.getItem('dp.habitcfg');
    const P = (type, el) => el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: 10, clientY: 10 }));
    try {
      localStorage.setItem('dp.habitcfg', JSON.stringify([{ key: 'workout', emoji: '💪', label: 'Workout' }]));
      DB.saveEntries({}); reloadCfg(); logDate = todayStr(); loadDraft(); navigateTo('today');
      const chip = () => document.querySelector('#s-today [data-habit="workout"]');
      P('pointerdown', chip()); await sleep(120); P('pointerup', chip()); chip().click(); await sleep(600);
      ok('hnote: a quick tap still ticks, and opens no sheet', !hnoteIsOpen() && hVal(draft, 'workout') === H_DONE);
      chip().click(); await sleep(20);   // untick again
      P('pointerdown', chip()); await sleep(650);
      ok('hnote: holding a habit opens its note', hnoteIsOpen() && _hn && _hn.key === 'workout');
      P('pointerup', chip()); chip().click(); await sleep(20);
      ok('hnote: …and letting go does not tick it', hVal(draft, 'workout') !== H_DONE && hnoteIsOpen());
      hnoteClose();
      P('pointerdown', chip()); chip().dispatchEvent(new MouseEvent('pointermove', { bubbles: true, clientX: 60, clientY: 10 })); await sleep(650);
      ok('hnote: moving the finger (a scroll) cancels the hold', !hnoteIsOpen());
      P('pointerup', chip());
    } finally {
      hnoteClose();
      if (eSnap != null) localStorage.setItem('dp.entries', eSnap); else localStorage.removeItem('dp.entries');
      if (hSnap != null) localStorage.setItem('dp.habitcfg', hSnap); else localStorage.removeItem('dp.habitcfg');
      reloadCfg(); loadDraft(); navigateTo('today');
    }
  }

  /* ---------- Focus space media: never precached, cached on first use ----------
     The real sw.js, run against a fake `caches` and `fetch`: install, a scene fetched twice,
     then a new release's activate. */
  {
    try {
      const src = await new Promise((res, rej) => { const x = new XMLHttpRequest(); x.open('GET', 'sw.js'); x.onload = () => res(x.responseText); x.onerror = () => rej(new Error('sw.js did not load')); x.send(); });
      const handlers = {}, store = new Map(), net = [];
      const keyOf = r => (r && r.url) || String(r);
      const cacheOf = name => {
        if (!store.has(name)) store.set(name, new Map());
        const m = store.get(name);
        return { addAll: async list => { list.forEach(u => m.set(new URL(u && u.url || u, 'https://daylog.test/').href, 'precached')); },
          put: async (req, res) => { m.set(keyOf(req), res); }, match: async req => m.get(keyOf(req)) };
      };
      const fakeCaches = { open: async n => cacheOf(n), keys: async () => [...store.keys()], delete: async n => store.delete(n), match: async () => undefined };
      const fakeSelf = { addEventListener: (t, f) => { handlers[t] = f; }, skipWaiting: () => {}, clients: { claim: async () => {} } };
      const fakeFetch = async req => { net.push(keyOf(req)); return { ok: true, status: 200, url: keyOf(req), clone() { return this; } }; };
      new Function('self', 'caches', 'fetch', 'location', 'clients', src)(fakeSelf, fakeCaches, fakeFetch, { origin: 'https://daylog.test' }, {});
      let w8; handlers.install({ waitUntil: p => { w8 = p; } }); await w8;
      const release = [...store.keys()][0], pre = [...(store.get(release) || new Map()).keys()];
      ok('sw.js: the install precache is the app shell, and no Focus space media', store.size === 1 && pre.length > 10 && pre.some(u => u.endsWith('/app.js')) && !pre.some(u => u.includes('/site/focus/')), pre.filter(u => u.includes('focus')));
      const get = async url => { let p = null; handlers.fetch({ request: { method: 'GET', url }, respondWith: x => { p = x; } }); return p && await p; };
      const U = 'https://daylog.test/site/focus/ocean.webp';
      const a = await get(U), b = await get(U);
      ok('sw.js: a scene photo is fetched once, then served from the cache (works offline after the first time)', !!a && !!b && net.filter(u => u === U).length === 1, net);
      const media = [...store.keys()].find(k => k !== release && store.get(k).has(U));
      ok('…and kept in a cache of its own, not the release cache', !!media && !store.get(release).has(U));
      await get('https://daylog.test/site/focus/cafe.m4a');
      ok('…the same for a sound loop', store.get(media).has('https://daylog.test/site/focus/cafe.m4a'));
      store.set('daily-pulse-v1', new Map());   // an older release's cache
      let w9; handlers.activate({ waitUntil: p => { w9 = p; } }); await w9;
      ok('sw.js: a new release clears old release caches and keeps the scenes already saved', !store.has('daily-pulse-v1') && store.has(media) && store.has(release) && store.get(media).has(U));

      /* v286: a network that is up but sends nothing (weak signal) must not leave a white screen.
         Same real sw.js, with the wait cut to 40 ms. */
      {
        const h2 = {}, st2 = new Map(), pend = [];
        const strip = u => String(u).split('?')[0];
        const c2 = name => { if (!st2.has(name)) st2.set(name, new Map()); const m = st2.get(name);
          return { addAll: async list => { list.forEach(u => { const k = u && u.url || u; m.set(new URL(k, 'https://daylog.test/').href, { body: 'cached ' + (u && u.url ? './' + new URL(k).pathname.split('/').pop() : u) }); }); },
            put: async (req, res) => { m.set(keyOf(req), res); },
            match: async (req, o) => { const k = new URL(keyOf(req), 'https://daylog.test/').href;
              for (const [u, v] of m) if (u === k || (o && o.ignoreSearch && strip(u) === strip(k))) return v; } }; };
        const fc2 = { open: async n => c2(n), keys: async () => [...st2.keys()], delete: async n => st2.delete(n),
          match: async (req, o) => { const k = new URL(keyOf(req), 'https://daylog.test/').href;
            for (const m of st2.values()) for (const [u, v] of m) if (u === k || (o && o.ignoreSearch && strip(u) === strip(k))) return v; } };
        let netMode = 'stall';
        const ff2 = () => netMode === 'stall' ? new Promise(r => pend.push(r))
          : netMode === 'down' ? Promise.reject(new TypeError('offline'))
          : Promise.resolve({ ok: true, status: 200, body: 'fresh', clone() { return this; } });
        new Function('self', 'caches', 'fetch', 'location', 'clients', src.replace(/NET_WAIT_MS = \d+/, 'NET_WAIT_MS = 40'))(
          { addEventListener: (t, f) => { h2[t] = f; }, skipWaiting: () => {}, clients: { claim: async () => {} } }, fc2, ff2, { origin: 'https://daylog.test' }, {});
        let w; h2.install({ waitUntil: p => { w = p; } }); await w;
        const go = (url, mode) => { let p = null, keep = null; h2.fetch({ request: { method: 'GET', url, mode }, respondWith: x => { p = x; }, waitUntil: x => { keep = x; } }); return { p, keep }; };
        const within = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r('WAITING'), ms))]);
        const nav = go('https://daylog.test/', 'navigate'), css = go('https://daylog.test/styles.css?v=999');
        const navR = await within(nav.p, 30), cssR = await within(css.p, 30);
        // v299: a launch never waits on the network (an 8 s cold start on a mid-range phone).
        ok('sw.js: the app page comes from this version\'s cache at once, even on a silent network', navR && navR.body === 'cached ./', navR);
        ok('sw.js: …a ?v= file too (matched without its ?v=)', cssR && cssR.body === 'cached ./styles.css', cssR);
        ok('sw.js: …and no network request was made for them', pend.length === 0, pend.length);
        const relName = [...st2.keys()][0];
        const none = go('https://daylog.test/not-cached.js');
        ok('sw.js: silent network, nothing cached: it keeps waiting for the network', await within(none.p, 200) === 'WAITING');
        pend.splice(0).forEach(r => r({ ok: true, status: 200, body: 'arrived', clone() { return this; } }));
        ok('…and serves the network answer when it comes', ((await none.p) || {}).body === 'arrived');
        await none.keep;
        ok('sw.js: …and saves it in this version\'s cache', (st2.get(relName).get('https://daylog.test/not-cached.js') || {}).body === 'arrived');
        netMode = 'ok';
        ok('sw.js: a working network: this version\'s app.js still comes from its cache (new versions arrive as a new sw.js)', ((await within(go('https://daylog.test/app.js?v=999').p, 1500)) || {}).body === 'cached ./app.js');
        ok('sw.js: a file this version has not cached comes from the network', ((await within(go('https://daylog.test/other.js').p, 1500)) || {}).body === 'fresh');
        netMode = 'down';
        const offR = await within(go('https://daylog.test/app.js?v=999').p, 30);
        ok('sw.js: no network at all: the cached copy at once', !!offR && /^(fresh|cached \.\/app\.js)$/.test(offR.body), offR);
      }
    } catch (e) { fail++; R.push('FAIL the Focus space sw.js test threw: ' + (e && e.stack || e)); }
  }

  /* ---------- Trips: the native engine with a fake DaylogTrip plugin, and the browser engine ----------
     The real Start/Stop buttons and the real settle path; the fake keeps "files" the way TripService does:
     rows appended while running, a record of how it ended, deleted only on discard. */
  {
    const KEYS = ['dp.trips', 'dp.tripLive'];
    const sn = KEYS.map(k => [k, localStorage.getItem(k)]);
    const capSnap = window.Capacitor, tSnap = window.toast, ssSnap = window.safeSet;
    const geoDesc = Object.getOwnPropertyDescriptor(navigator, 'geolocation');
    const setGeo = v => { try { Object.defineProperty(navigator, 'geolocation', { value: v, configurable: true }); } catch (e) {} };
    const toasts = [];
    const lat0 = 13.0827, lon0 = 80.2707, M = 6371008.8 * Math.PI / 180;
    const row = (dx, s, t0, o) => [t0 + s * 1000, lat0, lon0 + dx / (M * Math.cos(lat0 * Math.PI / 180)), (o && o.acc) || 6, (o && o.alt != null) ? o.alt : 21.5, (o && o.spd != null) ? o.spd : 1.4];
    const walkRows = (t0, n, step) => { const r = []; for (let i = 0; i < n; i++) r.push(row(i * (step || 1.4), i, t0)); return r; };
    const F = {
      perm: { location: 'granted', precise: true, gps: true }, reqPerm: null, running: null, files: new Map(), ls: [], calls: [], startErr: null, n: 0,
      async permission() { return Object.assign({}, this.perm); },
      async requestPermission() { this.calls.push('request'); if (this.reqPerm) this.perm = Object.assign({}, this.reqPerm); return Object.assign({}, this.perm); },
      async start(o) {
        if (this.startErr) { const e = new Error('no'); e.code = this.startErr; throw e; }
        if (this.running) { const e = new Error('busy'); e.code = 'busy'; throw e; }
        const id = 'tn' + (++this.n), startedAt = Date.now();
        this.running = { id, kind: o.kind, startedAt };
        this.files.set(id, { meta: { id, kind: o.kind, startedAt, endedAt: 0, reason: '' }, rows: [] });
        return { id, kind: o.kind, startedAt };
      },
      end(reason) { const r = this.running; this.running = null; const f = this.files.get(r.id); f.meta.endedAt = Date.now(); f.meta.reason = reason; return Object.assign({ total: f.rows.length }, f.meta); },
      async stop() { if (!this.running) { const e = new Error('not running'); e.code = 'not_running'; throw e; } const m = this.end('user'); this.emit({ running: false, id: m.id, reason: 'user' }); return m; },
      async status() {
        const pending = [...this.files.values()].filter(f => f.meta.endedAt).map(f => Object.assign({ total: f.rows.length }, f.meta));
        return Object.assign({ running: !!this.running, pending, gps: this.perm.gps }, this.running || {});
      },
      async points(o) { const f = this.files.get(o.id); if (!f) { const e = new Error('nf'); e.code = 'not_found'; throw e; } return { id: o.id, from: o.from, total: f.rows.length, points: f.rows.slice(o.from, o.from + o.limit) }; },
      async discard(o) { this.calls.push('discard:' + o.id); return { removed: this.files.delete(o.id) }; },
      addListener(ev, fn) { if (ev === 'tripState') this.ls.push(fn); return Promise.resolve({ remove() {} }); },
      emit(s) { this.ls.forEach(f => f(s)); },
      async openSettings() { this.calls.push('settings'); }, async openLocationSettings() { this.calls.push('locset'); },
    };
    const LN = { checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }), schedule: async () => {}, cancel: async () => {}, getPending: async () => ({ notifications: [] }), addListener: () => {}, registerActionTypes: async () => {} };
    const sc = () => document.getElementById('s-trips');
    const tap = sel => { const b = sc().querySelector(sel); if (b) b.click(); return !!b; };
    try {
      window.toast = m => { toasts.push(String(m)); };
      localStorage.removeItem('dp.trips'); localStorage.removeItem('dp.tripLive');
      window.Capacitor = { Plugins: { DaylogTrip: F, LocalNotifications: LN } };
      _trip = null; _tripOpen = null; _tripIssue = null; _tripKind = null; _tripHooked = false; _tripChain = null; _tripWiped = false; _tripSettling.clear();
      ok('trips native: build 125 is the native engine', tripMode() === 'native');
      show('trips');
      ok('trips native: Start, and the screen says it keeps going with the screen off', !!sc().querySelector('[data-trip-start]') && /screen off/.test(sc().textContent));

      // -- permission refused: say why, offer the way to Settings --
      F.perm = { location: 'prompt', precise: true, gps: true }; F.reqPerm = { location: 'denied', precise: false, gps: true };
      tap('[data-trip-kind="run"]'); tap('[data-trip-start]');
      await until(() => !_tripBusy && _tripIssue);
      ok('trips native: it asks for location first', F.calls.includes('request'));
      ok('trips native: refused → no trip, and the card says what to do', !_trip && _tripIssue === 'denied' && /not allowed to use your location/.test(sc().textContent) && /Allow only while using the app/.test(sc().textContent));
      tap('[data-trip-settings]'); await sleep(0);
      ok('trips native: …with a button to the app\'s settings', F.calls.includes('settings'));
      F.perm = { location: 'granted', precise: false, gps: true };
      tap('[data-trip-start]'); await until(() => !_tripBusy && _tripIssue === 'precise');
      ok('trips native: approximate location only → asks for precise', !_trip && _tripIssue === 'precise' && /precise location/.test(sc().textContent));
      F.perm = { location: 'granted', precise: true, gps: false };
      tap('[data-trip-start]'); await until(() => !_tripBusy && _tripIssue === 'gps');
      ok('trips native: location switched off → says so, with a button to turn it on', !_trip && /Location is turned off/.test(sc().textContent) && tap('[data-trip-locset]'));
      await sleep(0);
      ok('trips native: …which opens the location settings', F.calls.includes('locset'));
      F.perm = { location: 'granted', precise: true, gps: true }; F.startErr = 'start_failed';
      tap('[data-trip-start]'); await until(() => !_tripBusy && _tripIssue === 'failed');
      ok('trips native: Android refusing the start is said plainly', !_trip && /did not start/.test(sc().textContent));
      F.startErr = null;

      // -- a trip: start, fixes, live view, stop --
      tap('[data-trip-start]');
      await until(() => _trip && !_tripBusy);
      ok('trips native: Start starts the service with the kind picked', _trip && _trip.src === 'native' && _trip.kind === 'run' && F.running && F.running.kind === 'run' && !_tripIssue);
      ok('trips native: the live card: time, distance, stop, the canvas, no Start', !!sc().querySelector('[data-trip-stop]') && !!sc().querySelector('canvas[data-trip-cv="live"]') && !sc().querySelector('[data-trip-start]') && /pace now/.test(sc().textContent));
      const id1 = _trip.id, t1 = _trip.start;
      F.files.get(id1).rows.push(...walkRows(t1 + 2000, 60, 3));   // 3 m/s for a minute
      await tripPull(_trip); tripLivePaint();
      ok('trips native: fixes are read from the service and add up', Math.abs(_trip.dist - 177) < 4 && _trip.from === 60, [_trip.dist, _trip.from]);
      ok('trips native: …and shown', /1[78]\d m/.test(sc().querySelector('[data-trip-el="dist"]').textContent) && /GPS ±6 m/.test(sc().querySelector('[data-trip-el="gps"]').textContent), sc().querySelector('[data-trip-el="dist"]').textContent);
      F.files.get(id1).rows.push(...walkRows(t1 + 62000, 40, 3).map(r => { r[2] += 180 / (M * Math.cos(lat0 * Math.PI / 180)); return r; }));
      await tripPull(_trip);
      ok('trips native: the next read starts where the last stopped (live: the last step may wait for its second fix)', _trip.from === 100 && Math.abs(_trip.dist - 294) < 9, [_trip.from, _trip.dist]);
      renderDrawer();
      ok('trips native: the menu row says it is recording', /Recording · /.test((document.querySelector('#drawer-list [data-screen="trips"]') || {}).textContent || ''));
      tap('[data-trip-stop]');
      await until(() => !_trip && tripById(id1));
      const s1 = tripById(id1);
      ok('trips native: Stop saves the trip', !!s1 && s1.kind === 'run' && s1.src === 'native' && Math.abs(s1.dist - 297) < 6 && s1.alt === true && s1.n === 100, s1);
      ok('trips native: …then the service\'s file is deleted, once it is saved', F.calls.includes('discard:' + id1) && !F.files.has(id1));
      ok('trips native: …and the toast names it', toasts.some(m => /^Saved: .*run · 29\d m/.test(m)), toasts.slice(-2));
      await sleep(30);
      ok('trips native: the stop event that follows does not save it twice', tripsAll().filter(t => t.id === id1).length === 1);
      ok('trips native: the list shows it', !!sc().querySelector(`[data-trip-open="${id1}"]`));

      // -- stopped from the notification while Daylog is open --
      tap('[data-trip-start]'); await until(() => _trip && !_tripBusy);
      const id2 = _trip.id;
      F.files.get(id2).rows.push(...walkRows(_trip.start + 1000, 50, 2));
      F.end('notification'); F.emit({ running: false, id: id2, reason: 'notification' });
      await until(() => !_trip && tripById(id2));
      ok('trips native: Stop in the notification saves it too', !!tripById(id2) && !F.files.has(id2) && toasts.some(m => /^Saved: /.test(m)));

      // -- a trip that ended while Daylog was closed (killed, or the 12-hour stop) --
      _trip = null;
      const tK = Date.now() - 3600000;
      F.files.set('tk9', { meta: { id: 'tk9', kind: 'cycle', startedAt: tK, endedAt: tK + 900000, reason: 'killed' }, rows: walkRows(tK + 5000, 120, 6) });
      F.files.set('tc9', { meta: { id: 'tc9', kind: 'drive', startedAt: tK - 43200000, endedAt: tK, reason: 'cap' }, rows: walkRows(tK - 43190000, 50, 20) });
      await tripAttach();
      ok('trips native: at the next start, a trip cut off is saved', !!tripById('tk9') && tripById('tk9').kind === 'cycle' && !F.files.has('tk9') && toasts.some(m => /cut off is saved/.test(m)));
      ok('trips native: …and one the 12-hour limit stopped says so', !!tripById('tc9') && toasts.some(m => /12 hours/.test(m)));

      // -- the app restarted while a trip runs: picked up, not started twice --
      F.running = { id: 'tr7', kind: 'scooter', startedAt: Date.now() - 600000 };
      F.files.set('tr7', { meta: { id: 'tr7', kind: 'scooter', startedAt: F.running.startedAt, endedAt: 0, reason: '' }, rows: walkRows(F.running.startedAt + 1000, 30, 10) });
      _trip = null;
      await tripAttach();
      ok('trips native: a running trip is picked up after a restart, with what it recorded', _trip && _trip.id === 'tr7' && _trip.kind === 'scooter' && Math.abs(_trip.dist - 290) < 3, _trip && [_trip.id, _trip.dist]);
      ok('trips native: …the start time is the service\'s', _trip.start === F.running.startedAt);
      F.perm.gps = false; F.emit({ running: true, id: 'tr7', gps: false });
      renderTrips();
      ok('trips native: location switched off mid-trip is shown', /Location is off/.test(sc().querySelector('[data-trip-el="gps"]').textContent));
      F.perm.gps = true;

      // -- storage full: the file is kept until the trip is saved --
      window.safeSet = (k, v) => k === 'dp.trips' ? false : ssSnap(k, v);
      tap('[data-trip-stop]');
      await until(() => !_trip);
      ok('trips native: a full phone keeps the service\'s file, and says so', !tripById('tr7') && F.files.has('tr7') && toasts.some(m => /storage is full/.test(m)));
      window.safeSet = ssSnap;
      await tripAttach();
      ok('trips native: …and the next return saves it', !!tripById('tr7') && !F.files.has('tr7'));

      // -- nothing recorded --
      tap('[data-trip-start]'); await until(() => _trip && !_tripBusy);
      const id3 = _trip.id;
      tap('[data-trip-stop]'); await until(() => !_trip);
      ok('trips native: a trip with no route is not saved, its file goes, and it says why', !tripById(id3) && !F.files.has(id3) && toasts.some(m => /no GPS route yet/.test(m)));

      // -- Delete everything while recording --
      tap('[data-trip-start]'); await until(() => _trip && !_tripBusy);
      const id4 = _trip.id; F.files.get(id4).rows.push(...walkRows(_trip.start + 1000, 30, 3));
      F.files.set('tz1', { meta: { id: 'tz1', kind: 'walk', startedAt: 1, endedAt: 2, reason: 'killed' }, rows: walkRows(1000, 20, 3) });
      const n0 = tripsAll().length;
      await tripWipe();
      await sleep(20);
      ok('trips native: Delete everything stops the trip and drops the unsaved files, saving nothing', !F.running && !F.files.has(id4) && !F.files.has('tz1') && tripsAll().length === n0 && !_trip);
      _tripWiped = false;

      // -- the browser engine --
      delete window.Capacitor;
      let onPos = null, onErr = null, cleared = 0, opts = null;
      setGeo({ watchPosition(a, b, o) { onPos = a; onErr = b; opts = o; return 42; }, clearWatch(w) { if (w === 42) cleared++; } });
      ok('trips web: a browser with geolocation is the web engine', tripMode() === 'web');
      renderTrips();
      tap('[data-trip-kind="walk"]'); tap('[data-trip-start]');
      await until(() => _trip && !_tripBusy);
      ok('trips web: Start watches the position, high accuracy', _trip && _trip.src === 'web' && typeof onPos === 'function' && opts && opts.enableHighAccuracy === true);
      ok('trips web: the live card says it only records while the page is open', /only while this page is open/.test(sc().textContent));
      const tw = Date.now();
      for (let i = 0; i < 40; i++) onPos({ timestamp: tw + i * 1000, coords: { latitude: lat0, longitude: lon0 + i * 2 / (M * Math.cos(lat0 * Math.PI / 180)), accuracy: 8, altitude: null, speed: 2 } });
      ok('trips web: positions add up', Math.abs(_trip.dist - 78) < 3, _trip.dist);
      tripLiveSave(_trip, true);
      const lv = JSON.parse(localStorage.getItem('dp.tripLive') || 'null');
      ok('trips web: what was kept is in dp.tripLive in case the tab closes', lv && lv.id === _trip.id && lv.pts.length === _trip.pts.length && lv.kind === 'walk');
      onErr({ code: 2 });
      ok('trips web: no position for a while is shown, the trip goes on', _trip && _trip.gps === 'off');
      const idw = _trip.id;
      tap('[data-trip-stop]');
      await until(() => !_trip);
      ok('trips web: Stop saves it, stops watching, clears dp.tripLive', !!tripById(idw) && tripById(idw).src === 'web' && cleared === 1 && localStorage.getItem('dp.tripLive') === null);
      tap('[data-trip-start]'); await until(() => _trip && !_tripBusy);
      onErr({ code: 1 });
      ok('trips web: location refused at the start: no trip, and how to allow it', !_trip && _tripIssue === 'web-denied' && /not allowed to read your location/.test(sc().textContent) && localStorage.getItem('dp.tripLive') === null);
    } catch (e) { fail++; R.push('FAIL the trips async tests threw: ' + (e && e.stack || e)); }
    finally {
      try { if (_trip && _trip.src === 'web') tripWebEnd(_trip); } catch (e) {}
      _trip = null; _tripOpen = null; _tripIssue = null; _tripKind = null; _tripHooked = false; _tripChain = null; _tripWiped = false; tripTickStop();
      window.toast = tSnap; window.safeSet = ssSnap;
      window.Capacitor = capSnap; if (window.Capacitor === undefined) delete window.Capacitor;
      if (geoDesc) Object.defineProperty(navigator, 'geolocation', geoDesc); else { try { delete navigator.geolocation; } catch (e) {} }
      sn.forEach(([k, v]) => { if (v != null) localStorage.setItem(k, v); else localStorage.removeItem(k); });
      show('today');
    }
  }

  /* ---------- Trips: share a trip as a picture (2026-12-08) ----------
     jsdom cannot draw, so after the first check tripShareBlob is swapped for one that returns a
     tiny PNG-typed blob; everything after it is the real path: the sheet, the native shareFile,
     deliverCard's ladder, Web Share, a download, the screenshot hint. */
  {
    const snTrips = localStorage.getItem('dp.trips');
    const capSnap = window.Capacitor, tSnap = window.toast, blobSnap = window.tripShareBlob, urlC = URL.createObjectURL, urlR = URL.revokeObjectURL;
    const csSnap = Object.getOwnPropertyDescriptor(navigator, 'canShare'), shSnap = Object.getOwnPropertyDescriptor(navigator, 'share');
    const aClick = HTMLAnchorElement.prototype.click;
    const LN = { checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }), schedule: async () => {}, cancel: async () => {}, getPending: async () => ({ notifications: [] }), addListener: () => {}, registerActionTypes: async () => {} };
    const toasts = [], q = s => document.querySelector('#tripshare ' + s), sheetText = () => document.getElementById('tripshare').textContent;
    try {
      window.toast = m => { toasts.push(String(m)); };
      URL.createObjectURL = () => 'blob:test'; URL.revokeObjectURL = () => {};
      const lat0 = 13.0827, lon0 = 80.2707, M = 6371008.8 * Math.PI / 180, t0 = Date.now() - 3600000;
      const fx = []; for (let i = 0; i <= 300; i++) fx.push({ t: t0 + i * 1000, lat: lat0 + (i * 3) / M, lon: lon0, acc: 5, alt: null, spd: 3 });
      const rec = tripMake({ id: 'trS1', kind: 'run', start: t0, end: t0 + 301000, fixes: fx, src: 'native' });
      localStorage.setItem('dp.trips', JSON.stringify([rec]));
      const fname = 'daylog-trip-' + rec.day + '.png';
      _tshLook = 'dark';
      // 1) a browser that cannot draw (jsdom has no canvas)
      delete window.Capacitor;
      tripShareOpen('trS1');
      await until(() => _tsh && !_tsh.busy);
      ok('share: a browser that cannot draw: the sheet says so, nothing to send', _tsh && _tsh.err === true && /cannot draw the picture/.test(sheetText()) && !!q('[data-tsh-save][disabled]'));
      tripShareClose();
      // 2) the Play app: native shareFile gets the PNG, then the sheet closes
      const png = new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3])], { type: 'image/png' });
      const drawn = [], sent = [];
      window.tripShareBlob = async (t, look, hide) => { drawn.push([t.id, look, hide]); return png; };
      window.Capacitor = { Plugins: { LocalNotifications: LN, DaylogShare: {
        shareFile: async o => { sent.push(o); return { ok: true }; }, shareImage: async o => { sent.push('image:' + o.filename); return { ok: true }; } } } };
      tripShareOpen('trS1');
      await until(() => _tsh && _tsh.blob);
      ok('share: the picture is drawn for that trip, in Dark, with the ends hidden', drawn.length === 1 && drawn[0].join() === 'trS1,dark,true', drawn);
      ok('share: the Play app offers Share only (its WebView has no downloads)', !!q('[data-tsh-send]:not([disabled])') && !q('[data-tsh-save]'));
      q('[data-tsh-look="light"]').click();
      await until(() => _tsh && _tsh.blob && drawn.length === 2);
      ok('share: another look draws it again', drawn.length === 2 && drawn[1].join() === 'trS1,light,true');
      q('[data-tsh-hide]').click();
      await until(() => _tsh && _tsh.blob && drawn.length === 3);
      ok('share: so does the switch', drawn.length === 3 && drawn[2].join() === 'trS1,light,false');
      q('[data-tsh-send]').click();
      await until(() => !tripShareIsOpen());
      ok('share: Share hands the PNG to Android\'s share sheet (shareFile, image/png), then the sheet closes',
        sent.length === 1 && sent[0].mime === 'image/png' && sent[0].filename === fname && sent[0].base64 === 'iVBORw0KGgoBAgM=' && !tripShareIsOpen(), sent);
      // 3) shareFile failing: deliverCard's ladder takes over (shareImage)
      window.Capacitor.Plugins.DaylogShare.shareFile = async () => { throw new Error('no'); };
      sent.length = 0;
      ok('share: shareFile failing falls back to shareImage', await tripShareDeliver(png, fname) === 'native' && sent[0] === 'image:' + fname, sent);
      // 4) a browser with Web Share
      delete window.Capacitor;
      let webGot = null;
      Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true });
      Object.defineProperty(navigator, 'share', { value: async d => { webGot = d; }, configurable: true });
      tripShareOpen('trS1'); await until(() => _tsh && _tsh.blob);
      ok('share: a browser with Web Share offers Share and Save image; the look is remembered, hiding is on again', !!q('[data-tsh-send]') && !!q('[data-tsh-save]') && _tsh.look === 'light' && _tsh.hide === true);
      q('[data-tsh-send]').click();
      await until(() => !tripShareIsOpen());
      ok('share: …Share passes the PNG as a file', !!(webGot && webGot.files && webGot.files[0].name === fname && webGot.files[0].type === 'image/png'));
      Object.defineProperty(navigator, 'share', { value: async () => { const e = new Error('x'); e.name = 'AbortError'; throw e; }, configurable: true });
      tripShareOpen('trS1'); await until(() => _tsh && _tsh.blob);
      q('[data-tsh-send]').click();
      await until(() => _tsh && !_tsh.sending);
      ok('share: …cancelled there, the sheet stays open', tripShareIsOpen() && !_tsh.sending);
      // 5) Save image: a download
      let saved = null;
      HTMLAnchorElement.prototype.click = function () { saved = this.download; };
      q('[data-tsh-save]').click();
      await until(() => !tripShareIsOpen());
      ok('share: Save image downloads the PNG and says so', saved === fname && toasts.includes('Saved to your downloads') && !tripShareIsOpen(), [saved, toasts]);
      // 6) an older Play build without the share plugin: the picture stays, with what to do
      Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true });
      window.Capacitor = { Plugins: { LocalNotifications: LN } };
      HTMLAnchorElement.prototype.click = function () {};
      tripShareOpen('trS1'); await until(() => _tsh && _tsh.blob);
      q('[data-tsh-send]').click();
      await until(() => _tsh && _tsh.hint);
      ok('share: an older Play build with no way out: the picture stays, with how to keep it', tripShareIsOpen() && /screenshot/.test(sheetText()));
    } catch (e) { fail++; R.push('FAIL the trip share async tests threw: ' + (e && e.stack || e)); }
    finally {
      try { tripShareClose(); } catch (e) {}
      _tshLook = 'dark';
      HTMLAnchorElement.prototype.click = aClick;
      window.toast = tSnap; window.tripShareBlob = blobSnap; URL.createObjectURL = urlC; URL.revokeObjectURL = urlR;
      if (csSnap) Object.defineProperty(navigator, 'canShare', csSnap); else { try { delete navigator.canShare; } catch (e) {} }
      if (shSnap) Object.defineProperty(navigator, 'share', shSnap); else { try { delete navigator.share; } catch (e) {} }
      window.Capacitor = capSnap; if (window.Capacitor === undefined) delete window.Capacitor;
      if (snTrips != null) localStorage.setItem('dp.trips', snTrips); else localStorage.removeItem('dp.trips');
    }
  }
  /* ---------- Band data (Play build 127): syncHealth and the Settings switch ---------- */
  {
    const capSnapB = window.Capacitor, logSnapB = logDate, tSnapB = window.toast, spSnapB = settingsPage;
    const ks = ['dp.entries', 'dp.health', 'dp.settings'];
    const sn = ks.map(k => [k, localStorage.getItem(k)]);
    const toasts = [];
    const LN = { checkPermissions: () => Promise.resolve({ display: 'denied' }), cancel: () => Promise.resolve(), schedule: () => Promise.resolve() };
    const full = { steps: 5000, sleepMinutes: 420, restingHeartRate: 56, hrvRmssdMs: 51.2, spo2Pct: 96.8, respiratoryRate: 14.1, skinTempDeltaC: 0.12,
      activeCaloriesKcal: 350, vo2Max: 42.5, sleepDeepMin: 70, sleepLightMin: 240, sleepRemMin: 95, sleepAwakeMin: 15 };
    const calls = [];
    const HC = { day: o => { calls.push(o); return Promise.resolve(Object.assign({}, full)); }, screenTimeForDay: () => Promise.resolve({ screenTimeMinutes: 100 }) };
    const setAT = p => { const s = DB.settings(); s.autoTrack = Object.assign({}, AUTOTRACK_DEF, p); DB.saveSettings(s); };
    try {
      window.toast = m => { toasts.push(String(m)); };
      window.Capacitor = { Plugins: { LocalNotifications: LN, HealthConnect: HC } };
      setAT({}); localStorage.setItem('dp.health', '{}'); localStorage.setItem('dp.entries', '{}');
      logDate = T; loadDraft();
      await syncHealth({ silent: true });
      const h0 = healthStore()[T] || {};
      ok('band sync: switch off → the native read is told band: false, for each of the 3 days', calls.length === 3 && calls.every(c => c.band === false), calls);
      ok('band sync: switch off → no band number is stored, but the night\'s stages are (they come with sleep)', h0.rhr === undefined && h0.hrv === undefined && h0.slDeep === 70 && h0.slRem === 95, h0);
      ok('band sync: no null placeholders in the store', !('spo2' in h0) && !('vo2' in h0));
      calls.length = 0; setAT({ band: true });
      await syncHealth({ silent: true });
      const h1 = healthStore()[T] || {};
      ok('band sync: switch on → band: true', calls.length === 3 && calls.every(c => c.band === true));
      ok('band sync: switch on → every band number stored', h1.rhr === 56 && h1.hrv === 51.2 && h1.spo2 === 96.8 && h1.resp === 14.1 && h1.skinT === 0.12 && h1.akcal === 350 && h1.vo2 === 42.5, h1);
      ok('band sync: the old numbers are unchanged', h1.steps === 5000 && h1.sleepMin === 420 && h1.screenMin === 100);
      const Y = addDays(T, -1), hsY = healthStore(); hsY[Y].hrv = 44; saveHealthStore(hsY);
      HC.day = o => Promise.resolve(o.date === Y ? { steps: 6000, restingHeartRate: 58 } : Object.assign({}, full));
      await syncHealth({ silent: true });
      ok('band sync: a past day keeps the HRV a later read could not get, and takes the new resting HR', healthStore()[Y].hrv === 44 && healthStore()[Y].rhr === 58 && healthStore()[Y].steps === 6000, healthStore()[Y]);
      HC.day = o => Promise.resolve(o.date === T ? { restingHeartRate: 400, hrvRmssdMs: -3, spo2Pct: 30, sleepDeepMin: 2000 } : { steps: 1 });
      await syncHealth({ silent: true });
      const hBad = healthStore()[T] || {};
      ok('band sync: impossible band readings are not stored', !('rhr' in hBad) && !('hrv' in hBad) && !('spo2' in hBad) && !('slDeep' in hBad), hBad);
      HC.day = () => Promise.resolve({ steps: 7000, sleepMinutes: 400 });   // a Play build ≤ 126: no new keys
      await syncHealth({ silent: true });
      const hOld = healthStore()[T] || {};
      ok('band sync: an older Play build (no new keys) syncs as before', hOld.steps === 7000 && hOld.sleepMin === 400 && !HEALTH_EXTRA_KEYS.some(k => k in hOld), hOld);

      // the Settings switch on build 127: turning it on is what asks Health Connect, once
      let asked = 0;
      const state = { supported: true, types: BAND_TYPES.map(t => t.k), granted: ['restingHeartRate', 'hrv'], sleep: true };
      HC.isAvailable = () => Promise.resolve({ available: true, healthConnect: true });
      HC.requestBandPermissions = () => { asked++; return Promise.resolve(state); };
      HC.bandPermissionState = () => Promise.resolve(state);
      HC.openHealthSettings = () => Promise.resolve({ opened: 'x' });
      HC.day = () => Promise.resolve(Object.assign({}, full));
      setAT({}); navigateTo('settings'); settingsPage = 'tracking'; renderSettings();
      ok('switch: opening Auto-tracking asks nothing', asked === 0);
      document.querySelector('#s-settings [data-band-toggle]').click();
      await until(() => toasts.some(m => new RegExp(`Band data: 2 of ${BAND_TYPES.length} allowed`).test(m)));
      ok('switch: turning Band data on asks Health Connect once and says what was allowed', asked === 1 && autoTrackCfg().band === true && toasts.some(m => new RegExp(`Band data: 2 of ${BAND_TYPES.length} allowed`).test(m)), toasts);
      await until(() => /Allowed: Resting heart rate, HRV/.test(document.getElementById('s-settings').textContent));
      const txt = document.getElementById('s-settings').textContent;
      ok('switch: the page lists what is allowed and what is not, with a way to change it', /Allowed: Resting heart rate, HRV/.test(txt) && /Not allowed: blood oxygen, breathing rate/.test(txt) && !!document.getElementById('band-ask') && !!document.getElementById('band-hc'), txt.slice(0, 300));
      ok('switch: sleep stages need no extra permission, and it says so', /Sleep stages \(deep, light, REM\) need no extra permission/.test(txt));
      document.querySelector('#s-settings [data-band-toggle]').click();
      ok('switch: off again → no new request, band reading stops', asked === 1 && autoTrackCfg().band === false);
      delete HC.requestBandPermissions; toasts.length = 0;
      bandToggle();
      ok('switch: an older Play build cannot turn it on; it says to update', autoTrackCfg().band === false && toasts.some(m => /needs the latest Daylog update/.test(m)), toasts);
      // 2026-12-10: Android 9–13 without Health Connect installed → an Install button, on an explicit Sync only
      HC.isAvailable = () => Promise.resolve({ available: true, screenTime: true, healthConnect: false, healthConnectNeedsUpdate: true });
      setAT({ on: true }); document.getElementById('toast').className = 'toast'; const c0 = calls.length;
      const r1 = await syncHealth({ silent: false });
      const tb = document.querySelector('#toast.show .toast-undo');
      ok('hc install: an explicit sync without Health Connect offers Install, and reads nothing', r1 === null && !!tb && tb.textContent === 'Install' && /Health Connect/.test(document.getElementById('toast').textContent) && calls.length === c0);
      document.getElementById('toast').className = 'toast';
      await syncHealth({ silent: true });
      ok('hc install: …a silent sync never shows it', !document.querySelector('#toast.show .toast-undo'));
      delete HC.isAvailable;
    } catch (e) { fail++; R.push('FAIL the band data async tests threw: ' + (e && e.stack || e)); }
    finally {
      window.toast = tSnapB; _bandState = null; settingsPage = spSnapB;
      window.Capacitor = capSnapB; if (window.Capacitor === undefined) delete window.Capacitor;
      sn.forEach(([k, v]) => { if (v != null) localStorage.setItem(k, v); else localStorage.removeItem(k); });
      logDate = logSnapB; loadDraft(); navigateTo('today');
    }
  }

  /* ---- Google Drive: photos and recordings, the part that stores them (drive-media.js) ---- */
  {
    const KEYS = ['dp.drive', 'dp.driveTok'], was = KEYS.map(k => localStorage.getItem(k)), idb = window.indexedDB, conf = window.confirm, tS = window.toast, says = [], dec = window.mediaDecode, uC = URL.createObjectURL, uR = URL.revokeObjectURL;
    URL.createObjectURL = () => 'blob:test'; URL.revokeObjectURL = () => {};
    window.mediaDecode = () => Promise.reject(new Error('jsdom draws no pictures'));
    const M = DriveMedia._t, photo = (id, x) => Object.assign({ id, kind: 'photo', mime: 'image/jpeg', blob: new Blob(['abc'], { type: 'image/jpeg' }), day: T, ctx: 'log', ts: 5000, size: 3 }, x), tx = async f => { try { await f(); return 'ok'; } catch (e) { return e.why || String(e); } };
    try {
      window.indexedDB = fakeIDB; _mediaDbP = null; _media.clear(); window.toast = m => says.push(m);
      localStorage.setItem('dp.drive', JSON.stringify({ on: true, dev: 'devA', name: 'x', pulled: true, seen: { b: 5 } }));
      await mediaAdd(photo('g1', { caption: 'one' })); await mediaAdd(photo('g2', { ctx: 'letter:L1' })); await mediaAdd(photo('g3', { ctx: 'focus' }));
      ok('drive files: getting ready works', await DriveMedia.prepare(true) === true && !!M.core(), M.core());
      ok('…rows of another connection count as nothing: every device’s file is read again', !Drive._t.S().pulled && !Object.keys(Drive._t.S().seen).length);
      const C = M.core(), row = async id => (await M.rows.all()).find(r => r.id === id);
      ok('…the photo has a row, the letter’s photo and the Focus photo have none', !!(await row('g1')) && !(await row('g2')) && !(await row('g3')) && !C.rows.has('g2'));
      ok('…nothing says it is in Drive before it is', DriveMedia.index().length === 0 && (await row('g1')).f === '');
      const ent = (id, o, m) => Object.assign({ id, at: Date.now(), f: 'F' + id, fa: Date.now(), w: '', m: Object.assign({ k: 'photo', d: T, c: 'log', mi: 'image/jpeg', ts: 6000, sz: 3 }, m) }, o);
      await DriveMedia.keep([ent('h1', {}, { cp: 'from the laptop' }), ent('h2', {}, { k: 'video', mi: 'video/mp4', du: 9000 }), ent('h3', {}, { k: 'rec', c: undefined, mi: 'audio/webm', ti: 'Walk' }), ent('bad"', {})]); await DriveMedia.prepare(true);
      ok('drive files: another device’s photo, video and recording show here at once', _media.get('h1').cloud === 1 && _media.get('h1').caption === 'from the laptop' && _media.get('h2').cloud === 1 && _recs.get('h3').title === 'Walk' && !_media.has('bad"'));
      ok('…but are not stored as if they were here', !(await mediaReadAll()).some(r => r.cloud) && !(await recGetAll('recs')).some(r => r.cloud));
      const bk = await mediaForBackup(); ok('…and are not in a backup file', bk.items.map(i => i.id).sort().join() === 'g1,g2,g3', bk.items.map(i => i.id));
      shim.failNext = 'QuotaExceededError'; ok('drive files: a full phone is reported, and the photo is not shown as here', await tx(() => M.local.put('h1', C.rows.get('h1').m, new Blob(['abc'], { type: 'image/jpeg' }))) === 'full' && _media.get('h1').cloud === 1 && !(await mediaReadAll()).some(r => r.id === 'h1'));
      shim.failNext = 'QuotaExceededError'; ok('…a full phone cannot make a file count as read either', await tx(() => DriveMedia.keep([ent('h4')])) === 'full' && !(await row('h4')) && !C.rows.has('h4'));
      await M.local.put('h1', C.rows.get('h1').m, new Blob(['abc'], { type: 'image/jpeg' })); await DriveMedia.prepare(true);
      ok('drive files: once it is here it is an ordinary photo, caption and all', !_media.get('h1').cloud && _media.get('h1').caption === 'from the laptop' && (await mediaReadAll()).some(r => r.id === 'h1' && r.day === T));
      await DriveMedia.keep([ent('h1', { at: Date.now() + 9 }, { cp: 'new words' })]); await DriveMedia.prepare(); ok('…a caption changed on another device arrives', (await mediaReadAll()).find(r => r.id === 'h1').caption === 'new words' && _media.get('h1').caption === 'new words');
      window.confirm = m => { says.push(m); return false; }; await mediaConfirmDelete('h1'); ok('drive files: Delete says it is for all devices', /on all your devices/.test(says[says.length - 1]) && _media.has('h1'), says.slice(-1));
      window.confirm = () => true; await mediaDelete(['h1', 'h2']); await until(() => (C.rows.get('h2') || {}).x);
      ok('…and leaves a record of it, with the file to put in the bin', (await row('h1')).x === 1 && (await row('h1')).bin.join() === 'Fh1' && (await row('h2')).x === 1 && !_media.has('h2') && DriveMedia.index().filter(e => e.x).length === 2, [await row('h1'), await row('h2')]);
      await DriveMedia.prepare(true); ok('…it does not come back', !_media.has('h1') && !_media.has('h2'));
      const res = await mediaRestore([{ id: 'h1', kind: 'photo', day: T, ctx: 'log', data: 'AAAA', mime: 'image/jpeg', ts: 6000 }]); await DriveMedia.prepare(true);
      ok('drive files: a deleted photo restored from a backup file is wanted again', res.added === 1 && _media.has('h1') && !(await row('h1')).x && !(await row('h1')).f, await row('h1'));
      await DriveMedia.off(); ok('drive files: Disconnect forgets the list and the stand-ins, not the photos', !shim.dbs.has('daylog-drive') && !_recs.has('h3') && _media.has('g1') && _media.has('h1'));
    } catch (e) { fail++; R.push('FAIL the Drive files tests threw: ' + (e && e.stack || e)); }
    finally {
      try { await DriveMedia.off(); } catch (e) {} KEYS.forEach((k, i) => { if (was[i] != null) localStorage.setItem(k, was[i]); else localStorage.removeItem(k); });
      _media.clear(); _recs.delete('h3'); window.indexedDB = idb; _mediaDbP = null; window.confirm = conf; window.toast = tS; window.mediaDecode = dec; URL.createObjectURL = uC; URL.revokeObjectURL = uR;
    }
  }

  /* ---- Google Drive: kept copies: what was here before connecting, or before a restore ---- */
  {
    const D = Drive._t, KEYS = ['dp.drive', 'dp.copies', 'dp.driveWas', 'dp.tasks', 'dp.listAt', 'dp.listDel', 'dp.settings', 'dp.habitcfg', 'dp.cfgAt', 'dp.touched', 'dp.entries', 'dp.sampleMeta'], was = KEYS.map(k => localStorage.getItem(k)), idb = window.indexedDB, sF = window.saveFile, tS = window.toast, nowW = Date.now;  let clock = nowW(), saved = null;
    try {
      window.indexedDB = fakeIDB; window.toast = () => {}; window.saveFile = async (n, text) => { saved = [n, text]; return 'saved'; }; Date.now = () => clock; localStorage.removeItem('dp.copies'); localStorage.removeItem('dp.drive');
      const task = id => DB.saveTasks([{ id, text: 'task ' + id, done: false, created: T }]); task('before1');
      const t1 = await Drive.copyNow('drive'); ok('drive copy: made, and only its time is in the small storage', D.copies().map(c => c.t).join() === String(t1) && shim.dbs.has(D.COPY_DB) && localStorage.getItem('dp.copies').length < 60, localStorage.getItem('dp.copies'));
      ok('…the page offers it', new RegExp('data-copy-save="' + t1 + '"').test(D.copyHTML()) && /30 days/.test(D.copyHTML()));
      task('after'); await D.copySave(t1); const o = JSON.parse(saved[1]); ok('drive copy: saved as a backup file with what was here then, not now', /^daylog-copy-\d{4}-\d\d-\d\d-\d{4}\.json$/.test(saved[0]) && JSON.stringify(o).includes('task before1') && !JSON.stringify(o).includes('task after'), saved[0]);
      ok('…one that Restore takes', validateBackup(o).ok !== false, validateBackup(o)); ok('…with no Google pass or connection in it', !/driveTok|"dp\.drive|"dp.copies|driveWas|sheetHas/.test(saved[1]));
      clock += 1000; const t2 = await Drive.copyNow('drive'); clock += 1000; const t3 = await Drive.copyNow('drive'); clock += 1000; const t4 = await Drive.copyNow('drive'); await Drive.copyTrim();
      ok('drive copy: at most three, and the first one stays', D.copies().map(c => c.t).join() === [t1, t3, t4].join(), [t1, t2, t3, t4, D.copies()]);
      saved = null; await D.copySave(t1); ok('…and can still be read', saved && saved[1].includes('task before1')); saved = null; ok('…the one in between is really gone', await D.copySave(t2) === 'blocked' && !saved);
      await Drive.copyDrop(t4); saved = null; ok('drive copy: "Cancel" takes only the newest away', D.copies().map(c => c.t).join() === [t1, t3].join() && await D.copySave(t4) === 'blocked' && !saved); clock += 1000; await Drive.copyNow('drive');
      localStorage.setItem('dp.drive', JSON.stringify({ on: true, dev: 'devA', name: 'x' })); Drive.disconnect(); await Promise.resolve(); ok('drive copy: Disconnect keeps it', shim.dbs.has(D.COPY_DB) && D.copies().length === 3 && /drv-copies/.test(D.copyHTML()));
      clock += 31 * 864e5; ok('drive copy: after 30 days it is not offered any more', !D.copies().length && D.copyHTML() === ''); clock -= 31 * 864e5;
      ok('drive copy: "Delete everything" takes it too', await Drive.copyForget() === true && !shim.dbs.has(D.COPY_DB) && !localStorage.getItem('dp.copies'));
      // a restore: the copy is made first, and "Go back" brings exactly that back
      let asked = []; const confW = window.confirm; window.confirm = m => { asked.push(m); return true; };
      try {
        const imp = (o, back) => new Promise(f => back ? D.copyBack(back, f) : importData(new File([JSON.stringify(o)], 'b.json', { type: 'application/json' }), f)), ids = () => DB.tasks().map(t => t.id).join(), day = DB.entries();
        localStorage.removeItem('dp.habitcfg'); reloadCfg(); task('newer'); const exW = localStorage.getItem('dp.exercises'); localStorage.removeItem('dp.exercises'); const ex0 = DB.exercises().length; clock += 1000; const shipped = habitCfg().map(h => h.key).join();
        const r1 = await imp({ tasks: [{ id: 'older', text: 'old', done: false, created: T }], habitcfg: [{ key: 'only', emoji: '⭐', label: 'Only' }], exercises: [{ id: 'zz', name: 'Other' }], _at: clock - 9e8 });
        ok('restore: it asks, says a copy is kept, and restores', r1 === true && ids() === 'older' && habitCfg()[0].key === 'only' && asked.length === 1 && /kept for 30 days/.test(asked[0]) && !/cannot be undone/.test(asked[0]), [r1, ids(), asked]);
        const c1 = D.copies(); ok('…the copy from before is on the Backup page, with Go back', c1.length === 1 && c1[0].w === 'restore' && new RegExp('data-copy-back="' + c1[0].t + '"').test(Drive.keptHTML()) && D.copyHTML() === '', c1);
        clock += 1000; const r2 = await imp(null, c1[0].t); ok('go back: exactly what was here, also what was not here then', r2 === true && ids() === 'newer' && localStorage.getItem('dp.habitcfg') === null && habitCfg().map(h => h.key).join() === shipped && canonJSON(DB.entries()) === canonJSON(day) && localStorage.getItem('dp.exercises') === null && DB.exercises().length === ex0, [r2, ids(), localStorage.getItem('dp.habitcfg')]);
        if (exW !== null) localStorage.setItem('dp.exercises', exW); ok('…and that can be gone back from, too', D.copies().length === 2);
        localStorage.setItem('dp.drive', JSON.stringify({ on: true, dev: 'devA', name: 'x' })); ok('go back waits while Drive is connected', await D.copyBack(c1[0].t) === 'drive' && ids() === 'newer'); localStorage.removeItem('dp.drive');
        { const st = localStorage.getItem('dp.settings'); localStorage.setItem('dp.settings', JSON.stringify({ syncUrl: 'https://script.google.com/macros/s/T/exec' })); ok('…and while a Sheet is linked', await D.copyBack(c1[0].t) === 'sheet' && ids() === 'newer'); if (st == null) localStorage.removeItem('dp.settings'); else localStorage.setItem('dp.settings', st); }
        { const idb2 = window.indexedDB; window.indexedDB = { open: () => ({}) }; D.T_COPY.wait = 60; asked = []; let n = 0; window.confirm = m => { asked.push(m); return ++n < 2; };
          const r = await Promise.race([imp({ tasks: [{ id: 'x', text: 'x', done: false, created: T }] }), new Promise(f => setTimeout(() => f('never'), 1500))]); D.T_COPY.wait = 8000; window.indexedDB = idb2;
          ok('restore: a database that never answers cannot hold it up: it asks', r === false && asked.length === 2 && /could not keep a copy/.test(asked[1]) && ids() === 'newer', [r, asked]); }
        asked = []; let n = 0; window.confirm = m => { asked.push(m); return ++n < 2; }; shim.failNext = 'QuotaExceededError'; const r3 = await imp({ tasks: [{ id: 'x', text: 'x', done: false, created: T }] }); shim.failNext = null;
        ok('restore: no room for the copy: it asks again, and "no" changes nothing', r3 === false && ids() === 'newer' && asked.length === 2 && /could not keep a copy/.test(asked[1]), [r3, ids(), asked]);
        await Drive.copyForget();
      } finally { window.confirm = confW; }
      shim.failNext = 'QuotaExceededError'; let e1 = ''; try { await Drive.copyNow('drive'); } catch (e) { e1 = String(e && (e.why || e.name) || e); } shim.failNext = null; ok('drive copy: no room for it: it says so, and offers none', !!e1 && !D.copies().length, e1);
    } catch (e) { fail++; R.push('FAIL the Drive copy tests threw: ' + (e && e.stack || e)); }
    finally { Date.now = nowW; window.indexedDB = idb; window.saveFile = sF; window.toast = tS; KEYS.forEach((k, i) => { if (was[i] != null) localStorage.setItem(k, was[i]); else localStorage.removeItem(k); }); reloadCfg(); }
  }

  /* ---- Google Drive in the Play app: the pass from Google Play services (a mocked DriveAuth plugin) ---- */
  {
    const KEYS = ['dp.drive', 'dp.driveTok', 'dp.driveClient'], was = KEYS.map(k => localStorage.getItem(k)), cap = window.Capacitor, fS = window.fetch, tS = window.toast, sT = window.setTimeout, says = [];
    const D = Drive._t, P = { asks: [], cleared: [], n: 0, no: '', hold: null }, good = new Set(), sent = [];
    const tok = () => (JSON.parse(localStorage.getItem('dp.driveTok') || 'null') || {}).a, why = async f => { try { await f(); return 'ok'; } catch (e) { return e.why || String(e); } }, get = () => D.api('GET', D.API + '/about');
    try {
      window.toast = m => says.push(m);
      window.Capacitor = { isNativePlatform: () => true, Plugins: { DriveAuth: {
        token: async o => { P.asks.push(o); if (P.hold) await P.hold; if (P.no) throw Object.assign(new Error('x'), { code: P.no }); const t = 'n' + (++P.n); good.add(t); return { token: t, expiresIn: 300 }; },
        clear: async o => { P.cleared.push(o.token); if (P.mute) await new Promise(() => {}); return {}; } } } };
      window.fetch = async (u, o) => { const t = o.headers.Authorization.slice(7); sent.push(t); const y = good.has(t); return { ok: y, status: y ? 200 : 401, json: async () => y ? { user: {} } : { error: {} } }; };
      localStorage.setItem('dp.driveClient', 'test'); localStorage.setItem('dp.drive', JSON.stringify({ on: true, dev: 'devA', name: 'x', email: 'me@example.com', pulled: true, seen: {} })); localStorage.removeItem('dp.driveTok');
      ok('drive phone: no pass here is normal, not "tap"', Drive.state() === 'ok' && D.ready());
      let release; P.hold = new Promise(f => { release = f; }); const four = Promise.all([get(), get(), get(), get()]); release(); P.hold = null; await four;
      ok('drive phone: four requests at once ask Play services once, silently, for the connected account', P.asks.length === 1 && P.asks[0].interactive === false && P.asks[0].account === 'me@example.com' && sent.length === 4, [P.asks, sent]);
      ok('…and the pass is kept only as long as the phone vouches for it', tok() === 'n1' && JSON.parse(localStorage.getItem('dp.driveTok')).e <= Date.now() + 300000);
      good.delete('n1'); const w1 = await why(get); ok('drive phone: a refused pass is forgotten on the phone and a new one used', w1 === 'ok' && P.cleared.join() === 'n1' && tok() === 'n2', [w1, P.cleared, tok()]);
      sent.length = 0; P.cleared.length = 0; const has = good.has; good.has = () => false; const w2 = await why(get); good.has = has; ok('…once only: refused again means the person is needed', w2 === 'tap' && sent.length === 2 && P.cleared.length === 1 && !tok(), [w2, sent, P.cleared]);
      P.mute = true; window.setTimeout = (f, ms) => sT(f, ms === 6000 ? 5 : ms); await get(); good.delete(tok()); const w4 = await why(get); P.mute = false; window.setTimeout = sT; ok('drive phone: an old Play services that never answers "forget it" does not hold the sync', w4 === 'ok', w4);
      for (const c of ['tap', 'offline', 'account', 'setup', 'noplay']) { P.no = c; localStorage.removeItem('dp.driveTok'); const w = await why(get); ok(`drive phone: "${c}" from the phone stays "${c}", with words of its own`, w === c && !/did not work this time/.test(D.msg(c)), w); }
      P.no = '17'; ok('…a code this version does not know is a failed sign-in', await why(get) === 'signin'); P.no = '';
      window.setTimeout = (f, ms) => sT(f, ms === 30000 ? 5 : ms); P.hold = new Promise(() => {}); const w3 = await why(get); P.hold = null; window.setTimeout = sT; ok('drive phone: Play services that never answer do not hold the sync for ever', w3 === 'offline', w3); ok('…and the next request asks again', await why(get) === 'ok');
      localStorage.removeItem('dp.driveTok'); P.hold = new Promise(f => { release = f; }); const late = why(get); localStorage.removeItem('dp.drive'); release(); P.hold = null; ok('drive phone: a pass that arrives after Disconnect is not kept', await late === 'tap' && !tok(), [await late, tok()]);
      P.asks.length = 0; await D.ask(); ok('drive phone: connecting shows Google’s account list', P.asks[0].interactive === true && P.asks[0].account === '', P.asks);
      P.no = 'closed'; says.length = 0; ok('…closing it connects nothing and says so', await Drive.connect() === 'closed' && !Drive.on() && /closed/.test(says[0]), says); P.no = '';
    } catch (e) { fail++; R.push('FAIL the Drive phone tests threw: ' + (e && e.stack || e)); }
    finally { window.setTimeout = sT; window.fetch = fS; window.toast = tS; if (cap === undefined) delete window.Capacitor; else window.Capacitor = cap; KEYS.forEach((k, i) => { if (was[i] != null) localStorage.setItem(k, was[i]); else localStorage.removeItem(k); }); }
  }
  return { pass, fail, results: R };
})();
