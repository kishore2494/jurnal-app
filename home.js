/* Home (Settings ▸ Labs, off): the page Daylog opens on, on a phone. The maker, 1 Jan 2027: "can we have some kind of home page, in there we have the
   log page button and meals etc.". A page of buttons alone would put one more tap before everything, so the things done every day are done right here:
     one tap for the mood · the checklist to tick · write or talk · and a tile for each other part, with today's number on it
   It takes the place of the Log in the bottom bar; the Log is the first button on it. Nothing new is stored: the switch is dp.home, on this phone only.
   A computer has My day (deskday.js) for this. The Dial design has its own first page. */
(() => {
  'use strict';
  const E = s => escapeHtml(String(s)), wanted = () => { try { return localStorage.getItem('dp.home') === '1'; } catch (e) { return false; } };
  const on = () => wanted() && !dialOn() && !(window.Desk && Desk.on());
  let pick = false;   // the faces are open again to change the mood
  function edit(f) { const d = todayStr(); flushAutosave(); const en = JSON.parse(JSON.stringify(DB.entry(d) || { habits: {} })); if (!en.habits) en.habits = {}; f(en); saveDraftNow(d, en); if (logDate === d) loadDraft(); _todayKey = null; }
  const mins = m => fmtMin(Math.round(m)) || '0m', word = m => (OB_MOODS.reduce((a, b) => Math.abs(b[0] - m) < Math.abs(a[0] - m) ? b : a) || [])[1];

  function mood(en) {
    if (en.mood && !pick) return `<div class="hm-mood"><i style="background:${moodColor(en.mood)}"></i><span><b>${E(word(en.mood))}</b>Today is logged</span><button type="button" class="hm-chg" data-hm-pick>Change</button></div>`;
    return `<h2 class="hm-q" id="hm-q">How is today?</h2><div class="ob-moods" role="radiogroup" aria-labelledby="hm-q">${OB_MOODS.map(([v, w]) => `<button type="button" class="ob-mood${en.mood === v ? ' on' : ''}" data-hm-mood="${v}" role="radio" aria-checked="${en.mood === v}"><i style="background:${moodColor(v)}"></i>${w}</button>`).join('')}</div>`;
  }
  function week() {
    const t = todayStr(), e = DB.entries();
    return `<div class="hm-week">${[6, 5, 4, 3, 2, 1, 0].map(i => { const d = addDays(t, -i), m = (e[d] || {}).mood, n = new Date(d + 'T12:00:00'); return `<button type="button" data-hm-day="${d}" aria-label="${E(n.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }))}${m ? ', ' + word(m) : ', no mood'}"><i${m ? ` style="background:${moodColor(m)}"` : ''}></i>${E(n.toLocaleDateString(undefined, { weekday: 'narrow' }))}</button>`; }).join('')}</div>`;
  }
  function habits(en) {
    const t = todayStr(), l = HABITS.map(h => ({ h, st: hVal(en, h.key, t) })); if (!l.length) return ''; const n = l.filter(x => x.st === H_DONE).length;
    return `<div class="card hm-card"><div class="hm-h"><h2>Checklist</h2><span>${n} of ${l.length}</span></div><div class="hm-hs">${l.slice(0, 6).map(({ h, st }) => { const g = goalFor(h.key), raw = en.habits ? en.habits[h.key] : null;
      return `<button type="button" class="hm-hb${st === H_DONE ? ' on' : ''}" data-hm-habit="${E(h.key)}" aria-pressed="${st === H_DONE}"><i>${st === H_DONE ? icon('tick', 14) : ''}</i><span>${E(h.label)}</span>${g ? `<em>${typeof raw === 'number' ? raw : raw === true ? g.n : 0}/${g.n}</em>` : ''}</button>`; }).join('')}</div>${l.length > 6 ? `<button type="button" class="hm-more" data-hm-go="today">${l.length - 6} more on the Log</button>` : ''}</div>`;
  }
  /* the tiles: what a screen has to say about today in a few words; without anything it says what it is for */
  function tiles(en) {
    const t = todayStr(), nav = navCfg(), name = k => (nav.find(n => n.k === k) || {}).label || k, shown = k => nav.some(n => n.k === k && !n.hidden), out = [], add = (k, ico, l, s, live, x) => out.push({ k, ico, l, s, live, x });
    const kc = mealCalDays(t, t)[t], run = runningSeg(), act = run && actById(run.act), tk = DB.tasks().filter(x => !x.done).length, tc = taskCounts(t), hl = healthFor(t) || {}, pm = pomoMinutes(t, 0) || 0, scr = stDayTotalMin(t, stStore()) || 0;
    add('meals', 'utensils', name('meals'), kc && kc.n ? `${Math.round(kc.k)} kcal so far` : 'What did you eat?', kc && kc.n, 1);
    add('time', 'clock', name('time'), run ? `${(act || {}).name || 'Running'} · ${mins((Date.now() - run.start) / 60000)}` : 'Nothing running', !!run);
    add('tasks', 'check', name('tasks'), tk ? `${tk} to do${tc.done ? ` · ${tc.done} done` : ''}` : tc.done ? `All ${tc.done} done` : 'Nothing planned', tk || tc.done);
    add('focus', 'target', name('focus'), pm ? `${mins(pm)} today` : 'Start a session', pm);
    add('gym', 'dumbbell', name('gym'), +en.workoutsDone ? 'Done today' : 'Not yet today', +en.workoutsDone);
    if (scr) add('screen', 'phone', 'Screen time', `${mins(scr)} today`, 1);
    if (hl.steps) add('dash', 'chart', name('dash'), `${Number(hl.steps).toLocaleString()} steps`, 1); else add('dash', 'chart', name('dash'), 'Your patterns', 0);
    [['memories', 'image', 'Keep a moment'], ['notes', 'note', 'Quick notes'], ['money', 'wallet', 'Spending'], ['plans', 'list', 'Checklists'], ['projects', 'layers', 'Bigger things'], ['write', 'pencil', 'A longer text']].forEach(([k, i, s]) => { if (shown(k)) add(k, i, name(k), s, 0); });
    return `<div class="hm-tiles">${out.map(x => `<div class="hm-tile${x.live ? ' live' : ''}"><button type="button" data-hm-go="${x.k}"><i>${icon(x.ico, 21)}</i><b>${E(x.l)}</b><span>${E(x.s)}</span></button>${x.x ? `<button type="button" class="hm-cam" data-hm-photo aria-label="Calories from a photo">${icon('camera', 20)}</button>` : ''}</div>`).join('')}</div>`;
  }
  function render() {
    if (!on()) { show('today'); return; }
    const t = todayStr(), en = DB.entry(t) || {}, h = new Date().getHours(), nm = ((DB.settings().name || '').trim().split(/\s+/)[0] || '').slice(0, 24), wrote = (en.journal || '').trim();
    document.getElementById('screen-title').textContent = (h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening') + (nm ? ', ' + nm : '');
    document.getElementById('screen-sub').textContent = new Date(t + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
    document.getElementById('s-home').innerHTML = `<div class="card hm-card">${mood(en)}${week()}</div>
      <div class="hm-two"><button type="button" class="hm-log" data-hm-go="today">${icon('pencil', 22)}<span><b>${wrote ? 'Go on writing' : 'Open the Log'}</b>${wrote ? E(wrote.length > 34 ? wrote.slice(0, 33).trimEnd() + '…' : wrote) : 'Journal and all the rest'}</span></button>${recSupported() ? `<button type="button" class="hm-talk" data-hm-talk>${icon('mic', 22)}<b>Talk</b></button>` : ''}</div>
      ${habits(en)}${tiles(en)}<button type="button" class="hm-all" data-hm-menu>All of Daylog</button>`;
    pick = false;
  }
  function row() { return `<button class="set-row set-labs" id="set-home" ${togAria(wanted(), 'Home page')}><span class="set-ico">${icon('layers', 21)}</span><span class="set-txt"><span class="set-lbl">Home page</span><span class="set-sub">${dialOn() ? 'The Dial design has its own first page' : window.Desk && Desk.on() ? (wanted() ? 'On, for a small window · ' : '') + 'A computer opens on My day' : (wanted() ? 'On · ' : '') + 'Daylog opens on one page: mood, checklist, and a tile for every part with today’s number.'}</span></span><span class="at-tog ${wanted() ? 'on' : ''}" aria-hidden="true"><span class="at-knob"></span></span></button>`; }
  document.addEventListener('click', ev => {
    const t = ev.target.closest && ev.target.closest('[data-hm-mood],[data-hm-pick],[data-hm-habit],[data-hm-go],[data-hm-day],[data-hm-talk],[data-hm-photo],[data-hm-menu],#set-home'); if (!t) return; const x = t.dataset, again = s => { const f = document.querySelector('#s-home ' + s); if (f) f.focus({ preventScroll: true }); return !!f; };
    if (t.id === 'set-home') { buzz(12); if (wanted()) localStorage.removeItem('dp.home'); else safeSet('dp.home', '1'); renderSettings(); renderNav(); toast(wanted() ? 'On. The first button in the bar is Home now.' : 'Off. Daylog opens on the Log again.'); return; }
    if ('hmPick' in x) { pick = true; render(); again('.ob-mood.on') || again('.ob-mood'); }
    else if (x.hmMood) { const first = !(DB.entry(todayStr()) || {}).mood; buzz(12); edit(en => { en.mood = +x.hmMood; }); refreshStreak(); render(); again('[data-hm-pick]'); if (first) toast('Today is logged'); }
    else if (x.hmHabit) { const k = x.hmHabit; buzz(8); edit(en => { const was = hVal(en, k, todayStr()), g = goalFor(k), v = en.habits[k]; if (g) en.habits[k] = (typeof v === 'number' ? v : v === true ? g.n : 0) + 1; else if (was === H_DONE) delete en.habits[k]; else en.habits[k] = true; en.habitsAt = en.habitsAt || {}; en.habitsAt[k] = Math.max(Date.now(), (+en.habitsAt[k] || 0) + 1); }); refreshStreak(); render(); again(`[data-hm-habit="${CSS.escape(k)}"]`); }
    else if (x.hmDay) { if (x.hmDay === todayStr()) navigateTo('today'); else dayOpen(x.hmDay); }
    else if ('hmTalk' in x) { navigateTo('today'); const b = document.querySelector('#s-today [data-talk-go]'); if (b) { b.scrollIntoView({ block: 'center' }); b.click(); } }
    else if ('hmPhoto' in x) { foodOpen({ day: todayStr() }); }
    else if ('hmMenu' in x) openDrawer();
    else navigateTo(x.hmGo);
  });
  window.Home = { on, wanted, render, row };
})();
