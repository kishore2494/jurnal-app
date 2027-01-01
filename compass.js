/* Compass (Menu ▸ Compass): where a person wants to go, in their own words, and what their days say about it.
   The chain of questions (what bothers you, where to, why, a goal, what is in the way, what you do then, the next step) follows Telos by
   Daniel Miessler (MIT, github.com/danielmiessler/Telos). The questions are our own, for people and not for companies, and two things are
   added: one plain sign in the days (a habit, time, a word) that shows whether it happens, and a look back after four weeks.
   Why these two: writing goals down alone did not hold up when it was tried again; following the progress and an if-then plan did. Wiki: compass.md.
   Kept: dp.compass, a list that syncs item by item: w: a direction, r: how life is (six numbers), q: a question about yourself. */
window.Compass = (() => {
  'use strict';
  /* ---------- pure: no screen, no store ---------- */
  const AREAS = [['body', 'Body and health'], ['people', 'People'], ['work', 'Work or study'], ['money', 'Money'], ['rest', 'Rest and fun'], ['sense', 'Meaning']];
  const areaName = k => (AREAS.find(x => x[0] === k) || [])[1] || '';
  const ASK = [   // the ten steps of a direction; f = the field the answer goes into
    { k: 'life', q: 'How is your life right now?', h: 'Tap how happy you are with each part: 1 is low, 5 is high. Leave out what does not fit.' },
    { k: 'area', q: 'If one of these got better, which would change the most for you?' },
    { f: 'bother', q: 'What about it bothers you?', h: 'The way you would tell a friend.' },
    { f: 'ideal', q: 'A year from now it is good. What does an ordinary day look like?', h: 'Small and real: who is there, what you do, how the evening ends.' },
    { f: 'why', q: 'Why does that matter to you?', h: 'If the first answer comes quickly, ask “why” once more.' },
    { f: 'goal', q: 'What could you finish that brings you closer?', h: 'One thing, so clear that you would know when it is done.', by: 1 },
    { f: 'block', q: 'What gets in the way most often?', h: 'Something in you or around you. Be honest, it is only for you.' },
    { f: 'plan', q: 'When that happens, what will you do?', h: 'One small thing you can do right then.' },
    { f: 'step', q: 'What is the first small step, this week?', h: 'So small that you could do it tired.', task: 1 },
    { k: 'link', q: 'How will your days show it?', h: 'Pick one thing you log anyway. Then you see if it happens, without writing anything more.' }];
  const MORE = [   // questions about yourself, one at a time
    ['lose', 'When do you lose track of time?'], ['best', 'Who are you at your best with, and what is different then?'], ['advice', 'Which advice do you give others but not follow yourself?'],
    ['wrong', 'What were you once sure about, and wrong?'], ['off', 'What do you keep putting off, and what does putting it off save you from?'], ['idea', 'Which idea keeps coming back to you?'],
    ['turn', 'Which day changed the direction of your life?'], ['world', 'What in the world bothers you so much that you would do something about it?'], ['year', 'With one free year and enough money, what would you do?'],
    ['stop', 'What would you stop doing if nobody was watching?'], ['book', 'Which book, film or person changed how you think, and how?'], ['said', 'What do you want people to say about you when you have left the room?']];
  const clean = s => String(s == null ? '' : s).replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
  const low = s => String(s || '').toLowerCase().normalize('NFC').replace(/’/g, "'");
  /* Is the word there as a word of its own? "run" is not in "brunch". Works for every script: a letter on either side means it is part of another word. */
  function hasWord(text, word) { const w = low(word).trim(); if (!w) return false; const esc = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'); return new RegExp('(?:^|[^\\p{L}\\p{M}\\p{N}])' + esc + '(?![\\p{L}\\p{M}\\p{N}])', 'u').test(low(text)); }
  const sum = a => a.reduce((x, y) => x + (y ? 1 : 0), 0);
  /* The line that climbs: one step up for every day on which it happened, flat on the others. Both lines share one height, so they can be compared. */
  function climb(now, was) {
    const n = now.length, top = Math.max(sum(now), sum(was || []), 7), W = 320, H = 92, x = i => 4 + i * (W - 12) / n, y = c => H - 6 - c * (H - 18) / top;
    const line = a => { let c = 0, d = `M${x(0).toFixed(1)} ${y(0).toFixed(1)}`; a.forEach((v, i) => { if (v) c++; d += `L${x(i + 1).toFixed(1)} ${y(c).toFixed(1)}`; }); return [d, c]; }, a = line(now), b = was && sum(was) ? line(was) : null; let c = 0;
    return { W, H, now: a[0], was: b && b[0], end: [x(n), y(a[1])], dots: now.map((v, i) => { if (v) c++; return v ? [+x(i + 1).toFixed(1), +y(c).toFixed(1)] : null; }).filter(Boolean) };
  }
  /* The same in the order and with the headings of a Telos file, for an assistant of the person's own choice. */
  function asText(ways, qs, life, say) {
    const o = ['# TELOS', ''], sec = (t, rows) => { rows = rows.filter(Boolean); if (rows.length) o.push('## ' + t, ...rows.map(r => '- ' + r.replace(/\n/g, ' ')), ''); }, w = ways.filter(x => x.st !== 'gone'), at = f => w.map((x, i) => x[f] && f ? [x, i + 1] : null).filter(Boolean);
    sec('PROBLEMS', at('bother').map(([x, i]) => `P${i}: ${areaName(x.area) ? areaName(x.area) + ': ' : ''}${x.bother}`)); sec('MISSION', at('why').map(([x, i]) => `M${i}: ${x.why}`)); sec('IDEAL STATE', at('ideal').map(([x, i]) => `I${i}: ${x.ideal}`));
    sec('GOALS', at('goal').map(([x, i]) => `G${i}: ${x.goal}${x.by ? ` (by ${x.by})` : ''}${x.st === 'done' ? ' (reached)' : ''}`)); sec('CHALLENGES', at('block').map(([x, i]) => `C${i}: ${x.block}`)); sec('STRATEGIES', at('plan').map(([x, i]) => `S${i}: ${x.block ? `When C${i} happens: ` : ''}${x.plan}`));
    sec('PROJECTS', at('step').map(([x, i]) => `PR${i}: ${x.step}`)); sec('METRICS', w.map((x, i) => { const s = say && say(x); return s ? `K${i + 1}: ${s}` : ''; })); sec('CURRENT STATE (1 low, 5 high)', life ? AREAS.map(([k, l]) => +life.v[k] ? `${l}: ${+life.v[k]}` : '') : []);
    sec('ABOUT ME', MORE.map(([k, q]) => { const x = qs.find(y => y.id === 'q:' + k); return x && x.s ? `${q} ${x.s}` : ''; })); return o.join('\n').trim() + '\n';
  }
  const pure = { AREAS, ASK, MORE, hasWord, climb, asText, sum, clean };
  if (typeof document === 'undefined' || typeof escapeHtml !== 'function') return pure;

  /* ---------- the store ---------- */
  const E = s => escapeHtml(String(s == null ? '' : s)), P = s => E(s).replace(/\n/g, '<br>'), list = () => compassList(), LOOK = 28;
  const keep = x => compassSave(list().filter(y => y.id !== x.id).concat([x])), uid = k => k + ':' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const ways = () => list().filter(x => x.id.slice(0, 2) === 'w:'), qs = () => list().filter(x => x.id.slice(0, 2) === 'q:'), byNew = (a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : a.id < b.id ? 1 : -1;
  const lives = () => list().filter(x => x.id.slice(0, 2) === 'r:' && x.v && typeof x.v === 'object').sort(byNew), draft = () => ways().find(x => x.i != null), open = () => ways().filter(x => x.i == null && x.st !== 'gone' && x.st !== 'done').sort((a, b) => byNew(b, a));
  const ago = d => Math.round((new Date(todayStr() + 'T12:00:00') - new Date(d + 'T12:00:00')) / 864e5);

  /* ---------- what the days say ---------- */
  function linkName(l) {
    if (!l) return ''; if (l.k === 'habit') { const h = habitCfg().find(x => x.key === l.v); return h ? h.label : ''; } if (l.k === 'act') { const a = TIME_ACTS_ALL.concat(DB.timeacts()).find(x => x.id === l.v); return a ? a.label || a.name || '' : ''; } return l.k === 'word' ? l.v : '';
  }
  function linkDays(l, upto, n) {   // [did it happen?] for the n days that end with upto, oldest first
    const days = Array.from({ length: n }, (_, i) => addDays(upto, i - n + 1)), e = DB.entriesRO(); let min = 0;
    if (l.k === 'habit') return { days, on: days.map(d => !!e[d] && !e[d].sample && hBase(e[d], l.v) === H_DONE), min };
    if (l.k === 'act') { const by = {}; DB.timelog().forEach(s => { if (!s || s.sample || s.act !== l.v || !(+s.start > 0)) return; const d = todayStr(new Date(+s.start)), m = ((s.end == null ? Date.now() : +s.end) - +s.start) / 6e4; if (m > 0) by[d] = (by[d] || 0) + m; }); days.forEach(d => { min += by[d] || 0; }); return { days, on: days.map(d => by[d] >= 1), min }; }
    const by = new Set(); Mind.mine().forEach(x => { if (x.d && !by.has(x.d) && hasWord(x.s.join(' '), l.v)) by.add(x.d); }); return { days, on: days.map(d => by.has(d)), min };
  }
  function says(w) {   // the sentence and the two lines, or null
    const l = w.link, name = linkName(l); if (!name) return null; const t = todayStr(), a = linkDays(l, t, LOOK), b = linkDays(l, addDays(t, -LOOK), LOOK), n = sum(a.on), m = sum(b.on), what = l.k === 'word' ? `You wrote about “${name}”` : l.k === 'act' ? `“${name}” in your time` : `“${name}” done`;
    const h = a.min / 60, hrs = l.k === 'act' && a.min >= 1 ? `, ${h < 1 ? Math.round(a.min) + ' minutes' : (h < 10 ? h.toFixed(1).replace(/\.0$/, '') : Math.round(h)) + (h === 1 ? ' hour' : ' hours')} in all` : '', first = DB.entriesRO(), old = Object.keys(first).some(d => d <= b.days[LOOK - 1] && d >= b.days[0] && first[d] && !first[d].sample);
    return { n, m, now: a.on, was: b.on, quiet: !sum(a.on.slice(-14)), text: `${what} on ${n} of the last ${LOOK} days${hrs}.${old ? ` In the ${LOOK} before: ${m}.` : ''}` };
  }
  function climbHTML(s) {
    const c = climb(s.now, s.was); return `<svg class="cp-climb" viewBox="0 0 ${c.W} ${c.H}" aria-hidden="true">${c.was ? `<path class="was" d="${c.was}"/>` : ''}<path class="now" pathLength="1" d="${c.now}"/>${c.dots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6"/>`).join('')}<circle class="you" cx="${c.end[0].toFixed(1)}" cy="${c.end[1].toFixed(1)}" r="5.5"/></svg>`;
  }

  /* ---------- the screen ---------- */
  let box = null, S = null, back = null;   // S: the open sheet
  const row = (t, v) => v ? `<div class="cp-row"><dt>${t}</dt><dd>${P(v)}</dd></div>` : '';
  function wayHTML(w) {
    const s = says(w), t = w.task && DB.tasks().find(x => x.id === w.task), seen = w.at || w.d, late = ago(seen) >= LOOK, over = w.by && w.by < todayStr();
    return `<article class="card cp-way" data-w="${E(w.id)}">${areaName(w.area) ? `<p class="cp-area">${E(areaName(w.area))}</p>` : ''}
      <h3 class="cp-own">${P(w.ideal || w.goal || w.why || w.bother)}</h3>${w.why && w.ideal ? `<p class="cp-why">${P(w.why)}</p>` : ''}
      ${s ? `<figure>${climbHTML(s)}<figcaption>${E(s.text)}</figcaption></figure>` : ''}
      ${s && s.quiet && ago(w.d) >= 14 ? `<p class="cp-quiet"><b>Nothing in two weeks.</b> ${w.plan ? `You wrote: ${w.block ? `when “${P(w.block)}” happens, ` : ''}“${P(w.plan)}”.` : 'What got in the way?'}</p>` : ''}
      <dl>${w.ideal ? row(w.by ? `By ${E(shortDate(w.by))}` : 'The goal', w.goal) : ''}${row('In the way', w.block)}${row('Then', w.plan)}${row('First step', w.step)}</dl>
      ${w.step ? t ? `<p class="cp-task">${t.done ? `${icon('tick', 16)} The first step is done. What is the next one?` : 'The first step is on your task list.'}</p>` : '' : ''}
      ${late || over ? `<div class="cp-check"><b>${over ? 'The day you set has passed.' : `${w.at && w.at !== w.d ? 'You last looked at this' : 'You wrote this'} ${ago(seen)} days ago.`}</b><p>Is it still where you want to go?</p><div class="cp-btns"><button type="button" class="btn btn-primary btn-sm" data-cp="still">Yes, still</button><button type="button" class="btn btn-ghost btn-sm" data-cp="edit">Change it</button><button type="button" class="btn btn-ghost btn-sm" data-cp="done">I got there</button><button type="button" class="btn btn-ghost btn-sm" data-cp="gone">Let it go</button></div></div>`
        : `<div class="cp-btns"><button type="button" class="btn btn-ghost btn-sm" data-cp="edit">Change it</button>${t && t.done ? '<button type="button" class="btn btn-ghost btn-sm" data-cp="next">Next step</button>' : ''}<button type="button" class="btn btn-ghost btn-sm" data-cp="done">I got there</button></div>`}</article>`;
  }
  const dots = (v, o) => `<span class="cp-five" role="img" aria-label="${v ? v + ' of 5' : 'not answered'}${o && o !== v ? `, before ${o}` : ''}">${[1, 2, 3, 4, 5].map(n => `<i class="${n <= v ? 'on' : ''}${o === n && o !== v ? ' old' : ''}"></i>`).join('')}</span>`;
  function lifeHTML() {
    const L = lives(), a = L[0], b = L.find(x => a && x.d < a.d); if (!a) return '';
    return `<section class="card cp-life"><h3>Your life, ${E(shortDate(a.d))}</h3>${AREAS.filter(([k]) => +a.v[k]).map(([k, l]) => `<p><span>${l}</span>${dots(+a.v[k] || 0, b && +b.v[k])}</p>`).join('')}${b ? `<p class="hint">The ring is where it was on ${E(shortDate(b.d))}.</p>` : ''}<div class="cp-btns"><button type="button" class="btn btn-ghost btn-sm" data-cp="life">${ago(a.d) >= LOOK ? 'How is it now?' : 'Answer again'}</button></div></section>`;
  }
  function moreHTML() {
    const q = qs(), has = k => q.find(x => x.id === 'q:' + k && x.s), n = MORE.filter(([k]) => has(k)).length;
    return `<section class="card cp-more"><h3>Questions for a quiet evening</h3><p class="hint">${n ? `${n} of ${MORE.length} answered. You can change an answer whenever you do.` : 'One at a time, whenever you like. There is no right answer and no end to reach.'}</p>${MORE.map(([k, t]) => { const x = has(k); return `<button type="button" class="cp-q" data-cp="q" data-q="${k}"><b>${E(t)}</b>${x ? `<span>${E(x.s.length > 110 ? x.s.slice(0, 108).trim() + '…' : x.s)}</span>` : ''}</button>`; }).join('')}</section>`;
  }
  function pastHTML() { const d = ways().filter(x => x.st === 'done').sort((a, b) => (a.end || '') < (b.end || '') ? 1 : -1); return d.length ? `<section class="card cp-past"><h3>Where you got to</h3>${d.map(w => `<p data-w="${E(w.id)}"><span>${P(w.goal || w.ideal || w.bother)}</span><small>${E(shortDate(w.end || w.d))}</small><button type="button" class="btn btn-ghost btn-sm" data-cp="reopen">Open again</button></p>`).join('')}</section>` : ''; }
  function html() {
    const o = open(), dr = draft(), any = o.length || ways().some(x => x.st === 'done') || qs().some(x => x.s);
    const start = dr ? `<section class="card cp-start"><h3>You stopped at question ${Math.min(ASK.length, +dr.i + 1)} of ${ASK.length}.</h3><p>What you wrote is still here.</p><div class="cp-btns"><button type="button" class="btn btn-primary" data-cp="on">Carry on</button><button type="button" class="btn btn-ghost" data-cp="drop">Throw it away</button></div></section>`
      : !any ? `<section class="card cp-start first"><svg viewBox="0 0 320 120" aria-hidden="true"><path class="was" d="M4 112H110L150 92H196L232 64H262L312 16"/><circle class="you" cx="4" cy="112" r="5.5"/><circle class="to" cx="312" cy="16" r="9"/></svg><h2>Where do you want to go?</h2><p>Ten short questions: what bothers you, how it would be if it were good, why that matters, and what you do next. Say the answers or write them. It takes about five minutes, and you can stop after any question.</p><p>After that your own days show if you are on the way.</p><div class="cp-btns"><button type="button" class="btn btn-primary" data-cp="begin">Begin</button></div><p class="hint">Your answers are kept like your diary: on this device, and in your own backup or sync if you use one.</p></section>` : '';
    return `<div class="cp">${start}${o.map(wayHTML).join('')}${any && !dr ? o.length < 3 ? `<button type="button" class="btn btn-ghost cp-add" data-cp="begin">${o.length ? 'Add another direction' : 'Choose a new direction'}</button>` : '<p class="hint">Three directions at a time. More than that, and none of them gets your days.</p>' : ''}${lifeHTML()}${any || dr ? moreHTML() : ''}${pastHTML()}
      ${any ? `<section class="card cp-out"><h3>For an assistant of your own</h3><p class="hint">Copies what stands here, as one text in the order of a Telos file. An AI assistant answers better when it knows what you are working towards. Daylog sends nothing: you paste it, and whoever runs that assistant can read it.</p><div class="cp-btns"><button type="button" class="btn btn-ghost btn-sm" data-cp="copy">Copy as text</button></div></section>` : ''}<p class="cp-credit hint">The order of the questions follows <a href="https://github.com/danielmiessler/Telos" target="_blank" rel="noopener">Telos by Daniel Miessler</a>.</p></div>`;
  }
  function render(sec) { box = sec; sec.innerHTML = html(); const p = sec.querySelector('.cp-climb .now'); if (p && !bmReduced()) sec.querySelectorAll('.cp-climb').forEach(x => x.classList.add('go')); }
  const redraw = () => { if (box && isOn('compass')) render(box); };

  /* ---------- the questions, one on a page ---------- */
  function sheet(inner, label) {
    let s = document.getElementById('cp-sheet'); if (!s) { back = document.activeElement; s = document.createElement('div'); s.id = 'cp-sheet'; s.className = 'cp-sheet'; s.setAttribute('role', 'dialog'); s.setAttribute('aria-modal', 'true'); document.body.appendChild(s); document.documentElement.classList.add('cp-open'); s.addEventListener('click', onTap); s.addEventListener('keydown', onKey); s.addEventListener('input', onType); requestAnimationFrame(() => s.classList.add('on')); }
    s.setAttribute('aria-label', label || 'Compass'); s.innerHTML = `<div class="cp-in">${inner}</div>`; s.scrollTop = 0; const h = s.querySelector('h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } return s;
  }
  const head = i => `<header class="cp-head">${i != null ? `<span class="cp-prog" role="img" aria-label="Question ${i + 1} of ${ASK.length}"><i style="width:${((i + 1) / ASK.length * 100).toFixed(1)}%"></i></span>` : '<span></span>'}<button type="button" class="cp-x" data-cp="close" aria-label="Close">${icon('x', 20)}</button></header>`;
  const mic = `<button type="button" class="mic-ic" data-mic="#cp-t" aria-label="Speak the answer">${icon('mic', 19)}<span>Speak</span></button>`, area = (v, q) => `<textarea id="cp-t" rows="4" maxlength="800" aria-label="${E(q)}">${E(v || '')}</textarea>${mic}`;
  const in_ = n => { const d = new Date(); d.setMonth(d.getMonth() + n); return todayStr(d); };
  function rate(v) { return `<div class="cp-rate">${AREAS.map(([k, l]) => `<div role="radiogroup" aria-label="${l}"><span>${l}</span><p>${[1, 2, 3, 4, 5].map(n => `<button type="button" role="radio" aria-checked="${+v[k] === n}" aria-label="${n} of 5" tabindex="${(+v[k] || 1) === n ? 0 : -1}" data-cp="rate" data-k="${k}" data-n="${n}" class="${n <= (+v[k] || 0) ? 'on' : ''}"><i></i></button>`).join('')}</p></div>`).join('')}</div>`; }
  function links(w) {
    const pick = (k, v, l) => `<button type="button" class="cp-pick" aria-pressed="${!!(w.link && w.link.k === k && w.link.v === v)}" data-cp="link" data-k="${k}" data-v="${E(v)}">${E(l)}</button>`, hs = habitCfg().filter(h => h && !h.hidden), as = allActs();
    return `${hs.length ? `<h3>A habit you tick</h3><div class="cp-picks">${hs.map(h => pick('habit', h.key, h.label)).join('')}</div>` : ''}${as.length ? `<h3>Time you track</h3><div class="cp-picks">${as.map(a => pick('act', a.id, a.label || a.name)).join('')}</div>` : ''}<h3>A word you write or say</h3><input type="text" id="cp-word" maxlength="40" placeholder="a name, a place, “guitar”" aria-label="A word you write or say" value="${E(w.link && w.link.k === 'word' ? w.link.v : '')}">`;
  }
  function step() {
    const a = ASK[S.i], w = S.w; let b = '';
    if (a.k === 'life') b = rate(S.v); else if (a.k === 'area') b = `<div class="cp-areas">${AREAS.map(([k, l]) => `<button type="button" aria-pressed="${w.area === k}" data-cp="area" data-k="${k}"><span>${l}</span>${+S.v[k] ? dots(+S.v[k]) : ''}</button>`).join('')}</div>`; else if (a.k === 'link') b = links(w);
    else b = area(w[a.f], a.q) + (a.by ? `<h3>By when?</h3><div class="cp-picks">${[[1, 'In a month'], [3, 'In three months'], [6, 'In half a year']].map(([n, l]) => `<button type="button" class="cp-pick" aria-pressed="${w.by === in_(n)}" data-cp="by" data-n="${n}">${l}</button>`).join('')}<label class="cp-date"><span>Another day</span><input type="date" id="cp-by" min="${todayStr()}" value="${E(w.by || '')}"></label></div>` : '') + (a.task && !w.task ? `<label class="cp-tick"><input type="checkbox" id="cp-task" ${S.task === false ? '' : 'checked'}><span>Put it on my task list</span></label>` : '');
    const said = a.f === 'plan' && w.block ? `<blockquote class="cp-said" id="cp-said">${P(w.block)}</blockquote>` : '';   // what gets in the way stands above "when that happens"
    sheet(`${head(S.i)}${said}<h2${said ? ' aria-describedby="cp-said"' : ''}>${E(a.q)}</h2>${a.h ? `<p class="cp-h">${E(a.h)}</p>` : ''}${b}<footer class="cp-foot">${S.i ? '<button type="button" class="btn btn-ghost" data-cp="prev">Back</button>' : '<span></span>'}<button type="button" class="btn ${filled() || S.i === ASK.length - 1 ? 'btn-primary' : 'btn-ghost'}" data-cp="next1">${nextWord()}</button></footer>`, 'Compass, question ' + (S.i + 1));
  }
  function filled() { const a = ASK[S.i]; return a.k === 'life' ? Object.values(S.v).some(Boolean) : a.k === 'area' ? !!S.w.area : a.k === 'link' ? !!S.w.link : !!clean(S.w[a.f]); }
  const nextWord = () => S.i === ASK.length - 1 ? 'Done' : filled() ? 'Next' : 'Skip';
  function quietMic() { try { if (_recogOn) stopDictation(); } catch (e) {} }
  function begin(w) { const L = lives()[0]; S = { k: 'way', i: w && w.i != null ? Math.max(0, Math.min(ASK.length - 1, +w.i || 0)) : w ? 2 : 0, w: w ? Object.assign({}, w) : { id: uid('w'), d: todayStr(), i: 0 }, v: L && ago(L.d) < LOOK ? Object.assign({}, L.v) : {}, was: L && L.d, edit: !!(w && w.i == null) }; if (!w && Object.values(S.v).some(Boolean)) S.i = 1; step(); }
  function saveWay() { const w = S.w; ASK.forEach(a => { if (a.f) { const t = clean(w[a.f]); if (t) w[a.f] = t; else delete w[a.f]; } }); const has = w.area || ASK.some(a => a.f && w[a.f]); if (S.edit) { delete w.i; } else w.i = S.i; if (has) keep(w); return has; }
  function saveLife() { if (!Object.values(S.v).some(Boolean)) return; const L = lives().find(x => x.d === todayStr()), v = {}; AREAS.forEach(([k]) => { if (+S.v[k]) v[k] = +S.v[k]; }); const was = lives()[0]; if (was && JSON.stringify(was.v) === JSON.stringify(v) && was.d !== todayStr() && S.k === 'way') return; keep({ id: L ? L.id : uid('r'), d: todayStr(), v }); }
  function onward() {
    const a = ASK[S.i], w = S.w; quietMic(); if (a.f && rtHard(w[a.f])) { delete w[a.f]; return heavy(); } if (a.k === 'life') saveLife();
    if (a.task) { const c = document.getElementById('cp-task'); if (c) S.task = c.checked; }
    if (S.i < ASK.length - 1) { S.i++; saveWay(); step(); return; }
    S.edit = true; if (!saveWay()) { shut(); return; }
    if (clean(w.step) && S.task !== false && !w.task) { const t = { id: 't' + Date.now(), text: w.step.slice(0, 200), done: false, created: todayStr(), color: '' }, all = DB.tasks(); all.unshift(t); if (DB.saveTasks(all) !== false) { w.task = t.id; w.at = w.at || todayStr(); keep(w); try { syncTodayTasks(); } catch (e) {} } }
    buzz(14); end(w);
  }
  function end(w) { S = { k: 'end' }; const s = says(w); sheet(`${head()}<h2>${w.goal ? 'Now you have a direction.' : 'That is a start.'}</h2>${w.ideal ? `<blockquote class="cp-own">${P(w.ideal)}</blockquote>` : ''}${w.step ? `<p class="cp-h">This week: ${P(w.step)}</p>` : ''}${s ? `<figure>${climbHTML(s)}<figcaption>${E(s.text)}</figcaption></figure>` : ''}<p class="cp-h">When you come back after four weeks, Compass asks if it is still true. Until then it stays quiet.</p><footer class="cp-foot"><span></span><button type="button" class="btn btn-primary" data-cp="close">See my compass</button></footer>`); }
  function heavy() { S = { k: 'heavy' }; sheet(`${head()}<h2>Thank you for saying it.</h2><p class="cp-h">This is more than questions on a screen can hold. You do not have to carry it alone. In Lift there are people you can call or write to now.</p><footer class="cp-foot"><button type="button" class="btn btn-ghost" data-cp="close">Close</button><button type="button" class="btn btn-primary" data-cp="lift">Open Lift</button></footer>`); }
  function question(k) { const q = MORE.find(x => x[0] === k); if (!q) return; const x = qs().find(y => y.id === 'q:' + k); S = { k: 'q', q: k, t: x ? x.s : '', was: x ? x.s : '' }; sheet(`${head()}<h2>${E(q[1])}</h2>${area(S.t, q[1])}<footer class="cp-foot"><span></span><button type="button" class="btn btn-primary" data-cp="saveq">Save</button></footer>`, q[1]); }
  function saveQ() { const s = clean(S.t), id = 'q:' + S.q; quietMic(); if (rtHard(s)) return heavy(); if (s) keep({ id, d: todayStr(), s }); else if (S.was) compassSave(list().filter(x => x.id !== id)); shut(); if (s && s !== S_was) toast('Saved'); }
  let S_was = '';
  function lifeOnly() { const L = lives()[0]; S = { k: 'life', v: {}, i: 0 }; if (L && L.d === todayStr()) S.v = Object.assign({}, L.v); drawLife(); }
  function drawLife() { sheet(`${head()}<h2>${ASK[0].q}</h2><p class="cp-h">${ASK[0].h}</p>${rate(S.v)}<footer class="cp-foot"><span></span><button type="button" class="btn btn-primary" data-cp="savelife">Save</button></footer>`); }
  function shut() { quietMic(); const s = document.getElementById('cp-sheet'); S_was = S && S.was || ''; S = null; if (!s) return; document.documentElement.classList.remove('cp-open'); s.id = ''; s.classList.remove('on'); s.inert = true; setTimeout(() => s.remove(), 220); const k = back && back.dataset && back.dataset.cp; redraw(); const f = back && back.isConnected ? back : k && box ? box.querySelector(`[data-cp="${k}"]`) : null; if (f) try { f.focus({ preventScroll: true }); } catch (e) {} back = null; }
  function close() { if (!S) return false; if (S.k === 'way') { const a = ASK[S.i]; if (a.f && rtHard(S.w[a.f])) { delete S.w[a.f]; heavy(); return true; } if (a.k === 'life') saveLife(); saveWay(); } else if (S.k === 'q' && clean(S.t) !== S.was) { saveQ(); return true; } shut(); return true; }
  function goBack() { if (!S) return false; if (S.k === 'way' && S.i > (S.edit ? 2 : 0)) { quietMic(); S.i--; step(); return true; } return close(); }

  const way = b => { const x = b.closest('[data-w]'); return x && ways().find(w => w.id === x.dataset.w); };
  function setWay(w, o, msg) { const before = Object.assign({}, w), n = Object.assign({}, w, o); keep(n); redraw(); if (msg) undoToast(msg, () => { keep(before); redraw(); }); }
  const ACT = {
    begin: () => begin(), on: () => { const d = draft(); if (d) begin(d); }, edit: b => { const w = way(b); if (w) begin(w); }, close: () => close(), prev: () => goBack(), next1: () => onward(), lift: () => { shut(); navigateTo('lift'); },
    drop: () => { const d = draft(); if (!d) return; const all = list(); compassSave(all.filter(x => x.id !== d.id)); redraw(); undoToast('Thrown away', () => { keep(d); redraw(); }); },
    still: b => { const w = way(b); if (w) setWay(w, { at: todayStr(), by: w.by && w.by < todayStr() ? '' : w.by }); toast('Good. It is not asked again for four weeks'); }, done: b => { const w = way(b); if (w) { buzz(20); setWay(w, { st: 'done', end: todayStr() }, 'You got there'); } }, gone: b => { const w = way(b); if (w) setWay(w, { st: 'gone', end: todayStr() }, 'Let go'); }, reopen: b => { const w = way(b); if (w) { const n = Object.assign({}, w, { at: todayStr() }); delete n.st; delete n.end; keep(n); redraw(); } },
    next: b => { const w = way(b); if (!w) return; const n = Object.assign({}, w); delete n.task; delete n.step; begin(n); S.i = 8; step(); }, life: () => lifeOnly(), savelife: () => { saveLife(); shut(); }, q: b => question(b.dataset.q), saveq: () => saveQ(),
    rate: b => { const k = b.dataset.k, n = +b.dataset.n; S.v[k] = S.v[k] === n ? 0 : n; buzz(6); const g = b.closest('[role="radiogroup"]'); g.querySelectorAll('button').forEach(x => { const m = +x.dataset.n; x.classList.toggle('on', m <= S.v[k]); x.setAttribute('aria-checked', m === S.v[k]); x.tabIndex = m === (S.v[k] || 1) ? 0 : -1; }); word(); },
    area: b => { S.w.area = b.dataset.k; buzz(8); onward(); }, by: b => { const d = in_(+b.dataset.n); S.w.by = S.w.by === d ? '' : d; const i = document.getElementById('cp-by'); if (i) i.value = S.w.by; press(); },
    link: b => { const same = S.w.link && S.w.link.k === b.dataset.k && S.w.link.v === b.dataset.v; if (same) delete S.w.link; else S.w.link = { k: b.dataset.k, v: b.dataset.v }; const i = document.getElementById('cp-word'); if (i) i.value = ''; buzz(6); press(); },
    copy: async () => { const t = asText(open().concat(ways().filter(x => x.st === 'done')), qs(), lives()[0], w => { const s = says(w); return s && s.text; }); try { await navigator.clipboard.writeText(t); toast('Copied. Paste it where you want it'); } catch (e) { toast('Could not copy here', true); } } };
  function word() { const b = document.querySelector('#cp-sheet [data-cp="next1"]'); if (!b) return; b.textContent = nextWord(); const on = filled() || S.i === ASK.length - 1; b.classList.toggle('btn-primary', on); b.classList.toggle('btn-ghost', !on); }
  function press() { const w = S.w; document.querySelectorAll('#cp-sheet .cp-pick').forEach(x => x.setAttribute('aria-pressed', x.dataset.cp === 'by' ? w.by === in_(+x.dataset.n) : !!(w.link && w.link.k === x.dataset.k && w.link.v === x.dataset.v))); word(); }
  function onTap(ev) { const b = ev.target.closest('[data-cp]'); if (!b || !S) return; ev.stopPropagation(); ACT[b.dataset.cp](b); }
  function onType(ev) { const t = ev.target; if (!S) return; if (t.id === 'cp-t') { if (S.k === 'q') S.t = t.value; else S.w[ASK[S.i].f] = t.value; word(); } else if (t.id === 'cp-by') { S.w.by = isDay_(t.value) ? t.value : ''; press(); } else if (t.id === 'cp-word') { const v = clean(t.value); if (v.length > 1) S.w.link = { k: 'word', v }; else if (S.w.link && S.w.link.k === 'word') delete S.w.link; press(); } }
  function onKey(ev) {
    const s = document.getElementById('cp-sheet'); if (!s) return; if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); close(); return; }
    const r = ev.target.closest && ev.target.closest('[role="radio"]'); if (r && /^Arrow/.test(ev.key)) { ev.preventDefault(); const up = ev.key === 'ArrowRight' || ev.key === 'ArrowUp', n = Math.max(1, Math.min(5, +r.dataset.n + (up ? 1 : -1))), x = r.parentNode.querySelector(`[data-n="${n}"]`); if (x && S.v[r.dataset.k] !== n) { ACT.rate(x); } x.focus(); return; }
    if (ev.key !== 'Tab') return; const f = [...s.querySelectorAll('button, textarea, input, a')].filter(x => !x.disabled && x.tabIndex >= 0 && x.offsetParent !== null); if (!f.length) return; const a = f[0], z = f[f.length - 1], at = document.activeElement; if (ev.shiftKey && (at === a || !f.includes(at))) { ev.preventDefault(); z.focus(); } else if (!ev.shiftKey && at === z) { ev.preventDefault(); a.focus(); }
  }
  document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('#s-compass [data-cp]'); if (b && ACT[b.dataset.cp]) ACT[b.dataset.cp](b); });
  return Object.assign(pure, { render, redraw, back: goBack, leave: () => { if (S) close(); if (S) shut(); }, isOpen: () => !!S, _: { st: () => S, ways, says, linkDays, lives } });
})();
