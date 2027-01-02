/* Daylog — unit tests for the pure logic.
   Run: load index.html in a browser, then in the console:  fetch('tests/unit.js').then(r=>r.text()).then(eval)
   (or the headless harness injects it). Tests the REAL app functions, not copies.
   Returns a {pass, fail, results[]} summary and logs it. */
(function () {
  const R = [];
  let pass = 0, fail = 0;
  const approx = (a, b, e = 0.001) => Math.abs(a - b) <= e;
  function ok(name, cond, got) {
    if (cond) { pass++; R.push('PASS ' + name); }
    else { fail++; R.push('FAIL ' + name + (got !== undefined ? ' → got ' + JSON.stringify(got) : '')); }
  }
  const snapshot = localStorage.getItem('dp.tasks');   // we mutate tasks; restore after

  // ---- time/duration math ----
  ok('hoursToHM 7.5 → 07:30', hoursToHM(7.5) === '07:30', hoursToHM(7.5));
  ok('hoursToHM 0 → 00:00', hoursToHM(0) === '00:00', hoursToHM(0));
  ok('hoursToHM empty → ""', hoursToHM('') === '', hoursToHM(''));
  ok('hmToHours 07:30 → 7.5', hmToHours('07:30') === 7.5, hmToHours('07:30'));
  ok('hmToHours bad → ""', hmToHours('nope') === '', hmToHours('nope'));
  ok('hours round-trip', hmToHours(hoursToHM(6.25)) === 6.25, hmToHours(hoursToHM(6.25)));

  // ---- sleep bed→wake (cross-midnight) ----
  ok('bedwake 23:00→06:30 = 7.5', bedwakeHours('23:00', '06:30') === 7.5, bedwakeHours('23:00', '06:30'));
  ok('bedwake 01:00→09:00 = 8', bedwakeHours('01:00', '09:00') === 8, bedwakeHours('01:00', '09:00'));
  ok('bedwake 22:15→06:45 = 8.5', bedwakeHours('22:15', '06:45') === 8.5, bedwakeHours('22:15', '06:45'));
  ok('bedwake missing → ""', bedwakeHours('', '06:00') === '', bedwakeHours('', '06:00'));

  // ---- emoji split ----
  ok('emojiSplit "🍳 Cooking"', (() => { const e = emojiSplit('🍳 Cooking'); return e.emoji === '🍳' && e.name === 'Cooking'; })());
  ok('emojiSplit plain → ⭐', (() => { const e = emojiSplit('Reading'); return e.emoji === '⭐' && e.name === 'Reading'; })());

  // ---- fmtDur ----
  ok('fmtDur 90min', fmtDur(90 * 60000) === '1h 30m', fmtDur(90 * 60000));
  ok('fmtDur 0', typeof fmtDur(0) === 'string');

  // ---- date helpers ----
  ok('addDays +1/-1 inverse', addDays(addDays('2026-01-15', 1), -1) === '2026-01-15', addDays(addDays('2026-01-15', 1), -1));
  ok('addDays crosses month', addDays('2026-01-31', 1) === '2026-02-01', addDays('2026-01-31', 1));
  ok('todayStr format', /^\d{4}-\d{2}-\d{2}$/.test(todayStr()), todayStr());

  // ---- taskCounts (seed tasks) ----
  const T = todayStr(), Y = addDays(T, -1);
  DB.saveTasks([
    { id: 'a', text: 'x', done: false, created: T },              // planned today
    { id: 'b', text: 'y', done: true, doneDate: T, created: T },  // done today
    { id: 'c', text: 'z', done: true, doneDate: Y, created: Y },  // done yesterday
  ]);
  const tcT = taskCounts(T);
  ok('taskCounts today planned=2', tcT.planned === 2, tcT);
  ok('taskCounts today done=1', tcT.done === 1, tcT);
  const tcY = taskCounts(Y);
  ok('taskCounts yesterday done=1', tcY.done === 1, tcY);

  // ---- polymath 0..100 ----
  const pm = polymath({ mood: 8, energy: 7, sleepHours: 7.5, deepWorkHours: 4, habits: { workout: true } });
  ok('polymath returns 0..100', pm && pm.total >= 0 && pm.total <= 100, pm && pm.total);
  ok('polymath null on empty', polymath(null) === null);

  // ---- barChart ----
  ok('barChart empty → placeholder', /No data|empty/i.test(barChart([{ x: 'a', y: null }], '#000')));
  ok('barChart draws svg', /<svg/.test(barChart([{ x: 'a', y: 5 }], '#000', { max: 10 })));
  ok('barChart says its numbers to a screen reader', /role="img" aria-label="Bar chart from [^"]+ to [^"]+: lowest 3, highest 8.5, last 4"/.test(barChart([{ x: '2026-01-01', y: 3 }, { x: '2026-01-02', y: 8.5 }, { x: '2026-01-03', y: 4 }], '#000')), barChart([{ x: '2026-01-01', y: 3 }, { x: '2026-01-02', y: 8.5 }, { x: '2026-01-03', y: 4 }], '#000').slice(0, 160));

  // ---- coreCfg backfill flags ----
  const cc = coreCfg();
  ok('coreCfg sleep has bedwake', !!(cc.find(f => f.key === 'sleepHours') || {}).bedwake);
  ok('coreCfg deepwork has dur', !!(cc.find(f => f.key === 'deepWorkHours') || {}).dur);

  // ---- safeParse (corruption-proof storage) ----
  ok('safeParse valid', safeParse('{"a":1}', {}).a === 1);
  ok('safeParse corrupt → fallback', safeParse('{corrupt', 'FB') === 'FB');
  ok('safeParse null → fallback', safeParse(null, 42) === 42);
  ok('safeParse "null" → fallback', safeParse('null', 7) === 7);

  // ---- pearson correlation ----
  ok('pearson perfect +1', approx(pearson([[1, 2], [2, 4], [3, 6], [4, 8]]), 1));
  ok('pearson perfect -1', approx(pearson([[1, 8], [2, 6], [3, 4], [4, 2]]), -1));
  ok('pearson no variance → null', pearson([[1, 5], [2, 5], [3, 5]]) === null);
  ok('pearson tiny n → null', pearson([[1, 1], [2, 2]]) === null);

  // ---- snippet (search highlighting) ----
  ok('snippet highlights match', snippet('hello quarterly world', 'quarterly').includes('<b>quarterly</b>'));
  ok('snippet escapes html', !snippet('<img src=x> quarterly', 'quarterly').includes('<img'));
  ok('snippet truncates long text', snippet('x'.repeat(200) + ' quarterly ' + 'y'.repeat(200), 'quarterly').startsWith('…'));

  // ---- bestHabitStreak (seeded entries) ----
  const entSnap = localStorage.getItem('dp.entries');
  const E = {};
  ['2026-01-01', '2026-01-02', '2026-01-03', '2026-01-05', '2026-01-06'].forEach(d => { E[d] = { habits: { workout: true } }; });
  localStorage.setItem('dp.entries', JSON.stringify(E));
  ok('bestHabitStreak finds 3-run', bestHabitStreak('workout') === 3, bestHabitStreak('workout'));
  ok('bestHabitStreak unknown habit 0', bestHabitStreak('nope') === 0);

  // ---- trackedSleepHours (full night ending on date, no midnight clip) ----
  const tlSnap = localStorage.getItem('dp.timelog');
  const d0 = new Date('2026-01-10T00:00:00').getTime();
  localStorage.setItem('dp.timelog', JSON.stringify([
    { id: 'a', act: 'sleep', start: d0 - 3600000, end: d0 + 6 * 3600000, upd: 1 },      // 23:00→06:00 = 7h, ends Jan 10
    { id: 'b', act: 'sleep', start: d0 + 14 * 3600000, end: d0 + 15 * 3600000, upd: 1 } // 1h nap same day
  ]));
  ok('trackedSleepHours full night + nap', trackedSleepHours('2026-01-10') === 8, trackedSleepHours('2026-01-10'));
  ok('trackedSleepHours other day null', trackedSleepHours('2026-01-11') === null);
  ok('trackedHours ended-only (running excluded)', (() => {
    localStorage.setItem('dp.timelog', JSON.stringify([{ id: 'r', act: 'work', start: Date.now() - 3600000, end: null, upd: 1 }]));
    return trackedHours(todayStr(), 'work') === null;
  })());
  if (tlSnap != null) localStorage.setItem('dp.timelog', tlSnap); else localStorage.removeItem('dp.timelog');
  if (entSnap != null) localStorage.setItem('dp.entries', entSnap); else localStorage.removeItem('dp.entries');

  // ---- pattern-mining helpers ----
  ok('dpMedian odd', dpMedian([3, 1, 2]) === 2);
  ok('dpMedian even', dpMedian([1, 2, 3, 4]) === 2.5);
  ok('dpMedian empty → null', dpMedian([]) === null);
  ok('dpStd known', approx(dpStd([2, 4, 4, 4, 5, 5, 7, 9]), 2.138, 0.01), dpStd([2, 4, 4, 4, 5, 5, 7, 9]));
  ok('dpSlope up', approx(dpSlope([1, 2, 3, 4, 5]), 1));
  ok('dpSlope flat', approx(dpSlope([4, 4, 4, 4, 4]), 0));
  ok('dpSlope tiny n → null', dpSlope([1, 2]) === null);

  // ---- computePatterns on crafted data ----
  const pSnapE = localStorage.getItem('dp.entries'), pSnapT = localStorage.getItem('dp.timelog'), pSnapH = localStorage.getItem('dp.health');
  const PE = {};
  for (let i = 1; i <= 12; i++) {
    const d = addDays(todayStr(), -i);
    const good = i % 2 === 0;   // alternate good sleep+workout days vs short-sleep no-workout
    PE[d] = { mood: good ? 8 : 5, energy: good ? 8 : 5, sleepHours: good ? 7.5 : 5.5, habits: { workout: good } };
  }
  localStorage.setItem('dp.entries', JSON.stringify(PE));
  localStorage.removeItem('dp.timelog'); localStorage.removeItem('dp.health');
  const pats = computePatterns();
  ok('patterns found', pats.length >= 2, pats.length);
  ok('sleep sweet spot detected', pats.some(p => /sleep sweet spot/i.test(p.head)), pats.map(p => p.head).join('|'));
  ok('habit lift detected', pats.some(p => /mood runs [\d.]+ higher on/i.test(p.head)));
  ok('patterns escape labels', !pats.some(p => /<img|onerror/i.test(p.head)));
  // Screen-time → mood: needs 14 paired days and shows the count (6 days was noise)
  const scrRun = (days) => {
    const E = {}, H = {};
    for (let i = 1; i <= days; i++) { const d = addDays(todayStr(), -i), heavy = i % 2 === 0;
      E[d] = { mood: heavy ? 4 : 8, energy: 6 }; H[d] = { screenMin: heavy ? 420 : 90 }; }
    localStorage.setItem('dp.entries', JSON.stringify(E)); localStorage.setItem('dp.health', JSON.stringify(H));
    return computePatterns().find(p => /mood runs .* lower on heavy screen days/.test(p.head));
  };
  ok('screen insight hidden on 6 days', !scrRun(6));
  ok('screen insight hidden on 12 days', !scrRun(12));
  const scr20 = scrRun(20);
  ok('screen insight shown on 20 days', !!scr20);
  ok('screen insight shows its day count + confidence', scr20 && /\(20 days · (medium|high) confidence\)/.test(scr20.sub), scr20 && scr20.sub);
  if (pSnapE != null) localStorage.setItem('dp.entries', pSnapE); else localStorage.removeItem('dp.entries');
  if (pSnapT != null) localStorage.setItem('dp.timelog', pSnapT); else localStorage.removeItem('dp.timelog');
  if (pSnapH != null) localStorage.setItem('dp.health', pSnapH); else localStorage.removeItem('dp.health');

  // ---- fmtMin ----
  ok('fmtMin 445 → 7h25m', fmtMin(445) === '7h25m', fmtMin(445));
  ok('fmtMin null → null', fmtMin(null) === null);
  ok('fmtMin under an hour drops the 0h', fmtMin(29) === '29m', fmtMin(29));

  // ---- You vs you (temporal comparison) ----
  const vSnapE = localStorage.getItem('dp.entries'), vSnapT = localStorage.getItem('dp.timelog'),
        vSnapH = localStorage.getItem('dp.health'), vSnapMode = vsMode;
  const VE = {};
  for (let i = 1; i <= 14; i++) VE[addDays(todayStr(), -i)] = { mood: i <= 7 ? 8 : 6, habits: {} };
  VE[todayStr()] = { mood: 1, habits: {} };            // a partial today that must be ignored
  localStorage.setItem('dp.entries', JSON.stringify(VE));
  localStorage.removeItem('dp.timelog'); localStorage.removeItem('dp.health');
  vsMode = 'w';
  const vw = vsPastHTML();
  ok('vs card renders', /vs-card/.test(vw));
  // 8.0, not ~7.1: today's mood of 1 must not be averaged into the recent window
  ok('vs excludes a partial today', /pm-score">8\.0/.test(vw), (vw.match(/pm-score">[^<]*/) || [])[0]);
  ok('vs shows the older window value', /vs 6\.0/.test(vw));
  ok('vs names the excluded day', /sits out of both sides/.test(vw));
  // window arithmetic: 7 days ending yesterday, and the pair before it
  const vA = vsWindow(7, 1), vB = vsWindow(7, 8);
  ok('vs window ends yesterday', vA.days[6] === addDays(todayStr(), -1), vA.days[6]);
  ok('vs windows do not overlap', vA.days[0] > vB.days[6]);
  ok('vs windows are the same length', vA.days.length === 7 && vB.days.length === 7);
  // year mode compares the same weekdays: 364 days back, not 365
  ok('vs year steps back 364 days', (VS_PERIODS.find(x => x.k === 'y') || {}).back === 364);
  ok('vs year keeps the weekday aligned',
     new Date(vsWindow(28, 1).days[0] + 'T00:00:00').getDay() ===
     new Date(vsWindow(28, 365).days[0] + 'T00:00:00').getDay());
  // direction: screen time is one of the metrics that is better DOWN
  ok('vs screen time is a down-is-better metric',
     (VS_METRICS.find(m => m.k === 'screen') || {}).dir === -1);
  // Mood is deliberately dir 0 — see the comment on VS_METRICS. A metric that IS scored:
  ok('vs sleep is an up-is-better metric', (VS_METRICS.find(m => m.k === 'sleep') || {}).dir === 1);
  ok('vs time tracked takes no side', (VS_METRICS.find(m => m.k === 'tracked') || {}).dir === 0);
  // a thin log must say so rather than render an empty frame
  localStorage.setItem('dp.entries', JSON.stringify({ [todayStr()]: { mood: 7 } }));
  const vThin = vsPastHTML();
  ok('vs degrades honestly on a thin log', /more day/.test(vThin) && !/wow-row/.test(vThin));
  // Coverage is spelled out ("4 vs 7 days logged", never "4d vs 7d"), and only when a metric
  // was logged on fewer days than the window's logged days — otherwise it repeats the hero line.
  const VC = {};
  // mood (the hero) every day; energy skipped on 3 of the last 7, so only its row needs the note
  for (let i = 1; i <= 14; i++) VC[addDays(todayStr(), -i)] = Object.assign({ mood: 7, habits: {} }, (i > 4 && i <= 7) ? {} : { energy: 6 });
  localStorage.setItem('dp.entries', JSON.stringify(VC));
  const vCov = vsPastHTML();
  ok('vs spells coverage out in days logged', /4 vs 7 days logged/.test(vCov), (vCov.match(/vs-cov">[^<]*/) || [])[0]);
  ok('vs never writes "4d vs 7d"', !/\d+d vs \d+d/.test(vCov));
  ok('vs stays quiet when a metric was logged every logged day',
     (vCov.match(/days logged<\/span>/g) || []).length === 1, (vCov.match(/days logged<\/span>/g) || []).length);
  vsMode = vSnapMode;
  if (vSnapE != null) localStorage.setItem('dp.entries', vSnapE); else localStorage.removeItem('dp.entries');
  if (vSnapT != null) localStorage.setItem('dp.timelog', vSnapT); else localStorage.removeItem('dp.timelog');
  if (vSnapH != null) localStorage.setItem('dp.health', vSnapH); else localStorage.removeItem('dp.health');

  // ---- Stats overview: hero + sparkline tiles ----
  ok('sparkline exists', typeof sparkline === 'function');
  ok('statTile exists', typeof statTile === 'function');
  // too few points is not a fake line
  ok('sparkline needs 2+ points', !/path/.test(sparkline([5])) && !/path/.test(sparkline([])));
  ok('sparkline draws a line and a fill', /spark-line/.test(sparkline([1,5,3,7])) && /spark-fill/.test(sparkline([1,5,3,7])));
  // nulls are bridged, not treated as zero — a gap must not fake a crash
  const spN = sparkline([6,null,6,null,6]);
  ok('sparkline bridges nulls', /spark-line/.test(spN));
  ok('a flat series does not divide by zero', /spark-line/.test(sparkline([5,5,5,5])));
  // the arrow follows the NUMBER; only the colour follows whether up is good
  const upGood = statTile({cls:'mood',label:'Mood',value:'7.0',spark:[6,7],delta:0.8,upGood:true});
  const upBad  = statTile({cls:'mood',label:'Screen',value:'7.0',spark:[6,7],delta:0.8,upGood:false});
  ok('a rise always shows an up arrow', /▲/.test(upGood) && /▲/.test(upBad));
  ok('a good rise is coloured up', /st-delta up/.test(upGood));
  ok('a bad rise is coloured down', /st-delta down/.test(upBad));
  ok('a change inside eps reads level',
     /st-delta flat/.test(statTile({cls:'mood',label:'M',value:'7.0',spark:[7,7],delta:0.01,eps:0.15})));
  ok('a missing value renders a dash, not a zero',
     statTile({ cls: 'mood', label: 'M', value: '–', spark: [] }).indexOf('>–<') !== -1);
  ok('a missing value shows no delta at all',
     !/st-delta/.test(statTile({ cls: 'mood', label: 'M', value: '–', spark: [], delta: 2 })));

  // ---- Stats in plain words (real-user audit: "what is r=?", "what is Polymath?") ----
  const cwS = corrWords(0.72, 40, 'sleepHours', 'mood');
  ok('a big r on plenty of days is "a strong link"', cwS.level === 'a strong link', cwS.level);
  ok('…and says which way in an everyday sentence',
     cwS.say === 'On days you sleep more, your mood tends to be higher (40 days compared).', cwS.say);
  ok('a medium r is "a clear link"', corrWords(0.4, 40, 'sleepHours', 'mood').level === 'a clear link');
  const cwL = corrWords(0.2, 40, 'sleepHours', 'energy');
  ok('a small r is "a slight link" and says "a little"', cwL.level === 'a slight link' && /tends to be a little higher/.test(cwL.say), cwL);
  const cwN = corrWords(-0.5, 40, 'screenMin', 'mood');
  ok('a negative r reads as the opposite direction', /more time on your phone, your mood tends to be lower/.test(cwN.say), cwN.say);
  ok('a reversed pair keeps its own wording', /you have more energy, you tend to do less deep work/.test(corrWords(-0.4, 30, 'energy', 'deepWorkHours').say));
  ok('a near-zero r is "no clear link", with no sentence to over-read', (() => { const w = corrWords(-0.05, 40, 'sleepHours', 'mood'); return w.level === 'no clear link' && w.noise && !w.say; })());
  // r=0.4 on 5 days is what chance alone throws up — it must not be sold as a finding
  ok('a few days is "no clear link yet", not "a clear link"', corrWords(0.4, 5, 'sleepHours', 'mood').level === 'no clear link yet');
  const crH = corrRowsHTML([['A', 0.05, 30, 'sleepHours', 'mood'], ['B', -0.7, 30, 'sleepHours', 'mood'], ['C', 0.35, 30, 'sleepHours', 'mood']]).join('');
  ok('correlation rows never print r=', !/r=/.test(crH), crH.slice(0, 120));
  ok('findings come first, strongest first, no-link last', crH.indexOf('>B<') < crH.indexOf('>C<') && crH.indexOf('>C<') < crH.indexOf('>A<'));
  ok('a no-link row draws no bar', /corr-row quiet"><span class="name">A</.test(crH) && (crH.match(/corr-bar/g) || []).length === 2);
  // the explainer has to describe what polymath() really returns
  const pmKeys = Object.keys(polymath({ mood: 7, sleepHours: 8 }) || {});
  ok('polymath still has the five parts the explainer names',
     ['body', 'mind', 'work', 'learning', 'discipline'].every(k => pmKeys.indexOf(k) !== -1), pmKeys);
  {
    const sE = localStorage.getItem('dp.entries'), sR = dashRange, sT = dashTab, sM = dashMore;
    const SE = {};
    for (let i = 0; i < 20; i++) { const sl = 5 + (i % 4); SE[addDays(todayStr(), -i)] = { sleepHours: sl, mood: sl, energy: 6 + (i % 2), deepWorkHours: 2 + (i % 3), habits: {} }; }
    localStorage.setItem('dp.entries', JSON.stringify(SE));
    const dashOf = (tab, range) => { dashTab = tab; if (range) dashRange = range; renderDash(); return document.getElementById('s-dash').innerHTML; };
    const ov = dashOf('overview', 7);
    ok('Stats overview prints no r= anywhere', !/r=-?\d/.test(ov));
    ok('Connected insights speaks in plain words', /On days you sleep more, your mood tends to be higher/.test(ov));
    ok('Polymath has a "What is this?" explainer', /class="pm-what"/.test(ov) && /What is this\?/.test(ov)
       && ['Body', 'Mind', 'Work', 'Learning', 'Discipline'].every(p => ov.indexOf(' ' + p + '</b>') !== -1));
    ok('the Range picker says which cards it drives', /Applies to cards marked “last 7 days”/.test(ov));
    ok('the hero states its own period', /Averages for the last 14 days/.test(ov));
    ok('cards that ignore the picker name their own period',
       /Connected insights <span class="hint">all time/.test(ov) && /Your patterns<\/span> <span class="hint">from all your history/.test(ov));
    ok('the Range picker sits above the cards it drives, under the ones it does not',
       ov.indexOf('id="dash-range"') > ov.indexOf('pm-card') && ov.indexOf('id="dash-range"') < ov.indexOf('Mood <span class="hint">last 7 days'));
    ok('the overview renders one Range picker', (ov.match(/id="dash-range"/g) || []).length === 1);
    ok('Time and Health keep the picker at the top', ['time', 'health'].every(t => (dashOf(t).match(/id="dash-range"/g) || []).length === 1));
    ok('Checklist has no picker (nothing there follows it)', !/id="dash-range"/.test(dashOf('check')));
    dashMore = false;
    const ovT = dashOf('overview', 1);
    ok('a one-day range reads "today", not "last 1 days"', /Mood <span class="hint">today</.test(ovT) && !/last 1 days/.test(ovT));
    ok('"More stats" folds the reference cards, closed by default', /<details class="dash-more" id="dash-more">/.test(ovT) && /id="dash-more-body"><\/div>/.test(ovT) && !/id="graph-wrap"/.test(ovT) && /journal graph/.test(ovT));
    { const ho = ovT.indexOf('ov-hero-card'), yp = ovT.indexOf('yp-card'), pa = ovT.indexOf('patterns-card'); ok('Year in pixels stands between the streak and the patterns, not in the fold', ho >= 0 && yp > ho && pa > yp && !/yp-card/.test(_dashMoreBody()), [ho, yp, pa]); }
    ok('"More stats" builds its cards only when opened', typeof _dashMoreBody === 'function' && /id="graph-wrap"/.test(_dashMoreBody()));
    dashMore = true;
    ok('…and stays open across a re-render once opened', /id="dash-more" open/.test(dashOf('overview', 7)));
    if (sE != null) localStorage.setItem('dp.entries', sE); else localStorage.removeItem('dp.entries');
    dashRange = sR; dashTab = sT; dashMore = sM;
  }

  // ---- Notifications: one icon, and a live timer ----
  ok('there is a single notification icon constant', NOTIF_ICON === 'ic_stat_daylog');
  ok('the timer prefers the native live counter', /timerPlugin\(\)/.test(refreshTimerNotif.toString()));
  ok('the timer falls back with the icon set', /smallIcon: NOTIF_ICON/.test(refreshTimerNotif.toString()));
  ok('notification-button actions are drained on resume', typeof drainTimerAction === 'function');
  ok('the timer plugin is absent on the open web', timerPlugin() === null);

  // ---- Awards is its own screen, not a fifth Stats tab ----
  ok('awards is a nav destination', !!navCfg().find(n => n.k === 'awards'));
  ok('awards has a renderer', typeof RENDER.awards === 'function');
  ok('awards has a screen container', !!document.getElementById('s-awards'));
  ok('stats is back to four tabs', !/data-dashtab="awards"/.test((() => {
    const prev = dashTab; dashTab = 'overview'; renderDash();
    const h = document.getElementById('s-dash').innerHTML; dashTab = prev; return h; })()));

  // ---- One mood input, not two ----
  ok('the mood grid spans 1-10', MM_COLS[0] === 1 && MM_COLS[MM_COLS.length - 1] === 9);
  ok('the mood grid has 5 levels per axis', MM_COLS.length === 5 && MM_ROWS.length === 5);
  ok('every grid cell maps to a real quadrant',
     MM_COLS.every(m => MM_ROWS.every(e => !!MM_QUAD[mmQuad(m, e)])));
  // the grid must survive the sliders it replaced being hidden
  const gmSnapC = localStorage.getItem('dp.corecfg'), gmSnapDate = logDate;
  const gmCfg = coreCfg();
  ['mood', 'energy'].forEach(k => { const r = gmCfg.find(f => f.key === k); if (r) r.hidden = true; });
  localStorage.setItem('dp.corecfg', JSON.stringify(gmCfg));
  logDate = todayStr();
  ok('the grid survives its sliders being hidden', /mm-grid/.test(moodMeterHTML()));
  logDate = gmSnapDate;
  if (gmSnapC != null) localStorage.setItem('dp.corecfg', gmSnapC); else localStorage.removeItem('dp.corecfg');

  // ---- Only one alarm test button ----
  ok('the reminder test scaffold is gone', !/rem-test15/.test(renderSettings.toString()));

  // ---- Copy that quotes a number must match the code ----
  // Caught on a real device: What's-new said "54 awards across 8 families" after a ninth
  // family was added. Copy that states a count has to be derived or asserted, never typed.
  const awCount = awardList().length, awFams = AWARD_FAMILIES.length;
  const wnText = (WHATS_NEW.items || []).join(' ');
  const wnClaim = wnText.match(/(\d+) awards across (\d+) families/);
  ok('what\'s-new quotes the real award count', !wnClaim || +wnClaim[1] === awCount,
     wnClaim ? wnClaim[1] + ' claimed vs ' + awCount + ' actual' : 'no claim');
  ok('what\'s-new quotes the real family count', !wnClaim || +wnClaim[2] === awFams,
     wnClaim ? wnClaim[2] + ' claimed vs ' + awFams + ' actual' : 'no claim');

  // ---- Perfect days: the definition the app actually promises ----
  const pdSnapE = localStorage.getItem('dp.entries'), pdSnapC = localStorage.getItem('dp.habitcfg');
  localStorage.setItem('dp.habitcfg', JSON.stringify([
    { key: 'pa', emoji: '1', label: 'A' }, { key: 'pb', emoji: '2', label: 'B' },
    { key: 'pc', emoji: '3', label: 'C' }, { key: 'pd', emoji: '4', label: 'D' }]));
  reloadCfg(); _goalMap = null;
  const pdRun = mk => { const e = {};
    for (let i = 9; i >= 0; i--) e[addDays(todayStr(), -i)] = { mood: 7, habits: mk() };
    localStorage.setItem('dp.entries', JSON.stringify(e)); _goalMap = null;
    return (awardList().find(x => x.grp === 'perfect') || {}).cur; };
  // a habit never once tapped must COUNT AGAINST a perfect day, or the award is free
  ok('never-tapped habits break a perfect day', pdRun(() => ({ pa: true })) === 0, pdRun(() => ({ pa: true })));
  // a skip is neutral here, exactly as it is for streaks and strength
  ok('a skipped habit still allows a perfect day',
     pdRun(() => ({ pa: true, pb: true, pc: true, pd: 0 })) === 10);
  ok('all done is a perfect day', pdRun(() => ({ pa: true, pb: true, pc: true, pd: true })) === 10);
  // but a day where nothing was actually done is not perfect
  ok('all skipped is not a perfect day', pdRun(() => ({ pa: 0, pb: 0, pc: 0, pd: 0 })) === 0);
  ok('a missed habit is not a perfect day',
     pdRun(() => ({ pa: true, pb: true, pc: true, pd: false })) === 0);
  if (pdSnapE != null) localStorage.setItem('dp.entries', pdSnapE); else localStorage.removeItem('dp.entries');
  if (pdSnapC != null) localStorage.setItem('dp.habitcfg', pdSnapC); else localStorage.removeItem('dp.habitcfg');
  reloadCfg(); _goalMap = null;

  // ---- Deleting your own data ----
  ok('a wipe function exists', typeof wipeEverything === 'function');
  // Deliberately NOT two-step any more: two taps was far too little friction for something
  // with no undo. Four stages, a typed word, and an unskippable countdown.
  ok('the wipe is staged', typeof _wipeStage === 'number' && typeof wipeStageHTML === 'function');
  ok('the wipe requires a typed word', WIPE_WORD === 'DELETE');
  wipeReset();
  ok('the wipe starts disarmed', _wipeStage === 0);
  ok('stage 0 only offers to begin', /wipe-go/.test(wipeStageHTML()) && !/wipe-confirm/.test(wipeStageHTML()));
  _wipeStage = 2; _wipeCountdown = 5;
  ok('the countdown blocks stage 2', /disabled/.test(wipeStageHTML()));
  _wipeCountdown = 0;
  ok('stage 2 opens once the countdown ends', !/disabled/.test(wipeStageHTML()));
  _wipeStage = 3; _wipeTyped = 'delet';
  ok('a wrong word blocks stage 3', /disabled/.test(wipeStageHTML()));
  _wipeTyped = 'delete';
  ok('the right word opens stage 3', !/disabled/.test(wipeStageHTML()));
  _wipeStage = 4;
  ok('only stage 4 shows the final confirm', /wipe-confirm/.test(wipeStageHTML()));
  wipeReset();
  ok('reset clears the typed word too', _wipeStage === 0 && _wipeTyped === '');
  const wKeep = 'notDaylog.key';
  localStorage.setItem(wKeep, 'keep me');
  const wSnap = {};
  Object.keys(localStorage).filter(k => k.indexOf('dp.') === 0).forEach(k => { wSnap[k] = localStorage.getItem(k); });
  const wErased = wipeEverything();
  ok('the wipe erases every dp.* key', Object.keys(localStorage).filter(k => k.indexOf('dp.') === 0).length === 0);
  ok('the wipe leaves foreign keys alone', localStorage.getItem(wKeep) === 'keep me');
  ok('the wipe reports how much it erased', wErased === Object.keys(wSnap).length, wErased);
  localStorage.removeItem(wKeep);
  Object.keys(wSnap).forEach(k => localStorage.setItem(k, wSnap[k]));
  reloadCfg(); _goalMap = null;

  // ---- Empty states must not read as scores of zero ----
  ok('two celebrations do not clobber each other', /setTimeout\(\(\) => showAward/.test(showAward.toString()));

  // ---- Honesty: the app must never report success on failure ----
  ok('saveFile reports its outcome', /return 'blocked'/.test(saveFile.toString()));
  ok('saveOk treats blocked and cancel as failures',
     saveOk('shared') && saveOk('download') && saveOk('viewer') && !saveOk('blocked') && !saveOk('cancel'));
  ok('exportData only stamps a backup date on success',
     /saveOk\(r\)/.test(exportData.toString()) && /await saveFile/.test(exportData.toString()));
  // a failed write must be reportable to the caller
  const hSnapE = localStorage.getItem('dp.entries');
  /* Override on Storage.PROTOTYPE, not on the instance. Assigning localStorage.setItem = fn
     works in a browser but is a no-op under a spec-compliant Storage proxy, which treats every
     property write as storing an ITEM called "setItem" — so the throw never fires, saveEntries
     succeeds, and the test reports a pass it did not earn. The prototype route works in both. */
  const storageProto = Object.getPrototypeOf(localStorage);
  const realSet = storageProto.setItem;
  storageProto.setItem = function (k, v) { if (k === 'dp.entries') throw new Error('QuotaExceeded'); return realSet.call(this, k, v); };
  const wrote = DB.saveEntries({ x: 1 });
  storageProto.setItem = realSet;
  ok('saveEntries reports a failed write', wrote === false, String(wrote));
  ok('the autosave dot is gated on the write', /wrote !== false/.test(saveDraftNow.toString()));
  if (hSnapE != null) localStorage.setItem('dp.entries', hSnapE); else localStorage.removeItem('dp.entries');
  // no invented statistics anywhere: the app has no telemetry that could produce one
  ok('no fabricated population statistic', !/3× longer|3x longer/.test(document.documentElement.innerHTML));
  // the re-engagement nudges: no loss framing, and a real off switch
  const nudgeSrc = [scheduleInactivityReminder, nudgeInput, nudgePlan, logReminderCopy, comebackCopy].map(f => f.toString()).join('\n') + JSON.stringify(LOGREM_COPY);
  ok('the nudge has an off switch', /dp\.nudgeOff/.test(nudgeInput.toString()) && /o\.off/.test(nudgePlan.toString()));
  ok('the nudge uses no loss framing',
     !/keeps your streak alive|miss you|don't lose|falling behind|streak/i.test(nudgeSrc.replace(/loggedStreak/g, '')), nudgeSrc.slice(0, 300));
  // an opaque no-cors response must not be reported as a confirmed sync
  ok('no claim of a confirmed Sheet sync', !/Saved & synced/.test(document.documentElement.innerHTML));
  // celebrations must respect the haptics switch
  ok('celebrations route through the haptics gate', typeof buzzPattern === 'function');
  ok('buzzPattern honours dp.hapticsOff', /dp\.hapticsOff/.test(buzzPattern.toString()));
  ok('showAward does not bypass the gate', !/navigator\.vibrate/.test(showAward.toString()));
  ok('showMilestone does not bypass the gate', !/navigator\.vibrate/.test(showMilestone.toString()));
  // a backup that drops the user's own choices is not a backup
  ['logsec', 'awards', 'goals', 'freshSeen'].forEach(k =>
    ok('BACKUP_KEYS carries ' + k, BACKUP_KEYS.includes(k)));
  // mood and energy are states, never framed as performance
  ok('mood is not scored as performance', (VS_METRICS.find(m => m.k === 'mood') || {}).dir === 0);
  ok('energy is not scored as performance', (VS_METRICS.find(m => m.k === 'energy') || {}).dir === 0);
  // sample data must be labelled wherever it can be mistaken for real history
  const smSnap = localStorage.getItem('dp.sampleMeta'), smSnapE = localStorage.getItem('dp.entries');
  localStorage.setItem('dp.sampleMeta', JSON.stringify({ dates: ['x'] }));
  // Sample data means real entries in the real store — seed one so this exercises the
  // normal path, not just the empty-store early return.
  localStorage.setItem('dp.entries', JSON.stringify({ [todayStr()]: { mood: 7, habits: {} } }));
  ok('the trophy case labels sample data', /sample-bar/.test(awardsHTML()));
  localStorage.setItem('dp.entries', JSON.stringify({}));
  ok('an empty store still labels sample data', /sample-bar/.test(awardsHTML()));
  ok('sample data still writes no ledger entry', syncAwards().length === 0);
  if (smSnap != null) localStorage.setItem('dp.sampleMeta', smSnap); else localStorage.removeItem('dp.sampleMeta');
  if (smSnapE != null) localStorage.setItem('dp.entries', smSnapE); else localStorage.removeItem('dp.entries');

  // ---- Fresh start (temporal landmarks) ----
  /* NOTE for future tests: overriding todayStr MUST forward its argument. addDays() calls
     todayStr(date) internally, so a stub that ignores the argument makes addDays return the
     fake "today" for every input — which silently broke this test the first time. */
  const fSnapSeen = localStorage.getItem('dp.freshSeen'), fSnapDate = logDate;
  const fReal = todayStr;
  const fFake = d => { window.todayStr = x => (x ? fReal(x) : d); };
  const fRestore = () => { window.todayStr = fReal; };
  fFake('2026-01-01');
  ok('Jan 1 is a YEAR landmark, not a month one', (freshLandmark() || {}).kind === 'year',
     JSON.stringify(freshLandmark()));
  fFake('2026-06-01');   // a Monday AND the 1st — month must win
  ok('the 1st outranks a Monday', (freshLandmark() || {}).kind === 'month',
     JSON.stringify(freshLandmark()));
  fFake('2026-08-24');
  ok('a Monday is a week landmark', (freshLandmark() || {}).kind === 'week');
  fFake('2026-08-25');
  ok('an ordinary Tuesday is no landmark', freshLandmark() === null);
  fFake('2026-08-30');
  ok('a Sunday is no landmark', freshLandmark() === null);
  // renders only on today, and only until dismissed
  fFake('2026-08-24'); localStorage.removeItem('dp.freshSeen');
  // Seed the PREVIOUS week so the number path is what gets tested. With no prior week the
  // copy legitimately carries no number ("a clean seven days ahead"), which is a different
  // branch — assert the one that matters.
  const fSnapE = localStorage.getItem('dp.entries');
  const FE = {}; for (let i = 1; i <= 7; i++) FE[addDays('2026-08-24', -i)] = { mood: 7, habits: {} };
  localStorage.setItem('dp.entries', JSON.stringify(FE));
  logDate = '2026-08-24';
  const fLabs = localStorage.getItem('dp.labsNew'); localStorage.removeItem('dp.labsNew');   // the current version's card (new version: tests ▸ "nv:")
  const fOn = freshHTML();
  ok('the landmark renders on the day', fOn !== '' && /fresh-card/.test(fOn));
  ok('the landmark carries a real number', /<b>\d/.test(fOn), fOn.slice(0, 200));
  ok('the landmark uses no loss framing',
     !/lose|losing|falling behind|at risk/i.test(fOn), fOn.slice(0, 200));
  logDate = addDays('2026-08-24', -7);
  ok('no landmark on a back-dated entry', freshHTML() === '');
  logDate = '2026-08-24';
  const fLm = freshLandmark();
  localStorage.setItem('dp.freshSeen', JSON.stringify({ [fLm.k]: '2026-08-24' }));
  ok('a dismissed landmark stays dismissed', freshHTML() === '');
  fRestore();
  logDate = fSnapDate;
  if (fSnapE != null) localStorage.setItem('dp.entries', fSnapE); else localStorage.removeItem('dp.entries');
  if (fSnapSeen != null) localStorage.setItem('dp.freshSeen', fSnapSeen); else localStorage.removeItem('dp.freshSeen');
  if (fLabs != null) localStorage.setItem('dp.labsNew', fLabs);

  // ---- v269: first insight after 3 hand-logged days + the day-5 question ----
  (function () {
    const keys = ['dp.entries', 'dp.firstSeen', 'dp.insightSeen', 'dp.checkin', 'dp.onboarded', 'dp.freshSeen', 'dp.notifAsk', 'dp.labsNew'];
    const snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    localStorage.removeItem('dp.labsNew');   // the current version's Log slot; the new version's is tested under "nv:"
    const realToday = todayStr, snapLog = logDate;
    const T = '2026-08-27';   // a Thursday: no landmark
    window.todayStr = x => (x ? realToday(x) : T);
    try {
      const hk = habitCfg().filter(h => !h.hidden).map(h => h.key);
      const day = (mood, sleep, nTicks, extra) => Object.assign({ mood, sleepHours: sleep,
        habits: Object.fromEntries(hk.slice(0, nTicks).map(k => [k, H_DONE])) }, extra || {});
      // 2 days → nothing yet
      let E = { '2026-08-24': day(5, 6, 1), '2026-08-25': day(7, 7, 1) };
      ok('no first insight before the third day logged by hand', firstInsight(E) === null);
      // an auto-only day (health sleep) does not count as logged by hand
      E['2026-08-26'] = { workoutsDone: 2, timeSummary: { work: 60 } };   // ENTRY_AUTO fields only
      ok('…a day with only automatic data does not count', firstInsight(E) === null);
      // 3 hand-logged days with a clear best day
      E = { '2026-08-24': day(5, 6, 1), '2026-08-25': day(9, 8, 3, { deepWorkHours: 3 }), '2026-08-26': day(5, 6, 1, { deepWorkHours: 1 }) };
      const ins = firstInsight(E);
      ok('three days → a first pattern built on the best mood day', ins && ins.kind === 'best' && ins.best === '2026-08-25', JSON.stringify(ins));
      ok('…it names the day and the mood', /mood 9 of 10/.test(ins.lines[0]));
      ok('…and what was different: sleep', ins.lines.some(l => /Sleep that day: <b>8 h<\/b>, against 6 h/.test(l)), ins.lines.join(' | '));
      if (hk.length >= 3) ok('…and habits', ins.lines.some(l => /Habits ticked: <b>3<\/b>, against 1 /.test(l)), ins.lines.join(' | '));
      ok('…never more than three lines', ins.lines.length <= 3);
      ok('…and a day of the sample data is no day of theirs', firstInsight(Object.fromEntries(Object.entries(E).map(([k, v]) => [k, Object.assign({ sample: true }, v)]))) === null);
      // flat moods → the plain line, no invented pattern
      const flat = firstInsight({ '2026-08-24': day(6, 7, 1), '2026-08-25': day(6, 7, 1), '2026-08-26': day(6, 7, 1) });
      ok('flat moods give the plain card, not a made-up pattern', flat && flat.kind === 'plain' && /3 days logged/.test(flat.title));
      // no moods at all
      const nomood = firstInsight({ '2026-08-24': { journal: 'a' }, '2026-08-25': { journal: 'b' }, '2026-08-26': { journal: 'c' } });
      ok('journal-only days give the plain card', nomood && nomood.kind === 'plain');
      // a best day with nothing else different says so
      const same = firstInsight({ '2026-08-24': day(5, 7, 1), '2026-08-25': day(8, 7, 1), '2026-08-26': day(5, 7, 1) });
      ok('a best day with nothing different says so honestly', same.lines.length === 2 && /Nothing else stood out/.test(same.lines[1]));

      // ---- the Log slot ----
      localStorage.setItem('dp.onboarded', '1'); localStorage.setItem('dp.notifAsk', '1');
      localStorage.removeItem('dp.insightSeen'); localStorage.removeItem('dp.checkin');
      localStorage.setItem('dp.entries', JSON.stringify(E));
      localStorage.setItem('dp.firstSeen', '2026-08-24');
      logDate = T;
      ok('the insight card shows on today once three days are logged', nudgeCardKind() === 'insight' && /ins-card/.test(nudgeCardHTML()));
      logDate = '2026-08-26';
      ok('…but not on a back-dated Log', nudgeCardKind() === '');
      logDate = T;
      safeSet('dp.insightSeen', T);
      ok('dismissed: gone, and no second card the same day', nudgeCardKind() === '');
      safeSet('dp.insightSeen', '2026-08-20');
      ok('day 4 after the first open: no question yet', nudgeCardKind() === '');
      localStorage.setItem('dp.firstSeen', '2026-08-23');
      ok('day 5: the question appears', nudgeCardKind() === 'ask' && /What would make Daylog worth opening every day\?/.test(nudgeCardHTML()));
      ok('…and says nothing is sent without a tap', /Nothing is sent unless you tap Send/.test(nudgeCardHTML()));
      const mt = checkinMailto('A weekly email of my patterns');
      ok('Send hands the answer to the mail app, prefilled', mt.startsWith('mailto:' + FEEDBACK_EMAIL + '?subject=') && /A%20weekly%20email%20of%20my%20patterns/.test(mt));
      safeSet('dp.checkin', 'no:' + T);
      ok('Not now: never asked again', nudgeCardKind() === '');
      localStorage.removeItem('dp.checkin');
      ok('one card at a time: a landmark day takes the slot', (() => { window.todayStr = x => (x ? realToday(x) : '2026-08-31'); logDate = '2026-08-31'; localStorage.removeItem('dp.freshSeen'); const k = nudgeCardKind(); window.todayStr = x => (x ? realToday(x) : T); logDate = T; return k === ''; })());
      localStorage.removeItem('dp.firstSeen'); localStorage.setItem('dp.entries', JSON.stringify({}));
      ok('a brand-new install is dated from today', firstSeenDate() === T && localStorage.getItem('dp.firstSeen') === T);
      localStorage.removeItem('dp.firstSeen'); localStorage.setItem('dp.entries', JSON.stringify({ '2026-03-02': { mood: 5 } }));
      ok('an existing user is dated from their first entry', firstSeenDate() === '2026-03-02');
      ok('the new flags describe this install, so they stay out of backups', ['firstSeen', 'insightSeen', 'checkin'].every(k => BACKUP_EXCLUDED.includes(k) && !BACKUP_KEYS.includes(k)));
    } finally {
      window.todayStr = realToday; logDate = snapLog;
      keys.forEach(k => { if (snap[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, snap[k]); });
    }
  })();

  // ---- v270: sealed letters + the month film ----
  (function () {
    const keys = ['dp.letters', 'dp.entries', 'dp.filmSeen', 'dp.onboarded', 'dp.freshSeen', 'dp.notifAsk', 'dp.insightSeen', 'dp.checkin', 'dp.firstSeen'];
    const snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const realToday = todayStr, snapLog = logDate, snapLt = _lt;
    const T = '2026-11-26';
    window.todayStr = x => (x ? realToday(x) : T);
    try {
      // dates and words
      ok('a month after 31 Jan is the last day of February', letterAddMonths('2026-01-31', 1) === '2026-02-28' && letterAddMonths('2028-01-31', 1) === '2028-02-29');
      ok('a year after is the same date next year', letterAddMonths('2026-11-26', 12) === '2027-11-26');
      ok('countdown words read the way people say them',
        [[0, 'today'], [1, 'tomorrow'], [5, 'in 5 days'], [21, 'in 3 weeks'], [30, 'in 1 month'], [182, 'in 6 months'], [365, 'in 1 year'], [730, 'in 2 years']]
          .every(([n, w]) => letterIn(n) === w), [0, 1, 5, 21, 30, 182, 365, 730].map(letterIn).join(','));
      ok('…and so does how long it waited', letterAgo(365) === '1 year ago' && letterAgo(1) === 'yesterday');
      const pr = letterPresets(T);
      ok('the presets: a month, six months, a year, New Year', pr.map(p => p.d).join() === '2026-12-26,2027-05-26,2027-11-26,2027-01-01', pr.map(p => p.d).join());
      localStorage.setItem('dp.letters', JSON.stringify([null, { id: 'x' }, { id: 'L1', openOn: '2027-01-01', created: T, sealed: true, text: 'a' }, 'junk']));
      ok('a damaged letters store keeps only real letters', lettersAll().length === 1 && lettersAll()[0].id === 'L1');

      // sealed means sealed
      const SECRET = 'SECRET-WORDS-270';
      localStorage.setItem('dp.letters', JSON.stringify([{ id: 'Lseal', created: '2026-11-01', at: 1, openOn: '2026-12-26', text: SECRET, sealed: true, openedAt: null }]));
      const L = letterById('Lseal');
      ok('before its day a letter is locked, not ready', letterLocked(L) && !letterReady(L));
      logDate = T;
      const pill = letterLogHTML();
      ok('the Log shows when it opens', /lt-pill/.test(pill) && /opens in 1 month/.test(pill), pill.replace(/\s+/g, ' '));
      ok('…and never a word of it', !pill.includes(SECRET) && !letterListHTML().includes(SECRET) && !letterDrawerHTML('today').includes(SECRET));
      _lt = { mode: 'read', id: 'Lseal' }; renderLetters();
      ok('asking to read a sealed letter shows the list instead', _lt === null && !document.getElementById('s-letters').innerHTML.includes(SECRET));
      logDate = '2026-11-20';
      ok('a back-dated Log shows no letter', letterLogHTML() === '');
      logDate = T;
      // its day comes
      window.todayStr = x => (x ? realToday(x) : '2026-12-26');
      logDate = '2026-12-26';
      ok('on its day it is ready', letterReady(letterById('Lseal')) && /A letter from you is ready/.test(letterLogHTML()) && /data-lt-open="Lseal"/.test(letterLogHTML()));
      ok('the menu says so too', /A letter is ready to open/.test(letterDrawerHTML('today')));
      _lt = { mode: 'read', id: 'Lseal' }; renderLetters();
      ok('reading an unopened letter goes through the opening first', _lt && _lt.mode === 'opening');
      letterPatch('Lseal', { openedAt: Date.now() }); _lt = { mode: 'read', id: 'Lseal' }; renderLetters();
      ok('once opened it reads in full', document.getElementById('s-letters').innerHTML.includes(SECRET) && /sealed for 2 months/.test(document.getElementById('s-letters').innerHTML));
      ok('an opened letter leaves the Log', letterLogHTML() === '');
      _lt = null;
      window.todayStr = x => (x ? realToday(x) : T); logDate = T;

      // drafts
      localStorage.setItem('dp.letters', '[]');
      const d = letterNew();
      ok('a new letter starts as a draft dated today, opening in a year', d && !d.sealed && d.created === T && d.openOn === '2027-11-26');
      ok('an empty draft counts as empty', letterEmpty(letterById(d.id)));
      letterPatch(d.id, { text: 'hello' });
      ok('a draft with words does not', !letterEmpty(letterById(d.id)) && /Draft/.test(letterListHTML()));
      ok('a draft never shows on the Log', letterLogHTML() === '');

      // storage, backups, media
      ok('letters are in backups', BACKUP_KEYS.includes('letters'));
      ok('the film flag stays out of backups', BACKUP_EXCLUDED.includes('filmSeen') && !BACKUP_KEYS.includes('filmSeen'));
      ok('letters are not sent to the Sheet', !/letters/.test(pushState.toString()));
      ok('a letter’s photo or voice note survives a restore', mediaItemValid({ id: 'm1', kind: 'voice', day: T, ctx: 'letter:Labc12', data: 'AAAA', mime: 'audio/webm' }));
      ok('…but a made-up context does not', !mediaItemValid({ id: 'm1', kind: 'voice', day: T, ctx: 'letter:../x', data: 'AAAA' }));
      ok('a fresh install still shows nine or fewer tabs (Letters is a menu row)', (() => { const v0 = localStorage.getItem('dp.navcfg'); localStorage.removeItem('dp.navcfg'); const n = navCfg().filter(x => !x.hidden).length; if (v0 != null) localStorage.setItem('dp.navcfg', v0); return n <= 9; })());

      // ---- the film ----
      ok('a short line stays whole', filmClip('A good day.', 150) === 'A good day.');
      ok('a long one ends on a sentence when it can', filmClip('One two three four five six. Seven eight nine ten eleven twelve thirteen fourteen.', 40) === 'One two three four five six.');
      ok('…else on a word, with an ellipsis', /…$/.test(filmClip('alpha beta gamma delta epsilon zeta eta theta iota kappa', 30)));
      const hk = habitCfg().filter(h => !h.hidden).map(h => h.key);
      const E = {};
      for (let i = 1; i <= 31; i++) {
        if (i % 5 === 3) continue;
        const dd = '2026-10-' + String(i).padStart(2, '0');
        E[dd] = { mood: i === 1 || i === 17 ? 10 : 5, sleepHours: 7, habits: Object.fromEntries(hk.slice(0, 2).map(k => [k, H_DONE])),
          journal: i === 17 ? 'Finished the release and walked by the lake in the evening.' : i === 1 ? 'ok day' : '' };
      }
      E['2026-10-30'].sample = true;
      localStorage.setItem('dp.entries', JSON.stringify(E));
      const fd = filmData('2026-10');
      ok('the film covers every day of the month', fd.cells.length === 31);
      ok('…starting on the right weekday (1 Oct 2026 is a Thursday)', fd.lead === 3);
      ok('demo rows are not logged days', fd.logged === 24, fd.logged);
      ok('a tie for best day goes to the day you wrote about', fd.best && fd.best.date === '2026-10-17' && fd.best.mood === 10, JSON.stringify(fd.best));
      ok('…and its words become the quote', /walked by the lake/.test(fd.quote));
      ok('at most three numbers', fd.stats.length >= 1 && fd.stats.length <= 3);
      const sc = filmScenes(fd).map(s => s.k);
      ok('it opens on the month and ends on the next', sc[0] === 'title' && sc[sc.length - 1] === 'end' && fd.next === 'November', sc.join(','));
      const tot = filmScenes(fd).reduce((a, s) => a + s.dur, 0);
      ok('about thirty seconds', tot >= 20 && tot <= 36, tot);
      ok('"ok day" is not quoted', (() => { const e2 = JSON.parse(JSON.stringify(E)); e2['2026-10-17'].journal = ''; localStorage.setItem('dp.entries', JSON.stringify(e2)); const q = filmData('2026-10').quote; localStorage.setItem('dp.entries', JSON.stringify(E)); return q === ''; })());
      ok('a month needs three logged days for a film', filmMonthOk('2026-10') && !filmMonthOk('2026-09'));
      // the Log offers it in the first week, once
      localStorage.setItem('dp.onboarded', '1'); localStorage.setItem('dp.notifAsk', '1');
      localStorage.removeItem('dp.filmSeen');
      window.todayStr = x => (x ? realToday(x) : '2026-11-03'); logDate = '2026-11-03';
      ok('in the first week the Log offers last month’s film', filmCardYM() === '2026-10' && nudgeCardKind() === 'film' && /data-film-open="2026-10"/.test(nudgeCardHTML()));
      safeSet('dp.filmSeen', '2026-10');
      ok('…once', filmCardYM() === null && nudgeCardKind() !== 'film');
      localStorage.removeItem('dp.filmSeen');
      window.todayStr = x => (x ? realToday(x) : '2026-11-09'); logDate = '2026-11-09';
      ok('…and not after the first week', filmCardYM() === null);
      window.todayStr = x => (x ? realToday(x) : '2026-11-01'); logDate = '2026-11-01';
      localStorage.setItem('dp.freshSeen', '{}');
      ok('on the 1st the new-month card carries the film', /data-film-open="2026-10"/.test(freshHTML()) && nudgeCardKind() === '');
      ok('the Stats month card offers it too', /data-film-open="2026-10"/.test(monthCardHTML()));
    } finally {
      window.todayStr = realToday; logDate = snapLog; _lt = snapLt;
      keys.forEach(k => { if (snap[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, snap[k]); });
    }
  })();

  // ---- v272: habit schedules (some weekdays, N times a week) ----
  (function () {
    const keys = ['dp.habitcfg', 'dp.entries'];
    const snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const realToday = todayStr, snapLog = logDate, snapDraft = draft;
    const T = '2026-11-26';                                   // a Thursday; its week starts Mon 23 Nov
    window.todayStr = x => (x ? realToday(x) : T);
    const setCfg = cfg => { localStorage.setItem('dp.habitcfg', JSON.stringify(cfg)); reloadCfg(); };
    const ents = {};
    const tick = (d, k, v) => { (ents[d] = ents[d] || { habits: {} }).habits[k] = v === undefined ? true : v; };
    const save = () => localStorage.setItem('dp.entries', JSON.stringify(ents));
    try {
      // cleaning what comes from a sync or a backup
      ok('weekdays are de-duplicated and sorted', JSON.stringify(schedClean({ days: [5, 1, 3, 3, '1'] })) === '{"days":[1,3,5]}');
      ok('no days, all seven days or junk means every day',
        [{ days: [] }, { days: [0, 1, 2, 3, 4, 5, 6] }, { days: [9, -1] }, { week: 0 }, { week: 7 }, { week: 2.5 }, 'x', null].every(x => schedClean(x) === null));
      ok('N a week keeps 1 to 6', schedClean({ week: '3' }).week === 3 && schedClean({ week: 6 }).week === 6);
      ok('labels read the way people say them',
        schedLabel(null) === 'Every day' && schedLabel({ days: [1, 2, 3, 4, 5] }) === 'Weekdays' && schedLabel({ days: [0, 6] }) === 'Weekends'
        && schedLabel({ days: [5, 1, 3] }) === 'Mon, Wed, Fri' && schedLabel({ days: [0, 1] }) === 'Mon, Sun'
        && schedLabel({ week: 3 }) === '3 times a week' && schedLabel({ week: 1 }) === 'Once a week');

      setCfg([{ key: 'run', emoji: '🏃', label: 'Run', sched: { days: [1, 3, 5] } },
              { key: 'gym', emoji: '💪', label: 'Gym', sched: { week: 3 } },
              { key: 'read', emoji: '📖', label: 'Read' }]);
      // Run: Mon/Wed/Fri, every one of them done for two weeks
      ['2026-11-16', '2026-11-18', '2026-11-20', '2026-11-23', '2026-11-25'].forEach(d => tick(d, 'run'));
      // Gym: 3 a week for the two weeks before this one, 1 so far this week, 1 the week before those
      ['2026-11-03', '2026-11-09', '2026-11-11', '2026-11-13', '2026-11-16', '2026-11-18', '2026-11-20', '2026-11-24'].forEach(d => tick(d, 'gym'));
      // Read: an everyday habit done the same days as Run
      ['2026-11-23', '2026-11-25'].forEach(d => tick(d, 'read'));
      save();
      const e = DB.entriesRO();

      ok('a weekday off reads as a rest day, only when the date is given',
        hVal(e['2026-11-24'], 'run', '2026-11-24') === H_SKIP && hVal(e['2026-11-24'], 'run') === H_MISS);
      ok('a planned day not done is still a miss', hVal(e['2026-11-13'], 'run', '2026-11-13') === H_MISS);
      ok('an everyday habit is untouched', hVal(e['2026-11-24'], 'read', '2026-11-24') === H_MISS);
      ok('rest days never break the streak', habitStreak('run') === 5, habitStreak('run'));
      ok('…where every day it would have been 1', habitStreak('read') === 1);
      ok('best is counted the same way, so never below now', bestHabitStreak('run') === 5, bestHabitStreak('run'));

      ok('in a week with its 3, the other days rest', hVal(e['2026-11-10'], 'gym', '2026-11-10') === H_SKIP);
      ok('a past week that fell short is a miss', hVal(e['2026-11-04'], 'gym', '2026-11-04') === H_MISS);
      ok('this week, still able to make 3, is not a miss yet', hVal(e['2026-11-25'], 'gym', '2026-11-25') === H_SKIP);
      ok('a 3-a-week streak counts weeks, and an unfinished week does not break it', habitStreak('gym') === 2, habitStreak('gym'));
      ok('…in its own unit', streakShort('gym', 2) === '2w' && streakLong('gym', 2) === '2-week streak' && streakLong('run', 5) === '5-day streak');
      tick('2026-11-25', 'gym'); tick('2026-11-26', 'gym'); save();
      ok('the week grows the streak once its 3 are in', habitStreak('gym') === 3 && bestHabitStreak('gym') === 3);
      delete ents['2026-11-25'].habits.gym; delete ents['2026-11-26'].habits.gym; save();
      window.todayStr = x => (x ? realToday(x) : '2026-11-29');   // Sunday, still 1 of 3
      ok('once the week can no longer make it, the streak is gone', habitStreak('gym') === 0 && bestHabitStreak('gym') === 2);
      window.todayStr = x => (x ? realToday(x) : T);
      // a week short of 3 but with skipped days to cover it is passed over, like a skipped day
      ['2026-10-26', '2026-10-28', '2026-10-30'].forEach(d => tick(d, 'gym'));
      tick('2026-11-04', 'gym', 0); tick('2026-11-05', 'gym', 0); save();
      ok('a week made up with skips neither counts nor breaks', habitStreak('gym') === 3, habitStreak('gym'));

      ok('the last 30 days count planned days only (13 Mon/Wed/Fri, 5 done)', habit30('run', DB.entriesRO()).denom === 13 && habit30('run', DB.entriesRO()).hits === 5 && habit30('read', DB.entriesRO()).denom === 30,
        JSON.stringify(habit30('run', DB.entriesRO())));
      const strWith = habitStrength('run');
      setCfg([{ key: 'run', emoji: '🏃', label: 'Run' }, { key: 'gym', emoji: '💪', label: 'Gym', sched: { week: 3 } }, { key: 'read', emoji: '📖', label: 'Read' }]);
      ok('rest days do not drag strength down', strWith > habitStrength('run'), strWith + ' vs ' + habitStrength('run'));
      setCfg([{ key: 'run', emoji: '🏃', label: 'Run', sched: { days: [1, 3, 5] } }, { key: 'gym', emoji: '💪', label: 'Gym', sched: { week: 3 } }, { key: 'read', emoji: '📖', label: 'Read' }]);

      // the Log on Thursday
      logDate = T; draft = { habits: {} };
      const runChip = habitChipHTML(HABITS.find(h => h.key === 'run'));
      ok('the Log marks the day off', /class="habit [^"]*rest/.test(runChip) && /class="hrest">rest</.test(runChip));
      ok('…and it still counts as complete', todayCompletion(draft, T).done >= todayCompletion({ habits: { run: true } }, '2026-11-27').done);
      ok('the weekly habit shows its count', /class="hwk">1\/3</.test(habitChipHTML(HABITS.find(h => h.key === 'gym'))));
      draft = { habits: { run: true, gym: true } };
      ok('a tick on a rest day is a tick', /class="habit on/.test(habitChipHTML(HABITS.find(h => h.key === 'run'))) && !/hrest/.test(habitChipHTML(HABITS.find(h => h.key === 'run'))));
      ok('the unsaved tick counts toward the week', /hwk">2\/3</.test(habitChipHTML(HABITS.find(h => h.key === 'gym'))));
      draft = { habits: {} };

      // the Habits screen
      renderHabits();
      const hs = document.getElementById('s-habits').innerHTML;
      ok('the Habits screen shows each schedule', /data-sched-edit="run"[^>]*>.*Mon, Wed, Fri/.test(hs) && /3 times a week/.test(hs) && /data-sched-edit="read"[^>]*>.*Every day/.test(hs));
      ok('…the week so far and a streak in weeks', /This week 1 of 3 · 🔥 3-week streak/.test(hs), (hs.match(/This week[^<]*/) || [''])[0]);
      ok('…and rest days in the heatmap', /class="cell rest/.test(hs) && /rest day/.test(hs));

      // the editor
      showSchedEditor('read');
      const m = () => document.getElementById('sched-editor');
      ok('the editor opens on the current schedule', m().style.display === 'flex' && /data-sched-mode="daily" aria-pressed="true"/.test(m().innerHTML));
      m().querySelector('[data-sched-mode="week"]').click();
      m().querySelector('[data-sched-n="1"]').click();
      ok('times a week steps from 3', /<b>4<\/b>/.test(m().innerHTML));
      m().querySelector('#se-save').click();
      ok('saving stores it on the habit', JSON.stringify(habitCfg().find(h => h.key === 'read').sched) === '{"week":4}' && m().style.display === 'none');
      showSchedEditor('read');
      m().querySelector('[data-sched-mode="days"]').click();
      [1, 3, 5].forEach(d => m().querySelector(`[data-sched-day="${d}"]`).click());   // Mon/Wed/Fri start on: clear them
      ok('no day picked cannot be saved', m().querySelector('#se-save').disabled);
      [0, 1, 2, 3, 4, 5, 6].forEach(d => m().querySelector(`[data-sched-day="${d}"]`).click());
      m().querySelector('#se-save').click();
      ok('all seven days saves as every day', !('sched' in habitCfg().find(h => h.key === 'read')));
      showSchedEditor('run'); handleBack();
      ok('back closes the editor', m().style.display === 'none' && _schedDraft === null);
      ok('Customize shows the schedule too', /data-sched-edit="run"/.test(cueInputHTML(habitCfg().find(h => h.key === 'run'))));
    } finally {
      window.todayStr = realToday; logDate = snapLog; draft = snapDraft;
      keys.forEach(k => { if (snap[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, snap[k]); });
      reloadCfg();
      const se = document.getElementById('sched-editor'); if (se) se.style.display = 'none';
    }
  })();

  // ---- v274: import days from a CSV (Daylio export or a spreadsheet) ----
  {
    const eSnap = localStorage.getItem('dp.entries'), hSnap = localStorage.getItem('dp.habitcfg');
    const spSnap = settingsPage, tSnap = window.toast;
    try {
      localStorage.setItem('dp.habitcfg', JSON.stringify([{ key: 'workout', emoji: '💪', label: 'Workout' }, { key: 'reading', emoji: '📖', label: 'Reading' }, { key: 'gym', emoji: '🏋️', label: 'Gym' }]));
      reloadCfg();
      const daylio = 'full_date,date,weekday,time,mood,activities,note_title,note\n' +
        '2026-11-20,Nov 20,Friday,21:10,rad,Workout | family,Great day,"Ran 5k<br>felt good"\n' +
        '2026-11-20,Nov 20,Friday,09:00,meh,reading,,\n' +
        '2026-11-19,Nov 19,Thursday,20:00,awful,,,"bad, sleep"\n' +
        '2026-11-18,Nov 18,Wednesday,20:00,ecstatic,walking,,\n' +
        'nope,,,,good,,,\n';
      const D = entriesFromCSV(daylio);
      ok('csv: a Daylio export is recognised', D.kind === 'daylio' && D.rows === 5 && D.bad === 1, D);
      const d20 = D.days['2026-11-20'] || {};
      ok('csv: two Daylio check-ins on one day average their mood (rad 9 + meh 5 → 7)', d20.mood === 7, d20);
      ok('csv: activities named like a habit tick it (any case)', d20.habits && d20.habits.workout === true && d20.habits.reading === true, d20.habits);
      ok('csv: note title, note (<br> → line break) and the other activities are kept', /Great day\nRan 5k\nfelt good/.test(d20.journal) && /Activities: family/.test(d20.journal), d20.journal);
      ok('csv: awful → 1, a quoted comma survives', D.days['2026-11-19'].mood === 1 && D.days['2026-11-19'].journal === 'bad, sleep', D.days['2026-11-19']);
      ok('csv: an unknown mood is left out and reported, the day still comes in', D.moodsUnknown.includes('ecstatic') && D.days['2026-11-18'].mood === undefined && /walking/.test(D.days['2026-11-18'].journal));
      ok('csv: matched and unmatched activities are listed', D.matched.Workout === 'workout' && D.matched.reading === 'reading' && D.unmatched.join() === 'family,walking', [D.matched, D.unmatched]);

      const sheet = 'date,mood,sleep,notes,Gym,energy\n2026-10-01,4,7:30,"hello, world",yes,8\n02/10/2026,2,6.5,,no,\n2026-10-03,,,,x,\n2026-13-01,3,,,,\n';
      const S = entriesFromCSV(sheet);
      ok('csv: a sheet is read by column name', S.kind === 'table' && ['mood', 'sleepHours', 'journal', 'energy', 'habit:gym'].every(c => S.cols.includes(c)), S.cols);
      ok('csv: a 1–5 mood scale is spread over 1–10 (4 → 8, 2 → 3)', S.days['2026-10-01'].mood === 8 && S.days['2026-10-02'].mood === 3, [S.days['2026-10-01'], S.days['2026-10-02']]);
      ok('csv: sleep as h:mm, energy, notes and a habit column', S.days['2026-10-01'].sleepHours === 7.5 && S.days['2026-10-01'].energy === 8 && S.days['2026-10-01'].journal === 'hello, world' && S.days['2026-10-01'].habits.gym === true);
      ok('csv: dd/mm dates, "no" does not tick, "x" does', S.days['2026-10-02'].sleepHours === 6.5 && !S.days['2026-10-02'].habits && S.days['2026-10-03'].habits.gym === true);
      ok('csv: an impossible date is skipped and counted', S.bad === 1 && !S.days['2026-13-01']);
      const own = entriesFromCSV('date,mood,energy,sleepHours,deepWorkHours,tasksDone,tasksPlanned,workoutsDone,workoutDetail,timeSummary,wentWell,improve,journal,tasks\n2026-09-01,7,6,8,3,1,2,,,,"a walk",less phone,day one,\n');
      const o1 = own.days['2026-09-01'] || {};
      ok('csv: Daylog\'s own CSV export comes back in (1–10 kept as is)', o1.mood === 7 && o1.energy === 6 && o1.sleepHours === 8 && o1.deepWorkHours === 3 && o1.wentWell === 'a walk' && o1.improve === 'less phone' && o1.journal === 'day one', o1);
      ok('csv: no date column is said plainly', /No date column/.test(entriesFromCSV('mood,note\n5,x\n').error || ''));
      ok('csv: a header with no rows is refused', !!entriesFromCSV('date,mood\n').error);
      ok('csv: dates with nothing usable are refused', /nothing Daylog can use/.test(entriesFromCSV('date,colour\n2026-01-01,blue\n').error || ''));
      // v280: every daily field, by key or label, lands in its own field
      const F = entriesFromCSV('date,mood,stress,Focus quality,weight,meditationMin,gratitude,income,tasksDone,Workout,workoutDetail,Sleep quality\n' +
        '2026-08-01,3,6.6,8,77.2,15,family,13500,4,yes,Push Up; Squat,11\n' +
        '2026-08-01,,2,,,,friends,,,,,\n' +
        '2026-08-02,4,0,,,,,,,,,7\n');
      const f1 = F.days['2026-08-01'] || {}, f2 = F.days['2026-08-02'] || {};
      ok('csv v280: deep fields by key and label (stress, Focus quality, weight, meditation, income, tasks)',
        f1.focus === 8 && f1.weight === 77.2 && f1.meditationMin === 15 && f1.income === 13500 && f1.tasksDone === 4, f1);
      ok('csv v280: a scale rounds to 1–10 and the later row wins; text rows join', f1.stress === 2 && f1.gratitude === 'family\nfriends', f1);
      ok('csv v280: a scale outside 1–10 is left out (11, 0)', f1.sleepQuality === undefined && f2.stress === undefined && f2.sleepQuality === 7, [f1, f2]);
      ok('csv v280: the 1–5 mood spread never touches other scales', f1.mood === 6 && f2.mood === 8 && f2.sleepQuality === 7, [f1.mood, f2.mood]);
      ok('csv v280: a column named like a habit still ticks the habit; workout details are text', f1.habits && f1.habits.workout === true && f1.workoutDetail === 'Push Up; Squat', f1);
      ok('csv v280: the columns used are listed with their labels', ['stress', 'focus', 'weight', 'gratitude', 'income', 'tasksDone', 'workoutDetail', 'sleepQuality'].every(c => F.cols.includes(c)) && F.labels.focus === 'Focus quality', [F.cols, F.labels]);
      {
        const eHere = localStorage.getItem('dp.entries');
        DB.saveEntries({ '2026-08-01': { mood: 5, stress: 9, habits: {}, updatedAt: '2026-08-01T10:00:00.000Z' } });
        const rr = csviApply(F.days), E8 = DB.entries()['2026-08-01'];
        ok('csv v280: fill-only for deep fields too: a logged stress stays, an empty weight fills and is stamped',
          rr.changed === 2 && E8.stress === 9 && E8.mood === 5 && E8.weight === 77.2 && +(E8.fieldAt || {}).weight > 0, E8);
        localStorage.setItem('dp.entries', eHere);
      }

      // applying: fill-only, stamped, idempotent, undoable
      DB.saveEntries({ '2026-11-20': { mood: 4, journal: '', habits: { reading: false }, updatedAt: '2026-11-20T10:00:00.000Z' }, '2026-11-19': { mood: 6, journal: 'mine', habits: {} , updatedAt: '2026-11-19T10:00:00.000Z' } });
      const plan = csviPlan(D.days, DB.entries());
      ok('csv: the plan counts new days and days that gain something', plan.add === 1 && plan.fill === 1 && plan.same === 1, plan);
      const r = csviApply(D.days), E = DB.entries();
      ok('csv: importing changes only days that gain something', r.changed === 2, r);
      ok('csv: a logged mood is never overwritten', E['2026-11-20'].mood === 4 && E['2026-11-19'].mood === 6);
      ok('csv: an empty note is filled', /Great day/.test(E['2026-11-20'].journal));
      ok('csv: a habit already set that day is left alone, a new one is added and stamped',
        E['2026-11-20'].habits.reading === false && E['2026-11-20'].habits.workout === true && +E['2026-11-20'].habitsAt.workout > 0);
      ok('csv: changed days get a new updatedAt and field stamps (so the sync keeps them)',
        E['2026-11-20'].updatedAt > '2026-11-21' && E['2026-11-20'].fieldAt && +E['2026-11-20'].fieldAt.journal > 0);
      ok('csv: a new day comes in whole', E['2026-11-18'] && /walking/.test(E['2026-11-18'].journal));
      ok('csv: a day with a note already keeps it', E['2026-11-19'].journal === 'mine');
      ok('csv: importing the same file again changes nothing', csviApply(D.days).changed === 0);

      // the card
      DB.saveEntries({ '2026-11-19': { mood: 6, journal: 'mine', habits: {} } });
      navigateTo('settings'); settingsPage = 'data'; renderSettings();
      const card = () => document.getElementById('s-settings').textContent;
      ok('csv: Backup & restore offers the import, and says Daylio', !!document.getElementById('csvi-pick') && /Moving from Daylio/.test(card()));
      _csvImp = Object.assign({ name: 'daylio_export.csv' }, D); renderSettings();
      ok('csv: the preview names the file and what will happen', /daylio_export\.csv · Daylio export/.test(card()) && /3 days/.test(card()) && /2 new · 1 already has all of this/.test(card()) && !/you already logged:/.test(card()), (card().match(/[^\n]*new[^\n]*/g) || []).join(' | '));
      ok('csv: …lists other activities and unknown moods', /Other activities \(2\)/.test(card()) && /ecstatic/.test(card()) && /1 row skipped/.test(card()));
      ok('csv: …with an Import button that counts only days that gain something', /Import 2 days/.test(document.getElementById('csvi-go').textContent));
      document.getElementById('csvi-go').click();
      ok('csv: Import writes the days and closes the preview', DB.entries()['2026-11-20'] && DB.entries()['2026-11-20'].mood === 7 && !_csvImp && !!document.getElementById('csvi-pick'));
      ok('csv: …and offers Undo', /Imported 2 days/.test(document.getElementById('toast').textContent) && !!document.querySelector('.toast-undo'));
      document.querySelector('.toast-undo').click();
      ok('csv: Undo puts the days back exactly', JSON.stringify(Object.keys(DB.entries())) === '["2026-11-19"]' && DB.entries()['2026-11-19'].journal === 'mine');
      _csvImp = { name: 'x.csv', error: 'No date column. The first row needs a column called "date".' }; renderSettings();
      ok('csv: a bad file says why and lets you pick again', /No date column/.test(card()) && !!document.getElementById('csvi-pick'));
      _csvImp = Object.assign({ name: 'again.csv' }, entriesFromCSV('date,mood\n2026-11-19,8\n')); renderSettings();
      ok('csv: a file with nothing new says so and cannot be imported', document.getElementById('csvi-go').disabled && /Nothing new to import/.test(document.getElementById('csvi-go').textContent));
      document.getElementById('csvi-cancel').click();
      ok('csv: Cancel drops the preview', !_csvImp && !document.getElementById('csvi-go'));
    } finally {
      _csvImp = null; window.toast = tSnap;
      if (eSnap != null) localStorage.setItem('dp.entries', eSnap); else localStorage.removeItem('dp.entries');
      if (hSnap != null) localStorage.setItem('dp.habitcfg', hSnap); else localStorage.removeItem('dp.habitcfg');
      reloadCfg(); settingsPage = spSnap; navigateTo('today');
    }
  }

  // ---- v275: a note on a habit, for one day ----
  {
    const eSnap = localStorage.getItem('dp.entries'), hSnap = localStorage.getItem('dp.habitcfg'), ldSnap = logDate, tSnap = window.toast;
    const toasts = []; window.toast = m => toasts.push(m);
    const T = todayStr(), Y = addDays(T, -1);
    const sheetOn = () => hnoteIsOpen() && !!document.getElementById('hn-text');
    try {
      localStorage.setItem('dp.habitcfg', JSON.stringify([{ key: 'workout', emoji: '💪', label: 'Workout' }, { key: 'reading', emoji: '📖', label: 'Reading' }]));
      DB.saveEntries({}); reloadCfg(); logDate = T; loadDraft(); navigateTo('today');
      hnoteOpen('workout', T);
      ok('hnote: the sheet opens empty for today, with no Delete', sheetOn() && document.getElementById('hn-text').value === '' && !document.getElementById('hn-del') && /Workout · today/.test(document.getElementById('hnote-sheet').textContent));
      document.getElementById('hn-text').value = '  legs, 45 min  '; document.getElementById('hn-save').click();
      const en = DB.entry(T) || {};
      ok('hnote: Save keeps the note on the day, trimmed', en.hnotes && en.hnotes.workout === 'legs, 45 min', en);
      ok('hnote: …without ticking the habit', hBase(en, 'workout') === H_MISS);
      ok('hnote: …says so and closes', !sheetOn() && toasts.includes('📝 Note saved'));
      ok('hnote: …and is stamped for the sync merge, per habit (v281)', en.hnotesAt && +en.hnotesAt.workout > 0 && !(en.fieldAt && en.fieldAt.hnotes) && !!en.updatedAt, en);
      ok('hnote: the Log draft has it, and the chip shows a dot', hnoteGet(draft, 'workout') === 'legs, 45 min' && document.querySelector('#s-today [data-habit="workout"]').classList.contains('has-note'));
      ok('hnote: the chip tells you to hold for a note', /hold for a note/.test(document.querySelector('#s-today [data-habit="reading"]').title));
      hnoteOpen('workout', T);
      ok('hnote: reopening shows the note and a Delete', document.getElementById('hn-text').value === 'legs, 45 min' && !!document.getElementById('hn-del'));
      handleBack();
      ok('hnote: Back closes the sheet', !hnoteIsOpen());
      ok('hnote: saving the same text changes nothing', hnoteSave('workout', T, 'legs, 45 min') === false);
      hnoteSave('workout', T, 'x'.repeat(400));
      ok('hnote: a note is capped at 300 characters', DB.entry(T).hnotes.workout.length === 300);
      hnoteSave('workout', T, '   ');
      ok('hnote: an empty note deletes it, and the empty map goes too', !('hnotes' in DB.entry(T)));
      hnoteSave('reading', Y, 'ch 3 <img src=x onerror=alert(1)>');
      ok('hnote: a note on another day makes that day, and leaves the Log alone', hnoteGet(DB.entry(Y), 'reading').indexOf('ch 3') === 0 && logDate === T);
      ok('hnote: the CSV line names the habit', hnoteLine(DB.entry(Y)) === 'Reading: ch 3 <img src=x onerror=alert(1)>');
      ok('hnote: the CSV export has a habitNotes column', /'habitNotes'/.test(exportCSV.toString()));
      navigateTo('habits');
      const card = [...document.querySelectorAll('#s-habits .card')].find(c => c.querySelector('[data-hnote-edit="reading"]'));
      ok('hnote: each Habits card has a Note button', !!card && /Note/.test(card.querySelector('[data-hnote-edit]').textContent));
      ok('hnote: …and lists the recent notes, escaped', !!card.querySelector('.hab-note') && /ch 3/.test(card.querySelector('.hab-notes').textContent) && !card.querySelector('.hab-notes img'));
      card.querySelector('[data-hnote-edit="reading"]').click();
      ok('hnote: Note on a Habits card writes today\'s note', sheetOn() && _hn.key === 'reading' && _hn.day === T);
      document.getElementById('hn-text').value = 'ch 4'; document.getElementById('hn-save').click();
      ok('hnote: …saved, and the card now says Today\'s note', hnoteGet(DB.entry(T), 'reading') === 'ch 4' && /Today's note/.test(document.querySelector('#s-habits [data-hnote-edit="reading"]').textContent));
      hnoteOpen('reading', T); document.getElementById('hn-del').click();
      ok('hnote: Delete removes it and says so', !hnoteGet(DB.entry(T), 'reading') && toasts.includes('Note deleted'));
      hnoteOpen('reading', T); document.getElementById('hn-cancel').click();
      ok('hnote: Cancel closes without saving', !hnoteIsOpen() && !hnoteGet(DB.entry(T), 'reading'));
      navigateTo('history'); histDayOpen(Y);
      const hv = document.getElementById('s-history');
      ok('hnote: History shows the day\'s habit notes, escaped', /Reading/.test(hv.querySelector('.hd-hnotes').textContent) && /ch 3/.test(hv.querySelector('.hd-hnotes').textContent) && !hv.querySelector('.hd-hnotes img'));
      try { histDayClose(); } catch (e) {}
    } finally {
      hnoteClose(); window.toast = tSnap;
      if (eSnap != null) localStorage.setItem('dp.entries', eSnap); else localStorage.removeItem('dp.entries');
      if (hSnap != null) localStorage.setItem('dp.habitcfg', hSnap); else localStorage.removeItem('dp.habitcfg');
      reloadCfg(); logDate = ldSnap; loadDraft(); navigateTo('today');
    }
  }

  // ---- v276: the week can start on Sunday ----
  {
    const sSnap = localStorage.getItem('dp.settings'), eSnap = localStorage.getItem('dp.entries'), hSnap = localStorage.getItem('dp.habitcfg');
    const tdSnap = todayStr, spSnap = settingsPage, tSnap = window.toast;
    const toasts = []; window.toast = m => toasts.push(m);
    try {
      const s0 = DB.settings(); delete s0.weekStart; DB.saveSettings(s0);
      ok('week: Monday first by default', weekFirst() === 1 && weekStart('2026-11-25') === '2026-11-23' && weekStart('2026-11-29') === '2026-11-23' && isWeekEnd('2026-11-29'));
      ok('week: Monday first, a Mon/Sun schedule reads Mon, Sun', schedLabel({ days: [0, 1] }) === 'Mon, Sun');
      navigateTo('settings'); settingsPage = null; renderSettings();
      ok('week: Settings offers the switch', /Week starts on/.test(document.getElementById('s-settings').textContent) && /Monday · tap to switch to Sunday/.test(document.getElementById('s-settings').textContent));
      document.getElementById('set-weekstart').click();
      ok('week: one tap switches to Sunday, saved, and says what follows', DB.settings().weekStart === 0 && weekFirst() === 0 && toasts.some(m => /start on Sunday/.test(m)) && /Sunday · tap to switch to Monday/.test(document.getElementById('s-settings').textContent));
      ok('week: Sunday first — a Wednesday\'s week starts the Sunday before', weekStart('2026-11-25') === '2026-11-22' && weekStart('2026-11-29') === '2026-11-29' && weekStart('2026-11-28') === '2026-11-22');
      ok('week: …Saturday ends it', isWeekEnd('2026-11-28') && !isWeekEnd('2026-11-29'));
      ok('week: …letters, order and index follow', weekLetters().join('') === 'SMTWTFS' && weekOrder()[0] === 0 && wdIndex('2026-11-22') === 0 && wdIndex('2026-11-28') === 6);
      ok('week: …a Mon/Sun schedule reads Sun, Mon', schedLabel({ days: [0, 1] }) === 'Sun, Mon');
      _schedDraft = { key: 'x', mode: 'week', days: [], week: 3 };
      localStorage.setItem('dp.habitcfg', JSON.stringify([{ key: 'x', emoji: '🏃', label: 'Run', sched: { week: 3 } }])); reloadCfg();
      renderSchedEditor();
      ok('week: …the schedule sheet says Sunday to Saturday', /from Sunday to Saturday/.test(document.getElementById('sched-editor').textContent) && /by Saturday/.test(document.getElementById('sched-editor').textContent));
      _schedDraft = Object.assign(_schedDraft, { mode: 'days', days: [1] }); renderSchedEditor();
      ok('week: …and lists Sunday first', document.querySelector('#sched-editor .sched-day').dataset.schedDay === '0');
      schedEditorClose();
      const E = { '2026-11-22': { habits: { x: true } }, '2026-11-23': { habits: { x: true } }, '2026-11-24': { habits: { x: true } } };
      ok('week: a times-a-week habit counts Sunday in the new week', habitWeek('x', weekStart('2026-11-24'), E).done === 3);
      todayStr = d => d ? tdSnap(d) : '2026-11-22';
      ok('week: Fresh start comes on a Sunday', (freshLandmark() || {}).kind === 'week');
      const recent = {}; [1, 2, 3, 4, 5, 6].forEach(k => recent[addDays('2026-11-28', -k)] = 6);
      ok('week: the week recap fires on Saturday', /Your week/.test((logReminderCopy('2026-11-28', { logDays: 200, recent }) || {}).t || ''));
      ok('week: project weeks start on Sunday', pjWeekStartDate(0).getDay() === 0);
      navigateTo('settings'); renderSettings(); document.getElementById('set-weekstart').click();
      ok('week: and back to Monday', DB.settings().weekStart === 1 && weekFirst() === 1 && weekStart('2026-11-25') === '2026-11-23');
      todayStr = d => d ? tdSnap(d) : '2026-11-22';
      ok('week: Monday first, a Sunday is not a fresh start', freshLandmark() === null);
      ok('week: Monday first, the recap is Sunday\'s', !/Your week/.test((logReminderCopy('2026-11-28', { logDays: 200, recent }) || {}).t || '') && /Your week/.test((logReminderCopy('2026-11-29', { logDays: 200, recent: Object.assign({ '2026-11-28': 7 }, recent) }) || {}).t || ''));
      ok('week: project weeks start on Monday', pjWeekStartDate(0).getDay() === 1);
    } finally {
      todayStr = tdSnap; window.toast = tSnap; try { schedEditorClose(); } catch (e) {}
      if (sSnap != null) localStorage.setItem('dp.settings', sSnap); else localStorage.removeItem('dp.settings');
      if (eSnap != null) localStorage.setItem('dp.entries', eSnap); else localStorage.removeItem('dp.entries');
      if (hSnap != null) localStorage.setItem('dp.habitcfg', hSnap); else localStorage.removeItem('dp.habitcfg');
      reloadCfg(); settingsPage = spSnap; navigateTo('today');
    }
  }

  // ---- v277: memories on a day's page and in "On this day" ----
  {
    const dSnap = localStorage.getItem('dp.docs'), eSnap = localStorage.getItem('dp.entries');
    const tdSnap = todayStr, ldSnap = logDate, cSnap = window.confirm, tSnap = window.toast;
    const ob = document.getElementById('onboard'), obOn = !!(ob && ob.classList.contains('on'));
    window.toast = () => {}; if (ob) ob.classList.remove('on');   // onboarding swallows Back
    try {
      todayStr = d => d ? tdSnap(d) : '2026-11-28';
      const M1 = { id: 'm277a', kind: 'memory', title: 'Lake walk', date: '2025-11-28', place: '', people: [], tags: [], blocks: [], created: '2025-11-28', updated: '2025-11-28T10:00:00Z' };
      const M2 = { id: 'm277b', kind: 'memory', title: 'Dinner with Asha', date: '2025-11-28', place: '', people: [], tags: [], blocks: [], created: '2025-11-28', updated: '2025-11-28T20:00:00Z' };
      const M3 = { id: 'm277c', kind: 'memory', title: 'Other day', date: '2025-11-20', place: '', people: [], tags: [], blocks: [], created: '2025-11-20', updated: '' };
      localStorage.setItem('dp.docs', JSON.stringify([M1, M2, M3]));
      localStorage.setItem('dp.entries', JSON.stringify({ '2026-11-21': { mood: 7, journal: 'A good week ago' } }));
      ok('memday: memsOn picks that day only, newest first', memsOn('2025-11-28').map(m => m.id).join() === 'm277b,m277a' && memsOn('2025-11-21').length === 0);
      // the day page
      show('today'); dayOpen('2025-11-28');
      const sh = document.getElementById('s-history');
      ok('memday: a day with only memories is not "nothing logged"', !/Nothing was logged on this day/.test(sh.textContent));
      ok('memday: the day page lists both, and they open from there', /Memories from this day/.test(sh.textContent) && sh.querySelectorAll('.hd-mems [data-hday-mem]').length === 2 && !sh.querySelector('.hd-mems [data-memopen]'));
      localStorage.setItem('dp.docs', JSON.stringify([M1, M3])); dayOpen('2025-11-28');
      ok('memday: one memory reads "A memory from this day"', /A memory from this day/.test(sh.textContent) && /Lake walk/.test(sh.textContent));
      localStorage.setItem('dp.docs', JSON.stringify([M1, M2, M3])); show('today'); dayOpen('2025-11-28');
      ok('memday: opened from the Log, the day page goes back to the Log', /← Log/.test(sh.querySelector('[data-hday-back]').textContent));
      sh.querySelector('[data-hday-mem="m277a"]').click();
      const sm = document.getElementById('s-memories');
      ok('memday: tapping a card opens that memory', sm.classList.contains('on') && curMem === 'm277a' && /Lake walk/.test(sm.textContent));
      ok('memday: its back button names the day', sm.querySelector('[data-mem-back]').textContent.trim() === '← ' + prettyDate('2025-11-28'));
      sm.querySelector('[data-mem-back]').click();
      ok('memday: back returns to the day page, not the memories list', sh.classList.contains('on') && histDay === '2025-11-28' && curMem === null && /Memories from this day/.test(sh.textContent));
      ok('memday: …and the day page still goes back to the Log', /← Log/.test(sh.querySelector('[data-hday-back]').textContent));
      sh.querySelector('[data-hday-mem="m277b"]').click();
      handleBack();
      ok('memday: the phone\'s Back does the same', sh.classList.contains('on') && histDay === '2025-11-28' && curMem === null);
      sh.querySelector('[data-hday-mem="m277b"]').click();
      sm.querySelector('[data-mem-edit]').click();
      handleBack();
      ok('memday: Back while editing first leaves edit mode', sm.classList.contains('on') && curMem === 'm277b' && !memEdit);
      handleBack();
      ok('memday: …then returns to the day', sh.classList.contains('on') && histDay === '2025-11-28');
      // leaving another way forgets the way back
      sh.querySelector('[data-hday-mem="m277a"]').click();
      show('today');
      ok('memday: going elsewhere forgets "back to the day"', _memFromDay === null);
      curMem = 'm277a'; memEdit = false; show('memories');
      ok('memday: …so the memory goes back to All memories again', sm.querySelector('[data-mem-back]').textContent.trim() === '← All memories');
      sm.querySelector('[data-mem-back]').click();
      ok('memday: the memories list still opens memories itself', new Set([...sm.querySelectorAll('[data-memopen]')].map(b => b.dataset.memopen)).size === 3 && ![...sm.querySelectorAll('.mem-card')].some(b => b.hasAttribute('1') || b.hasAttribute('2')));
      // delete from a page opened from the day
      show('today'); dayOpen('2025-11-28'); sh.querySelector('[data-hday-mem="m277b"]').click();
      window.confirm = () => true;
      sm.querySelector('[data-mem-del]') ? sm.querySelector('[data-mem-del]').click() : (sm.querySelector('[data-mem-edit]').click(), sm.querySelector('[data-mem-del]').click());
      ok('memday: deleting it returns to the day, which now lists one', sh.classList.contains('on') && memsOn('2025-11-28').length === 1 && /A memory from this day/.test(sh.textContent));
      // On this day on the Log
      localStorage.setItem('dp.docs', JSON.stringify([M1, M2, M3]));
      logDate = todayStr(); const tb = throwbackHTML(), box = document.createElement('div'); box.innerHTML = tb;
      const yr = box.querySelector('[data-throwback="2025-11-28"]');
      ok('memday: On this day shows a year ago for a day with only memories', !!yr && /A year ago/.test(yr.textContent));
      ok('memday: …with the memory\'s title and how many more', /Dinner with Asha/.test(yr.textContent) && /\+1/.test(yr.querySelector('.otd-mem').textContent));
      ok('memday: …and the week-ago entry still shows, without a memory line', !!box.querySelector('[data-throwback="2026-11-21"]') && !box.querySelector('[data-throwback="2026-11-21"] .otd-mem'));
      localStorage.setItem('dp.docs', JSON.stringify([M3])); box.innerHTML = throwbackHTML();
      ok('memday: no memory, no entry, no card', !box.querySelector('[data-throwback="2025-11-28"]'));
    } finally {
      if (obOn) ob.classList.add('on');
      todayStr = tdSnap; logDate = ldSnap; window.confirm = cSnap; window.toast = tSnap; _memFromDay = null; curMem = null; memEdit = false; histDay = null;
      if (dSnap != null) localStorage.setItem('dp.docs', dSnap); else localStorage.removeItem('dp.docs');
      if (eSnap != null) localStorage.setItem('dp.entries', eSnap); else localStorage.removeItem('dp.entries');
      navigateTo('today');
    }
  }

  // ---- v277: settings-like stores sync by their own change time (dp.cfgAt) ----
  {
    const keys = ['dp.habitcfg', 'dp.navcfg', 'dp.cfgAt', 'dp.touched', 'dp.settings'];
    const snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const fSnap = window.fetch, sent = [], tSnap = window.toast;
    window.fetch = (u, o) => { try { sent.push(JSON.parse(o.body)); } catch (e) {} return Promise.resolve({ ok: true }); };
    window.toast = () => {};
    try {
      const st0 = DB.settings(); delete st0.syncUrl; DB.saveSettings(st0);
      localStorage.removeItem('dp.cfgAt');
      const base = habitCfg().map(h => Object.assign({}, h));
      saveHabitCfg(base.map((h, i) => i ? h : Object.assign({}, h, { label: 'Before link' })));
      ok('cfgAt: no sync link, no stamp (a new phone\'s choices never outrank the Sheet)', !('habitcfg' in listMeta('dp.cfgAt')));
      const st = DB.settings(); st.syncUrl = 'https://example.invalid/exec'; DB.saveSettings(st);
      const renamed = habitCfg().map((h, i) => i ? h : Object.assign({}, h, { label: 'Renamed here' }));
      saveHabitCfg(renamed);
      const ls = +listMeta('dp.cfgAt').habitcfg;
      ok('cfgAt: linked, a change is stamped', ls > 0 && Math.abs(ls - Date.now()) < 5000);
      localStorage.setItem('dp.cfgAt', JSON.stringify({ habitcfg: ls - 777 })); saveHabitCfg(renamed);
      ok('cfgAt: saving the same copy again keeps the stamp', +listMeta('dp.cfgAt').habitcfg === ls - 777);
      localStorage.setItem('dp.cfgAt', JSON.stringify({ habitcfg: ls }));
      // the bug: the other phone changed SOMETHING later (newer touched), its habit list earlier
      const older = base.map((h, i) => i ? h : Object.assign({}, h, { label: 'Old name' }));
      localStorage.setItem('dp.touched', String(ls + 10));
      sent.length = 0;
      applyRemoteState({ touched: ls + 60000, habitcfg: older, cfgAt: { habitcfg: ls - 60000 } });
      flushPush && flushPush();
      ok('cfgAt: a habit renamed here survives the other phone\'s later, unrelated change', habitCfg()[0].label === 'Renamed here');
      ok('cfgAt: …and this phone sends its newer copy back, with its stamp', sent.some(p => p.habitcfg && p.habitcfg[0].label === 'Renamed here' && +objOf(p.cfgAt).habitcfg === ls));
      // the other phone changed it later: taken, with its stamp
      const theirs = base.map((h, i) => i ? h : Object.assign({}, h, { label: 'Their newer name' }));
      applyRemoteState({ touched: ls + 90000, habitcfg: theirs, cfgAt: { habitcfg: ls + 80000 } });
      ok('cfgAt: a newer change on the other phone is taken', habitCfg()[0].label === 'Their newer name' && +listMeta('dp.cfgAt').habitcfg === ls + 80000);
      // a store the other phone never stamped (but this one did) stays
      localStorage.setItem('dp.cfgAt', JSON.stringify({ habitcfg: ls + 80000 }));
      applyRemoteState({ touched: ls + 99000, habitcfg: older, cfgAt: {} });
      ok('cfgAt: a stamped copy here beats an unstamped one from a newer app', habitCfg()[0].label === 'Their newer name');
      // an older app's state: no cfgAt at all
      localStorage.setItem('dp.touched', String(ls + 100000));
      applyRemoteState({ touched: ls + 120000, habitcfg: older });
      ok('cfgAt: an older app\'s copy saved after this phone\'s change is taken (the old rule)', habitCfg()[0].label === 'Old name');
      saveHabitCfg(renamed); const ls2 = +listMeta('dp.cfgAt').habitcfg;
      localStorage.setItem('dp.touched', String(ls2 - 50000));
      applyRemoteState({ touched: ls2 - 1000, habitcfg: older });
      ok('cfgAt: …but not one saved before this phone changed it', habitCfg()[0].label === 'Renamed here');
      // neither phone has stamped a store: the old whole-state rule
      localStorage.setItem('dp.cfgAt', '{}');
      const nav0 = navCfg(), navR = nav0.map((n, i) => i ? n : Object.assign({}, n, { label: 'Remote tab' }));
      localStorage.setItem('dp.touched', String(ls2));
      applyRemoteState({ touched: ls2 + 5000, navcfg: navR, cfgAt: {} });
      ok('cfgAt: unstamped on both sides, the phone that changed anything later still gives it', navCfg()[0].label === 'Remote tab');
      localStorage.setItem('dp.navcfg', JSON.stringify(nav0)); localStorage.setItem('dp.touched', String(ls2 + 99999));
      applyRemoteState({ touched: ls2 + 6000, navcfg: navR, cfgAt: {} });
      ok('cfgAt: …and an older one does not', navCfg()[0].label === nav0[0].label);
      // the push carries the stamps; a backup restore stamps what it changed at the backup's time
      sent.length = 0; pushState(true);
      ok('cfgAt: every push carries dp.cfgAt', sent.length && 'cfgAt' in sent[sent.length - 1]);
      ok('cfgAt: dp.cfgAt is per device, not in backups', BACKUP_EXCLUDED.includes('cfgAt'));
      localStorage.setItem('dp.cfgAt', JSON.stringify({ habitcfg: 5, navcfg: 7 }));
      const before = cfgRaw();
      localStorage.setItem('dp.habitcfg', JSON.stringify(older));
      cfgRestored(before, 1000);
      ok('cfgRestored: a store the restore changed is stamped at the backup\'s time; others keep theirs', listMeta('dp.cfgAt').habitcfg === 1000 && listMeta('dp.cfgAt').navcfg === 7);
      const before2 = cfgRaw(); localStorage.setItem('dp.habitcfg', JSON.stringify(renamed));
      cfgRestored(before2, 2000, { cfg: { habitcfg: 1500 } });
      ok('cfgRestored: …at the time it last changed in the backup, when the file says', listMeta('dp.cfgAt').habitcfg === 1500);
      const before3 = cfgRaw(); localStorage.setItem('dp.habitcfg', JSON.stringify(older));
      cfgRestored(before3, 2000, { cfg: { habitcfg: 9e15 } });
      ok('cfgRestored: …never later than the backup itself', listMeta('dp.cfgAt').habitcfg === 2000);
    } finally {
      window.fetch = fSnap; window.toast = tSnap;
      keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
      reloadCfg(); renderNav();
    }
  }

  // ---- v279: one cached date formatter per option set (History was slow with years of data) ----
  {
    const OPTS = [{ weekday: 'short', month: 'short', day: 'numeric' }, { month: 'short', day: 'numeric', year: 'numeric' }, { month: 'short', day: 'numeric' },
      { month: 'long', year: 'numeric' }, { month: 'long' }, { day: 'numeric', month: 'long', year: 'numeric' }, { weekday: 'long' }, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' },
      { day: 'numeric', month: 'short', year: 'numeric' }, { weekday: 'short' }, { month: 'short', day: 'numeric', year: undefined }];
    let bad = 0, n = 0;
    for (let i = 0; i < 800; i += 7) {
      const d = new Date(new Date('2024-01-01T00:00:00').getTime() + i * 864e5 + (i % 3) * 36e5);
      OPTS.forEach(o => { n++; if (fmtDate(d, o) !== d.toLocaleDateString(undefined, o)) bad++; if (fmtDate(d, o, 'en') !== d.toLocaleDateString('en', o)) bad++; });
    }
    ok('fmtDate: the same text as toLocaleDateString, ' + n * 2 + ' dates × options', bad === 0, bad);
    ok('fmtDate: an invalid date still reads "Invalid Date", never throws', fmtDate(new Date('x'), OPTS[0]) === new Date('x').toLocaleDateString(undefined, OPTS[0]) && prettyDate('not a day') === new Date('not a dayT00:00:00').toLocaleDateString(undefined, OPTS[0]));
    ok('fmtDate: not a Date at all is handled the same way', fmtDate(null, OPTS[0]) === new Date(NaN).toLocaleDateString(undefined, OPTS[0]));
    ok('fmtDate: prettyDate / shortDate / longDate unchanged', prettyDate('2026-11-28') === new Date('2026-11-28T00:00:00').toLocaleDateString(undefined, OPTS[0])
      && longDate('2026-11-28') === new Date('2026-11-28T12:00:00').toLocaleDateString(undefined, OPTS[5]) && weekdayLong('2026-11-28') === new Date('2026-11-28T12:00:00').toLocaleDateString(undefined, OPTS[6]));
    ok('fmtDate: one formatter per option set, reused', (() => { const k = _dtf.size; prettyDate('2026-01-01'); prettyDate('2026-01-02'); return _dtf.size === k; })());
  }

  // ---- v279: the faster week streak and gap model give the same answers as before ----
  {
    const tlSnap = localStorage.getItem('dp.timelog'), tdSnap = todayStr;
    try {
      // the old weekStreak: bucket every logged day, then walk the buckets
      const oldWeekStreak = e => {
        const map = {}; weekBuckets(e).forEach(b => { map[b.start] = b; });
        const thisW = weekStart(todayStr()), cur = map[thisW] || { start: thisW, days: 0, ok: false };
        let n = 0, w = addDays(thisW, -7); while (map[w] && map[w].ok) { n++; w = addDays(w, -7); }
        return { streak: n, current: cur, live: n + (cur.ok ? 1 : 0), min: WEEK_MIN, weekStart: thisW };
      };
      let s32 = 7; const rnd = () => { s32 = (s32 * 1103515245 + 12345) & 0x7fffffff; return s32 / 0x7fffffff; };
      let bad = 0, runs = 0, longest = 0;
      for (let r = 0; r < 60; r++) {
        const e = {}, dens = 0.3 + rnd() * 0.7, span = 20 + Math.floor(rnd() * 400);
        for (let i = 0; i < span; i++) { if (rnd() < dens) e[addDays(tdSnap(), -i)] = rnd() < 0.1 ? { habits: {} } : { mood: 1 + Math.floor(rnd() * 10) }; }
        if (rnd() < 0.2) e[''] = { mood: 5 };
        const a = JSON.stringify(weekStreak(e)), b = JSON.stringify(oldWeekStreak(e)); runs++; if (a !== b) bad++;
        longest = Math.max(longest, weekStreak(e).streak);
      }
      ok('perf: weekStreak walks back and gives what bucketing gave, ' + runs + ' random logs (longest ' + longest + ' weeks)', bad === 0 && longest > 3, bad);
      // the old gap model: every block, every day of the look-back
      const oldGapModel = dateStr => {
        const blank = () => ({ mins: Array.from({ length: GAP_SLOTS }, () => ({})), days: Array.from({ length: GAP_SLOTS }, () => ({})), sample: Array.from({ length: GAP_SLOTS }, () => ({})) });
        const same = blank(), all = blank(), wantWeekend = gapIsWeekend(dateStr), log = DB.timelog().filter(s => s.end != null);
        for (let i = 1; i <= GAP_LOOKBACK; i++) {
          const ds = addDays(dateStr, -i), b0 = dayStartMs(ds), b1 = dayEndMs(ds), targets = gapIsWeekend(ds) === wantWeekend ? [all, same] : [all];
          log.forEach(s => { const a = Math.max(s.start, b0), b = Math.min(s.end, b1); if (b <= a) return;
            const k0 = Math.floor((a - b0) / GAP_SLOT_MS), k1 = Math.ceil((b - b0) / GAP_SLOT_MS);
            for (let k = k0; k < k1 && k < GAP_SLOTS; k++) { const ka = b0 + k * GAP_SLOT_MS, ov = Math.min(b, ka + GAP_SLOT_MS) - Math.max(a, ka); if (ov <= 0) continue;
              targets.forEach(m => { m.mins[k][s.act] = (m.mins[k][s.act] || 0) + ov; (m.days[k][s.act] = m.days[k][s.act] || {})[ds] = 1; m.sample[k][ds] = 1; }); } });
        }
        return { same, all, wantWeekend };
      };
      const oldHist = dateStr => { const log = DB.timelog().filter(s => s.end != null); if (!log.length) return 0; const days = {};
        for (let i = 1; i <= GAP_LOOKBACK; i++) { const ds = addDays(dateStr, -i), b0 = dayStartMs(ds), b1 = dayEndMs(ds); if (log.some(s => s.end > b0 && s.start < b1)) days[ds] = 1; }
        return Object.keys(days).length; };
      const T = tdSnap(), TL = [];
      for (let i = 0; i < 160; i += 1 + Math.floor(rnd() * 2)) {
        const d0 = dayStartMs(addDays(T, -i));
        TL.push({ id: 'g' + i + 'a', act: 'work', start: d0 + 9 * 36e5, end: d0 + 12.5 * 36e5, upd: 1 });
        TL.push({ id: 'g' + i + 'b', act: 'sleep', start: d0 + 22.5 * 36e5, end: d0 + 31 * 36e5, upd: 1 });   // across midnight
        if (i % 5 === 0) TL.push({ id: 'g' + i + 'c', act: 'learn', start: d0 - 40 * 36e5, end: d0 + 2 * 36e5, upd: 1 });   // two days long
      }
      TL.push({ id: 'run', act: 'work', start: Date.now() - 36e5, end: null, upd: 1 });
      localStorage.setItem('dp.timelog', JSON.stringify(TL));
      const same = [T, addDays(T, -3), addDays(T, -40), addDays(T, -95)].every(d => canonJSON(gapModel(d)) === canonJSON(oldGapModel(d)) && gapHistoryDays(d) === oldHist(d));
      ok('perf: the gap model reads only its window and finds the same gaps', same && gapHistoryDays(T) > 40);
      localStorage.setItem('dp.timelog', '[]');
      ok('perf: no blocks, no history', gapHistoryDays(T) === 0 && oldHist(T) === 0);
    } finally {
      if (tlSnap != null) localStorage.setItem('dp.timelog', tlSnap); else localStorage.removeItem('dp.timelog');
    }
  }

  // ---- v281: streak answers are kept until the entries, the day or the week start change ----
  {
    const eSnap = localStorage.getItem('dp.entries'), sSnap = localStorage.getItem('dp.settings');
    try {
      const t = todayStr(), e0 = {};
      for (let i = 1; i <= 20; i++) e0[addDays(t, -i)] = { mood: 6, journal: 'x' };
      DB.saveEntries(e0);
      const a = weekStreak(), b = weekStreak();
      ok('v281 weekStreak: a second call returns the kept answer, equal to a fresh walk', a === b && JSON.stringify(a) === JSON.stringify(weekStreakOf(DB.entriesRO())));
      ok('v281 loggedStreak counts back from yesterday', loggedStreak() === 20, loggedStreak());
      const e1 = DB.entries(); e1[t] = { mood: 7, journal: 'today' }; DB.saveEntries(e1);
      ok('v281 loggedStreak: saving today is seen at once', loggedStreak() === 21, loggedStreak());
      const e2 = DB.entries(); delete e2[addDays(t, -3)]; DB.saveEntries(e2);
      ok('v281 loggedStreak: a removed day breaks the run at once', loggedStreak() === 3, loggedStreak());
      ok('v281 weekStreak: matches a fresh walk after the entries change', JSON.stringify(weekStreak()) === JSON.stringify(weekStreakOf(DB.entriesRO())));
      const st = DB.settings(), w1 = weekStreak().weekStart; st.weekStart = st.weekStart === 0 ? 1 : 0; DB.saveSettings(st);
      const w2 = weekStreak().weekStart;
      ok('v281 weekStreak: changing the week start is seen at once', w1 !== w2 && w2 === weekStart(t), [w1, w2]);
    } finally {
      if (eSnap == null) localStorage.removeItem('dp.entries'); else localStorage.setItem('dp.entries', eSnap);
      if (sSnap == null) localStorage.removeItem('dp.settings'); else localStorage.setItem('dp.settings', sSnap);
      try { reloadCfg(); } catch (e) {}
    }
  }

  // ---- v281: Your year ----
  {
    const eSnap = localStorage.getItem('dp.entries'), hSnap = localStorage.getItem('dp.habitcfg'), seenSnap = localStorage.getItem('dp.yrSeen');
    try {
      localStorage.setItem('dp.habitcfg', JSON.stringify([{ key: 'workout', emoji: '💪', label: 'Workout' }, { key: 'reading', emoji: '📖', label: 'Reading' }]));
      reloadCfg();
      const e = {};
      // 2024: 20 days logged in March; 2025: Jan 1–30 in a row, plus 10 days in June
      for (let i = 1; i <= 20; i++) e['2024-03-' + String(i).padStart(2, '0')] = { mood: 5, journal: 'old year', sleepHours: 7 };
      for (let i = 1; i <= 30; i++) e['2025-01-' + String(i).padStart(2, '0')] = { mood: 4, journal: 'cold #work day', habits: { workout: true }, sleepHours: 6 };
      for (let i = 1; i <= 10; i++) e['2025-06-' + String(i).padStart(2, '0')] = { mood: 8, journal: 'summer #work #trip', habits: { reading: true }, sleepHours: 8 };
      e['2025-06-05'] = { mood: 9, journal: 'The best day of the year, by far.\n\nFrom my old sheets:\n- Food: dosa', habits: { reading: true } };
      e['2025-09-01'] = { mood: 9, journal: 'short' };   // same top mood, fewer own words
      e['2023-05-01'] = { mood: 6, journal: 'too few days for a year' };
      DB.saveEntries(e);
      ok('yr: only years with 14+ days logged by hand are offered, newest first', JSON.stringify(yrYears()) === '["2025","2024"]', yrYears());
      const r = yearReview('2025');
      ok('yr: days logged, coverage and the longest run inside the year', r.logged === 41 && r.best === 30 && r.coverage === Math.round(41 / 365 * 100) && !r.partial, r);
      ok('yr: months carry their mood average; best and hardest month need 3 rated days', r.months[0].mood === 4 && r.months[5].logged === 10 && r.bestM.m === 6 && r.worstM.m === 1, [r.months[0], r.bestM, r.worstM]);
      ok('yr: habits ranked by days done', r.habitRows[0].key === 'workout' && r.habitRows[0].done === 30 && r.habitRows[1].done === 10, r.habitRows);
      ok('yr: top tags counted per day', r.topTags[0].t === '#work' && r.topTags[0].n === 39 && r.topTags[1].t === '#trip', r.topTags);
      ok('yr: the best day is the top mood with the most of your own words, quoted without the imported block', r.bestDay === '2025-06-05' && /best day of the year/.test(r.quote) && !/old sheets|dosa/.test(r.quote), [r.bestDay, r.quote]);
      const cards = yrCards(r, yearReview('2024'));
      ok('yr: six cards, ending with the year before', cards.length === 6 && cards[0].t === 'Your 2025' && cards[5].t === 'vs 2024' && /20 → <b>41<\/b>/.test(cards[5].body), cards.map(c => c.t));
      ok('yr: a year with too little before it has no comparison card', yrCards(yearReview('2024'), null).every(c => !/^vs /.test(c.t)));
      yrOpen('2025');
      const deck = () => document.getElementById('yrdeck');
      ok('yr: the deck opens on the first card (and marks 2025 seen only while the Log offers it)', deck().classList.contains('on') && /Your 2025/.test(deck().textContent) && /^2025[pf]?$/.test(localStorage.getItem('dp.yrSeen') || '') === (yrFresh() === '2025'));
      deck().querySelector('[data-yr-step="1"]').click();
      ok('yr: Next goes to month by month', /Month by month/.test(deck().textContent) && deck().querySelectorAll('.yr-m').length === 12);
      deck().querySelector('[data-yr-go="2024"]').click();
      ok('yr: the arrow moves to the earlier year, back on card one', /Your 2024/.test(deck().textContent));
      ok('yr: the deck offers a share card of the year', !!deck().querySelector('[data-yr-share="2024"]'));
      ok('yr: the share sheet has a My year card', CARD_KINDS.some(c => c.k === 'year'));
      document.getElementById('yr-close').click();
      ok('yr: close hides it', !deck().classList.contains('on'));
      ok('yr: Stats offers the newest year', /Your 20(25|26)/.test(yearCardHTML()) || /Your 2025/.test(yearCardHTML()), yearCardHTML().slice(0, 200));
    } finally {
      [['dp.entries', eSnap], ['dp.habitcfg', hSnap], ['dp.yrSeen', seenSnap]].forEach(([k, v]) => { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); });
      try { reloadCfg(); } catch (e) {}
      const d = document.getElementById('yrdeck'); if (d) d.remove();
    }
  }

  // ---- v281: audit fixes (CSV import, settings stamps, lock clock, weekly memo) ----
  {
    const eSnap = localStorage.getItem('dp.entries'), hSnap = localStorage.getItem('dp.habitcfg'), sSnap = localStorage.getItem('dp.settings'), aSnap = localStorage.getItem('dp.cfgAt');
    try {
      const T = entriesFromCSV('date,notes,income,sleep\n2026-07-01,"sleep <6h, mood >7 today",1234,7\n2026-07-02,A <- B -> C &amp; D,"10,000","7,5"\n');
      ok('v281 csv: a sheet keeps text between < and >, and &amp; as written', T.days['2026-07-01'].journal === 'sleep <6h, mood >7 today' && T.days['2026-07-02'].journal === 'A <- B -> C &amp; D', T.days);
      ok('v281 csv: thousands separators are thousands, a decimal comma is still a decimal', T.days['2026-07-02'].income === 10000 && T.days['2026-07-01'].income === 1234 && T.days['2026-07-02'].sleepHours === 7.5, T.days['2026-07-02']);
      const Dl = entriesFromCSV('full_date,date,weekday,time,mood,activities,note_title,note\n2026-07-03,Jul 3,Friday,21:10,good,,,"a<br>b &amp; c"\n');
      ok('v281 csv: a Daylio note still turns <br> into a line and decodes &amp;', Dl.days['2026-07-03'].journal === 'a\nb & c', Dl.days['2026-07-03']);
      const US = entriesFromCSV('date,mood\n11/20/2026,7\n11/05/2026,6\n');
      ok('v281 csv: a second part above 12 makes the whole file month/day', US.dateOrder === 'mdy' && US.days['2026-11-20'] && US.days['2026-11-05'] && !US.days['2026-05-11'] && US.bad === 0, Object.keys(US.days));
      const EU = entriesFromCSV('date,mood\n20/11/2026,7\n05/11/2026,6\n');
      ok('v281 csv: a first part above 12 makes it day/month', EU.dateOrder === 'dmy' && EU.days['2026-11-05'] && !EU.dateAsk, Object.keys(EU.days));
      const AMB = entriesFromCSV('date,mood\n05/11/2026,7\n');
      ok('v281 csv: an ambiguous file reads day/month and asks', AMB.dateAsk && AMB.days['2026-11-05'], AMB);
      const AMB2 = entriesFromCSV('date,mood\n05/11/2026,7\n', { order: 'mdy' });
      ok('v281 csv: …and month/day when switched', AMB2.days['2026-05-11'] && AMB2.dateOrder === 'mdy' && AMB2.dateAsk, Object.keys(AMB2.days));
      // A Daylio export opened and saved again in a US spreadsheet: full_date becomes month/day/year.
      const DUS = entriesFromCSV('full_date,date,weekday,time,mood,activities,note_title,note\n3/25/2026,March 25,Wednesday,21:10,good,,,late\n3/9/2026,March 9,Monday,20:00,bad,,,early\n');
      ok('csv: a Daylio file saved again as month/day keeps its days (9 March stays 9 March)', DUS.dateOrder === 'mdy' && DUS.days['2026-03-25'] && DUS.days['2026-03-09'] && !DUS.days['2026-09-03'] && DUS.bad === 0, Object.keys(DUS.days));
      const DAMB = entriesFromCSV('full_date,date,weekday,time,mood,activities,note_title,note\n3/9/2026,March 9,Monday,20:00,bad,,,x\n');
      const DAMB2 = entriesFromCSV('full_date,date,weekday,time,mood,activities,note_title,note\n3/9/2026,March 9,Monday,20:00,bad,,,x\n', { order: 'mdy' });
      ok('csv: …an unclear Daylio date asks, and the switch stays after use', DAMB.dateAsk && DAMB2.dateAsk && DAMB2.days['2026-03-09'], [DAMB.dateAsk, DAMB2.dateAsk, Object.keys(DAMB2.days)]);
      const DT = entriesFromCSV('full_date,date,weekday,time,mood,activities,note_title,note\n2026-07-04,Jul 4,Saturday,21:10,good,,Trip to the sea 🌊,\n2026-07-05,Jul 5,Sunday,20:00,meh,,"நல்ல நாள், வீடு",""\n');
      ok('csv: a Daylio entry with a title and no note keeps the title', DT.days['2026-07-04'] && DT.days['2026-07-04'].journal === 'Trip to the sea 🌊' && DT.days['2026-07-05'] && DT.days['2026-07-05'].journal === 'நல்ல நாள், வீடு', DT.days);
      const SEMI = entriesFromCSV('date;mood;sleep;notes\r\n01.07.2026;7;7,5;"hello; world, again"\r\n14.07.2026;6;8;"line one\nline two"\r\n');
      ok('csv: a file with ; between the columns and 7,5 as a number is read', SEMI.days && SEMI.days['2026-07-01'] && SEMI.days['2026-07-01'].sleepHours === 7.5 && SEMI.days['2026-07-01'].journal === 'hello; world, again' && SEMI.days['2026-07-14'].journal === 'line one\nline two', SEMI);
      const DSEMI = entriesFromCSV('full_date;date;weekday;time;mood;activities;note_title;note\n2026-07-04;Jul 4;Saturday;21:10;good;family | walking;;"a, b"\n');
      ok('csv: …a Daylio file saved that way too', DSEMI.kind === 'daylio' && DSEMI.days['2026-07-04'].mood === 7 && /^a, b/.test(DSEMI.days['2026-07-04'].journal), DSEMI);
      const TAB = entriesFromCSV('date\tmood\n2026-07-04\t8\n2026-07-05\t6\n');
      ok('csv: …and one with tabs', TAB.days && TAB.days['2026-07-04'].mood === 8, TAB);
      ok('csv: a comma file with ; in its text stays a comma file', csvParse('date,notes\n2026-07-04,a; b; c\n')[1].join('|') === '2026-07-04|a; b; c' && csvParse('notes; more\nplain line, with comma\n')[1].length === 2, [csvParse('notes; more\nplain line, with comma\n')]);
      const LOW = entriesFromCSV('date,mood\n2026-07-01,3\n2026-07-02,5\n');
      ok('v281 csv: an all-1-to-5 mood column is spread, and says so', LOW.canSpread && LOW.fiveScale && LOW.days['2026-07-02'].mood === 10, LOW);
      const LOW2 = entriesFromCSV('date,mood\n2026-07-01,3\n2026-07-02,5\n', { noSpread: true });
      ok('v281 csv: …and kept as written when switched off', !LOW2.fiveScale && LOW2.days['2026-07-02'].mood === 5 && LOW2.days['2026-07-01'].mood === 3, LOW2.days);
      navigateTo('settings'); settingsPage = 'data';
      _csvImp = Object.assign({ name: 'low.csv', text: 'date,mood\n2026-07-01,3\n2026-07-02,5\n', opts: {} }, LOW); renderSettings();
      const sw = document.querySelector('[data-csvi-opt="noSpread"]');
      ok('v281 csv: the preview names the 1–5 reading with a switch', !!sw && /read as a 1–5 scale/.test(document.getElementById('s-settings').textContent));
      sw.click();
      ok('v281 csv: the switch re-reads the file out of 10', _csvImp && _csvImp.days['2026-07-02'].mood === 5 && !!document.querySelector('[data-csvi-opt="spread"]'), _csvImp && _csvImp.days);
      _csvImp = null; renderSettings();

      // settings stamps never go backwards on a phone whose clock runs behind
      const st = DB.settings(); st.syncUrl = 'https://example.invalid/exec'; DB.saveSettings(st);
      const future = Date.now() + 60000; localStorage.setItem('dp.cfgAt', JSON.stringify({ habitcfg: future }));
      const hc = habitCfg(); hc[0] = Object.assign({}, hc[0], { label: (hc[0].label || 'x') + ' renamed' }); saveHabitCfg(hc);
      ok('v281 cfgSave: a stamp is max(now, last + 1)', +listMeta('dp.cfgAt').habitcfg === future + 1, listMeta('dp.cfgAt'));

      // weekly counts follow a goal added to the habit
      localStorage.setItem('dp.habitcfg', JSON.stringify([{ key: 'water', emoji: '💧', label: 'Water' }])); reloadCfg();
      const wsk = weekStart(todayStr()), ew = {}; ew[wsk] = { habits: { water: 3 } }; ew[addDays(wsk, 1)] = { habits: { water: 3 } }; DB.saveEntries(ew);
      const wBefore = habitWeek('water', wsk).done;
      saveHabitCfg([{ key: 'water', emoji: '💧', label: 'Water', goal: { n: 8, cmp: 'atleast', unit: 'glasses' } }]);
      const wAfter = habitWeek('water', wsk).done;
      ok('v281 habitWeek: adding a goal is counted at once, not after the next save', wBefore === 2 && wAfter === 0, [wBefore, wAfter]);

      // the lock: a clock set back while away asks for the PIN
      const oOn = window.lockOn, oShow = window.lockShow, oHide = window.lockHide; let shown = '', hid = 0;
      try {
        window.lockOn = () => true; window.lockShow = m => { shown = m; }; window.lockHide = () => { hid++; };
        _lk = { mode: 'unlock', soft: true }; _lockAway = Date.now() + 3600000; lockBack();
        ok('v281 lock: coming back to a clock earlier than when it left does not skip the PIN', hid === 0 && _lk.soft === false, [hid, _lk]);
        _lk = { mode: 'none' }; _lockAway = Date.now() + 3600000; shown = ''; lockBack();
        ok('v281 lock: …and shows the keypad when it was closed', shown === 'unlock', shown);
        _lk = { mode: 'unlock', soft: true }; _lockAway = Date.now() - 1000; hid = 0; lockBack();
        ok('v281 lock: a short real absence still opens without the PIN', hid === 1, hid);
      } finally { window.lockOn = oOn; window.lockShow = oShow; window.lockHide = oHide; _lk = null; _lockAway = 0; try { lockRender && 0; } catch (e) {} }
    } finally {
      [['dp.entries', eSnap], ['dp.habitcfg', hSnap], ['dp.settings', sSnap], ['dp.cfgAt', aSnap]].forEach(([k, v]) => { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); });
      try { reloadCfg(); } catch (e) {}
    }
  }

  // ---- audit 4: CSV import with odd and hostile files ----
  {
    const hSnap = localStorage.getItem('dp.habitcfg');
    try {
      localStorage.setItem('dp.habitcfg', JSON.stringify([{ key: 'workout', emoji: '💪', label: 'Workout' }, { key: 'reading', emoji: '📚', label: 'Reading' }])); reloadCfg();
      // BOM, CRLF, a quoted newline, an empty column, a duplicate date: the plain cases still hold
      const A = entriesFromCSV('﻿date,mood,,notes\r\n2026-07-01,7,,"line one\r\nline two"\r\n2026-07-01,9,,second\r\n');
      ok('audit 4 csv: BOM + CRLF + quoted newline + empty column + a repeated date read as one day', !A.error && A.days['2026-07-01'].mood === 8 && A.days['2026-07-01'].journal === 'line one\nline two\n\nsecond' && A.bad === 0, A);
      // a "Day" column of weekday names before the "Date" column
      const D = entriesFromCSV('Day,Date,Mood\nMonday,2026-11-23,7\nTuesday,2026-11-24,6\n');
      ok('audit 4 csv: a weekday "Day" column before "Date" does not hide the dates', !D.error && D.days['2026-11-23'] && D.days['2026-11-23'].mood === 7 && D.days['2026-11-24'] && D.bad === 0, D);
      const D2 = entriesFromCSV('Date,Day,Mood\n2026-11-23,Monday,7\n');
      ok('audit 4 csv: …and the usual order still works', !D2.error && D2.days['2026-11-23'].mood === 7, D2);
      // a quote inside an unquoted cell is a character, not the start of a quoted cell
      const Q = entriesFromCSV('date,notes,mood\n2026-07-01,my 5" screen cracked,6\n2026-07-02,fine,7\n2026-07-03,"quoted, with comma",8\n');
      ok('audit 4 csv: a stray quote mid-cell does not swallow the rest of the file', !Q.error && Q.days['2026-07-01'] && Q.days['2026-07-01'].journal === 'my 5" screen cracked' && Q.days['2026-07-01'].mood === 6
        && Q.days['2026-07-02'] && Q.days['2026-07-02'].mood === 7 && Q.days['2026-07-03'] && Q.days['2026-07-03'].journal === 'quoted, with comma', Q.days);
      ok('audit 4 csv: csvParse keeps a mid-cell quote and still reads "" inside quotes', JSON.stringify(csvParse('a,b"c,"d ""e"""\n')) === JSON.stringify([['a', 'b"c', 'd "e"']]), csvParse('a,b"c,"d ""e"""\n'));
      // Daylio: entities decoded once, numeric ones too
      const E = entriesFromCSV('full_date,date,weekday,time,mood,activities,note_title,note\n2026-07-03,Jul 3,Friday,21:10,good,,,"I typed &amp;lt;3 &#8217;ok&#x2019; &amp;amp;"\n');
      ok('audit 4 csv: a Daylio note decodes each entity once (&amp;lt; stays &lt;), numeric ones included', E.days['2026-07-03'].journal === 'I typed &lt;3 ’ok’ &amp;', E.days['2026-07-03']);
      // names that live on every object's prototype
      const P = entriesFromCSV('date,constructor,mood\n2026-07-04,yes,constructor\n');
      ok('audit 4 csv: a column or mood called "constructor" is not read as a habit, a field or a mood', !!P.error && /nothing Daylog can use/.test(P.error), P);
      const P2 = entriesFromCSV('full_date,date,weekday,time,mood,activities,note_title,note\n2026-07-04,Jul 4,Saturday,10:00,good,constructor | Workout,,\n');
      ok('audit 4 csv: …nor a Daylio activity called "constructor"', P2.days['2026-07-04'].habits && Object.keys(P2.days['2026-07-04'].habits).join() === 'workout' && /constructor/.test(P2.days['2026-07-04'].journal) && P2.unmatched.includes('constructor'), P2.days['2026-07-04']);
      // future dates: the Log cannot be written ahead (its date picker stops at today), and neither can an import
      const fut = addDays(todayStr(), 3);
      const F = entriesFromCSV('date,mood\n' + fut + ',7\n2026-07-05,6\n');
      ok('audit 4 csv: a day in the future is skipped and counted, like the Money import does', !F.error && !F.days[fut] && F.days['2026-07-05'] && F.future === 1, F);
      const F2 = entriesFromCSV('date,mood\n' + fut + ',7\n');
      ok('audit 4 csv: …a file with only future days says why', !!F2.error && /after today/.test(F2.error), F2);
      // a big file stays quick
      let big = 'date,mood,notes\n'; const d0 = new Date('2000-01-01T12:00:00');
      for (let i = 0; i < 6000; i++) { const dd = new Date(d0); dd.setDate(dd.getDate() + i); big += todayStr(dd) + ',' + (1 + i % 10) + ',"day ' + i + ', a note with ""quotes"" and a comma"\n'; }
      const t0 = Date.now(), B = entriesFromCSV(big), ms = Date.now() - t0;
      ok('audit 4 csv: 6,000 rows read in well under 2 s', !B.error && Object.keys(B.days).length === 6000 && ms < 2000, { ms, n: Object.keys(B.days || {}).length });
    } finally {
      if (hSnap != null) localStorage.setItem('dp.habitcfg', hSnap); else localStorage.removeItem('dp.habitcfg');
      reloadCfg();
    }
  }

  // ---- audit 4: the lock and a clock set back only PART of the way ----
  // v281 asked for the PIN when the clock was set back past the moment Daylog left. Set back to a
  // minute after it left, 20 minutes later, the wall clock said "away 30 s" and the lock came down.
  {
    const oOn = window.lockOn, oShow = window.lockShow, oHide = window.lockHide, oAfter = window.lockAfterMin; let hid = 0;
    try {
      window.lockOn = () => true; window.lockShow = () => {}; window.lockHide = () => { hid++; }; window.lockAfterMin = () => 1;
      _lk = null; _lockAway = 0; lockAway(); _lk = { mode: 'unlock', soft: true };
      _lockAway = Date.now() - 30000;                         // the wall clock says: away 30 s
      _lockAwayMono = lockMono() - 20 * 60000;                 // the monotonic clock says: 20 minutes
      lockBack();
      ok('audit 4 lock: a clock set back part of the way while away still asks for the PIN', hid === 0 && _lk.soft === false, { hid, lk: _lk });
      _lk = null; _lockAway = 0; lockAway(); _lk = { mode: 'unlock', soft: true }; hid = 0;
      _lockAway = Date.now() - 30 * 60000;                    // phone asleep: the wall clock ran on, the monotonic one barely
      _lockAwayMono = lockMono() - 20000;
      lockBack();
      ok('audit 4 lock: …a long sleep (wall clock ahead of the monotonic one) is an ordinary long absence', hid === 0 && _lk.soft === false, { hid });
      _lk = null; _lockAway = 0; lockAway(); _lk = { mode: 'unlock', soft: true }; hid = 0;
      _lockAway = Date.now() - 20000; _lockAwayMono = lockMono() - 19000;
      lockBack();
      ok('audit 4 lock: …and a short honest absence still opens without the PIN', hid === 1, { hid });
    } finally { window.lockOn = oOn; window.lockShow = oShow; window.lockHide = oHide; window.lockAfterMin = oAfter; _lk = null; _lockAway = 0; _lockAwayMono = null; }
  }

  // ---- audit 4: a pull whose days are not days ----
  // A null, a string or a non-date key in the Sheet's entries (a hand-edited _State or backup, an old
  // bug) used to land as-is: null and junk keys were stored (Stats reads every key as a date), a
  // string was spread into the day as "0", "1", … fields, and a null over a day this phone had threw,
  // failing every pull — for ever, under a dp.pullFirst hold, since then nothing ever pushed.
  {
    const ks = ['dp.entries', 'dp.touched', 'dp.settings'];
    const sn = {}; ks.forEach(k => { sn[k] = localStorage.getItem(k); });
    try {
      localStorage.setItem('dp.settings', JSON.stringify({ syncUrl: '' }));
      const D1 = addDays(todayStr(), -40), D2 = addDays(todayStr(), -41), D3 = addDays(todayStr(), -42), D4 = addDays(todayStr(), -43);
      const iso = new Date(Date.now() - 864e5).toISOString();
      localStorage.setItem('dp.entries', JSON.stringify({ [D2]: { mood: 6, updatedAt: iso }, [D3]: { mood: 4, updatedAt: iso } }));
      localStorage.setItem('dp.touched', String(Date.now() - 864e5));
      let threw = null;
      try { applyRemoteState({ touched: Date.now(), entries: { [D1]: null, [D2]: 'oops', [D3]: null, '': { mood: 9 }, 'not-a-day': { mood: 9 }, [D4]: { mood: 8, updatedAt: new Date().toISOString() } } }); }
      catch (e) { threw = String(e && e.message || e); }
      const E = DB.entries();
      ok('audit 4 pull: days that are not days are ignored, the real one still merges', threw === null && !(D1 in E) && !('' in E) && !('not-a-day' in E) && E[D4] && E[D4].mood === 8, { threw, keys: Object.keys(E) });
      ok('audit 4 pull: …and the days this phone holds are left as they were', E[D2] && E[D2].mood === 6 && !('0' in E[D2]) && E[D3] && E[D3].mood === 4, { d2: E[D2], d3: E[D3] });
    } finally { ks.forEach(k => { if (sn[k] != null) localStorage.setItem(k, sn[k]); else localStorage.removeItem(k); }); }
  }

  // ---- audit 4: list items keep their order when a phone's clock runs behind ----
  // v281 made day fields and settings stamp max(now, last + 1); list items still stamped plain now.
  // A note edited on a phone 5 minutes behind the one that last saved it was stamped OLDER than the
  // copy it replaced, so the next sync gave both phones the old text back (and a delete lost too).
  {
    const ks = ['dp.notes', 'dp.listAt', 'dp.listDel', 'dp.settings']; const plSnap = localStorage.getItem('dp.plans');
    const sn = {}; ks.forEach(k => { sn[k] = localStorage.getItem(k); });
    try {
      localStorage.setItem('dp.settings', JSON.stringify({ syncUrl: '' }));
      const ahead = Date.now() + 5 * 60000;   // the other phone's stamp, from a clock 5 min ahead
      const old = { id: 'nSk', text: 'old text', color: '', created: todayStr() };
      localStorage.setItem('dp.notes', JSON.stringify([old, { id: 'nSk2', text: 'to delete', color: '', created: todayStr() }]));
      localStorage.setItem('dp.listAt', JSON.stringify({ notes: { nSk: ahead, nSk2: ahead } })); localStorage.setItem('dp.listDel', '{}');
      DB.saveNotes([Object.assign({}, old, { text: 'new text' })]);   // edit one, delete the other
      const at = listMeta('dp.listAt').notes || {}, del = listMeta('dp.listDel').notes || {};
      ok('audit 4 lists: an edit is stamped after the stamp it replaced, whatever this clock says', +at.nSk === ahead + 1, { at: at.nSk, ahead });
      ok('audit 4 lists: …and so is a delete', +del.nSk2 === ahead + 1, { del: del.nSk2 });
      const m = mergeList(DB.notes(), [old, { id: 'nSk2', text: 'to delete', color: '', created: todayStr() }], at, { nSk: ahead, nSk2: ahead }, del, {}, true);
      ok('audit 4 lists: …so the merge keeps the edit and the delete, not the copy they replaced', m.list.length === 1 && m.list[0].text === 'new text', m.list);
      // a plan's own checklist items, the same
      const pl = { id: 'pSk', name: 'Trip', items: [{ id: 'i1', text: 'tickets', done: false }, { id: 'i2', text: 'bag', done: false }] };
      localStorage.setItem('dp.plans', JSON.stringify([pl]));
      localStorage.setItem('dp.listAt', JSON.stringify({ plans: { pSk: ahead }, planFields: { pSk: ahead }, planItems: { pSk: { i1: ahead, i2: ahead } } }));
      localStorage.setItem('dp.listDel', '{}');
      DB.savePlans([Object.assign({}, pl, { name: 'Trip!', items: [{ id: 'i1', text: 'tickets', done: true }] })]);
      const la = listMeta('dp.listAt'), ld = listMeta('dp.listDel');
      ok('audit 4 lists: a plan\'s name, a ticked step and a removed step are stamped after the stamps they replaced',
        +la.plans.pSk === ahead + 1 && +la.planFields.pSk === ahead + 1 && +la.planItems.pSk.i1 === ahead + 1 && +((ld.planItems || {}).pSk || {}).i2 === ahead + 1, { la, ld });
    } finally {
      ks.forEach(k => { if (sn[k] != null) localStorage.setItem(k, sn[k]); else localStorage.removeItem(k); });
      if (plSnap != null) localStorage.setItem('dp.plans', plSnap); else localStorage.removeItem('dp.plans');
    }
  }

  // ---- v281: habit notes merge per habit ----
  {
    const now0 = Date.now();
    const st1 = entryFieldStamp({ hnotes: { workout: 'legs' }, updatedAt: '2026-01-01T00:00:00.000Z' }, { hnotes: { workout: 'legs', reading: 'ch 4' }, updatedAt: new Date().toISOString() });
    ok('hnotes: a new note is stamped now, an untouched one keeps the old stand-in', +st1.hnotesAt.reading >= now0 && st1.hnotesAt.workout === Date.parse('2026-01-01T00:00:00.000Z') && !(st1.fieldAt || {}).hnotes, st1);
    const A = { hnotes: { workout: 'legs' }, hnotesAt: { workout: 100 }, updatedAt: '2026-01-02T00:00:00.000Z' };
    const B = { hnotes: { meditation: 'calm' }, hnotesAt: { meditation: 200 }, updatedAt: '2026-01-01T00:00:00.000Z' };
    const m1 = mergeHnotes(A, B, {});
    ok('hnotes: two phones noting two habits keep both', m1.hnotes.workout === 'legs' && m1.hnotes.meditation === 'calm' && m1.hnotesAt.workout === 100 && m1.hnotesAt.meditation === 200, m1);
    const C = { hnotesAt: { workout: 300 }, updatedAt: '2026-01-03T00:00:00.000Z' };
    const m2 = mergeHnotes(A, C, {});
    ok('hnotes: a newer removal removes', !m2.hnotes && m2.hnotesAt.workout === 300, m2);
    const D = { hnotes: { workout: 'old text' }, fieldAt: { hnotes: 150 }, updatedAt: '2026-01-01T00:00:00.000Z' };
    const E2 = { hnotes: { workout: 'new text' }, hnotesAt: { workout: 200 }, updatedAt: '2026-01-01T00:00:00.000Z' };
    ok('hnotes: a copy from before the stamps uses its fieldAt.hnotes', mergeHnotes(D, E2, {}).hnotes.workout === 'new text' && mergeHnotes(E2, D, {}).hnotes.workout === 'new text');
    const T1 = { hnotes: { workout: 'a' }, hnotesAt: { workout: 50 } }, T2 = { hnotes: { workout: 'b' }, hnotesAt: { workout: 50 } };
    ok('hnotes: two notes under one stamp pick the same on both phones', mergeHnotes(T1, T2, {}).hnotes.workout === mergeHnotes(T2, T1, {}).hnotes.workout);
  }

  // ---- v338: the focus finds its button again after a redraw (keyboard and screen readers) ----
  {
    const h = document.createElement('div'); document.body.appendChild(h);
    const rects = Element.prototype.getClientRects; Element.prototype.getClientRects = function () { return [1]; };   // jsdom has no layout
    const noCSS = typeof CSS === 'undefined'; if (noCSS) window.CSS = { escape: s => String(s) };   // nor CSS.escape
    try {
      h.innerHTML = '<button data-a="1">one</button><button data-a="2">two</button><button id="fx">three</button>';
      const f2 = focusAgain(h.children[1], h), f3 = focusAgain(h.children[2], h);
      h.innerHTML = '<button data-a="2">two</button><button data-a="1">one</button><button id="fx">three</button>';
      ok('focus: the same button, wherever it stands now', f2(h) === h.children[0] && f3(h) === h.children[2]);
      h.innerHTML = '<button data-a="7">earlier</button><button data-a="8">later</button>';
      ok('focus: its new value does not matter (an "Earlier year" button)', f2(h) === h.children[1]);
      h.innerHTML = '<button data-b="1">x</button><button data-b="2" disabled>y</button><button data-b="3">z</button>';
      ok('focus: a card that is gone gives it to the control that took its place', f2(h) === h.children[2]);
      h.innerHTML = '';
      ok('focus: nothing left, nothing focused', f2(h) === undefined);
    } finally { Element.prototype.getClientRects = rects; h.remove(); if (noCSS) delete window.CSS; }
  }

  // ---- v281: Year in pixels moves between years ----
  {
    const eSnap = localStorage.getItem('dp.entries');
    try {
      const e = {}; for (let i = 1; i <= 15; i++) e['2024-02-' + String(i).padStart(2, '0')] = { mood: 6 };
      DB.saveEntries(e); ypYear = null;
      const cur = new Date().getFullYear();
      ok('yp: the years with a mood, and this one', JSON.stringify(ypYears()) === JSON.stringify([2024, cur]), ypYears());
      const host = document.createElement('div'); host.innerHTML = yearPixelsHTML(); document.body.appendChild(host);
      const back = host.querySelector('[data-yp-year="2024"]');
      ok('yp: this year offers ‹ to 2024', !!back && /in pixels/.test(host.textContent));
      back.click();
      ok('yp: ‹ shows 2024 with its days', /2024 in pixels/.test(host.textContent) && /15 days/.test(host.textContent) && ypYear === 2024, host.textContent.slice(0, 120));
      ok('yp: a screen reader hears the year in numbers', /role="img" aria-label="2024 in pixels: 15 days with a mood, average 6\.0, Feb 6\.0"/.test(host.innerHTML), (host.querySelector('.yp-grid') || { outerHTML: '' }).outerHTML.slice(0, 140));
      host.remove(); ypYear = null;
    } finally { if (eSnap == null) localStorage.removeItem('dp.entries'); else localStorage.setItem('dp.entries', eSnap); }
  }

  // ---- New year: the first days of January show last year's picture, not an empty one ----
  {
    const eSnap = localStorage.getItem('dp.entries'), RealDate = window.Date;
    const clock = iso => { const ms = new RealDate(iso).getTime(); window.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(ms); } static now() { return ms; } }; };   // the clock, set to that day
    try {
      const e = {}; for (let i = 1; i <= 25; i++) e['2026-12-' + String(i).padStart(2, '0')] = { mood: 6 };
      DB.saveEntries(e); ypYear = null;
      clock('2027-01-01T12:00:00');
      let t = (() => { const h = document.createElement('div'); h.innerHTML = yearPixelsHTML(); return h.textContent.replace(/\s+/g, ' '); })();
      ok('new year: on 1 January Stats shows 2026 in pixels, not an empty 2027', /2026 in pixels/.test(t) && /25 days/.test(t), t.slice(0, 160));
      e['2027-01-01'] = { mood: 8 }; DB.saveEntries(e);
      const y1 = document.createElement('div'); y1.innerHTML = yearPixelsHTML();
      ok('new year: the first mood of January brings up 2027 with its one square, and today is marked', /2027 in pixels/.test(y1.textContent) && /1 square so far/.test(y1.textContent) && y1.querySelectorAll('.yp-on').length === 1 && y1.querySelector('.yp-on.yp-now').dataset.yp === '2027-01-01' && !y1.querySelector('.yp-share'), y1.textContent.slice(0, 160));
      const texts = [], g = new Proxy({}, { get: (o, k) => k === 'fillText' ? (s => texts.push(String(s))) : k === 'measureText' ? (s => ({ width: String(s).length * 10 })) : (k in o ? o[k] : () => ({ addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
      drawPixels(g, 1350);
      ok('new year: the 🎨 Year share card opened without a year draws 2026 too', texts.includes('My 2026 in pixels'), texts.filter(s => /My \d{4}/.test(s)));
      for (let i = 1; i <= 10; i++) e['2027-01-' + String(i).padStart(2, '0')] = { mood: 7 };
      DB.saveEntries(e); clock('2027-01-10T12:00:00');
      t = (() => { const h = document.createElement('div'); h.innerHTML = yearPixelsHTML(); return h.textContent; })();
      ok('new year: once 2027 has ten days, 2027 is shown again', /2027 in pixels/.test(t), t.slice(0, 120));
      // History's list: a heading where last year begins, and none over this year's days
      e['2027-01-01'].journal = 'first'; e['2026-01-01'] = { mood: 5, journal: 'a year back' }; e['2025-12-31'] = { mood: 5 }; DB.saveEntries(e);
      histDay = null; renderHistory();
      const order = [...document.querySelectorAll('#s-history .hist-year, #s-history .hist-item')].map(x => x.dataset.hday || x.textContent), hy = order.filter(x => x.length === 4);
      ok('new year: History has a heading for each earlier year, none for the running one', hy.join() === '2026,2025', hy);
      ok('new year: …each stands above the first day of its year', order[order.indexOf('2026') + 1] === '2026-12-25' && order[order.indexOf('2025') + 1] === '2025-12-31' && order[0] === '2027-01-10', order.slice(0, 13));
      // Lens "Time tracked": a block across midnight counts on both days, as on the Time tab and in the Sheet
      const tlSnap = localStorage.getItem('dp.timelog');
      try {
        DB.saveTimelog([{ id: 'nyT', act: 'work', start: new RealDate('2026-12-31T23:30:00').getTime(), end: new RealDate('2027-01-01T00:45:00').getTime() }]);
        const x = lensExtStores('2027-01-01', 30).time;
        ok('new year: Lens time — 23:30 to 00:45 is 30 min on 31 Dec and 45 on 1 Jan', Math.round(x['2026-12-31']) === 30 && Math.round(x['2027-01-01']) === 45, x);
      } finally { if (tlSnap == null) localStorage.removeItem('dp.timelog'); else localStorage.setItem('dp.timelog', tlSnap); }
    } finally { window.Date = RealDate; ypYear = null; if (eSnap == null) localStorage.removeItem('dp.entries'); else localStorage.setItem('dp.entries', eSnap); }
  }

  // ---- v281: Rediscover ----
  {
    const eSnap = localStorage.getItem('dp.entries'), ldSnap = logDate;
    try {
      const t = todayStr(), e = {};
      e[addDays(t, -40)] = { mood: 7, journal: 'a long walk by the river with an old friend today' };
      e[addDays(t, -50)] = { mood: 2, journal: 'a very hard day and I do not want to see it again' };
      e[addDays(t, -60)] = { mood: 6, journal: 'short' };
      e[addDays(t, -5)] = { mood: 8, journal: 'too recent to be rediscovered by the card here today' };
      e[addDays(t, -70)] = { mood: 6, journal: 'sample day words words words words words words', sample: true };
      e[addDays(t, -80)] = { journal: 'no mood but plenty of words written about the whole day' };
      DB.saveEntries(e); _rdOffset = 0;
      const pool = rediscoverPool();
      ok('rd: older days you wrote about; not low-mood, short, recent or sample days', JSON.stringify(pool) === JSON.stringify([addDays(t, -80), addDays(t, -40)]), pool);
      _media.set('rdp1', { id: 'rdp1', day: addDays(t, -60), ctx: 'log', kind: 'photo' });
      e[addDays(t, -60)].journal = 'short again'; DB.saveEntries(e);
      ok('rd: a short day with a photo counts', rediscoverPool().includes(addDays(t, -60)), rediscoverPool());
      _media.delete('rdp1'); DB.saveEntries(Object.assign({}, e, { [addDays(t, -60)]: { mood: 6, journal: 'short' } }));
      const p1 = rediscoverDay(), p2 = rediscoverDay();
      ok('rd: the pick holds for the day', p1 === p2 && pool.includes(p1));
      const seen = new Set(); for (let i = 0; i < 12; i++) { _rdOffset = i; seen.add(rediscoverDay()); }
      ok('rd: "another" reaches the other days', seen.size === 2, [...seen]);
      _rdOffset = 0; logDate = t;
      const html = throwbackHTML();
      ok('rd: with nothing a week/month/year ago, the strip still shows a rediscovered day with a shuffle', /Rediscovered/.test(html) && /data-otd-shuffle/.test(html) && /On this day/.test(html), html.slice(0, 160));
      ok('rd: a rediscovered day from another year shows its year', !/Rediscovered/.test(html) || (rediscoverDay([]).slice(0, 4) === t.slice(0, 4) || new RegExp(rediscoverDay([]).slice(0, 4)).test(html)));
      ok('rd: a day already on the strip is not picked twice', rediscoverDay([addDays(t, -80), addDays(t, -40)]) === null);
    } finally { if (eSnap == null) localStorage.removeItem('dp.entries'); else localStorage.setItem('dp.entries', eSnap); logDate = ldSnap; _rdOffset = 0; }
  }

  // ---- v281: Welcome back ----
  {
    const eSnap = localStorage.getItem('dp.entries'), bSnap = localStorage.getItem('dp.backSeen');
    try {
      const t = todayStr(), e = {};
      e[addDays(t, -5)] = { mood: 6, journal: 'last time' };
      DB.saveEntries(e); localStorage.removeItem('dp.backSeen');
      ok('back: 4 days missed since the last log', backGap() === 4, backGap());
      e[addDays(t, -3)] = { mood: 6, journal: 'closer' }; DB.saveEntries(e);
      ok('back: 2 days missed is not a break', backGap() === 0, backGap());
      delete e[addDays(t, -3)]; e[t] = { mood: 7, journal: 'today' }; DB.saveEntries(e);
      ok('back: once today is logged, no card', backGap() === 0);
      delete e[t]; DB.saveEntries(e);
      const html = (() => { const ld = logDate; logDate = t; try { return nudgeCardKind(); } finally { logDate = ld; } })();
      ok('back: the Log picks the welcome-back card (when nothing else owns the slot)', ['back', '', 'film', 'year', 'insight'].includes(html), html);
      localStorage.setItem('dp.backSeen', t);
      ok('back: dismissed today, it stays away today', (() => { const ld = logDate; logDate = t; try { return nudgeCardKind() !== 'back'; } finally { logDate = ld; } })());
      DB.saveEntries({});
      ok('back: a brand-new install never sees it', backGap() === 0);
    } finally {
      if (eSnap == null) localStorage.removeItem('dp.entries'); else localStorage.setItem('dp.entries', eSnap);
      if (bSnap == null) localStorage.removeItem('dp.backSeen'); else localStorage.setItem('dp.backSeen', bSnap);
    }
  }

  // ---- v281: Threads (a page per #tag) ----
  {
    const eSnap = localStorage.getItem('dp.entries');
    try {
      const t = todayStr(), e = {};
      for (let i = 1; i <= 30; i++) {
        const d = addDays(t, -i), tagged = i % 3 === 0;
        e[d] = { mood: tagged ? 8 : 5, sleepHours: tagged ? 7 : 7, journal: tagged ? 'went for a #run by the lake, legs tired' : 'ordinary day at work' };
      }
      e[addDays(t, -400)] = { mood: 6, journal: 'my first #Run ever' };
      DB.saveEntries(e);
      const r = tagThread('#run');
      ok('th: every day with the tag, any case, first and last', r.n === 11 && r.first === addDays(t, -400) && r.last === addDays(t, -3) && r.since === 3, [r.n, r.first, r.last, r.since]);
      ok('th: mood with vs without, once both sides have enough days', r.mood.ok && r.mood.with > 7.5 && r.mood.without === 5, r.mood);
      ok('th: sleep the same on both sides', r.sleep.ok && Math.abs(r.sleep.with - r.sleep.without) < 0.01, r.sleep);
      ok('th: the last 12 months count days', r.months.length === 12 && r.months.reduce((a, m) => a + m.n, 0) === 10, r.months);
      ok('th: recent mentions newest first, with the words around the tag', r.recent[0].d === addDays(t, -3) && /#run by the lake/.test(r.recent[0].text), r.recent[0]);
      const few = tagThread('#nope');
      ok('th: a tag used too little claims nothing', few.n === 0 && !few.mood.ok);
      const dayHtml = historyDayHTML(addDays(t, -3));
      ok('th: a day page lists its tags, each opening the tag page', /data-th-open="#run"/.test(dayHtml), dayHtml.slice(0, 80));
      thOpen('#run');
      const sh = document.getElementById('thsheet');
      ok('th: the page opens with the numbers and the comparison', sh.classList.contains('on') && /On days with #run/.test(sh.textContent) && /Mood the day after/.test(sh.textContent) && /about the same/.test(sh.textContent));
      sh.querySelector('[data-th-search]').click();
      ok('th: Search every mention goes to Search with the tag', !sh.classList.contains('on') && searchQ === '#run');
    } finally { if (eSnap == null) localStorage.removeItem('dp.entries'); else localStorage.setItem('dp.entries', eSnap); const x = document.getElementById('thsheet'); if (x) x.remove(); searchQ = ''; }
  }

  // ---- v281: Life chapters ----
  {
    const eSnap = localStorage.getItem('dp.entries'), cSnap = localStorage.getItem('dp.chapters'), aSnap = localStorage.getItem('dp.listAt'), sSnap = localStorage.getItem('dp.settings');
    try {
      const e = {};
      for (let i = 1; i <= 20; i++) e['2025-03-' + String(i).padStart(2, '0')] = { mood: 8, sleepHours: 7, journal: 'new job #office', habits: {} };
      for (let i = 1; i <= 20; i++) e['2025-05-' + String(i).padStart(2, '0')] = { mood: 4, sleepHours: 7, journal: 'later' };
      DB.saveEntries(e); localStorage.removeItem('dp.chapters');
      const st0 = DB.settings(); st0.syncUrl = 'https://example.invalid/exec'; DB.saveSettings(st0);
      ok('ch: chapters is an id list that syncs item by item and is backed up', LIST_SYNC.includes('chapters') && BACKUP_KEYS.includes('chapters'));
      chOpen(null, 'edit');
      const sh = document.getElementById('chsheet');
      document.getElementById('ch-name').value = 'First job'; document.getElementById('ch-start').value = '2025-03-01';
      sh.querySelector('[data-ch-save]').click();
      ok('ch: Save needs an end or Still going (ticked by default), and saves', chList().length === 1 && chList()[0].end === '' && /First job/.test(sh.textContent), chList());
      const id = chList()[0].id;
      ok('ch: the save is stamped for the sync merge', !!(listMeta('dp.listAt').chapters || {})[id]);
      sh.querySelector('[data-ch-edit]').click();
      document.getElementById('ch-going').click();
      document.getElementById('ch-end').value = '2025-02-01'; sh.querySelector('[data-ch-save]').click();
      ok('ch: an end before the start is refused, plainly', /ends before it starts/.test(document.getElementById('ch-err').textContent) && chList()[0].end === '');
      document.getElementById('ch-end').value = '2025-03-31'; sh.querySelector('[data-ch-save]').click();
      const c = chList()[0], st = chStats(c);
      ok('ch: a closed chapter counts its own days and compares with all of them', c.end === '2025-03-31' && st.logged === 20 && st.span === 31 && st.mood === 8 && st.moodAll === 6 && st.tags[0].t === '#office', [c, st.logged, st.span, st.mood, st.moodAll]);
      ok('ch: the page names the range and says how it compares', /Mar 2025 – Mar 2025/.test(sh.textContent) && /\+2\.0/.test(sh.textContent), sh.textContent.slice(0, 200));
      ok('ch: Stats lists it', /First job/.test(chCardHTML()) && /20 days/.test(chCardHTML()));
      sh.querySelector('[data-ch-edit]').click(); sh.querySelector('[data-ch-del]').click();
      ok('ch: Delete removes it (with Undo)', chList().length === 0 && !!document.querySelector('.toast-undo'));
      document.querySelector('.toast-undo').click();
      ok('ch: Undo brings it back', chList().length === 1 && chList()[0].id === id);
    } finally {
      [['dp.entries', eSnap], ['dp.chapters', cSnap], ['dp.listAt', aSnap], ['dp.settings', sSnap]].forEach(([k, v]) => { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); });
      const x = document.getElementById('chsheet'); if (x) x.remove();
    }
  }

  // ---- v281 audit 4: Your year, Threads, Chapters, Rediscover, Year in pixels, the Log hero ----
  {
    const snaps = {}; ['dp.entries', 'dp.chapters', 'dp.listAt', 'dp.listDel', 'dp.yrSeen', 'dp.settings', 'dp.milestones', 'dp.celeb', 'dp.awards'].forEach(k => { snaps[k] = localStorage.getItem(k); });
    const ldSnap = logDate, rangeSnap = dashRange, htSnap = histTab;
    try {
      const t = todayStr(), y0 = addDays(t, -4).slice(0, 4), e = {};   // the year of the newest tagged day (early January runs too)
      for (let i = 1; i <= 40; i++) e[addDays(t, -i)] = { mood: i % 2 ? 6 : 7, sleepHours: 7, journal: i % 4 === 0 ? 'a slow morning, some #self-care and a #café visit' : 'ordinary day' };
      e['2024-05-01'] = { mood: 6, journal: 'packed for the #trip' };
      e['2024-06-01'] = { mood: 6, journal: 'home from the #trip' };
      DB.saveEntries(e); localStorage.removeItem('dp.chapters');
      // Back closes the sheet on top (the tag page over the year deck, a chapter), never the screen under it
      show('dash');
      yrOpen(y0); thOpen('#self-care');
      const yd = document.getElementById('yrdeck'), ts = document.getElementById('thsheet'), dashOn = () => document.getElementById('s-dash').classList.contains('on');
      handleBack();
      ok('audit4 back: Back closes the tag page first, over the year deck', !ts.classList.contains('on') && yd.classList.contains('on') && dashOn());
      handleBack();
      ok('audit4 back: …then the year deck, and Stats stays', !yd.classList.contains('on') && dashOn());
      chOpen(null, 'edit'); const cs = document.getElementById('chsheet');
      handleBack();
      ok('audit4 back: Back closes a chapter sheet, and Stats stays', !cs.classList.contains('on') && dashOn());
      // a mention or Search from a tag page opened over the year deck lands on the day, not under the deck
      yrOpen(y0); thOpen('#self-care');
      ts.querySelector('[data-th-day]').click();
      ok('audit4 th: a mention opened over the year deck shows the day, the deck closed', !yd.classList.contains('on') && !ts.classList.contains('on') && document.getElementById('s-history').classList.contains('on'));
      show('dash'); chSave([{ id: 'a4c', name: 'Now', start: addDays(t, -9), end: addDays(t, 20) }]); chOpen('a4c', 'view'); thOpen('#self-care');
      ts.querySelector('[data-th-search]').click();
      ok('audit4 th: Search from a tag page opened over a chapter closes the chapter too', !cs.classList.contains('on') && document.getElementById('s-search').classList.contains('on'));
      searchQ = ''; show('dash');
      // one reading of a #tag: the counts on Your topics, Your year, a chapter and the day page all find their days on the tag page
      const yr = yearReview(y0);
      ok('audit4 tags: Your year keeps a tag whole (#self-care, #café — not #self, #caf)', yr.topTags.some(x => x.t === '#self-care') && yr.topTags.some(x => x.t === '#café') && !yr.topTags.some(x => x.t === '#self' || x.t === '#caf'), yr.topTags);
      ok('audit4 tags: every Your year tag opens a page with the same days in that year', yr.topTags.every(x => tagThread(x.t).days.filter(d => d.slice(0, 4) === y0).length === x.n), yr.topTags.map(x => [x.t, x.n, tagThread(x.t).n]));
      const cst = chStats({ id: 'x', name: 'x', start: addDays(t, -40), end: t });
      ok('audit4 tags: a chapter\'s tags open pages with their days', cst.tags.length === 2 && cst.tags.every(x => tagThread(x.t).n === x.n), cst.tags);
      ok('audit4 tags: the day page offers the whole tag', /data-th-open="#self-care"/.test(historyDayHTML(addDays(t, -4))) && /data-th-open="#café"/.test(historyDayHTML(addDays(t, -4))));
      ok('audit4 tags: a tag in a script with vowel signs is read whole (#தமிழ், #योग)', JSON.stringify(tagsIn('a #தமிழ் day, #योग done')) === JSON.stringify(['#தமிழ்', '#योग']) && hasTag('a #தமிழ் day', '#தமிழ்') && !hasTag('a #தமிழ் day', '#தம'), tagsIn('a #தமிழ் day, #योग done'));
      dashRange = 30; renderDash();
      const chips = [...document.querySelectorAll('.tag-chip[data-searchtag]')].map(b => [b.dataset.searchtag, +b.querySelector('b').textContent]);
      ok('audit4 tags: Your topics counts days per whole tag, and each chip\'s page finds at least those days', chips.length === 2 && chips.some(c => c[0] === '#self-care' && c[1] === 7) && chips.every(c => tagThread(c[0]).n >= c[1]), chips);
      // the tag page dates its last mention when it was another year
      thOpen('#trip');
      ok('audit4 th: "last" carries its year when it is not this one', /last [^·]*2024/.test(ts.textContent.replace(/\s+/g, ' ')), ts.textContent.replace(/\s+/g, ' ').slice(0, 160));
      thClose();
      // a chapter that runs into the future: % of the days so far, not of days that have not happened
      const fut = chStats({ id: 'a4c', name: 'Now', start: addDays(t, -9), end: addDays(t, 20) });
      chOpen('a4c', 'view');
      ok('audit4 ch: % of the chapter counts the days so far (9 of 10), not the 30 it will have', fut.logged === 9 && fut.span === 30 && /90%/.test(cs.textContent), [fut.logged, fut.span, cs.textContent.replace(/\s+/g, ' ').slice(0, 160)]);
      chClose();
      // Rediscover sees a photo added or removed without waiting for another save of the entries
      const old = addDays(t, -30);
      ok('audit4 rd: a two-word day is not in the pool', !rediscoverPool().includes(old));
      _media.set('a4p', { id: 'a4p', day: old, ctx: 'log', kind: 'photo' });
      ok('audit4 rd: a photo added to an older day counts at once', rediscoverPool().includes(old));
      _media.delete('a4p');
      ok('audit4 rd: …and a removed one stops counting at once', !rediscoverPool().includes(old));
      const bare = addDays(t, -100);
      _media.set('a4q', { id: 'a4q', day: bare, ctx: 'log', kind: 'photo' });
      ok('audit4 rd: a day with only a photo (no entry) can be rediscovered', rediscoverPool().includes(bare));
      _media.delete('a4q');
      // On this day: a day with nothing on it (a habit tapped and untapped) is not a card
      const g = DB.entries(); g[addDays(t, -7)] = { habits: { workout: false }, updatedAt: new Date().toISOString(), tasks: '' }; DB.saveEntries(g);
      logDate = t;
      ok('audit4 otd: a ghost day a week ago is not shown as "A week ago"', !/A week ago/.test(throwbackHTML()));
      // Year in pixels: a year left behind (its moods gone in a restore) does not trap the card
      ypYear = 2019;
      // on 1 January, before the first mood, "this one" is still last year's picture (ypDefault)
      ok('audit4 yp: a year with no moods any more falls back to this one', new RegExp(ypDefault() + ' in pixels').test(yearPixelsHTML()) && ypYear === null && ypDefault() >= new Date().getFullYear() - 1, yearPixelsHTML().slice(0, 200));
      ypYear = null;
      // opening a year outside the Log's offer window (Stats, any time of year) does not use up the December offer
      localStorage.removeItem('dp.yrSeen'); yrOpen('2019'); yrClose();
      ok('audit4 yr: a look at a year outside its offer window leaves the Log offer for later', localStorage.getItem('dp.yrSeen') === null, localStorage.getItem('dp.yrSeen'));
      if (yrFresh()) { yrOpen(yrFresh()); yrClose(); ok('audit4 yr: …the offered year, opened in its window, counts as seen', (localStorage.getItem('dp.yrSeen') || '').replace(/[pf]$/, '') === yrFresh()); }
      // the My year share card (and Stats) default to a year with days, not the calendar year
      DB.saveEntries((() => { const o = {}; for (let i = 1; i <= 20; i++) o['2024-03-' + String(i).padStart(2, '0')] = { mood: 6, journal: 'x' }; return o; })());
      ok('audit4 yr: with only 2024 logged, the default year is 2024', yrDefault() === '2024' && /Your 2024/.test(yearCardHTML()), yrDefault());
      // the Log hero's streak follows the autosave (it was a keystroke behind, and stuck after the last one)
      const h = {}; h[addDays(t, -1)] = { mood: 6, journal: 'y' }; h[addDays(t, -2)] = { mood: 6, journal: 'y' }; DB.saveEntries(h);
      logDate = t; show('today');
      const foot = () => (document.querySelector('#s-today .lh-foot') || {}).textContent || '';
      const before = foot();
      draft.mood = 7; autosaveDraft(); flushAutosave();
      ok('audit4 hero: the streak in the Log hero moves when today is saved', /2-day streak/.test(before) && /3-day streak/.test(foot()), [before, foot()]);
    } finally {
      Object.keys(snaps).forEach(k => { if (snaps[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, snaps[k]); });
      ['yrdeck', 'thsheet', 'chsheet'].forEach(id => { const x = document.getElementById(id); if (x) x.remove(); });
      _media.delete('a4p'); _media.delete('a4q'); ypYear = null; yrY = null; thTag = null; chId = null; searchQ = '';
      const ms = document.getElementById('milestone'); if (ms) ms.classList.remove('on');
      histDay = null; _dayFrom = null; histTab = htSnap;
      logDate = ldSnap; dashRange = rangeSnap; try { loadDraft(); show('today'); } catch (er) {}
    }
  }

  // ---- v281: second audit (restore, money, ghost days) ----
  {
    const snaps = {}; ['dp.entries', 'dp.timelog', 'dp.timelogDel', 'dp.finaccts', 'dp.fintx', 'dp.listAt'].forEach(k => { snaps[k] = localStorage.getItem(k); });
    try {
      // a removed habit note leaves no logged day behind
      ok('ghost: a day with only hnotesAt is not logged', !entryHasContent({ habits: {}, updatedAt: '2026-01-01T00:00:00Z', hnotesAt: { workout: 5 } }));
      // You vs you counts only days with content
      const e = {}, t = todayStr(); for (let i = 1; i <= 7; i++) e[addDays(t, -i)] = { habits: { workout: false }, tasks: '' };
      DB.saveEntries(e);
      const c = vsCtx(); const w = { days: Object.keys(e) };
      ok('ghost: You vs you does not count empty days as logged', c.logged(w) === 0, c.logged(w));
      // a restored time block outranks this phone's delete record
      localStorage.setItem('dp.timelog', JSON.stringify([{ id: 'tsA', start: 1, end: 2, upd: 100 }, { id: 'tsB', start: 3, end: 4, upd: 100 }]));
      localStorage.setItem('dp.timelogDel', JSON.stringify({ tsB: 500 }));
      timelogRestored();
      const tl = JSON.parse(localStorage.getItem('dp.timelog'));
      ok('restore: a restored block gets upd past its delete record, and the record goes', tl.find(b => b.id === 'tsB').upd === 501 && !('tsB' in timelogDels()) && tl.find(b => b.id === 'tsA').upd === 100, [tl, timelogDels()]);
      // card openings are debts
      localStorage.setItem('dp.finaccts', JSON.stringify([{ id: 'c1', name: 'Card', kind: 'card', opening: 500000 }, { id: 'b1', name: 'Bank', kind: 'bank', opening: 100000 }]));
      ok('money: a positive card opening flips to a debt, once', finCardOpeningFix() === true && finAcct('c1').opening === -500000 && finAcct('b1').opening === 100000 && finCardOpeningFix() === false);
      // money CSV: Dr / Cr / brackets, US dates, account-aware counted duplicates
      localStorage.setItem('dp.fintx', JSON.stringify([{ id: 'x1', d: '2026-11-05', a: 50000, dir: 'out', ac: 'cash' }]));
      mnImport = { rows: [['11/05/2026', '1,234.00 Dr'], ['11/25/2026', '(2,000.00)'], ['10/03/2026', '300 Cr'], ['11/05/2026', '-500'], ['11/05/2026', '-500']], map: { date: 0, out: 1, in: '', desc: '', acct: 'bank' } };
      const R = mnImportRows();
      ok('money csv: a second part above 12 makes the file month/day', R.rows.some(x => x.d === '2026-11-25') && R.rows.some(x => x.d === '2026-10-03') && R.bad === 0, R);
      ok('money csv: Dr and (brackets) are money out, Cr money in', R.rows.find(x => x.a === 123400).dir === 'out' && R.rows.find(x => x.a === 200000).dir === 'out' && R.rows.find(x => x.a === 30000).dir === 'in', R.rows);
      ok('money csv: a cash spend does not hide a bank row; two real rows stay two', R.rows.filter(x => x.a === 50000).length === 2 && R.dupes === 0, R);
      mnImport = { rows: [['2026-11-05', '-500']], map: { date: 0, out: 1, in: '', desc: '', acct: 'cash' } };
      ok('money csv: the same row in the same account is a duplicate', mnImportRows().dupes === 1);
      mnImport = null;
    } finally { Object.keys(snaps).forEach(k => { if (snaps[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, snaps[k]); }); }
  }

  // ---- Third audit (2026-11-29): Focus, goals, awards, share cards, meals, sync link ----
  {
    const keys = ['dp.entries', 'dp.pomo', 'dp.timelog', 'dp.pomohist', 'dp.settings', 'dp.pullFirst', 'dp.meals', 'dp.mealshop'];
    const snaps = {}; keys.forEach(k => { snaps[k] = localStorage.getItem(k); });
    const fSnap = window.fetch;
    try {
      const T = todayStr(), Y = addDays(T, -1), H = 3600000;
      // share sheet: a year that is not a year can no longer loop forever
      const t0 = Date.now(), yr = yearReview('streak:3');
      ok('yearReview with a non-year falls back to this year instead of looping', Date.now() - t0 < 3000 && !!yr, Date.now() - t0);
      shareSheetOpen('award', 'streak:3');
      ok('an award card\'s arg belongs to the award kind only', cardState.argKind === 'award' && cardState.arg === 'streak:3');
      shareSheetClose && shareSheetClose();
      // pomodoro: skip is not a finished session
      const cfg = Object.assign({}, POMO_DEFAULTS, { act: 'work', auto: true });
      localStorage.setItem('dp.pomohist', '{}'); localStorage.setItem('dp.timelog', '[]');
      localStorage.setItem('dp.pomo', JSON.stringify({ cfg, run: { phase: 'focus', endsAt: Date.now() + 20 * 60000, round: 1 }, done: { d: T, n: 2 } }));
      pomoAdvance(false, true);
      ok('pomodoro: ⏭ Skip does not count a session', pomoDoneToday(pomoState()) === 2 && !safeParse(localStorage.getItem('dp.pomohist'), {})[T]);
      // v324: a break that ends with auto-start off lands paused, and leaves no empty block behind
      { const off = Object.assign({}, cfg, { auto: false }); localStorage.setItem('dp.timelog', '[]');
        localStorage.setItem('dp.pomo', JSON.stringify({ cfg: off, run: { phase: 'short', endsAt: Date.now() - 1000, round: 2 }, done: { d: T, n: 1 } })); pomoAdvance();
        ok('pomodoro: auto-start off, a break ends: paused focus, no block of nothing', pomoState().run.phase === 'focus' && pomoState().run.paused === true && DB.timelog().length === 0, DB.timelog());
        pomoResume(); ok('pomodoro: …and Work starts with the first tap on Resume', DB.timelog().length === 1 && DB.timelog()[0].act === 'work' && DB.timelog()[0].end == null, DB.timelog()); pomoReset(); }
      ok('pomodoro: the ring runs on the length the phase started with', phaseLen({ cfg, run: { phase: 'focus', mins: 25 } }) === 25 * 60000 && phaseLen({ cfg: Object.assign({}, cfg, { focus: 10 }), run: { phase: 'focus', mins: 25 } }) === 25 * 60000 && phaseLen({ cfg: Object.assign({}, cfg, { short: 7 }), run: { phase: 'short' } }) === 7 * 60000);
      // pomodoro: a focus end noticed a little late closes the block at the end, not now
      const endsAt = Date.now() - 3000;
      localStorage.setItem('dp.timelog', JSON.stringify([{ id: 'tA', act: 'work', start: endsAt - 25 * 60000, end: null, upd: 1 }]));
      localStorage.setItem('dp.pomo', JSON.stringify({ cfg, run: { phase: 'focus', endsAt, round: 1 }, done: { d: T, n: 0 } }));
      pomoAdvance();
      const blk = DB.timelog().find(x => x.id === 'tA');
      ok('pomodoro: the tracked block ends when the focus phase ended', blk.end === endsAt, (blk.end - endsAt) / 1000);
      ok('…and that session counts', pomoDoneToday(pomoState()) === 1);
      // pomodoro: credited to the day it ended
      const late = new Date(Y + 'T23:55:00').getTime();
      localStorage.setItem('dp.timelog', '[]'); localStorage.setItem('dp.pomohist', '{}');
      localStorage.setItem('dp.pomo', JSON.stringify({ cfg, run: { phase: 'focus', endsAt: late, round: 1 }, done: { d: T, n: 0 } }));
      pomoAdvance(true);
      const ph = safeParse(localStorage.getItem('dp.pomohist'), {});
      ok('pomodoro: a session that ended at 23:55 counts for that evening, not the next day', ph[Y] === 1 && !ph[T] && pomoDoneToday(pomoState()) === 0, ph);
      stopRunning && stopRunning();
      localStorage.setItem('dp.pomo', JSON.stringify({ cfg: POMO_DEFAULTS, run: null }));
      // a new sync link is read before this phone writes to it
      let posts = 0; window.fetch = () => { posts++; return Promise.resolve(); };
      const URL1 = 'https://script.google.com/macros/s/NEW/exec';
      localStorage.setItem('dp.settings', JSON.stringify({ syncUrl: URL1 }));
      pullFirstSet(URL1); pushState(true);
      ok('sync: a just-set link gets no push before its first pull', posts === 0);
      pullState(() => {});
      const sc = [...document.querySelectorAll('script[src*="type=pull"]')].pop(), cb = sc && (/callback=([^&]+)/.exec(sc.src) || [])[1];
      if (cb && window[cb]) window[cb]({}, {});
      ok('…a successful pull clears the hold', !localStorage.getItem('dp.pullFirst'), cb);
      posts = 0; pushState(true);
      ok('…and pushes go again', posts === 1, posts);
      pullFirstSet('https://script.google.com/macros/s/OTHER/exec'); posts = 0; pushState(true);
      ok('…a hold for another link does not block this one', posts === 1);
      localStorage.removeItem('dp.pullFirst'); localStorage.setItem('dp.settings', JSON.stringify({ syncUrl: '' }));
      // awards: the days-in-a-row series counts only logged days
      const ghostE = { [addDays(T, -3)]: { mood: 6 }, [addDays(T, -2)]: { habits: {} }, [addDays(T, -1)]: { habits: {} }, [T]: { mood: 7 } };
      const runMax = Math.max(...awardSeries('streak', ghostE).map(x => x[1]));
      ok('awards: ghost days do not join a days-in-a-row run', runMax === 1, awardSeries('streak', ghostE));
      // goals
      const gm = k => goalMetric(k);
      const c = { e: { [Y]: { mood: 5, habits: { a: true, b: 0 } }, [T]: { habits: {} } }, hkeys: ['a', 'b'], log: [], num: () => null, hs: {} };
      ok('goal "Days logged": a ghost day does not count', gm('logged').sum(c, [Y, T]) === 1);
      ok('goal "Perfect days": a skipped habit does not break the day (the Awards\' rule)', gm('perfect').sum(c, [Y, T]) === 1);
      const D0 = new Date(Y + 'T00:00:00').getTime();
      c.log = [{ start: D0 + 9 * H, end: D0 + 10 * H }, { start: D0 + 9.5 * H, end: D0 + 10.5 * H }];
      ok('goal "Time tracked": overlapping blocks count once', Math.abs(gm('tracked').sum(c, [Y]) - 1.5) < 1e-9, gm('tracked').sum(c, [Y]));
      // share cards
      ok('share cards count a logged day, not a ghost or a sample', cardDayOk({ mood: 5 }) && !cardDayOk({ habits: {} }) && !cardDayOk({ mood: 5, sample: true }) && !cardDayOk(null));
      // meals: Undo brings back only what was undone
      const wk = T;
      localStorage.setItem('dp.meals', JSON.stringify([{ id: 'm1', day: wk, slot: 'lunch', name: 'Dal' }, { id: 'm2', day: wk, slot: 'dinner', name: 'Rice' }]));
      const before = mealPlan();
      mealSavePlan(mealPlan().filter(x => x.id !== 'm1'));
      const p2 = mealPlan(); p2[0].eaten = true; mealSavePlan(p2);
      mealSavePlan(restoreItems(mealPlan(), before, new Set(['m1'])));
      ok('meals: undoing a removal keeps a tick made meanwhile', mealPlan().length === 2 && mealPlan().find(x => x.id === 'm2').eaten === true);
      localStorage.setItem('dp.mealshop', JSON.stringify([{ id: 's1', name: 'Milk', manual: true }, { id: 's2', name: 'Eggs', manual: true }]));
      const r = { n: 1, before: mealShop(), done: new Set(['s1']) };
      mealSaveShop(mealShop().filter(x => x.id !== 's1').concat([{ id: 's3', name: 'Bread', manual: true }]));
      mealShopUnclear(r);
      ok('meals: undoing a clear restores the cleared item and keeps one added since', mealShop().some(x => x.id === 's1') && mealShop().some(x => x.id === 's3'), mealShop().map(x => x.id));
    } finally {
      window.fetch = fSnap;
      keys.forEach(k => { if (snaps[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, snaps[k]); });
    }
  }

  // ---- Audit 4 (2026-11-29): Stats focus minutes come from each session's own length ----
  {
    const keys = ['dp.pomo', 'dp.pomohist', 'dp.pomomin', 'dp.timelog'];
    const snaps = {}; keys.forEach(k => { snaps[k] = localStorage.getItem(k); });
    const pDash = { tab: dashTab, range: dashRange };
    try {
      const T = todayStr(), D1 = addDays(T, -3), D2 = addDays(T, -2);
      const cfg = n => Object.assign({}, POMO_DEFAULTS, { focus: n, act: '' });
      // an old install: 3 sessions with no length, focus at 25 when the new version starts
      localStorage.setItem('dp.pomohist', JSON.stringify({ [D1]: 2, [D2]: 1 }));
      localStorage.removeItem('dp.pomomin');
      localStorage.setItem('dp.pomo', JSON.stringify({ cfg: cfg(25), run: null, done: { d: T, n: 0 } }));
      pomoMinFreeze();
      ok('focus minutes: old sessions are fixed at the length in force on upgrade', pomoMinStore().base === 25, pomoMinStore());
      localStorage.setItem('dp.pomo', JSON.stringify({ cfg: cfg(50), run: null, done: { d: T, n: 0 } }));
      const sumOf = ds => ds.reduce((a, d) => a + pomoMinutes(d, safeParse(localStorage.getItem('dp.pomohist'), {})[d] || 0), 0);
      ok('focus minutes: 25 → 50 no longer doubles history', sumOf([D1, D2]) === 75, sumOf([D1, D2]));
      pomoMinFreeze();
      ok('…and a second start-up keeps the first base', pomoMinStore().base === 25);
      // a session started at 50 and finished: 50 minutes, whatever the setting is later
      pomoStart('focus');
      ok('a focus phase remembers its own length', pomoState().run.mins === 50, pomoState().run);
      const p = pomoState(); p.run.endsAt = Date.now() - 1000; p.cfg.focus = 10; DB.savePomo(p);   // length changed mid-session
      pomoAdvance(true);
      ok('a finished session is stored with the length it ran at', (pomoMinStore().days[T] || {}).m === 50 && (pomoMinStore().days[T] || {}).n === 1, pomoMinStore().days[T]);
      ok('…and Stats counts it at that length', pomoMinutes(T, 1) === 50, pomoMinutes(T, 1));
      // a run started by the old code (no mins) uses the length at the time it finished
      const p2 = pomoState(); p2.run = { phase: 'focus', endsAt: Date.now() - 1000, round: 1 }; p2.cfg.focus = 30; DB.savePomo(p2);
      pomoAdvance(true);
      ok('a run from before `mins` counts at the length then', pomoMinStore().days[T].m === 80 && pomoMinStore().days[T].n === 2, pomoMinStore().days[T]);
      // the other phone's sessions in today's count (synced done.n) use the base
      ok('sessions this phone has no length for use the base', pomoMinutes(T, 3) === 105, pomoMinutes(T, 3));
      // a new install: nothing to fix, so no base until there is a session with no length
      localStorage.removeItem('dp.pomomin'); localStorage.setItem('dp.pomohist', '{}');
      pomoMinFreeze();
      ok('a new install stores no base', !localStorage.getItem('dp.pomomin'));
      ok('…and a day with no record uses the current length', pomoMinutes(D1, 2) === 60, pomoMinutes(D1, 2));
      // garbage in the store does not crash or count
      localStorage.setItem('dp.pomomin', '[1,2]');
      ok('a damaged store reads as empty', pomoMinutes(D1, 1) === 30);
      ok('pomomin is in the backup', BACKUP_KEYS.includes('pomomin'));
      // the Stats card: 2 sessions at 25 + 1 at 50 = 1h 40m, not 3 × the current 30
      stopRunning && stopRunning();
      localStorage.setItem('dp.pomohist', JSON.stringify({ [D1]: 3 }));
      localStorage.setItem('dp.pomomin', JSON.stringify({ base: 25, days: { [D1]: { n: 1, m: 50 } } }));
      localStorage.setItem('dp.pomo', JSON.stringify({ cfg: cfg(30), run: null, done: { d: T, n: 0 } }));
      dashTab = 'overview'; dashRange = 7; renderDash();
      const h2 = [...document.querySelectorAll('#s-dash .card h2')].find(x => /Focus sessions/.test(x.textContent));
      ok('Stats: the focus card sums each session\'s own minutes', !!h2 && h2.textContent.includes(fmtH(100 / 60)) && h2.textContent.includes('3 total'), h2 && h2.textContent);
    } finally {
      dashTab = pDash.tab; dashRange = pDash.range;
      keys.forEach(k => { if (snaps[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, snaps[k]); });
    }
  }

  // ---- Audit 4 (2026-11-29): Stats, History, Calendar, the time tracker ----
  {
    const keys = ['dp.entries', 'dp.habitcfg', 'dp.timelog', 'dp.health', 'dp.tasks', 'dp.docs'];
    const snaps = {}; keys.forEach(k => { snaps[k] = localStorage.getItem(k); });
    const was = { ttDate, ttShowManual, calSel, calMonth, histDay, logDate, curDoc };
    try {
      const T = todayStr();
      localStorage.setItem('dp.timelog', '[]'); localStorage.setItem('dp.health', '{}');
      localStorage.setItem('dp.habitcfg', JSON.stringify([
        { key: 'h1', label: 'Gym', emoji: '💪', sched: { days: [1] } },   // Mondays only
        { key: 'h2', label: 'Read', emoji: '📚' }]));
      reloadCfg();
      let rest = addDays(T, -1); while (new Date(rest + 'T12:00:00').getDay() === 1) rest = addDays(rest, -1);   // a past non-Monday
      const setE = o => localStorage.setItem('dp.entries', JSON.stringify(o));
      // History ▸ one day: a rest day is skipped, as the History list counts it
      setE({ [rest]: { mood: 6, habits: { h2: true } } });
      const hd = historyDayHTML(rest);
      ok('History day page: a scheduled rest day shows as skipped, not missed', /hd-hab skip[^>]*><span class="hd-hk">⤳<\/span>Gym/.test(hd), (hd.match(/hd-hab [a-z]+[^>]*><span class="hd-hk">[^<]*<\/span>\w+/g) || []));
      // Polymath: a ghost day has no score; a rest day does not lower Discipline
      ok('Polymath: a ghost day (habit tapped and untapped) has no score, not 0', polymath({ habits: { h1: false }, updatedAt: 'x', tasks: '' }) === null && polymath({ habits: {} }) === null);
      ok('Polymath: with the day, a rest day is not a missed habit', polymath({ mood: 6, habits: { h2: true } }, rest).discipline === 100, polymath({ mood: 6, habits: { h2: true } }, rest));
      ok('…without a day it reads as before', polymath({ mood: 6, habits: { h2: true } }).discipline === 50);
      // Weekly review: logged days, not entries
      setE({ [addDays(T, -1)]: { mood: 6, habits: {} }, [addDays(T, -2)]: { mood: 7, habits: {} }, [addDays(T, -3)]: { habits: { h2: false } }, [addDays(T, -4)]: { habits: {} } });
      const rv = (coachReview() || []).map(l => l.t).join(' | ');
      ok('Weekly review: ghost days are not counted as logged', /Logged <b>2\/7<\/b>/.test(rv), rv);
      setE({ [addDays(T, -3)]: { habits: { h2: false } } });
      ok('…and a week of only ghost days has no review', coachReview() === null);
      // Your patterns ▸ blind spot: a ghost day is a missed day
      const ents = {}; let gwd = null;
      for (let i = 1; i <= 28; i++) { const d = addDays(T, -i), wd = new Date(d + 'T00:00:00').getDay();
        if (gwd == null) gwd = wd;
        ents[d] = wd === gwd ? { habits: {} } : { journal: 'day ' + i, habits: {} }; }
      setE(ents);
      const names = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
      const bs = computePatterns().find(p => /blind spot/.test(p.head));
      ok('Patterns: ghost days count as missed in the logging blind spot', !!bs && bs.head.indexOf(names[gwd]) === 0, computePatterns().map(p => p.head));
      ok('…and the tip names that day, not "a weekend reminder"', !!bs && !/weekend/.test(bs.sub));
      // Your patterns ▸ next-day effect: a day with no checklist at all is not "the habit not done"
      const nd = {}, base = addDays(T, -40);
      for (let i = 0; i <= 30; i++) {
        const d = addDays(base, i), m = i === 0 ? 5 : i <= 20 ? 8 : 3;
        nd[d] = i < 10 ? { mood: m, habits: { h2: true } } : i < 20 ? { mood: m, habits: { h2: false } } : { mood: m };
      }
      setE(nd);
      const ndp = computePatterns().map(p => p.head);
      ok('Patterns: days with no checklist do not count as "habit not done" for next-day mood', !ndp.some(h => /Read today/.test(h)), ndp);
      // Your patterns ▸ mood trend per real week: someone who logs once a week, +1 a week
      // (since 2026-12-08 a trend needs 10+ days with a mood, so ten weekly logs)
      const sp = {}; for (let i = 0; i < 10; i++) sp[addDays(T, -7 * (9 - i))] = { mood: 1 + i, habits: {} };
      setE(sp);
      const tr = computePatterns().find(p => /Mood trending/.test(p.head));
      ok('Patterns: mood trend is per week of days, not per entry', !!tr && /up 1\.0\/week/.test(tr.head), tr && tr.head);
      ok('dpSlope takes x positions', approx(dpSlope([1, 2, 3, 4, 5], [0, 2, 4, 6, 8]), 0.5));
      // Calendar: a ghost day says nothing was logged; sleep reads in hours and minutes
      setE({ [rest]: { habits: { h2: false } }, [addDays(rest, -1)]: { mood: 6, sleepHours: 7.25, habits: {} } });
      show('cal'); calSel = rest; calMonth = rest.slice(0, 7); renderCal();
      ok('Calendar: a ghost day reads "Nothing logged this day."', /Nothing logged this day\./.test(document.getElementById('s-cal').textContent));
      calSel = addDays(rest, -1); calMonth = calSel.slice(0, 7); renderCal();
      ok('Calendar: sleep shows as 7h 15m, not 7.25h', /😴 7h 15m/.test(document.getElementById('s-cal').textContent) && !/7\.25h/.test(document.getElementById('s-cal').textContent));
      // History list: no ghost rows, and the arrows step over them
      const g1 = addDays(T, -2), r1 = addDays(T, -1), r3 = addDays(T, -3);
      setE({ [g1]: { habits: { h2: false } }, [r1]: { mood: 5, habits: {} }, [r3]: { journal: 'x', habits: {} } });
      histDay = null; show('history'); renderHistory();
      ok('History: a ghost day is not listed', !document.querySelector(`#s-history [data-hday="${g1}"]`) && !!document.querySelector(`#s-history [data-hday="${r1}"]`), document.getElementById('screen-sub').textContent);
      ok('…the count says 2 entries', document.getElementById('screen-sub').textContent === '2 entries');
      ok('…and ‹ › step over it', histNeighbours(r1).older === r3 && histNeighbours(r3).newer === r1);
      // Time: a forgotten night typed in the morning lands last night, not tonight; the future is refused
      const H = new Date().getHours();
      show('time');
      if (H >= 1 && H <= 20) {
        localStorage.setItem('dp.timelog', '[]');
        ttDate = T; ttShowManual = true; renderTime();
        const now = Date.now();
        document.getElementById('tt-m-act').value = 'sleep';
        document.getElementById('tt-m-start').value = fmtClock(now + 3600000);
        document.getElementById('tt-m-end').value = fmtClock(now - 3600000);
        document.getElementById('tt-m-save').click();
        const blk = DB.timelog()[0];
        ok('Time: a block across midnight typed today that has not started is last night\'s', !!blk && blk.start < now && blk.end <= now && todayStr(new Date(blk.start)) === addDays(T, -1), blk && [new Date(blk.start).toString(), new Date(blk.end).toString()]);
        localStorage.setItem('dp.timelog', '[]');
        ttShowManual = true; renderTime();
        document.getElementById('tt-m-act').value = 'work';
        document.getElementById('tt-m-start').value = fmtClock(now + 3600000);
        document.getElementById('tt-m-end').value = fmtClock(now + 2 * 3600000);
        document.getElementById('tt-m-save').click();
        ok('Time: a block that starts later today is refused', DB.timelog().length === 0, DB.timelog());
      } else { ok('Time: manual-block checks need the hour to be 1–20 here (skipped at ' + H + ')', true); ok('(skipped)', true); }
      ttDate = T; renderTime();
      const dIn = document.getElementById('tt-date'); dIn.value = ''; dIn.dispatchEvent(new Event('change', { bubbles: true }));
      ok('Time: clearing the date keeps the day shown', ttDate === T && !/Invalid Date/.test(document.getElementById('s-time').textContent));
      // Lists: a drag that ends after the list was redrawn (a sync pull) must not drop what the redraw brought
      localStorage.setItem('dp.tasks', JSON.stringify([{ id: 'tA', text: 'A', done: false, created: T }, { id: 'tB', text: 'B', done: false, created: T }]));
      show('tasks');
      const hdl = document.querySelector('#task-list [data-id="tA"] [data-drag]');
      const pev = t => { const e = new Event(t, { bubbles: true, cancelable: true }); e.clientX = 10; e.clientY = 10; e.pointerId = 1; return e; };
      hdl.dispatchEvent(pev('pointerdown'));
      const ts = DB.tasks(); ts.unshift({ id: 'tC', text: 'C', done: false, created: T }); DB.saveTasks(ts); show('tasks');
      hdl.dispatchEvent(pev('pointerup'));
      ok('Lists: a drag on a list redrawn mid-drag keeps the item the redraw brought', DB.tasks().some(t => t.id === 'tC'), DB.tasks().map(t => t.id));
      // Tasks: clearing completed tasks does not rewrite a past day's counts when that day is edited
      const Y = addDays(T, -1);
      localStorage.setItem('dp.tasks', JSON.stringify([{ id: 'tA', text: 'A', done: true, doneDate: Y, created: addDays(T, -2) }, { id: 'tB', text: 'B', done: true, doneDate: Y, created: Y }]));
      setE({ [Y]: { mood: 7, tasksDone: 2, tasksPlanned: 2, habits: {}, updatedAt: new Date(Date.now() - 864e5).toISOString() } });
      show('tasks'); document.getElementById('clear-done').click();
      logDate = Y; show('today'); document.getElementById('save-entry').click();
      ok('Tasks: after "Clear completed", editing yesterday keeps its 2 done (not 0)', DB.entry(Y).tasksDone === 2 && DB.entry(Y).tasksPlanned === 2, DB.entry(Y));
      ok('…and its day page still shows them', /<b>2\/2<\/b><span class="hd-tl2">tasks done/.test(historyDayHTML(Y)));
      localStorage.setItem('dp.tasks', JSON.stringify([{ id: 'tD', text: 'D', done: true, doneDate: T, created: T }]));
      setE({ [T]: { mood: 7, tasksDone: 3, tasksPlanned: 3, habits: {} } });
      ok('…while today follows the list (an untick lowers it)', taskCountsKept(T, DB.entry(T)).done === 1);
      // …nor its words (v324): the list lost tasks, the day keeps the text it was saved with; nothing lost, the list is newer
      const tk = [{ id: 'k1', text: 'Buy milk', done: true, doneDate: Y, created: Y }, { id: 'k2', text: 'Call mom, then dad', done: false, created: Y }];
      localStorage.setItem('dp.tasks', JSON.stringify(tk));
      ok('Tasks: a past day with nothing lost takes the list as it is now', tasksKept(Y, { tasks: 'Buy milk, Call mom, then dad', tasksPlanned: 2, tasksDone: 0 }) === 'Buy milk ✓done, Call mom, then dad');
      localStorage.setItem('dp.tasks', JSON.stringify(tk.slice(1)));
      ok('…"Clear completed" does not take a done task out of a past day', tasksKept(Y, { tasks: 'Buy milk ✓done, Call mom, then dad', tasksPlanned: 2, tasksDone: 1 }) === 'Buy milk ✓done, Call mom, then dad');
      setE({ [Y]: { mood: 7, tasks: 'Buy milk ✓done, Call mom, then dad', tasksDone: 1, tasksPlanned: 2, habits: {}, updatedAt: new Date(Date.now() - 864e5).toISOString() } });
      saveDraftNow(Y, Object.assign(JSON.parse(JSON.stringify(DB.entry(Y))), { mood: 8 }));
      ok('…through a real save of that day', DB.entry(Y).mood === 8 && DB.entry(Y).tasks === 'Buy milk ✓done, Call mom, then dad' && DB.entry(Y).tasksDone === 1, DB.entry(Y));
      ok('…a day that came in from a file keeps its text', tasksKept(Y, { tasks: 'from my old sheet' }) === 'from my old sheet');
      ok('…and today always follows the list', tasksKept(T, { tasks: 'old', tasksPlanned: 9, tasksDone: 9 }) === 'Call mom, then dad');
      logDate = T;
      // Write: the article list shows the local day of the last edit, not the UTC one
      const late = new Date(T + 'T23:30:00'), early = new Date(T + 'T00:30:00');
      ok('Write: an edit late in the evening lists on that day', docDay({ updated: late.toISOString() }) === T, late.toISOString());
      ok('Write: an edit just after midnight lists on that day', docDay({ updated: early.toISOString() }) === T, early.toISOString());
      ok('Write: a page with only a created day shows it', docDay({ created: '2026-01-05' }) === '2026-01-05');
    } finally {
      ttDate = was.ttDate; ttShowManual = was.ttShowManual; calSel = was.calSel; calMonth = was.calMonth; histDay = was.histDay; logDate = was.logDate; curDoc = was.curDoc;
      keys.forEach(k => { if (snaps[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, snaps[k]); });
      reloadCfg();
    }
  }

  // ---- Custom goals ----
  const gSnapG = localStorage.getItem('dp.goals'), gSnapE2 = localStorage.getItem('dp.entries');
  ok('goals join BACKUP_KEYS', BACKUP_KEYS.includes('goals'));
  ok('goals reach the sync payload', JSON.stringify(syncState(1).goals) === JSON.stringify(DBgoals()) && /syncState\(/.test(pushState.toString()));
  ok('goals sync item by item', LIST_SYNC.includes('goals') && /listSave\('dp\.goals'/.test(saveGoals.toString()));
  ok('nine measures offered free', GOAL_METRICS.length === 9, GOAL_METRICS.length);
  ok('three timeframes offered', Object.keys(GOAL_PERIODS).length === 3);
  // periods are calendar-true, not rolling
  const gW = goalWindow('w'), gM = goalWindow('m'), gY = goalWindow('y');
  ok('the week window starts on a Monday', new Date(gW.start + 'T00:00:00').getDay() === 1, gW.start);
  ok('the week window is 7 days', gW.days.length === 7);
  ok('the month window starts on the 1st', gW && gM.start.slice(8) === '01', gM.start);
  ok('the month window covers the whole month', gM.days.length === ymDays(todayStr().slice(0, 7)));
  ok('the year window is calendar-true', gY.start.slice(5) === '01-01' && gY.end.slice(5) === '12-31');
  ok('elapsed never exceeds the window', gM.elapsed <= gM.days.length && gY.elapsed <= gY.days.length);
  // progress maths
  const GE = {}; for (let i = 0; i < 7; i++) GE[addDays(todayStr(), -i)] = { mood: 7, habits: {} };
  localStorage.setItem('dp.entries', JSON.stringify(GE));
  localStorage.setItem('dp.goals', JSON.stringify([{ id: 'gu1', k: 'logged', p: 'w', n: 100, at: '' }]));
  let gP = goalProgress(DBgoals()[0]);
  ok('goal progress counts only elapsed days', gP.done === gW.elapsed, gP.done + ' vs ' + gW.elapsed);
  ok('goal progress reports the remaining gap', gP.left === 100 - gP.done);
  ok('goal per-day includes today', Math.abs(gP.perDay - gP.left / (gW.left + 1)) < 1e-9);
  ok('an unmet goal is not hit', gP.hit === false);
  // a met goal must not report a negative gap
  localStorage.setItem('dp.goals', JSON.stringify([{ id: 'gu2', k: 'logged', p: 'w', n: 1, at: '' }]));
  gP = goalProgress(DBgoals()[0]);
  ok('a met goal clamps to 100%', gP.pct === 100, gP.pct);
  ok('a met goal reports no gap', gP.left === 0 && gP.hit === true);
  // suggest comes from the user's own history, or nothing at all
  ok('suggest returns a number or null', [null].concat([goalSuggest('logged', 'w')])
     .some(v => v === null || typeof v === 'number'));
  ok('suggest on an untracked measure returns null', goalSuggest('workout', 'w') === null,
     String(goalSuggest('workout', 'w')));
  ok('an unknown measure yields no progress row', goalProgress({ id: 'x', k: 'nope', p: 'w', n: 5 }) === null);
  if (gSnapG != null) localStorage.setItem('dp.goals', gSnapG); else localStorage.removeItem('dp.goals');
  if (gSnapE2 != null) localStorage.setItem('dp.entries', gSnapE2); else localStorage.removeItem('dp.entries');

  // ---- Month in review ----
  ok('ymDays Jan', ymDays('2026-01') === 31);
  ok('ymDays Feb non-leap', ymDays('2026-02') === 28, ymDays('2026-02'));
  ok('ymDays Feb leap', ymDays('2024-02') === 29, ymDays('2024-02'));
  ok('ymPrev crosses the year', ymPrev('2026-01') === '2025-12', ymPrev('2026-01'));
  ok('ymNext crosses the year', ymNext('2026-12') === '2027-01', ymNext('2026-12'));
  ok('ymLabel is human', ymLabel('2026-07') === 'July 2026', ymLabel('2026-07'));
  const mSnapE = localStorage.getItem('dp.entries'), mSnapT = localStorage.getItem('dp.timelog');
  const ME = {}, mYM = ymPrev(ymOf(todayStr())), mTot = ymDays(mYM);
  const hK = habitCfg().filter(h => !h.hidden).map(h => h.key);
  for (let i = 1; i <= mTot; i++) {
    const hs = {}; hK.forEach(k => { hs[k] = true; });
    ME[mYM + '-' + String(i).padStart(2, '0')] = { mood: 8, energy: 7, sleepHours: 7.5, habits: hs };
  }
  localStorage.setItem('dp.entries', JSON.stringify(ME));
  localStorage.removeItem('dp.timelog');
  const MR = monthReview(mYM);
  ok('month covers every day', MR.logged === mTot && MR.coverage === 100, MR.logged + '/' + mTot);
  ok('a completed month is not partial', MR.partial === false);
  ok('month counts every habit tick', MR.ticks === mTot * hK.length, MR.ticks);
  ok('month counts perfect days', MR.perfect === mTot, MR.perfect);
  ok('month averages mood', Math.abs(MR.mood - 8) < 0.001, MR.mood);
  ok('month finds the best day', MR.best && MR.best.mood === 8);
  // the current month must declare itself partial
  const MRnow = monthReview(ymOf(todayStr()));
  ok('the running month is partial', MRnow.partial === true);
  ok('a partial month only counts elapsed days', MRnow.elapsed <= MRnow.total);
  // cards drop rather than render empty
  const mNames = mrCards(MR).map(c => c.t);
  ok('no time tracked drops the time card', !mNames.includes('Where the time went'), mNames.join(','));
  ok('month deck always has the shape card', mNames[0] === 'The month');
  ok('month deck lists habits', mNames.includes('Habits'));
  // a month with nothing logged must not divide by zero
  const MRempty = monthReview('2019-03');
  ok('an empty month does not blow up', MRempty.logged === 0 && MRempty.ticks === 0);
  ok('an empty month reports no best day', MRempty.best === null);
  if (mSnapE != null) localStorage.setItem('dp.entries', mSnapE); else localStorage.removeItem('dp.entries');
  if (mSnapT != null) localStorage.setItem('dp.timelog', mSnapT); else localStorage.removeItem('dp.timelog');

  // ---- Post-activity save ----
  const sSnapT = localStorage.getItem('dp.timelog');
  const sNow = Date.now(), sAct = allActs()[0].id;
  DB.saveTimelog([{ id: 'utA', act: sAct, start: sNow - 5400000, end: sNow - 600000, upd: sNow }]);
  ok('save sheet threshold is 2 minutes', SAVE_MIN_MS === 120000);
  saveSheetOpen('utA');
  ok('save sheet targets the block', saveState.id === 'utA');
  saveState.title = '  rewrote   the parser  '; saveState.rpe = 7; saveState.note = ' flow state ';
  saveSheetCommit();
  let sSeg = DB.timelog().find(x => x.id === 'utA');
  ok('save writes a normalised title', sSeg.t === 'rewrote the parser', sSeg.t);
  ok('save writes the effort rating', sSeg.rpe === 7);
  ok('save writes a trimmed note', sSeg.note === 'flow state', sSeg.note);
  ok('save touches upd for the sync differ', sSeg.upd >= sNow);
  // empty values must be DELETED, never stored as ''
  saveSheetOpen('utA');
  saveState.title = ''; saveState.rpe = null; saveState.note = '   ';
  saveSheetCommit();
  sSeg = DB.timelog().find(x => x.id === 'utA');
  ok('cleared title is deleted not blanked', !('t' in sSeg));
  ok('cleared effort is deleted not blanked', !('rpe' in sSeg));
  ok('cleared note is deleted not blanked', !('note' in sSeg));
  // the block must already be saved before the sheet is ever offered
  DB.saveTimelog([{ id: 'utB', act: sAct, start: sNow - 3600000, end: null, upd: sNow }]);
  startAct(sAct);
  const sEnded = DB.timelog().find(x => x.id === 'utB');
  ok('stopping ends the block regardless of the sheet', sEnded && sEnded.end != null);
  ok('a long block offers the sheet', saveState.id === 'utB', saveState.id);
  saveSheetClose();
  // a short block stops silently
  DB.saveTimelog([{ id: 'utC', act: sAct, start: Date.now() - 30000, end: null, upd: Date.now() }]);
  saveState.id = null;
  startAct(sAct);
  ok('a short block does not offer the sheet', saveState.id === null, saveState.id);
  // a title cap keeps a pasted paragraph out of the sync payload
  DB.saveTimelog([{ id: 'utD', act: sAct, start: sNow - 900000, end: sNow, upd: sNow }]);
  saveSheetOpen('utD'); saveState.title = 'x'.repeat(300); saveState.note = 'y'.repeat(900);
  saveSheetCommit();
  const sCap = DB.timelog().find(x => x.id === 'utD');
  ok('title is capped at 80', sCap.t.length === 80, sCap.t.length);
  ok('note is capped at 500', sCap.note.length === 500, sCap.note.length);
  if (sSnapT != null) localStorage.setItem('dp.timelog', sSnapT); else localStorage.removeItem('dp.timelog');

  // ---- Weekly cadence ----
  const wSnapE = localStorage.getItem('dp.entries');
  ok('weekStart maps a Sunday back to Monday', weekStart('2026-08-30') === '2026-08-24', weekStart('2026-08-30'));
  ok('weekStart is idempotent on a Monday', weekStart('2026-08-24') === '2026-08-24');
  const wTW = weekStart(todayStr()), WE = {};
  // five qualifying weeks, then only one day in the week still in progress
  for (let k = 1; k <= 5; k++) { const ws = addDays(wTW, -7 * k);
    for (let i = 0; i < 4; i++) WE[addDays(ws, i)] = { mood: 7, habits: {} }; }
  WE[wTW] = { mood: 7, habits: {} };
  localStorage.setItem('dp.entries', JSON.stringify(WE));
  let wS = weekStreak();
  ok('an unfinished week never breaks the weekly streak', wS.streak === 5, wS.streak);
  ok('an unfinished week is not banked', wS.current.ok === false);
  ok('weekly threshold is fixed at 3', wS.min === 3 && WEEK_MIN === 3);
  ok('unbanked line says how many more are needed', /more<\/b> to count it/.test(weekLineHTML()));
  // bank it
  for (let i = 0; i < 3; i++) WE[addDays(wTW, i)] = { mood: 7, habits: {} };
  localStorage.setItem('dp.entries', JSON.stringify(WE));
  wS = weekStreak();
  ok('a banked week counts toward what you see', wS.current.ok && wS.live === 6, wS.live);
  ok('banked line says the week counted', /This week counted/.test(weekLineHTML()));
  // a genuinely missed week does break it
  const WE2 = {};
  for (let k = 1; k <= 5; k++) { if (k === 3) continue; const ws = addDays(wTW, -7 * k);
    for (let i = 0; i < 4; i++) WE2[addDays(ws, i)] = { mood: 7, habits: {} }; }
  localStorage.setItem('dp.entries', JSON.stringify(WE2));
  ok('a missed week does break the weekly streak', weekStreak().streak === 2, weekStreak().streak);
  // a two-day week does not qualify
  const WE3 = {}; const ws3 = addDays(wTW, -7);
  for (let i = 0; i < 2; i++) WE3[addDays(ws3, i)] = { mood: 7, habits: {} };
  localStorage.setItem('dp.entries', JSON.stringify(WE3));
  ok('a two-day week does not qualify', weekStreak().streak === 0);
  // a malformed key must not bucket as NaN
  localStorage.setItem('dp.entries', JSON.stringify(Object.assign({ '': { mood: 5 } }, WE)));
  ok('weekBuckets ignores malformed keys', weekBuckets().every(b => /^\d{4}-\d{2}-\d{2}$/.test(b.start)));
  if (wSnapE != null) localStorage.setItem('dp.entries', wSnapE); else localStorage.removeItem('dp.entries');

  // ---- Habit cues (implementation intentions) ----
  const cSnapC = localStorage.getItem('dp.habitcfg'), cSnapDate = logDate;
  localStorage.setItem('dp.habitcfg', JSON.stringify([
    { key: 'cq', emoji: '📖', label: 'Read' }, { key: 'cw', emoji: '🏋️', label: 'Lift' }]));
  reloadCfg();
  const cH = habitCfg()[0];
  logDate = todayStr();
  // the regression that matters: with no cue the markup must be exactly what it always was
  ok('no cue leaves chip markup unchanged',
     chipTextHTML(cH) === '<span class="hlbl">' + escapeHtml(cH.label) + '</span>', chipTextHTML(cH));
  ok('habitCue is empty for an unset habit', habitCue(cH) === '');
  const cCfg = habitCfg(); cCfg[0].cue = 'after my morning coffee'; saveHabitCfg(cCfg);
  ok('cue renders on the chip', /hcue/.test(chipTextHTML(habitCfg()[0])));
  ok('cue renders its text', /after my morning coffee/.test(chipTextHTML(habitCfg()[0])));
  // a plan for a past day is noise
  logDate = addDays(todayStr(), -3);
  ok('cue is suppressed on a past day', !/hcue/.test(chipTextHTML(habitCfg()[0])));
  logDate = todayStr();
  // escaping on all three surfaces
  const cCfg2 = habitCfg(); cCfg2[0].cue = '<img src=x onerror=alert(1)> "q" & amp'; saveHabitCfg(cCfg2);
  const cH2 = habitCfg()[0];
  ok('cue escapes html on the chip', /&lt;img/.test(chipTextHTML(cH2)) && !/<img/.test(chipTextHTML(cH2)));
  ok('cue escapes html on the habits line', /&lt;img/.test(cueLineHTML(cH2)) && !/<img/.test(cueLineHTML(cH2)));
  ok('cue escapes html in the editor value', /&lt;img/.test(cueInputHTML(cH2)) && !/<img/.test(cueInputHTML(cH2)));
  // the editor row must never carry data-id, or enableDrag reorders phantom rows
  ok('cue editor row has no data-id', !/data-id/.test(cueInputHTML(cH2)));
  ok('cue editor caps length', new RegExp('maxlength="' + CUE_MAX + '"').test(cueInputHTML(cH2)));
  // empty is deleted, never stored, or every device sees habitcfg as changed
  const cCfg3 = habitCfg(); delete cCfg3[0].cue; saveHabitCfg(cCfg3);
  ok('cleared cue is deleted not blanked', !('cue' in habitCfg()[0]));
  ok('unset habit shows the plan prompt', /Plan a when/.test(cueLineHTML(habitCfg()[0])));
  logDate = cSnapDate;
  if (cSnapC != null) localStorage.setItem('dp.habitcfg', cSnapC); else localStorage.removeItem('dp.habitcfg');
  reloadCfg(); _goalMap = null;

  // ---- Awards ----
  const aSnapE = localStorage.getItem('dp.entries'), aSnapC = localStorage.getItem('dp.habitcfg'),
        aSnapA = localStorage.getItem('dp.awards'), aSnapI = localStorage.getItem('dp.awardsInit'),
        aSnapS = localStorage.getItem('dp.sampleMeta');
  localStorage.setItem('dp.habitcfg', JSON.stringify([{ key: 'w', emoji: '🏋️', label: 'W', added: '2000-01-01' }]));
  const AE = {}; for (let i = 200; i >= 0; i--) AE[addDays(todayStr(), -i)] = { mood: 7, habits: { w: true } };
  localStorage.setItem('dp.entries', JSON.stringify(AE));
  localStorage.removeItem('dp.awards'); localStorage.setItem('dp.awardsInit', '1');
  localStorage.removeItem('dp.sampleMeta');
  syncAwards();
  const aPeak = awardList().filter(a => a.grp === 'strength' && a.earned).length;
  ok('strength awards earned at peak', aPeak >= 4, aPeak);
  // decay the EMA by removing the last 10 days — earned awards must NOT be revoked
  for (let i = 0; i < 10; i++) delete AE[addDays(todayStr(), -i)];
  localStorage.setItem('dp.entries', JSON.stringify(AE));
  const aAfter = awardList().filter(a => a.grp === 'strength' && a.earned).length;
  ok('awards are never revoked', aAfter === aPeak, aPeak + ' -> ' + aAfter);
  // one stray old date must not zero habit strength
  AE['2010-01-01'] = { mood: 5, habits: {} };
  localStorage.setItem('dp.entries', JSON.stringify(AE));
  ok('a stray 2010 entry does not zero strength', bestHabitStrength() > 0, bestHabitStrength());
  // sample data must never write to the permanent ledger
  localStorage.removeItem('dp.awards');
  localStorage.setItem('dp.sampleMeta', JSON.stringify({ dates: ['x'] }));
  syncAwards();
  ok('sample data earns no real awards', Object.keys(awardLog()).length === 0);
  localStorage.removeItem('dp.sampleMeta');
  if (aSnapE != null) localStorage.setItem('dp.entries', aSnapE); else localStorage.removeItem('dp.entries');
  if (aSnapC != null) localStorage.setItem('dp.habitcfg', aSnapC); else localStorage.removeItem('dp.habitcfg');
  if (aSnapA != null) localStorage.setItem('dp.awards', aSnapA); else localStorage.removeItem('dp.awards');
  if (aSnapI != null) localStorage.setItem('dp.awardsInit', aSnapI); else localStorage.removeItem('dp.awardsInit');
  if (aSnapS != null) localStorage.setItem('dp.sampleMeta', aSnapS); else localStorage.removeItem('dp.sampleMeta');
  _goalMap = null;

  /* A reminder created during onboarding IS saved and IS listed in Settings — but the saved
     row and the blank add-row below it were visually identical (both time + text + button,
     both defaulting to 21:00), so it read as "my reminder never saved". These assert the two
     things that keep them distinguishable: saved rows live in their own .rem-list container,
     and a heading marks where that list ends and the add-form begins. */
  (function () {
    const rSnap = localStorage.getItem('dp.reminders');
    localStorage.setItem('dp.reminders', JSON.stringify(
      [{ id: 'remTEST1', time: '21:00', label: 'Log my day', enabled: true, mode: 'notify' }]));
    settingsPage = 'reminders'; renderSettings();   // Settings ▸ Reminders (v250)
    const card = [...document.querySelectorAll('#s-settings .card')]
      .find(c => /Reminders/.test((c.querySelector('h2') || {}).textContent || ''));
    ok('settings has a Reminders card', !!card);
    if (card) {
      ok('a saved reminder is listed', !!card.querySelector('[data-remid="remTEST1"]'));
      ok('saved reminder is editable (time + label inputs)',
        !!card.querySelector('[data-rem-time="remTEST1"]') && !!card.querySelector('[data-rem-label="remTEST1"]'));
      ok('saved reminder is deletable', !!card.querySelector('[data-rem-del="remTEST1"]'));
      ok('saved rows sit in their own list container', !!card.querySelector('.rem-list'));
      const h = card.querySelector('.rem-add-h');
      ok('add-form is separated by a heading', !!h && /add another/i.test(h.textContent));
      ok('saved row is not inside the add-form',
        !card.querySelector('.task-add [data-remid]'));
    }
    localStorage.removeItem('dp.reminders');
    renderSettings();
    const card2 = [...document.querySelectorAll('#s-settings .card')]
      .find(c => /Reminders/.test((c.querySelector('h2') || {}).textContent || ''));
    const h2 = card2 && card2.querySelector('.rem-add-h');
    ok('empty state says "Add a reminder", not "Add another"', !!h2 && /add a reminder/i.test(h2.textContent));
    if (rSnap != null) localStorage.setItem('dp.reminders', rSnap); else localStorage.removeItem('dp.reminders');
    settingsPage = null; renderSettings();
    /* Settings home is a short list of labelled groups; each row opens one page. */
    const groups = [...document.querySelectorAll('#s-settings .set-h')].map(h => h.textContent);
    ok('settings home is grouped', ['Make it yours', 'Reminders & tracking', 'Your data', 'Help'].every(g => groups.includes(g)), groups.join(' | '));
    ok('the home holds no setting cards of its own', !document.querySelector('#s-settings .card:not(.alarm-warn)'));
    const pages = [...document.querySelectorAll('#s-settings [data-set-page]')].map(b => b.dataset.setPage);
    ok('every page row opens a page that renders', pages.length >= 6 && pages.every(k => {
      settingsPage = k; renderSettings();
      // a back button alone would pass on an empty page — require the page's own content
      const ok1 = !!document.getElementById('set-back') && settingsPage === k
        && document.querySelectorAll('#s-settings .card').length > 0
        && (document.getElementById('s-settings').textContent || '').trim().length > 120;
      settingsPage = null; return ok1; }), pages.join(','));
    renderSettings();
    /* Every switch says it is a switch, whether it is on, and what it switches. */
    settingsPage = 'tracking'; renderSettings();
    const togs = [...document.querySelectorAll('#s-settings .at-tog')];
    ok('settings switches are announced as switches with a state and a name', togs.length > 3 && togs.every(t =>
      t.getAttribute('role') === 'switch' && /^(true|false)$/.test(t.getAttribute('aria-checked') || '') && (t.getAttribute('aria-label') || '').length > 1),
      togs.map(t => t.outerHTML.slice(0, 90)));
    settingsPage = 'widgets'; renderSettings();
    const st0 = document.querySelector('#s-settings [data-sec-toggle]');
    const was = st0.getAttribute('aria-checked'); st0.click();
    const st1 = document.querySelector('#s-settings [data-sec-toggle="' + st0.dataset.secToggle + '"]');
    ok('flipping a switch flips its announced state', st1.getAttribute('aria-checked') !== was);
    st1.click();
    const nudgeRow = document.querySelector('#s-settings [data-widget-toggle="dp.nudgeOff"]');
    ok('Settings ▸ widgets names the come-back nudges honestly', !!nudgeRow &&
       /Come-back nudges/.test(nudgeRow.closest('.at-row').textContent) && /none after 30 days/.test(nudgeRow.closest('.at-row').textContent) &&
       !/nothing else ever/.test(document.getElementById('s-settings').textContent));
    settingsPage = null; renderSettings();
    /* Picking Settings again — menu, pinned tab, More — lands on the home and disarms a
       half-started delete. It used to redraw whichever page was open, still armed. */
    settingsPage = 'wipe'; renderSettings(); _wipeStage = 1; renderSettings();
    navigateTo('settings');
    ok('choosing Settings again opens its home', settingsPage === null && !document.getElementById('set-back'));
    ok('…and a half-started delete is disarmed', _wipeStage === 0);
    /* A re-render after an async reply must not paint Settings over another screen. */
    show('notes');
    renderSettingsIfShown();
    ok('a late reply does not repaint Settings over Notes', document.getElementById('screen-title').textContent === 'Notes');
    show('settings');
  })();

  /* ---- PROJECTS ---- */
  (function () {
    const pSnap = localStorage.getItem('dp.projects'), tSnap = localStorage.getItem('dp.timelog');
    const H = 3600000, now = Date.now();
    const mk = o => Object.assign({ name: 'x', status: 'active', act: '', steps: [], miles: [],
      notes: [], links: [], color: '#5570dd', created: todayStr(), prio: 2, outcome: '', due: '' }, o);

    // --- hours are exact: a block belongs to ONE project, or none ---
    const monday = (() => { const d = new Date(); d.setHours(9, 0, 0, 0);
      d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); })();
    localStorage.setItem('dp.projects', JSON.stringify([mk({ id: 'pA' }), mk({ id: 'pB' })]));
    localStorage.setItem('dp.timelog', JSON.stringify([
      { id: 'b1', act: 'work', start: monday, end: monday + 2 * H, upd: 1, pid: 'pA' },
      { id: 'b2', act: 'work', start: monday + 3 * H, end: monday + 4 * H, upd: 1, pid: 'pB' },
      { id: 'b3', act: 'work', start: monday + 5 * H, end: monday + 6 * H, upd: 1 },
      { id: 'b4', act: 'work', start: monday - 7 * 24 * H, end: monday - 7 * 24 * H + 4 * H, upd: 1, pid: 'pA' },
    ]));
    ok('project hours count only tagged blocks', pjMs('pA') === 6 * H, pjMs('pA') / H);
    ok('a shared activity does not leak hours between projects', pjMs('pB') === 1 * H, pjMs('pB') / H);
    ok('an untagged block belongs to no project',
      pjMs('pA') + pjMs('pB') === 7 * H && DB.timelog().length === 4);
    ok('this-week hours exclude last week', pjWeekMs('pA') === 2 * H, pjWeekMs('pA') / H);
    const wk = pjWeeks('pA', 8);
    ok('week buckets land in the right slot', wk.length === 8 && wk[7] === 2 && wk[6] === 4, wk.join(','));

    // --- a running block counts up to now, not to zero ---
    localStorage.setItem('dp.timelog', JSON.stringify(
      [{ id: 'r1', act: 'work', start: now - 90 * 60000, end: null, upd: 1, pid: 'pA' }]));
    const runMs = pjMs('pA');
    ok('a running block counts toward its project', runMs > 88 * 60000 && runMs < 92 * 60000, runMs / 60000);

    // --- progress: no plan is NOT 0% ---
    localStorage.setItem('dp.timelog', '[]');
    ok('a project with no steps has no fake progress', pjProgress(pjNorm(mk({ id: 'p0' }))) === null);
    const pr = pjProgress(pjNorm(mk({ id: 'p0',
      steps: [{ id: 'a', done: true }, { id: 'b', done: false }], miles: [{ id: 'c', done: true }] })));
    ok('progress counts steps AND milestones', pr.done === 2 && pr.tot === 3 && pr.pct === 67, JSON.stringify(pr));

    // --- health badges, worst-first ---
    const H2 = p => pjHealth(pjNorm(p)).k;
    const openStep = [{ id: 's', text: 'a', done: false }];
    ok('overdue beats everything', H2(mk({ id: '1', due: addDays(todayStr(), -5), steps: openStep })) === 'overdue');
    ok('due within 3 days warns', H2(mk({ id: '2', due: addDays(todayStr(), 2), steps: openStep })) === 'due');
    ok('an active project untouched a week is stalled',
      H2(mk({ id: '3', steps: openStep, notes: [{ id: 'n', at: now - 12 * 86400000, text: 'x' }] })) === 'stalled');
    ok('recent work is on track',
      H2(mk({ id: '4', steps: openStep, notes: [{ id: 'n', at: now - 2 * 86400000, text: 'x' }] })) === 'on');
    /* Paused deliberately outranks overdue: you put it down on purpose, so nagging about a
       date you already chose to miss would be wrong. */
    ok('paused is not reported as overdue',
      H2(mk({ id: '5', status: 'paused', due: addDays(todayStr(), -9), steps: openStep })) === 'paused');
    ok('a finished project is never overdue',
      H2(mk({ id: '6', status: 'done', due: addDays(todayStr(), -9), steps: openStep })) === 'done');
    ok('all steps done clears an overdue flag',
      H2(mk({ id: '7', due: addDays(todayStr(), -5), steps: [{ id: 's', done: true, doneAt: now }] })) !== 'overdue');

    // --- startAct tags, and switches project on the same activity ---
    localStorage.setItem('dp.timelog', '[]');
    startAct('work', 'pA');
    const first = runningSeg();
    ok('startAct tags the new block with the project', first && first.pid === 'pA');
    ok('two blocks made in the same millisecond get different ids',
      new Set(DB.timelog().map(x => x.id)).size === DB.timelog().length);
    startAct('work', 'pB');
    const second = runningSeg();
    ok('same activity for another project opens a NEW block', second && second.id !== first.id && second.pid === 'pB');
    ok('the previous project\'s block was closed, keeping its own pid',
      DB.timelog().find(x => x.id === first.id).end != null &&
      DB.timelog().find(x => x.id === first.id).pid === 'pA');
    startAct('work', 'pB');
    ok('same activity AND same project stops the timer', runningSeg() == null);
    startAct('work');
    ok('an untagged start carries no pid', !('pid' in runningSeg()));
    localStorage.setItem('dp.timelog', '[]');

    // --- the screen renders, and reaches the detail view ---
    localStorage.setItem('dp.projects', JSON.stringify([mk({ id: 'pS', name: 'Screen test', steps: openStep })]));
    const before = pjOpen; pjOpen = null;
    renderProjects();
    const el = document.getElementById('s-projects');
    ok('projects screen renders a card per project', !!el.querySelector('[data-pj-open="pS"]'));
    ok('projects screen has a create button', !!document.getElementById('pj-add-open'));
    pjOpen = 'pS'; renderProjects();
    ok('detail view renders', !!document.getElementById('pj-back') && !!document.getElementById('pj-timer'));
    ok('detail view has a back button, milestones, steps, log and links',
      ['pj-mile-add', 'pj-step-add', 'pj-note-add', 'pj-link-add', 'pj-del'].every(i => !!document.getElementById(i)));
    ok('the timer needs no activity picked first', !document.getElementById('pj-timer').disabled);
    ok('there is no borrowed-activity picker any more', !document.querySelector('[data-pj-field="act"]'));

    /* Time on a project is logged AS the project. Three projects all timed under "Work" were
       indistinguishable on the timeline, in the legend, in the breakdown and in the Android
       notification — every one of which resolves a block through actById. */
    localStorage.setItem('dp.timelog', '[]');
    document.getElementById('pj-timer').click();
    const pr1 = runningSeg();
    ok('starting a project logs under the project\'s own activity id', pr1 && pr1.act === PJ_ACT + 'pS', pr1 && pr1.act);
    ok('and is still tagged so the hours count', pr1 && pr1.pid === 'pS');
    const shown = actById(pr1.act);
    ok('the block resolves to the project name, not a borrowed tag', shown.name === 'Screen test', shown.name);
    ok('the block carries the project colour', shown.color === '#5570dd', shown.color);
    ok('two projects are distinguishable on the timeline',
      actById(PJ_ACT + 'pS').name !== actById(PJ_ACT + 'nope').name);
    /* Without a tombstone a deleted project's blocks resolve to the raw string "pj:pS". */
    localStorage.setItem('dp.pjnames', JSON.stringify({ zz: { name: 'Old thing', color: '#dd7a3c' } }));
    ok('a deleted project\'s history stays readable', actById(PJ_ACT + 'zz').name === 'Old thing');
    ok('and is marked as gone', actById(PJ_ACT + 'zz').gone === true);
    ok('an unknown project never shows a raw id', !/^pj:/.test(actById(PJ_ACT + 'never').name));
    localStorage.removeItem('dp.pjnames');
    ok('project names are backed up', BACKUP_KEYS.includes('pjnames'));
    /* Project pseudo-activities must not leak into the activity grid or the customiser. */
    ok('projects do not appear in the normal activity list', !allActs().some(a => /^pj:/.test(a.id)));
    localStorage.setItem('dp.timelog', '[]');
    pjOpen = before;

    // --- Projects is reachable from the nav ---
    ok('projects is a nav destination', !!navCfg().find(n => n.k === 'projects'));
    ok('projects has a render function', typeof RENDER.projects === 'function');
    ok('projects is backed up', BACKUP_KEYS.includes('projects'));

    if (pSnap != null) localStorage.setItem('dp.projects', pSnap); else localStorage.removeItem('dp.projects');
    if (tSnap != null) localStorage.setItem('dp.timelog', tSnap); else localStorage.removeItem('dp.timelog');
  })();

  /* ---- GAP FILLER ---- */
  (function () {
    const tSnap = localStorage.getItem('dp.timelog'), sSnap = localStorage.getItem('dp.gapskip');
    const H = 3600000;
    // Weekdays: work 09-12 and 13-17. Weekends: reading 09-12. Every night: sleep 22-06:30.
    const build = () => {
      const log = [];
      for (let i = 2; i <= 42; i++) {
        const ds = addDays(todayStr(), -i), b0 = new Date(ds + 'T00:00:00').getTime();
        const wknd = [0, 6].includes(new Date(ds + 'T00:00:00').getDay());
        log.push({ id: 'a' + i, act: 'sleep', start: b0 - 2 * H, end: b0 + 6.5 * H, upd: 1 });
        log.push({ id: 'b' + i, act: wknd ? 'read' : 'work', start: b0 + 9 * H, end: b0 + 12 * H, upd: 1 });
        if (!wknd) log.push({ id: 'c' + i, act: 'work', start: b0 + 13 * H, end: b0 + 17 * H, upd: 1 });
      }
      return log;
    };
    const pastDay = wantWeekend => {
      for (let i = 1; i < 40; i++) {
        const ds = addDays(todayStr(), -i);
        if (gapIsWeekend(ds) === wantWeekend) return ds;
      }
    };
    localStorage.removeItem('dp.gapskip');

    // --- a weekday with two tracked blocks leaves gaps, split where the guess changes ---
    /* build() seeds days 2..42 back. Whether the target day falls inside that range depends
       on what weekday today is — on a Sunday the most recent weekday IS day 2 and arrives
       pre-filled, so the gaps the test needs do not exist. Strip the target day explicitly
       instead of relying on the calendar, the way the weekend case below already does. */
    const wd = pastDay(false), wb = new Date(wd + 'T00:00:00').getTime();
    const clearDay = (arr, b0) => arr.filter(x => !(x.start < b0 + 86400000 && x.end > b0 + 7 * H));
    let log = clearDay(build(), wb);
    log.push({ id: 'y1', act: 'sleep', start: wb - 2 * H, end: wb + 6.5 * H, upd: 1 });
    log.push({ id: 'y2', act: 'gym', start: wb + 12 * H, end: wb + 13 * H, upd: 1 });
    localStorage.setItem('dp.timelog', JSON.stringify(log));

    const raw = gapsRaw(wd);
    ok('a day with two tracked blocks has two raw gaps', raw.length === 2, raw.length);
    const rows = gapSegments(wd);
    /* The clamp loop used to iterate every row accumulated so far, re-clamping the FIRST
       gap's rows to the SECOND gap's bounds and inverting them, so with two gaps in a day
       only the last one was ever offered. */
    ok('rows come from every gap, not just the last one',
      rows.some(r => r.a < wb + 12 * H) && rows.some(r => r.a >= wb + 13 * H));
    ok('every row is at least the minimum length', rows.every(r => r.b - r.a >= GAP_MIN_MS));
    ok('no row overlaps a tracked block',
      rows.every(r => !segsForDay(wd).some(x => Math.min(x.b, r.b) - Math.max(x.a, r.a) > 0)));
    ok('rows never overlap each other',
      rows.every((r, i) => rows.slice(i + 1).every(o => Math.min(o.b, r.b) - Math.max(o.a, r.a) <= 0)));

    const at = h => rows.find(r => r.a === wb + h * H);
    ok('09:00 on a weekday is guessed as work', at(9) && at(9).pred.act === 'work',
      at(9) && at(9).pred.act);
    ok('13:00 on a weekday is guessed as work', at(13) && at(13).pred.act === 'work');
    ok('a window with no history gets no guess', at(6.5) ? at(6.5).pred.act === null : true);
    ok('a named guess always carries its support',
      rows.filter(r => r.pred.act).every(r => r.pred.days >= GAP_MIN_DAYS && r.pred.sampleDays >= r.pred.days));
    ok('a named guess always meets the share floor',
      rows.filter(r => r.pred.act).every(r => r.pred.share >= GAP_MIN_SHARE));

    // --- the weekday/weekend split is the whole point ---
    const we = pastDay(true), eb = new Date(we + 'T00:00:00').getTime();
    log = clearDay(build(), eb);
    log.push({ id: 'w1', act: 'sleep', start: eb - 2 * H, end: eb + 6.5 * H, upd: 1 });
    localStorage.setItem('dp.timelog', JSON.stringify(log));
    const wrows = gapSegments(we);
    const w9 = wrows.find(r => r.a === eb + 9 * H);
    ok('09:00 on a weekend is guessed as reading, not work', w9 && w9.pred.act === 'read',
      w9 && w9.pred.act);
    ok('the weekend guess says it used weekend days', w9 && w9.pred.basis === 'weekend days');

    // --- never nag about the future ---
    ok('today\'s gaps never run past now', gapSegments(todayStr()).every(r => r.b <= Date.now() + 2000));

    // --- accepting writes exactly the offered range, and the row then disappears ---
    localStorage.setItem('dp.timelog', JSON.stringify(log));
    const target = gapSegments(we).find(r => r.pred.act);
    const before = DB.timelog().length;
    const savedTtDate = ttDate;
    gapFill(we, target.a, target.b, target.pred.act);
    const added = DB.timelog().find(s => s.start === target.a && s.end === target.b);
    ok('accepting a guess writes one block over exactly that range',
      !!added && added.act === target.pred.act && DB.timelog().length === before + 1);
    ok('the filled range is no longer offered', !gapSegments(we).some(r => r.a === target.a));

    // --- leaving blank is remembered ---
    const next = gapSegments(we)[0];
    gapSkip(we, next.a);
    ok('leave-blank is remembered', !gapSegments(we).some(r => r.a === next.a));
    ok('leave-blank does not silence a different day',
      !gapSkipped(addDays(we, -1), next.a));
    ok('gap skips are backed up', BACKUP_KEYS.includes('gapskip'));

    // --- an empty log must not manufacture questions ---
    localStorage.setItem('dp.timelog', '[]');
    ok('no history means no rows at all', gapSegments(addDays(todayStr(), -1)).length === 0);
    /* One tracked day is not a pattern. Without this floor the card appeared on every past
       day of a fresh install asking "00:00-24:00, what were you doing?" */
    const oneDay = addDays(todayStr(), -3), ob = new Date(oneDay + 'T00:00:00').getTime();
    localStorage.setItem('dp.timelog', JSON.stringify(
      [{ id: 'o1', act: 'work', start: ob + 9 * H, end: ob + 10 * H, upd: 1 }]));
    ok('a single tracked day is not enough to start guessing',
      gapSegments(addDays(todayStr(), -1)).length === 0);

    /* A wholly untracked day is one 24h gap; only windows history can actually name are
       offered, so it never becomes a single useless "what were you doing all day?" row. */
    const blank = pastDay(false), bb = new Date(blank + 'T00:00:00').getTime();
    localStorage.setItem('dp.timelog', JSON.stringify(build().filter(x =>
      !(x.end > bb && x.start < bb + 86400000))));   // fully blank, including the night block
    localStorage.removeItem('dp.gapskip');
    const brows = gapSegments(blank);
    ok('an untracked day offers only windows with a real guess',
      brows.length > 0 && brows.every(r => !!r.pred.act), brows.length);

    ttDate = savedTtDate;
    if (tSnap != null) localStorage.setItem('dp.timelog', tSnap); else localStorage.removeItem('dp.timelog');
    if (sSnap != null) localStorage.setItem('dp.gapskip', sSnap); else localStorage.removeItem('dp.gapskip');
  })();

  /* ---- TROPHY CASE (v217 medals) ---- */
  (function () {
    /* Rank must come from position WITHIN a family. Consistency has 11 tiers and Weeks has 6,
       so an absolute tier index would rank the hardest weekly award below an easy streak. */
    const first = g => awRank({ grp: g, tier: AWARD_FAMILIES.find(f => f.grp === g).tiers[0] }).k;
    const last = g => { const f = AWARD_FAMILIES.find(x => x.grp === g);
      return awRank({ grp: g, tier: f.tiers[f.tiers.length - 1] }).k; };
    ok('the easiest tier of every family is bronze',
      AWARD_FAMILIES.every(f => first(f.grp) === 'bronze'),
      AWARD_FAMILIES.map(f => f.grp + ':' + first(f.grp)).join(' '));
    ok('the hardest tier of every family is diamond',
      AWARD_FAMILIES.every(f => last(f.grp) === 'diamond'),
      AWARD_FAMILIES.map(f => f.grp + ':' + last(f.grp)).join(' '));
    ok('the top weekly award outranks an easy streak award',
      AW_RANKS.findIndex(r => r.k === last('weeks')) > AW_RANKS.findIndex(r => r.k === first('streak')));
    ok('rank never falls as the tier rises', AWARD_FAMILIES.every(f => {
      let prev = -1;
      return f.tiers.every(t => { const i = AW_RANKS.findIndex(r => r.k === awRank({ grp: f.grp, tier: t }).k);
        const okk = i >= prev; prev = i; return okk; });
    }));
    ok('every award resolves to a known rank',
      awardList().every(a => AW_RANKS.some(r => r.k === awRank(a).k)));

    // --- the screen renders both filters, and locked medals are not tappable ---
    const eSnap = localStorage.getItem('dp.entries'), aSnap = localStorage.getItem('dp.awards');
    const ents = {}; for (let i = 0; i < 14; i++) ents[addDays(todayStr(), -i)] = { mood: 7, energy: 7 };
    localStorage.setItem('dp.entries', JSON.stringify(ents));
    const prevF = awFilter;
    awFilter = 'all'; renderAwards();
    const el = document.getElementById('s-awards');
    const all = el.querySelectorAll('.aw-medal');
    ok('every award has a medal in the All view', all.length === awardList().length, all.length);
    ok('locked medals are not buttons',
      [...el.querySelectorAll('.aw-medal.locked')].every(m => m.tagName !== 'BUTTON'));
    ok('unlocked medals open a share card',
      [...el.querySelectorAll('.aw-medal:not(.locked)')].every(m => !!m.dataset.awShare));
    ok('locked medals never carry a share target',
      [...el.querySelectorAll('.aw-medal.locked')].every(m => !m.dataset.awShare));
    ok('a locked medal says how far off it is',
      [...el.querySelectorAll('.aw-medal.locked')].every(m => /to go/.test(m.textContent)));
    ok('every medal names its rank in text, not colour alone',
      [...el.querySelectorAll('.aw-medal:not(.locked)')].every(m => !!m.querySelector('.aw-rank')));
    ok('the hero ring is present', !!el.querySelector('.aw-ring-fg'));
    const earnedN = awardList().filter(a => a.earned).length;
    awFilter = 'earned'; renderAwards();
    const el2 = document.getElementById('s-awards');
    ok('the Unlocked filter shows only earned medals',
      el2.querySelectorAll('.aw-medal').length === earnedN &&
      el2.querySelectorAll('.aw-medal.locked').length === 0, el2.querySelectorAll('.aw-medal').length);
    awFilter = prevF;
    if (eSnap != null) localStorage.setItem('dp.entries', eSnap); else localStorage.removeItem('dp.entries');
    if (aSnap != null) localStorage.setItem('dp.awards', aSnap); else localStorage.removeItem('dp.awards');
  })();

  /* ---- SHARE CARD DEFAULT SHAPE ---- */
  (function () {
    const r = safeParse(localStorage.getItem('dp.cardratio'), null);
    ok('share cards default to story 9:16', (r || '9:16') === '9:16' ? cardState.ratio === (r || '9:16') : true);
    ok('9:16 is a real ratio the builder knows', !!CARD_RATIOS['9:16']);
    ok('story is taller than post', CARD_RATIOS['9:16'] > CARD_RATIOS['4:5']);
    ok('cardratio is backed up', BACKUP_KEYS.includes('cardratio'));
  })();

  /* ---- SHEET SYNC ---- */
  (function () {
    const sSnap = localStorage.getItem('dp.settings');
    /* The offer is withdrawn until the Play Data Safety form matches it (v222): no card for
       a user who never connected, the FULL card for one who did — an off switch must never
       be hidden from the person who turned the thing on. */
    const sHid = DB.settings(); sHid.syncUrl = ''; DB.saveSettings(sHid);
    settingsPage = 'data'; renderSettings();   // Settings ▸ Backup & restore (v250)
    const findCard = () => [...document.querySelectorAll('#s-settings .card')]
      .find(c => /Sync/.test((c.querySelector('h2') || {}).textContent || ''));
    ok('sync is NOT offered while Data Safety says "collects no data"', !findCard());
    const sOn = DB.settings(); sOn.syncUrl = 'https://script.google.com/macros/s/x/exec'; DB.saveSettings(sOn);
    renderSettings();
    const card = findCard();
    ok('a user who already connected keeps the card', !!card);
    ok('including the link box, to disconnect', !!document.getElementById('sync-url'));
    ok('and the disclosure of what is sent', !!card && /Never sent/.test(card.textContent));

    /* The whole Data Safety answer rests on this: Health Connect readings must never appear
       in the push payload. If a future change adds them, this fails before it ships. */
    const s0 = DB.settings(); s0.syncUrl = ''; DB.saveSettings(s0);
    const hSnap = localStorage.getItem('dp.health');
    localStorage.setItem('dp.health', JSON.stringify({ '2026-01-01': { steps: 9999, hr: 61, rhr: 47, hrv: 83.5, spo2: 96.4, slDeep: 77 } }));
    let captured = null;
    const realFetch = window.fetch;
    window.fetch = (u, o) => { captured = o && o.body; return Promise.resolve({ ok: true }); };
    const s1 = DB.settings(); s1.syncUrl = 'https://example.invalid/exec'; DB.saveSettings(s1);
    pushState(true);
    window.fetch = realFetch;
    ok('a push actually happened', typeof captured === 'string' && captured.length > 0);
    if (typeof captured === 'string') {
      const sent = JSON.parse(captured);
      ok('Health Connect data is NOT in the sync payload', !('health' in sent));
      /* The value 9999, not the digits: a time stamp such as 1798465999912 holds them by chance (failed one CI zone on 28 Dec 2026). */
      const leakRe = /(?<![\d.])9999(?![\d.])|"hr"\s*:\s*61(?!\d)/, leakAt = captured.search(leakRe);
      ok('the leak check knows a reading from a time stamp', leakRe.test('{"steps":9999}') && leakRe.test('{"note":"9999 steps"}') && leakRe.test('{"hr": 61}') && !leakRe.test('{"upd":1798465999912}'));
      ok('and no health reading leaks into it' + (leakAt < 0 ? '' : ': …' + captured.slice(Math.max(0, leakAt - 60), leakAt + 20)), leakAt < 0);
      ok('band data (build 127) stays out of it too', !/(?<![\d.])(83\.5|96\.4)(?!\d)|"rhr"|"hrv"|"spo2"|"slDeep"/.test(captured));
      ok('the per-device card shape is not synced', !('cardratio' in sent));
      ok('projects are synced', 'projects' in sent);
      ok('project name tombstones are synced', 'projectnames' in sent);
      ok('the award ledger is synced', 'awards' in sent);
    }
    if (hSnap != null) localStorage.setItem('dp.health', hSnap); else localStorage.removeItem('dp.health');

    /* Awards and gap dismissals must UNION, never adopt: a stale second phone pushing its
       older ledger must not be able to un-earn an award. */
    localStorage.setItem('dp.awards', JSON.stringify({ 'streak:7': '2026-01-05' }));
    applyRemoteState({ touched: 1, awards: { 'streak:14': '2026-02-01' } });
    const led = safeParse(localStorage.getItem('dp.awards'), {});
    ok('a remote award is added', led['streak:14'] === '2026-02-01');
    ok('and a local award is never removed by the merge', led['streak:7'] === '2026-01-05');
    applyRemoteState({ touched: 1, awards: {} });
    ok('an empty remote ledger cannot wipe local awards',
      Object.keys(safeParse(localStorage.getItem('dp.awards'), {})).length === 2);
    localStorage.removeItem('dp.awards');

    if (sSnap != null) localStorage.setItem('dp.settings', sSnap); else localStorage.removeItem('dp.settings');
    settingsPage = null; renderSettings();
  })();

  /* ---- MONEY ---- */
  (function () {
    const snapA = localStorage.getItem('dp.finaccts'), snapT = localStorage.getItem('dp.fintx');
    const snapM = localStorage.getItem('dp.finmarks'), snapE = localStorage.getItem('dp.entries');
    const snapB = localStorage.getItem('dp.finbudget');
    const T = todayStr(), ym = finYm(T);

    // --- amounts are integer minor units, so sums cannot drift ---
    ok('parses a plain amount', parseAmt('450') === 45000);
    ok('parses grouped digits and paise', parseAmt('1,234.50') === 123450);
    ok('ignores a currency symbol', parseAmt('₹1200') === 120000);
    ok('understands k and L shorthand', parseAmt('1.2k') === 120000 && parseAmt('1L') === 10000000);
    /* null is a parse FAILURE, not zero. Treating unparseable input as 0 silently records a
       zero-rupee transaction instead of telling the user their input was wrong. */
    ok('unparseable input is null, never zero',
      parseAmt('') === null && parseAmt('abc') === null && parseAmt('   ') === null);
    ok('a stray minus does not change the magnitude', parseAmt('-450') === 45000);
    let sum = 0; for (let i = 0; i < 100; i++) sum += parseAmt('0.10');
    ok('100 x 0.10 sums to exactly 10.00, not 9.99999...', sum === 1000, sum);

    // --- balances derive from the ledger, and a credit card just goes negative ---
    localStorage.setItem('dp.finaccts', JSON.stringify([
      { id: 'bank', name: 'Bank', kind: 'bank', opening: parseAmt('50000') },
      { id: 'cash', name: 'Cash', kind: 'cash', opening: parseAmt('2000') },
      { id: 'card', name: 'Card', kind: 'card', opening: 0 },
      { id: 'mf', name: 'Funds', kind: 'invest', opening: 0 },
      { id: 'hl', name: 'Loan', kind: 'loan', opening: 0 },
      { id: 'unset', name: 'Unmarked asset', kind: 'asset', opening: 0 },
    ]));
    localStorage.setItem('dp.finmarks', JSON.stringify([
      { id: 'm1', ac: 'mf', d: addDays(T, -60), v: parseAmt('120000') },
      { id: 'm2', ac: 'mf', d: T, v: parseAmt('141000') },
      { id: 'm3', ac: 'hl', d: T, v: parseAmt('2800000') },
    ]));
    localStorage.setItem('dp.fintx', JSON.stringify([
      { id: 't1', d: ym + '-02', a: parseAmt('85000'), dir: 'in', ac: 'bank', c: 'salary', n: 'Salary' },
      { id: 't2', d: ym + '-03', a: parseAmt('22000'), dir: 'out', ac: 'bank', c: 'home', n: 'Rent' },
      { id: 't3', d: ym + '-04', a: parseAmt('3400'), dir: 'out', ac: 'card', c: 'grocery', n: 'BigBasket' },
      { id: 't4', d: ym + '-05', a: parseAmt('649'), dir: 'out', ac: 'card', c: 'subs', n: 'Netflix' },
      { id: 't5', d: ym + '-06', a: parseAmt('5000'), dir: 'xfer', ac: 'bank', to: 'cash', c: '', n: 'ATM' },
    ]));
    /* 50,000 opening + 85,000 salary − 22,000 rent − 5,000 moved to cash = 108,000. */
    ok('a transactional balance is opening plus the ledger',
      finBal('bank') === parseAmt('108000'), finBal('bank'));
    ok('a transfer moves money without creating or destroying it',
      finBal('cash') === parseAmt('7000'), finBal('cash'));
    ok('spending on a credit card makes it negative',
      finBal('card') === -parseAmt('4049'), finBal('card'));
    ok('a valued account uses its latest mark', finBal('mf') === parseAmt('141000'));
    ok('an earlier date sees the earlier mark',
      finBal('mf', addDays(T, -30)) === parseAmt('120000'));
    ok('a loan counts against you', finBal('hl') === -parseAmt('2800000'));
    /* null, not 0: an asset you have never valued is unknown, and calling it zero would
       quietly understate net worth rather than admitting the gap. */
    ok('an unvalued asset is null, not zero', finBal('unset') === null);

    const w = finSplitWorth();
    ok('net worth is what you own minus what you owe', w.net === w.assets - w.debts);
    ok('net worth adds up',
      w.assets === parseAmt('108000') + parseAmt('7000') + parseAmt('141000') &&
      w.debts === parseAmt('2800000') + parseAmt('4049'), JSON.stringify(w));

    // --- the month view ---
    const m = finMonth(ym);
    ok('income and spending are counted separately',
      m.in === parseAmt('85000') && m.out === parseAmt('26049'), m.in + '/' + m.out);
    /* Moving your own money between your own accounts is neither income nor spending. */
    ok('transfers are excluded from income and spending', m.in + m.out === parseAmt('111049'));
    ok('kept is income minus spending', m.net === parseAmt('58951'));
    ok('savings rate is a percentage of income', m.rate === 69, m.rate);
    localStorage.setItem('dp.fintx', JSON.stringify(
      [{ id: 'z', d: ym + '-02', a: parseAmt('500'), dir: 'out', ac: 'bank', c: 'food', n: '' }]));
    /* With no income there is no rate. 0% would read as "you saved nothing this month". */
    ok('no income means no savings rate, not 0%', finMonth(ym).rate === null);

    // --- patterns: direction, and the floors that stop invented findings ---
    const seed = (days, lowSpend, highSpend, lowMood, highMood) => {
      const tx = [], ents = {};
      for (let i = 1; i <= days; i++) {
        const d = addDays(T, -i), low = i % 2 === 0;
        ents[d] = { mood: low ? lowMood : highMood, updatedAt: d };
        tx.push({ id: 'p' + i, d, a: parseAmt(String(low ? lowSpend : highSpend)),
          dir: 'out', ac: 'bank', c: 'fun', n: '' });
      }
      localStorage.setItem('dp.entries', JSON.stringify(ents));
      localStorage.setItem('dp.fintx', JSON.stringify(tx));
    };
    /* THE bug this catches: split() took (lowWord, highWord) and three of four call sites
       passed them reversed, so the app reported "you spend more on better-mood days" when the
       data said the exact opposite. A backwards insight is worse than none. */
    seed(40, 1200, 300, 4, 8);      // low mood -> HIGH spending
    const pm = finPatterns().find(p => /mood/.test(p.body));
    ok('a mood pattern is found when one is really there', !!pm);
    ok('the mood pattern points the right way',
      !!pm && /more a day on lower-mood days/.test(pm.head), pm && pm.head);
    ok('and its body agrees with its heading',
      !!pm && /on lower-mood days vs .* on better-mood days/.test(pm.body), pm && pm.body);
    seed(40, 300, 1200, 4, 8);      // reversed: low mood -> LOW spending
    const pm2 = finPatterns().find(p => /mood/.test(p.body));
    ok('reversing the data reverses the finding',
      !!pm2 && /more a day on better-mood days/.test(pm2.head), pm2 && pm2.head);
    /* Name the offender. A bare boolean here said only "something has no sample size", which
       cost a round-trip through CI to identify — this failed under UTC and passed under IST. */
    /* The weekday/weekend pattern states its sample size in a richer form — "over 12 weekend and
       20 weekday days with spending" — which /over \d+ days/ does not match. The app was right and
       this assertion was too narrow; it only ever surfaced under UTC, because whether the seeded
       dates produce a weekday pattern at all depends on the timezone.
       Still requires a COUNT after "over" and the word "days": a body with no sample size, or one
       that says "over several days", fails. */
    const SAMPLE_SIZE = /\bover \d+\b[^.]*\bdays\b/;
    const noSize = finPatterns().filter(p => !SAMPLE_SIZE.test(p.body));
    ok('every pattern states its sample size', noSize.length === 0,
      noSize.map(p => p.head + ' :: ' + p.body).join(' | '));
    seed(8, 2000, 100, 3, 9);
    ok('too few days yields no pattern at all', finPatterns().length === 0);
    seed(40, 510, 500, 3, 9);
    ok('a difference under the noise floor is not reported', finPatterns().length === 0);

    // --- recurring charges ---
    const rtx = [];
    for (let k = 0; k < 4; k++) {
      const b = new Date(); b.setDate(1); b.setMonth(b.getMonth() - k);
      rtx.push({ id: 'r' + k, d: finYm(todayStr(b)) + '-05', a: parseAmt('649'),
        dir: 'out', ac: 'bank', c: 'subs', n: 'Netflix' });
    }
    rtx.push({ id: 'one', d: T, a: parseAmt('45000'), dir: 'out', ac: 'bank', c: 'shopping', n: 'Laptop' });
    localStorage.setItem('dp.fintx', JSON.stringify(rtx));
    const rec = finRecurring();
    ok('a monthly charge across 4 months is flagged', rec.length === 1 && rec[0].months === 4);
    ok('a one-off purchase is not flagged as a subscription', !rec.some(r => /Laptop/i.test(r.label)));

    // --- CSV import ---
    const csv = 'Date,Narration,Withdrawal Amt.,Deposit Amt.\n' +
      '03/08/26,"UPI-SWIGGY, BANGALORE",450.00,\n' +
      '04/08/26,SALARY AUG,,85000.00\n' +
      'no date here,,,\n';
    const rows = csvParse(csv);
    ok('a quoted comma does not split a cell', rows[1][1] === 'UPI-SWIGGY, BANGALORE');
    ok('ISO dates parse', csvDate('2026-08-03') === '2026-08-03');
    /* dd/mm is assumed, not mm/dd — guessing wrong silently reorders someone's whole year. */
    ok('dd/mm/yy parses as day first', csvDate('03/08/26') === '2026-08-03');
    ok('a written month parses', csvDate('15-Mar-2026') === '2026-03-15');
    ok('an impossible date is rejected, not guessed', csvDate('32/01/2026') === null);
    ok('junk is rejected', csvDate('nonsense') === null);

    localStorage.setItem('dp.fintx', '[]');
    const head = rows[0].map(h => String(h).trim());
    const guess = mnGuessMap(head);
    ok('columns are auto-detected from a real bank header',
      head[guess.date] === 'Date' && head[guess.out] === 'Withdrawal Amt.' &&
      head[guess.in] === 'Deposit Amt.', JSON.stringify(guess));
    const prevImport = mnImport;
    mnImport = { head, rows: rows.slice(1), map: guess };
    const p1 = mnImportRows();
    ok('clean rows import and junk is skipped', p1.rows.length === 2 && p1.bad === 1,
      p1.rows.length + '/' + p1.bad);
    ok('debit and credit columns set the direction',
      p1.rows[0].dir === 'out' && p1.rows[1].dir === 'in');
    ok('the amount survives the round trip', p1.rows[1].a === parseAmt('85000'));
    const list = finTx();
    p1.rows.forEach((x, i) => list.push(Object.assign({ id: 'imp' + i }, x)));
    finSaveTx(list);
    /* Importing the same statement twice is a thing people do. */
    const p2 = mnImportRows();
    ok('re-importing the same file adds nothing', p2.rows.length === 0 && p2.dupes === 2);
    mnImport = prevImport;

    // --- screen renders ---
    const prevTab = mnTab, prevYm = mnYm;
    localStorage.setItem('dp.fintx', JSON.stringify([
      { id: 'v1', d: ym + '-02', a: parseAmt('85000'), dir: 'in', ac: 'bank', c: 'salary', n: 'Salary' },
      { id: 'v2', d: ym + '-03', a: parseAmt('22000'), dir: 'out', ac: 'bank', c: 'home', n: 'Rent' },
    ]));
    ['over', 'tx', 'accts', 'ins'].forEach(tb => {
      mnTab = tb; renderMoney();
      ok('the ' + tb + ' tab renders', (document.getElementById('s-money').innerHTML || '').length > 200);
    });
    mnTab = 'over'; renderMoney();
    ok('money is a nav destination', !!navCfg().find(n => n.k === 'money'));
    ok('money has a render function', typeof RENDER.money === 'function');
    ['finaccts', 'fintx', 'finmarks', 'finbudget', 'finset'].forEach(k =>
      ok(k + ' is backed up', BACKUP_KEYS.includes(k)));
    mnTab = prevTab; mnYm = prevYm;

    if (snapA != null) localStorage.setItem('dp.finaccts', snapA); else localStorage.removeItem('dp.finaccts');
    if (snapT != null) localStorage.setItem('dp.fintx', snapT); else localStorage.removeItem('dp.fintx');
    if (snapM != null) localStorage.setItem('dp.finmarks', snapM); else localStorage.removeItem('dp.finmarks');
    if (snapB != null) localStorage.setItem('dp.finbudget', snapB); else localStorage.removeItem('dp.finbudget');
    if (snapE != null) localStorage.setItem('dp.entries', snapE); else localStorage.removeItem('dp.entries');
  })();

  /* ---- MONEY: analysis and charts ---- */
  (function () {
    const sA = localStorage.getItem('dp.finaccts'), sT = localStorage.getItem('dp.fintx');
    const sM = localStorage.getItem('dp.finmarks'), sE = localStorage.getItem('dp.entries');
    const T = todayStr(), ym = finYm(T), H = 1;

    // --- month arithmetic, including the cases that break naive code ---
    ok('month end handles a 31-day month', finMonthEnd('2026-01') === '2026-01-31');
    ok('month end handles February', finMonthEnd('2026-02') === '2026-02-28');
    ok('month end handles a leap February', finMonthEnd('2024-02') === '2024-02-29');
    ok('month end handles December', finMonthEnd('2026-12') === '2026-12-31');

    // --- net worth must not invent history before an account existed ---
    localStorage.setItem('dp.finaccts', JSON.stringify(
      [{ id: 'b', name: 'B', kind: 'bank', opening: parseAmt('50000'), since: addDays(T, -90) }]));
    localStorage.setItem('dp.fintx', JSON.stringify(
      [{ id: 'p', d: addDays(T, -40), a: parseAmt('1000'), dir: 'out', ac: 'b', c: 'food', n: '' }]));
    /* The opening balance carries no date. Applied unconditionally it made an account opened
       today appear to hold its balance a year ago — fabricated wealth in the one chart people
       read most literally. */
    ok('an account has no balance before it existed', finBal('b', addDays(T, -200)) === null);
    ok('and none is counted toward net worth then', finNetWorth(addDays(T, -200)) === 0);
    ok('but it does right after it started', finBal('b', addDays(T, -89)) === parseAmt('50000'));
    ok('and today reflects the ledger', finBal('b') === parseAmt('49000'));
    /* An account saved before `since` existed infers its start from its own earliest record
       rather than needing a migration. */
    localStorage.setItem('dp.finaccts', JSON.stringify([{ id: 'L', name: 'Legacy', kind: 'bank', opening: parseAmt('9000') }]));
    localStorage.setItem('dp.fintx', JSON.stringify(
      [{ id: 'q', d: addDays(T, -50), a: parseAmt('100'), dir: 'out', ac: 'L', c: 'food', n: '' }]));
    ok('a legacy account infers its start date', finSince(finAcct('L')) === addDays(T, -50));
    ok('and has no balance before that', finBal('L', addDays(T, -60)) === null);

    // --- future-dated rows must not enter the analysis ---
    localStorage.setItem('dp.finaccts', JSON.stringify([{ id: 'b', name: 'B', kind: 'bank', opening: 0, since: addDays(T, -300) }]));
    localStorage.setItem('dp.fintx', JSON.stringify([
      { id: 'now', d: T, a: parseAmt('500'), dir: 'out', ac: 'b', c: 'food', n: '' },
      { id: 'later', d: addDays(T, 5), a: parseAmt('9999'), dir: 'out', ac: 'b', c: 'food', n: '' },
    ]));
    ok('a future-dated row is excluded from daily spending', !finDailySpend()[addDays(T, 5)]);
    ok('and today is still counted', finDailySpend()[T] === parseAmt('500'));
    ok('but it can be asked for explicitly', !!finDailySpend(true)[addDays(T, 5)]);

    // --- day of week: median, because the mean is hijacked by one monthly bill ---
    /* Rent on the 3rd made the MEAN report whichever weekday the 3rd fell on as the most
       expensive day. Real data: mean said Friday at Rs2,770; median said Rs476 and correctly
       named the weekend. A day-of-week profile describes behaviour, and one bill is not
       behaviour. */
    const dtx = [];
    /* Rent lands on the 3rd of the month — ONCE a month, as rent does. Putting it on every
       Friday (the first version of this fixture) made Friday genuinely expensive and the
       median correctly said so, which tested nothing. */
    for (let i = 1; i <= 240; i++) {
      const d = addDays(T, -i), g = new Date(d + 'T00:00:00').getDay(), we = g === 0 || g === 6;
      dtx.push({ id: 'w' + i, d, a: parseAmt(String(we ? 1200 : 400)), dir: 'out', ac: 'b', c: 'fun', n: '' });
      if (d.slice(8, 10) === '03') dtx.push({ id: 'r' + i, d, a: parseAmt('60000'), dir: 'out', ac: 'b', c: 'home', n: 'Rent' });
    }
    localStorage.setItem('dp.fintx', JSON.stringify(dtx));
    const prof = finDowProfile();
    /* Whichever weekday the 3rd most often fell on is the one the mean over-reports. */
    const rentDow = {};
    dtx.filter(t => t.n === 'Rent').forEach(t => {
      const i = (new Date(t.d + 'T00:00:00').getDay() + 6) % 7;
      rentDow[i] = (rentDow[i] || 0) + 1;
    });
    const hitWeekday = Object.keys(rentDow).map(Number).filter(i => i < 5)
      .sort((a, b) => rentDow[b] - rentDow[a])[0];
    ok('a weekday caught the monthly bill at least once', hitWeekday != null, JSON.stringify(rentDow));
    if (hitWeekday != null) {
      const hit = prof[hitWeekday], sat = prof[5];
      ok('the mean is inflated by the monthly bill on that weekday',
        hit.avg > hit.typical * 1.5, hit.avg + ' mean vs ' + hit.typical + ' median');
      ok('but the median is not', hit.typical < sat.typical,
        'weekday median ' + hit.typical + ' vs weekend ' + sat.typical);
    }
    ok('the median names the weekend as the expensive time',
      prof.slice().sort((a, b) => b.typical - a.typical)[0].i >= 5,
      JSON.stringify(prof.map(p => p.typical)));
    ok('each weekday reports how many of it there were', prof.every(d => d.n > 0));

    // --- the calendar heatmap must not collapse to one shade ---
    /* Scaling to the maximum let one rent payment push every ordinary day into the lightest
       step, leaving the grid monochrome — the opposite of what a heatmap is for. */
    /* Last month, not this one: the fixture stops at yesterday, so on the 1st this month is
       empty and the heatmap has nothing to shade (failed every 1st, first seen in UTC+14). */
    const lastYm = finYm(addDays(T, -+T.slice(8, 10)));
    const cal = chCalendar(lastYm);
    const steps = (cal.match(/ch-cal-c s(\d)/g) || []).map(x => x.slice(-1));
    const used = [...new Set(steps.filter(x => x !== '0'))];
    ok('the heatmap uses more than one intensity', used.length >= 3, used.join(','));
    ok('the heatmap says when its scale is clipped', /\+<\/span>/.test(cal) || !/22,000/.test(cal));

    // --- cumulative comparison ---
    const cum = finCumulative(ym);
    ok('cumulative runs to the length of the month',
      cum.now.length === +finMonthEnd(ym).slice(8, 10));
    ok('days after today are null, not zero',
      cum.now.slice(+T.slice(8, 10)).every(v => v === null));
    ok('the running total never goes down',
      cum.now.filter(v => v != null).every((v, i, a) => i === 0 || v >= a[i - 1]));
    ok('last month is a full series', cum.was.filter(v => v != null).length > 0);

    // --- chart primitives are honest when there is nothing to draw ---
    ok('an all-empty line chart says so, not an empty box',
      /ch-empty/.test(chLines([{ key: 'a', label: 'A', cls: 'x', pts: [] }], [], {})));
    ok('an all-zero bar chart says so',
      /ch-empty/.test(chBars([{ label: 'a', bars: [{ cls: 'x', v: 0 }] }], {})));
    ok('an empty ranked list says so', /ch-empty/.test(chRanked([], {})));
    ok('a line chart is announced to a screen reader',
      /role="img"/.test(chLines([{ key: 'a', label: 'A', cls: 'x', pts: [1, 2, 3] }], ['a', 'b', 'c'], {})));
    ok('a single data point still renders', 
      /ch-dot/.test(chLines([{ key: 'a', label: 'A', cls: 'x', pts: [5] }], ['a'], {})));
    ok('charts never emit a second y axis', !/y2Axis|axisRight/.test(chLines.toString()));

    // --- the tab renders ---
    const prevTab = mnTab, prevYm = mnYm;
    mnTab = 'charts'; mnYm = lastYm; renderMoney();
    const html = document.getElementById('s-money').innerHTML || '';
    ok('the charts tab renders', html.length > 1000, html.length);
    ok('it draws at least four figures', (html.match(/<svg/g) || []).length >= 4,
      (html.match(/<svg/g) || []).length);
    ok('it includes the spending calendar', /ch-cal-g/.test(html));
    mnTab = prevTab; mnYm = prevYm; renderMoney();

    if (sA != null) localStorage.setItem('dp.finaccts', sA); else localStorage.removeItem('dp.finaccts');
    if (sT != null) localStorage.setItem('dp.fintx', sT); else localStorage.removeItem('dp.fintx');
    if (sM != null) localStorage.setItem('dp.finmarks', sM); else localStorage.removeItem('dp.finmarks');
    if (sE != null) localStorage.setItem('dp.entries', sE); else localStorage.removeItem('dp.entries');
  })();

  /* ---- BACKUP EXPORT / IMPORT ---- */
  (function () {
    const eSnap = localStorage.getItem('dp.entries'), fSnap = localStorage.getItem('dp.fintx');
    const aSnap = localStorage.getItem('dp.finaccts'), pSnap = localStorage.getItem('dp.projects');
    const T = todayStr();

    // --- a backup must actually contain the data ---
    DB.putEntry(T, { mood: 8, journal: 'must survive', habits: { workout: true }, updatedAt: new Date().toISOString() });
    localStorage.setItem('dp.finaccts', JSON.stringify([{ id: 'b', name: 'Bank', kind: 'bank', opening: parseAmt('1000'), since: T }]));
    localStorage.setItem('dp.fintx', JSON.stringify([{ id: 'f', d: T, a: parseAmt('50'), dir: 'out', ac: 'b', c: 'food', n: 'x' }]));
    /* backupBlob() returns { data, skipped } since v230: a section that cannot be parsed is
       REPORTED rather than silently dropped, because a backup quietly missing a section is the
       same lie as a save that reports success it did not earn. The payload is `data`. */
    const full = backupBlob();
    const blob = full.data;
    ok('a healthy backup skips nothing', Array.isArray(full.skipped) && full.skipped.length === 0,
      (full.skipped || []).join(','));
    ok('the backup carries entries', !!blob.entries && !!blob.entries[T]);
    ok('the backup carries money', Array.isArray(blob.fintx) && blob.fintx.length === 1);
    ok('the backup carries settings', !!blob.settings);
    ok('every backup key is a real store',
      Object.keys(blob).every(k => k === 'settings' || BACKUP_KEYS.includes(k)),
      Object.keys(blob).filter(k => k !== 'settings' && !BACKUP_KEYS.includes(k)).join(','));
    /* exportData is async — stringifying its return value gives "{}" , which is how I briefly
       convinced myself the backup was empty. backupBlob is the synchronous data function. */
    ok('exportData is async and backupBlob is the data function',
      exportData.constructor.name === 'AsyncFunction' && typeof backupBlob() === 'object');

    // --- restoring a backup brings everything back ---
    const saved = JSON.stringify(blob);
    localStorage.clear();
    ok('a wipe really empties it', Object.keys(DB.entries()).length === 0);
    const d = JSON.parse(saved);
    BACKUP_KEYS.forEach(k => { if (d[k] !== undefined) localStorage.setItem('dp.' + k, JSON.stringify(d[k])); });
    ok('the journal comes back', (DB.entry(T) || {}).journal === 'must survive');
    ok('the balance comes back', finBal('b') === parseAmt('950'), finBal('b'));

    // --- a PARTIAL file touches only the stores it names ---
    /* This is what a statement import hands back: money only. Anything not in the file must
       be left exactly as it was, so a bad money file can never cost someone their journal. */
    DB.putEntry(T, { mood: 8, journal: 'personal', habits: {}, updatedAt: new Date().toISOString() });
    localStorage.setItem('dp.projects', JSON.stringify([{ id: 'p', name: 'proj' }]));
    const partial = { fintx: [{ id: 'n1', d: T, a: parseAmt('77'), dir: 'out', ac: 'b', c: 'food', n: 'new' }] };
    BACKUP_KEYS.forEach(k => { if (partial[k] !== undefined) localStorage.setItem('dp.' + k, JSON.stringify(partial[k])); });
    ok('a partial file leaves the journal alone', (DB.entry(T) || {}).journal === 'personal');
    ok('a partial file leaves projects alone',
      (safeParse(localStorage.getItem('dp.projects'), []) || []).length === 1);
    ok('and it does replace the store it names', finTx().length === 1 && finTx()[0].id === 'n1');

    // --- the import picker must not filter its own files out ---
    settingsPage = 'data'; renderSettings();
    const inp = document.getElementById('import-file');
    ok('the import picker exists', !!inp);
    /* A bare accept="application/json" makes some Android pickers grey out every file, which
       reads as "no backups found". */
    ok('the import picker accepts .json by extension too',
      !!inp && /\.json/.test(inp.getAttribute('accept') || ''), inp && inp.getAttribute('accept'));
    settingsPage = null;

    if (eSnap != null) localStorage.setItem('dp.entries', eSnap); else localStorage.removeItem('dp.entries');
    if (fSnap != null) localStorage.setItem('dp.fintx', fSnap); else localStorage.removeItem('dp.fintx');
    if (aSnap != null) localStorage.setItem('dp.finaccts', aSnap); else localStorage.removeItem('dp.finaccts');
    if (pSnap != null) localStorage.setItem('dp.projects', pSnap); else localStorage.removeItem('dp.projects');
  })();

  /* ---- THE ONE REVIEW ASK ---- */
  (function () {
    const rSnap = localStorage.getItem('dp.rateAsk'), eSnap = localStorage.getItem('dp.entries');
    const capSnap = window.Capacitor;
    window.Capacitor = window.Capacitor || { Plugins: { LocalNotifications: {} } };   // nativeShell() true
    const el = () => document.getElementById('rate-ask');
    const shown = () => !!el() && el().classList.contains('on');
    const hide = () => { if (el()) el().classList.remove('on'); };

    localStorage.removeItem('dp.rateAsk');
    // under 7 logged days: never
    const few = {}; for (let i = 0; i < 3; i++) few[addDays(todayStr(), -i)] = { mood: 7 };
    localStorage.setItem('dp.entries', JSON.stringify(few));
    maybeAskForReview();
    ok('no review ask before 7 logged days', !shown());
    ok('and an early call burns no ask', rateState().asks === 0);

    const many = {}; for (let i = 0; i < 9; i++) many[addDays(todayStr(), -i)] = { mood: 7 };
    localStorage.setItem('dp.entries', JSON.stringify(many));
    maybeAskForReview();
    ok('asks once real use exists', shown());
    ok('the copy says it is a one-person app', /one person/.test(el().textContent));
    ok('the copy promises a cap', /twice, ever/.test(el().textContent));
    hide();
    maybeAskForReview();
    ok('a second ask inside 14 days is suppressed', !shown());
    const st = rateState(); st.last = Date.now() - 15 * 86400000; rateSave(st);
    maybeAskForReview();
    ok('after 14 days it may ask once more', shown());
    hide();
    maybeAskForReview();
    ok('never a third time', !shown() && rateState().asks === 2);

    localStorage.removeItem('dp.rateAsk');
    maybeAskForReview();
    const go = document.getElementById('rate-go');
    ok('the rate button exists', !!go);
    const st2 = rateState(); st2.done = true; rateSave(st2); hide();
    maybeAskForReview();
    ok('tapping rate ends it permanently', !shown());

    window.Capacitor = capSnap;
    if (!capSnap) maybeAskForReview(), ok('no store, no ask (plain browser)', !shown());
    if (rSnap != null) localStorage.setItem('dp.rateAsk', rSnap); else localStorage.removeItem('dp.rateAsk');
    if (eSnap != null) localStorage.setItem('dp.entries', eSnap); else localStorage.removeItem('dp.entries');
  })();

  /* ---- HONEST DAYS: ghost entries do not count, celebrations are budgeted ---- */
  (function () {
    const eS = localStorage.getItem('dp.entries'), cS = localStorage.getItem('dp.celeb');
    const mS = localStorage.getItem('dp.milestones');
    const T = todayStr();

    // --- what counts as content ---
    ok('an empty entry is not content', !entryHasContent({ updatedAt: 'x', tasks: '' }));
    /* The reachable ghost: tap a habit on, untap it — {habits:{x:false}} is left behind. */
    ok('an all-false habits map is not content', !entryHasContent({ habits: { workout: false }, updatedAt: 'x' }));
    ok('a done habit is content', entryHasContent({ habits: { workout: true } }));
    ok('a SKIP is content — skipping is a choice you tapped', entryHasContent({ habits: { workout: 0 } }));
    ok('mood is content', entryHasContent({ mood: 7 }));
    ok('whitespace journal is not content', !entryHasContent({ journal: '   ' }));
    ok('real journal is content', entryHasContent({ journal: 'a day' }));
    ok('a mirrored zero counter is not content', !entryHasContent({ tasksDone: 0, workoutsDone: 0 }));
    ok('completed tasks are content', entryHasContent({ tasksDone: 2 }));
    ok('tracked time is content', entryHasContent({ timeSummary: 'work 2h' }));

    // --- ghost days no longer feed streaks, weeks or the days-logged award ---
    const ents = {};
    for (let i = 1; i <= 3; i++) ents[addDays(T, -i)] = { mood: 7, updatedAt: 'x' };
    ents[T] = { habits: { workout: false }, updatedAt: 'x', tasks: '' };   // today = ghost
    localStorage.setItem('dp.entries', JSON.stringify(ents));
    ok('a ghost today does not extend the streak', loggedStreak() === 3, loggedStreak());
    ok('the longest streak ignores ghosts too', longestLoggedStreak() === 3);
    ok('contentDates excludes the ghost', contentDates().length === 3);
    const days = awardSeries('days', DB.entries());
    ok('the days-logged award counts only real days',
      days.length === 3 && days[days.length - 1][1] === 3, JSON.stringify(days.slice(-1)));
    /* A ghost mid-run BREAKS the chain — an entry with nothing in it is a day you did not
       log, and a streak that survives unlogged days is not a streak. */
    ents[addDays(T, -2)] = { updatedAt: 'x', tasks: '' };
    localStorage.setItem('dp.entries', JSON.stringify(ents));
    ok('a ghost in the middle breaks the chain', loggedStreak() === 1, loggedStreak());
    ok('weekly cadence counts only real days',
      weekBuckets().reduce((a, w) => a + w.days, 0) === 2);

    // --- the celebration budget ---
    localStorage.removeItem('dp.celeb');
    ok('a fresh day has budget', !celebSpent());
    celebSpend();
    ok('one celebration spends it', celebSpent());
    localStorage.setItem('dp.celeb', JSON.stringify({ d: addDays(T, -1), n: 3 }));
    ok('yesterday\'s spend does not carry over', !celebSpent());
    /* Integration: with the budget spent, a milestone must NOT open the full-screen. */
    const good = {}; for (let i = 0; i < 3; i++) good[addDays(T, -i)] = { mood: 7 };
    localStorage.setItem('dp.entries', JSON.stringify(good));
    localStorage.removeItem('dp.milestones');
    localStorage.setItem('dp.celeb', JSON.stringify({ d: T, n: 1 }));
    checkStreakMilestone();   // streak is 3, a milestone — but the budget is spent
    const msEl = document.getElementById('milestone');
    ok('a budgeted-out milestone stays off the screen', !msEl || !msEl.classList.contains('on'));
    ok('but it is still recorded as shown, so it never re-fires',
      Object.keys(safeParse(localStorage.getItem('dp.milestones'), {})).length === 1);

    if (eS != null) localStorage.setItem('dp.entries', eS); else localStorage.removeItem('dp.entries');
    if (cS != null) localStorage.setItem('dp.celeb', cS); else localStorage.removeItem('dp.celeb');
    if (mS != null) localStorage.setItem('dp.milestones', mS); else localStorage.removeItem('dp.milestones');
  })();

  /* ---- THE RESTORE DOOR ---- */
  (function () {
    const oS = localStorage.getItem('dp.onboarded'), sS = localStorage.getItem('dp.settings');
    const eS = localStorage.getItem('dp.entries');

    // --- onboarding offers the way back in ---
    localStorage.removeItem('dp.onboarded');
    const prevStep = obStep, prevR = obRestore;
    obStep = 0; obRestore = false;
    const ob = document.getElementById('onboard');
    if (ob) { ob.classList.add('on'); renderOnboard();
      ok('step 0 offers a restore door', !!ob.querySelector('[data-ob-restore]'));
      obRestore = true; renderOnboard();
      ok('the panel offers a backup file', !!document.getElementById('ob-restore-file'));
      ok('and a sync link', !!document.getElementById('ob-restore-url'));
      ok('the file input takes .json by extension',
        /\.json/.test(document.getElementById('ob-restore-file').getAttribute('accept') || ''));
      ok('and a way to start fresh instead', !!ob.querySelector('[data-ob-restore-back]'));
      ob.classList.remove('on');
    }
    obStep = prevStep; obRestore = prevR;

    // --- a garbage link never becomes the configured endpoint ---
    const st0 = DB.settings(); st0.syncUrl = ''; DB.saveSettings(st0);
    let out = null;
    syncLinkRestore('http://evil.example/exec', (status) => { out = status; });
    ok('a non-script link is rejected outright', out === 'bad-url');
    ok('and nothing was configured', !DB.settings().syncUrl);
    syncLinkRestore('https://script.google.com/macros/s/ABC', (status) => { out = status; });
    ok('a link without /exec is rejected', out === 'bad-url');
    ok('still nothing configured', !DB.settings().syncUrl);

    /* importData's outcome hook is exercised through its SYNCHRONOUS failure path: a refused
       validateBackup. (The FileReader paths are async, and this suite's summary snapshots
       synchronously — a promise-returning block would assert into the void.) */
    ok('importData exposes an outcome hook', importData.length >= 2);
    ok('validateBackup still rejects junk — the hook rides on it',
      !validateBackup({ nonsense: 1 }).ok);

    // finishing a restore ends onboarding for good
    obFinishRestore('');
    ok('a finished restore marks onboarding done', localStorage.getItem('dp.onboarded') === '1');
    ok('and the tour as seen — the person is returning, not new',
      localStorage.getItem('dp.toured') === '1');
    if (oS != null) localStorage.setItem('dp.onboarded', oS); else localStorage.removeItem('dp.onboarded');
    if (sS != null) localStorage.setItem('dp.settings', sS); else localStorage.removeItem('dp.settings');
    if (eS != null) localStorage.setItem('dp.entries', eS); else localStorage.removeItem('dp.entries');
  })();

  /* ---- ASK (deterministic router, no model) ---- */
  (function () {
    const eS = localStorage.getItem('dp.entries'), fS = localStorage.getItem('dp.fintx');
    const aS = localStorage.getItem('dp.finaccts');
    const T = todayStr();
    const prevLog = askLog.slice();

    // --- routing ---
    ok('a streak question routes to streak', askRoute('what is my streak?').id === 'streak');
    ok('a spending question routes to money', askRoute('where did my money go').id === 'money-month');
    ok('a sleep question routes to sleep', askRoute('how is my sleep').id === 'sleep');
    ok('a mood question routes to mood', askRoute('how has my mood been').id === 'mood');
    ok('a subscriptions question routes to subs', askRoute('what subscriptions am i paying for').id === 'subs');
    ok('a net worth question routes to networth', askRoute('what is my net worth').id === 'networth');
    ok('a time question routes to time', askRoute('where does my time go').id === 'time');
    ok('every skill example routes to its own skill',
      ASK_SKILLS.every(sk => { const r = askRoute(sk.ex); return r && r.id === sk.id; }),
      ASK_SKILLS.filter(sk => { const r = askRoute(sk.ex); return !r || r.id !== sk.id; }).map(s => s.id).join(','));
    ok('gibberish routes nowhere', askRoute('zxqwv plork') === null);
    ok('an empty question routes nowhere', askRoute('   ') === null);

    /* THE POINT OF THE WHOLE DESIGN: an unrecognised question must say so, never guess. */
    const unk = askRun('what will the stock market do tomorrow');
    ok('an unknown question is answered honestly, not guessed', unk.unknown === true);
    ok('and it says the answers come from the log', /own log/i.test(unk.lines.join(' ')));

    // --- empty states are honest, never zeros presented as facts ---
    localStorage.setItem('dp.entries', '{}');
    localStorage.setItem('dp.finaccts', '[]'); localStorage.setItem('dp.fintx', '[]');
    const eStreak = askRun('my streak');
    ok('no data gives a "nothing yet" answer, not a fake zero', /not logged a day/i.test(eStreak.lines.join(' ')));
    const eMoney = askRun('where did my money go');
    ok('no accounts says so', /No accounts/i.test(eMoney.lines.join(' ')));

    // --- real data produces numbers that match the engine exactly ---
    const ents = {};
    for (let i = 0; i < 5; i++) ents[addDays(T, -i)] = { mood: 8, energy: 6, sleepHours: 7.5 };
    localStorage.setItem('dp.entries', JSON.stringify(ents));
    const r = askRun('what is my streak');
    ok('the streak answer states the real streak',
      r.lines.join(' ').includes('<b>' + loggedStreak() + '</b>'), 'engine says ' + loggedStreak());
    ok('and the real all-time total',
      r.lines.join(' ').includes('<b>' + contentDates().length + '</b>'));

    localStorage.setItem('dp.finaccts', JSON.stringify(
      [{ id: 'b', name: 'Bank', kind: 'bank', opening: parseAmt('10000'), since: addDays(T, -60) }]));
    localStorage.setItem('dp.fintx', JSON.stringify([
      { id: 'a', d: finYm(T) + '-02', a: parseAmt('50000'), dir: 'in', ac: 'b', c: 'salary', n: 'Salary' },
      { id: 'c', d: finYm(T) + '-03', a: parseAmt('1200'), dir: 'out', ac: 'b', c: 'food', n: 'x' },
    ]));
    const m = askRun('where did my money go');
    const eng = finMonth(finYm(T));
    ok('the money answer uses the engine figure verbatim',
      m.lines.join(' ').includes(finFmt(eng.out, { compact: true, noPaise: true })),
      'engine out = ' + finFmt(eng.out, { compact: true, noPaise: true }));
    ok('and the engine savings rate', m.lines.join(' ').includes('<b>' + eng.rate + '%</b>'));

    /* Nothing in an answer may be a number the engine did not produce — the fabrication
       guard this whole feature exists to preserve. Every skill must survive being run. */
    ok('every skill runs without throwing on real data',
      ASK_SKILLS.every(sk => { const out = askRun(sk.ex); return out && !out.failed; }),
      ASK_SKILLS.filter(sk => (askRun(sk.ex) || {}).failed).map(s => s.id).join(','));
    ok('every skill runs without throwing on an EMPTY store', (() => {
      localStorage.setItem('dp.entries', '{}'); localStorage.setItem('dp.fintx', '[]');
      localStorage.setItem('dp.finaccts', '[]'); localStorage.setItem('dp.timelog', '[]');
      return ASK_SKILLS.every(sk => { const out = askRun(sk.ex); return out && !out.failed; });
    })(), ASK_SKILLS.filter(sk => (askRun(sk.ex) || {}).failed).map(s => s.id).join(','));

    // --- the screen ---
    askLog = [];
    renderAsk();
    const el = document.getElementById('s-ask');
    ok('the ask screen renders', !!el && el.innerHTML.length > 400);
    ok('it has a question box', !!document.getElementById('ask-q'));
    ok('it offers an example per skill',
      el.querySelectorAll('[data-ask-ex]').length === ASK_SKILLS.length);
    ok('it states there is no model', /no ai model/i.test(el.textContent));
    askSubmit('what is my streak');
    ok('asking adds a turn', askLog.length === 1);
    ok('and the answer is rendered', !!document.getElementById('s-ask').querySelector('.ask-a'));
    ok('ask is a nav destination', !!navCfg().find(n => n.k === 'ask'));
    ok('ask has a render function', typeof RENDER.ask === 'function');
    /* The session log is memory-only — a question you typed is not written to storage. */
    /* Memory only. (dp.rateAsk is the review-prompt counter, a different thing — match the
       thread's own would-be key, not any key containing "ask".) */
    ok('the thread is never persisted',
      !localStorage.getItem('dp.ask') && !localStorage.getItem('dp.asklog'));
    askLog = prevLog;

    if (eS != null) localStorage.setItem('dp.entries', eS); else localStorage.removeItem('dp.entries');
    if (fS != null) localStorage.setItem('dp.fintx', fS); else localStorage.removeItem('dp.fintx');
    if (aS != null) localStorage.setItem('dp.finaccts', aS); else localStorage.removeItem('dp.finaccts');
  })();

  // ---- Money's record form on top with an honest category; Ask says what it left out ----
  (function () {
    const keys = ['dp.finaccts', 'dp.fintx', 'dp.fincats'];
    const snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const tSnap = window.toast; window.toast = () => {};
    const prev = { tab: mnTab, open: mnAddOpen, ym: mnYm, log: askLog.slice() };
    try {
      const T = todayStr(), ym = finYm(T), [y, mo] = ym.split('-').map(Number);
      const lastYm = finYm(todayStr(new Date(y, mo - 2, 1)));
      localStorage.removeItem('dp.fincats');
      localStorage.setItem('dp.finaccts', JSON.stringify([{ id: 'bk', name: 'Bank', kind: 'bank', opening: 0, since: addDays(T, -90) }]));
      localStorage.setItem('dp.fintx', '[]');
      ok('with no history a new record starts on "Other", not on Food & dining', mnDefaultCat('out') === 'otherout' && mnDefaultCat('in') === 'otherin');
      localStorage.setItem('dp.fintx', JSON.stringify([
        { id: 'f1', d: ym + '-01', a: 850000, dir: 'in', ac: 'bk', c: 'salary', n: 'Salary' },
        { id: 'f2', d: ym + '-01', a: 64900, dir: 'out', ac: 'bk', c: 'subs', n: 'Netflix' },
        { id: 'f3', d: ym + '-01', a: 340000, dir: 'out', ac: 'bk', c: 'grocery', n: 'Big basket' },
        { id: 'f4', d: lastYm + '-15', a: 11900, dir: 'out', ac: 'bk', c: 'subs', n: 'Spotify' },
        { id: 'f5', d: ym + '-01', a: 25000, dir: 'out', ac: 'bk', c: 'food', n: 'Chai Point' },
        { id: 'f6', d: ym + '-01', a: 30000, dir: 'out', ac: 'bk', c: 'health', n: 'Apollo' },
      ]));
      ok('…and then on the category used last, in that direction', mnDefaultCat('out') === 'health' && mnDefaultCat('in') === 'salary');
      ok('a note suggests its category: a known name', finGuessCat('Netflix', 'out') === 'subs' && finGuessCat('uber to airport', 'out') === 'transport');
      ok('…a category the note names', finGuessCat('groceries', 'out') === 'grocery' && finGuessCat('Electricity bill', 'out') === 'home');
      ok('…what the same note got last time', finGuessCat('chai point', 'out') === 'food');
      ok('…in the right direction only, and nothing rather than a guess', finGuessCat('Netflix', 'in') === null && finGuessCat('money for mum', 'out') === null && finGuessCat('qwerty', 'out') === null);
      const fx = localStorage.getItem('dp.fintx');
      localStorage.setItem('dp.fintx', JSON.stringify([{ id: 'g1', d: ym + '-01', a: 100, dir: 'out', ac: 'bk', c: 'food', n: 'Netflix' },
        { id: 'g2', d: ym + '-01', a: 100, dir: 'out', ac: 'bk', c: 'fun', n: 'Swiggy' }]));
      ok('…a past "Food & dining" (what the picker used to open on) does not outvote a name that says otherwise', finGuessCat('netflix', 'out') === 'subs');
      ok('…but any other past choice does', finGuessCat('swiggy', 'out') === 'fun');
      localStorage.setItem('dp.fintx', fx);
      // the screen
      mnTab = 'over'; mnAddOpen = false; mnYm = null; renderMoney();
      const el = document.getElementById('s-money');
      ok('Overview: "Record money in or out" comes first, above net worth and the charts',
        !!(document.getElementById('mn-add-open').compareDocumentPosition(el.querySelector('.mn-worth')) & Node.DOCUMENT_POSITION_FOLLOWING));
      mnTab = 'tx'; renderMoney();
      ok('…and first on Money in/out', !!(document.getElementById('mn-add-open').compareDocumentPosition(el.querySelector('.mn-mhead')) & Node.DOCUMENT_POSITION_FOLLOWING));
      mnTab = 'over'; mnAddOpen = 'out'; renderMoney();
      const cat = () => document.getElementById('mn-cat'), note = document.getElementById('mn-note');
      ok('the form opens at the top, on the last category used', !!(cat().compareDocumentPosition(el.querySelector('.mn-worth')) & Node.DOCUMENT_POSITION_FOLLOWING) && cat().value === 'health', cat().value);
      note.value = 'Netflix'; note.dispatchEvent(new Event('input', { bubbles: true }));
      ok('typing the note picks its category, and says so', cat().value === 'subs' && /note/.test(document.getElementById('mn-cat-why').textContent));
      note.value = 'zzz'; note.dispatchEvent(new Event('input', { bubbles: true }));
      ok('…and drops the guess when the note stops matching', cat().value === 'health' && document.getElementById('mn-cat-why').textContent === '');
      cat().value = 'fun'; cat().dispatchEvent(new Event('change', { bubbles: true }));
      note.value = 'groceries'; note.dispatchEvent(new Event('input', { bubbles: true }));
      ok('a category picked by hand stays picked', cat().value === 'fun');
      document.getElementById('mn-amt').value = '250';
      document.getElementById('mn-save').click();
      ok('…and is the one saved', (finTx().slice(-1)[0] || {}).c === 'fun' && (finTx().slice(-1)[0] || {}).n === 'groceries');
      localStorage.setItem('dp.fintx', JSON.stringify(finTx().slice(0, -1)));

      // Ask: a word the answer did not use is said out loud, or answered from the records
      const flat = r => r.lines.join(' ');
      const nf = askRun('how much did I spend on netflix');
      ok('Ask: "spend on netflix" answers from the Netflix records', /netflix/i.test(nf.title) && flat(nf).includes(finFmt(64900, { noPaise: true })) && !nf.ignored.length, nf);
      ok('…not with the whole month', !flat(nf).includes(finFmt(finMonth(ym).out, { compact: true, noPaise: true })));
      const gr = askRun('how much did I spend on groceries');
      ok('…a category name works the same way', flat(gr).includes(finFmt(340000, { noPaise: true })));
      const sp = askRun('how much did I spend on spotify');
      ok('…a word recorded only in another month says so, then gives what there is', /Nothing on “spotify”/.test(flat(sp)) && flat(sp).includes(finFmt(11900, { noPaise: true })));
      const zz = askRun('how much did I spend on hoverboards');
      ok('…a word nothing mentions is named up front, before the month', /ask-note/.test(zz.lines[0]) && /“hoverboards”/.test(zz.lines[0])
        && flat(zz).includes(finFmt(finMonth(ym).out, { compact: true, noPaise: true })));
      const wk = askRun('how much did I spend yesterday');
      ok('…a time it cannot narrow to is named too', wk.ignored.join() === 'yesterday' && /ask-note/.test(wk.lines[0]) && /“yesterday”/.test(wk.lines[0]), wk.ignored);
      const lm = askRun('how much did I spend last month');
      ok('"last month" answers last month', flat(lm).includes(escapeHtml(mnMonthLabel(lastYm))) && !lm.ignored.length, lm);
      const sl = askRun('how is my sleep in paris');
      ok('any skill: a leftover word is flagged', sl.ignored.join() === 'paris' && /ask-note/.test(sl.lines[0]));
      ok('no example question gets flagged', ASK_SKILLS.every(sk => !askRun(sk.ex).lines.some(l => /ask-note/.test(l))),
        ASK_SKILLS.map(sk => sk.id + ':' + askRun(sk.ex).ignored.join('+')).filter(s => !/:$/.test(s)).join());
      const everyday = ['where did my money go this month', 'how much have i spent', 'how much did I spend in total', 'what is my current streak', 'how is my sleep lately'];
      const noted = q => askRun(q).lines.some(l => /ask-note/.test(l));
      ok('…nor everyday wording', !everyday.some(noted), everyday.filter(noted));
      // the Clear button sits with the answers
      askLog = []; askSubmit('how much did I spend on hoverboards');
      const clr = document.getElementById('ask-clear');
      ok('Clear sits in the answers\' header, not alone in a card', !!clr && !clr.closest('.card') && !!clr.closest('.ask-thread-h'));
      ok('…and the "can\'t break out" line is shown', !!document.querySelector('#s-ask .ask-note'));
      clr.click();
      ok('…and still clears', askLog.length === 0 && !document.getElementById('ask-clear'));
    } finally {
      window.toast = tSnap; mnTab = prev.tab; mnAddOpen = prev.open; mnYm = prev.ym; askLog = prev.log;
      keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
    }
  })();

  /* ---- MENU: Settings is named Settings, and sits last ---- */
  (function () {
    const nS = localStorage.getItem('dp.navcfg');
    /* An old saved config keeps its old label, because labels are user data and are not
       force-synced from NAV_DEF the way icons are. The exact old default is renamed; a
       label the user typed is left alone. */
    localStorage.setItem('dp.navcfg', JSON.stringify(
      [{ k: 'settings', ico: 'settings', label: 'More', primary: false }]));
    ok('a stored "More" becomes Settings', navCfg().find(n => n.k === 'settings').label === 'Settings');
    localStorage.setItem('dp.navcfg', JSON.stringify(
      [{ k: 'settings', ico: 'settings', label: 'My stuff', primary: false }]));
    ok('a label the user chose is never overwritten',
      navCfg().find(n => n.k === 'settings').label === 'My stuff');
    localStorage.removeItem('dp.navcfg');
    ok('the default label is Settings', navCfg().find(n => n.k === 'settings').label === 'Settings');

    /* Ordering is enforced at render time: a saved config appends new tabs after settings,
       which is exactly how Projects, Money and Ask ended up below it. */
    localStorage.setItem('dp.navcfg', JSON.stringify([
      { k: 'settings', ico: 'settings', label: 'More', primary: false },
      { k: 'tasks', ico: 'check', label: 'Tasks', primary: false },
      { k: 'money', ico: 'wallet', label: 'Money', primary: false },
    ]));
    renderDrawer();
    const keys = [...document.querySelectorAll('#drawer-list [data-screen], #drawer-foot [data-screen]')].map(b => b.dataset.screen);
    ok('settings renders last in the menu', keys[keys.length - 1] === 'settings', keys.join(','));
    ok('and lives in the footer, not among the tabs',
      !document.querySelector('#drawer-list [data-screen="settings"]') && !!document.querySelector('#drawer-foot [data-screen="settings"]'));
    ok('and the edit-tabs row is still below it', !!document.getElementById('drawer-edit-tabs'));
    ok('it reads Settings in the menu',
      /Settings/.test([...document.querySelectorAll('#drawer-foot [data-screen="settings"]')][0].textContent));
    if (nS != null) localStorage.setItem('dp.navcfg', nS); else localStorage.removeItem('dp.navcfg');
  })();

  /* ---- ALARM HEALTH: the card must not report a permission you already granted ---- */
  (function () {
    const aS = localStorage.getItem('dp.alarmHealth');
    /* The Fix button opens a SYSTEM settings page, so the only moment the app can learn the
       permission was granted is when it regains focus. Nothing re-checked, so the warning
       survived the fix — and re-opening Settings did not help because the card renders from
       the cache. */
    alarmHealth({ exactAllowed: false, notifOk: true, fullScreenAllowed: true, checked: Date.now() });
    ok('a denied permission is in the keys', alarmHealthKeys().e === false);
    alarmHealth({ exactAllowed: true });
    ok('granting it changes the keys', alarmHealthKeys().e === true);
    /* `checked` is a timestamp — if it fed the comparison every refresh would look like a
       change and redraw Settings underneath the user. */
    const before = JSON.stringify(alarmHealthKeys());
    alarmHealth({ checked: Date.now() + 10000 });
    ok('a new timestamp alone is not a change', JSON.stringify(alarmHealthKeys()) === before);
    ok('there is a re-check on returning to the app', typeof recheckAlarmHealth === 'function');
    ok('and it is safe to call outside the native shell',
      (() => { try { recheckAlarmHealth(); return true; } catch (e) { return false; } })());
    if (aS != null) localStorage.setItem('dp.alarmHealth', aS); else localStorage.removeItem('dp.alarmHealth');
  })();

  /* ---- FIRST RUN: start small, reveal on request ---- */
  (function () {
    const nS = localStorage.getItem('dp.navcfg'), lS = localStorage.getItem('dp.logsec');

    // --- a fresh install is calm ---
    localStorage.removeItem('dp.navcfg');
    const fresh = navCfg();
    const visible = fresh.filter(n => !n.hidden).map(n => n.k);
    // 9 since v255: History and Search are core for a journal (4 in the bar, 5 in the menu).
    ok('a fresh install shows a handful of destinations, not nineteen',
      visible.length <= 9, visible.join(','));
    ok('History and Search are visible on a fresh install', visible.includes('history') && visible.includes('search'));
    ok('the Log is always there', visible.includes('today'));
    ok('and Settings', visible.includes('settings'));
    ok('every hidden one is an advanced one, never a core screen',
      fresh.filter(n => n.hidden).every(n => NAV_DEF.find(d => d.k === n.k).adv));
    ok('nothing is deleted — all 19 still exist', fresh.length === NAV_DEF.length);
    ok('every advanced feature explains what it does',
      NAV_DEF.filter(d => d.adv).every(d => d.blurb && d.blurb.length > 15),
      NAV_DEF.filter(d => d.adv && !d.blurb).map(d => d.k).join(','));

    /* THE RULE THAT MATTERS: this must never take a screen away from someone who already
       uses it. A saved config wins outright. */
    localStorage.setItem('dp.navcfg', JSON.stringify(
      [{ k: 'money', ico: 'wallet', label: 'Money', hidden: false, primary: false }]));
    ok('an existing user keeps a screen the new defaults would hide',
      navCfg().find(n => n.k === 'money').hidden === false);
    /* ...but a tab added in a LATER release should not be handed to them unannounced. */
    ok('a newly-added advanced tab arrives hidden for existing users',
      navCfg().find(n => n.k === 'awards').hidden === true);
    ok('a newly-added CORE tab still appears',
      navCfg().find(n => n.k === 'today').hidden !== true);

    // --- the reveal ---
    localStorage.removeItem('dp.navcfg');
    renderDrawer();
    ok('the drawer offers More features', !!document.getElementById('drawer-more-toggle'));
    const prevOpen = drawerMoreOpen;
    drawerMoreOpen = true; renderDrawer();
    const adds = document.querySelectorAll('[data-nav-on]');
    ok('it lists every hidden feature', adds.length === NAV_DEF.filter(d => d.adv).length,
      adds.length + ' of ' + NAV_DEF.filter(d => d.adv).length);
    ok('each one is described, not just named',
      [...adds].every(a => (a.textContent || '').length > 25));
    drawerMoreOpen = prevOpen;

    // --- the Deep log: 38 scales are not a day-one decision ---
    localStorage.removeItem('dp.logsec');
    const sec = logSecCfg();
    ok('the Deep log starts switched off', sec.find(x => x.id === 'deep').hidden === true);
    ok('but the core fields do not', sec.find(x => x.id === 'core').hidden === false);
    ok('and neither does the checklist', sec.find(x => x.id === 'checklist').hidden === false);
    /* Someone who already turned it on keeps it on. */
    localStorage.setItem('dp.logsec', JSON.stringify([{ id: 'deep', hidden: false }]));
    ok('an existing user keeps the Deep log visible',
      logSecCfg().find(x => x.id === 'deep').hidden === false);

    // --- onboarding is two steps (2026-11-21; it was five, then three, then four) ---
    const src = renderOnboard.toString();
    ok('onboarding no longer asks you to configure activities', !/data-ob-act/.test(src));
    ok('onboarding no longer asks you to configure the deep log', !/data-ob-deep/.test(src));
    ok('onboarding no longer has a style step (Settings ▸ Style & appearance has it)', !/stylePickerHTML/.test(src));
    ok('it still asks for habits', /data-ob-habit/.test(src));
    ok('and still offers the reminder, but in the Play app only after the first day (no box there)', /ob-rem-on/.test(src) && /obAsk = !APPLE && !nativeShell\(\)/.test(src));
    ok('onboarding is two steps', OB_LAST === 1, OB_LAST);

    if (nS != null) localStorage.setItem('dp.navcfg', nS); else localStorage.removeItem('dp.navcfg');
    if (lS != null) localStorage.setItem('dp.logsec', lS); else localStorage.removeItem('dp.logsec');
  })();

  /* ---- two-step onboarding (2026-11-21), driven by real clicks ----
     Step 2 is where the "Log my day" reminder is made, and that reminder is what makes Android
     ask for notification permission (the only place the app asks). So: everyone who finishes
     must pass through it, its box must start ticked, and the finish must still apply every flag
     the four-step version did. */
  (function () {
    const KEYS = ['dp.reminders', 'dp.habitcfg', 'dp.deepcfg', 'dp.onboarded', 'dp.whatsnew', 'dp.toured', 'dp.easylog'];
    const snap = KEYS.map(k => localStorage.getItem(k));
    const ob = document.getElementById('onboard'), obWas = ob.classList.contains('on');
    const stepWas = obStep, restWas = obRestore, hideWas = [...obHideH];
    const tourSnap = window.startTour, remSnap = window.setupReminders;
    let tours = 0, setups = 0;
    const click = sel => { const b = ob.querySelector(sel); if (b) b.click(); return !!b; };
    try {
      window.startTour = () => { tours++; };
      window.setupReminders = () => { setups++; };
      ['dp.reminders', 'dp.habitcfg', 'dp.deepcfg', 'dp.onboarded', 'dp.toured'].forEach(k => localStorage.removeItem(k));
      obHideH.clear(); obStep = 0; obRestore = false;
      ob.classList.add('on'); renderOnboard();

      // step 1: welcome + the restore door, nothing to configure
      ok('onboarding step 1 offers the restore door', !!ob.querySelector('[data-ob-restore]'));
      ok('…and one button forward', !!ob.querySelector('[data-ob-next]'));
      ok('…with no back button on the first step', !ob.querySelector('[data-ob-back]'));
      ok('two progress dots, the first one lit', ob.querySelectorAll('.ob-dots span').length === 2
        && ob.querySelectorAll('.ob-dots span')[0].classList.contains('on'));
      ok('step 1 asks nothing yet (no habits, no reminder)', !ob.querySelector('[data-ob-habit]') && !ob.querySelector('#ob-rem-on'));
      ok('step 1 still says where the data lives and how to keep it', /only on this phone/.test(ob.textContent) && /backup/i.test(ob.textContent));

      // step 2: the checklist and the reminder together, both already set
      click('[data-ob-next]');
      ok('one tap reaches step 2', obStep === 1, obStep);
      const rem = ob.querySelector('#ob-rem-on'), rt = ob.querySelector('#ob-rem-time');
      ok('step 2 holds the daily reminder, not ticked: nothing asks for notifications by itself', !!rem && rem.checked === false);
      rem.checked = true;
      ok('…at 21:00', !!rt && rt.value === '21:00', rt && rt.value);
      const chips = ob.querySelectorAll('[data-ob-habit]');
      ok('step 2 shows every starter habit, all kept', chips.length === habitCfg().length && [...chips].every(c => c.classList.contains('on')), chips.length);
      ok('…without the old add-your-own row (the Log has one)', !ob.querySelector('#ob-new-habit') && !ob.querySelector('#ob-add-habit'));
      ok('…and without the style picker', !ob.querySelector('[data-uistyle]'));
      ok('step 2 is the last: its button finishes', /Start logging/.test((ob.querySelector('[data-ob-next]') || {}).textContent || ''));
      ok('the second dot is lit', ob.querySelectorAll('.ob-dots span')[1].classList.contains('on'));
      ok('there is a way back to step 1', !!ob.querySelector('[data-ob-back]'));

      // dropping a habit re-renders, and must not reset the reminder the person just set
      rt.value = '20:30';
      ok('the welcome: its habits can be ticked with the keyboard and say so', chips[0].getAttribute('role') === 'checkbox' && chips[0].tabIndex === 0 && chips[0].getAttribute('aria-checked') === 'true');
      const dropKey = chips[0].dataset.obHabit;
      chips[0].click();
      ok('tapping a habit drops it', obHideH.has(dropKey) && !ob.querySelector(`[data-ob-habit="${dropKey}"]`).classList.contains('on'));
      ok('…and keeps the reminder time as set', ob.querySelector('#ob-rem-time').value === '20:30', ob.querySelector('#ob-rem-time').value);
      ok('…and the box still ticked', ob.querySelector('#ob-rem-on').checked === true);

      click('[data-ob-back]');
      ok('back returns to step 1, restore door and all', obStep === 0 && !!ob.querySelector('[data-ob-restore]'));
      click('[data-ob-next]');
      ob.querySelector('#ob-rem-on').checked = true; ob.querySelector('#ob-rem-time').value = '20:30';

      // finish
      click('[data-ob-next]');
      const rs = DB.reminders();
      const made = rs.filter(r => r.label === 'Log my day');
      ok('finishing makes exactly one "Log my day" reminder', made.length === 1, rs);
      ok('…in notify mode, on, at the time picked', made[0] && made[0].mode === 'notify' && made[0].enabled === true && made[0].time === '20:30', made[0]);
      ok('…which the nudge planner recognises as the log reminder', !!made[0] && isLogReminder(made[0]));
      ok('…and reminders are set up', setups === 1, setups);
      ok('the dropped habit is hidden, the rest are not', habitCfg().every(h => !!h.hidden === (h.key === dropKey)), habitCfg());
      ok('the Deep log starts light (obHideD applied)', [...obHideD].every(id => (deepCfg().find(s => s.id === id) || { hidden: true }).hidden === true)
        && deepCfg().some(s => !s.hidden));
      ok('onboarding is marked done', localStorage.getItem('dp.onboarded') === '1');
      ok('v336: a new person starts with the short Log, one with days in the diary does not', !!easyCfg() === !Object.values(DB.entriesRO()).some(x => x && !x.sample), [easyCfg(), Object.keys(DB.entriesRO()).length]);
      ok('a brand-new user skips the What\'s-new card', localStorage.getItem('dp.whatsnew') === WHATS_NEW.v);
      ok('the onboarding screen closes', !ob.classList.contains('on'));
      ok('no tour starts by itself', tours === 0, tours);
      ok('…on the Log', document.getElementById('s-today').classList.contains('on'));

      // unticking the box: no reminder, but everything else still happens
      ['dp.reminders', 'dp.onboarded'].forEach(k => localStorage.removeItem(k));
      tours = 0; setups = 0; obHideH.clear(); obStep = 0; ob.classList.add('on'); renderOnboard();
      click('[data-ob-next]');
      ob.querySelector('#ob-rem-on').checked = false;
      click('[data-ob-next]');
      ok('an unticked box makes no reminder', !DB.reminders().some(r => r.label === 'Log my day'), DB.reminders());
      ok('…and asks for nothing', setups === 0, setups);
      ok('…but onboarding still finishes', localStorage.getItem('dp.onboarded') === '1');
      // the Play app: no box, no permission question here; the Log offers it once the day is logged
      { const cap = window.Capacitor; try { window.Capacitor = { isNativePlatform: () => true, Plugins: { LocalNotifications: {} } };
        localStorage.removeItem('dp.onboarded'); localStorage.removeItem('dp.reminders'); setups = 0; obStep = 1; ob.classList.add('on'); renderOnboard();
        ok('in the Play app step 2 is the checklist alone', nativeShell() && !ob.querySelector('#ob-rem-on') && ob.querySelectorAll('[data-ob-habit]').length === habitCfg().length);
        click('[data-ob-next]'); ok('…and finishing asks for nothing', setups === 0 && !DB.reminders().length && localStorage.getItem('dp.onboarded') === '1');
      } finally { window.Capacitor = cap; } }

      // a step number from the four-step version must not strand anyone past the reminder
      obStep = 3; ob.classList.add('on'); renderOnboard();
      ok('an old step number lands on the reminder step', obStep === OB_LAST && !!ob.querySelector('#ob-rem-on'));
    } catch (e) {
      fail++; R.push('FAIL the onboarding-flow block threw: ' + (e && e.stack || e));
    } finally {
      window.startTour = tourSnap; window.setupReminders = remSnap;
      KEYS.forEach((k, i) => { if (snap[i] != null) localStorage.setItem(k, snap[i]); else localStorage.removeItem(k); });
      reloadCfg();
      obHideH.clear(); hideWas.forEach(k => obHideH.add(k));
      obStep = stepWas; obRestore = restWas;
      if (obWas) { ob.classList.add('on'); renderOnboard(); } else ob.classList.remove('on');
    }
  })();

  /* ---- the tour (2026-11-21): four steps, starts on the mood card, always ends on the Log ----
     The tour fails silently when a target is missing (gotchas.md), so every step's target is
     checked on its real screen. Only the synchronous paths are driven here: Next on a middle
     step schedules a render, which would leave an overlay behind for later blocks. */
  (function () {
    const tSnap = window.toast, eSnap = localStorage.getItem('dp.entries'), trSnap = localStorage.getItem('dp.toured');
    const dtSnap = dashTab;
    const toasts = [];
    const onToday = () => document.getElementById('s-today').classList.contains('on');
    try {
      window.toast = m => toasts.push(m);
      ok('the tour is short (at most 5 steps)', TOUR.length >= 3 && TOUR.length <= 5, TOUR.length);
      ok('it starts on the Log, at the mood card', TOUR[0].s === 'today' && /\.mm-card/.test(TOUR[0].t));
      ok('no step is Play-only, so "1 / N" is the real count everywhere', TOUR.every(st => !st.native));
      ok('the tour copy states no statistic', !TOUR.some(st => /\d+\s*(%|x|×)/.test(st.h + st.b)));
      TOUR.forEach((st, i) => {
        if (st.s === '__menu') openDrawer();
        else { closeDrawer(); if (st.s === 'dash') dashTab = 'overview'; navigateTo(st.s); }
        const el = (st.t && document.querySelector(st.t)) || (st.alt && document.querySelector(st.alt));
        ok(`tour step ${i + 1} (${st.s}) finds its target`, !!el, st.t);
      });
      closeDrawer();

      // the card: a clear Skip tour, and the true count
      tourIdx = 0; renderTourOverlay(TOUR[0], null);
      const skip = document.getElementById('tour-skip');
      ok('every step but the last offers "Skip tour"', !!skip && /Skip tour/.test(skip.textContent));
      ok('…placed first, apart from Back and Next', !!skip && skip.parentElement.firstElementChild === skip);
      ok('the counter shows the real length', new RegExp('1 / ' + TOUR.length).test(document.querySelector('#tour .tour-step').textContent));
      tourIdx = TOUR.length - 1; renderTourOverlay(TOUR[tourIdx], null);
      ok('the last step has no Skip, just Done', !document.getElementById('tour-skip') && /Done/.test(document.getElementById('tour-next').textContent));

      /* The card must not cover what it points at. jsdom has no layout, so the rects are the ones
         measured at 360×740 in Chromium: the card is 430–650 at the bottom, 14–234 at the top. */
      const gbr = HTMLElement.prototype.getBoundingClientRect;
      try {
        HTMLElement.prototype.getBoundingClientRect = function () {
          if (this.classList.contains('tour-card')) return this.classList.contains('tour-card-top')
            ? { top: 14, bottom: 234, left: 14, right: 346, width: 332, height: 220 }
            : { top: 430, bottom: 650, left: 14, right: 346, width: 332, height: 220 };
          if (this.classList.contains('tour-spot')) { const t = parseFloat(this.style.top) || 0, h = parseFloat(this.style.height) || 0; return { top: t, bottom: t + h, left: 0, right: 0, width: 0, height: h }; }
          return gbr.call(this);
        };
        const at = (top, h) => ({ getBoundingClientRect: () => ({ top, left: 61, width: 289, height: h, bottom: top + h, right: 350 }) });
        tourIdx = 3; renderTourOverlay(TOUR[3], at(474, 55));   // the Menu's "More features" row
        ok('a target low on the screen moves the card to the top', document.querySelector('#tour .tour-card').classList.contains('tour-card-top'));
        tourIdx = 1; renderTourOverlay(TOUR[1], at(235, 46));   // an activity chip, clear of the card
        ok('a target clear of the card leaves it at the bottom', !document.querySelector('#tour .tour-card').classList.contains('tour-card-top'));
      } finally { HTMLElement.prototype.getBoundingClientRect = gbr; }
      tourIdx = TOUR.length - 1; renderTourOverlay(TOUR[tourIdx], null);

      // Done from the Menu step: back on the Log, invited to log when today has no mood yet
      const e = safeParse(eSnap, {}) || {}; delete e[todayStr()];
      localStorage.setItem('dp.entries', JSON.stringify(e));
      localStorage.removeItem('dp.toured');
      openDrawer();
      document.getElementById('tour-next').click();
      ok('Done ends the tour', !document.getElementById('tour') && tourIdx === -1);
      ok('…closes the menu', !document.getElementById('drawer').classList.contains('on'));
      ok('…lands on the Log', onToday());
      ok('…marks the tour seen', localStorage.getItem('dp.toured') === '1');
      ok('…and invites the first log', toasts[toasts.length - 1] === 'Your turn: tap how today feels', toasts);
      e[todayStr()] = { mood: 7 }; localStorage.setItem('dp.entries', JSON.stringify(e));
      ok('once today has a mood the sign-off is plain', tourEndMsg() === 'Enjoy Daylog 🔥', tourEndMsg());

      // Skip tour from the middle of the tour also lands on the Log
      localStorage.removeItem('dp.toured');
      navigateTo('time'); tourIdx = 1; renderTourOverlay(TOUR[1], null);
      document.getElementById('tour-skip').click();
      ok('Skip tour ends it from any step', !document.getElementById('tour') && tourIdx === -1 && localStorage.getItem('dp.toured') === '1');
      ok('…and lands on the Log, ready for a first log', onToday());
    } catch (e) {
      fail++; R.push('FAIL the tour block threw: ' + (e && e.stack || e));
    } finally {
      window.toast = tSnap; dashTab = dtSnap; tourIdx = -1;
      const o = document.getElementById('tour'); if (o) o.remove();
      closeDrawer();
      if (eSnap != null) localStorage.setItem('dp.entries', eSnap); else localStorage.removeItem('dp.entries');
      if (trSnap != null) localStorage.setItem('dp.toured', trSnap); else localStorage.removeItem('dp.toured');
      navigateTo('today');
    }
  })();

  /* ---- SUPPORT ASK (Play Billing tip jar) ---- */
  (function () {
    const tS = localStorage.getItem('dp.tip'), eS = localStorage.getItem('dp.entries');
    const rS = localStorage.getItem('dp.rateAsk');
    const capSnap = window.Capacitor;
    const shown = () => { const e = document.getElementById('tip-ask'); return !!e && e.classList.contains('on'); };
    const hide = () => { const e = document.getElementById('tip-ask'); if (e) e.classList.remove('on'); };

    /* THE RULE THE WHOLE FEATURE RESTS ON: Play's anti-steering policy allows exactly one
       in-app payment rail. With no products configured the plugin reports available:false
       and this must render NOTHING — a donate card with invented amounts would be worse
       than no donate card at all. */
    localStorage.removeItem('dp.tip');
    const many = {}; for (let i = 0; i < 20; i++) many[addDays(todayStr(), -i)] = { mood: 7 };
    localStorage.setItem('dp.entries', JSON.stringify(many));
    window.Capacitor = undefined;
    ok('no plugin, no ask', (maybeAskForTip(), !shown()));
    ok('and no ask is spent', tipState().asks === 0);

    // --- the card renders only from prices Play returned ---
    tipShow([
      { id: 'daylog_tip_small', type: 'once', price: '₹99', micros: 99000000 },
      { id: 'daylog_tip_medium', type: 'once', price: '₹249', micros: 249000000 },
      { id: 'daylog_tip_large', type: 'once', price: '₹499', micros: 499000000 },
      { id: 'daylog_support_monthly', type: 'monthly', price: '₹149' },
    ]);
    const el = document.getElementById('tip-ask');
    ok('the card shows three amounts', el.querySelectorAll('.tip-opt').length === 3);
    ok('the middle one is pre-selected', el.querySelectorAll('.tip-opt')[1].classList.contains('on'));
    ok('amounts come from Play, not from here', /₹249/.test(el.textContent));
    ok('a monthly option is offered', !!el.querySelector('.tip-month'));
    /* A donation must buy nothing — if this copy ever stops being true the feature has
       quietly become a digital purchase, with everything that implies. */
    ok('it says plainly that nothing is unlocked', /nothing in the app|changes nothing in the app/i.test(el.textContent));
    ok('it says it is free and stays free', /free,? and stays free/i.test(el.textContent));
    ok('and that the cap is two asks', /twice, ever/i.test(el.textContent));
    hide();

    // --- restraint ---
    ok('nothing about a donor is stored beyond "do not ask again"',
      Object.keys(tipState()).sort().join(',') === 'asks,gave,last');
    tipSave({ asks: 0, last: 0, gave: true });
    window.Capacitor = { Plugins: { DaylogBilling: { products: () => Promise.resolve(
      { available: true, products: [{ id: 'x', type: 'once', price: '₹99' }] }) } } };
    maybeAskForTip();
    ok('someone who already gave is never asked again', !shown());
    tipSave({ asks: 2, last: 0, gave: false });
    maybeAskForTip();
    ok('two asks is the hard cap', !shown());

    /* Two weeks of REAL days before money is mentioned — ghost entries do not count. */
    tipSave({ asks: 0, last: 0, gave: false });
    const few = {}; for (let i = 0; i < 5; i++) few[addDays(todayStr(), -i)] = { mood: 7 };
    localStorage.setItem('dp.entries', JSON.stringify(few));
    maybeAskForTip();
    ok('not asked before two weeks of real use', !shown() && tipState().asks === 0);

    ok('the tip key is install-local, not backed up',
      BACKUP_EXCLUDED.includes('tip') || !BACKUP_KEYS.includes('tip'));

    window.Capacitor = capSnap;
    if (tS != null) localStorage.setItem('dp.tip', tS); else localStorage.removeItem('dp.tip');
    if (rS != null) localStorage.setItem('dp.rateAsk', rS); else localStorage.removeItem('dp.rateAsk');
    if (eS != null) localStorage.setItem('dp.entries', eS); else localStorage.removeItem('dp.entries');
  })();

  // ---- Photos & voice notes (v251) ----
  (function () {
    ok('mediaFit never upscales', (() => { const f = mediaFit(800, 600, 1600); return f.w === 800 && f.h === 600; })());
    ok('mediaFit caps a portrait long edge', (() => { const f = mediaFit(3000, 4000, 1600); return f.w === 1200 && f.h === 1600; })());
    ok('mediaFit caps a landscape long edge', (() => { const f = mediaFit(4032, 3024, 1600); return f.w === 1600 && f.h === 1200; })());
    ok('mediaFit survives a zero-size image', (() => { const f = mediaFit(0, 0, 1600); return f.w >= 1 && f.h >= 1; })());
    ok('fmtClipLen 65s → 1:05', fmtClipLen(65000) === '1:05', fmtClipLen(65000));
    ok('fmtClipLen rounds to the second', fmtClipLen(2600) === '0:03', fmtClipLen(2600));
    ok('fmtBytes', fmtBytes(500) === '500 B' && fmtBytes(2048) === '2 KB' && fmtBytes(5 * 1048576) === '5.0 MB' && fmtBytes(30 * 1048576) === '30 MB',
      [fmtBytes(500), fmtBytes(2048), fmtBytes(5 * 1048576), fmtBytes(30 * 1048576)]);
    ok('count text: a video is a video, not a voice note', mediaCountText({ p: 2, m: 1, v: 1 }) === '2 photos · 1 video · 1 voice note', mediaCountText({ p: 2, m: 1, v: 1 }));
    ok('count text', mediaCountText({ p: 1, v: 2 }) === '1 photo · 2 voice notes', mediaCountText({ p: 1, v: 2 }));

    /* A backup is the one file the user hands back to us; a damaged or hostile item must be
       refused, not written into the database. */
    const good = { id: 'mabc123', kind: 'photo', mime: 'image/jpeg', day: '2026-10-31', ctx: 'log', ts: 1, data: 'AAAA' };
    ok('a well-formed backup item passes', mediaItemValid(good));
    ok('a note voice item passes', mediaItemValid(Object.assign({}, good, { ctx: 'note:n123', kind: 'voice', mime: 'audio/webm;codecs=opus' })));
    [['a path in its id', { id: '../evil' }], ['an unknown kind', { kind: 'video' }], ['a bad day', { day: '31/10/2026' }],
     ['an unknown context', { ctx: 'page:x' }], ['a context with a bad id', { ctx: 'doc:a b' }], ['no data', { data: '' }], ['an html mime', { mime: 'text/html' }],
     ['non-string data', { data: 5 }]]
      .forEach(([n, patch]) => ok('a backup item with ' + n + ' is refused', !mediaItemValid(Object.assign({}, good, patch))));
    ok('null is refused', !mediaItemValid(null));
    ok('media is not a localStorage backup section', !BACKUP_KEYS.includes('_media') && !BACKUP_KEYS.includes('media'));

    /* The new Log section lands beside Reflection for everyone with a saved layout — appending
       it would bury it under the Sunday review. */
    const ls = localStorage.getItem('dp.logsec');
    localStorage.setItem('dp.logsec', JSON.stringify(['fresh', 'ring', 'onthisday', 'core', 'moodgrid', 'tasks', 'checklist', 'workout', 'health', 'reflection', 'deep', 'weekly'].map(id => ({ id, hidden: false }))));
    let order = logSecCfg().map(x => x.id);
    ok('Photos & voice slots in right after Reflection for a saved layout', order.indexOf('media') === order.indexOf('reflection') + 1, order.join(','));
    ok('and is switched on', !logSecCfg().find(x => x.id === 'media').hidden);
    localStorage.setItem('dp.logsec', JSON.stringify([{ id: 'weekly', hidden: false }, { id: 'reflection', hidden: true }]));
    order = logSecCfg().map(x => x.id);
    ok('it follows Reflection even where the user moved it', order.indexOf('media') === order.indexOf('reflection') + 1, order.join(','));
    ok('every section is still there exactly once', order.length === LOG_SECTIONS_DEF.length && new Set(order).size === order.length, order.join(','));
    if (ls != null) localStorage.setItem('dp.logsec', ls); else localStorage.removeItem('dp.logsec');

    /* No IndexedDB (jsdom, or a locked-down browser): say so, and offer no button that would
       pretend to save. */
    const supSnap = window.mediaSupported;
    if (!supSnap()) {
      const h0 = mediaSlotHTML('log', todayStr());
      ok('without storage the card says so instead of offering buttons', /cannot store photos/.test(h0) && !/data-madd/.test(h0), h0);
    }

    // With storage, from in-memory records.
    const urlSnap = URL.createObjectURL, readySnap = _mediaReady;
    URL.createObjectURL = () => 'blob:test';
    window.mediaSupported = () => true;
    _mediaReady = true;
    const T0 = todayStr();
    _media.set('mt1', { id: 'mt1', kind: 'photo', mime: 'image/jpeg', blob: new Blob(['x']), thumb: new Blob(['y']), day: T0, ctx: 'log', ts: Date.now(), size: 2 });
    _media.set('mt2', { id: 'mt2', kind: 'voice', mime: 'audio/webm', blob: new Blob(['z']), day: T0, ctx: 'log', ts: Date.now() + 1, dur: 65000, size: 1 });
    _media.set('mt3', { id: 'mt3', kind: 'photo', mime: 'image/jpeg', blob: new Blob(['x']), day: addDays(T0, -1), ctx: 'log', ts: 1, size: 1 });
    _media.set('mt4', { id: 'mt4', kind: 'photo', mime: 'image/jpeg', blob: new Blob(['x']), day: T0, ctx: 'note:nX', ts: 1, size: 1 });
    const h = mediaSlotHTML('log', T0);
    ok('today shows its photo', /data-mview="mt1"/.test(h));
    ok('and its voice note with its length', /data-vrow="mt2"/.test(h) && /1:05/.test(h));
    ok('but not yesterday’s photo', !/mt3/.test(h));
    ok('nor a note’s photo', !/mt4/.test(h));
    ok('the day count reads right', mediaCountText(mediaDayCount(T0)) === '1 photo · 1 voice note', mediaCountText(mediaDayCount(T0)));
    ok('Camera, Photos and Record are offered', h.includes('data-madd="camera"') && h.includes('data-madd="gallery"') && /data-mrec/.test(h));
    const hn = mediaSlotHTML('note:nX', '', { compact: true });
    ok('a note’s slot shows only that note’s media', /mt4/.test(hn) && !/mt1/.test(hn) && !/data-madd/.test(hn));
    ok('mediaHas finds a note’s media', mediaHas('note:nX') && !mediaHas('note:nope'));
    const ldSnap = logDate; logDate = T0; renderToday();
    ok('the Log screen has the Photos & voice card', !!document.querySelector('#s-today .media-card .media-slot[data-mctx="log"]'));
    ok('…with the count in its header', /1 photo/.test((document.getElementById('media-log-count') || {}).textContent || ''));
    logDate = ldSnap;
    const totals = mediaTotals();
    ok('totals count photos and voice separately', totals.photos === 3 && totals.voice === 1, totals);
    mediaViewOpen('mt1');
    ok('a thumbnail opens the viewer', mediaViewIsOpen());
    ok('the viewer pages only through that day’s photos', _mview && _mview.ids.length === 1, _mview && _mview.ids);
    handleBack();
    ok('Android back closes the viewer first', !mediaViewIsOpen());
    /* Memories: a photo-only day still counts for "On this day", and History has a Photos tab. */
    const wk = addDays(T0, -7);
    _media.set('mt5', { id: 'mt5', kind: 'photo', mime: 'image/jpeg', blob: new Blob(['x']), day: wk, ctx: 'log', ts: 5, size: 1 });
    const eSnap2 = localStorage.getItem('dp.entries');
    const e2 = DB.entries(); delete e2[wk]; localStorage.setItem('dp.entries', JSON.stringify(e2));
    const lsSnap2 = localStorage.getItem('dp.logsec'); localStorage.removeItem('dp.logsec');
    logDate = T0;
    const otd = throwbackHTML();
    ok('"On this day" shows a day that has only a photo', /A week ago/.test(otd) && /data-mview="mt5"/.test(otd), otd.slice(0, 200));
    if (eSnap2 != null) localStorage.setItem('dp.entries', eSnap2); else localStorage.removeItem('dp.entries');
    if (lsSnap2 != null) localStorage.setItem('dp.logsec', lsSnap2);
    histTab = 'photos'; show('history');
    ok('History ▸ Photos lists Log photos by month', document.querySelectorAll('#s-history .hist-photos .mthumb').length === 3, document.querySelectorAll('#s-history .hist-photos .mthumb').length);
    ok('…not a note’s photo', !document.querySelector('#s-history [data-mview="mt4"]'));
    ok('…and its count matches the grid', /^3 photos$/.test(document.getElementById('screen-sub').textContent), document.getElementById('screen-sub').textContent);
    mediaViewOpen('mt1', ['mt3', 'mt1', 'mt5']);
    ok('the gallery viewer pages through the whole gallery', _mview && _mview.ids.length === 3 && _mview.i === 1);
    ok('…and offers to open that day', !!document.querySelector('#media-view [data-mview-day]'));
    mediaViewClose();
    histTab = 'days'; show('history');
    ok('Photos is a share-card kind', CARD_KINDS.some(c => c.k === 'photos'));
    _media.get('mt1').caption = 'Sunset over the lake';
    const sr = runSearch('sunset');
    ok('search finds a photo by its caption', /Photo captions/.test(sr) && /data-mview="mt1"/.test(sr), sr.slice(0, 160));
    delete _media.get('mt1').caption;
    _media.delete('mt5');
    ['mt1', 'mt2', 'mt3', 'mt4'].forEach(id => _media.delete(id)); _mediaUrls.clear();
    _mediaReady = readySnap; window.mediaSupported = supSnap; URL.createObjectURL = urlSnap;
  })();

  // ---- Distribution: share links, invite, Play nudge (v251) ----
  (function () {
    const L = playLink('card', 'qr');
    ok('a Play link carries an encoded install referrer',
      L.indexOf('https://play.google.com/store/apps/details?id=io.github.kishore2494.dailypulse&referrer=') === 0
      && decodeURIComponent(L.split('referrer=')[1]) === 'utm_source=card&utm_medium=qr', L);
    ok('…and a campaign when given', decodeURIComponent(playLink('pwa', 'web', 'nudge').split('referrer=')[1]) === 'utm_source=pwa&utm_medium=web&utm_campaign=nudge');
    const it = inviteText('whatsapp');
    ok('the invite message ends with the tracked link', /utm_source%3Dwhatsapp/.test(it) && it.trim().endsWith(playLink('whatsapp', 'invite')));
    ok('…and says nothing about the person’s data', !/\d/.test(it.split('Free on Google Play')[0]));
    ok('Invite is offered as a card', CARD_KINDS.some(c => c.k === 'invite'));
    ok('the nudge state is install-local, not backed up', BACKUP_EXCLUDED.includes('playNudge') && !BACKUP_KEYS.includes('playNudge'));
    const setUA = ua => Object.defineProperty(navigator, 'userAgent', { get: () => ua, configurable: true });
    const pnSnap = localStorage.getItem('dp.playNudge'), capSnap = window.Capacitor;
    delete window.Capacitor; localStorage.removeItem('dp.playNudge');
    setUA('Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36');
    ok('an Android browser is offered the Play app', playNudgeDue() && /id="pn-go"/.test(playNudgeHTML()));
    ok('…through a tracked link', /utm_source%3Dpwa/.test(playNudgeHTML()));
    setUA('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/605.1');
    ok('an iPhone is not — there is no iOS app', !playNudgeDue());
    setUA('Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36');
    window.Capacitor = { Plugins: {} };
    ok('the Play app itself never shows it', !playNudgeDue());
    delete window.Capacitor;
    localStorage.setItem('dp.playNudge', JSON.stringify({ snoozed: Date.now() }));
    ok('"Not now" means silence', !playNudgeDue());
    localStorage.setItem('dp.playNudge', JSON.stringify({ snoozed: Date.now() - 31 * 86400000 }));
    ok('…for a month', playNudgeDue());
    localStorage.setItem('dp.playNudge', JSON.stringify({ done: true }));
    ok('after "Get it", never again', !playNudgeDue());
    delete navigator.userAgent;
    if (capSnap !== undefined) window.Capacitor = capSnap;
    if (pnSnap != null) localStorage.setItem('dp.playNudge', pnSnap); else localStorage.removeItem('dp.playNudge');
    ok('the userAgent override is gone again', !/Pixel 7/.test(navigator.userAgent));
  })();

  // ---- v252: History ▸ one day (read-only), Settings ▸ Storage ----
  (function () {
    const T0 = todayStr();
    // A missing button is a failed check, not a crash that skips every check after it.
    const tap = (sel) => { const el = document.querySelector(sel); if (!el) { ok('the page has ' + sel, false); return false; } el.click(); return true; };
    ok('relDay: today / yesterday', relDay(T0, T0) === 'Today' && relDay(addDays(T0, -1), T0) === 'Yesterday');
    ok('relDay: days, weeks, months, years', relDay(addDays(T0, -5), T0) === '5 days ago' && relDay(addDays(T0, -21), T0) === '3 weeks ago'
      && relDay(addDays(T0, -92), T0) === '3 months ago' && relDay(addDays(T0, -365), T0) === 'A year ago' && relDay(addDays(T0, -800), T0) === '2 years ago',
      [relDay(addDays(T0, -21), T0), relDay(addDays(T0, -92), T0), relDay(addDays(T0, -365), T0), relDay(addDays(T0, -800), T0)]);
    ok('fmtHours', fmtHours(7.5) === '7h 30m' && fmtHours(8) === '8h' && fmtHours(0.5) === '30m' && fmtHours('') === '', [fmtHours(7.5), fmtHours(8), fmtHours(0.5)]);
    ok('moodFace spans the scale', moodFace(1) === '😣' && moodFace(10) === '😄' && moodFace(null) === '');

    const eSnap = localStorage.getItem('dp.entries'), nSnap = localStorage.getItem('dp.notes');
    const d1 = addDays(T0, -3), d0 = addDays(T0, -9), d2 = addDays(T0, -1);
    const e = DB.entries();
    const h0 = HABITS[0], h1 = HABITS[1];
    e[d1] = { mood: 8, energy: 3, sleepHours: 7.5, bedTime: '23:00', wakeTime: '06:30', deepWorkHours: 2,
      journal: 'Long walk by the lake.\nFelt <b>good</b> #calm #grateful #work', wentWell: 'Finished the draft ✨', improve: '',
      habits: h0 && h1 ? { [h0.key]: true, [h1.key]: 0 } : {}, focus: 7, topics: { 'AI/ML': true, Physics: false }, keyInsight: 'Rest is work' };
    e[d0] = { mood: 4, energy: 4, journal: 'older' };
    e[d2] = { mood: 6, energy: 6, journal: 'newer' };
    localStorage.setItem('dp.entries', JSON.stringify(e));
    const ns = DB.notes(); ns.unshift({ id: 'nHD1', text: 'A note from that day', color: '', created: d1 });
    localStorage.setItem('dp.notes', JSON.stringify(ns));

    const html = historyDayHTML(d1);
    ok('the day page leads with how the day felt', /class="hd-hero"/.test(html) && /🙂/.test(html) && /Low energy, pleasant/.test(html));
    ok('…names the mood words it was tagged with', /hd-word">Calm</.test(html) && /hd-word">Grateful</.test(html) && !/hd-word">Work</.test(html));
    ok('…shows the journal with its line break and tags', /Long walk by the lake\.\nFelt/.test(html) && /<span class="hd-tag">#work<\/span>/.test(html));
    ok('…and escapes what was typed', /&lt;b&gt;good&lt;\/b&gt;/.test(html) && !/<b>good<\/b>/.test(html));
    ok('…the core text fields, without their emoji', /One thing that went well<\/div>/.test(html) && /Finished the draft/.test(html));
    ok('…an empty field is left out, not shown blank', !/One thing to improve tomorrow/.test(html));
    ok('…sleep and deep work as tiles', /7h 30m/.test(html) && /23:00–06:30/.test(html) && />2h</.test(html));
    ok('…the deep log, only what holds something', /Focus quality/.test(html) && /AI\/ML/.test(html) && !/Physics/.test(html) && /Rest is work/.test(html) && !/Anxiety/.test(html));
    ok('…a note written that day', /A note from that day/.test(html));
    if (h0 && h1) ok('…the checklist: done, skipped and missed', new RegExp('hd-hab done[^>]*><span class="hd-hk">✓</span>' + h0.label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(html) && /hd-hab skip/.test(html));
    ok('…with Edit at the top and at the bottom', (html.match(/data-hday-edit="/g) || []).length === 2);
    ok('…and arrows to the days either side', html.includes(`data-hday-go="${d0}"`) && html.includes(`data-hday-go="${d2}"`));
    const empty = historyDayHTML(addDays(T0, -400));
    ok('a day with nothing logged says so, and offers to log it', /Nothing was logged on this day/.test(empty) && /Log this day/.test(empty));

    // navigation: list → day → Edit → back → day → back → list
    const ldSnap = logDate;
    navigateTo('history');
    ok('History rows open the day page, not the editor', !!document.querySelector(`#s-history [data-hday="${d1}"]`));
    tap(`#s-history [data-hday="${d1}"]`);
    ok('tapping a day opens its read-only page', document.getElementById('s-history').classList.contains('on') && histDay === d1 && !!document.querySelector('#s-history .hd-hero'));
    ok('…titled with that day', document.getElementById('screen-title').textContent === prettyDate(d1));
    tap(`#s-history [data-hday-go="${d0}"]`);
    ok('the ‹ arrow steps to the older day', histDay === d0 && /older/.test(document.getElementById('s-history').textContent));
    tap(`#s-history [data-hday-go="${d1}"]`);
    tap('#s-history .hd-hero [data-hday-edit]');
    ok('Edit opens the Log for that day', document.getElementById('s-today').classList.contains('on') && logDate === d1 && _editFromHist === d1);
    handleBack();
    ok('Back from that Log returns to the day page', document.getElementById('s-history').classList.contains('on') && histDay === d1);
    handleBack();
    ok('Back from the day page returns to the list', document.getElementById('s-history').classList.contains('on') && histDay === null && !!document.querySelector('#s-history .hist-item'));
    tap(`#s-history [data-hday="${d1}"]`);
    tap('#s-history .hd-foot [data-hday-edit]');
    tap('#save-entry');
    ok('Done on that Log saves and returns to the day page', document.getElementById('s-history').classList.contains('on') && histDay === d1);
    tap('#s-history .hd-hero [data-hday-edit]');
    show('cal');
    ok('leaving the Log another way forgets the way back', _editFromHist === null);
    histDayOpen(d1); tap('#s-history .hd-hero [data-hday-edit]');
    navigateTo('today');
    ok('…including tapping the Log tab, which opens today', _editFromHist === null && logDate === todayStr());
    navigateTo('history');
    ok('the History tab always opens on the list', histDay === null && !!document.querySelector('#s-history .hist-item'));

    // every other "open that day" tap lands on the same read-only page, and Back goes where it came from
    const onDay = () => document.getElementById('s-history').classList.contains('on') && !!document.querySelector('#s-history .hd-hero');
    const plant = (scr, attr) => { const b = document.createElement('button'); b.setAttribute(attr, d1); b.id = 't-plant'; document.getElementById('s-' + scr).appendChild(b); return '#t-plant'; };
    navigateTo('cal'); calSel = d1; calMonth = d1.slice(0, 7); renderCal();
    ok('Calendar offers "View day", not "Open log"', /View day →/.test(document.getElementById('s-cal').innerHTML) && !/Open log/.test(document.getElementById('s-cal').innerHTML));
    tap(`#s-cal [data-callog="${d1}"]`);
    ok('Calendar ▸ View day opens the read-only page, not the Log', onDay() && histDay === d1 && logDate === todayStr());
    ok('…whose back button names the Calendar', /← Calendar/.test(document.querySelector('#s-history [data-hday-back]').textContent));
    tap('#s-history .hd-hero [data-hday-edit]');
    ok('…Edit there still opens the Log for that day', document.getElementById('s-today').classList.contains('on') && logDate === d1);
    handleBack();
    ok('…Back from that Log returns to the day page', onDay() && histDay === d1);
    tap('#s-history [data-hday-back]');
    ok('…and Back from the day page returns to the Calendar, on the same day', document.getElementById('s-cal').classList.contains('on') && calSel === d1 && _dayFrom === null && histDay === null);
    logDate = todayStr();
    navigateTo('dash'); tap(plant('dash', 'data-yp'));
    ok('a year-in-pixels square opens the read-only page', onDay() && histDay === d1 && logDate === todayStr());
    handleBack();
    ok('…and Back returns to Stats', document.getElementById('s-dash').classList.contains('on') && histDay === null);
    navigateTo('dash'); tap(plant('dash', 'data-be-open'));
    ok('a personal best opens the read-only page', onDay() && histDay === d1 && logDate === todayStr());
    navigateTo('history');
    ok('…and a tab tap from there forgets the way back', _dayFrom === null && histDay === null);
    navigateTo('dash'); tap(plant('dash', 'data-yp')); show('tasks');
    ok('…as does leaving for any other screen', _dayFrom === null);
    searchQ = 'lake'; navigateTo('search');
    tap(`#s-search .sr-row[data-sr="log"][data-d="${d1}"]`);
    ok('a Search hit in a day opens the read-only page', onDay() && histDay === d1 && logDate === todayStr());
    handleBack();
    ok('…and Back returns to the results', document.getElementById('s-search').classList.contains('on') && !!document.querySelector(`#s-search .sr-row[data-d="${d1}"]`));
    navigateTo('today'); tap(plant('today', 'data-throwback'));
    ok('On this day opens the read-only page instead of loading that day into the Log', onDay() && histDay === d1 && logDate === todayStr());
    handleBack();
    ok('…and Back returns to today\'s Log', document.getElementById('s-today').classList.contains('on') && logDate === todayStr());
    // independent review: Edit from there, Done, then "← Log" must land on TODAY's Log
    navigateTo('today'); tap(plant('today', 'data-throwback'));
    tap('#s-history .hd-hero [data-hday-edit]');
    ok('…Edit from that page opens the old day', logDate === d1);
    tap('#save-entry');
    ok('…Done returns to its page', onDay() && histDay === d1);
    tap('#s-history [data-hday-back]');
    ok('…and "← Log" lands on today\'s Log, not the old day\'s', document.getElementById('s-today').classList.contains('on') && logDate === todayStr(), logDate);
    // Edit, then pick another day in the Log's own date picker: Done goes to THAT day's page
    histDayOpen(d1); tap('#s-history .hd-hero [data-hday-edit]');
    const ld = document.getElementById('log-date');
    if (ld) { ld.value = d2; ld.dispatchEvent(new Event('change', { bubbles: true })); }
    tap('#save-entry');
    ok('Edit, change the date, Done → the page of the day now shown', onDay() && histDay === d2, histDay);
    navigateTo('history');
    // a day with only auto-tracked steps is not "Nothing was logged"
    const hsSnap = localStorage.getItem('dp.health'), dS = addDays(T0, -30);
    const hs0 = healthStore(); hs0[dS] = { steps: 4321 }; localStorage.setItem('dp.health', JSON.stringify(hs0));
    const stepsOnly = historyDayHTML(dS);
    ok('a steps-only day shows its steps without claiming nothing was logged', /4,321/.test(stepsOnly) && !/Nothing was logged/.test(stepsOnly));
    if (hsSnap != null) localStorage.setItem('dp.health', hsSnap); else localStorage.removeItem('dp.health');
    navigateTo('history');
    logDate = ldSnap;

    // photos on the day page, and the viewer's "Open day"
    const readySnap = _mediaReady, supSnap = window.mediaSupported, urlSnap = URL.createObjectURL;
    URL.createObjectURL = () => 'blob:test'; window.mediaSupported = () => true; _mediaReady = true;
    _media.set('hd1', { id: 'hd1', kind: 'photo', mime: 'image/webp', blob: new Blob(['x']), thumb: new Blob(['y']), day: d1, ctx: 'log', ts: 1, size: 2, caption: 'The lake' });
    _media.set('hd2', { id: 'hd2', kind: 'voice', mime: 'audio/webm', blob: new Blob(['z']), day: d1, ctx: 'log', ts: 2, dur: 5000, size: 1 });
    const hp = historyDayHTML(d1);
    ok('the day page shows its photos with captions', /data-mview="hd1"/.test(hp) && /hd-cap">The lake</.test(hp) && /data-mset="day"/.test(hp));
    ok('…and its voice notes, playable but not deletable here', /data-vplay="hd2"/.test(hp) && !/data-mdel="hd2"/.test(hp));
    ok('voiceRowHTML still offers delete where asked', /data-mdel="hd2"/.test(voiceRowHTML(_media.get('hd2'), true)));
    histTab = 'photos'; navigateTo('history');
    mediaViewOpen('hd1', ['hd1']);
    tap('#media-view [data-mview-day]');
    ok('"Open day" in the viewer opens the read-only day', !mediaViewIsOpen() && histDay === d1 && histTab === 'days' && !!document.querySelector('#s-history .hd-hero'));
    mediaViewOpen('hd1');
    ok('…and is not offered for the day already open', !document.querySelector('#media-view [data-mview-day]'));
    mediaViewClose(); handleBack();
    ok('Back from a day opened from History ▸ Photos returns to Photos', histDay === null && histTab === 'photos' && !!document.querySelector('#s-history .mgrid, #s-history [data-mview="hd1"]'), histTab);
    _media.set('hd4', { id: 'hd4', kind: 'photo', mime: 'image/webp', blob: new Blob(['x']), thumb: new Blob(['y']), day: d1, ctx: 'log', ts: 4, size: 2 });
    refreshMediaSlots();
    ok('History ▸ Photos redraws when the photos change (fresh object URLs after a shrink)', !!document.querySelector('#s-history [data-mview="hd4"]'));
    _media.delete('hd4'); histDayOpen(d1); mediaViewOpen('hd1');
    _media.get('hd1').caption = 'Renamed in the viewer';
    mediaViewClose();
    ok('a caption typed in the viewer shows on the day page', /Renamed in the viewer/.test(document.getElementById('s-history').innerHTML));
    _media.delete('hd2'); refreshMediaSlots();
    ok('a voice note deleted elsewhere leaves the day page at once', !document.querySelector('#s-history [data-vplay="hd2"]') && !!document.querySelector('#s-history [data-mview="hd1"]'));
    _media.set('hd2', { id: 'hd2', kind: 'voice', mime: 'audio/webm', blob: new Blob(['z']), day: d1, ctx: 'log', ts: 2, dur: 5000, size: 1 });
    navigateTo('history');

    // Settings ▸ Storage
    _media.set('hd3', { id: 'hd3', kind: 'photo', mime: 'image/jpeg', blob: new Blob(['x']), day: d1, ctx: 'log', ts: 3, size: 300000 });
    ok('mediaShrinkable: an old photo yes; a new one, a voice note no', mediaShrinkable(_media.get('hd3')) && !mediaShrinkable({ kind: 'photo', enc: MEDIA_ENC }) && !mediaShrinkable(_media.get('hd2')));
    const fx = localStorage.getItem('dp.fintx');
    localStorage.setItem('dp.fintx', JSON.stringify([{ id: 'tx1', d: d1, dir: 'out', a: 45000, ac: 'x', c: 'food', n: 'Lunch' }]));
    localStorage.setItem('zz.someone-else', 'abc');
    const st = storageText();
    ok('storage groups money keys under Money', st.by.money >= ('dp.fintx' + localStorage.getItem('dp.fintx')).length);
    ok('…and an unknown key under Settings & other', st.by.other >= 'zz.someone-elseabc'.length);
    ok('…and the parts add up to the whole', Object.values(st.by).reduce((a, b) => a + b, 0) === st.chars);
    const sr = storageRows().rows;
    ok('storage rows are biggest first', sr.every((r, i) => !i || sr[i - 1].bytes >= r.bytes));
    ok('…photos and voice notes have their own rows', sr.some(r => r.k === 'photos' && r.sub === '2 photos' && r.bytes === 300002) && sr.some(r => r.k === 'voice' && /1 note · 0:05/.test(r.sub)));
    ok('…daily logs count their days', sr.some(r => r.k === 'logs' && /\d+ days?/.test(r.sub)));
    const dayMoney = historyDayHTML(d1);
    ok('the day page shows that day’s spending', /Lunch/.test(dayMoney) && /450/.test(dayMoney) && /spent/.test(dayMoney));
    settingsPage = null; navigateTo('settings');
    ok('Settings ▸ Your data has a Storage row with the total', /Storage/.test(document.getElementById('s-settings').textContent) && /on this phone · photos can be shrunk/.test(document.getElementById('s-settings').textContent));
    tap('#s-settings [data-set-page="storage"]');
    ok('the Storage page shows the total, a bar and every row', !!document.querySelector('#st-card .sg-total b') && document.querySelectorAll('#st-card .sg-bar i').length === document.querySelectorAll('#st-card .sg-row').length);
    ok('…offers to shrink the older photos', /Shrink 2 photos/.test((document.getElementById('st-shrink') || {}).textContent || ''));
    ok('…and how full the text space is', /% of about 5 MB/.test(document.getElementById('st-card').textContent));
    _media.get('hd3').enc = MEDIA_ENC; _media.get('hd1').enc = MEDIA_ENC;
    renderSettings();
    ok('…and stops offering once every photo is current', !document.getElementById('st-shrink'));
    handleBack();
    ok('Back leaves the Storage page for Settings', settingsPage === null);
    ok('a WebP item is a valid backup item', mediaItemValid({ id: 'w1', kind: 'photo', mime: 'image/webp', day: d1, ctx: 'log', data: 'UklGR' }));

    localStorage.removeItem('zz.someone-else');
    if (fx != null) localStorage.setItem('dp.fintx', fx); else localStorage.removeItem('dp.fintx');
    ['hd1', 'hd2', 'hd3'].forEach(id => _media.delete(id)); _mediaUrls.clear();
    _mediaReady = readySnap; window.mediaSupported = supSnap; URL.createObjectURL = urlSnap;
    if (eSnap != null) localStorage.setItem('dp.entries', eSnap); else localStorage.removeItem('dp.entries');
    if (nSnap != null) localStorage.setItem('dp.notes', nSnap); else localStorage.removeItem('dp.notes');
    histDay = null; settingsPage = null;
  })();

  // ---- v253: photos and voice on a note you already have ----
  (function () {
    const tap = (sel) => { const el = document.querySelector(sel); if (!el) { ok('the page has ' + sel, false); return false; } el.click(); return true; };
    const nSnap = localStorage.getItem('dp.notes');
    const readySnap = _mediaReady, supSnap = window.mediaSupported, urlSnap = URL.createObjectURL;
    URL.createObjectURL = () => 'blob:test'; window.mediaSupported = () => true; _mediaReady = true;
    localStorage.setItem('dp.notes', JSON.stringify([{ id: 'nA1', text: 'Old note', color: '', created: '2026-01-02' }, { id: 'nA"2', text: 'Odd id', color: '', created: '2026-01-02' }]));
    navigateTo('notes');
    ok('every note offers a camera button', document.querySelectorAll('#note-list [data-note-attach]').length === 2);
    ok('…and has a media slot of its own, empty until something is added', !!document.querySelector('#note-list .media-slot[data-mctx="note:nA1"]') && document.querySelector('#note-list .media-slot[data-mctx="note:nA1"]').innerHTML === '');
    ok('Photo / Gallery / Voice stay hidden until asked for', !document.querySelector('#note-list [data-madd]'));
    tap('#note-list [data-note-attach="nA1"]');
    const acts = [...document.querySelectorAll('#note-list [data-madd],[data-mrec]')].filter(b => b.closest('#note-list'));
    ok('tapping it shows Photo, Gallery and Voice for THAT note', acts.length === 3 && acts.every(b => b.dataset.mctx === 'note:nA1' && b.dataset.mday === todayStr()));
    ok('…and marks the button as open', document.querySelector('#note-list [data-note-attach="nA1"]').classList.contains('on'));
    tap('#note-list [data-note-attach="nA1"]');
    ok('tapping it again hides them', !document.querySelector('#note-list [data-madd]') && openAttachId === null);
    ok('an id with a quote in it is escaped, not broken out of', !!document.querySelector('#note-list [data-note-attach="nA\\"2"]'));
    _media.set('nm1', { id: 'nm1', kind: 'photo', mime: 'image/webp', blob: new Blob(['x']), thumb: new Blob(['y']), day: todayStr(), ctx: 'note:nA1', ts: 1, size: 2, enc: MEDIA_ENC });
    refreshMediaSlots();
    ok('a photo added to an older note shows in that note at once', !!document.querySelector('#note-list .media-slot[data-mctx="note:nA1"] [data-mview="nm1"]'));
    ok('…and nowhere else', document.querySelectorAll('[data-mview="nm1"]').length === 1);
    ok('…and the note is not treated as unattached', !mediaOrphanCtxs().includes('note:nA1'));
    _media.delete('nm1'); _mediaUrls.clear(); openAttachId = null;
    _mediaReady = readySnap; window.mediaSupported = supSnap; URL.createObjectURL = urlSnap;
    if (nSnap != null) localStorage.setItem('dp.notes', nSnap); else localStorage.removeItem('dp.notes');
  })();

  // ---- v253: two reminders in the same minute both ring ----
  (function () {
    const st = window.setTimeout, si = window.setInterval; let later = [];
    window.setTimeout = (fn) => { later.push(fn); return 0; }; window.setInterval = () => 0;
    const el = document.getElementById('alarm'), lbl = () => document.getElementById('alarm-label').textContent;
    try {
      fireAlarm('Take meds', '08:00', false);
      fireAlarm('Water plants', '08:00', false);
      ok('the first reminder rings', el.classList.contains('on') && lbl() === 'Take meds');
      ok('…and the second waits instead of being dropped', _alarmQueue.length === 1);
      fireAlarm('Water plants', '08:00', false); fireAlarm('Take meds', '08:00', false);
      ok('the same reminder is not queued twice, nor the one already ringing', _alarmQueue.length === 1);
      stopAlarm(); later.splice(0).forEach(f => f());
      ok('dismissing the first rings the second', el.classList.contains('on') && lbl() === 'Water plants' && _alarmQueue.length === 0);
      stopAlarm(); later.splice(0).forEach(f => f());
      ok('dismissing the last leaves it quiet', !el.classList.contains('on'));
    } finally { window.setTimeout = st; window.setInterval = si; stopAlarm(); _alarmQueue = []; }
  })();

  // ---- v253: sync — un-ticks, deleted blocks, unsynced timers, the last save before a kill ----
  (function () {
    const keys = ['dp.entries', 'dp.timelog', 'dp.timelogDel', 'dp.touched', 'dp.settings'];
    const snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const fSnap = window.fetch, sent = [];
    window.fetch = (u, o) => { try { sent.push(JSON.parse(o.body)); } catch (e) {} return Promise.resolve({ ok: true }); };
    const tSnap = window.toast; window.toast = () => {};
    try {
      const T0 = todayStr();
      // mergeHabits, directly
      let m = mergeHabits({ habits: {}, habitsAt: { w: 200 } }, { habits: { w: true }, habitsAt: { w: 100 } });
      ok('a newer un-tick beats an older tick', !('w' in m.habits) && m.habitsAt.w === 200);
      m = mergeHabits({ habits: {}, habitsAt: { w: 100 } }, { habits: { w: true }, habitsAt: { w: 200 } });
      ok('…and a newer tick beats an older un-tick', m.habits.w === true);
      m = mergeHabits({ habits: { w: true }, habitsAt: { w: 100 } }, { habits: {}, updatedAt: new Date(Date.now() + 9e6).toISOString(), timeSummary: 'x' });
      ok('a side that never touched a habit cannot drop its tick (a stale machine write)', m.habits.w === true);
      m = mergeHabits({ habits: { a: true } }, { habits: { b: 0 } });
      ok('entries without stamps (older app) still merge as a union', m.habits.a === true && m.habits.b === 0 && !m.habitsAt);
      // end to end: un-tick in the Log, then a pull of the other phone's older tick
      const st = DB.settings(); st.syncUrl = 'https://example.invalid/exec'; DB.saveSettings(st);
      const h = HABITS[0].key;
      const olderTick = { [T0]: { habits: { [h]: true }, habitsAt: { [h]: Date.now() - 60000 }, updatedAt: new Date(Date.now() - 60000).toISOString() } };
      localStorage.setItem('dp.entries', JSON.stringify(olderTick));
      navigateTo('today');
      const chip = () => document.querySelector(`#s-today [data-habit="${h}"]`);
      if (goalFor(h)) ok('(first habit is a plain one)', true);
      else chip().click();                                  // done → cleared (v255: one tap unticks)
      flushAutosave();
      ok('(un-ticked locally)', !(h in (DB.entry(T0).habits || {})) && DB.entry(T0).habitsAt[h] > olderTick[T0].habitsAt[h]);
      applyRemoteState({ touched: Date.now() + 5000, entries: olderTick });
      ok('an un-ticked habit stays un-ticked when the other phone\'s older tick syncs in', !(h in (DB.entry(T0).habits || {})), DB.entry(T0).habits);
      // time log
      const t = Date.now();
      localStorage.setItem('dp.timelog', JSON.stringify([{ id: 'run1', act: 'work', start: t - 3600000, end: null, upd: t - 3600000 }]));
      localStorage.setItem('dp.timelogDel', '{}'); localStorage.setItem('dp.touched', String(t - 3600000));
      applyRemoteState({ touched: t, timelog: [], timelogDel: {} });
      ok('a running timer the other phone has not seen survives a pull', DB.timelog().some(s => s.id === 'run1'));
      localStorage.setItem('dp.timelog', JSON.stringify([{ id: 'b1', act: 'work', start: t - 7200000, end: t - 3600000, upd: t - 7200000 }]));
      timelogForget('b1'); localStorage.setItem('dp.timelog', '[]');
      applyRemoteState({ touched: t + 9000, timelog: [{ id: 'b1', act: 'work', start: t - 7200000, end: t - 3600000, upd: t - 7200000 }], timelogDel: {} });
      ok('a block deleted here does not come back from the other phone', !DB.timelog().some(s => s.id === 'b1'));
      localStorage.setItem('dp.timelog', JSON.stringify([{ id: 'b5', act: 'work', start: t - 7200000, end: t - 3600000, upd: t - 7200000 }]));
      show('time'); ttDate = todayStr(new Date(t - 7200000)); ttSelSeg = 'b5'; renderTime();
      const del = document.getElementById('seg-del'); if (del) del.click();
      ok('deleting a block on the Time screen records the delete for the other phone', !!del && !DB.timelog().some(s => s.id === 'b5') && !!timelogDels().b5);
      ttSelSeg = null;
      localStorage.setItem('dp.timelog', JSON.stringify([{ id: 'b2', act: 'work', start: t - 7200000, end: t - 3600000, upd: t - 7200000 }]));
      applyRemoteState({ touched: t - 99999999, timelog: [], timelogDel: { b2: t - 1000 } });
      ok('a block deleted on the other phone goes here too, even from an older save', !DB.timelog().some(s => s.id === 'b2'));
      localStorage.setItem('dp.timelog', JSON.stringify([{ id: 'b3', act: 'work', start: t - 7200000, end: t - 3600000, upd: t }]));
      applyRemoteState({ touched: t + 5, timelog: [], timelogDel: { b3: t - 1000 } });
      ok('…unless it was edited after that delete', DB.timelog().some(s => s.id === 'b3'));
      localStorage.setItem('dp.timelog', JSON.stringify([{ id: 'b4', act: 'work', start: t - 7200000, end: t - 3600000, upd: t - 7200000 }]));
      localStorage.setItem('dp.timelogDel', '{}'); localStorage.setItem('dp.touched', String(t - 3600000));   // the other phone saved later
      applyRemoteState({ touched: t + 10, timelog: [] });
      ok('a state from an older app version (no tombstones) still deletes the old way', !DB.timelog().some(s => s.id === 'b4'));
      ok('tombstones go up with every push', (pushState(true), sent.length && 'timelogDel' in sent[sent.length - 1]));
      // the last save before a kill: a pull with nothing new still sends ours
      sent.length = 0;
      localStorage.setItem('dp.timelog', '[]'); localStorage.setItem('dp.touched', String(t + 50000));
      applyRemoteState({ touched: t, timelog: [], timelogDel: {} });
      ok('a pull with nothing new still pushes this phone\'s unsent changes', sent.some(x => x.type === 'state'));
      sent.length = 0;
      pushState();                                       // debounced
      window.dispatchEvent(new Event('pagehide'));
      ok('hiding or closing the app sends a push still waiting out its debounce', sent.some(x => x.type === 'state') && !_pushPending);
    } finally {
      window.fetch = fSnap; window.toast = tSnap; clearTimeout(pushTimer); _pushPending = null;
      keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
      navigateTo('today');
    }
  })();

  // ---- two phones, one Sheet: what the Time tracker and the Gym fill in is not an edit of the day ----
  /* Writing the time summary or a gym tick into the day bumped its updatedAt, and the sync gives
     every shared field of a day to the newer updatedAt. So a phone that had not pulled yet
     (re-summing a running timer on every return to the app, a gym tick) carried its OLD mood and
     journal over what was typed on the other phone — on both phones. Each test runs both phones
     through the real save, push and pull. */
  (function () {
    const PK = ['dp.entries', 'dp.timelog', 'dp.timelogDel', 'dp.touched', 'dp.gym', 'dp.gymAt'];
    const keys = [...PK, 'dp.settings', 'dp.listAt', 'dp.listDel'];
    const snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const fSnap = window.fetch, sent = [];
    window.fetch = (u, o) => { try { sent.push(JSON.parse(o.body)); } catch (e) {} return Promise.resolve({ ok: true }); };
    const tSnap = window.toast; window.toast = () => {};
    const D = '2026-01-05', d0 = dayStartMs(D), H = 3600000, now = Date.now();
    const phones = {}; let on = null;
    const held = () => { const s = {}; PK.forEach(k => { s[k] = localStorage.getItem(k); }); return s; };
    const both = st => { phones.A = Object.assign({}, st); phones.B = Object.assign({}, st); on = null; };
    const use = p => {   // pick up phone p; the one put down keeps what it holds
      if (on) phones[on] = held();
      on = p; PK.forEach(k => { const v = phones[p][k]; if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); });
    };
    const lastState = () => { const s = sent.filter(x => x.type === 'state').pop(); return s && JSON.parse(JSON.stringify(s)); };
    const push = () => { clearTimeout(pushTimer); _pushPending = null; sent.length = 0; pushState(true); return lastState(); };   // what the Sheet then holds
    const tick = () => { const t = Date.now(); while (Date.now() <= t) { /* "later" must be a later millisecond */ } };
    const day = () => DB.entry(D) || {};
    const start = (entry, timelog) => both({ 'dp.entries': JSON.stringify({ [D]: entry }), 'dp.timelog': JSON.stringify(timelog),
      'dp.timelogDel': '{}', 'dp.touched': String(now - 2 * H), 'dp.gym': '{}', 'dp.gymAt': '{}' });
    const typed = { mood: 3, journal: 'morning', habits: {}, updatedAt: new Date(now - 2 * H).toISOString() };
    const blk1 = { id: 'tw1', act: 'work', start: d0 + 9 * H, end: d0 + 10 * H, upd: now - 3 * H };
    const blk2 = { id: 'tw2', act: 'work', start: d0 + 11 * H, end: d0 + 12 * H, upd: now - 60000 };
    try {
      const st = DB.settings(); st.syncUrl = 'https://example.invalid/exec'; DB.saveSettings(st);

      // 1. B, not yet synced, re-sums its time after the mood and journal were typed on A
      start(typed, [blk1]);
      use('A'); const a1 = day(); a1.mood = 8; a1.journal = 'evening, typed on A'; saveDraftNow(D, a1); push();
      tick(); use('B'); syncTimelogNow();
      const sum1 = day().timeSummary;
      ok('(B sums its time into the day, still holding the old mood)', !!sum1 && day().mood === 3, day());
      const sheetB = push();
      use('A'); sent.length = 0; applyRemoteState(sheetB);
      ok('two phones: a time summary written on a phone that had not synced does not undo the mood and journal typed on the other',
        day().mood === 8 && day().journal === 'evening, typed on A', day());
      ok('…and that summary arrives', day().timeSummary === sum1, day());
      use('B'); applyRemoteState(lastState());
      ok('…and the phone that summed gets the typing, keeping its summary', day().mood === 8 && day().journal === 'evening, typed on A' && day().timeSummary === sum1, day());
      const b1 = day(); use('A');
      ok('…so both phones end with the same day', canonJSON(day()) === canonJSON(b1), [day(), b1]);

      // 2. The other way round: typing on A, which holds an older summary, after B summed a newer one
      start(typed, [blk1]);
      use('A'); syncTimelogNow(); const sumOld = day().timeSummary; both(held());   // both phones synced, one block summed
      tick(); use('B'); localStorage.setItem('dp.timelog', JSON.stringify([blk1, blk2])); syncTimelogNow();
      const sumNew = day().timeSummary;
      ok('(B tracked another hour: a new summary)', !!sumOld && !!sumNew && sumNew !== sumOld, [sumOld, sumNew]);
      const sheetB2 = push();
      tick(); use('A'); const a2 = day(); a2.mood = 9; saveDraftNow(D, a2);
      sent.length = 0; applyRemoteState(sheetB2);
      ok('two phones: typing on a phone that holds an older time summary does not carry it over the newer one', day().timeSummary === sumNew && day().mood === 9, day());
      use('B'); applyRemoteState(lastState());
      ok('…on the other phone either', day().timeSummary === sumNew && day().mood === 9, day());

      // 3. A gym tick on B, not yet synced, after the journal was typed on A
      start(typed, []);
      use('A'); const a3 = day(); a3.journal = 'gym after work'; saveDraftNow(D, a3); push();
      tick(); use('B'); persistGym(true, D, { done: { 'd1/e1': true }, log: {} });
      ok('(B ticks an exercise into the day, still holding the old journal)', day().workoutsDone === 1 && day().journal === 'morning', day());
      const sheetB3 = push();
      use('A'); sent.length = 0; applyRemoteState(sheetB3);
      ok('two phones: a gym tick on a phone that had not synced does not undo the journal typed on the other', day().journal === 'gym after work' && day().workoutsDone === 1, day());
      use('B'); applyRemoteState(lastState());
      ok('…and the phone that ticked gets the journal', day().journal === 'gym after work' && day().workoutsDone === 1, day());
      const same = JSON.parse(JSON.stringify(day()));
      same.autoAt = Object.keys(same.autoAt || {}).reverse().reduce((o, k) => { o[k] = same.autoAt[k]; return o; }, {});
      localStorage.setItem('dp.touched', String(now + 10)); sent.length = 0;
      applyRemoteState({ touched: now + 10, entries: { [D]: same } });
      ok('the same day with its stamps in another order is not a difference (no push back and forth)',
        Object.keys(same.autoAt).length === 2 && !sent.some(x => x.type === 'state'), sent.length);

      // 4. A Log draft opened before the timer re-summed the day: its autosave keeps the new summary AND its stamp
      start(typed, [blk1]);
      use('B'); syncTimelogNow();
      const opened = JSON.parse(JSON.stringify(day()));   // what loadDraft holds
      tick(); localStorage.setItem('dp.timelog', JSON.stringify([blk1, blk2])); syncTimelogNow();
      const t4 = (day().autoAt || {}).timeSummary, sum4 = day().timeSummary;
      tick(); opened.mood = 6; saveDraftNow(D, opened);
      ok('a Log autosave from a draft opened earlier keeps the newer time summary and its stamp',
        !!t4 && day().timeSummary === sum4 && day().mood === 6 && (day().autoAt || {}).timeSummary === t4, [t4, day()]);
      applyRemoteState({ touched: Date.now() + 5000, entries: { [D]: Object.assign({}, day(), { timeSummary: 'older, from A', autoAt: { timeSummary: t4 - 1 } }) } });
      ok('…so the other phone\'s older summary does not win', day().timeSummary === sum4, day());

      // 5. Both phones track the same day before either has pulled: the summary must cover both phones' blocks
      const blkA = { id: 'tA', act: 'work', start: d0 + 9 * H, end: d0 + 11 * H, upd: now - 50000 };
      const blkB = { id: 'tB', act: 'gymt', start: d0 + 18 * H, end: d0 + 19 * H, upd: now - 40000 };
      start(typed, []);
      use('A'); localStorage.setItem('dp.timelog', JSON.stringify([blkA])); syncTimelogNow();
      const sheetA5 = push();
      tick(); use('B'); localStorage.setItem('dp.timelog', JSON.stringify([blkB])); syncTimelogNow();
      ok('(each phone sums only its own block; B\'s summary is the newer one)',
        /Gym/.test(day().timeSummary || '') && !/Work/.test(day().timeSummary || ''), day());
      sent.length = 0; applyRemoteState(sheetA5);
      ok('two phones tracking the same day: after the pull the summary covers both phones\' blocks',
        /Work 2h/.test(day().timeSummary || '') && /Gym 1h/.test(day().timeSummary || '') && DB.timelog().length === 2, day());
      ok('…and the mood typed earlier is untouched', day().mood === 3 && day().journal === 'morning', day());
      const sum5 = day().timeSummary, sheetB5 = lastState();
      ok('…and the corrected summary is pushed', !!sheetB5 && (sheetB5.entries[D] || {}).timeSummary === sum5, sheetB5 && sheetB5.entries[D]);
      use('A'); sent.length = 0; applyRemoteState(sheetB5);
      ok('…so the other phone ends with the same summary', day().timeSummary === sum5, day());
      const settledA = lastState(); use('B'); sent.length = 0;
      if (settledA) applyRemoteState(settledA);
      ok('…and it settles: no further push back and forth', !sent.some(x => x.type === 'state') && day().timeSummary === sum5, [sent.length, day()]);

      // 6. Deleting the day's last block drops its summary, here and on the other phone
      start(typed, [blk1]);
      use('A'); syncTimelogNow();
      ok('(the day has a summary)', !!day().timeSummary, day());
      both(held());
      tick(); use('A');
      timelogForget('tw1'); DB.saveTimelog(DB.timelog().filter(s => s.id !== 'tw1'));
      clearTimeout(timelogSyncTimer); syncTimelogNow();
      ok('deleting the last block of a day removes its time summary', !('timeSummary' in day()) && +(day().autoAt || {}).timeSummary > 0, day());
      const delRow = sent.filter(x => x.type === 'entry' && x.date === D).pop();
      ok('…and the Sheet row is rewritten without it', !!delRow && delRow.timeSummary === undefined, delRow);
      const sheetA6 = push();
      use('B'); sent.length = 0; applyRemoteState(sheetA6);
      ok('…and the other phone drops it too', !('timeSummary' in day()) && DB.timelog().length === 0 && day().mood === 3, day());
      start(typed, [blk1, blk2]);
      use('A'); syncTimelogNow(); const sumTwo = day().timeSummary;
      tick(); DB.saveTimelog(DB.timelog().filter(s => s.id !== 'tw2')); clearTimeout(timelogSyncTimer); syncTimelogNow();
      ok('deleting one of two blocks re-sums the day from the one left', !!sumTwo && /Work 1h/.test(day().timeSummary || '') && day().timeSummary !== sumTwo, [sumTwo, day().timeSummary]);

      // review #2: a Log draft opened BEFORE the last block was deleted still holds the old summary;
      // its autosave must not bring the summary back (with the deletion's newer stamp on it)
      start(typed, [blk1]);
      use('A'); syncTimelogNow();
      const opened7 = JSON.parse(JSON.stringify(day()));   // what loadDraft holds
      ok('(the opened draft holds a summary)', !!opened7.timeSummary, opened7);
      tick(); timelogForget('tw1'); DB.saveTimelog([]); clearTimeout(timelogSyncTimer); syncTimelogNow();
      ok('(the deletion dropped it)', !('timeSummary' in day()), day());
      tick(); opened7.mood = 7; saveDraftNow(D, opened7);
      ok('review #2: a stale Log draft does not bring back a deleted time summary',
        !('timeSummary' in day()) && day().mood === 7 && +(day().autoAt || {}).timeSummary > 0, day());
      const gymOpen = JSON.parse(JSON.stringify(Object.assign(day(), { workoutsDone: 2, workoutDetail: 'stale' })));
      delete gymOpen.autoAt;   // a draft from before any stamp existed
      tick(); gymOpen.mood = 5; saveDraftNow(D, gymOpen);
      ok('review #2: …nor workout fields the stored day does not have', !('workoutsDone' in day()) && !('workoutDetail' in day()) && day().mood === 5, day());

      // 7. A stale Log draft saved in the background after a pull must not delete what the pull brought
      start(typed, []);
      use('A'); logDate = D; loadDraft();                      // A holds a draft of D without the evening journal
      use('B'); const b7 = day(); b7.journal = 'evening, typed on B'; saveDraftNow(D, b7); const sheetB7 = push();
      tick(); use('A'); logDate = D; loadDraft(); sent.length = 0;
      const onScr = [...document.querySelectorAll('.screen.on')]; onScr.forEach(el => el.classList.remove('on'));   // the Log is not on screen
      try { applyRemoteState(sheetB7); } finally { onScr.forEach(el => el.classList.add('on')); }
      ok('(the pull brought B\'s journal to A)', day().journal === 'evening, typed on B', day());
      saveDraftNow(D, draft);                                   // what syncHealth does with the global draft, Log not on screen
      ok('a background save of the Log draft after a pull keeps what the pull brought', day().journal === 'evening, typed on B', day());
      const sheetA7 = push(); use('B'); applyRemoteState(sheetA7);
      ok('…and nothing is deleted on the other phone', day().journal === 'evening, typed on B', day());

      // 8. review 2026-11-22: a Log draft staler than storage cannot delete or revert what it never saw.
      //    (With per-field stamps such a save removed the fields it lacked on every phone.)
      const draftSnap8 = draft, logSnap8 = logDate;
      try {
        // 8a. a cold start on another tab never loads the draft; a background save of it (the old syncHealth)
        start(typed, []);
        use('A'); const a8 = day(); a8.habits = { gym: true }; saveDraftNow(D, a8);
        tick(); logDate = D; draft = {}; _draftBase.set(draft, {});    // the app's never-loaded draft
        draft.sleepHours = 7.2; saveDraftNow(D, draft);
        ok('review 2026-11-22: a never-loaded draft saved in the background keeps the stored mood, journal and habits',
          day().mood === 3 && day().journal === 'morning' && day().habits.gym === true && day().sleepHours === 7.2, day());
        const sheetA8 = push(); use('B'); applyRemoteState(sheetA8);
        ok('…and the other phone keeps them too', day().mood === 3 && day().journal === 'morning' && day().sleepHours === 7.2, day());

        // 8b. two tabs of one browser: tab 2 wrote the journal after tab 1 loaded its draft
        start(typed, []);
        use('A'); logDate = D; loadDraft();                           // tab 1 opens the Log
        tick(); const t2 = day(); t2.journal = 'long entry typed in tab 2'; DB.putEntry(D, Object.assign(t2, { updatedAt: new Date().toISOString() }));
        tick(); draft.mood = 8; saveDraftNow(D, draft);               // one mood tap in tab 1
        ok('review 2026-11-22: a mood tap in a tab opened earlier keeps the journal another tab wrote since',
          day().journal === 'long entry typed in tab 2' && day().mood === 8, day());
        tick(); draft.journal = 'tab 1 rewrote it'; saveDraftNow(D, draft);
        ok('…but a field the draft itself changed is saved as typed', day().journal === 'tab 1 rewrote it' && day().mood === 8, day());

        // 8c. midnight with the Log off screen: yesterday's draft is saved into today
        const Dy = addDays(D, -1);
        start(typed, []);
        use('A'); DB.putEntry(Dy, { mood: 2, journal: 'rough day', habits: { gym: true }, updatedAt: new Date(now - 20 * H).toISOString() });
        localStorage.setItem('dp.entries', JSON.stringify({ [D]: { journal: 'grateful for coffee', habits: {}, updatedAt: new Date().toISOString() }, [Dy]: DB.entry(Dy) }));
        logDate = Dy; loadDraft(); logDate = D;                       // logRollover moves the date, keeps the object
        tick(); draft.sleepHours = 7; saveDraftNow(D, draft);
        ok('review 2026-11-22: yesterday\'s draft saved into today keeps today\'s journal and brings none of yesterday',
          day().journal === 'grateful for coffee' && day().mood === undefined && !(day().habits || {}).gym && day().sleepHours === 7, day());

        // 8d. a phone whose clock runs behind still makes the person's latest edit win
        const ahead = Date.now() + 3600000;
        const st = entryFieldStamp({ mood: 8, fieldAt: { mood: ahead } }, { mood: 3 });
        ok('review 2026-11-22: an edit on a phone whose clock is behind is stamped after the stamp it replaces',
          st.fieldAt.mood > ahead, st.fieldAt);
        const au = entryAutoSet({ workoutsDone: 1, autoAt: { workoutsDone: ahead } }, { workoutsDone: 2 });
        ok('…and so is a gym count or time summary', au.autoAt.workoutsDone > ahead, au.autoAt);
      } finally { draft = draftSnap8; logDate = logSnap8; }

      // timelogChangedDays, directly
      const D2 = addDays(D, 1), sOv = { id: 'ov', act: 'sleep', start: d0 + 23 * H, end: d0 + 31 * H };
      ok('a block across midnight marks both days', [...timelogChangedDays([], [sOv])].join() === [D, D2].join());
      ok('an unchanged log marks nothing', timelogChangedDays([blk1, sOv], [blk1, sOv]).size === 0);
      ok('a block moved to another day marks the old day and the new', (() => { const m = timelogChangedDays([blk1], [Object.assign({}, blk1, { start: d0 + 33 * H, end: d0 + 34 * H })]); return m.has(D) && m.has(D2); })());
      ok('junk in either list is ignored', timelogChangedDays('x', [null, {}, { id: 'n' }]).size === 0);

      // mergeAuto, directly
      const iso = t => new Date(t).toISOString(), N = Date.now();
      let m = mergeAuto({ timeSummary: 'newer', autoAt: { timeSummary: N - 1000 }, updatedAt: iso(N - 9000) },
        { timeSummary: 'older', autoAt: { timeSummary: N - 5000 }, updatedAt: iso(N) }, {});
      ok('the newer summary wins, whichever phone edited the day last', m.timeSummary === 'newer' && m.autoAt.timeSummary === N - 1000, m);
      m = mergeAuto({ workoutsDone: 2, autoAt: { workoutsDone: N - 5000 } }, { workoutsDone: 3, updatedAt: iso(N - 1000) }, {});
      ok('a day from an older app version (no stamps): its updatedAt stands in', m.workoutsDone === 3 && m.autoAt.workoutsDone === N - 1000, m);
      m = mergeAuto({ timeSummary: 'x', autoAt: { timeSummary: N - 5000 } }, { mood: 4, updatedAt: iso(N) }, { timeSummary: 'x', mood: 4 });
      ok('a side that never had the field cannot drop it', m.timeSummary === 'x', m);
      m = mergeAuto({ timeSummary: 's', updatedAt: iso(N) }, { timeSummary: 's', updatedAt: iso(N - 5) }, { timeSummary: 's' });
      ok('days without stamps on either side gain none', !('autoAt' in m), m);
      let threw = null; try { mergeAuto('junk', { autoAt: 'no', timeSummary: 'y' }, {}); mergeAuto({ autoAt: [1] }, null, {}); } catch (e) { threw = e; }
      ok('a day in the wrong shape merges as having no stamps, rather than throwing', !threw, threw && threw.message);
      ok('the stamps are not content: a day holding only them is not a logged day', !entryHasContent({ workoutsDone: 0, workoutDetail: '', autoAt: { workoutsDone: N } }));
    } finally {
      window.fetch = fSnap; window.toast = tSnap; clearTimeout(pushTimer); _pushPending = null; clearTimeout(timelogSyncTimer);
      keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
      navigateTo('today');
    }
  })();

  // ---- Morning intention, closed in the evening ----
  (function () {
    const PK = ['dp.entries', 'dp.touched', 'dp.intentcfg', 'dp.cfgAt', 'dp.habitcfg'];   // what differs between the two phones
    const keys = [...PK, 'dp.settings', 'dp.firstSeen', 'dp.insightSeen', 'dp.checkin', 'dp.onboarded', 'dp.freshSeen', 'dp.notifAsk', 'dp.backSeen', 'dp.listAt', 'dp.listDel', 'dp.milestones', 'dp.celeb', 'dp.timelog'];
    const snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const realToday = todayStr, realHour = intentHour, snapLog = logDate, fSnap = window.fetch, tSnap = window.toast, sent = [];
    const T = '2026-08-27';   // a Thursday in August: no landmark, no month film, no year card
    window.todayStr = x => (x ? realToday(x) : T);
    window.fetch = (u, o) => { try { sent.push(JSON.parse(o.body)); } catch (e) {} return Promise.resolve({ ok: true }); };
    window.toast = () => {};
    const host = document.createElement('div'); document.body.appendChild(host);
    const clone = v => JSON.parse(JSON.stringify(v));
    const msOn = () => { const m = document.getElementById('milestone'); return !!(m && m.classList.contains('on')); };
    const logged = (n, from) => { const e = {}; for (let i = 0; i < n; i++) e[addDays(T, -(from || 1) - i)] = { mood: 6, journal: 'day ' + i, habits: {} }; return e; };
    try {
      localStorage.removeItem('dp.intentcfg'); localStorage.removeItem('dp.cfgAt');
      { const st = DB.settings(); delete st.syncUrl; DB.saveSettings(st); }

      // -- the three fields --
      ok('intent: off until switched on, and nothing stored', !intentOn() && localStorage.getItem('dp.intentcfg') === null);
      ok('intent: no line, no intention', intentOf({ mood: 7 }) === null && intentOf(null) === null && intentOf({ intent: '   ' }) === null);
      const e1 = intentSet({ habits: {} }, '  call   mum \n today ');
      ok('intent: the line is one line, trimmed', e1.intent === 'call mum today', e1);
      ok('intent: and short', intentSet({}, 'x'.repeat(500)).intent.length === INTENT_MAX);
      intentClose(e1, 'partly'); intentNoteSet(e1, ' half an hour ');
      ok('intent: an answer and a note', canonJSON(intentOf(e1)) === canonJSON({ text: 'call mum today', done: 'partly', note: 'half an hour' }), intentOf(e1));
      const odd = intentOf({ intent: 'a', intentDone: 'maybe', intentNote: 'n' });
      ok('intent: an answer that is not yes / partly / no is no answer', odd.done === null && odd.note === '', odd);
      intentClose(e1, '');
      ok('intent: taking the answer back takes its note, not the line', !('intentDone' in e1) && !('intentNote' in e1) && e1.intent === 'call mum today', e1);
      intentClose(e1, 'no'); intentNoteSet(e1, 'x'); intentSet(e1, '');
      ok('intent: an emptied line takes the answer and note with it', INTENT_FIELDS.every(k => !(k in e1)), e1);
      ok('intent: an answer left without its line is not shown', intentOf({ intentDone: 'yes', intentNote: 'x' }) === null);
      ok('intent: …and does not attach itself to the next line typed (a new line starts unanswered)', canonJSON(intentSet({ intentDone: 'yes', intentNote: 'x', mood: 5 }, 'a new one')) === canonJSON({ intent: 'a new one', mood: 5 }));
      ok('intent: rewording a line keeps its answer', canonJSON(intentSet({ intent: 'old', intentDone: 'no', intentNote: 'n' }, 'new')) === canonJSON({ intent: 'new', intentDone: 'no', intentNote: 'n' }));
      ok('intent: three choices, and "Not today" is one of them', INTENT_OUT.map(o => o[1]).join() === 'Yes,Partly,Not today');

      // -- when the Log shows what --
      const P = (en, h) => intentPhase(en, h, true);
      ok('phase: switched off, nothing', intentPhase({ intent: 'a' }, 9, false) === '' && intentPhase({}, 9, false) === '');
      ok('phase: nothing set, before 17:00 → the field', P({}, 0) === 'ask' && P({}, 7) === 'ask' && P({}, 16) === 'ask');
      ok('phase: nothing set, from 17:00 → nothing at all (no "you missed it")', P({}, 17) === '' && P({}, 23) === '' && P({ mood: 7 }, 21) === '');
      ok('phase: a mood logged early does not take the field away', P({ mood: 6 }, 10) === 'ask');
      ok('phase: set, before the evening → the line, quietly', P({ intent: 'a' }, 9) === 'set' && P({ intent: 'a' }, 16) === 'set');
      ok('phase: from 17:00 → "Did it happen?"', P({ intent: 'a' }, 17) === 'close' && P({ intent: 'a' }, 23) === 'close');
      ok('phase: …or as soon as a mood is logged', P({ intent: 'a', mood: 6 }, 11) === 'close' && P({ intent: 'a', mood: '' }, 11) === 'set');
      ok('phase: answered stays on the Log, so it can be changed', P({ intent: 'a', intentDone: 'no' }, 9) === 'close');
      ok('phase: a past day shows its question and never asks for a new line', P({ intent: 'a' }, 24) === 'close' && P({}, 24) === '');

      // -- no ghost day --
      const only = { habits: {}, intent: 'walk', intentDone: 'yes', intentNote: 'along the lake', updatedAt: new Date().toISOString(), fieldAt: { intent: 1, intentDone: 2, intentNote: 3 } };
      ok('ghost: an intention alone, answered and noted, is not a logged day', !entryHasContent(only) && !loggedByHand(only));
      ok('ghost: all three fields are entry meta', INTENT_FIELDS.every(k => ENTRY_META.includes(k)) && INTENT_FIELDS.join() === 'intent,intentDone,intentNote');
      ok('ghost: with a mood the day is logged (by the mood)', entryHasContent(Object.assign({}, only, { mood: 6 })));
      DB.saveEntries(logged(6));   // six days, up to yesterday
      const facts = () => ({ streak: loggedStreak(), days: contentDates().length, hand: handLoggedDays(), week: weekStreak(), gap: backGap() });
      const before = facts();
      ok('(six logged days up to yesterday: a streak of 6)', before.streak === 6 && before.days === 6 && before.hand === 6, before);
      // through the real save paths: the Log's draft and its autosave, then the day page's write
      window.intentHour = () => 9; intentCfgSave({ on: true });
      logDate = T; loadDraft(); renderToday();
      const slot = () => document.querySelector('#s-today #intent-slot');
      slot().querySelector('#intent-in').value = 'go for a walk'; intentCommit();
      ok('ghost: the Log saves the line on today, and its draft follows', (DB.entry(T) || {}).intent === 'go for a walk' && draft.intent === 'go for a walk', DB.entry(T));
      ok('…under a stamp of its own', +objOf((DB.entry(T) || {}).fieldAt).intent > 0, (DB.entry(T) || {}).fieldAt);
      ok('…and the streak, days logged and week are what they were', canonJSON(facts()) === canonJSON(before), [before, facts()]);
      intentWrite(T, en => intentClose(en, 'yes')); intentWrite(T, en => intentNoteSet(en, 'before lunch'));
      ok('ghost: answered from the day page', canonJSON(intentOf(DB.entry(T))) === canonJSON({ text: 'go for a walk', done: 'yes', note: 'before lunch' }), DB.entry(T));
      ok('…the open Log draft follows', draft.intentDone === 'yes' && draft.intentNote === 'before lunch');
      ok('ghost: still not a logged day: streak, days logged, week', canonJSON(facts()) === canonJSON(before), [before, facts()]);
      ok('ghost: the evening "Log my day" reminder still sees today as not logged', nudgeInput().loggedToday === false);
      ok('ghost: an unchanged write stores nothing new', intentWrite(T, en => intentClose(en, 'yes')) === false);
      // a streak that reached a milestone elsewhere (another phone, a restore) is not celebrated by an intention
      DB.saveEntries(logged(3)); localStorage.removeItem('dp.milestones'); localStorage.removeItem('dp.celeb'); loadDraft(); renderToday();
      slot().querySelector('#intent-in').value = 'one thing'; intentCommit();
      ok('ghost: saving an intention does not set off a streak celebration', loggedStreak() === 3 && (DB.entry(T) || {}).intent === 'one thing' && !msOn() && localStorage.getItem('dp.milestones') === null, localStorage.getItem('dp.milestones'));
      draft.mood = 6; autosaveDraft(); flushAutosave();
      ok('…a real log still moves the streak, and keeps the line', loggedStreak() === 4 && DB.entry(T).intent === 'one thing' && DB.entry(T).mood === 6, DB.entry(T));
      // the trap: the Log's draft is pre-filled with tracked sleep, and a save of the draft stores it
      { const d0 = dayStartMs(T); localStorage.setItem('dp.timelog', JSON.stringify([{ id: 'slpI', act: 'sleep', start: d0 - 2 * 3600000, end: d0 + 6 * 3600000, upd: 1 }])); }
      DB.saveEntries(logged(6)); loadDraft(); renderToday();
      ok('(the Time tracker holds last night, so the Log draft is pre-filled with its sleep)', +draft.sleepHours > 0, draft.sleepHours);
      slot().querySelector('#intent-in').value = 'an early night'; intentCommit();
      ok('ghost: an intention typed on the Log does not save the tracked sleep with it', DB.entry(T).intent === 'an early night' && !('sleepHours' in DB.entry(T)) && !entryHasContent(DB.entry(T)) && loggedStreak() === 6, DB.entry(T));
      slot().querySelector('[data-intent-edit]').click(); slot().querySelector('#intent-in').value = 'an early night, really'; intentCommit();
      window.intentHour = () => 19; renderToday(); slot().querySelector('[data-intent-done="yes"]').click(); window.intentHour = () => 9;
      ok('…nor does answering it in the evening', DB.entry(T).intentDone === 'yes' && DB.entry(T).intent === 'an early night, really' && !('sleepHours' in DB.entry(T)) && !entryHasContent(DB.entry(T)) && loggedStreak() === 6, DB.entry(T));
      const stampWas = objOf(DB.entry(T).fieldAt).intent;
      loadDraft(); draft.journal = 'slept well'; autosaveDraft(); flushAutosave();
      ok('…and a real Log save later keeps the intention, under the stamp it had', DB.entry(T).intent === 'an early night, really' && DB.entry(T).journal === 'slept well' && objOf(DB.entry(T).fieldAt).intent === stampWas && +DB.entry(T).sleepHours > 0 && entryHasContent(DB.entry(T)), DB.entry(T));
      localStorage.setItem('dp.timelog', '[]');
      // it does not bridge a gap, and it is not "the last day you logged"
      DB.saveEntries({ [addDays(T, -3)]: { mood: 6, habits: {} }, [addDays(T, -2)]: { mood: 6, habits: {} }, [addDays(T, -1)]: clone(only), [T]: { mood: 7, habits: {} } });
      ok('ghost: an intention-only day does not bridge a gap in the streak', loggedStreak() === 1, loggedStreak());
      DB.saveEntries({ [addDays(T, -5)]: { mood: 6, journal: 'last time', habits: {} }, [addDays(T, -1)]: clone(only), [T]: { habits: {}, intent: 'today' } });
      ok('ghost: nor does it count as coming back (the welcome-back gap is unchanged)', backGap() === 4, backGap());

      // -- the offer: from 7 logged days, once --
      ok('offer: not before 7 logged days', !intentOfferDue({}, 6) && intentOfferDue({}, 7) && intentOfferDue(null, 30) && INTENT_OFFER_DAYS === 7);
      ok('offer: never once answered, never while on', !intentOfferDue({ asked: T }, 99) && !intentOfferDue({ on: true }, 99) && !intentOfferDue({ on: false, asked: '2026-01-01' }, 99));
      localStorage.setItem('dp.onboarded', '1'); localStorage.setItem('dp.notifAsk', '1');
      localStorage.setItem('dp.insightSeen', '2026-08-01'); localStorage.setItem('dp.checkin', 'no:2026-08-02'); localStorage.setItem('dp.firstSeen', '2026-08-01');
      localStorage.removeItem('dp.intentcfg'); logDate = T;
      DB.saveEntries(logged(6));
      ok('offer: six logged days → the Log has no card', nudgeCardKind() === '', nudgeCardKind());
      DB.saveEntries(Object.assign(logged(6), { [addDays(T, -7)]: clone(only), [addDays(T, -8)]: { mood: 8, journal: 'demo', sample: true, habits: {} } }));
      ok('offer: an intention-only day and a sample day do not make it seven', nudgeCardKind() === '', nudgeCardKind());
      DB.saveEntries(logged(7));
      ok('offer: seven → the card, with Try it and a dismiss', nudgeCardKind() === 'intent' && /data-intent-offer="yes"/.test(nudgeCardHTML()) && /data-intent-offer="no"/.test(nudgeCardHTML()) && /fresh-card/.test(nudgeCardHTML()), nudgeCardKind());
      ok('offer: it promises no reminders', /No reminders/.test(nudgeCardHTML()) && /Not today/.test(nudgeCardHTML()));
      logDate = addDays(T, -1);
      ok('offer: only on today\'s Log', nudgeCardKind() === '');
      logDate = T;
      localStorage.removeItem('dp.checkin');
      ok('offer: the day-5 question comes first', nudgeCardKind() === 'ask');
      localStorage.setItem('dp.checkin', 'no:' + T);
      ok('offer: and not on the day that question was settled (one card a day)', nudgeCardKind() === '');
      localStorage.setItem('dp.checkin', 'no:2026-08-02');
      host.innerHTML = nudgeCardHTML(); host.querySelector('[data-intent-offer="no"]').click();
      ok('offer: ✕ settles it: answered, still off, card gone', intentCfg().asked === T && !intentOn() && !host.querySelector('.intent-offer'), intentCfg());
      ok('offer: dismissed → it never comes back by itself', nudgeCardKind() === '' && nudgeCardHTML() === '');
      DB.saveEntries(logged(40));
      window.todayStr = x => (x ? realToday(x) : '2026-10-08'); logDate = '2026-10-08';   // six weeks on, many more days
      DB.saveEntries((() => { const e = {}; for (let i = 1; i <= 40; i++) e[addDays('2026-10-08', -i)] = { mood: 6, habits: {} }; return e; })());
      ok('…not weeks later, not with more days logged', nudgeCardKind() === '', nudgeCardKind());
      window.todayStr = x => (x ? realToday(x) : T); logDate = T; DB.saveEntries(logged(7));
      localStorage.removeItem('dp.intentcfg');
      host.innerHTML = nudgeCardHTML(); host.querySelector('[data-intent-offer="yes"]').click();
      ok('offer: Try it switches it on, and settles the offer', intentOn() && intentCfg().asked === T && nudgeCardKind() === '' && !host.querySelector('.intent-offer'), intentCfg());
      host.innerHTML = intentSettingRowHTML();
      ok('settings: the switch shows on', host.querySelector('[data-intent-toggle]').classList.contains('on') && host.querySelector('[data-intent-toggle]').getAttribute('aria-checked') === 'true');
      host.querySelector('[data-intent-toggle]').click();
      ok('settings: off from Settings, and the offer stays settled', !intentOn() && intentCfg().asked === T && nudgeCardKind() === '' && !host.querySelector('[data-intent-toggle]').classList.contains('on'));
      localStorage.removeItem('dp.intentcfg'); host.innerHTML = intentSettingRowHTML(); host.querySelector('[data-intent-toggle]').click();
      ok('settings: on from Settings without ever seeing the offer → no offer later either', intentOn() && !!intentCfg().asked);
      settingsPage = 'widgets'; renderSettings();
      ok('settings: the switch is on Settings ▸ Log screen', !!document.querySelector('#s-settings [data-intent-toggle]'));
      settingsPage = null;
      ok('the switch is a settings-like store: synced by its own stamp, in backups', CFG_SYNC.some(x => x[0] === 'intentcfg' && x[1] === 'dp.intentcfg') && BACKUP_KEYS.includes('intentcfg') && !BACKUP_EXCLUDED.includes('intentcfg'));

      // -- the Log, through a day --
      intentCfgSave({ on: true }); DB.saveEntries(logged(3)); logDate = T; loadDraft();
      window.intentHour = () => 9;
      renderToday();
      ok('Log: in the morning, the field', !!slot() && slot().dataset.k === 'ask' && !!slot().querySelector('#intent-in') && /Today I want to…/.test(slot().textContent), slot() && slot().dataset.k);
      slot().querySelector('#intent-in').value = 'water the pl';
      ok('Log: nothing is stored while the line is being typed', !DB.entry(T));
      renderToday();
      ok('Log: drawn again under the field (a sync landing), what was typed is kept as the line', (DB.entry(T) || {}).intent === 'water the pl' && slot().dataset.k === 'set', DB.entry(T));
      slot().querySelector('[data-intent-edit]').click(); slot().querySelector('#intent-in').value = 'water the plants';
      slot().querySelector('#intent-in').dispatchEvent(new Event('focusout', { bubbles: true }));
      ok('Log: leaving the field sets the line, and the field is gone', slot().dataset.k === 'set' && /water the plants/.test(slot().querySelector('.intent-text').textContent) && !slot().querySelector('#intent-in') && !slot().querySelector('[data-intent-done]'), slot().dataset.k);
      ok('…saved on today, the Log draft in step', (DB.entry(T) || {}).intent === 'water the plants' && draft.intent === 'water the plants');
      ok('…and still not a logged day', !entryHasContent(DB.entry(T)));
      slot().querySelector('[data-intent-edit]').click();
      ok('Log: the pencil turns the line back into a field', slot().dataset.k === 'set:edit' && slot().querySelector('#intent-in').value === 'water the plants');
      slot().querySelector('#intent-in').value = 'water the <plants>'; intentCommit();
      // an emptied field: only leaving it on purpose removes the intention
      slot().querySelector('[data-intent-edit]').click(); slot().querySelector('#intent-in').value = '';
      intentFlush();
      ok('Log: the app hidden while the field is empty mid-edit removes nothing, and the field stays', DB.entry(T).intent === 'water the <plants>' && !!slot().querySelector('#intent-in'), DB.entry(T));
      slot().querySelector('#intent-in').value = 'water the <plants> '; intentFlush();
      ok('…and with text in it, the text is saved and the field stays for when they come back', DB.entry(T).intent === 'water the <plants>' && !!slot().querySelector('#intent-in'));
      slot().querySelector('#intent-in').value = ''; renderToday();
      ok('Log: drawn again under an emptied field (a sync landing) removes nothing either', DB.entry(T).intent === 'water the <plants>' && slot().dataset.k === 'set', DB.entry(T));
      ok('…and what is typed is shown as text, never as markup', slot().dataset.k === 'set' && slot().querySelector('.intent-text').textContent === 'water the <plants>' && !slot().querySelector('plants'));
      draft.mood = 7; autosaveDraft();
      ok('Log: a mood logged brings "Did it happen?" with the three choices', slot().dataset.k === 'close' && /Did it happen\?/.test(slot().textContent) && slot().querySelectorAll('[data-intent-done]').length === 3 && !slot().querySelector('[data-intent-note]'), slot().dataset.k);
      slot().querySelector('[data-intent-done="no"]').click();
      ok('Log: "Not today" is an answer like the others, with room for a line', draft.intentDone === 'no' && slot().dataset.k === 'close:no' && slot().querySelector('[data-intent-done="no"]').classList.contains('on') && !!slot().querySelector('[data-intent-note]'), slot().dataset.k);
      ok('…and nothing on the card scolds', !/miss|fail|streak|should/i.test(slot().textContent), slot().textContent);
      slot().querySelector('[data-intent-note]').value = 'rain all day';   // still typing: no blur, as on a phone with the keyboard up
      slot().querySelector('[data-intent-done="partly"]').click();
      ok('Log: changed later the same day; a note still being typed is kept', canonJSON(intentOf(DB.entry(T))) === canonJSON({ text: 'water the <plants>', done: 'partly', note: 'rain all day' }) && slot().querySelector('[data-intent-note]').value === 'rain all day', DB.entry(T));
      { const n2 = slot().querySelector('[data-intent-note]'); n2.value = 'rain, all day'; n2.dispatchEvent(new Event('change', { bubbles: true })); }
      ok('Log: the note is saved when its field is left', DB.entry(T).intentNote === 'rain, all day' && draft.intentNote === 'rain, all day');
      ok('Log: the day counts as logged by its mood, not by any of this', DB.entry(T).mood === 7 && entryHasContent(DB.entry(T)));
      slot().querySelector('[data-intent-done="partly"]').click();
      ok('Log: the same answer again takes it back', !('intentDone' in DB.entry(T)) && !('intentNote' in DB.entry(T)) && DB.entry(T).intent === 'water the <plants>' && slot().dataset.k === 'close', DB.entry(T));
      slot().querySelector('[data-intent-edit]').click(); slot().querySelector('#intent-in').value = '  '; intentCommit();
      ok('Log: leaving the field empty on purpose removes the intention; the day keeps its mood', INTENT_FIELDS.every(k => !(k in DB.entry(T))) && DB.entry(T).mood === 7 && slot().dataset.k === 'ask', DB.entry(T));
      window.intentHour = () => 20; DB.saveEntries(logged(3)); loadDraft(); renderToday();
      ok('Log: in the evening with nothing set, nothing is shown', slot().dataset.k === '' && slot().innerHTML === '');
      window.intentHour = () => 9; DB.saveEntries(Object.assign(logged(3), { [addDays(T, -1)]: { intent: 'yesterday\'s line', habits: {} } }));
      logDate = addDays(T, -1); loadDraft(); renderToday();
      ok('Log: a past day opened in the Log shows its question', slot().dataset.k === 'close:past' && /That day you wanted to…/.test(slot().textContent), slot().dataset.k);
      logDate = addDays(T, -2); loadDraft(); renderToday();
      ok('…and a past day without one is never asked for one', slot().dataset.k === '');
      logDate = T; loadDraft(); intentCfgSave({ on: false }); renderToday();
      ok('Log: switched off, nothing', slot().dataset.k === '' && slot().innerHTML === '');

      // -- History ▸ the day page --
      const D = '2026-08-20';
      DB.saveEntries({ [D]: { intent: 'finish <the> draft', intentDone: 'partly', intentNote: 'two "pages"', mood: 6, habits: {} }, [addDays(D, 1)]: { mood: 5, habits: {} } });
      const hd = historyDayHTML(D);
      ok('day page: the intention, its answer picked, and the note (all escaped)', /<span>Intention<\/span>/.test(hd) && /finish &lt;the&gt; draft/.test(hd) && new RegExp('data-intent-day="' + D + '"').test(hd)
        && /class="seg-btn on" data-intent-done="partly"/.test(hd) && /value="two &quot;pages&quot;"/.test(hd), hd.slice(hd.indexOf('hd-intent') - 40, hd.indexOf('hd-intent') + 400));
      ok('day page: shown although the switch is off (the record stays)', !intentOn());
      ok('day page: a day without an intention has no such section', !/hd-intent/.test(historyDayHTML(addDays(D, 1))));
      host.innerHTML = intentDayHTML(D, DB.entry(D)); host.querySelector('[data-intent-done="yes"]').click();
      ok('day page: another answer replaces it; the rest of the day is untouched', DB.entry(D).intentDone === 'yes' && DB.entry(D).intentNote === 'two "pages"' && DB.entry(D).mood === 6, DB.entry(D));
      host.innerHTML = intentDayHTML(D, DB.entry(D));
      const hn = host.querySelector('[data-intent-note]'); hn.value = 'three pages in the end'; hn.dispatchEvent(new Event('change', { bubbles: true }));
      ok('day page: the note can be changed there', DB.entry(D).intentNote === 'three pages in the end');
      host.querySelector('[data-intent-done="yes"]').click();
      ok('day page: the same answer again takes it back, with its note', !('intentDone' in DB.entry(D)) && !('intentNote' in DB.entry(D)) && DB.entry(D).intent === 'finish <the> draft', DB.entry(D));
      ok('day page: an intention-only day shows it too', /hd-intent/.test((() => { DB.saveEntries({ [D]: { intent: 'only this', habits: {} } }); return historyDayHTML(D); })()) && !/Nothing was logged/.test(historyDayHTML(D)));
      ok('day page: …but that day is not a row in History, nor one of its "N entries" (it is not a logged day)', !histDays().includes(D) && histDays(Object.assign({}, DB.entries(), { [addDays(D, 1)]: { mood: 5, intent: 'and a mood' } })).join() === addDays(D, 1), histDays());
      host.innerHTML = '';

      // -- Stats: nothing before 7 answered; moods compared from 5 days on each side --
      const build = spec => { const e = {}; let i = 1; spec.forEach(([done, mood, count]) => { for (let c = 0; c < count; c++, i++) { const en = { intent: 'x' + i, habits: {} }; if (done) en.intentDone = done; if (mood != null) en.mood = mood; e[addDays(T, -i)] = en; } }); return e; };
      let S = intentStats(build([['yes', 7, 4], ['no', 5, 2], [null, 8, 9]]));
      ok('stats: 6 answered → nothing to show (the 9 never answered are not counted)', S.closed === 6 && !S.show, S);
      S = intentStats(build([['yes', 7, 4], ['partly', 6, 1], ['no', 5, 2], [null, 8, 5]]));
      ok('stats: 7 answered → shown', S.closed === 7 && S.show && S.yes === 4 && S.partly === 1 && S.no === 2 && INTENT_MIN_CLOSED === 7, S);
      ok('stats: follow-through is "yes" out of the answered ones, an unanswered one is not a no', S.rate === 57, S.rate);
      ok('stats: the mood line waits for 5 days with a mood on each side', !S.mood.ok && S.mood.gap === null && !S.mood.same && INTENT_MIN_SIDE === 5, S.mood);
      S = intentStats(build([['yes', 8, 5], ['no', 6, 5], ['partly', 1, 3]]));
      ok('stats: 5 and 5 → compared; "partly" days are left out of the mood line', S.mood.ok && S.mood.yes === 8 && S.mood.no === 6 && S.mood.gap === 2 && !S.mood.same && S.closed === 13, S.mood);
      S = intentStats(build([['yes', 8, 5], ['no', null, 5], ['no', 6, 4]]));
      ok('stats: an answered day without a mood counts for the rate, not for the mood line', S.closed === 14 && S.no === 9 && !S.mood.ok && S.mood.m === 4, S);
      S = intentStats(build([['yes', 7, 5], ['no', 7, 3], ['no', 6.5, 2]]));   // 7.0 vs 6.8
      ok('stats: a gap under 0.4 is "about the same"', S.mood.ok && S.mood.same && Math.abs(S.mood.gap - 0.2) < 1e-9, S.mood);
      S = intentStats(build([['yes', 7, 5], ['no', 6.6, 5]]));
      ok('stats: a gap of 0.4 is shown as a gap', S.mood.ok && !S.mood.same && Math.abs(S.mood.gap - 0.4) < 1e-9, S.mood);
      const sm = build([['yes', 7, 5], ['no', 5, 5]]); Object.keys(sm).forEach(d => { sm[d].sample = true; });
      ok('stats: sample days never count', intentStats(sm).closed === 0);
      ok('stats: an answer without its line is not counted', intentStats({ [T]: { intentDone: 'yes', mood: 7 } }).closed === 0);
      // the card
      intentCfgSave({ on: true });
      DB.saveEntries(build([['yes', 7, 4], ['no', 5, 2]]));
      ok('stats card: 6 answered → no card', intentStatsHTML() === '');
      DB.saveEntries(build([['yes', 7, 4], ['partly', 6, 1], ['no', 5, 2]]));
      let card = intentStatsHTML();
      ok('stats card: 7 answered → the rate and the three counts', /intent-stat/.test(card) && /<b>57%<\/b>/.test(card) && /happened: 4 of 7/.test(card) && /<b>4<\/b> yes/.test(card) && /<b>1<\/b> partly/.test(card) && /<b>2<\/b> not today/.test(card), card);
      ok('…the mood line says what it is waiting for, and claims nothing', /needs 5 days with a mood on each side/.test(card) && !/about the same/.test(card) && !/yr-d/.test(card));
      DB.saveEntries(build([['yes', 7, 5], ['no', 7, 3], ['no', 6.5, 2]]));
      card = intentStatsHTML();
      ok('stats card: a small gap reads "about the same", uncoloured', /<b>7\.0<\/b> vs 6\.8/.test(card) && /class="mr-row-v yr-d">about the same</.test(card), card);
      DB.saveEntries(build([['yes', 8, 5], ['no', 6, 5]]));
      card = intentStatsHTML();
      ok('stats card: a real gap is shown with its size', /<b>8\.0<\/b> vs 6\.0/.test(card) && /class="mr-row-v yr-d up">\+2\.0</.test(card), card);
      ok('…and says it is a pattern, not proof', /not proof/.test(card));
      dashTab = 'overview'; show('dash');
      ok('stats card: it is on Stats ▸ Overview', !!document.querySelector('#s-dash .intent-stat'));
      intentCfgSave({ on: false });
      ok('stats card: switched off → no card', intentStatsHTML() === '');

      // -- CSV: a column each, and Daylog's own export reads back --
      ok('csv: the export has the three columns', ["'intent'", "'intentDone'", "'intentNote'"].every(c => exportCSV.toString().includes(c)));
      const back = entriesFromCSV('date,mood,journal,intent,intentDone,intentNote\n2026-08-01,7,day one,"read, slowly",partly,ten pages\n2026-08-02,,,only a plan,,\n');
      ok('csv: its own export comes back in with the intention', canonJSON(intentOf(back.days['2026-08-01'])) === canonJSON({ text: 'read, slowly', done: 'partly', note: 'ten pages' }) && back.days['2026-08-01'].mood === 7, back.days);
      ok('…and a row with only an intention imports as a day that is not logged', back.days['2026-08-02'].intent === 'only a plan' && !entryHasContent(back.days['2026-08-02']));

      // -- backup --
      DB.saveEntries({ [D]: { intent: 'read', intentDone: 'no', intentNote: 'tomorrow', habits: {} } }); intentCfgSave({ on: true, asked: T });
      const bk = backupBlob().data;
      ok('backup: the day carries its intention, the file carries the switch', canonJSON(intentOf(bk.entries[D])) === canonJSON({ text: 'read', done: 'no', note: 'tomorrow' }) && bk.intentcfg.on === true && bk.intentcfg.asked === T, [bk.entries, bk.intentcfg]);
      ok('…and the file is accepted on restore with that section', validateBackup(clone(bk)).keys.includes('intentcfg') && validateBackup(clone(bk)).keys.includes('entries'));

      // -- two phones, one Sheet --
      const phones = {}; let on = null;
      const held = () => { const s = {}; PK.forEach(k => { s[k] = localStorage.getItem(k); }); return s; };
      const use = p => {   // pick up phone p; the one put down keeps what it holds
        if (on) phones[on] = held();
        on = p; PK.forEach(k => { const v = phones[p][k]; if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); });
        reloadCfg();
      };
      const lastState = () => { const s = sent.filter(x => x.type === 'state').pop(); return s && clone(s); };
      const push = () => { clearTimeout(pushTimer); _pushPending = null; sent.length = 0; pushState(true); return lastState(); };
      const pull = st => { sent.length = 0; applyRemoteState(clone(st)); return lastState(); };
      const tick = () => { const t = Date.now(); while (Date.now() <= t) { /* a later millisecond */ } };
      const now = Date.now(), H = 3600000, day = () => DB.entry(D) || {};
      const typed = { mood: 5, journal: 'morning', habits: {}, updatedAt: new Date(now - 2 * H).toISOString() };
      const start = entry => { ['A', 'B'].forEach(p => { phones[p] = { 'dp.entries': JSON.stringify({ [D]: entry }), 'dp.touched': String(now - 2 * H) }; }); on = null; };
      { const st = DB.settings(); st.syncUrl = 'https://example.invalid/exec'; DB.saveSettings(st); }

      // the line on A; B, which has not pulled, saves its journal
      start(typed);
      use('A'); intentWrite(D, en => intentSet(en, 'ship the draft')); const s1 = push();
      tick(); use('B'); { const en = clone(day()); en.journal = 'typed on B'; saveDraftNow(D, en); }
      ok('(B has not pulled: it has no line yet)', day().intent === undefined && day().journal === 'typed on B');
      const s2 = pull(s1) || push();
      ok('merge: a phone that had not pulled saves its journal, and the line set on the other survives', day().intent === 'ship the draft' && day().journal === 'typed on B' && day().mood === 5, day());
      use('A'); pull(s2);
      ok('…and the first phone gets the journal, keeping its line', day().intent === 'ship the draft' && day().journal === 'typed on B', day());
      // the answer on B, the line reworded on A, neither having seen the other's change
      tick(); use('B'); intentWrite(D, en => intentClose(en, 'yes')); intentWrite(D, en => intentNoteSet(en, 'sent at six')); const sB = push();
      tick(); use('A'); intentWrite(D, en => intentSet(en, 'ship the draft to Asha'));
      ok('(A reworded the line and holds no answer)', day().intentDone === undefined && day().intent === 'ship the draft to Asha');
      const sA = pull(sB) || push();
      ok('merge: the line from one phone and the answer from the other are both kept', day().intent === 'ship the draft to Asha' && day().intentDone === 'yes' && day().intentNote === 'sent at six', day());
      ok('…each field under its own stamp, the later edit the later stamp', INTENT_FIELDS.every(k => +objOf(day().fieldAt)[k] > 0) && day().fieldAt.intent > day().fieldAt.intentDone, day().fieldAt);
      const a1 = day(); use('B'); const sB2 = pull(sA);
      ok('…the same day on both phones', canonJSON(day()) === canonJSON(a1), [day(), a1]);
      use('A'); if (sB2) pull(sB2);
      use('B'); sent.length = 0; applyRemoteState(clone(sB2 || sA));
      ok('…and it settles: no push back and forth', !sent.some(x => x.type === 'state') && canonJSON(day()) === canonJSON(a1), sent.length);
      // both answer; the later answer wins on both
      tick(); use('A'); intentWrite(D, en => intentClose(en, 'no')); const x1 = push();
      tick(); use('B'); intentWrite(D, en => intentClose(en, 'partly')); const x2 = push();
      use('A'); pull(x2); const onA = day().intentDone;
      use('B'); pull(x1);
      ok('merge: two answers → the later one, on both phones', onA === 'partly' && day().intentDone === 'partly', [onA, day().intentDone]);
      // taking the answer back travels as a removal, and an older copy cannot bring it back
      tick(); use('B'); intentWrite(D, en => intentClose(en, '')); const y1 = push();
      use('A'); pull(y1);
      ok('merge: an answer taken back on one phone goes from the other; the line stays', day().intentDone === undefined && day().intentNote === undefined && day().intent === 'ship the draft to Asha', day());
      ok('…the removal keeps its stamp', +objOf(day().fieldAt).intentDone > 0 && +objOf(day().fieldAt).intentNote > 0, day().fieldAt);
      pull(x2);
      ok('merge: a stale copy pulled later does not bring the answer back', day().intentDone === undefined && day().intentNote === undefined, day());
      ok('merge: after all of it the day is still not a ghost (mood and journal are why it counts)', entryHasContent(day()) && !entryHasContent({ intent: day().intent, fieldAt: day().fieldAt, updatedAt: day().updatedAt, habits: {} }));

      // the switch: a settings-like store with its own stamp
      start(typed);
      use('A'); intentCfgSave({ on: true, asked: T }); const c1 = push();
      ok('switch: stamped while a sync link is set, and sent', +listMeta('dp.cfgAt').intentcfg > 0 && c1.intentcfg && c1.intentcfg.on === true && +c1.cfgAt.intentcfg > 0, [listMeta('dp.cfgAt'), c1.intentcfg]);
      tick(); use('B');
      ok('switch: a phone that never chose sends none (it has no say)', !('intentcfg' in push()) && !intentOn());
      { const c = clone(habitCfg()); c[0].label = 'Renamed on B'; saveHabitCfg(c); }   // B changes another settings store, later
      const c2 = pull(c1) || push();
      ok('switch: it reaches a phone that changed another setting later', intentOn() && intentCfg().asked === T && habitCfg()[0].label === 'Renamed on B', [intentCfg(), habitCfg()[0]]);
      ok('…so that phone does not offer it again', !intentOfferDue(intentCfg(), 99));
      use('A'); pull(c2);
      ok('…and that later change does not undo the switch on the first phone', intentOn() && habitCfg()[0].label === 'Renamed on B', [intentCfg(), habitCfg()[0]]);
      tick(); use('B'); intentCfgSave({ on: false }); const c3 = push();
      use('A'); pull(c3);
      ok('switch: off on one phone later → off on the other, the offer still settled', !intentOn() && intentCfg().asked === T, intentCfg());
    } finally {
      window.todayStr = realToday; window.intentHour = realHour; window.fetch = fSnap; window.toast = tSnap;
      clearTimeout(pushTimer); _pushPending = null; flushAutosave();
      host.remove(); settingsPage = null; { const m = document.getElementById('milestone'); if (m) m.classList.remove('on'); }
      keys.forEach(k => { if (snap[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, snap[k]); });
      reloadCfg(); logDate = snapLog; loadDraft(); navigateTo('today');
    }
  })();

  // ---- two phones: what the sync fuzzer found (tests/sync-fuzz.js, 2026-11-22) ----
  (function () {
    const PK = ['dp.entries', 'dp.timelog', 'dp.timelogDel', 'dp.touched', 'dp.gym', 'dp.gymAt', 'dp.tlDirty'];
    const keys = [...PK, 'dp.settings', 'dp.listAt', 'dp.listDel'];
    const snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const fSnap = window.fetch, sent = [];
    window.fetch = (u, o) => { try { sent.push(JSON.parse(o.body)); } catch (e) {} return Promise.resolve({ ok: true }); };
    const tSnap = window.toast; window.toast = () => {};
    const D = '2026-01-07', d0 = dayStartMs(D), H = 3600000, now = Date.now();
    const phones = {}; let on = null;
    const held = () => { const s = {}; PK.forEach(k => { s[k] = localStorage.getItem(k); }); return s; };
    const all = st => { ['A', 'B', 'C'].forEach(p => { phones[p] = Object.assign({}, st); }); on = null; };
    const use = p => {
      if (on) phones[on] = held();
      on = p; PK.forEach(k => { const v = phones[p][k]; if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); });
    };
    const lastState = () => { const s = sent.filter(x => x.type === 'state').pop(); return s && JSON.parse(JSON.stringify(s)); };
    const push = () => { clearTimeout(pushTimer); _pushPending = null; sent.length = 0; pushState(true); return lastState(); };
    const pull = st => { sent.length = 0; applyRemoteState(JSON.parse(JSON.stringify(st))); return lastState(); };
    const tick = () => { const t = Date.now(); while (Date.now() <= t) { /* a later millisecond */ } };
    const day = () => DB.entry(D) || {};
    const start = (entry, timelog) => all({ 'dp.entries': JSON.stringify({ [D]: entry }), 'dp.timelog': JSON.stringify(timelog || []),
      'dp.timelogDel': '{}', 'dp.touched': String(now - 2 * H), 'dp.gym': '{}', 'dp.gymAt': '{}' });
    const typed = { mood: 3, journal: 'morning', habits: {}, updatedAt: new Date(now - 2 * H).toISOString() };
    try {
      const st = DB.settings(); st.syncUrl = 'https://example.invalid/exec'; DB.saveSettings(st);

      // gym-count-not-rederived: the day's workout count follows the MERGED ticks
      start(typed);
      use('A'); persistGym(true, D, { done: { 'd1/e1': true }, log: {} }); const sheetA = push();
      tick(); use('B'); persistGym(true, D, { done: { 'd1/e2': true }, log: { 'd1/e2': '3x5' } });
      ok('(each phone ticked one exercise; B wrote its count last)', day().workoutsDone === 1, day());
      const sheetB = pull(sheetA);
      ok('gym: after a pull brings the other phone\'s tick, the day counts both phones\' ticks',
        day().workoutsDone === 2 && Object.keys(DB.gymDay(D).done).length === 2, [day(), DB.gymDay(D)]);
      ok('…and its workout list names both, the typed log included', (day().workoutDetail || '').split('; ').length === 2 && /3x5/.test(day().workoutDetail || ''), day().workoutDetail);
      ok('…stamped, not an edit by hand', +(day().autoAt || {}).workoutsDone > 0 && day().updatedAt === typed.updatedAt && day().mood === 3, day());
      use('A'); const back = pull(sheetB);
      ok('…and the other phone ends with the same count', day().workoutsDone === 2, day());
      const a = day(); use('B'); if (back) pull(back);
      ok('…and it settles: the same day on both phones, no push back and forth', canonJSON(day()) === canonJSON(a) && !sent.some(x => x.type === 'state'), [sent.length, day(), a]);
      // an un-tick that arrives by a pull lowers the count
      tick(); use('A'); persistGym(true, D, { done: { 'd1/e1': false, 'd1/e2': true }, log: { 'd1/e2': '3x5' } }); const sheetA2 = push();
      use('B'); pull(sheetA2);
      ok('gym: an un-tick pulled from the other phone lowers the count', day().workoutsDone === 1 && !/e1/.test(day().workoutDetail || ''), day());

      // summary-stale-after-kill: the days a delete emptied survive the app being killed
      const blk = { id: 'tk1', act: 'work', start: d0 + 9 * H, end: d0 + 10 * H, upd: now - 3 * H };
      start(typed, []);
      use('A'); DB.saveTimelog([blk]); clearTimeout(timelogSyncTimer); syncTimelogNow(); const sum = day().timeSummary;
      ok('(A tracked an hour: the day has a summary)', !!sum, day());
      tick(); timelogForget('tk1'); DB.saveTimelog([]);
      clearTimeout(timelogSyncTimer); _tlDirty.clear();   // killed before the debounced re-sum: memory is gone
      ok('kill: the day the delete emptied is remembered on disk', JSON.parse(localStorage.getItem('dp.tlDirty') || '[]').includes(D), localStorage.getItem('dp.tlDirty'));
      const sheetK = push();
      use('B'); pull(sheetK);
      ok('(B never held the block: its log did not change, so it did not re-sum the day)', day().timeSummary === sum && !DB.timelog().length, day());
      use('A'); syncTimelogNow();   // the next open (or the next re-sum)
      ok('kill: the next re-sum drops the emptied day\'s summary, stamped', !('timeSummary' in day()) && +(day().autoAt || {}).timeSummary > 0, day());
      ok('…and forgets the dirty days once summed', localStorage.getItem('dp.tlDirty') == null, localStorage.getItem('dp.tlDirty'));
      const sheetK2 = push();
      use('B'); pull(sheetK2);
      ok('…and the other phone drops the summary too', !('timeSummary' in day()) && day().mood === 3, day());
      ok('the dirty days are install state, not backed up', BACKUP_EXCLUDED.includes('tlDirty') && !BACKUP_KEYS.includes('tlDirty'));

      // day-lww-stale-save: a save of the whole day on a phone that has not pulled carries only
      // what it changed, not its old copy of the other fields
      const HK = 'stale-tick-habit';
      const habitTick = () => { const en = JSON.parse(JSON.stringify(day())); en.habits = Object.assign({}, en.habits, { [HK]: true }); en.habitsAt = Object.assign({}, en.habitsAt, { [HK]: Date.now() }); saveDraftNow(D, en); };
      const typed2 = Object.assign({}, typed, { sleepHours: 7 });   // saved before the field stamps: no fieldAt
      start(typed2);
      use('A'); const s1 = day(); s1.mood = 8; s1.journal = 'evening, typed on A'; saveDraftNow(D, s1); const sheetS1 = push();
      tick(); use('B'); habitTick();
      ok('(B ticks a habit, still holding the old mood and journal)', day().mood === 3 && day().habits[HK] === true, day());
      const sheetS2 = push();
      use('A'); const backS = pull(sheetS2);
      ok('stale save: a habit tick on a phone that had not pulled does not undo the mood and journal typed on the other',
        day().mood === 8 && day().journal === 'evening, typed on A' && day().habits[HK] === true, day());
      use('B'); const backS2 = backS ? pull(backS) : null;
      ok('…and the phone that ticked gets the typing', day().mood === 8 && day().journal === 'evening, typed on A' && day().habits[HK] === true, day());
      const sb = day(); use('A'); if (backS2) pull(backS2);
      ok('…so both phones end with the same day, and it settles', canonJSON(day()) === canonJSON(sb) && !sent.some(x => x.type === 'state'), [sent.length, day(), sb]);
      // a journal edit on the stale phone, a mood typed on the other: both survive
      start(typed2);
      use('A'); const s3 = day(); s3.mood = 9; saveDraftNow(D, s3); const sheetS3 = push();
      tick(); use('B'); const s4 = day(); s4.journal = 'typed on B'; saveDraftNow(D, s4); const sheetS4 = push();
      use('A'); pull(sheetS4);
      ok('stale save: a journal typed on one phone and a mood on the other both survive', day().mood === 9 && day().journal === 'typed on B' && day().sleepHours === 7, day());
      use('B'); pull(sheetS3);
      ok('…on the other phone too', day().mood === 9 && day().journal === 'typed on B', day());
      // the same field on both phones: the later write wins, whichever phone pulls
      start(typed2);
      use('A'); const s5 = day(); s5.mood = 5; saveDraftNow(D, s5); const sheetS5 = push();
      tick(); use('B'); const s6 = day(); s6.mood = 6; saveDraftNow(D, s6); const sheetS6 = push();
      use('A'); pull(sheetS6); const mA = day().mood; use('B'); pull(sheetS5);
      ok('the same field typed on both phones: the later one wins on both', mA === 6 && day().mood === 6, [mA, day()]);
      // a field removed on one phone stays removed under a stale save of the day on the other
      start(typed2);
      use('A'); const s7 = day(); delete s7.sleepHours; saveDraftNow(D, s7); const sheetS7 = push();
      ok('(the removal is stamped)', !('sleepHours' in day()) && +(day().fieldAt || {}).sleepHours > 0, day());
      tick(); use('B'); const s8 = day(); s8.mood = 4; saveDraftNow(D, s8); const sheetS8 = push();
      use('A'); pull(sheetS8);
      ok('stale save: a field removed on the other phone does not come back', !('sleepHours' in day()) && day().mood === 4, day());
      use('B'); pull(sheetS7);
      ok('…on that phone either', !('sleepHours' in day()) && day().mood === 4, day());
      // an older app version (no stamps): its updatedAt stands for every field it holds
      start(typed2);
      use('A'); const s9 = day(); s9.mood = 8; saveDraftNow(D, s9);
      const tA = +day().fieldAt.mood;
      const oldApp = (mood, journal, at) => ({ touched: Date.now() + 1000, entries: { [D]: { mood, journal, habits: {}, sleepHours: 7, updatedAt: new Date(at).toISOString() } } });
      pull(oldApp(2, 'older app, later', tA + 5000));
      ok('an older app\'s save after the stamps wins every field it holds', day().mood === 2 && day().journal === 'older app, later', day());
      start(typed2);
      use('A'); const s10 = day(); s10.mood = 8; saveDraftNow(D, s10);
      pull(oldApp(3, 'older app, between', +day().fieldAt.mood - 1000));
      ok('…an older app\'s save from before an edit loses that field and wins the ones not edited since',
        day().mood === 8 && day().journal === 'older app, between', day());

      // day-lww-gap-fill (three phones): a field filled from an older copy keeps its own stamp
      start({ journal: 'j0', habits: {}, updatedAt: new Date(now - 2 * H).toISOString() });
      use('A'); const g1 = day(); g1.mood = 4; saveDraftNow(D, g1); const sheetG1 = push();
      tick(); use('C'); const g2 = day(); g2.mood = 10; saveDraftNow(D, g2);   // the latest mood, not pushed yet
      tick(); use('B'); const g3 = day(); g3.journal = 'j1 on B'; saveDraftNow(D, g3);   // B has no mood at all
      const sheetG2 = pull(sheetG1);
      ok('(B filled the mood from A\'s copy)', day().mood === 4 && day().journal === 'j1 on B', day());
      use('C'); pull(sheetG2 || push());
      ok('gap fill: a mood filled in from an older copy does not beat a later mood typed on a third phone', day().mood === 10 && day().journal === 'j1 on B', day());

      // the stamps themselves
      const iso = t => new Date(t).toISOString(), N = Date.now();
      const st1 = entryFieldStamp({ mood: 3, journal: 'a', habits: {}, updatedAt: iso(N - 9000) }, { mood: 4, journal: 'a', habits: { x: true }, updatedAt: iso(N) });
      ok('first save since the stamps: the changed field is stamped now, the others at the day\'s old updatedAt',
        st1.fieldAt.mood >= N && st1.fieldAt.journal === N - 9000 && !('habits' in st1.fieldAt), st1);
      const st2 = entryFieldStamp(st1, Object.assign(JSON.parse(JSON.stringify(st1)), { updatedAt: iso(N + 50), fieldAt: { mood: 1, journal: 1 } }));
      ok('a save that changes nothing keeps the stored stamps (not the draft\'s)', canonJSON(st2.fieldAt) === canonJSON(st1.fieldAt), [st1.fieldAt, st2.fieldAt]);
      ok('the stamps are sorted, so the same day is the same JSON on every phone', Object.keys(entryFieldStamp({}, { zeta: 1, alpha: 2, mood: 3 }).fieldAt).join() === 'alpha,mood,zeta');
      ok('the field stamps are not content: a day holding only them is not a logged day',
        !entryHasContent({ fieldAt: { mood: N }, updatedAt: iso(N) }) && !loggedByHand({ fieldAt: { mood: N }, updatedAt: iso(N) }));
      start(typed);
      use('A'); persistGym(true, D, { done: { 'd1/e1': true }, log: {} });
      ok('a gym tick (a fill-in, not an edit) adds no field stamps', !('fieldAt' in day()) && day().updatedAt === typed.updatedAt, day());
      const ma = { mood: 5, journal: 'x', fieldAt: { mood: N - 100 }, updatedAt: iso(N - 100) }, mb = { mood: 6, journal: 'x', fieldAt: { mood: N - 100 }, updatedAt: iso(N - 50) };
      ok('one stamp, two values: both phones pick the same copy', canonJSON(mergeFields(ma, mb, Object.assign({}, ma, mb))) === canonJSON(mergeFields(mb, ma, Object.assign({}, ma, mb))) && mergeFields(ma, mb, {}).mood === 6);
      let threw2 = null; try { mergeFields('junk', { fieldAt: 'no', mood: 1 }, {}); mergeFields({ fieldAt: [1] }, null, {}); entryFieldStamp(null, {}); } catch (e) { threw2 = e; }
      ok('a day in the wrong shape merges as having no field stamps, rather than throwing', !threw2, threw2 && threw2.message);
    } finally {
      window.fetch = fSnap; window.toast = tSnap; clearTimeout(pushTimer); _pushPending = null; clearTimeout(timelogSyncTimer); _tlDirty.clear();
      keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
      navigateTo('today');
    }
  })();

  // ---- v253: lists sync item by item (tasks, notes, money, …) ----
  (function () {
    const keys = ['dp.notes', 'dp.tasks', 'dp.fintx', 'dp.entries', 'dp.timelog', 'dp.timelogDel', 'dp.listAt', 'dp.listDel', 'dp.touched', 'dp.settings'];
    const snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const fSnap = window.fetch, sent = [];
    window.fetch = (u, o) => { try { sent.push(JSON.parse(o.body)); } catch (e) {} return Promise.resolve({ ok: true }); };
    const tSnap = window.toast, toasts = []; window.toast = (m) => toasts.push(m);
    const ids = l => l.map(x => x.id).join(',');
    try {
      // mergeList, directly
      const A = { id: 'a', text: 'a' }, B = { id: 'b', text: 'b' }, C = { id: 'c', text: 'c' };
      let m = mergeList([{ id: 'n1', text: 'mine' }, A], [{ id: 'n2', text: 'theirs' }, A], { n1: 200 }, { n2: 300 }, {}, {}, true);
      ok('a new item on each phone: both kept', ids(m.list) === 'n1,n2,a' || ids(m.list) === 'n2,n1,a', ids(m.list));
      ok('…the newer side\'s order, the other side\'s new item where it was (top)', ids(m.list) === 'n1,n2,a', ids(m.list));
      ok('…and both stamps kept', m.at.n1 === 200 && m.at.n2 === 300);
      m = mergeList([A, B], [A, B, C], {}, { c: 500 }, {}, {}, false);
      ok('an item the other phone added arrives even when this phone saved last', ids(m.list) === 'a,b,c', ids(m.list));
      m = mergeList([A, B, C], [A, B], { c: 500 }, {}, {}, {}, true);
      ok('…and one added here survives the other phone\'s later save', ids(m.list) === 'a,b,c', ids(m.list));
      const N = Date.now() - 864e5;
      m = mergeList([A], [A, B], {}, { b: N }, { b: N + 100 }, {}, true);
      ok('an item deleted here does not come back from the other phone', ids(m.list) === 'a' && m.del.b === N + 100 && !('b' in m.at), ids(m.list));
      m = mergeList([A, B], [A], { b: N }, {}, {}, { b: N + 100 }, false);
      ok('an item deleted on the other phone goes here too, even from its older save', ids(m.list) === 'a', ids(m.list));
      m = mergeList([A, { id: 'b', text: 'edited' }], [A], { b: N + 200 }, {}, {}, { b: N + 100 }, true);
      ok('…unless it was edited after that delete', m.list[1] && m.list[1].text === 'edited');
      m = mergeList([{ id: 'a', text: 'here, later' }], [{ id: 'a', text: 'there' }], { a: 900 }, { a: 100 }, {}, {}, true);
      ok('the later edit of one item wins, whichever phone saved last', m.list[0].text === 'here, later');
      m = mergeList([{ id: 'a', text: 'here' }], [{ id: 'a', text: 'there' }], {}, {}, {}, {}, true);
      ok('unstamped (older than the stamps): the phone that saved last wins, as before', m.list[0].text === 'there');
      m = mergeList([A, B], [A], {}, {}, {}, {}, true);
      ok('…and an unstamped item missing from the later save goes, as before', ids(m.list) === 'a');
      m = mergeList([A, B], [A], {}, {}, {}, {}, false);
      ok('…but stays when this phone saved last', ids(m.list) === 'a,b');
      m = mergeList([A, B, C], [C, B, A], {}, {}, {}, {}, true);
      ok('a reorder follows the phone that saved last', ids(m.list) === 'c,b,a');
      m = mergeList([A, { id: 'x', text: 'x' }, B], [A, B], { x: 50 }, {}, {}, {}, true);
      ok('a new item is placed after the one it followed', ids(m.list) === 'a,x,b', ids(m.list));
      m = mergeList([A], [A], {}, {}, { old: Date.now() - 91 * 864e5 }, {}, false);
      ok('delete records older than 90 days are dropped', !('old' in m.del));

      // listSave: stamps what changed, records what went, nothing else
      localStorage.setItem('dp.listAt', '{}'); localStorage.setItem('dp.listDel', '{}');
      localStorage.setItem('dp.notes', JSON.stringify([{ id: 'n1', text: 'one' }, { id: 'n2', text: 'two' }]));
      const list = DB.notes(); list[1].text = 'two!'; DB.saveNotes(list);
      let at = listMeta('dp.listAt').notes || {};
      ok('saving a list stamps only the item that changed', !!at.n2 && !('n1' in at), at);
      ok('…and stores exactly what JSON.stringify would', localStorage.getItem('dp.notes') === JSON.stringify(list));
      const t0 = at.n2;
      DB.saveNotes(DB.notes());
      ok('saving it unchanged stamps nothing', (listMeta('dp.listAt').notes || {}).n2 === t0 && !('n1' in (listMeta('dp.listAt').notes || {})));
      DB.saveNotes(DB.notes().filter(n => n.id !== 'n1'));
      ok('deleting an item records when', !!(listMeta('dp.listDel').notes || {}).n1);
      localStorage.setItem('dp.notes', JSON.stringify([{ id: 'n2', text: 'two!' }, { id: 'n3', text: 'from a pull' }]));
      DB.saveNotes(DB.notes());
      ok('a list written by a pull is re-read, not diffed against the old one', !('n3' in (listMeta('dp.listAt').notes || {})));
      DB.saveNotes([...DB.notes(), { id: 'n4', text: 'new' }]);
      ok('a new item is stamped', !!(listMeta('dp.listAt').notes || {}).n4);

      // end to end
      const st = DB.settings(); st.syncUrl = 'https://example.invalid/exec'; DB.saveSettings(st);
      const now = Date.now();
      localStorage.setItem('dp.entries', '{}'); localStorage.setItem('dp.timelog', '[]'); localStorage.setItem('dp.timelogDel', '{}');
      localStorage.setItem('dp.listAt', '{}'); localStorage.setItem('dp.listDel', '{}');
      localStorage.setItem('dp.notes', JSON.stringify([{ id: 'old', text: 'old' }]));
      DB.saveNotes([{ id: 'mine', text: 'typed here' }, ...DB.notes()]);
      localStorage.setItem('dp.touched', String(now - 60000));
      sent.length = 0;
      applyRemoteState({ touched: now, notes: [{ id: 'theirs', text: 'typed there' }, { id: 'old', text: 'old' }], listAt: { notes: { theirs: now - 1000 } }, listDel: {}, entries: {}, timelog: [], timelogDel: {} });
      ok('a note typed here survives the other phone\'s later save that never saw it', DB.notes().some(n => n.id === 'mine'), ids(DB.notes()));
      ok('…and the other phone\'s note arrives', DB.notes().some(n => n.id === 'theirs'));
      ok('…and the merge goes back up', sent.some(x => x.type === 'state' && x.notes.some(n => n.id === 'mine') && x.notes.some(n => n.id === 'theirs')));
      ok('every push carries the stamps and delete records', sent.length && 'listAt' in sent[sent.length - 1] && 'listDel' in sent[sent.length - 1]);
      // nothing new came down, but the Sheet lacks this phone's note: push anyway
      localStorage.setItem('dp.touched', String(now - 5000));
      DB.saveNotes([{ id: 'late', text: 'unsent' }, ...DB.notes()]); localStorage.setItem('dp.touched', String(now - 5000));
      clearTimeout(pushTimer); _pushPending = null; sent.length = 0;
      const sheet = DB.notes().filter(n => n.id !== 'late');
      applyRemoteState({ touched: now, notes: sheet, listAt: { notes: listMeta('dp.listAt').notes }, listDel: listMeta('dp.listDel'), entries: {}, timelog: [], timelogDel: {} });
      ok('a pull that brings nothing new still sends what the Sheet lacks', sent.some(x => x.type === 'state' && x.notes.some(n => n.id === 'late')));
      // …and does not push when the Sheet already has it all
      localStorage.setItem('dp.touched', String(now + 10)); sent.length = 0;
      applyRemoteState({ touched: now + 10, notes: DB.notes(), listAt: { notes: listMeta('dp.listAt').notes }, listDel: listMeta('dp.listDel'), entries: {}, timelog: [], timelogDel: {} });
      ok('a pull of an identical state sends nothing', !sent.some(x => x.type === 'state'), sent.length);
      // two phones holding the same day with its keys in a different order: no push back and forth
      localStorage.setItem('dp.entries', JSON.stringify({ '2026-01-02': { mood: 5, journal: 'x', updatedAt: '2026-01-02T10:00:00.000Z' } }));
      localStorage.setItem('dp.touched', String(now + 10)); sent.length = 0;
      applyRemoteState({ touched: now + 10, entries: { '2026-01-02': { journal: 'x', updatedAt: '2026-01-02T10:00:00.000Z', mood: 5 } }, notes: DB.notes(), listAt: { notes: listMeta('dp.listAt').notes }, listDel: listMeta('dp.listDel'), timelog: [], timelogDel: {} });
      ok('the same day with its keys in another order is not a difference', !sent.some(x => x.type === 'state'), sent.length);
      // a time block only this phone has, the other phone saved later: push it
      localStorage.setItem('dp.timelog', JSON.stringify([{ id: 'only-here', act: 'work', start: now - 7200000, end: now - 3600000, upd: now - 7200000 }]));
      localStorage.setItem('dp.touched', String(now - 99999)); sent.length = 0;
      applyRemoteState({ touched: now + 20, entries: JSON.parse(localStorage.getItem('dp.entries')), timelog: [], timelogDel: {}, notes: DB.notes(), listAt: { notes: listMeta('dp.listAt').notes }, listDel: listMeta('dp.listDel') });
      ok('a time block the Sheet lost to the other phone\'s save is sent again', DB.timelog().some(s => s.id === 'only-here') && sent.some(x => x.type === 'state' && x.timelog.some(s => s.id === 'only-here')));
      // a state from an older app version: the whole list, the old way
      localStorage.setItem('dp.tasks', JSON.stringify([{ id: 't1', text: 'kept?' }]));
      localStorage.setItem('dp.touched', String(now));
      applyRemoteState({ touched: now + 30, tasks: [{ id: 't2', text: 'theirs' }] });
      ok('a state from an older app version still replaces the list (no stamps to merge by)', ids(DB.tasks()) === 't2', ids(DB.tasks()));
      // a list in the wrong shape is refused and named
      toasts.length = 0;
      applyRemoteState({ touched: now + 40, tasks: 'garbage', listAt: {}, listDel: {} });
      ok('a list in the wrong shape is refused and named', Array.isArray(DB.tasks()) && toasts.some(t => /tasks/.test(t)));
      // restore: what it brings back is new, what it rolls back is old
      localStorage.setItem('dp.fintx', JSON.stringify([{ id: 'x1', a: 100 }, { id: 'x2', a: 999 }]));
      localStorage.setItem('dp.listAt', JSON.stringify({ fintx: { x1: now - 5000, x2: now - 5000 } }));
      localStorage.setItem('dp.listDel', JSON.stringify({ fintx: { x3: now - 4000 } }));
      const before = listIds(['fintx', 'entries']);
      localStorage.setItem('dp.fintx', JSON.stringify([{ id: 'x1', a: 100 }, { id: 'x2', a: 500 }, { id: 'x3', a: 42 }]));   // the backup
      listRestored(before, now - 10000);   // a backup taken 10 s ago
      const fa = listMeta('dp.listAt').fintx || {}, fd = listMeta('dp.listDel').fintx || {};
      ok('a restored item that was deleted here is stamped just past that delete, and the record goes', fa.x3 === now - 3999 && !('x3' in fd), { fa, fd });
      ok('a rolled-back item is stamped at the backup\'s time, so a newer edit on the other phone wins', fa.x2 === now - 10000, fa);
      ok('an item the restore left as it was keeps its stamp', fa.x1 === now - 5000, fa);
      m = mergeList(finTx(), [{ id: 'x2', a: 999 }, { id: 'x1', a: 100 }], fa, { x2: now - 5000, x1: now - 5000 }, fd, { x3: now - 4000 }, false);
      ok('…end to end: the restored item survives the pull, the newer edit wins', m.list.some(x => x.id === 'x3') && m.list.find(x => x.id === 'x2').a === 999);
      ok('list stamps are not in a backup', BACKUP_EXCLUDED.includes('listAt') && BACKUP_EXCLUDED.includes('listDel'));
      // review 5 (2026-11-02), #1: a backup restored on a NEW phone must not roll back edits made since
      const day = 864e5, tb = now - 3 * day;
      localStorage.removeItem('dp.fintx'); localStorage.removeItem('dp.listAt'); localStorage.removeItem('dp.listDel');
      const fresh = listIds(['fintx']);
      localStorage.setItem('dp.fintx', JSON.stringify([{ id: 'g', n: 'groceries v1' }]));   // the backup, taken at t0
      listRestored(fresh, tb);
      const ra = listMeta('dp.listAt').fintx || {};
      ok('on a new phone every restored item is stamped at the backup\'s time, not now', ra.g === tb, ra);
      m = mergeList(finTx(), [{ id: 'g', n: 'groceries v2 (edited 3 days later)' }], ra, { g: now - 1000 }, {}, {}, true);
      ok('…so an edit made on the other phone after the backup wins', m.list[0].n === 'groceries v2 (edited 3 days later)', m.list[0]);
      m = mergeList(finTx(), [{ id: 'g', n: 'groceries v0' }], ra, { g: tb - day }, {}, {}, true);
      ok('…and the backup beats a version older than it', m.list[0].n === 'groceries v1', m.list[0]);
      ok('backupTime: a new backup says when it was taken', backupTime(123456, { '2026-01-01': { updatedAt: '2026-06-01T00:00:00Z' } }) === 123456);
      ok('…an older backup counts as its newest day or time block', backupTime(undefined, { a: { updatedAt: '2026-06-01T00:00:00Z' }, b: null }, [{ upd: Date.parse('2026-07-01T00:00:00Z') }]) === Date.parse('2026-07-01T00:00:00Z'));
      ok('…and one with neither as very old', backupTime() === 1 && backupTime('x', 'junk', 'junk') === 1);
      ok('_at is a backup section that exportData writes and restore reads', BACKUP_EXTRA.includes('_at') && BACKUP_EXTRA.includes('_stamps'));
      // review 5, pass 2: a backup carries each item's own change time, and restores at it
      localStorage.setItem('dp.fintx', '[]'); localStorage.removeItem('dp.listAt');
      const fresh2 = listIds(['fintx']);
      localStorage.setItem('dp.fintx', JSON.stringify([{ id: 'p', n: 'old copy, exported by a phone that had not pulled' }, { id: 'q', n: 'q' }]));
      listRestored(fresh2, now - 1000, { at: { fintx: { p: now - 7 * day } } });   // the file is fresh, the item in it is a week old
      const r2 = listMeta('dp.listAt').fintx || {};
      ok('an item is restored at the time it last changed, from the backup\'s own stamps', r2.p === now - 7 * day && r2.q === now - 1000, r2);
      m = mergeList(finTx(), [{ id: 'p', n: 'edited on the other phone, before the file was exported' }, { id: 'q', n: 'q' }], r2, { p: now - 3600000, q: now - 1000 }, {}, {}, false);
      ok('…so an edit made elsewhere after that, even before the file, wins', /edited on the other phone/.test(m.list.find(x => x.id === 'p').n));
      ok('a restore overrides a delete record this phone holds, so the person gets back what they asked for', (() => { localStorage.setItem('dp.listDel', JSON.stringify({ fintx: { p: now - 500 } })); listRestored(fresh2, now - 1000, { at: { fintx: { p: now - 7 * day } } }); const a = listMeta('dp.listAt').fintx; return a.p === now - 499 && !(listMeta('dp.listDel').fintx || {}).p; })());
      // #2: a delete made on a phone still on an older app version must not come back
      localStorage.setItem('dp.notes', JSON.stringify([{ id: 'keep', text: 'k' }, { id: 'x', text: 'gone on the old phone' }]));
      localStorage.setItem('dp.listAt', JSON.stringify({ notes: { keep: now - 9000, x: now - 9000 } })); localStorage.removeItem('dp.listDel');
      localStorage.setItem('dp.touched', String(now - 9000));
      applyRemoteState({ touched: now - 100, notes: [{ id: 'keep', text: 'k' }] });   // the v252 phone's save: no listAt
      const oa = listMeta('dp.listAt').notes || {}, od = listMeta('dp.listDel').notes || {};
      ok('a list adopted whole from an older app drops what that save lacks, with no delete record and no stamp', ids(DB.notes()) === 'keep' && !('x' in od) && !('x' in oa), { oa, od });
      m = mergeList(DB.notes(), [{ id: 'keep', text: 'k' }, { id: 'x', text: 'gone on the old phone' }], oa, { keep: now - 9000, x: now - 9000 }, od, {}, true);
      ok('…so the other v253 phone brings it back (a resurrected delete beats a lost addition)', ids(m.list) === 'keep,x', ids(m.list));
      localStorage.setItem('dp.notes', JSON.stringify([{ id: 'keep', text: 'k' }, { id: 'new', text: 'added after the old phone saved' }]));
      localStorage.setItem('dp.listAt', JSON.stringify({ notes: { keep: now - 9000, new: now - 60 } })); localStorage.setItem('dp.touched', String(now - 9000));
      applyRemoteState({ touched: now - 100, notes: [{ id: 'keep', text: 'k' }] });
      ok('…but an item stamped after that save is kept: the old phone cannot have seen it', ids(DB.notes()) === 'keep,new' && (listMeta('dp.listAt').notes || {}).new === now - 60, ids(DB.notes()));
      localStorage.setItem('dp.touched', String(now - 9000));   // the push the pull just made bumped it
      applyRemoteState({ touched: now - 50, notes: [{ id: 'keep', text: 'k, edited on the old phone' }] });
      ok('…and an item it changed is stamped at that save', (listMeta('dp.listAt').notes || {}).keep === now - 50 && DB.notes()[0].text === 'k, edited on the old phone');
      // #4: one bad day must not abort the whole pull
      let threw = null; try { mergeHabits({ habits: 'yes', updatedAt: 'x' }, { habits: { workout: true }, habitsAt: 'no' }); } catch (e) { threw = e; }
      ok('a day whose habits is not an object merges as having none, rather than throwing', !threw && mergeHabits({ habits: 'yes' }, { habits: { workout: true } }).habits.workout === true, threw && threw.message);
      // #5: time-block delete records older than the window expire in the merge too
      localStorage.setItem('dp.timelog', '[]'); localStorage.setItem('dp.timelogDel', JSON.stringify({ old: now - 200 * day, young: now - day }));
      localStorage.setItem('dp.touched', String(now));
      sent.length = 0;
      applyRemoteState({ touched: now + 5, timelog: [], timelogDel: { old: now - 200 * day, young: now - day, older: now - 300 * day }, listAt: {}, listDel: {} });
      const td = timelogDels();
      ok('a 200-day-old time-block delete record is dropped in the merge, a young one kept', !('old' in td) && !('older' in td) && td.young === now - day, td);
      ok('…without a push to put it back', !sent.some(x => x.type === 'state'), sent.length);
      const savers = { tasks: DB.saveTasks, notes: DB.saveNotes, plans: DB.savePlans, projects: DB.saveProjects, reminders: DB.saveReminders, exercises: DB.saveExercises, timeacts: DB.saveTimeacts, events: DB.saveEvents, docs: DB.saveDocs, timebox: DB.saveTimebox, goals: saveGoals, finaccts: finSaveAccts, fintx: finSaveTx, finmarks: finSaveMarks,
        meals: mealSavePlan, meallib: mealSaveLib, mealshop: mealSaveShop, chapters: chSave, thoughts: rtSave, mirror: mirrorSave, compass: compassSave };
      ok('every list in the sync is saved through listSave', LIST_SYNC.every(k => savers[k] && savers[k].toString().includes("listSave('dp." + k + "'")), LIST_SYNC.filter(k => !(savers[k] && savers[k].toString().includes("listSave('dp." + k + "'"))));
    } finally {
      window.fetch = fSnap; window.toast = tSnap; clearTimeout(pushTimer); _pushPending = null;
      keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
    }
  })();

  // ---- plans sync step by step: a tick on each phone both survive ----
  (function () {
    const keys = ['dp.plans', 'dp.listAt', 'dp.listDel', 'dp.touched', 'dp.settings', 'dp.entries', 'dp.timelog', 'dp.timelogDel'];
    const snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const fSnap = window.fetch, sent = [];
    window.fetch = (u, o) => { try { sent.push(JSON.parse(o.body)); } catch (e) {} return Promise.resolve({ ok: true }); };
    const tSnap = window.toast; window.toast = () => {};
    const cSnap = window.confirm; window.confirm = () => true;
    const cpSnap = curPlan;
    const at = () => listMeta('dp.listAt'), dl = () => listMeta('dp.listDel');
    const dig = (o, ...ks) => ks.reduce((x, k) => x == null ? undefined : x[k], o);   // a missing level reads as undefined, not a throw
    const step = (id, done, text) => ({ id, text: text || id, done: !!done, color: '', created: '2026-01-01' });
    const plan = (items, extra) => Object.assign({ id: 'p1', name: 'Trip', color: '', created: '2026-01-01', items }, extra || {});
    const P = () => DB.plans().find(p => p.id === 'p1') || {};
    const its = () => (P().items || []).map(i => i.id + (i.done ? '+' : '')).join(',');
    const seed = (items, listAt, listDel) => {
      localStorage.setItem('dp.plans', JSON.stringify([plan(items)]));
      localStorage.setItem('dp.listAt', JSON.stringify(listAt || {})); localStorage.setItem('dp.listDel', JSON.stringify(listDel || {}));
    };
    const open = () => { show('plans'); curPlan = 'p1'; renderPlans(); };
    const tap = sel => { const el = document.querySelector(sel); if (el) el.click(); return !!el; };
    const pull = (plans, listAt, listDel, extra) => applyRemoteState(Object.assign({ touched: Date.now() + 5000, plans, listAt, listDel: listDel || {}, entries: {}, timelog: [], timelogDel: {} }, extra || {}));
    try {
      // what each save records
      seed([step('i1'), step('i2'), step('i3')], { plans: { p1: 1000 } });
      open();
      ok('(the plan is open)', tap('[data-planitem-toggle="i1"]'));
      let A = at();
      ok('ticking a step stamps that step', A.planItems && dig(A, 'planItems', 'p1', 'i1') > 1000, A.planItems);
      ok('…the steps it did not change keep the plan\'s earlier stamp', dig(A, 'planItems', 'p1', 'i2') === 1000 && dig(A, 'planItems', 'p1', 'i3') === 1000);
      ok('…and so do the plan\'s own fields', dig(A, 'planFields', 'p1') === 1000);
      ok('…while the whole-plan stamp still moves (older app versions merge by it)', dig(A, 'plans', 'p1') > 1000);
      ok('…and no delete records appear', !('planItems' in dl()), dl());
      const tTick = dig(A, 'planItems', 'p1', 'i1');
      const nm = document.querySelector('[data-planname="p1"]');
      if (nm) { nm.value = 'Trip to Goa'; nm.dispatchEvent(new Event('input', { bubbles: true })); }
      ok('renaming a plan stamps its fields, and no step', !!nm && P().name === 'Trip to Goa' && dig(at(), 'planFields', 'p1') >= tTick && dig(at(), 'planItems', 'p1', 'i2') === 1000);
      open(); tap('[data-planitem-del="i3"]');
      ok('deleting a step records when', (dl().planItems || {}).p1 && dig(dl(), 'planItems', 'p1', 'i3') >= tTick && !('i3' in (dig(at(), 'planItems', 'p1') || {})), dl());
      open(); tap('[data-planitem-toggle="i2"]'); open(); tap('#plan-clear-done');
      ok('"Clear completed" records each step it removed', its() === '' && dig(dl(), 'planItems', 'p1', 'i1') >= tTick && dig(dl(), 'planItems', 'p1', 'i2') >= tTick, its());
      open(); const inp = document.getElementById('plan-item-input'); if (inp) inp.value = 'Book hotel'; tap('#plan-item-add-btn');
      const added = (P().items || [])[0];
      ok('adding a step stamps it', !!added && dig(at(), 'planItems', 'p1', added.id) >= tTick);
      const A0 = at(); A0.planItems = A0.planItems || {}; A0.planItems.p1 = A0.planItems.p1 || {}; A0.planFields = A0.planFields || {}; A0.planItems.p1[added.id] = 7; A0.planFields.p1 = 7; localStorage.setItem('dp.listAt', JSON.stringify(A0));
      open(); setColor(added.id, 'red');
      ok('colouring a step stamps it, not the plan\'s fields', P().items[0].color === 'red' && dig(at(), 'planFields', 'p1') === 7 && dig(at(), 'planItems', 'p1', added.id) > 7, at());
      seed([step('i1')], {}, { planItems: { p1: { old: Date.now() - 91 * 864e5 } } });
      open(); tap('[data-planitem-toggle="i1"]');
      ok('a plan with no stamp at all: its fields are marked as not yet changed (0)', dig(at(), 'planFields', 'p1') === 0 && dig(at(), 'planItems', 'p1', 'i1') > 0, at());
      ok('delete records older than 90 days are dropped', !(dl().planItems || {}).p1);
      localStorage.setItem('dp.listDel', JSON.stringify({ planItems: { p1: { i9: Date.now() - 1000 } } }));
      DB.savePlans([plan([step('i1', true), step('i9')])]);
      ok('a step saved again under a deleted id loses its delete record', !(dl().planItems || {}).p1 && dig(at(), 'planItems', 'p1', 'i9') > 0, dl());
      DB.savePlans([plan([step('i1', true), step('i9')]), { id: 'p2', name: 'New', items: [step('j1')] }]);
      ok('a new plan stamps its fields and every step', dig(at(), 'planFields', 'p2') > 0 && dig(at(), 'planItems', 'p2', 'j1') > 0);
      show('plans'); curPlan = null; renderPlans(); tap('[data-delplan="p2"]');
      ok('deleting a plan drops its steps\' stamps (its own delete record covers them)', !DB.plans().some(p => p.id === 'p2') && !((at().planItems || {}).p2) && !('p2' in (at().planFields || {})) && !!dig(dl(), 'plans', 'p2'));

      // the merge, directly: a tick on each phone
      const st = DB.settings(); st.syncUrl = 'https://example.invalid/exec'; DB.saveSettings(st);
      const now = Date.now();
      localStorage.setItem('dp.entries', '{}'); localStorage.setItem('dp.timelog', '[]'); localStorage.setItem('dp.timelogDel', '{}');
      seed([step('i1'), step('i2'), step('i3')], { plans: { p1: 1000 } });
      open(); tap('[data-planitem-toggle="i1"]');   // ticked here
      const tA = dig(at(), 'planItems', 'p1', 'i1');
      localStorage.setItem('dp.touched', String(tA));
      pull([plan([step('i1'), step('i2', true), step('i3')])],
        { plans: { p1: tA + 5 }, planFields: { p1: 1000 }, planItems: { p1: { i1: 1000, i2: tA + 5, i3: 1000 } } });
      ok('a step ticked on each phone: both ticks survive', its() === 'i1+,i2+,i3', its());
      ok('…and both stamps are kept', dig(at(), 'planItems', 'p1', 'i1') === tA && dig(at(), 'planItems', 'p1', 'i2') === tA + 5, at().planItems);
      // un-tick here, the other phone still has the tick (older)
      open(); tap('[data-planitem-toggle="i1"]');
      const tU = dig(at(), 'planItems', 'p1', 'i1');
      pull([plan([step('i1', true), step('i2', true), step('i3')])],
        { plans: { p1: tA + 5 }, planFields: { p1: 1000 }, planItems: { p1: { i1: tA, i2: tA + 5, i3: 1000 } } });
      ok('an un-tick here survives the other phone\'s older tick', its() === 'i1,i2+,i3', its());
      pull([plan([step('i1'), step('i2'), step('i3')])],
        { plans: { p1: tU + 50 }, planFields: { p1: 1000 }, planItems: { p1: { i1: tU, i2: tU + 50, i3: 1000 } } });
      ok('…and an un-tick there arrives here', its() === 'i1,i2,i3', its());
      // a rename on one phone, a tick on the other
      seed([step('i1'), step('i2')], { plans: { p1: now - 500 }, planFields: { p1: now - 400 }, planItems: { p1: { i1: 1000, i2: 1000 } } });
      localStorage.setItem('dp.plans', JSON.stringify([plan([step('i1'), step('i2')], { name: 'Renamed here' })]));
      pull([plan([step('i1', true), step('i2')])], { plans: { p1: now }, planFields: { p1: 1000 }, planItems: { p1: { i1: now, i2: 1000 } } });
      ok('a rename here survives the other phone\'s later tick', P().name === 'Renamed here' && its() === 'i1+,i2', [P().name, its()]);
      pull([plan([step('i1', true), step('i2')], { name: 'Renamed there' })], { plans: { p1: now + 9 }, planFields: { p1: now + 9 }, planItems: { p1: { i1: now, i2: 1000 } } });
      ok('…and a later rename there wins', P().name === 'Renamed there');
      // delete beats an older edit
      seed([step('i1'), step('i2')], { plans: { p1: 1000 }, planFields: { p1: 1000 }, planItems: { p1: { i1: 1000, i2: 1000 } } });
      open(); tap('[data-planitem-del="i2"]');
      const tD = dig(dl(), 'planItems', 'p1', 'i2');
      pull([plan([step('i1'), step('i2', false, 'edited there')])], { plans: { p1: tD - 10 }, planFields: { p1: 1000 }, planItems: { p1: { i1: 1000, i2: tD - 10 } } });
      ok('a step deleted here is not brought back by the other phone\'s older edit', its() === 'i1', its());
      pull([plan([step('i1'), step('i2', false, 'edited later')])], { plans: { p1: tD + 10 }, planFields: { p1: 1000 }, planItems: { p1: { i1: 1000, i2: tD + 10 } } });
      ok('…but an edit made after the delete brings it back', its() === 'i1,i2' && P().items[1].text === 'edited later', its());
      pull([plan([step('i1')])], { plans: { p1: tD + 20 }, planFields: { p1: 1000 }, planItems: { p1: { i1: 1000 } } }, { planItems: { p1: { i2: tD + 20 } } });
      ok('a step deleted there goes here too', its() === 'i1', its());
      // an older app version (v253): its whole-plan stamp stands for every step
      seed([step('i1'), step('i2'), step('i3')], { plans: { p1: now - 900 }, planFields: { p1: 1000 }, planItems: { p1: { i1: now - 900, i2: 1000, i3: 1000 } } });
      localStorage.setItem('dp.plans', JSON.stringify([plan([step('i1', true), step('i2'), step('i3')])]));
      pull([plan([step('i1'), step('i2', true)], { name: 'Theirs' })], { plans: { p1: now - 100 } });
      ok('a newer plan from an older app version wins whole, as before', its() === 'i1,i2+' && P().name === 'Theirs', [its(), P().name]);
      ok('…and its stamp now stands for each of its steps here', dig(at(), 'planItems', 'p1', 'i1') === now - 100 && dig(dl(), 'planItems', 'p1', 'i3') === now - 100, [at().planItems, dl().planItems]);
      seed([step('i1'), step('i2'), step('i3')], { plans: { p1: now - 50 }, planFields: { p1: 1000 }, planItems: { p1: { i1: now - 50, i2: 1000, i3: 1000 } } });
      localStorage.setItem('dp.plans', JSON.stringify([plan([step('i1', true), step('i2'), step('i3')])]));
      pull([plan([step('i1'), step('i2', true), step('i3')])], { plans: { p1: now - 100 } });
      ok('…an older one keeps this phone\'s later tick, and takes its own', its() === 'i1+,i2+,i3', its());
      seed([step('i1')], { plans: { p1: now - 900 } });
      pull([plan([step('i1', true), step('i2')])], { plans: { p1: now - 100 } });
      ok('two phones without step stamps: the newer whole plan, as before', its() === 'i1+,i2' && dig(at(), 'planFields', 'p1') === now - 100, [its(), at()]);
      seed([step('i1')], { planFields: { p1: 0 } });
      localStorage.setItem('dp.plans', JSON.stringify([plan([step('i1')], { name: 'A' })]));
      localStorage.setItem('dp.touched', String(now + 1e6));
      pull([plan([step('i1', true)], { name: 'B' })], { plans: { p1: now }, planFields: { p1: 0 } }, {}, { touched: now });
      ok('steps and fields neither phone stamped follow the plan changed last, not the state saved last', its() === 'i1+' && P().name === 'B', [its(), P().name]);
      seed([step('i1')], { plans: { p1: now - 900 } });
      localStorage.setItem('dp.touched', String(now));
      applyRemoteState({ touched: now + 30, plans: [plan([step('i9')])] });
      ok('a state from before item stamps (no listAt) still replaces the list', its() === 'i9', its());
      // a plan only the other phone has: its step stamps come with it — unless it has none
      seed([step('i1')], { plans: { p1: 1000, p6: 1000 }, planFields: { p1: 1000, p6: 1000 }, planItems: { p1: { i1: 1000 }, p6: { q1: 1000 } } });
      localStorage.setItem('dp.plans', JSON.stringify([plan([step('i1')]), { id: 'p6', name: 'Mine', items: [step('q1')] }]));
      pull([plan([step('i1')]), { id: 'p3', name: 'Theirs', items: [step('k1')] }, { id: 'p4', name: 'Old', items: [step('m1')] }],
        { plans: { p1: 1000, p3: now, p4: now }, planFields: { p1: 1000, p3: now }, planItems: { p1: { i1: 1000 }, p3: { k1: now } } }, { planItems: { p3: { k0: now } } });
      ok('a plan that arrives brings its step stamps and delete records', dig(at(), 'planItems', 'p3', 'k1') === now && dig(at(), 'planFields', 'p3') === now && dig(dl(), 'planItems', 'p3', 'k0') === now);
      ok('…and one with none stays without (its whole-plan stamp stands for them)', !('p4' in (dig(at(), 'planFields') || {})) && !(at().planItems || {}).p4);
      ok('a plan only this phone has keeps its step stamps', dig(at(), 'planItems', 'p6', 'q1') === 1000 && dig(at(), 'planFields', 'p6') === 1000);
      // pushes: none when nothing differs, one when the Sheet lacks a delete record
      seed([step('i1'), step('i2')], { plans: { p1: 1000 }, planFields: { p1: 1000 }, planItems: { p1: { i1: 1000, i2: 1000 } } }, { planItems: { p1: { i0: now } } });
      localStorage.setItem('dp.touched', String(now + 100)); clearTimeout(pushTimer); _pushPending = null; sent.length = 0;
      applyRemoteState({ touched: now + 100, plans: DB.plans(), listAt: at(), listDel: dl(), entries: {}, timelog: [], timelogDel: {} });
      ok('a pull of an identical state (steps and all) sends nothing', !sent.some(x => x.type === 'state'), sent.length);
      applyRemoteState({ touched: now + 100, plans: DB.plans(), listAt: at(), listDel: {}, entries: {}, timelog: [], timelogDel: {} });
      ok('a pull whose Sheet lacks a deleted step\'s record sends ours', sent.some(x => x.type === 'state' && x.listDel.planItems && x.listDel.planItems.p1.i0 === now));
      // restore
      seed([step('i1', true), step('i2')], { plans: { p1: now }, planFields: { p1: now }, planItems: { p1: { i1: now, i2: now } } }, { planItems: { p1: { i9: now - 5, i8: now - 5 } } });
      const before = listIds(['plans']);
      localStorage.setItem('dp.plans', JSON.stringify([plan([step('i1'), step('i9')]), { id: 'p5', name: 'Back', items: [step('n1')] }]));
      listRestored(before, now - 3000);   // a backup taken 3 s ago
      A = at(); const D = dl();
      ok('restore: a step it brings back is stamped at the backup\'s time and its delete record goes', dig(A, 'planItems', 'p1', 'i9') === now - 3000 && !('i9' in (dig(D, 'planItems', 'p1') || {})) && dig(D, 'planItems', 'p1', 'i8') === now - 5, [A.planItems, D.planItems]);
      ok('…a rolled-back step and the plan\'s fields lose their stamps', !('i1' in (dig(A, 'planItems', 'p1') || {})) && dig(A, 'planFields', 'p1') === 0);
      ok('…and a plan it brings back whole is left to its new whole-plan stamp, the backup\'s time', dig(A, 'plans', 'p5') === now - 3000 && !('p5' in (dig(A, 'planFields') || {})) && !(dig(A, 'planItems', 'p5')));
    } finally {
      window.fetch = fSnap; window.toast = tSnap; window.confirm = cSnap; curPlan = cpSnap; clearTimeout(pushTimer); _pushPending = null;
      keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
      navigateTo('today');
    }
  })();

  // ---- gym days sync tick by tick: un-ticks and log edits propagate ----
  (function () {
    const keys = ['dp.gym', 'dp.gymAt', 'dp.entries', 'dp.touched', 'dp.settings', 'dp.timelog', 'dp.timelogDel'];
    const snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const fSnap = window.fetch, sent = [];
    window.fetch = (u, o) => { try { sent.push(JSON.parse(o.body)); } catch (e) {} return Promise.resolve({ ok: true }); };
    const tSnap = window.toast; window.toast = () => {};
    const gdSnap = gymDate, gidSnap = gymDayId, gvSnap = gymView;
    const GA = () => listMeta('dp.gymAt');
    const dig = (o, ...ks) => ks.reduce((x, k) => x == null ? undefined : x[k], o);
    const D = '2026-01-05';
    const day = (done, log) => ({ [D]: { done: done || {}, log: log || {} } });
    try {
      // gymMerge, directly: (local, remote, local stamps, remote stamps, when the remote state was saved)
      let m = gymMerge(day({ a: false }), day({ a: true }), { [D]: { done: { a: 200 } } }, { [D]: { done: { a: 100 } } }, 1);
      ok('gym: a newer un-tick beats an older tick', dig(m.gym, D, 'done', 'a') === false && dig(m.at, D, 'done', 'a') === 200, m);
      m = gymMerge(day({ a: true }), day({ a: false }), { [D]: { done: { a: 100 } } }, { [D]: { done: { a: 200 } } }, 1);
      ok('gym: …and an un-tick on the other phone arrives', dig(m.gym, D, 'done', 'a') === false && dig(m.at, D, 'done', 'a') === 200);
      m = gymMerge(day({ a: false }), day({ a: true }), { [D]: { done: { a: 100 } } }, {}, 1);
      ok('gym: an un-tick beats a tick older than the stamps', dig(m.gym, D, 'done', 'a') === false);
      m = gymMerge(day({ a: true }), day({}), { [D]: { done: { a: 100 } } }, {}, 1);
      ok('gym: a side that never touched an exercise has no say about it', dig(m.gym, D, 'done', 'a') === true);
      m = gymMerge(day({ a: false, b: true }, { x: '' }), day({ a: true, c: true }, { x: '3x10', y: '2x5' }), {}, {}, 1);
      ok('gym: what neither phone has stamped still merges as a union', dig(m.gym, D, 'done', 'a') === true && dig(m.gym, D, 'done', 'b') === true && dig(m.gym, D, 'done', 'c') === true && dig(m.gym, D, 'log', 'x') === '3x10' && dig(m.gym, D, 'log', 'y') === '2x5' && !Object.keys(m.at).length, m);
      m = gymMerge(day({}, { x: '3x12' }), day({}, { x: '3x10' }), { [D]: { log: { x: 300 } } }, { [D]: { log: { x: 200 } } }, 1);
      ok('gym: a newer log edit here is kept', dig(m.gym, D, 'log', 'x') === '3x12');
      m = gymMerge(day({}, { x: '3x10' }), day({}, { x: '3x12' }), { [D]: { log: { x: 200 } } }, { [D]: { log: { x: 300 } } }, 1);
      ok('gym: …and a newer one there arrives', dig(m.gym, D, 'log', 'x') === '3x12' && dig(m.at, D, 'log', 'x') === 300);
      m = gymMerge(day({}, { x: '' }), day({}, { x: '3x10' }), { [D]: { log: { x: 300 } } }, { [D]: { log: { x: 200 } } }, 1);
      ok('gym: a cleared log stays cleared', dig(m.gym, D, 'log', 'x') === '');
      m = gymMerge(day({ a: false }), day({ a: true }), { [D]: { done: { a: 100 } } }, { [D]: { done: { a: 100 } } }, 1);
      ok('gym: a tie keeps the tick rather than a gap', dig(m.gym, D, 'done', 'a') === true);
      m = gymMerge(day({}), { '2026-01-06': { done: { z: true }, log: {} } }, {}, { '2026-01-06': { done: { z: 50 } } }, 1);
      ok('gym: a day only the other phone has arrives with its stamps', dig(m.gym, '2026-01-06', 'done', 'z') === true && dig(m.at, '2026-01-06', 'done', 'z') === 50 && D in m.gym);
      m = gymMerge(day({}), day({ a: false }), {}, {}, 1);
      ok('gym: an unticked exercise the other phone holds is kept (or the two would send it back and forth)', dig(m.gym, D, 'done', 'a') === false);
      m = gymMerge({ [D]: { done: { a: true }, note: 'x' } }, { [D]: { done: { a: true } } }, {}, {}, 1);
      ok('gym: a day keeps what it holds and gets nothing it did not have', !('log' in (m.gym[D] || {})) && dig(m.gym, D, 'note') === 'x', m.gym[D]);
      // a state from an older app version (no gymAt): the union, as before…
      m = gymMerge(day({ a: false }, { x: '3x12' }), day({ a: true, c: true }, { x: '3x10' }), { [D]: { done: { a: 100 }, log: { x: 100 } } }, undefined, 500);
      ok('gym: an older app version\'s tick still arrives (the union, as before)', dig(m.gym, D, 'done', 'a') === true && dig(m.gym, D, 'done', 'c') === true, m);
      ok('gym: …stamped with when that state was saved', dig(m.at, D, 'done', 'a') === 500 && dig(m.at, D, 'done', 'c') === 500);
      ok('gym: …and the union never overwrites a log here', dig(m.gym, D, 'log', 'x') === '3x12' && dig(m.at, D, 'log', 'x') === 100);
      m = gymMerge(day({ a: false }), day({ a: true }), { [D]: { done: { a: 900 } } }, undefined, 500);
      ok('gym: …but an un-tick made after that state was saved stays', dig(m.gym, D, 'done', 'a') === false && dig(m.at, D, 'done', 'a') === 900);

      // writers stamp: putGymDay, saveGym, the Gym screen (tick, typed log, Save)
      localStorage.setItem('dp.gymAt', '{}');
      const T0 = todayStr(), Y = addDays(T0, -1);
      const day0 = gymDays()[0], ex = cookedDayEx(day0), k1 = dkey(day0.id, ex[0].id), k2 = dkey(day0.id, ex[1].id);
      localStorage.setItem('dp.gym', JSON.stringify({ [T0]: { done: { [k1]: true }, log: {} } }));
      DB.putGymDay(Y, { done: { [k1]: true }, log: {} });
      ok('putGymDay stamps what it changed', GA()[Y] && dig(GA(), Y, 'done', k1) > 0 && !GA()[T0], GA());
      const g = DB.gym(); g[Y].log[k1] = '5 km'; DB.saveGym(g);
      ok('saveGym stamps what changed, and nothing else', dig(GA(), Y, 'log', k1) > 0 && Object.keys(dig(GA(), Y, 'done') || {}).length === 1 && !GA()[T0]);
      const tY = dig(GA(), Y, 'done', k1);
      DB.saveGym(DB.gym());
      ok('saving it unchanged stamps nothing new', dig(GA(), Y, 'done', k1) === tY);
      gymDate = T0; show('gym'); gymDayId = day0.id; gymView = 'day'; renderGym();
      const tg = document.querySelector(`#s-gym [data-ex-toggle="${ex[0].id}"]`);
      if (tg) tg.click();
      ok('un-ticking on the Gym screen stamps it', !!tg && DB.gymDay(T0).done[k1] === false && dig(GA(), T0, 'done', k1) > 0, GA()[T0]);
      const tU = dig(GA(), T0, 'done', k1);
      const stT = window.setTimeout; let due = null;
      window.setTimeout = (f, ms) => { if (ms === 700) due = f; return stT(() => {}, 0); };
      const lg0 = document.querySelector(`#s-gym [data-ex-log="${ex[2].id}"]`);
      if (lg0) { lg0.value = 'warm-up'; lg0.dispatchEvent(new Event('input', { bubbles: true })); }
      window.setTimeout = stT;
      if (due) due();
      ok('a typed log is saved, and stamped, when its debounce runs out', !!due && DB.gymDay(T0).log[dkey(day0.id, ex[2].id)] === 'warm-up' && dig(GA(), T0, 'log', dkey(day0.id, ex[2].id)) > 0 && !_gymPending);
      const lg = document.querySelector(`#s-gym [data-ex-log="${ex[1].id}"]`);
      if (lg) { lg.value = '3 x 12'; lg.dispatchEvent(new Event('input', { bubbles: true })); }
      ok('(typing waits out its debounce)', !!lg && !!_gymPending && !DB.gymDay(T0).log[k2]);
      // a pull lands mid-typing: the typing is saved first, the other phone's newer tick arrives, nothing is undone after
      const st = DB.settings(); st.syncUrl = 'https://example.invalid/exec'; DB.saveSettings(st);
      localStorage.setItem('dp.entries', '{}'); localStorage.setItem('dp.timelog', '[]'); localStorage.setItem('dp.timelogDel', '{}');
      const k3 = dkey(day0.id, ex[2].id), later = Date.now() + 1000;
      applyRemoteState({ touched: Date.now() + 5000, gym: { [T0]: { done: { [k1]: true, [k3]: true }, log: {} } }, gymAt: { [T0]: { done: { [k3]: later } } }, entries: {}, timelog: [], timelogDel: {} });
      ok('a pull mid-typing saves the typed log first, stamped', DB.gymDay(T0).log[k2] === '3 x 12' && dig(GA(), T0, 'log', k2) > 0 && !_gymPending);
      ok('…the other phone\'s older tick does not undo the un-tick here', DB.gymDay(T0).done[k1] === false && dig(GA(), T0, 'done', k1) === tU);
      ok('…and its newer tick arrives', DB.gymDay(T0).done[k3] === true && dig(GA(), T0, 'done', k3) === later);
      flushGymSave();
      ok('…and no late save writes the old day back over it', DB.gymDay(T0).done[k3] === true && dig(GA(), T0, 'done', k3) === later);
      gymDayId = day0.id; gymView = 'day'; renderGym();
      const lg2 = document.querySelector(`#s-gym [data-ex-log="${ex[1].id}"]`);
      if (lg2) { lg2.value = '3 x 15'; lg2.dispatchEvent(new Event('input', { bubbles: true })); }
      window.dispatchEvent(new Event('pagehide'));
      ok('hiding the app saves typing still waiting in the Gym', DB.gymDay(T0).log[k2] === '3 x 15' && !_gymPending);
      gymDate = Y; openGym(); gymDayId = day0.id; gymView = 'day'; renderGym();
      const lg3 = document.querySelector(`#s-gym [data-ex-log="${ex[1].id}"]`);
      if (lg3) { lg3.value = 'day Y'; lg3.dispatchEvent(new Event('input', { bubbles: true })); }
      gymDate = T0; openGym();
      ok('switching day mid-typing saves the typing to the day it was typed on', DB.gymDay(Y).log[k2] === 'day Y' && DB.gymDay(T0).log[k2] === '3 x 15' && !_gymPending);
      // pushes: what goes up, and when
      sent.length = 0; pushState(true);
      ok('every push carries the gym stamps', sent.length && dig(sent[sent.length - 1], 'gymAt', T0, 'done', k1) === tU);
      const mine = JSON.parse(localStorage.getItem('dp.gym')), myAt = GA(), ents = () => JSON.parse(localStorage.getItem('dp.entries'));
      const reorder = o => JSON.parse(JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).reverse().reduce((x, kk) => { x[kk] = v[kk]; return x; }, {}) : v));
      localStorage.setItem('dp.touched', String(Date.now() + 9000)); clearTimeout(pushTimer); _pushPending = null; sent.length = 0;
      applyRemoteState({ touched: Date.now() + 9000, gym: reorder(mine), gymAt: reorder(myAt), entries: ents(), timelog: [], timelogDel: {} });
      ok('a pull of the same gym days and stamps (keys in another order) sends nothing', !sent.some(x => x.type === 'state') && localStorage.getItem('dp.gym') === JSON.stringify(mine), sent.length);
      applyRemoteState({ touched: Date.now() + 9000, gym: mine, entries: ents(), timelog: [], timelogDel: {} });
      ok('a pull from an older app version (no stamps) sends ours back up', sent.some(x => x.type === 'state' && x.gymAt && x.gymAt[T0]));
      sent.length = 0;
      const theirs = JSON.parse(JSON.stringify(mine)); theirs[T0].done[k1] = true;
      const theirAt = JSON.parse(JSON.stringify(myAt)); theirAt[T0] = Object.assign({}, theirAt[T0]); theirAt[T0].done = Object.assign({}, theirAt[T0].done, { [k1]: tU - 1000 });
      applyRemoteState({ touched: Date.now() + 9000, gym: theirs, gymAt: theirAt, entries: ents(), timelog: [], timelogDel: {} });
      ok('a pull whose Sheet still has the old tick sends the un-tick back up', DB.gymDay(T0).done[k1] === false && sent.some(x => x.type === 'state' && dig(x, 'gym', T0, 'done', k1) === false));
      sent.length = 0;
      const extra = JSON.parse(localStorage.getItem('dp.gym')); extra['2025-12-31'] = { done: { 'x/y': true }, log: {} };
      localStorage.setItem('dp.gym', JSON.stringify(extra));
      const sheet = JSON.parse(JSON.stringify(extra)); delete sheet['2025-12-31'];
      applyRemoteState({ touched: Date.now() + 9000, gym: sheet, gymAt: GA(), entries: ents(), timelog: [], timelogDel: {} });
      ok('a pull whose Sheet lacks a gym day only this phone has sends it', sent.some(x => x.type === 'state' && x.gym['2025-12-31']));
      ok('gym stamps are not in a backup', BACKUP_EXCLUDED.includes('gymAt') && !BACKUP_KEYS.includes('gymAt'));
      ok('every gym write goes through the stamping save', DB.saveGym.toString().includes('gymStamp(') && DB.putGymDay.toString().includes('this.saveGym(') && persistGym.toString().includes('DB.putGymDay(') && importData.toString().includes('gymRestored('));
      // restore: what it brings back is new, what it rolls back is old
      const before = { [T0]: { done: { [k1]: false, [k2]: true }, log: { [k1]: 'old' } } };
      localStorage.setItem('dp.gymAt', JSON.stringify({ [T0]: { done: { [k1]: 5, [k2]: 5 }, log: { [k1]: 5 } } }));
      localStorage.setItem('dp.gym', JSON.stringify({ [T0]: { done: { [k1]: true, [k2]: true }, log: { [k1]: 'older' } }, [Y]: { done: { z: true }, log: {} } }));
      const tR = Date.now() - 2 * 864e5; gymRestored(before, tR);   // a backup taken two days ago
      const ra = GA();
      ok('restore: a tick it brings back is stamped at the backup\'s time, so a later un-tick elsewhere wins', dig(ra, T0, 'done', k1) === tR && dig(ra, Y, 'done', 'z') === tR, ra);
      ok('…an unchanged or rolled-back one loses its stamp', !(k2 in (dig(ra, T0, 'done') || {})) && !dig(ra, T0, 'log'));
    } finally {
      window.fetch = fSnap; window.toast = tSnap; clearTimeout(pushTimer); _pushPending = null;
      clearTimeout(_gymSaveTimer); _gymPending = null;
      gymDate = gdSnap; gymDayId = gidSnap; gymView = gvSnap;
      keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
      navigateTo('today');
    }
  })();

  // ---- Gym ▸ Muscle map: the recovery model behind the 3D figure (crafted days, fixed clock) ----
  (function () {
    const keys = ['dp.gym', 'dp.gymAt', 'dp.gymcfg', 'dp.gymgroups', 'dp.daycfg', 'dp.entries'];
    const snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const selSnap = _bmSel, gvSnap = gymView, gdSnap = gymDate, dtSnap = dashTab, gidSnap = gymDayId, toastSnap = window.toast;
    window.toast = () => {};
    const tap = (sel) => { const el = document.querySelector(sel); if (!el) { ok('the page has ' + sel, false); return false; } el.click(); return true; };
    const at = (d, h, m) => new Date(d + 'T' + String(h).padStart(2, '0') + ':' + String(m || 0).padStart(2, '0') + ':00').getTime();
    const NOW = at('2026-07-15', 12), HR = 3.6e6;
    try {
      localStorage.removeItem('dp.gymgroups'); localStorage.removeItem('dp.gymcfg');
      const gym = {
        '2026-07-14': { done: { 'day6/legs-0': true, 'day6/legs-1': true, 'day6/legs-4': true, 'day6/abs-0': true },
                        log: { 'day6/legs-0': '4 × 12', 'day6/legs-1': '3x10 @ 80kg', 'day6/legs-4': 'felt strong' } },
        '2026-07-12': { done: { 'day6/legs-2': true }, log: {} },
        '2026-07-07': { done: { 'day6/legs-0': true }, log: {} },
        '2026-07-11': { done: { 'day1/chest-0': true }, log: {} },
        '2026-07-13': { done: { 'day3/core-0': true }, log: {} },
        '2026-06-20': { done: { 'day4/biceps-0': true }, log: {} },
        '2026-07-15': { done: { 'day2/triceps-0': false }, log: {} },   // ticked, then un-ticked
        '2026-07-16': { done: { 'day2/triceps-1': true }, log: {} },    // a future day is not a session
      };
      const gat = {
        '2026-07-14': { done: { 'day6/legs-0': at('2026-07-14', 18), 'day6/legs-1': at('2026-07-14', 18, 5), 'day6/abs-0': at('2026-07-14', 18, 10) } },
        '2026-07-11': { done: { 'day1/chest-0': at('2026-07-13', 9) } },   // filled in two days later
        '2026-07-13': { done: { 'day3/core-0': at('2026-07-13', 8) } },
      };
      const m = bodyMapModel(NOW, gym, gat), mu = m.muscles, G = id => m.groups.find(g => g.id === id);
      ok('muscle map: every area the figure draws has a model entry', BM_MUSCLES.length === 15 && Object.keys(mu).length === 15 && m.any === true);
      // when: the tick time on the day itself; legs-4 has no stamp and the latest stamp wins
      ok('muscle map: a session counts from when it was ticked that day (18:05 → 17.9 h before noon next day)', approx((NOW - mu.quads.lastAt) / HR, 17 + 55 / 60, 1e-6), (NOW - mu.quads.lastAt) / HR);
      ok('…so legs (72 h) are recovering, at 25%', mu.quads.state === 'recovering' && approx(mu.quads.pct, (17 + 55 / 60) / 72, 1e-6) && approx((mu.quads.readyAt - NOW) / HR, 72 - 17 - 55 / 60, 1e-6), mu.quads);
      ok('…and quads, hamstrings, glutes and calves move together (a tick only says "legs")', ['hams', 'glutes', 'calves'].every(k => mu[k].state === 'recovering' && mu[k].readyAt === mu.quads.readyAt));
      ok('load: sessions in the last 7 days (not the 8-day-old one), sets only from logs that start "N ×"', mu.quads.week === 2 && G('legs').n === 3 && mu.quads.sets === 7, [mu.quads.week, G('legs').n, mu.quads.sets]);
      ok('a day filled in later counts from its midday, not from when it was typed', mu.chest.lastAt === at('2026-07-11', 12) && mu.chest.state === 'ready', [mu.chest.lastAt, mu.chest.state]);
      ok('14+ days without training reads as rested (grey), never as ready', mu.biceps.state === 'rest' && bmColor(mu.biceps) === '#94a3b8' && /not trained for 25 days/.test(bmReadyText(mu.biceps, NOW)), [mu.biceps.state, bmReadyText(mu.biceps, NOW)]);
      ok('an un-ticked exercise and a future day are not sessions', mu.triceps.state === 'never' && bmColor(mu.triceps) === null && G('triceps').n === 0, mu.triceps);
      ok('never trained: no colour, so the figure shows its own faint tone', mu.delts.state === 'never' && mu.traps.state === 'never' && bmColor(mu.delts) === null, [mu.delts.state, mu.traps.state]);
      // two groups feed one area: the one that needs longer decides
      ok('abs: trained by Abs (24 h, yesterday 18:10) and Core (36 h, 2 days ago) → Abs decides: ready in ~6.2 h',
        mu.abs.state === 'recovering' && approx((mu.abs.readyAt - NOW) / HR, 24 - 17 - 50 / 60, 1e-6) && mu.abs.by.join() === 'abs,core', mu.abs);
      ok('…while Core on its own (36 h after 08:00 two days ago) is already ready', G('core').state === 'ready' && mu.lowerback.state === 'ready', [G('core').state, mu.lowerback.state]);
      ok('cardio is listed but not drawn', G('cardio').muscles.length === 0 && BM_MUSCLES.every(x => !x.g.includes('cardio')));
      ok('today\'s summary names what is recovering, soonest first, and what is ready', /Recovering:<\/b> Abs \(about 6 h\), Legs &amp; Calf \(about 2½ days\)/.test(bmSummaryHTML(m)) && /Ready:<\/b> Chest, Core/.test(bmSummaryHTML(m)), bmSummaryHTML(m));
      ok('no gym days: nothing on the figure, and the card says how it fills in', (() => { const e = bodyMapModel(NOW, {}, {}); return !e.any && Object.values(e.muscles).every(x => x.state === 'never') && /Tick exercises/.test(bmSummaryHTML(e)); })());
      ok('a sloppy store (no done, junk dates) does not throw', (() => { try { const e = bodyMapModel(NOW, { x: 1, '2026-07-14': null, '2026-07-13': { done: null } }, { '2026-07-13': 5 }); return !e.any; } catch (err) { return false; } })());
      // a stamp is clamped to now (a phone clock that runs ahead)
      ok('a tick stamped in the future counts from now, never from later', bodyMapModel(NOW, { '2026-07-15': { done: { 'day1/chest-0': true } } }, { '2026-07-15': { done: { 'day1/chest-0': at('2026-07-15', 20) } } }).muscles.chest.lastAt === NOW);
      ok('the very first gym screen\'s ids (ex_squat) still count', bodyMapModel(NOW, { '2026-07-15': { done: { ex_squat: true } } }, {}).muscles.quads.state === 'recovering');

      // custom exercises and custom groups
      localStorage.setItem('dp.gymgroups', JSON.stringify([{ id: 'cg1', name: 'Glutes', emoji: '🍑', color: '#f472b6' }, { id: 'cg2', name: 'Yoga', emoji: '🧘', color: '#818cf8' }]));
      localStorage.setItem('dp.gymcfg', JSON.stringify({ ex: {}, custom: { cg1: [{ id: 'cx1', name: 'Hip thrust' }], cg2: [{ id: 'cx2', name: 'Flow' }], chest: [{ id: 'cx3', name: 'Cable fly' }] } }));
      const g2 = Object.assign({}, gym, { '2026-07-15': { done: { 'day1/cx1': true, 'day1/cx2': true, 'day1/cx3': true }, log: {} } });
      const m2 = bodyMapModel(NOW, g2, { '2026-07-15': { done: { 'day1/cx1': at('2026-07-15', 9), 'day1/cx3': at('2026-07-15', 10) } } });
      ok('a custom exercise in a built-in group trains that group', m2.muscles.chest.lastD === '2026-07-15' && approx((NOW - m2.muscles.chest.lastAt) / HR, 2, 1e-6), m2.muscles.chest);
      ok('a custom group named "Glutes" lands on the glutes, at the glutes\' 72 h', m2.muscles.glutes.by.includes('cg1') && approx((m2.muscles.glutes.readyAt - NOW) / HR, 69, 1e-6) && m2.muscles.quads.readyAt < m2.muscles.glutes.readyAt, m2.muscles.glutes);
      ok('a custom group whose name names no muscle is listed, not drawn', (() => { const y = m2.groups.find(g => g.id === 'cg2'); return y && y.n === 1 && y.muscles.length === 0 && y.state === 'other' && bmColor(y) === null; })());
      const same = (a, b) => a.length === b.length && a.every(x => b.includes(x));
      ok('names: "Lower back" is only the lower back', same(bmNameMuscles('Lower back'), ['lowerback']), bmNameMuscles('Lower back'));
      ok('names: "Back" is lats, upper and lower back', same(bmNameMuscles('Back'), ['lats', 'upperback', 'lowerback']));
      ok('names: "Chest & Triceps" is both', same(bmNameMuscles('Chest & Triceps'), ['chest', 'triceps']), bmNameMuscles('Chest & Triceps'));
      ok('names: 🦵 is the legs', same(bmNameMuscles('Leg day 🦵'), ['quads', 'hams', 'glutes', 'calves']));
      ok('names: "Push day", "Full body", "Backpack walk" say no muscle', [bmNameMuscles('Push day'), bmNameMuscles('Full body'), bmNameMuscles('Backpack walk')].every(x => !x.length));

      // words and colours
      ok('ready-in text: under an hour / about 18 h / about 2 days / about 2½ days', bmHours(0.4) === 'under an hour' && bmHours(17.6) === 'about 18 h' && bmHours(48) === 'about 2 days' && bmHours(63) === 'about 2½ days', [bmHours(0.4), bmHours(17.6), bmHours(48), bmHours(63)]);
      ok('last trained: today / yesterday / 3 days ago', bmAgo('2026-07-15', '2026-07-15') === 'today' && bmAgo('2026-07-14', '2026-07-15') === 'yesterday' && bmAgo('2026-07-12', '2026-07-15') === '3 days ago');
      ok('colours: just trained red, halfway amber, ready green', bmColor({ state: 'recovering', pct: 0 }) === '#f87171' && bmColor({ state: 'recovering', pct: 0.5 }) === '#fbbf24' && bmColor({ state: 'ready' }) === '#34d399');

      // ---- the plan and the body, joined (2026-12-10): pure parts, on the crafted days above ----
      localStorage.removeItem('dp.gymgroups'); localStorage.removeItem('dp.gymcfg'); localStorage.removeItem('dp.daycfg');
      const days = WORKOUT_DAYS.map(d => Object.assign({}, d)), D = id => days.find(d => d.id === id);
      ok('plan ↔ body: a group\'s areas, its own first (triceps before forearms, lats first for back)',
        same(bmGroupMuscles('chest'), ['chest']) && bmGroupMuscles('triceps').join() === 'triceps,forearms' && bmGroupMuscles('back')[0] === 'lats'
        && same(bmGroupMuscles('back'), ['lats', 'traps', 'upperback', 'lowerback']) && bmGroupMuscles('core').join() === 'abs,obliques,lowerback' && !bmGroupMuscles('cardio').length && !bmGroupMuscles('').length,
        [bmGroupMuscles('triceps'), bmGroupMuscles('back'), bmGroupMuscles('core')]);
      ok('…a plan day: its main group\'s areas, then its abs/sides/core group\'s, no area twice',
        (() => { const t = gymDayMuscles(D('day6')), t3 = gymDayMuscles(D('day3'));
          return t.main.join() === 'quads,glutes,hams,calves' && t.all.join() === 'quads,glutes,hams,calves,abs,obliques,lowerback'
            && t3.all.join() === 'delts,traps,abs,obliques,lowerback' && gymDayMuscles(D('day5')).all.filter(k => k === 'lowerback').length === 1; })(),
        [gymDayMuscles(D('day6')), gymDayMuscles(D('day3'))]);
      ok('…the day a date was spent on: the one with the most ticks; un-ticks and old ids do not count',
        gymDayOfDate({ done: { 'day2/x': true, 'day1/a': true, 'day1/b': true, 'day3/z': false, 'day3/y': false, ex_squat: true } }) === 'day1' && gymDayOfDate({ done: {} }) === null && gymDayOfDate(null) === null);
      const up1 = gymUpNext(days, gym, '2026-07-15');
      ok('up next: the day after the last plan day done (Day 6 → round to Day 1); an un-tick today is not a start', up1.day.id === 'day1' && !up1.started && up1.after === 'day6', up1);
      ok('…a day started on the date is the one shown, as started', (() => { const u = gymUpNext(days, Object.assign({}, gym, { '2026-07-15': { done: { 'day3/shoulder-0': true } } }), '2026-07-15'); return u.day.id === 'day3' && u.started; })());
      ok('…no gym days yet: Day 1; no plan days: nothing', gymUpNext(days, {}, '2026-07-15').day.id === 'day1' && gymUpNext([], gym, '2026-07-15') === null);
      ok('…a day since removed from the plan is skipped: the one before it decides',
        gymUpNext(days, { '2026-07-14': { done: { 'dayX/chest-0': true } }, '2026-07-12': { done: { 'day2/triceps-0': true } } }, '2026-07-15').day.id === 'day3');
      ok('last done per plan day: the latest date before the open one', (() => { const l = gymLastDone(gym, '2026-07-15'); return l.day6 === '2026-07-14' && l.day1 === '2026-07-11' && l.day3 === '2026-07-13' && l.day4 === '2026-06-20' && !l.day2; })(), gymLastDone(gym, '2026-07-15'));
      // status and hint, against the crafted model m (legs ~54 h to go, abs ~6 h, the rest ready / never / rested)
      const s1 = bmDayStatus(D('day1'), m), s6 = bmDayStatus(D('day6'), m), s2 = bmDayStatus(D('day2'), m);
      ok('day hint: one area still recovering → "Abs still recovering · about 6 h" (not a main muscle)', bmDayHint(s1) === 'Abs still recovering · about 6 h' && !s1.mainRec, [bmDayHint(s1), s1.mainRec]);
      ok('…three or more → a count and the longest wait', bmDayHint(s6) === '5 muscles still recovering · about 2½ days' && s6.mainRec && s6.rec[0].k !== 'abs', bmDayHint(s6));
      ok('…two → both names', bmDayHint({ rec: [{ name: 'Chest' }, { name: 'Lower back' }], waitH: 30 }) === 'Chest and lower back still recovering · about 30 h');
      ok('…all ready (or never trained, or rested 14+ days) → no hint', bmDayHint(s2) === '' && !s2.rec.length && s2.all.join() === 'triceps,forearms,obliques', s2);
      ok('ready instead: when a main muscle still recovers, the next day whose muscles are all ready (Day 1 has abs recovering → Day 2)', (gymReadyInstead(days, D('day6'), m) || {}).id === 'day2');
      ok('…and nothing when only a side muscle waits', gymReadyInstead(days, D('day1'), m) === null);
      ok('a muscle → the plan days that train it, with that group\'s exercises', (() => {
        const a = gymMusclePlan('abs', days), c = gymMusclePlan('chest', days), cv = gymMusclePlan('calves', days);
        return a.map(p => p.day.id + ':' + p.gid).join() === 'day1:abs,day3:core,day4:abs,day6:core' && c.length === 1 && c[0].ex[0] === 'Push Up'
          && cv.length === 1 && cv[0].name === 'Legs & Calf' && !gymMusclePlan('nope', days).length; })(), gymMusclePlan('abs', days).map(p => p.day.id + ':' + p.gid));
      ok('worked areas from ticks: un-ticks and cardio add none', gymWorkedMuscles({ 'day2/triceps-0': true, 'day2/side-0': false, 'day2/cardio-0': true }).join() === 'triceps,forearms' && !gymWorkedMuscles(null).length);
      const pc = bmPlanColors(m, s2.all);
      ok('plan colours: the day\'s own areas at least green (never trained, rested or ready); the rest only while they recover',
        pc.triceps === BM_READY && pc.forearms === BM_READY && pc.obliques === BM_READY && pc.quads === bmColor(mu.quads) && pc.abs === bmColor(mu.abs)
        && pc.delts === null && pc.biceps === null && pc.chest === null && pc.lowerback === null, pc);
      ok('…and a day\'s area that still recovers keeps its recovery colour', bmPlanColors(m, ['abs']).abs === bmColor(mu.abs) && bmColor(mu.abs) !== BM_READY);

      // ---- the Gym screen (live clock): legs ticked an hour ago today on Day 6 ----
      const T = todayStr(), hourAgo = Math.max(Date.now() - HR, new Date(T + 'T00:00:00').getTime()), $ = s => document.querySelector(s), txt = s => ($(s) || {}).textContent || '';
      localStorage.setItem('dp.gym', JSON.stringify({ [T]: { done: { 'day6/legs-0': true }, log: {} } }));
      localStorage.setItem('dp.gymAt', JSON.stringify({ [T]: { done: { 'day6/legs-0': hourAgo } } }));
      _bmSel = null; navigateTo('gym');
      ok('Gym: one top card with the body (stage, Front/Back) above the plan; no separate muscle map card', !!$('#s-gym #bm-card.gy-hero #bm-stage') && document.querySelectorAll('#s-gym [data-bm-view]').length === 2
        && document.querySelectorAll('#s-gym .bm-card').length === 1 && !!$('#s-gym #bm-card + .gy-plan') && !$('#s-gym [data-bm-group]'));
      ok('…started today: "In progress", that day, Continue with its count, and what was worked', /^In progress/.test(txt('.gy-label')) && /Day 6 · Legs & Calf/.test(txt('.gy-title'))
        && txt('#gy-start') === 'Continue workout · 1/18' && /Worked today: Quads, glutes, hamstrings and calves/.test(txt('#bm-info')), [txt('.gy-label'), txt('#gy-start'), txt('#bm-info')]);
      ok('…the figure brightens that day\'s muscles', _bmTargets.join() === 'quads,glutes,hams,calves,abs,obliques,lowerback' && bmSelMuscles().join() === _bmTargets.join());
      ok('…its areas as chips, coloured like the figure', document.querySelectorAll('#bm-info [data-bm-muscle]').length === 7 && $('#bm-info [data-bm-muscle="quads"]').classList.contains('main') && !$('#bm-info [data-bm-muscle="abs"]').classList.contains('main'));
      ok('the plan: a row per day, Today on Day 6 and Next on Day 1, each with a small figure', document.querySelectorAll('#s-gym .gy-row[data-gy-day]').length === 6
        && /Today/.test(txt('.gy-row[data-gy-day="day6"] .gy-badge')) && txt('.gy-row[data-gy-day="day1"] .gy-badge') === 'Next' && document.querySelectorAll('#s-gym .gy-row canvas[data-gy-mini]').length === 6);
      ok('…and a recovery hint on the day whose muscles still recover', /4 muscles still recovering · about/.test(txt('.gy-row[data-gy-day="day6"] .gy-hint')) && !$('.gy-row[data-gy-day="day1"] .gy-hint'), txt('.gy-row[data-gy-day="day6"] .gy-hint'));
      ok('…Edit plan is on the plan\'s card', !!$('#s-gym .gy-plan #gym-edit-plan'));
      tap('#bm-info [data-bm-muscle="quads"]');
      ok('tap a muscle: when it is ready, when it was trained, and the plan days that train it', _bmSel && _bmSel.k === 'quads' && /Quads/.test(txt('#bm-info .bm-in-h')) && /Last trained today/.test(txt('#bm-info'))
        && /Ready in about/.test(txt('#bm-info .bm-in-r')) && document.querySelectorAll('#bm-info .gy-mp[data-gy-day]').length === 1 && /Day 6 · Legs & Calf/.test(txt('#bm-info .gy-mp')) && /Free Squats, Leg Press \+3/.test(txt('#bm-info .gy-mp')), txt('#bm-info'));
      ok('…the figure brightens just that muscle', bmSelMuscles().join() === 'quads');
      tap('[data-bm-clear]');
      ok('…✕ goes back to the day\'s muscles', _bmSel === null && document.querySelectorAll('#bm-info [data-bm-muscle]').length === 7);
      bmSelect({ t: 'm', k: 'triceps' });
      ok('a never-trained muscle says so, and which day would train it', /Not trained yet/.test(txt('#bm-info .bm-in-r')) && !$('#bm-info .bm-bar') && $('#bm-info .gy-mp').dataset.gyDay === 'day2', txt('#bm-info'));
      tap('#bm-info .gy-mp[data-gy-day="day2"]');
      ok('…tapping that day opens its workout, the same figure on top with the day\'s muscles', gymView === 'day' && gymDayId === 'day2' && !!$('#s-gym .gy-now #bm-stage') && _bmTargets.join() === 'triceps,forearms,obliques'
        && document.querySelectorAll('#s-gym .gy-now .gy-chip').length === 3 && /Each tick lights up its muscles/.test(txt('.gy-now-l')) && _bmSel === null, txt('.gy-now'));
      bmSelect({ t: 'm', k: 'chest' });
      ok('…where a tap on the figure changes nothing', _bmSel === null);
      tap('[data-ex-toggle="triceps-0"]'); tap('[data-ex-toggle="triceps-1"]');
      ok('ticking lights the muscles up: they turn "just trained" on the figure and in the chips', _bmModel.muscles.triceps.state === 'recovering' && bmPlanColors(_bmModel, _bmTargets).triceps === bmColor(_bmModel.muscles.triceps)
        && bmPlanColors(_bmModel, _bmTargets).triceps !== BM_READY && $('.gy-now .gy-chip.lit') && document.querySelectorAll('.gy-now .gy-chip.lit').length === 2 && txt('.gy-now-l') === '2 of 3 muscles lit' && txt('.gy-now .big') === '2/16', [txt('.gy-now-l'), txt('.gy-now .big')]);
      tap('#gym-save');
      ok('Finish workout: back to the plan, the top card on today\'s day with its count, Next moves on', gymView === 'home' && /Day 2 · Triceps & Wrist/.test(txt('.gy-title')) && txt('#gy-start') === 'Continue workout · 2/16'
        && txt('.gy-row[data-gy-day="day3"] .gy-badge') === 'Next' && /Worked today: Triceps and forearms/.test(txt('#bm-info')) && /^In progress/.test(txt('.gy-label')), [txt('.gy-title'), txt('#gy-start'), txt('#bm-info')]);
      // the body suggests a day: chest ticked yesterday on Day 6, so Day 1 (chest) is up next but chest still recovers
      localStorage.setItem('dp.gym', JSON.stringify({ [addDays(T, -1)]: { done: { 'day6/chest-0': true }, log: {} } }));
      localStorage.setItem('dp.gymAt', '{}');
      navigateTo('gym');
      ok('up next with a main muscle still recovering: says so, and offers the next day that is ready', /^Up next/.test(txt('.gy-label')) && /Day 1 · Chest/.test(txt('.gy-title')) && txt('#gy-start') === 'Start workout'
        && /Chest still recovering · about/.test(txt('#bm-info')) && $('[data-gy-pick="day2"]') && /Or Day 2 · Triceps & Wrist: its muscles are ready/.test(txt('[data-gy-pick="day2"]')), [txt('#bm-info'), txt('.gy-alt')]);
      tap('[data-gy-pick="day2"]');
      ok('…picking it puts it on top, with the way back', /^Your pick/.test(txt('.gy-label')) && /Day 2 · Triceps & Wrist/.test(txt('.gy-title')) && _bmTargets[0] === 'triceps' && /Day 1 · Chest is next in your plan/.test(txt('[data-gy-pick=""]'))
        && txt('.gy-row[data-gy-day="day1"] .gy-badge') === 'Next');
      tap('[data-gy-pick=""]');
      ok('…and back', /^Up next/.test(txt('.gy-label')) && /Day 1 · Chest/.test(txt('.gy-title')) && _gyPick === null);
      ok('the Stats line still opens the Gym', (() => { dashTab = 'time'; navigateTo('dash'); return !!document.querySelector('#s-dash .bm-mini [data-bm-open]'); })());
      tap('[data-bm-open]');
      ok('…at its top card', document.getElementById('s-gym').classList.contains('on') && !!document.getElementById('bm-card'));
      localStorage.setItem('dp.gym', '{}');
      ok('no gym days: Stats stays quiet about it', (() => { dashTab = 'time'; navigateTo('dash'); return !document.querySelector('#s-dash .bm-mini'); })());
      navigateTo('gym');
      ok('no gym days: Day 1 up next, and the card says how the body fills in', /^Up next/.test(txt('.gy-label')) && /Day 1 · Chest/.test(txt('.gy-title')) && /Tick exercises as you go/.test(txt('#bm-info')) && !$('.gy-hint'));
    } finally {
      _bmSel = selSnap; gymView = gvSnap; gymDate = gdSnap; dashTab = dtSnap; gymDayId = gidSnap; _gyPick = null; window.toast = toastSnap;
      keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
      navigateTo('today');
    }
  })();

  // ---- v253: the Time tracker (independent review 4) ----
  (function () {
    const keys = ['dp.timelog', 'dp.timeacts', 'dp.actnames', 'dp.pausedAct', 'dp.pausedPid', 'dp.pomo', 'dp.timebox', 'dp.projects'];
    const snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const ttSnap = ttDate, selSnap = ttSelSeg, manSnap = ttShowManual;
    const tl = () => DB.timelog();
    const H = 3600000;
    try {
      localStorage.setItem('dp.timelog', '[]');
      // Stop on a project timer stops it
      startAct('pj:p1', 'p1');
      stopRunning();
      ok('Stop on a project timer stops it, without starting an untagged one', !runningSeg() && tl().length === 1 && tl()[0].pid === 'p1' && tl()[0].end != null, tl());
      // notification Pause / Resume keep the project
      localStorage.setItem('dp.timelog', '[]');
      startAct('pj:p1', 'p1'); timerAction('pause');
      ok('Pause from the notification stops the project block and remembers it', !runningSeg() && localStorage.getItem('dp.pausedPid') === 'p1');
      timerAction('resume');
      const rr = runningSeg();
      ok('…and Resume starts it again ON the project', rr && rr.act === 'pj:p1' && rr.pid === 'p1' && !localStorage.getItem('dp.pausedAct'));
      timerAction('pause'); startAct('work');
      ok('starting something in the app clears a stale pause', !localStorage.getItem('dp.pausedAct') && !localStorage.getItem('dp.pausedPid'));
      stopRunning();
      // fixing a block's time across midnight
      const d0 = new Date(); d0.setHours(0, 0, 0, 0); const D0 = d0.getTime();
      const sleepBlk = { id: 'tsS1', act: 'sleep', start: D0 - 1 * H, end: D0 + 7 * H, upd: 1 };   // 23:00 → 07:00
      localStorage.setItem('dp.timelog', JSON.stringify([sleepBlk]));
      show('time'); ttDate = todayStr(); ttSelSeg = 'tsS1';   // opening Time clears the selection
      const fix = (which, val) => { const i = document.createElement('input'); i.type = 'time'; i.dataset.segt = which; i.value = val; document.getElementById('s-time').appendChild(i); i.dispatchEvent(new Event('change', { bubbles: true })); i.remove(); };
      fix('start', '00:30');
      let sb = tl().find(s => s.id === 'tsS1');
      ok('fixing a 23:00→07:00 sleep to start at 00:30 gives 6.5 hours, not 30.5', sb.end - sb.start === 6.5 * H, (sb.end - sb.start) / H);
      localStorage.setItem('dp.timelog', JSON.stringify([{ id: 'tsS2', act: 'work', start: D0 - 2 * H, end: D0 + 0.5 * H, upd: 1 }]));   // 22:00 → 00:30
      ttSelSeg = 'tsS2'; fix('end', '23:50');
      sb = tl().find(s => s.id === 'tsS2');
      ok('fixing a 22:00→00:30 block to end at 23:50 gives 1h 50m, not 25.8 hours', Math.round((sb.end - sb.start) / 60000) === 110, (sb.end - sb.start) / H);
      // a running block's start can only move into the past
      const nowD = new Date(); const startRun = Date.now() - 20 * 60000;
      localStorage.setItem('dp.timelog', JSON.stringify([{ id: 'tsR', act: 'sleep', start: startRun, end: null, upd: 1 }]));
      ttSelSeg = 'tsR';
      const later = new Date(Date.now() + 2 * H); fix('start', String(later.getHours()).padStart(2, '0') + ':' + String(later.getMinutes()).padStart(2, '0'));
      sb = tl().find(s => s.id === 'tsR');
      ok('a running block cannot be given a start in the future', sb.start < Date.now(), new Date(sb.start).toString());
      stopRunning();
      // old data can already hold a future start (before this fix); stopping it must not go negative
      localStorage.setItem('dp.timelog', JSON.stringify([{ id: 'tsF', act: 'sleep', start: Date.now() + 3 * H, end: null, upd: 1 }]));
      stopRunning();
      ok('…and stopping it never makes a negative block', tl().every(s => s.end == null || s.end >= s.start), tl());
      ttSelSeg = null;
      // daylight saving: a day's bounds are calendar-true (25 h on 1 Nov 2026 in Los Angeles)
      const n1s = new Date(2026, 10, 1, 22).getTime(), n2 = new Date(2026, 10, 2, 0).getTime();
      localStorage.setItem('dp.timelog', JSON.stringify([{ id: 'tsD', act: 'work', start: n1s, end: n2, upd: 1 }]));
      const tot = segsForDay('2026-11-01').reduce((s, x) => s + (x.b - x.a), 0);
      ok('22:00 to midnight counts in full on a 23- or 25-hour day', tot === n2 - n1s && segsForDay('2026-11-02').length === 0, tot / H);
      ok('dayEndMs is the next day\'s midnight, not +24 h', dayEndMs('2026-11-01') === n2 && dayEndMs('2026-03-08') === new Date(2026, 2, 9).getTime());
      // manual add uses the wall clock on that date
      localStorage.setItem('dp.timelog', '[]'); ttDate = '2026-11-01'; ttShowManual = true; renderTime();
      const ma = document.getElementById('tt-m-act'), ms = document.getElementById('tt-m-start'), me = document.getElementById('tt-m-end');
      if (ma && ms && me) { ma.value = 'work'; ms.value = '09:00'; me.value = '10:00'; document.getElementById('tt-m-save').click(); }
      const mb = tl()[0] || {};
      ok('a manual 09:00–10:00 is stored as 09:00–10:00 on that date, whatever its length', mb.start === new Date(2026, 10, 1, 9).getTime() && mb.end === new Date(2026, 10, 1, 10).getTime(), [new Date(mb.start).toString(), new Date(mb.end).toString()]);
      ttShowManual = false;
      // pomodoro catch-up closes the linked block where the focus ended
      const endsAt = Date.now() - 2 * H;
      localStorage.setItem('dp.timelog', JSON.stringify([{ id: 'tsP', act: 'work', start: endsAt - 25 * 60000, end: null, upd: 1 }]));
      localStorage.setItem('dp.pomo', JSON.stringify({ cfg: Object.assign({}, POMO_DEFAULTS, { act: 'work', auto: true }), run: { phase: 'focus', endsAt, round: 1 }, done: { d: todayStr(), n: 0 } }));
      pomoAdvance(true);
      const pb = tl().find(s => s.id === 'tsP');
      ok('a focus phase that ended while away closes its tracked block at its end, not now', pb.end === endsAt, (pb.end - endsAt) / 60000);
      // "Was this <project>?" logs the project
      localStorage.setItem('dp.timelog', '[]'); ttDate = todayStr(); show('time');
      const g = document.createElement('button'); g.dataset.gapSet = (D0 + 9 * H) + ':' + (D0 + 10 * H) + ':pj:p1'; document.getElementById('s-time').appendChild(g); g.click(); g.remove();
      ok('filling a gap with a project logs the project, not an activity called "pj"', tl().length === 1 && tl()[0].act === 'pj:p1' && tl()[0].pid === 'p1', tl());
      // a timebox's ▶ for what is already running leaves it running
      localStorage.setItem('dp.timelog', '[]'); startAct('work');
      localStorage.setItem('dp.timebox', JSON.stringify([{ id: 'tbX', date: todayStr(), start: '09:00', end: '10:00', label: 'Deep work', act: 'work' }]));
      show('focus');   // the timebox buttons only answer on the Focus screen
      const tbb = document.createElement('button'); tbb.dataset.tbStart = 'tbX'; document.getElementById('s-focus').appendChild(tbb); tbb.click(); tbb.remove();
      ok('▶ on a timebox for the running activity does not stop it', !!runningSeg() && runningSeg().act === 'work');
      stopRunning();
      // a deleted activity keeps its name in history
      DB.saveTimeacts([{ id: 'taR', emoji: '📚', name: 'Reading', color: '#f0f' }]);
      DB.saveTimeacts([]);
      ok('a deleted activity\'s history still shows its name', actById('taR').name === 'Reading' && actById('taR').emoji === '📚');
    } finally {
      try { stopRunning(); } catch (e) {}
      keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
      ttDate = ttSnap; ttSelSeg = selSnap; ttShowManual = manSnap; navigateTo('today');
    }
  })();

  // ---- The Nov 2 Time review's last two: a time box across midnight is "now"; overlapping blocks count once ----
  (function () {
    const keys = ['dp.timebox'];
    const snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const daySnap = tbDay, edSnap = tbEdit;
    const at = (ds, hh, mm) => { const [y, m, d] = ds.split('-').map(Number); return new Date(y, m - 1, d, hh, mm); };
    try {
      // the Today / Tomorrow views, drawn at a given moment
      const D = '2026-03-10', N = addDays(D, 1);
      const night = { id: 'tbM1', date: D, start: '23:00', end: '01:00', label: 'Night shift' };
      localStorage.setItem('dp.timebox', JSON.stringify([night, { id: 'tbM2', date: N, start: '09:00', end: '10:00', label: 'Standup' }]));
      const view = now => { const el = document.createElement('div'); el.innerHTML = timeboxHTML(now); return el; };
      const row = (el, id) => el.querySelector(`.tb-row[data-id="${id}"]`);
      const isNow = r => !!r && r.classList.contains('live') && /● now/.test(r.textContent);
      tbDay = 0; tbEdit = null;
      let v = view(at(D, 23, 30));
      ok('timebox Today at 23:30: the 23:00–01:00 block is now', isNow(row(v, 'tbM1')), v.innerHTML.slice(0, 300));
      v = view(at(N, 0, 30));
      ok('timebox Today at 00:30 the next day: last night\'s block is still on, first, as now', isNow(row(v, 'tbM1')) && v.querySelector('.tb-row') === row(v, 'tbM1'));
      ok('…next to today\'s own blocks, which are not now', !!row(v, 'tbM2') && !isNow(row(v, 'tbM2')));
      v = view(at(N, 1, 30));
      ok('…and it leaves Today once it has ended', !row(v, 'tbM1') && !!row(v, 'tbM2'));
      v = view(at(N, 9, 30));
      ok('a same-day block is still now inside its hours', isNow(row(v, 'tbM2')));
      tbDay = 1;
      v = view(at(D, 23, 30));
      ok('timebox Tomorrow at 23:30: tomorrow\'s blocks, none of them now', !row(v, 'tbM1') && !!row(v, 'tbM2') && !v.querySelector('.tb-row.live'));
      tbDay = 0;
      // the rule itself
      ok('timebox: 23:00–01:00 is now at 23:30 on its day', tbLive(night, at(D, 23, 30)));
      ok('…and at 00:30 the morning after', tbLive(night, at(N, 0, 30)));
      ok('…but not at 01:00, at 22:59, at 00:30 BEFORE it, or at 23:30 the next day',
        !tbLive(night, at(N, 1, 0)) && !tbLive(night, at(D, 22, 59)) && !tbLive(night, at(D, 0, 30)) && !tbLive(night, at(N, 23, 30)));
      const toMid = { date: D, start: '23:00', end: '00:00' };
      ok('a 23:00–00:00 block runs to midnight', tbLive(toMid, at(D, 23, 59)) && !tbLive(toMid, at(N, 0, 0)));
      const same = { date: D, start: '09:00', end: '10:00' };
      ok('09:00–10:00 is now at 09:00 and 09:59, not at 10:00 or on another day',
        tbLive(same, at(D, 9, 0)) && tbLive(same, at(D, 9, 59)) && !tbLive(same, at(D, 10, 0)) && !tbLive(same, at(N, 9, 30)));
      const zero = { date: D, start: '09:00', end: '09:00' };
      ok('a block that starts and ends at the same minute is never now (not a 24-hour block)', !tbLive(zero, at(D, 9, 0)) && !tbLive(zero, at(D, 15, 0)) && !tbLive(zero, at(N, 8, 0)));
    } catch (e) {
      ok('timebox across midnight: the block ran without throwing', false, String(e && e.stack || e).slice(0, 300));
    } finally {
      keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
      tbDay = daySnap; tbEdit = edSnap;
    }
  })();
  (function () {
    const keys = ['dp.timelog', 'dp.entries'];
    const snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const H = 3600000;
    try {
      // overlapping time blocks (two phones, a hand edit) count once
      const P = addDays(todayStr(), -3), p0 = dayStartMs(P), p1 = dayEndMs(P);
      localStorage.setItem('dp.timelog', JSON.stringify([
        { id: 'ov1', act: 'work', start: p0 + 9 * H, end: p0 + 12 * H, upd: 1 },    // phone A: work 9–12
        { id: 'ov2', act: 'work', start: p0 + 10 * H, end: p0 + 13 * H, upd: 1 },   // phone B: work 10–13
        { id: 'ov3', act: 'gymt', start: p0 + 12 * H, end: p0 + 13 * H, upd: 1 },   // gym 12–13, over B's work
        { id: 'ov4', act: 'sleep', start: p0 - 1 * H, end: p0 + 7 * H, upd: 1 },    // last night's sleep…
        { id: 'ov5', act: 'sleep', start: p0 - 1 * H, end: p0 + 7 * H, upd: 1 },    // …on both phones
      ]));
      localStorage.setItem('dp.entries', '{}');
      updateTimeSummary(P);
      const sum = (DB.entry(P) || {}).timeSummary || '';
      ok('time summary: the same activity tracked twice over the same hours counts once', /Work 4h 00m/.test(sum) && /Sleep 7h 00m/.test(sum), sum);
      ok('…and a different activity over the same hours keeps its own time', /Gym 1h 00m/.test(sum), sum);
      ok('Log fill-in: tracked work and sleep are not doubled', trackedHours(P, 'work') === 4 && trackedSleepHours(P) === 8, [trackedHours(P, 'work'), trackedSleepHours(P)]);
      const tt = timeTotalsHTML(P);
      // covered: sleep 0–7 (twice) + work 9–13 (gym 12–13 sits inside it) = 11 h
      ok('Time screen: the day total is the time covered, not the sum of the bars',
        tt.includes('Tracked <b>11h 00m</b> · untracked ' + fmtDur(p1 - p0 - 11 * H)), tt.slice(-160));
      const hdWork = (historyDayHTML(P).match(/Work<\/span><span class="hd-ab">.*?<\/span><b>([^<]*)<\/b>/) || [])[1];
      ok('day page: the same activity tracked twice is not doubled', hdWork === '4h 00m', hdWork);
      // a day covered twice over: coverage reads 100%, not 200%+
      const Q = addDays(todayStr(), -5), q0 = dayStartMs(Q), q1 = dayEndMs(Q);
      localStorage.setItem('dp.timelog', JSON.stringify([
        { id: 'ow1', act: 'work', start: q0, end: q1, upd: 1 },
        { id: 'ow2', act: 'work', start: q0, end: q1, upd: 1 },
        { id: 'ow3', act: 'learn', start: q0 + 6 * H, end: q0 + 18 * H, upd: 1 },
      ]));
      const st = timeStatsHTML([Q]);
      const cov = +((st.match(/>(\d+)%<\/div><div class="l">of time covered/) || [])[1]);
      ok('Stats: a day tracked twice over (two phones) reads 100% covered, never more', cov === 100, cov);
      const trk = +((st.match(/>(\d+)h<\/div><div class="l">tracked/) || [])[1]);
      ok('…and its tracked hours are the length of the day', trk === Math.round((q1 - q0) / H), trk);
      const mr = monthReview(Q.slice(0, 7));
      ok('month wrap-up: overlaps count once in its total and per activity',
        mr.trackedMs === q1 - q0 && (mr.actRows.find(r => r.id === 'work') || {}).ms === q1 - q0, [mr.trackedMs / H, mr.actRows.map(r => r.id + ':' + r.ms / H)]);
      const qw = { days: [Q], t0: q0, t1: q1 };
      ok('compare periods: tracked time counts an hour once', vsCtx().trackedMs(qw) === q1 - q0, vsCtx().trackedMs(qw) / H);
      // the rule itself
      ok('coveredMs: overlapping blocks count once', coveredMs([{ a: 0, b: 2 * H }, { a: H, b: 3 * H }]) === 3 * H);
      ok('coveredMs: a block inside another adds nothing', coveredMs([{ a: 0, b: 4 * H }, { a: H, b: 2 * H }]) === 4 * H);
      ok('coveredMs: blocks that touch or stand apart add up', coveredMs([{ a: 3 * H, b: 4 * H }, { a: 0, b: H }, { a: H, b: 2 * H }]) === 3 * H);
      ok('coveredMs: clamped to the range asked for', coveredMs([{ a: -H, b: 2 * H }], 0, H) === H && coveredMs([]) === 0);
    } catch (e) {
      ok('overlapping time blocks: the block ran without throwing', false, String(e && e.stack || e).slice(0, 300));
    } finally {
      keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
    }
  })();

  // ---- review #9: the time re-sum reads the entries once and writes the changed days in one save ----
  /* syncTimelogNow re-sums EVERY day that has a block. Per day it re-scanned the whole time log
     and re-parsed the whole entries store (and re-wrote it for each changed day): 1.7 s on every
     timer stop with 3 years of data. The lines must stay exactly what the per-day sum gave. */
  (function () {
    const keys = ['dp.timelog', 'dp.entries', 'dp.settings', 'dp.timelogDel'];
    const snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const fSnap = window.fetch, eSnap = DB.entries, sSnap = DB.saveEntries;
    const H = 3600000, T = todayStr(), now = Date.now();
    let reads = 0, writes = 0;
    try {
      window.fetch = () => Promise.resolve({ ok: true });
      const st = DB.settings(); st.syncUrl = 'https://example.invalid/exec'; DB.saveSettings(st);
      const tl = [], ents = {}, acts = ['work', 'sleep', 'gymt', 'learn'];
      for (let i = 1; i <= 30; i++) {
        const d = addDays(T, -i), d0 = dayStartMs(d);
        tl.push({ id: 'rs' + i + 'a', act: 'sleep', start: d0 - 2 * H, end: d0 + 6 * H, upd: 1 });           // across midnight
        tl.push({ id: 'rs' + i + 'b', act: acts[i % 4], start: d0 + 9 * H, end: d0 + (10 + i % 3) * H, upd: 1 });
        if (i % 5 === 0) tl.push({ id: 'rs' + i + 'c', act: acts[i % 4], start: d0 + 9.5 * H, end: d0 + 11 * H, upd: 1 });   // overlap
        if (i % 7 === 0) ents[d] = { mood: 6, habits: {}, timeSummary: 'stale line', autoAt: { timeSummary: 1 } };
      }
      ents[addDays(T, -40)] = { mood: 4, habits: {}, timeSummary: 'a day with no block left' };   // dropped
      tl.push({ id: 'rsRun', act: 'work', start: now - 2 * H, end: null, upd: 1 });                 // running
      tl.push({ id: 'rsLong', act: 'learn', start: dayStartMs(addDays(T, -12)) + 20 * H, end: dayStartMs(addDays(T, -10)) + 3 * H, upd: 1 });   // 3 days
      localStorage.setItem('dp.timelog', JSON.stringify(tl));
      localStorage.setItem('dp.entries', JSON.stringify(ents));
      const days = new Set(); tl.forEach(s => segDays(s, days)); days.add(addDays(T, -40));
      // the reference: the per-day sum, from segsForDay
      const ref = {};
      days.forEach(d => { const t = actTotalsMs(segsForDay(d));
        ref[d] = Object.keys(t).sort((x, y) => t[y] - t[x]).map(id => { const a = actById(id); return `${a.emoji} ${a.name} ${fmtDur(t[id])}`; }).join(' · ') || undefined; });
      DB.entries = function () { reads++; return eSnap.call(this); };
      DB.saveEntries = function (e) { writes++; return sSnap.call(this, e); };
      _tlDirty.add(addDays(T, -40)); clearTimeout(timelogSyncTimer); syncTimelogNow();
      DB.entries = eSnap; DB.saveEntries = sSnap;
      const got = DB.entriesRO(), bad = [...days].filter(d => (got[d] || {}).timeSummary !== ref[d]);
      ok('review #9: the batched re-sum gives every day the same line as the per-day sum', bad.length === 0 && days.size > 30,
        bad.slice(0, 3).map(d => [d, (got[d] || {}).timeSummary, ref[d]]));
      ok('review #9: …a day with no block left loses its line, stamped', !('timeSummary' in got[addDays(T, -40)]) && +(got[addDays(T, -40)].autoAt || {}).timeSummary > 0 && got[addDays(T, -40)].mood === 4);
      ok('review #9: …the rest of a day is untouched', got[addDays(T, -7)].mood === 6 && +got[addDays(T, -7)].autoAt.timeSummary > 1);
      ok('review #9: the entries are read once and written once for the whole re-sum', reads === 1 && writes === 1, { reads, writes, days: days.size });
      reads = writes = 0;
      DB.entries = function () { reads++; return eSnap.call(this); };
      DB.saveEntries = function (e) { writes++; return sSnap.call(this, e); };
      const before = localStorage.getItem('dp.entries');
      syncTimelogNow();
      DB.entries = eSnap; DB.saveEntries = sSnap;
      ok('review #9: nothing changed: one read, no write', reads === 1 && writes === 0 && localStorage.getItem('dp.entries') === before, { reads, writes });
      ok('review #9: updateTimeSummary(day) still re-sums one day', (() => {
        const d = addDays(T, -3), e = DB.entries(); delete e[d]; localStorage.setItem('dp.entries', JSON.stringify(e));
        updateTimeSummary(d); return (DB.entry(d) || {}).timeSummary === ref[d]; })());
    } catch (e) {
      ok('review #9: the block ran without throwing', false, String(e && e.stack || e).slice(0, 300));
    } finally {
      DB.entries = eSnap; DB.saveEntries = sSnap; window.fetch = fSnap; _tlDirty.clear();
      keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
    }
  })();

  // ---- v253: the read-only parse cache (Stats 2.4× faster with 3 years of data) ----
  (function () {
    const eSnap = localStorage.getItem('dp.entries'), roSnap = roParse;
    try {
      const T0 = todayStr();
      localStorage.setItem('dp.entries', JSON.stringify({ [T0]: { mood: 5, habits: {} } }));
      const a = DB.entriesRO(), b = DB.entriesRO();
      ok('a second read of an unchanged store is the cached object', a === b && a[T0].mood === 5);
      DB.putEntry(T0, { mood: 9, habits: {} });
      ok('…and a write through the app is seen at once', DB.entriesRO()[T0].mood === 9);
      localStorage.setItem('dp.entries', JSON.stringify({ [T0]: { mood: 2, habits: {} } }));
      ok('…as is a write straight to storage (a restore, a sync, another tab)', DB.entriesRO()[T0].mood === 2);
      ok('DB.entries() still hands out a fresh copy to code that edits', DB.entries() !== DB.entries() && DB.entries() !== DB.entriesRO());
      const nsS = localStorage.getItem('dp.notes');
      localStorage.setItem('dp.notes', JSON.stringify([{ id: 'nH1', text: 'one', color: '', created: T0 }, { id: 'nH2', text: 'two\nlines', color: '', created: T0 }]));
      navigateTo('notes');
      ok('note boxes are fitted to their text (in one batch)', [...document.querySelectorAll('#note-list .note-text')].every(t => /px$/.test(t.style.height)));
      if (nsS != null) localStorage.setItem('dp.notes', nsS); else localStorage.removeItem('dp.notes');
      // Nothing that reads through the cache may change what it reads: freeze it and draw everything.
      if (eSnap != null) localStorage.setItem('dp.entries', eSnap);
      seedSampleData();
      const deepFreeze = o => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(deepFreeze); } return o; };
      roParse = (key, fb) => deepFreeze(roSnap(key, fb));
      let threw = null;
      try {
        ['today', 'dash', 'cal', 'history', 'habits', 'time', 'awards', 'search'].forEach(k => show(k));
        ['health', 'mood', 'habits', 'time', 'money', 'check', 'overview'].forEach(t => { dashTab = t; renderDash(); });
        habitStreak(HABITS[0].key); bestHabitStreak(HABITS[0].key); loggedStreak(); yearPixelsHTML(); segsForDay(addDays(T0, -2)); contentDates();
        histDayOpen(addDays(T0, -2));
        const c = document.querySelector('#s-today [data-habit]'); navigateTo('today'); const c2 = document.querySelector('#s-today [data-habit]'); if (c2) c2.click();
      } catch (e) { threw = e.message; }
      ok('no screen or helper writes into the shared read-only data', threw === null, threw);
    } finally {
      roParse = roSnap; _roCache.clear(); try { clearSampleData && clearSampleData(); } catch (e) {}
      if (eSnap != null) localStorage.setItem('dp.entries', eSnap); else localStorage.removeItem('dp.entries');
      histDay = null; navigateTo('today');
    }
  })();

  // ---- hunt2: the sample preview must not travel to another device, or "Clear sample" cannot clear it ----
  (function () {
    const snap = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('dp.')) o[k] = localStorage.getItem(k); } return o; };
    const load = o => { Object.keys(snap()).forEach(k => localStorage.removeItem(k)); Object.keys(o).forEach(k => localStorage.setItem(k, o[k])); _roCache.clear(); };
    const was = snap(), smp = () => Object.values(DB.entries()).filter(x => x && x.sample).length;
    try {
      load({}); DB.saveEntries({ [todayStr()]: { mood: 7, journal: 'real', updatedAt: new Date().toISOString() } }); seedSampleData();
      const stA = JSON.parse(JSON.stringify(syncState(Date.now()))), A = snap();
      ok('sample days are not in what a sync sends', !Object.values(stA.entries).some(x => x.sample) && !stA.timelog.some(s => s.sample) && !!stA.entries[todayStr()], Object.keys(stA.entries).length);
      load({}); applyRemoteState(stA); const onB = smp();
      const stB = JSON.parse(JSON.stringify(syncState(Date.now() + 5)));
      load(A); clearSampleData(); applyRemoteState(stB);
      ok('…so the other device has none, and after "Clear sample" none come back', onB === 0 && smp() === 0 && DB.entries()[todayStr()].journal === 'real', [onB, smp()]);
      load({}); applyRemoteState(Object.assign({}, stA, { entries: Object.assign({ [addDays(todayStr(), -4)]: { mood: 3, sample: true } }, stA.entries) }));
      ok('…and a sample day sent by an older Daylog is not taken in', smp() === 0 && !!DB.entries()[todayStr()], Object.keys(DB.entries()));
      const d4 = addDays(todayStr(), -4), real = { mood: 9, journal: 'mine', updatedAt: '2020-01-01T00:00:00.000Z' }, prev = { mood: 3, journal: 'made up', sample: true, updatedAt: new Date().toISOString() };
      load({}); DB.saveEntries({ [d4]: real }); applyRemoteState(Object.assign({}, stA, { entries: { [d4]: prev } }));
      ok('…nor mixed into a real day here, which would then count as a preview', JSON.stringify(DB.entries()[d4]) === JSON.stringify(real), DB.entries()[d4]);
      load({}); DB.saveEntries({ [d4]: prev }); applyRemoteState(Object.assign({}, stA, { entries: { [d4]: real } }));
      ok('…and a real day from another device takes the place of a preview here', JSON.stringify(DB.entries()[d4]) === JSON.stringify(real), DB.entries()[d4]);
      load({}); applyRemoteState(Object.assign({}, stA, { timelog: [{ id: 'smpx', act: 'work', start: 1, end: 2, upd: 3, sample: true }, { id: 'realx', act: 'work', start: 1, end: 2, upd: 3 }] }));
      ok('…and of the time blocks only the real one is taken in', DB.timelog().map(x => x.id).join() === 'realx', DB.timelog().map(x => x.id));
    } finally { load(was); }
  })();

  // ---- hunt3: Undo of a CSV import takes out what it filled, so a sync cannot bring it back ----
  (function () {
    const snap = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('dp.')) o[k] = localStorage.getItem(k); } return o; };
    const load = o => { Object.keys(snap()).forEach(k => localStorage.removeItem(k)); Object.keys(o).forEach(k => localStorage.setItem(k, o[k])); _roCache.clear(); };
    const was = snap(), T = todayStr(), D1 = addDays(T, -3), D2 = addDays(T, -2);
    const csv = 'date,mood,journal,workout\n' + D1 + ',3,imported note,yes\n' + D2 + ',8,new day,\n';
    const run = (sync, between) => {
      load({ 'dp.entries': JSON.stringify({ [D1]: { mood: 7, updatedAt: '2026-01-01T00:00:00.000Z' } }) });
      if (sync) { const st = DB.settings(); st.syncUrl = 'https://example.invalid/exec'; DB.saveSettings(st); }
      _csvImp = Object.assign({ name: 'x.csv', text: csv, opts: {} }, entriesFromCSV(csv));
      const b = document.createElement('button'); b.id = 'csvi-go'; document.body.appendChild(b); b.click(); b.remove();
      const remote = JSON.parse(JSON.stringify(syncState(Date.now() + 5)));   // what the push sent
      if (between) between();
      const u = document.querySelector('#toast .toast-undo'); if (u) u.click();
      return remote;
    };
    try {
      run(false);
      let e = DB.entries();
      ok('import undo: the day it filled has its own mood back and no note or tick', e[D1] && e[D1].mood === 7 && !e[D1].journal && !(e[D1].habits && e[D1].habits.workout), e[D1]);
      ok('import undo: the day it made is gone', !(D2 in e), e[D2]);
      const remote = run(true);
      applyRemoteState(remote);
      e = DB.entries();
      ok('import undo with sync on: the next pull does not bring the note back', e[D1].mood === 7 && !e[D1].journal && !(e[D1].habits && e[D1].habits.workout), e[D1]);
      ok('import undo with sync on: …nor the day it made', !entryHasContent(e[D2]), e[D2]);
      // the workout count and its list carry other stamps than the rest: the cloud copy must not put them back either
      load({ 'dp.entries': JSON.stringify({ [D1]: { mood: 7, updatedAt: '2026-01-01T00:00:00.000Z' } }) });
      { const st = DB.settings(); st.syncUrl = 'https://example.invalid/exec'; DB.saveSettings(st); }
      { const f = csviApply(entriesFromCSV('date,workoutsDone,workoutDetail\n' + D1 + ',2,Squat; Bench\n' + D2 + ',1,Run\n').days).filled;
        const cloud = JSON.parse(JSON.stringify(syncState(Date.now() + 5))); const had = DB.entry(D1).workoutsDone;
        csviUndo(f); applyRemoteState(cloud); e = DB.entries();
        ok('import undo with sync on: a workout count and its list stay out as well', had === 2 && e[D1].mood === 7 && !e[D1].workoutsDone && !e[D1].workoutDetail && !entryHasContent(e[D2]), [had, e[D1], e[D2]]); }
      run(false, () => { const x = DB.entries(); x[D2].journal = 'typed after the import'; DB.putEntry(D2, x[D2]); });
      e = DB.entries();
      ok('import undo: a note changed in those seconds stays', e[D2] && e[D2].journal === 'typed after the import' && e[D2].mood == null, e[D2]);
      // a day that held only an intention, a habit note, a workout or tasks is not an empty day: Undo must not take it away
      load({ 'dp.entries': JSON.stringify({ [D1]: { intent: 'Call mum', updatedAt: '2026-01-01T00:00:00.000Z' }, [D2]: { habits: {}, hnotes: { workout: 'knee hurts' }, workoutDetail: 'Push day', tasks: 'a, b', updatedAt: '2026-01-01T00:00:00.000Z' } }) });
      csviUndo(csviApply(entriesFromCSV(csv).days).filled); e = DB.entries();
      ok('import undo: a day that held only an intention stays', e[D1] && e[D1].intent === 'Call mum' && e[D1].mood == null, e[D1]);
      ok('import undo: …so does one with only a habit note, a workout and tasks', e[D2] && objOf(e[D2].hnotes).workout === 'knee hurts' && e[D2].workoutDetail === 'Push day' && e[D2].tasks === 'a, b' && e[D2].mood == null, e[D2]);
    } finally { load(was); }
  })();

  // ---- hunt3: Daylog's own CSV, exported and imported again, comes back whole ----
  (function () {
    const eSnap = localStorage.getItem('dp.entries'), hSnap = localStorage.getItem('dp.habitcfg'), sf = window.saveFile;
    const T = todayStr(), D1 = addDays(T, -2), D2 = addDays(T, -3), U = '2026-01-01T00:00:00.000Z';
    try {
      localStorage.setItem('dp.habitcfg', JSON.stringify(habitCfg().concat([{ key: 'h_ta1', emoji: '🧘', label: 'தியானம்' }, { key: 'h_sl', emoji: '😴', label: 'Sleep' }])));
      localStorage.setItem('dp.entries', JSON.stringify({
        [D1]: { mood: 3, journal: 'He said "hi", then\nleft, தமிழ் 😀', habits: { workout: true, h_ta1: true, h_sl: true }, stress: 6, updatedAt: U },
        [D2]: { mood: 5, wentWell: 'a, b', habits: { reading: true }, updatedAt: U } }));
      let out = ''; window.saveFile = (n, c) => { out = c; };
      exportCSV(); window.saveFile = sf;
      localStorage.setItem('dp.entries', '{}');
      const p = entriesFromCSV(out); csviApply(p.days);
      const e = DB.entries(), a = e[D1] || {}, b = e[D2] || {};
      ok('csv round trip: moods out of 10 stay as they were (3 stays 3, not 6)', a.mood === 3 && b.mood === 5 && !p.canSpread, [a.mood, b.mood]);
      ok('csv round trip: every habit tick comes back, a Tamil name and a habit called Sleep too', JSON.stringify(a.habits) === JSON.stringify({ workout: true, h_ta1: true, h_sl: true }) && JSON.stringify(b.habits) === JSON.stringify({ reading: true }), [a.habits, b.habits]);
      ok('csv round trip: text with quotes, commas, line breaks and Tamil, and a daily field', a.journal === 'He said "hi", then\nleft, தமிழ் 😀' && b.wentWell === 'a, b' && a.stress === 6 && a.sleepHours == null, a);
    } finally {
      window.saveFile = sf;
      if (eSnap != null) localStorage.setItem('dp.entries', eSnap); else localStorage.removeItem('dp.entries');
      if (hSnap != null) localStorage.setItem('dp.habitcfg', hSnap); else localStorage.removeItem('dp.habitcfg');
    }
  })();

  // ---- v336: what was eaten goes out in the CSV, and comes back as nothing (it lives in Meals) ----
  (function () {
    const K = ['dp.entries', 'dp.habitcfg', 'dp.meals'], snap = K.map(k => localStorage.getItem(k)), sf = window.saveFile, T = todayStr(), D1 = addDays(T, -2), D2 = addDays(T, -3), D3 = addDays(T, -4);
    const put = m => { localStorage.setItem('dp.meals', JSON.stringify(m)); mealsReset(); }, m = (id, day, slot, name, k, eaten) => Object.assign({ id, day, slot, name, emoji: '🍛', eaten: eaten !== false }, k ? { cal: { k, lo: k * .8, hi: k * 1.2, q: 1, u: 'plate', g: 200 } } : {});
    let out = ''; window.saveFile = (n, c) => { out = c; };
    try {
      localStorage.setItem('dp.habitcfg', JSON.stringify(habitCfg().concat([{ key: 'h_ce', emoji: '🔥', label: 'Calories eaten', goal: { n: 2000, cmp: 'atmost' } }]))); reloadCfg();
      localStorage.setItem('dp.entries', JSON.stringify({ [D1]: { mood: 6, habits: { h_ce: 3 } }, [D3]: { mood: 5 } }));
      put([]); exportCSV(); ok('csv meals: no meals, no columns', !/mealsEaten|caloriesEaten/.test(out));
      put([m('a', D1, 'd', 'Fish, fried', 400.4), m('b', D1, 'b', 'Idli', 200), m('c', D2, 's', 'Chai'), m('d', D3, 'l', 'Biryani', 500, false), m('e', addDays(T, 2), 'l', 'Pizza', 900, false)]);
      exportCSV(); const r = csvParse(out), h = r[0], at = (d, c) => (r.find(x => x[0] === d) || [])[h.indexOf(c)];
      ok('csv meals: the day in the order of its meals, with its sum, and full', at(D1, 'mealsEaten') === 'Breakfast: Idli (200 kcal); Dinner: Fish, fried (400 kcal)' && at(D1, 'caloriesEaten') === '600' && at(D1, 'caloriesFullDay') === 'yes', r);
      ok('csv meals: a day with only a snack has a row, no sum and is not full', at(D2, 'mealsEaten') === 'Snacks: Chai' && at(D2, 'caloriesEaten') === '' && at(D2, 'caloriesFullDay') === '', r);
      ok('csv meals: planned and not eaten is not in it', !/Biryani|Pizza/.test(out) && r.length === 4, out);
      const d = entriesFromCSV(out).days; ok('csv meals: read again, a habit called "Calories eaten" keeps its own number and the snack makes no day', d[D1] && d[D1].habits.h_ce === 3 && !(D2 in d), d);
    } finally { window.saveFile = sf; K.forEach((k, i) => { if (snap[i] != null) localStorage.setItem(k, snap[i]); else localStorage.removeItem(k); }); reloadCfg(); mealsReset(); }
  })();

  // ---- open322: a cell Excel would read as a formula goes out as text and comes back as it was ----
  (function () {
    const vals = ['=1+1', '+44 1234', '- milk', '@home', '\tx', "'=x", 'plain', '-5', '-2.5', '=HYPERLINK("x")'];
    const cells = vals.map(csvCell), back = csvParse(vals.map(() => 'h').join(',') + '\n' + cells.join(',') + '\n')[1];
    ok('csv formula: no cell starts with = + @ or a tab, nor - unless it is a number', cells.every(c => !/^[=+@\t]/.test(c) && !/^-(?![\d.])/.test(c)), cells);
    ok('csv formula: a negative number stays a number (-5, -2.5)', csvCell(-5) === '-5' && csvCell('-2.5') === '-2.5', [csvCell(-5), csvCell('-2.5')]);
    ok('csv formula: csvParse gives back every cell exactly, a leading \' too', JSON.stringify(back) === JSON.stringify(vals), back);
    ok('csv formula: a \' in a file that Daylog did not quote is left alone', JSON.stringify(csvParse("a,b\n'=x,'plain\n")[1]) === JSON.stringify(["'=x", "'plain"]));
    const eSnap = localStorage.getItem('dp.entries'), sf = window.saveFile, D1 = addDays(todayStr(), -2);
    try {
      localStorage.setItem('dp.entries', JSON.stringify({ [D1]: { mood: 6, journal: '=cmd|calc', wentWell: '- slept well', updatedAt: '2026-01-01T00:00:00.000Z' } }));
      let out = ''; window.saveFile = (n, c) => { out = c; }; exportCSV(); window.saveFile = sf;
      const a = entriesFromCSV(out).days[D1] || {};
      ok('csv formula: the export writes "\'=cmd|calc" and the import reads back =cmd|calc and - slept well', out.includes(`"'=cmd|calc"`) && a.journal === '=cmd|calc' && a.wentWell === '- slept well', [out, a]);
    } finally {
      window.saveFile = sf;
      if (eSnap != null) localStorage.setItem('dp.entries', eSnap); else localStorage.removeItem('dp.entries');
    }
  })();

  // ---- v338: a damaged store is put aside and what still reads comes back; it is never written over ----
  (function () {
    const day = (i, t) => ({ mood: 1 + i % 10, journal: t || 'Day ' + i + ', "quoted" \\ {brace} [x], தமிழ்', habits: { gym: 1 }, list: [1, [2, 3]] });
    const all = {}; for (let i = 1; i <= 28; i++) all['2026-02-' + String(i).padStart(2, '0')] = day(i);
    const raw = JSON.stringify(all), J = JSON.stringify;
    ok('rescue: a whole text gives everything back', J(salvageJSON(raw).v) === raw && salvageJSON(raw).n === 28);
    let bad = 0, least = 99;
    for (let c = 1; c < raw.length; c++) {   // cut at every single place
      let g; try { g = salvageJSON(raw.slice(0, c)); } catch (e) { bad++; continue; }
      const ks = Object.keys(g.v), whole = Object.keys(all).filter(k => raw.indexOf('"' + k + '":') + J(k).length + 1 + J(all[k]).length <= c);
      if (!whole.every(k => J(g.v[k]) === J(all[k])) || ks.length > whole.length + 1) bad++;
      if (c > raw.length / 2) least = Math.min(least, ks.length);
    }
    ok('rescue: cut at any place, every day before the cut comes back whole', bad === 0 && least >= 13, { bad, least });
    const cutIn = raw.indexOf('Day 28') + 4, part = salvageJSON(raw.slice(0, cutIn)).v['2026-02-28'];
    ok('rescue: a day cut inside its text keeps the words up to there', part && part.mood === all['2026-02-28'].mood && part.journal === 'Day ', part);
    const mid = raw.indexOf('"2026-02-10"') + 30, holed = raw.slice(0, mid) + '\u0000"\u0001}{' + raw.slice(mid + 9), h = salvageJSON(holed);
    ok('rescue: garbled in the middle, the days after it come back too', J(h.v['2026-02-09']) === J(all['2026-02-09']) && J(h.v['2026-02-28']) === J(all['2026-02-28']) && h.n >= 26, h.n);
    const quote = raw.slice(0, mid) + '"' + raw.slice(mid), qv = salvageJSON(quote);
    ok('rescue: one stray quote costs one day, not all the days after it', qv.n >= 27 && J(qv.v['2026-02-11']) === J(all['2026-02-11']) && J(qv.v['2026-02-28']) === J(all['2026-02-28']), qv.n);
    ok('rescue: the same for one stray bracket', ['{', '[', '}', ']'].every(c => { const r = salvageJSON(raw.slice(0, mid) + c + raw.slice(mid)); return r.n >= 27 && J(r.v['2026-02-28']) === J(all['2026-02-28']) && Object.keys(r.v).every(k => /^2026-02-\d\d$/.test(k)); }));
    let few = 99, odd = 0;
    ['"', '{', ']', '}', '\u0000', '\\', '},"mood":9}'].forEach((c, n) => { for (let i = 1 + n; i < raw.length; i += 11) { const r = salvageJSON(raw.slice(0, i) + c + raw.slice(i), true), ks = Object.keys(r.v); few = Math.min(few, ks.filter(k => J(r.v[k]) === J(all[k])).length); if (!ks.every(k => all[k])) odd++; } });
    ok('rescue: one wrong character anywhere costs at most two days, and brings no day that never was', few >= 26 && odd === 0, { few, odd });
    ok('rescue: a list goes on after a stray quote too', J(salvageJSON('[{"id":"a","t":"x"},{"id":"b","t":"y"z"},{"id":"c","t":"w"},{"id":"d"}]').v.map(x => x.id).filter(x => x !== 'b')) === J(['a', 'c', 'd']));
    ok('rescue: dates inside another part are not taken for days', Object.keys(salvageJSON('{"days":{"2026-01-01":{"a":1},"2026-01-02":{"a":2},"2026-01-03":{"a').v).join() === 'days');
    ok('rescue: a number cut off is left out, not made into another one', J(salvageJSON('{"2026-01-01":{"mood":4,"sleepHours":7.2').v) === '{"2026-01-01":{"mood":4}}' && J(salvageJSON('{"2026-01-01":{"journal":"at 7.2').v) === '{"2026-01-01":{"journal":"at 7.2"}}');
    ok('rescue: a yes or no at the very end stays', J(salvageJSON('{"2026-01-01":{"mood":4,"done":true').v) === '{"2026-01-01":{"mood":4,"done":true}}');
    ok('rescue: a list of words and one of settings go on after a stray quote', J(salvageJSON('["one","tw"o","three","four"]').v) === '["one","three","four"]' && J(salvageJSON('{"a":1,"b":"x"y","c":3,"d":4}').v) === '{"a":1,"c":3,"d":4}');
    ok('rescue: half a time block is left out, or it would run until today', J(salvageJSON('[{"id":"a","act":"work","start":1,"end":2},{"id":"b","act":"work","start":3,"en').v) === '[{"id":"a","act":"work","start":1,"end":2}]');
    ok('rescue: a list gives back its whole items', J(salvageJSON('[{"id":"a","t":"x,y"},{"id":"b","n":[1,2]},{"id":"c","t":"zz').v) === J([{ id: 'a', t: 'x,y' }, { id: 'b', n: [1, 2] }, { id: 'c', t: 'zz' }]));
    ok('rescue: nothing readable gives nothing, and no prototype is touched', salvageJSON('{"2026-').n === 0 && salvageJSON('xx').n === 0 && salvageJSON('').n === 0
      && salvageJSON('{"__proto__":{"evil":1},"a":1').v.evil === undefined && ({}).evil === undefined);

    const keep = {}; ['dp.entries', 'dp.tasks', 'dp.timelog'].forEach(k => { keep[k] = localStorage.getItem(k); });
    const setW = Storage.prototype.setItem, was = _rescued, toastW = window.toast, gone = () => Object.keys(localStorage).filter(k => !k.indexOf('dp.damaged.')).forEach(k => localStorage.removeItem(k));
    try {
      window.toast = () => {}; gone(); _rescued = null;
      localStorage.setItem('dp.entries', raw); localStorage.setItem('dp.tasks', '[{"id":"t1","text":"[a}"}]'); localStorage.setItem('dp.timelog', '[]');
      ok('rescue: sound stores are left as they are', rescueStores() === null && localStorage.getItem('dp.entries') === raw && damagedKeys().length === 0);
      const cut = raw.slice(0, raw.indexOf('"2026-02-20"') + 5);
      localStorage.setItem('dp.entries', cut); localStorage.setItem('dp.tasks', '[{"id":"t1","text":"one"},{"id":"t2","te');
      const r = rescueStores();
      ok('rescue: a cut diary is back without its last day, and the original is kept', r && r.days === 19 && r.other === 1 && Object.keys(DB.entries()).length === 19 && localStorage.getItem('dp.damaged.entries') === cut, r);
      ok('rescue: a cut list keeps its items', DB.tasks().map(x => x.id).join().indexOf('t1') === 0 && localStorage.getItem('dp.damaged.tasks') !== null);
      ok('rescue: the notice names the days, Settings shows the copy, and it is not in a backup', /19 days could be read and are back/.test(rescuedText(r)) && /damaged-save/.test(damagedCardHTML()) && !/damaged/.test(Object.keys(backupBlob()).join()));
      ok('rescue: a second start finds nothing new', (_rescued = null, rescueStores() === null));
      localStorage.setItem('dp.entries', cut.slice(0, 900)); _rescued = null; rescueStores();
      ok('rescue: a second damage keeps its own copy', localStorage.getItem('dp.damaged.entries') === cut && localStorage.getItem('dp.damaged.entries+') === cut.slice(0, 900));
      ok('rescue: a small store garbled in the middle is found as well', (() => { localStorage.setItem('dp.tasks', '[{"id":"t1","text":"Pay rent"},\u0000\u0000{"id":"t2","text":"Call mum"}]'); _rescued = null; const r3 = rescueStores(); return r3 && r3.other === 1 && DB.tasks().some(x => x.id === 't1'); })());
      const fb = localStorage.getItem('dp.fbDraft'); localStorage.setItem('dp.fbDraft', '[1] The timer stops. [2] Colours'); _rescued = null;
      ok('rescue: a text that only looks like a list is left alone', rescueStores() === null && localStorage.getItem('dp.fbDraft') === '[1] The timer stops. [2] Colours');
      if (fb == null) localStorage.removeItem('dp.fbDraft'); else localStorage.setItem('dp.fbDraft', fb);
      gone(); localStorage.setItem('dp.entries', cut); _rescued = null;
      Storage.prototype.setItem = function (k, v) { if (!k.indexOf('dp.damaged.') && v.length > 99) throw new Error('QuotaExceeded'); return setW.call(this, k, v); };
      localStorage.setItem('dp.tasks', '[{"id":"t1","text":"Pay"},{"id":"t2","text":"Ca"ll' + 'x'.repeat(99) + '"},{"id":"t3","text":"Go"}]');
      const r4 = rescueStores();
      ok('rescue: …the small lists read as well while they wait', DB.tasks().map(x => x.id).join() === 't1,t3' && DB.saveTasks([]) === false, DB.tasks());
      ok('rescue: no room for a copy: the original stays, the readable days are shown, and nothing is saved over it', r4 && r4.nocopy && localStorage.getItem('dp.entries') === cut && Object.keys(DB.entries()).length === 19 && DB.entry('2026-02-05').mood === 6 && DB.putEntry('2026-02-05', { mood: 1 }) === false && localStorage.getItem('dp.entries') === cut, r4);
      ok('rescue: …and Settings says so and offers a file', /Save the original/.test(damagedCardHTML()) && /until you decide/.test(rescuedToast(r4)));
      _aside.forEach(rescueWrite); _aside.length = 0;
      ok('rescue: …going on writes what reads', Object.keys(JSON.parse(localStorage.getItem('dp.entries'))).length === 19 && !_storeLocked.size && !_salvaged.size);
      Storage.prototype.setItem = setW; gone(); localStorage.setItem('dp.entries', '{"2026-02'); _rescued = null;
      Storage.prototype.setItem = function (k, v) { if (!k.indexOf('dp.damaged.')) throw new Error('QuotaExceeded'); return setW.call(this, k, v); };
      rescueStores();
      ok('rescue: nothing readable and no room for a copy: the store is left alone and refuses a save', _rescued.nocopy && safeSet('dp.entries', '{}') === false && localStorage.getItem('dp.entries') === '{"2026-02');
      Storage.prototype.setItem = setW; _storeLocked.clear(); _salvaged.clear(); _aside.length = 0; _rescued = null; const r2 = rescueStores();
      ok('rescue: with room again the text goes aside and a new diary can start', r2 && r2.days === 0 && localStorage.getItem('dp.entries') === null && safeSet('dp.entries', '{}') === true && /None could be read/.test(rescuedText(r2)));
    } finally {
      Storage.prototype.setItem = setW; _storeLocked.clear(); _salvaged.clear(); _aside.length = 0; gone(); _rescued = was; window.toast = toastW;
      Object.keys(keep).forEach(k => { if (keep[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, keep[k]); });
    }
  })();

  // ---- v338: words that did not fit on a full phone stay in the Log until they do ----
  (function () {
    const snap = localStorage.getItem('dp.entries'), setW = Storage.prototype.setItem, dateW = logDate, toastW = window.toast, d1 = '2026-03-03', d2 = '2026-03-04';
    let full = false;
    try {
      window.toast = () => {}; flushAutosave();
      localStorage.setItem('dp.entries', JSON.stringify({ [d1]: { mood: 4, journal: 'old', habits: { gym: 1 } } }));
      Storage.prototype.setItem = function (k, v) { if (full && k === 'dp.entries') throw new Error('QuotaExceeded'); return setW.call(this, k, v); };
      logDate = d1; loadDraft(); full = true;
      draft.journal = 'new words'; autosaveDraft(); flushAutosave();
      ok('full phone: the save is known to have failed', DB.entry(d1).journal === 'old' && _unsaved.has(d1));
      logDate = d2; loadDraft(); ok('full phone: another day opens empty', !draft.journal);
      logDate = d1; loadDraft();
      ok('full phone: back on the day, the words are still there', draft.journal === 'new words' && draft.mood === 4, draft);
      draft.energy = 7; autosaveDraft(); flushAutosave();
      ok('full phone: a second failed save loses nothing', draft.journal === 'new words' && draft.energy === 7 && _unsaved.has(d1));
      const e = DB.entries(); e[d1].stress = 3; full = false; DB.saveEntries(e); full = true;   // another screen wrote the day meanwhile
      full = false; logDate = d2; loadDraft(); logDate = d1; loadDraft(); flushAutosave();
      const got = DB.entry(d1);
      ok('full phone: with room again it is stored, with what came in between', got.journal === 'new words' && got.energy === 7 && got.stress === 3 && got.mood === 4 && !_unsaved.has(d1), got);
      // from Home, a habit note, the widget: a whole copy of the day, without a base
      const put = o => { full = false; const x = DB.entries(); x[d1] = Object.assign({}, x[d1], o); DB.saveEntries(x); }, copyOf = f => { const c = JSON.parse(JSON.stringify(DB.entry(d1))); f(c); return c; };
      put({ journal: 'old words', energy: 5 }); logDate = d2; loadDraft(); full = true;
      saveDraftNow(d1, copyOf(c => { c.habits.read = true; c.habitsAt = { read: 5 }; }));
      put({ journal: 'NEWER words' }); logDate = d1; loadDraft(); flushAutosave();
      ok('full phone: a tick from Home that waited does not bring the old day back', DB.entry(d1).journal === 'NEWER words' && DB.entry(d1).habits.read === true && !_unsaved.has(d1), DB.entry(d1));
      full = true; draft.journal = 'typed on a full phone'; autosaveDraft(); flushAutosave();
      saveDraftNow(d1, copyOf(c => { c.mood = 9; }));
      ok('full phone: words from the Log and a mood from Home wait together', _unsaved.get(d1).journal === 'typed on a full phone' && _unsaved.get(d1).mood === 9);
      full = false; saveDraftNow(d1, copyOf(c => { c.energy = 2; }));
      const both = DB.entry(d1); ok('full phone: …and are stored together with the next save', both.journal === 'typed on a full phone' && both.mood === 9 && both.energy === 2 && both.habits.read === true && !_unsaved.has(d1), both);
    } finally {
      full = false; Storage.prototype.setItem = setW; _unsaved.clear(); clearTimeout(_autosaveTimer); _autosaveTimer = null; _pendingSave = null;
      if (snap == null) localStorage.removeItem('dp.entries'); else localStorage.setItem('dp.entries', snap);
      logDate = dateW; loadDraft(); window.toast = toastW;
    }
  })();

  // ---- v338: a link can ring the alarm, but not put its own words on the screen ----
  (function () {
    const r = localStorage.getItem('dp.reminders'), e = localStorage.getItem('dp.events');
    try {
      localStorage.setItem('dp.reminders', JSON.stringify([{ id: 'r1', label: 'Drink water', time: '09:00', enabled: true }]));
      localStorage.setItem('dp.events', JSON.stringify([{ id: 'e1', label: 'Dentist', date: '2026-12-01', time: '10:00' }]));
      ok('alarm link: your own names show, others do not', alarmLabel('Drink water') === 'Drink water' && alarmLabel('📌 Dentist') === '📌 Dentist'
        && alarmLabel('Your account is locked, call 123') === 'Reminder' && alarmLabel('') === 'Reminder' && alarmLabel(null) === 'Reminder');
    } finally { if (r == null) localStorage.removeItem('dp.reminders'); else localStorage.setItem('dp.reminders', r); if (e == null) localStorage.removeItem('dp.events'); else localStorage.setItem('dp.events', e); }
    ok('start link: only the app\'s own screens open', !Object.prototype.hasOwnProperty.call(RENDER, 'constructor') && !Object.prototype.hasOwnProperty.call(RENDER, '__proto__') && Object.prototype.hasOwnProperty.call(RENDER, 'settings'));
  })();

  // ---- v338: an old engine is named once, a current one never ----
  (function () {
    const C = window.CSS, was = localStorage.getItem('dp.oldEngine');
    try {
      window.CSS = { supports: () => true }; ok('old engine: a current one says nothing', oldEngineNote() === '');
      window.CSS = { supports: () => false }; localStorage.removeItem('dp.oldEngine'); const t = oldEngineNote();
      ok('old engine: named once', /old \(version/.test(t) && oldEngineNote() === '', t);
    } finally { window.CSS = C; if (was == null) localStorage.removeItem('dp.oldEngine'); else localStorage.setItem('dp.oldEngine', was); }
  })();

  // ---- v338: Excel's plain "CSV" on Windows is Windows-1252 ----
  (function () {
    const w = new Uint8Array([100, 97, 116, 101, 44, 106, 10, 50, 44, 99, 97, 102, 0xe9, 32, 0x80, 53, 32, 0xfc, 98, 101, 114]);   // date,j / 2,café €5 über
    ok('csv windows: café, € and ü read right', csvDecode(w.buffer) === 'date,j\n2,café €5 über', csvDecode(w.buffer));
    const u = new TextEncoder().encode('naïve café, தமிழ்'), one = new Uint8Array(u.length + 1); one.set(u); one[u.length] = 0xe9;
    ok('csv windows: a \ufffd that is really in the file does not count', csvDecode(new TextEncoder().encode('caf\ufffd cr\u00e8me \ufffd\ufffd').buffer) === 'caf\ufffd cr\u00e8me \ufffd\ufffd');
    ok('csv windows: UTF-8 with one broken byte stays UTF-8', /^naïve café, தமிழ்/.test(csvDecode(one.buffer)));
  })();

  // ---- open322: a CSV saved by Excel as "Unicode text" (UTF-16 with a byte order mark) reads right ----
  (function () {
    const txt = 'date\tmood\tjournal\r\n2026-12-01\t7\tதமிழ் café 😀\r\n', want = JSON.stringify([['date', 'mood', 'journal'], ['2026-12-01', '7', 'தமிழ் café 😀']]);
    const le = new Uint8Array(2 + txt.length * 2 + 4), be = new Uint8Array(le.length); le[0] = 0xff; le[1] = 0xfe;
    let n = 2; for (const ch of txt) for (let k = 0; k < ch.length; k++) { const u = ch.charCodeAt(k); le[n] = u & 255; le[n + 1] = u >> 8; n += 2; }
    const LE = le.slice(0, n); for (let i = 0; i < n; i += 2) { be[i] = LE[i + 1]; be[i + 1] = LE[i]; }
    const u8 = new TextEncoder().encode('\ufeff' + txt);
    ok('csv utf-16: little-endian with FF FE reads right', JSON.stringify(csvParse(csvDecode(LE.buffer))) === want, csvParse(csvDecode(LE.buffer)));
    ok('csv utf-16: big-endian with FE FF reads right', JSON.stringify(csvParse(csvDecode(be.slice(0, n).buffer))) === want);
    ok('csv utf-16: UTF-8 with and without a mark is read as before', JSON.stringify(csvParse(csvDecode(u8.buffer))) === want && JSON.stringify(csvParse(csvDecode(new TextEncoder().encode(txt).buffer))) === want);
  })();

  // ---- open322: the PDF report shows a dash alone, not "–h", for a number never logged ----
  (function () {
    const eSnap = localStorage.getItem('dp.entries'), jp = window.jspdf, sf = window.saveFile, said = [];
    const fake = function () { const d = new Proxy({ internal: { pageSize: { getWidth: () => 595, getHeight: () => 842 } }, text: t => { said.push(String(t)); },
      getTextWidth: t => String(t).length * 5, getFontSize: () => 11, getTextColor: () => '#000', output: () => new Blob(['x']) }, { get: (o, k) => k in o ? o[k] : () => d }); return d; };
    try {
      localStorage.setItem('dp.entries', JSON.stringify({ [addDays(todayStr(), -1)]: { mood: 6, habits: {}, updatedAt: '2026-01-01T00:00:00.000Z' } }));
      window.jspdf = { jsPDF: fake }; window.saveFile = async () => 'cancel';
      generatePdfReport();   // writes every line before its first await
      const all = said.join('\n');
      ok('pdf report: sleep and deep work never logged print "– / –", not "–h / –h"', said.includes('– / –') && !/–h/.test(all), said);
      ok('pdf report: …and a mood that was logged still prints with its scale', said.includes('6.0 / – (of 10)'), said);
      ok('printed report: the same rows use the unit only next to a number', !/\}h|'h \/ '|\+ 'h'/.test(downloadReport.toString()) && /fmt\(num\(dates,'sleepHours'\), 1, 'h'\)/.test(downloadReport.toString()));
    } finally {
      window.jspdf = jp; window.saveFile = sf;
      if (eSnap != null) localStorage.setItem('dp.entries', eSnap); else localStorage.removeItem('dp.entries');
    }
  })();

  // ---- open322: a page brought back by Back after "Delete everything" in another tab writes nothing back ----
  (function () {
    const was = localStorage.getItem('dp.wipeAt'), tw = window.tabWiped, tc = window.tabCatchUp; let wiped = 0, caught = 0;
    const show = () => { const ev = new Event('pageshow'); Object.defineProperty(ev, 'persisted', { value: true }); window.dispatchEvent(ev); };
    try {
      window.tabWiped = () => { wiped++; }; window.tabCatchUp = () => { caught++; };
      show();
      ok('pageshow: back from the browser\'s memory with nothing wiped, the page catches up as before', wiped === 0 && caught === 1, [wiped, caught]);
      localStorage.setItem('dp.wipeAt', String(Date.now() + 1)); show();
      ok('pageshow: after a wipe in another tab (dp.wipeAt changed) it goes the tabWiped way and does not catch up', wiped === 1 && caught === 1, [wiped, caught]);
      ok('pageshow: dp.wipeAt is left out of a backup', BACKUP_EXCLUDED.includes('wipeAt'));
    } finally {
      window.tabWiped = tw; window.tabCatchUp = tc;
      if (was != null) localStorage.setItem('dp.wipeAt', was); else localStorage.removeItem('dp.wipeAt');
    }
  })();

  // ---- open322: a Log drawn before a restore (or a wipe) in another tab does not save its old task count ----
  (function () {
    const keys = ['dp.entries', 'dp.tasks'], snap = keys.map(k => localStorage.getItem(k)), T = todayStr(), U = '2026-01-01T00:00:00.000Z';
    const snapLog = logDate, snapDraft = draft;
    try {
      localStorage.setItem('dp.tasks', JSON.stringify([1, 2, 3, 4, 5].map(i => ({ id: 'o' + i, text: 'old ' + i, done: false, created: T }))));
      localStorage.setItem('dp.entries', JSON.stringify({ [T]: { mood: 6, habits: {}, updatedAt: U } }));
      logDate = T; loadDraft(); renderToday();
      ok('tasks count: the Log counts 5 planned from the list', draft.tasksPlanned === 5, draft.tasksPlanned);
      // another tab restores a backup: two tasks, the day as it was then
      localStorage.setItem('dp.tasks', JSON.stringify([{ id: 'n1', text: 'new 1', done: false, created: T }, { id: 'n2', text: 'new 2', done: true, doneDate: T, created: T }]));
      localStorage.setItem('dp.entries', JSON.stringify({ [T]: { mood: 4, tasksDone: 1, tasksPlanned: 2, habits: {}, updatedAt: U } }));
      draft.energy = 7; saveDraftNow(logDate, draft);   // the old page saves a tap made before it caught up
      const en = DB.entry(T) || {};
      ok('tasks count: the save counts the list as it is now (2 planned, 1 done), not the 5 it drew', en.tasksPlanned === 2 && en.tasksDone === 1, en);
      ok('tasks count: …and the restored mood stays, the tap is kept', en.mood === 4 && en.energy === 7, en);
      localStorage.setItem('dp.tasks', '[]'); localStorage.setItem('dp.entries', '{}');
      loadDraft(); renderToday();
      ok('tasks count: after everything is deleted the Log counts 0 planned', draft.tasksPlanned === 0 && draft.tasksDone === 0, [draft.tasksPlanned, draft.tasksDone]);
    } finally {
      logDate = snapLog; draft = snapDraft;
      keys.forEach((k, i) => { if (snap[i] != null) localStorage.setItem(k, snap[i]); else localStorage.removeItem(k); });
    }
  })();

  // ---- open322: with reduced motion the month film shows the same pictures, standing still ----
  (function () {
    const ctx = () => { const log = []; return new Proxy({}, { get: (o, k) => k === 'log' ? log : k === 'measureText' ? (t => ({ width: String(t).length * 20 })) : k === 'createRadialGradient' ? ((...q) => { log.push('grad ' + q.map(Math.round)); return { addColorStop() {} }; }) : ((...q) => { log.push(k + ' ' + q.map(v => typeof v === 'number' ? Math.round(v * 100) / 100 : v).join(',')); }),
      set: (o, k, v) => { log.push(k + '=' + (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v)); return true; } }); };
    const fd = { month: 'December', year: '2026', cells: Array.from({ length: 31 }, (_, i) => ({ mood: i % 3 ? 6 : null, logged: true })), lead: 2, logged: 20, avgMood: 6.2,
      best: { date: '2026-12-05', mood: 9 }, quote: 'A good day at the sea', habits: [{ emoji: '🚶', label: 'Walk', done: 10, pct: 50 }], stats: [{ v: 12, d: 0, u: 'h', l: 'deep work' }], photo: null, next: 'January' };
    const col = { bg: [0, 0, 0], text: [255, 255, 255], dim: [200, 200, 200], accent: [100, 100, 255], display: 'a', body: 'b' };
    const moving = still => { const F = { col, fd, scenes: filmScenes(fd), still, logo: null, img: null }; let acc = 0, n = 0;
      F.scenes.forEach(sc => { const pics = [0.1, 0.5, 0.9].map(f => { const x = ctx(); filmDraw(x, F, acc + sc.dur * f); return x.log.join('|'); }); if (pics.some(p => p !== pics[0])) n++; acc += sc.dur; }); return n; };
    ok('film: without reduced motion every part moves', moving(false) === filmScenes(fd).length, moving(false));
    ok('film: with reduced motion no part moves (one picture a part)', moving(true) === 0, moving(true));
    ok('film: the player asks the phone (prefers-reduced-motion) when it opens', /still: liftReduced\(\)/.test(filmOpen.toString()));
  })();

  // ---- open322: a habit's note opens from the keyboard too (N, or the menu key), not only by a long press ----
  (function () {
    const eSnap = localStorage.getItem('dp.entries'), snapLog = logDate, snapDraft = draft, T = todayStr(), plain = HABITS.filter(h => !goalFor(h.key)), h0 = plain[0], h1 = plain[1] || plain[0];
    if (!h0) { ok('habit note: (no habit without a goal to try)', true); return; }
    try {
      localStorage.setItem('dp.entries', JSON.stringify({ [T]: { mood: 6, habits: {}, hnotes: { [h0.key]: 'legs, 45 min' }, updatedAt: '2026-01-01T00:00:00.000Z' } }));
      logDate = T; show('today'); loadDraft(); renderToday();
      const chip = k => document.querySelector(`#s-today [data-habit="${k}"][tabindex]`), c0 = chip(h0.key);
      ok('habit note: a chip names its key (aria-keyshortcuts) and says when it has a note', !!c0 && c0.getAttribute('aria-keyshortcuts') === 'N' && /has a note/.test(c0.textContent), c0 && c0.outerHTML);
      c0.focus(); const kd = new KeyboardEvent('keydown', { key: 'n', bubbles: true, cancelable: true }); c0.dispatchEvent(kd);
      ok('habit note: N on a focused habit opens its note, with the note in it, and types no n', hnoteIsOpen() && _hn && _hn.key === h0.key && document.getElementById('hn-text').value === 'legs, 45 min' && kd.defaultPrevented, _hn);
      ok('…and the focus is to go back to the habit when it closes', _hn && _hn.back === `#s-today [data-habit="${h0.key}"]`, _hn);
      hnoteClose();
      const c1 = chip(h1.key), cm = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); c1.dispatchEvent(cm);
      ok('habit note: the menu key (Shift+F10) on a habit opens its note', hnoteIsOpen() && cm.defaultPrevented, _hn); hnoteClose();
      const tm = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); Object.defineProperty(tm, 'pointerType', { value: 'touch' }); c1.dispatchEvent(tm);
      ok('habit note: a phone\'s own long-press menu event opens nothing by itself (the hold does)', !hnoteIsOpen() && tm.defaultPrevented);
      const ck = new KeyboardEvent('keydown', { key: 'n', ctrlKey: true, bubbles: true, cancelable: true }); c0.dispatchEvent(ck);
      ok('habit note: Ctrl+N is left alone', !hnoteIsOpen() && !ck.defaultPrevented);
    } finally {
      hnoteClose(); logDate = snapLog; draft = snapDraft;
      if (eSnap != null) localStorage.setItem('dp.entries', eSnap); else localStorage.removeItem('dp.entries');
    }
  })();

  // ---- open322: the public pages no longer call Google Drive "being tested" (open to everyone since v321) ----
  (function () {
    const read = f => { try { const x = new XMLHttpRequest(); x.open('GET', f, false); x.send(); return x.status === 200 || (x.status === 0 && x.responseText) ? x.responseText : null; } catch (e) { return null; } };
    const t = read('llms.txt');
    if (t == null) { ok('llms.txt: (could not be read from here, nothing to check)', true); return; }
    ok('llms.txt: Google Drive is not "being tested", and is off until connected', /Google Drive/.test(t) && !/being tested|in testing|Labs/i.test(t.split('\n').filter(l => /Drive/.test(l)).join('\n')) && /off until connected/.test(t), t.split('\n').filter(l => /Drive/.test(l)));
  })();

  // ---- hunt3: a habit named like a daily field keeps out of that field's column in Daylog's own CSV ----
  (function () {
    const eSnap = localStorage.getItem('dp.entries'), hSnap = localStorage.getItem('dp.habitcfg'), sf = window.saveFile;
    const D1 = addDays(todayStr(), -2), D2 = addDays(todayStr(), -3), U = '2026-01-01T00:00:00.000Z';
    try {
      localStorage.setItem('dp.habitcfg', JSON.stringify(habitCfg().concat([{ key: 'ch1700000000000', emoji: '💧', label: 'Water' }])));
      localStorage.setItem('dp.entries', JSON.stringify({ [D1]: { mood: 6, water: 8, habits: { ch1700000000000: true }, updatedAt: U }, [D2]: { mood: 6, water: 1, habits: { workout: true }, updatedAt: U } }));
      let out = ''; window.saveFile = (n, c) => { out = c; }; exportCSV(); window.saveFile = sf;
      const d = entriesFromCSV(out).days, a = d[D1] || {}, b = d[D2] || {};
      ok('own CSV: 8 glasses of water and the habit "Water" both come back', a.water === 8 && objOf(a.habits).ch1700000000000 === true, a);
      ok('own CSV: …and 1 glass is not a tick of that habit', b.water === 1 && !objOf(b.habits).ch1700000000000 && objOf(b.habits).workout === true, b);
    } finally {
      window.saveFile = sf;
      if (eSnap != null) localStorage.setItem('dp.entries', eSnap); else localStorage.removeItem('dp.entries');
      if (hSnap != null) localStorage.setItem('dp.habitcfg', hSnap); else localStorage.removeItem('dp.habitcfg');
    }
  })();

  // ---- hunt3: two tabs on the Gym: a tick or a note in one does not take away what the other saved ----
  (function () {
    const gSnap = localStorage.getItem('dp.gym'), aSnap = localStorage.getItem('dp.gymAt'), eSnap = localStorage.getItem('dp.entries');
    try {
      localStorage.setItem('dp.gym', '{}'); localStorage.removeItem('dp.gymAt');
      navigateTo('gym'); gymDayId = 'day1'; gymView = 'day'; renderGym();
      const T = gymDate, btn = [...document.querySelectorAll('#s-gym [data-ex-toggle]')];
      if (btn.length < 2) { ok('gym two tabs: the day has two exercises to tick', false, btn.length); return; }
      const k0 = dkey('day1', btn[0].dataset.exToggle), k1 = dkey('day1', btn[1].dataset.exToggle);
      // the other tab ticks the first exercise and writes a note on it (this tab's screen does not know)
      const g = DB.gym(); g[T] = { done: { [k0]: true }, log: { [k0]: '3 x 10' } }; DB.saveGym(g);
      btn[1].click();
      const day = DB.gymDay(T);
      ok('gym two tabs: a tick here keeps the tick and note made in the other tab', day.done[k0] === true && day.done[k1] === true && day.log[k0] === '3 x 10', day);
      ok('gym two tabs: …and the day counts both', (DB.entry(T) || {}).workoutsDone === 2, DB.entry(T));
      document.querySelector('#s-gym [data-ex-toggle="' + btn[1].dataset.exToggle + '"]').click();
      ok('gym two tabs: unticking here still unticks', DB.gymDay(T).done[k1] === false && DB.gymDay(T).done[k0] === true, DB.gymDay(T));
    } finally {
      if (gSnap != null) localStorage.setItem('dp.gym', gSnap); else localStorage.removeItem('dp.gym');
      if (aSnap != null) localStorage.setItem('dp.gymAt', aSnap); else localStorage.removeItem('dp.gymAt');
      if (eSnap != null) localStorage.setItem('dp.entries', eSnap); else localStorage.removeItem('dp.entries');
      gymView = 'home'; navigateTo('today');
    }
  })();

  // ---- hunt3: Search finds words in every text field of a day, and Tamil or Hindi typed either way ----
  (function () {
    const eSnap = localStorage.getItem('dp.entries'), qSnap = searchQ;
    const T = todayStr(), D = addDays(T, -5);
    try {
      localStorage.setItem('dp.entries', JSON.stringify({ [D]: { mood: 6, journal: 'நான் கொஞ்சம் படித்தேன்', gratitude: 'grateful for mangoes', keyInsight: 'मुझे \u0958लम मिली', intent: 'call grandmother', hnotes: { workout: 'knee felt sore' }, habits: { workout: true }, updatedAt: new Date().toISOString() } }));
      const found = q => (runSearch(q).match(/data-sr="log"/g) || []).length;
      ok('search: a daily field like "Grateful for" is found', found('mangoes') === 1, found('mangoes'));
      ok('search: …a key insight in Hindi, and a habit note', found('मुझे') === 1 && found('knee sore') === 1, [found('मुझे'), found('knee sore')]);
      ok('search: …and the morning intention', found('grandmother') === 1, found('grandmother'));
      // the same Tamil word, typed with the vowel sign as one character or as two (keyboards differ)
      ok('search: Tamil typed with the other form of a vowel sign still matches', found('\u0B95\u0BC6\u0BBE\u0B9E\u0BCD\u0B9A\u0BAE\u0BCD') === 1, found('\u0B95\u0BC6\u0BBE\u0B9E\u0BCD\u0B9A\u0BAE\u0BCD'));
      ok('search: Hindi with the dot typed apart (क + ़) matches क़', found('\u0915\u093C\u0932\u092E') === 1, found('\u0915\u093C\u0932\u092E'));
      ok('search: the snippet shows the field that matched', /mangoes/.test(runSearch('mangoes')), runSearch('mangoes').slice(0, 300));
    } finally {
      searchQ = qSnap;
      if (eSnap != null) localStorage.setItem('dp.entries', eSnap); else localStorage.removeItem('dp.entries');
    }
  })();

  // ---- hunt3: a letter already opened stays readable when a flight west puts the date back a day ----
  (function () {
    const lSnap = localStorage.getItem('dp.letters'), tsSnap = window.todayStr, ltSnap = _lt;
    const T = todayStr(), Y = addDays(T, -1);
    try {
      localStorage.setItem('dp.letters', JSON.stringify([{ id: 'Lh3', created: addDays(T, -40), at: 1, openOn: T, text: 'Dear me, தமிழ்', sealed: true, sealedAt: 1, openedAt: Date.now() - 3600000 }]));
      window.todayStr = x => (x ? tsSnap(x) : Y);   // the same moment, in a zone where it is still yesterday
      navigateTo('letters'); _lt = { mode: 'read', id: 'Lh3' }; renderLetters();
      const html = document.getElementById('s-letters').innerHTML;
      ok('letters: an opened letter is still readable after the date goes back', /Dear me, தமிழ்/.test(html) && !!_lt, html.slice(0, 200));
      _lt = null; renderLetters();
      const list = document.getElementById('s-letters').innerHTML;
      ok('letters: …and is listed once, under Opened, not again as sealed', !/Opens tomorrow/.test(list) && /data-lt-read="Lh3"/.test(list), list.length);
      localStorage.setItem('dp.letters', JSON.stringify([{ id: 'Lh4', created: addDays(T, -40), at: 1, openOn: T, text: 'not yet', sealed: true, sealedAt: 1, openedAt: null }]));
      _lt = { mode: 'read', id: 'Lh4' }; renderLetters();
      ok('letters: one not opened yet stays sealed on that earlier date', !/not yet/.test(document.getElementById('s-letters').innerHTML) && !_lt);
    } finally {
      window.todayStr = tsSnap; _lt = ltSnap;
      if (lSnap != null) localStorage.setItem('dp.letters', lSnap); else localStorage.removeItem('dp.letters');
      navigateTo('today');
    }
  })();

  // ---- v253: the Log's save path (independent review: lost typing, wrong day) ----
  (function () {
    const T0 = todayStr(), dA = addDays(T0, -2), dB = addDays(T0, -3);
    const eSnap = localStorage.getItem('dp.entries'), ldSnap = logDate, tsSnap = window.todayStr;
    const ent = d => (DB.entries()[d] || {});
    const jt = () => document.querySelector('#s-today [data-txt=journal]');
    const typeJ = (txt) => { const t = jt(); if (!t) { ok('the Log has a journal box', false); return; } t.value = txt; t.dispatchEvent(new Event('input', { bubbles: true })); };
    try {
      const e = DB.entries(); delete e[T0]; delete e[dA]; delete e[dB]; localStorage.setItem('dp.entries', JSON.stringify(e));
      navigateTo('today');
      typeJ('Walked to the lake');
      ok('(typing schedules an autosave)', !!_pendingSave && ent(T0).journal !== 'Walked to the lake');
      navigateTo('today');                                   // a re-render inside the 700 ms
      ok('re-opening the Log inside the autosave delay keeps what was typed', ent(T0).journal === 'Walked to the lake' && jt().value === 'Walked to the lake', [ent(T0).journal, jt() && jt().value]);
      typeJ('Walked to the lake. Then dinner.');
      applyRemoteState({ touched: 1, entries: {} });         // a sync pull lands mid-typing
      ok('a sync pull mid-typing saves the typing first', ent(T0).journal === 'Walked to the lake. Then dinner.' && !_pendingSave);
      typeJ('Typed right before switching apps');
      window.dispatchEvent(new Event('pagehide'));
      ok('closing or hiding the app saves the pending typing', ent(T0).journal === 'Typed right before switching apps' && !_pendingSave);
      // a pending save for another day is not cancelled by Done on this one
      logDate = dA; openToday(); typeJ('About day A');
      logDate = T0; draft = JSON.parse(JSON.stringify(DB.entry(T0))); // the draft was replaced without loadDraft
      document.getElementById('save-entry') && document.getElementById('save-entry').click();
      ok('Done does not throw away a pending save for another day', ent(dA).journal === 'About day A', ent(dA));

      // midnight: the Log open as "Today" moves to the new today when the app comes back
      navigateTo('today');
      const tomorrow = addDays(T0, 1);
      window.todayStr = () => tomorrow;
      logRollover();
      ok('the Log left open overnight moves to the new day', logDate === tomorrow && document.getElementById('screen-title').textContent === 'Today' && document.getElementById('log-date').max === tomorrow, [logDate, document.getElementById('log-date') && document.getElementById('log-date').max]);
      window.todayStr = tsSnap;
      logDate = dA; openToday();
      window.todayStr = () => tomorrow; logRollover(); window.todayStr = tsSnap;
      ok('…but a past day opened on purpose stays put', logDate === dA);
      navigateTo('today'); jt().focus();
      window.todayStr = () => tomorrow; logRollover(); window.todayStr = tsSnap;
      ok('…and nothing moves while you are typing', logDate === T0);
      jt().blur();

      // dictation started on one day never writes into another day's journal
      const SRsnap = window.SpeechRecognition; let rec = null, aborted = false;
      window.SpeechRecognition = function () { rec = this; this.start = () => {}; this.stop = () => {}; this.abort = () => { aborted = true; }; };
      const res = t => ({ results: [Object.assign([{ transcript: t }], { isFinal: true })] });
      navigateTo('today'); typeJ('TODAY notes');
      const mic = document.createElement('button');
      dictateInto('[data-txt=journal]', mic);
      rec.onresult(res('went for a run'));
      ok('(dictation writes into the open day)', ent(T0).journal === 'TODAY notes went for a run ' || jt().value === 'TODAY notes went for a run ', jt().value);
      flushAutosave();
      const e2 = DB.entries(); e2[dB] = { journal: 'YESTERDAY: the trip', habits: {} }; localStorage.setItem('dp.entries', JSON.stringify(e2));
      logDate = dB; openToday();
      rec.onresult(res('went for a run and'));
      flushAutosave();
      ok('switching day mid-dictation leaves the other day\'s journal alone', ent(dB).journal === 'YESTERDAY: the trip' && jt().value === 'YESTERDAY: the trip', [ent(dB).journal, jt().value]);
      ok('…and stops listening', aborted);
      stopDictation && (_recogOn = false, _recog = null, _recogBtn = null);
      window.SpeechRecognition = SRsnap;
      ok('dictation into a field outside the Log is never "stale"', dictStaleCheck(document.createElement('textarea'))() === false);

      // tags: whole tags only
      ok('hasTag matches a whole tag, any case, before punctuation', hasTag('A day. #Content.', '#content') && hasTag('#content', '#content') && !hasTag('for #contentcreation', '#content') && !hasTag('#content-ish', '#content') && !hasTag('a#content', '#content'));
      navigateTo('today'); typeJ('Filmed two reels for #contentcreation today');
      const w = document.createElement('button'); w.dataset.mmword = 'Content'; document.getElementById('s-today').appendChild(w);
      w.click();
      ok('tagging "Content" next to #contentcreation adds the tag', draft.journal === 'Filmed two reels for #contentcreation today #content', draft.journal);
      w.click();
      ok('…and untagging removes only it, never part of another tag', draft.journal === 'Filmed two reels for #contentcreation today', draft.journal);
      w.remove();

      // a sample day you write in is yours
      saveDraftNow(dA, { sample: true, journal: 'REAL: my sister visited', habits: {} });
      ok('saving a sample day makes it a real entry ("Clear sample" keeps it)', ent(dA).journal === 'REAL: my sister visited' && ent(dA).sample === undefined);

      // Workout from a past day's Log
      logDate = dA; openToday();
      const g = document.getElementById('log-open-gym') || Object.assign(document.createElement('button'), { id: 'log-open-gym' });
      if (!g.isConnected) document.getElementById('s-today').appendChild(g);
      ok('the Log\'s workout button names the day it opens', !document.getElementById('log-open-gym').textContent.includes("today's") || logDate === todayStr());
      g.click();
      ok('…and opens THAT day\'s gym, not today\'s', document.getElementById('s-gym').classList.contains('on') && gymDate === dA, gymDate);
    } finally {
      window.todayStr = tsSnap; flushAutosave();
      if (eSnap != null) localStorage.setItem('dp.entries', eSnap); else localStorage.removeItem('dp.entries');
      logDate = ldSnap; navigateTo('today');
    }
  })();

  // ---- Home-screen widget (Play build 121): what it is sent, and its one-tap mood ----
  (function () {
    const T0 = todayStr();
    const eSnap = localStorage.getItem('dp.entries'), capSnap = window.Capacitor;
    const ent = d => (DB.entries()[d] || {});
    const dOf = at => todayStr(new Date(at));
    const clear = (...ds) => { const e = DB.entries(); ds.forEach(d => delete e[d]); localStorage.setItem('dp.entries', JSON.stringify(e)); };
    const setEnt = (d, patch) => { const e = DB.entries(); e[d] = Object.assign({ habits: {} }, e[d], patch); localStorage.setItem('dp.entries', JSON.stringify(e)); };
    try {
      flushAutosave();
      window.Capacitor = undefined;
      let threw = false; try { pushWidgetData(); } catch (x) { threw = true; }
      ok('widget: with no WidgetBridge (the web, Play builds up to 120) pushWidgetData does nothing and never throws', !threw && widgetPlugin() === null);

      const sent = [];
      window.Capacitor = { Plugins: { WidgetBridge: { update: o => { sent.push(o); return Promise.resolve({ ok: true }); } } } };
      const last = () => sent[sent.length - 1] || {};
      clear(T0);
      pushWidgetData();
      ok('widget: an unlogged today is sent as not logged, with the day it is about', last().day === T0 && last().logged === false && last().mood === null && typeof last().streak === 'number', last());
      ok('…and no journal or other typed text is ever sent to it', !Object.keys(last()).some(k => /journal|text|note|wins|title/i.test(k)), Object.keys(last()));
      setEnt(T0, { timeSummary: { work: 60 }, autoAt: { timeSummary: 1 } });
      pushWidgetData();
      ok('…a day with only an auto-filled time summary still shows as not logged', last().logged === false, last());

      // every tap below is inside one calendar day, even when the suite runs just after midnight
      let n = Date.now(); if (dOf(n - 10000) !== dOf(n)) n -= 11000;
      const D = dOf(n);
      let r = widgetTapsApply([{ action: 'mood', mood: 7, at: n - 4000 }], n);
      ok('widget tap: the mood is saved on the day it was tapped, through the Log save path', ent(D).mood === 7 && !!ent(D).updatedAt && r.saved.length === 1 && r.saved[0].date === D, ent(D));
      ok('…keeping what other screens filled in, and leaving energy alone', (D !== T0 || (ent(D).timeSummary || {}).work === 60) && ent(D).energy === undefined, ent(D));
      ok('…and the widget is refreshed with it', D !== T0 || (last().mood === 7 && last().logged === true), last());

      setEnt(D, { mood: 3, journal: 'kept', updatedAt: new Date(n - 1000).toISOString() });
      r = widgetTapsApply([{ action: 'mood', mood: 9, at: n - 2000 }], n);
      ok('widget tap: an older queued tap never overwrites a mood saved after it', ent(D).mood === 3 && r.kept.includes(D) && !r.saved.length, [ent(D).mood, r]);
      r = widgetTapsApply([{ action: 'mood', mood: 9, at: n - 500 }], n);
      ok('…a tap newer than the last edit changes it, and keeps the rest of the day', ent(D).mood === 9 && ent(D).journal === 'kept', ent(D));

      setEnt(D, { updatedAt: new Date(n - 9000).toISOString() });
      r = widgetTapsApply([{ action: 'mood', mood: 1, at: n - 1000 }, { action: 'mood', mood: 5, at: n - 3000 }], n);
      ok('widget taps: several on one day, in any order: the newest wins', ent(D).mood === 1 && r.saved.length === 1, ent(D).mood);
      const ua = ent(D).updatedAt;
      r = widgetTapsApply([{ action: 'mood', mood: 1, at: n - 50 }], n);
      ok('…a tap for the mood already set writes nothing', ent(D).updatedAt === ua && r.saved.length === 1);

      const Y = addDays(D, -1), yAt = new Date(Y + 'T21:30:00').getTime();
      clear(Y);
      r = widgetTapsApply([{ action: 'mood', mood: 8, at: yAt }, { action: 'open', at: n - 100 }], n);
      ok('widget tap: one tapped before midnight lands on that day, not on the day the app opened', ent(Y).mood === 8 && r.saved.some(s => s.date === Y) && r.any, ent(Y));
      setEnt(D, { updatedAt: new Date(n - 9000).toISOString() });
      r = widgetTapsApply([{ action: 'mood', mood: 6, at: n + 86400000 }], n);
      ok('…a tap stamped in the future (a clock change) counts as now, on today', ent(D).mood === 6 && r.saved[0].date === D, ent(D).mood);

      const before = JSON.stringify(DB.entries());
      r = widgetTapsApply([{ action: 'mood', mood: 0, at: n }, { action: 'mood', mood: 11, at: n }, { action: 'mood', mood: 'x', at: n },
        { action: 'mood', mood: 5 }, { action: 'nope', mood: 5, at: n }, null, 7], n);
      ok('widget taps: out-of-range moods, missing times and unknown actions change nothing', JSON.stringify(DB.entries()) === before && !r.saved.length && !r.kept.length, r);
      ok('…and an empty or missing queue is nothing at all', !widgetTapsApply([]).any && !widgetTapsApply(undefined).any);
    } finally {
      window.Capacitor = capSnap;
      if (eSnap != null) localStorage.setItem('dp.entries', eSnap); else localStorage.removeItem('dp.entries');
    }
  })();

  // ---- v254: the app says when the Sheet's script is an old copy ----
  (function () {
    const keys = ['dp.sheetScript', 'dp.settings'];
    const snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const tSnap = window.toast, toasts = []; window.toast = (m) => toasts.push(m);
    const pspSnap = settingsPage;
    // pull through the real pullState; jsdom never loads the <script>, so answer it by hand
    // (jsdom's 404 for the script lands later and would call done(false) after the test; detach it)
    const answer = (args) => { const cb = Object.keys(window).filter(k => /^dpcb\d+$/.test(k)).pop(); const el = document.querySelector('script[src*="callback=' + cb + '&"]'); if (el) el.onerror = null; window[cb](...args); };
    const pull = (args) => { let done = null; pullState(ok => { done = ok; }); answer(args); return done; };
    const U1 = 'https://script.google.com/macros/s/ONE/exec', U2 = 'https://script.google.com/macros/s/TWO/exec';
    try {
      localStorage.removeItem('dp.sheetScript');
      const st = DB.settings(); st.syncUrl = U1; DB.saveSettings(st);
      ok('a pull from the current script is not "old"', pull([{}, { script: SHEET_SCRIPT }]) === true && !sheetScriptOld(U1) && !toasts.length, toasts);
      ok('a pull from a copy pasted before versions (one argument) is old', pull([{}]) === true && sheetScriptOld(U1));
      ok('…and says so once', toasts.length === 1 && /Sheet script is out of date/.test(toasts[0]) && /Backup & restore/.test(toasts[0]), toasts);
      pull([{}]); pull([{}]);
      ok('…not on every open', toasts.length === 1, toasts.length);
      ok('an older numbered copy is old too', pull([{}, { script: SHEET_SCRIPT - 1 }]) && sheetScriptOld(U1));
      ok('a newer copy than this app knows is not old', pull([{}, { script: SHEET_SCRIPT + 1 }]) && !sheetScriptOld(U1));
      pull([{}]);
      ok('it is kept per link: a new link is not judged by the old one', sheetScriptOld(U1) && !sheetScriptOld(U2) && !sheetScriptOld(''));
      settingsPage = 'data'; renderSettings();
      const box = document.getElementById('sync-old');
      ok('Settings ▸ Backup & restore shows how to update an old copy', !!box && /New version/.test(box.textContent) && !!box.querySelector('a[href="sheets-setup.html#update"]'), box && box.textContent.slice(0, 80));
      settingsPage = null; renderSettings();
      const rowSub = [...document.querySelectorAll('#s-settings [data-set-page="data"]')].map(b => b.textContent).join('');
      ok('…and the Settings home row says so', /Sheet script is out of date/.test(rowSub), rowSub);
      pull([{}, { script: SHEET_SCRIPT }]);
      settingsPage = 'data'; renderSettings();
      ok('once the new copy answers, the notice goes', !document.getElementById('sync-old') && !sheetScriptOld(U1));
      localStorage.setItem('dp.sheetScript', JSON.stringify({ url: U1, v: 1 }));
      const sn = document.getElementById('sync-now');
      if (sn) { sn.click(); answer([{}]); }
      ok('a Sync now that finds an old copy shows the notice at once, without leaving the page', !!sn && !!document.getElementById('sync-old') && settingsPage === 'data');
      ok('which script answered is this device\'s, never in a backup', BACKUP_EXCLUDED.includes('sheetScript'));
    } finally {
      window.toast = tSnap; settingsPage = pspSnap; clearTimeout(pushTimer); _pushPending = null;
      Object.keys(window).filter(k => /^dpcb\d+$/.test(k)).forEach(k => { delete window[k]; });
      document.querySelectorAll('script[src*="type=pull"]').forEach(x => x.remove());
      keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
      renderSettings();
    }
  })();

  // ---- v254: a failed pull says why, once, and never hangs or raises the crash sheet ----
  (function () {
    const keys = ['dp.sheetScript', 'dp.settings', 'dp.errlog', 'dp.onboarded'];
    const snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const tSnap = window.toast, toasts = []; window.toast = (m, err) => toasts.push((err ? 'ERR ' : '') + m);
    const fSnap = window.fetch, sent = []; window.fetch = (u, o) => { sent.push(o && o.body); return Promise.resolve({ ok: true }); };
    const stSnap = window.setTimeout, pspSnap = settingsPage;
    const lastCb = () => Object.keys(window).filter(k => /^dpcb\d+$/.test(k)).pop();
    const lastScript = () => [...document.querySelectorAll('script[src*="type=pull"]')].pop();
    // start a pull and hand back its script element, with jsdom's own late 404 detached
    const start = () => { const calls = []; pullState((ok, why) => calls.push([ok, why])); const el = lastScript(); const on = { error: el.onerror, load: el.onload }; el.onerror = el.onload = null; return { calls, el, on, cb: lastCb() }; };
    try {
      const st = DB.settings(); st.syncUrl = 'https://script.google.com/macros/s/FAIL/exec'; DB.saveSettings(st);
      const open0 = _pullsOpen;
      let p = start(); p.on.error();
      ok('a link that does not load: done(false, "unreachable")', JSON.stringify(p.calls) === '[[false,"unreachable"]]', p.calls);
      ok('…the script is gone and the pull no longer counted as open', !p.el.isConnected && _pullsOpen === open0);
      Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
      p = start(); p.on.error();
      delete navigator.onLine;
      ok('no connection: done(false, "offline")', JSON.stringify(p.calls) === '[[false,"offline"]]', p.calls);
      p = start(); p.on.load(); p.on.error();
      ok('a reply that loads but never calls back: done(false, "unreadable"), once', JSON.stringify(p.calls) === '[[false,"unreadable"]]', p.calls);
      ok('…and an answer that turns up later finds a harmless callback', typeof window[p.cb] === 'function' && (window[p.cb]({ touched: 1 }), true));
      let fired = null; window.setTimeout = (fn, ms) => { if (ms === PULL_WAIT) { fired = fn; return 0; } return stSnap(fn, ms); };
      p = start(); window.setTimeout = stSnap;
      ok('a pull waits PULL_WAIT for its answer', typeof fired === 'function' && PULL_WAIT >= 15000);
      fired && fired(); p.on.load();
      ok('no answer in time: done(false, "timeout"), once', JSON.stringify(p.calls) === '[[false,"timeout"]]', p.calls);
      const shown0 = _crashShown;
      p = start(); window[p.cb]({ get touched() { throw new Error('boom'); } });
      ok('a state the merge throws on: done(false, "unreadable"), and logged', JSON.stringify(p.calls) === '[[false,"unreadable"]]' && /sync pull: boom/.test(localStorage.getItem('dp.errlog') || ''), p.calls);
      document.querySelectorAll('#crash-sheet').forEach(x => x.remove()); _crashShown = shown0;
      p = start(); window[p.cb]({}, { script: SHEET_SCRIPT }); p.on.load();
      ok('a good answer: done(true) once, even though load fires after it', JSON.stringify(p.calls) === '[[true,null]]' || JSON.stringify(p.calls) === '[[true,undefined]]' || (p.calls.length === 1 && p.calls[0][0] === true), p.calls);
      ok('…and its callback is removed', !(p.cb in window));
      // "Script error." from a pull's reply is the pull's to report, not the crash sheet's
      p = start();
      window.dispatchEvent(new ErrorEvent('error', { message: 'Script error.', filename: '' }));
      ok('a reply that does not parse does not raise the crash sheet', !_crashShown && !document.getElementById('crash-sheet'));
      window.dispatchEvent(new ErrorEvent('error', { message: 'Uncaught SyntaxError: Invalid or unexpected token', filename: p.el.src, lineno: 1 }));
      ok('…nor does the same from this origin, which names the pull\'s URL', !_crashShown && !document.getElementById('crash-sheet'));
      window.dispatchEvent(new ErrorEvent('error', { message: 'Uncaught TypeError: x is not a function', filename: 'https://daylog.test/app.js', lineno: 9 }));
      ok('…while a real error during a pull still does', _crashShown && !!document.getElementById('crash-sheet'));
      document.querySelectorAll('#crash-sheet').forEach(x => x.remove()); _crashShown = shown0;
      p.on.load();
      window.dispatchEvent(new ErrorEvent('error', { message: 'Script error.', filename: '' }));
      ok('…and for five minutes after a pull ended (a reply can land after the timeout), it still does not', !_crashShown && !document.getElementById('crash-sheet'));
      const pe = _pullEnded; _pullEnded = Date.now() - 6 * 60000;
      window.dispatchEvent(new ErrorEvent('error', { message: 'Script error.', filename: '' }));
      ok('…but with no pull open or recent, "Script error." still does', _crashShown && !!document.getElementById('crash-sheet'));
      _pullEnded = pe;
      document.querySelectorAll('#crash-sheet').forEach(x => x.remove()); _crashShown = shown0;
      // what the buttons say
      settingsPage = 'data'; renderSettings(); toasts.length = 0; sent.length = 0;
      document.getElementById('sync-now').click(); lastScript().onerror();
      ok('Sync now that reaches nothing says so, not "Synced ✅"', toasts.length === 2 && toasts[1].startsWith('ERR Could not reach your Sheet') && !toasts.some(t => /Synced/.test(t)), toasts);
      ok('…and does not push', sent.length === 0, sent.length);
      toasts.length = 0; document.getElementById('sync-now').click(); lastScript().onload();
      ok('Sync now with an unreadable copy points at the script', /could not be read/.test(toasts[1] || ''), toasts);
      toasts.length = 0; document.getElementById('sync-now').click(); window[lastCb()]({}, { script: SHEET_SCRIPT });
      ok('Sync now that works still says "Synced ✅"', toasts[1] === 'Synced ✅', toasts);
      renderSettings(); toasts.length = 0;
      document.getElementById('sync-url').value = 'https://script.google.com/macros/s/FAIL2/exec';
      document.getElementById('save-sync').click(); lastScript().onerror();
      ok('Connect to a link that does not load says so, not "Connected (nothing to pull yet)"', toasts.some(t => t.startsWith('ERR Could not reach')) && !toasts.some(t => /nothing to pull/.test(t)), toasts);
      let out = null;
      syncLinkRestore('https://script.google.com/macros/s/R/exec', (status) => { out = status; }); lastScript().onload();
      ok('restoring from a sheet whose copy cannot be read ends, as "unreadable"', out === 'unreadable', out);
      out = null; syncLinkRestore('https://script.google.com/macros/s/R/exec', (status) => { out = status; }); lastScript().onerror();
      ok('…and from one that does not load, as "unreachable"', out === 'unreachable', out);
      out = null; window.setTimeout = (fn, ms) => { if (ms === PULL_WAIT) { fired = fn; return 0; } return stSnap(fn, ms); };
      syncLinkRestore('https://script.google.com/macros/s/SLOW/exec', (status) => { out = status; }); window.setTimeout = stSnap; fired();
      // audit 3: not kept in Settings (a "Start fresh" after it stamped defaults that later beat the Sheet); the box keeps it for the retry
      ok('…and from one that does not answer in time, as "timeout", with the link not kept in Settings', out === 'timeout' && DB.settings().syncUrl === '' && !localStorage.getItem('dp.pullFirst'), out);
      ok('every failure has its own words', new Set(['offline', 'timeout', 'unreadable', 'unreachable'].map(syncFailMsg)).size === 4);
      ok('no pull is left open', _pullsOpen === open0, _pullsOpen);
    } finally {
      window.toast = tSnap; window.fetch = fSnap; window.setTimeout = stSnap; settingsPage = pspSnap; try { delete navigator.onLine; } catch (e) {}
      clearTimeout(pushTimer); _pushPending = null;
      Object.keys(window).filter(k => /^dpcb\d+$/.test(k)).forEach(k => { delete window[k]; });
      document.querySelectorAll('script[src*="type=pull"]').forEach(x => { x.onerror = x.onload = null; x.remove(); });
      keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
      renderSettings();
    }
  })();

  // ---- v254: Memories — pages with properties, links, videos ----
  (function () {
    const keys = ['dp.docs', 'dp.navcfg'];
    const snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const tSnap = window.toast; window.toast = () => {};
    const mSnap = new Map(_media), rdySnap = _mediaReady;
    try {
      // when a photo or video was taken
      const exif = (str) => {   // a minimal JPEG: SOI, then APP1 with IFD0 -> Exif IFD -> DateTimeOriginal
        const dt = [...str].map(c => c.charCodeAt(0)).concat([0]), b = [];
        const u16 = n => [n & 255, n >> 8], u32 = n => [n & 255, (n >> 8) & 255, (n >> 16) & 255, n >>> 24];
        const tiff = [0x49, 0x49, ...u16(42), ...u32(8), ...u16(1), ...u16(0x8769), ...u16(4), ...u32(1), ...u32(26), ...u32(0),
          ...u16(1), ...u16(0x9003), ...u16(2), ...u32(dt.length), ...u32(44), ...u32(0), ...dt];
        const app1 = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff];
        b.push(0xFF, 0xD8, 0xFF, 0xE1, (app1.length + 2) >> 8, (app1.length + 2) & 255, ...app1, 0xFF, 0xDA, 0, 2);
        return new Uint8Array(b).buffer;
      };
      ok('EXIF: the date a photo was taken, in the camera\'s local time', exifTaken(exif('2024:05:12 09:15:00')) === new Date(2024, 4, 12, 9, 15, 0).getTime());
      ok('…none in a JPEG without EXIF, junk, a future date or a zeroed one', exifTaken(new Uint8Array([0xFF, 0xD8, 0xFF, 0xDA, 0, 2]).buffer) === null
        && exifTaken(new Uint8Array([1, 2, 3]).buffer) === null && exifTaken(exif('2099:01:01 00:00:00')) === null && exifTaken(exif('0000:00:00 00:00:00')) === null);
      const mvhd = (ver, secs) => { const b = new DataView(new ArrayBuffer(ver ? 36 : 32)); b.setUint32(0, ver ? 36 : 32); [0x6d, 0x76, 0x68, 0x64].forEach((c, i) => b.setUint8(4 + i, c)); b.setUint8(8, ver);
        if (ver) { b.setUint32(12, Math.floor(secs / 4294967296)); b.setUint32(16, secs % 4294967296); } else b.setUint32(12, secs); return b; };
      const at = Date.UTC(2024, 4, 12, 10, 30) / 1000 + 2082844800;
      ok('MP4: a video\'s creation time from its mvhd box (both versions)', mvhdTaken(mvhd(0, at)) === Date.UTC(2024, 4, 12, 10, 30) && mvhdTaken(mvhd(1, at)) === Date.UTC(2024, 4, 12, 10, 30));
      ok('…none when the camera wrote zero', mvhdTaken(mvhd(0, 0)) === null);
      const grp = memGroupByDay([{ t: new Date(2024, 4, 12, 23, 50).getTime() }, { t: new Date(2023, 11, 31, 8, 0).getTime() }, { t: new Date(2024, 4, 12, 0, 10).getTime() }]);
      ok('files group by the local day they were taken, oldest first', grp.map(g => g.day + ':' + g.items.length).join() === '2023-12-31:1,2024-05-12:2', grp.map(g => g.day));
      // properties
      ok('people and tags: trimmed, de-duplicated without regard to case', JSON.stringify(memWords(' Asha, asha ,Ravi,, ')) === '["Asha","Ravi"]');
      ok('…and read safely from another phone\'s junk', JSON.stringify(memArr(['a', 3, null, ' ', ' b '])) === '["a","b"]' && memArr('x').length === 0);
      const A = { id: 'mA', kind: 'memory', title: 'Beach day', date: '2024-05-12', place: 'Goa', people: ['Asha', 'Ravi'], tags: ['trip'],
        blocks: [{ id: 'b1', t: 'p', text: 'Better than [[New Year\'s Eve]] <b>really</b>' }, { id: 'b2', t: 'v', mid: 'gone' }], created: '2024-05-12', updated: '' };
      const B = { id: 'mB', kind: 'memory', title: "New Year's Eve", date: '2023-12-31', place: 'goa ', people: [], tags: [], blocks: [], created: '2023-12-31', updated: '' };
      const C = { id: 'mC', kind: 'memory', title: '', date: '2022-01-02', place: '', people: ['asha'], tags: [], blocks: [], created: '', updated: '' };
      const W = { id: 'dW', title: 'Ideas', blocks: [{ id: 'w1', t: 'p', text: 'see [[beach day]] and [[Ideas]]' }], created: '2024-01-01', updated: '' };
      localStorage.setItem('dp.docs', JSON.stringify([A, B, C, W]));
      ok('a memory without a title goes by its date', memTitle(C) === memDateLong('2022-01-02') && /2022/.test(memTitle(C)));
      ok('links: [[Title]] finds the page without regard to case', docByTitle("new year's eve").id === 'mB' && docByTitle('BEACH DAY').id === 'mA' && docByTitle('nope') === null);
      ok('backlinks: every page that links here, articles included', docBacklinks(A).map(d => d.id).join() === 'dW' && docBacklinks(B).map(d => d.id).join() === 'mA');
      ok('…but never the page itself, when it names itself', docBacklinks(W).length === 0);
      const html = memInline("Better than [[New Year's Eve]] <b>x</b> and [[Nowhere]]\nnext <i>end</i>");
      ok('read view text: links become buttons, unknown links are marked, HTML is escaped, lines kept',
        /data-memlink="mB"/.test(html) && /mem-link missing/.test(html) && /&lt;b&gt;/.test(html) && !/<b>|<i>/.test(html) && /&lt;i&gt;/.test(html) && /<br>/.test(html), html);
      ok('same people or place: case-insensitive, and not the page itself', memRelated(A).map(m => m.id).sort().join() === 'mB,mC');
      ok('filter by person, place or tag; search across title, place, people, tags and text',
        memMatches(A, '', { k: 'person', v: 'asha' }) && !memMatches(B, '', { k: 'person', v: 'asha' }) && memMatches(B, '', { k: 'place', v: 'Goa' })
        && memMatches(A, 'goa really', null) && !memMatches(A, 'goa paris', null) && memMatches(A, 'trip', null));
      const fc = memFacets(memList());
      ok('facets count people across memories, merging case', fc.person[0].v === 'Asha' && fc.person[0].n === 2 && fc.place[0].n === 2, fc.person);
      ok('saving properties: a bad date is refused, words are cleaned', memSaveProp('mA', 'date', '12/05/2024') === false && memSaveProp('mA', 'people', 'Ravi, Meera') !== false
        && JSON.stringify(memList().find(m => m.id === 'mA').people) === '["Ravi","Meera"]' && memSaveProp('mA', 'evil', 'x') === false);
      ok('the Sheet gets a memory\'s properties as its first line', /📍 Goa/.test(memPropsLine(A)) && /👥 Asha, Ravi/.test(memPropsLine(A)));
      // blocks
      ok('media blocks: i photo, v video, a voice', mediaBlockType('photo') === 'i' && mediaBlockType('video') === 'v' && mediaBlockType('voice') === 'a' && isMediaBlk({ t: 'a' }) && !isMediaBlk({ t: 'p' }));
      ok('docMediaBlock adds a block once per file', docMediaBlock('mB', { id: 'vv1', kind: 'video' }) && docMediaBlock('mB', { id: 'vv1', kind: 'video' })
        && memList().find(m => m.id === 'mB').blocks.filter(b => b.mid === 'vv1').length === 1 && memList().find(m => m.id === 'mB').blocks[0].t === 'v');
      _mediaReady = true;
      ok('a video block whose file is not here says where it is', /stays on the phone it was added on/.test(mediaBlockRow({ id: 'x', t: 'v', mid: 'gone' })));
      ok('docText leaves media blocks out', docText(A) === A.blocks[0].text);
      // totals: videos apart from what a backup carries
      _media.clear();
      _media.set('p1', { id: 'p1', kind: 'photo', size: 100, ctx: 'log', day: '2024-01-01' });
      _media.set('v1', { id: 'v1', kind: 'video', size: 5000, dur: 3000, ctx: 'doc:mA', day: '2024-01-01' });
      _media.set('a1', { id: 'a1', kind: 'voice', size: 10, ctx: 'log', day: '2024-01-01' });
      const tt = mediaTotals();
      ok('totals: videos counted apart, and not in the bytes a backup carries', tt.photos === 1 && tt.voice === 1 && tt.videos === 1 && tt.bytes === 110 && tt.vbytes === 5000, tt);
      ok('Storage lists videos and says they are not in backups', storageRows().rows.some(r => r.k === 'videos' && /not in backups/.test(r.sub)));
      ok('a video tile shows its length', /0:03/.test(mediaTileHTML(_media.get('v1'))) && /mvid/.test(mediaTileHTML(_media.get('v1'))));
      // screens
      navigateTo('write');
      ok('Write lists articles, not memories', /Ideas/.test(document.getElementById('s-write').textContent) && !/Beach day/.test(document.getElementById('s-write').textContent));
      navigateTo('memories');
      const sc = document.getElementById('s-memories');
      ok('Memories: a timeline by year, newest first', [...sc.querySelectorAll('.mem-year-h')].map(h => h.textContent).join() === '2024,2023,2022');
      sc.querySelector('[data-memopen="mA"]').click();
      ok('a memory opens to its read view: title, properties, linked text', /Beach day/.test(sc.querySelector('.mem-title').textContent) && !!sc.querySelector('[data-memlink="mB"]') && sc.querySelectorAll('.mem-prop').length === 4);
      ok('…and lists the pages that link to it', /Ideas/.test([...sc.querySelectorAll('.mem-links')].map(c => c.textContent).join()));
      sc.querySelector('[data-memlink="mB"]').click();
      ok('a link opens the page it names', curMem === 'mB' && /New Year/.test(sc.querySelector('.mem-title').textContent));
      const idbS = window.indexedDB; window.indexedDB = {};   // the media row needs storage; this suite has none
      _mediaReady = false;   // storage still opening: the slot must not say "Loading…" under every page
      sc.querySelector('[data-mem-edit]').click();
      _mediaReady = true;
      if (idbS === undefined) delete window.indexedDB; else window.indexedDB = idbS;
      ok('the recording slot under the page is empty until a recording starts there', sc.querySelector('.media-slot.rec-only') && sc.querySelector('.media-slot.rec-only').innerHTML === '');
      ok('Edit shows the properties and the block editor with photo, video, gallery and voice', !!sc.querySelector('[data-memprop="date"]') && !!sc.querySelector('#mem-blk-list')
        && [...sc.querySelectorAll('[data-madd]')].map(b => b.dataset.madd).join() === 'camera,video,gallery' && !!sc.querySelector('[data-mrec][data-mctx="doc:mB"]'));
      sc.querySelector('[data-addblk="p"]').click();
      ok('the shared block editor adds to THIS memory', memList().find(m => m.id === 'mB').blocks.some(b => b.t === 'p'));
      sc.querySelector('[data-memlinkbtn]').click();
      const lb = memList().find(m => m.id === 'mB').blocks.find(b => b.t === 'p'); lastBlk = lb.id;
      sc.querySelector('[data-memlinkadd="dW"]').click();
      ok('Link inserts [[Title]] into the block last touched', /\[\[Ideas\]\]/.test(memList().find(m => m.id === 'mB').blocks.find(b => b.id === lb.id).text));
      navigateTo('memories');
      sc.querySelector('[data-memf="person"][data-memv="Ravi"]').click();
      ok('a person chip filters the timeline', [...sc.querySelectorAll('[data-memopen]')].map(b => b.dataset.memopen).join() === 'mA');
      memFilter = null;
      ok('Memories is in the menu, not hidden, for an existing install too', (localStorage.setItem('dp.navcfg', JSON.stringify(NAV_DEF.filter(n => n.k !== 'memories'))), navCfg().some(n => n.k === 'memories' && !n.hidden)));
    } finally {
      window.toast = tSnap; _media.clear(); mSnap.forEach((v, k) => _media.set(k, v)); _mediaReady = rdySnap;
      curMem = null; memEdit = false; memFilter = null; memLinkOpen = false;
      keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
      navigateTo('today');
    }
  })();

  // ---- Memories editor: the story first, photos as tiles, the toolbar within reach ----
  (function () {
    const dSnap = localStorage.getItem('dp.docs'), tSnap = window.toast; window.toast = () => {};
    const mSnap = new Map(_media), rdySnap = _mediaReady, lbSnap = lastBlk, ucSnap = URL.createObjectURL;
    URL.createObjectURL = () => 'blob:test';   // jsdom has none; a tile only needs a src
    try {
      // dropping a dragged block: a plain list is unchanged, a tile is passed by its middle
      const wide = { top: 100, bottom: 140, height: 40, left: 0, width: 300 }, tile = { top: 100, bottom: 170, height: 70, left: 80, width: 70 };
      ok('drag in a plain list: before a row when above its middle, wherever the finger is across', dragBefore(wide, 290, 110, 0) && !dragBefore(wide, 5, 130, 0));
      ok('drag among tiles: level with a tile, its horizontal middle decides', dragBefore(tile, 100, 120, 300) && !dragBefore(tile, 140, 120, 300));
      ok('…above its row it is before, below its row it is not', dragBefore(tile, 290, 90, 300) && !dragBefore(tile, 5, 200, 300));
      ok('…and a full-width text row among the tiles keeps the plain rule', dragBefore(wide, 290, 110, 300) && !dragBefore(wide, 5, 130, 300));
      // where the toolbar puts a new block
      const P = id => ({ id, t: 'p', text: '' }), I = id => ({ id, t: 'i', mid: id });
      lastBlk = null;
      ok('a new block on an imported page goes above its photos, not under them', memAddIndex({ blocks: [P('s'), I('g1'), I('g2')] }) === 1);
      ok('…at the top of a page that is only photos', memAddIndex({ blocks: [I('g1'), I('g2')] }) === 0 && memAddIndex({ blocks: [] }) === 0);
      ok('…at the end when the page ends in writing', memAddIndex({ blocks: [P('s'), I('g1'), P('t')] }) === 3);
      lastBlk = 's';
      ok('…and right after the block you were writing in', memAddIndex({ blocks: [P('s'), P('t'), I('g1')] }) === 1);
      lastBlk = 'elsewhere';
      ok('…a block on another page does not count', memAddIndex({ blocks: [P('s'), I('g1')] }) === 1);
      // the edit view
      _mediaReady = true;
      _media.set('tp1', { id: 'tp1', kind: 'photo', blob: new Blob(['x']), ctx: 'doc:mT', day: '2024-05-12' });
      _media.set('tv1', { id: 'tv1', kind: 'video', blob: new Blob(['x']), dur: 4000, ctx: 'doc:mT', day: '2024-05-12' });
      localStorage.setItem('dp.docs', JSON.stringify([{ id: 'mT', kind: 'memory', title: '', date: '2024-05-12', place: '', people: [], tags: [],
        blocks: [P('s1'), P('s2'), I('tp1'), { id: 'tv1', t: 'v', mid: 'tv1' }, { id: 'ta1', t: 'a', mid: 'gone' }], created: '2024-05-12', updated: '' }]));
      navigateTo('memories'); curMem = 'mT'; memEdit = true; renderMemories();
      const sc = document.getElementById('s-memories'), list = sc.querySelector('#mem-blk-list');
      const tiles = [...list.querySelectorAll('.mem-tile')];
      ok('in the editor, photos and videos are tiles, each still with its drag handle and delete',
        tiles.map(t => t.dataset.id).join() === 'tp1,tv1' && tiles.every(t => t.querySelector('[data-drag]') && t.querySelector('[data-blkdel="' + t.dataset.id + '"]')), tiles.map(t => t.dataset.id));
      ok('…a voice note keeps its full-width row', !!list.querySelector('.blk-row.blk-photo[data-id="ta1"]') && !list.querySelector('.mem-tile[data-id="ta1"]'));
      const tas = [...list.querySelectorAll('textarea[data-blk]')];
      ok('the first text block asks for the story; later ones keep the usual prompt', tas[0].placeholder === 'Tell the story…' && tas[1].placeholder !== 'Tell the story…', tas.map(t => t.placeholder));
      ok('the add-block toolbar is the sticky one', !!sc.querySelector('.blk-toolbar.mem-tools [data-addblk="p"]'));
      lastBlk = null;
      sc.querySelector('.mem-tools [data-addblk="b"]').click();
      ok('tapping Bullet with nothing chosen puts it above the photos the page ends with',
        memList().find(m => m.id === 'mT').blocks.map(b => b.t).join('') === 'ppbiva', memList().find(m => m.id === 'mT').blocks.map(b => b.t).join(''));
      lastBlk = 's1';
      sc.querySelector('.mem-tools [data-addblk="h"]').click();
      ok('…and a block added while writing goes right after that block', memList().find(m => m.id === 'mT').blocks.map(b => b.t).join('') === 'phpbiva');
      sc.querySelector('[data-mem-done]').click();
      ok('the read view is unchanged: the empty story says nothing, the photos stay a gallery', !sc.querySelector('.mem-tile') && !!sc.querySelector('.mem-gallery'));
    } finally {
      window.toast = tSnap; URL.createObjectURL = ucSnap; _mediaUrls.delete('tp1:t'); _mediaUrls.delete('tp1:f');
      _media.clear(); mSnap.forEach((v, k) => _media.set(k, v)); _mediaReady = rdySnap; lastBlk = lbSnap;
      curMem = null; memEdit = false;
      if (dSnap != null) localStorage.setItem('dp.docs', dSnap); else localStorage.removeItem('dp.docs');
      navigateTo('today');
    }
  })();

  // ---- v255: UX pass — undo, habits screen, ring, search, reminders, links, empty pages ----
  (function () {
    const keys = ['dp.tasks', 'dp.plans', 'dp.notes', 'dp.docs', 'dp.entries', 'dp.reminders', 'dp.listAt', 'dp.listDel', 'dp.timebox', 'dp.navcfg', 'dp.navmig255', 'dp.logsec', 'dp.fbDraft'];
    const snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const tSnap = window.toast; window.toast = () => {};
    const undo = () => document.querySelector('#toast .toast-undo');
    try {
      // restoreItems keeps other edits and puts the removed ones back in place
      const before = [{ id: 'a', v: 1 }, { id: 'b', v: 1 }, { id: 'c', v: 1 }];
      const r = restoreItems([{ id: 'a', v: 2 }, { id: 'c', v: 1 }, { id: 'd', v: 1 }], before, new Set(['b']));
      ok('restoreItems: the deleted item returns where it was, later edits and additions are kept',
        r.map(x => x.id + x.v).join() === 'a2,b1,c1,d1', JSON.stringify(r));

      // review 7: five deletes were one tap with no way back
      (function () {
        const K = ['dp.timelog', 'dp.timelogDel', 'dp.events', 'dp.docs', 'dp.fintx', 'dp.finaccts', 'dp.tlDirty'], was = K.map(k => localStorage.getItem(k)), d0 = new Date(todayStr() + 'T00:30:00').getTime();
        const press = (scr, attr, v) => { const b = document.createElement('button'); b.setAttribute(attr, v); document.getElementById(scr).appendChild(b); b.click(); b.remove(); };
        try {
          DB.saveTimelog([{ id: 's1', act: 'work', start: d0, end: d0 + 6e5, upd: 5 }, { id: 's2', act: 'read', start: d0 + 6e5, end: d0 + 12e5, upd: 5 }]); navigateTo('time'); ttSelSeg = 's1'; press('s-time', 'id', 'seg-del');
          ok('undo: a deleted time block', DB.timelog().length === 1 && timelogDels().s1 > 0 && !!undo()); undo().click();
          const s1 = DB.timelog().find(x => x.id === 's1'); ok('undo: …comes back as it was, newer than its own deletion', !!s1 && s1.end === d0 + 6e5 && s1.upd > 5 && !timelogDels().s1, [s1, timelogDels()]);
          DB.saveTimelog([{ id: 'r1', act: 'work', start: Date.now() - 6e4, end: null, upd: 5 }]); ttSelSeg = 'r1'; press('s-time', 'id', 'seg-del'); DB.saveTimelog([{ id: 'r2', act: 'read', start: Date.now() - 1e3, end: null, upd: 6 }]); undo().click();
          ok('undo: a running block that comes back after another was started is not a second running one', DB.timelog().filter(x => x.end == null).map(x => x.id).join() === 'r2' && DB.timelog().length === 2, DB.timelog());
          DB.saveEvents([{ id: 'e1', date: todayStr(), time: '', label: 'Dentist', alarm: false }]); navigateTo('cal'); press('s-cal', 'data-ev-del', 'e1'); ok('undo: a deleted event', DB.events().length === 0); undo().click(); ok('undo: …comes back', DB.events().map(x => x.label).join() === 'Dentist');
          DB.saveReminders([{ id: 'm1', time: '21:00', label: 'Log my day', enabled: true }]); navigateTo('settings'); press('s-settings', 'data-rem-del', 'm1'); ok('undo: a deleted reminder', DB.reminders().length === 0); undo().click(); ok('undo: …comes back', DB.reminders().map(x => x.time).join() === '21:00');
          finSaveTx([{ id: 'x1', ac: 'a1', d: todayStr(), t: 'out', amt: 20 }, { id: 'x2', ac: 'a1', d: todayStr(), t: 'out', amt: 5 }]); navigateTo('money'); press('s-money', 'data-mn-tx-del', 'x1'); ok('undo: a deleted money record', finTx().map(x => x.id).join() === 'x2'); undo().click(); ok('undo: …comes back where it was', finTx().map(x => x.id).join() === 'x1,x2');
          DB.saveDocs([{ id: 'd1', title: 'T', blocks: [{ id: 'b1', t: 'p', text: 'one' }, { id: 'b2', t: 'p', text: 'two' }, { id: 'b3', t: 'p', text: '' }], created: todayStr(), updated: '2026-01-01T00:00:00.000Z' }]); navigateTo('write'); curDoc = 'd1'; renderWrite();
          press('s-write', 'data-blkdel', 'b1'); ok('undo: a deleted paragraph', DB.docs()[0].blocks.map(x => x.id).join() === 'b2,b3'); undo().click(); ok('undo: …comes back in its place', DB.docs()[0].blocks.map(x => x.id).join() === 'b1,b2,b3');
          const t = document.getElementById('toast'); t.innerHTML = ''; press('s-write', 'data-blkdel', 'b3'); ok('undo: an empty one goes without a word', !undo() && DB.docs()[0].blocks.length === 2); curDoc = null;
        } finally { K.forEach((k, i) => was[i] == null ? localStorage.removeItem(k) : localStorage.setItem(k, was[i])); ttSelSeg = null; }
      })();
      ok('a tag is found as before, with and without one in the text', hasTag('Walk #calm.', '#calm') && hasTag('#Calm', '#calm') && !hasTag('#calmness', '#calm') && !hasTag('calm', '#calm') && !hasTag('', '#calm') && hasTag('#தமிழ் day', '#தமிழ்') && !hasTag('#தமிழ்', '#தம'));
      ok('in January the year in review comes before the film of December', /jan && yrCardY\(\)\) return 'year'[\s\S]*?filmCardYM\(\)/.test(nudgeCardKind.toString()) && /=== '01' && yrCardY\(\)[\s\S]*?filmCardYM\(\)/.test(nvCardKind.toString()));

      // a task delete can be undone, and the restored task wins over its delete record
      DB.saveTasks([{ id: 't1', text: 'one', done: false }, { id: 't2', text: 'two', done: true }]);
      navigateTo('tasks');
      document.querySelector('[data-del="t1"]').click();
      ok('deleting a task offers Undo', DB.tasks().length === 1 && !!undo());
      undo().click();
      ok('Undo brings the task back', DB.tasks().map(t => t.id).join() === 't1,t2');
      ok('…stamped newer than its delete, so sync keeps it', !((listMeta('dp.listDel').tasks || {}).t1) && (listMeta('dp.listAt').tasks || {}).t1 > 0);
      document.getElementById('clear-done').click();
      ok('Clear completed offers Undo too', DB.tasks().length === 1 && /Cleared 1 done task/.test(document.getElementById('toast').textContent));
      undo().click();
      ok('…and puts the done task back', DB.tasks().length === 2);
      tSnap('plain');
      ok('a plain toast drops the Undo button', !undo());

      // plan steps
      DB.savePlans([{ id: 'p1', name: 'Trip', items: [{ id: 'i1', text: 'tickets', done: false }, { id: 'i2', text: 'bags', done: true }] }]);
      navigateTo('plans'); curPlan = 'p1'; renderPlans();
      document.querySelector('[data-planitem-del="i1"]').click();
      undo().click();
      ok('a deleted plan step comes back with Undo', DB.plans()[0].items.map(i => i.id).join() === 'i1,i2');

      // Habits screen: tick today without going to the Log
      const h = HABITS.find(x => !goalFor(x.key)), T = todayStr();
      localStorage.setItem('dp.entries', '{}');
      navigateTo('habits');
      const hb = () => document.querySelector(`#s-habits [data-hab-today="${h.key}"]`);
      ok('every habit card has a "Mark done" button for today', !!hb() && /Mark done/.test(hb().textContent));
      hb().click();
      ok('tapping it ticks the habit for today', hVal(DB.entry(T), h.key) === H_DONE && hb().classList.contains('on'));
      ok('…and the Log draft for today has it too, before the Log is even opened', logDate === T && hVal(draft, h.key) === H_DONE);
      navigateTo('today');
      ok('…and the Log shows it ticked', hVal(draft, h.key) === H_DONE);
      navigateTo('habits'); hb().click();
      ok('tapping again unticks, not skips', !(h.key in (DB.entry(T).habits || {})));
      undo().click();
      ok('"Skip today" on the toast marks it skipped', hVal(DB.entry(T), h.key) === H_SKIP);
      ok('the heatmap is one column per week with today outlined', !!document.querySelector('#s-habits .heat-wk .cell.today'));

      // the ring: zeros are not "logged", the mood grid counts
      const zero = todayCompletion({ tasksDone: 0, tasksPlanned: 0, habits: {} });
      ok('a fresh day with only the default zeros is 0% logged', zero.done === 0, JSON.stringify(zero));
      if (!logSecHidden('moodgrid')) ok('a mood-grid tap moves the ring', todayCompletion({ mood: 7, energy: 6, habits: {} }).done === 1);

      // search: every word, anywhere
      localStorage.setItem('dp.entries', JSON.stringify({ [T]: { journal: 'Argued with the landlord about the deposit today', habits: {} } }));
      const sr = runSearch('landlord deposit');
      ok('search matches every word, not the exact phrase', /1 result/.test(sr) && /<b>landlord<\/b>/.test(sr) && /<b>deposit<\/b>/.test(sr));
      ok('a word that is not there finds nothing', /Nothing found/.test(runSearch('landlord cat')));
      const stx = 'x'.repeat(20) + ' alphabetic betamax gammaray deltawing epsilon zeta eta theta landlord';
      const first = snippet(stx, 'landlord').replace(/^…/, '').split(' ')[0];
      ok('a snippet starts on a whole word', stx.split(' ').includes(first), first);

      // reminders: one added after its time today does not ring until tomorrow
      const now = new Date(), past = new Date(now.getTime() - 3600000);
      if (past.getDate() === now.getDate()) {
        const hhmm = String(past.getHours()).padStart(2, '0') + ':' + String(past.getMinutes()).padStart(2, '0');
        const ns = nativeShell; window.nativeShell = () => false;
        const fa = window.fireAlarm; let rang = 0; window.fireAlarm = () => { rang++; };
        DB.saveReminders([{ id: 'rz', label: 'Log', time: hhmm, enabled: true, mode: 'alarm' }]);
        localStorage.removeItem('dp.notified.rz.' + todayStr());
        checkReminders(true);
        ok('a reminder added after its time today does not ring at once', rang === 0 && !!localStorage.getItem('dp.notified.rz.' + todayStr()));
        const at = listMeta('dp.listAt'); at.reminders.rz = past.getTime() - 60000; safeSet('dp.listAt', JSON.stringify(at));
        localStorage.removeItem('dp.notified.rz.' + todayStr());
        checkReminders(true);
        ok('…but one set earlier and missed still rings on reopen', rang === 1);
        window.nativeShell = ns; window.fireAlarm = fa;
        localStorage.removeItem('dp.notified.rz.' + todayStr());
      }

      // links follow a rename; an empty new page is not kept
      DB.saveDocs([{ id: 'dA', kind: 'memory', title: 'Goa', date: T, blocks: [{ id: 'b1', t: 'p', text: '' }] },
        { id: 'dB', kind: 'memory', title: 'Plans', date: T, blocks: [{ id: 'b2', t: 'p', text: 'see [[goa]] and [[Elsewhere]]' }] }]);
      ok('renaming a page rewrites the links to it', docRenameLinks('dA', 'Goa', 'Goa trip') === 1 && DB.docs().find(d => d.id === 'dB').blocks[0].text === 'see [[Goa trip]] and [[Elsewhere]]');
      DB.saveDocs(DB.docs().concat([{ id: 'dC', kind: 'memory', title: 'Goa trip', date: T, blocks: [] }]));
      ok('…but not when another page still has the old title', docRenameLinks('dA', 'Goa trip', 'Beach') === 0);
      DB.saveDocs(DB.docs().concat([{ id: 'dE', kind: 'memory', title: '', date: T, people: [], tags: [], blocks: [{ id: 'b9', t: 'p', text: '  ' }] }]));
      ok('a page with nothing in it is discarded', docDiscardIfEmpty('dE') && !DB.docs().some(d => d.id === 'dE'));
      ok('a page with words is kept', !docDiscardIfEmpty('dB') && DB.docs().some(d => d.id === 'dB'));
      navigateTo('memories');
      document.querySelector('[data-mem-new]').click();
      const n0 = memList().length;
      document.querySelector('[data-mem-done]') && document.querySelector('[data-mem-done]').click();
      ok('New then Done with nothing written leaves no blank memory behind', memList().length === n0 - 1);

      // History and Search: visible for an existing install once, Cal is called Calendar
      localStorage.setItem('dp.navcfg', JSON.stringify(NAV_DEF.map(n => Object.assign({}, n, n.k === 'history' || n.k === 'search' || n.k === 'cal' ? { hidden: true, label: n.k === 'cal' ? 'Cal' : n.label } : {}))));
      localStorage.removeItem('dp.navmig255');
      let nc = navCfg();
      ok('an existing install gets History and Search back once', !nc.find(n => n.k === 'history').hidden && !nc.find(n => n.k === 'search').hidden);
      ok('"Cal" is renamed Calendar, and a hidden screen stays hidden', nc.find(n => n.k === 'cal').label === 'Calendar' && nc.find(n => n.k === 'cal').hidden);
      nc.find(n => n.k === 'history').hidden = true; localStorage.setItem('dp.navcfg', JSON.stringify(nc));
      ok('…and only once: hiding History again sticks', navCfg().find(n => n.k === 'history').hidden);

      // timebox default start is the next half hour
      ok('the timebox form starts at the next half hour', /^\d\d:(00|30)$/.test(tbNext(0)) || tbNext(0) === '23:59');
    } finally {
      window.toast = tSnap;
      keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
      curPlan = null; curMem = null; memEdit = false;
      navigateTo('today');
    }
  })();

  // ---- v256: UI styles — each a whole look, chosen by the person ----
  (function () {
    const stSnap = localStorage.getItem('dp.settings');
    const tSnap = window.toast; window.toast = () => {};
    const lbSnap = localStorage.getItem('dp.labsNew'); localStorage.removeItem('dp.labsNew');   // the current version's styles (the new version has its own look: tests ▸ "nv:")
    try {
      const root = document.documentElement;
      ok('eight styles, Midnight first (the look nobody chose stays the default)', UI_STYLES.length === 8 && UI_STYLES[0].id === 'midnight' && uiStyle().id === (DB.settings().style || 'midnight'));
      setUiStyle('paper');
      ok('choosing a style saves it and sets <html data-style>', DB.settings().style === 'paper' && root.dataset.style === 'paper');
      ok('…and drops Midnight\'s accent so the style\'s own palette shows', !root.style.getPropertyValue('--accent'));
      const s = DB.settings(); s.mode = 'light'; DB.saveSettings(s);
      setUiStyle('luxe');
      ok('Luxe is always dark, even with Light chosen', root.dataset.mode !== 'light');
      setUiStyle('bloom');
      { const s2 = DB.settings(); s2.mode = 'black'; DB.saveSettings(s2); } applyTheme();
      ok('Bloom is always light, even with Black chosen', root.dataset.mode === 'light');
      // v268: Clay is always light, Dot always dark, Glass follows the Light / Dark choice
      setUiStyle('clay');
      ok('Clay is always light, even with Black chosen', root.dataset.style === 'clay' && root.dataset.mode === 'light');
      setUiStyle('dot');
      { const s3 = DB.settings(); s3.mode = 'light'; DB.saveSettings(s3); } applyTheme();
      ok('Dot is always dark, even with Light chosen', root.dataset.style === 'dot' && root.dataset.mode !== 'light');
      setUiStyle('glass');
      ok('Glass follows Light', root.dataset.mode === 'light');
      { const s4 = DB.settings(); s4.mode = 'black'; DB.saveSettings(s4); } applyTheme();
      ok('…and Black', root.dataset.style === 'glass' && root.dataset.mode === 'black');
      ok('the new styles keep their own palette (no Midnight accent)', !root.style.getPropertyValue('--accent'));
      ok('no brand names in the style list', !UI_STYLES.some(x => /claude|anthropic|nothing|apple|iphone|ios\b/i.test(x.name + ' ' + x.tag)));
      setUiStyle('bloom');
      setUiStyle('nope');
      ok('an unknown style is ignored', DB.settings().style === 'bloom');
      setUiStyle('midnight');
      ok('back on Midnight the accent colour returns', !!root.style.getPropertyValue('--accent') && root.dataset.mode === 'black');
      const tmp = document.createElement('div'); tmp.innerHTML = stylePickerHTML();
      ok('the picker shows every style with a live preview, the current one marked', tmp.querySelectorAll('[data-uistyle]').length === 8 && tmp.querySelector('.style-tile.on').dataset.uistyle === 'midnight' && tmp.querySelectorAll('.st-prev').length === 8);
      navigateTo('settings');
      ok('Settings opens with "Style & appearance"', !!document.getElementById('open-style') && /Midnight/.test(document.getElementById('open-style').textContent));
      document.getElementById('open-style').click();
      ok('…which opens the style picker, with Back to Settings', !!document.querySelector('#s-custom .style-grid') && /Settings/.test(document.getElementById('custom-back').textContent));
      document.querySelector('#s-custom [data-uistyle="aurora"]').click();
      ok('tapping a tile switches the whole app at once', root.dataset.style === 'aurora' && document.querySelector('#s-custom .style-tile.on').dataset.uistyle === 'aurora');
      document.getElementById('custom-back').click();
      ok('Back returns to Settings', document.getElementById('s-settings').classList.contains('on'));
    } finally {
      window.toast = tSnap;
      if (stSnap != null) localStorage.setItem('dp.settings', stSnap); else localStorage.removeItem('dp.settings');
      if (lbSnap != null) localStorage.setItem('dp.labsNew', lbSnap);
      applyTheme(); navigateTo('today');
    }
  })();

  /* ---- editing item text in place, and the timebox's Today / Tomorrow (real-user audit) ---- */
  (function () {
    const keys = ['dp.tasks', 'dp.plans', 'dp.projects', 'dp.timebox', 'dp.listAt', 'dp.listDel', 'dp.settings'];
    const snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const key = (el, k) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    const field = host => host && host.querySelector('.inline-edit');
    // tap the text, type, then finish the way a person would: Enter, Escape or tapping away
    const edit = (sel, val, how) => {
      const host = document.querySelector(sel); if (!host) { ok('the page has ' + sel, false); return null; }
      host.click(); const f = field(host); if (!f) { ok('tapping ' + sel + ' opens a field', false); return null; }
      f.value = val;
      if (how === 'blur') f.blur(); else key(f, how || 'Enter');
      return host;
    };
    const stamp = (list, id) => (listMeta('dp.listAt')[list] || {})[id] || 0;
    // each part reports its own failure, so a missing feature fails its assertions, not the whole suite
    const part = (name, fn) => { try { fn(); } catch (e) { ok(name + ' (threw)', false, String(e && e.message || e)); } };
    const T = todayStr(), TM = addDays(T, 1), Y = addDays(T, -1);
    const tb = () => DB.timebox(), on = d => tb().filter(b => b.date === d), sf = () => document.getElementById('s-focus');
    try {
      const st = DB.settings(); delete st.syncUrl; DB.saveSettings(st);   // no Sheet: nothing leaves the test
      part('editing a task', () => {
        localStorage.setItem('dp.listAt', '{}'); localStorage.setItem('dp.listDel', '{}');
        DB.saveTasks([{ id: 'e1', text: 'buy mlik', done: false, created: todayStr() }, { id: 'e2', text: 'pay rnet', done: true, doneDate: todayStr(), created: todayStr() }]);
        localStorage.setItem('dp.listAt', JSON.stringify({ tasks: { e1: 5, e2: 5 } }));
        navigateTo('tasks');
        const tx = id => DB.tasks().find(t => t.id === id).text;
        const row1 = document.querySelector('#s-tasks [data-id="e1"]');
        document.querySelector('[data-task-edit="e1"]').click();
        const f1 = field(document.querySelector('[data-task-edit="e1"]'));
        ok('tapping a task\'s text opens a field holding that text', !!f1 && f1.value === 'buy mlik' && document.activeElement === f1, f1 && f1.value);
        f1.value = 'buy milk'; key(f1, 'Enter');
        ok('Enter saves the corrected text', tx('e1') === 'buy milk', tx('e1'));
        ok('…the row shows it, with the field gone', !field(row1) && /buy milk/.test(row1.textContent));
        ok('…in place: the row is not re-rendered, so a tap on its ✓ or × right after still lands', document.querySelector('#s-tasks [data-id="e1"]') === row1);
        ok('…and the edit is stamped, so it syncs item by item', stamp('tasks', 'e1') > 5 && stamp('tasks', 'e2') === 5, listMeta('dp.listAt').tasks);
        edit('[data-task-edit="e1"]', 'something else', 'Escape');
        ok('Escape puts the old text back and saves nothing', tx('e1') === 'buy milk' && /buy milk/.test(row1.textContent) && !field(row1));
        edit('[data-task-edit="e1"]', '   ', 'Enter');
        ok('an emptied field keeps the old text (the task is not deleted)', DB.tasks().length === 2 && tx('e1') === 'buy milk');
        edit('[data-task-edit="e1"]', '  buy oat\n milk ', 'blur');
        ok('tapping away saves too, trimmed, a pasted line break made a space', tx('e1') === 'buy oat milk', tx('e1'));
        const hd = document.querySelector('[data-task-edit="e1"]'); hd.click(); field(hd).value = 'buy milk';
        const hnd = document.querySelector('#s-tasks [data-id="e1"] [data-drag]');
        hnd.dispatchEvent(new Event('pointerdown', { bubbles: true }));
        ok('pressing a drag handle saves the open edit first (a handle keeps focus, so no blur would come)', tx('e1') === 'buy milk' && !field(hd), tx('e1'));
        hnd.dispatchEvent(new Event('pointerup', { bubbles: true }));   // let the drag it started finish
        edit('[data-task-edit="e2"]', 'pay rent', 'Enter');
        const r2 = document.querySelector('#s-tasks [data-id="e2"]');
        ok('a done task can be corrected and stays done (still struck through)', tx('e2') === 'pay rent' && DB.tasks().find(t => t.id === 'e2').done && r2.classList.contains('done'));
        ok('the drag handle, ✓, colour and × are still separate from the text', !!document.querySelector('[data-id="e1"] [data-drag]') && !!document.querySelector('[data-toggle="e1"]') && !!document.querySelector('[data-palette="e1"]') && !!document.querySelector('[data-del="e1"]') && !document.querySelector('[data-task-edit="e1"] [data-toggle],[data-task-edit="e1"] [data-del]'));

      });
      part('editing a plan step', () => {
        localStorage.setItem('dp.plans', JSON.stringify([{ id: 'pE', name: 'Trip', color: '', created: todayStr(), items: [{ id: 's1', text: 'tickts', done: false }, { id: 's2', text: 'bags', done: true }] }]));
        localStorage.setItem('dp.listAt', JSON.stringify({ plans: { pE: 5 }, planFields: { pE: 5 }, planItems: { pE: { s1: 5, s2: 5 } } }));
        navigateTo('plans'); curPlan = 'pE'; renderPlans();
        edit('[data-planitem-edit="s1"]', 'tickets', 'Enter');
        const its = () => DB.plans()[0].items;
        ok('a plan step\'s text can be corrected in place', its()[0].text === 'tickets' && its().length === 2, its());
        const A = listMeta('dp.listAt');
        ok('…stamping that step only, not the plan\'s name or the other step', A.planItems.pE.s1 > 5 && A.planItems.pE.s2 === 5 && A.planFields.pE === 5, A);
        edit('[data-planitem-edit="s2"]', '', 'Enter');
        ok('…an emptied plan step keeps its text', its()[1].text === 'bags' && its()[1].done);
        ok('the plan title is still its own field', !!document.querySelector('[data-planname="pE"]'));

      });
      part('editing a project step', () => {
        DB.saveProjects([pjNorm({ id: 'pjE', name: 'Launch', steps: [{ id: 'st1', text: 'wirte copy', done: false, due: '' }],
          miles: [{ id: 'm1', text: 'Beta', done: true, due: '2026-12-01' }] })]);
        navigateTo('projects'); pjOpen = 'pjE'; renderProjects();
        edit('[data-pj-edit="steps:st1"]', 'write copy', 'Enter');
        ok('a project step\'s text can be corrected in place', pjById('pjE').steps[0].text === 'write copy', pjById('pjE').steps);
        edit('[data-pj-edit="miles:m1"]', 'Beta with 10 testers', 'Enter');
        const m1 = pjById('pjE').miles[0];
        ok('…and a milestone\'s, keeping its date and its tick', m1.text === 'Beta with 10 testers' && m1.due === '2026-12-01' && m1.done, m1);
        ok('…with the date still shown beside the new text', /Beta with 10 testers.*Dec/.test(document.querySelector('[data-pj-edit="miles:m1"]').textContent));
        edit('[data-pj-edit="steps:st1"]', 'x'.repeat(300), 'Enter');
        ok('…capped at 140 characters, as when it was added', pjById('pjE').steps[0].text.length === 140);
        pjOpen = null;

      });
      part('timebox Today / Tomorrow', () => {
        localStorage.setItem('dp.listAt', '{}');
        DB.saveTimebox([
          { id: 'y1', date: Y, start: '09:00', end: '10:00', label: 'Gym', act: '', alarm: true },
          { id: 'y2', date: Y, start: '10:00', end: '11:00', label: 'Email', act: '', alarm: false },
          { id: 'd1', date: T, start: '09:00', end: '10:00', label: 'gym ', act: 'work', alarm: true },
        ]);
        const c = tbCopyBlocks(tb(), Y, T);
        ok('copying yesterday skips a block today already has (same start, end and name)', c.length === 1 && c[0].label === 'Email' && c[0].date === T && c[0].id !== 'y2', c);
        ok('…and copies the rest with new ids', new Set(tbCopyBlocks(tb(), Y, TM).map(b => b.id)).size === 2 && tbCopyBlocks(tb(), Y, TM).every(b => !tb().some(x => x.id === b.id)));
        focusMode = 'timebox'; tbDay = 0; tbEdit = null; show('focus');
        ok('the timebox opens on Today, with a Tomorrow switch', /Today's plan/.test(sf().textContent) && !!sf().querySelector('[data-tb-day="1"]') && sf().querySelector('[data-tb-day="0"]').classList.contains('on'));
        ok('Today offers "Copy yesterday\'s plan", counting only what is missing', /Copy yesterday's plan · 1 block/.test((document.getElementById('tb-copy') || {}).textContent || ''));
        document.getElementById('tb-copy').click();
        ok('…which copies it onto today', on(T).length === 2 && on(T).some(b => b.label === 'Email') && on(Y).length === 2);
        ok('…and then has nothing left to copy, so the button goes', !document.getElementById('tb-copy'));
        const undoB = document.querySelector('#toast .toast-undo'); if (undoB) undoB.click();
        ok('Undo takes the copied blocks back off', on(T).length === 1 && on(T)[0].id === 'd1');
        sf().querySelector('[data-tb-day="1"]').click();
        ok('Tomorrow shows tomorrow\'s plan and date', /Tomorrow's plan/.test(sf().textContent) && sf().textContent.includes(prettyDate(TM)) && !sf().querySelector('[data-id="d1"]'));
        ok('…its form starts at 09:00, not at the next half hour of tonight', document.getElementById('tb-start').value === '09:00');
        document.getElementById('tb-label').value = 'Plan the week'; document.getElementById('tb-start').value = '00:00'; document.getElementById('tb-end').value = '23:59';   // covers now, whenever this runs
        document.getElementById('tb-act').value = 'work';
        document.getElementById('tb-add').click();
        const nb = on(TM)[0] || {};
        ok('a block added on Tomorrow is planned for tomorrow', on(TM).length === 1 && nb.label === 'Plan the week' && nb.start === '00:00', on(TM));
        const nrow = sf().querySelector(`[data-id="${nb.id}"]`);
        ok('…shown there, never as "now" and with no ▶ (that would start the timer today)', !!nrow && !nrow.classList.contains('live') && !nrow.querySelector('[data-tb-start]'));
        ok('Tomorrow offers "Copy today\'s plan"', /Copy today's plan · 1 block/.test((document.getElementById('tb-copy') || {}).textContent || ''));
        document.getElementById('tb-copy').click();
        ok('…which copies today\'s blocks onto tomorrow, with new ids', on(TM).length === 2 && on(TM).some(b => b.label === 'gym ' && b.id !== 'd1') && on(T).length === 1);
        sf().querySelector('[data-tb-day="0"]').click();
        ok('Today still shows only today\'s blocks', on(T).length === 1 && !!sf().querySelector('[data-id="d1"]') && !sf().querySelector(`[data-id="${nb.id}"]`));

      });
      part('editing a timebox block', () => {
        const d1 = () => tb().find(b => b.id === 'd1');
        const listAt1 = stamp('timebox', 'd1');
        sf().querySelector('.tb-main[data-tb-edit="d1"]').click();
        ok('tapping a block opens it as a form with its start, end and name', document.getElementById('tb-e-start').value === '09:00' && document.getElementById('tb-e-end').value === '10:00' && document.getElementById('tb-e-label').value === 'gym ');
        document.getElementById('tb-e-start').value = '07:30'; document.getElementById('tb-e-end').value = '08:15'; document.getElementById('tb-e-label').value = 'Run';
        sf().querySelector('[data-tb-save="d1"]').click();
        ok('Save changes the block in place (same id, same day, its activity and alarm kept)', d1().start === '07:30' && d1().end === '08:15' && d1().label === 'Run' && d1().date === T && d1().act === 'work' && d1().alarm === true, d1());
        ok('…closes the form', !document.getElementById('tb-e-start') && /Run/.test(sf().querySelector('[data-id="d1"]').textContent));
        ok('…and stamps the block so the edit syncs', stamp('timebox', 'd1') >= listAt1 && stamp('timebox', 'd1') > 0);
        sf().querySelector('.tb-time[data-tb-edit="d1"]').click();
        document.getElementById('tb-e-label').value = '  ';
        sf().querySelector('[data-tb-save="d1"]').click();
        ok('an emptied name keeps the old one', d1().label === 'Run');
        sf().querySelector('.tb-main[data-tb-edit="d1"]').click();
        document.getElementById('tb-e-label').value = 'nope'; key(document.getElementById('tb-e-label'), 'Escape');
        ok('Escape closes the form without saving', d1().label === 'Run' && !document.getElementById('tb-e-label'));
        sf().querySelector('.tb-main[data-tb-edit="d1"]').click();
        document.getElementById('tb-e-label').value = 'Long run'; key(document.getElementById('tb-e-label'), 'Enter');
        ok('Enter in the form saves', d1().label === 'Long run' && !document.getElementById('tb-e-label'));
      });
    } finally {
      focusMode = 'pomo'; tbDay = 0; tbEdit = null; curPlan = null; pjOpen = null;
      keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
      navigateTo('today');
    }
  })();

  // ---- v257: Back in a browser / installed web app (history guards + popstate) ----
  // The history calls are stubbed so this block never moves the real session history; the async
  // suite walks the real one with history.back().
  (function () {
    const H = history, goS = H.go, pushS = H.pushState, replS = H.replaceState, capSnap = window.Capacitor, tSnap = window.toast;
    const ob = document.getElementById('onboard'), obWas = ob.classList.contains('on');
    const on = id => document.getElementById('s-' + id).classList.contains('on');
    const exitOn = () => !!document.querySelector('#confirm-exit.on');
    const pop = n => window.dispatchEvent(new PopStateEvent('popstate', { state: n === null ? null : { dlBack: n } }));
    let vars = null, gos = [], pushed = [], replaced = [], toasts = [];
    try {
      vars = [_hbAt, _hbTop, _hbLeaving];
      ok('the web build keeps Back guards in history (no Capacitor here)', _hbOn === true && typeof (H.state || {}).dlBack === 'number', H.state);
      H.go = d => gos.push(d); H.pushState = s => pushed.push(s); H.replaceState = s => replaced.push(s);
      window.toast = m => toasts.push(m);
      ob.classList.remove('on'); _hbLeaving = false;
      saveSheetClose(); shareSheetClose();   // an earlier block leaves the save sheet open, and Back would close that first

      navigateTo('settings'); settingsPage = 'data'; renderSettings();
      _hbAt = 4; _hbTop = 6; pop(3);
      ok('a popstate onto the guard below is Back: Settings page → Settings', on('settings') && settingsPage === null && _hbAt === 3);
      pop(2);
      ok('…and the next one goes to the home tab', on(defaultTab()) && _hbAt === 2);
      openDrawer(); pop(3);
      ok('a popstate onto a HIGHER guard is Forward and undoes nothing', document.getElementById('drawer').classList.contains('on') && _hbAt === 3);
      closeDrawer();
      _hbAt = 1; pushed = []; pop(0);
      ok('spending the last guard asks before exiting…', exitOn());
      ok('…and re-arms a full stack of guards', pushed.length === HB_DEPTH && pushed.every((s, i) => s.dlBack === i + 1) && _hbAt === HB_DEPTH && _hbTop === HB_DEPTH, pushed);
      pushed = [];
      pop(null);
      ok('an entry we did not make (a # link) is adopted as the next guard', _hbAt === HB_DEPTH + 1 && _hbTop === HB_DEPTH + 1 && replaced.length && replaced[replaced.length - 1].dlBack === HB_DEPTH + 1 && exitOn(), replaced);

      // Exit, when a page came before Daylog: back past all of our entries to it
      _hbAt = _hbTop = HB_DEPTH;
      Object.defineProperty(H, 'length', { value: HB_DEPTH + 4, configurable: true });
      document.querySelector('#confirm-exit [data-exit-yes]').click();
      ok('Exit goes back past every Daylog entry to the page before it', gos.length === 1 && gos[0] === -(HB_DEPTH + 1) && !exitOn() && _hbLeaving, gos);
      openDrawer(); pop(HB_DEPTH - 1);
      ok('…and the Back that follows is them leaving, not a step back', document.getElementById('drawer').classList.contains('on'));
      closeDrawer();
      // Exit, when Daylog is the first page (a home-screen launch): nothing to go back to
      gos = []; _hbLeaving = false; _hbAt = _hbTop = HB_DEPTH;
      Object.defineProperty(H, 'length', { value: HB_DEPTH + 1, configurable: true });
      showExitConfirm(); document.querySelector('#confirm-exit [data-exit-yes]').click();
      ok('with nothing before Daylog, Exit drops to its own entry', gos.length === 1 && gos[0] === -HB_DEPTH && _hbLeaving, gos);
      ok('…and says one more Back closes it', /once more/.test(toasts.join('|')), toasts);
      gos = []; _hbAt = 0; document.body.click();
      ok('a tap instead of Back means they stayed: guards back on', !_hbLeaving && _hbAt === HB_DEPTH && pushed.length === HB_DEPTH, [_hbLeaving, _hbAt, pushed.length]);

      // the welcome screens: no guards, and a Back there leaves rather than vanishing
      ob.classList.add('on'); pushed = []; _hbAt = 0; hbTopUp();
      ok('no guards are pushed while the welcome screens show', pushed.length === 0 && _hbAt === 0);
      _hbAt = 3; _hbTop = HB_DEPTH; _hbLeaving = false; gos = [];
      Object.defineProperty(H, 'length', { value: HB_DEPTH + 3, configurable: true });
      pop(2);
      ok('Back during onboarding (old guards from before a reload) leaves Daylog at once', gos.length === 1 && gos[0] === -3 && _hbLeaving, gos);
      ob.classList.remove('on'); _hbLeaving = false;

      // a reload must not stack more guards; a first load marks its entry and pushes them
      pushed = []; replaced = [];
      Object.defineProperty(H, 'state', { value: { dlBack: HB_DEPTH }, configurable: true });
      hbSync();
      ok('a reload on a guard entry reuses the guards (no growing pile)', pushed.length === 0 && replaced.length === 0 && _hbAt === HB_DEPTH);
      Object.defineProperty(H, 'state', { value: { dlBack: 2 }, configurable: true });
      hbSync();
      ok('…and one lower in the stack tops up only what is missing', pushed.length === HB_DEPTH - 2 && pushed[0].dlBack === 3 && replaced.length === 0, pushed);
      pushed = [];
      Object.defineProperty(H, 'state', { value: null, configurable: true });
      hbSync();
      ok('a first load marks its own entry 0 and pushes the guards above it', replaced.length === 1 && replaced[0].dlBack === 0 && pushed.length === HB_DEPTH, [replaced, pushed.length]);
      delete H.state;

      // the Play app: Capacitor owns Back, Exit really exits, and history is never touched
      let exited = 0; gos = [];
      window.Capacitor = { Plugins: { App: { exitApp: () => { exited++; } } } };
      showExitConfirm(); document.querySelector('#confirm-exit [data-exit-yes]').click();
      ok('in the Play app Exit calls exitApp and leaves history alone', exited === 1 && gos.length === 0);
      _hbOn = false; hbInit();
      ok('…and the web guard is never installed there', _hbOn === false);
      _hbOn = true;
    } catch (e) {
      ok('the Back-guard block ran', false, String(e && e.message || e));
    } finally {
      H.go = goS; H.pushState = pushS; H.replaceState = replS; window.toast = tSnap;
      delete H.length; delete H.state;
      if (capSnap === undefined) delete window.Capacitor; else window.Capacitor = capSnap;
      if (vars) { _hbAt = vars[0]; _hbTop = vars[1]; _hbLeaving = vars[2]; }
      const ce = document.getElementById('confirm-exit'); if (ce) ce.classList.remove('on');
      if (obWas) ob.classList.add('on'); else ob.classList.remove('on');
      closeDrawer(); navigateTo('today');
    }
  })();

  // ---- v258: Log glance card, Deep log switch ----
  (function () {
    const keys = ['dp.logsec', 'dp.entries'];
    const snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const tSnap = window.toast; window.toast = () => {};
    try {
      navigateTo('today');
      const sc = document.getElementById('s-today');
      // round 2: the date pill and the figures live in the Log hero, not a card of their own
      ok('the Log shows the date as a pill, not a full-width field', !!sc.querySelector('.lhero .gl-date #log-date'));
      ok('sleep and deep work are big figures, pickers closed', sc.querySelectorAll('.lhero .gl-tile, .lhero .nv-chip').length >= 1 && !sc.querySelector('.lhero [data-bed]') && !sc.querySelector('.lhero [data-dur-h]') && !sc.querySelector('.gl-edit'));
      const t = sc.querySelector('[data-gl]'); const k = t.dataset.gl; t.click();
      ok('tapping a figure opens its pickers', !!document.querySelector(`#s-today .gl-edit`) && document.querySelector(`#s-today [data-gl="${k}"]`).classList.contains('on'));
      ok('…in a card right under the hero', (document.querySelector('#s-today .lhero') || {}).nextElementSibling === document.querySelector('#s-today .gl-edit'));
      document.querySelector(`#s-today [data-gl="${k}"]`).click();
      ok('tapping again closes them', !document.querySelector('#s-today .gl-edit'));
      setLogSecHidden('deep', true);
      customPage = 'deep'; show('custom');
      const sw = document.querySelector('[data-deep-show]');
      ok('Customize ▸ Deep log has a show-on-Log switch, off when hidden', !!sw && !sw.classList.contains('on'));
      sw.click();
      ok('turning it on shows the Deep log on the Log screen', !logSecHidden('deep'));
    } finally {
      window.toast = tSnap; _glanceOpen = null; customPage = null;
      keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
      navigateTo('today');
    }
  })();

  // ---- Log hero round 2: one hero panel, the past-day chip, the On-this-day strip, the slim Tasks row ----
  (function () {
    const keys = ['dp.logsec', 'dp.entries', 'dp.tasks'];
    const snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const tSnap = window.toast; window.toast = () => {};
    const ldSnap = logDate;
    try {
      const T = todayStr();
      localStorage.removeItem('dp.logsec');
      logDate = T; navigateTo('today');
      const sc = () => document.getElementById('s-today');
      const hero = () => sc().querySelector('.lhero');
      ok('the Log opens with one hero panel', !!hero() && sc().firstElementChild === hero());
      ok('…holding the ring, the day chip and the numbers', !!hero().querySelector('.ring-card svg.ring') && !!hero().querySelector('.lh-chip #log-date') && hero().querySelectorAll('.gl-tile[data-gl], .nv-chip[data-gl]').length >= 1);
      ok('…the chip says Today', hero().querySelector('.lh-chip-t').textContent.trim() === 'Today');
      ok('the ring is no longer a card of its own', !sc().querySelector('.card.ring-card') && sc().querySelectorAll('.ring-card').length === 1);

      // ring hidden: the hero stays first, with no ring and no week line; chip and numbers stay
      setLogSecHidden('ring', true); renderToday();
      ok('ring hidden: the hero is still first, with no ring', !!hero() && sc().firstElementChild === hero() && !sc().querySelector('.ring-card') && hero().classList.contains('no-ring'));
      ok('…the day chip and the numbers are still there', !!hero().querySelector('#log-date') && hero().querySelectorAll('.gl-tile[data-gl], .nv-chip[data-gl]').length >= 1);
      ok('…and the week line goes with the ring', !hero().querySelector('.ring-week'));
      setLogSecHidden('ring', false);
      // the ring moved to the bottom of the order: still shown once, in the hero
      const cfg = logSecCfg(); cfg.push(cfg.splice(cfg.findIndex(x => x.id === 'ring'), 1)[0]); saveLogSec(cfg); renderToday();
      ok('a reordered ring still shows once, in the hero', sc().querySelectorAll('.ring-card').length === 1 && !!hero().querySelector('.ring-card'));
      localStorage.removeItem('dp.logsec');

      // a past day: the chip shows that day, the greeting says so, one tap goes back
      const y = addDays(T, -1), d3 = addDays(T, -3);
      const pick = d => { const ld = document.getElementById('log-date'); ld.value = d; ld.dispatchEvent(new Event('change', { bubbles: true })); };
      pick(y);
      ok('a past day: the chip shows that day', logDate === y && hero().querySelector('.lh-chip-t').textContent.trim() === prettyDate(y));
      ok('…and the greeting says you are editing it', hero().querySelector('.lh-greet').textContent.trim() === 'Editing yesterday' && hero().classList.contains('lh-past'), hero().querySelector('.lh-greet').textContent);
      pick(d3);
      const wd = new Date(d3 + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'long' });
      ok('…three days back it names the weekday', hero().querySelector('.lh-greet').textContent.trim() === 'Editing ' + wd && /3 days ago/.test(hero().querySelector('.lh-date').textContent), hero().querySelector('.lh-greet').textContent);
      ok('…and the date input points at that day', document.getElementById('log-date').value === d3);
      sc().querySelector('[data-lh-today]').click();
      ok('"Back to today" returns to today', logDate === T && !hero().classList.contains('lh-past') && !/Editing/.test(hero().querySelector('.lh-greet').textContent));

      // On this day: a strip of small mood-tinted cards, one clipped line of quote each
      const e = DB.entries();
      e[addDays(T, -7)] = { mood: 8, energy: 7, journal: 'A long quiet walk by the lake, then pancakes with everyone. '.repeat(4), habits: {} };
      e[addDays(T, -30)] = { mood: 3, energy: 4, journal: 'Rough one.', habits: {} };
      delete e[addDays(T, -90)];
      e[addDays(T, -365)] = { mood: 6, habits: {} };
      localStorage.setItem('dp.entries', JSON.stringify(e));
      const box = document.createElement('div'); box.innerHTML = throwbackHTML();
      const cards = box.querySelectorAll('.otd-strip .otd-c');
      ok('On this day is a strip of small cards, not a tall card', cards.length === 3 && !box.querySelector('.card') && !!box.querySelector('#otd-hide'), cards.length);
      ok('…each opens its day', [...cards].every(c => !!c.querySelector('[data-throwback]')) && cards[0].querySelector('[data-throwback]').dataset.throwback === addDays(T, -7));
      ok('…tinted by that day\'s mood', (cards[0].getAttribute('style') || '').includes(moodColor(8)) && (cards[1].getAttribute('style') || '').includes(moodColor(3)));
      ok('…says when, with the mood and energy numbers', /A week ago/.test(cards[0].textContent) && /8\s*mood/.test(cards[0].querySelector('.otd-nums').textContent) && /7\s*energy/.test(cards[0].querySelector('.otd-nums').textContent));
      ok('…and the quote is one line, clipped by CSS rather than cut short', !!cards[0].querySelector('.otd-q') && cards[0].querySelector('.otd-q').textContent.length > 140);
      setLogSecHidden('onthisday', true);
      ok('…hiding it still hides it', throwbackHTML() === '');
      setLogSecHidden('onthisday', false);

      // Tasks with none yet: one slim "+ Add a task" row
      localStorage.setItem('dp.tasks', '[]'); renderToday();
      const slim = sc().querySelector('.task-slim');
      ok('no tasks: Tasks is one slim "Add a task" row', !!slim && !!slim.querySelector('#log-task-input') && !!slim.querySelector('#log-task-add') && !sc().querySelector('.task-summary') && !/No tasks yet/.test(sc().textContent));
      slim.querySelector('#log-task-input').value = 'Call the bank';
      slim.querySelector('#log-task-add').click();
      ok('…adding one turns it into the Tasks card with its counts', DB.tasks().length === 1 && DB.tasks()[0].text === 'Call the bank' && !sc().querySelector('.task-slim') && !!sc().querySelector('.task-summary'));
    } finally {
      window.toast = tSnap; logDate = ldSnap;
      keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
      navigateTo('today');
    }
  })();

  // ---- Lift: low-mood support (trigger, Talk-to-someone escalation, learning line minimum) ----
  (function () {
    const keys = ['dp.entries', 'dp.logsec'];
    const snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const tSnap = window.toast; window.toast = () => {};
    const T = todayStr();
    // moods for the last N days, the last one today
    const mk = moods => { const e = {}; moods.forEach((m, i) => { e[addDays(T, -(moods.length - 1 - i))] = { mood: m }; }); return e; };
    try {
      // --- when the card shows ---
      ok('Lift: mood 3 is a low day', liftIsLow({ mood: 3 }));
      ok('Lift: mood 4 is still low (the line)', liftIsLow({ mood: 4 }));
      ok('Lift: mood 5 on its own is not', !liftIsLow({ mood: 5 }));
      ok('Lift: mood 5 with an unpleasant word tagged is', liftIsLow({ mood: 5, journal: 'meh #drained' }));
      ok('Lift: #sadness is not #sad', !liftIsLow({ mood: 5, journal: 'reading about #sadness' }));
      ok('Lift: a pleasant mood is never low, whatever is tagged', !liftIsLow({ mood: 7, journal: '#tired' }));
      ok('Lift: no mood and nothing tagged is not low', !liftIsLow({}) && !liftIsLow(null) && !liftIsLow({ mood: '' }));
      ok('Lift: the card shows on a low today', liftCardShows({ mood: 2 }, T));
      ok('Lift: not once dismissed for the day', !liftCardShows({ mood: 2, lift: { hide: true } }, T));
      ok('Lift: not on a past day', !liftCardShows({ mood: 2 }, addDays(T, -1)));
      ok('Lift: a tick or a dismissed card alone is not a logged day', !entryHasContent({ lift: { did: ['water'], hide: true }, updatedAt: 'x', habits: {} }));

      // --- Talk to someone moves up ---
      ok('Lift: 3 low of the last 5 logged days raises Talk to someone', liftEscalate(mk([7, 3, 6, 2, 4])));
      ok('Lift: 2 low of 5 does not', !liftEscalate(mk([7, 3, 6, 8, 4])));
      ok('Lift: only the last 5 logged days count', !liftEscalate(mk([2, 2, 2, 7, 7, 7, 7, 7])));
      const old = {}; [20, 19, 18].forEach(n => { old[addDays(T, -n)] = { mood: 2 }; });
      ok('Lift: low days more than two weeks back do not', !liftEscalate(old));
      const samp = mk([2, 2, 2]); Object.keys(samp).forEach(d => { samp[d].sample = true; });
      ok('Lift: sample days do not', !liftEscalate(samp));
      ok('Lift: heavy-day count says how many of how many', JSON.stringify(liftHeavyDays(mk([7, 3, 6, 2, 4]))) === '{"low":3,"of":5}');

      // --- the learning line: nothing below LIFT_MIN_N days on either side ---
      const L = (nOn, nOff, onNext, offNext) => { const e = {}; let d = addDays(T, -200);
        for (let i = 0; i < nOn; i++) { e[d] = { mood: 3, lift: { did: ['outside'] } }; e[addDays(d, 1)] = { mood: onNext }; d = addDays(d, 3); }
        for (let i = 0; i < nOff; i++) { e[d] = { mood: 3 }; e[addDays(d, 1)] = { mood: offNext }; d = addDays(d, 3); }
        return e; };
      ok('Lift learning: the minimum is 4', LIFT_MIN_N === 4);
      ok('Lift learning: 3 days with the action says nothing', liftLearn(L(3, 6, 6, 4)) === null);
      ok('Lift learning: 4 with only 3 to compare with says nothing', liftLearn(L(4, 3, 6, 4)) === null);
      const ln = liftLearn(L(4, 4, 6, 4));
      ok('Lift learning: 4 and 4 names the action', !!ln && ln.act.id === 'outside' && ln.nOn === 4 && ln.nOff === 4 && approx(ln.diff, 2), ln && [ln.act.id, ln.nOn, ln.nOff, ln.diff]);
      ok('Lift learning: the line gives both sample sizes and the plain numbers', !!ln && /4 vs 4 days/.test(liftLearnLine(ln)) && /\+3\.0/.test(liftLearnLine(ln)) && /\+1\.0/.test(liftLearnLine(ln)) && /not proof/.test(liftLearnLine(ln)), ln && liftLearnLine(ln));
      ok('Lift learning: an action that did not help is not praised', liftLearn(L(5, 5, 3, 6)) === null);
      ok('Lift learning: no data, no line', liftLearn({}) === null && liftLearnLine(null) === '');

      // --- the card on the Log ---
      localStorage.removeItem('dp.logsec');
      localStorage.setItem('dp.entries', JSON.stringify({ [T]: { mood: 8, energy: 7, habits: {} } }));
      navigateTo('today');
      ok('Lift card: none on a good day', !document.querySelector('#s-today .lift-card') && !!document.getElementById('lift-slot'));
      document.querySelector('#s-today [data-mm="1,3"]').click();
      ok('Lift card: appears as soon as a low mood is tapped', !!document.querySelector('#s-today .lift-card'));
      const slot = document.getElementById('lift-slot');
      ok('Lift card: sits right under the mood grid', !!slot.previousElementSibling && slot.previousElementSibling.classList.contains('mm-card'));
      document.querySelector('#s-today [data-lift-dismiss]').click();
      ok('Lift card: Not today hides it', !document.querySelector('#s-today .lift-card'));
      flushAutosave();
      ok('Lift card: and that is kept on the day', objOf((DB.entry(T) || {}).lift).hide === true, DB.entry(T));
      navigateTo('today');
      ok('Lift card: still hidden when the Log opens again', !document.querySelector('#s-today .lift-card'));

      // --- the screen ---
      localStorage.setItem('dp.entries', JSON.stringify({ [T]: { mood: 3, journal: 'Long day.' } }));
      _liftNotOk = null; navigateTo('lift');
      const sc = document.getElementById('s-lift');
      const order = () => [...sc.querySelectorAll('section.lift-sec')].map(s => s.id);
      ok('Lift: a screen with all six parts', sc.classList.contains('on') && ['lift-breathe', 'lift-ground', 'lift-small', 'lift-good', 'lift-write', 'lift-talk'].every(id => order().includes(id)), order().join(','));
      ok('Lift: Talk to someone is last on an ordinary low day', order()[order().length - 1] === 'lift-talk', order().join(','));
      ok('Lift: Tele-MANAS numbers are tap-to-call links', !!sc.querySelector('a[href="tel:14416"]') && !!sc.querySelector('a[href="tel:18008914416"]'));
      ok('Lift: findahelpline.com for everywhere else', !!sc.querySelector('a[href="https://findahelpline.com"]'));
      ok('Lift: says plainly it is not a medical service', /not a medical service/i.test(sc.textContent) && /cannot diagnose or treat/i.test(sc.textContent));
      sc.querySelector('[data-lift-notok]').click();
      ok("Lift: I'm not okay raises Talk to someone to the top", order()[0] === 'lift-talk', order().join(','));
      _liftNotOk = null;
      localStorage.setItem('dp.entries', JSON.stringify(mk([7, 3, 6, 2, 4])));
      renderLift();
      ok('Lift: 3 low days of the last 5 raise it too, and say so', order()[0] === 'lift-talk' && /3 of your last 5/.test(sc.querySelector('#lift-talk').textContent), order().join(','));
      localStorage.setItem('dp.entries', JSON.stringify(mk([8, 7, 3])));
      renderLift();
      ok('Lift: one low day in a good week keeps it at the bottom', order()[order().length - 1] === 'lift-talk', order().join(','));

      // ticking a small thing, and writing it out
      localStorage.setItem('dp.entries', JSON.stringify({ [T]: { mood: 3, journal: 'Long day.' } }));
      renderLift();
      const id = sc.querySelector('[data-lift-did]').dataset.liftDid;
      sc.querySelector('[data-lift-did]').click();
      ok('Lift: I did this is recorded on today', liftDid(DB.entry(T)).includes(id), DB.entry(T).lift);
      sc.querySelector('[data-lift-did]').click();
      ok('Lift: Undo takes it back, leaving nothing behind', !('lift' in DB.entry(T)), DB.entry(T));
      const ta = sc.querySelector('#lift-text'); ta.value = 'It was <b>a lot</b>.'; ta.dispatchEvent(new Event('input', { bubbles: true }));
      sc.querySelector('[data-lift-save]').click();
      ok("Lift: Write it out adds to today's journal", DB.entry(T).journal === 'Long day.\n\nIt was <b>a lot</b>.', DB.entry(T).journal);
      ok('Lift: and says it was saved', !!sc.querySelector('#lift-write .lift-saved') && sc.querySelector('#lift-text').value === '');

      // the person's own good days, escaped
      const e2 = DB.entries(); e2[addDays(T, -30)] = { mood: 9, journal: '<img src=x onerror=alert(1)> best day in ages #grateful' };
      localStorage.setItem('dp.entries', JSON.stringify(e2));
      _liftGood = null; renderLift();
      const good = sc.querySelector('#lift-good');
      ok('Lift: a good day is read back in their words', /best day in ages/.test(good.textContent) && /Grateful/.test(good.textContent), good.textContent.replace(/\s+/g, ' ').slice(0, 160));
      ok('Lift: and their text is escaped', !good.querySelector('img[src="x"]'));
      ok('Lift: a low day is never offered as a good one', liftGoodDays({ [addDays(T, -3)]: { mood: 4, journal: 'rough' } }).length === 0);

      renderDrawer();
      ok('Lift: the menu always offers it', !!document.querySelector('#drawer-list [data-screen="lift"]'));
    } catch (err) {
      ok('Lift tests ran to the end', false, String(err && err.stack || err));
    } finally {
      window.toast = tSnap; _liftNotOk = null; _liftDeck = null; _liftGood = null; _liftText = ''; _liftSaved = false; liftBreathStop();
      keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
      navigateTo('today');
    }
  })();

  // ---- The greeting on a non-Log opening tab (homeGreetSync) ----
  (function () {
    const sS = localStorage.getItem('dp.settings');
    try {
      const set = dt => { const st = DB.settings(); if (dt) st.defaultTab = dt; else delete st.defaultTab; st.name = 'Asha Rao'; DB.saveSettings(st); };
      const hg = () => document.getElementById('home-greet');
      ok('there is a greeting slot outside the screens', !!hg() && !hg().closest('.screen'));
      set('dash'); navigateTo('dash');
      ok('the opening tab (Stats) shows the greeting', !hg().hidden && /Good (night|morning|afternoon|evening)/.test(hg().textContent) && /Asha/.test(hg().textContent));
      ok('…with today\'s progress as a way into the Log', !!hg().querySelector('[data-hg-log]') && /%/.test(hg().querySelector('[data-hg-log]').textContent));
      renderDash();
      ok('…and a re-render inside Stats keeps it', !hg().hidden && !!hg().querySelector('.lh-greet'));
      navigateTo('time');
      ok('another screen does not show it', hg().hidden && hg().innerHTML === '');
      navigateTo('dash'); hg().querySelector('[data-hg-log]').click();
      ok('tapping the progress opens the Log', document.getElementById('s-today').classList.contains('on') && hg().hidden);
      set(null); navigateTo('dash');
      ok('with the Log as the opening tab, Stats shows no greeting (the Log has its own hero)', hg().hidden);
    } finally {
      if (sS != null) localStorage.setItem('dp.settings', sS); else localStorage.removeItem('dp.settings');
      navigateTo('today');
    }
  })();

  // ---- Meals: plan a slot, your meals, the shopping list, copy last week, sync, backup, the Log card ----
  (function () {
    const keys = ['dp.meals', 'dp.meallib', 'dp.mealshop', 'dp.listAt', 'dp.listDel', 'dp.logsec', 'dp.entries', 'dp.touched', 'dp.health', 'dp.settings'];
    const snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const tSnap = window.toast; window.toast = () => {};
    const tap = (sel) => { const el = document.querySelector(sel); if (!el) { ok('the page has ' + sel, false); return false; } el.click(); return true; };
    try {
      ['dp.meals', 'dp.meallib', 'dp.mealshop', 'dp.listAt', 'dp.listDel', 'dp.logsec'].forEach(k => localStorage.removeItem(k));
      const st = DB.settings(); delete st.syncUrl; DB.saveSettings(st);
      const T = todayStr(), WS = weekStart(T), idea = n => MEAL_IDEAS.find(m => m.name === n);
      ok('Meals is a screen with a renderer', typeof RENDER.meals === 'function' && !!document.getElementById('s-meals'));
      ok('the plan, your meals and the shopping list sync item by item', ['meals', 'meallib', 'mealshop'].every(k => LIST_SYNC.includes(k)));
      ok('…and are all backed up', ['meals', 'meallib', 'mealshop'].every(k => BACKUP_KEYS.includes(k)));
      ok('there are about 30 starter ideas, each with an emoji, a type and ingredients', MEAL_IDEAS.length >= 30 && MEAL_IDEAS.every(m => m.emoji && MEAL_DIETS[m.diet] && m.ing && m.s));
      ok("Today's meals on the Log stays hidden while nothing is planned", logSecHidden('meals'));

      // planning a slot
      const it = mealAdd(T, 'b', idea('Poha'));
      const p0 = mealPlan()[0];
      ok('planning a slot stores the meal on that day and slot', !!it && mealPlan().length === 1 && p0.day === T && p0.slot === 'b' && p0.name === 'Poha' && p0.emoji === '🍚');
      ok('…stamped for the item-by-item sync', !!(listMeta('dp.listAt').meals || {})[it.id]);
      ok('…and the idea is now one of your meals, ingredients and all', mealLib().length === 1 && /onion/.test(mealLib()[0].ing) && p0.lib === mealLib()[0].id);
      ok("…and the first meal planned brings Today's meals onto the Log", !logSecHidden('meals'));

      // the library
      mealAdd(T, 'd', { name: '  Masala   oats ' });
      const mo = mealLibFind('masala oats');
      ok('a typed name is saved to your meals, tidied', !!mo && mo.name === 'Masala oats');
      ok('…with an emoji guessed from the name', mo && mo.emoji === '🥣');
      mealAdd(addDays(T, 1), 'd', { name: 'masala OATS' });
      ok('planning it again does not make a second library meal', mealLib().filter(m => mealNorm(m.name) === 'masala oats').length === 1);
      ok('chicken is non-veg, paneer bhurji is not egg, an egg dish is egg', mealGuess('Chicken 65').diet === 'nonveg' && mealGuess('Paneer bhurji').diet === 'veg' && mealGuess('Egg roast').diet === 'egg');
      const lib = mealLib(); lib.find(m => m.id === mo.id).ing = 'Oats, Onions, tomato'; mealSaveLib(lib);
      ok('a library edit is stamped too', !!(listMeta('dp.listAt').meallib || {})[mo.id]);

      // the shopping list
      const onion = () => mealShopRows().find(r => r.id === 'g:onion');
      ok('the list adds ingredients up across meals, "Onions" and "onion" as one line', !!onion() && onion().n === 3, mealShopRows().map(r => r.id + '×' + r.n));
      ok('…and says which meals need it', onion().meals.includes('Poha') && onion().meals.includes('Masala oats'));
      ok('"tomatoes" and "tomato" are one ingredient too', mealIngKey('Tomatoes') === mealIngKey('tomato') && mealIngKey('glass') === 'glass');
      mealAdd(addDays(T, 9), 'l', { name: 'Masala oats' });
      ok('a meal more than 6 days out is not on the list yet', onion().n === 3);
      mealEatToggle(it.id);
      ok('an eaten meal leaves the list', onion().n === 2 && !mealShopRows().some(r => r.id === 'g:poha'));
      mealEatToggle(it.id);
      ok('a meal cannot be eaten before its day', mealEatToggle(mealPlan().find(p => p.day === addDays(T, 9)).id) === null);
      mealShopToggle('g:onion');
      ok('ticking a line keeps it, ticked', onion().done === true && mealShop().some(x => x.id === 'g:onion' && x.done));
      mealAdd(addDays(T, 2), 'l', { name: 'Masala oats' });
      ok('a newly planned meal that needs it brings it back unticked, with the new count', onion().done === false && onion().n === 4, onion());
      mealShopToggle('g:onion');
      mealShopAddManual('  Dish   soap ');
      const soap = mealShopRows().find(r => r.manual);
      ok('your own items go on the list too', !!soap && soap.name === 'Dish soap');
      mealShopToggle(soap.id);
      const cl = mealShopClear();
      ok('clearing checked removes your own items and clears ticked plan items', cl.n === 2 && !onion() && !mealShopRows().some(r => r.manual), mealShopRows().map(r => r.id));
      ok('…which stay cleared for those meals, not deleted', mealShop().some(x => x.id === 'g:onion' && x.cleared));
      ok('the copied text lists what is still to get, counted', /• tomato ×3/.test(mealShopText()), mealShopText());
      mealSaveShop(cl.before);
      ok('…and Undo puts them back', mealShopRows().some(r => r.manual && r.done) && onion().done);

      // copy last week, repeat on…
      mealSavePlan([]);
      const LW = addDays(WS, -7);
      mealAdd(LW, 'b', idea('Poha')); mealAdd(addDays(LW, 1), 'l', idea('Dal rice')); mealAdd(addDays(LW, 1), 'd', idea('Khichdi'));
      mealEatToggle(mealPlan()[0].id);
      mealAdd(addDays(WS, 1), 'l', idea('Rajma chawal'));   // already planned this week
      const n = mealCopyWeek(WS);
      const wk = () => mealPlan().filter(p => p.day >= WS && p.day <= addDays(WS, 6));
      ok('copy last week fills this week\'s empty slots from last week', n === 2 && wk().some(p => p.day === WS && p.slot === 'b' && p.name === 'Poha') && wk().some(p => p.day === addDays(WS, 1) && p.slot === 'd' && p.name === 'Khichdi'), n);
      ok('…never over a slot that is already planned', wk().filter(p => p.day === addDays(WS, 1) && p.slot === 'l').map(p => p.name).join() === 'Rajma chawal');
      ok('…and the copies are not eaten, with ids of their own', wk().every(p => !p.eaten) && new Set(mealPlan().map(p => p.id)).size === mealPlan().length);
      ok('copying again adds nothing', mealCopyWeek(WS) === 0);
      const pw = wk().find(p => p.name === 'Poha');
      ok('repeat on… adds the meal on the days picked, not again on its own day', mealRepeat(pw.id, [addDays(WS, 2), addDays(WS, 3), WS]) === 2 && mealsOn(addDays(WS, 3), 'b').some(p => p.name === 'Poha'));
      ok('…and leaves a day that already has it alone', mealRepeat(pw.id, [addDays(WS, 2)]) === 0);

      // swap: on the day or after, the planned name is kept
      const dr = mealAdd(T, 'd', idea('Dal rice'));
      mealSwap(dr.id, idea('Khichdi'), true);
      const sw = mealPlan().find(p => p.id === dr.id);
      ok('swapping today keeps what was planned and, from the Log, marks it eaten', sw.name === 'Khichdi' && sw.was === 'Dal rice' && sw.eaten === true);
      mealSwap(dr.id, idea('Dal rice'));
      ok('…and swapping back forgets it was swapped', !mealPlan().find(p => p.id === dr.id).was);

      // two phones editing the same week
      const now = Date.now();
      localStorage.setItem('dp.listAt', '{}'); localStorage.setItem('dp.listDel', '{}');
      const shared = { id: 'mlshared', day: WS, slot: 'd', name: 'Dal rice', emoji: '🍛', diet: 'veg', tags: [], lib: '' };
      localStorage.setItem('dp.meals', JSON.stringify([shared]));
      mealSavePlan([shared, { id: 'mlmine', day: WS, slot: 'b', name: 'Poha', emoji: '🍚', diet: 'veg', tags: [], lib: '' }]);
      const P = mealPlan(); P.find(p => p.id === 'mlshared').eaten = true; mealSavePlan(P);
      localStorage.setItem('dp.touched', String(now - 60000));
      applyRemoteState({ touched: now, meals: [shared, { id: 'mltheirs', day: addDays(WS, 1), slot: 'l', name: 'Rajma chawal', emoji: '🫘', diet: 'veg', tags: [], lib: '' }],
        listAt: { meals: { mlshared: now - 50000, mltheirs: now - 1000 } }, listDel: {}, entries: {}, timelog: [], timelogDel: {} });
      const M = mealPlan();
      ok('two phones planning the same week: both phones\' meals survive the merge', M.some(p => p.id === 'mlmine') && M.some(p => p.id === 'mltheirs'), M.map(p => p.id));
      ok('…and the later edit of the same meal wins (eaten here after their older copy)', (M.find(p => p.id === 'mlshared') || {}).eaten === true);
      applyRemoteState({ touched: Date.now() + 10, meals: M.filter(p => p.id !== 'mlmine'), listAt: { meals: { mltheirs: now - 1000 } },
        listDel: { meals: { mlmine: Date.now() + 5 } }, entries: {}, timelog: [], timelogDel: {} });
      ok('…and a meal removed on the other phone goes here too', !mealPlan().some(p => p.id === 'mlmine') && mealPlan().some(p => p.id === 'mltheirs'));
      const mm = mergeList([{ id: 'g:onion', done: true, src: ['a'] }], [{ id: 'g:onion', done: true, src: ['a', 'b'] }], { 'g:onion': now - 900 }, { 'g:onion': now - 100 }, {}, {}, true);
      ok('the same ingredient ticked on both phones stays one line, the later tick wins', mm.list.length === 1 && mm.list[0].src.length === 2);

      // backup and restore
      mealShopAddManual('Ghee');
      const blob = backupBlob().data;
      ok('a backup carries the plan, your meals and the shopping list', Array.isArray(blob.meals) && blob.meals.length === mealPlan().length && blob.meals.length > 0
        && Array.isArray(blob.meallib) && blob.meallib.length === mealLib().length && Array.isArray(blob.mealshop) && blob.mealshop.some(x => x.name === 'Ghee'));
      const saved = JSON.stringify({ meals: blob.meals, meallib: blob.meallib, mealshop: blob.mealshop });
      ['dp.meals', 'dp.meallib', 'dp.mealshop'].forEach(k => localStorage.removeItem(k));
      ok('(a wipe empties them)', !mealPlan().length && !mealLib().length && !mealShop().length);
      const d = JSON.parse(saved), check = validateBackup(d);
      ok('the backup file validates with all three sections', check.ok && ['meals', 'meallib', 'mealshop'].every(k => check.keys.includes(k)), check);
      const before = listIds(check.keys);
      check.keys.forEach(k => safeSet('dp.' + k, JSON.stringify(d[k])));
      listRestored(before, Date.now() - 5000);
      ok('restoring brings every meal, library meal and list item back', mealPlan().length === d.meals.length && mealLib().length === d.meallib.length && mealShop().some(x => x.name === 'Ghee'));
      ok('…each stamped, so the next sync carries them', Object.keys(listMeta('dp.listAt').meals || {}).length === d.meals.length);
      ok('a backup whose plan is not a list is refused', !validateBackup({ meals: { a: 1 } }).ok);

      // the insight: nothing below 6 days a side, then an honest sentence
      mealSavePlan([]);
      ok('no insight without enough days', mealInsight() === null);
      const ents = {}, pl = [];
      for (let i = 1; i <= 14; i++) {
        const day = addDays(T, -i - 1), ate = i % 2 === 0;
        pl.push({ id: 'ins' + i, day, slot: 'd', name: 'Khichdi', emoji: '🍲', diet: 'veg', tags: [], lib: '', eaten: ate || undefined });
        ents[addDays(day, 1)] = { sleepHours: ate ? 7.5 + (i % 3) * 0.1 : 7 + (i % 3) * 0.1, updatedAt: new Date().toISOString() };
      }
      localStorage.setItem('dp.health', '{}');
      localStorage.setItem('dp.entries', JSON.stringify(ents));
      mealSavePlan(pl.slice(0, 10));
      ok('5 days a side is still not enough', mealInsight() === null);
      mealSavePlan(pl);
      const ins = mealInsight();
      ok('7 days a side gives one finding, worded like Patterns, sample sizes shown', !!ins && /slept 3\d min more/.test(ins.head) && /7 planned dinners/.test(ins.body) && /7 you skipped/.test(ins.body), ins);

      // the Log card
      mealSavePlan([]);
      const tp = mealAdd(T, 'l', idea('Curd rice'));
      navigateTo('today');
      const card = document.querySelector('#s-today .ml-log');
      ok("the Log shows Today's meals once there is a plan", !!card && /Curd rice/.test(card.textContent));
      tap(`#s-today [data-ml-eat="${tp.id}"]`);
      ok('one tap on the Log marks it eaten', mealPlan().find(p => p.id === tp.id).eaten === true && !!document.querySelector(`#s-today [data-ml-eat="${tp.id}"].on`));

      // the screen and its sheet
      navigateTo('meals');
      const sc = document.getElementById('s-meals');
      ok('the planner shows a 7-day strip with today marked', sc.querySelectorAll('.ml-dp').length === 7 && !!sc.querySelector('.ml-dp.today.on'));
      ok('…the day\'s four slots, and the week at a glance', sc.querySelectorAll('.ml-day .ml-slot').length === 4 && sc.querySelectorAll('.ml-glance .ml-grow[data-ml-day]').length === 7);
      ok('an empty slot offers a one-tap suggestion', !!sc.querySelector('.ml-day [data-ml-quick]'));
      tap('#s-meals .ml-day [data-ml-add]');
      ok('a slot opens the add sheet, with ideas', mealSheetIsOpen() && document.querySelectorAll('#ml-sheet .ml-idea').length >= 20);
      const q = document.getElementById('ml-q');
      if (q) { q.value = 'Thayir <b>sadam</b>'; q.dispatchEvent(new Event('input', { bubbles: true })); }
      ok('typing a new name offers to add it, escaped', !!document.querySelector('#ml-sheet [data-ml-new]') && !document.querySelector('#ml-sheet [data-ml-new] b b'));
      tap('#ml-sheet [data-ml-new]');
      ok('…which plans it and closes the sheet', !mealSheetIsOpen() && mealPlan().some(p => p.name === 'Thayir <b>sadam</b>'));
      tap(`#s-meals [data-ml-item="${tp.id}"]`);
      ok('a planned meal opens its options', mealSheetIsOpen() && !!document.querySelector('#ml-sheet [data-ml-act="repeat"]'));
      tap('#ml-sheet [data-ml-act="repeat"]');
      ok('Repeat on… shows two weeks of days', document.querySelectorAll('#ml-sheet [data-ml-rday]').length === 14);
      handleBack();
      ok('Back steps from Repeat to the meal, then closes', mealSheetIsOpen() && !!document.querySelector('#ml-sheet [data-ml-act]') && (handleBack(), !mealSheetIsOpen()));
      tap('#s-meals [data-ml-week="1"]');
      ok('the arrow goes to next week', mlWeek === addDays(WS, 7) && /Next week/.test(sc.textContent));
      mealAdd(addDays(T, 1), 'd', idea('Dal rice'));
      tap('#s-meals [data-ml-tab="shop"]');
      ok('the shopping tab lists the week\'s ingredients', mlTab === 'shop' && !!sc.querySelector('.ml-li') && /rice/i.test(sc.textContent));
      handleBack();
      ok('Back from the shopping list returns to the plan', mlTab === 'plan');

      // Search finds planned meals and opens that day in Meals
      const sm = mealAdd(addDays(T, -3), 'l', { name: 'Paneer butter masala' });
      const res = runSearch('paneer');
      ok('Search finds a planned meal by name', !!sm && /🍽️ Meals/.test(res) && /data-sr="meal" data-d="/.test(res) && /Lunch/.test(res));
      ok('…and a meal swapped away is found by the planned name too', (() => {
        mealSwap(sm.id, { name: 'Dal rice' }, false); return /data-sr="meal"/.test(runSearch('paneer'));
      })());
      show('search'); const sr = document.getElementById('search-results'); if (sr) sr.innerHTML = runSearch('paneer');
      tap('#search-results .sr-row[data-sr="meal"]');
      ok('…and tapping it opens Meals on that day', document.getElementById('s-meals').classList.contains('on') && mlDay === addDays(T, -3));
    } finally {
      window.toast = tSnap; mealSheetClose(); mlWeek = null;
      keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
      navigateTo('today');
    }
  })();


  // ---- Come-back nudges + the "Log my day" reminder (nudgePlan, 2026-11-21) ----
  (() => {
    const T = todayStr();
    const at10 = new Date(T + 'T10:00:00').getTime();
    const base = { now: at10, today: T, last: T, loggedToday: false, logDays: 0, logTime: null, off: false };
    const days = p => p.map(n => n.day);
    const uniq = p => new Set(days(p)).size === p.length;
    const noLoss = p => p.every(n => !/streak|miss you|don't lose|falling behind|lose/i.test(n.title + ' ' + n.body));

    const fresh = nudgePlan(Object.assign({}, base, { logDays: 1 }));
    ok('a brand-new user without a reminder hears back the next day',
       fresh.length === 5 && fresh[0].day === addDays(T, 1) && fresh[0].at.getHours() === 20 && fresh[0].id === 760, JSON.stringify(days(fresh)));
    ok('…then on a widening gap: 5, 10, 20, 30 days, then never',
       JSON.stringify(days(fresh)) === JSON.stringify([1, 5, 10, 20, 30].map(g => addDays(T, g))));
    ok('…and the last one says it is the last', /last nudge/i.test(fresh[4].body) && /Settings/.test(fresh[4].body));
    const settled = nudgePlan(Object.assign({}, base, { logDays: 12 }));
    ok('a settled user without a reminder: first nudge after two clear days, not every evening',
       settled[0].day === addDays(T, 2) && settled.length === 5);
    const gapFrom = nudgePlan(Object.assign({}, base, { logDays: 12, last: addDays(T, -3) }));
    ok('come-back days count from the last logged day, past ones dropped',
       JSON.stringify(days(gapFrom)) === JSON.stringify([5, 10, 20, 30].map(g => addDays(T, g - 3))));

    const withRem = nudgePlan(Object.assign({}, base, { logDays: 12, logTime: '21:00' }));
    const remOnes = withRem.filter(n => n.id >= 840);
    ok('the Log my day reminder: today + 6 days at its own time',
       remOnes.length === 7 && remOnes[0].day === T && remOnes.every(n => n.at.getHours() === 21 && n.at.getMinutes() === 0), JSON.stringify(days(remOnes)));
    ok('…come-back nudges only after its week, at the reminder\'s time',
       JSON.stringify(days(withRem.filter(n => n.id < 840))) === JSON.stringify([10, 20, 30].map(g => addDays(T, g))) && withRem.filter(n => n.id < 840).every(n => n.at.getHours() === 21));
    ok('never two log notifications on one day', uniq(withRem) && uniq(fresh) && uniq(gapFrom));
    const loggedNow = nudgePlan(Object.assign({}, base, { logDays: 12, logTime: '21:00', loggedToday: true }));
    ok('once today is logged, today\'s Log my day is skipped', !loggedNow.some(n => n.day === T) && loggedNow.filter(n => n.id >= 840).length === 6);
    const late = nudgePlan(Object.assign({}, base, { now: new Date(T + 'T22:00:00').getTime(), logDays: 12, logTime: '21:00' }));
    ok('a time already past today is not scheduled', !late.some(n => n.day === T) && late.every(n => n.at.getTime() > late[0].at.getTime() - 1));
    // review #5: a save 30 s before 21:00 re-plans; today's occurrence is still ahead and must stay
    const justBefore = nudgePlan(Object.assign({}, base, { now: new Date(T + 'T20:59:30').getTime(), logDays: 12, logTime: '21:00' }));
    ok('review #5: rescheduled in the minute before, today\'s Log my day is kept',
       justBefore.some(n => n.day === T && n.id === LOGREM_ID), JSON.stringify(days(justBefore)));
    const onTheDot = nudgePlan(Object.assign({}, base, { now: new Date(T + 'T21:00:00').getTime(), logDays: 12, logTime: '21:00' }));
    ok('review #5: …but not once its minute has come', !onTheDot.some(n => n.day === T));
    const off = nudgePlan(Object.assign({}, base, { logDays: 12, logTime: '21:00', off: true }));
    ok('nudges off: only the user\'s own reminder remains', off.length === 7 && off.every(n => n.id >= 840));
    ok('nudges off and no reminder: nothing at all', nudgePlan(Object.assign({}, base, { off: true })).length === 0);

    ok('first ever log: a first-log line', /first log/i.test(logReminderCopy(T, { logDays: 0 }).t));
    ok('under 5 logged days: the honest count to Stats insights',
       /^2 more logged days and Stats/.test(logReminderCopy(T, { logDays: 3 }).b) && /^1 more logged day and/.test(logReminderCopy(T, { logDays: 4 }).b));
    const week = [0, 1, 2, 3, 4].map(d => logReminderCopy(addDays(T, d), { logDays: 20 }).b);
    ok('…after that the copy changes from day to day', new Set(week).size === 5, JSON.stringify(week));
    ok('no notification uses loss framing', noLoss(fresh) && noLoss(withRem) && noLoss(settled));
    ok('every notification opens the Log', /extra: \{ go: 'today'/.test(scheduleInactivityReminder.toString()) && /navigateTo\('today'\)/.test(onNudgeAction.toString()));
    ok('scheduling never asks for permission', !/requestPermissions/.test(scheduleInactivityReminder.toString()));

    ok('isLogReminder: the onboarding reminder', isLogReminder({ id: 'r', time: '21:00', label: 'Log my day', enabled: true, mode: 'notify' }));
    ok('…but not in alarm mode, renamed or switched off',
       !isLogReminder({ time: '21:00', label: 'Log my day', enabled: true, mode: 'alarm' }) &&
       !isLogReminder({ time: '21:00', label: 'Take meds', enabled: true, mode: 'notify' }) &&
       !isLogReminder({ time: '21:00', label: 'Log my day', enabled: false, mode: 'notify' }));
    ok('scheduleNativeAlarms leaves the Log my day reminder to nudgePlan', /logRem = rems\.find\(isLogReminder\)/.test(scheduleNativeAlarms.toString()));   // behaviour: unit-async.js, review #7
    ok('an auto-filled time summary is not a log by hand', !loggedByHand({ timeSummary: { sleep: 420 }, autoAt: { timeSummary: 1 } }) && loggedByHand({ mood: 4 }));

    const kSnap = ['dp.reminders', 'dp.nudgeOff', 'dp.entries'].map(k => [k, localStorage.getItem(k)]);
    try {
      localStorage.setItem('dp.reminders', JSON.stringify([{ id: 'r1', time: '21:30', label: 'Log my day', enabled: true, mode: 'notify' }]));
      localStorage.setItem('dp.nudgeOff', '1');
      const inp = nudgeInput();
      ok('nudgeInput reads the reminder time and the off switch', inp.logTime === '21:30' && inp.off === true && inp.today === T);
    } finally { kSnap.forEach(([k, v]) => { if (v != null) localStorage.setItem(k, v); else localStorage.removeItem(k); }); }
    // review #4: the sample preview's demo rows (entries and time blocks marked sample) are not logged days
    const sSnap = ['dp.entries', 'dp.timelog', 'dp.gym'].map(k => [k, localStorage.getItem(k)]);
    try {
      const smp = {}; [3, 4, 5, 6, 8].forEach(i => { smp[addDays(T, -i)] = { mood: 8, journal: 'demo', habits: {}, sample: true }; });
      const d3 = new Date(addDays(T, -3) + 'T09:00:00').getTime();
      localStorage.setItem('dp.entries', JSON.stringify(smp)); localStorage.setItem('dp.gym', '{}');
      localStorage.setItem('dp.timelog', JSON.stringify([{ id: 'smpX', act: 'work', start: d3, end: d3 + 3600000, upd: d3, sample: true }]));
      const si = nudgeInput();
      ok('review #4: sample days do not count as logged days in the nudge plan',
         si.logDays === 0 && Object.keys(si.recent).length === 0, { logDays: si.logDays, recent: si.recent });
      ok('review #4: …nor as the last active day (entries or time blocks)', lastActiveDay() === T && si.last === T, [lastActiveDay(), si.last]);
      smp[addDays(T, -10)] = { mood: 6, habits: {} }; localStorage.setItem('dp.entries', JSON.stringify(smp));
      const ri = nudgeInput();
      ok('review #4: …a real day among them still counts', ri.logDays === 1 && ri.last === addDays(T, -10) && Object.keys(ri.recent).join() === addDays(T, -10), ri);
    } finally { sSnap.forEach(([k, v]) => { if (v != null) localStorage.setItem(k, v); else localStorage.removeItem(k); }); }
  })();


  // ---- v262: Sunday recap, mood buttons on log notifications, the one-time notification ask ----
  (() => {
    const T = todayStr();
    // find the next Sunday on/after T + 1 so it is in the future
    let sun = addDays(T, 1); while (new Date(sun + 'T12:00:00').getDay() !== 0) sun = addDays(sun, 1);
    const recent = {}; recent[addDays(sun, -1)] = 6; recent[addDays(sun, -3)] = 9; recent[addDays(sun, -5)] = 4; recent[addDays(sun, -6)] = null;
    const rc = logReminderCopy(sun, { logDays: 20, recent });
    ok('Sunday\'s Log my day is a week recap', rc.t === 'Your week in Daylog' && /^This week: 4 days logged, best mood on /.test(rc.b), JSON.stringify(rc));
    ok('…naming the best-mood weekday', rc.b.includes(WEEKDAYS[new Date(addDays(sun, -3) + 'T12:00:00').getDay()]));
    ok('…with no loss framing', !/streak|lose|miss|behind/i.test(rc.b));
    ok('a quiet week (under 2 logged days) gets the normal copy', logReminderCopy(sun, { logDays: 20, recent: { [addDays(sun, -2)]: 7 } }).t !== 'Your week in Daylog');
    ok('early days keep the count-to-insights line on Sunday too', /more logged day/.test(logReminderCopy(sun, { logDays: 2, recent }).b));
    const mon = addDays(sun, 1);
    ok('other days are not a recap', logReminderCopy(mon, { logDays: 20, recent }).t !== 'Your week in Daylog');
    const plan = nudgePlan({ now: new Date(T + 'T10:00:00').getTime(), today: T, last: T, loggedToday: false, logDays: 20, logTime: '21:00', off: false, recent });
    ok('nudgeInput carries recent hand-logged moods', (() => {
      const snapE = localStorage.getItem('dp.entries');
      try {
        localStorage.setItem('dp.entries', JSON.stringify({ [addDays(T, -1)]: { mood: 7 }, [addDays(T, -2)]: { journal: 'x' }, [addDays(T, -3)]: { timeSummary: { a: 1 } }, [addDays(T, -30)]: { mood: 2 } }));
        const r = nudgeInput().recent;
        return r[addDays(T, -1)] === 7 && r[addDays(T, -2)] === null && !(addDays(T, -3) in r) && !(addDays(T, -30) in r);
      } finally { if (snapE != null) localStorage.setItem('dp.entries', snapE); else localStorage.removeItem('dp.entries'); }
    })());
    ok('the plan still has one notification a day with the recap in it', new Set(plan.map(n => n.day)).size === plan.length);

    // mood buttons
    const src = scheduleInactivityReminder.toString();
    ok('every log notification carries the mood buttons and its day', /actionTypeId: 'dp_log'/.test(src) && /day: n\.day/.test(src));
    ok('three moods, mid-band values', NOTIF_MOODS.map(m => m.v).join() === '8,5,3' && NOTIF_MOODS.every(m => moodFace(m.v)));
    ok('the action type is registered without touching the timer\'s types', (() => {
      const cs = window.Capacitor, rs = _nudgeTapReady; let got = null, listened = false;
      try {
        window.Capacitor = { Plugins: { LocalNotifications: { registerActionTypes: (o) => { got = o; }, addListener: () => { listened = true; } } } };
        _nudgeTapReady = false; setupNudgeTap();
        return !!got && got.types.map(t => t.id).join() === 'dp_log' && got.types[0].actions.length === 3 && listened;
      } finally { window.Capacitor = cs; _nudgeTapReady = rs; }
    })());
    const keys = ['dp.entries', 'dp.onboarded'];
    const snap = keys.map(k => [k, localStorage.getItem(k)]);
    const tSnap = window.toast; let toasted = '';
    window.toast = (m) => { toasted = m; };
    try {
      localStorage.setItem('dp.onboarded', '1');
      localStorage.setItem('dp.entries', JSON.stringify({}));
      onNudgeAction({ actionId: 'dp_m_8', notification: { extra: { go: 'today', day: T } } });
      ok('a mood button saves that mood for today and opens the Log', (DB.entry(T) || {}).mood === 8 && document.getElementById('s-today').classList.contains('on'), JSON.stringify(DB.entry(T)));
      ok('…and says so', /Mood saved/.test(toasted));
      onNudgeAction({ actionId: 'dp_m_3', notification: { extra: { go: 'today', day: T } } });
      ok('a second tap never overwrites a mood already set', DB.entry(T).mood === 8 && /already logged/.test(toasted));
      const Y = addDays(T, -1);
      onNudgeAction({ actionId: 'dp_m_5', notification: { extra: { go: 'today', day: Y } } });
      ok('last night\'s reminder answered after midnight lands on yesterday', (DB.entry(Y) || {}).mood === 5 && /yesterday/.test(toasted));
      localStorage.setItem('dp.entries', JSON.stringify({}));
      onNudgeAction({ actionId: 'dp_m_3', notification: { extra: { go: 'today', day: addDays(T, -9) } } });
      ok('an old notification\'s mood lands on today, not 9 days ago', (DB.entry(T) || {}).mood === 3 && !DB.entry(addDays(T, -9)));
      localStorage.setItem('dp.entries', JSON.stringify({}));
      onNudgeAction({ actionId: 'dp_m_8', notification: { extra: { go: 'elsewhere', day: T } } });
      onNudgeAction({ actionId: 'dp_pause', notification: { id: 770 } });
      ok('other notifications\' actions are ignored here', !DB.entry(T));
      // review #1: Android re-delivers the launch intent on a later cold start; the same button
      // press must not toast again or land an old mood on today
      localStorage.removeItem('dp.notifDone'); localStorage.setItem('dp.entries', JSON.stringify({}));
      const press = { actionId: 'dp_m_8', notification: { id: 841, extra: { go: 'today', day: Y } } };
      onNudgeAction(press);
      ok('(the press saves yesterday\'s mood)', (DB.entry(Y) || {}).mood === 8, DB.entry(Y));
      localStorage.setItem('dp.entries', JSON.stringify({})); toasted = '';
      onNudgeAction(JSON.parse(JSON.stringify(press)));   // the replay (days later it would land an old mood on today)
      ok('review #1: a replayed notification button is ignored (no toast, no mood saved)', toasted === '' && !DB.entry(T) && !DB.entry(Y), [toasted, DB.entry(T)]);
      onNudgeAction({ actionId: 'dp_m_5', notification: { id: 840, extra: { go: 'today', day: T } } });
      ok('review #1: …another notification\'s press is still handled', (DB.entry(T) || {}).mood === 5 && /Mood saved/.test(toasted), DB.entry(T));
      for (let i = 0; i < 60; i++) onNudgeAction({ actionId: 'tap', notification: { id: 760, extra: { go: 'today', day: addDays(T, -100 - i) } } });
      const done = safeParse(localStorage.getItem('dp.notifDone'), []);
      ok('review #1: the handled list keeps only the last 50', Array.isArray(done) && done.length === 50 && done[49] === '760|' + addDays(T, -159) + '|tap', done.length);
      ok('review #1: the handled list is install-local, not backed up', BACKUP_EXCLUDED.includes('notifDone') && !BACKUP_KEYS.includes('notifDone'));
    } finally {
      localStorage.removeItem('dp.notifDone');
      window.toast = tSnap;
      snap.forEach(([k, v]) => { if (v != null) localStorage.setItem(k, v); else localStorage.removeItem(k); });
    }

    // the one-time notification ask
    const capSnap = window.Capacitor, permSnap = _notifPerm;
    const ks = ['dp.entries', 'dp.reminders', 'dp.notifAsk', 'dp.onboarded'];
    const sn = ks.map(k => [k, localStorage.getItem(k)]);
    try {
      window.Capacitor = { Plugins: { LocalNotifications: { checkPermissions: () => Promise.resolve({ display: 'prompt' }) } } };
      localStorage.setItem('dp.onboarded', '1'); localStorage.removeItem('dp.notifAsk');
      localStorage.setItem('dp.reminders', '[]'); localStorage.setItem('dp.entries', '{}');
      navigateTo('today'); _notifPerm = 'prompt';
      ok('no ask before anything is logged today', notifAskKind() === null);
      localStorage.setItem('dp.entries', JSON.stringify({ [T]: { timeSummary: { s: 1 } } }));
      ok('…nor for an auto-filled time summary', notifAskKind() === null);
      localStorage.setItem('dp.entries', JSON.stringify({ [T]: { mood: 7 } }));
      ok('after a real log with no reminder: offer one', notifAskKind() === 'remind');
      renderToday();
      const slot = document.getElementById('notif-ask-slot');
      ok('the card shows on today\'s Log', !!slot && /Want a nudge tomorrow/.test(slot.textContent) && !!slot.querySelector('#notif-ask-time'));
      localStorage.setItem('dp.reminders', JSON.stringify([{ id: 'r', time: '21:00', label: 'Log my day', enabled: true, mode: 'notify' }]));
      _notifPerm = 'denied';
      ok('reminder set but notifications off: offer to switch them on', notifAskKind() === 'enable' && /can't ring/.test(notifAskHTML('enable')) && /21:00/.test(notifAskHTML('enable')));
      _notifPerm = 'granted';
      ok('reminder set and allowed: nothing to ask', notifAskKind() === null);
      _notifPerm = 'prompt'; localStorage.setItem('dp.reminders', '[]');
      renderToday();
      const no = document.querySelector('#notif-ask-slot [data-notif-ask="no"]');
      if (no) no.click();
      ok('one answer and it never comes back', /^no:/.test(localStorage.getItem('dp.notifAsk') || '') && notifAskKind() === null);
      ok('the ask is install-local, not backed up', BACKUP_EXCLUDED.includes('notifAsk') && !BACKUP_KEYS.includes('notifAsk'));
      window.Capacitor = undefined; localStorage.removeItem('dp.notifAsk');
      ok('the web app (no native shell) never shows it', notifAskKind() === null);
    } finally {
      window.Capacitor = capSnap; _notifPerm = permSnap;
      sn.forEach(([k, v]) => { if (v != null) localStorage.setItem(k, v); else localStorage.removeItem(k); });
      navigateTo('today');
    }

    // Play's in-app rating sheet (native build 122+): maybeAskReview after a save by hand
    {
      const capSnap2 = window.Capacitor, tourSnap = tourIdx;
      const rk = ['dp.entries', 'dp.reviewAsk', 'dp.rateAsk', 'dp.onboarded', 'dp.milestones', 'dp.celeb'];
      const rsn = rk.map(k => [k, localStorage.getItem(k)]);
      const TD = todayStr(), DAY = 86400000;
      let calls = 0, seen = null, mode = 'ok';
      const IAR = { request() {
        calls++; seen = safeParse(localStorage.getItem('dp.reviewAsk'), null);
        if (mode === 'throw') throw new Error('boom');
        if (mode === 'reject') return Promise.reject(new Error('nope'));
        return Promise.resolve({ ok: true }); } };
      const LN = { checkPermissions: () => Promise.resolve({ display: 'denied' }), cancel: () => Promise.resolve(), schedule: () => Promise.resolve() };
      // n hand-logged days: today with moodToday, the rest every OTHER day back, so no streak
      // milestone (a full-screen celebration) lands on the save and takes the moment
      const seed = (n, moodToday) => { const e = { [TD]: { mood: moodToday } };
        for (let i = 1; i < n; i++) e[addDays(TD, -2 * i)] = { mood: 5 };
        localStorage.setItem('dp.entries', JSON.stringify(e)); };
      const save = () => saveDraftNow(TD, Object.assign({}, DB.entry(TD)));
      const flush = () => { if (!_reviewAskTimer) return false; clearTimeout(_reviewAskTimer); reviewAskFire(); return true; };
      const setAsk = (n, daysAgo) => localStorage.setItem('dp.reviewAsk', JSON.stringify({ n, last: Date.now() - daysAgo * DAY }));
      const fresh = () => { localStorage.removeItem('dp.reviewAsk'); localStorage.removeItem('dp.rateAsk'); calls = 0; seen = null; mode = 'ok'; };
      const overlays = ['milestone', 'rate-ask'].map(id => document.getElementById(id)).filter(Boolean);
      const ovSnap = overlays.map(el => el.classList.contains('on'));
      try {
        window.Capacitor = { Plugins: { LocalNotifications: LN, InAppReview: IAR } };
        localStorage.setItem('dp.onboarded', '1'); tourIdx = -1;
        overlays.forEach(el => el.classList.remove('on'));

        fresh(); seed(7, 8); save();
        ok('review ask: nothing during the save itself (the save\'s own "Saved ✓" comes first)', calls === 0 && !!_reviewAskTimer);
        ok('review ask: shows on the 7th hand-logged day with a good mood', flush() && calls === 1, calls);
        ok('review ask: dp.reviewAsk is written BEFORE the plugin is called', !!seen && seen.n === 1 && seen.last > Date.now() - 60000, seen);

        fresh(); seed(6, 8); save();
        ok('review ask: not on day 6', !flush() && calls === 0 && reviewAskDue() === 0 && localStorage.getItem('dp.reviewAsk') === null);
        fresh(); seed(7, 5); save();
        ok('review ask: not with mood 5', !flush() && calls === 0 && reviewAskDue() === 0);
        fresh(); seed(7, 8);
        const se = DB.entriesRO(); Object.keys(se).forEach(d => { if (d !== TD) se[d].sample = true; });
        localStorage.setItem('dp.entries', JSON.stringify(se));
        ok('review ask: sample (demo) days do not count as logged', reviewAskDue() === 0);

        fresh(); seed(7, 8); window.Capacitor = { Plugins: { LocalNotifications: LN } };
        let webErr = false; try { save(); flush(); } catch (e) { webErr = true; }
        ok('review ask: not without the plugin (builds ≤121), and no error', !webErr && calls === 0 && localStorage.getItem('dp.reviewAsk') === null);
        window.Capacitor = undefined;
        ok('review ask: never on the plain web', reviewAskDue() === 0);
        window.Capacitor = { Plugins: { LocalNotifications: LN, InAppReview: IAR } };
        localStorage.removeItem('dp.onboarded');
        ok('review ask: not before onboarding is done', reviewAskDue() === 0);
        localStorage.setItem('dp.onboarded', '1'); tourIdx = 0;
        ok('review ask: not while the tour runs', reviewAskDue() === 0);
        tourIdx = -1;

        fresh(); seed(7, 8); save();
        const ms = document.getElementById('milestone') || (() => { const d = document.createElement('div'); d.id = 'milestone'; document.body.appendChild(d); overlays.push(d); ovSnap.push(false); return d; })();
        ms.classList.add('on'); flush(); ms.classList.remove('on');
        ok('review ask: skipped while a celebration is on screen, without spending the ask', calls === 0 && reviewAskState().n === 0 && reviewAskDue() === 1);

        fresh(); setAsk(1, 59); seed(40, 8); save();
        ok('review ask: not twice within 60 days', !flush() && calls === 0 && reviewAskDue() === 0);
        fresh(); setAsk(1, 61); seed(29, 8); save();
        ok('review ask: second ask needs 30 logged days, not just 60 days', !flush() && calls === 0 && reviewAskDue() === 0);
        fresh(); setAsk(1, 61); seed(30, 8); save();
        ok('review ask: second ask after 60+ days and 30+ logged days', flush() && calls === 1 && seen && seen.n === 2, seen);
        fresh(); setAsk(2, 400); seed(100, 9); save();
        ok('review ask: never a third time', !flush() && calls === 0 && reviewAskDue() === 0);

        fresh(); seed(7, 8); mode = 'throw';
        let threw = false; try { save(); flush(); } catch (e) { threw = true; }
        ok('review ask: a throwing plugin does not break the save', !threw && calls === 1 && (DB.entry(TD) || {}).mood === 8 && reviewAskState().n === 1);
        fresh(); seed(7, 8); mode = 'reject';
        threw = false; try { save(); flush(); } catch (e) { threw = true; }
        ok('review ask: a plugin that rejects does not throw either', !threw && calls === 1 && reviewAskState().n === 1);
        // one budget with the older rate card (dp.rateAsk)
        fresh(); seed(40, 8); localStorage.setItem('dp.rateAsk', JSON.stringify({ asks: 1, last: Date.now() - 10 * DAY, done: false }));
        ok('review ask: an earlier rate-card ask counts: the sheet waits 60 days from it', reviewAskDue() === 0);
        localStorage.setItem('dp.rateAsk', JSON.stringify({ asks: 1, last: Date.now() - 61 * DAY, done: false }));
        save();
        ok('review ask: …then it is the second and last ask', flush() && calls === 1 && reviewAskDue() === 0 && reviewAskState().n === 1, reviewAskState());
        fresh(); seed(40, 8); localStorage.setItem('dp.rateAsk', JSON.stringify({ asks: 1, last: Date.now() - 400 * DAY, done: true }));
        ok('review ask: never after a tap on the rate card\'s Rate button', reviewAskDue() === 0);
        fresh(); seed(40, 8); localStorage.setItem('dp.rateAsk', JSON.stringify({ asks: 2, last: Date.now() - 400 * DAY, done: false }));
        ok('review ask: never after the rate card was shown twice', reviewAskDue() === 0);
        fresh(); seed(40, 8); maybeAskForReview();
        const rcard = document.getElementById('rate-ask');
        ok('rate card: stands aside when Play\'s in-app sheet is available', !(rcard && rcard.classList.contains('on')) && rateState().asks === 0, rateState());
        ok('review ask: the counter is install-local, not backed up', BACKUP_EXCLUDED.includes('reviewAsk') && !BACKUP_KEYS.includes('reviewAsk'));
      } finally {
        if (_reviewAskTimer) { clearTimeout(_reviewAskTimer); _reviewAskTimer = null; }
        window.Capacitor = capSnap2; tourIdx = tourSnap;
        overlays.forEach((el, i) => el.classList.toggle('on', !!ovSnap[i]));
        rsn.forEach(([k, v]) => { if (v != null) localStorage.setItem(k, v); else localStorage.removeItem(k); });
      }
    }
  })();

  /* ---- Recordings (2026-11-22): the pure parts. The IndexedDB, recorder and native-plugin
     flows are in tests/unit-async.js. ---- */
  (function () {
    // durations and sizes
    ok('rec length: 0 → 0:00', fmtRecLen(0) === '0:00', fmtRecLen(0));
    ok('rec length: 5.4 s → 0:05 (floored: a live timer never jumps back)', fmtRecLen(5400) === '0:05' && fmtRecLen(59999) === '0:59', [fmtRecLen(5400), fmtRecLen(59999)]);
    ok('rec length: 12:34', fmtRecLen(754000) === '12:34', fmtRecLen(754000));
    ok('rec length: over an hour shows hours, 1:02:03', fmtRecLen(3723000) === '1:02:03' && fmtRecLen(3 * 3600000) === '3:00:00', [fmtRecLen(3723000), fmtRecLen(3 * 3600000)]);
    ok('rec length: junk and negatives are 0:00', fmtRecLen(-5) === '0:00' && fmtRecLen(NaN) === '0:00' && fmtRecLen(undefined) === '0:00');
    ok('rec size: uses the app\'s byte format', fmtBytes(2202010) === '2.1 MB' && fmtBytes(5000) === '5 KB', fmtBytes(2202010));

    // names
    const at = (h, m) => new Date(2026, 10, 22, h, m).getTime();
    ok('rec default name: "Recording · 9:40 pm"', recTitle({ ts: at(21, 40) }) === 'Recording · 9:40 pm', recTitle({ ts: at(21, 40) }));
    ok('rec clock: midnight and noon read 12', recClock(at(0, 5)) === '12:05 am' && recClock(at(12, 0)) === '12:00 pm', [recClock(at(0, 5)), recClock(at(12, 0))]);
    const r0 = { id: 'r1', ts: at(9, 7), day: '2026-11-22', state: 'done' };
    const rn = recRenamed(r0, '  Walk   with   Asha ');
    ok('rename: spaces are tidied and the original is not changed', rn.title === 'Walk with Asha' && r0.title === undefined && rn.id === 'r1', rn);
    ok('rename: an empty name goes back to the default', recRenamed(rn, '   ').title === undefined && recTitle(recRenamed(rn, '')) === 'Recording · 9:07 am');
    ok('rename: typing the default name back stores no name', recRenamed(r0, 'Recording · 9:07 am').title === undefined);
    ok('rename: at most 80 characters', recRenamed(r0, 'x'.repeat(200)).title.length === 80);

    // which day
    const T = todayStr();
    ok('move: to an earlier day gives a copy on that day', (recMoved(r0, '2026-01-05', T) || {}).day === '2026-01-05' && r0.day === '2026-11-22');
    ok('move: not to a future day, nor to junk', recMoved(r0, addDays(T, 1), T) === null && recMoved(r0, '2026-13-45', T) === null && recMoved(r0, 'soon', T) === null && recMoved(r0, '', T) === null);
    ok('move: today is fine', (recMoved(r0, T, T) || {}).day === T);

    // the list
    const L = [
      { id: 'a', day: '2026-11-20', ts: 100, state: 'done' }, { id: 'b', day: '2026-11-22', ts: 300, state: 'done' },
      { id: 'c', day: '2026-11-22', ts: 500, state: 'done' }, { id: 'd', day: '2026-11-22', ts: 900, state: 'live' },
      { id: 'e', day: '2026-11-21', ts: 200, state: 'done', del: Date.now() }, null];
    const G = recGroups(L);
    ok('list: grouped by day, newest day first', G.map(g => g.day).join() === '2026-11-22,2026-11-20', G.map(g => g.day));
    ok('list: newest recording first within a day', G[0].items.map(r => r.id).join() === 'c,b', G[0].items.map(r => r.id));
    ok('list: a recording still going, or waiting out its Undo, is not listed', !G.some(g => g.items.some(r => r.id === 'd' || r.id === 'e')));
    ok('list: empty in, empty out', recGroups([]).length === 0 && recGroups(undefined).length === 0);

    // the live timer and the cap
    ok('elapsed: paused counts only what was recorded', recElapsed({ state: 'paused', acc: 61000, from: 0 }, 999999) === 61000);
    ok('elapsed: recording adds the current run', recElapsed({ state: 'recording', acc: 1000, from: 5000 }, 9000) === 5000);
    ok('elapsed: nothing live is 0', recElapsed(null) === 0);
    ok('cap: three hours with a warning ten minutes before', recCapState(0) === 'ok' && recCapState(REC_WARN_MS - 1) === 'ok' && recCapState(REC_WARN_MS) === 'warn'
      && recCapState(REC_MAX_MS - 1) === 'warn' && recCapState(REC_MAX_MS) === 'stop' && REC_MAX_MS === 3 * 3600000);

    // the widget / shortcut queue
    const n = Date.now();
    let q = widgetRecordRoute([{ action: 'record', at: n - 5000 }], n);
    ok('record tap: a fresh one opens Recordings and starts recording', q.open && q.start, q);
    q = widgetRecordRoute([{ action: 'record', at: n - 3 * 60000 }], n);
    ok('record tap: one older than two minutes only opens the screen', q.open && !q.start, q);
    q = widgetRecordRoute([{ action: 'record' }], n);
    ok('record tap: one with no time only opens the screen', q.open && !q.start, q);
    q = widgetRecordRoute([{ action: 'record', at: n + 86400000 }], n);
    ok('record tap: one stamped in the future (a clock change) counts as now', q.open && q.start, q);
    q = widgetRecordRoute([{ action: 'record', at: n - 9 * 60000 }, { action: 'record', at: n - 1000 }, { action: 'record', at: n - 2000 }], n);
    ok('record taps: several queued start ONE recording', q.open && q.start === true && Object.keys(q).length === 2, q);
    q = widgetRecordRoute([{ action: 'mood', mood: 7, at: n }, { action: 'open', at: n }, null, 7, 'record'], n);
    ok('record route: mood taps, other actions and junk are not record taps', !q.open && !q.start, q);
    ok('record route: an empty or missing queue is nothing', !widgetRecordRoute([]).open && !widgetRecordRoute(undefined).open);
    // mood taps go through widgetTapsApply exactly as before; the drain filters record taps out first
    const eSnap = localStorage.getItem('dp.entries');
    try {
      let n2 = Date.now(); if (todayStr(new Date(n2 - 10000)) !== todayStr(new Date(n2))) n2 -= 11000;
      const D2 = todayStr(new Date(n2)), mixed = [{ action: 'record', at: n2 - 1000 }, { action: 'mood', mood: 7, at: n2 - 2000 }];
      const ents = DB.entries(); delete ents[D2]; DB.saveEntries(ents);
      const wr = widgetTapsApply(mixed.filter(x => !(x && x.action === 'record')), n2);
      ok('record + mood in one queue: the mood is saved as before', (DB.entry(D2) || {}).mood === 7 && wr.saved.length === 1 && wr.any, wr);
      ok('…and a queue of only record taps saves no mood and does not open the Log', !widgetTapsApply([{ action: 'record', at: n2 }].filter(x => !(x && x.action === 'record')), n2).any);
    } finally { if (eSnap != null) localStorage.setItem('dp.entries', eSnap); else localStorage.removeItem('dp.entries'); }

    // crash recovery
    const B = s => new Blob([s]);
    const ch = (rid, seq, s, ms) => ({ k: rid + ':' + seq, rid, seq, blob: B(s), ms });
    let pl = recRecoverPlan({ id: 'rA' }, [ch('rA', 2, 'cc', 12000), ch('rA', 0, 'aaaa', 4000), ch('rB', 0, 'zz', 4000), ch('rA', 1, 'bbb', 8000), ch('rA', 1, 'bbb', 8000)]);
    ok('recovery: slices in order, each once, only this recording\'s', pl.parts.length === 3 && pl.bytes === 9 && pl.keep, pl.bytes);
    ok('recovery: the length is the time stamped on the last slice', pl.dur === 12000, pl.dur);
    pl = recRecoverPlan({ id: 'rA' }, [ch('rA', 0, 'aaaa', 0), ch('rA', 1, 'bb', 0)]);
    ok('recovery: no stamps → slices × slice length', pl.dur === 2 * REC_SLICE_MS, pl.dur);
    ok('recovery: nothing on disk is not kept', !recRecoverPlan({ id: 'rA' }, []).keep && !recRecoverPlan({ id: 'rA' }, [ch('rA', 0, '', 4000)]).keep && !recRecoverPlan({ id: 'rA' }, null).keep);
    ok('recovery: a mis-tap (under 0.7 s) is not kept', !recRecoverPlan({ id: 'rA' }, [ch('rA', 0, 'a', 300)]).keep);

    // the transcript into the journal
    const blk = recTrBlock({ ts: at(21, 40) }, '  I walked to the lake.  ');
    ok('transcript paragraph: the recording\'s name, then the words', blk === '🎙️ Recording · 9:40 pm\nI walked to the lake.', blk);
    ok('transcript paragraph: no words, no paragraph', recTrBlock({ ts: 1 }, '   ') === '');
    ok('journal merge: into an empty journal it is the journal', recJournalMerge('', '', 'X') === 'X');
    ok('journal merge: after what is there, with one blank line', recJournalMerge('Morning.\n\n  ', '', 'X') === 'Morning.\n\nX');
    ok('journal merge: an edited transcript replaces its old paragraph, not a second copy', recJournalMerge('A\n\nOLD\n\nB', 'OLD', 'NEW') === 'A\n\nNEW\n\nB');
    ok('journal merge: if the old paragraph was changed by hand, the new one is added', recJournalMerge('A\n\nOLD edited', 'OLD!', 'NEW') === 'A\n\nOLD edited\n\nNEW');
    ok('journal merge: emptied, it takes its paragraph out cleanly', recJournalMerge('A\n\nOLD', 'OLD', '') === 'A' && recJournalMerge('OLD\n\nB', 'OLD', '') === 'B' && recJournalMerge('OLD', 'OLD', '') === '');
    ok('journal merge: a $ in the words is kept as typed', recJournalMerge('A\n\nOLD', 'OLD', 'cost $& and $1') === 'A\n\ncost $& and $1');

    const eSnap2 = localStorage.getItem('dp.entries'), logSnap = logDate;
    try {
      const D = addDays(todayStr(), -2);
      const ents = DB.entries(); ents[D] = { mood: 6, journal: 'Morning walk.', habits: {}, updatedAt: new Date(Date.now() - 60000).toISOString() }; DB.saveEntries(ents);
      logDate = D; loadDraft();
      const r = { id: 'rT', ts: at(21, 40), day: D, title: 'Evening' };
      let res = recTranscriptToDay(r, 'Talked about the week.');
      ok('add transcript: appended to that day\'s journal through the Log save path', (DB.entry(D) || {}).journal === 'Morning walk.\n\n🎙️ Evening\nTalked about the week.' && res.ok && res.changed, DB.entry(D));
      ok('…keeping the rest of the day and stamping the edit', DB.entry(D).mood === 6 && Date.parse(DB.entry(D).updatedAt) > Date.now() - 5000);
      ok('…and the Log open on that day shows it', draft.journal === DB.entry(D).journal);
      Object.assign(r, { trBlock: res.block, trDay: D });
      res = recTranscriptToDay(r, 'Talked about the week. And Sunday.');
      ok('edit transcript: replaced in the journal, not added twice', DB.entry(D).journal === 'Morning walk.\n\n🎙️ Evening\nTalked about the week. And Sunday.', DB.entry(D).journal);
      Object.assign(r, { trBlock: res.block });
      res = recTranscriptToDay(r, '');
      ok('empty transcript: its paragraph comes out of the journal', DB.entry(D).journal === 'Morning walk.' && res.block === '', DB.entry(D).journal);
      const D3 = addDays(todayStr(), -3); const e3 = DB.entries(); delete e3[D3]; DB.saveEntries(e3);
      recTranscriptToDay({ id: 'rU', ts: at(8, 0), day: D3 }, 'First words.');
      ok('add transcript: a day with nothing logged gets a journal', (DB.entry(D3) || {}).journal === '🎙️ Recording · 8:00 am\nFirst words.', DB.entry(D3));
      ok('recordings write no dp.* key (they are in IndexedDB, out of backups and sync)', !Object.keys(localStorage).some(k => /^dp\.rec/i.test(k)));
    } finally {
      if (eSnap2 != null) localStorage.setItem('dp.entries', eSnap2); else localStorage.removeItem('dp.entries');
      logDate = logSnap; loadDraft();
    }

    // files, storage, backups
    ok('file name: day, name and the container', recFileName({ day: '2026-11-22', ts: at(21, 40), mime: 'audio/webm;codecs=opus' }) === 'daylog-2026-11-22-recording-9-40-pm.webm'
      && recFileName({ day: '2026-11-22', ts: 1, title: 'Lake / Asha!', mime: 'audio/mp4' }) === 'daylog-2026-11-22-lake-asha.m4a', recFileName({ day: '2026-11-22', ts: at(21, 40), mime: 'audio/webm' }));
    ok('recordings have their own database, apart from photos', REC_DB !== MEDIA_DB && !BACKUP_KEYS.some(k => /^rec/i.test(k)) && !BACKUP_EXTRA.some(k => /rec/i.test(k)));
    _recs.set('rS', { id: 'rS', src: 'native', state: 'done', ts: 1, day: '2026-11-22', size: 3 * 1048576, dur: 600000 });
    try {
      const row = storageRows().rows.find(x => x.k === 'recordings');
      ok('Storage: a Recordings row, said to be not in backups', !!row && row.bytes === 3 * 1048576 && /not in backups/.test(row.sub) && /10:00/.test(row.sub), row);
      ok('Storage: recordings are not counted as backed-up media', mediaTotals().bytes < 3 * 1048576);
      ok('backup file: no recording in it', !JSON.stringify(backupBlob().data).includes('rS'));
      const ws = _wipeStage; _wipeStage = 1;
      try { ok('Delete everything warns that recordings are in no backup', /1 recording<\/b>|1 recording is in no backup/.test(wipeStageHTML()) && /in no backup/.test(wipeStageHTML()), wipeStageHTML().slice(0, 0)); }
      finally { _wipeStage = ws; }
    } finally { _recs.delete('rS'); }

    // the screen, the menu and the Log
    show('recordings');
    ok('Recordings screen renders with a Record button', !!document.querySelector('#s-recordings [data-rec-start]') && document.getElementById('screen-title').textContent === 'Recordings');
    const idbS = window.indexedDB; window.indexedDB = {};   // jsdom has none; the list only needs to think it can store
    try { ok('…and its list says recordings stay on this phone, out of backups', /stay on this phone/.test(recListHTML()) && /not in backup files/.test(recListHTML()) && /No recordings yet/.test(recListHTML())); }
    finally { if (idbS === undefined) delete window.indexedDB; else window.indexedDB = idbS; }
    renderDrawer();
    ok('☰ menu lists Recordings', !!document.querySelector('#drawer-list [data-screen="recordings"]'));
    navigateTo('today');
    /* v331: one Talk button in place of Speak + Recordings; what it does is picked once and kept on this device */
    const tk0 = localStorage.getItem('dp.talk'), lr1 = _lr;
    try {
      localStorage.removeItem('dp.talk'); renderToday();
      ok('the Log has one Talk button, and the way to all recordings beside it', document.querySelectorAll('#s-today [data-talk-go]').length === 1 && !!document.querySelector('#s-today .talk [data-rec-open]') && !document.querySelector('#s-today [data-mic="[data-txt=journal]"]'));
      ok('talk: nothing picked yet, so no "change" line', talkMode() === '' && !/data-talk-how/.test(talkHTML()));
      localStorage.setItem('dp.talk', 'sound'); ok('talk: just the sound is remembered', talkMode() === 'sound' && /Kept as a recording/.test(talkHTML()) && /data-talk-how/.test(talkHTML()));
      localStorage.setItem('dp.talk', 'live'); ok('talk: typing along needs voice typing on this device', talkMode() === (talkLiveOk() ? 'live' : ''));
      localStorage.setItem('dp.talk', 'nonsense'); ok('talk: an unknown value counts as not picked', talkMode() === '');
      _lr = { id: 'rTalk', src: 'web', state: 'recording', acc: 65000, from: 0 }; const h = talkHTML();
      ok('talk: while it records, the same place has the time, Pause and Done', /1:05/.test(h) && /data-rec-pause/.test(h) && /data-rec-stop/.test(h) && !/data-talk-go/.test(h));
      _lr.state = 'paused'; ok('talk: paused offers Resume', /data-rec-resume/.test(talkHTML()) && /Paused/.test(talkHTML()));
      ok('talk: the choice stays on this device', BACKUP_EXCLUDED.includes('talk') && !BACKUP_KEYS.includes('talk'));
      _lr = null; const j0 = localStorage.getItem('dp.entries'), T = todayStr(); logDate = T; loadDraft(); renderToday();
      recJournalSet(T, '', 'Written down just now.'); ok('words written down while the Log is open stand in its box at once', /Written down just now\./.test(document.querySelector('#s-today [data-txt=journal]').value));
      if (j0 === null) localStorage.removeItem('dp.entries'); else localStorage.setItem('dp.entries', j0); DB.entry && loadDraft(); renderToday();
    } finally { _lr = lr1; if (tk0 === null) localStorage.removeItem('dp.talk'); else localStorage.setItem('dp.talk', tk0); renderToday(); }
  })();

  /* ---- Focus space: the store, and that the space only drives the real Pomodoro and Tasks ---- */
  (function () {
    const KEYS = ['dp.focusspace', 'dp.pomo', 'dp.tasks', 'dp.pomohist', 'dp.pomomin', 'dp.timelog', 'dp.cfgAt'];
    const snap = {}; KEYS.forEach(k => { snap[k] = localStorage.getItem(k); });
    const fmSnap = focusMode, T = todayStr();
    const tap = el => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    const q = s => _fs && _fs.el.querySelector(s);
    try {
      // -- the store --
      localStorage.removeItem('dp.focusspace');
      const c0 = fsCfg();
      ok('focus space: the defaults with nothing stored', c0.scene === 'library' && c0.master === 0.8 && c0.muted === false && canonJSON(c0.mixes) === '{}' && c0.photo === '' && c0.photoLayer === 'rain', c0);
      ok('focus space: 8 photo scenes and Your photo, each with a moving layer and sounds that exist',
        FS_SCENES.length === 9 && FS_SCENES[8].id === 'photo' && FS_SCENES.every(s => FS_FX[s.layer] && Object.keys(s.mix).length > 0 && Object.keys(s.mix).every(id => FS_SOUNDS.some(x => x.id === id))), FS_SCENES.map(s => s.id));
      ok('…8 sounds, of which only fireplace, café and birdsong are files', FS_SOUNDS.length === 8 && FS_SOUNDS.filter(s => s.file).map(s => s.id).join() === 'fire,cafe,birds');
      const m0 = fsMix(c0, 'cafe');
      ok('a scene starts with its own mix: Rainy café = café murmur and rain, the rest off',
        m0.cafe.on && m0.cafe.v === 0.6 && m0.rain.on && m0.rain.v === 0.5 && ['wind', 'waves', 'fire', 'birds', 'brown', 'pink'].every(id => !m0[id].on) && Object.keys(m0).length === 8, m0);
      const c1 = fsCfg(); c1.scene = 'ocean'; c1.master = 0.4; c1.muted = true;
      c1.mixes.ocean = fsMix(c1, 'ocean'); c1.mixes.ocean.waves.v = 0.9; c1.mixes.ocean.birds = { on: true, v: 0.3 };
      ok('focus space: saving goes through cfgSave', fsSaveCfg(c1) !== false && !!localStorage.getItem('dp.focusspace'));
      const c2 = fsCfg(), m2 = fsMix(c2, 'ocean');
      ok('…and comes back: scene, volume, mute and the edited mix', c2.scene === 'ocean' && c2.master === 0.4 && c2.muted === true && m2.waves.on && m2.waves.v === 0.9 && m2.birds.on && m2.birds.v === 0.3 && m2.wind.on, c2);
      ok('…while the other scenes keep their own mix', fsMix(c2, 'library').fire.on && !fsMix(c2, 'library').waves.on);
      localStorage.setItem('dp.focusspace', JSON.stringify({ scene: 'cafe', mixes: { cafe: { rain: { on: true, v: 0.2 } } } }));
      const m3 = fsMix(fsCfg(), 'cafe');
      ok('a saved mix wins over the scene\'s own, and a sound missing from it is off', m3.rain.on && m3.rain.v === 0.2 && !m3.cafe.on && m3.cafe.v === 0.6, m3);
      localStorage.setItem('dp.focusspace', JSON.stringify({ scene: 'hogwarts', master: 7, muted: 'yes', photo: '../x', photoLayer: 'lightsabers',
        mixes: { nowhere: { rain: { on: true, v: 1 } }, city: { rain: { on: 1, v: -3 }, laser: { on: true, v: 1 } } } }));
      const cj = fsCfg();
      ok('junk is cleaned: unknown scene, volume out of range, a bad photo id, an unknown layer or sound',
        cj.scene === 'library' && cj.master === 1 && cj.muted === false && cj.photo === '' && cj.photoLayer === 'rain' && !('nowhere' in cj.mixes) && canonJSON(cj.mixes.city) === canonJSON({ rain: { on: false, v: 0 } }), cj);
      localStorage.setItem('dp.focusspace', '{not json');
      ok('…and a broken store reads as the defaults', fsCfg().scene === 'library' && fsCfg().master === 0.8);
      // backup round trip
      fsSaveCfg(c1);
      const bk = JSON.parse(JSON.stringify(backupBlob().data));
      ok('focus space: in BACKUP_KEYS and in the backup file', BACKUP_KEYS.includes('focusspace') && !BACKUP_EXCLUDED.includes('focusspace') && !!bk.focusspace && bk.focusspace.scene === 'ocean', bk.focusspace);
      const vb = validateBackup(bk);
      ok('…accepted on restore', vb.ok && vb.keys.includes('focusspace'));
      localStorage.removeItem('dp.focusspace');
      vb.keys.filter(k => k === 'focusspace').forEach(k => safeSet('dp.' + k, JSON.stringify(bk[k])));   // what importData does per section
      ok('…and the restored file gives back the same choices', canonJSON(fsCfg()) === canonJSON(c2), fsCfg());
      ok('focus space is not synced: no CFG_SYNC entry, never in a push', !CFG_SYNC.some(x => x[1] === 'dp.focusspace') && !pushState.toString().includes('focusspace'));
      ok('Your photo is a photo record a backup accepts (ctx "focus")',
        mediaItemValid({ id: 'fsP1', kind: 'photo', day: T, ctx: 'focus', data: 'x', mime: 'image/webp' }) && !mediaItemValid({ id: 'fsP1', kind: 'photo', day: T, ctx: 'focus2', data: 'x' }));

      // -- the Focus tab: Focus space by default, docked under the nav; a session is untouched --
      const cfgP = Object.assign({}, POMO_DEFAULTS, { act: '' });
      localStorage.setItem('dp.pomo', JSON.stringify({ cfg: cfgP, run: { phase: 'focus', endsAt: Date.now() + 10 * 60000 - 400, round: 2, mins: 25 }, done: { d: T, n: 1 } }));
      localStorage.setItem('dp.pomohist', JSON.stringify({ [T]: 1 }));
      const held = () => ['dp.pomo', 'dp.pomohist', 'dp.pomomin', 'dp.timelog'].map(k => localStorage.getItem(k));
      const before = held();
      const v283 = JSON.parse(localStorage.getItem('dp.focusspace')); delete v283.view;
      localStorage.setItem('dp.focusspace', JSON.stringify(v283));   // a store from before the views: nothing says which
      focusMode = null; show('today'); show('focus');
      const sfx = () => document.getElementById('s-focus'), hcl = c => document.documentElement.classList.contains(c);
      ok('the Focus tab opens on Focus space for everyone, an existing store included', focusMode === 'space' && fsCfg().view === 'space' && fsIsOpen() && _fs.el.classList.contains('docked') && !_fs.full, focusMode);
      ok('…docked: a region placed before the bottom nav, which stays usable (no dialog, no full screen)',
        _fs.el.getAttribute('role') === 'region' && !_fs.el.hasAttribute('aria-modal') && hcl('fs-dock') && !hcl('fs-on') && _fs.el.nextElementSibling === document.getElementById('nav'));
      ok('…its top bar holds the Focus space / Timebox switch, the speaker and full screen', q('.fs-top [data-focusmode="space"]').getAttribute('aria-pressed') === 'true' && !!q('.fs-top [data-focusmode="timebox"]') && !!q('.fs-top [data-fs-mute]') && q('.fs-top [data-fs-full]').getAttribute('aria-pressed') === 'false');
      ok('…with a small Simple timer button, and no Pomodoro card on the screen under it', !!q('.fs-mid [data-focusmode="pomo"]') && /Simple timer/.test(q('.fs-mid [data-focusmode="pomo"]').textContent) && !sfx().querySelector('.pomo-card'));
      ok('…on the scene last used', q('.fs-scene-n').textContent === 'Ocean pier' && _fs.scene === 'ocean');
      ok('…showing the running Pomodoro: phase, round and the time left', q('.fs-phase').textContent === 'Focus · round 2 of 4' && /^(09:5\d|10:00)$/.test(q('.fs-time').textContent), [q('.fs-phase').textContent, q('.fs-time').textContent]);
      ok('…with its controls (pause, skip, end)', !!q('[data-fsp="pause"]') && !!q('[data-fsp="skip"]') && !!q('[data-fsp="reset"]') && !q('[data-fsp="start"]'));
      show('focus');   // a re-render (a Pomodoro tap, a sync) keeps the same space
      const F0 = _fs;
      ok('a re-render of the Focus tab keeps the space as it is', fsIsOpen() && _fs === F0 && F0.el.isConnected);

      // -- full screen and Android Back --
      tap(q('[data-fs-full]'));
      ok('⛶ makes it full screen over the nav, as a dialog', _fs.full && !_fs.el.classList.contains('docked') && _fs.el.getAttribute('role') === 'dialog' && _fs.el.getAttribute('aria-modal') === 'true' && hcl('fs-on') && q('[data-fs-full]').getAttribute('aria-pressed') === 'true');
      tap(q('.fs-bar [data-fs-panel="sounds"]'));
      ok('the Sounds panel opens with a row per sound and a master volume', _fs.panel === 'sounds' && _fs.el.classList.contains('panel') && _fs.el.querySelectorAll('[data-fs-snd]').length === 8 && !!q('[data-fs-master]'));
      handleBack();
      ok('full screen: Back closes the open panel first, and stays full screen', fsIsOpen() && _fs.panel === '' && !_fs.el.classList.contains('panel') && _fs.full);
      handleBack();
      ok('…the next Back returns to docked (the space stays, on the Focus tab)', fsIsOpen() && !_fs.full && _fs.el.classList.contains('docked') && !hcl('fs-on') && hcl('fs-dock') && sfx().classList.contains('on'));
      tap(q('[data-fs-full]')); tap(q('[data-fs-full]'));
      ok('⛶ again leaves full screen too', fsIsOpen() && !_fs.full && _fs.el.getAttribute('role') === 'region');
      tap(q('.fs-bar [data-fs-panel="tasks"]'));
      handleBack();
      ok('docked: Back closes an open panel first, and the space stays', fsIsOpen() && _fs.panel === '' && !_fs.full && sfx().classList.contains('on'));
      const Fb = _fs;
      handleBack();
      ok('…then Back is the tab\'s, like any other tab: home, and the space is put away', !fsIsOpen() && !Fb.el.isConnected && !sfx().classList.contains('on') && document.getElementById('s-' + defaultTab()).classList.contains('on') && !hcl('fs-dock'));
      ok('…and still the Pomodoro is untouched', canonJSON(held()) === canonJSON(before));

      // -- Simple timer, Timebox, and the view remembered --
      show('focus');
      tap(q('.fs-mid [data-focusmode="pomo"]'));
      ok('Simple timer: the classic Pomodoro card in place of the space', focusMode === 'pomo' && !fsIsOpen() && !!sfx().querySelector('.pomo-card') && !hcl('fs-dock') && /Simple timer/.test(document.getElementById('screen-sub').textContent));
      ok('…with the running session on it, untouched', /^(09:5\d|10:00)$/.test(sfx().querySelector('.pomo-time').textContent) && canonJSON(held()) === canonJSON(before));
      ok('…and remembered', fsCfg().view === 'pomo');
      focusMode = null; show('today'); show('focus');
      ok('…so the Focus tab opens on it next time', focusMode === 'pomo' && !fsIsOpen() && !!sfx().querySelector('.pomo-card'));
      const back = sfx().querySelector('.pomo-card [data-focusmode="space"]');
      ok('…which has a small way back to Focus space', !!back && /Focus space/.test(back.textContent));
      tap(back);
      ok('…that brings the space back, remembered', focusMode === 'space' && fsIsOpen() && _fs.el.classList.contains('docked') && fsCfg().view === 'space');
      tap(q('.fs-top [data-focusmode="timebox"]'));
      ok('the switch in the space\'s top bar opens Timebox, which puts the space away', focusMode === 'timebox' && !fsIsOpen() && !!document.getElementById('tb-add') && fsCfg().view === 'timebox');
      ok('Timebox as before: the Focus space / Timebox toggle, Timebox on, its form, and no Pomodoro',
        !!sfx().querySelector('.focus-toggle [data-focusmode="space"]') && sfx().querySelector('.focus-toggle [data-focusmode="timebox"]').classList.contains('on') && !sfx().querySelector('.focus-toggle [data-focusmode="space"]').classList.contains('on')
        && /Timebox — plan your day/.test(document.getElementById('screen-sub').textContent) && !sfx().querySelector('.pomo-card') && !!document.getElementById('tb-label'));
      focusMode = null; show('today'); show('focus');
      ok('…and remembered too', focusMode === 'timebox' && !fsIsOpen() && !!document.getElementById('tb-add'));
      tap(sfx().querySelector('.focus-toggle [data-focusmode="space"]'));
      ok('the toggle\'s Focus space goes back to the docked space', focusMode === 'space' && fsIsOpen() && _fs.el.classList.contains('docked'));
      ok('none of it touched the Pomodoro', canonJSON(held()) === canonJSON(before));
      show('today');

      // -- the controls are the real Pomodoro --
      localStorage.setItem('dp.pomo', JSON.stringify({ cfg: cfgP, run: null, done: { d: T, n: 0 } }));
      show('focus');
      ok('with no session running: "Ready when you are" and a Start button', q('.fs-phase').textContent === 'Ready when you are' && q('.fs-time').textContent === '25:00' && !!q('[data-fsp="start"]'));
      tap(q('[data-fsp="start"]'));
      ok('Start focus starts the real Pomodoro', !!pomoState().run && pomoState().run.phase === 'focus' && !pomoState().run.paused && pomoState().run.mins === 25 && !!q('[data-fsp="pause"]'), pomoState().run);
      tap(q('[data-fsp="pause"]'));
      ok('Pause pauses it', pomoState().run.paused === true && / · paused$/.test(q('.fs-phase').textContent) && !!q('[data-fsp="resume"]'));
      tap(q('[data-fsp="resume"]'));
      ok('Resume resumes it', pomoState().run.paused === false && !!q('[data-fsp="pause"]'));
      tap(q('[data-fsp="reset"]'));
      ok('End asks for a second tap while running', !!pomoState().run && q('[data-fsp="reset"]').textContent === 'Tap again to end');
      tap(q('[data-fsp="reset"]'));
      ok('…and the second tap ends it', pomoState().run === null && !!q('[data-fsp="start"]'));
      fsClose();

      // -- today's tasks, ticked the way the Tasks screen ticks them --
      localStorage.setItem('dp.tasks', JSON.stringify([
        { id: 'tFS1', text: 'Write the intro', done: false, created: T, color: '' },
        { id: 'tFS2', text: 'Finished yesterday', done: true, doneDate: addDays(T, -1), created: addDays(T, -3), color: '' },
        { id: 'tFS3', text: 'Made for tomorrow', done: false, created: addDays(T, 1), color: '' },
        { id: 'tFS4', text: 'Done today', done: true, doneDate: T, created: addDays(T, -2), color: '' }]));
      renderFocus();   // the Focus tab is still showing: it opens the space again
      ok('the Tasks tab counts what is still open today', q('.fs-tn').textContent === '1', q('.fs-tn').textContent);
      tap(q('.fs-bar [data-fs-panel="tasks"]'));
      const rows = () => [..._fs.el.querySelectorAll('[data-fs-task]')].map(b => b.dataset.fsTask + (b.classList.contains('done') ? '✓' : ''));
      ok('Tasks: today\'s list, open ones first (not yesterday\'s done, not tomorrow\'s)', rows().join() === 'tFS1,tFS4✓', rows());
      tap(_fs.el.querySelector('[data-fs-task="tFS1"]'));
      const t1 = () => DB.tasks().find(t => t.id === 'tFS1');
      ok('ticking one marks it done today, in place', t1().done === true && t1().doneDate === T && rows().join() === 'tFS1✓,tFS4✓' && q('.fs-tn').textContent === '', [t1(), rows()]);
      tap(_fs.el.querySelector('[data-fs-task="tFS1"]'));
      ok('…and unticking clears it', t1().done === false && t1().doneDate === null && q('.fs-tn').textContent === '1');
      q('.fs-tin').value = 'Call the bank';
      q('[data-fs-tadd]').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      ok('a task added in the space lands in Tasks, made today', DB.tasks()[0].text === 'Call the bank' && DB.tasks()[0].created === T && !DB.tasks()[0].done && rows()[0] === DB.tasks()[0].id, DB.tasks()[0]);

      // -- scenes and sounds are remembered --
      tap(q('.fs-bar [data-fs-panel="scenes"]'));
      ok('Scenes: 9 tiles, the current one marked, Your photo offering to add one', _fs.el.querySelectorAll('[data-fs-scene]').length === 9 && q('[data-fs-scene="ocean"]').classList.contains('on') && q('[data-fs-scene="photo"]').classList.contains('add'));
      tap(q('[data-fs-scene="snow"]'));
      ok('picking a scene switches to it and its own mix', _fs.scene === 'snow' && q('.fs-scene-n').textContent === 'Snow cabin' && _fs.mix.wind.on && _fs.mix.fire.on && !_fs.mix.waves.on && fsCfg().scene === 'snow');
      tap(q('.fs-bar [data-fs-panel="sounds"]'));
      tap(q('[data-fs-snd="rain"]'));
      ok('switching a sound on saves it as this scene\'s mix, and unmutes (it was saved muted above)', fsCfg().mixes.snow && fsCfg().mixes.snow.rain.on === true && fsMix(fsCfg(), 'snow').wind.on && fsCfg().muted === false, fsCfg());
      ok('…and offers the way back to the scene\'s own mix', !!q('[data-fs-mixreset]'));
      tap(q('[data-fs-mixreset]'));
      ok('which forgets the edit', !fsCfg().mixes.snow && !_fs.mix.rain.on && !q('[data-fs-mixreset]'));
      tap(q('.fs-top [data-fs-mute]'));
      ok('mute is remembered', fsCfg().muted === true && q('.fs-top [data-fs-mute]').getAttribute('aria-pressed') === 'true', fsCfg().muted);
      fsClose();
      ok('the scene picked is the one the space opens on next time', fsCfg().scene === 'snow');
    } finally {
      try { if (fsIsOpen()) fsClose(); } catch (e) {}
      focusMode = fmSnap;
      KEYS.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
    }
  })();


  // ---- Trips (GPS walks, runs and rides; 2026-12-08) ----
  (function () {
    const KEYS = ['dp.trips', 'dp.tripLive', 'dp.navcfg'];
    const snap = {}; KEYS.forEach(k => { snap[k] = localStorage.getItem(k); });
    const capSnap = window.Capacitor, geoDesc = Object.getOwnPropertyDescriptor(navigator, 'geolocation');
    const setGeo = v => { try { Object.defineProperty(navigator, 'geolocation', { value: v, configurable: true }); } catch (e) {} };
    const lat0 = 13.0827, lon0 = 80.2707, M = 6371008.8 * Math.PI / 180;
    // a fix `dx` m east and `dy` m north of the start, `s` seconds in
    const at = (dx, dy, s, o) => Object.assign({ t: 1765180800000 + s * 1000, lat: lat0 + dy / M, lon: lon0 + dx / (M * Math.cos(lat0 * Math.PI / 180)), acc: 5, alt: null, spd: null }, o || {});
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    try {
      // -- distance --
      ok('trips: haversine, 1° of latitude ≈ 111.2 km', Math.abs(tripHav(0, 0, 1, 0) - 111195) < 2, tripHav(0, 0, 1, 0));
      ok('trips: haversine is symmetric and 0 for the same point', tripHav(lat0, lon0, 12.97, 77.59) === tripHav(12.97, 77.59, lat0, lon0) && tripHav(lat0, lon0, lat0, lon0) === 0);
      ok('trips: Chennai → Bengaluru ≈ 290 km as the crow flies', Math.abs(tripHav(lat0, lon0, 12.9716, 77.5946) - 290000) < 5000, tripHav(lat0, lon0, 12.9716, 77.5946));
      ok('trips: 100 m east at 13° N measures 100 m', Math.abs(tripHav(lat0, lon0, at(100, 0, 0).lat, at(100, 0, 0).lon) - 100) < 0.05);
      // -- a journey noticed by itself: cut into walks and rides --
      {
      const way = [], sp = []; let wx = 0, wt = 0; const go = (kind, secs, mps, said) => { const a = wt; for (let u = 0; u < secs; u += 3) { wt += 3; wx += mps * 3; way.push(at(wx, 0, wt)); } if (said) sp.push([said, 1765180800000 + a * 1000 + (kind === 'vehicle' ? 60000 : 0), 1765180800000 + wt * 1000]); };
      go('walk', 300, 1.3, 'walk'); go('vehicle', 1200, 12, 'vehicle'); go('walk', 360, 1.3, 'walk');
      const lg = tripLegs(tripFilter(way, 'auto'), sp), ld = lg.map(l => Math.round(tripStats(l.pts).dist));
      ok('travel: walk, bus, walk are three legs', lg.map(l => l.kind).join() === 'walk,vehicle,walk', lg.map(l => l.kind));
      ok('travel: …each with its own way', Math.abs(ld[0] - 390) < 120 && Math.abs(ld[1] - 14400) < 400 && Math.abs(ld[2] - 468) < 120, ld);
      ok('travel: …and no metre is counted twice or lost', Math.abs(ld.reduce((a, b) => a + b, 0) - tripStats(tripFilter(way, 'auto')).dist) < 3, ld);
      ok('travel: the same without a word from Android, by speed alone', tripLegs(tripFilter(way, 'auto'), []).map(l => l.kind).join() === 'walk,vehicle,walk', tripLegs(tripFilter(way, 'auto'), []).map(l => l.kind));
      ok('travel: one wrong word for a minute changes nothing', tripLegs(tripFilter(way, 'auto'), sp.concat([['cycle', 1765180800000 + 1600000, 1765180800000 + 1660000]])).map(l => l.kind).join() === 'walk,vehicle,walk');
      const au = tripAutoMake({ id: 'a1', start: 1765180800000 - 60000, pts: tripFilter(way, 'auto'), spans: sp });
      ok('travel: three records with their own ids, marked as noticed', au.length === 3 && au.map(r => r.id).join() === 'a1,a1-1,a1-2' && au.every(r => r.auto === 1 && tripOk(r)), au.map(r => r.id));
      ok('travel: it began when Android said so', au[0].start === 1765180800000 - 60000, au[0].start);
      ok('travel: the legs follow each other without an overlap', au[1].start >= au[0].end - 1000 && au[2].start >= au[1].end - 1000, au.map(r => [r.start, r.end]));
      ok('travel: a record is small', au.every(r => r.pts.length < 1400), au.map(r => r.pts.length));
      ok('travel: 200 m around the house are not a journey', tripAutoMake({ id: 'a2', start: 0, pts: [at(0, 0, 0), at(90, 0, 60), at(0, 0, 130)], spans: [] }).length === 0 && tripAutoMake({ id: 'a3', pts: [], spans: [] }).length === 0);
      const sc = []; for (let s = 0; s <= 900; s += 3) sc.push(at(s * 5, 40 * Math.sin(s / 60), s));
      ok('travel: a bicycle at 18 km/h stays a bicycle', tripLegs(tripFilter(sc, 'auto'), [['cycle', 1765180800000, 1765180800000 + 900000]]).map(l => l.kind).join() === 'cycle');
      const oldT = { ...au[1], day: '2025-01-01' }, th = tripThin([oldT, au[1], { ...oldT, auto: 0 }], '2025-12-08');
      ok('travel: an old journey keeps its numbers and a simpler line; a new one and your own stay as they are', th[0].thin === 1 && th[0].dist === oldT.dist && tripDecode(th[0].pts, th[0].start).length <= 30 && th[1] === au[1] && !th[2].thin, th[0].pts.length);
      }
      // -- fixes from either engine --
      const fn = tripFix([1000, 13.1, 80.2, -1, 12.5, -1]);
      ok('trips: a native row reads; -1 accuracy and speed mean unknown', fn.t === 1000 && fn.lat === 13.1 && fn.acc === null && fn.alt === 12.5 && fn.spd === null, fn);
      const fw = tripFix({ timestamp: 2000, coords: { latitude: 1, longitude: 2, accuracy: 7, altitude: null, speed: NaN } });
      ok('trips: a browser position reads; NaN speed is unknown', fw.t === 2000 && fw.lon === 2 && fw.acc === 7 && fw.alt === null && fw.spd === null, fw);
      ok('trips: junk is no fix', tripFix(null) === null && tripFix({}) === null);

      // -- the jitter filter --
      ok('trips: a fix worse than ±30 m is dropped', tripFilter([at(0, 0, 0, { acc: 31 }), at(50, 0, 30, { acc: 45 })]).length === 0);
      ok('trips: ±30 m exactly still counts', tripFilter([at(0, 0, 0, { acc: 30 })]).length === 1);
      ok('trips: (0,0), a fix going back in time and NaN are dropped',
        tripFilter([at(0, 0, 10), { t: 1765180811000, lat: 0, lon: 0, acc: 3 }, at(50, 0, 5), at(NaN, 0, 20)]).length === 1);
      const still = []; for (let i = 0; i < 120; i++) still.push(at((rnd() - 0.5) * 5, (rnd() - 0.5) * 5, i, { acc: 10 }));
      const sk = tripFilter(still, 'walk');
      ok('trips: two minutes standing still (±2.5 m wander, ±10 m fixes) adds no distance', sk.length === 1 && tripStats(sk).dist === 0, sk.length);
      const still2 = []; for (let i = 0; i < 120; i++) still2.push(at((rnd() - 0.5) * 10, (rnd() - 0.5) * 10, i, { acc: 10, spd: 0.1 }));
      ok('trips: …and when the receiver says "standing still", ±5 m wander adds none either', tripFilter(still2, 'walk').length === 1);
      const walk = []; for (let i = 0; i <= 200; i++) walk.push(at(i * 1.2, 0, i, { acc: 10 }));
      const wk = tripFilter(walk, 'walk'), wd = tripStats(wk).dist;
      ok('trips: a slow walk (1.2 m/s, ±10 m fixes) still adds up: 240 m within 4%', Math.abs(wd - 240) < 9.6 && wk.length < walk.length, [wd, wk.length]);
      const walk2 = []; for (let i = 0; i <= 100; i++) walk2.push(at(i * 1.4, 0, i, { acc: 12, spd: 1.4 }));
      const wk2 = tripFilter(walk2, 'walk');
      ok('trips: when the receiver measures you moving, small steps count', wk2.length >= 15 && Math.abs(tripStats(wk2).dist - 140) < 5, [wk2.length, tripStats(wk2).dist]);
      const spike = walk2.slice(); spike.splice(50, 0, at(2000, 0, 49.5, { acc: 8 }));
      const sp1 = tripFilter(spike, 'walk');
      ok('trips: a fix 2 km off for half a second is dropped', !sp1.some(p => p.lon === spike[50].lon) && Math.abs(tripStats(sp1).dist - 140) < 5, tripStats(sp1).dist);
      const jump = [at(0, 0, 0)]; for (let i = 1; i <= 8; i++) jump.push(at(5000 + i * 10, 0, i));
      const jk = tripFilter(jump, 'run');
      ok('trips: six fixes in a row somewhere new are believed (a bad first fix, a cold start)', jk.length >= 2 && jk[1].t >= jump[6].t && jk[1].t <= jump[7].t, jk.map(p => p.t - jump[0].t));
      const car = [0, 1, 2, 3, 4].map(i => at(i * 20, 0, i));
      ok('trips: a car may go 70 km/h where a walker may not', tripFilter(car, 'drive').length >= 3 && tripFilter(car, 'walk').length === 1);
      /* 13 Dec 2026, Kishore: sitting in bed, a trip counted 28 m at 28:15 /km. Indoors: the fixes
         drift slowly up to ±12 m, single strays of 25 m, ±20 m accuracy, and the receiver's speed reads 0–1.2 m/s. */
      const bed = []; let dx = 0, dy = 0;
      for (let i = 0; i < 600; i++) {
        dx = 0.97 * dx + (rnd() - 0.5) * 2.4; dy = 0.97 * dy + (rnd() - 0.5) * 2.4;
        dx = Math.max(-12, Math.min(12, dx)); dy = Math.max(-12, Math.min(12, dy));
        const stray = i % 47 === 23 ? 25 : 0;
        bed.push(at(dx + stray + (rnd() - 0.5) * 3, dy + (rnd() - 0.5) * 3, i, { acc: 14 + rnd() * 12, spd: rnd() * 1.2 }));
      }
      const bedK = tripFilter(bed, 'walk');
      ok('trips: ten minutes sitting indoors (wandering fixes, a stray, noisy speed) adds no distance', tripStats(bedK).dist === 0, [bedK.length, Math.round(tripStats(bedK).dist)]);
      const out = bed.slice(0, 60).concat(Array.from({ length: 120 }, (_, i) => at(i * 1.4, 0, 60 + i, { acc: 6, spd: 1.4 })));
      const ok2 = tripFilter(out, 'walk'), od = tripStats(ok2).dist;
      ok('trips: …and then walking out of the door, the walk counts (168 m, within 25 m)', od > 143 && od < 193, Math.round(od));
      const tr0 = tripLiveNew('web', 'x', 'walk', bed[0].t); bed.slice(0, 120).forEach(p => tripFeed(tr0, p));
      ok('trips: …and the live pace says nothing while you sit', tr0.fst.still === true && tr0.dist === 0);

      // -- stats --
      const st = []; let s = 0;
      for (let i = 0; i <= 10; i++) st.push(at(i * 10, 0, s + i * 7));            // 100 m in 70 s
      s = 70 + 300;                                                                   // five minutes stopped
      for (let i = 1; i <= 10; i++) st.push(at(100 + i * 10, 0, s + i * 7));          // 100 m more in 70 s
      const S = tripStats(st, st[0].t, st[st.length - 1].t + 5000);
      ok('trips: distance 200 m', Math.abs(S.dist - 200) < 0.5, S.dist);
      ok('trips: moving time leaves out the five-minute stop', Math.abs(S.moving - 133000) < 1, S.moving);
      ok('trips: duration runs from Start to Stop', S.dur === 445000, S.dur);
      const drv = []; for (let i = 0; i <= 120; i++) drv.push(at(i * 10, 0, i));
      const drv0 = drv.slice();
      drv[60] = at(615, 0, 60);   // one jumpy fix: 25 m/s for a second, then back
      const D = tripStats(drv);
      ok('trips: top speed is over 10 s or more, so one jumpy fix is not a record', D.maxSpd > 9.9 && D.maxSpd < 11.5, D.maxSpd);
      ok('trips: a trip too short for a 10 s window still has a top speed', Math.abs(tripStats([at(0, 0, 0), at(20, 0, 4)]).maxSpd - 5) < 0.01);
      const flat = []; for (let i = 0; i < 200; i++) flat.push(at(i * 5, 0, i * 4, { alt: 40 + (rnd() - 0.5) * 4 }));
      const F = tripStats(flat);
      ok('trips: GPS height wobbling ±2 m on the flat is no climb', F.gain === 0 && F.loss === 0 && F.hasAlt, [F.gain, F.loss]);
      const hill = []; for (let i = 0; i <= 100; i++) hill.push(at(i * 5, 0, i * 4, { alt: 10 + i * 0.5 + (rnd() - 0.5) * 2 }));
      for (let i = 1; i <= 50; i++) hill.push(at(500 + i * 5, 0, 400 + i * 4, { alt: 60 - i * 0.6 }));
      const Hh = tripStats(hill);
      ok('trips: a 50 m climb, then 30 m down', Hh.gain >= 44 && Hh.gain <= 52 && Hh.loss >= 25 && Hh.loss <= 31, [Hh.gain, Hh.loss]);
      ok('trips: no height, no climb', tripStats(walk2).hasAlt === false && tripStats(walk2).gain === 0);
      const wave = []; for (let i = 0; i <= 120; i++) wave.push(at(i * 5, 0, i * 4, { alt: 28 + 9 * Math.sin(i / 120 * Math.PI * 2) }));
      const Wv = tripStats(wave);
      ok('trips: a hill is counted top to bottom, not cut short by the 5 m band (9 up, 18 down, 9 up)', Math.abs(Wv.gain - 18) < 0.6 && Math.abs(Wv.loss - 18) < 0.6, [Wv.gain, Wv.loss]);
      const bump = []; for (let i = 0; i <= 40; i++) bump.push(at(i * 5, 0, i * 4, { alt: 40 + (i < 20 ? i * 0.2 : (40 - i) * 0.2) }));
      ok('trips: a 4 m bump stays under the band', tripStats(bump).gain === 0 && tripStats(bump).loss === 0, [tripStats(bump).gain, tripStats(bump).loss]);

      // -- Douglas–Peucker --
      const line = []; for (let i = 0; i < 1000; i++) line.push(at(i, i * 0.5, i));
      const L = tripSimplify(line);
      ok('trips: a straight line keeps only its two ends', L.length === 2 && L[0] === line[0] && L[1] === line[999], L.length);
      const circ = []; for (let i = 0; i <= 5000; i++) { const a = i / 5000 * 2 * Math.PI; circ.push(at(500 * Math.cos(a), 500 * Math.sin(a), i)); }
      const C = tripSimplify(circ);
      const segD = (p, a, b) => { const k = M * Math.cos(lat0 * Math.PI / 180); const P = [p.lon * k, p.lat * M], A = [a.lon * k, a.lat * M], B = [b.lon * k, b.lat * M];
        const dx = B[0] - A[0], dy = B[1] - A[1], L2 = dx * dx + dy * dy; let t = L2 ? ((P[0] - A[0]) * dx + (P[1] - A[1]) * dy) / L2 : 0; t = Math.max(0, Math.min(1, t));
        return Math.hypot(P[0] - A[0] - t * dx, P[1] - A[1] - t * dy); };
      let worst = 0, j = 0;
      circ.forEach((p, i) => { while (j < C.length - 2 && circ.indexOf(C[j + 1]) < i) j++; worst = Math.max(worst, segD(p, C[j], C[j + 1])); });
      ok('trips: a 500 m loop: far fewer points, none off the line by more than 1.5 m, both ends kept', C.length < 200 && C.length > 10 && worst <= 1.5 + 1e-6 && C[0] === circ[0] && C[C.length - 1] === circ[5000], [C.length, worst]);
      ok('trips: what is kept is in the original order', C.every((p, i) => !i || p.t > C[i - 1].t));
      const zig = []; for (let i = 0; i < 3000; i++) zig.push(at(i * 10, i % 2 ? 25 : 0, i));
      const Z = tripSimplify(zig);
      ok('trips: a route that needs more is cut to 800 points exactly, ends kept', Z.length === 800 && Z[0] === zig[0] && Z[799] === zig[2999], Z.length);
      const big = []; let bx = 0, by = 0;
      for (let i = 0; i < 30000; i++) { bx += (rnd() - 0.3) * 8; by += (rnd() - 0.4) * 8; big.push(at(bx, by, i)); }
      const t0 = Date.now(), B = tripSimplify(big), ms = Date.now() - t0;
      ok('trips: 30,000 fixes (8 hours at 1 s) simplify in well under 3 s', B.length <= 800 && ms < 3000, [B.length, ms]);

      // -- the compact encoding --
      const sample = [[lat0, lon0, 0, 12], [lat0 + 0.0001234, lon0 - 0.0004321, 7, 13.4], [-33.8688, 151.2093, 3600, -4], [51.5007, -0.1246, 43200, 2501], [-89.9, -179.99999, 43201, null]];
      const pts = sample.map(([la, lo, s2, al]) => ({ lat: la, lon: lo, t: 1765180800000 + s2 * 1000 + 300, alt: al }));
      const enc = tripEncode(pts, 1765180800000), dec = tripDecode(enc, 1765180800000);
      ok('trips: encoded as plain printable ASCII', /^[\x3f-\x7e]+$/.test(enc), enc);
      ok('trips: encode → decode keeps every point to 1e-5° (about a metre), the second and the metre',
        dec.length === 5 && dec.every((p, i) => Math.abs(p.lat - pts[i].lat) <= 0.5e-5 + 1e-12 && Math.abs(p.lon - pts[i].lon) <= 0.5e-5 + 1e-12 && Math.abs(p.t - pts[i].t) <= 500), dec);
      ok('trips: height to the metre; a point without one carries the last', dec[1].alt === 13 && dec[2].alt === -4 && dec[3].alt === 2501 && dec[4].alt === 2501, dec.map(p => p.alt));
      ok('trips: a trip without height encodes 0 steps for it', tripDecode(tripEncode([at(0, 0, 0), at(10, 0, 5)], at(0, 0, 0).t), at(0, 0, 0).t).every(p => p.alt === 0));
      ok('trips: empty and cut-off strings decode without throwing', tripDecode('', 0).length === 0 && tripDecode(enc.slice(0, 9), 0).length <= 1 && Array.isArray(tripDecode('~~~~~', 0)));
      const zEnc = tripEncode(Z, zig[0].t);
      ok('trips: 800 points take under 12 KB', zEnc.length < 12000, zEnc.length);

      // -- a trip record --
      ok('trips: under 10 m is not a trip', tripMake({ id: 'x', kind: 'walk', start: walk[0].t, end: walk[5].t, fixes: walk.slice(0, 5) }) === null);
      ok('trips: one fix is not a trip', tripMake({ id: 'x', kind: 'walk', start: 1, fixes: [at(0, 0, 0)] }) === null);
      const rec = tripMake({ id: 'trT1', kind: 'cycle', start: drv0[0].t - 3000, end: drv0[120].t + 2000, fixes: drv0, src: 'native' });
      ok('trips: a record has its numbers, stored once', rec && rec.id === 'trT1' && rec.kind === 'cycle' && Math.abs(rec.dist - 1200) <= 2 && rec.end - rec.start === 125000 && rec.moving > 0 && rec.maxSpd > 9 && rec.src === 'native' && rec.n === 121, rec);
      ok('trips: its day is the local day it started', rec.day === todayStr(new Date(rec.start)));
      ok('trips: an unknown kind is a walk', tripMake({ id: 'y', kind: 'teleport', start: walk2[0].t, fixes: walk2 }).kind === 'walk');
      const rp = tripDecode(rec.pts, rec.start);
      ok('trips: the stored route decodes back, start and end in place', rp.length >= 2 && Math.abs(rp[0].lon - drv0[0].lon) < 1e-5 && Math.abs(rp[rp.length - 1].lon - drv0[120].lon) < 1e-5, rp.length);
      ok('trips: formatting', tripDist(843.4) === '843 m' && tripDist(3214) === '3.21 km' && tripDist(123456) === '123.5 km' && tripSpd(10) === '36.0 km/h'
        && tripPace(30 * 60000, 5000) === '6:00 /km' && tripPace(0, 100) === '–' && tripPace(1000, 0) === '–');
      ok('trips: titles from the time of day', tripTitle({ start: new Date(2026, 0, 1, 7, 30).getTime(), kind: 'walk' }) === 'Morning walk'
        && tripTitle({ start: new Date(2026, 0, 1, 18, 0).getTime(), kind: 'cycle' }) === 'Evening ride' && tripTitle({ start: new Date(2026, 0, 1, 23, 0).getTime(), kind: 'drive' }) === 'Night drive');

      // -- the store --
      localStorage.removeItem('dp.trips');
      ok('trips: an empty store reads as no trips', tripsAll().length === 0);
      const T = todayStr(), Y = addDays(T, -1);
      const mkRec = (id, day, h, kind, dist) => { const st0 = new Date(day + 'T00:00:00'); st0.setHours(h); const r = tripMake({ id, kind, start: st0.getTime(), fixes: drv.map(p => Object.assign({}, p, { t: p.t - drv[0].t + st0.getTime() + 1000 })) }); r.dist = dist; return r; };
      const r1 = mkRec('trA', Y, 8, 'walk', 3210), r2 = mkRec('trB', T, 7, 'run', 5000), r3 = mkRec('trC', T, 18, 'drive', 12000);
      ok('trips: saved one by one', tripAdd(r1) && tripAdd(r3) && tripAdd(r2));
      ok('trips: newest first', tripsAll().map(t => t.id).join() === 'trC,trB,trA', tripsAll().map(t => t.id));
      ok('trips: by day, in the order they happened', tripsOn(T).map(t => t.id).join() === 'trB,trC' && tripsOn(Y).map(t => t.id).join() === 'trA');
      tripAdd(Object.assign({}, r2, { dist: 5100 }));
      ok('trips: saving the same id again replaces it', tripsAll().length === 3 && tripById('trB').dist === 5100);
      localStorage.setItem('dp.trips', JSON.stringify(JSON.parse(localStorage.getItem('dp.trips')).concat([null, 7, { id: 'bad' }, { id: 'trZ', start: 1, pts: 5, day: T }])));
      ok('trips: broken records are skipped, not shown', tripsAll().length === 3);
      localStorage.setItem('dp.trips', '{oops');
      ok('trips: a broken store reads as no trips', tripsAll().length === 0);
      [r1, r2, r3].forEach(tripAdd);

      // -- backup yes, Sheet no --
      ok('trips: in BACKUP_KEYS; the live browser trip is excluded', BACKUP_KEYS.includes('trips') && !BACKUP_EXCLUDED.includes('trips') && BACKUP_EXCLUDED.includes('tripLive') && !BACKUP_KEYS.includes('tripLive'));
      const bk = JSON.parse(JSON.stringify(backupBlob().data));
      ok('trips: the backup file carries them', Array.isArray(bk.trips) && bk.trips.length === 3 && bk.trips[0].pts === tripById('trC').pts);
      const vb = validateBackup(bk);
      ok('trips: …a restore accepts them', vb.ok && vb.keys.includes('trips'));
      localStorage.removeItem('dp.trips');
      vb.keys.filter(k => k === 'trips').forEach(k => safeSet('dp.' + k, JSON.stringify(bk[k])));   // what importData does per section
      ok('trips: …and gives back the same trips', canonJSON(tripsAll()) === canonJSON([r3, r2, r1]) && tripDecode(tripById('trA').pts, r1.start).length === tripDecode(r1.pts, r1.start).length);
      ok('trips: not synced: no LIST_SYNC or CFG_SYNC entry, nothing in pushState', !LIST_SYNC.includes('trips') && !CFG_SYNC.some(x => x[1] === 'dp.trips') && !/trips|tripLive/.test(pushState.toString()));
      let captured = null; const fSnap = window.fetch, setSnap = localStorage.getItem('dp.settings'), pfSnap = localStorage.getItem(PULL_FIRST);
      window.fetch = (u, o) => { captured = o && o.body; return Promise.resolve({ ok: true }); };
      try {
        localStorage.removeItem(PULL_FIRST);
        const s1 = DB.settings(); s1.syncUrl = 'https://example.invalid/exec'; DB.saveSettings(s1);
        pushState(true);
      } finally {
        window.fetch = fSnap; clearTimeout(pushTimer); _pushPending = null;
        if (setSnap != null) localStorage.setItem('dp.settings', setSnap); else localStorage.removeItem('dp.settings');
        if (pfSnap != null) localStorage.setItem(PULL_FIRST, pfSnap);
      }
      ok('trips: a real push carries no trip and no coordinates', typeof captured === 'string' && !/"trips"|trA|trB|tripLive/.test(captured) && !captured.includes(r2.pts.slice(0, 12)), (captured || '').slice(0, 80));

      // -- the share picture (2026-12-08): the pure parts --
      const plen = ps => { let d = 0; for (let i = 1; i < ps.length; i++) d += tripHav(ps[i - 1].lat, ps[i - 1].lon, ps[i].lat, ps[i].lon); return d; };
      const from = (a, p) => tripHav(a.lat, a.lon, p.lat, p.lon);
      const east = []; for (let i = 0; i <= 100; i++) east.push(at(i * 10, 0, i * 4, { alt: 20 + i }));
      const eastSnap = JSON.stringify(east);
      const te = tripTrim(east, 150), te0 = te[0], te1 = te[te.length - 1];
      ok('share: hiding cuts 150 m off each end of a straight kilometre, exactly there', Math.abs(plen(te) - 700) < 0.5 && Math.abs(from(east[0], te0) - 150) < 0.2 && Math.abs(from(east[100], te1) - 150) < 0.2, [plen(te), from(east[0], te0), from(east[100], te1)]);
      ok('share: …the cut point carries its time and height along (interpolated)', Math.abs(te0.t - (east[0].t + 60000)) < 200 && Math.abs(te0.alt - 35) < 0.2, [te0.t - east[0].t, te0.alt]);
      ok('share: …the route given is not changed', JSON.stringify(east) === eastSnap);
      const te2 = tripTrim(east, 150, 250);
      ok('share: each end can be cut by its own distance', Math.abs(plen(te2) - 600) < 0.5 && Math.abs(from(east[100], te2[te2.length - 1]) - 250) < 0.2);
      // a run from home: 300 m up the street, once round a park (500 m across), back down the street
      const lolli = []; let li = 0;
      for (let y = 0; y <= 300; y += 10) lolli.push(at(0, y, li++));
      for (let i = 1; i <= 120; i++) { const a = -Math.PI / 2 + i / 120 * 2 * Math.PI; lolli.push(at(500 * Math.cos(a), 800 + 500 * Math.sin(a), li++)); }
      for (let y = 290; y >= 0; y -= 10) lolli.push(at(0, y, li++));
      const tl = tripTrim(lolli, 150);
      ok('share: out and back from home: the line starts and ends 150 m from home, and no part of it is nearer', Math.abs(from(lolli[0], tl[0]) - 150) < 0.2 && Math.abs(from(lolli[0], tl[tl.length - 1]) - 150) < 0.2 && tl.every(p => from(lolli[0], p) >= 149.8), tl.length);
      ok('share: …and the rest of the route is all there', Math.abs(plen(tl) - (plen(lolli) - 300)) < 1, [plen(tl), plen(lolli)]);
      // laps of a small park next to home: never 150 m away, so cut along the way instead
      const laps = []; for (let i = 0; i <= 360; i++) { const a = -Math.PI / 2 + i / 120 * 2 * Math.PI; laps.push(at(60 * Math.cos(a), 60 + 60 * Math.sin(a), i)); }
      const tlp = tripTrim(laps, 150), lt = plen(laps);
      ok('share: laps that never get 150 m from home are cut 150 m along the way at each end', Math.abs(plen(tlp) - (lt - 300)) < 1, [plen(tlp), lt]);
      const ob = []; for (let i = 0; i <= 20; i++) ob.push(at(0, i * 10, i)); for (let i = 19; i >= 0; i--) ob.push(at(0, i * 10, 40 - i));
      const tob = tripTrim(ob, 150);
      ok('share: a short out-and-back (400 m) keeps its middle 40% instead of nearly nothing', Math.abs(plen(tob) - 160) < 0.5 && Math.abs(from(ob[0], tob[0]) - 120) < 0.5, [plen(tob), from(ob[0], tob[0])]);
      ok('share: nothing to cut: no points, one point, a route that never moves, no distance asked', tripTrim([], 150).length === 0 && tripTrim([east[0]], 150).length === 1
        && tripTrim([east[0], east[0], east[0]], 150).length === 3 && tripTrim(east, 0).length === 101 && tripTrim(null, 150).length === 0);
      const hm = tripHideM('trB'), hms = []; for (let i = 0; i < 60; i++) hms.push(...tripHideM('id' + i));
      ok('share: how much is hidden: 150–250 m per end, the same every time for a trip, not the same for every trip',
        hm.length === 2 && hm.every(v => Number.isInteger(v) && v >= 150 && v <= 250) && tripHideM('trB').join() === hm.join() && Math.min(...hms) < 170 && Math.max(...hms) > 230, [hm, Math.min(...hms), Math.max(...hms)]);
      const box = { x: 100, y: 400, w: 800, h: 700 }, rect = [at(0, 0, 0), at(2000, 0, 1), at(2000, 1000, 2), at(0, 1000, 3)];
      const F1 = tripFit(tripXY(rect), box, 250), SP = tripXY(rect).map(([x, y]) => [F1.X(x), F1.Y(y)]);
      ok('share: fit: one scale both ways (2 km × 1 km stays 2:1), as wide as the box, centred', Math.abs((SP[1][0] - SP[0][0]) / (SP[0][1] - SP[3][1]) - 2) < 0.01 && Math.abs(SP[1][0] - SP[0][0] - 800) < 0.5
        && Math.abs((SP[0][0] + SP[1][0]) / 2 - 500) < 0.5 && Math.abs((SP[0][1] + SP[3][1]) / 2 - 750) < 0.5, SP);
      ok('share: fit: north is up, east is right', SP[3][1] < SP[0][1] && SP[1][0] > SP[0][0]);
      ok('share: fit: every point inside the box', SP.every(([x, y]) => x >= box.x - 0.01 && x <= box.x + box.w + 0.01 && y >= box.y - 0.01 && y <= box.y + box.h + 0.01));
      ok('share: fit: a tall route is fitted by its height', Math.abs(tripFit(tripXY([at(0, 0, 0), at(100, 3000, 1)]), box, 250).s - 700 / 3000) < 1e-3);
      ok('share: fit: a 20 m stroll is not blown up to fill the picture (250 m at least)', tripFit(tripXY([at(0, 0, 0), at(20, 10, 1)]), box, 250).s <= 700 / 250 + 1e-9);
      ok('share: fit: one point sits in the middle', (() => { const f = tripFit(tripXY([at(0, 0, 0)]), box, 250); return f.X(0) === 500 && f.Y(0) === 750; })());
      ok('share: colour along the line', tripMix([[0, 0, 0], [255, 255, 255]], 0.5) === 'rgb(128,128,128)' && tripMix([[10, 20, 30], [0, 0, 0], [200, 100, 50]], 0) === 'rgb(10,20,30)'
        && tripMix([[10, 20, 30], [0, 0, 0], [200, 100, 50]], 1) === 'rgb(200,100,50)' && tripMix([[10, 20, 30], [0, 0, 0], [200, 100, 50]], 0.5) === 'rgb(0,0,0)' && tripMix([[1, 2, 3], [4, 5, 6]], 7) === 'rgb(4,5,6)');
      ok('share: times', tripClock(1619000) === '26:59' && tripClock(3753000) === '1:02:33' && tripClock(5000) === '0:05' && tripClock(-1) === '0:00');
      const runT = { kind: 'run', dist: 4690, start: 0, end: 1700000, moving: 1619000, alt: true, gain: 17 };
      const sRun = tripShareStats(runT);
      ok('share: a run: distance, time (moving), pace, climb', sRun.map(s => s.l).join() === 'Distance,Time,Pace,Climb' && sRun[0].v === '4.69' && sRun[0].u === 'km' && sRun[1].v === '26:59' && sRun[2].v === '5:45' && sRun[2].u === '/km' && sRun[3].v === '+17', sRun);
      const sRide = tripShareStats({ kind: 'cycle', dist: 9970, start: 0, end: 1800000, moving: 1718000, alt: true, gain: 0 });
      ok('share: a ride: average speed, and no climb when there was none', sRide.map(s => s.l).join() === 'Distance,Time,Avg speed' && sRide[2].v === '20.9' && sRide[2].u === 'km/h', sRide);
      ok('share: a short walk in metres; no height means no climb; no moving time falls back to the duration',
        (() => { const s = tripShareStats({ kind: 'walk', dist: 843, start: 0, end: 600000, moving: 0, alt: false, gain: 9 }); return s.length === 3 && s[0].v === '843' && s[0].u === 'm' && s[1].v === '10:00' && s[2].v === '11:52'; })());
      const lays = [['dark', 4], ['light', 3], ['sticker', 4], ['sticker', 3]].map(([lk, n]) => [lk, n, tripShareLayout(lk, n)]);
      const boxesOf = L => [L.title, L.route, L.hero, L.row, L.mark].filter(Boolean);
      ok('share: layout: a story is 1080×1920, the sticker 1080×1350 with no title', lays[0][2].W === 1080 && lays[0][2].H === 1920 && lays[2][2].H === 1350 && lays[2][2].title === null && !!lays[0][2].title);
      ok('share: layout: top to bottom, side to side inside, nothing overlapping', lays.every(([, , L]) => boxesOf(L).every((b, i, a) => b.x >= 0 && b.x + b.w <= L.W && b.w > 0 && b.h > 0 && b.y + b.h <= L.H && (!i || b.y >= a[i - 1].y + a[i - 1].h))));
      ok('share: layout: on a story nothing sits under the name bar (top 200 px) or the reply field (bottom 160 px)', lays.filter(([lk]) => lk !== 'sticker').every(([, , L]) => boxesOf(L).every(b => b.y >= 200 && b.y + b.h <= 1920 - 160)));
      ok('share: layout: the numbers after the distance share one row', lays[0][2].row.cols === 3 && lays[1][2].row.cols === 2);
      ok('share: the file name says nothing but the day', tripShareName({ day: '2026-12-07' }, 'dark') === 'daylog-trip-2026-12-07.png' && tripShareName({ day: '2026-12-07' }, 'sticker') === 'daylog-trip-2026-12-07-sticker.png');

      // -- screens: a browser (geolocation, no plugin) --
      delete window.Capacitor;
      setGeo({ watchPosition() { return 1; }, clearWatch() {} });
      ok('trips: a browser records on the web engine', tripMode() === 'web');
      _trip = null; _tripOpen = null; _tripIssue = null; _tripKind = null;
      show('trips');
      const sc = () => document.getElementById('s-trips');
      ok('trips: the screen opens, newest trip\'s kind picked', isOn('trips') && document.getElementById('screen-title').textContent === 'Trips' && !!sc().querySelector('[data-trip-start]') && sc().querySelector('.trip-kind.on').dataset.tripKind === 'drive');
      ok('trips: five kinds to pick from', sc().querySelectorAll('[data-trip-kind]').length === 5);
      ok('trips: the browser is honest about its limit', /only while this page is open/.test(sc().textContent));
      ok('trips: and says nothing leaves the phone', /without maps\. Nothing is sent anywhere/.test(sc().textContent));
      ok('trips: this month\'s total, and the list by day', /This month: (2|3) trips/.test(sc().textContent) && sc().querySelectorAll('[data-trip-open]').length === 3 && sc().querySelectorAll('.trip-th').length === 3);
      sc().querySelector('[data-trip-kind="cycle"]').click();
      ok('trips: picking a kind', _tripKind === 'cycle' && sc().querySelector('.trip-kind.on').dataset.tripKind === 'cycle' && /Start cycle/.test(sc().querySelector('[data-trip-start]').textContent));
      sc().querySelector('[data-trip-open="trB"]').click();
      ok('trips: a trip\'s page: route canvas, numbers, height only when there is height', _tripOpen === 'trB' && !!sc().querySelector('canvas[data-trip-cv="trB"]') && /distance/.test(sc().textContent) && /moving time/.test(sc().textContent) && /top speed/.test(sc().textContent) && !sc().querySelector('.trip-alt') && document.getElementById('screen-title').textContent === 'Morning run');
      ok('trips: a run shows its pace', /avg pace/.test(sc().textContent) && /\/km/.test(sc().textContent));
      // share as a picture: the sheet (jsdom cannot draw, so only the sheet itself is tested here)
      const ptsB = tripById('trB').pts, ts = () => document.getElementById('tripshare');
      const shb = sc().querySelector('[data-trip-share="trB"]');
      ok('share: a trip\'s page has a Share button', !!shb && /Share/.test(shb.textContent) && shb.getAttribute('aria-label') === 'Share this trip as a picture');
      if (shb) shb.click();
      ok('share: it opens the sheet: three looks, the last one picked, "Hide start and end" on', tripShareIsOpen() && ts().querySelectorAll('[data-tsh-look]').length === 3
        && ts().querySelector(`[data-tsh-look="${_tshLook}"]`).classList.contains('on') && _tsh.hide === true && ts().querySelector('[data-tsh-hide]').getAttribute('aria-checked') === 'true' && ts().querySelector('[data-tsh-hide]').getAttribute('role') === 'switch');
      ok('share: nothing can be sent before the picture is drawn', !!ts().querySelector('[data-tsh-save][disabled]') && !ts().querySelector('[data-tsh-save]:not([disabled])'));
      ok('share: a browser can save the image; it says only the picture leaves the phone', !!ts().querySelector('[data-tsh-save]') && /Only the picture leaves your phone/.test(ts().textContent));
      ts().querySelector('[data-tsh-look="sticker"]').click();
      ok('share: picking Sticker', _tsh.look === 'sticker' && ts().querySelector('[data-tsh-look="sticker"]').classList.contains('on') && ts().querySelector('.tsh-frame.st') && /See-through/.test(ts().textContent));
      ts().querySelector('[data-tsh-hide]').click();
      ok('share: the switch turns hiding off', _tsh.hide === false && ts().querySelector('[data-tsh-hide]').getAttribute('aria-checked') === 'false');
      handleBack();
      ok('share: Back closes the sheet first; the trip\'s page stays', !tripShareIsOpen() && _tsh === null && _tripOpen === 'trB' && isOn('trips'));
      sc().querySelector('[data-trip-share="trB"]').click();
      ok('share: opened again: hiding is on again (every time), the look is remembered', tripShareIsOpen() && _tsh.hide === true && _tsh.look === 'sticker');
      ts().dispatchEvent(new MouseEvent('click', { bubbles: true }));
      ok('share: a tap outside the sheet closes it', !tripShareIsOpen() && !ts().innerHTML);
      ok('share: the saved trip is untouched', tripById('trB').pts === ptsB);
      _tshLook = 'dark';
      handleBack();
      ok('trips: Back from a trip goes to the list', _tripOpen === null && isOn('trips') && !!sc().querySelector('[data-trip-start]'));
      const withAlt = tripMake({ id: 'trH', kind: 'walk', start: hill[0].t, fixes: hill.map(p => Object.assign({}, p, { acc: 5 })) });
      tripAdd(withAlt); _tripOpen = 'trH'; renderTrips();
      ok('trips: …a trip with height gets the height chart and climb', !!sc().querySelector('.trip-alt svg path.trip-alt-l') && /climb/.test(sc().textContent));
      // the day page
      _tripOpen = null; histDay = T; histTab = 'days'; show('history');
      const hd = document.getElementById('s-history');
      ok('trips: the day page lists that day\'s trips', /Trips/.test(hd.textContent) && hd.querySelectorAll('[data-trip-open]').length === tripsOn(T).length && !!hd.querySelector('[data-trip-from-day]'));
      hd.querySelector('[data-trip-open="trC"]').click();
      ok('trips: …a tap opens it', isOn('trips') && _tripOpen === 'trC' && _tripFromDay === T && /The day/.test(sc().querySelector('[data-trip-back]').textContent));
      handleBack();
      ok('trips: …and Back returns to the day', isOn('history') && histDay === T && _tripOpen === null);
      // a day with nothing but a trip is not "Nothing was logged"
      const lone = addDays(T, -400); const rl = mkRec('trL', lone, 9, 'walk', 900); tripAdd(rl);
      histDay = lone; renderHistory();
      ok('trips: a day with only a trip shows it, not "Nothing was logged"', !/Nothing was logged/.test(hd.textContent) && !!hd.querySelector('[data-trip-open="trL"]'));
      // delete with Undo
      _tripOpen = 'trL'; _tripFromDay = null; show('trips');
      sc().querySelector('[data-trip-del="trL"]').click();
      ok('trips: delete removes it', !tripById('trL') && _tripOpen === null);
      document.querySelector('#toast .toast-undo').click();
      ok('trips: …and Undo brings it back', !!tripById('trL') && tripById('trL').pts === rl.pts);
      // the menu and Stats ▸ Health
      renderDrawer();
      ok('trips: the menu offers Trips', !!document.querySelector('#drawer-list [data-screen="trips"]') && /Walk, run or ride/.test(document.querySelector('#drawer-list [data-screen="trips"]').textContent));
      ok('trips: Stats ▸ Health has the Trips card for the range', /Trips/.test(tripHealthCardHTML()) && /data-trip-go/.test(tripHealthCardHTML()));
      // the Log screen card (2026-12-10: Kishore could not find Trips)
      ok('trips: the Log card lists a day\'s trips', (() => { const h = tripLogCardHTML(T); return /Trips/.test(h) && (h.match(/data-trip-open=/g) || []).length === tripsOn(T).length; })());
      ok('trips: …a past day without trips has no Log card', tripLogCardHTML(addDays(T, -3000)) === '');
      ok('trips: …today\'s card offers Start', /data-trip-go/.test(tripLogCardHTML(todayStr())));
      ok('trips: …and it is a Log section you can hide in Customize', logSecCfg().some(x => x.id === 'trips'));
      ok('trips: a fresh install still shows nine or fewer tabs (Trips is a menu row, not a tab)', !NAV_DEF.some(n => n.k === 'trips'));

      // -- an older Play build: no plugin, no Start --
      window.Capacitor = { Plugins: { LocalNotifications: { schedule() {}, cancel() {} } } };
      ok('trips: an older Play build is the "update" mode', tripMode() === 'update');
      renderTrips();
      ok('trips: …no Start button, a short note instead', !sc().querySelector('[data-trip-start]') && /next Daylog update/.test(sc().textContent));
      localStorage.removeItem('dp.trips'); renderDrawer();
      ok('trips: …and no menu row when there is nothing to show', !document.querySelector('#drawer-list [data-screen="trips"]'));
      ok('trips: …nor a Health card', tripHealthCardHTML() === '');
      ok('trips: …nor a Log card today', tripLogCardHTML(todayStr()) === '');

      // -- a browser trip whose page closed --
      delete window.Capacitor;
      const now = Date.now();
      localStorage.setItem('dp.tripLive', JSON.stringify({ id: 'trW', kind: 'walk', start: now - 600000, n: 90, beat: now - 60000,
        pts: walk2.map(p => [p.t - walk2[0].t + now - 590000, p.lat, p.lon, 12, null, 1.4]) }));
      ok('trips: a closed tab\'s trip is saved at the next start', tripWebRecover(now) === true && !!tripById('trW') && localStorage.getItem('dp.tripLive') === null && tripById('trW').src === 'web' && Math.abs(tripById('trW').dist - 140) < 5);
      localStorage.setItem('dp.tripLive', JSON.stringify({ id: 'trW2', kind: 'walk', start: now - 60000, n: 1, beat: now - 3000, pts: [] }));
      ok('trips: …but not one still live in another tab (heartbeat under 15 s)', tripWebRecover(now) === false && localStorage.getItem('dp.tripLive') !== null);
      ok('trips: …and an empty one is just cleared', tripWebRecover(now + 20000) === false && localStorage.getItem('dp.tripLive') === null && !tripById('trW2'));
    } catch (e) { fail++; R.push('FAIL trips tests threw: ' + (e && e.stack || e)); }
    finally {
      try { tripShareClose(); } catch (e) {}
      _trip = null; _tripOpen = null; _tripFromDay = null; _tripIssue = null; _tripKind = null; tripTickStop();
      window.Capacitor = capSnap; if (window.Capacitor === undefined) delete window.Capacitor;
      if (geoDesc) Object.defineProperty(navigator, 'geolocation', geoDesc); else { try { delete navigator.geolocation; } catch (e) {} }
      KEYS.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
      histDay = null; show('today');
    }
  })();

  // ---- Devices: app time from every device (devices.js; the way through Drive is in tests/drive-flow.mjs ▸ apps) ----
  (function () {
    const KEYS = ['dp.apps', 'dp.appmeta', 'dp.appcat', 'dp.appcatAt', 'dp.devapps', 'dp.appsShare', 'dp.usageApps', 'dp.health'], snap = KEYS.map(k => localStorage.getItem(k)), T = Devices._t, was = window.DaylogDesktop;
    const t = todayStr(), y = addDays(t, -1), H = o => { const a = new Array(24).fill(0); Object.keys(o).forEach(h => { a[h] = o[h] * 60000; }); return stHourEnc(a); };
    const ph = { t: 3600, a: { 'com.android.chrome': [1800, 10], 'com.whatsapp': [1800, 20] }, h: H({ 9: 40, 21: 20 }), u: 50, us: 'k', f: 540, l: 1290 };
    const mac = { t: 7200, a: { 'mac.com.google.Chrome': [3600, 5, H({ 9: 50, 10: 10 })], 'mac.com.microsoft.VSCode': [3600, 4] }, h: H({ 9: 50, 10: 60, 11: 10 }), f: 545, l: 700 };
    const file = (o) => Object.assign({ app: 'daylog-apps', fmt: 1, n: 'Safari on Mac', k: 'mac', d: { [t]: mac }, m: { 'mac.com.google.Chrome': ['Google Chrome', null], 'mac.com.microsoft.VSCode': ['Code', null] }, c: { at: 0, o: {} } }, o);
    try {
      KEYS.forEach(k => localStorage.removeItem(k));
      ok('dev: with one device nothing about devices shows', !Devices.some() && Devices.chips() === '' && Devices.cur() === '' && Devices.card([t], true) === '' && Devices.offer() === '');
      ok('dev: a program gets an id Screen time accepts', [T.appId('win', 'Adobe Premiere Pro.exe'), T.appId('win', 'ms-teams.exe'), T.appId('mac', 'com.google.Chrome'), T.appId('mac', 'com.foo-bar.App')].every(stPkgOk) && T.appId('win', 'Code.exe') === 'win.code' && stCatOf('win.code') === 'prod' && stCatOf('mac.com.spotify.client') === 'video' && stCatOf('win.ms_teams') === 'prod');
      ok('dev: no program sits in two categories', (() => { const seen = {}; return Object.values(ST_DESK).join(' ').split(/\s+/).every(p => stPkgOk(p) && !seen[p] && (seen[p] = 1)); })());
      const bad = T.clean(file({ k: 'toaster', d: { [t]: Object.assign({}, mac, { a: { 'mac.ok.app': [60, 1, 'short'], '<img src=x>': [5, 1], 'mac.neg.app': [-5, 1] }, h: '<b>', u: 'x' }), nonsense: mac, '2026-01-01': { t: 'x', a: {} } }, m: { 'mac.ok.app': ['<b>x</b>', 7], '<img>': ['x'] }, c: { at: 5, o: { 'mac.ok.app': 'prod', 'mac.neg.app': 'bogus' } } }));
      ok('dev: from a file only what has the right shape is taken', bad.k === 'pc' && Object.keys(bad.d).join() === t && JSON.stringify(bad.d[t]) === JSON.stringify({ t: 7200, a: { 'mac.ok.app': [60, 1] }, f: 545, l: 700 }) && Object.keys(bad.m).join() === 'mac.ok.app' && JSON.stringify(bad.c.o) === '{"mac.ok.app":"prod"}', bad);
      ok('dev: another kind of file, or one from a newer Daylog, is left alone', T.clean({ app: 'daylog', d: {} }) === null && T.clean(file({ fmt: 9 })) === null && T.clean(null) === null);
      localStorage.setItem('dp.apps', JSON.stringify({ [t]: ph, [y]: ph })); localStorage.setItem('dp.appmeta', JSON.stringify({ 'com.android.chrome': { l: 'Chrome', c: null }, 'com.whatsapp': { l: 'WhatsApp', c: 'social' } })); localStorage.setItem('dp.usageApps', '1');
      const f = T.clean(file()); delete f.c; localStorage.setItem('dp.devapps', JSON.stringify({ m1: Object.assign(f, { t: 5 }) }));
      const v = Devices.view(), r = v.store[t];
      ok('dev: with a second device the page starts with all of them, added up', v.sel === 'all' && r.t === 10800 && r.u === 50 && r.f === 540 && r.l === 1290 && v.store[y].t === 3600, r);
      ok('dev: Chrome on the phone and on the Mac is one app', Object.keys(r.a).length === 3 && Math.max(...Object.keys(r.a).map(k => r.a[k][0])) === 5400, r.a);
      { const m0 = localStorage.getItem('dp.appmeta'); localStorage.setItem('dp.appmeta', JSON.stringify({ 'com.android.chrome': { l: 'Chrome', c: null }, 'com.whatsapp': { l: 'Constructor', c: null } })); const ks = Object.keys(Devices.view().store[t].a); ok('dev: an app called "Constructor" keeps its own name', ks.length === 3 && ks.every(stPkgOk), ks); localStorage.setItem('dp.appmeta', m0); }
      ok('dev: hours add up past 60 minutes', r.hs[9] === 90 && r.hs[10] === 60 && stAgg(v.store, [t], v.meta, {}).hours[9] === 90);
      localStorage.setItem('dp.devapps', JSON.stringify({ m1: Object.assign({}, f, { t: 5 }), old: { t: 1, n: 'x', k: 'phone', d: { [y]: ph }, m: {} } }));
      ok('dev: a phone restored from a backup does not count its old days twice', Devices.view().store[y].t === 3600 && T.rows(y).length === 1);
      Devices.pick('m1'); ok('dev: one device alone', Devices.view().store[t].t === 7200 && Devices.word() === 'your Mac' && stDayTotalMin(y, Object.defineProperty(Devices.view().store, '_other', { value: true })) === null);
      Devices.pick(''); ok('dev: this device alone, as before', Devices.view().store[t].t === 3600); Devices.pick(null);
      ok('dev: the hours of each device', (() => { const h = document.createElement('div'); h.innerHTML = Devices.card([t], true); return h.querySelectorAll('.dv-row').length === 2 && h.querySelectorAll('.dv-h i').length === 48 && /67%/.test(h.textContent) && /33%/.test(h.textContent); })());
      ok('dev: nothing is shared without a yes', !Devices.sharing());
      // the computer program
      let asked = []; window.DaylogDesktop = { kind: 'win', setCounting: on => asked.push(on), apps: async d => ({ date: d, totalMs: 60000, hours: [], apps: [{ id: 'Code.exe', label: 'Visual Studio Code', ms: 60000, opens: 1 }] }) };
      ok('dev: in the computer program the page works like in the phone app', stMode() === 'native' && !!stPlugin().desk && Devices.kind() === 'win'); localStorage.setItem('dp.appsShare', '1'); const m = T.mine();
      ok('dev: its own file holds its own days, not the others’', m.k === 'win' && Object.keys(m.d).sort().join() === [y, t].join() && !m.m['mac.com.google.Chrome'] && !JSON.stringify(m).includes('VSCode'));
      ok('dev: its own file passes its own check', canonJSON(T.clean(m).d[t]) === canonJSON(ph));
      ok('dev: the words are the computer’s', !/Android|phone/i.test(stFootDeskHTML(Devices)) && (localStorage.removeItem('dp.usageApps'), /on this computer/.test(stGateHTML('native')) && !/Android|phone/i.test(stGateHTML('native'))));
    } finally { KEYS.forEach((k, i) => snap[i] == null ? localStorage.removeItem(k) : localStorage.setItem(k, snap[i])); if (was) window.DaylogDesktop = was; else delete window.DaylogDesktop; Devices.pick(null); }
  })();

  // ---- Screen time by app (Play build 126; 2026-12-08) ----
  (function () {
    const KEYS = ['dp.apps', 'dp.appmeta', 'dp.appcat', 'dp.appicons', 'dp.usageApps', 'dp.health', 'dp.settings', 'dp.entries'];
    const snap = {}; KEYS.forEach(k => { snap[k] = localStorage.getItem(k); });
    const capSnap = window.Capacitor;
    const MIN = 60000;
    const hrs = o => { const a = new Array(24).fill(0); Object.keys(o).forEach(h => { a[h] = o[h] * MIN; }); return a; };
    try {
      // -- category: your choice → the built-in list → Android's category → the package name → Other --
      ok('st: your own category wins over everything', stCatOf('com.whatsapp', { 'com.whatsapp': { c: 'game' } }, { 'com.whatsapp': 'prod' }) === 'prod');
      ok('st: …but not a category that does not exist', stCatOf('com.whatsapp', {}, { 'com.whatsapp': 'bogus' }) === 'msg');
      ok('st: the built-in list knows the big apps (India too)', stCatOf('com.instagram.android') === 'social' && stCatOf('in.swiggy.android') === 'shop'
        && stCatOf('com.phonepe.app') === 'shop' && stCatOf('com.google.android.youtube') === 'video' && stCatOf('in.startv.hotstar') === 'video'
        && stCatOf('com.duolingo') === 'learn' && stCatOf('com.Slack') === 'prod' && stCatOf('com.supercell.clashroyale') === 'games');
      ok('st: the built-in list beats what the maker told Android', stCatOf('com.google.android.youtube', { 'com.google.android.youtube': { c: 'social' } }, {}) === 'video');
      ok('st: Android\'s category for an app the list does not know', stCatOf('com.example.thing', { 'com.example.thing': { c: 'game' } }, {}) === 'games'
        && stCatOf('com.example.thing', { 'com.example.thing': { c: 'productivity' } }, {}) === 'prod' && stCatOf('com.example.thing', { 'com.example.thing': { c: 'audio' } }, {}) === 'video');
      ok('st: then a few safe words in the package name', stCatOf('com.kotak.bank') === 'shop' && stCatOf('com.fun.games.puzzle') === 'games'
        && stCatOf('com.example.browser') === 'util' && stCatOf('com.foo.music') === 'video');
      ok('st: …and Other for the rest', stCatOf('com.example.thing', { 'com.example.thing': { c: 'undefined' } }, {}) === 'other' && stCatOf('com.example.thing') === 'other');
      ok('st: ten categories, each with a name and an emoji, and the chart order covers them all', ST_CATS.length === 10 && ST_CATS.every(c => c.l && c.e)
        && ST_STACK.length === 10 && ST_CATS.every(c => ST_STACK.includes(c.k)));
      const pm = stPkgMap(), dup = [];
      Object.keys(ST_PKGS).forEach(c => ST_PKGS[c].split(/\s+/).forEach(p => { if (p && pm[p] !== c) dup.push(p); }));
      ok('st: no app sits in two categories of the built-in list', dup.length === 0, dup);
      ok('st: the built-in list has ~150+ apps, every one a valid package name', Object.keys(pm).length >= 150 && Object.keys(pm).every(stPkgOk), Object.keys(pm).length);

      // -- hours: 24 characters of minutes --
      const enc = stHourEnc(hrs({ 0: 0, 1: 5, 2: 59.6, 3: 60, 4: 90, 23: 12 }));
      ok('st: 24 hours fit in 24 characters', enc.length === 24 && /^[0-9a-zA-Z]{24}$/.test(enc), enc);
      const dec = stHourDec(enc);
      ok('st: …and read back, rounded to the minute, never past 60', dec[0] === 0 && dec[1] === 5 && dec[2] === 60 && dec[3] === 60 && dec[4] === 60 && dec[23] === 12 && dec.length === 24, dec);
      ok('st: a broken or missing hour string reads as zeros', stHourDec(undefined).every(v => v === 0) && stHourDec('zz').length === 24 && stHourDec('-?').every(v => v === 0)
        && stHourEnc(null) === '0'.repeat(24) && stHourEnc([-5 * MIN]) === '0'.repeat(24));

      // -- the phone's answer → a day's record --
      const raw = { totalMs: 0, hours: hrs({ 9: 30, 22: 40 }), unlocks: 84, unlockSource: 'keyguard', firstUseMin: 431, lastUseMin: 1500, apps: [] };
      // app i: (70 − i) quarter-minutes (17.5 min down to 15 s), i opens; 10.4 h in all
      for (let i = 0; i < 70; i++) raw.apps.push({ pkg: 'com.test.app' + i, label: '  App ' + i + '  ', cat: i === 0 ? 'social' : null, ms: (70 - i) * MIN / 4, opens: i, hours: hrs({ 9: (70 - i) / 8, 22: (70 - i) / 8 }) });
      raw.apps.push({ pkg: 'not a package', ms: 5 * MIN, opens: 1 }, { pkg: 'com.test.nul', ms: -5, opens: 1 });
      raw.totalMs = raw.apps.slice(0, 70).reduce((s, a) => s + a.ms, 0);
      const got = stIngest(raw, 1765180800000), rec = got.rec;
      ok('st: a day keeps its top 60 apps, the rest summed into o', Object.keys(rec.a).length === 60 && rec.o && rec.o[2] === 10 && rec.o[0] === (10 * 11 / 2) * 15 && rec.o[1] === 60 + 61 + 62 + 63 + 64 + 65 + 66 + 67 + 68 + 69, rec.o);
      ok('st: …so the apps and o add up to the day total', Object.values(rec.a).reduce((s, v) => s + v[0], 0) + rec.o[0] === rec.t && rec.t === Math.round(raw.totalMs / 1000));
      ok('st: hours are kept per app only from 5 minutes', rec.a['com.test.app0'].length === 3 && rec.a['com.test.app0'][2].length === 24 && stHourDec(rec.a['com.test.app0'][2])[9] === 9
        && rec.a['com.test.app50'].length === 3 && rec.a['com.test.app51'].length === 2 && rec.a['com.test.app65'] === undefined
        && stIngest({ totalMs: 4 * MIN, apps: [{ pkg: 'com.a.b', ms: 4 * MIN, opens: 1, hours: hrs({ 9: 4 }) }] }).rec.a['com.a.b'].length === 2);
      ok('st: a bad package name or time is dropped', !rec.a['not a package'] && !rec.a['com.test.nul']);
      ok('st: names (trimmed) and Android\'s category come back as meta', got.meta['com.test.app0'].l === 'App 0' && got.meta['com.test.app0'].c === 'social' && got.meta['com.test.app3'].c === null);
      ok('st: unlocks with their source, first and last use (past midnight kept)', rec.u === 84 && rec.us === 'k' && rec.f === 431 && rec.l === 1500 && rec.at === 1765180800000 && stHourDec(rec.h)[22] === 40);
      ok('st: screen-on counts are marked as such', stIngest({ totalMs: 0, apps: [], unlocks: 12, unlockSource: 'screen' }).rec.us === 's');
      ok('st: impossible days are refused', stIngest({ totalMs: 27 * 3600000, apps: [] }) === null && stIngest({ totalMs: -1, apps: [] }) === null && stIngest(null) === null && stIngest('x') === null);
      ok('st: impossible first/last use is left out', (() => { const r = stIngest({ totalMs: 0, apps: [], firstUseMin: 1500, lastUseMin: 1700 }).rec; return r.f === undefined && r.l === undefined && r.u === undefined; })());

      // -- a range: sums, categories, hours, late nights --
      const st = {
        '2026-03-02': { t: 3600 + 1800 + 600, a: { 'com.instagram.android': [3600, 20, stHourEnc(hrs({ 23: 30, 21: 30 }))], 'com.Slack': [1800, 5] }, o: [600, 3, 2], h: stHourEnc(hrs({ 0: 10, 21: 30, 23: 30, 10: 30 })), u: 70, us: 'k', f: 420, l: 1420 },
        '2026-03-03': { t: 1200, a: { 'com.instagram.android': [1200, 6] }, h: stHourEnc(hrs({ 12: 20 })), u: 50, f: 480, l: 1300 },
        '2026-03-04': { broken: true },
      };
      const g = stAgg(st, ['2026-03-01', '2026-03-02', '2026-03-03', '2026-03-04'], {}, {});
      ok('st: a range sums only the days with a record', g.n === 2 && g.days.join() === '2026-03-02,2026-03-03' && g.total === 7200);
      ok('st: …per app, with how many days it was used', g.apps['com.instagram.android'].s === 4800 && g.apps['com.instagram.android'].o === 26 && g.apps['com.instagram.android'].days === 2 && g.apps['com.Slack'].days === 1);
      ok('st: …per category, the summed-up rest in Other', g.cats.social === 4800 && g.cats.prod === 1800 && g.cats.other === 600, g.cats);
      ok('st: …per hour, unlocks, first and last use, opens', g.hours[21] === 30 && g.hours[12] === 20 && g.unlocks === 120 && g.uDays === 2 && g.first.join() === '420,480' && g.last.join() === '1420,1300' && g.opens === 34);
      ok('st: late night = 23:00–04:00 of the date', stLateMin(st['2026-03-02']) === 40 && stLateMin(st['2026-03-03']) === 0 && g.late === 40 && g.lateDays === 1);
      ok('st: your category moves an app on every day at once', stAgg(st, ['2026-03-02', '2026-03-03'], {}, { 'com.instagram.android': 'msg' }).cats.msg === 4800);

      // -- ranges and stepping --
      const T = '2026-03-18';
      const wk = stRange('week', '2026-03-11', T);
      ok('st: a week runs from your week start, 7 days', wk.from === weekStart('2026-03-11') && wk.days.length === 7 && wk.to === addDays(wk.from, 6));
      const tw = stRange('week', T, T);
      ok('st: this week stops at today', tw.days[tw.days.length - 1] === T && tw.days.length === wdIndex(T) + 1);
      const mo = stRange('month', '2026-02-14', T);
      ok('st: a month is the whole month', mo.from === '2026-02-01' && mo.to === '2026-02-28' && mo.days.length === 28);
      ok('st: this month stops at today', stRange('month', T, T).days.length === 18);
      ok('st: a day in the future is today', stRange('day', '2026-04-01', T).from === T && stRange('day', '2026-03-10', T).days.join() === '2026-03-10');
      ok('st: stepping: a day, 7 days, a month (31 Jan → Feb)', stStep('day', T, -1) === '2026-03-17' && stStep('week', T, 1) === '2026-03-25' && stStep('month', '2026-01-31', 1) === '2026-02-01' && stStep('month', '2026-01-15', -1) === '2025-12-01');

      // -- most-used hours --
      const ph = new Array(24).fill(0); ph[21] = 30; ph[22] = 40; ph[9] = 25;
      ok('st: most-used hours join two busy neighbours', JSON.stringify(stPeakHours(ph)) === JSON.stringify([21, 23, 70]), stPeakHours(ph));
      const p1 = new Array(24).fill(0); p1[9] = 50; p1[10] = 5;
      ok('st: …or name one hour when the next is quiet', JSON.stringify(stPeakHours(p1)) === JSON.stringify([9, 10, 50]), stPeakHours(p1));
      ok('st: …and nothing for an empty day', stPeakHours(new Array(24).fill(0)) === null);

      // -- insights and their floors --
      const today = '2026-03-18';
      const mk = (prod, soc) => ({ t: (prod + soc) * 60, a: { 'com.Slack': [prod * 60, 10], 'com.instagram.android': [soc * 60, 30] }, h: stHourEnc(hrs({ 10: Math.min(60, prod), 20: Math.min(60, soc) })), u: 80, f: 420, l: 1300 });
      const S = {}, E = {};
      for (let i = 1; i <= 13; i++) { const d = addDays(today, -i); S[d] = mk(60, 60); E[d] = { mood: 6 }; }
      let ins = stInsights(S, today, {}, {}, E);
      const wait = ins.find(x => x.k === 'mood-wait');
      ok('st: apps and mood waits for 14 days, and says how many it has', !!wait && wait.wait && /14 days/.test(wait.sub) && /13 days so far/.test(wait.sub) && !ins.some(x => x.k === 'mood'), wait);
      ok('st: …with no mood at all it says none yet', /None yet/.test(stInsights(S, today, {}, {}, {}).find(x => x.k === 'mood-wait').sub));
      ok('st: an unchanged week says nothing about the week', !ins.some(x => x.k === 'week'));
      ok('st: most opened (≥ 10 opens) and the social share', ins.some(x => x.k === 'opens' && /Instagram|instagram/.test(x.head)) && ins.some(x => x.k === 'share' && /50%/.test(x.head)), ins.map(x => x.head));
      // the last 7 days much more social than the 7 before
      for (let i = 1; i <= 7; i++) S[addDays(today, -i)] = mk(60, 150);
      ins = stInsights(S, today, {}, {}, E);
      const wkI = ins.find(x => x.k === 'week');
      ok('st: a big change week on week is named, with its days', !!wkI && /Social is up 1h30m a day/.test(wkI.head) && /7 and 6 days/.test(wkI.sub), wkI && wkI.head);
      // only 3 days in the week before: no comparison
      for (let i = 8; i <= 14; i++) delete S[addDays(today, -i)];
      for (let i = 8; i <= 10; i++) S[addDays(today, -i)] = mk(60, 60);
      ok('st: …but only with ≥ 4 days in each week', !stInsights(S, today, {}, {}, E).some(x => x.k === 'week'));
      // 30 days where productive time goes with mood
      const S2 = {}, E2 = {};
      for (let i = 1; i <= 30; i++) { const d = addDays(today, -i), hi = i % 2 === 0; S2[d] = mk(hi ? 150 : 20, 60); E2[d] = { mood: hi ? 8 : 5 }; }
      const mI = stInsights(S2, today, {}, {}, E2).find(x => x.k === 'mood');
      ok('st: with ≥ 14 days, a category that goes with mood is named, with days and confidence', !!mI && /More productive, better mood/.test(mI.head) && /30 days/.test(mI.sub) && /high confidence/.test(mI.sub) && /not proof/.test(mI.sub), mI);
      const E3 = {}; Object.keys(E2).forEach((d, i) => { E3[d] = { mood: i % 3 === 0 ? 7 : 6 }; });
      ok('st: …and nothing when mood does not move with it', !stInsights(S2, today, {}, {}, E3).some(x => x.k === 'mood'));
      ok('st: late nights need ≥ 3 in the week', !stInsights(S, today, {}, {}, E).some(x => x.k === 'late')
        && stInsights((() => { const L = {}; for (let i = 1; i <= 7; i++) L[addDays(today, -i)] = { t: 3600, a: { 'com.whatsapp': [3600, 9] }, h: stHourEnc(hrs({ 23: 30, 0: 30 })) }; return L; })(), today, {}, {}, {}).some(x => x.k === 'late' && /7 of 7 nights/.test(x.head)));

      // -- names and clock --
      ok('st: a name from the phone, else a word of the package', stName('com.test.x', { 'com.test.x': { l: 'Tester' } }) === 'Tester' && stName('com.example.thing', {}) === 'Thing' && stName('com.instagram.android', {}) === 'Instagram');
      ok('st: clock times, past midnight too', stClock(431) === '7:11 am' && stClock(1500) === '1:00 am' && stClock(720) === '12:00 pm' && stClock(null) === '–'
        && stClockHTML(1348) === '10:28<small>pm</small>' && stClockHTML(null) === '–');

      // -- backup yes, Sheet sync no --
      ok('st: days, names and your categories are in the backup; icons are not', ['apps', 'appmeta', 'appcat', 'usageApps'].every(k => BACKUP_KEYS.includes(k))
        && BACKUP_FLAG_KEYS.includes('usageApps') && BACKUP_EXCLUDED.includes('appicons') && !BACKUP_KEYS.includes('appicons'));
      ok('st: none of it goes to the Google Sheet', !LIST_SYNC.some(k => /^app/.test(k)) && !CFG_SYNC.some(x => /app/.test(x[1]))
        && !/dp\.apps|appmeta|appcat|appicons|stStore|usageApps/.test(pushState.toString()));

      // -- stores --
      localStorage.removeItem('dp.appcat');
      ok('st: one tap sets a category and Default takes it back', stSetCat('com.whatsapp', 'prod') && stOver()['com.whatsapp'] === 'prod' && stSetCat('com.whatsapp', null) && stOver()['com.whatsapp'] === undefined && stSetCat('com.whatsapp', 'nope') && !('com.whatsapp' in stOver()));
      const old = addDays(todayStr(), -(ST_HOURS_KEEP_DAYS + 3)), recent = addDays(todayStr(), -2);
      stSave({ [old]: { t: 600, a: { 'com.whatsapp': [600, 3, 'a'.repeat(24)] } }, [recent]: { t: 600, a: { 'com.whatsapp': [600, 3, 'a'.repeat(24)] } } });
      ok('st: per-app hours of old days are dropped, their minutes kept', stStore()[old].a['com.whatsapp'].length === 2 && stStore()[old].a['com.whatsapp'][0] === 600 && stStore()[recent].a['com.whatsapp'].length === 3);
      localStorage.removeItem('dp.apps');
      const hsx = {}; hsx[todayStr()] = { screenMin: 125 }; localStorage.setItem('dp.health', JSON.stringify(hsx));
      ok('st: the day total falls back to the daily total of the health sync', stDayTotalMin(todayStr()) === 125 && stDayTotalMin('2001-01-01') === null);

      // -- the page --
      delete window.Capacitor;
      localStorage.removeItem('dp.health');
      ok('st: a browser with no screen time shows no menu row', stMode() === 'web' && stDrawerHTML('today') === '');
      localStorage.setItem('dp.health', JSON.stringify(hsx));
      ok('st: …but one with backed-up days does', /data-screen="screen"/.test(stDrawerHTML('today')) && /2h05m today/.test(stDrawerHTML('today')), stDrawerHTML('today'));
      navigateTo('screen');
      let html = document.getElementById('s-screen').innerHTML;
      ok('st: in a browser the page says where screen time comes from, and still shows the total', /comes from the Daylog Android app/.test(html) && /2h05m/.test(html), html.slice(0, 300));
      window.Capacitor = { Plugins: { HealthConnect: { isAvailable: () => Promise.resolve({}) } } };
      ok('st: a Play build without screenTimeApps is an update away', stMode() === 'update' && !stPlugin());
      renderScreen(); html = document.getElementById('s-screen').innerHTML;
      ok('st: …and the page says so', /need the next Daylog update/.test(html) && /2h05m/.test(html));
      let calls = 0;
      window.Capacitor = { Plugins: { HealthConnect: { screenTimeApps: () => { calls++; return new Promise(() => {}); }, appIcons: () => Promise.resolve({ icons: {} }) } } };
      localStorage.removeItem('dp.usageApps');
      ok('st: with build 126 the page is native', stMode() === 'native' && !!stPlugin());
      renderScreen(); html = document.getElementById('s-screen').innerHTML;
      ok('st: nothing is read before the yes; the page asks for it', /See which apps you use/.test(html) && /data-st-consent/.test(html));
      _stBusy = false; _stTodayAt = 0;
      stRefresh({ force: true });
      ok('st: …and does not call the phone', calls === 0);
      // the page with a day of apps, then an app, then Back
      localStorage.setItem('dp.usageApps', '1');
      const s = DB.settings(); s.autoTrack = Object.assign({}, s.autoTrack || {}, { on: true, screentime: true }); DB.saveSettings(s);
      localStorage.setItem('dp.apps', JSON.stringify({ [todayStr()]: { t: 5400, a: { 'com.instagram.android': [3600, 20, stHourEnc(hrs({ 21: 30, 22: 30 }))], 'com.Slack': [1800, 5] }, h: stHourEnc(hrs({ 10: 30, 21: 30, 22: 30 })), u: 61, us: 'k', f: 425, l: 1370 } }));
      _stBusy = false; _stTodayAt = 0;
      stOpen(null, { screen: 'today' });
      ok('st: after the yes it reads today from the phone', calls === 1);
      html = document.getElementById('s-screen').innerHTML;
      ok('st: the day page: total, apps with category chips, unlocks, hours and trend', /1h30m/.test(html) && /data-st-app="com\.instagram\.android"/.test(html) && /class="st-chip st-c-social"/.test(html)
        && /61/.test(html) && /st-hours/.test(html) && /data-st-view="week"/.test(html) && /Stop counting apps/.test(html), html.slice(0, 400));
      document.querySelector('[data-st-pick="com.Slack"]').click();
      ok('st: tapping a chip opens the category picker', !!document.querySelector('.st-pick [data-st-cat="games"][data-st-for="com.Slack"]'));
      document.querySelector('.st-pick [data-st-cat="games"]').click();
      ok('st: …one tap moves the app', stOver()['com.Slack'] === 'games' && /class="st-chip st-c-games"/.test(document.getElementById('s-screen').innerHTML));
      stSetCat('com.Slack', null);
      document.querySelector('[data-st-app="com.instagram.android"]').click();
      ok('st: an app opens its 30 days', _stApp === 'com.instagram.android' && document.getElementById('screen-title').textContent === 'Instagram', document.getElementById('screen-title').textContent);
      ok('st: Back closes the app first, then returns where the page was opened from', stBack() === true && _stApp === null && stBack() === true && isOn('today'));
      _stFrom = null; show('screen');
      ok('st: …and does nothing more when opened from the menu', stBack() === false);
    } catch (e) { fail++; R.push('FAIL screen time tests threw: ' + (e && e.stack || e)); }
    finally {
      _stView = 'day'; _stAnchor = null; _stApp = null; _stPick = null; _stCat = null; _stAll = false; _stFrom = null; _stBusy = false; _stTodayAt = 0; _stErr = null; _stEmpty = {}; _stHr = null;
      window.Capacitor = capSnap; if (window.Capacitor === undefined) delete window.Capacitor;
      KEYS.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
      show('today');
    }
  })();


  // ---- NEW VERSION (Settings ▸ Labs, testing; app.js "NEW VERSION" block) ----
  (() => {
    const KEYS = ['dp.labsNew', 'dp.entries', 'dp.nvFirst', 'dp.nvWeek', 'dp.nvRemAuto', 'dp.nvRang', 'dp.firstSeen', 'dp.insightSeen',
      'dp.checkin', 'dp.onboarded', 'dp.reminders', 'dp.freshSeen', 'dp.backSeen', 'dp.logsec', 'dp.habitcfg', 'dp.settings', 'dp.intentcfg',
      'dp.milestones', 'dp.celeb'];
    const snap = {}; KEYS.forEach(k => { snap[k] = localStorage.getItem(k); });
    const ld = logDate, dr = draft, ti = trackedInfo, tIdx = tourIdx;
    const stubs = { filmCardYM: window.filmCardYM, yrCardY: window.yrCardY, backGap: window.backGap, notifAskKind: window.notifAskKind };
    const T = todayStr(), ago = n => addDays(T, -n);
    const at = (d, hm) => new Date(d + 'T' + hm + ':00').getTime();
    const day = (d, o) => Object.assign({ habits: {}, updatedAt: new Date(at(d, '21:00')).toISOString(), fieldAt: { mood: at(d, '21:00') } }, o || {});
    try {
      ['dp.habitcfg', 'dp.logsec', 'dp.nvFirst', 'dp.nvWeek', 'dp.nvRemAuto', 'dp.nvRang', 'dp.intentcfg'].forEach(k => localStorage.removeItem(k));
      const st0 = DB.settings(); delete st0.weekStart; DB.saveSettings(st0); reloadCfg();

      // the switch itself
      localStorage.removeItem('dp.labsNew');
      ok('nv: off by default', labsNew() === false);
      labsSet(true);
      ok('nv: labsSet(true) turns it on, as the string "1"', labsNew() === true && localStorage.getItem('dp.labsNew') === '1');
      labsSet(false);
      ok('nv: labsSet(false) removes the key (nothing left behind)', labsNew() === false && localStorage.getItem('dp.labsNew') === null);
      ok('nv: the switch and its state are per phone: excluded from backups, not backed up',
        ['labsNew', 'nvFirst', 'nvWeek', 'nvRemAuto', 'nvRang'].every(k => BACKUP_EXCLUDED.includes(k) && !BACKUP_KEYS.includes(k)));
      labsSet(true);
      ok('nv: a backup file never carries the switch', !('labsNew' in backupBlob().data));

      // 1. logged, not a percentage
      localStorage.setItem('dp.entries', '{}');
      logDate = T; trackedInfo = { sleep: 7.5, work: null };
      ok('nv: an empty day is not logged', nvLogged({ habits: {} }, T) === false);
      ok('nv: a mood logs the day', nvLogged({ mood: 7, habits: {} }, T) === true);
      ok('nv: a habit tick logs the day', nvLogged({ habits: { workout: true } }, T) === true);
      ok('nv: a skip (0) is a choice too', nvLogged({ habits: { reading: 0 } }, T) === true);
      ok('nv: auto-filled workouts do not', nvLogged({ workoutsDone: 3, habits: {} }, T) === false);
      ok('nv: sleep pre-filled from the Time tracker does not', nvLogged({ sleepHours: 7.5, habits: {} }, T) === false);
      ok('nv: sleep typed by hand does', nvLogged({ sleepHours: 6, habits: {} }, T) === true);
      ok('nv: what the day holds, in words', nvLoggedWhat({ mood: 7, habits: { workout: true, reading: true }, journal: 'x' }) === 'mood · 2 habits · a line',
        nvLoggedWhat({ mood: 7, habits: { workout: true, reading: true }, journal: 'x' }));
      draft = { mood: 7, habits: {} };
      let ring = todayRingHTML();
      ok('nv: the ring says "Today logged" with a tick, no percentage', /Today logged/.test(ring) && /nv-tick/.test(ring) && /ring-full/.test(ring) && !/\d+% of/.test(ring) && !/class="ring-txt"/.test(ring), ring.slice(0, 200));
      draft = { habits: {} };
      ring = todayRingHTML();
      ok('nv: …and "Not logged yet" before anything', /Not logged yet/.test(ring) && !/ring-full/.test(ring));
      labsSet(false);
      ring = todayRingHTML();
      ok('nv: switched off, the ring is the percentage again', /% of today logged/.test(ring) && !/nv-/.test(ring));
      labsSet(true);
      const tile = { key: 'sleepHours', label: 'Sleep', req: true, bedwake: true, type: 'num' };
      draft = { habits: {} };
      ok('nv: hero tiles lose the "required" star', !/class="req"/.test(glanceTileHTML(tile)));
      labsSet(false);
      ok('nv: …and have it back when off', /class="req"/.test(glanceTileHTML(tile)));
      labsSet(true);

      // 2. this week as dots
      const ws = weekStart(T), e2 = {};
      if (ws < T) e2[ws] = day(ws, { mood: 8 });
      localStorage.setItem('dp.entries', JSON.stringify(e2));
      draft = { habits: {} };
      const wk = nvWeekHTML();
      ok('nv: seven days in the strip', (wk.match(/class="nv-day/g) || []).length === 7, wk.length);
      ok('nv: today is marked', /class="nv-day t/.test(wk));
      if (ws < T) ok('nv: a logged day is a button in its mood colour that opens the day', new RegExp('data-nv-day="' + ws + '"').test(wk) && wk.includes('--nvc:' + moodColor(8)));
      ok('nv: no red and no "missed" words for a day off', !/missed|broke|lost/i.test(wk));
      ok('nv: round 3: the week dots are in the This week card, not twice in the hero foot', nvStoryOn() && /nv-week/.test(nvStoryWeek()) && !/nv-week/.test(logHeroFootHTML()) && (labsSet(false), !/nv-week/.test(logHeroFootHTML())));
      labsSet(true);

      // 3. your first week
      localStorage.setItem('dp.onboarded', '1'); tourIdx = -1;
      localStorage.setItem('dp.firstSeen', ago(2));
      localStorage.setItem('dp.entries', JSON.stringify({ [ago(2)]: day(ago(2), { mood: 7 }), [ago(1)]: day(ago(1), { mood: 5 }) }));
      ok('nv: day 3 with two logged days: the first-week card shows', nvFirstWeekShows() === true);
      let fw = nvFirstWeek();
      ok('nv: it counts the days and says what comes next honestly', fw.n === 3 && fw.k === 2 && /1 more logged day/.test(fw.next), JSON.stringify(fw));
      ok('nv: mood faces, oldest first', fw.faces === moodFace(7) + ' ' + moodFace(5), fw.faces);
      localStorage.setItem('dp.entries', JSON.stringify({ [ago(3)]: day(ago(3), { mood: 4 }), [ago(2)]: day(ago(2), { mood: 7, sleepHours: 8 }), [ago(1)]: day(ago(1), { mood: 5, sleepHours: 6 }) }));
      localStorage.setItem('dp.firstSeen', ago(3));
      fw = nvFirstWeek();
      ok('nv: from 3 days it carries the first pattern', fw.ins && fw.ins.kind === 'best' && /best day/i.test(fw.ins.lines[0]) && /links/.test(fw.next), JSON.stringify(fw));
      const fwHtml = nvFirstCardHTML();
      ok('nv: the card shows the day of 7 and a dismiss', /day 4 of 7/.test(fwHtml) && /data-nv-first-x/.test(fwHtml), fwHtml.slice(0, 200));
      localStorage.setItem('dp.firstSeen', ago(8));
      ok('nv: gone after day 7', nvFirstWeekShows() === false);
      localStorage.setItem('dp.firstSeen', ago(3)); localStorage.setItem('dp.nvFirst', T);
      ok('nv: gone once dismissed', nvFirstWeekShows() === false);
      localStorage.removeItem('dp.nvFirst');
      labsSet(false);
      ok('nv: never in the current version', nvFirstWeekShows() === false);
      labsSet(true);
      // the Log's top slot: one card, in the new order
      window.filmCardYM = () => null; window.yrCardY = () => null; window.backGap = () => 0; window.notifAskKind = () => null;
      const lm = freshLandmark(); const fs = freshSeen(); if (lm) { fs[lm.k] = T; localStorage.setItem('dp.freshSeen', JSON.stringify(fs)); }
      localStorage.removeItem('dp.checkin'); localStorage.removeItem('dp.insightSeen');
      const wkDueNow = nvWeekDue();
      ok('nv: the top slot shows the first-week card (not the old first-pattern card)', nudgeCardKind() === (wkDueNow ? 'week' : 'first'), nudgeCardKind());
      ok('nv: nudgeCardHTML renders it', wkDueNow || /nv-first/.test(nudgeCardHTML()));
      labsSet(false);
      ok('nv: switched off, the slot is the old first-pattern card again', nudgeCardKind() === 'insight', nudgeCardKind());
      labsSet(true);
      // dismissing it: gone, the first pattern counts as seen, and nothing else takes the slot today
      const host = document.createElement('div'); host.innerHTML = nvFirstCardHTML(); document.body.appendChild(host);
      host.querySelector('[data-nv-first-x]').click();
      ok('nv: ✕ dismisses the first-week card for good', localStorage.getItem('dp.nvFirst') === T && localStorage.getItem('dp.insightSeen') === T && !host.querySelector('.nv-first'));
      ok('nv: …and no other card takes the slot that day', wkDueNow || nudgeCardKind() === '', nudgeCardKind());
      host.remove(); localStorage.removeItem('dp.nvFirst');

      // 4. your week in one card (pure, on fixed dates: Wed 2026-03-11, weeks from Monday)
      const W = {}, put = (d, o) => { W[d] = day(d, o); };
      put('2026-02-23', { mood: 5 }); put('2026-02-24', { mood: 4 }); put('2026-02-26', { mood: 6 });          // the week before: 5.0
      put('2026-03-02', { mood: 5, habits: { workout: true } }); put('2026-03-03', { mood: 7, habits: { workout: true, reading: true } });
      put('2026-03-05', { mood: 8, habits: { workout: true } }); put('2026-03-07', { mood: 6, sleepHours: 7 });
      put('2026-03-04', { mood: 9, sample: true });                                                          // a sample row is not a log
      const S = nvWeekSummary(W, '2026-03-11');
      ok('nv: week summary: days, mood and the week before', S && S.n === 4 && Math.abs(S.mood - 6.5) < 1e-9 && Math.abs(S.moodPrev - 5) < 1e-9 && S.from === '2026-03-02' && S.to === '2026-03-08', JSON.stringify(S));
      ok('nv: …the best day and the most kept habit', S && S.best === '2026-03-05' && S.bestMood === 8 && S.habit && S.habit.key === 'workout' && S.habit.n === 3, JSON.stringify(S));
      delete W['2026-03-07']; delete W['2026-03-05'];
      ok('nv: under 3 logged days there is no card', nvWeekSummary(W, '2026-03-11') === null);
      // due on the week's first three days only, and once per week
      const pw = addDays(weekStart(T), -7), e4 = {};
      [0, 1, 3].forEach(i => { const d = addDays(pw, i); e4[d] = day(d, { mood: 6 + i }); });
      localStorage.setItem('dp.entries', JSON.stringify(e4));
      localStorage.removeItem('dp.nvWeek');
      ok('nv: the week card is due exactly on the first three days of a week', nvWeekDue() === (wdIndex(T) <= 2), wdIndex(T));
      localStorage.setItem('dp.nvWeek', weekStart(T) + '|' + T);
      ok('nv: …and not again that week once dismissed', nvWeekDue() === false);
      localStorage.removeItem('dp.nvWeek');
      const wc = nvWeekCardHTML();
      ok('nv: the week card: days, mood, best day, a way to the patterns', /Your week/.test(wc) && /3<small>\/7/.test(wc) && /best day/.test(wc) && /data-nv-wk-go/.test(wc), wc.slice(0, 300));
      ok('nv: round 2: the week card is compact: no big button, the pattern line is the link', !/btn-primary/.test(wc) && /class="nv-wpat" data-nv-wk-go/.test(wc) && (wc.match(/class="nv-wt"/g) || []).length <= 4);
      const host2 = document.createElement('div'); host2.innerHTML = wc; document.body.appendChild(host2);
      host2.querySelector('[data-nv-wk-x]').click();
      ok('nv: ✕ on the week card is remembered for this week', (localStorage.getItem('dp.nvWeek') || '').startsWith(weekStart(T) + '|'));
      host2.remove(); localStorage.removeItem('dp.nvWeek');
      labsSet(false);
      ok('nv: the current version never shows it', nvWeekDue() === false);
      labsSet(true);

      // 5. "Log my day" at your usual time
      const U = {}, mk = (i, hm, extra) => { const d = ago(i); U[d] = Object.assign({ mood: 6, habits: {}, fieldAt: { mood: at(d, hm) } }, extra || {}); };
      mk(1, '22:10'); mk(2, '22:20'); mk(3, '22:40'); mk(4, '21:50'); mk(5, '22:05'); mk(6, '22:30');
      ok('nv: usual time = the 75th percentile, rounded up to a quarter hour', nvUsualTime(U, T, {}) === '22:30', nvUsualTime(U, T, {}));
      const rang = {}; [1, 2, 3, 4, 5, 6].forEach(i => { rang[ago(i)] = 22 * 60; });
      ok('nv: logs in the half hour after the reminder rang do not count (it cannot creep later)', nvUsualTime(U, T, rang) === null, nvUsualTime(U, T, rang));
      const U4 = Object.assign({}, U); delete U4[ago(5)]; delete U4[ago(6)];
      ok('nv: fewer than 5 days: nothing learned', nvUsualTime(U4, T, {}) === null);
      const Ub = Object.assign({}, U); Ub[ago(7)] = { mood: 6, habits: {}, fieldAt: { mood: at(ago(6), '08:00') } };   // filled in the next morning
      ok('nv: a day filled in later says nothing about the evening', nvUsualTime(Ub, T, {}) === '22:30');
      const Uh = {}; [1, 2, 3, 4, 5].forEach(i => { const d = ago(i); Uh[d] = { habits: { workout: true }, habitsAt: { workout: at(d, '23:55') } }; });
      ok('nv: habit stamps count, and the time stays before 23:30', nvUsualTime(Uh, T, {}) === '23:30', nvUsualTime(Uh, T, {}));
      const Ua = {}; [1, 2, 3, 4, 5].forEach(i => { const d = ago(i); Ua[d] = { mood: 5, habits: {}, timeSummary: 'x', fieldAt: { timeSummary: at(d, '06:00'), mood: at(d, '20:40') } }; });
      ok('nv: auto-filled fields are not "when you logged"', nvUsualTime(Ua, T, {}) === '20:45', nvUsualTime(Ua, T, {}));
      localStorage.setItem('dp.entries', JSON.stringify(U));
      localStorage.setItem('dp.reminders', JSON.stringify([{ id: 'r1', time: '21:00', label: 'Log my day', enabled: true, mode: 'notify' }]));
      localStorage.removeItem('dp.nvRang');
      ok('nv: nudgeInput uses the learned time', nudgeInput().logTime === '22:30', nudgeInput().logTime);
      ok('nv: …and knows this person logs no sleep', nudgeInput().noSleep === true);
      ok('nv: so the early reminders promise no sleep insight', /comparing your days/.test(logReminderCopy(ago(-1), { logDays: 2, noSleep: true }).b));
      localStorage.setItem('dp.nvRemAuto', '0');
      ok('nv: the switch in Settings ▸ Reminders keeps the set time', nudgeInput().logTime === '21:00');
      localStorage.removeItem('dp.nvRemAuto');
      labsSet(false);
      const o0 = nudgeInput();
      ok('nv: the current version: the set time, and the old copy', o0.logTime === '21:00' && !('noSleep' in o0) && /sleep shapes your mood/.test(logReminderCopy(ago(-1), { logDays: 2 }).b));
      labsSet(true);
      const plan = nudgePlan(Object.assign(nudgeInput(), { loggedToday: false, now: at(T, '00:01') }));
      ok('nv: still at most one log notification a day', new Set(plan.map(n => n.day)).size === plan.length);
      nvNoteRang(plan);
      const rg = nvRang();
      ok('nv: each reminder\'s due minute is kept for the prompted-log rule', rg[T] === 22 * 60 + 30 && Object.keys(rg).length === plan.filter(n => n.id >= LOGREM_ID && n.id < LOGREM_ID + 7).length, JSON.stringify(rg));
      localStorage.setItem('dp.nvRang', JSON.stringify({ [ago(40)]: 1260 })); nvNoteRang([]);
      ok('nv: …and older than 30 days dropped', !(ago(40) in nvRang()));

      // honest patterns
      const fall = i => Math.min(10, 2 + Math.round(i * 0.6));   // newer days lower: a falling mood
      const P = {}; for (let i = 1; i <= 7; i++) P[ago(i)] = { mood: fall(i), habits: {} };
      localStorage.setItem('dp.entries', JSON.stringify(P));
      labsSet(false);
      const p0 = computePatterns().map(p => p.head + ' ' + p.sub).join(' | ');
      ok('patterns, switch off too: no blind spot from days before the first log', !/blind spot/.test(p0), p0);
      labsSet(true);
      const p1 = computePatterns().map(p => p.head + ' ' + p.sub).join(' | ');
      ok('nv: no blind spot from days before the first log', !/blind spot/.test(p1), p1);
      ok('nv: no mood trend from 7 days', !/trending/.test(p1), p1);
      ok('nv: no "streak" in any pattern line', !/streak/i.test(p1));
      for (let i = 8; i <= 12; i++) P[ago(i)] = { mood: fall(i), habits: {} };
      localStorage.setItem('dp.entries', JSON.stringify(P));
      const p2 = computePatterns().map(p => p.head + ' ' + p.sub).join(' | ');
      ok('nv: with 10+ days the trend comes back, with the real span', /trending down/.test(p2) && /last 12 days with a mood/.test(p2), p2);

      // round 2: a trend or a habit link must be bigger than its noise (two standard errors)
      ok('nv: nvSlopeSE on a perfect line is 0, on a known case 0.3', nvSlopeSE([1, 2, 3, 4, 5], [0, 1, 2, 3, 4]) === 0 && Math.abs(nvSlopeSE([1, 3, 2, 4, 3], [0, 1, 2, 3, 4]) - 0.3) < 1e-9);
      ok('nv: nvSlopeSE needs 5 points and a spread of days', nvSlopeSE([1, 2, 3, 4], [0, 1, 2, 3]) === null && nvSlopeSE([1, 2, 3, 4, 5], [2, 2, 2, 2, 2]) === null);
      ok('nv: nvBeatsNoise: two standard errors, and nothing from a missing one', nvBeatsNoise(0.6, 0.3) && !nvBeatsNoise(0.5, 0.3) && !nvBeatsNoise(-0.5, 0.3) && nvBeatsNoise(-0.6, 0.3) && !nvBeatsNoise(1, null) && !nvBeatsNoise(NaN, 0.1));
      const zig = [5, 8, 4, 7, 6, 9, 5, 8, 4, 7, 6, 9, 5, 8], Z = {};   // 14 days that go up and down, no trend
      zig.forEach((m, i) => { Z[ago(14 - i)] = { mood: m, habits: {} }; });
      localStorage.setItem('dp.entries', JSON.stringify(Z));
      labsSet(false);
      const z0 = computePatterns().map(p => p.head).join(' | ');
      ok('patterns, switch off too: no trend read into 14 days of ups and downs', !/trending/.test(z0), z0);
      labsSet(true);
      const z1 = computePatterns().map(p => p.head).join(' | ');
      ok('nv: the new version does not: +0.6/week is inside the noise (±1.6)', !/trending/.test(z1), z1);
      const H = {}, onM = [6, 4, 5], offM = [7, 5, 6, 8];   // workout on 3 days vs off on 4: −1.5, noise ±2.1
      onM.forEach((m, i) => { H[ago(1 + i)] = { mood: m, habits: { workout: true } }; });
      offM.forEach((m, i) => { H[ago(4 + i)] = { mood: m, habits: { workout: false } }; });
      localStorage.setItem('dp.entries', JSON.stringify(H));
      labsSet(false);
      const h0 = computePatterns().map(p => p.head).join(' | ');
      ok('patterns, switch off too: no "1.5 lower on Workout days" from 3 days against 4', !/1\.5 lower on .*Workout/.test(h0), h0);
      labsSet(true);
      const h1 = computePatterns().map(p => p.head).join(' | ');
      ok('nv: the new version holds it back', !/lower on|higher on/.test(h1), h1);
      [8, 9, 8, 9].forEach((m, i) => { H[ago(1 + i)] = { mood: m, habits: { workout: true } }; });
      [3, 4, 3, 4].forEach((m, i) => { H[ago(5 + i)] = { mood: m, habits: { workout: false } }; });
      localStorage.setItem('dp.entries', JSON.stringify(H));
      const h2 = computePatterns().map(p => p.head).join(' | ');
      ok('nv: …but a clear one (+5 on 4 days against 4) still shows', /mood runs 5\.0 higher on Workout/.test(h2), h2);
      const W7 = {}; for (let i = 1; i <= 7; i++) W7[ago(i)] = { mood: 6, habits: {} };
      localStorage.setItem('dp.entries', JSON.stringify(W7));
      ok('patterns: a week of moods and nothing else: the card says what is missing, and does not ask for a week again', /^7 days logged\. To show what goes with/.test(nvPatternsEmpty()) && !/Log about a week/.test(nvPatternsEmpty()), nvPatternsEmpty());
      Object.keys(W7).forEach(d => { W7[d].sleepHours = 7; }); localStorage.setItem('dp.entries', JSON.stringify(W7));
      ok('nv: a week logged and no pattern: the empty card says why, not "log about a week"', /^7 days logged, and nothing stands out/.test(nvPatternsEmpty()) && !/Log about a week/.test(nvPatternsEmpty()));
      delete W7[ago(1)]; delete W7[ago(2)]; localStorage.setItem('dp.entries', JSON.stringify(W7));
      ok('nv: …under a week it still asks for about a week', /^Log about a week/.test(nvPatternsEmpty()));

      // screens with the switch on: Log, Settings, Stats
      localStorage.setItem('dp.entries', JSON.stringify({ [ago(1)]: day(ago(1), { mood: 8 }) }));
      show('today'); openToday();
      let html = document.getElementById('s-today').innerHTML;
      ok('nv: the Log renders: the logged ring, the week dots, no percentage', /nv-ring/.test(html) && /nv-week/.test(html) && !/% of today logged/.test(html));
      draft.mood = 6; autosaveDraft(); flushAutosave(); renderToday();
      html = document.getElementById('s-today').innerHTML;
      ok('nv: …after a mood tap: "Today logged" and today\'s dot', /Today logged/.test(html) && /class="nv-day t on m"/.test(html), (html.match(/class="nv-day t[^"]*"/) || [''])[0]);
      // round 2: Sleep / Deep work never logged → "+" chips; the chip opens the same editor
      ok('nv: never-logged Sleep is a "+ Sleep" chip, not an empty tile', /class="nv-chip[^"]*" data-gl="sleepHours"/.test(html) && !/class="gl-tile[^"]*" data-gl="sleepHours"/.test(html) && /class="lhero[^"]*no-tiles/.test(html));
      document.querySelector('.nv-chip[data-gl="sleepHours"]').click();
      ok('nv: …and tapping it opens the sleep editor', !!document.querySelector('.gl-edit[data-gl-for="sleepHours"]') && document.querySelector('.nv-chip[data-gl="sleepHours"]').classList.contains('on'));
      _glanceOpen = null;
      ok('nv: nvTileUsed looks back 14 days, and a 0 is not a value', nvTileUsed({ [ago(14)]: { sleepHours: 7 } }, 'sleepHours', T) && !nvTileUsed({ [ago(15)]: { sleepHours: 7 } }, 'sleepHours', T) && !nvTileUsed({ [ago(2)]: { sleepHours: 0 } }, 'sleepHours', T));
      const withSleep = JSON.parse(localStorage.getItem('dp.entries')); withSleep[ago(3)] = day(ago(3), { sleepHours: 7 });
      localStorage.setItem('dp.entries', JSON.stringify(withSleep)); renderToday();
      html = document.getElementById('s-today').innerHTML;
      ok('nv: sleep logged 3 days ago → the Sleep tile is back (Deep work stays a chip)', /class="gl-tile[^"]*" data-gl="sleepHours"/.test(html) && /class="nv-chip[^"]*" data-gl="deepWorkHours"/.test(html));
      settingsPage = null; show('settings');
      html = document.getElementById('s-settings').innerHTML;
      ok('nv: Settings has a Labs row that reads On', /Labs/.test(html) && /Try the new version/.test(html) && /id="set-labs"[^>]*aria-checked="true"/.test(html));
      document.getElementById('set-labs').click();
      ok('nv: tapping it switches back to the current version', labsNew() === false && /id="set-labs"[^>]*aria-checked="false"/.test(document.getElementById('s-settings').innerHTML));
      show('today');
      html = document.getElementById('s-today').innerHTML;
      ok('nv: …and the Log is the current one again, nothing lost', /% of today logged/.test(html) && !/nv-week/.test(html) && DB.entry(T) && DB.entry(T).mood === 6 && DB.entry(ago(1)).mood === 8);
      ok('nv: …with both Sleep and Deep work tiles', /class="gl-tile[^"]*" data-gl="sleepHours"/.test(html) && !/nv-chip/.test(html));
      show('settings'); document.getElementById('set-labs').click();
      ok('nv: and on again', labsNew() === true);
      settingsPage = 'reminders'; renderSettings();
      ok('nv: Settings ▸ Reminders explains the usual time, with its own switch', /At my usual time/.test(document.getElementById('s-settings').innerHTML) && !!document.querySelector('[data-nv-remauto]'));
      labsSet(false); renderSettings();
      ok('nv: …which the current version does not have', !/At my usual time/.test(document.getElementById('s-settings').innerHTML));
      labsSet(true); settingsPage = null;
      dashTab = 'overview'; show('dash');
      ok('nv: Stats ▸ Overview renders with it on', /Your patterns|patterns/i.test(document.getElementById('s-dash').innerHTML));

      // round 2: the first-week milestones (3, 5) are a toast in the new version; 7+ still celebrate
      const msOnNow = () => { const m = document.getElementById('milestone'); return !!(m && m.classList.contains('on')); };
      const msOff = () => { const m = document.getElementById('milestone'); if (m) m.classList.remove('on'); _rateArm = false; };
      const run = n => { const o = {}; for (let i = 0; i < n; i++) o[ago(i)] = day(ago(i), { mood: 7 }); return o; };
      msOff(); ['dp.milestones', 'dp.celeb'].forEach(k => localStorage.removeItem(k));
      localStorage.setItem('dp.entries', JSON.stringify(run(3)));
      checkStreakMilestone();
      ok('nv: 3 days in a row is a toast, not a full-screen popup', loggedStreak() === 3 && !msOnNow());
      ok('nv: …still recorded as shown (never re-fires) and the day\'s one celebration is not spent',
        Object.keys(safeParse(localStorage.getItem('dp.milestones'), {})).length === 1 && !celebSpent());
      localStorage.setItem('dp.entries', JSON.stringify(run(7))); localStorage.removeItem('dp.celeb');
      checkStreakMilestone();
      ok('nv: 7 days in a row still gets the celebration', loggedStreak() === 7 && msOnNow());
      msOff();
      const run7 = Object.keys(safeParse(localStorage.getItem('dp.milestones'), {})).filter(k => k.startsWith('7:'));
      ok('Streak: the key names the first day of the run', run7.length === 1 && run7[0] === '7:' + ago(6), run7);
      // the next morning, before today holds anything: the same run, so no second celebration
      { const o = {}; for (let i = 1; i <= 7; i++) o[ago(i)] = day(ago(i), { mood: 7 }); localStorage.setItem('dp.entries', JSON.stringify(o)); localStorage.setItem('dp.milestones', JSON.stringify({ ['7:' + ago(7)]: 1 })); localStorage.removeItem('dp.celeb'); }
      checkStreakMilestone();
      ok('Streak: an empty today does not celebrate yesterday\'s run again', loggedStreak() === 7 && !msOnNow() && Object.keys(safeParse(localStorage.getItem('dp.milestones'), {})).length === 1);
      msOff();
      ok('nv: quiet only under 7', nvQuietMilestone(3) && nvQuietMilestone(5) && !nvQuietMilestone(7) && !nvQuietMilestone(10));
      labsSet(false);
      ok('nv: the current version keeps its 3-day popup', !nvQuietMilestone(3));
      labsSet(true);

      // round 3: the story look (today's colour, one-tap faces, swipeable cards)
      const buckets = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(nvFaceOf).join();
      ok('nv: nvFaceOf puts a 1-10 mood on one of five faces', buckets === '1,1,3,3,5,5,7,7,9,9', buckets);
      ok('nv: …and no face for no mood', [null, undefined, '', 0, 'x'].every(v => nvFaceOf(v) === null));
      ok('nv: before a mood, today\'s colour follows the hour (4 colours)', nvHourColor(6) === nvHourColor(10) && nvHourColor(11) === nvHourColor(16) && nvHourColor(17) === nvHourColor(20) && nvHourColor(21) === nvHourColor(3) && new Set([6, 12, 18, 23].map(nvHourColor)).size === 4);
      ok('nv: nvPatternPick: -1 with none, else one of the top three, the same all day', nvPatternPick(0, T) === -1 && [1, 2, 5].every(n => { const i = nvPatternPick(n, T); return i >= 0 && i < Math.min(3, n) && i === nvPatternPick(n, T); }) && nvPatternPick(1, T) === 0);
      ok('nv: the bar colour follows light or dark', nvBarColor('light') === '#f5f3ee' && nvBarColor('navy') === '#0e0f13' && nvBarColor('black') === '#000000');
      labsSet(false);
      const offCls = document.documentElement.classList.contains('nv');
      labsSet(true);
      ok('nv: the switch puts class "nv" on <html>; off takes it away', !offCls && document.documentElement.classList.contains('nv'));
      const E3 = {}; for (let i = 1; i <= 3; i++) E3[ago(i)] = day(ago(i), { mood: 5, journal: 'a calm walk' });
      localStorage.setItem('dp.entries', JSON.stringify(E3)); show('today'); openToday();
      const hero3 = document.querySelector('#s-today .lhero');
      ok('nv: the Log hero: five faces, none chosen yet', !!hero3 && hero3.classList.contains('nv-hero') && hero3.querySelectorAll('.nv-face[data-nvq]').length === 5 && !hero3.querySelector('.nv-face.on'));
      ok('nv: the story strip: yesterday, an insight, this week', document.querySelectorAll('#s-today .nv-story .nv-sc').length === 3 && !!document.querySelector('#s-today .nv-sc-y.tint') && !!document.querySelector('#s-today .nv-sc-w'));
      const yTxt = (document.querySelector('#s-today .nv-sc-y') || {}).textContent || '';
      ok('nv: yesterday reads in words: how it felt and its line', /Felt okay/.test(yTxt) && /a calm walk/.test(yTxt), yTxt.slice(0, 160));
      ok('nv: no guilt copy on the cards', !/miss|lost|broke|don.t lose|hurry/i.test(document.querySelector('#s-today .nv-story').textContent));
      document.querySelector('#s-today .nv-face[data-nvq="7"]').click();
      const f7 = document.querySelector('#s-today .nv-face[data-nvq="7"]');
      ok('nv: one face tap sets the mood and marks that face', draft.mood === 7 && f7.classList.contains('on') && f7.getAttribute('aria-checked') === 'true');
      flushAutosave();
      ok('nv: …and the day is saved', !!DB.entry(T) && DB.entry(T).mood === 7);
      ok('nv: today\'s colour is now the mood\'s', nvDayColor(T) === moodColor(7));
      draft.mood = 8; f7.click();
      ok('nv: tapping the face that holds a finer mood keeps it (8 stays 8)', draft.mood === 8);
      flushAutosave();
      ok('nv: Settings ▸ Style says the new version has its own look', /nv-style-note/.test(cfgSectionHTML('theme')));
      labsSet(false);
      ok('nv: …the current version keeps the style picker, no note', !/nv-style-note/.test(cfgSectionHTML('theme')));
      show('today');
      ok('nv: switched off: no faces, no story, the entry kept', !document.querySelector('#s-today .nv-faces') && !document.querySelector('#s-today .nv-story') && DB.entry(T).mood === 8);
      labsSet(true);
    } catch (e) { fail++; R.push('FAIL new version tests threw: ' + (e && e.stack || e)); }
    finally {
      Object.keys(stubs).forEach(k => { window[k] = stubs[k]; });
      KEYS.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
      logDate = ld; draft = dr; trackedInfo = ti; tourIdx = tIdx; settingsPage = null; dashTab = 'overview';
      reloadCfg(); show('today');
    }
  })();

  /* ---------- Band data (Play build 127, 2026-12-10): native fields → store, stages, recovery,
     patterns' honesty floor, and where it shows ---------- */
  (function bandTests() {
    const KEYS = ['dp.health', 'dp.entries', 'dp.settings'];
    const snap = {}; KEYS.forEach(k => { snap[k] = localStorage.getItem(k); });
    const capSnap = window.Capacitor, spSnap = settingsPage, dtSnap = dashTab, drSnap = dashRange;
    try {
      // -- native reading → store fields
      const ex0 = healthExtraFields(null, {});
      ok('band: no reading, nothing switched on → every extra key present and null', HEALTH_EXTRA_KEYS.every(k => k in ex0 && ex0[k] === null));
      const raw = { restingHeartRate: 57.6, hrvRmssdMs: 48.26, spo2Pct: 96.44, respiratoryRate: 14.27, skinTempDeltaC: -0.234, activeCaloriesKcal: 512.7, vo2Max: 44.06,
        sleepDeepMin: 62, sleepLightMin: 221, sleepRemMin: 95, sleepAwakeMin: 18 };
      const exOff = healthExtraFields(raw, { band: false, sleep: true });
      ok('band: the switch off stores no band number, but the night\'s stages still come with sleep',
        BAND_TYPES.every(t => exOff[t.f] === null) && exOff.slDeep === 62 && exOff.slLight === 221 && exOff.slRem === 95 && exOff.slAwake === 18, exOff);
      const exOn = healthExtraFields(raw, { band: true, sleep: false });
      ok('band: switched on, each number is kept, rounded to what the band can tell',
        exOn.rhr === 58 && exOn.hrv === 48.3 && exOn.spo2 === 96.4 && exOn.resp === 14.3 && exOn.skinT === -0.23 && exOn.akcal === 513 && exOn.vo2 === 44.1, exOn);
      ok('band: sleep off → no stages', HEALTH_STAGE_KEYS.every(k => exOn[k] === null));
      const bad = healthExtraFields({ restingHeartRate: 300, hrvRmssdMs: 0, spo2Pct: 120, respiratoryRate: 'x', skinTempDeltaC: 12, activeCaloriesKcal: -5, vo2Max: NaN }, { band: true });
      ok('band: a reading that cannot be true is no reading', BAND_TYPES.every(t => bad[t.f] === null), bad);
      // -- build 131: any brand's body temperature, scale, blood pressure, floors; resting HR worked out
      const ex131 = healthExtraFields({ bodyTempC: 36.567, weightKg: 71.26, bodyFatPct: 18.44, bpSys: 121.6, bpDia: 79.2, floors: 12.4, restingHeartRate: 61, restingHeartRateEst: true }, { band: true });
      ok('band 131: body temperature, weight, body fat, blood pressure and floors are kept, rounded',
        ex131.bodyT === 36.57 && ex131.wt === 71.3 && ex131.fat === 18.4 && ex131.bpSys === 122 && ex131.bpDia === 79 && ex131.fl === 12 && ex131.rhr === 61 && ex131.rhrEst === 1, ex131);
      ok('band 131: a resting heart rate an app wrote is not marked as worked out', healthExtraFields({ restingHeartRate: 61 }, { band: true }).rhrEst === 0);
      const bad131 = healthExtraFields({ bodyTempC: 50, weightKg: 0, bodyFatPct: 95, bpSys: 80, bpDia: 90, floors: -1 }, { band: true });
      ok('band 131: impossible readings (and diastolic above systolic) are no reading',
        ['bodyT', 'wt', 'fat', 'bpSys', 'bpDia', 'fl', 'rhrEst'].every(k => bad131[k] === null), bad131);
      ok('band 131: the switch off stores none of them', ['bodyT', 'wt', 'fat', 'bpSys', 'bpDia', 'fl', 'rhrEst'].every(k => healthExtraFields({ bodyTempC: 36.5, weightKg: 70, bpSys: 120, bpDia: 80 }, { band: false })[k] === null));
      { const hsSnap = localStorage.getItem('dp.health');
        localStorage.setItem('dp.health', JSON.stringify({ [todayStr()]: { steps: 100, spo2: 97, bpSys: 120, bpDia: 80 } }));
        const sends = bandSendsHTML(BAND_TYPES);
        ok('band 131: Settings says what YOUR device sends and what it does not', /sends: Blood oxygen, blood pressure</.test(sends) && /Not sent by your device: resting heart rate, HRV/.test(sends), sends);
        localStorage.setItem('dp.health', JSON.stringify({}));
        ok('band 131: no readings at all → no device line', bandSendsHTML(BAND_TYPES) === '');
        if (hsSnap == null) localStorage.removeItem('dp.health'); else localStorage.setItem('dp.health', hsSnap); }
      { // deep insights (12 Dec): joins phone + body + mood; honesty floors
        const T = '2026-03-31', hs = {}, apps = {}, ents = {};
        const hr = (late) => { const h = new Array(24).fill(0); h[23] = late; return h.map(m => ST_HC[m]).join(''); };
        for (let i = 1; i <= 30; i++) { const d = addDays(T, -i), lateN = i % 2 === 0;
          apps[d] = { t: 3600, a: { 'com.instagram.android': [1800, 40] }, h: hr(lateN ? 50 : 0), u: 80, f: 7 * 60, l: 23 * 60 };
          hs[addDays(d, 1)] = Object.assign(hs[addDays(d, 1)] || {}, { sleepMin: lateN ? 380 + (i % 3) : 450 + (i % 3), rhr: 58 });
          ents[addDays(d, 1)] = { mood: lateN ? 5 + (i % 2) * 0.2 : 7 + (i % 2) * 0.2 }; }
        hs[T].rhr = 66; hs[addDays(T, -1)].rhr = 65;
        const di = deepInsights(hs, apps, ents, T), heads = di.map(x => x.head).join(' | ');
        ok('deep: late-night phone → shorter sleep, found and sized', /1h\s?1\dm less sleep after late-night phone use/.test(heads), heads);
        ok('deep: next-day mood after late nights', /Mood drops 2\.\d the day after a late phone night/.test(heads), heads);
        ok('deep: resting heart rate up 2 days → alert first', di[0] && /Resting heart rate up 7 bpm for 2 days/.test(di[0].head), di[0]);
        ok('deep: unlock rate and most-opened app', /unlock your phone every \d+ minutes/.test(heads) && /times a day/.test(heads), heads);
        ok('deep: nothing to say without data', deepInsights({}, {}, {}, T).length === 0);
        const few = {}; Object.keys(apps).slice(0, 6).forEach(d => { few[d] = apps[d]; });
        ok('deep: under the floor (too few nights) → no late-night claim', !deepInsights(hs, few, ents, T).some(x => /Late-night/.test(x.head)));
      }
      /* Lens (Stats ▸ Lens): 120 made-up days. Sleep drives mood, the "walk" habit lifts it, the last
         30 days sleep more, Saturdays are long sleeps. */
      { const T = '2026-06-30', ents = {}, hs = {}, apps = {}; let sd = 3;
        const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
        for (let i = 0; i < 120; i++) {
          const d = addDays(T, -i), sat = new Date(d + 'T12:00:00').getDay() === 6, recent = i < 30;
          const sleep = 6 + (recent ? 1 : 0) + (sat ? 1.5 : 0) + r() * 1.5, walk = r() < 0.4;
          ents[d] = { date: d, mood: Math.min(10, Math.max(1, Math.round(sleep - 2 + (walk ? 1.5 : 0) + r() * 2))), energy: 5 + Math.round(r() * 3), sleepHours: Math.round(sleep * 2) / 2, deepWorkHours: Math.round(r() * 8) / 2, habits: { lensWalk: walk, lensRead: r() < 0.6 } };
          hs[d] = { steps: 3000 + Math.round(r() * 9000), rhr: 60 + Math.round(r() * 6) };
          apps[d] = { t: 7200 + Math.round(r() * 12000), a: { 'com.whatsapp': [3600 + Math.round(r() * 600), 20, 0], 'com.instagram.android': [1800, 12, 0], 'org.mozilla.firefox': [600, 3, 0] } };
        }
        const days = lensDays(ents, hs, apps, ['lensWalk', 'lensRead'], T, 365);
        ok('lens: one row per logged day, Log + band + phone merged', days.length === 120 && days[119].d === T && days[0].steps != null && days[0].screen != null && days[0].habits != null);
        const heat = lensWeekHeat(days);
        ok('lens: the week heatmap has a row per metric and a cell per weekday', (heat.match(/<rect/g) || []).length === 7 * 8 && /Sleep/.test(heat), (heat.match(/<rect/g) || []).length);
        ok('lens: …and names the standout (Saturday sleep)', /Saturdays<\/b>: sleep/.test(heat), (heat.match(/lens-say">(.*?)<\/div>/) || [])[1]);
        const sh = lensShift(days, T);
        ok('lens: then-and-now draws every metric with 30 + 30 days', (sh.match(/class="lens-lab"/g) || []).length === 8);
        ok('lens: …sleep went up and is drawn as better (teal)', /Sleep<\/text>(?:(?!lens-lab).)*#2dbea5/s.test(sh));
        const ch = lensChance(days);
        ok('lens: chance of a good day: sleep moves the odds the most', /<b>Sleep<\/b> moves your odds the most/.test(ch), (ch.match(/lens-say">(.*?)<\/div>/) || [])[1]);
        const hm = lensHabitMap(days, ents, [{ key: 'lensWalk', label: 'Walk' }, { key: 'lensRead', label: 'Read' }]);
        ok('lens: the habit map has a bubble per habit and names the mood lifter', (hm.match(/<circle/g) || []).length === 2 && /days with <b>Walk<\/b>/.test(hm));
        const rd = lensRidge(days);
        ok('lens: the mood ridgeline draws one hump per month (up to 6)', (rd.match(/class="lens-ridge"/g) || []).length >= 3 && (rd.match(/class="lens-ridge"/g) || []).length <= 6);
        ok('lens: too little data → no chart, never a broken one', lensWeekHeat(days.slice(-5)) === '' && lensChance(days.slice(-10)) === '' && lensHabitMap(days.slice(-3), ents, [{ key: 'lensWalk' }]) === '' && lensRidge([]) === '');
        const defs = [{ k: 'h_hrv', src: 'h', key: 'hrv', l: 'HRV', f: v => String(Math.round(v)) }, { k: 'x_spend', src: 'x', key: 'spend', l: 'Money spent', f: v => String(Math.round(v)), low: true }, { k: 'words', src: 'e', key: 'journal', l: 'Journal words', f: v => String(v), words: true }];
        const hs2 = {}, ext = { spend: {} }; Object.keys(hs).forEach((d, i) => { hs2[d] = Object.assign({ hrv: 40 + (i % 9) }, hs[d]); if (i % 3 === 0) ext.spend[d] = 100 + i; });
        Object.keys(ents).slice(0, 12).forEach(d => { ents[d].journal = 'one two three'; });
        const all = lensAddExtra(lensDays(ents, hs2, apps, ['lensWalk', 'lensRead'], T, 365), ents, hs2, apps, ext, defs, T, 365);
        ok('lens: every other store adds its own number to the day (band HRV, money, journal words)', all.some(r => r.h_hrv != null) && all.some(r => r.x_spend != null) && all.some(r => r.words === 3));
        const ev = lensAll(all, defs, T);
        ok('lens: "Everything you track" draws a card per number with data', (ev.match(/lens-all-c/g) || []).length === 8 + 3 && /Money spent/.test(ev) && /HRV/.test(ev), (ev.match(/lens-all-c/g) || []).length);
        ok('lens: chance of a good day weighs every number, not only six', /HRV|Money spent|Journal words|Sleep/.test(lensChance(all, defs)));
        ok('lens: screen time is read in minutes (dp.apps keeps seconds)', days.every(x => x.screen == null || (x.screen >= 120 && x.screen <= 320)), days.slice(-3).map(x => x.screen));
        const boxes = lensTreeLayout([{ v: 50 }, { v: 30 }, { v: 15 }, { v: 5 }], 0, 0, 340, 220);
        ok('lens: treemap boxes fill the frame, each as big as its share', boxes.length === 4 && Math.abs(boxes.reduce((t, b) => t + b.w * b.h, 0) - 340 * 220) < 1 && Math.abs(boxes[0].w * boxes[0].h / (340 * 220) - 0.5) < 0.01);
        const stt = lensScreenTree(apps, T);
        ok('lens: screen-time treemap: one box per app, biggest named', (stt.match(/<rect/g) || []).length === 3 && /Biggest: <b>[^<]*<\/b>, 6\d%/.test(stt), (stt.match(/lens-say">(.*?)<\/div>/) || [])[1]);
        ok('lens: a label is escaped', !/<script/.test(lensHabitMap(days, ents, [{ key: 'lensWalk', label: '<script>x' }, { key: 'lensRead', label: 'R' }])));
      }
      /* Recurring thoughts (Stats ▸ Lens): phrases that come back in the journal, counted in days. */
      { const T = '2026-06-30', mk = (n, f) => { const e = {}; for (let i = 0; i < n; i++) { const d = addDays(T, -i), r = f(i); if (r) e[d] = r; } return e; };
        const topics = ['Rain and tea', 'Bought shoes', 'Cricket with Arun', 'Fixed the bicycle', 'Movie at the mall', 'Long bus ride', 'Paid the rent', 'Garden looks lovely'];
        const ents = mk(24, i => ({ mood: i % 4 === 0 ? 4 : 7, journal: topics[i % 8] + '. ' + (i % 4 === 0 ? (i % 8 ? "I can’t sleep again, the deadline is close" : "Can't sleep. Deadlines everywhere!") : 'Nothing else') }));
        const r = rtFind(ents, T), by = k => r.items.find(x => x.key === k);
        ok('thoughts: "can\'t sleep" is found, both apostrophes as one', !!by("can't sleep") && by("can't sleep").days.length === 6, r.items.map(x => [x.key, x.days.length]));
        ok('thoughts: deadline and deadlines are one thought', !!by('deadline') && by('deadline').days.length === 6, r.items.map(x => x.key));
        ok('thoughts: mood on those days next to the others', by('deadline').mood && by('deadline').mood.on === 4 && by('deadline').mood.off === 7, by('deadline'));
        ok('thoughts: something on 3 days is in, grammar words never are', r.items.every(x => x.days.length >= 3 && !/^(the|and|again|with)$/.test(x.key)), r.items.map(x => x.key));
        ok('thoughts: counted in days, not mentions', rtFind(mk(10, i => ({ journal: i === 0 ? 'visa visa visa visa' : topics[i % 8] })), T).items.every(x => x.key !== 'visa'));
        ok('thoughts: under 8 written days it claims nothing and says how far you are', rtFind(mk(5, () => ({ journal: 'exam stress' })), T).items.length === 0 && /5 of 8/.test(rtHTML(mk(5, () => ({ journal: 'exam stress' })), T)));
        ok('thoughts: no journal, no card', rtHTML(mk(20, () => ({ mood: 6 })), T) === '');
        const long = rtFind(mk(20, i => ({ journal: i % 4 ? topics[i % 8] : 'Fight with my brother about money' })), T).items.map(x => x.key);
        ok('thoughts: a phrase and its parts make one row, the longest', long.filter(k => /fight|brother|money/.test(k)).length === 1, long);
        ok('thoughts: a phrase never jumps a sentence, a line or a #tag', ![...rtGrams('Saw Priya. Exam over\nMoney gone #work stress').keys()].some(k => /priya exam|over money|gone stress|work/.test(k)), [...rtGrams('Saw Priya. Exam over\nMoney gone #work stress').keys()]);
        ok('thoughts: headings, imports and links are not thoughts', [...rtGrams("Grateful for:\n1. \nBest moment today: coffee\n\nActivities: gym, chess\n\nFrom my old sheets: Water 3 litres\n\nhttps://example.com/abc").keys()].join() === 'coffee', [...rtGrams("Grateful for:\n1. \nBest moment today: coffee\n\nActivities: gym, chess\n\nFrom my old sheets: Water 3 litres\n\nhttps://example.com/abc").keys()]);
        ok('thoughts: a clock time is not a heading', rtGrams('Woke at 7:30 with fever').has('fever'));
        ok('thoughts: a word on most days is a habit of writing, not a thought', !rtFind(mk(20, i => ({ journal: 'machan ' + topics[i % 8] })), T).items.some(x => x.key === 'machan'));
        ok('thoughts: Tamil and Hindi words are whole words', rtGrams('அம்மா பேசினாள்').has('அம்மா') && rtGrams('परीक्षा कल है').has('परीक्षा'));
        const dark = mk(12, i => ({ journal: i % 3 ? topics[i % 8] : 'I want to die, exam results' })), dr = rtFind(dark, T);
        ok('thoughts: a crisis phrase is never a statistic; the card points to Lift', dr.hard && !dr.items.some(x => rtHard(x.say) || /\bdie\b/.test(x.key)) && /data-lift-open/.test(rtHTML(dark, T)), dr.items.map(x => x.key));
        ok('thoughts: everyday talk is not a crisis', !['this traffic is killing me slowly', 'I could die laughing', 'dead tired', 'end of my exams', 'cut my hair'].some(rtHard));
        ok('thoughts: sample days are left out', rtHTML(mk(20, () => ({ journal: 'exam stress', sample: true })), T) === '');
        ok('thoughts: what you wrote is escaped', !/<img/.test(rtHTML(mk(20, i => ({ journal: i % 3 ? topics[i % 8] : 'boss <img src=x> shouting' })), T)));
        // the page a row opens finds the same days
        const keepE = localStorage.getItem('dp.entries'), now = todayStr(), live = {};
        for (let i = 0; i < 24; i++) live[addDays(now, -i)] = { mood: i % 4 === 0 ? 4 : 7, journal: i % 8 === 0 ? 'Again the Deadlines' : i % 4 === 0 ? 'Deadlines, one more time' : topics[i % 8] };
        DB.saveEntries(live);
        const lf = rtFind(DB.entriesRO(), now).items.find(x => x.key === 'deadline'), pg = tagThread('deadline');
        ok('thoughts: its page finds the same days, and says it the way you wrote it', lf && pg.n === lf.days.length && pg.label === '“Deadlines”' && pg.mood.ok && pg.mood.with === 4, [lf, pg.n, pg.label, pg.mood]);
        ok('thoughts: …with the words around it, and a search that finds them', /Again the Deadlines/.test(pg.recent[0].text) && pg.find === 'Deadlines');
        ok('thoughts: a #tag page is unchanged', tagThread('#none').label === '#none' && tagThread('#none').find === '#none');
        /* Fits / Not me, what helped, and what was around it */
        { const K = ['dp.thoughts', 'dp.listAt', 'dp.listDel', 'dp.apps', 'dp.appmeta', 'dp.docs', 'dp.settings'], sn = {}; K.forEach(k => { sn[k] = localStorage.getItem(k); });
          try {
            localStorage.removeItem('dp.thoughts'); localStorage.removeItem('dp.docs');
            ok('mine: both ways to answer sync and are in the backup', LIST_SYNC.includes('thoughts') && BACKUP_KEYS.includes('thoughts') && Array.isArray(syncState(1).thoughts));
            const ks = m => rtFind(live, now, m).items.map(x => x.key), first = ks({});
            ok('mine: Not me leaves a thought out, Fits puts it first', first.includes('deadline') && !ks({ deadline: -1 }).includes('deadline') && ks({ [first[first.length - 1]]: 1 })[0] === first[first.length - 1], first);
            const two = mk(20, i => ({ journal: i % 4 ? topics[i % 8] : i % 8 ? 'call with manager' : 'with manager again' })), t2 = rtFind(two, T).items.map(x => x.key).filter(k => /manager/.test(k));
            ok('mine: hiding a phrase does not bring up its other half', t2.length === 1 && !rtFind(two, T, { [t2[0]]: -1 }).items.some(x => /manager/.test(x.key)), t2);
            rtFit('deadline', 'Deadlines', -1);
            ok('mine: the card lists what is hidden, with a way back', /1 marked Not me/.test(rtHTML(live, now)) && /data-rt-unhide="deadline"/.test(rtHTML(live, now)) && !/data-th-open="deadline"/.test(rtHTML(live, now)));
            rtFit('deadline', 'Deadlines', 0); ok('mine: brought back', rtList().length === 0 && /data-th-open="deadline"/.test(rtHTML(live, now)));
            thOpen('deadline'); let sh = document.getElementById('thsheet');
            ok('mine: the page asks whether it fits and what helped, never why', !!sh.querySelector('[data-rt-fit="1"]') && !!sh.querySelector('#th-help') && !/\bwhy\b/i.test(sh.textContent));
            sh.querySelector('#th-help').value = 'Started <b>one</b> hour earlier'; sh.querySelector('#th-help').dispatchEvent(new Event('input', { bubbles: true }));
            sh.querySelector('[data-rt-fit="1"]').click();
            ok('mine: a tap on Fits keeps what you were typing', rtMarks().deadline === 1 && sh.querySelector('#th-help').value === 'Started <b>one</b> hour earlier');
            sh.querySelector('[data-rt-help-add]').click();
            ok('mine: the answer is kept with its day and shown escaped', rtHelps('deadline').length === 1 && rtHelps('deadline')[0].d === now && /Started &lt;b&gt;one/.test(sh.innerHTML) && sh.querySelector('#th-help').value === '');
            ok('mine: not repeated on the day it was written', rtBack('deadlines again', now) === null);
            const bk = rtBack('Ugh, Deadlines again', addDays(now, 3));
            ok('mine: next time it comes up, your own words come back', bk && bk.key === 'deadline' && bk.say === 'Deadlines' && /one<\/b> hour/.test(bk.t) && /&lt;b&gt;/.test(rtBackHTML('Deadlines', addDays(now, 3))), bk);
            ok('mine: nothing on other text, or on a day with crisis words', rtBack('a calm walk', addDays(now, 3)) === null && rtBack('deadline, I want to die', addDays(now, 3)) === null);
            sh.querySelector('[data-rt-help-del]').click(); ok('mine: an answer can be deleted', rtHelps('deadline').length === 0);
            document.querySelector('#toast .toast-undo').click(); ok('mine: …and brought back with Undo', rtHelps('deadline').length === 1);
            sh.querySelector('[data-rt-fit="-1"]').click(); ok('mine: Not me closes the page', !sh.classList.contains('on') && rtMarks().deadline === -1);
            ok('mine: a hidden thought says nothing under the journal', rtBack('deadline', addDays(now, 3)) === null);
            document.querySelector('#toast .toast-undo').click(); ok('mine: Undo gives back the mark it had', rtMarks().deadline === 1);
            const bad = Object.assign({}, live, { [now]: { mood: 3, journal: 'Deadlines. I want to die' } }); DB.saveEntries(bad); thOpen('deadline'); sh = document.getElementById('thsheet');
            ok('mine: with crisis words nearby it asks nothing and points to Lift', !sh.querySelector('#th-help') && !!sh.querySelector('[data-lift-open]')); thClose();
            thOpen('#none2'); ok('mine: a #tag page asks neither', !document.querySelector('#thsheet [data-rt-fit]') && !document.querySelector('#thsheet #th-help')); thClose();
            // two phones: both answers stay
            const A = [{ id: 'h:1', key: 'x', d: '2026-01-01', t: 'a' }], B = [{ id: 'h:2', key: 'x', d: '2026-01-02', t: 'b' }], mg = mergeList(A, B, { 'h:1': 5 }, { 'h:2': 6 }, {}, {}, true);
            ok('mine: answers from two phones both stay', JSON.stringify(mg).includes('h:1') && JSON.stringify(mg).includes('h:2'));
            // statistics
            ok('around: chance values match the textbook', Math.abs(taErfc(1.96 / Math.SQRT2) - 0.05) < 0.0005 && Math.abs(taCat(3, 4, 4, 8) - 0.4857) < 0.001 && taNum([1, 2, 3, 4, 5], [1, 2, 3, 4, 5]).p > 0.99, [taErfc(1.96 / Math.SQRT2), taCat(3, 4, 4, 8)]);
            const tt = taNum([5, 6, 7, 8, 9], [1, 2, 3, 4, 5]); ok('around: a t of 4 on 8 days is about 0.004', Math.abs(tt.p - 0.00395) < 0.0006, tt);
            const day = {}, ap = {}; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
            for (let i = 0; i < 60; i++) { const d = addDays(now, -i), hit = i % 4 === 0; day[d] = { mood: 6, energy: Math.round(4 + rnd() * 4), sleepHours: 7, journal: hit ? 'deadline is close' : topics[i % 8] }; ap[d] = { t: 9000, a: { 'com.google.android.youtube': [(hit ? 7000 : 2000) + rnd() * 900, 1], 'com.whatsapp': [1500 + rnd() * 900, 1] } }; }
            DB.saveEntries(day); localStorage.setItem('dp.apps', JSON.stringify(ap));
            const pg2 = tagThread('deadline'), ar = thAround(pg2.days, pg2.base, thSources('deadline'));
            ok('around: finds the app that goes with it, and only that', ar.ok && ar.found.length && ar.found.every(f => /youtube/i.test(f.l)) && ar.found[0].more, ar.found);
            ok('around: names what showed no difference', ar.same.includes('Energy') && ar.same.some(x => /whatsapp/i.test(x)), ar.same);
            ok('around: too few days claims nothing', thAround(pg2.days.slice(0, 3), pg2.base, thSources('deadline')).ok === false);
            const far = thAround([addDays(now, -100), addDays(now, -101), addDays(now, -102), addDays(now, -103), addDays(now, -104)], pg2.base, thSources('deadline')); ok('around: far-away days are not compared', far.m === 0 && !far.ok, far);
            let hits = 0; for (let r = 0; r < 60; r++) { const ds = Object.keys(day).filter(() => rnd() < 0.2), st = new Set(ds); Object.keys(ap).forEach(d => { ap[d].a = {}; for (let q = 0; q < 8; q++) ap[d].a['app.n' + q] = [2000 + rnd() * 2000, 1]; }); const so = thSources('deadline'); so.apps = ap; hits += thAround(ds, Object.keys(day).filter(d => !st.has(d)), so).found.length; }
            ok('around: random days seldom "find" anything', hits <= 12, hits);
          } finally { K.forEach(k => { if (sn[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, sn[k]); }); const x = document.getElementById('thsheet'); if (x) x.remove(); DB.saveEntries(live); }
        }
        if (keepE == null) localStorage.removeItem('dp.entries'); else DB.saveEntries(JSON.parse(keepE));
      }
      /* Dial, the second test design (dial.js): the switch, the geometry, and that it saves through the same Log. */
      if (window.Dial) {
        const K = ['dp.labsNew', 'dp.entries', 'dp.timelog', 'dp.logsec', 'dp.corecfg', 'dp.dlClosed', 'dp.habitcfg'], sn = {}; K.forEach(k => { sn[k] = localStorage.getItem(k); });
        const ld = logDate, dr = draft, D = Dial._t, now = todayStr(), box = document.getElementById('s-today'), root = document.documentElement;
        try {
          K.forEach(k => localStorage.removeItem(k)); reloadCfg(); logDate = now; loadDraft();
          ok('dial: off by default, though its file is loaded', dialOn() === false && !root.classList.contains('dl'));
          renderToday(); ok('dial: off = the current Log', !!box.querySelector('.ring-card') && !box.querySelector('.dl-svg'));
          labsSet(true); ok('dial: the story look does not switch it on', labsNew() && !dialOn());
          localStorage.setItem('dp.labsNew', '2'); applyTheme();
          ok('dial: one test design at a time', dialOn() && !labsNew() && root.classList.contains('dl') && !root.classList.contains('nv'));
          ok('dial: the switch and the closed day stay on this phone', BACKUP_EXCLUDED.includes('labsNew') && BACKUP_EXCLUDED.includes('dlClosed') && !BACKUP_KEYS.includes('dlClosed'));
          // geometry: noon up, midnight down, 6 left, 18 right
          const near = (a, b) => Math.abs(a[0] - b[0]) < .01 && Math.abs(a[1] - b[1]) < .01;
          ok('dial: noon is at the top, midnight at the bottom, 6 left, 18 right', near(D.pt(100, 720), [170, 70]) && near(D.pt(100, 0), [170, 270]) && near(D.pt(100, 360), [70, 170]) && near(D.pt(100, 1080), [270, 170]));
          ok('dial: more than half a day takes the long way round', / 0 1 1 /.test(D.arc(149, 0, 800)) && / 0 0 1 /.test(D.arc(149, 0, 300)));
          const day = addDays(now, -3), ms = (d, h, m) => new Date(d + 'T00:00:00').setHours(h, m || 0, 0, 0);
          const log = [{ act: 'sleep', start: ms(addDays(day, -1), 23), end: ms(day, 7) }, { act: 'work', start: ms(day, 9), end: ms(day, 12, 30) }, { act: 'sleep', start: ms(day, 23), end: ms(addDays(day, 1), 6) }, { act: 'work', start: ms(addDays(day, 1), 9), end: ms(addDays(day, 1), 10) }];
          const bl = D.blocks(day, {}, log).map(b => [b.a, b.b]);
          ok('dial: blocks are cut at midnight and other days stay out', JSON.stringify(bl) === '[[0,420],[540,750],[1380,1440]]', bl);
          ok('dial: without tracked sleep the night comes from bed and wake time', JSON.stringify(D.blocks(day, { bedTime: '23:30', wakeTime: '06:30' }, []).map(b => [b.a, b.b])) === '[[0,390]]' && JSON.stringify(D.blocks(day, { bedTime: '01:00', wakeTime: '08:00' }, []).map(b => [b.a, b.b])) === '[[60,480]]');
          ok('dial: a tracked night is not drawn twice', D.blocks(day, { bedTime: '23:00', wakeTime: '07:00' }, log).filter(b => b.act === 'sleep').length === 2);
          ok('dial: an empty day is an empty slot, never red', /dl-blank/.test(D.coin(day, undefined, [], 40)) && !/dl-c-f/.test(D.coin(day, undefined, [], 40)));
          ok('dial: a sample day is not a kept day', /dl-blank/.test(D.coin(day, { mood: 8, sample: true }, [], 40)));
          const smile = m => { const p = D.faceParts(m).mouth.match(/^M\S+ (\S+)Q0 (\S+)/); return p[2] - p[1]; };
          ok('dial: the mouth goes down at 1, up at 10, and rises all the way', smile(1) < 0 && smile(10) > 0 && [2, 3, 4, 5, 6, 7, 8, 9, 10].every(m => smile(m) > smile(m - 1)));
          // the Log
          renderToday();
          ok('dial: the Log is the dial', !!box.querySelector('.dl-svg') && !box.querySelector('.ring-card') && box.querySelectorAll('[data-bead]').length === HABITS.length && box.querySelectorAll('.dl-slot').length === 7);
          ok('dial: it has the one date field the app listens to', box.querySelectorAll('#log-date').length === 1 && box.querySelector('#log-date').value === now);
          ok('dial: energy waits for the mood', !!box.querySelector('[data-dl-range="mood"]') && !box.querySelector('[data-dl-range="energy"]'));
          const rail = (k, v) => { const i = box.querySelector(`[data-dl-range="${k}"]`); i.value = String(v); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); };
          rail('mood', 8); flushAutosave();
          ok('dial: the mood rail saves to the day', DB.entry(now).mood === 8 && box.querySelector('.dl-rt b').textContent === 'Good');
          ok('dial: …and then asks for energy', !!box.querySelector('[data-dl-range="energy"]'));
          rail('energy', 3); flushAutosave(); ok('dial: the energy rail saves too', DB.entry(now).energy === 3 && DB.entry(now).mood === 8);
          const h0 = HABITS[0].key; box.querySelector(`.dl-h[data-habit="${h0}"]`).click(); flushAutosave();
          ok('dial: a habit key ticks the habit', hVal(DB.entry(now), h0) === H_DONE && box.querySelector(`.dl-h[data-habit="${h0}"]`).classList.contains('on'));
          // a sheet holds what is in the draft now, not what was there when the Log was drawn
          Dial.open('reflection'); let ta = box.querySelector('.dl-panel textarea[data-txt="journal"]');
          ta.value = 'three words here'; ta.dispatchEvent(new Event('input', { bubbles: true })); flushAutosave(); Dial.close(); box.querySelectorAll('.dl-modal').forEach(x => x.remove());
          Dial.open('reflection'); ta = box.querySelector('.dl-panel textarea[data-txt="journal"]');
          ok('dial: a sheet opened again holds the text just written', ta.value === 'three words here' && DB.entry(now).journal === 'three words here');
          if (!window.CSS) window.CSS = { escape: x => String(x).replace(/[^\w-]/g, '\\$&') };   // jsdom has none; every browser does
          { const all = DB.entries(), n0 = +box.querySelector('.dl-all b').textContent, d1 = addDays(now, -40), d2 = addDays(now, -41); all[d1] = { mood: 6 }; all[d2] = { mood: 6, sample: true }; DB.saveEntries(all); Dial.sync();
            const n1 = +box.querySelector('.dl-all b').textContent; ok('dial: the counter of kept days leaves sample days out', n1 === n0 + 1, [n0, n1]); Dial.wall(); const w = document.querySelector('#dl-wall .dl-count'); ok('dial: …and so does All days', !!w && +w.dataset.n === n1, w && w.dataset.n); Dial.wallClose(); document.querySelectorAll('#dl-wall').forEach(x => x.remove());
            const g = DB.entries(); delete g[d1]; delete g[d2]; DB.saveEntries(g); Dial.sync(); }
          ok('dial: a sheet is a real dialog, so nothing behind it can be tapped', box.querySelector('.dl-modal').getAttribute('aria-modal') === 'true' && !!box.querySelector('.dl-modal .dl-scrim'));
          ok('dial: Back closes the sheet and says so', Dial.back() === true && Dial.back() === false); box.querySelectorAll('.dl-modal').forEach(x => x.remove());
          // it follows the person's own Log set-up
          const ids = () => D.tiles().map(x => x.id);
          ok('dial: a tile for each section', ['reflection', 'tasks', 'media', 'workout', 'moodgrid'].every(i => ids().includes(i)), ids());
          localStorage.setItem('dp.logsec', JSON.stringify([{ id: 'tasks', hidden: true }, { id: 'checklist', hidden: true }])); renderToday();
          ok('dial: a hidden section stays hidden', !ids().includes('tasks') && ids().includes('reflection') && !box.querySelector('.dl-hs'));
          // back to the current app
          localStorage.removeItem('dp.logsec'); dialSet(false); renderToday();
          ok('dial: switched off, the current Log is back with everything', !dialOn() && !root.classList.contains('dl') && localStorage.getItem('dp.labsNew') === null && !!box.querySelector('.ring-card') && DB.entry(now).mood === 8 && box.querySelector('textarea[data-txt="journal"]').value === 'three words here');
          ok('dial: Settings ▸ Labs offers both designs', /id="set-labs"/.test(labsRowHTML()) && /id="set-labs2"/.test(labsRowHTML()));
        } finally {
          K.forEach(k => { if (sn[k] != null) localStorage.setItem(k, sn[k]); else localStorage.removeItem(k); });
          reloadCfg(); applyTheme(); logDate = ld; draft = dr; Dial.off(); applyTheme();
        }
      }
      /* Brain gym: sums are whole and get harder; digits, clash items and the streak. */
      { let sd = 9; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
        const easy = [...Array(200)].map(() => brainSum(0, r)), hard = [...Array(200)].map(() => brainSum(6, r));
        const evalQ = q => { const m = q.match(/^(\d+) ([+−×÷]) (\d+)$/); const a = +m[1], b = +m[3]; return m[2] === '+' ? a + b : m[2] === '−' ? a - b : m[2] === '×' ? a * b : a / b; };
        ok('brain: every sum is right, whole and not negative', easy.concat(hard).every(x => Number.isInteger(x.a) && x.a >= 0 && evalQ(x.q) === x.a));
        ok('brain: level 0 is only + and −; higher levels add × and ÷', easy.every(x => /[+−]/.test(x.q)) && hard.some(x => /×/.test(x.q)) && hard.some(x => /÷/.test(x.q)));
        ok('brain: harder levels give bigger answers', hard.reduce((t, x) => t + x.a, 0) > 3 * easy.reduce((t, x) => t + x.a, 0));
        ok('brain: number memory digits have the right length and no leading zero', [3, 7, 12].every(n => { const d = brainDigits(n, r); return d.length === n && d[0] !== '0' && /^\d+$/.test(d); }));
        const cl = [...Array(400)].map(() => brainClashItem(r));
        ok('brain: colour clash matches about half the time, and a match really matches', Math.abs(cl.filter(x => x.match).length - 200) < 40 && cl.every(x => x.match === (BRAIN_COLS.find(c => c[0] === x.word)[1] === x.ink)));
        const T = '2026-06-30', st = { [T]: { n: 1, math: 12 }, [addDays(T, -1)]: { n: 2 }, [addDays(T, -2)]: { n: 1 }, [addDays(T, -4)]: { n: 1, math: 30 } };
        ok('brain: streak counts days in a row with a game, best is the highest ever', brainStreak(st, T) === 3 && brainStreak(st, addDays(T, 1)) === 3 && brainBest(st, 'math') === 30);
      }
      /* A brain game left in the middle keeps its score, and is one game however it was left. */
      { const bSnap = localStorage.getItem('dp.brain'), pushSnap = window.pushState; window.pushState = () => {};
        const day = () => brainStore()[todayStr()] || {}, play = n => { brainStart('clash'); _br.score = n; };
        try {
          localStorage.removeItem('dp.brain'); show('brain');
          play(7); show('today');
          ok('brain: another screen in the middle of a game keeps the score', day().clash === 7 && day().n === 1 && _br === null, day());
          show('brain'); play(0); show('today');
          ok('brain: …a game without a point leaves nothing', day().clash === 7 && day().n === 1, day());
          show('brain'); play(9); window.dispatchEvent(new Event('pagehide'));
          ok('brain: closing the app keeps it too, and the game goes on', day().clash === 9 && day().n === 2 && !!_br && _br.phase === 'play', day());
          window.dispatchEvent(new Event('pagehide')); _br.score = 12; brainEnd();
          ok('brain: …finished after that, it is still one game, with the last score', day().clash === 12 && day().n === 2 && _br.phase === 'done', day());
          show('today');
          ok('brain: a finished game is not saved a second time on leaving', day().clash === 12 && day().n === 2 && _br === null, day());
          show('brain'); play(3); document.querySelector('#s-brain [data-brain-quit]').click();
          ok('brain: Stop still keeps the score, and a lower one never replaces the best', day().clash === 12 && day().n === 3 && _br === null, day());
          brainStart('math'); brainEnd();
          ok('brain: a finished game counts even with 0 points', day().math === 0 && day().n === 4, day());
        } finally { brainStop(); _br = null; window.pushState = pushSnap; if (bSnap == null) localStorage.removeItem('dp.brain'); else localStorage.setItem('dp.brain', bSnap); show('today'); }
      }
      /* Gym streak: one rest day between workouts keeps it, two end it. */
      { const gSnap = localStorage.getItem('dp.gym');
        const at = (...ago) => { const g = {}; ago.forEach(a => { g[addDays(todayStr(), -a)] = { done: { x: true }, log: {} }; }); localStorage.setItem('dp.gym', JSON.stringify(g)); return gymStreak(); };
        try {
          ok('gym streak: every day', at(0, 1, 2) === 3, at(0, 1, 2));
          ok('gym streak: every other day counts the workouts, not the rest days', at(0, 2, 4, 6) === 4, at(0, 2, 4, 6));
          ok('gym streak: two rest days in a row end it', at(0, 1, 4, 5) === 2, at(0, 1, 4, 5));
          ok('gym streak: today is open: yesterday trained, or yesterday the one rest day', at(1, 2) === 2 && at(2, 3) === 2, [at(1, 2), at(2, 3)]);
          ok('gym streak: …two rest days before today and it is over', at(3, 4) === 0, at(3, 4));
          localStorage.setItem('dp.gym', JSON.stringify({ [todayStr()]: { done: { x: true } }, [addDays(todayStr(), -1)]: { done: { x: false }, log: { x: '3x10' } }, [addDays(todayStr(), -2)]: { done: { x: true } } }));
          ok('gym streak: a day with nothing ticked is a rest day', gymStreak() === 2, gymStreak());
          localStorage.setItem('dp.gym', '{}');
          ok('gym streak: no workouts, no streak', gymStreak() === 0);
        } finally { if (gSnap == null) localStorage.removeItem('dp.gym'); else localStorage.setItem('dp.gym', gSnap); }
      }
      /* "Have you tried…" (discPick): never too soon, never a screen you use, never nags. */
      { const T = '2026-06-30', st0 = { last: '', shown: {}, off: false }, all = () => true;
        const used = { today: T, time: T, tasks: T, plans: T };
        const p1 = discPick(used, st0, T, 10, all);
        ok('discover: suggests a screen you never opened (Projects first)', p1 && p1.s === 'projects', p1);
        ok('discover: never before 5 logged days', discPick(used, st0, T, 4, all) === null);
        ok('discover: at most one every 4 days', discPick(used, { last: addDays(T, -2), shown: {} }, T, 10, all) === null && !!discPick(used, { last: addDays(T, -4), shown: {} }, T, 10, all));
        ok('discover: a screen shown this month is skipped', discPick(used, { last: '', shown: { projects: addDays(T, -10) } }, T, 10, all).s !== 'projects');
        ok('discover: a screen used in the last 3 weeks is never suggested', discPick(Object.assign({ projects: addDays(T, -5) }, used), st0, T, 10, all).s !== 'projects');
        ok('discover: "Stop these tips" stops them', discPick(used, { last: '', shown: {}, off: true }, T, 10, all) === null);
        ok('discover: a screen this phone cannot use is not suggested', discPick(used, st0, T, 10, s => s !== 'projects').s !== 'projects');
      }
      { const pts = [{ lat: 12.9716, lon: 77.5946 }, { lat: 12.9800, lon: 77.6050 }, { lat: 12.9900, lon: 77.6100 }];
        const f = tripMapFrame(pts), html = tripMapHTML(pts);
        ok('trip map: zoom fits the route in the frame', f && f.z >= 12 && f.z <= 17, f);
        ok('trip map: OpenStreetMap tiles + route line + credit', /tile\.openstreetmap\.org\/\d+\/\d+\/\d+\.png/.test(html) && /<polyline/.test(html) && /© OpenStreetMap/.test(html));
        ok('trip map: route ends inside the frame', [...html.matchAll(/<circle cx="([\d.-]+)" cy="([\d.-]+)"/g)].every(m => +m[1] > 0 && +m[1] < 640 && +m[2] > 0 && +m[2] < 400));
        ok('trip map: off by default; per phone, not backed up', !tripMapOn() && BACKUP_EXCLUDED.includes('tripMap')); }
      { // pop-ups block what is under them (12 Dec)
        const nb = document.querySelector('.nav button') || document.body;
        const m = document.createElement('div'); m.className = 'copy-modal on'; const bx = document.createElement('div'); bx.className = 'copy-box'; const pin = document.createElement('button'); bx.appendChild(pin); m.appendChild(bx); document.body.appendChild(m);
        ok('pop-up open: a tap on the bottom bar is blocked', popBlocks(nb) === true && popOpenEl() === m);
        ok('pop-up open: its own buttons and backdrop still work', popBlocks(pin) === false && popBlocks(m) === false);
        m.remove();
        ok('pop-up closed: nothing is blocked', popBlocks(nb) === false); }
      ok('band 131: every new field is a stored extra key', ['bodyT', 'wt', 'fat', 'bpSys', 'bpDia', 'fl', 'rhrEst'].every(k => HEALTH_EXTRA_KEYS.includes(k)));
      ok('band: a night with no deep, light or REM is not "staged" (a tracker that only writes asleep)',
        HEALTH_STAGE_KEYS.every(k => healthExtraFields({ sleepAwakeMin: 40 }, { sleep: true })[k] === null));
      ok('band: stages adding up to more than a day are dropped', HEALTH_STAGE_KEYS.every(k => healthExtraFields({ sleepDeepMin: 900, sleepLightMin: 600 }, { sleep: true })[k] === null));

      // -- stages
      const st = sleepStagesOf({ slDeep: 60, slLight: 240, slRem: 90, slAwake: 30 });
      ok('stages: totals (asleep = deep + light + REM; total adds awake)', st && st.asleep === 390 && st.total === 420 && st.deep === 60, st);
      ok('stages: an unstaged night → null', sleepStagesOf({ sleepMin: 420 }) === null && sleepStagesOf(null) === null);
      const av = sleepStagesAvg({ a: { slDeep: 60, slLight: 240, slRem: 90, slAwake: 30 }, b: { slDeep: 100, slLight: 200, slRem: 110, slAwake: 10 }, c: { sleepMin: 400 } }, ['a', 'b', 'c', 'd']);
      ok('stages: the average night counts only staged nights', av && av.n === 2 && av.deep === 80 && av.rem === 100 && av.awake === 20, av);
      ok('stages: no staged night → no average', sleepStagesAvg({ c: { sleepMin: 400 } }, ['c']) === null);
      const bar = sleepStageBarHTML(st);
      ok('stages: one bar, four labelled parts, minutes and share of sleep, readable by a screen reader',
        (bar.match(/<i style/g) || []).length === 4 && /Deep <b>1h00m<\/b> <small>15%<\/small>/.test(bar) && /aria-label="Sleep stages: Deep 1h00m, Light 4h00m, REM 1h30m, Awake 29m|aria-label="Sleep stages: Deep 1h00m, Light 4h00m, REM 1h30m, Awake 30m/.test(bar), bar);
      ok('stages: nothing to draw → empty', sleepStageBarHTML(null) === '');

      // -- baseline and recovery (fixed dates: no dependence on today or the timezone)
      const D = '2026-03-15', hs = {};
      for (let i = 1; i <= 30; i++) hs[addDays(D, -i)] = { rhr: 60 + (i % 3) - 1, hrv: 50 + ((i % 5) - 2) * 2 };   // rhr 59–61, hrv 46–54
      hs[addDays(D, -29)].rhr = 200;   // outside the 28 days: must not count
      const b = healthBaseline(hs, 'rhr', D);
      ok('baseline: the 28 days before, the day itself left out', b.n === 28 && b.med === 60, b);
      hs[D] = { rhr: 999 };
      ok('baseline: …so today\'s own reading never moves its own usual', healthBaseline(hs, 'rhr', D).med === 60);
      const few = {}; for (let i = 1; i <= 6; i++) few[addDays(D, -i)] = { rhr: 60 }; few[D] = { rhr: 58 };
      ok('baseline: fewer than 7 days → no usual yet', healthBaseline(few, 'rhr', D).med === null && healthBaseline(few, 'rhr', D).n === 6);
      const rdFew = bandReadiness(few, D);
      ok('recovery: learning while the baseline is short, and says how many days are left', rdFew && rdFew.state === null && rdFew.need === 1, rdFew);
      ok('recovery: its words say so, without a verdict', /learning your usual/.test(bandReadinessText(rdFew).head) && /1 more/.test(bandReadinessText(rdFew).sub));
      ok('recovery: no resting HR or HRV that day → nothing at all', bandReadiness(hs, '2026-03-16') === null && bandReadinessText(null) === null);
      const at = (rhr, hrv) => { hs[D] = { rhr, hrv }; return bandReadiness(hs, D); };
      ok('recovery: inside the normal swing (1 bpm, 2 ms) reads as usual', at(61, 52).state === 'usual');
      ok('recovery: the swing has a floor: 2 bpm over a steady 60 is still usual', at(62, 50).state === 'usual');
      ok('recovery: lower resting HR + higher HRV → better', at(55, 62).state === 'better');
      ok('recovery: higher resting HR + lower HRV → worse', at(66, 38).state === 'worse');
      ok('recovery: one up, one down → mixed, not averaged away', at(66, 62).state === 'mixed');
      hs[D] = { hrv: 62 };
      ok('recovery: HRV alone still works, and only HRV is shown', bandReadiness(hs, D).state === 'better' && bandReadiness(hs, D).parts.length === 1);
      hs[D] = { rhr: 55, hrv: 62 };
      const tx = bandReadinessText(bandReadiness(hs, D));
      ok('recovery: plain words, the two numbers and their usual values', tx.head === 'More recovered than usual' && /Resting HR <b>55<\/b> bpm · usual 60/.test(tx.sub) && /HRV <b>62<\/b> ms · usual 50/.test(tx.sub), tx);
      ok('recovery: no fake precision (no score, no percentage)', !/%|score|\/100/i.test(tx.head + tx.sub));
      ok('recovery: the how-it-works text says it is not medical advice', /not medical advice/.test(BAND_READY_HOW) && /median/.test(BAND_READY_HOW));

      // -- the Patterns floor (healthSplit) and the patterns themselves
      const E = {}, H = {};
      for (let i = 0; i < 14; i++) { const d = addDays(D, -i), hi = i % 2 === 0;
        H[d] = { hrv: hi ? 60 + i : 30 + i }; E[d] = { energy: hi ? 8 + (i % 3) * 0.3 : 5 + (i % 3) * 0.3, mood: 6 }; }
      const s1 = healthSplit(H, E, 'hrv', 'energy');
      ok('split: 7 + 7 days on your own median, a clear gap → a finding', s1 && s1.nHi === 7 && s1.nLo === 7 && s1.ok && s1.diff > 2.5, s1);
      const H5 = {}, E5 = {}; Object.keys(H).slice(0, 10).forEach(d => { H5[d] = H[d]; E5[d] = E[d]; });
      ok('split: 5 days a side is below the floor → nothing', healthSplit(H5, E5, 'hrv', 'energy') === null);
      const En = {}; Object.keys(E).forEach((d, i) => { En[d] = { energy: 5 + (i % 4) }; });   // energy unrelated to HRV
      const s2 = healthSplit(H, En, 'hrv', 'energy');
      ok('split: a gap inside its own noise is not a finding', s2 && !s2.ok, s2);
      const Hflat = {}; Object.keys(H).forEach(d => { Hflat[d] = { hrv: 50 }; });
      ok('split: no spread in the health number → nothing', healthSplit(Hflat, E, 'hrv', 'energy') === null);
      const Esh = {}; Object.keys(E).forEach(d => { Esh[addDays(d, 1)] = E[d]; });
      const s3 = healthSplit(H, Esh, 'hrv', 'energy', 1);
      ok('split: shift 1 compares with the next day', s3 && s3.ok && Math.abs(s3.diff - s1.diff) < 1e-9);
      localStorage.setItem('dp.health', JSON.stringify(H)); localStorage.setItem('dp.entries', JSON.stringify(E));
      const pats = computePatterns();
      ok('patterns: two weeks of band data with a real link → "Higher-HRV mornings"', pats.some(p => /Higher-HRV mornings: energy \+/.test(p.head)), pats.map(p => p.head));
      localStorage.setItem('dp.health', JSON.stringify(H5)); localStorage.setItem('dp.entries', JSON.stringify(E5));
      ok('patterns: …and nothing from 10 days', !computePatterns().some(p => /HRV|resting heart|deep sleep/i.test(p.head)));

      // -- where it shows
      const T0 = todayStr(), HS = {};
      for (let i = 1; i <= 10; i++) HS[addDays(T0, -i)] = { steps: 6000, rhr: 60, hrv: 50, slDeep: 70, slLight: 230, slRem: 90, slAwake: 20, spo2: 96.5, resp: 14.2, skinT: 0.1, akcal: 400, vo2: 43.2 };
      HS[T0] = { steps: 4000, rhr: 55, hrv: 63, slDeep: 80, slLight: 220, slRem: 100, slAwake: 15, spo2: 97.1, resp: 13.9, skinT: -0.2, akcal: 120, vo2: 43.4 };
      localStorage.setItem('dp.health', JSON.stringify(HS)); localStorage.setItem('dp.entries', '{}');
      const setAT = p => { const s = DB.settings(); s.autoTrack = Object.assign({}, AUTOTRACK_DEF, p); DB.saveSettings(s); };
      setAT({});
      ok('band: off by default (existing users see no change)', autoTrackCfg().band === false);
      ok('Log card: band off → no recovery line', !/hb-ready/.test(healthCardHTML()));
      setAT({ band: true });
      const card = healthCardHTML();
      ok('Log card: band on → one recovery line with resting HR and HRV', (card.match(/class="hb-ready/g) || []).length === 1 && /More recovered than usual/.test(card) && /Resting HR <b>55<\/b>/.test(card), card);
      ok('Log card: …and no other band number crowds it', !/SpO|VO₂|breath/i.test(card));
      const day = historyDayHTML(T0);
      ok('day page: "Sleep & body" with the stage bar, recovery and the band numbers', /Sleep &amp; body/.test(day) && /slst-bar/.test(day) && /hb-ready/.test(day) && /Blood oxygen/.test(day) && /97\.1 %/.test(day) && /−0\.20 °C vs usual/.test(day), day.slice(0, 200));
      setAT({ band: false });
      const dayOff = historyDayHTML(T0);
      ok('day page: band off → stages still (they come with sleep), no band numbers', /slst-bar/.test(dayOff) && !/Blood oxygen|hb-ready/.test(dayOff));
      setAT({ band: true });
      dashTab = 'health'; dashRange = 30; renderDash();
      const dash = document.getElementById('s-dash').innerHTML;
      ok('Stats ▸ Health: sleep stages, recovery and band averages with trends', /Sleep stages/.test(dash) && /Recovery/.test(dash) && /Band data/.test(dash) && /Resting heart rate/.test(dash) && /HRV/.test(dash) && /How this is worked out/.test(dash));
      ok('Stats ▸ Health: VO₂ max is called the band\'s estimate', /VO₂ max is your band's estimate/.test(dash));
      setAT({ band: false }); renderDash();
      ok('Stats ▸ Health: band off → no band cards', !/Band data|Recovery/.test(document.getElementById('s-dash').innerHTML));

      // -- Settings ▸ Auto-tracking: the browser, an older Play build, build 127
      setAT({});
      const track = () => { settingsPage = 'tracking'; renderSettings(); return document.querySelector('#s-settings [data-band-toggle]'); };
      delete window.Capacitor;
      let tg = track();
      ok('settings (browser): a Band data switch, off, usable', !!tg && !tg.disabled && tg.getAttribute('aria-checked') === 'false');
      window.Capacitor = { Plugins: { HealthConnect: { isAvailable: () => Promise.resolve({}) } } };
      tg = track();
      ok('settings (Play build ≤ 126): the switch is greyed out and says it needs the update', !!tg && tg.disabled && /Needs the latest Daylog update/.test(document.getElementById('s-settings').textContent));
      ok('…and bandPlugin() is null there', bandPlugin() === null);
      setAT({ band: true }); tg = track();
      ok('settings (Play build ≤ 126, band on from a restored backup): the switch can still go off', !!tg && !tg.disabled && tg.getAttribute('aria-checked') === 'true');
      setAT({});
      window.Capacitor = { Plugins: { HealthConnect: { isAvailable: () => Promise.resolve({}), requestBandPermissions: () => new Promise(() => {}), bandPermissionState: () => new Promise(() => {}) } } };
      tg = track();
      ok('settings (build 127): the switch is usable and says it asks only when turned on', !!tg && !tg.disabled && /Asks only when you turn it on/.test(document.getElementById('s-settings').textContent));
      ok('settings (build 127): no permission is asked just by opening the page', !document.getElementById('band-ask'));
    } catch (e) { fail++; R.push('FAIL band data tests threw: ' + (e && e.stack || e)); }
    finally {
      KEYS.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
      window.Capacitor = capSnap; if (window.Capacitor === undefined) delete window.Capacitor;
      _bandState = null; settingsPage = spSnap; dashTab = dtSnap; dashRange = drSnap;
    }
  })();

  /* ---------- My day: the page a computer opens on (deskday.js; the clicks are in tests/day-flow.mjs) ---------- */
  (function () {
    const T = DeskDay._t, t = todayStr(), y = addDays(t, -1), KEYS = ['dp.apps', 'dp.appmeta', 'dp.appcat', 'dp.devapps', 'dp.timelog', 'dp.trips', 'dp.entries'], snap = KEYS.map(k => localStorage.getItem(k));
    const H = o => { const a = new Array(24).fill(0); Object.keys(o).forEach(h => { a[h] = o[h] * 60000; }); return stHourEnc(a); }, sum = o => Object.values(o).reduce((a, b) => a + b, 0), near = (a, b) => Math.abs(a - b) < 1.5;
    try {
      KEYS.forEach(k => localStorage.removeItem(k));
      ok('day: off without a wide window, and the Log opens instead', DeskDay.full() === false && (() => { navigateTo('day'); return document.getElementById('s-today').classList.contains('on') && !document.getElementById('s-day').childElementCount; })());
      const r = { t: 6000, a: { 'com.google.android.youtube': [1800, 2, H({ 9: 30 })], 'com.whatsapp': [600, 9] }, h: H({ 9: 50, 10: 50 }) }, o = T.hoursOf(r, {}, {});
      ok('day: an hour is split by what its apps are, the rest is "other"', o.length === 24 && near(o[9][stCatOf('com.google.android.youtube')], 30) && near(sum(o[9]), 50) && near(o[10].other, 50) && !sum(o[11]), [o[9], o[10]]);
      const over = T.hoursOf({ t: 1, a: { 'a.b': [1, 1, H({ 3: 40 })], 'c.d': [1, 1, H({ 3: 40 })] }, h: H({ 3: 40 }) }, {}, {});
      ok('day: two apps in the same minutes never make an hour longer than it was', near(sum(over[3]), 40), over[3]);
      ok('day: hours of all devices added up are not cut at 60', near(sum(T.hoursOf({ t: 1, a: {}, hs: new Array(24).fill(0).map((_, i) => i === 9 ? 90 : 0) }, {}, {})[9]), 90));
      T.edit(y, en => { en.bedTime = '23:30'; en.wakeTime = '07:00'; }); T.edit(t, en => { en.bedTime = '22:45'; });
      const L = T.lanes(y), did = L.find(l => l.k === 'did');
      ok('day: sleep comes from the times you typed, when none is tracked', did.segs.length === 2 && did.segs[0].a === 0 && did.segs[0].b === 420 && did.segs[1].a === 1365, did.segs);
      T.edit(y, en => { en.journal = 'from the wide page'; en.mood = 7; }); const e = DB.entry(y);
      ok('day: a change keeps the rest of the day', e.journal === 'from the wide page' && +e.mood === 7 && e.wakeTime === '07:00' && !!e.habits);
      ok('day: what an hour held, in words, and safe', (() => { const x = T.hourText(y, [{ segs: [{ a: 540, b: 585, t: '<b>x' }] }, { name: 'Mac', cells: [], r, meta: { 'com.whatsapp': { l: 'WhatsApp' } } }], 9); return /9 am/.test(x) && x.includes('&lt;b&gt;x') && /45m/.test(x) && /Mac 50m/.test(x); })());
    } finally { KEYS.forEach((k, i) => snap[i] == null ? localStorage.removeItem(k) : localStorage.setItem(k, snap[i])); loadDraft(); show('today'); }
  })();

  /* ---------- open322: My day's hours on the two days the clocks change (deskday.js) ---------- */
  (function () {
    const T = DeskDay._t, len = d => (dayEndMs(d) - dayStartMs(d)) / 60000;
    const days = Array.from({ length: 366 }, (_, i) => addDays('2026-01-01', i)), short = days.find(d => len(d) < 1440), long = days.find(d => len(d) > 1440);
    const n = days.find(d => len(d) === 1440);
    ok('day hours: a day of 24 hours keeps h o\'clock at h × 60 minutes', T.clockAt(n, 9) === 540 && /9 am – 10 am/.test(T.hourText(n, [{ segs: [] }], 9)), [n, T.clockAt(n, 9)]);
    if (!short || !long) { ok('day hours: (the clocks do not change in this time zone, nothing more to try)', true); return; }
    [short, long].forEach(d => {
      const L = len(d), at3 = T.clockAt(d, 3), at21 = T.clockAt(d, 21), i = Math.floor(at21 / 60);
      ok(`day hours: on ${d} (${L / 60} hours) 9 pm stands ${(L - at21) / 60} hours before the end, as by the clock`, L - at21 === 180, [L, at21]);
      ok(`day hours: on ${d} the hour under the pointer at 9 pm is called 9 pm – 10 pm`, /9 pm – 10 pm/.test(T.hourText(d, [{ segs: [] }], i)), T.hourText(d, [{ segs: [] }], i));
      let h = ''; try { h = T.html(d); } catch (e) {}
      ok(`day hours: on ${d} the 3 am label is drawn at its real place`, !h || h.includes(`left:${(at3 / L * 100).toFixed(3)}%">3 am`), [at3, L]);
    });
  })();

  /* ---------- Desk: the computer layout (desk.js) ---------- */
  (function deskTests() {
    ok('desk: loaded with the app', !!window.Desk && !!Desk._t); if (!window.Desk) return;
    const T = Desk._t, card = (h, key, full) => ({ h, key, full });
    ok('desk: off without a wide window (no sidebar, no columns)', Desk.on() === false && !document.getElementById('side') && !document.querySelector('.dk-cols'));
    // place(): nothing overlaps, reading order holds under a full-width card, the shortest column fills first
    const px = r => ({ c0: r.col, c1: r.col + r.cols, t: (r.row - 1) * T.U, b: (r.row - 1 + r.span) * T.U });
    const clash = list => { const R = list.map(px); return R.some((a, i) => R.some((b, j) => j > i && a.c0 < b.c1 && b.c0 < a.c1 && a.t < b.b && b.t < a.b)); };
    let worst = '', seed = 11; const rnd = n => (seed = (seed * 16807) % 2147483647) % n;
    for (let run = 0; run < 200 && !worst; run++) {
      const n = 1 + rnd(3), items = Array.from({ length: 1 + rnd(18) }, (_, i) => card(1 + rnd(900), 'k' + i, rnd(5) === 0)), out = T.place(items, n, new Map());
      if (out.length !== items.length || clash(out)) worst = 'overlap in run ' + run;
      items.forEach((it, i) => { if (!it.full) return; const p = px(out[i]); out.forEach((q, j) => { const r = px(q); if (j < i && r.b > p.t) worst = 'card before a full row sits under it, run ' + run; if (j > i && r.t < p.b) worst = 'card after a full row slipped above it, run ' + run; }); });
      out.forEach((q, i) => { if (q.span * T.U < items[i].h) worst = 'card cut short, run ' + run; });
    }
    ok('desk: 200 random pages lay out with no overlap, no cut card, in reading order', !worst, worst);
    const keep = new Map(), A = [card(100, 'a'), card(300, 'b'), card(50, 'c')], one = T.place(A, 2, keep);
    ok('desk: the next card goes to the shorter column', one.map(x => x.col).join() === '0,1,0', one.map(x => x.col).join());
    A[0].h = 900; ok('desk: a card that grows pushes its own column down, and none changes sides', T.place(A, 2, keep).map(x => x.col).join() === '0,1,0' && T.place(A, 2, keep)[2].row > one[2].row);
    ok('desk: an empty slot takes no room', T.place([card(100, 'a'), card(0, 'z'), card(0, 'y', true), card(100, 'b')], 1, new Map())[3].row === 100 / T.U + T.GAP / T.U + 1);
    // the sidebar lists what the menu lists
    const m = T.model([{ k: 'today', primary: true }, { k: 'dash', primary: true, hidden: true }, { k: 'history' }, { k: 'settings' }], [['trips', 'route', 'Trips']]);
    ok('desk: pinned tabs first, hidden tabs and Settings left out of the list', m.pin.map(x => x.k).join() === 'today' && m.rest.map(x => x.k).join() === 'history' && m.hidden === 1 && m.extra.length === 1);
    // install: the right steps for each browser
    const UA = { win: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36', edge: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0',
      safari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15', fflin: 'Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0', ffwin: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:146.0) Gecko/20100101 Firefox/146.0',
      droid: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36' };
    const K = (ua, x) => T.kindOf(Object.assign({ ua, touch: 0 }, x));
    ok('desk: install steps fit the browser', [K(UA.win), K(UA.edge), K(UA.safari), K(UA.fflin), K(UA.ffwin), K(UA.droid), K(UA.safari, { touch: 5 })].join() === 'chrome,edge,safari,firefox,firefox-win,android,ios');
    ok('desk: one click when the browser offers it; nothing when installed or in the Play app', K(UA.win, { offer: true }) === 'prompt' && K(UA.win, { offer: true, standalone: true }) === 'installed' && K(UA.droid, { native: true, offer: true }) === 'none');
    ok('desk: Windows and Mac get their program, Linux, phones and an iPad do not', [T.programOf(UA.win), T.programOf(UA.edge), T.programOf(UA.ffwin), T.programOf(UA.safari), T.programOf(UA.safari, 5), T.programOf(UA.fflin), T.programOf(UA.droid)].join() === 'win,win,win,mac,,,');
    ok('desk: the download is a plain link to the file, one for each system', T.PROGRAM.win.file === 'Daylog.exe' && T.PROGRAM.mac.file === 'Daylog.dmg' && /^https:\/\/github\.com\/kishore2494\/daily-pulse\/releases\/latest\/download\/$/.test(T.GET));
    ok('desk: inside the program nothing offers to install it', (() => { const was = window.DaylogDesktop; window.DaylogDesktop = {}; const r = Desk.installRow(), h = Desk.getHTML(); if (was) window.DaylogDesktop = was; else delete window.DaylogDesktop; return r === '' && h === ''; })());
    ok('desk: only a computer says "this computer"', T.isComputer(UA.win) && T.isComputer(UA.safari) && T.isComputer(UA.fflin) && !T.isComputer(UA.droid) && !T.isComputer(navigator.userAgent) && T.device('kept on this phone. This phone only') === 'kept on this computer. This computer only');
    { const was = window.DaylogDesktop, ds = localStorage.getItem('dp.drive'); localStorage.removeItem('dp.drive');
      const labs = o => { if (o) window.DaylogDesktop = o; else delete window.DaylogDesktop; return Drive.rowHTML(() => 'ROW') === 'ROW'; };
      ok('desk: Drive is offered in a browser and in a program that can sign in, not in one built without the key', labs(null) && labs({ signIn: true, token: () => {} }) && !labs({ signIn: false }));
      if (was) window.DaylogDesktop = was; else delete window.DaylogDesktop; if (ds != null) localStorage.setItem('dp.drive', ds); }
    { const hit = (p, s) => p.left < s.right && s.left < p.left + 380 && p.top < s.bottom && s.top < p.top + 180, R = (l, t, w, h) => ({ left: l, top: t, right: l + w, bottom: t + h });
      const side = [R(300, 200, 400, 300), R(900, 100, 430, 600), R(500, 40, 780, 200), R(500, 500, 780, 200)], at = side.map(s => T.besideAt(s, 380, 180, 1366, 768));
      ok('desk: the tour card sits beside its target, never on it, when there is room', side.every((s, i) => !hit(at[i], s)), JSON.stringify(at));
      let off = 0; for (let i = 0; i < 300; i++) { const W = 760 + (i * 37) % 1800, H = 480 + (i * 53) % 900, s = R((i * 91) % W, (i * 67) % H, 40 + (i * 131) % W, 30 + (i * 71) % H), p = T.besideAt(s, 380, 180, W, H); if (p.left < 0 || p.top < 0 || p.left + 380 > W || p.top + 180 > H) off++; }
      ok('desk: the tour card is always inside the window', off === 0, off); }
    ok('desk: added from the browser already: Screen time still gives the program, without the browser way', (() => { const nav = Object.getOwnPropertyDescriptor(window.navigator, 'standalone'), ua = Object.getOwnPropertyDescriptor(window.navigator, 'userAgent');
      try { Object.defineProperty(window.navigator, 'standalone', { value: true, configurable: true }); Object.defineProperty(window.navigator, 'userAgent', { value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140', configurable: true });
        Desk.install(); const d = document.getElementById('dk-sheet'), r = !!d && d.classList.contains('on') && !!d.querySelector('[data-dk-get="win"]') && !d.querySelector('#dk-web'); Desk.close(); return r; }
      finally { if (nav) Object.defineProperty(window.navigator, 'standalone', nav); else delete window.navigator.standalone; if (ua) Object.defineProperty(window.navigator, 'userAgent', ua); else delete window.navigator.userAgent; } })());
    ok('desk: Esc and Back close its dialog', (() => { Desk.install(); const d = document.getElementById('dk-sheet'), open = d && d.classList.contains('on'); handleBack(); return open && !d.classList.contains('on'); })());
    const st0 = settingsPage; settingsPage = null; renderSettings(); ok('desk: Settings offers Install in a browser', !!document.getElementById('set-install')); settingsPage = st0;
    ok('desk: the browser note about a resize loop is not a crash', (() => { const n = (safeParse(localStorage.getItem('dp.errlog'), []) || []).length; window.dispatchEvent(new ErrorEvent('error', { message: 'ResizeObserver loop completed with undelivered notifications.' })); return (safeParse(localStorage.getItem('dp.errlog'), []) || []).length === n && !document.getElementById('crash-reload'); })());
  })();


  /* ---------- A restored backup is cleaned before it is written (v323) ---------- */
  (function () {
    const good = { entries: { '2026-12-01': { mood: 7, sleepHours: '', water: 2.5, journal: '12', habits: { workout: true }, hnotes: { workout: 'leg day' }, updatedAt: '2026-12-01T20:00:00.000Z' } }, timelog: [{ id: 'a', act: 'work', start: 1766000000000, end: 1766003600000, upd: 1766003600000 }, { id: 'b', act: 'sleep', start: 1766010000000, end: null }] };
    const was = JSON.stringify(good);
    ok('backupClean: a file Daylog wrote comes out as it went in', backupClean(good) === 0 && JSON.stringify(good) === was, good);
    const all = backupBlob().data, before = JSON.stringify(all);
    ok('backupClean: …also everything the tests stored so far', backupClean(all) === 0 && JSON.stringify(all) === before);
    const odd = { deepcfg: [{ id: 'x', nums: [{ key: 'pushups', label: 'Push-ups' }] }, null], entries: { '2026-12-01': { mood: '7', water: ' 2.5 ', pushups: '30', journal: '12', habits: 'yes', hnotes: [1] }, '2026-12-02': null, 'x': { mood: 3 }, '2026-12-03': { mood: 'good' } },
      timelog: [{ id: 'a', act: 'work', start: '1766000000000', end: '1766003600000', upd: '5' }, { id: 'b', act: 'work', start: '2026-12-01T10:00:00Z', end: '2026-12-01T11:00:00Z' }, { id: 'c', act: 'work', start: 'soon' }, null, { id: 'd', act: 'work', end: 5 }, { id: 'e', act: 'work', start: 1766000000000, end: 'later' }] };
    const lost = backupClean(odd), e = odd.entries['2026-12-01'], t = odd.timelog;
    ok('backupClean: numbers saved as text become numbers, own fields too; a journal of digits stays text', e.mood === 7 && e.water === 2.5 && e.pushups === 30 && e.journal === '12', e);
    ok('backupClean: habits that are no list go, a word where a number belongs is left alone', !('habits' in e) && !('hnotes' in e) && odd.entries['2026-12-03'].mood === 'good');
    ok('backupClean: time blocks with text times are read, blocks without a time are dropped and counted', t.length === 2 && t[0].start === 1766000000000 && t[0].end === 1766003600000 && t[0].upd === 5 && t[1].end - t[1].start === 3600000 && Object.keys(odd.entries).join() === '2026-12-01,2026-12-03' && lost === 6, [lost, t]);
  })();

  /* ---------- Audit of 28 December 2026, part 1 ---------- */
  (function () {
    ok('a day whose habits is a text reads as nothing done', hBase({ habits: 'yes' }, 'workout') === H_MISS && hFrac({ habits: 'yes' }, 'workout') === 0 && hBase({ habits: ['workout'] }, 'workout') === H_MISS);
    const was = localStorage.getItem('dp.entries'), d = addDays(todayStr(), -700);
    try {
      applyRemoteState({ touched: Date.now(), entries: { [d]: { mood: 6, habits: 'yes', hnotes: 3, updatedAt: new Date().toISOString() } } });
      const e = DB.entries()[d]; ok('a synced day new to this phone comes without its broken habits', e && e.mood === 6 && !('habits' in e) && !('hnotes' in e), e);
    } finally { if (was == null) localStorage.removeItem('dp.entries'); else localStorage.setItem('dp.entries', was); DB.saveEntries(DB.entries()); }
    const keep = draft, sel = (v, h, m) => { draft = { zz: v }; const b = document.createElement('div'); b.innerHTML = durationField({ key: 'zz', label: 'Deep work' }); return b.querySelector('[data-dur-h]').value + ':' + b.querySelector('[data-dur-m]').value; };
    try {
      ok('deep work: the picker opens on the tracked minutes', sel(1.6) === '1:36' && sel(2.5) === '2:30' && sel(17.25) === '17:15' && sel(1.999) === '2:0' && sel('') === ':0', [sel(1.6), sel(2.5), sel(17.25), sel(1.999), sel('')]);
      draft = { zz: { Shampoo: true } }; const b = document.createElement('div'); b.innerHTML = checksField({ key: 'zz', label: 'Care', options: ['Shampoo', 'constructor', 'toString'] });
      ok('a tick option named "constructor" is not ticked by itself', [...b.querySelectorAll('[data-check]')].map(x => x.getAttribute('aria-checked')).join() === 'true,false,false', b.innerHTML);
    } finally { draft = keep; }
  })();

  /* ---------- An article with more than one block opens (broken on 9 November, found on 28 December 2026) ---------- */
  (function () {
    const was = localStorage.getItem('dp.docs'), cur = curDoc;
    try {
      DB.saveDocs([{ id: 'dq', title: 'Three', blocks: [{ id: 'q1', t: 'h', text: 'One' }, { id: 'q2', t: 'p', text: '' }, { id: 'q3', t: 'c', text: 'Do <it>', done: true }], created: todayStr(), updated: new Date().toISOString() }]);
      curDoc = 'dq'; renderWrite(); const f = [...document.querySelectorAll('#s-write [data-blk]')];
      ok('write: an article shows all its blocks', f.map(x => x.value).join('|') === 'One||Do <it>', f.map(x => x.value));
      ok('write: every empty block has its own hint, not a number', /^Write/.test(f[1] && f[1].placeholder), f[1] && f[1].placeholder);
      ok('escapeHtml takes a number', escapeHtml(5) === '5' && escapeHtml(0) === '' && escapeHtml(null) === '' && escapeHtml('<a>') === '&lt;a&gt;');
    } finally { if (was == null) localStorage.removeItem('dp.docs'); else localStorage.setItem('dp.docs', was); curDoc = cur; renderWrite(); }
  })();

  /* ---------- Google Drive sync (drive.js). The merge itself is proved by tools/check-sync-fuzz.mjs; here: the rules around it ---------- */
  (function () {
    const T = Drive._t, KEYS = ['dp.drive', 'dp.driveTok', 'dp.driveClient', 'dp.labsDrive', 'dp.touched'], was = KEYS.map(k => localStorage.getItem(k));
    const put = o => localStorage.setItem('dp.drive', JSON.stringify(o)), f = (dev, t, saw) => ({ id: 'f' + dev + t, dev, t, saw: saw || {} });
    const row = () => 'ROW', keep = (o) => T.toRead(o.files, o.seen || {}).read.map(x => x.dev + x.t).join();
    try {
      KEYS.forEach(k => localStorage.removeItem(k));
      ok('drive: everybody has its row in Settings, and it is off until they connect', !Drive.on() && Drive.offered() && Drive.rowHTML(row) === 'ROW' && Drive.state() === 'off');
      { const sp = settingsPage, G = () => [...document.querySelectorAll('script[src*="google"]')].map(x => x.src), had = G().join(); settingsPage = null; renderSettings(); const el = document.getElementById('s-settings');   // tests above leave script tags behind (the Sheet, the sign-in): only what drawing Settings adds counts
        const got = [!!el.querySelector('[data-set-page="drive"]'), !el.querySelector('#set-labs-drive'), G().join() === had];
        ok('drive: the row is under Your data on the first Settings screen, with no switch before it, and nothing of Google is loaded', got.every(Boolean), got); settingsPage = sp; }
      localStorage.setItem('dp.driveClient', 'test');
      window.Capacitor = Object.assign({}, window.Capacitor, { isNativePlatform: () => true }); const plug = window.Capacitor.Plugins; window.Capacitor.Plugins = {};
      ok('drive: the Play app shows nothing before a build that has Google’s Android sign-in', !Drive.offered() && Drive.rowHTML(row) === '');
      window.Capacitor.Plugins = plug; delete window.Capacitor.isNativePlatform; if (!plug) delete window.Capacitor;

      // which files to read
      ok('drive: reads only what is new here, oldest first', keep({ files: [f('a', 5), f('b', 9), f('c', 7)], seen: { c: 7 } }) === 'a5,b9');
      ok('drive: a file a newer one already merged is skipped', keep({ files: [f('a', 5), f('b', 9, { a: 5 })] }) === 'b9');
      ok('drive: …but not when it was written again after that', keep({ files: [f('a', 6), f('b', 9, { a: 5 })] }) === 'a6,b9');
      ok('drive: two files that name each other are never both skipped', keep({ files: [f('a', 9, { b: 9 }), f('b', 9, { a: 9 })] }) === 'a9');
      ok('drive: of two copies by one device the newer counts; a file without a number is left alone', keep({ files: [f('a', 5), f('a', 8), f('b', 0), { id: 'x' }] }) === 'a8');

      // merging one file
      const seen = () => T.S().seen || {}, good = o => JSON.stringify(Object.assign({ app: 'daylog', fmt: T.FMT, dev: 'b', t: 50, saw: { c: 40 }, state: syncState(1) }, o));
      put({ on: true, dev: 'a', name: 'x' });
      ok('drive: a deleted, damaged or foreign file is refused and not counted as read', T.take(null) === 'gone' && T.take('{"app":"day') === 'bad' && T.take('null') === 'bad' && T.take(good({ app: 'other' })) === 'bad' && T.take(good({ state: null })) === 'bad' && !seen().b);
      ok('drive: a file from a newer Daylog is refused, not half read', T.take(good({ fmt: T.FMT + 1 })) === 'newer' && !seen().b);
      { const real = window.applyRemoteState; window.applyRemoteState = () => { _setFails++; };
        ok('drive: a merge that a full storage swallowed does not count as read', T.take(good()) === 'full' && !seen().b); window.applyRemoteState = real; }
      ok('drive: a good file counts, with everything it had merged itself', T.take(good()) === 'ok' && seen().b === 50 && seen().c === 40);
      T.take(good({ t: 30, saw: { c: 10 } })); ok('drive: what was read never goes backwards', seen().b === 50 && seen().c === 40);

      // one round
      put({ on: true, dev: 'a', name: 'x' });
      { const g = T.round({ push: true }), r = g.next(); ok('drive: a new device never writes before it has read', r.done && r.value === 'wait'); }
      let g = T.round({}), r = g.next(); ok('drive: a round starts by asking what is there', r.value.op === 'list' && !Drive.pulled());
      r = g.next([]); const sent = r.value, body = JSON.parse(sent.text);
      ok('drive: an empty Drive gets this device’s file, marked as its own', sent.op === 'put' && !sent.id && body.dev === 'a' && body.t === sent.t && body.app === 'daylog' && body.state.touched > 0);
      ok('drive: health readings, trips and the App lock are not in it', !/"dp\.(auto|trips|lock|hcsleep|drive)/.test(sent.text) && !['auto', 'trips', 'lock'].some(k => k in body.state), Object.keys(body.state));
      r = g.next({ id: 'mine' }); ok('drive: the file is remembered once Drive has it', r.done && r.value === 'sent' && T.S().file === 'mine' && T.S().hash);
      const mineF = () => ({ id: 'mine', dev: 'a', t: T.S().t, saw: {} });
      g = T.round({}); g.next(); r = g.next([mineF()]); ok('drive: nothing new, nothing written', r.done && r.value === 'same');
      g = T.round({}); g.next(); r = g.next([]); ok('drive: a file deleted by hand is written again', !r.done && r.value.op === 'put');
      put(Object.assign(T.S(), { seen: {} })); g = T.round({}); g.next(); r = g.next([mineF()]); const asks = r.value.op; r = g.next('not json');
      ok('drive: its own damaged file is written again', asks === 'get' && !r.done && r.value.op === 'put' && r.value.t > mineF().t);
      g = T.round({}); g.next(); Drive.disconnect(); r = g.next([]); ok('drive: Disconnect in the middle of a sync stops it before anything is written', r.done && r.value === 'off');

      // the Sheet
      const lt = T.listTab([{ id: 'q', text: '=1+1', done: true, tags: ['x', 'y'], extra: 'z' }, { text: 'b'.repeat(60000), done: false }], ['text', 'done']);
      ok('drive sheet: named columns first, then what else is filled in; no internal ids', lt[0].join() === 'text,done,tags,extra' && lt[1].join() === '=1+1,Yes,x, y,z', lt[0]);
      ok('drive sheet: a very long text fits a cell', lt[2][0].length <= 50000);
      const req = T.sheetReqs([{ sheetId: 0, title: 'Money' }, { sheetId: 7102, title: 'Zeit' }], [{ id: 7109, name: 'Money', rows: lt }, { id: 7102, name: 'Time', rows: [['date'], ['2026-01-01']] }]);
      ok('drive sheet: a tab the person made is never touched, not even one with the same name', !/"sheetId":0\b/.test(JSON.stringify(req)) && req[0].addSheet.properties.title === 'Money (Daylog)');
      ok('drive sheet: a tab they renamed keeps their name', !req.some(x => x.addSheet && x.addSheet.properties.sheetId === 7102) && !/"title":"Time"/.test(JSON.stringify(req)));
      ok('drive sheet: text goes in as text, so nothing in a journal can turn into a formula', /"stringValue":"=1\+1"/.test(JSON.stringify(req)) && !/formulaValue/.test(JSON.stringify(req)));
      const tabs = T.tabs(); ok('drive sheet: every tab has its own fixed number', new Set(tabs.map(x => x.id)).size === tabs.length && tabs.every(x => x.id > 7100 && x.id < 7200));

      // the rest of the app
      put({ on: true, dev: 'a', name: 'x', pulled: true, seen: { b: 9 }, t: 5 }); Drive.reread();
      ok('drive: after a restore everything is read again before anything is written', !Drive.pulled() && !seen().b);
      ok('drive: needs a tap when Google’s pass has run out', Drive.state() === 'tap' && /Tap to sync/.test(Drive.cardHTML()) && !/connected ●/.test(Drive.cardHTML()));
      T.keepToken('p', 3600); ok('drive: …and is fine with a new one', Drive.state() === 'ok');
      // photos, videos and recordings (drive-media.js; the engine itself: tools/check-media-fuzz.mjs)
      { const M = DriveMedia._t, m = (o) => Object.assign({ k: 'photo', d: '2026-01-02', c: 'log', mi: 'image/webp', ts: 5 }, o), e = (o, mm) => Object.assign({ id: 'm1', at: 10, f: 'F1', fa: 10, w: '', m: m(mm) }, o);
        ok('drive files: a good entry is taken', M.clean(e()) && M.clean(e({}, { k: 'rec', c: undefined, mi: 'audio/webm;codecs=opus' })) && M.clean({ id: 'm1', at: 3, x: 1 }).x === 1);
        ok('drive files: junk or something that could break the page is refused', [null, 'x', e({ id: '"><img' }), e({ at: 'x' }), e({ f: 'a/b' }), e({}, { k: 'html' }), e({}, { d: '2026' }), e({}, { mi: 'text/html' }), e({}, { mi: 'image/webp"onload=' }), e({}, { c: 'letter:a' }), e({}, { c: 'focus' }), { id: 'm1', at: 1 }].every(x => M.clean(x) === null));
        ok('drive files: a picture inside an entry must be a small image', !('th' in M.clean(e({}, { th: 'https://example.com/x.png' })).m) && !('th' in M.clean(e({}, { th: 'data:image/svg+xml;base64,AAAA' })).m) && M.clean(e({}, { th: 'data:image/webp;base64,AAAA' })).m.th);
        const a = e(), b = e({ at: 12, f: 'F0', fa: 9 }, { cp: 'later' }), d = { id: 'm1', at: 12, x: 1, f: '', fa: 12, w: '' };
        const ab = M.join(M.join(null, a), b), ba = M.join(M.join(null, b), a);
        ok('drive files: the later caption and the later file win, in any order', JSON.stringify(ab) === JSON.stringify(ba) && ab.m.cp === 'later' && ab.f === 'F1', [ab, ba]);
        ok('drive files: a delete wins against an edit of the same moment, and its file goes to the bin', M.join(ab, d).x === 1 && M.join(ab, d).bin.join() === 'F1' && M.join(M.join(null, d), b).x === 1);
        ok('drive files: an edit made after the delete brings it back', !M.join(M.join(null, d), e({ at: 13 })).x);
        const nm = M.fileName(m({ ts: new Date(2026, 0, 2, 9, 5).getTime(), cp: 'a/b: "c"\n<d>' }));
        ok('drive files: a file name every computer accepts', nm === '2026-01-02 09.05 a b c d.webp', nm); ok('drive files: …for a recording too', M.fileName({ k: 'rec', d: '2026-01-02', ts: new Date(2026, 0, 2, 23, 0).getTime(), mi: 'audio/mp4', ti: 'x'.repeat(90) }).length < 90); }
      { put({ on: true, dev: 'a', name: 'x' }); const got = {}; ok('drive files: with photos in it, a file counts as read only after they are stored', T.take(good({ media: [{ id: 'z' }] }), got) === 'ok' && !seen().b && got.media.length === 1 && got.saw.b === 50); }
      { const real = DriveMedia.can; put({ on: true, dev: 'a', name: 'x' }); DriveMedia.can = () => true;
        const F = () => [f('b', 50)], run = (ready) => { const g = T.round({}), ops = []; let r = g.next(); while (!r.done) { ops.push(r.value.op); if (r.value.op === 'put') { ops.sent = JSON.parse(r.value.text); r = g.next({ id: 'mine' }); } else r = g.next(r.value.op === 'media' ? ready : r.value.op === 'list' ? F() : r.value.op === 'get' ? good({ media: [{ id: 'z1', at: 5, x: 1 }] }) : undefined); } return ops; };
        let o = run(false); ok('drive files: a browser that cannot store them says it has read nothing, so nobody skips a file because of it', o.join() === 'media,list,get,put' && T.S().blind === true && !Object.keys(o.sent.saw).length && !o.sent.media, [o.join(), o.sent && o.sent.saw]);
        o = run(true); ok('drive files: …and once it can, it reads everything again', o.join() === 'media,list,get,keep,put' && T.S().blind === false && o.sent.saw.b === 50 && Array.isArray(o.sent.media), [o.join(), o.sent && o.sent.saw]);
        DriveMedia.can = real; put({ on: true, dev: 'a', name: 'x' }); }
      { const on = DriveMedia.on, shared = DriveMedia.shared; ok('drive files: without Drive the app says the photos stay here', mediaKept('here', 'drive') === 'here' && !mediaShared(['m1']).length);
        DriveMedia.on = () => true; ok('drive files: with it, it says where they go', mediaKept('here', 'drive') === 'drive' && mediaKept('here', 'drive', true) === 'drive'); T.patch({ big: false }); ok('drive files: …but not for videos when those are switched off', mediaKept('here', 'drive', true) === 'here' && mediaKept('here', 'drive') === 'drive'); T.patch({ big: true });
        const g = { id: 'gh1', kind: 'video', cloud: 1, day: todayStr(), ctx: 'log', ts: 1, mime: 'video/mp4', size: 9e9, dur: 4000, th: 'data:image/webp;base64,AAAA' }, t0 = mediaTotals(), r0 = recTotals(); _media.set('gh1', g); _recs.set('gh2', { id: 'gh2', src: 'web', state: 'done', cloud: 1, day: todayStr(), ts: 1, mime: 'audio/webm', size: 9e9, dur: 5000 });
        ok('drive files: what is only in Drive uses no space here', JSON.stringify(mediaTotals()) === JSON.stringify(t0) && JSON.stringify(recTotals()) === JSON.stringify(r0));
        ok('drive files: it shows on its day, with its small picture and a cloud', /data-mview="gh1"/.test(mediaTileHTML(g)) && /data:image\/webp;base64,AAAA/.test(mediaTileHTML(g)) && mediaDayCount(todayStr()).m >= 1);
        ok('drive files: a recording says it is in Drive, without a player', /in your Google Drive/.test(recItemHTML(_recs.get('gh2'))) && !/rec-player/.test(recItemHTML(_recs.get('gh2'))));
        _media.delete('gh1'); _recs.delete('gh2'); DriveMedia.on = on; DriveMedia.shared = shared; }
      ok('drive: the connection and the pass are never in a backup file', !/dp\.drive/.test(JSON.stringify(backupBlob())));
    } catch (e) { fail++; R.push('FAIL the Drive tests threw: ' + (e && e.stack || e)); }
    finally { Drive.disconnect(); KEYS.forEach((k, i) => { if (was[i] != null) localStorage.setItem(k, was[i]); else localStorage.removeItem(k); }); }
  })();

  /* ---------- A device that already has a Daylog connects to a Drive that holds another one (2026-12-26) ----------
     Asked by Kishore: "if I connect my phone, nothing will get cleared, right?" The phone here is the worst case: everything on
     it was saved before items and settings carried change times (none does), and the other device wrote last. */
  (function () {
    const T = Drive._t, was = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); was[k] = localStorage.getItem(k); }
    const clear = () => { Object.keys(was).concat(Object.keys(Object.assign({}, localStorage))).forEach(k => { if (k.startsWith('dp.')) localStorage.removeItem(k); }); }, set = (k, v) => localStorage.setItem('dp.' + k, JSON.stringify(v)), get = k => JSON.parse(localStorage.getItem('dp.' + k) || 'null');
    const D1 = addDays(todayStr(), -400), D2 = addDays(todayStr(), -3), NOW = Date.now();
    const item = (key, who) => ({ id: who + '-' + key, name: who + ' ' + key, text: who + ' ' + key, title: who + ' ' + key, label: who + ' ' + key, date: D2, time: '10:00', d: D2, a: 100, dir: 'out', day: D2, start: D2, slot: 'lunch', emoji: '⭐', color: '#fff', created: D2, blocks: [{ id: who + 'b', type: 'text', text: who + ' text' }] });
    function phone() {
      clear();
      set('entries', { [D1]: { mood: 7, journal: 'an old day', habits: { chess: true, workout: true }, updatedAt: D1 + 'T10:00:00.000Z' }, [D2]: { mood: 5, journal: 'three days ago', habits: { chess: 3 }, updatedAt: D2 + 'T10:00:00.000Z' } });
      LIST_SYNC.forEach(k => set(k, [item(k, 'phone')])); set('plans', [{ id: 'phone-plans', name: 'phone plans', items: [{ id: 'i1', text: 'step one' }, { id: 'i2', text: 'step two', done: true }] }]);
      set('timelog', [{ id: 'ptl', act: 'work', start: NOW - 9e8, end: NOW - 9e8 + 3.6e6, upd: NOW - 9e8 }]);
      set('gym', { [D1]: { done: { 'day1/bench': true }, log: { 'day1/bench': '40 kg' } } });
      set('habitcfg', [{ key: 'workout', emoji: '🏋️', label: 'Gym' }, { key: 'reading', emoji: '📖', label: 'Reading' }, { key: 'chess', emoji: '♟️', label: 'Chess', goal: 3 }]);
      set('actcfg', actCfg().map(a => a.id === 'work' ? Object.assign({}, a, { name: 'Studio' }) : a).concat({ id: 'violin', emoji: '🎻', name: 'Violin', color: '#abc' }));
      set('deepcfg', deepCfg().map(s => s.id === 'mind' ? Object.assign({}, s, { scales: s.scales.concat({ key: 'calm', label: 'Calm' }) }) : s).concat({ id: 'garden', title: '🌻 Garden', nums: [{ key: 'plants', label: 'Plants watered' }] }));
      set('gymcfg', { ex: { bench: { name: 'My bench' } }, custom: { chest: [{ id: 'cx1', name: 'Cable fly', sets: '3x12' }] } }); set('gymgroups', [{ id: 'gx1', name: 'Neck', emoji: '🦒', color: '#fff' }]);
      set('daycfg', gymDays().map((d, i) => i ? d : Object.assign({}, d, { name: 'Push day' })));
      { const c = coreCfg(); c.find(f => f.key === 'journal').label = 'Dear diary'; c.find(f => f.key === 'mood').hidden = false; set('corecfg', c); }
      { const c = navCfg(); c.find(n => n.k === 'money' || n.adv).hidden = false; c.find(n => n.k === 'history').label = 'Past'; set('navcfg', c); }
      set('pjnames', { px: 'Old project' }); set('finbudget', { food: 500000 }); set('fincats', [{ id: 'fc1', name: 'Temple', emoji: '🛕' }]); set('finset', { cur: '$', dp: 2 });
      set('pomo', { cfg: { focus: 50, short: 10, long: 20, rounds: 3, auto: false, act: '' }, run: null, done: { d: D2, n: 2 } });
      set('awards', { first: D1 }); set('chess-not-ours', 1); reloadCfg();
    }
    const SHOWN = () => ({ habits: HABITS.map(h => h.label).join(), acts: actCfg().map(a => a.name).join(), deep: DEEP_SECTIONS.map(s => s.title + ':' + (s.scales || []).map(x => x.label)).join('|'), days: gymDays().map(d => d.name).join(), core: coreCfg().filter(f => !f.hidden).map(f => f.label).join(), nav: navCfg().filter(n => !n.hidden).map(n => n.label).join() });
    // what a computer that was set up an hour ago has in the Drive; `own`: it was used, too
    function computer(own, stamped) {
      clear(); set('habitcfg', own ? [{ key: 'meditation', emoji: '🧘', label: 'Meditation' }, { key: 'workout', emoji: '💪', label: 'Workout' }, { key: 'walk', emoji: '🚶', label: 'Walk' }] : habitCfg()); reloadCfg();
      if (own) { LIST_SYNC.forEach(k => { localStorage.setItem('dp.' + k, '[]'); listSave('dp.' + k, [item(k, 'pc')]); }); set('entries', { [todayStr()]: { mood: 9, habits: { walk: true }, updatedAt: new Date(NOW).toISOString() }, [D2]: { energy: 6, updatedAt: D2 + 'T09:00:00.000Z' } }); }
      if (stamped) set('cfgAt', { habitcfg: NOW - 1000 });
      const st = JSON.parse(JSON.stringify(syncState(NOW - 500))); delete st.type; return st;
    }
    /* Connect, and one whole round against a Drive that holds `files` ([dev, t, state, saw]). Returns this device's own file. */
    function join(files, root) {
      if (T.begin) T.begin({ email: 'x@example.com', root: root || 'R' }); else localStorage.setItem('dp.drive', JSON.stringify({ on: true, dev: 'phone', name: 'phone' }));
      return round(files);
    }
    function round(files) {
      const g = T.round({}); let r = g.next(), out = null;
      while (!r.done) {
        const o = r.value; let v;
        if (o.op === 'list') v = files.map(([dev, t, st, saw]) => ({ id: dev, dev, t, saw: saw || {} })); else if (o.op === 'get') { const f = files.find(x => x[0] === o.id); v = JSON.stringify({ app: 'daylog', fmt: T.FMT, dev: f[0], t: f[1], saw: f[3] || {}, state: f[2] }); }
        else if (o.op === 'put') { out = JSON.parse(o.text); v = { id: 'mine' }; } else v = o.op === 'media' ? false : undefined;
        r = g.next(v);
      }
      return { res: r.value, out };
    }
    const lost = () => LIST_SYNC.filter(k => !(get(k) || []).some(x => x.id === 'phone-' + k));
    const toastW = window.toast; window.toast = () => {};
    try {
      [['a computer just set up', false, false], ['a computer already used', true, false], ['a computer already used, its habits changed last', true, true]].forEach(([n, own, stamped]) => {
        const pc = computer(own, stamped); phone(); const before = SHOWN(), days = Object.keys(DB.entries()).length; const j = join([['pc', NOW - 500, pc]]);
        ok(`drive join, ${n}: every list keeps what the phone had`, !lost().length, lost());
        ok(`drive join, ${n}: plans keep their steps`, ((get('plans') || []).find(p => p.id === 'phone-plans') || { items: [] }).items.map(i => i.id + !!i.done).join() === 'i1false,i2true', get('plans'));
        ok(`drive join, ${n}: days, time blocks and gym stay`, DB.entries()[D1].journal === 'an old day' && DB.entries()[D1].habits.chess === true && DB.entries()[D2].journal === 'three days ago' && DB.entries()[D2].mood === 5 && Object.keys(DB.entries()).length >= days && DB.timelog().some(s => s.id === 'ptl') && DB.gym()[D1].log['day1/bench'] === '40 kg', DB.entries());
        const h = habitCfg(); ok(`drive join, ${n}: the habit list keeps the phone's habits`, ['Chess', 'Reading'].every(l => h.some(x => x.label === l && !x.hidden)) && h.find(x => x.key === 'chess').goal === 3 && h.find(x => x.key === 'workout').label === 'Gym', h);
        ok(`drive join, ${n}: activities, own fields, gym plan and tabs stay`, actCfg().some(a => a.id === 'violin') && actCfg().find(a => a.id === 'work').name === 'Studio' && /Garden/.test(SHOWN().deep) && /Calm/.test(SHOWN().deep) && gymCfg().ex.bench && gymCfg().custom.chest[0].id === 'cx1' && gymGroups().some(x => x.id === 'gx1') && gymDays()[0].name === 'Push day' && gymDays().length === WORKOUT_DAYS.length && before.nav.split(',').every(x => SHOWN().nav.split(',').includes(x)) && before.core.split(',').every(x => SHOWN().core.split(',').includes(x)), SHOWN());
        ok(`drive join, ${n}: money settings, budget, own categories and focus timer stay`, finSet().cur === '$' && finBudgets().food === 500000 && get('fincats').some(c => c.id === 'fc1') && get('pjnames').px === 'Old project' && DB.pomo().cfg.focus === 50, [finSet(), finBudgets(), get('fincats'), get('pjnames'), DB.pomo()]);
        if (own) ok(`drive join, ${n}: what the computer had is there too`, LIST_SYNC.every(k => get(k).some(x => x.id === 'pc-' + k)) && h.some(x => x.key === 'walk') && h.some(x => x.key === 'meditation') && DB.entries()[todayStr()].mood === 9, [LIST_SYNC.filter(k => !get(k).some(x => x.id === 'pc-' + k)), h]);
        // …and the computer, reading the phone's file, ends up with the same
        ok(`drive join, ${n}: the phone sends all of it`, !!j.out && LIST_SYNC.every(k => j.out.state[k].some(x => x.id === 'phone-' + k)) && j.out.state.habitcfg.some(x => x.key === 'chess'), j.res);
        const mine = SHOWN(), sent = j.out; clear(); if (pc) { Object.keys(pc).forEach(k => { const c = CFG_SYNC.find(x => x[0] === k); if (c) localStorage.setItem(c[1], JSON.stringify(pc[k])); else if (LIST_SYNC.includes(k) || ['entries', 'gym', 'timelog', 'listAt', 'listDel', 'cfgAt', 'gymAt', 'timelogDel'].includes(k)) set(k, pc[k]); }); localStorage.setItem('dp.touched', String(pc.touched)); } reloadCfg();
        localStorage.setItem('dp.drive', JSON.stringify({ on: true, dev: 'pc', name: 'pc', pulled: true, t: NOW - 500, seen: { pc: NOW - 500 } })); if (sent) round([['pc', NOW - 500, pc], [sent.dev, sent.t, sent.state, sent.saw]]);
        ok(`drive join, ${n}: then the computer shows the same`, JSON.stringify(SHOWN()) === JSON.stringify(mine) && !lost().length, [SHOWN(), mine, lost()]);
      });
    } finally { window.toast = toastW; clear(); Object.keys(was).forEach(k => localStorage.setItem(k, was[k])); reloadCfg(); }
  })();
  /* The rules of putting two set-ups together, one by one (drive.js bring). */
  (function () {
    const T = Drive._t, was = {}, K = ['dp.entries', 'dp.timelog', 'dp.scrSeen']; K.forEach(k => { was[k] = localStorage.getItem(k); });
    const D = DEFAULT_HABITS.map(h => Object.assign({}, h)), labels = l => l.map(h => h.label + (h.hidden ? '(hidden)' : '')).join();
    const own = { key: 'chess', emoji: '♟️', label: 'Chess' }, walk = { key: 'walk', emoji: '🚶', label: 'Walk' };
    try {
      localStorage.setItem('dp.entries', JSON.stringify({ [todayStr()]: { habits: { reading: true } } })); localStorage.setItem('dp.timelog', '[]');
      ok('drive bring: theirs is as shipped, mine stays exactly', labels(T.bring('habitcfg', D, [own])) === 'Chess');
      ok('drive bring: mine is as shipped, theirs comes, plus the shipped habit I really tick', labels(T.bring('habitcfg', [walk, D[0]], D)) === 'Walk,Workout,Reading', labels(T.bring('habitcfg', [walk, D[0]], D)));
      ok('drive bring: both arranged, everything from both', labels(T.bring('habitcfg', [walk, D[0]], [D[1], own])) === 'Walk,Workout,Meditation,Chess', labels(T.bring('habitcfg', [walk, D[0]], [D[1], own])));
      ok('drive bring: a name changed on one side only wins; changed on both, the Drive’s', labels(T.bring('habitcfg', [D[0], walk], [Object.assign({}, D[0], { label: 'Gym' })])) === 'Gym,Walk' && labels(T.bring('habitcfg', [Object.assign({}, D[0], { label: 'Lift' })], [Object.assign({}, D[0], { label: 'Gym' })])) === 'Lift');
      ok('drive bring: hidden there but in use here stays in sight; hidden on both stays hidden', labels(T.bring('habitcfg', [Object.assign({ hidden: true }, own), walk], [own])) === 'Chess,Walk' && labels(T.bring('habitcfg', [Object.assign({ hidden: true }, own), walk], [Object.assign({ hidden: true }, own)])) === 'Chess(hidden),Walk', [labels(T.bring('habitcfg', [Object.assign({ hidden: true }, own), walk], [own]))]);
      ok('drive bring: a damaged section is ignored', labels(T.bring('habitcfg', 'x', [own])) === 'Chess' && labels(T.bring('habitcfg', { a: 1 }, [own])) === 'Chess' && T.bring('finset', null, { cur: '$' }).cur === '$');
      ok('drive bring: a budget from each side', canonJSON(T.bring('finbudget', { food: 5 }, { rent: 9 })) === '{"food":5,"rent":9}');
      const n = navCfg(null), a = n.map(x => Object.assign({}, x)), b = n.map(x => Object.assign({}, x)); a.filter(x => x.k === 'habits').forEach(x => { x.primary = !x.primary; }); b.filter(x => ['notes', 'tasks'].includes(x.k)).forEach(x => { x.primary = !x.primary; x.hidden = false; }); b[0].label = 'Mine';
      const c = T.bring('navcfg', a, b), pins = l => l.filter(x => x.primary && !x.hidden).map(x => x.k).sort().join(); ok('drive bring: pinned tabs are one side’s choice, not a mix', pins(c) === pins(b) && c.length === n.length && c.some(x => x.label === 'Mine'), [pins(a), pins(b), pins(c)]);
      { const O = k => ({ days: [{ habits: { [k]: true } }], log: [], seen: null }), N = { days: [], log: [], seen: {} }, hid = Object.assign({}, D[0], { hidden: true }), vis = l => l.filter(h => !h.hidden).map(h => h.label).join();
        ok('drive bring: a shipped habit the other device ticks stays in sight, though it is hidden here', vis(T.bring('habitcfg', D, [hid, own], O(D[0].key), N)).split(',').includes(D[0].label) && vis(T.bring('habitcfg', [hid, own], D, N, O(D[0].key))).split(',').includes(D[0].label));
        ok('…and though it is deleted here', vis(T.bring('habitcfg', D, [own], O(D[0].key), N)).split(',').sort().join() === [D[0].label, 'Chess'].sort().join(), vis(T.bring('habitcfg', D, [own], O(D[0].key), N)));
        ok('…one nobody there ever ticked stays hidden', !vis(T.bring('habitcfg', D, [hid, own], O('zz'), N)).split(',').includes(D[0].label)); }
      ok('drive bring: twice gives the same as once', canonJSON(T.bring('habitcfg', [walk, D[0]], T.bring('habitcfg', [walk, D[0]], [D[1], own]))) === canonJSON(T.bring('habitcfg', [walk, D[0]], [D[1], own])));
    } finally { K.forEach(k => { if (was[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, was[k]); }); }
  })();
  /* A Google Sheet link: who brings a set-up of its own, and who does not. */
  (function () {
    const was = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('dp.')) was[k] = localStorage.getItem(k); }
    const clear = () => { Object.keys(Object.assign({}, localStorage)).forEach(k => { if (k.startsWith('dp.')) localStorage.removeItem(k); }); reloadCfg(); }, U = 'https://script.google.com/macros/s/TEST/exec', fetchW = window.fetch, toastW = window.toast, setW = window.safeSet; let sent = [];
    const labels = () => habitCfg().map(h => h.label).join(), link = u => { DB.saveSettings(Object.assign(DB.settings(), { syncUrl: u })); };
    window.fetch = async (u, o) => { const b = JSON.parse(o.body); if (b.type === 'state') sent.push(b); return {}; }; window.toast = () => {};
    try {
      // what a Sheet holds that an older Daylog wrote: own habits, two of the shipped ones deleted, a hidden tab, no `has`
      clear(); link(U); saveHabitCfg([{ key: 'walk', emoji: '🚶', label: 'Walk' }]); { const n = navCfg(); n.find(x => x.k === 'gym').hidden = true; saveNavCfg(n); } DB.saveTasks([{ id: 'st', text: 'sheet task', done: false, created: todayStr() }]);
      flushPush(); const state = JSON.parse(JSON.stringify(syncState(Date.now()))), tabs = JSON.stringify(navCfg());
      clear(); link(U); Drive.sheetLink(U); pullFirstSet(U); sent = []; sheetTake(U, JSON.parse(JSON.stringify(state))); flushPush();
      ok('sheet link: a new phone gets exactly what the Sheet has, not a mix with the shipped habits and tabs', labels() === 'Walk' && JSON.stringify(navCfg()) === tabs && DB.tasks().length === 1, [labels(), DB.tasks()]);
      ok('…and may write from now on', !localStorage.getItem('dp.pullFirst'));
      clear(); saveHabitCfg([{ key: 'chess', emoji: '♟️', label: 'Chess' }]); flushPush(); localStorage.removeItem('dp.cfgAt'); localStorage.removeItem('dp.touched'); link(U); Drive.sheetLink(U); pullFirstSet(U); sent = []; sheetTake(U, JSON.parse(JSON.stringify(state))); flushPush();
      ok('sheet link: a phone with its own habits keeps them, next to the Sheet’s', /Walk/.test(labels()) && /Chess/.test(labels()), labels());
      ok('…and sends both to the Sheet at once', sent.length > 0 && sent[sent.length - 1].habitcfg.length === habitCfg().length && sent[sent.length - 1].has.length === 2, sent.map(s => s.has));
      // two phones that were linked before this existed: nothing changes between them
      clear(); saveHabitCfg([{ key: 'old', emoji: '⭐', label: 'Old' }, { key: 'walk', emoji: '🚶', label: 'Walk' }]); link(U); localStorage.setItem('dp.cfgAt', JSON.stringify({ habitcfg: 5 })); flushPush(); sent = [];
      sheetTake(U, JSON.parse(JSON.stringify(state))); flushPush(); ok('sheet link: phones linked before: a habit deleted on one is deleted on the other, as ever', labels() === 'Walk', labels()); ok('…and they still count as one group', Drive.sheetHas(U).join() === 'sheet', localStorage.getItem('dp.sheetHas'));
      // an answer for a link that is not the one in Settings any more must not touch what is known about the new one
      clear(); link(U + '2'); Drive.sheetLink(U + '2'); pullFirstSet(U + '2'); const h0 = localStorage.getItem('dp.sheetHas'); sheetTake(U, JSON.parse(JSON.stringify(state))); ok('sheet link: a late answer from the old link changes nothing about the new one', localStorage.getItem('dp.sheetHas') === h0 && localStorage.getItem('dp.pullFirst') === U + '2');
      // no room: the hold stays, so this phone cannot write over the Sheet
      clear(); saveHabitCfg([{ key: 'chess', emoji: '♟️', label: 'Chess' }]); flushPush(); link(U); Drive.sheetLink(U); pullFirstSet(U); window.safeSet = (k, v) => k === 'dp.habitcfg' ? false : setW(k, v); let threw = ''; try { sheetTake(U, JSON.parse(JSON.stringify(state))); } catch (e) { threw = e.message; } window.safeSet = setW;
      ok('sheet link: a full phone does not count as having read the Sheet', /full/.test(threw) && localStorage.getItem('dp.pullFirst') === U && labels() === 'Chess', [threw, labels()]);
      // an older Daylog on another phone: it takes the joined list, and what is deleted there stays deleted, though its state cannot say that it met anybody
      const H = (...k) => k.map(x => ({ key: x, emoji: '⭐', label: x })), S0 = (habits, at, x) => Object.assign(JSON.parse(JSON.stringify(state)), { habitcfg: habits, cfgAt: { habitcfg: at }, touched: at }, x), keys = () => habitCfg().map(h => h.key).join();
      clear(); localStorage.setItem('dp.habitcfg', JSON.stringify(H('yoga'))); reloadCfg(); link(U); Drive.sheetLink(U); pullFirstSet(U); sheetTake(U, S0(H('walk', 'run'), 1000)); flushPush(); const joined = habitCfg(), jat = listMeta('dp.cfgAt').habitcfg;
      ok('sheet link: put together, stamped just past the newer one and not "now"', ['walk', 'run', 'yoga'].every(k => keys().split(',').includes(k)) && jat === 1001, [keys(), jat]);
      sheetTake(U, S0(joined.filter(h => h.key !== 'run'), 5000)); flushPush(); ok('sheet link: a habit deleted on a phone with an older Daylog stays deleted', keys().split(',').sort().join() === 'walk,yoga', keys());
      sheetTake(U, S0(H('walk', 'swim'), 9000)); flushPush(); ok('…but its change from before it had read the joined list takes nothing away', ['walk', 'swim', 'yoga'].every(k => keys().split(',').includes(k)), keys());
      // a third phone changed its list with no connection, before the joined one was made: its habit stays
      clear(); link(U); localStorage.setItem('dp.habitcfg', JSON.stringify(H('walk', 'chess'))); localStorage.setItem('dp.cfgAt', JSON.stringify({ habitcfg: 3000 })); reloadCfg(); sheetTake(U, S0(H('walk', 'yoga'), 1001, { has: ['c1', 'sheet'] })); flushPush();
      ok('sheet link: an older change made offline on a third phone survives a join', ['walk', 'chess', 'yoga'].every(k => keys().split(',').includes(k)), keys());
      // the push of a phone that joined never arrived; the link is cleared and set again
      clear(); localStorage.setItem('dp.habitcfg', JSON.stringify(H('chess'))); reloadCfg(); link(U); Drive.sheetLink(U); pullFirstSet(U); sheetTake(U, S0(H('walk'), 1000)); flushPush(); link(''); Drive.sheetLink('', U); link(U); Drive.sheetLink(U, ''); pullFirstSet(U); sheetTake(U, S0(H('walk'), 7000)); flushPush();
      ok('sheet link: linked again after a push that never arrived: nothing of this phone is gone', /chess/.test(keys()) && /walk/.test(keys()), keys());
      // …and when the Sheet did have it, a habit deleted elsewhere meanwhile does not come back
      sheetTake(U, S0(habitCfg(), listMeta('dp.cfgAt').habitcfg, { has: Drive.sheetHas(U), ...Drive.setupIn(syncState(1)) })); link(''); Drive.sheetLink('', U); link(U); Drive.sheetLink(U, ''); pullFirstSet(U); sheetTake(U, S0(H('chess'), 9e12, { has: ['sheet', 'c1'] })); flushPush(); ok('…linked again after the Sheet had all of it: what was deleted meanwhile stays deleted', keys() === 'chess', keys());
      // what an older Daylog left without change times is not "deleted" for a phone that links, on either side
      clear(); localStorage.setItem('dp.tasks', JSON.stringify([{ id: 'mine', text: 'm', created: todayStr() }])); localStorage.setItem('dp.timelog', JSON.stringify([{ id: 'tm', act: 'work', start: 1e12, end: 1e12 + 6e4, upd: 1e12 }])); localStorage.setItem('dp.touched', String(Date.now())); link(U); Drive.sheetLink(U); pullFirstSet(U);
      { const o = S0(H('walk'), 1000, { tasks: [{ id: 'theirs', text: 't', created: todayStr() }], timelog: [] }); delete o.listAt; delete o.timelogDel; sheetTake(U, o); flushPush(); } ok('sheet link: old tasks and time blocks without change times stay, from both sides', DB.tasks().map(t => t.id).sort().join() === 'mine,theirs' && DB.timelog().length === 1, [DB.tasks(), DB.timelog()]);
      // damaged lists
      clear(); link(U); Drive.sheetLink(U); pullFirstSet(U); sheetTake(U, S0([null, ...H('walk'), 'x'], 1000, { navcfg: [null], has: Array(60000).fill('zz') })); flushPush(); ok('sheet link: a damaged list from the Sheet breaks nothing', keys() === 'walk' && navCfg().length > 10, keys());
      ok('sheet link: nothing about it goes in a backup file', !/sheetHas|linkWas/.test(JSON.stringify(backupBlob())));
    } catch (e) { fail++; R.push('FAIL the Sheet link tests threw: ' + (e && e.stack || e)); }
    finally { flushPush(); window.safeSet = setW; window.fetch = fetchW; window.toast = toastW; clear(); Object.keys(was).forEach(k => localStorage.setItem(k, was[k])); reloadCfg(); }
  })();

  /* Three devices, each with a Daylog of its own from before change times, connect one after another in any order, sometimes in the same
     second (they are then shown a list of the Drive from before the other wrote). Afterwards every device holds what each of them had.
     The same for a Google Sheet link: there all devices share one state, and whoever saves replaces it whole. */
  ['Google Drive', 'a Google Sheet'].forEach(kind => {
    const sheet = kind !== 'Google Drive', U = 'https://script.google.com/macros/s/TEST/exec', fetchW = window.fetch; let cell = '', posts = 0, down = false;
    if (sheet) window.fetch = async (u, o) => { if (down) throw new Error('offline'); const b = JSON.parse(o.body); if (b.type === 'state') { cell = o.body; posts++; } return {}; };
    const T = Drive._t, was = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('dp.')) was[k] = localStorage.getItem(k); }
    const all = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('dp.')) o[k] = localStorage.getItem(k); } return o; };
    const load = o => { Object.keys(all()).forEach(k => localStorage.removeItem(k)); Object.keys(o).forEach(k => localStorage.setItem(k, o[k])); reloadCfg(); };
    const toastW = window.toast, nowW = Date.now; window.toast = () => {}; let clock = nowW() - 9e8; Date.now = () => (clock += 7);
    const KEYS = ['tasks', 'notes', 'docs', 'plans', 'fintx', 'goals', 'events']; let bad = [], runs = 0, both = 0;
    try {
      for (let seed = 1; seed <= 12 && bad.length < 3; seed++) {
        let x = seed * 7919; const rnd = n => { x = (x * 1103515245 + 12345) & 0x7fffffff; return (x >> 8) % n; };
        const dev = ['a', 'b', 'c'].map(n => {
          load({}); const o = {}, put = (k, v) => { o['dp.' + k] = JSON.stringify(v); };
          KEYS.forEach(k => { if (rnd(5)) put(k, Array.from({ length: 1 + rnd(3) }, (_, i) => ({ id: n + k + i, text: n + i, name: n + i, title: n + i, label: n, date: '2026-01-0' + (1 + i), time: '09:00', d: '2026-01-01', a: 5, dir: 'out', items: k === 'plans' ? [{ id: n + 'i', text: 's' }] : undefined }))); });
          put('entries', { ['2026-02-0' + (1 + rnd(9))]: { mood: 1 + rnd(9), journal: 'by ' + n, habits: { [n + 'h']: true }, updatedAt: '2026-02-10T00:00:00.000Z' }, ['2025-0' + (1 + 'abc'.indexOf(n)) + '-01']: { journal: 'only ' + n, updatedAt: '2025-01-01T00:00:00.000Z' } });
          const own = rnd(4) ? [{ key: n + 'h', emoji: '⭐', label: n.toUpperCase() }].concat(rnd(2) ? DEFAULT_HABITS.slice(0, 2).map(h => rnd(3) ? h : Object.assign({}, h, { hidden: true })) : []) : null; if (own) put('habitcfg', own);
          // it ticks some of the shipped habits it shows: those have to stay in sight on every device
          const e0 = JSON.parse(o['dp.entries']), day0 = Object.keys(e0)[0]; (own || DEFAULT_HABITS).filter(h => !h.hidden && h.key !== n + 'h').forEach(h => { if (rnd(2)) e0[day0].habits[h.key] = true; }); put('entries', e0);
          if (rnd(2)) put('actcfg', DEFAULT_TIME_ACTS.concat({ id: n + 'act', name: n, emoji: '⭐', color: '#fff' }));
          if (rnd(2)) put('gymgroups', [{ id: 'g' + n, name: n }]);
          if (rnd(3) === 0) put('touched', clock - rnd(1000));   // it synced with a Sheet before
          return { n, o, on: false, own: JSON.parse(JSON.stringify(o)) };
        });
        const files = new Map(); let id = 0; cell = '';
        const offl = rnd(2) === 1;
        const goSheet = (d, old) => {
          load(d.o); if (rnd(4) === 0) clock += 36e5; if (!d.on) { DB.saveSettings(Object.assign(DB.settings(), { syncUrl: U })); Drive.sheetLink(U); pullFirstSet(U); d.on = true; }
          const c = typeof old === 'string' ? old : cell; sheetTake(U, c ? JSON.parse(c) : {}); if (!c) pushState(true); flushPush(); d.o = all();
        };
        const go = (d, old) => {
          if (sheet) return goSheet(d, old);
          load(d.o); if (rnd(4) === 0) clock += 36e5; if (!d.on) { T.begin({ email: 'x', root: 'R' }); d.on = true; }
          const g = T.round({}); let r = g.next();
          while (!r.done) {
            const o = r.value; let v;
            if (o.op === 'list') v = (old || [...files.values()]).map(f => ({ id: f.id, dev: f.dev, t: f.t, saw: f.saw })); else if (o.op === 'get') v = files.get(o.id).text;
            else if (o.op === 'put') { const b = JSON.parse(o.text), k = o.id || 'f' + (++id); files.set(k, { id: k, dev: b.dev, t: o.t, saw: o.saw, text: o.text }); v = { id: k }; }
            else if (o.op === 'mark') { files.get(o.id).saw = Object.assign({}, files.get(o.id).saw, o.saw); } else if (o.op === 'drop') o.ids.forEach(i => files.delete(i)); else v = false;
            r = g.next(v);
          }
          d.o = all();
        };
        const order = dev.slice().sort(() => rnd(2) - .5);
        if (sheet) order[1].seen = '';
        order.forEach((d, i) => {
          if (i === 2 && offl) { const q = order[0]; load(q.o); down = true; saveHabitCfg(habitCfg().concat({ key: 'offl', emoji: '⭐', label: 'Offline' })); flushPush(); down = false; q.o = all(); clock += 36e5; }   // changed with no connection, an hour before the third one joins
          if (sheet && order[i + 1]) order[i + 1].seen = cell; const together = i && rnd(3) === 0 ? sheet ? d.seen || '' : [...files.values()].filter(f => f.dev !== JSON.parse(order[i - 1].o['dp.drive']).dev) : null; if (together || together === '') both++; go(d, together); if (rnd(2)) go(dev[rnd(3)].on ? dev[rnd(3)] : d); });
        for (let i = 0; i < 4; i++) dev.forEach(d => go(d));
        const want = k => new Set([].concat(...dev.map(d => JSON.parse(d.own['dp.' + k] || '[]').map(i => i.id || i.key))));
        dev.forEach(d => {
          const have = k => new Set(JSON.parse(d.o['dp.' + k] || '[]').map(i => i.id || i.key)), miss = [...KEYS, 'habitcfg', 'actcfg', 'gymgroups'].flatMap(k => [...want(k)].filter(i => !have(k).has(i) && !DEFAULT_HABITS.some(h => h.key === i)).map(i => k + ':' + i));
          const e = JSON.parse(d.o['dp.entries']); dev.forEach(q => Object.keys(JSON.parse(q.own['dp.entries'])).forEach(day => { if (!e[day] || !e[day].journal) miss.push('day ' + day); else { const h = JSON.parse(q.own['dp.entries'])[day].habits || {}; Object.keys(h).forEach(k => { if (!(k in (e[day].habits || {}))) miss.push('tick ' + k); }); } }));
          const seen = (JSON.parse(d.o['dp.habitcfg'] || 'null') || DEFAULT_HABITS).filter(h => !h.hidden).map(h => h.key); if (offl && !seen.includes('offl')) miss.push('the offline change');
          dev.forEach(q => { const l = JSON.parse(q.own['dp.habitcfg'] || 'null') || DEFAULT_HABITS; Object.values(JSON.parse(q.own['dp.entries'])).forEach(en => Object.keys(en.habits || {}).forEach(k => { if (l.some(h => h.key === k && !h.hidden) && !seen.includes(k)) miss.push(q.n + ' uses ' + k + ', not in sight'); })); });
          if (miss.length) bad.push(['seed ' + seed, d.n, miss.slice(0, 6), order.map(q => q.n).join('')]);
        });
        const same = k => new Set(dev.map(d => canonJSON(JSON.parse(d.o[k] || 'null')))).size === 1; const diff = ['dp.entries', 'dp.habitcfg', 'dp.actcfg', 'dp.gymgroups', ...KEYS.map(k => 'dp.' + k)].filter(k => !same(k)); if (diff.length) bad.push(['seed ' + seed, 'not the same everywhere', diff, dev.map(d => d.o[diff[0]]).map(s => String(s).slice(0, 160))]);
        clock += 36e5; const mark = () => sheet ? posts : [...files.values()].map(f => f.t).join(), n0 = mark(); dev.forEach(d => go(d)); if (mark() !== n0) bad.push(['seed ' + seed, 'still writing with nothing new']);
        
        /* Then one deletes a habit and hides nothing: it stays deleted, also for a device that disconnects and comes back. One that added a
           habit while it was disconnected brings it along. */
        const cfg = d => JSON.parse(d.o['dp.habitcfg'] || 'null') || DEFAULT_HABITS, X = dev[rnd(3)], Y = dev.find(d => d !== X), gone = cfg(X)[rnd(cfg(X).length)].key;
        load(Y.o); if (sheet) { DB.saveSettings(Object.assign(DB.settings(), { syncUrl: '' })); Drive.sheetLink('', U); pullFirstSet(''); } else Drive.disconnect(); Y.o = all(); Y.on = false; const adds = rnd(2) === 1; if (adds) { load(Y.o); saveHabitCfg(habitCfg().concat({ key: 'newhere', emoji: '⭐', label: 'New' })); Y.o = all(); }
        clock += 36e5; load(X.o); saveHabitCfg(habitCfg().filter(h => h.key !== gone)); flushPush(); X.o = all(); go(X); go(Y); for (let i = 0; i < 3; i++) dev.forEach(d => go(d));
        if (!adds && dev.some(d => cfg(d).some(h => h.key === gone))) bad.push(['seed ' + seed, 'a deleted habit came back', gone, dev.map(d => cfg(d).map(h => h.key).join())]);
        if (adds && dev.some(d => !cfg(d).some(h => h.key === 'newhere'))) bad.push(['seed ' + seed, 'a habit added while disconnected is gone', dev.map(d => cfg(d).map(h => h.key).join())]);
        if (new Set(dev.map(d => canonJSON(cfg(d)))).size !== 1) bad.push(['seed ' + seed, 'habit lists differ after a delete']);
        runs++;
      }
    } finally { flushPush(); Date.now = nowW; window.toast = toastW; window.fetch = fetchW; load(was); }
    ok(`${sheet ? 'sheet' : 'drive'} join: three devices with their own Daylogs, any order (${runs} runs, ${both} in the same second): nothing of anybody is missing, all agree, and then it is quiet`, !bad.length && both > 1, bad);
  });

  /* What an independent review found on 2026-12-26, each with the steps that lost or broke something: a storage that fills up in the middle of a merge,
     an answer that comes after the link was changed, changes made without a connection around a joining, a phone with an older Daylog on the same Sheet,
     two phones that move from one Sheet to Drive, a device that leaves and comes back, and damaged lists. */
  (function () {
    const T = Drive._t, U = 'https://script.google.com/macros/s/TEST/exec', fetchW = window.fetch, toastW = window.toast, nowW = Date.now, setW = Storage.prototype.setItem;
    const before = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('dp.')) before[k] = localStorage.getItem(k); }
    let clock = nowW() - 9e8; Date.now = () => (clock += 7); window.toast = () => {};
    let cell = '', posts = 0, down = false, limit = 0; window.fetch = async (u, o) => { if (down) throw new Error('offline'); const b = JSON.parse(o.body); if (b.type === 'state') { cell = o.body; posts++; } return {}; };
    const total = (k0, v0) => { let n = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k !== k0) n += k.length + localStorage.getItem(k).length; } return n + (k0 ? k0.length + String(v0).length : 0); };
    Storage.prototype.setItem = function (k, v) { if (limit && total(k, v) > limit) { const e = new Error('QuotaExceededError'); e.name = 'QuotaExceededError'; throw e; } return setW.call(this, k, v); };
    const all = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('dp.')) o[k] = localStorage.getItem(k); } return o; };
    const load = o => { limit = 0; _sheetFull = ''; Object.keys(all()).forEach(k => localStorage.removeItem(k)); Object.keys(o).forEach(k => localStorage.setItem(k, o[k])); reloadCfg(); };
    const H = (...k) => k.map(x => ({ key: x, emoji: '*', label: x })), keys = () => habitCfg().map(h => h.key).join();
    const dev = (n, o) => { const x = {}; Object.keys(o).forEach(k => { x['dp.' + k] = JSON.stringify(o[k]); }); return { n, o: x, on: false }; };
    const as = (d, f) => { load(d.o); const r = f(); flushPush(); limit = 0; d.o = all(); return r; };
    const hk = d => (JSON.parse(d.o['dp.habitcfg'] || 'null') || DEFAULT_HABITS).map(h => h.key).join();
    const world = () => { const files = new Map(); let id = 0;
      const go = (d, room, push) => { load(d.o); clock += 6e4; if (!d.on) { T.begin({ email: 'x', root: 'R' }); d.on = true; }
        if (room != null) limit = total() + room;
        const g = T.round(push ? { push: true } : {}); let res; try { let r = g.next(); while (!r.done) { const o = r.value; let v;
          if (o.op === 'list') v = [...files.values()].map(f => ({ id: f.id, dev: f.dev, t: f.t, saw: f.saw })); else if (o.op === 'get') v = files.get(o.id).text;
          else if (o.op === 'put') { const b = JSON.parse(o.text), k = o.id || 'f' + (++id); files.set(k, { id: k, dev: b.dev, t: o.t, saw: o.saw, text: o.text }); v = { id: k }; }
          else if (o.op === 'mark') { files.get(o.id).saw = Object.assign({}, files.get(o.id).saw, o.saw); } else if (o.op === 'drop') o.ids.forEach(i => files.delete(i)); else v = false;
          r = g.next(v); } res = r.value; } catch (e) { res = 'threw ' + (e.why || e.message); }
        limit = 0; d.o = all(); return res; };
      return { files, go }; };
    const E = (k) => ({ [todayStr()]: { mood: 5, habits: { [k]: true }, updatedAt: new Date(clock).toISOString() } });
    const step = (n, f) => { try { cell = ''; down = false; f(); } catch (e) { ok(n + ' THREW ' + (e && e.stack || e), false); } };
    try {
      // T1: Drive, two devices that have met; the storage of B is nearly full when A's longer text / longer habit list comes
      step('T1', () => { const w = world(), A = dev('A', { habitcfg: H('walk'), notes: [{ id: 'n1', text: 'short', created: todayStr() }], entries: E('walk') }), B = dev('B', { entries: E('walk') });
        w.go(A); w.go(B); w.go(A); w.go(B); w.go(A);
        as(A, () => { const n = DB.notes(); n[0].text = 'LONG ' + 'x'.repeat(3000); DB.saveNotes(n); }); w.go(A);
        const r1 = w.go(B, 1000), t1 = JSON.parse(B.o['dp.notes'])[0].text.length, r2 = w.go(B, 1000), r3 = w.go(A), r4 = w.go(B, 1000);
        ok('T1a Drive full: a longer note written on A survives a full phone B', JSON.parse(A.o['dp.notes'])[0].text.length > 1000, { r1, t1, r2, r3, r4, A: JSON.parse(A.o['dp.notes'])[0].text.slice(0, 20) });
        as(A, () => saveHabitCfg(habitCfg().concat({ key: 'violin', emoji: '*', label: 'V'.repeat(300) }))); w.go(A);
        const q1 = w.go(B, 100), q2 = w.go(B, 100), q3 = w.go(A);
        ok('T1b Drive full: a habit added on A survives a full phone B', hk(A).includes('violin'), { q1, q2, q3, A: hk(A), B: hk(B) }); });
      // T2: Sheet: a phone with little room links to the Sheet that holds years of days
      step('T2', () => { const days = {}; for (let i = 1; i < 28; i++) days['2025-03-' + String(i).padStart(2, '0')] = { journal: 'y'.repeat(300), updatedAt: '2025-03-28T00:00:00.000Z' };
        const A = dev('A', { settings: { syncUrl: U }, entries: days }); as(A, () => pushState(true)); const n0 = Object.keys(JSON.parse(cell).entries).length;
        const P = dev('P', { entries: { '2024-01-01': { journal: 'mine', updatedAt: '2024-01-01T00:00:00.000Z' } }, habitcfg: H('walk') });
        let err = ''; as(P, () => { DB.saveSettings(Object.assign(DB.settings(), { syncUrl: U })); Drive.sheetLink(U); pullFirstSet(U); limit = total() + 5000; try { sheetTake(U, JSON.parse(cell)); } catch (e) { err = e.message; } });
        ok('T2 Sheet, first read with little room: the days in the Sheet are still there', Object.keys(JSON.parse(cell).entries).length >= n0, { n0, now: Object.keys(JSON.parse(cell).entries).length, err, hold: P.o['dp.pullFirst'] || null }); });
      // T3: the link is cleared (or Drive connected) while the Sheet is still answering
      step('T3', () => { const A = dev('A', { settings: { syncUrl: U }, entries: E('walk') }); as(A, () => { saveHabitCfg(H('walk')); pushState(true); });
        const P = dev('P', { habitcfg: H('chess', 'violin'), entries: E('chess'), touched: 5 });
        as(P, () => { DB.saveSettings(Object.assign(DB.settings(), { syncUrl: U })); Drive.sheetLink(U, ''); pullFirstSet(U); let res; const before = new Set(Object.keys(window)); pullState((o, y) => { res = [o, y]; });
          const cb = Object.keys(window).find(k => /^dpcb/.test(k) && !before.has(k) ); DB.saveSettings(Object.assign(DB.settings(), { syncUrl: '' })); Drive.sheetLink('', U); pullFirstSet(''); window[cb](JSON.parse(cell), { script: 2 }); });
        ok('T3 Sheet link cleared before the answer came: the habits of this phone stay', /chess/.test(hk(P)), { P: hk(P), url: P.o['dp.settings'] }); });
      // T4: N new version, A still on v309 (its state has no `has`)
      const old = f => { cell && (cell = JSON.stringify(Object.assign(JSON.parse(cell), { has: undefined }))); };
      const pairs = () => { const A = dev('A', { settings: { syncUrl: U }, entries: E('walk') }); as(A, () => { saveHabitCfg(H('walk', 'run')); pushState(true); }); old();
        const N = dev('N', { habitcfg: H('chess', 'yoga'), entries: E('chess') }); as(N, () => { DB.saveSettings(Object.assign(DB.settings(), { syncUrl: U })); Drive.sheetLink(U, ''); pullFirstSet(U); sheetTake(U, JSON.parse(cell)); });
        const pullA = () => as(A, () => { clock += 6e4; const p = posts; applyRemoteState(JSON.parse(cell)); flushPush(); if (posts !== p) old(); }), pullN = () => as(N, () => { clock += 6e4; sheetTake(U, JSON.parse(cell)); });
        const delA = k => { as(A, () => { clock += 6e4; saveHabitCfg(habitCfg().filter(h => h.key !== k)); }); old(); }; pullA(); pullN(); return { A, N, pullA, pullN, delA }; };
      step('T4a', () => { const { A, N, pullA, pullN, delA } = pairs(), s0 = hk(A) + ' | ' + hk(N); delA('chess'); pullN(); pullA(); const s1 = hk(A) + ' | ' + hk(N); delA('run'); pullN(); pullA(); const s2 = hk(A) + ' | ' + hk(N); delA('chess'); pullN(); pullA();
        ok('T4a Sheet, A on v309 deletes a joined habit: stays deleted', !/chess/.test(hk(A) + hk(N)), { s0, s1, s2, end: hk(A) + ' | ' + hk(N) }); });
      step('T4b', () => { const { A, N, pullA, pullN, delA } = pairs(), s0 = hk(A) + ' | ' + hk(N); as(N, () => { clock += 6e4; saveHabitCfg(habitCfg().filter(h => h.key !== 'chess')); }); pullA(); const s1 = hk(A) + ' | ' + hk(N); delA('run'); pullN(); pullA(); const s2 = hk(A) + ' | ' + hk(N); delA('run'); pullN(); pullA();
        ok('T4b Sheet, N deleted a joined habit; later A on v309 deletes another: stays deleted', !/run/.test(hk(A) + hk(N)), { s0, s1, s2, end: hk(A) + ' | ' + hk(N) }); });
      // T5: C adds a habit offline, P joins and then adds one too, C comes online
      step('T5', () => { const w = world(), C = dev('C', { habitcfg: H('walk'), entries: E('walk') }), P = dev('P', { habitcfg: H('chess'), entries: E('chess') });
        w.go(C); as(C, () => saveHabitCfg(habitCfg().concat(H('yoga')))); clock += 36e5; w.go(P); as(P, () => saveHabitCfg(habitCfg().concat(H('guitar')))); w.go(P); for (let i = 0; i < 3; i++) { w.go(C); w.go(P); }
        ok('T5 Drive: a habit added offline on C before P joined and P added one: it stays', /yoga/.test(hk(C)) && /yoga/.test(hk(P)), { C: hk(C), P: hk(P) }); });
      // T7: C's clock runs behind the stamp its list has
      step('T7', () => { const w = world(), C = dev('C', { habitcfg: H('walk'), cfgAt: { habitcfg: clock + 36e5 }, entries: E('walk') }), P = dev('P', { habitcfg: H('chess'), entries: E('chess') });
        w.go(C); as(C, () => saveHabitCfg(habitCfg().concat(H('yoga')))); w.go(P); for (let i = 0; i < 3; i++) { w.go(C); w.go(P); }
        ok('T7 Drive: the same, P changes nothing, C clock an hour behind its last stamp', /yoga/.test(hk(C)) && /yoga/.test(hk(P)), { C: hk(C), P: hk(P) }); });
      // T6: A and B share a Sheet for months, in step; A moves to Drive, deletes a habit; then B moves
      step('T6', () => { const w = world(), A = dev('A', { settings: { syncUrl: U }, entries: E('walk') }), B = dev('B', { settings: { syncUrl: U }, entries: E('walk') }); as(A, () => { saveHabitCfg(H('walk', 'run', 'swim')); pushState(true); }); as(B, () => sheetTake(U, JSON.parse(cell))); as(A, () => sheetTake(U, JSON.parse(cell)));
        const move = d => as(d, () => { Drive.sheetLink('', U); DB.saveSettings(Object.assign(DB.settings(), { syncUrl: '' })); pullFirstSet(''); });
        move(A); w.go(A); as(A, () => saveHabitCfg(habitCfg().filter(h => h.key !== 'run'))); w.go(A); const s = hk(A) + ' | ' + hk(B); move(B); for (let i = 0; i < 3; i++) { w.go(B); w.go(A); }
        ok('T6 two phones of one Sheet move to Drive one after the other: a habit deleted in between stays deleted', !/run/.test(hk(A) + hk(B)), { s, end: hk(A) + ' | ' + hk(B) }); });
      // T8: reconnect unchanged after the sync file was deleted by hand; then a second device joins
      step('T8', () => { const w = world(), P = dev('P', { habitcfg: H('chess', 'yoga'), entries: E('chess') }), Q = dev('Q', { habitcfg: H('walk'), entries: E('walk') });
        w.go(P); as(P, () => Drive.disconnect()); P.on = false; w.files.clear(); w.go(P); const has = JSON.parse(P.o['dp.drive']).has; for (let i = 0; i < 3; i++) { w.go(Q); w.go(P); }
        ok('T8 Drive: reconnect after the file was deleted by hand, then a second device joins: habits of the first stay', /chess/.test(hk(P)) && /chess/.test(hk(Q)), { has, P: hk(P), Q: hk(Q) }); });
      const days = (n, len) => { const o = {}; for (let i = 0; i < n; i++) o[addDays('2025-03-01', i)] = { journal: 'y'.repeat(len), updatedAt: '2025-03-28T00:00:00.000Z' }; return o; };
      // U1: Sheet, first read; room for the set-up but not for the days
      [20000, 60000].forEach(room => step('U1 ' + room, () => {
        const A = dev('A', { settings: { syncUrl: U }, entries: days(300, 300) }); as(A, () => pushState(true)); const n0 = Object.keys(JSON.parse(cell).entries).length;
        const P = dev('P', { entries: { '2024-01-01': { journal: 'mine', updatedAt: '2024-01-01T00:00:00.000Z' } }, habitcfg: H('walk') });
        let err = '', used0; as(P, () => { DB.saveSettings(Object.assign(DB.settings(), { syncUrl: U })); Drive.sheetLink(U); pullFirstSet(U); used0 = total(); limit = used0 + room; try { sheetTake(U, JSON.parse(cell)); } catch (e) { err = e.message; } });
        ok('U1 Sheet, first read, room ' + room + ': the days in the Sheet are still there', Object.keys(JSON.parse(cell).entries).length >= n0, { n0, now: Object.keys(JSON.parse(cell).entries).length, err, hold: P.o['dp.pullFirst'] || null }); }));
      // U2: Sheet, both linked for months, new version on both; B's storage is nearly full
      step('U2', () => { const A = dev('A', { settings: { syncUrl: U }, entries: E('walk') }), B = dev('B', { settings: { syncUrl: U }, entries: E('walk') });
        as(A, () => { DB.saveNotes([{ id: 'n1', text: 'short', created: todayStr() }]); pushState(true); }); as(B, () => sheetTake(U, JSON.parse(cell))); as(A, () => sheetTake(U, JSON.parse(cell))); as(B, () => sheetTake(U, JSON.parse(cell)));
        as(A, () => { clock += 6e4; const n = DB.notes(); n[0].text = 'LONG ' + 'x'.repeat(3000); DB.saveNotes(n); });
        let err = []; for (let i = 0; i < 2; i++) as(B, () => { clock += 6e4; limit = total() + 1000; try { sheetTake(U, JSON.parse(cell)); } catch (e) { err.push(e.message); } }); const inCell = JSON.parse(cell).notes[0].text.length; as(A, () => { clock += 6e4; sheetTake(U, JSON.parse(cell)); });
        ok('U2 Sheet: a longer note written on A survives a full phone B', JSON.parse(A.o['dp.notes'])[0].text.length > 1000, { err, inCell, A: JSON.parse(A.o['dp.notes'])[0].text.slice(0, 20) }); });
      // U3b: the same without any joining, two devices that met long ago (what v309 does as well)
      step('U3b', () => { const w = world(), C = dev('C', { habitcfg: H('walk'), entries: E('walk') }), P = dev('P', { habitcfg: H('chess'), entries: E('chess') }); for (let i = 0; i < 3; i++) { w.go(C); w.go(P); }
        as(C, () => saveHabitCfg(habitCfg().concat(H('yoga')))); clock += 36e5; as(P, () => saveHabitCfg(habitCfg().concat(H('guitar')))); w.go(P); for (let i = 0; i < 3; i++) { w.go(C); w.go(P); } ok('U3b devices that met long ago, both add a habit offline: both stay', /yoga/.test(hk(C)) && /guitar/.test(hk(C)), { C: hk(C), P: hk(P) }); });
      // U4: damaged lists, one kind at a time
      [['tasks', [null, { id: 't1', text: 'a', created: todayStr() }]], ['notes', [null]], ['events', [null]], ['reminders', [null]], ['fintx', [null]], ['projects', [null]], ['timelog', [null, 5]], ['deepcfg', [{ id: 'zz', title: 'Z', nums: [null] }]], ['habitcfg', [{ emoji: 'x' }]], ['finset', []], ['gymcfg', { ex: null }], ['daycfg', [{ id: 'q' }]]].forEach(([k, v]) => step('U4 ' + k, () => {
        const A = dev('A', { settings: { syncUrl: U }, entries: E('walk') }); as(A, () => pushState(true)); const s = Object.assign(JSON.parse(cell), { [k]: v, touched: 9e12, cfgAt: { [k]: 9e12 } }), P = dev('P', { entries: E('walk') }), bad = []; let err = '', ok0 = [];
        as(P, () => { const run = to => { Object.keys(RENDER).forEach(n => { try { RENDER[n](); } catch (e) { to.push(n + ': ' + e.message.slice(0, 70)); } }); ['reloadCfg', 'checkReminders'].forEach(f => { try { window[f](); } catch (e) { to.push(f + ': ' + e.message.slice(0, 70)); } }); }; run(ok0);
          DB.saveSettings(Object.assign(DB.settings(), { syncUrl: U })); Drive.sheetLink(U); pullFirstSet(U); try { sheetTake(U, s); } catch (e) { err = e.message; } run(bad); });
        ok('U4 damaged ' + k + ' breaks no screen', bad.length === ok0.length, { err, bad: bad.slice(0, 5), before: ok0.length, stored: String(P.o['dp.' + k]).slice(0, 80) }); }));
      // U5: P deletes a habit, its last upload was made without reading; it disconnects and comes back unchanged
      step('U5', () => { const w = world(), C = dev('C', { habitcfg: H('walk'), entries: E('walk') }), P = dev('P', { habitcfg: H('chess', 'yoga'), entries: E('chess') }); for (let i = 0; i < 3; i++) { w.go(C); w.go(P); }
        as(C, () => DB.saveTasks([{ id: 'ct', text: 'c', created: todayStr() }])); w.go(C, null, true); as(P, () => saveHabitCfg(habitCfg().filter(h => h.key !== 'yoga'))); w.go(P, null, true); as(P, () => Drive.disconnect()); P.on = false; const s = hk(P); for (let i = 0; i < 3; i++) { w.go(P); w.go(C); }
        ok('U5 Drive: a habit deleted, then disconnect and connect again: it stays deleted', !/yoga/.test(hk(P) + hk(C)), { s, was: P.o['dp.driveWas'], P: hk(P), C: hk(C) }); });
      // U6: Sheet: v309 phone A drops `has`; N joined earlier, N2 joins later; N2 deletes a habit everybody has
      step('U6', () => { const old = () => { cell = JSON.stringify(Object.assign(JSON.parse(cell), { has: undefined })); }, A = dev('A', { settings: { syncUrl: U }, entries: E('walk') }); as(A, () => { saveHabitCfg(H('walk', 'run')); pushState(true); }); old();
        const j = d => as(d, () => { clock += 6e4; DB.saveSettings(Object.assign(DB.settings(), { syncUrl: U })); Drive.sheetLink(U, ''); pullFirstSet(U); sheetTake(U, JSON.parse(cell)); }), N = dev('N', { habitcfg: H('chess'), entries: E('chess') }), M = dev('M', { habitcfg: H('swim'), entries: E('swim') });
        j(N); as(A, () => { clock += 6e4; applyRemoteState(JSON.parse(cell)); DB.saveTasks([{ id: 'x', text: 'x', created: todayStr() }]); }); old(); j(M); const s = hk(M); as(M, () => { clock += 6e4; saveHabitCfg(habitCfg().filter(h => h.key !== 'run')); }); as(N, () => { clock += 6e4; sheetTake(U, JSON.parse(cell)); }); as(M, () => { clock += 6e4; sheetTake(U, JSON.parse(cell)); });
        ok('U6 Sheet: A on v309, N and M joined; M deletes a habit all three have: it stays deleted', !/run/.test(hk(M) + hk(N)), { s, N: hk(N), M: hk(M) }); });
      // U7: the link in Settings is swapped for Drive while the Sheet is still answering
      step('U7', () => { const w = world(), A = dev('A', { settings: { syncUrl: U }, entries: E('walk') }); as(A, () => { saveHabitCfg(H('walk')); saveActCfg(actCfg().concat({ id: 'aa', name: 'AA', emoji: '*', color: '#fff' })); pushState(true); });
        const P = dev('P', { habitcfg: H('chess'), actcfg: DEFAULT_TIME_ACTS.concat({ id: 'violin', name: 'Violin', emoji: '*', color: '#abc' }), entries: E('chess'), timelog: [{ id: 'v1', act: 'violin', start: clock - 9e6, end: clock - 6e6, upd: clock - 6e6 }] });
        as(P, () => { DB.saveSettings(Object.assign(DB.settings(), { syncUrl: U })); Drive.sheetLink(U, ''); pullFirstSet(U); pullState(() => {}); const cb = Object.keys(window).filter(k => /^dpcb/.test(k)).sort().pop(); Drive.sheetLink('', U); DB.saveSettings(Object.assign(DB.settings(), { syncUrl: '' })); pullFirstSet(''); T.begin({ root: 'R' }); window[cb](JSON.parse(cell), { script: 2 }); }); P.on = true; w.go(P);
        ok('U7 Drive connected before the Sheet answered: own habits and activities stay', /chess/.test(hk(P)) && /violin/.test(P.o['dp.actcfg']), { P: hk(P), acts: JSON.parse(P.o['dp.actcfg']).map(a => a.id).slice(-2) }); });
      // a phone linked for months with little room left: what does not fit there stays in the Sheet
      const day = (d, j) => { const e = DB.entries(); e[d] = { journal: j, updatedAt: new Date(Date.now()).toISOString() }; DB.saveEntries(e); };
      [30000, 0].forEach(big => { cell = '';
        const A = dev('A', { settings: { syncUrl: U } }), B = dev('B', { settings: { syncUrl: U } });
        as(A, () => { day('2026-12-01', 'first'); pushState(true); }); for (let i = 0; i < 2; i++) [B, A].forEach(d => as(d, () => { clock += 6e4; sheetTake(U, JSON.parse(cell)); }));
        as(A, () => { clock += 6e4; for (let i = 2; i < 7; i++) day('2026-12-0' + i, 'a day written on A'); DB.saveTasks([{ id: 'ta', text: 'task of A', created: '2026-12-02' }]); if (big) DB.saveDocs([{ id: 'doc', title: 'long', body: 'x'.repeat(big), created: 1 }]); });
        const before = Object.keys(JSON.parse(cell).entries).length; let err = '';
        as(B, () => { clock += 6e4; limit = total() + 6000; try { sheetTake(U, JSON.parse(cell)); } catch (e) { err = e.message; } flushPush(); clock += 6e4; day('2026-12-08', 'B'); });
        const now = JSON.parse(cell); ok('Z1 Sheet, B linked for months has 6 kB left, A wrote 5 days and ' + (big ? 'a long article' : 'no article') + ', B opens and logs a day: the days of A are still in the Sheet', Object.keys(now.entries).length >= before, { before, after: Object.keys(now.entries), tasks: now.tasks.length, docs: now.docs.length, err, onB: Object.keys(JSON.parse(B.o['dp.entries'])).length }); });
      step('Z1b', () => { const P = dev('P', { settings: { syncUrl: U }, entries: E('walk') }); as(P, () => pushState(true)); const big = JSON.parse(cell); big.notes = [{ id: 'big', text: 'x'.repeat(30000), created: todayStr() }]; big.listAt = { notes: { big: clock } }; big.touched = clock + 1; const p0 = posts;
        as(P, () => { limit = total() + 6000; try { sheetTake(U, big); } catch (e) {} limit = 0; pushState(true); }); const held = posts === p0, mark = P.o['dp.pullFirst'];
        as(P, () => sheetTake(U, big)); const free = JSON.parse(P.o['dp.notes'] || '[]').length === 1 && !P.o['dp.pullFirst']; as(P, () => { day('2026-12-09', 'P'); pushState(true); });
        ok('Z1b Sheet: a phone that could not take it in sends nothing, also after a restart; with room again it reads, then sends', held && !!mark && free && posts > p0 && JSON.parse(cell).notes.length === 1, { held, mark, free, posts, p0 }); });
    } finally { limit = 0; Storage.prototype.setItem = setW; try { flushPush(); } catch (e) {} load(before); Date.now = nowW; window.toast = toastW; window.fetch = fetchW; }
  })();

  /* Daily life after they met: three devices on one Drive add and remove habits and activities, often without a connection, with clocks that
     differ, late lists, uploads made without reading or whose answer never came, a storage that is full for a moment, and a device that leaves and comes back.
     What one device added and nobody removed is on all of them; what was gone everywhere stays gone; they agree; and then it is quiet. */
  (function () {
    const T = Drive._t, U = 'https://script.google.com/macros/s/TEST/exec', setW = Storage.prototype.setItem, toastW = window.toast, nowW = Date.now, was = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('dp.')) was[k] = localStorage.getItem(k); }
    let limit = 0, skew = 0, clock = nowW() - 9e8; Date.now = () => (clock += 7) + skew; window.toast = () => {};
    const total = (k0, v0) => { let n = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k !== k0) n += k.length + localStorage.getItem(k).length; } return n + (k0 ? k0.length + String(v0).length : 0); };
    Storage.prototype.setItem = function (k, v) { if (limit && total(k, v) > limit) { const e = new Error('QuotaExceededError'); e.name = 'QuotaExceededError'; throw e; } return setW.call(this, k, v); };
    const all = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('dp.')) o[k] = localStorage.getItem(k); } return o; };
    const load = d => { limit = 0; Object.keys(all()).forEach(k => localStorage.removeItem(k)); Object.keys(d.o).forEach(k => localStorage.setItem(k, d.o[k])); skew = d.skew; reloadCfg(); }, save = d => { limit = 0; d.o = all(); };
    const bad = []; let runs = 0, fulls = 0;
    try {
      for (let seed = 1; seed <= 14 && bad.length < 3; seed++) {
        let x = seed * 7919 + 5; const rnd = n => { x = (x * 1103515245 + 12345) & 0x7fffffff; return (x >> 8) % n; };
        const files = new Map(), old = []; let id = 0, n = 0; const live = new Set(), dead = new Set(), fromSheet = rnd(2) === 1, trace = [];
        const names = () => habitCfg().map(h => 'h:' + h.key).concat(actCfg().map(a => 'a:' + a.id));
        const dev = ['a', 'b', 'c'].map((q, i) => {
          const d = { q, on: false, o: {}, skew: [0, 0, 9e4, -9e4, -36e5][rnd(5)] }; load(d); const s = fromSheet ? 'x' : q;
          saveHabitCfg([{ key: s + '1', emoji: '⭐', label: 'one' }, { key: s + '2', emoji: '⭐', label: 'two' }]); DB.saveNotes([{ id: s + 'n', text: 'note of ' + s, created: '2026-01-01' }]);
          if (fromSheet) { const st = DB.settings(); st.syncUrl = U; DB.saveSettings(st); Drive.sheetSeen(U, Drive.setupIn(syncState(0))); Drive.sheetLink('', U); st.syncUrl = ''; DB.saveSettings(st); }
          names().filter(k => /^h:/.test(k)).forEach(k => live.add(k)); save(d); return d;
        });
        const go = (d, o) => {
          load(d); clock += 1000 * (1 + rnd(90)); if (!d.on) { T.begin({ email: 'x', root: 'R' }); d.on = true; }
          if (o.room != null) limit = total() + o.room;
          const g = T.round(o.push ? { push: true } : {}); let res;
          try {
            let r = g.next();
            while (!r.done) {
              const q = r.value; let v;
              if (q.op === 'list') { const now = [...files.values()].map(f => ({ id: f.id, dev: f.dev, t: f.t, saw: f.saw })); v = o.late && old.length ? old[old.length - 1].filter(f => files.has(f.id)) : now; old.push(now); }
              else if (q.op === 'get') v = files.get(q.id).text;
              else if (q.op === 'put') { const b = JSON.parse(q.text), k = q.id && files.has(q.id) ? q.id : 'f' + (++id); files.set(k, { id: k, dev: b.dev, t: q.t, saw: q.saw, text: q.text }); v = { id: k }; if (o.lost) throw T.bad('offline'); }
              else if (q.op === 'mark') { const f = files.get(q.id); if (f) f.saw = Object.assign({}, f.saw, q.saw); } else if (q.op === 'drop') q.ids.forEach(i => files.delete(i)); else v = false;
              r = g.next(v);
            }
            res = r.value;
          } catch (e) { res = 'threw ' + (e.why || e.message); if (e.why === 'full') fulls++; else if (e.why !== 'offline') bad.push(['seed ' + seed, d.q, res]); }
          save(d); trace.push(d.q + (o.push ? ' push ' : o.late ? ' late ' : o.room != null ? ' full ' : ' sync ') + res); return res;
        };
        const settle = () => { for (let i = 0; i < 4; i++) dev.forEach(d => go(d, {})); };
        for (let step = 0; step < 34 && bad.length < 3; step++) {
          const d = dev[rnd(3)], act = rnd(12);
          if (act < 3) { load(d); const k = 'k' + (++n); if (d.on || !fromSheet) { if (rnd(3)) { saveHabitCfg(habitCfg().concat({ key: k, emoji: '⭐', label: k + ' ' + 'y'.repeat(rnd(300)) })); live.add('h:' + k); } else { saveActCfg(actCfg().concat({ id: k, name: k, emoji: '⭐', color: '#fff' })); live.add('a:' + k); } trace.push(d.q + ' adds ' + k); } save(d); }
          else if (act === 3) { load(d); const l = habitCfg(), h = l[rnd(l.length)]; if (h && l.length > 1 && d.on) { saveHabitCfg(l.filter(y => y !== h)); live.delete('h:' + h.key); trace.push(d.q + ' removes ' + h.key); } save(d); }
          else if (act < 7) go(d, { lost: rnd(5) === 0 });
          else if (act === 7) { if (d.on) go(d, { push: true }); }
          else if (act === 8) go(d, { late: true });
          else if (act === 9) { load(d); const st = DB.notes(); if (st[0]) st[0].text += ' ' + step + 'z'.repeat(rnd(500)); DB.saveNotes(st); save(d); go(dev[rnd(3)], { room: rnd(1200) }); }
          else if (act === 10) { if (d.on && !/threw/.test(go(d, {}))) { load(d); Drive.disconnect(); d.on = false; save(d); trace.push(d.q + ' leaves'); for (let i = 0; i < rnd(3); i++) go(dev.filter(y => y !== d)[rnd(2)], {}); go(d, {}); } }
          else {
            settle(); load(dev[0]); const have = new Set(names()); save(dev[0]);
            live.forEach(k => { if (!have.has(k)) bad.push(['seed ' + seed, step, 'lost ' + k, trace.slice(-25)]); }); dead.forEach(k => { if (have.has(k)) bad.push(['seed ' + seed, step, 'came back ' + k, trace.slice(-25)]); });
            have.forEach(k => { if (/^h:/.test(k)) live.add(k); }); for (let i = 1; i <= n; i++) if (!have.has('h:k' + i) && !have.has('a:k' + i)) dead.add('h:k' + i);
            ['dp.habitcfg', 'dp.actcfg', 'dp.notes'].forEach(k => { if (new Set(dev.map(y => canonJSON(JSON.parse(y.o[k] || 'null') || (k === 'dp.actcfg' ? DEFAULT_TIME_ACTS : [])))).size > 1) bad.push(['seed ' + seed, step, 'not the same: ' + k, dev.map(y => String(y.o[k]).slice(0, 200)), trace.slice(-25)]); });
            const at = () => [...files.values()].map(f => f.t).join(), t0 = at(); dev.forEach(y => go(y, {})); if (at() !== t0) bad.push(['seed ' + seed, step, 'still writing with nothing new', trace.slice(-12)]);
          }
        }
        runs++;
      }
    } finally { limit = 0; skew = 0; Storage.prototype.setItem = setW; Date.now = nowW; window.toast = toastW; Object.keys(all()).forEach(k => localStorage.removeItem(k)); Object.keys(was).forEach(k => localStorage.setItem(k, was[k])); reloadCfg(); }
    ok(`drive life: three devices add and remove things in any order, offline, late, full, leaving and coming back (${runs} runs, ${fulls} with a full storage): nothing added is lost, nothing removed comes back, all agree`, !bad.length && fulls > 1, bad);
  })();

  /* ---------- Understand meaning (mind.js, Settings ▸ Labs, off). The model itself: tests/mind-flow.mjs in a browser ---------- */
  (() => {
    ok('mind: it loads and is off', !!window.Mind && !Mind.on() && !Mind.ready() && Mind.askHTML() === '');
    if (!window.Mind) return;
    const P = Mind.pieces;
    ok('mind: an entry becomes sentences', P('Went to work. Boss shouted again! Then home\nSlept badly').join('|') === 'Went to work.|Boss shouted again! Then home|Slept badly' && P('Tired.\nSlept badly').length === 2, P('Went to work. Boss shouted again! Then home\nSlept badly'));
    ok('mind: a sentence with crisis words is never read', !P('Long day at work. I want to die. Ate rice at home.').some(x => rtHard(x)) && P('I want to die').length === 0);
    ok('mind: headings, links and import lines are left out, a tag is read as a word', P('Grateful for: my sister calling\nhttps://x.y/z\nActivities: gym, tea\nlong day #work_stress again').join('|') === 'my sister calling|long day #work_stress again' && Mind.plain('long day #work_stress again') === 'long day work stress again', P('Grateful for: my sister calling\nhttps://x.y/z\nActivities: gym, tea\nlong day #work_stress again'));
    ok('mind: Tamil and Hindi sentences are cut too', P('இன்று வேலை அதிகம். தூக்கம் வரவில்லை என்று நினைக்கிறேன்.').length >= 1 && P('आज नींद नहीं आई। बॉस ने फिर डाँटा।').length === 2);
    ok('mind: a very long sentence is cut into parts of 40 words at most', P(Array(130).fill('word').join(' ')).every(x => x.split(' ').length <= 40) && P(Array(130).fill('word').join(' ')).join(' ').split(' ').length === 130);
    const v = (...a) => Int8Array.from(a), g = Mind.group([v(100, 0, 0), v(90, 20, 0), v(95, 5, 9), v(0, 100, 0), v(0, 0, 100), v(5, 96, 0)], .8);
    ok('mind: the closest sentences make a group, two alone do not', g.length === 1 && g[0].c.slice().sort().join() === '0,1,2' && g[0].c.includes(g[0].mid), JSON.stringify(g));
    ok('mind: the same sentence has the same key, another has another', Mind.key('Boss shouted') === Mind.key('boss shouted') && new Set(Array.from({ length: 4000 }, (_, i) => Mind.key('line ' + i))).size === 4000);
    const was = localStorage.getItem('dp.thoughts'), wm = localStorage.getItem('dp.mind'), T = todayStr();
    try {
      rtSave([{ id: 'w:1', w: 'What if I fail <b>', d: addDays(T, -7), ask: T }, { id: 'w:2', w: 'later', d: T, ask: addDays(T, 5) }, { id: 'f:x', key: 'x', say: 'x', fit: 1 }]);
      ok('mind: nothing is asked while it is off', Mind.askHTML() === '');
      localStorage.setItem('dp.mind', '{"on":1}');
      ok('mind: a worry comes back on its day, as text, one at a time', /What if I fail &lt;b&gt;/.test(Mind.askHTML()) && !/later/.test(Mind.askHTML()));
      ok('mind: worries change nothing about Fits and What helped', rtMarks().x === 1 && rtHelps('x').length === 0 && Object.keys(rtMarks()).length === 1);
      ok('mind: the count waits for 5 answers', Mind.tally() === '' && (rtSave(['no', 'no', 'no', 'part', 'yes'].map((o, i) => ({ id: 'w:' + i, w: 'a' + i, d: T, out: o }))), /5 worries\. 3 did not happen, 1 did partly, 1 did\./.test(Mind.tally())), Mind.tally());
      ok('mind: on without a model changes nothing yet', Mind.on() && !Mind.ready());
    } finally { if (was != null) localStorage.setItem('dp.thoughts', was); else localStorage.removeItem('dp.thoughts'); if (wm != null) localStorage.setItem('dp.mind', wm); else localStorage.removeItem('dp.mind'); }
    ok('mind: which model a phone has is never in a backup', !BACKUP_KEYS.includes('mind'));
  })();

  /* ---------- Weekly review against each habit's own plan, and last week's focus ---------- */
  (() => {
    const keys = ['dp.habitcfg', 'dp.entries', 'dp.settings', 'dp.logsec', 'dp.timelog', 'dp.health'];
    const snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const realToday = todayStr, snapLog = logDate, snapDraft = draft;
    const T = '2026-11-26';                                   // a Thursday; the review's window is Fri 20 – Thu 26 Nov
    window.todayStr = x => (x ? realToday(x) : T);
    const setCfg = cfg => { localStorage.setItem('dp.habitcfg', JSON.stringify(cfg)); reloadCfg(); };
    const rv = () => (coachReview() || []).map(l => l.t).join(' | ');
    try {
      localStorage.setItem('dp.timelog', '[]'); localStorage.setItem('dp.health', '{}');
      const s0 = DB.settings(); delete s0.weekStart; DB.saveSettings(s0);
      setCfg([{ key: 'run', emoji: '🏃', label: 'Run', sched: { days: [1, 3, 5] } },   // Mon, Wed, Fri
              { key: 'read', emoji: '📖', label: 'Read' }]);
      const E = {};
      const day = (d, h) => { E[d] = { mood: 6, habits: h }; };
      day('2026-11-20', { run: true, read: true }); day('2026-11-21', { read: true }); day('2026-11-22', { read: true });
      day('2026-11-23', { run: true, read: true }); day('2026-11-24', {}); day('2026-11-25', { run: true, read: true });
      localStorage.setItem('dp.entries', JSON.stringify(E));
      let r = rv();
      ok('weekly review: a Mon/Wed/Fri habit done on all three is judged out of 3, not 7', /Run<\/b> \(3\/3\)/.test(r) && !/Run<\/b> \(3\/7\)/.test(r), r);
      ok('weekly review: …so it is the most consistent, and the daily habit missed twice needs love', /Most consistent: <b>🏃 Run<\/b>/.test(r) && /Needs love: <b>📖 Read<\/b> \(5\/6\)/.test(r), r);
      ok('weekly review: today, not ticked yet, is not held against a habit', !/\(\d\/7\)/.test(r), r);
      // N a week: 2 of 3 done this week, the week still open; last week done in full
      setCfg([{ key: 'gym', emoji: '💪', label: 'Gym', sched: { week: 3 } }, { key: 'read', emoji: '📖', label: 'Read' }]);
      const G = {};
      ['2026-11-16', '2026-11-18', '2026-11-20'].forEach(d => { G[d] = { mood: 6, habits: { gym: true, read: true } }; });
      ['2026-11-21', '2026-11-22', '2026-11-25'].forEach(d => { G[d] = { mood: 6, habits: { read: true } }; });
      ['2026-11-23', '2026-11-24'].forEach(d => { G[d] = { mood: 6, habits: { gym: true, read: true } }; });
      localStorage.setItem('dp.entries', JSON.stringify(G));
      r = rv();
      ok('weekly review: a 3-a-week habit on track is not "needs love" for its rest days', !/Needs love/.test(r) && /Most consistent: <b>📖 Read<\/b> \(6\/6\)/.test(r), r);
      // a habit added yesterday is judged from that day; a hidden one not at all
      setCfg([{ key: 'read', emoji: '📖', label: 'Read' }, { key: 'new', emoji: '🌱', label: 'New', added: '2026-11-24' },
              { key: 'old', emoji: '🗃', label: 'Old', hidden: true }]);
      const N = {}; ['2026-11-20', '2026-11-21', '2026-11-22', '2026-11-23', '2026-11-24'].forEach(d => { N[d] = { mood: 6, habits: { read: true } }; });
      N['2026-11-25'] = { mood: 6, habits: { read: true, new: true } };
      localStorage.setItem('dp.entries', JSON.stringify(N));
      r = rv();
      ok('weekly review: a habit added mid-week counts from the day it was added', /Needs love: <b>🌱 New<\/b> \(1\/2\)/.test(r), r);
      ok('weekly review: …and a hidden habit is never named', !/Old/.test(r), r);
      ok('Polymath: a habit added later does not lower the days before it', polymath(N['2026-11-21'], '2026-11-21').discipline === 100 && polymath(N['2026-11-24'], '2026-11-24').discipline === 50, [polymath(N['2026-11-21'], '2026-11-21'), polymath(N['2026-11-24'], '2026-11-24')]);
      // one good day is not yet "most consistent", and a habit done every planned day never hides one that was missed
      setCfg([{ key: 'new', emoji: '🌱', label: 'New', added: '2026-11-25' }, { key: 'read', emoji: '📖', label: 'Read' }, { key: 'walk', emoji: '🚶', label: 'Walk' }]);
      const O = {}; ['2026-11-20', '2026-11-21', '2026-11-22', '2026-11-23', '2026-11-24', '2026-11-25'].forEach((d, i) => { O[d] = { mood: 6, habits: { read: true, walk: i > 1, new: d === '2026-11-25' } }; });
      localStorage.setItem('dp.entries', JSON.stringify(O));
      r = rv();
      ok('weekly review: a habit done on its only day does not beat one done six times', /Most consistent: <b>📖 Read<\/b> \(6\/6\)/.test(r) && /Needs love: <b>🚶 Walk<\/b> \(4\/6\)/.test(r), r);
      setCfg([{ key: 'read', emoji: '📖', label: 'Read' }]);
      localStorage.setItem('dp.entries', JSON.stringify({ '2026-11-24': { mood: 6, habits: { read: true } }, '2026-11-25': { mood: 6, habits: { read: true } } }));
      r = rv();
      ok('weekly review: days not logged are not held against a habit', !/Needs love/.test(r) && /Read<\/b> \(2\/2\)/.test(r), r);
      ok('weekly review: one habit is not both most consistent and needs love', !(/Most consistent: <b>📖 Read/.test(r) && /Needs love: <b>📖 Read/.test(r)), r);

      // a workout ticked as the Workout habit (no Gym log) is a workout day too, as Month in review counts it
      setCfg([{ key: 'workout', emoji: '💪', label: 'Workout' }]);
      localStorage.setItem('dp.entries', JSON.stringify({ '2026-11-23': { mood: 7, habits: { workout: true } }, '2026-11-24': { mood: 7, habits: { workout: true } },
        '2026-11-25': { mood: 5, habits: { workout: false } }, '2026-11-22': { mood: 6, habits: {}, workoutsDone: 3 } }));
      r = rv();
      ok('weekly review: Worked out counts the Workout habit and the Gym log', /Worked out <b>3\/7<\/b>/.test(r), r);
      // ---- last week's focus, at the top of this week's review ----
      localStorage.setItem('dp.logsec', JSON.stringify(LOG_SECTIONS_DEF.map(d => ({ id: d.id, hidden: d.id !== 'weekly' && d.id !== 'core' }))));
      const F = { '2026-11-22': { mood: 6, habits: {}, weekWins: 'a long walk', weekFocus: 'Sleep by 11 <b>' } };
      localStorage.setItem('dp.entries', JSON.stringify(F));
      window.todayStr = x => (x ? realToday(x) : '2026-11-29');
      logDate = '2026-11-29'; loadDraft(); renderToday();
      let txt = (document.getElementById('s-today') || {}).innerHTML || '';
      ok('focus: Sunday\'s review shows the focus picked last Sunday', /Last week’s focus/.test(txt) && txt.includes('Sleep by 11 &lt;b&gt;'), (txt.match(/Last week[\s\S]{0,120}/) || [''])[0]);
      window.todayStr = x => (x ? realToday(x) : '2026-11-28');
      logDate = '2026-11-28'; loadDraft(); renderToday();
      txt = (document.getElementById('s-today') || {}).innerHTML || '';
      ok('focus: …not on other days', !/Last week’s focus/.test(txt));
      window.todayStr = x => (x ? realToday(x) : '2026-12-06');
      logDate = '2026-12-06'; loadDraft(); renderToday();
      txt = (document.getElementById('s-today') || {}).innerHTML || '';
      ok('focus: …and not a focus from two weeks back', !/Last week’s focus/.test(txt));
      const s1 = DB.settings(); s1.weekStart = 0; DB.saveSettings(s1);   // weeks Sunday to Saturday: the review is on Saturday
      window.todayStr = x => (x ? realToday(x) : '2026-11-28');
      localStorage.setItem('dp.entries', JSON.stringify({ '2026-11-21': { mood: 6, habits: {}, weekFocus: 'Call mum' } }));
      logDate = '2026-11-28'; loadDraft(); renderToday();
      txt = (document.getElementById('s-today') || {}).innerHTML || '';
      ok('focus: weeks from Sunday, Saturday\'s review shows last Saturday\'s focus', /Last week’s focus/.test(txt) && txt.includes('Call mum'));
    } finally {
      window.todayStr = realToday; logDate = snapLog; draft = snapDraft;
      keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); });
      try { DB.saveSettings(DB.settings()); } catch (e) {}
      reloadCfg();
    }
  })();

  /* v324: findings of the December read-through */
  (() => {
    const keys = ['dp.gym', 'dp.plans', 'dp.entries', 'dp.drive'], snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const T = todayStr(), sGym = gymDate, sLog = logDate, sStage = _wipeStage, sDay = gymDayId;
    try {
      // the Gym's date: Clear and a day to come are refused, as on the Log and Time
      show('gym'); const set = v => { const i = document.getElementById('gym-date'); i.value = v; i.dispatchEvent(new Event('change', { bubbles: true })); };
      gymDate = T; renderGym(); set('');
      ok('Gym: an empty date is refused', gymDate === T && document.getElementById('gym-date').value === T, gymDate);
      set(addDays(T, 2)); ok('Gym: a day to come is refused', gymDate === T, gymDate);
      set(addDays(T, -2)); ok('Gym: a past day opens', gymDate === addDays(T, -2), gymDate);
      // "Last time" reads the history once, and never shows an old answer
      const Y = addDays(T, -1), P = addDays(T, -3), g = {}; g[P] = { done: {}, log: { k: '3 x 10' } }; localStorage.setItem('dp.gym', JSON.stringify(g)); gymDate = T;
      ok('Gym: last time is the last day with something written', gymLastLog('k') === '3 x 10' && gymLastLog('other') === '');
      g[Y] = { done: {}, log: { k: '3 x 12' } }; localStorage.setItem('dp.gym', JSON.stringify(g));
      ok('Gym: …read again after a change', gymLastLog('k') === '3 x 12'); gymDate = Y; ok('Gym: …and for another day', gymLastLog('k') === '3 x 10');
      let reads = 0; const real = DB.gym; DB.gym = () => { reads++; return real.call(DB); }; try { gymDate = T; for (let i = 0; i < 20; i++) gymLastLog('k'); } finally { DB.gym = real; }
      ok('Gym: 20 rows read the history once', reads === 1, reads);
      gymDate = T; show('gym'); const ex = document.querySelector('#s-gym [data-ex-toggle]');
      ok('Gym: an exercise tick is a checkbox for the keyboard', !ex || (ex.getAttribute('role') === 'checkbox' && ex.tabIndex === 0 && /^Done: ./.test(ex.getAttribute('aria-label'))));
      if (ex) { const id = ex.dataset.exToggle; ex.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })); const now = document.querySelector(`#s-gym [data-ex-toggle="${id}"]`); ok('Gym: …and Space ticks it', now.getAttribute('aria-checked') === 'true', now.outerHTML); }
      // Plans by keyboard
      localStorage.setItem('dp.plans', JSON.stringify([{ id: 'pk', name: 'Trip', items: [{ id: 'i1', text: 'Book "it"', done: false }] }])); curPlan = null; show('plans');
      const op = document.querySelector('[data-openplan="pk"]'); ok('Plans: a plan is a button for the keyboard', op && op.getAttribute('role') === 'button' && op.tabIndex === 0);
      op.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); ok('Plans: …Enter opens it', curPlan === 'pk');
      const st = document.querySelector('[data-planitem-toggle="i1"]'); ok('Plans: a step is a checkbox that says what it is', st && st.getAttribute('role') === 'checkbox' && st.getAttribute('aria-label') === 'Done: Book "it"');
      st.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })); ok('Plans: …Space ticks it', DB.plans()[0].items[0].done === true && document.querySelector('[data-planitem-toggle="i1"]').getAttribute('aria-checked') === 'true'); curPlan = null;
      // the Log's date on a computer: a typed day to come
      show('today'); logDate = T; openToday(); const ld = document.getElementById('log-date');
      if (ld) { ld.value = addDays(T, 3); ld.dispatchEvent(new Event('change', { bubbles: true })); ok('Log: a typed day to come is refused', logDate === T, logDate); }
      // a habit tick on the Habits screen is newer than the last one, even on a slow clock
      const hk = (habitCfg().find(h => !goalFor(h.key)) || {}).key, far = Date.now() + 300000;
      if (hk) { const e = {}; e[T] = { habits: { [hk]: true }, habitsAt: { [hk]: far }, updatedAt: new Date().toISOString() }; localStorage.setItem('dp.entries', JSON.stringify(e)); loadDraft(); show('habits'); habitTodayToggle(hk); ok('Habits: an untick counts as newer than the tick it answers', (DB.entry(T).habitsAt || {})[hk] === far + 1, DB.entry(T).habitsAt); }
      // a stored day whose habits are text (an old Sheet pull or restore) breaks nothing
      let threw = ''; const bad = { mood: 7, habits: 'yes' };
      try { polymath(JSON.parse(JSON.stringify(bad)), T); csviPlan({ [T]: { habits: { x: true } } }, { [T]: bad }); } catch (e) { threw = String(e); }
      ok('A day whose habits are text: Stats and the import preview still work', !threw, threw);
      localStorage.setItem('dp.entries', JSON.stringify({ [T]: bad })); if (hk) { try { habitTodayToggle(hk); } catch (e) { threw = String(e); } ok('…and Habits can tick on it', !threw && DB.entry(T).habits[hk] === true && DB.entry(T).mood === 7, threw || DB.entry(T)); }
      const imp = csviApply({ [T]: { habits: { zz: true } } }); ok('…and an import fills it', imp.changed === 1 && DB.entry(T).habits.zz === true);
      // a counter habit goes out as its number and comes back as it
      const cfg0 = localStorage.getItem('dp.habitcfg');
      try {
        saveHabitCfg([{ key: 'ch1', emoji: '💧', label: 'Water glasses', goal: { n: 8 } }, { key: 'ch2', emoji: '📖', label: 'Read', added: addDays(T, -2) }]); reloadCfg();
        const D = addDays(T, -1), src = { [T]: { mood: 7, habits: { ch1: 6, ch2: true } }, [D]: { mood: 6, habits: { ch1: 8, ch2: true } } }; localStorage.setItem('dp.entries', JSON.stringify(src));
        const sf = window.saveFile; let out = ''; window.saveFile = (n, c) => { out = c; }; try { exportCSV(); } finally { window.saveFile = sf; }
        const back = entriesFromCSV(out).days; ok('CSV: a counter habit goes out and comes back as its number', back[T].habits.ch1 === 6 && back[D].habits.ch1 === 8 && back[T].habits.ch2 === true, out);
        ok('CSV: …two rows of one day keep the higher count, "yes" still ticks', (d => d.ch1 === 5 && d.ch2 === true)(entriesFromCSV('date,mood,Water glasses,Read\n' + T + ',7,3,yes\n' + T + ',7,5,').days[T].habits));
        // days before a habit was added are no misses
        const h3 = habit30('ch2'); ok('Habits: added two days ago, done twice: 2 of 3 days, not 2 of 30', h3.hits === 2 && h3.denom === 3 && h3.pct === 67, h3);
        show('habits'); ok('…and its card says the same', /Done 2 of the last 3 days/.test(document.getElementById('s-habits').textContent));
      } finally { if (cfg0 != null) localStorage.setItem('dp.habitcfg', cfg0); else localStorage.removeItem('dp.habitcfg'); reloadCfg(); }
      // the printed report counts logged days as Stats does
      { const ts = window.toast, sf = window.saveFile, said = []; window.toast = m => said.push(m); window.saveFile = () => {}; const wo = window.open; window.open = () => null;
        try { localStorage.setItem('dp.entries', JSON.stringify({ [T]: { intent: 'read', habits: {} } })); downloadReport(); ok('Report: a day with only an intention is no logged day', said.some(m => /Log a day or two first/.test(m)), said); } finally { window.toast = ts; window.saveFile = sf; window.open = wo; } }
      // sample data keeps out of real health days
      { const ks = ['dp.health', 'dp.sampleMeta', 'dp.pomohist', 'dp.timelog'], sn = ks.map(k => [k, localStorage.getItem(k)]), hr = JSON.stringify(healthStore());
        try {
          const R = addDays(T, -14), hs = {}; hs[R] = { steps: 10456, sleepMin: 402 }; saveHealthStore(hs); localStorage.setItem('dp.entries', '{}'); localStorage.setItem('dp.timelog', '[]');
          seedSampleData(); ok('Sample data does not write over a real health day', healthStore()[R].steps === 10456 && !healthStore()[R].sample && healthStore()[addDays(T, -5)].sample === true, healthStore()[R]);
          clearSampleData(); ok('…and "Clear sample" leaves it', Object.keys(healthStore()).join() === R && healthStore()[R].sleepMin === 402, healthStore());
        } finally { saveHealthStore(JSON.parse(hr)); sn.forEach(([k, v]) => { if (v != null) localStorage.setItem(k, v); else localStorage.removeItem(k); }); } }
      // times that round up to a full hour
      ok('Lens: 7.995 h is 8h00, 119.6 min is 2h00, never "h60"', LENS_M.find(m => m.k === 'sleep').f(7.995) === '8h00' && LENS_M.find(m => m.k === 'screen').f(119.6) === '2h00' && LENS_FMT.min(59.7) === '1h00' && LENS_FMT.min(59.2) === '59m');
      ok('Lens: 23:59.6 is 00:00, 7:59.5 is 08:00', LENS_FMT.clock(1439.6) === '00:00' && LENS_FMT.clock(479.5) === '08:00' && LENS_FMT.clock(75) === '01:15');
      ok('Minutes: an average of 119.6 is 2h00m, 59.6 is 1h00m', fmtMin(119.6) === '2h00m' && fmtMin(59.6) === '1h00m' && fmtMin(59.4) === '59m' && fmtMin(402) === '6h42m' && fmtMin(0) === '0m' && fmtMin(null) === null);
      // a word that is also a name inside JavaScript
      ok('Recurring thoughts: no mark for "constructor" means none', rtMarks([]).constructor === undefined && !(rtMarks([]).constructor >= 0) && rtMarks([{ key: 'constructor', fit: -1 }]).constructor === -1);
      // the month card stays closed after half a year of closed week cards
      { const was = localStorage.getItem('dp.freshSeen'); try {
          const old = {}; for (let i = 1; i <= 26; i++) old['w:' + addDays(T, -7 * i)] = addDays(T, -7 * i); localStorage.setItem('dp.freshSeen', JSON.stringify(old));
          const b = document.createElement('button'); b.setAttribute('data-fresh-x', 'm:' + T.slice(0, 7)); document.body.appendChild(b); b.click(); b.remove(); const seen = freshSeen();
          ok('Fresh start: a closed month card is remembered, the oldest closed ones go', seen['m:' + T.slice(0, 7)] === T && Object.keys(seen).length === 24 && !(('w:' + addDays(T, -7 * 26)) in seen) && ('w:' + addDays(T, -7)) in seen, seen);
        } finally { if (was != null) localStorage.setItem('dp.freshSeen', was); else localStorage.removeItem('dp.freshSeen'); } }
      // the new version's week card: a habit's name is escaped once, and an automatic day is no logged day
      { const cp = window.computePatterns; try { window.computePatterns = () => [{ w: 5, head: 'Mood is higher on <b>Stretch &amp; "yoga" &lt;3</b> days', sub: '' }]; ok('nv: a pattern\'s words come back as text', nvTopPattern().head === 'Mood is higher on Stretch & "yoga" <3 days', nvTopPattern().head); } finally { window.computePatterns = cp; } }
      { const ws = weekStart(T), o = {}; if (ws < T) { o[ws] = { workoutsDone: 5, workoutDetail: 'Squat', habits: {} }; localStorage.setItem('dp.entries', JSON.stringify(o)); logDate = T; loadDraft(); ok('nv: a day with only a mirrored workout is no dot', /: 0 of 7 days logged/.test(nvWeekHTML()), nvWeekHTML().slice(0, 90)); } }
      // Delete everything with Google Drive on
      if (window.Drive) {
        const on = Drive.on; _wipeStage = 1;
        try {
          Drive.on = () => false; ok('Delete everything, no Drive: not a word about it', !/Google Drive/.test(wipeStageHTML()));
          Drive.on = () => true; localStorage.setItem('dp.drive', '{}'); ok('Delete everything with Drive on says a copy stays there, and how to remove it', /stays in your Google Drive/.test(wipeStageHTML()) && /Delete the copy in Drive/.test(wipeStageHTML()) && !/gone for good/.test(wipeStageHTML()));
        } finally { Drive.on = on; }
      }
    } finally {
      _wipeStage = sStage; gymDate = sGym; gymDayId = sDay; logDate = sLog; curPlan = null;
      keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); }); loadDraft(); show('today');
    }
  })();

  /* v324: month review, awards, goals, share card (read-through part 14) */
  (() => {
    const keys = ['dp.entries', 'dp.habitcfg', 'dp.actcfg', 'dp.timeacts', 'dp.awards', 'dp.awardsInit', 'dp.sampleMeta', 'dp.timelog', 'dp.goals'], snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const T = todayStr(), sGoal = goalDraft, sAdd = goalAdd;
    try {
      localStorage.removeItem('dp.sampleMeta'); localStorage.removeItem('dp.timelog');
      // a habit planned for Mon/Wed/Fri, done each time; the other days hold only a morning intention
      localStorage.setItem('dp.habitcfg', JSON.stringify([{ key: 'g', emoji: '<s>', label: 'Gym', added: '2000-01-01', sched: { days: [1, 3, 5] } }])); reloadCfg();
      const ym = ymPrev(ymOf(T)), e = {}; let plan = 0;
      for (let i = 1; i <= ymDays(ym); i++) { const d = ym + '-' + String(i).padStart(2, '0'), on = habitSched('g') && !schedRest(habitSched('g'), 'g', d, {}); e[d] = on ? { mood: 7, habits: { g: true } } : { habits: {} }; plan += on ? 1 : 0; }
      localStorage.setItem('dp.entries', JSON.stringify(e));
      const mr = monthReview(ym), row = mr.habitRows[0];
      ok('Month in review: rest days nobody logged do not lift a habit over 100%', plan > 10 && plan < 16 && row && row.done === plan && row.pct === 100, [plan, row]);
      ok('an emoji is never markup, a missing one is not "undefined"', habitCfg()[0].emoji === 's' && !/<s>/.test(mrCards(mr).map(c => c.body).join('')) && emojiClean([{ label: 'x' }])[0].emoji === '' && emojiClean([{ emoji: '👩‍💻' }])[0].emoji === '👩‍💻');
      // awards on a new phone: day 1 nothing earned, day 2 a first perfect day
      localStorage.setItem('dp.habitcfg', JSON.stringify([{ key: 'g', emoji: '💪', label: 'Gym', added: '2000-01-01' }])); reloadCfg();
      const Y = addDays(T, -1), clr = () => { localStorage.removeItem('dp.awards'); localStorage.removeItem('dp.awardsInit'); };
      clr(); localStorage.setItem('dp.entries', JSON.stringify({ [Y]: { mood: 6 } })); syncAwards(Y);
      localStorage.setItem('dp.entries', JSON.stringify({ [Y]: { mood: 6 }, [T]: { mood: 7, habits: { g: true } } }));
      const got = syncAwards(T).map(a => a.id); ok('awards: one earned on day 2 of a new phone is announced', got.some(i => /^perfect:/.test(i)), got); ok('awards: …once', syncAwards(T).length === 0);
      clr(); ok('awards: an old log that meets awards for the first time stays quiet', syncAwards(T).length === 0 && Object.keys(awardLog()).length > 0);
      // …and an old diary brought in by a CSV is no news of today
      clr(); localStorage.setItem('dp.entries', JSON.stringify({ [T]: { mood: 7 } })); syncAwards(T);
      { const old = {}; for (let i = 30; i < 90; i++) old[addDays(T, -i)] = { mood: 6, habits: { g: true } }; csviApply(old); const n = syncAwards(T); ok('awards: history from a CSV is taken in without a word', n.length === 0 && Object.keys(awardLog()).length > 1, n.map(a => a.id)); }
      // "at most" counters: a tapped 0 is a good day and survives a CSV
      localStorage.setItem('dp.habitcfg', JSON.stringify([{ key: 'cof', emoji: '☕', label: 'Coffee', goal: { n: 2, cmp: 'atmost' } }, { key: 'wat', emoji: '💧', label: 'Glasses', goal: { n: 8, cmp: 'atleast' } }])); reloadCfg();
      { const D1 = addDays(T, -3), D2 = addDays(T, -2), was = window.saveFile; let csv = ''; window.saveFile = (n, c) => { csv = c; return Promise.resolve('download'); };
        localStorage.setItem('dp.entries', JSON.stringify({ [D1]: { mood: 6, habits: { cof: 0, wat: 0 } }, [D2]: { mood: 7, habits: { cof: 3, wat: 5 } } })); try { exportCSV(); } finally { window.saveFile = was; }
        const back = entriesFromCSV(csv).days; ok('CSV: "0 coffees" goes out and comes back, "0 glasses" stays empty', !!back[D1] && back[D1].habits.cof === 0 && !('wat' in back[D1].habits) && back[D2].habits.cof === 3 && back[D2].habits.wat === 5, [csv, back]); }
      ok('goals: a run of weeks has no average to suggest', goalSuggest('weeks', 'w') === null);
      // the streak card with the sample preview on
      const smp = {}; for (let i = 0; i < 30; i++) smp[addDays(T, -i)] = { mood: 7, sample: true, habits: { g: true } };
      const draw = o => { localStorage.setItem('dp.entries', JSON.stringify(o)); const texts = [], g = new Proxy({}, { get: (q, k) => k === 'fillText' ? (x => texts.push(String(x))) : k === 'measureText' ? (x => ({ width: String(x).length * 10 })) : (k in q ? q[k] : () => ({ addColorStop() {} })), set: (q, k, v) => { q[k] = v; return true; } }); drawStreak(g, 1350); return texts; };
      let c = draw(smp); ok('streak card: sample days are in none of its numbers', !c.includes('30') && c[c.indexOf('days logged') - 1] === '0' && c[c.indexOf('habits ticked') - 1] === '0', c);
      smp[T] = { mood: 8, habits: { g: true } }; c = draw(smp); ok('streak card: the real day beside them counts', c.includes('day logged') && c[c.indexOf('days logged') - 1] === '1' && c[c.indexOf('habits ticked') - 1] === '1', c);
    } finally {
      goalDraft = sGoal; goalAdd = sAdd; keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); }); reloadCfg(); loadDraft();
    }
  })();

  /* v324: Money and Projects (read-through part 15) */
  (() => {
    const keys = ['dp.entries', 'dp.health', 'dp.finaccts', 'dp.fintx', 'dp.finmarks', 'dp.projects'], snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const T = todayStr(), sImp = mnImport, sTab = mnTab, el = h => { const d = document.createElement('div'); d.innerHTML = h; return d; };
    try {
      keys.slice(0, 5).forEach(k => localStorage.removeItem(k));
      const e = {}, tx = []; for (let i = 1; i <= 18; i++) { const d = addDays(T, -i), v = i > 12 ? '' : i % 2 ? 6 : 8; e[d] = { mood: v, energy: v, sleepHours: v, screenTime: v, journal: 'x' }; tx.push({ id: 't' + i, d, a: parseAmt(i > 12 ? '1500' : '500'), dir: 'out', ac: 'b', c: 'food', n: '' }); }
      localStorage.setItem('dp.entries', JSON.stringify(e)); localStorage.setItem('dp.fintx', JSON.stringify(tx));
      localStorage.setItem('dp.finaccts', JSON.stringify([{ id: 'b', name: 'B', kind: 'bank', opening: 0 }]));
      const made = finPatterns().filter(p => /median (mood|energy|sleep|screen)/.test(p.body)); ok('Money patterns: an emptied field is not 0 hours', made.length === 0, made.map(p => p.head + ' ' + p.body));
      ok('CSV: a day that does not exist is no date', csvDate('31/02/2026') === null && csvDate('2026-02-30') === null && csvDate('2026-13-01') === null && csvDate('31 Apr 2026') === null && csvDate('02/30/2026', 'mdy') === null);
      ok('CSV: …29 February and the last days of a month are', csvDate('29/02/2028') === '2028-02-29' && csvDate('31/12/99') === '1999-12-31' && csvDate('2026-3-1') === '2026-03-01' && csvDate('31 Mar 26') === '2026-03-31');
      // an account that starts after its first record
      localStorage.setItem('dp.finaccts', JSON.stringify([{ id: 'b', name: 'B', kind: 'bank', opening: parseAmt('10000'), since: addDays(T, -10) }]));
      localStorage.setItem('dp.fintx', JSON.stringify([{ id: 'x', d: addDays(T, -20), a: parseAmt('2000'), dir: 'out', ac: 'b', c: 'food', n: '' }]));
      ok('Money: a record from before the start date is in the history on its own day', finBal('b', addDays(T, -21)) === null && finBal('b', addDays(T, -15)) === parseAmt('8000') && finBal('b') === parseAmt('8000'), finBal('b', addDays(T, -15)));
      ok('Money: …and the form still shows the date that was chosen', el(mnAcctFormHTML(finAcct('b'))).querySelector('#mn-a-since').value === addDays(T, -10));
      // below zero is readable without the red
      localStorage.setItem('dp.finaccts', JSON.stringify([{ id: 'b', name: 'B', kind: 'bank', opening: -parseAmt('500') }, { id: 'c', name: 'C', kind: 'card', opening: -parseAmt('700') }])); localStorage.removeItem('dp.fintx');
      const bal = [...el(mnAcctsHTML()).querySelectorAll('.mn-acct-b')].map(x => x.textContent); ok('Money: an overdrawn account has its minus, a card shows what is owed', /^−/.test(bal[0]) && !/^−/.test(bal[1]), bal);
      // an import needs an account to go into
      localStorage.setItem('dp.finaccts', JSON.stringify([{ id: 'h', name: 'Flat', kind: 'asset' }])); show('money');
      mnTab = 'accts'; mnImport = { head: ['Date', 'What', 'Out', 'In'], rows: [['2026-08-03', 'Shop', '10', '']], map: { acct: '', date: 0, desc: 1, out: 2, in: 3 } }; renderMoney();
      const go = document.getElementById('mn-imp-go'); if (go) go.click(); ok('Money import: without an account nothing is saved', !!go && finTx().length === 0 && !!mnImport, [!!go, finTx().length]);
    } finally { mnImport = sImp; mnTab = sTab; keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); }); loadDraft(); show('today'); }
  })();

  /* v324: Ask (read-through part 16) */
  (() => {
    const keys = ['dp.entries', 'dp.health', 'dp.timelog', 'dp.finaccts'], snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const T = todayStr(), run = id => { const o = ASK_SKILLS.find(s => s.id === id).run({}); return (o.lines || [o.empty]).join(' | ').replace(/<[^>]+>/g, ''); };
    try {
      keys.forEach(k => localStorage.removeItem(k));
      const e = {}; for (let i = 24; i >= 0; i--) e[addDays(T, -i)] = { mood: 8, sleepHours: 8 }; e[addDays(T, -100)] = { mood: 1, sleepHours: 3 };   // filled in last, so it is last in the store
      localStorage.setItem('dp.entries', JSON.stringify(e));
      ok('Ask: the last 7 nights are the latest by date', /Last 7 nights: 8\.0h/.test(run('sleep')), run('sleep')); ok('Ask: …and the last 7 days of mood', /Last 7[^|]*8\.0/.test(run('mood')), run('mood'));
      ok('Ask: the weekly run is in the streak answer', /Weekly: [34] weeks in a row/.test(run('streak')), run('streak'));
      const wk = run('week'); ok('Ask: this week has the lines of the weekly review, and the logged days once', /\/100/.test(wk) && /Sleep averaged 8\.0h/.test(wk) && (wk.match(/logged/gi) || []).length === 1, wk);
      const noon = n => new Date(addDays(T, -n) + 'T12:00:00').getTime(); localStorage.setItem('dp.timelog', JSON.stringify([28, 27].map(n => ({ id: 'q' + n, act: 'work', start: noon(n), end: noon(n) + 3600000 }))));
      ok('Ask: 28 days are 28, today included', /tracked 1h ?(00m|0m)? /.test(run('time') + ' '), run('time'));
    } finally { keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); }); loadDraft(); }
  })();

  /* v324: the change of year (read-through part 18) */
  (() => {
    const keys = ['dp.entries', 'dp.habitcfg', 'dp.yrSeen', 'dp.freshSeen', 'dp.sampleMeta', 'dp.docs'], snap = {}; keys.forEach(k => { snap[k] = localStorage.getItem(k); });
    const Real = window.Date, sLog = logDate, txt = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent.replace(/\s+/g, ' '); };
    const clock = iso => { const ms = new Real(iso).getTime(); window.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(ms); } static now() { return ms; } }; };
    try {
      keys.forEach(k => localStorage.removeItem(k)); clock('2027-01-01T12:00:00'); logDate = todayStr();
      localStorage.setItem('dp.habitcfg', JSON.stringify([{ key: 'run', emoji: '🏃', label: 'Run', added: '2026-12-01' }, { key: 'old', emoji: '📖', label: 'Read' }])); reloadCfg();
      const e = {}; for (let d = '2026-10-01'; d <= '2026-12-31'; d = addDays(d, 1)) e[d] = { mood: 7, habits: d >= '2026-12-01' ? { run: true, old: true } : { old: true } };
      localStorage.setItem('dp.entries', JSON.stringify(e));
      let h = yearReview('2026').habitRows, run = h.find(x => x.key === 'run'), old = h.find(x => x.key === 'old');
      ok('Your year: a habit is judged from the day it was added', run.done === 31 && run.pct === 100 && old.done === 92 && old.pct === 100, [run, old]);
      e['2026-10-05'].habits.run = true; localStorage.setItem('dp.entries', JSON.stringify(e)); run = yearReview('2026').habitRows.find(x => x.key === 'run'); ok('Your year: …a day filled in before that counts too', run.done === 32 && run.pct === 100, run);
      localStorage.setItem('dp.habitcfg', JSON.stringify([{ key: 'run', emoji: '🏃', label: 'Run', added: '2026-12-22' }])); reloadCfg(); for (let d = '2026-12-01'; d < '2026-12-22'; d = addDays(d, 1)) delete e[d].habits.run; delete e['2026-10-05'].habits.run; localStorage.setItem('dp.entries', JSON.stringify(e));
      run = monthReview('2026-12').habitRows[0]; ok('Month in review: a habit added on the 22nd is judged on 10 days', run.done === 10 && run.pct === 100, run);
      // the card of 1 January counts logged days, not stored ones
      const f = { '2026-05-01': { mood: 6 }, '2026-05-02': { habits: {}, habitsAt: { x: 5 } }, '2026-05-03': { journal: '' }, '2026-05-04': { mood: 7, sample: true } }; localStorage.setItem('dp.entries', JSON.stringify(f));
      ok('1 January: "You logged N days" counts logged days', /You logged 1 days? in 2026/.test(txt(freshHTML())), txt(freshHTML()).slice(0, 120));
      // Your 2026: opened in December, offered again in January
      localStorage.setItem('dp.entries', JSON.stringify(e)); clock('2026-12-05T12:00:00'); ok('Your year: offered in December', yrCardY() === '2026', yrCardY()); yrOpen('2026'); yrClose(); ok('Your year: …not again once opened', yrCardY() === null);
      clock('2027-01-02T12:00:00'); ok('Your year: …but the whole year is offered in January', yrCardY() === '2026', localStorage.getItem('dp.yrSeen')); yrOpen('2026'); yrClose(); ok('Your year: …once', yrCardY() === null && localStorage.getItem('dp.yrSeen') === '2026f'); localStorage.setItem('dp.yrSeen', '2026'); ok('Your year: opened in December with an older Daylog, it is offered in January too', yrCardY() === '2026');
      // a list that mixes years says which one
      ok('dates: last year has its year, this year has none', /2026/.test(whenDate('2026-12-31')) && !/2027/.test(whenDate('2027-01-01')) && whenDate('2027-01-01') === prettyDate('2027-01-01'), [whenDate('2026-12-31'), whenDate('2027-01-01')]);
      clock('2029-01-01T12:00:00'); logDate = todayStr(); localStorage.setItem('dp.entries', JSON.stringify({ '2028-01-01': { mood: 7, journal: 'right day' }, '2028-01-02': { mood: 7, journal: 'wrong day' } })); { const tb = txt(throwbackHTML()); ok('On this day: a year ago is the same date after a leap year', /A year ago/.test(tb) && /right day/.test(tb), tb.slice(0, 200)); }
    } finally {
      window.Date = Real; logDate = sLog; keys.forEach(k => { if (snap[k] != null) localStorage.setItem(k, snap[k]); else localStorage.removeItem(k); }); reloadCfg(); loadDraft();
    }
  })();

  /* v338: the icons in Android's own bars, and the two editions */
  (() => {
    const cap = window.Capacitor, el = document.documentElement, mode = el.getAttribute('data-mode'), top = '--safe-area-inset-top', was = el.style.getPropertyValue(top), sent = [];
    try {
      window.Capacitor = undefined; ok('bars: a browser has none', barsSync() === '');
      window.Capacitor = { Plugins: { SystemBars: { setStyle: o => { sent.push(o.style); return Promise.reject(new Error('old')); } } } };
      const on = (m, px) => { el.setAttribute('data-mode', m); el.style.setProperty(top, px); return barsSync(); };
      ok('bars: a light page under the clock gets dark icons', on('light', '24px') === 'LIGHT'); ok('bars: a dark page gets light icons', on('navy', '24px') === 'DARK' && on('black', '24px') === 'DARK');
      ok('bars: the navy window behind an old Android gets light icons', on('light', '0px') === 'DARK' && on('light', '') === 'DARK'); ok('bars: the phone is told', sent.join() === 'LIGHT,DARK,DARK,DARK,DARK', sent);
      const sp = document.createElement('div'); sp.id = 'splash'; const had = document.getElementById('splash'); if (!had) document.body.appendChild(sp); ok('bars: light icons on the opening screen', on('light', '24px') === 'DARK'); if (!had) sp.remove();
      sent.length = 0; on('light', '24px'); applyTheme(); ok('bars: a new theme tells them too', sent.length === 2, sent);
    } finally { window.Capacitor = cap; if (was) el.style.setProperty(top, was); else el.style.removeProperty(top); if (mode) el.setAttribute('data-mode', mode); applyTheme(); }
    ok('edition: the website and the Play app are not the F-Droid one', FOSS === false);
    /* What comes from outside: HTML in an id, a key, a colour, a number, a date becomes harmless; what people wrote stays letter for letter */
    {
      const X = '"><img src=x onerror=alert(1)>', Q = 'She said "2 < 3 > 1" & \'ok\'';
      const mine = () => ({ _at: 1, entries: { '2026-12-01': { mood: 7, journal: Q, wentWell: Q, cf1700000000001: Q, habits: { read: true }, hnotes: { read: Q }, topics: { [Q]: true }, tasks: Q, updatedAt: '2026-12-01T10:00:00.000Z' } },
        habitcfg: [{ key: 'ch1', label: Q, emoji: '💪', cue: Q, unit: Q }], docs: [{ id: 'd1', title: Q, blocks: [{ id: 'b1', t: 'p', text: Q }], people: [Q], tags: [Q], place: Q }], notes: [{ id: 'n1', text: Q, color: 'blue' }],
        plans: [{ id: 'p1', name: Q, items: [{ id: 'i1', text: Q }] }], projects: [{ id: 'pj1', name: Q, outcome: Q, color: '#5570dd', notes: [{ id: 'x', at: 5, text: Q }], links: [{ id: 'l', label: Q, url: 'https://example.com/?a=1&b="2"' }, { id: 'l3', label: Q, url: 'example.org/wiki' }] }],
        events: [{ id: 'e1', date: '2027-01-01', time: '18:30', label: Q, note: Q }], timelog: [{ id: 's1', act: 'work', start: 1, end: 2, note: Q, t: Q }], fintx: [{ id: 'f1', n: Q, a: 5 }], finaccts: [{ id: 'a1', name: Q }], letters: [{ id: 'L1', text: Q }],
        gym: { '2026-12-01': { done: { 'day1/ex_a': true }, log: { 'day1/ex_a': Q } } }, meallib: [{ id: 'm1', name: Q, ing: Q, tags: [Q] }], mirror: [{ id: 't1', s: Q, w: [Q, ''], a: 80 }, { id: 'b1', a: [Q] }], thoughts: [{ id: 'h:1', key: 'too late', say: Q, t: Q }],
        reminders: [{ id: 'r1', time: '21:00', label: Q }], chapters: [{ id: 'c1', name: Q, start: '2026-01-01', end: '' }], pjnames: { pj9: Q }, appmeta: { 'com.a': { l: Q, c: 'news' } }, settings: { name: Q, syncUrl: '' }, deepcfg: [{ id: 'work', title: Q, texts: [{ key: 'cf2', label: Q }], options: [Q] }],
        trips: [{ id: 't', kind: 'run', name: Q, note: Q, pts: 'oakyHbp`@?m@qHAuBA~}|{' }], exercises: [{ id: 'ex1', name: Q, target: Q, group: 'neck' }], timeacts: [{ id: 'ta1', name: Q, emoji: '🎈', color: 'hsl(20, 50%, 40%)' }] });
      const m = mine(), was = JSON.stringify(m); tameIn(m);
      ok('from outside: everything people wrote comes through letter for letter, and so does what Daylog made', JSON.stringify(m) === was, (() => { const o = []; const cmp = (a, b, p) => { if (typeof a === 'string') { if (a !== b) o.push(p); } else if (a && typeof a === 'object') Object.keys(a).forEach(k => cmp(a[k], (b || {})[k], p + '.' + k)); }; cmp(mine(), m, ''); return o; })());
      const bad = JSON.parse(JSON.stringify({ tasks: [{ id: X, text: 'x', done: false }], actcfg: [{ id: X, name: 'x', emoji: X, color: X }], entries: { '2026-12-01': { mood: X, energy: X, workoutsDone: X, habits: { [X]: true }, updatedAt: X, journal: 'x' } },
        habitcfg: [{ key: X, label: 'x', goal: { n: X } }], events: [{ id: 'e', date: X, time: X }], navcfg: [{ k: X, ico: X }], projects: [{ id: 'p', color: 'red;background:url(//evil.example/x)', notes: [{ id: X, at: X, text: 'x' }], links: [{ id: X, url: 'javascript:alert(1)' }, { id: 'l2', url: X }] }], pomohist: { [X]: X }, finset: { cur: X }, waves: { carrier: X } }));
      tameIn(bad); const j = JSON.stringify(bad);
      ok('from outside: no < > or " is left in an id, a key, a number, a date, an icon; no odd colour, no javascript link', !/[<>]|\\"|evil|javascript/.test(j) && bad.tasks[0].text === 'x' && Object.keys(bad.pomohist).length === 1, j.slice(0, 500));
      const pp = JSON.parse('{"tasks":[{"id":"a","__proto__":{"x":1}}]}'); tameIn(pp); ok('from outside: a hidden __proto__ is dropped', !Object.keys(pp.tasks[0]).includes('__proto__') && !('x' in pp.tasks[0]));
      let r = 0; try { [null, 5, 'x', [], [[['"<']]], { a: null }, { entries: [] }, { entries: { '2026-12-01': null } }, { corecfg: 'x', deepcfg: [null, 5] }].forEach(v => { tameIn(v); r++; }); } catch (e) { r = String(e); } ok('from outside: anything at all may be in it', r === 9, r);
      const cur = [0, JSON.stringify(DEFAULT_CORE_FIELDS), JSON.stringify(DEFAULT_DEEP_SECTIONS)]; const own = { corecfg: JSON.parse(cur[1]), deepcfg: JSON.parse(cur[2]) }; const b4 = JSON.stringify(own); tameIn(own);
      ok('from outside: Daylog’s own lists stay as they are', JSON.stringify(own) === b4);
    }
  })();

  if (snapshot != null) localStorage.setItem('dp.tasks', snapshot); else localStorage.removeItem('dp.tasks');

  const summary = { pass, fail, results: R };
  console.log('UNIT TESTS: ' + pass + ' passed, ' + fail + ' failed');
  R.forEach(r => console.log(r));
  window.__testSummary = summary;
  return summary;
})();
