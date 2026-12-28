/* Daylog — Google Drive sync (Settings ▸ Labs while it is tested; off unless the person connects it).

   One tap makes a "Daylog" folder in the person's OWN Drive and keeps two kinds of file in it:
     Daylog data            a Google Sheet to read: Days, Time, Tasks, Money … Written by the app, never read back.
     Daylog sync (…).json   what the app itself reads to bring devices together. ONE FILE PER DEVICE.

   Why one file per device: Drive has no "write only if nobody else wrote" (no If-Match in the v3 docs), so
   with one shared file two devices saving at once would lose one side's changes. A device writes only its own
   file and reads the others', so nobody can overwrite anybody. The merge itself is applyRemoteState, the same
   one the Google Sheet script sync uses.

   Which files to read: every file carries `t` (its own counter, a time) and `saw` (for each other device, the `t`
   of the file it has already merged). A file somebody newer has already merged is skipped. That is not only
   faster: an old phone's forgotten file still holds things deleted since, and the delete records only live 90
   days, so a new device reading it would bring them back.

   round() is a generator. It says what it wants from Drive (yield { op }) and gets the answer back, so the app can
   answer with fetch and tests/sync-fuzz.js with a pretend Drive that fails, or lets other phones act, in between.

   Permission: drive.file only. Daylog can see the files it made itself and nothing else in the Drive.
   Not sent, same as the Sheet sync: Health Connect readings, trips, screen time, the App lock.
   Plan and facts from Google's docs: "LLM wiki from karpathy/drive-sync-plan.md". */
