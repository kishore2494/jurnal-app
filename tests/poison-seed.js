/* For tests/poison-flow.mjs. Runs in the page after tools/seed-store-data.js: made-up items of every other kind, in the shapes the app writes. */
(function () {
  const L = localStorage, td = todayStr(), D = n => addDays(td, n), now = Date.now(), ms = n => now - n * 864e5, iso = n => new Date(ms(n)).toISOString();
  const J = (k, v) => L.setItem('dp.' + k, JSON.stringify(v)), K = [0, 1, 2];
  L.setItem('dp.toured', '1'); L.setItem('dp.disc', JSON.stringify({ last: td, shown: {}, off: true })); L.setItem('dp.celeb', JSON.stringify({ d: td, n: 9 }));
  // habits: built-in, custom with goal/schedule/cue, hidden; plus per-day habit marks and notes on a few days
  const H = [{ key: 'workout', emoji: '💪', label: 'Workout' }, { key: 'meditation', emoji: '🧘', label: 'Meditation' }, { key: 'reading', emoji: '📖', label: 'Reading', color: '#60a5fa' }, { key: 'healthyFood', emoji: '🥗', label: 'Healthy food' },
    { key: 'ch1', emoji: '💧', label: 'Water', custom: true, added: D(-60), goal: { n: 8, cmp: 'atleast', unit: 'glasses' }, sched: { days: [1, 3, 5] }, cue: 'after coffee' },
    { key: 'ch2', emoji: '☕', label: 'Coffee', custom: true, added: D(-60), goal: { n: 2, cmp: 'atmost', unit: 'cups' }, sched: { week: 3 } },
    { key: 'ch3', emoji: '🙈', label: 'Hidden one', custom: true, hidden: true }];
  J('habitcfg', H);
  const e = DB.entries();
  for (let i = 0; i < 6; i++) { const d = D(-i), x = e[d] = e[d] || {};
    Object.assign(x, { wentWell: 'A walk in the park', improve: 'Sleep earlier', journal: 'Made-up day ' + i + ' #work with Maya', gratitude: 'Family', keyInsight: 'Small steps', topics: { 'AI/ML': true, Math: true }, hairRoutine: { 'Morning tablet': true },
      habits: Object.assign({}, x.habits, { ch1: 5, ch2: 1 }), habitsAt: { workout: ms(i) }, hnotes: { workout: 'legs, 45 min', ch1: 'with lemon' }, hnotesAt: { workout: ms(i) },
      tasks: 'Get milk, Call a friend ✓done', workoutsDone: 2, workoutDetail: 'Push-ups (3 × 15); Squats', timeSummary: '💼 Work 3h 10m', intent: 'Finish the draft', intentDone: 'partly', intentNote: 'half done',
      focus: 7, productivity: 6, clarity: 7, motivation: 8, cf1: 3, ds1: 4, updatedAt: iso(i), fieldAt: { mood: ms(i) } }); }
  DB.saveEntries(e);
  J('tasks', K.map(k => ({ id: 't17000000000' + k, text: 'Get milk ' + k, done: k === 1, created: D(-k), color: ['', 'red', 'green'][k], doneDate: k === 1 ? D(0) : null, due: D(k), pid: k === 2 ? 'pj0' : undefined })));
  J('notes', K.map(k => ({ id: 'n' + k, text: 'A note about ' + k + ' #idea', color: k === 2 ? 'blue' : '', created: D(-k), pinned: k === 0 })));
  J('plans', K.map(k => ({ id: 'pl' + k, name: 'Plan ' + k, color: k ? 'green' : '', created: D(-k), items: [0, 1, 2].map(j => ({ id: 'pi' + k + j, text: 'Step ' + j, done: j === 0, color: '', created: D(-k), due: D(j) })) })));
  J('projects', K.map(k => ({ id: 'pj' + k, name: 'Project ' + k, outcome: 'Ship it', status: ['planning', 'active', 'paused'][k], prio: 1 + k, color: '#5570dd', created: D(-30), due: D(20 + k), act: 'work',
    steps: [{ id: 'is' + k, text: 'Outline', due: '', done: true, doneAt: ms(2) }, { id: 'is2' + k, text: 'Draft', due: D(3), done: false }], miles: [{ id: 'im' + k, text: 'Draft 1', due: D(10), done: false }],
    notes: [{ id: 'in' + k, at: ms(1), text: 'Met the team' }], links: [{ id: 'il' + k, label: 'Doc', url: 'https://example.com/' + k }] })));
  J('pjnames', { pjold: 'An old project' }); J('actnames', { actold: { name: 'Old activity', emoji: '🎻', color: '#abc' } });
  const blocks = (k, p) => [['h', 'Heading'], ['p', 'Text with [[Beach day 0]]'], ['c', 'Check'], ['b', 'Bullet'], ['i', ''], ['v', ''], ['a', '']].map(([t, s], j) => Object.assign({ id: p + k + j, t, text: s ? s + ' ' + k : '' }, t === 'c' ? { done: j % 2 === 0 } : {}, 'iva'.includes(t) ? { mid: 'nomedia' + k + j } : {}));
  const docs = K.map(k => ({ id: 'doc' + k, title: 'Article ' + k, created: D(-k), updated: iso(k), blocks: blocks(k, 'bd'), tags: ['work'], pinned: k === 0 }));
  K.forEach(k => docs.push({ id: 'mem' + k, kind: 'memory', title: 'Beach day ' + k, date: D(-10 - k * 40), place: 'Goa', people: ['Asha', 'Ravi'], tags: ['beach'], blocks: blocks(k, 'bm'), created: D(-k), updated: iso(k), mood: 8 }));
  J('docs', docs);
  J('events', K.map(k => ({ id: 'ev' + k, date: D(k), time: '18:3' + k, label: 'Dinner ' + k, alarm: k === 1, note: 'at home', color: 'blue' })));
  J('reminders', K.map(k => ({ id: 'r' + k, time: '2' + k + ':00', label: 'Log my day', enabled: k !== 2, mode: k % 2 ? 'notify' : 'alarm', days: [1, 2, 3, 4, 5] })));
  J('timebox', K.map(k => ({ id: 'tb' + k, date: D(0), start: '0' + (k + 7) + ':00', end: '0' + (k + 8) + ':00', label: 'Write', act: k === 1 ? 'work' : '', alarm: k === 0 })));
  J('timeacts', K.map(k => ({ id: 'ta' + k, emoji: '🎸', name: 'Guitar ' + k, color: '#f472b6', hidden: k === 2 })));
  J('actcfg', actCfg().concat({ id: 'violin', emoji: '🎻', name: 'Violin', color: '#abcdef', custom: true }));
  const tl = DB.timelog(); for (let i = 0; i < 8; i++) { const s = ms(i % 4) - 3 * 36e5 - i * 6e5; tl.push({ id: 'ts' + i, act: ['work', 'ta0', 'violin', 'pj:pj1'][i % 4], start: s, end: s + 36e5, upd: s, pid: i % 4 === 3 ? 'pj1' : undefined, t: 'Chapter 2', note: 'flow', rpe: 6 }); }
  J('timelog', tl);
  J('corecfg', DEFAULT_CORE_FIELDS.map(f => Object.assign({}, f)).concat({ key: 'cf1', label: 'Pages read', type: 'num', custom: true, unit: 'pages' }));
  J('deepcfg', JSON.parse(JSON.stringify(DEFAULT_DEEP_SECTIONS)).concat({ id: 'ds', title: '🎨 Art', scales: [{ key: 'ds1', label: 'Creativity' }], nums: [{ key: 'ds2', label: 'Sketches' }], checks: [{ key: 'ds3', label: 'Painted' }], custom: true }));
  J('exercises', DEFAULT_EXERCISES.map(x => Object.assign({}, x)).concat({ id: 'ex_custom1', name: 'Neck rolls', target: '2 × 10', group: 'neck' }));
  J('daycfg', WORKOUT_DAYS.map(d => Object.assign({}, d)));
  J('gymgroups', [{ id: 'neck', name: 'Neck', emoji: '🦒', color: '#ffffff' }]); J('gymcfg', { ex: { ex_pushup: { sets: 3 } }, custom: { neck: [{ id: 'cx1', name: 'Neck rolls', sets: '2 × 10' }] } });
  const W0 = WORKOUT_DAYS[0].id, X = DB.exercises().slice(0, 3).map(x => W0 + '/' + x.id), g = {};
  for (let i = 0; i < 4; i++) g[D(-i)] = { done: { [X[0]]: true, [X[1]]: i % 2 === 0 }, log: { [X[0]]: '3 × 15', [X[1]]: '4 × 12 @ 40kg' } };
  J('gym', g);
  J('meallib', K.map(k => ({ id: 'mb' + k, name: 'Dal rice ' + k, emoji: '🍛', diet: ['veg', 'nonveg', 'egg'][k], tags: k === 1 ? ['light', 'protein'] : [], ing: 'toor dal, rice, ghee', fav: k === 0, kcal: 450 })));
  J('meals', K.map(k => ({ id: 'ml' + k, day: D(k % 3), slot: 'bld'[k], name: 'Dal rice ' + k, emoji: '🍛', diet: 'veg', tags: [], lib: 'mb' + k, eaten: k === 1, kcal: 450 })));
  J('mealshop', [...K.map(k => ({ id: 'ms' + k, name: 'Soap ' + k, done: k === 1, manual: true })), { id: 'g:onion', name: 'onion', done: false, src: ['ml0'] }]);
  J('mealcfg', { kcal: 2000 });
  J('finaccts', [{ id: 'a0', name: 'Bank', kind: 'bank', opening: 500000, created: D(-60), since: D(-60) }, { id: 'a1', name: 'Card', kind: 'card', opening: -120000, created: D(-60), since: D(-60) }, { id: 'a2', name: 'Fund', kind: 'invest', opening: 0, created: D(-60) }]);
  const ft = []; for (let i = 0; i < 8; i++) ft.push({ id: 'f' + i, d: D(-i * 2), a: 1000 + i * 1550, dir: i % 7 === 0 ? 'xfer' : i % 3 ? 'out' : 'in', ac: i % 2 ? 'a0' : 'a1', to: i % 7 === 0 ? 'a2' : undefined, c: i % 7 === 0 ? '' : i % 3 ? ['food', 'grocery', 'transport', 'pets'][i % 4] : 'salary', n: 'Dinner' });
  J('fintx', ft); J('finmarks', [{ id: 'm0', ac: 'a2', d: D(-30), v: 2500000 }]);
  J('finbudget', { food: 800000, pets: 50000 }); J('finset', { cur: '₹', dp: 2 }); J('fincats', [{ id: 'pets', name: 'Pets', ico: '🐶', dir: 'out' }]);
  J('goals', [['logged', 'w', 5], ['habits', 'm', 20], ['deep', 'w', 15], ['workout', 'y', 100], ['journal', 'w', 3], ['steps', 'm', 2e5]].map(([k, p, n], i) => ({ id: 'g' + i, k, p, n, at: iso(i) })));
  J('chapters', [{ id: 'ch0', name: 'Bangalore job', start: D(-400), end: D(-100) }, { id: 'chb', name: 'New city', start: D(-99), end: '' }]);
  J('letters', [{ id: 'L0', created: D(-400), at: ms(400), openOn: D(-30), text: 'Dear me, made up.', sealed: true, sealedAt: ms(400), openedAt: ms(20) }, { id: 'L1', created: D(-10), at: ms(10), openOn: D(300), text: 'Sealed for later', sealed: true, sealedAt: ms(10), openedAt: null },
    { id: 'L2', created: D(0), at: now, openOn: D(365), text: 'A draft', sealed: false, openedAt: null }, { id: 'L3', created: D(-50), at: ms(50), openOn: D(-1), text: 'Due now', sealed: true, sealedAt: ms(50), openedAt: null }]);
  J('thoughts', [{ id: 'f:not good enough', key: 'not good enough', say: "I'm not good enough", fit: 1 }, { id: 'f:too late', key: 'too late', say: 'It is too late', fit: -1 }, { id: 'h:1', key: 'not good enough', d: D(-1), t: 'Wrote 3 wins' }]);
  J('compass', [{ id: 'w:a', d: D(-40), area: 'rest', bother: 'I fall asleep', ideal: 'I play the guitar', why: 'Music', goal: 'Three songs', by: D(-1), block: 'The phone', plan: 'Put it away', step: 'New strings', link: { k: 'word', v: 'guitar' }, task: 't0' }, { id: 'w:b', d: D(-9), goal: 'Swim', st: 'done', end: D(-2) },
    { id: 'r:a', d: D(-40), v: { body: 3, people: 2, work: 4 } }, { id: 'r:b', d: D(-1), v: { body: 4, people: 2, rest: 5 } }, { id: 'q:wrong', d: D(-3), s: 'Mornings' }]);
  J('mirror', [{ id: 'b1', d: D(-3), a: ['I like mornings', 'Tea', 'My sister'] }, { id: 't1', d: D(-2), s: 'I always fail', sd: D(-2), k: 'own', a: 80, z: 40, w: ['', 'it felt bad', 'no', 'maybe', 'I tried'] }, { id: 'p1', d: D(-1), r: [[1, 30, 10, 0.5]] }, { id: 'n1', s: 'a sentence', d: D(-1) }]);
  const br = {}; for (let i = 0; i < 4; i++) br[D(-i)] = { math: 10 + i, recall: 4 + i % 4, clash: 20 + i, n: 3 }; J('brain', br);
  J('pomohist', Object.assign(safeParse(L.getItem('dp.pomohist'), {}), { [D(0)]: 4 })); J('pomomin', { base: 25, days: { [D(0)]: { n: 4, m: 100 } } });
  J('pomo', { work: 25, brk: 5 }); J('waves', { carrier: 200, vol: 0.25, minutes: 0 }); J('awards', { 'streak:7': D(-14), 'days:30': D(-1) }); J('milestones', { 'streak7': 1 });
  J('freshSeen', { [D(0)]: 1 }); J('gapskip', { [D(-5)]: 1 }); J('cardratio', 'story');
  J('intentcfg', { on: true, asked: 1 }); J('voice', { [D(0)]: { rNew: [60, 20, 5, 'en'] } }); J('focusspace', { scene: 'rain', vol: 0.5, view: 'space' });
  J('autocfg', { on: true }); J('autono', [{ d: D(-1), s: 540 }]); J('alarmSound', 'chime'); J('alarmHealth', { ok: 1 });
  J('logsec', null); L.removeItem('dp.logsec');
  try { if (window.Auto && Auto.take) { const d0 = dayStartMs(D(-1)); Auto.take(D(-1), { idle: [d0 - 36e5, d0 + 7 * 36e5], band: 430 }); } } catch (err) {}
  J('appcat', { 'com.example.video': 'fun' });
  J('navcfg', navCfg(null));
  const s = DB.settings(); s.name = 'Made-up name'; s.reminderTime = '21:00'; DB.saveSettings(s);
  return 'extra seeded';
})();
