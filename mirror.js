/* Your words (Settings ▸ Labs, with Hidden patterns): how you talk, how you think, twenty questions about you.
   Talking   what the recordings hold: pace, pauses, filler words, sentences, against your own usual; one thing to try, and the
             exercise "tell it again, shorter" (three takes; the sound is read on this device and kept nowhere).
   Thinking  the sentences of your journal: back or ahead, reasons, always and never, on low and on good days; one sentence worth
             a second look, and "talk it through": questions one at a time.
   You       the Mini-IPIP (public domain) with your days beside the answers. It is asked, never guessed from what you wrote.
   The counting is in mirror-facts.js. What the science allows, and what was measured: wiki, your-words.md.
   Kept: dp.mirror, a list that syncs like dp.thoughts: b: answers, t: a thought talked through, p: an exercise (numbers only), n: not this one. */
window.Words = (() => {
  'use strict';
  const M = window.Mirror, E = s => escapeHtml(String(s)), $ = s => el && el.querySelector(s), calm = () => bmReduced(), nap = ms => new Promise(r => setTimeout(r, ms));
  const list = () => { const v = safeParse(localStorage.getItem('dp.mirror'), []); return Array.isArray(v) ? v.filter(x => x && x.id) : []; }, uid = k => k + ':' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const keep = (x, drop) => listSave('dp.mirror', list().filter(y => y.id !== (drop || x.id)).concat([x])), r0 = v => Math.round(v), r1 = v => (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, ''), many = (n, a, b) => n + ' ' + (n === 1 ? a : b || a + 's');
  let el = null, tab = 'talk', T = null, H = null, back = null, sheet = null, at = 0, seen = 0, again = null, busy = 0;

  /* ---------- what there is to read ---------- */
  function recs() {   // every recording and voice note that was written down by the device, with how it was spoken
    const v = safeParse(localStorage.getItem('dp.voice'), {}) || {}, out = []; Object.keys(v).forEach(d => Object.keys(v[d] || {}).forEach(id => { const x = v[d][id], r = _recs.get(id) || _media.get(id); if (!Array.isArray(x) || !r || r.del || !r.transcript || String(r.ctx || '').indexOf('letter:') === 0) return; out.push({ id, d, ts: +r.ts || 0, text: r.transcript, n: +x[0] || 0, talk: +x[1] || 0, rest: +x[2] || 0, lang: x[3], dur: r.dur }); })); return out;
  }
  function rows() {   // your sentences per day, without the ones with crisis words (Mind.pieces leaves them out)
    const e = DB.entriesRO(), by = {}; Mind.mine().forEach(x => { if (x.d && x.src !== 'note') (by[x.d] = by[x.d] || []).push(...x.s); }); const t = todayStr(); return Object.keys(by).filter(d => d <= t).map(d => ({ d, s: by[d], mood: +(e[d] || {}).mood || null }));
  }
  const quoteDay = d => whenDate(d);

  /* ---------- Talking ---------- */
  const ROW = {
    pace: ['Pace', v => r0(v) + ' words a minute', 'Only while you are talking; pauses are not in it.'],
    pause: ['Pauses', v => r0(v) + '% of the time', 'Gaps of half a second or longer.'],
    fill: ['Filler words', v => r1(v) + ' in 100 words', 'Counted the same way, recorded phone calls between strangers have about 3. An ordinary “like” can slip in. “Um” and “uh” are not counted: the writing leaves them out.'],
    sent: ['Sentences', v => r0(v) + ' words long', 'Where a sentence ends is worked out from how you spoke, so take it as rough.'],
    vary: ['Different words', v => r0(v) + ' in every 50', 'How many of fifty words in a row are not repeats.'] };
  const NEXT = {
    fill: ['Swap “{w}” for one breath', 'When you feel it coming, close your mouth and breathe in. To you it is a hole. To the person listening it sounds sure.'],
    long: ['One thought, one sentence', 'Your longest sentence lately had {n} words. End it sooner: stop, one breath, next thought.'],
    pause: ['Leave a gap after your main point', 'Count one, two in your head before you go on. It gives people time to take it in.'],
    point: ['Start with the point', 'Say what it is about in your first sentence. Then the reason, then one example.'] };
  const GOOD = {
    less: o => `Fewer filler words than before: ${r1(o.at.fill.now)} in 100, where it used to be ${r1(o.at.fill.base)}.`, room: o => `You leave room. ${r0(o.at.pause.now)}% of the time is pauses, and that gives people time to follow.`,
    clean: o => `Hardly any filler words: ${r1(o.at.fill.now)} in 100.`, short: o => `Your sentences are short, about ${r0(o.at.sent.now)} words. That is easy to follow.`, vary: o => `Many different words: ${r0(o.at.vary.now)} in every 50.` };
  function strip(k, o) {   // every recording a dot on the person's own range, the latest dark, their usual a line
    const v = o.all.map(x => x[k]).filter(x => x != null); if (v.length < 3) return ''; const a = Math.min(...v), b = Math.max(...v), x = n => 2 + 96 * (b > a ? (n - a) / (b - a) : .5), k0 = v.length - Math.min(5, Math.ceil(v.length / 2)), base = o.at[k].base != null ? o.at[k].base : M.median(v);
    return `<span class="yw-strip" aria-hidden="true"><u style="left:${x(base).toFixed(1)}%"></u>${v.slice(-60).map((n, i, z) => `<i class="${i >= z.length - (v.length - k0) ? 'new' : ''}" style="left:${x(n).toFixed(1)}%"></i>`).join('')}</span>`;
  }
  function marked(t, f, from, to) {   // the person's own text with the filler words marked
    let h = '', p = from; f.filter(x => x.i >= from && x.e <= to).forEach(x => { h += E(t.slice(p, x.i)) + `<mark>${E(t.slice(x.i, x.e))}</mark>`; p = x.e; }); return (from > 0 ? '… ' : '') + (h + E(t.slice(p, to))).trim() + (to < t.length ? ' …' : '');
  }
  const cap = s => s[0].toUpperCase() + s.slice(1);
  function talkHTML() {
    const o = T; if (!o) return emptyTalk(); const top = o.top[0], f = o.at.fill, p = o.at.pace, show = o.all.filter(x => x.f.length).slice().reverse(), r = show.length ? show[at % show.length] : o.all[o.all.length - 1], src = recs().find(x => x.id === r.id), s = M.spot(src.text, r.f);
    const h = top && top.n >= 4 && top.per >= .5 ? `“${cap(top.k)}” came up ${top.n} times in ${o.near === 1 ? 'one recording' : 'your last ' + o.near + ' recordings'}.` : p.move ? `You talk ${p.move > 0 ? 'faster' : 'slower'} than you used to.` : `You talk at ${r0(p.now)} words a minute.`;
    const line = k => { const a = o.at[k]; return a.base == null ? a.n < 10 ? `Your usual shows after 10 recordings. There ${a.n === 1 ? 'is 1' : 'are ' + a.n} so far.` : '' : a.move ? `${a.move > 0 ? 'Higher' : 'Lower'} than your usual, ${ROW[k][1](a.base)}.` : `About your usual, ${ROW[k][1](a.base)}.`; };
    return `<h2>${E(h)}</h2>
      <blockquote class="yw-own">${marked(src.text, r.f, s.from, s.to)}</blockquote>
      <p class="yw-by">${E(quoteDay(r.d))}${show.length > 1 ? `<button type="button" data-yw="more">Another one</button>` : ''}</p>
      <div class="yw-rows">${Object.keys(ROW).filter(k => o.at[k].now != null).map(k => `<details class="yw-r"><summary><span><b>${ROW[k][0]}</b><em>${ROW[k][1](o.at[k].now)}</em></span>${strip(k, o)}</summary><p>${line(k)} ${ROW[k][2]}</p></details>`).join('')}</div>
      ${o.top.length > 1 ? `<p class="yw-top">${o.top.slice(0, 5).map(x => `<span><mark>${E(x.k)}</mark> ${x.n}</span>`).join('')}</p>` : ''}
      ${o.good ? `<h3>Keep doing this</h3><p>${E(GOOD[o.good](o))}</p>` : ''}
      <h3>Try this next</h3><p><b>${E(NEXT[o.next][0].replace('{w}', top ? top.k : ''))}.</b> ${E(NEXT[o.next][1].replace('{n}', o.long))}</p>${againHTML()}`;
  }
  function againHTML() {
    const p = list().filter(x => x.id[0] === 'p' && Array.isArray(x.r)).sort((a, b) => a.id < b.id ? 1 : -1)[0];
    return `<div class="yw-box"><b>Tell it again, shorter</b><p>The same story three times: 60 seconds, 45, then 30. You will hear what it was really about.${p ? ` Last time, ${E(quoteDay(p.d))}: ${p.r.map(x => r0(x[0] / Math.max(1, x[1]) * 60)).join(', ')} words a minute.` : ''}</p><button type="button" class="yw-b" data-yw="again">${p ? 'Do it again' : 'Start'}</button></div>`;
  }
  function emptyTalk() {
    const on = window.Speech && Speech.on(), n = recs().length; return `<h2>${n ? 'A little longer, please.' : 'Talk for half a minute.'}</h2><p>${n ? 'Your recordings so far are too short to say anything about. Half a minute is enough.' : on ? 'Record how your day was. Then you see how you talk: your pace, your pauses and the filler words you lean on.' : 'Switch on “Write down what I say” and record how your day was. Then you see how you talk: your pace, your pauses and the filler words you lean on.'}</p><button type="button" class="yw-b gold" data-yw="rec">${on ? 'Record' : 'Set it up'}</button>${Speech && Speech.ready() ? againHTML() : ''}`;
  }

  /* ---------- Thinking ---------- */
  const SAY = { why: ['Give a reason or a conclusion', 'because, realised, that is why'], all: ['Always, never, everything', 'always, never, nobody, everything'], must: ['Have to, should', 'should, must, have to, need to'], want: ['Want to, like to', 'want to, hope to, looking forward'], we: ['We and us', 'we, our, together'], they: ['Other people', 'he, she, friends, family, boss'], ask: ['Are a question', 'ending with a question mark'] };
  const LOW = { back: 'look back', ahead: 'look ahead', why: 'give a reason', all: 'say always, never or everything', must: 'say have to or should', want: 'say want to or like to', me: 'have I or me in them', we: 'have we or us in them', they: 'are about other people', ask: 'are questions' };
  const ten = v => { const n = Math.round(v * 10); return v <= 0 ? 'none' : n < 1 ? 'fewer than 1 in 10' : n + ' in 10'; }, dots = (v, was) => `<span class="yw-ten" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<i style="--f:${Math.round(Math.max(0, Math.min(1, v * 10 - i)) * 100)}%"></i>`).join('')}${was != null ? `<u style="left:${(was * 100).toFixed(1)}%"></u>` : ''}</span>`;
  let R = null;
  const from = () => addDays(todayStr(), -27);
  const some = k => { const out = []; R.filter(x => x.d >= from()).sort((a, b) => a.d < b.d ? 1 : -1).forEach(x => x.s.forEach(s => { if (out.length < 3 && !out.some(y => y[1] === s) && s.length < 220 && M.words(s).length > 2 && M.mark(s)[k]) out.push([x.d, s]); })); return out; };
  function looks() {   // sentences worth a second look, newest first; not the ones sent away or talked through
    const gone = new Set(list().filter(x => x.s).map(x => x.s)), had = new Set(), t0 = addDays(todayStr(), -89), out = []; R.filter(x => x.d >= t0).sort((a, b) => a.d < b.d ? 1 : -1).forEach(x => x.s.forEach(s => { const k = M.second(s), q = s.toLowerCase(); if (k && !gone.has(s) && !had.has(q)) { had.add(q); out.push({ s, d: x.d, k }); } })); return out;
  }
  function lookHTML() {
    const L = looks(), x = L.length ? L[seen % L.length] : null, past = list().filter(y => y.id[0] === 't' && y.a != null && y.z != null), mean = k => r0(past.reduce((s, y) => s + y[k], 0) / past.length);
    return `<div class="yw-box look">${x ? `<b>One sentence, a second look</b><blockquote class="yw-own">${E(x.s)}</blockquote><p class="yw-by">${E(quoteDay(x.d))}</p><button type="button" class="yw-b gold" data-yw="through">Talk it through</button><div class="yw-pair">${L.length > 1 ? '<button type="button" class="yw-t" data-yw="other">Another one</button>' : ''}<button type="button" class="yw-t" data-yw="notthis">Not this one</button></div>` : `<b>Talk a thought through</b><p>Something that keeps going round in your head? A few questions, one at a time.</p>`}
      <button type="button" class="${x ? 'yw-t' : 'yw-b gold'}" data-yw="own">${x ? 'Write a thought of my own' : 'Write it down'}</button></div>
      ${past.length ? `<p class="yw-past">${past.length === 1 ? 'You talked one thought through. It felt' : `You talked ${past.length} thoughts through. They felt`} ${mean('a')}% true before and ${mean('z')}% after.</p>` : ''}`;
  }
  const FOOT = `<p class="yw-foot">Daylog counts words and asks questions, all on this device. It is not a therapist and not a medical device. When things stay heavy, talk to a doctor or a counsellor. <button type="button" data-yw="lift">Lift has people to call</button></p>`;
  function thinkHTML() {
    const o = H; if (!o.ok) { const other = o.other > o.all; return `<h2>${other ? 'This part reads English for now.' : 'A few more days.'}</h2><p>${other ? 'The words it looks for are English ones. Your recordings still show how you talk, in any language.' : `Write or say a little on five days within four weeks. ${o.days ? many(o.days, 'day') + ' so far.' : ''} Then it shows how you think: what you look back on, what you expect, and where you say always and never.`}</p>${lookHTML()}${FOOT}`; }
    const m = o.mood && o.mood.list[0], v = o.move[0], big = ['back', 'now', 'ahead'].sort((a, b) => o.at[b] - o.at[a])[0];
    const h = m ? `On your low days ${m.a > m.b ? 'more' : 'fewer'} sentences ${LOW[m.k]}.` : v ? `Lately ${v.a > v.b ? 'more' : 'fewer'} of your sentences ${LOW[v.k]}.` : big === 'back' ? 'Most of your sentences look back.' : big === 'now' ? 'Most of your sentences are about how things are.' : 'Most of your sentences look ahead.';
    const pct = k => r0(o.at[k] * 100), seg = (k, l) => `<i class="${k}" style="flex:${Math.max(.03, o.at[k])} 1 0"></i>`, moved = {}; o.move.forEach(x => { moved[x.k] = x; });
    return `<h2>${E(h)}</h2>
      ${m ? `<div class="yw-mood">${o.mood.list.map(x => `<div><span>${E(cap(LOW[x.k]))}</span><p><b>${ten(x.a)}</b> on low days, mood ${o.mood.lo === 1 ? '1' : 'up to ' + o.mood.lo}</p>${dots(x.a)}<p><b>${ten(x.b)}</b> on good days, mood ${o.mood.hi} and up</p>${dots(x.b)}</div>`).join('')}<p class="yw-by">From ${o.mood.nl} low and ${o.mood.nh} good days. It holds when the days are shuffled. Which one comes first, it cannot say.</p></div>` : ''}
      <h3>The last four weeks</h3><p>${many(o.n, 'sentence')} on ${many(o.days, 'day')}.</p>
      <div class="yw-time"><span class="yw-bar" aria-hidden="true">${seg('back')}${seg('now')}${seg('ahead')}</span><span class="yw-key"><span><i class="back"></i>Back ${pct('back')}%</span><span><i class="now"></i>Now ${pct('now')}%</span><span><i class="ahead"></i>Ahead ${pct('ahead')}%</span></span></div>
      <div class="yw-rows">${Object.keys(SAY).map(k => { const x = moved[k], q = some(k); return `<details class="yw-r"><summary><span><b>${SAY[k][0]}</b><em>${ten(o.at[k])}</em></span>${dots(o.at[k], o.was[k])}</summary>${x ? `<p>${x.a > x.b ? 'More' : 'Fewer'} than before, when it was ${ten(x.b)}.</p>` : o.was[k] != null ? '<p>About the same as before.</p>' : ''}<p>Words like ${SAY[k][1]}.</p>${q.map(([d, s]) => `<button type="button" class="yw-q" data-yw="day" data-d="${d}"><q>${E(s)}</q><small>${E(quoteDay(d))}</small></button>`).join('')}</details>`; }).join('')}</div>
      ${o.feel.n ? `<h3>Words for feelings</h3><p>${o.feel.n === 1 ? `Only one: ${E(o.feel.top[0])}. Which other word fits today?` : `You used ${o.feel.n} different words for how you felt. Most often: ${o.feel.top.map(E).join(', ')}.`}</p>` : `<h3>Words for feelings</h3><p>None in four weeks. What was today, in one word?</p>`}
      ${lookHTML()}${FOOT}`;
  }

  /* ---------- You ---------- */
  const SCALE = { E: ['Quiet', 'Outgoing'], A: ['Keeps a distance', 'Feels with others'], C: ['Loose', 'Orderly'], N: ['Steady', 'Feels things strongly'], I: ['Down to earth', 'Full of ideas'] }, ANS = ['Not me at all', 'Not really me', 'In between', 'Quite me', 'Very much me'];
  const tests = () => list().filter(x => x.id[0] === 'b' && M.big(x.a)).sort((a, b) => a.id < b.id ? 1 : -1);
  function daysSay() {   // what the last 60 days hold next to an answer; nothing where the days cannot tell
    const e = DB.entriesRO(), t = todayStr(), ds = Array.from({ length: 60 }, (_, i) => addDays(t, -i)), D = ds.filter(d => e[d] && !e[d].sample), out = {};
    const w = R.filter(x => x.d >= ds[59] && M.english(x.s.join(' '))), p = w.filter(x => x.s.some(s => { const m = M.mark(s); return m.they || m.we; })).length; if (w.length >= 10) out.E = `Other people are in ${p} of your last ${w.length} written days.`;
    const kept = D.filter(d => Object.values(e[d].habits || {}).some(Boolean)).length; if (habitCfg().some(h => h && !h.hidden) && D.length >= 14) out.C = `You ticked a habit on ${kept} of your last ${D.length} logged days.`;
    const m = ds.map(d => D.includes(d) ? +e[d].mood || null : null), step = []; m.forEach((v, i) => { if (v && m[i + 1]) step.push(Math.abs(v - m[i + 1])); }); if (step.length >= 10) out.N = `Your mood moves ${r1(step.reduce((a, b) => a + b, 0) / step.length)} points from one day to the next.`;
    return out;
  }
  function youHTML() {
    const L = tests(), b = L[0]; if (!b) return `<h2>Twenty questions about you.</h2><p>How you usually are, in three minutes. No answer is better than another. The questions are the short form of a test that researchers use, and your days are laid beside the answers.</p><button type="button" class="yw-b gold" data-yw="ask">Start</button><p class="yw-foot">Daylog never guesses a personality from what you wrote. That is right too seldom.</p>`;
    const v = M.big(b.a), old = L[1] && M.big(L[1].a), say = daysSay(), x = n => ((n - 1) / 4 * 100).toFixed(1), most = Object.keys(v).sort((p, q) => Math.abs(v[q] - 3) - Math.abs(v[p] - 3))[0], w = SCALE[most][v[most] > 3 ? 1 : 0].toLowerCase();
    return `<h2>${Math.abs(v[most] - 3) < .5 ? 'In the middle on almost everything.' : `By your own answers, ${w} before anything else.`}</h2><div class="yw-five">${Object.keys(SCALE).map(k => `<div><span class="yw-ends"><b class="${v[k] < 2.75 ? 'on' : ''}">${SCALE[k][0]}</b><b class="${v[k] > 3.25 ? 'on' : ''}">${SCALE[k][1]}</b></span><span class="yw-line" role="img" aria-label="${r1(v[k])} of 5">${old ? `<s style="left:${x(old[k])}%"></s>` : ''}<u style="left:${Math.max(0, x(v[k]) - 12.5)}%;right:${Math.max(0, 87.5 - x(v[k]))}%"></u><i style="left:${x(v[k])}%"></i></span><p>${say[k] ? 'Your days: ' + E(say[k]) : 'Your days cannot tell this one.'}</p></div>`).join('')}</div>
      <p>Where the answers and the days do not match, which of the two is closer to you?</p><p class="yw-by">Answered ${E(quoteDay(b.d))}. The wide part of each line is how rough twenty questions are.${old ? ' The small mark is the time before.' : ''}</p><button type="button" class="yw-b" data-yw="ask">Answer again</button>`;
  }

  /* ---------- sheets over the screen: the questions, talking it through, the exercise ---------- */
  function over(html, cls) { let s = $('.yw-sheet'); if (!s) { s = document.createElement('div'); s.className = 'yw-sheet'; el.appendChild(s); $('.yw-in').inert = true; } s.className = 'yw-sheet ' + (cls || ''); s.innerHTML = `<button type="button" class="yw-x" data-yw="unsheet" aria-label="Back">${icon('x', 20)}</button><div class="yw-mid">${html}</div>`; s.scrollTop = 0; const f = s.querySelector('textarea, .yw-ans button, input, .yw-b') || s.querySelector('button'); if (f && !/^(TEXTAREA|INPUT)$/.test(f.tagName)) f.focus({ preventScroll: true }); return s; }
  function unsheet() { const s = $('.yw-sheet'); if (!s) return false; if (again) stopAgain(true); s.remove(); sheet = null; $('.yw-in').inert = false; draw(); return true; }
  const prog = (i, n) => `<span class="yw-prog" role="img" aria-label="${i + 1} of ${n}">${Array.from({ length: n }, (_, k) => `<i class="${k < i ? 'was' : k === i ? 'now' : ''}"></i>`).join('')}</span>`;

  function askBig(i) {
    const s = sheet = sheet && sheet.k === 'big' ? sheet : { k: 'big', a: [] }; s.i = i; if (i >= 20) { keep({ id: uid('b'), d: todayStr(), a: s.a.slice(0, 20) }); buzz(12); unsheet(); return; }
    const t = M.BIG[i][2], q = 'I ' + t[0].toLowerCase() + t.slice(1); over(`<p class="yw-by">${i + 1} of 20</p><h2>${E(q)}</h2><div class="yw-ans">${ANS.map((x, k) => `<button type="button" data-yw="ans" data-n="${k + 1}" class="${s.a[i] === k + 1 ? 'on' : ''}">${x}</button>`).join('')}</div>${i ? '<button type="button" class="yw-t" data-yw="prev">One back</button>' : ''}`, 'big');
  }

  const ASKS = {
    all: ['Think of one time it was different, even a small one. What was it?', 'What would be a fairer word than always, never or everything?'], mind: ['What did they really say or do? Only what a camera would have seen.', 'What else could be behind it?'], ahead: ['How does this most likely go? Not the worst way, not the best.', 'And if it does go badly, what is the first thing you would do?'],
    self: ['What happened? Only the facts, without that word.', 'Is it true of you every day, or of that one moment?'], regret: ['What did you know at that moment, and what do you know only now?', 'What would you do next time, in one small step?'], must: ['Whose rule is that?', 'What would happen if you did half of it?'], cant: ['Which part of it could you do, even a small one?', 'When did it work before, and what helped?'], own: ['What happened? Only what a camera would have seen.', 'What speaks for it, and what against it?'] };
  function through(x) { sheet = { k: 'th', s: x.s, d: x.d, q: ASKS[x.k] || ASKS.own, kind: x.k, i: 0, w: [] }; step(); }
  function step() {
    const s = sheet, n = 6, q = `<blockquote class="yw-own">${E(s.s)}</blockquote>`, box = (t, ph) => `${prog(s.i, n)}${q}<h2>${E(t)}</h2><textarea id="yw-w" rows="4" maxlength="1200" aria-label="${E(t)}">${E(s.w[s.i] || '')}</textarea><div class="yw-pair"><button type="button" class="yw-b gold" data-yw="on">Next</button></div>`, sure = (t, v) => `${prog(s.i, n)}${q}<h2>${t}</h2><output id="yw-p">${v}%</output><input type="range" id="yw-s" min="0" max="100" step="5" value="${v}" aria-label="How true, in percent"><div class="yw-ends"><b>Not at all</b><b>Completely</b></div><button type="button" class="yw-b gold" data-yw="on">Next</button>`;
    if (s.i === 0) over(sure('How true does this feel right now?', s.a == null ? 70 : s.a)); else if (s.i === 1) over(box(s.q[0])); else if (s.i === 2) { over(box(s.q[1]) + '<div id="yw-ev"></div>'); evidence(); } else if (s.i === 3) over(box('A friend you like says this about their own life. What do you tell them?')); else if (s.i === 4) over(box('Write it once more, the way you see it now.')); else if (s.i === 5) over(sure('And the first sentence: how true does it feel now?', s.a));
    else over(`<p class="yw-by">First</p>${q}${s.w[4] ? `<p class="yw-by">Now</p><blockquote class="yw-own now">${E(s.w[4])}</blockquote>` : ''}<h2>${s.a === s.z ? `Still ${s.z}% true.` : `It felt ${s.a}% true. Now ${s.z}%.`}</h2><p>${s.z < s.a - 5 ? 'The thought did not go away. It got smaller.' : s.z > s.a + 5 ? 'It feels truer now. Then it may be about something real that needs a step, not a second look. Who could help with it?' : 'That happens. Some thoughts need more than one evening, or another person.'}</p><button type="button" class="yw-b gold" data-yw="tojournal">Add it to today’s journal</button><button type="button" class="yw-t" data-yw="unsheet">Done</button>`);
  }
  async function evidence() {   // lines of your own days that are close to it, from days you marked high and from any day
    const b = $('#yw-ev'), s = sheet; if (!b || !Mind.can()) return;
    if (!Mind.on()) { if (s.no) return; b.innerHTML = `<p><b>Look through your own days for it?</b> That needs a small language model on this device: one download of about 21 MB. Nothing you wrote is sent.</p><div class="yw-pair"><button type="button" class="yw-b" data-yw="model">Yes, get it</button><button type="button" class="yw-t" data-yw="nomodel">No, thanks</button></div>`; return; }
    for (let i = 0; !Mind.ready(); i++) { if (!el || sheet !== s || !$('#yw-ev')) return; $('#yw-ev').innerHTML = `<p>${E(Mind.state().note || 'Fetching the model…')}</p>`; if (i > 240) return; await nap(500); }
    try { if (!Mind.state().reading) Mind.read(); const V = await Mind.numbers([s.s]), v = V[0], e = DB.entriesRO(), got = () => Mind.kept(), rank = async f => { const K = await got(), out = []; Mind.mine().forEach(x => { if (!f(+(e[x.d] || {}).mood || 0)) return; x.s.forEach(t => { const y = K.get(Mind.key(t)); if (!y || t === s.s || M.words(t).length < 4 || M.HURT.test(t)) return; out.push([Mind.near(v, y), x.d, t]); }); }); const had = new Set(); return out.sort((a, z) => z[0] - a[0]).filter(x => !had.has(x[1]) && !had.has(x[2]) && had.add(x[1]) && had.add(x[2])).slice(0, 2).filter(x => x[0] > .35); };
      const hi = await rank(m => m >= 7), lo = await rank(m => m < 7), box = $('#yw-ev'); if (!box || sheet !== s) return; const li = (t, L) => L.length ? `<p class="yw-by">${t}</p>${L.map(x => `<div class="yw-q"><q>${E(x[2])}</q><small>${E(quoteDay(x[1]))}</small></div>`).join('')}` : ''; box.innerHTML = li('Closest to it, on good days', hi) + li('Closest to it, on other days', lo); } catch (x) { const box = $('#yw-ev'); if (box) box.innerHTML = ''; }
  }
  function heavy(hard) { over(hard ? `<h2>Thank you for saying it.</h2><p>This is more than questions on a screen can hold. You do not have to carry it alone. In Lift there are people you can call or write to now.</p><button type="button" class="yw-b gold" data-yw="lift">Open Lift</button>` : `<h2>That is not a thought to weigh up.</h2><p>When somebody hurts you, or somebody died, questions like these are the wrong ones. Lift has people you can talk to.</p><button type="button" class="yw-b gold" data-yw="lift">Open Lift</button><button type="button" class="yw-t" data-yw="unsheet">Back</button>`); sheet = null; }
  function onward() {
    const s = sheet; if (!s || s.k !== 'th') return; if (s.i === 0) s.a = +$('#yw-s').value; else if (s.i === 5) s.z = +$('#yw-s').value; else { const v = $('#yw-w').value.trim(); s.w[s.i] = v; if (rtHard(v)) return heavy(true); if (M.HURT.test(v) && /\b(?:me|my)\b/i.test(v)) return heavy(false); }
    s.i++; if (s.i === 6) { keep({ id: uid('t'), d: todayStr(), s: s.s, sd: s.d, k: s.kind, a: s.a, z: s.z, w: s.w.slice(1).map(x => x || '') }); buzz(12); } step();
  }
  function ownThought() { sheet = { k: 'own' }; over(`<h2>What keeps going round in your head?</h2><p>One sentence, the way it sounds inside.</p><textarea id="yw-w" rows="3" maxlength="300" aria-label="The thought"></textarea><button type="button" class="yw-b gold" data-yw="gothrough">Talk it through</button>`); }
  function toJournal() { const s = sheet, t = [`“${s.s}”`, s.w[4] || '', `${s.a}% true, then ${s.z}%`].filter(Boolean).join('\n'), ok = recJournalSet(todayStr(), '', 'Talked through:\n' + t); if (ok === false) return; toast('Added to today’s journal'); unsheet(); }

  /* the exercise. The sound of a take lives in memory until its words are read, then it is gone */
  const SECS = [60, 45, 30], IDEA = ['What happened today that you would tell a friend?', 'What are you working on, and why does it matter?', 'A small thing that annoyed you, and what you did.', 'Something you learned this week.'];
  function openAgain() { if (!window.Speech || !Speech.ready()) { close(); navigateTo('recordings'); return; } if (_rec || _lr) { toast('Finish the recording first', true); return; } again = { i: 0, takes: [], idea: IDEA[new Date().getDate() % IDEA.length] }; drawAgain(); }
  function drawAgain() {
    const a = again; if (!a) return; sheet = { k: 'again' };
    if (a.res) { const g = a.res, cell = (f, u) => g.map(x => `<td>${f(x)}</td>`).join(''), row = (l, f) => `<tr><th scope="row">${l}</th>${cell(f)}</tr>`, en = g.every(x => x.fill != null);
      over(`<h2>${g[2].n < g[0].n * .8 ? 'The same story, and shorter each time.' : 'Three takes of one story.'}</h2><table class="yw-tab"><thead><tr><td></td><th scope="col">1st</th><th scope="col">2nd</th><th scope="col">3rd</th></tr></thead><tbody>${row('Words', x => x.n)}${row('Words a minute', x => x.talk ? r0(x.n / x.talk * 60) : '')}${en ? row('Filler words', x => x.fill) : ''}${row('Longest sentence', x => x.long)}</tbody></table><p class="yw-by">Your last take</p><blockquote class="yw-own">${E(g[2].text || 'No words found in it.')}</blockquote><p>What is in the third take is what the story was about. Next time, begin with that.</p><button type="button" class="yw-b gold" data-yw="unsheet">Done</button>`, 'again'); return; }
    if (a.i > 2) { over(`<h2>Reading your three takes.</h2><p id="yw-read">On this device. It takes a moment.</p><span class="yw-load"><i></i></span>`, 'again'); readTakes(); return; }
    over(`${prog(a.i, 3)}<h2>${a.i === 0 ? 'Tell it in 60 seconds.' : a.i === 1 ? 'The same story in 45.' : 'Now in 30.'}</h2><p>${a.i === 0 ? E(a.idea) : a.i === 1 ? 'Leave out what nobody needed.' : 'Only what it was about.'}</p><div class="yw-dial"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54"/><circle class="run" cx="60" cy="60" r="54" pathLength="100"/></svg><b id="yw-sec" role="timer">${SECS[a.i]}</b></div><button type="button" class="yw-b gold" data-yw="take">${a.rec ? 'Stop here' : 'Start talking'}</button><p class="yw-foot">The sound is read on this device and then thrown away. Only the numbers are kept.</p>`, 'again');
  }
  async function take() {
    const a = again; if (!a || busy) return; if (a.rec) { stopTake(); return; } busy = 1; const mic = await recAskMic().finally(() => { busy = 0; }); if (!mic.stream) { toast(mic.err === 'unsupported' ? 'This device cannot record here' : recMicErr(mic.err), true); return; } if (again !== a || !el) { mic.stream.getTracks().forEach(t => t.stop()); return; }
    const mime = voiceMime(), ch = []; let mr; try { mr = new MediaRecorder(mic.stream, mime ? { mimeType: mime } : {}); } catch (e) { mic.stream.getTracks().forEach(t => t.stop()); toast('This device cannot record here', true); return; }
    const rec = a.rec = { mr, t0: Date.now(), stream: mic.stream }; mr.ondataavailable = e => { if (e.data && e.data.size) ch.push(e.data); }; mr.onstop = () => { rec.stream.getTracks().forEach(t => t.stop()); clearInterval(rec.tick); if (again !== a || rec.off) return; const dur = Date.now() - rec.t0; a.rec = null; if (dur < 5000) { toast('That was very short. Once more?'); drawAgain(); return; } a.takes.push({ blob: new Blob(ch, { type: mr.mimeType || mime || 'audio/webm' }), dur }); a.i++; buzz(20); drawAgain(); };
    mr.start(500); buzz(12); const b = $('[data-yw="take"]'); if (b) b.textContent = 'Stop here'; const lim = SECS[a.i] * 1000; $('.yw-dial').classList.add('on');
    rec.tick = setInterval(() => { const left = lim - (Date.now() - rec.t0), s = $('#yw-sec'), c = $('.yw-dial .run'); if (s) s.textContent = Math.max(0, Math.ceil(left / 1000)); if (c) c.style.strokeDashoffset = 100 - Math.max(0, left / lim * 100); if (left <= 0) stopTake(); }, 200);
  }
  function stopTake() { const r = again && again.rec; if (!r) return; clearInterval(r.tick); try { if (r.mr.state !== 'inactive') r.mr.stop(); } catch (e) {} }
  function stopAgain() { const a = again; again = null; if (a && a.rec) { a.rec.off = 1; clearInterval(a.rec.tick); try { a.rec.mr.stop(); } catch (e) {} a.rec.stream.getTracks().forEach(t => t.stop()); } }
  async function readTakes() {
    const a = again, out = []; try { for (let i = 0; i < 3; i++) { const x = await Speech.once(a.takes[i].blob, a.takes[i].dur, p => { const b = $('.yw-load i'); if (b && again === a) b.style.width = Math.round((i + p) / 3 * 100) + '%'; }); if (again !== a) return; a.takes[i].blob = null; const en = M.english(x.text) || x.lang === 'en'; out.push({ text: x.text, n: x.how[0], talk: x.how[1], rest: x.how[2], fill: en ? M.fillers(x.text).length : null, long: Math.max(0, ...M.sentences(x.text).map(s => M.words(s).length)) }); } } catch (e) { if (again === a) { over(`<h2>It could not read them.</h2><p>Your takes are gone. Try again in a moment, or record something longer first.</p><button type="button" class="yw-b" data-yw="unsheet">Back</button>`, 'again'); again = null; try { logErr('words again', e); } catch (x) {} } return; }
    a.res = out; if (out.some(x => x.n > 9)) keep({ id: uid('p'), d: todayStr(), r: out.map(x => [x.n, x.talk, x.rest, x.fill]) }); drawAgain();
  }

  /* ---------- open, draw, close ---------- */
  const TABS = [['talk', 'Talking'], ['think', 'Thinking'], ['you', 'You']];
  function load() { T = M.talk(recs()); R = rows(); H = M.think(R, from()); }
  function draw() { const b = $('.yw-body'); if (!b) return; b.innerHTML = tab === 'talk' ? talkHTML() : tab === 'think' ? thinkHTML() : youHTML(); el.querySelectorAll('.yw-tabs button').forEach(x => { const on = x.dataset.t === tab; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; }); }
  function go(t) { tab = t; at = seen = 0; draw(); el.scrollTop = 0; if (!calm()) { const b = $('.yw-body'); b.classList.remove('come'); void b.offsetWidth; b.classList.add('come'); } }
  const ACT = {
    close: () => close(), tab: b => go(b.dataset.t), more: () => { at++; draw(); const b = $('[data-yw="more"]'); if (b) b.focus({ preventScroll: true }); }, rec: () => { close(); navigateTo('recordings'); }, again: () => openAgain(), take: () => take(), other: () => { seen++; draw(); const b = $('[data-yw="other"]'); if (b) b.focus({ preventScroll: true }); },
    notthis: () => { const L = looks(), x = L[seen % L.length]; if (x) keep({ id: uid('n'), s: x.s, d: todayStr() }); draw(); toast('It will not come back'); }, through: () => { const L = looks(); if (L.length) through(L[seen % L.length]); }, own: () => ownThought(),
    gothrough: () => { const v = $('#yw-w').value.replace(/\s+/g, ' ').trim(); if (rtHard(v)) return heavy(true); if (M.words(v).length < 2) { toast('Write it as one sentence'); return; } if (M.HURT.test(v)) return heavy(false); through({ s: v, d: todayStr(), k: M.second(v) || 'own' }); },
    on: () => onward(), unsheet: () => unsheet(), tojournal: () => toJournal(), lift: () => { close(); navigateTo('lift'); }, day: b => { close(); dayOpen(b.dataset.d); }, ask: () => { sheet = null; askBig(0); }, ans: b => { sheet.a[sheet.i] = +b.dataset.n; buzz(8); askBig(sheet.i + 1); }, prev: () => askBig(sheet.i - 1),
    model: () => { Mind.set(true); setTimeout(evidence, 50); }, nomodel: () => { sheet.no = 1; $('#yw-ev').innerHTML = ''; } };
  function onKey(ev) {
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); goBack(); return; } const t = ev.target.closest && ev.target.closest('.yw-tabs button'); if (t && /^Arrow(Left|Right)$/.test(ev.key)) { ev.preventDefault(); const i = TABS.findIndex(x => x[0] === tab), n = (i + (ev.key === 'ArrowRight' ? 1 : 2)) % 3; go(TABS[n][0]); $('.yw-tabs [aria-selected="true"]').focus(); return; }
    if (ev.key !== 'Tab') return; const s = $('.yw-sheet') || el, f = [...s.querySelectorAll('button, summary, textarea, input')].filter(x => !x.disabled && x.tabIndex >= 0 && x.offsetParent !== null); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (ev.shiftKey && document.activeElement === a) { ev.preventDefault(); z.focus(); } else if (!ev.shiftKey && document.activeElement === z) { ev.preventDefault(); a.focus(); }
  }
  async function open(t) {
    if (el) return; back = document.activeElement; try { await recBoot(); } catch (e) {} for (let i = 0; i < 20 && !_mediaReady; i++) await nap(100); if (el) return; load(); tab = t || (T || !H.ok ? 'talk' : 'think'); at = seen = 0;
    el = document.createElement('div'); el.id = 'yw'; el.className = 'yw'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Your words');
    el.innerHTML = `<div class="yw-in"><header class="yw-top"><div class="yw-tabs" role="tablist" aria-label="Your words">${TABS.map(([k, l]) => `<button type="button" role="tab" data-yw="tab" data-t="${k}">${l}</button>`).join('')}</div><button type="button" class="yw-x" data-yw="close" aria-label="Close">${icon('x', 20)}</button></header><main class="yw-body" role="tabpanel"></main></div>`;
    document.body.appendChild(el); document.documentElement.classList.add('yw-open'); el.addEventListener('click', ev => { const b = ev.target.closest('[data-yw]'); if (!b) return; ev.stopPropagation(); ACT[b.dataset.yw](b); }); el.addEventListener('keydown', onKey); el.addEventListener('input', ev => { if (ev.target.id === 'yw-s') $('#yw-p').textContent = ev.target.value + '%'; });
    draw(); $('.yw-tabs [aria-selected="true"]').focus({ preventScroll: true }); requestAnimationFrame(() => el && el.classList.add('on'));
  }
  function close() { if (!el) return; stopAgain(); sheet = null; const x = el; el = null; document.documentElement.classList.remove('yw-open'); x.classList.remove('on'); setTimeout(() => x.remove(), 220); if (back && back.isConnected) try { back.focus({ preventScroll: true }); } catch (e) {} }
  function goBack() { if (!el) return false; if (sheet && sheet.k === 'big' && sheet.i > 0) { askBig(sheet.i - 1); return true; } if (sheet && sheet.k === 'th' && sheet.i > 0 && sheet.i < 6) { const w = $('#yw-w'); if (w) sheet.w[sheet.i] = w.value; sheet.i--; step(); return true; } if ($('.yw-sheet')) { unsheet(); return true; } close(); return true; }
  return { open, close, back: goBack, isOpen: () => !!el, _: { recs, rows, list, looks, st: () => ({ tab, sheet, again: again && { i: again.i, n: again.takes.length, res: again.res } }), go: t => go(t), T: () => T, H: () => H } };
})();
