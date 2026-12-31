/* Smoke: every store full of made-up data of every kind, then every screen, Settings page, tab, fold and item, in 360 and 1366 px,
   in every look, and a tap on every safe button; after each step no script error, no "undefined"/"NaN"/"[object Object]"/"Invalid Date",
   no empty screen, nothing wider than the window (hunt 4: an article with two blocks did not open for seven weeks and no test saw it).
   node tests/smoke-flow.mjs [chromium|firefox|webkit] · PLAYWRIGHT=<path to playwright> · MUTATE=<n> puts one fixed bug back (the test must then fail)
   ONLY=<part of a config name> runs only those · DEEP=0 skips the button walk · TZID=<zone> sets the browser's time zone. */
import http from 'node:http'; import { readFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), KIND = process.argv[2] || 'chromium', MUT = +process.env.MUTATE || 0, T0 = Date.now();
const pw = await import(process.env.PLAYWRIGHT || 'playwright'), engine = (pw.default || pw)[KIND] || pw[KIND];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const CUT = {   // MUTATE=n: [file, the fix, what was there before it]
  1: ['app.js', 'const end = s.end == null ? Date.now() : +s.end; let t = +s.start;', 'const end = s.end == null ? Date.now() : s.end; let t = s.start;'],   // Stats hung on times stored as text
  2: ['desk.css', '.dd-hs { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1px; }', '.dd-hs { display: grid; gap: 1px; }'],               // My day: a long habit name pushed the list wide
  3: ['styles.css', '.hd-li small { color: var(--text-dim); font-size: 12.5px; flex: 0 1 auto; min-width: 0; overflow-wrap: anywhere; }', '.hd-li small { color: var(--text-dim); font-size: 12.5px; flex: none; }'],   // History day: a long gym note
  4: ['app.js', '(d.blocks || []).map(b => blockRow(b))', '(d.blocks || []).map(blockRow)',   // v321 put back: an article with two blocks did not open
      "function escapeHtml(s) { return (typeof s === 'string' ? s : s ? String(s) : '')", "function escapeHtml(s) { return (s||'')"],
};
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); try { let b = readFileSync(f); const m = CUT[MUT]; if (m && f.endsWith(m[0])) { let s = b.toString(); for (let i = 1; i < m.length; i += 2) { if (!s.includes(m[i])) { console.log('mutation ' + MUT + ' does not match ' + m[0]); process.exit(2); } s = s.replace(m[i], () => m[i + 1]); } b = Buffer.from(s); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(b); } catch (e) { r.writeHead(404); r.end(); } });
await new Promise(r => srv.listen(0, '127.0.0.1', r));