(function () {
  'use strict';
  /* The web client id of Daylog's Google Cloud project. Public by design (it is in every sign-in address); there is
     no secret in this app. Empty = the feature does not exist: no switch in Labs, nothing loaded, nothing sent.
     With it: a switch in Settings ▸ Labs, off until the person turns it on. */
  const CLIENT = '1030444332596-c3p2o8fmb67jvh6970vuqa9mhee29gjm.apps.googleusercontent.com';
  const SCOPE = 'https://www.googleapis.com/auth/drive.file';
  const API = 'https://www.googleapis.com/drive/v3', UP = 'https://www.googleapis.com/upload/drive/v3', SHEETS = 'https://sheets.googleapis.com/v4/spreadsheets';
  const KEY = 'dp.drive', TOK = 'dp.driveTok', FMT = 1;
  const WAIT = 8000, SHEET_EVERY = 60000, LOOK_EVERY = 3 * 60000, SAW_MAX = 24;

  /* ---------- what this device remembers (dp.drive: never in a backup, never synced) ----------
     on, dev (this device's short id), name, email, root / sheet / file / dirs (ids in Drive), t (my file's last `t`), hash (of the
     state I last sent), seen { device: t merged here }, pulled (first read done), ok (last good sync), err, has / ed / kn (whose set-ups are in mine: see "a device joins") */
  const S = () => safeParse(localStorage.getItem(KEY), null) || {};
  const patch = o => { const s = Object.assign(S(), o); safeSet(KEY, JSON.stringify(s)); return s; };
  const client = () => localStorage.getItem('dp.driveClient') || CLIENT;
  const native = () => { try { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); } catch (e) { return false; } };
  // Daylog for Windows and Mac (desktop/): Google refuses its sign-in page in a program's window, so the program does it through the normal browser
  const desk = () => window.DaylogDesktop && window.DaylogDesktop.signIn !== undefined ? window.DaylogDesktop : null;
  const plugin = () => native() ? window.Capacitor.Plugins && window.Capacitor.Plugins.DriveAuth || null   // build 134 and later: Google's own Android sign-in
    : desk() && desk().signIn ? desk() : null;
  const app = () => native() || !!desk();
  const can = () => !!client() && (!app() || !!plugin());
  const labs = () => localStorage.getItem('dp.labsDrive') === '1';
  const on = () => !!S().on;
  const offered = () => on() || (can() && labs());
  const rid = () => { const a = new Uint8Array(6); crypto.getRandomValues(a); return Array.from(a, x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join(''); };
  function hash(s) { let a = 0x811c9dc5, b = 0x9e3779b9; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x85ebca6b) ^ (b >>> 13); } return (a >>> 0).toString(36) + (b >>> 0).toString(36) + s.length.toString(36); }
  const bad = (why, more) => Object.assign(new Error('drive: ' + why + (more ? ' ' + more : '')), { why });

  /* ---------- which files to read ---------- */
  function toRead(files, seen) {
    const by = {};
    files.forEach(f => { if (f.dev && f.t > 0 && (!by[f.dev] || f.t > by[f.dev].t)) by[f.dev] = f; });
    const keep = [], covered = [];
    // newest first; a file is covered only by one that is itself kept, so two files can never cover each other away
    Object.values(by).sort((a, b) => b.t - a.t || (a.dev < b.dev ? -1 : 1)).forEach(f => {
      const g = keep.find(k => ((k.saw || {})[f.dev] || 0) >= f.t);
      if (g) covered.push({ f, by: g.dev }); else keep.push(f);
    });
    return { read: keep.filter(f => f.t > (seen[f.dev] || 0)).reverse(), covered, mine: by };
  }
  function sawUp(more) { const seen = Object.assign({}, S().seen); Object.keys(more || {}).forEach(d => { if (+more[d] > (+seen[d] || 0)) seen[d] = +more[d]; }); patch({ seen }); }
  /* Merge one file. Marked as seen only when every part of it is really stored here: `seen` tells the other
     devices they may skip that file, so a merge the full storage swallowed must not count. */
  function take(text, hold) {   // hold: the caller stores the photos' part first, and then counts the file as read (drive-media.js)
    if (text == null) return 'gone';
    let r; try { r = JSON.parse(text); } catch (e) { return 'bad'; }
    if (!r || typeof r !== 'object' || r.app !== 'daylog' || !(+r.t > 0) || !r.dev || !r.state || typeof r.state !== 'object' || !r.state.touched) return 'bad';
    if (+r.fmt > FMT) return 'newer';
    r.state.listAt = joinStamp(objOf(r.state.listAt), k => r.state[k]);
    try { mergeWhole(() => { if (r.dev === S().dev) mark(); else if (!meet(r)) throw storageFull(); applyRemoteState(r.state); }); } catch (e) { if (e && e.full) return 'full'; reportCrash('drive merge: ' + (e && e.message || e), 'applyRemoteState'); return 'bad'; }
    known();
    const saw = Object.assign({}, r.saw, { [r.dev]: +r.t });
    if (hold) Object.assign(hold, { saw, media: Array.isArray(r.media) ? r.media : [] }); else sawUp(saw);
    return 'ok';
  }

  /* ---------- a device that already has a Daylog joins ----------
     Nothing it holds may go. Days, gym and time blocks are put together by the merge, and list items by their change times
     (joinStamp in app.js gives one to those that have none). The settings-like stores (habit list, activities, own fields, gym plan,
     tabs …) normally travel whole, the newest wins; a phone's own habits would leave its list that way. So two devices
     that meet with different ones put them together: item by item, field by field. A list nobody arranged has no say, except for a
     habit, an activity or a field this device has really used. Where both changed the same thing, the newer set-up's is taken. */
  const isO = v => !!v && typeof v === 'object' && !Array.isArray(v), eq = (a, b) => canonJSON(a) === canonJSON(b), filled = v => v != null && v !== '' && v !== false;
  const idOf = x => isO(x) ? 'i' + (x.key != null ? x.key : x.id != null ? x.id : x.k != null ? x.k : canonJSON(x)) : 'v' + x;
  const dayList = () => Object.values(DB.entriesRO()).filter(isO);
  const BASE = { habitcfg: () => DEFAULT_HABITS, actcfg: () => DEFAULT_TIME_ACTS, deepcfg: () => DEFAULT_DEEP_SECTIONS, navcfg: () => navCfg(null), daycfg: () => WORKOUT_DAYS, gymcfg: () => ({ ex: {}, custom: {} }),
    corecfg: () => coreCfg(null).map(f => f.key === 'mood' || f.key === 'energy' ? Object.assign(f, { hidden: true }) : f), finset: () => ({ cur: '₹', dp: 2 }), pomo: () => POMO_DEFAULTS };
  /* Did a device really use it? `o` says whose days and time blocks count: what one device never used, the other may take away; what it did use stays in sight. */
  const sideOf = st => ({ days: Object.values(objOf(st.entries)).filter(isO), log: Array.isArray(st.timelog) ? st.timelog.filter(isO) : [], seen: null });   // which tabs they opened does not travel: taken as opened
  const mySide = () => ({ days: dayList(), log: DB.timelog(), seen: scrSeen() });
  const NOBODY = { days: [], log: [], seen: {} };
  const USED = { habitcfg: (x, o) => o.days.some(e => isO(e.habits) && x.key in e.habits), actcfg: (x, o) => o.log.some(b => b && b.act === x.id), corecfg: (x, o) => o.days.some(e => filled(e[x.key])), navcfg: (x, o) => !o.seen || !!o.seen[x.k],
    deepcfg: (x, o) => [].concat(x.scales || [], x.nums || [], x.texts || [], x.checks || []).some(f => isO(f) && USED.field(f, o)), field: (f, o) => o.days.some(e => filled(e[f.key])) };
  const used = (k, x, o) => !!USED[k] && USED[k](x, o);
  /* k: which store · d: as Daylog ships it · t, m: the two lists, t wins where both changed the same · ot, om: whose they are */
  function bringItems(k, d, t, m, ot, om) {
    const by = l => new Map((Array.isArray(l) ? l : []).map(x => [idOf(x), x])), D = by(d), T = by(t), M = by(m), out = [], freshT = !!k && eq(t, d), freshM = !!k && eq(m, d);   // fresh: never arranged there
    const asShipped = X => [...X.keys()].filter(i => D.has(i)).join() === [...D.keys()].filter(i => X.has(i)).join();
    const lead = asShipped(T) && !asShipped(M) ? M : T;   // whose order: the one somebody arranged
    new Set([...lead.keys(), ...T.keys(), ...M.keys()]).forEach(i => {
      const x = D.get(i), y = T.get(i), z = M.get(i); let v;
      if (y === undefined) v = freshM && x !== undefined && !used(k, z, om) ? undefined : z;   // taken away there, and only shipped here: it goes, unless it was used here
      else if (z === undefined) v = freshT && x !== undefined && !used(k, y, ot) ? undefined : y;
      else v = isO(y) && isO(z) ? bringFields(k, x || {}, y, z, ot, om) : y;
      if (v !== undefined) out.push(v);
    });
    return out;
  }
  function bringFields(k, d, t, m, ot, om) {
    const o = {};
    new Set([...Object.keys(t), ...Object.keys(m)]).forEach(f => {
      const x = d[f], y = t[f], z = m[f];
      if (f === 'hidden') {   // one hides it: hidden only if it is a shipped one that the other never used. One shows what ships hidden: shown.
        const h = !!y === !!z ? !!y : !x && !!USED[k] && Object.keys(d).length > 0 && !(y ? used(k, m, om) : used(k, t, ot));
        if (h || f in m || f in t) o[f] = h; return;
      }
      o[f] = y === undefined || (z !== undefined && eq(y, x)) ? z : z === undefined || eq(z, x) ? y
        : Array.isArray(y) && Array.isArray(z) ? bringItems(k === 'deepcfg' ? 'field' : '', x, y, z, ot, om) : isO(y) && isO(z) ? bringFields('', isO(x) ? x : {}, y, z, ot, om) : y;
    });
    return o;
  }
  function bring(k, t, m, ot = NOBODY, om = mySide()) {
    const d = BASE[k] ? BASE[k]() : Array.isArray(m) ? [] : {};
    if (!t || typeof t !== 'object' || (m && Array.isArray(t) !== Array.isArray(m)) || eq(t, m) || (!USED[k] && eq(t, d))) return m;
    if (!m) return t;
    if (!Array.isArray(t)) return bringFields('', d, t, m, ot, om);
    const out = bringItems(k, d, t, m, ot, om);
    if (k === 'navcfg') {   // which tabs are pinned is one choice: one side's, not a mix with too many
      const pins = l => l.filter(n => n.primary && !n.hidden).map(n => n.k).sort().join(), from = pins(m) !== pins(d) ? m : t;
      out.forEach(n => { const f = from.find(q => q.k === n.k); if (f) n.primary = !!f.primary; });
    }
    return out;
  }
  const setupIn = st => { const o = {}; CFG_SYNC.forEach(([k]) => { if (st[k] !== undefined) o[k] = st[k]; }); return JSON.parse(JSON.stringify(o)); }, setup = () => setupIn(syncState(0));
  const hasData = () => Object.keys(DB.entriesRO()).length > 0 || LIST_SYNC.some(k => (safeParse(localStorage.getItem('dp.' + k), null) || []).length > 0);
  /* `has`: the devices whose set-up is already part of the one here. It travels in the file. Whoever wins (the newest, as always) wins
     whole only when it has everything the other one has; otherwise the two are put together. So a habit is never lost because two devices
     had not met yet, and one deleted after they met stays deleted. `driveWas`: this device was in this same Drive before, its set-up
     went up, and it has not changed since, so there is nothing of its own to bring.
     `ed`: the same question after they met, store by store: { store: { device: its last change that is part of this copy } }. Two
     devices that changed the same store without knowing of each other's change (one was offline) put it together too, or the
     habit added on the one would go when the other's list wins. `kn`: the change times (dp.cfgAt) at the last sync; a later one is a change made here. */
  const setupHash = (o = setup()) => hash(canonJSON(o));
  function begin(o) {
    const root = o.root || '', dev = rid(), w = safeParse(localStorage.getItem('dp.driveWas'), null), again = !!root && isO(w) && w.root === root && w.h === setupHash();
    joinStampHere();
    const at = listMeta('dp.cfgAt'), lw = safeParse(localStorage.getItem('dp.linkWas'), null); if (!o.via && isO(lw) && lw.h === setupHash()) o.via = viaSheet(lw, at);   // the Sheet link was taken out earlier
    const v = again ? { has: w.has, ed: w.ed, kn: at } : o.via ? { has: o.via.has, ed: {}, kn: o.via.at || {} } : { has: [dev], ed: {}, kn: at };
    localStorage.setItem(KEY, JSON.stringify({ on: true, dev, name: deviceName(), email: o.email || '', since: Date.now(), root, sheet: o.sheet || '', has: hasOf(v.has, dev), ed: edOf(v.ed), kn: v.kn }));
  }
  const NAME = /^[a-z0-9]{1,12}$/;
  const hasOf = (v, none) => { const l = (Array.isArray(v) ? v.slice(0, 200) : []).filter(x => typeof x === 'string' && NAME.test(x)); return l.length ? l : [none]; };   // never empty: "nobody's" would mean there is nothing to lose
  const edOf = v => { const o = {}; CFG_SYNC.forEach(([k]) => { const e = objOf(objOf(v)[k]), c = {}; Object.keys(e).filter(d => NAME.test(d) && +e[d] > 0 && +e[d] < 1e15).slice(0, 200).forEach(d => { c[d] = +e[d]; }); if (Object.keys(c).length) o[k] = c; }); return o; };
  const edAll = (a, b) => { const o = edOf(a); Object.keys(b).forEach(k => { const e = o[k] || (o[k] = {}); Object.keys(b[k]).forEach(d => { e[d] = Math.max(e[d] || 0, b[k][d]); }); }); return o; };
  const edIn = (a, b) => Object.keys(a || {}).every(d => ((b || {})[d] || 0) >= a[d]);   // every change in `a` is in `b` too
  function mark() {   // what was changed here since the last sync. An older time than before is a restored backup: not a change
    const s = S(), at = listMeta('dp.cfgAt'), kn = objOf(s.kn), ed = edOf(s.ed); let hit = false;
    CFG_SYNC.forEach(([k]) => { const a = +at[k] || 0, b = +kn[k] || 0; if (a === b) return; hit = true; kn[k] = a; if (a > b) { const e = ed[k] || (ed[k] = {}); e[s.dev] = Math.max((e[s.dev] || 0) + 1, a); } });
    if (hit) patch({ ed, kn });
    return ed;   // also right when it did not fit: the next look finds the same changes again
  }
  const known = () => { const at = listMeta('dp.cfgAt'); if (!eq(objOf(S().kn), at)) patch({ kn: at }); };   // after a merge: what came in is not a change made here
  function meet(r) {
    const ed = mark(), red = edOf(r.ed);
    return meetWith(r.state, hasOf(S().has, S().dev), hasOf(r.has, String(r.dev)), has => { const n = edAll(ed, red); patch({ has, ed: n }); return eq(S().has, has) && eq(edOf(S().ed), n); }, { ed, red });
  }
  /* Done before the merge, on both copies: the merge then finds them equal. False: the storage is full, and nothing was lost.
     `st` is their state, M and R are whose set-ups mine and theirs hold. 'more': they lack something that is here now.
     `met(k, theirs)`: this store of theirs holds all of mine although it does not say so (an older Daylog, see sheetMeet).
     `ed`, `red`: the changes in mine and in theirs, store by store (Drive only).
     The stamp of two stores put together is just past the newer of the two, never "now": a change made earlier on a third device, not synced yet, has to stay the newer one. */
  function meetWith(st, M, R, keep, { met, ed, red } = {}) {
    KEYED.forEach(k => { if (!Array.isArray(st[k])) return; const l = st[k].filter(isO); if (l.length < st[k].length) { if (l.length) st[k] = l; else delete st[k]; } });   // a damaged list must not break the app at the next start
    const mAll = R.every(x => M.includes(x)), rAll = M.every(x => R.includes(x)); let more = !rAll && (!met || Array.isArray(st.has));
    if (mAll && rAll && (!ed || (eq(ed, red)))) return true;
    const mine = setup(), at = listMeta('dp.cfgAt'), rat = st.cfgAt = objOf(st.cfgAt), ot = sideOf(st), om = mySide(); let hit = false;
    const pick = (k, t, m, l, q, rk, mk) => { const theirs = q > l || (q === l && !mk); return theirs ? (rk ? t : bring(k, t, m, ot, om)) : mk ? m : bring(k, m, t, om, ot); };   // rk: theirs holds all of mine, mk: mine holds all of theirs
    for (const [k, store] of CFG_SYNC) {
      const t = st[k], m = mine[k]; if (!t || typeof t !== 'object' || !remoteSectionOk(store, t) || eq(t, m)) continue;
      const rk = (rAll && (!ed || edIn(ed[k], red[k]))) || (!!met && met(k, t)), mk = mAll && (!ed || edIn(red[k], ed[k])); if (rk && mk) continue;   // the merge takes the newest, as always
      const l = +at[k] || 0, q = +rat[k] || 0, v = m === undefined ? t : pick(k, t, m, l, q, rk, mk), when = eq(v, t) && q >= l ? q : eq(v, m) && l > q ? l : Math.max(l, q) + 1;
      if (!eq(v, t)) more = true;
      if (!eq(v, m)) { if (!safeSet(store, JSON.stringify(v))) return false; hit = true; }
      if (when) { at[k] = when; if (!safeSet('dp.cfgAt', JSON.stringify(at))) return false; rat[k] = when; }
      st[k] = JSON.parse(JSON.stringify(v));
    }
    const p = DB.pomo(), rp = rAll || !!met, c = p && isO(p.cfg) && isO(st.pomo) && isO(st.pomo.cfg) && !(rp && mAll) && pick('pomo', st.pomo.cfg, p.cfg, 0, 0, rp, mAll);
    if (c) { st.pomo.cfg = c; if (!eq(c, p.cfg) && !safeSet('dp.pomo', JSON.stringify(Object.assign({}, p, { cfg: c })))) return false; }
    if (!keep([...new Set([...M, ...R])].sort())) return false;
    if (hit) { reloadCfg(); renderNav(); }
    return more ? 'more' : true;
  }
  const KEYED = ['habitcfg', 'actcfg', 'deepcfg', 'corecfg', 'daycfg', 'gymgroups', 'navcfg', 'fincats'];   // lists of objects
  /* The same for a Google Sheet link, whose one state is shared by all devices. `dp.sheetHas` = { u: which link, has, j, h, a }. Devices linked before this
     existed have met already: they, and a state without `has`, count as 'sheet', so nothing changes between them. Only a device that
     links from now on brings a set-up nobody has.
     `j`: what joined since, per store (the ids of its items). A device that still runs an older Daylog takes the joined list but cannot say so in `has`: its
     state counts as met when those items are in it. Without this every delete made there would come back.
     `h`: the set-up at the last read that showed the Sheet holds all of it, `a`: its change times. `dp.linkWas` is to a Sheet what `driveWas` is to a Drive. */
  const linkId = url => hash(String(url)), sheetRec = url => { const v = safeParse(localStorage.getItem('dp.sheetHas'), null); return isO(v) && v.u === linkId(url) ? v : { u: linkId(url) }; };
  const sheetHas = url => hasOf(sheetRec(url).has, 'sheet'), sheetPut = v => { const n = JSON.stringify(v); return localStorage.getItem('dp.sheetHas') === n || safeSet('dp.sheetHas', n) !== false; };
  const idsIn = (v, p = '') => Array.isArray(v) ? v.flatMap(x => [p + idOf(x), ...(isO(x) ? idsIn(x, p + idOf(x) + '/') : [])])
    : isO(v) ? Object.keys(v).flatMap(k => v[k] && typeof v[k] === 'object' ? [p + k, ...idsIn(v[k], p + k + '/')] : p ? [] : [k]) : [];
  function sheetLink(url, was) {   // the link in Settings changes from `was` to `url`; before pullFirstSet
    if (was && sheetRec(was).h === setupHash()) safeSet('dp.linkWas', JSON.stringify(Object.assign({}, sheetRec(was), { has: sheetHas(was) })));
    if (!url) { localStorage.removeItem('dp.sheetHas'); return; }
    const w = safeParse(localStorage.getItem('dp.linkWas'), null), again = isO(w) && w.u === linkId(url) && w.h === setupHash();
    sheetPut(again ? Object.assign({}, w, { has: hasOf(w.has, 'sheet') }) : { u: linkId(url), has: [rid()] });
  }
  /* A phone that goes from its Sheet to Drive keeps whom it met there: the others of that Sheet come too, one by one, and are no strangers. */
  function viaSheet(rec, at) { const g = String(rec.u).slice(0, 12); return { has: hasOf(rec.has, 'sheet').map(x => x === 'sheet' ? g : x), at: objOf(at || rec.a) }; }
  function sheetMeet(url, st) {
    const rec = sheetRec(url), M = sheetHas(url), R = hasOf(st.has, 'sheet'), J = objOf(rec.j), mine = setup(), theirs = setupIn(st);
    const met = R.includes('sheet') && M.includes('sheet') ? (k, t) => {   // one is enough: the others were deleted there. What is gone here too says nothing
      const there = new Set(idsIn(t)), here = new Set(idsIn(mine[k])), left = (Array.isArray(J[k]) ? J[k] : []).filter(i => here.has(i)); return !left.length || left.some(i => there.has(i)); } : null;
    return meetWith(st, M, R, has => {
      const now = setup(), j = {};
      CFG_SYNC.forEach(([k]) => {
        const add = new Set(Array.isArray(J[k]) ? J[k] : []), all = idsIn(now[k]);
        [M.includes('sheet') && mine, R.includes('sheet') && theirs].forEach(o => { if (o) { const old = new Set(idsIn(o[k])); all.forEach(i => { if (!old.has(i)) add.add(i); }); } });
        if (add.size) j[k] = [...add].slice(0, 300);
      });
      return sheetPut(Object.assign({}, rec, { has }, Object.keys(j).length ? { j } : {}));
    }, { met });
  }
  function sheetSeen(url, was) { const n = setup(); if (eq(was, n)) sheetPut(Object.assign({ has: ['sheet'] }, sheetRec(url), { h: setupHash(n), a: listMeta('dp.cfgAt') })); }   // `was`: the set-up in the Sheet, as it was read

  const stopped = () => _wiped || !on();
  const DM = () => window.DriveMedia && window.DriveMedia.can && window.DriveMedia.can() ? window.DriveMedia : null;   // photos, videos, recordings (drive-media.js)
  function mineNow(med) { const st = syncState(+localStorage.getItem('dp.touched') || 0), was = st.touched; delete st.touched; const media = med ? DM().index() : undefined, h = hash(JSON.stringify(st) + (media ? JSON.stringify(media) : '') + (S().has || []).join() + canonJSON(S().ed || {})); st.touched = was; return { st, h, media }; }

  /* One round: read what is new, merge it, write my own file if it says something new.
     push: only the writing half, for when the person is typing (a merge redraws the screen). */
  function* round(o) {
    let files = null, mine = null, newer = false, fix = false, full = false;
    const med = DM() ? yield { op: 'media' } : false;   // is the photos' part ready? (false: this browser cannot store it now)
    if (stopped()) return 'off';
    if (med && S().blind) patch({ blind: false, seen: {}, pulled: false });   // it was not, once: read everything again
    if (!(o && o.push)) {
      files = yield { op: 'list' };
      if (stopped()) return 'off';
      const p = toRead(files, S().seen || {}), q = p.read.slice();
      while (q.length) {
        const f = q.shift(), text = yield { op: 'get', id: f.id };
        if (stopped()) return 'off';
        const got = {}, r = take(text, got);
        if (r === 'ok') {
          if (got.media.length) { if (med) { yield { op: 'keep', list: got.media }; if (stopped()) return 'off'; } else patch({ blind: true }); }
          sawUp(got.saw);
        }
        if (r === 'full') { if (!S().pulled) throw bad('full'); full = true; break; }   // not taken, and not counted as read. What is new here still goes up
        if (r === 'newer') newer = true;
        if (r === 'bad' && f.dev === S().dev) fix = true;   // my own file is damaged: write it again
        if (r !== 'ok') p.covered.forEach(c => { if (c.by === f.dev && c.f.t > ((S().seen || {})[c.f.dev] || 0)) q.push(c.f); });   // read what that one stood for instead
      }
      const got = S().seen || {}, up = {};
      p.covered.forEach(c => { const g = p.mine[c.by]; if ((got[c.by] || 0) >= g.t) up[c.f.dev] = c.f.t; });
      sawUp(up);
      if (!S().pulled) patch({ pulled: true });
      mine = p.mine[S().dev] || null;
    } else if (!S().pulled) return 'wait';   // a new device reads before it writes anything
    flushAutosave(); const ed = mark();
    const s = S(), me = mineNow(med);
    const saw = {}; if (!s.blind) Object.keys(s.seen || {}).filter(d => d !== s.dev && (!files || files.some(f => f.dev === d))).sort((a, b) => s.seen[b] - s.seen[a]).slice(0, SAW_MAX).forEach(d => { saw[d] = s.seen[d]; });
    if (me.h !== s.hash || (files && !mine) || fix) {
      const t = Math.max(Date.now(), (s.t || 0) + 1, ((s.seen || {})[s.dev] || 0) + 1, mine ? mine.t + 1 : 0);
      if (!+me.st.touched) { me.st.touched = Date.now(); safeSet('dp.touched', String(me.st.touched)); }
      const r = yield { op: 'put', id: files ? mine && mine.id : s.file, t, saw, text: JSON.stringify({ app: 'daylog', fmt: FMT, v: APP_VERSION, dev: s.dev, name: s.name, t, saw, has: hasOf(S().has, s.dev), ed, state: me.st, media: me.media }) };
      if (stopped()) return 'off';
      patch({ t, hash: me.h, up: setupHash(setupIn(me.st)), file: r && r.id || s.file }); sawUp({ [s.dev]: t });
      const old = (files || []).filter(f => f.dev === s.dev && f.id !== S().file && f.t < t);
      if (old.length) yield { op: 'drop', ids: old.map(f => f.id) };   // a second copy of my own file (a reply that never arrived made two)
      if (full) throw bad('full');
      return newer ? 'newer' : 'sent';
    }
    if (full) throw bad('full');
    if (mine && Object.keys(saw).some(d => saw[d] > ((mine.saw || {})[d] || 0))) yield { op: 'mark', id: mine.id, saw };   // nothing new to say, but the others may skip more
    return newer ? 'newer' : 'same';
  }

  /* ---------- Google: the pass (about an hour), and the calls ---------- */
  function token() { const t = safeParse(localStorage.getItem(TOK), null); return t && t.a && t.e - 60000 > Date.now() ? t.a : null; }
  function keepToken(a, secs) { safeSet(TOK, JSON.stringify({ a, e: Date.now() + (+secs || 3600) * 1000 })); }
  function dropToken() { localStorage.removeItem(TOK); }
  /* The Play app gets its pass from Google Play services (DriveAuthPlugin): silently, once the person has allowed it. So there a
     missing pass is normal, and only a pass Google will not give without the person means "tap". */
  const ready = () => !!token() || !!plugin();
  const NATIVE_WHY = new Set(['closed', 'denied', 'tap', 'offline', 'account', 'setup', 'noplay']);
  const told = (e, other) => { const c = String(e && e.code || ''); return bad(NATIVE_WHY.has(c) ? c : other, e && e.message); };
  const SILENT = 30000;
  let quietP = null;
  function quiet() {   // four uploads at once ask once; a phone whose Play services never answers must not hold the sync for ever
    if (!quietP) {
      const dev = S().dev; let late; const wait = new Promise((_, rej) => { late = setTimeout(() => rej({ code: 'offline', message: 'no answer from Play services' }), SILENT); });
      quietP = Promise.race([plugin().token({ interactive: false, account: S().email || '' }), wait])
        .then(r => { if (S().dev !== dev) throw bad('tap'); return native() ? keepToken(r.token, r.expiresIn) : passFor(r.token, r.expiresIn); }, e => { throw told(e, 'signin'); }).finally(() => { clearTimeout(late); quietP = null; });
    }
    return quietP;
  }
  /* Google's sign-in script is loaded only for someone who opens this page or is already connected. It has to be there
     BEFORE the tap: a browser lets a page open a window only right after one. */
  let gisP = null;
  function gis() {
    if (window.google && window.google.accounts && window.google.accounts.oauth2) return Promise.resolve();
    if (!gisP) gisP = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = () => res(); s.onerror = () => { gisP = null; s.remove(); rej(bad('offline')); };
      document.head.appendChild(s);
    });
    return gisP;
  }
  async function ask() {
    const p = plugin();
    if (p && !native()) toast('Your browser is open. Choose your Google account there, then come back here.');
    if (p) { const r = await p.token({ interactive: true, account: on() ? S().email || '' : '' }).catch(e => { throw told(e, 'signin'); }); return passFor(r.token, r.expiresIn); }
    await gis();
    const r = await new Promise((res, rej) => {
      const c = window.google.accounts.oauth2.initTokenClient({
        client_id: client(), scope: SCOPE, prompt: '', login_hint: S().email || undefined,
        callback: r => {
          if (!r || r.error) return rej(bad(r && r.error === 'access_denied' ? 'denied' : 'signin', r && r.error));
          if (!window.google.accounts.oauth2.hasGrantedAllScopes(r, SCOPE)) return rej(bad('denied'));
          res(r);
        },
        error_callback: e => rej(bad(e && e.type === 'popup_closed' ? 'closed' : e && e.type === 'popup_failed_to_open' ? 'blocked' : 'signin', e && e.type)),
      });
      c.requestAccessToken();
    });
    return passFor(r.access_token, r.expires_in);
  }
  /* Google's window lets the person pick any of their accounts. Another one's Drive must not get this diary, nor its Daylog come
     in unasked. So a pass is looked at BEFORE it is kept: once it is stored, a sync that is waiting would use it at once. The
     Windows and Mac programs also hold a long pass of that account and would renew it silently, so they forget it. */
  async function passFor(a, secs) {
    const was = on() ? String(S().email || '').toLowerCase() : '';
    if (was) {
      let r; try { r = await fetch(API + '/about?fields=user(emailAddress)', { headers: { Authorization: 'Bearer ' + a } }); } catch (e) { throw bad('offline'); }
      if (!r.ok && r.status !== 401) throw bad('http', 'about ' + r.status);   // 401: Google takes this pass nowhere, api() deals with it
      if (r.ok && String(((await r.json()).user || {}).emailAddress || '').toLowerCase() !== was) { if (desk() && desk().forget) Promise.resolve(desk().forget()).catch(() => {}); throw bad('other'); }
    }
    keepToken(a, secs);
  }
  const nap = ms => new Promise(r => setTimeout(r, ms));
  async function api(method, url, o) {
    o = o || {}; let renewed = false;
    for (let n = 0; ; n++) {
      if (!token() && plugin()) await quiet();
      const tok = token(); if (!tok) throw bad('tap');
      let r;
      try { r = await fetch(url, { method, headers: Object.assign({ Authorization: 'Bearer ' + tok }, o.json ? { 'Content-Type': 'application/json' } : {}, o.headers), body: o.json ? JSON.stringify(o.json) : o.body }); }
      catch (e) { throw bad('offline'); }
      if (r.ok) return o.raw ? r : r.json();
      const j = await r.json().catch(() => null), e = j && j.error || {}, why = (e.errors && e.errors[0] && e.errors[0].reason) || e.status || '';
      if (r.status === 401) {
        if ((token() || tok) === tok) dropToken();   // not a newer one that another request just fetched
        // Play services hands out passes from its own store and does not know that Google refused this one
        if (plugin() && !renewed) { renewed = true; await Promise.race([plugin().clear({ token: tok }).catch(() => {}), nap(6000)]); continue; }
        throw bad('tap');
      }
      if (r.status === 404 || r.status === 410) throw bad('gone');
      if (r.status === 409) throw bad('exists');
      if (/storageQuota/i.test(why)) throw bad('driveFull');
      if ((r.status === 429 || r.status >= 500 || /rateLimit|RESOURCE_EXHAUSTED/i.test(why)) && n < 4) { await nap(Math.min(32000, 1000 * 2 ** n + Math.random() * 1000)); continue; }
      throw bad(r.status === 403 ? 'refused' : 'http', r.status + ' ' + why);
    }
  }
  const q = o => new URLSearchParams(o).toString();
  const kind = k => `properties has { key='dl' and value='${k}' }`;
  const sawOut = saw => { const o = {}; Object.keys(saw).forEach(d => { o['s_' + d] = (+saw[d]).toString(36); }); return o; };
  const sawIn = pr => { const o = {}; Object.keys(pr || {}).forEach(k => { if (k.startsWith('s_')) o[k.slice(2)] = parseInt(pr[k], 36) || 0; }); return o; };
  async function gzip(text) { return window.CompressionStream ? new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).blob() : new Blob([text]); }
  async function gunzip(buf) {
    const b = new Uint8Array(buf);
    if (!(b[0] === 0x1f && b[1] === 0x8b)) return new TextDecoder().decode(b);
    if (!window.DecompressionStream) throw bad('old');
    return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  }
  async function root() {
    let id = S().root; if (id) return id;
    const f = await api('POST', API + '/files?fields=id', { json: { name: 'Daylog', mimeType: 'application/vnd.google-apps.folder', properties: { dl: 'root' }, description: 'Made by Daylog. Your data, in your own Drive.' } });
    patch({ root: f.id }); return f.id;
  }
  let sheetFile = null;   // the Sheet as the last list showed it
  let appFiles = [];      // each device's app time (devices.js), as the last list showed it
  /* Write one JSON file, over the one with this id or as a new one. Contents and properties go in one request, so the list can never name a version that is not there yet. */
  async function upload(id, text, about, desc) {
    const body = await gzip(text), gz = !!window.CompressionStream, meta = Object.assign({}, about, { name: `${about.name}.json${gz ? '.gz' : ''}` });
    const send = async id => {
      const m = id ? meta : Object.assign({ parents: [await root()], description: desc }, meta);
      const b = 'daylog' + rid() + rid();
      const f = await api(id ? 'PATCH' : 'POST', `${UP}/files${id ? '/' + id : ''}?uploadType=multipart&fields=id,trashed`, { headers: { 'Content-Type': 'multipart/related; boundary=' + b },
        body: new Blob([`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(m)}\r\n--${b}\r\nContent-Type: ${gz ? 'application/gzip' : 'application/json'}\r\n\r\n`, body, `\r\n--${b}--`]) });
      if (f.trashed) throw bad('gone');   // written, but into the bin: nobody would ever read it
      return f;
    };
    try { return await send(id); }
    catch (e) { if (e.why !== 'gone') throw e; }
    try { return await send(null); }   // the file was deleted by hand…
    catch (e) { if (e.why !== 'gone') throw e; patch({ root: '' }); return send(null); }   // …and the folder with it
  }
  /* App time per device, after a full look (devices.js). Never the reason a sync fails. */
  async function appTime() {
    if (!window.Devices || !on() || !S().pulled) return;
    try {
      await Devices.sync({ dev: S().dev, name: S().name, files: appFiles, mem: S().apps, hash, keep: m => { if (on()) patch({ apps: m }); }, get: id => io.get({ id }), drop: ids => io.drop({ ids }),
        put: (id, text, t) => upload(id, text, { name: `Daylog app time (${S().name})`, properties: { dl: 'apps', dev: S().dev, t: t.toString(36) } }, 'How long each app was used on one of your devices. Daylog shows it on the others. Deleting it is safe: the app makes it again.') });
    } catch (e) { if (!e || !e.why) reportCrash('drive apps: ' + (e && e.message || e), 'appTime'); }
  }
  const io = {
    async list() {
      const all = []; let page = '';
      do {
        const j = await api('GET', API + '/files?' + q(Object.assign({ q: `trashed=false and (${kind('state')} or ${kind('sheet')} or ${kind('root')} or ${kind('dir')} or ${kind('apps')})`, spaces: 'drive', pageSize: '200',
          fields: 'nextPageToken,files(id,name,createdTime,webViewLink,properties)' }, page ? { pageToken: page } : {})));
        all.push(...(j.files || [])); page = j.nextPageToken || '';
      } while (page);
      // two devices connecting in the same second can make two folders or two Sheets: everybody uses the oldest
      const first = k => all.filter(f => (f.properties || {}).dl === k).sort((a, b) => a.createdTime < b.createdTime ? -1 : 1)[0] || null;
      sheetFile = first('sheet');
      appFiles = all.filter(f => (f.properties || {}).dl === 'apps').map(f => ({ id: f.id, dev: f.properties.dev, t: parseInt(f.properties.t, 36) || 0 }));
      const dirs = {}; all.filter(f => (f.properties || {}).dl === 'dir').sort((a, b) => a.createdTime < b.createdTime ? 1 : -1).forEach(f => { dirs[f.properties.k] = f.id; });
      patch({ root: (first('root') || {}).id || '', sheet: (sheetFile || {}).id || '', dirs });
      return all.filter(f => (f.properties || {}).dl === 'state').map(f => ({ id: f.id, dev: f.properties.dev, t: parseInt(f.properties.t, 36) || 0, saw: sawIn(f.properties) }));
    },
    async get(o) {
      try { return await gunzip(await (await api('GET', `${API}/files/${o.id}?alt=media`, { raw: true })).arrayBuffer()); }
      catch (e) { if (e.why === 'gone') return null; throw e; }
    },
    put: o => upload(o.id, o.text, { name: `Daylog sync (${S().name})`, properties: Object.assign({ dl: 'state', dev: S().dev, t: o.t.toString(36) }, sawOut(o.saw)) },
      'Daylog reads this file to bring your devices together. Deleting it is safe: the app makes it again.'),
    media: () => DM().prepare().catch(e => { reportCrash('drive media: ' + (e && e.message || e), 'prepare'); return false; }),
    keep: o => DM().keep(o.list),
    mark: o => api('PATCH', `${API}/files/${o.id}?fields=id`, { json: { properties: sawOut(o.saw) } }),
    async drop(o) { for (const id of o.ids) await api('PATCH', `${API}/files/${id}?fields=id`, { json: { trashed: true } }).catch(() => {}); },
  };
  async function play(gen) {
    let r = gen.next();
    while (!r.done) {
      let v, err = null;
      try { v = await io[r.value.op](r.value); } catch (e) { err = e; }
      r = err ? gen.throw(err) : gen.next(v);
    }
    return r.value;
  }

  /* ---------- the Sheet: a copy to read, written whole, tab by tab ----------
     Rows are plain values (no formulas), dates and times are written the same way on every device, so two devices
     that agree on the data agree on the Sheet. Each of our tabs has a fixed sheetId: renaming a tab is fine, and a tab the
     person added is never touched. */
  const CELL = 49000;   // a cell holds 50,000 characters
  const val = v => v == null || v === '' ? '' : typeof v === 'number' ? (isFinite(v) ? v : '') : typeof v === 'boolean' ? (v ? 'Yes' : '') : String(v).slice(0, CELL);
  const flat = v => Array.isArray(v) ? v.map(x => x && typeof x === 'object' ? (x.text || x.label || x.name || '') : x).filter(x => x !== '' && x != null).join(', ')
    : v && typeof v === 'object' ? Object.keys(v).filter(k => v[k]).map(k => v[k] === true || v[k] === 1 ? k : k + ' ' + (typeof v[k] === 'object' ? '' : v[k])).join(', ') : v;
  const HIDE = new Set(['id', 'color', 'habits', 'habitsAt', 'fieldAt', 'autoAt', 'hnotes', 'hnotesAt', 'updatedAt', 'sample', 'upd', 'mid']);
  /* A list of things → a tab: the columns named first, then whatever else the items carry. */
  function listTab(items, first, skip) {
    const cols = first.slice(), no = new Set([...HIDE, ...(skip || [])]);
    items.forEach(x => Object.keys(x || {}).forEach(k => { if (!no.has(k) && !cols.includes(k)) cols.push(k); }));
    const used = cols.filter(c => first.includes(c) || items.some(x => x && val(flat(x[c])) !== ''));
    return [used].concat(items.map(x => used.map(c => val(flat((x || {})[c])))));
  }
  const hm = t => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  function tabs() {
    const en = DB.entries(), days = Object.keys(en).filter(d => en[d] && !en[d].sample).sort(), hs = habitCfg();
    const dayTab = listTab(days.map(d => Object.assign({ date: d }, en[d], { habitNotes: hnoteLine(en[d]) })), ['date', 'mood', 'energy', 'sleepHours', 'deepWorkHours', 'journal', 'wentWell', 'improve']);
    dayTab[0] = dayTab[0].concat(hs.map(h => h.label || h.key));
    days.forEach((d, i) => { const h = en[d].habits || {}; dayTab[i + 1] = dayTab[i + 1].concat(hs.map(x => h[x.key] === 0 ? 'skip' : val(h[x.key]))); });
    const acct = id => (finAcct(id) || {}).name || '', byDate = (a, b) => a < b ? -1 : a > b ? 1 : 0, gym = DB.gym() || {};
    const out = [
      ['Days', dayTab],
      ['Time', [['date', 'activity', 'start', 'end', 'hours']].concat(timelogRows().map(r => [r.date, r.activity, hm(r.a), r.end === 'running' ? 'running' : hm(r.b), r.end === 'running' ? '' : r.hours]))],
      ['Tasks', listTab(DB.tasks(), ['text', 'done', 'created', 'doneDate'])],
      ['Notes', listTab(DB.notes(), ['created', 'text'])],
      ['Journal pages', [['title', 'updated', 'text']].concat(docsRows().map(d => [val(d.title), d.updated, val(d.text)]))],
      ['Plans', [['plan', 'step', 'done']].concat(...DB.plans().map(p => (p.items && p.items.length ? p.items : [{}]).map(i => [val(p.name), val(i.text), val(!!i.done)])))],
      ['Projects', listTab(DB.projects().map(p => Object.assign({}, p, { steps: (p.steps || []).map(s => (s.done ? '✓ ' : '') + (s.text || s.name || '')).join('\n') })), ['name', 'status', 'due', 'outcome', 'steps'], ['act'])],
      ['Calendar', listTab(DB.events().slice().sort((a, b) => byDate(a.date + a.time, b.date + b.time)), ['date', 'time', 'label'])],
      ['Money', [['date', 'type', 'amount', 'currency', 'account', 'to', 'category', 'note']].concat(finTx().slice().sort((a, b) => byDate(a.d, b.d)).map(x =>
        [val(x.d), x.dir === 'in' ? 'in' : x.to ? 'transfer' : 'out', (+x.a || 0) / 100, finSet().cur, acct(x.ac), acct(x.to), x.c ? finCat(x.c).name : '', val(x.n)]))],
      ['Meals', [['date', 'meal', 'name', 'eaten']].concat(mealPlan().slice().sort((a, b) => byDate(a.day, b.day)).map(m => [m.day, (MEAL_SLOTS.find(s => s.k === m.slot) || {}).label || m.slot, val(m.name), val(!!m.eaten)]))],
      ['Gym', [['date', 'exercise', 'done', 'note']].concat(...Object.keys(gym).sort().map(d => { const g = gym[d] || {}, dn = g.done || {}, lg = g.log || {};
        return Object.keys(Object.assign({}, dn, lg)).filter(k => dn[k] || lg[k]).map(k => [d, exName(k.split('/').pop()), val(!!dn[k]), val(lg[k])]); }))],
      ['Goals', listTab(DBgoals(), [])],
      ['Life chapters', listTab(chList(), [])],
      ['Photos and recordings', DM() ? DM().sheetRows() : []],
    ];
    return out.filter(t => t[1].length > 1).map(([name, rows]) => ({ name, rows, id: 7100 + out.findIndex(x => x[0] === name) + 1 }));
  }
  const README = { name: 'Read me', id: 7100, rows: [['Daylog data'], ['This is a copy of your Daylog, made by the app so you can read it, search it and make your own charts.'],
    ['Daylog rewrites these tabs. A change you make in them is not read back into the app, and the next sync replaces it.'], ['Want to add your own notes or charts? Use a new tab. Daylog never touches tabs it did not make.'],
    ['The other files in this folder are what Daylog reads to bring your devices together.']] };
  function sheetReqs(have, list) {   // `have`: [{ sheetId, title }] in the Sheet now
    const req = [], ids = new Set(have.map(x => x.sheetId)), titles = new Set(have.map(x => x.title));
    list.forEach(t => {
      const cols = Math.max(1, ...t.rows.map(r => r.length)), n = Math.max(2, t.rows.length), grid = { rowCount: n, columnCount: cols, frozenRowCount: 1 };
      if (!ids.has(t.id)) req.push({ addSheet: { properties: { sheetId: t.id, title: titles.has(t.name) ? t.name + ' (Daylog)' : t.name, gridProperties: grid } } },
        { repeatCell: { range: { sheetId: t.id, startRowIndex: 0, endRowIndex: 1 }, cell: { userEnteredFormat: { textFormat: { bold: true } } }, fields: 'userEnteredFormat.textFormat.bold' } });
      else req.push({ updateSheetProperties: { properties: { sheetId: t.id, gridProperties: grid }, fields: 'gridProperties(rowCount,columnCount,frozenRowCount)' } });
      const rows = Array.from({ length: n }, (_, i) => ({ values: Array.from({ length: cols }, (_, k) => { const v = (t.rows[i] || [])[k]; return v == null || v === '' ? {} : { userEnteredValue: typeof v === 'number' ? { numberValue: v } : { stringValue: String(v) } }; }) }));
      req.push({ updateCells: { start: { sheetId: t.id, rowIndex: 0, columnIndex: 0 }, rows, fields: 'userEnteredValue' } });
    });
    return req;
  }
  let sheetAt = 0;
  async function writeSheet(force) {
    if (stopped()) return 'off';
    const s = S(), list = [README].concat(tabs()), hs = {}; list.forEach(t => { hs[t.id] = hash(JSON.stringify(t.rows)); });
    const all = hash(JSON.stringify(hs)), there = sheetFile && (sheetFile.properties || {}).h || '';
    /* Written when this device has something new, or once when another device left something else there. Only once per such
       copy: two devices that cannot agree (other time zones, say) would otherwise rewrite each other for ever. */
    if (!force && sheetFile && there === all) { if (s.sheetH !== all) patch({ sheetH: all, sheetTabs: hs }); return 'same'; }
    if (!force && sheetFile && s.sheetH === all && there === s.sheetFoe) return 'same';
    if (!force && Date.now() - sheetAt < SHEET_EVERY) { sheetLater(); return 'later'; }
    sheetAt = Date.now();
    let id = s.sheet, fresh = false;
    if (!id) {
      const f = await api('POST', API + '/files?fields=id,webViewLink,createdTime,properties', { json: { name: 'Daylog data', mimeType: 'application/vnd.google-apps.spreadsheet', parents: [await root()], properties: { dl: 'sheet' } } });
      sheetFile = f; id = f.id; fresh = true; patch({ sheet: id });
    }
    let have;
    try { have = ((await api('GET', `${SHEETS}/${id}?fields=sheets.properties(sheetId,title)`)).sheets || []).map(x => x.properties); }
    catch (e) { if (e.why !== 'gone' || fresh) throw e; patch({ sheet: '' }); sheetFile = null; return writeSheet(true); }
    const same = there === s.sheetH && !force, old = s.sheetTabs || {}, ids = new Set(have.map(x => x.sheetId));
    const todo = list.filter(t => fresh || !same || !ids.has(t.id) || old[t.id] !== hs[t.id]);
    const gone = have.filter(x => x.sheetId > 7100 && x.sheetId < 7200 && !list.some(t => t.id === x.sheetId));   // a tab with nothing left in it
    const req = sheetReqs(have, todo).concat(gone.map(x => ({ deleteSheet: { sheetId: x.sheetId } })));
    const blank = fresh && have.find(x => x.sheetId < 7100 || x.sheetId >= 7200);
    if (blank) req.push({ deleteSheet: { sheetId: blank.sheetId } });   // the empty tab Google starts every new Sheet with
    if (req.length) await api('POST', `${SHEETS}/${id}:batchUpdate`, { json: { requests: req } });   // all of it or none of it
    await api('PATCH', `${API}/files/${id}?fields=id`, { json: { properties: { h: all } } });
    if (sheetFile) sheetFile.properties = Object.assign({}, sheetFile.properties, { h: all });
    patch({ sheetH: all, sheetTabs: hs, sheetFoe: there && there !== all ? there : s.sheetFoe || '' });
    return 'written';
  }

  /* ---------- when ---------- */
  let busy = null, working = false, again = 0, timer = null, sheetTimer = null, lastLook = 0, lastTouch = 0;
  function sheetLater() { if (!sheetTimer) sheetTimer = setTimeout(() => { sheetTimer = null; if (on() && ready()) run({ sheet: true }); }, SHEET_EVERY); }
  /* A merge redraws the screen, so it waits while somebody is typing or has something open. */
  function free() {
    const a = document.activeElement;
    if (a && a.closest && a.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return false;
    return !popOpenEl() && !document.documentElement.classList.contains('fs-on') && Date.now() - lastTouch > 4000;
  }
  const lock = f => navigator.locks && navigator.locks.request ? navigator.locks.request('daylog-drive', f) : f();   // two windows of the app: one at a time
  function run(o) {
    o = o || {};
    if (!on() || _wiped) return Promise.resolve('off');
    if (busy) { again = Math.max(again, o.push ? 1 : 2); return busy; }
    clearTimeout(timer); timer = null;
    if (!ready()) { patch({ err: 'tap' }); paint(); return Promise.resolve('tap'); }
    if (!o.push) lastLook = Date.now();
    working = true;   // before the first line of the work: it runs at once, while `busy` is still empty
    busy = (async () => {
      paint();
      try {
        const r = await lock(() => play(round(o)));
        if (r !== 'off' && !o.push) { try { await writeSheet(!!o.now); } catch (e) { if (e.why !== 'gone' && e.why !== 'refused') throw e; patch({ sheet: '' }); } }
        if (r !== 'off' && !o.push) await appTime();
        if (r !== 'off') patch({ ok: Date.now(), err: r === 'newer' ? 'newer' : '' });
        if (r !== 'off' && DM()) { if (o.now && DM().counts()) DM()._t.core().retry(); setTimeout(() => DM().kick(), 50); }   // the files go on their own, after this
        return r;
      } catch (e) {
        const why = e && e.why || 'bug';
        if (why === 'bug') reportCrash('drive: ' + (e && e.message || e), 'round');
        if (on()) patch({ err: why });
        if (why === 'offline' || why === 'http') { clearTimeout(timer); timer = setTimeout(() => run(), 60000); }
        return why;
      } finally {
        busy = null; working = false; paint();
        if (again) { const a = again; again = 0; if (!timer) timer = setTimeout(() => run(a === 1 || !free() ? { push: true } : {}), 1500); }
      }
    })();
    return busy;
  }
  function changed() { if (!on()) return; clearTimeout(timer); timer = setTimeout(() => run(free() || !S().pulled ? {} : { push: true }), WAIT); }
  function start() {
    copyTidy();
    if (!on()) return;
    if (!app()) gis().catch(() => {});
    if (DM()) DM().prepare().catch(() => {});   // what is only in Drive shows at once, signed in or not
    setTimeout(() => run(), 1200);
  }
  document.addEventListener('visibilitychange', () => {
    if (!on()) return;
    if (document.hidden) { if (timer) run({ push: true }); }
    else if (Date.now() - lastLook > 20000) setTimeout(() => { if (free()) run(); }, 600);
  });
  window.addEventListener('online', () => { if (on()) run({ push: !free() }); });
  ['pointerdown', 'keydown'].forEach(k => window.addEventListener(k, () => { lastTouch = Date.now(); }, { capture: true, passive: true }));
  setInterval(() => { if (on() && !document.hidden && ready() && Date.now() - lastLook > LOOK_EVERY && free()) run(); }, 30000);

  /* ---------- connect, disconnect ---------- */
  function deviceName() {
    const u = navigator.userAgent || '', b = /Edg\//.test(u) ? 'Edge' : /OPR\//.test(u) ? 'Opera' : /Firefox\//.test(u) ? 'Firefox' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : 'Browser';
    const o = /Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iPhone' : /Windows/.test(u) ? 'Windows' : /Macintosh/.test(u) ? 'Mac' : /CrOS/.test(u) ? 'Chromebook' : /Linux|X11/.test(u) ? 'Linux' : 'device';
    return app() ? 'Daylog app, ' + o : b + ' on ' + o;
  }
  /* ---------- kept copies: what was here just before a restore, or before connecting ----------
     Everything a backup file holds (photos and videos stay out: neither of the two removes any), kept on this device for 30 days, so a person
     who picked the wrong file or does not like the result can go back. In its own small database: localStorage may be nearly full.
     At most three; the first stays, it is the one from before a row of tries. `dp.copies` = [{ t: when, w: 'drive' | 'restore' }]. */
  const T_COPY = { wait: 8000 };
  const COPY_DB = 'daylog-before', COPY_KEEP = 30 * 864e5, COPIES = 'dp.copies';
  const copies = () => { const v = safeParse(localStorage.getItem(COPIES), []); return (Array.isArray(v) ? v : []).filter(c => isO(c) && +c.t > 0 && Date.now() - c.t < COPY_KEEP); };
  const bufOf = b => new Promise((f, j) => { const r = new FileReader(); r.onload = () => f(r.result); r.onerror = () => j(r.error); r.readAsArrayBuffer(b); });
  function copyTx(mode, fn) {
    return new Promise((res, rej) => {
      setTimeout(() => rej(bad('blocked')), T_COPY.wait);   // a database that never answers must not stop a restore
      const rq = indexedDB.open(COPY_DB, 1); rq.onupgradeneeded = () => rq.result.createObjectStore('c'); rq.onerror = () => rej(rq.error);
      rq.onsuccess = () => { const db = rq.result; try { const t = db.transaction('c', mode), o = fn(t.objectStore('c')); t.oncomplete = () => { db.close(); res(o && o.result); }; t.onerror = t.onabort = () => { db.close(); rej(t.error); }; } catch (e) { db.close(); rej(e); } };
    });
  }
  async function copyNow(w) {
    flushAutosave(); flushGymSave();
    const at = Date.now(), out = Object.assign(backupBlob().data, { _at: at, _stamps: { at: listMeta('dp.listAt'), del: listMeta('dp.listDel'), cfg: listMeta('dp.cfgAt') } });
    out._none = BACKUP_KEYS.filter(k => localStorage.getItem('dp.' + k) === null);   // what is not here now has to go again when somebody goes back
    const buf = await bufOf(await gzip(JSON.stringify(out)));
    await copyTx('readwrite', s => s.put(buf, at));
    if ((await copyTx('readonly', s => s.get(at)) || {}).byteLength !== buf.byteLength) throw bad('full');
    if (!safeSet(COPIES, JSON.stringify(copies().concat({ t: at, w })))) throw bad('full');
    return at;
  }
  function copyKeep(list) {   // these stay, the others go
    if (!list.length) return copyForget();
    safeSet(COPIES, JSON.stringify(list)); const ts = list.map(c => c.t);
    return copyTx('readwrite', s => { s.getAllKeys().onsuccess = ev => ev.target.result.forEach(k => { if (!ts.includes(k)) s.delete(k); }); }).then(() => true, () => false);
  }
  const copyDrop = t => copyKeep(copies().filter(c => c.t !== t));
  const copyTrim = () => { const l = copies(); return l.length > 3 ? copyKeep(l.slice(0, 1).concat(l.slice(-2))) : Promise.resolve(true); };
  async function copyText(at) { const buf = await copyTx('readonly', s => s.get(at)); if (!buf || !buf.byteLength) throw bad('blocked'); return gunzip(buf); }
  const copyWhen = t => fmtDate(new Date(t), { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  async function copySave(at) {
    let text; try { text = await copyText(at); } catch (e) { toast('That copy could not be read.', true); return 'blocked'; }
    const d = new Date(at), p = n => String(n).padStart(2, '0');
    return saveFile(`daylog-copy-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.json`, text, 'application/json');
  }
  async function copyBack(at, after) {
    if (on()) { toast('Disconnect Google Drive first, or the other devices bring everything back.', true); return 'drive'; }
    if (DB.settings().syncUrl) { toast('Clear your Sheet link first (it is on this page), or the next sync brings everything back.', true); return 'sheet'; }
    let text; try { text = await copyText(at); } catch (e) { toast('That copy could not be read.', true); return 'blocked'; }
    const none = (safeParse(text, {}) || {})._none;
    importData(new File([text], 'copy.json', { type: 'application/json' }), after, { when: copyWhen(at), none: Array.isArray(none) ? none : [] }); return 'ok';
  }
  function copyForget() {   // Delete everything
    localStorage.removeItem(COPIES); if (typeof indexedDB === 'undefined' || !indexedDB) return Promise.resolve(true);
    return new Promise(res => { try { const rq = indexedDB.deleteDatabase(COPY_DB); rq.onsuccess = () => res(true); rq.onerror = rq.onblocked = () => res(false); } catch (e) { res(false); } });
  }
  function copyTidy() { const raw = localStorage.getItem(COPIES), l = copies(); if (raw && l.length !== (safeParse(raw, []) || []).length) copyKeep(l); }
  function copyHTML() {   // the Drive page: only those from before connecting
    const l = copies().filter(c => c.w === 'drive'); if (!l.length) return '';
    return `<div class="card" id="drv-copies"><h2>Before you connected</h2><p class="hint" style="margin-bottom:9px">Daylog kept a copy of what was on this ${thing()} just before it connected, for 30 days. To go back to it: disconnect, then Settings ▸ Backup & restore ▸ Kept copies. Photos and videos are not in it: connecting does not change them.</p>
      <div class="btn-row">${l.map(c => `<button class="btn btn-ghost btn-sm" data-copy-save="${+c.t}">Save the copy of ${escapeHtml(copyWhen(c.t))}</button>`).join('')}</div></div>`;
  }
  function keptHTML() {   // Settings ▸ Backup & restore: all of them
    const l = copies(); if (!l.length) return '';
    return `<div class="card" id="kept-copies"><h2>Kept copies</h2><p class="hint" style="margin-bottom:9px">Daylog keeps what was on this ${thing()} just before you restore a backup or connect Google Drive, for 30 days. If you picked the wrong file, go back here. Photos and videos are not in it: neither of the two removes any.</p>
      ${l.slice().reverse().map(c => `<div style="margin-top:12px"><b>${escapeHtml(copyWhen(c.t))}</b> <span class="hint">· before ${c.w === 'drive' ? 'connecting Google Drive' : 'a restore'}</span>
        <div class="btn-row" style="margin-top:6px"><button class="btn btn-ghost btn-sm" data-copy-back="${+c.t}">Go back to it</button><button class="btn btn-ghost btn-sm" data-copy-save="${+c.t}">Save as a file</button></div></div>`).join('')}</div>`;
  }
  async function connect() {
    try { await ask(); } catch (e) { toast(msg(e.why), true); return e.why || 'bug'; }
    if (on()) { const r = await run({ now: true }); paint(); toast(r === 'sent' || r === 'same' ? 'Synced with your Google Drive ✅' : msg(r), !(r === 'sent' || r === 'same')); return r; }
    let email = '', there = [];
    try { email = ((await api('GET', API + '/about?fields=user(emailAddress)')).user || {}).emailAddress || ''; there = await io.list(); }
    catch (e) { toast(msg(e.why), true); return e.why || 'bug'; }
    const have = hasData(), url = DB.settings().syncUrl;
    let kept = 0; const no = () => { if (kept) copyDrop(kept); return 'no'; };   // not connected after all: no copy "from before" either
    if (have) { try { kept = await copyNow('drive'); } catch (e) { reportCrash('drive copy: ' + (e && e.message || e), 'copyNow'); } }
    if (there.length && have && !confirm('This Google Drive already holds a Daylog, and this ' + thing() + ' has one too.\n\nDaylog will bring both together. Nothing is deleted: days, tasks, notes, habits and lists are kept from both sides. Where both changed the same thing, the newer one is used, and for settings the one in the Drive.\n\n'
      + (kept ? 'A copy of what is on this ' + thing() + ' now is kept here for 30 days, in case you want to go back.' : 'Tip: export a backup first (Settings ▸ Backup & restore) if you want to be able to go back.'))) return no();
    if (url && !confirm('Daylog will use Google Drive instead of your Sheet script.\n\nYour old Sheet stays where it is, but it will no longer be updated from this ' + thing() + '.')) return no();
    const via = url && localStorage.getItem('dp.pullFirst') !== url ? viaSheet(sheetRec(url)) : null;
    if (url) { sheetLink('', url); const s = DB.settings(); s.syncUrl = ''; DB.saveSettings(s); pullFirstSet(''); }
    begin({ email, root: S().root, sheet: S().sheet, via }); copyTrim();
    paint(); toast('Connected. Copying your data…');
    const r = await run({ now: true });
    toast(r === 'sent' || r === 'same' ? 'Your data is in your Google Drive ✅' : msg(r), !(r === 'sent' || r === 'same'));
    return r;
  }
  /* Only this device forgets. The pass is not taken back at Google: that would sign out every other device too. */
  function disconnect() { const s = S(); if (s.pulled && s.root && !_wiped && s.up === setupHash()) safeSet('dp.driveWas', JSON.stringify({ root: s.root, h: setupHash(), has: hasOf(s.has, s.dev), ed: edOf(s.ed) })); clearTimeout(timer); timer = null; localStorage.removeItem(KEY); if (window.Devices) Devices.forget(); dropToken(); if (desk() && desk().forget) desk().forget(); sheetFile = null; if (DM()) DM().off(); paint(); }
  /* After a restore from a backup file the copy here is older than what was merged: read everything again. */
  function reread() { if (on()) { patch({ seen: {}, pulled: false }); changed(); } }
  async function erase() {
    let s = S(); if (!s.on) return;
    try { await io.list(); s = S(); if (s.root) await api('PATCH', `${API}/files/${s.root}?fields=id`, { json: { trashed: true } }); disconnect(); toast('The Daylog folder is in your Drive’s bin. Google empties it after 30 days.'); }
    catch (e) { toast(msg(e.why), true); }
  }

  /* ---------- words and screens ---------- */
  const thing = () => window.Desk && Desk._t.isComputer(navigator.userAgent) ? 'computer' : 'phone';
  function msg(why) {
    return ({ tap: app() ? 'Google asks you to allow Daylog again. Tap Sync now.' : 'Google wants a tap to sign you in again. Tap Sync now.', offline: 'No connection to Google. Daylog syncs when you are online again.', full: 'Storage is full here, so not everything could be saved. Free up space, then sync again.',
      driveFull: 'Your Google Drive is full. Free up space there, then sync again.', closed: 'The Google window was closed, so nothing changed.', blocked: 'Your browser blocked the Google window. Allow pop-ups for this page and try again.',
      denied: 'Daylog did not get permission, so nothing was connected.', refused: 'Google refused the request. Disconnect, then connect again.', signin: 'Google could not sign you in. Try again in a minute.',
      account: 'That Google account is not on this phone any more. Add it again in the phone’s settings, or disconnect here and choose another one.', setup: 'Google does not know this version of Daylog yet. Update Daylog, then try again.',
      noplay: 'This needs Google Play services, which this phone does not have or has switched off.',
      other: 'That is another Google account, so nothing was synced. To use it, disconnect first, then connect it.',
      newer: 'Another device has a newer Daylog. Reload this one to update it.', old: 'This browser is too old to read the synced copy. Update it.', no: 'Nothing changed.' })[why] || 'The sync did not work this time. Daylog will try again.';
  }
  function ago(t) { const m = Math.floor((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.floor(m / 60) + ' h ago' : Math.floor(m / 1440) + ' days ago'; }
  function state() { const s = S(); return !s.on ? 'off' : working ? 'busy' : s.err || (ready() ? 'ok' : 'tap'); }
  function line() { const s = S(), st = state(); return st === 'off' ? 'Off · one tap keeps a copy in your own Drive' : st === 'busy' ? 'Syncing…' : st === 'ok' ? 'On · synced ' + (s.ok ? ago(s.ok) : 'soon') : st === 'tap' ? 'Tap to sync' + (s.ok ? ' · last synced ' + ago(s.ok) : '') : msg(st); }
  function rowHTML(row) { return offered() ? row('data-set-page="drive"', 'cloud', 'Google Drive', `<span id="drv-row">${escapeHtml(line())}</span>`, on() && !['ok', 'busy'].includes(state()) ? 'set-warn' : '') : ''; }
  function labsRow() {
    if (!can() || on()) return '';
    return `<button class="set-row set-labs" id="set-labs-drive" ${togAria(labs(), 'Google Drive sync (testing)')}><span class="set-ico">${icon('cloud', 21)}</span><span class="set-txt"><span class="set-lbl">Google Drive sync (testing)</span>
      <span class="set-sub">${labs() ? 'On · see Your data ▸ Google Drive' : 'Adds “Google Drive” under Your data. Nothing is sent until you connect it.'}</span></span><span class="at-tog ${labs() ? 'on' : ''}" aria-hidden="true"><span class="at-knob"></span></span></button>`;
  }
  function cardHTML() {
    const s = S(), st = state();
    if (!s.on) { if (can() && !app()) gis().catch(() => {}); }
    const what = `<details class="sync-what"><summary>Exactly what gets sent, and where</summary><div class="hint">
        <p><b>It goes to your own Google Drive.</b> Daylog has no server and no account, and the person who built it cannot see your files.</p>
        <p><b>Daylog can only see the files it made.</b> Not your documents, not your photos, nothing else in the Drive.</p>
        <p><b>Sent:</b> your days, habits, journal, tasks, notes, plans, projects, calendar, time blocks, gym log, money, meals, goals and app settings, and your photos, videos, voice notes and recordings.</p>
        <p><b>Never sent:</b> Health Connect readings, trips, screen time by app, letters to yourself, your Focus photo and your App lock.</p>
        <p><b>To stop:</b> Disconnect. To take Daylog’s permission away for good, open <a href="https://myaccount.google.com/connections" target="_blank" rel="noopener">your Google Account’s connections</a>.</p></div></details>`;
    if (!s.on) return `<div class="card"><h2>Google Drive <span class="hint">testing</span></h2>
      <p class="hint" style="margin-bottom:11px">Keep your Daylog in your own Google Drive and use it on all your devices. Daylog makes a folder with a Google Sheet you can read and your photos, videos and recordings, and keeps it up to date.</p>
      <div class="btn-row"><button class="btn btn-primary" id="drv-connect">Connect Google Drive</button></div>${what}</div>${copyHTML()}`;
    const tap = st === 'tap';
    return `<div class="card" id="drv-card"><h2>Google Drive <span class="hint">${tap ? 'needs a tap' : 'connected ●'}</span></h2>
      <p class="hint" style="margin-bottom:4px">${s.email ? `<b>${escapeHtml(s.email)}</b><br>` : ''}<span id="drv-line" role="status">${escapeHtml(line())}</span></p>
      ${tap ? `<p class="hint" style="margin-bottom:4px">${app() ? 'Google asks you to allow Daylog again. This happens when its permission was taken away in your Google account.' : 'Google signs a browser out of Drive after about an hour.'} Everything you log meanwhile is kept on this ${thing()} and goes up with the next tap.</p>` : ''}
      <div class="btn-row" style="margin-top:9px"><button class="btn btn-primary btn-sm" id="drv-sync"${st === 'busy' ? ' disabled' : ''}>⟳ Sync now</button>
        ${s.sheet ? `<a class="btn btn-ghost btn-sm" style="text-decoration:none" target="_blank" rel="noopener" href="https://docs.google.com/spreadsheets/d/${encodeURIComponent(s.sheet)}">Open the Sheet</a>` : ''}
        ${s.root ? `<a class="btn btn-ghost btn-sm" style="text-decoration:none" target="_blank" rel="noopener" href="https://drive.google.com/drive/folders/${encodeURIComponent(s.root)}">Open the folder</a>` : ''}</div>
      <p class="hint" style="margin-top:9px">Connect the same account on your other devices to see the same Daylog there. When two devices changed the same thing, the newer change wins; everything else is kept from both.</p>
      ${what}
      <div class="btn-row" style="margin-top:9px"><button class="btn btn-ghost btn-sm" id="drv-off">Disconnect</button><button class="btn btn-ghost btn-sm" id="drv-erase">Delete the copy in Drive</button></div></div>${DM() ? DM().cardHTML() : ''}${copyHTML()}`;
  }
  function paintMedia(all) { const l = document.getElementById('drv-mline'); if (all) renderSettingsIfShown(); else if (l && DM()) { const h = DM().status(); if (h && l.innerHTML !== h) l.innerHTML = h; } if (DM()) DM().paintGets(); }
  let lastPaint = '';
  function paint() {
    const now = state() + '|' + on(); const l = document.getElementById('drv-line'), r = document.getElementById('drv-row');
    if (l) l.textContent = line(); if (r) r.textContent = line();
    if (now !== lastPaint) { lastPaint = now; try { if (settingsPage === 'drive' || r) renderSettingsIfShown(); if (window.Desk) Desk.nav(); } catch (e) {} }
  }
  document.addEventListener('click', ev => {
    const t = ev.target.closest && ev.target.closest('#drv-connect, #drv-sync, #drv-off, #drv-erase, #set-labs-drive, [data-copy-save], [data-copy-back]'); if (!t) return;
    if (t.dataset.copySave) { copySave(+t.dataset.copySave); return; }
    if (t.dataset.copyBack) { copyBack(+t.dataset.copyBack); return; }
    if (t.id === 'set-labs-drive') { if (labs()) localStorage.removeItem('dp.labsDrive'); else safeSet('dp.labsDrive', '1'); renderSettingsIfShown(); return; }
    if (t.id === 'drv-connect') connect();
    else if (t.id === 'drv-sync') tapSync();
    else if (t.id === 'drv-off') { if (confirm('Disconnect this ' + thing() + ' from Google Drive?\n\nYour data stays here, and the copy in your Drive stays there. They just stop syncing.')) { disconnect(); renderSettingsIfShown(); toast('Disconnected. Your data is still here.'); } }
    else if (confirm('Move the Daylog folder in your Google Drive to the bin?\n\nYour data on this ' + thing() + ' stays. Another device that is still connected would make the folder again, so disconnect those first.')) erase().then(renderSettingsIfShown);
  });
  async function tapSync() {
    if (!ready()) return connect();   // in a browser nothing may come before this: a page may open Google's window only right after a tap
    if (!token()) { try { await quiet(); } catch (e) { if (e.why === 'tap') return connect(); } }   // the Play app: Google's screen only when Google wants the person
    const r = await run({ now: true }), ok = r === 'sent' || r === 'same';
    toast(ok ? 'Synced with your Google Drive ✅' : msg(r), !ok); return r;
  }

  window.Drive = { on, sheetLink, sheetHas, sheetMeet, sheetSeen, setupIn, viaSheet, copyForget, copyNow, copyTrim, copyDrop, keptHTML, hasData, pulled: () => !!S().pulled, changed, start, run, connect, disconnect, reread, tapSync, state, rowHTML, labsRow, cardHTML, offered, thing,
    _t: { T_COPY, round, toRead, take, begin, bring, copyKeep, copySave, copyBack, copies, copyHTML, COPY_DB, COPIES, tabs, sheetReqs, listTab, hash, io, writeSheet, S, patch, keepToken, KEY, FMT, SAW_MAX, api, bad, token, ready, quiet, nap, root, ask, plugin, msg, paintMedia, API, UP, q } };
})();