/* ---------- made-up data in every store (shapes from the code that writes them) ---------- */
const SEED = () => {
  const L = localStorage, td = todayStr(), D = n => addDays(td, n), now = Date.now();
  L.setItem('dp.onboarded', '1'); L.setItem('dp.toured', '1'); L.setItem('dp.whatsnew', WHATS_NEW.v); L.setItem('dp.disc', JSON.stringify({ last: td, shown: {}, off: true })); L.setItem('dp.celeb', JSON.stringify({ d: td, n: 9 }));
  /* each kind: three plain ones, then one empty, one very long, one in Tamil with an emoji, one in an old version's shape (k = 3…6) */
  const LONG = 'A very long made-up line that goes on and on, '.repeat(3) + 'https://example.com/a-really-long-link-with-no-spaces-at-all-1234 and more words after it', LONGER = LONG.repeat(12), TA = 'தமிழ் நாள் 🌧️ மழை பெய்தது 😊';
  const tx = (k, s, max) => (k === 3 ? '' : k === 4 ? (max ? LONG : LONGER) : k === 5 ? TA : s).slice(0, max || 1e5), J = (k, v) => L.setItem('dp.' + k, JSON.stringify(v)), K = [0, 1, 2, 3, 4, 5, 6];
  const ms = n => now - n * 864e5, iso = n => new Date(ms(n)).toISOString();
  // habits: plain, counted at least / at most, on some weekdays, N times a week, hidden; long, Tamil, old (no emoji, goal as text)
  const H = [{ key: 'workout', emoji: '💪', label: 'Workout' }, { key: 'reading', emoji: '📖', label: 'Reading', color: '#60a5fa' },
    { key: 'ch1', emoji: '💧', label: 'Water', custom: true, added: D(-60), goal: { n: 8, cmp: 'atleast', unit: 'glasses' }, sched: { days: [1, 3, 5] }, cue: 'after coffee' },
    { key: 'ch2', emoji: '☕', label: 'Coffee', custom: true, added: D(-60), goal: { n: 2, cmp: 'atmost', unit: 'cups' }, sched: { week: 3 } },
    { key: 'ch3', emoji: '🙈', label: 'Hidden one', custom: true, hidden: true },
    { key: 'ch4', emoji: '⭐', label: '', custom: true }, { key: 'ch5', emoji: '📝', label: LONG, custom: true },
    { key: 'ch6', emoji: '🌺', label: TA, custom: true, goal: { n: 3, cmp: 'atleast', unit: 'முறை' } }, { key: 'ch7', emoji: '🕰️', label: 'Old habit', goal: { n: '4', cmp: 'atleast' } }];
  J('habitcfg', H);
  const e = {};
  for (let i = 0; i < 70; i++) {
    const k = i % 7, d = D(-i);
    if (k === 3) { e[d] = { habits: {} }; continue; }
    if (k === 6 && i % 14 === 13) { e[d] = { mood: 4, journal: 'Old day without habits ' + i }; continue; }
    if (k === 6) { e[d] = { mood: String(1 + i % 10), energy: '6', sleepHours: '7.5', deepWorkHours: '2', tasksDone: '3', tasksPlanned: '4', journal: 'Old shape day ' + i, habits: { workout: 'true', ch1: '5' } }; continue; }
    e[d] = { mood: 1 + i % 10, energy: 1 + (i * 3) % 10, sleepHours: 5 + (i % 5) * 0.75, bedTime: '23:30', wakeTime: '07:00', deepWorkHours: (i % 6) * 0.5, tasksDone: i % 4, tasksPlanned: 4,
      wentWell: tx(k, 'A walk in the park'), improve: tx(k, 'Sleep earlier'), journal: tx(k, 'Made-up day ' + i + ' #work with a friend'), focus: 1 + i % 10, stress: 1 + (i * 7) % 10, happiness: 1 + (i * 5) % 10, sleepQuality: 6,
      meditationMin: 10, water: 6, caffeine: 2, weight: 70 + (i % 3) * 0.4, gratitude: tx(k, 'Family'), keyInsight: tx(k, 'Small steps'), topics: { 'AI/ML': true, Math: i % 2 === 0 }, hairRoutine: { 'Morning tablet': true },
      habits: { workout: i % 2 === 0, reading: i % 3 ? true : 0, ch1: i % 9, ch2: i % 3, ch6: true }, habitsAt: { workout: ms(i) }, hnotes: { workout: tx(k, 'legs, 45 min') }, hnotesAt: { workout: ms(i) },
      tasks: 'Get milk, Call a friend ✓done', workoutsDone: 2, workoutDetail: 'Push-ups (3 × 15); Squats', timeSummary: '💼 Work 3h 10m', autoAt: { workoutsDone: ms(i), workoutDetail: ms(i), timeSummary: ms(i) },
      intent: tx(k, 'Finish the draft'), intentDone: ['yes', 'partly', 'no'][i % 3], intentNote: tx(k, 'half done').slice(0, 140), lift: i === 1 ? { did: ['walk'] } : undefined,
      updatedAt: iso(i), fieldAt: { mood: ms(i) } };
  }
  DB.saveEntries(e);
  J('tasks', K.map(k => k === 6 ? { id: 't6', text: 'Old task' } : { id: 't' + k, text: tx(k, 'Get milk ' + k), done: k === 1, created: D(-k), color: ['', 'red', 'green', 'blue', 'purple', 'yellow'][k], doneDate: k === 1 ? D(0) : null }));
  J('notes', K.map(k => k === 6 ? { id: 'n6', text: 'Old note' } : { id: 'n' + k, text: tx(k, 'A note about ' + k), color: k === 2 ? 'blue' : '', created: D(-k) }));
  J('plans', K.map(k => k === 6 ? { id: 'pl6', name: 'Old plan' } : { id: 'pl' + k, name: tx(k, 'Plan ' + k, 300), color: '', created: D(-k), items: k === 3 ? [] : [0, 1, 2].map(j => ({ id: 'pi' + k + j, text: tx(k, 'Step ' + j), done: j === 0, color: '', created: D(-k) })) }));
  J('projects', K.map(k => k === 6 ? { id: 'pj6', name: 'Old project', prio: '3' } : { id: 'pj' + k, name: tx(k, 'Project ' + k, 80), outcome: tx(k, 'Ship it'), status: ['planning', 'active', 'paused', 'done', 'active', 'active'][k], prio: 1 + k % 3, color: '#5570dd', created: D(-30), due: k === 4 ? '' : D(20 + k), act: '',
    steps: k === 3 ? [] : [{ id: 'is' + k, text: tx(k, 'Outline'), due: '', done: true, doneAt: ms(2) }, { id: 'is2' + k, text: 'Draft', due: D(3), done: false }], miles: k === 3 ? [] : [{ id: 'im' + k, text: tx(k, 'Draft 1'), due: D(10), done: false }],
    notes: k === 3 ? [] : [{ id: 'in' + k, at: ms(1), text: tx(k, 'Met the team') }], links: k === 3 ? [] : [{ id: 'il' + k, label: tx(k, 'Doc'), url: 'https://example.com/' + k }] }));
  const blocks = (k, p) => k === 3 ? [] : k === 6 ? [{ t: 'p', text: 'Old block without an id' }, { id: p + 'o2', t: 'c', text: 'old check' }]
    : [['h', 'Heading'], ['p', 'Text with [[Beach day 0]]'], ['c', 'Check'], ['b', 'Bullet'], ['i', ''], ['v', ''], ['a', '']].map(([t, s], j) => Object.assign({ id: p + k + j, t, text: t === 'i' || t === 'v' || t === 'a' ? '' : tx(k, s + ' ' + k) }, t === 'c' ? { done: j % 2 === 0 } : {}, 'iva'.includes(t) ? { mid: 'nomedia' + k + j } : {}));
  const docs = K.map(k => k === 6 ? { id: 'doc6', title: 'Old article', blocks: blocks(6, 'bd') } : { id: 'doc' + k, title: tx(k, 'Article ' + k, 300), created: D(-k), updated: iso(k), blocks: blocks(k, 'bd') });
  K.forEach(k => docs.push(k === 6 ? { id: 'mem6', kind: 'memory', title: 'Old memory', date: D(-400), blocks: [{ t: 'p', text: 'old' }] } : { id: 'mem' + k, kind: 'memory', title: tx(k, 'Beach day ' + k, 300), date: D(-10 - k * 40), place: tx(k, 'Goa', 80), people: k === 3 ? [] : [tx(k, 'Asha').slice(0, 60), 'Ravi'], tags: k === 3 ? [] : [tx(k, 'beach').slice(0, 60)], blocks: blocks(k, 'bm'), created: D(-k), updated: iso(k) }));
  J('docs', docs);
  J('events', K.map(k => k === 6 ? { id: 'ev6', date: D(2), label: 'Old event' } : { id: 'ev' + k, date: D(k - 2), time: k === 3 ? '' : '18:3' + k, label: tx(k, 'Dinner ' + k, 300), alarm: k === 1 }));
  J('reminders', K.map(k => k === 6 ? { id: 'r6', time: '08:00', label: 'Old reminder' } : { id: 'r' + k, time: '2' + (k % 4) + ':00', label: tx(k, 'Log my day'), enabled: k !== 2, mode: k % 2 ? 'notify' : 'alarm' }));
  J('timebox', K.map(k => k === 6 ? { id: 'tb6', date: D(0), start: '07:00', end: '07:30' } : { id: 'tb' + k, date: D(k > 3 ? 0 : -1), start: '0' + (k + 8) + ':00', end: k === 3 ? '0' + (k + 8) + ':30' : (k + 9 < 10 ? '0' : '') + (k + 9) + ':00', label: tx(k, 'Write'), act: k === 1 ? 'work' : '', alarm: k === 0 }));
  J('timeacts', K.slice(0, 6).map(k => ({ id: 'ta' + k, emoji: k === 3 ? '' : '🎸', name: tx(k, 'Guitar ' + k, 300), color: '#f472b6', hidden: k === 2 })));
  const tl = []; for (let i = 0; i < 20; i++) { const s = ms(i % 10) - 3 * 36e5 - i * 6e5; tl.push(i === 19 ? { id: 'ts' + i, act: 'work', start: String(s), end: String(s + 36e5) } : { id: 'ts' + i, act: ['work', 'sleep', 'ta0', 'pj:pj1', 'learn', 'ta4', 'ta5'][i % 7], start: s, end: s + 36e5 + i * 6e4, upd: s, pid: i % 7 === 0 ? 'pj1' : undefined, t: i % 3 ? tx(i % 7, 'Chapter 2') : undefined, note: i % 4 ? undefined : tx(i % 7, 'flow'), rpe: i % 5 ? undefined : 6 }); }
  tl.push({ id: 'tsrun', act: 'ta0', start: now - 15 * 6e4, end: null, upd: now }); J('timelog', tl);
  const W0 = (typeof WORKOUT_DAYS !== 'undefined' && WORKOUT_DAYS[0] && WORKOUT_DAYS[0].id) || 'day1', X = DB.exercises().slice(0, 3).map(x => W0 + '/' + x.id), g = {};
  for (let i = 0; i < 7; i++) g[D(-i)] = i === 3 ? { done: {}, log: {} } : i === 6 ? { done: { [X[0]]: 'true' } } : { done: { [X[0]]: true, [X[1]]: i % 2 === 0 }, log: { [X[0]]: tx(i, '3 × 15'), [X[1]]: tx(i, '4 × 12 @ 40kg') } };
  J('gym', g);
  J('meallib', K.map(k => k === 6 ? { id: 'mb6', name: 'Old meal' } : { id: 'mb' + k, name: tx(k, 'Dal rice ' + k, 60) || 'x', emoji: '🍛', diet: ['veg', 'nonveg', 'egg', '', 'veg', 'veg'][k], tags: k === 1 ? ['light', 'protein'] : [], ing: tx(k, 'toor dal, rice, ghee'), fav: k === 0 }));
  J('meals', K.map(k => k === 6 ? { id: 'ml6', day: D(0), name: 'Old meal' } : { id: 'ml' + k, day: D(k % 3), slot: 'blds'[k % 4], name: tx(k, 'Dal rice ' + k, 60), emoji: '🍛', diet: 'veg', tags: [], lib: 'mb' + k, eaten: k === 1, was: k === 2 ? 'Khichdi' : undefined }));
  J('mealshop', [...K.map(k => k === 6 ? { id: 'ms6', name: 'Old item' } : { id: 'ms' + k, name: tx(k, 'Soap ' + k, 80), done: k === 1, manual: true }), { id: 'g:onion', name: 'onion', done: false, src: ['ml0'] }]);
  J('finaccts', [{ id: 'a0', name: 'Bank', kind: 'bank', opening: 500000, created: D(-60), since: D(-60) }, { id: 'a1', name: 'Card', kind: 'card', opening: -120000, created: D(-60), since: D(-60) },
    { id: 'a2', name: 'Fund', kind: 'invest', opening: 0, created: D(-60) }, { id: 'a3', name: '', kind: 'cash', opening: 0, created: D(-60), since: D(-60) }, { id: 'a4', name: LONG, kind: 'wallet', opening: 100, created: D(-60), since: D(-60) },
    { id: 'a5', name: TA, kind: 'loan', opening: -900000, created: D(-60) }, { id: 'a6', name: 'Old account', kind: 'bank', opening: '25000' }, { id: 'a7', name: 'Closed', kind: 'asset', opening: 7000000, created: D(-60), archived: true }]);
  const ft = []; for (let i = 0; i < 24; i++) ft.push(i === 23 ? { id: 'f23', d: D(-2), a: '4500', dir: 'out', ac: 'a0', c: 'food' } : { id: 'f' + i, d: D(-i * 2), a: 1000 + i * 1550, dir: i % 7 === 0 ? 'xfer' : i % 3 ? 'out' : 'in', ac: i % 2 ? 'a0' : 'a1', to: i % 7 === 0 ? 'a3' : undefined, c: i % 7 === 0 ? '' : i % 3 ? ['food', 'grocery', 'transport', 'pets'][i % 4] : 'salary', n: tx(i % 7, 'Dinner') });
  J('fintx', ft); J('finmarks', [{ id: 'm0', ac: 'a2', d: D(-30), v: 2500000 }, { id: 'm1', ac: 'a2', d: D(-1), v: 2650000 }, { id: 'm2', ac: 'a7', d: D(-5), v: '7100000' }]);
  J('finbudget', { food: 800000, grocery: '300000', pets: 0 }); J('finset', { cur: '₹', dp: 2 }); J('fincats', [{ id: 'pets', name: 'Pets', ico: '🐶', dir: 'out' }, { id: 'ta', name: TA, ico: '🌺', dir: 'in' }]);
  J('goals', [['logged', 'w', 5], ['habits', 'm', 20], ['deep', 'w', 15], ['workout', 'y', 100], ['journal', 'w', 3], ['steps', 'm', 2e5], ['perfect', 'w', 2], ['weeks', 'y', 20], ['tracked', 'w', '30']].map(([k, p, n], i) => ({ id: 'g' + i, k, p, n, at: iso(i) })));
  J('chapters', [{ id: 'ch0', name: 'Bangalore job', start: D(-400), end: D(-100) }, { id: 'chb', name: 'New city', start: D(-99), end: '' }, { id: 'chc', name: 'Studies', start: D(-900), end: D(-401) }, { id: 'chd', name: '', start: D(-1000), end: D(-901) },
    { id: 'che', name: LONG.slice(0, 60), start: D(-1100), end: D(-1001) }, { id: 'chf', name: TA, start: D(-1200), end: D(-1101) }, { id: 'chg', name: 'Old chapter', start: D(-1300) }]);
  J('letters', [{ id: 'L0', created: D(-400), at: ms(400), openOn: D(-30), text: 'Dear me, made up.', sealed: true, sealedAt: ms(400), openedAt: ms(20) }, { id: 'L1', created: D(-10), at: ms(10), openOn: D(300), text: 'Sealed for later', sealed: true, sealedAt: ms(10), openedAt: null },
    { id: 'L2', created: D(0), at: now, openOn: D(365), text: 'A draft', sealed: false, openedAt: null }, { id: 'L3', created: D(-50), at: ms(50), openOn: D(-1), text: '', sealed: true, sealedAt: ms(50), openedAt: null },
    { id: 'L4', created: D(-90), at: ms(90), openOn: D(-2), text: LONG, sealed: true, sealedAt: ms(90), openedAt: ms(1) }, { id: 'L5', created: D(-91), at: ms(91), openOn: D(-3), text: TA, sealed: true, sealedAt: ms(91), openedAt: ms(2) },
    { id: 'L6', created: D(-200), openOn: D(-100), text: 'Old letter' }]);
  J('thoughts', [{ id: 'f:not good enough', key: 'not good enough', say: "I'm not good enough", fit: 1 }, { id: 'f:too late', key: 'too late', say: 'It is too late', fit: -1 }, { id: 'h:1', key: 'not good enough', d: D(-1), t: 'Wrote 3 wins' },
    { id: 'h:2', key: 'not good enough', d: D(-2), t: '' }, { id: 'h:3', key: 'too late', d: D(-3), t: LONG }, { id: 'h:4', key: 'not good enough', d: D(-4), t: TA }, { id: 'h:5', key: 'old' }]);
  const br = {}; for (let i = 0; i < 9; i++) br[D(-i)] = i === 3 ? {} : i === 6 ? { math: '20', n: '1' } : { math: 10 + i, recall: 4 + i % 4, clash: 20 + i, n: 3 }; J('brain', br);
  const trip = (k, kind, n, i) => { const t0 = ms(i) - 2 * 36e5, P = []; for (let j = 0; j < n; j++) P.push({ lat: 12.97 + j * 3e-4, lon: 77.59 + Math.sin(j / 9) * 4e-4, t: t0 + j * 5000, alt: 900 + Math.sin(j / 15) * 12 });
    return { id: 'tr' + k, kind, start: t0, end: t0 + n * 5000, day: D(-i), dist: n * 33, moving: n * 4500, maxSpd: 2.1, gain: 12, loss: 10, alt: true, n, pts: tripEncode(P, t0), src: k % 2 ? 'web' : 'native' }; };
  J('trips', [trip(0, 'walk', 300, 1), trip(1, 'run', 200, 2), trip(2, 'cycle', 400, 3), trip(3, 'drive', 1, 4), trip(4, 'scooter', 2000, 5), Object.assign(trip(5, 'walk', 50, 6), { dist: '1650', n: '50', alt: false })]);
  J('pomohist', { [D(0)]: 4, [D(-1)]: 2, [D(-2)]: '3' }); J('pomomin', { base: 25, days: { [D(0)]: { n: 4, m: 100 }, [D(-1)]: { n: 2, m: 50 } } });
  J('waves', { carrier: 200, vol: 0.25, minutes: 0 }); J('awards', { 'streak:7': D(-14), 'days:30': D(-1) });
  const s = DB.settings(); s.name = 'Made-up name'; DB.saveSettings(s);
};

/* ---------- in the page: the checks and the walk ---------- */
const WALK = () => {
  const tick = ms => new Promise(r => requestAnimationFrame(() => setTimeout(r, ms || 0)));
  const BAD = /\bundefined\b|\bNaN\b|\[object Object\]|Invalid Date/;
  const vis = el => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const sel = el => { if (!el || !el.tagName) return ''; const id = el.id ? '#' + el.id : ''; const cl = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''; return el.tagName.toLowerCase() + id + cl; };
  const label = el => ((el.getAttribute('aria-label') || el.title || el.innerText || el.value || '').replace(/\s+/g, ' ').trim().slice(0, 40)) || sel(el);
  const cur = () => (document.querySelector('.screen.on') || {}).id || '';
  const pop = () => { try { return popOpenEl(); } catch (e) { return null; } };
  /* one check: everything a person would see wrong */
  const check = (where, opts) => {
    const P = [], sc = document.querySelector('.screen.on'), vw = document.documentElement.clientWidth;
    for (const m of window.__errs.splice(0)) P.push({ where, what: 'script error: ' + m });
    if (!sc) { P.push({ where, what: 'no screen shown' }); return P; }
    const p = pop(), fsp = document.querySelector('.fspace.on'), roots = [sc, document.querySelector('.topbar'), p, fsp].filter(Boolean);
    for (const r of roots) {
      const tx = r.innerText || '', m = tx.match(BAD);
      if (m) { const i = tx.indexOf(m[0]); P.push({ where, what: `"${m[0]}" on the screen: …${tx.slice(Math.max(0, i - 50), i + 30).replace(/\s+/g, ' ')}…` }); }
      for (const f of r.querySelectorAll('input:not([type=hidden]),textarea')) { const v = String(f.value || '') + ' ' + (f.placeholder || ''); const n = v.match(BAD); if (n && vis(f)) P.push({ where, what: `"${n[0]}" in a box: ${sel(f)} = ${v.slice(0, 60)}` }); }
    }
    const txt = (sc.innerText || '').trim();
    if (txt.length < 2 && !fsp && !sc.querySelector('canvas,svg,img,video,input,textarea')) P.push({ where, what: 'empty screen' });
    if (opts && opts.wide === false) return P;
    // wider than the window: an element that sticks out, with nothing between it and the screen that scrolls or clips it
    const out = []; let n = 0;
    for (const el of [...sc.querySelectorAll('*'), ...(p ? p.querySelectorAll('*') : [])]) {
      if (++n > 6000) break;
      const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
      if (r.right <= vw + 1 && r.left >= -1) continue;
      if (!vis(el)) continue;
      let a = el.parentElement, clip = false;
      while (a && a !== document.body) { const cs = getComputedStyle(a); if (a === sc || a.classList.contains('app')) { a = a.parentElement; continue; } if (cs.overflowX !== 'visible' || cs.position === 'fixed') { clip = true; break; } a = a.parentElement; }
      if (clip) continue;
      const cs = getComputedStyle(el); if (cs.position === 'fixed' || cs.opacity === '0') continue;
      if (out.some(o => o.contains(el))) continue;
      out.push(el); if (out.length > 3) break;
    }
    for (const el of out) { const r = el.getBoundingClientRect(); P.push({ where, what: `wider than the window (${vw} px): ${sel(el)} "${label(el)}" ${Math.round(r.left)}…${Math.round(r.right)}` }); }
    return P;
  };
  window.smokeCheck = check;
  window.smokeLook = ({ st, mode }) => { const s = DB.settings(); s.style = st; s.mode = mode; DB.saveSettings(s); applyTheme(); return { steps: 0, probs: check('look ' + st + ' ' + mode, { wide: false }) }; };
  window.smokeScreens = () => Object.keys(RENDER).filter(s => !window.__only || window.__only.includes(s)).filter(s => s !== 'day' || (innerWidth >= 1180 && window.DeskDay));
  const CUST = () => (typeof CUSTOM_PAGES !== 'undefined' ? CUSTOM_PAGES : []).map(p => p.id);
  /* a place: a screen, or a Settings or Customize page ('settings:lock', 'custom:habits') */
  const openPlace = s => { const [base, pg] = s.split(':'); navigateTo(base); if (base === 'settings' && pg) { settingsPage = pg; renderSettings(); } if (base === 'custom' && pg) { customPage = pg; renderCustom(); } };
  const atPlace = s => { const [base, pg] = s.split(':'); return cur() === 's-' + base && (!pg || (base === 'settings' ? settingsPage : customPage) === pg); };
  window.smokePlaces = () => [...smokeScreens(), ...SET_PAGES.map(p => 'settings:' + p), ...CUST().map(p => 'custom:' + p)];
  const SET_PAGES = ['widgets', 'reminders', 'tracking', 'data', 'drive', 'storage', 'lock', 'wipe', 'feedback'];
  /* tabs, segments and folds: things that only change the view */
  const TABISH = '[role=tab],[aria-selected],summary,.seg button,.seg-row button,.tabs button,[data-tab],[data-seg],[data-range],[data-view],[data-period],[data-dtab],[data-htab],[data-mtab],[data-sub]';
  const NOT = /delet|remov|wipe|erase|reset|share|export|download|back ?up|restore|sign (in|out)|connect|google|drive|sheet|install|micro|record|camera|photo|video|voice|location|gps|notif|alarm|permission|import|upload|file|print|pdf|copy|e-?mail|feedback|send|discard|\block\b|\bpin\b|sync|pull|push|update|reload|sample|labs|new version|play store|rate|donat|support|buy|pay\b|link|open in|website|start trip|seal|clear|archive|end trip|×|✕|✖|🗑/i;
  const ATTR_NOT = /del|rm\b|remove|wipe|share|export|download|backup|restore|import|file|mic|rec\b|photo|cam\b|video|voice|link|sync|drive|sheet|lock|pin\b|sample|labs|clear|reset|trash|copy|pdf|print|mail|send|feedback|install|notif|perm|gps/i;
  const safe = el => {
    if (!vis(el) || el.disabled || el.closest('#nav,.drawer,.topbar,#lock,.onboard')) return false;
    if (el.matches('input[type=file],label[for],a[href]:not([href^="#"]),[download],[target=_blank]') || el.querySelector('input[type=file]')) return false;
    const t = (el.getAttribute('aria-label') || '') + ' ' + (el.title || '') + ' ' + (el.innerText || el.value || '').slice(0, 80);
    if (NOT.test(t)) return false;
    return !ATTR_NOT.test(Object.keys(el.dataset).join(' ') + ' ' + (el.id || '') + ' ' + (typeof el.className === 'string' ? el.className : ''));
  };
  const sig = el => cur() + '|' + label(el) + '|' + Object.keys(el.dataset).sort().join(',') + '|' + sel(el);
  /* every item of every kind, opened and left */
  const items = () => {
    const D = DB.docs(), L = [], ls = k => { const v = safeParse(localStorage.getItem(k), []); return Array.isArray(v) ? v : []; };
    D.filter(d => d.kind !== 'memory').forEach(d => L.push(['article ' + d.id, () => { navigateTo('write'); curDoc = d.id; renderWrite(); }]));
    D.filter(d => d.kind === 'memory').forEach(d => L.push(['memory ' + d.id, () => { navigateTo('memories'); curMem = d.id; renderMemories(); }]));
    DB.plans().forEach(p => L.push(['plan ' + p.id, () => { navigateTo('plans'); curPlan = p.id; renderPlans(); }]));
    DB.projects().forEach(p => L.push(['project ' + p.id, () => { navigateTo('projects'); pjOpen = p.id; renderProjects(); }]));
    ls('dp.letters').forEach(l => L.push(['letter ' + l.id, () => { navigateTo('letters'); _lt = { mode: 'read', id: l.id }; renderLetters(); }]));
    ls('dp.trips').forEach(t => L.push(['trip ' + t.id, () => { navigateTo('trips'); _tripOpen = t.id; renderTrips(); }]));
    Object.keys(DB.entries()).sort().slice(-6).forEach(d => {
      L.push(['history day ' + d, () => { navigateTo('history'); histDayOpen(d); }]);
      L.push(['log of ' + d, () => { navigateTo('today'); logDate = d; renderToday(); }]);
      L.push(['calendar day ' + d, () => { navigateTo('cal'); calSel = d; calMonth = d.slice(0, 7); renderCal(); }]);
    });
    Object.keys(DB.gym()).sort().slice(-4).forEach(d => L.push(['gym day ' + d, () => { navigateTo('gym'); gymDate = d; renderGym(); }]));
    return L;
  };
  const P = [];
  const step = async (where, fn, opts) => { window.__step = where; console.debug('STEP ' + where); try { const r = fn(); if (r && r.then) await r; } catch (e) { P.push({ where, what: 'threw: ' + String(e && e.stack || e).split('\n').slice(0, 3).join(' | ') }); } await tick(opts && opts.ms); P.push(...check(where, opts)); };
  const tabsIn = async where => {
    const done = new Set(); let k = 0;
    for (;;) {
      const root = pop() || document.querySelector('.screen.on'); if (!root) return;
      const el = [...root.querySelectorAll(TABISH)].find(e => !done.has(sig(e)) && safe(e)); if (!el || ++k > 40) return;
      done.add(sig(el)); const s0 = cur();
      await step(where + ' ▸ ' + label(el), () => { if (el.tagName === 'SUMMARY') el.parentElement.open = !el.parentElement.open; else el.click(); }, { wide: k % 3 === 0 });
      if (cur() !== s0) return;
    }
  };
  window.smokePass = async ({ tabs, every }) => {   // tabs: every tab and fold too; every: every item, otherwise the first of each kind
    P.length = 0; let n = 0;
    for (const s of smokeScreens()) { await step(s, () => navigateTo(s)); n++; if (tabs) await tabsIn(s); }
    for (const pl of smokePlaces().filter(p => p.includes(':'))) { await step(pl, () => openPlace(pl)); n++; }
    const kinds = new Set(); for (const [name, open] of items()) { const kd = name.split(' ')[0]; if (!every && kinds.has(kd)) continue; kinds.add(kd); await step(name, open); n++; }
    navigateTo('today'); await tick();
    return { steps: n, probs: P.splice(0) };
  };
  const closePop = async p => {
    (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await tick();
    if (pop() !== p) return; const x = p.querySelector('[aria-label*="lose" i],[data-close],.x'); if (x) x.click(); else p.classList.remove('on'); await tick();
    if (pop() === p) p.remove();
  };
  /* every safe button on a screen, in its pop-ups and in what they open */
  window.smokeTapAll = async s => {
    P.length = 0; const done = new Set(); let n = 0; const t0 = Date.now();
    await step(s, () => openPlace(s));
    while (n < 80 && Date.now() - t0 < 2200) {
      if (!atPlace(s)) await step(s + ' (back)', () => openPlace(s), { wide: false });
      const p = pop(), root = p || document.querySelector('.fspace.on') || document.querySelector('.screen.on');
      const el = [...root.querySelectorAll('button,[role=button],summary,.chip,[tabindex="0"]')].find(e => !done.has(sig(e)) && safe(e))
        || [...root.querySelectorAll('*')].find(e => e.attributes.length && Object.keys(e.dataset).length && !e.matches('input,textarea,select,section') && !done.has(sig(e)) && getComputedStyle(e).cursor === 'pointer' && safe(e));   // rows that open something
      if (!el) { if (p) { await closePop(p); continue; } break; }
      done.add(sig(el)); n++;
      await step(s + ' ▸ ' + label(el), () => { if (el.tagName === 'SUMMARY') el.parentElement.open = !el.parentElement.open; else el.click(); }, { wide: n % 4 === 0 });
    }
    if (pop()) await closePop(pop());
    return { steps: n, probs: P.splice(0) };
  };
  window.smokeWalk = true;
};

/* ---------- the run: the two widths side by side, each in its own context (own storage, own seed), one browser ---------- */
const b = await engine.launch(), url = `http://127.0.0.1:${srv.address().port}/index.html`;
const fails = new Map(); let steps = 0;
const fail = (where, what) => { const k = where + ' · ' + what; if (fails.has(k)) return; fails.set(k, 1); console.log('FAIL ' + k.slice(0, 700)); };
const STY = { midnight: ['light', 'navy', 'black'], paper: ['light', 'navy'], luxe: ['navy'], aurora: ['black'], bloom: ['light'], clay: ['light'], dot: ['black'], glass: ['light', 'black'] };
const LOOKS = Object.entries(STY).flatMap(([s, ms]) => ms.map(m => [s, m])), ONLY = process.env.ONLY || '';
async function width([w, h], walkLook) {
  const c = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', timezoneId: process.env.TZID || undefined });
  await c.addInitScript(() => {   // before any app code: errors are kept with the step they happened in; nothing may leave the page
    window.__errs = []; window.__step = '';
    addEventListener('error', e => { if (e.message) window.__errs.push(window.__step + ' :: ' + e.message + (e.filename ? ' @' + e.filename.split('/').pop() + ':' + e.lineno : '')); });
    addEventListener('unhandledrejection', e => window.__errs.push(window.__step + ' :: unhandled rejection: ' + String((e.reason && (e.reason.stack || e.reason.message)) || e.reason).split('\n').slice(0, 3).join(' | ')));
    window.open = () => null;
    document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]'); if (a && !/^#/.test(a.getAttribute('href'))) e.preventDefault(); }, true);
  });
  if (process.env.SCREENS) await c.addInitScript(o => { window.__only = o.split(','); }, process.env.SCREENS);
  let page, last = '', dead = false;   // dead: a hang in this width; the rest of it is skipped (a new tab of the same site may share the hung process)
  const mkPage = async () => {
    page = await c.newPage(); page.setDefaultTimeout(20000); if (process.env.NOW) await page.clock.setSystemTime(new Date(process.env.NOW)); page.on('console', m => { const t = m.text(); if (/^STEP /.test(t)) { last = t.slice(5); if (process.env.DEBUG === '2') console.log(t); } });
    page.on('dialog', d => (d.type() === 'alert' || d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => {}));
  };
  await mkPage();
  const boot = async () => {
    await page.goto(url); await page.waitForFunction(() => typeof RENDER !== 'undefined' && typeof navigateTo === 'function');
    await page.waitForTimeout(500); await page.evaluate(() => { document.getElementById('wn-pop')?.remove(); document.getElementById('splash')?.remove(); });
    await page.addScriptTag({ content: `(${WALK})()` });
  };
  const run = async (fn, arg) => {   // a step with no answer in 60 s is a hang: reported, and a fresh tab takes over
    let tm; const hang = new Promise(r => { tm = setTimeout(() => { dead = true; r({ lost: 'no answer for 60 s (the page hangs)' }); }, 60000); });
    const res = await Promise.race([page.evaluate(fn, arg).catch(e => ({ lost: String(e.message).split('\n')[0] })), hang]); clearTimeout(tm);
    if (res && res.lost) { await page.close({ runBeforeUnload: false }).catch(() => {}); await mkPage(); }
    return res;
  };
  const report = (cfg, res) => { if (!res) return; if (res.lost) fail(cfg + ' · ' + (last || 'start'), 'the page went away: ' + res.lost); steps += res.steps || 0; for (const p of res.probs || []) fail(cfg + ' · ' + p.where, p.what); };
  const rearm = async () => { if (!(await page.evaluate(() => !!window.smokeWalk).catch(() => false))) await boot(); };
  await boot(); await page.evaluate(`(${SEED})()`);
  if (process.env.SKIP) await page.evaluate(k => k.split(',').forEach(x => localStorage.removeItem('dp.' + x)), process.env.SKIP);
  await boot();
  if (w === 360) console.log(`seeded ${await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('dp.')).length)} stores`);
  for (const [st, mode] of LOOKS) {   // every look: every screen, Settings page and kind of item; Midnight also every tab and fold, and every item
    const cfg = `${w}px ${st} ${mode}`; if (ONLY && !cfg.includes(ONLY)) continue; if (process.env.DEBUG) console.log(cfg, Math.round((Date.now() - T0) / 1000) + ' s');
    if (dead) break; await rearm(); report(cfg, await run(a => smokeLook(a), { st, mode })); report(cfg, await run(a => smokePass(a), { tabs: st === 'midnight', every: st === 'midnight' && mode === 'light' }));
  }
  const cfg = `${w}px midnight ${walkLook} walk`;   // the button walk: narrow in light, wide in dark
  if (!dead && process.env.DEEP !== '0' && (!ONLY || cfg.includes(ONLY))) {
    await boot(); report(cfg, await run(a => smokeLook(a), { st: 'midnight', mode: walkLook }));
    const screens = await run(() => smokePlaces());
    for (const s of Array.isArray(screens) ? screens : []) { if (dead) break; await rearm(); const t1 = Date.now(), res = await run(s => smokeTapAll(s), s); report(cfg, res); if (process.env.DEBUG) console.log('walk', w, s, res && res.steps, Date.now() - t1 + ' ms'); }
  }
  await c.close();
}
await Promise.all([width([360, 740], 'light'), width([1366, 768], 'navy')]);
const secs = Math.round((Date.now() - T0) / 1000);
console.log(`\n${steps} steps in ${secs} s` + (secs > 180 ? '  (over three minutes)' : ''));
console.log(fails.size ? `${fails.size} FAILED` : 'all passed'); await b.close(); srv.close(); process.exit(fails.size ? 1 : 0);
