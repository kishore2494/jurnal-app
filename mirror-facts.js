/* How you talk, how you think: the part without a page (mirror.js draws it). Text in, numbers out; nothing is stored or sent.
   What it may say is limited on purpose (wiki, your-words.md): everything is compared with the person's own usual, never with a
   norm of how to be; no name for a thinking habit, no illness, no guess at a personality. Word lists are English; for other
   languages only pace, pauses and sentences are counted. Runs on the phone and in the tests. */
(function (root) {
  'use strict';
  const WORD = /[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}\p{N}]+)*/gu, set = s => new Set(s.split(' ')), sum = a => a.reduce((x, y) => x + y, 0);
  const median = a => { const s = a.filter(x => x != null).sort((x, y) => x - y), n = s.length; return !n ? null : n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
  const words = t => [...String(t || '').matchAll(WORD)].map(m => ({ w: m[0].toLowerCase().replace(/’/g, "'"), i: m.index, e: m.index + m[0].length }));
  const sentences = t => (String(t || '').match(/[^.!?।…\n]+[.!?।…]*/g) || []).map(s => s.trim()).filter(s => words(s).length);
  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  /* ---------- is it English? the small words of English are in every English text ---------- */
  const SMALL = set("the a an and to of in is was it i i'm it's my me you that for on with but so not have had be at this we are were just then do did like they he she from as if or");
  const english = t => { const w = words(t); return w.length > 5 && w.filter(x => SMALL.has(x.w)).length / w.length > .22; };

  /* ---------- filler words. "um" is not here: the speech engine leaves it out (0 of 130 written) ---------- */
  const one = { basically: 1, actually: 1, literally: 1, honestly: 1, obviously: 1, anyway: 1, anyways: 1, bro: 1, dude: 1 };
  const LIKE_NO = set("i you we they he she would 'd i'd you'd we'd they'd he'd she'd to really also don't didn't doesn't do did does look looks looked looking feel feels felt feeling sound sounds sounded seem seems seemed something things thing stuff nothing anything anybody somebody someone people places much more most taste tastes smell smells act acts acted treat treated not who what that never always both still ones exactly kind lot one days");
  const LIKE_NEXT = set("this that these those it him her me you us them mine yours crazy hell to");
  const KNOW_NO = set("do did don't didn't if as to will would could should can might may let lets when once because that how what until before did'nt never always already all"), KNOW_NEXT = set("how why who where when if about him her them me us the this that that's what any anything nothing everything it my your his each exactly which more better");
  const MEAN_NO = set("what do did don't didn't if that how know"), OF_NO = set("what a this that some any every each all one same the these those different other another many two three which certain new right best only my your his her their whole");
  /* → [{ i, e, k }] where it stands in the text and what it is */
  function fillers(text) {
    const t = String(text || ''), w = words(t), out = [], add = (a, b, k) => out.push({ i: w[a].i, e: w[b].e, k });
    const gap = n => n > 0 && n < w.length ? t.slice(w[n - 1].e, w[n].i) : '.', cut = n => /[.!?…,;:\n—-]/.test(gap(n)), start = n => n === 0 || /[.!?…\n]/.test(gap(n));
    for (let n = 0; n < w.length; n++) {
      const a = w[n].w, p = n && !start(n) ? w[n - 1].w : '', b = w[n + 1] && !/[.!?…\n]/.test(gap(n + 1)) ? w[n + 1].w : '', c = b && w[n + 2] && !/[.!?…\n]/.test(gap(n + 2)) ? w[n + 2].w : '';
      if (one[a]) { add(n, n, a === 'anyways' ? 'anyway' : a); continue; }
      if (a === 'you' && b === 'know' && (!KNOW_NO.has(p) || cut(n))) { if (cut(n + 2) || !c || !KNOW_NEXT.has(c) || (c === 'what' && w[n + 3] && w[n + 3].w === 'i' && w[n + 4] && w[n + 4].w === 'mean')) { add(n, n + 1, 'you know'); n++; } continue; }
      if (a === 'i' && b === 'mean' && !MEAN_NO.has(p) && !(c === 'it' && (cut(n + 3) || n + 3 >= w.length))) { add(n, n + 1, 'I mean'); n++; continue; }
      if (a === 'i' && b === 'guess') { add(n, n + 1, 'I guess'); n++; continue; }
      if (a === 'like') { if (cut(n) && cut(n + 1) && n || (start(n) ? !!b && !LIKE_NEXT.has(b) && cut(n + 1) : !LIKE_NO.has(p) && !LIKE_NEXT.has(b) && !(b === 'i' && /^(said|say|told|mentioned)$/.test(c)) && !(/^(was|were|is|are|it's|that's|he's|she's|they're|there's|be|been)$/.test(p) && /^(a|an|the|i|i'm|you|you're|we|we're|he|he's|she|she's|they|they're|my|when|if|what|whether|all)$/.test(b)) && (cut(n) && n > 0 || cut(n + 1) || /^(was|were|is|are|it's|i'm|he's|she's|they're|we're|that's|and|but|so|just|because|then|or|with|for|at|in|on|of|have|had|has|got|a|the|my|there's|been|gonna|maybe|probably|only|about|took|take|spent)$/.test(p)))) add(n, n, 'like'); continue; }
      if ((a === 'kind' || a === 'sort') && b === 'of' && (!OF_NO.has(p) || cut(n)) && c) { add(n, n + 1, a + ' of'); n++; continue; }
      if ((a === 'or' && b === 'something') || (a === 'and' && (b === 'stuff' || b === 'everything') && cut(n + 2))) { const more = c === 'like' && w[n + 3] && w[n + 3].w === 'that'; add(n, more ? n + 3 : n + 1, a + ' ' + b); n += more ? 3 : 1; continue; }
      if ((a === 'things' || a === 'stuff') && b === 'like' && c === 'that') { const k = p === 'and' ? n - 1 : n; add(k, n + 2, 'things like that'); n += 2; continue; }
      if ((a === 'well' || a === 'okay' || a === 'ok') && b && (start(n) || (a === 'well' && cut(n) && b !== 'as'))) { if (!cut(n + 1) && /^(done|being|known|played|made)$/.test(b)) continue; add(n, n, a === 'ok' ? 'okay' : a); continue; }
      if (a === 'right' && t[w[n].e] === '?' && !start(n)) add(n, n, 'right?');
    }
    return out;
  }

  /* ---------- one recording: { id, d, ts, text, n, talk, rest, lang } ---------- */
  const MIN_W = 40, MIN_S = 15;
  function variety(w) {   // different words in every fifty, so a long recording does not look poorer than a short one
    if (w.length < 50) return null; const n = {}; let k = 0, s = 0, c = 0; w.forEach((x, i) => { if (!(n[x.w] = (n[x.w] || 0) + 1, n[x.w] > 1)) k++; if (i >= 50 && !--n[w[i - 50].w]) k--; if (i >= 49) { s += k; c++; } }); return s / c;
  }
  function measure(r) {
    if (!(r.n >= MIN_W) || !(r.talk >= MIN_S)) return null; const w = words(r.text), s = sentences(r.text).map(x => words(x).length), en = r.lang === 'en' || english(r.text), f = en ? fillers(r.text) : [];
    const o = { id: r.id, d: r.d, ts: r.ts, n: r.n, pace: r.n / r.talk * 60, pause: r.rest / (r.talk + r.rest) * 100, fill: en && w.length >= MIN_W ? f.length / w.length * 100 : null, sent: s.length >= 3 ? sum(s) / s.length : null, long: s.length ? Math.max(...s) : null, vary: variety(w), f, en }; return o;
  }
  const STEP = { pace: 10, pause: 4, fill: 1, sent: 3, vary: 2 };   // a smaller change than this is not worth a word
  /* the last five to eight recordings against the ones before: only when nearly all of them lie on one side of the usual */
  function lately(all, k) {
    const v = all.map(x => x[k]).filter(x => x != null); if (v.length < 3) return { now: median(v), n: v.length };
    if (v.length < 10) return { now: median(v), n: v.length }; const last = v.slice(-Math.min(8, Math.floor(v.length / 2))), was = v.slice(0, v.length - last.length), base = median(was), now = median(last), up = last.filter(x => x > base).length, dn = last.filter(x => x < base).length, need = last.length > 6 ? last.length - 1 : last.length;
    return { now, base, n: v.length, k: last.length, move: Math.abs(now - base) >= STEP[k] && (up >= need || dn >= need) ? Math.sign(now - base) : 0 };
  }
  function talk(recs) {
    const all = recs.map(measure).filter(Boolean).sort((a, b) => a.ts - b.ts); if (!all.length) return null; const out = { all, at: {}, top: [] }; Object.keys(STEP).forEach(k => { out.at[k] = lately(all, k); });
    const near = all.filter(x => x.en).slice(-8), c = {}, n = sum(near.map(x => x.n)); near.forEach(x => x.f.forEach(f => { c[f.k] = (c[f.k] || 0) + 1; })); out.top = Object.keys(c).map(k => ({ k, n: c[k], per: c[k] / n * 100 })).sort((a, b) => b.n - a.n); out.near = near.length; out.words = n;
    out.long = Math.max(0, ...all.slice(-5).map(x => x.long || 0)); out.good = good(out); out.next = next(out); return out;
  }
  function good(o) { const a = o.at; return a.fill.move < 0 ? 'less' : a.pause.now >= 15 ? 'room' : a.fill.now != null && a.fill.now < 1.5 ? 'clean' : a.sent.now != null && a.sent.now >= 6 && a.sent.now <= 18 ? 'short' : a.vary.now >= 38 ? 'vary' : ''; }
  function next(o) { const a = o.at; return a.fill.now >= 3 && o.top.length ? 'fill' : a.sent.now >= 24 || o.long >= 50 ? 'long' : a.pause.now < 9 ? 'pause' : 'point'; }
  /* the part of a text with the most fillers: { from, to } in characters, whole sentences where it can */
  function spot(text, f, max) {
    max = max || 320; const t = String(text || ''); if (t.length <= max) return { from: 0, to: t.length }; let best = 0, at = 0; f.forEach((x, i) => { let n = 0; while (i + n < f.length && f[i + n].e < x.i + max - 60) n++; if (n > best) { best = n; at = x.i; } });
    let from = Math.max(0, at - 40); const s = t.slice(Math.max(0, from - 80), at).search(/[.!?…\n][^.!?…\n]*$/); if (s >= 0) from = Math.max(0, from - 80) + s + 1; while (from > 0 && /\S/.test(t[from - 1]) && /\S/.test(t[from])) from--; let to = Math.min(t.length, from + max); const end = to; while (to > from && to < t.length && /\S/.test(t[to])) to--; if (to <= from) to = end; return { from, to };
  }

  /* ---------- how you think: one sentence ---------- */
  const PAST = set("was were had did went came made said told felt got took thought knew saw gave found left spent met bought ate slept woke began ran sat stood wrote drove lost won kept brought heard became paid sent built broke chose fell forgot hung wasn't weren't didn't hadn't couldn't yesterday ago"), NOTPAST = set("need feed speed seed bed red shed indeed exceed proceed succeed tired bored excited worried stressed relaxed interested confused annoyed scared frustrated embarrassed ashamed satisfied exhausted blessed supposed used married hundred wicked naked sacred breed bleed greed weed reed deed freed agreed ed led wed");
  const WHYS = /\b(?:because|'?cause|cuz|therefore|hence|the reason|that's why|that is why|which is why|so that|due to|as a result|which means|reali[sz]e[ds]?|reali[sz]ing|understood|noticed|figured (?:it )?out|turns out|makes sense|it means|i learne?[dt])\b/i;
  const ALL = /\b(?:always|never(?! mind)|every ?thing|nothing(?! much| special)|everyone|everybody|nobody|no ?one|every (?:single )?time|all the time|completely|totally|entirely|constantly|absolutely|forever)\b/i;
  const MUST = /\b(?:should(?:n't| not)?|must(?:n't)?|ha(?:ve|s|d) to|need(?:s|ed)? to|(?:have|has|\w+'ve|\w+'s) got to|gotta|supposed to|ought to)\b/i, WANT = /\b(?:want(?:s|ed)? to|wanna|love to|like to|hope to|hoping to|cho(?:o)?se to|decided to|excited to|look(?:ing)? forward|can't wait|keen to)\b/i;
  const AHEAD = /\b(?:will|won't|\w+'ll|gonna|tomorrow|tonight i'm|next (?:week|month|year|time|weekend|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|plan(?:ning)? (?:to|on)|hop(?:e|ing) to|soon|(?:am|is|are|'m|'s|'re) going to (?!the\b|a\b|an\b|my\b|our\b|work\b|school\b|bed\b|sleep\b|office\b|gym\b|church\b|college\b|town\b|and\b))/i;
  const ME = /\b(?:i|me|my|mine|myself|i'm|i've|i'd|i'll)\b/i, WE = /\b(?:we|us|our|ours|ourselves|we're|we've|we'd|we'll|together)\b/i, THEY = /\b(?:he|she|they|him|her|them|his|hers|their|theirs|he's|she's|they're|they've|they'd|friends?|family|m[ou]m|mother|dad|father|amma|appa|brother|sister|wife|husband|girlfriend|boyfriend|partner|son|daughter|kids?|child(?:ren)?|boss|manager|colleagues?|team|cousins?|uncle|aunt(?:y|ie)?|grand(?:ma|pa|mother|father)|neighbou?rs?)\b/i;
  const UP = set("happy glad joyful cheerful calm peaceful relaxed content satisfied proud grateful thankful hopeful excited thrilled inspired motivated energetic energised energized confident curious loved relieved refreshed amused delighted optimistic strong safe focused playful touched warm free alive"), DOWN = set("sad down upset angry mad annoyed irritated frustrated anxious nervous worried stressed scared afraid lonely tired exhausted drained bored guilty ashamed embarrassed jealous envious hurt disappointed hopeless helpless overwhelmed numb empty restless confused lost insecure bitter sick weak homesick heartbroken miserable gloomy tense moody lazy sleepy regretful");
  function mark(s) {
    const w = words(s).map(x => x.w), t = ' ' + s.replace(/’/g, "'") + ' ', past = w.some(x => PAST.has(x) || (/[a-z]{2}ed$/.test(x) && !NOTPAST.has(x) && !UP.has(x) && !DOWN.has(x)));
    return { n: w.length, time: /\b(?:was|were) going to\b/i.test(t) ? 'back' : AHEAD.test(t) && !(past && !/\b(?:will|won't|\w+'ll|tomorrow|next)\b/i.test(t)) ? 'ahead' : past ? 'back' : 'now', why: WHYS.test(t), all: ALL.test(t), must: MUST.test(t), want: WANT.test(t), me: ME.test(t), we: WE.test(t), they: THEY.test(t), ask: /\?\s*$/.test(s.trim()), feel: w.filter((x, i) => (UP.has(x) || DOWN.has(x)) && !(x === 'down' && !/^(feel|feeling|felt|am|i'm|was|so|bit|very|really)$/.test(w[i - 1] || '')) && !(x === 'lost' && !/^(feel|feeling|felt|am|i'm|so)$/.test(w[i - 1] || ''))) };
  }
  const KEYS = ['back', 'now', 'ahead', 'why', 'all', 'must', 'want', 'me', 'we', 'they', 'ask'];
  /* a day: how many of its sentences have each mark. rows: [{ d, s: [sentence], mood }] */
  function day(r) { const c = {}, f = {}; KEYS.forEach(k => { c[k] = 0; }); let n = 0; r.s.forEach(s => { if (words(s).length < 3) return; const m = mark(s); n++; c[m.time]++; KEYS.slice(3).forEach(k => { if (m[k]) c[k]++; }); m.feel.forEach(x => { f[x] = (f[x] || 0) + 1; }); }); return { d: r.d, mood: r.mood, n, c, f }; }
  const share = (days, k) => { const n = sum(days.map(x => x.n)); return n ? sum(days.map(x => x.c[k])) / n : 0; };
  /* could the difference between two groups of days be chance? whole days are dealt out again 1,500 times → p */
  function differs(A, B, k, seed) {
    const all = A.concat(B), a = A.length, real = Math.abs(share(A, k) - share(B, k)), r = rng(seed || 7), x = all.map(d => d.c[k]), n = all.map(d => d.n), N = sum(n), X = sum(x), id = all.map((_, i) => i); if (!X || !N) return 1; let hit = 0; const T = 1500;
    for (let t = 0; t < T; t++) { let p = 0, q = 0; for (let i = 0; i < a; i++) { const j = i + Math.floor(r() * (id.length - i)), y = id[i]; id[i] = id[j]; id[j] = y; p += x[id[i]]; q += n[id[i]]; } if (Math.abs(p / (q || 1) - (X - p) / ((N - q) || 1)) >= real - 1e-12) hit++; } return (hit + 1) / (T + 1);
  }
  const first = (x, y) => x.p - y.p || Math.round(Math.abs(y.a - y.b) * 20) - Math.round(Math.abs(x.a - x.b) * 20);   // surest, then largest; the rest in the order of ASK
  const holm = L => { const s = L.slice().sort((a, b) => a.p - b.p); let ok = true; s.forEach((x, i) => { ok = ok && x.p <= .05 / (s.length - i); x.ok = ok; }); return L; };
  const ASK = ['all', 'must', 'why', 'want', 'they', 'we', 'me', 'ask', 'back', 'ahead'], MIN_D = 8, MIN_N = 40;
  /* rows of every day with words; today: 'YYYY-MM-DD'; from: the first day of the last four weeks */
  function think(rows, from) {
    const D = rows.filter(r => r.s && r.s.length && english(r.s.join(' '))).map(day).filter(x => x.n), now = D.filter(x => x.d >= from), was = D.filter(x => x.d < from).sort((a, b) => a.d < b.d ? 1 : -1).slice(0, 120), n = sum(now.map(x => x.n));
    const out = { days: now.length, n, other: rows.length - D.length, all: D.length, at: {}, was: {}, move: [], mood: null, feel: null }; if (now.length < 5 || n < 15) return out; out.ok = true;
    KEYS.forEach(k => { out.at[k] = share(now, k); }); const big = x => x.length >= MIN_D && sum(x.map(y => y.n)) >= MIN_N;
    if (big(now) && big(was)) { KEYS.forEach(k => { out.was[k] = share(was, k); }); out.move = holm(ASK.map(k => ({ k, a: out.at[k], b: out.was[k], p: differs(now, was, k) }))).filter(x => x.ok && Math.abs(x.a - x.b) >= .05).sort(first); }
    const M = D.filter(x => x.mood >= 1).map(x => x.mood).sort((a, b) => a - b); if (M.length >= 24) { const n0 = M.length, V = [...new Set(M)], lo = V.filter(v => M.filter(x => x <= v).length <= n0 * .4).pop() || V[0], hi = V.find(v => M.filter(x => x >= v).length <= n0 * .4) || V[V.length - 1];   // about the lowest and the highest third
      const L = D.filter(x => x.mood >= 1 && x.mood <= lo), H = D.filter(x => x.mood >= hi); if (lo < hi && big(L) && big(H)) out.mood = { lo, hi, nl: L.length, nh: H.length, list: holm(ASK.map(k => ({ k, a: share(L, k), b: share(H, k), p: differs(L, H, k, 11) }))).filter(x => x.ok && Math.abs(x.a - x.b) >= .05).sort(first).slice(0, 3) }; }
    const f = {}; now.forEach(x => Object.keys(x.f).forEach(w => { f[w] = (f[w] || 0) + x.f[w]; })); const L = Object.keys(f).sort((a, b) => f[b] - f[a] || (a < b ? -1 : 1)); out.feel = { n: L.length, top: L.slice(0, 3), total: sum(Object.values(f)), up: sum(L.filter(w => UP.has(w)).map(w => f[w])) }; return out;
  }

  /* ---------- a sentence worth a second look. It gets a question, never a name ---------- */
  const NICE = /\b(?:good|great|happy|love[ds]?|loving|enjoy\w*|beautiful|amazing|awesome|best|thank\w*|grateful|nice|fun|proud|glad|lovely|wonderful|peaceful|excited|perfect(?:ly)?|laugh\w*|funny|delicious|calm|better)\b/i;
  const WHO = "(?:they|he|she|everyone|everybody|people|nobody|no one|(?:my |the )?(?:boss|manager|team|friends?|family|m[ou]m|dad|parents|wife|husband|girlfriend|boyfriend|partner|teacher|colleagues?|sister|brother))";
  const LOOK = [
    ['self', /\bi(?:'m| am| was| feel| felt)(?: \w+){0,2} (?:stupid|useless|worthless|pathetic|an? (?:\w+ )?(?:failure|loser|burden|idiot|fraud|fool|disappointment)|a (?:bad|terrible|horrible|awful) \w+|so (?:lazy|dumb|weak|bad at)|lazy|dumb|not (?:good|smart|strong|clever) enough|never enough)\b|\bi(?:'m| am) (?:a|such a) mess\b|\bi (?:always |just )?(?:mess(?:ed)?|screw(?:ed)?) (?:everything|it all|things) up\b|\bi (?:always |just )?ruin(?:ed)? (?:everything|it all)\b|\bit(?:'s| is| was) all my fault\b/i],
    ['mind', new RegExp("\\b" + WHO + "(?: \\w+){0,2} (?:hates?|dislikes?|ignor(?:e|es|ed|ing)|judg(?:e|es|ed|ing)|laugh(?:s|ed|ing)? at|avoid(?:s|ed|ing)?|(?:is|are|was|were) (?:\\w+ )?(?:angry|mad|annoyed|disappointed|upset) (?:with|at|in)) me\\b|\\b" + WHO + "(?: \\w+){0,2} (?:thinks?|thought|believes?) (?:that )?(?:i(?:'m| am| was)|i can't|i don't|badly of me|less of me)\\b|\\b" + WHO + " (?:just |really )?(?:do(?:es)?n't|do(?:es)? not|didn't) (?:even |really )?(?:like|care about|respect|want|need|understand|listen to|believe) me\\b|\\bnobody (?:likes|cares|understands|wants|needs|listens|loves)\\b|\\bno one (?:likes|cares|understands|wants|needs|listens|loves)\\b", 'i')],
    ['ahead', /\b(?:i'll|i will|i'm going to|i'm gonna|it will|it'll|this will|this is going to|they will|they'll|things will|everything will|we'll|we will)(?: \w+){0,3} (?:fail|never|go wrong|be a disaster|ruin|lose|mess (?:it |this |everything )?up|be (?:awful|terrible|horrible|bad)|reject|fire me|regret|hate|get worse|fall apart|end up alone)\b|\b(?:it|this|things|nothing) (?:won't|will not|will never|is never going to|are never going to|will ever)(?: \w+){0,2} (?:work|change|get better|improve|be okay|be fine|end|happen)\b/i],
    ['regret', /\bi (?:should(?:n't)? have|should've|should not have|shouldn't have|could have|could've) (?!to\b)\w+/i],
    ['must', /\b(?:i|we) (?:must|have to|need to|should) (?:always |never )?(?:be (?:perfect|strong|better|the best|more|less|able|happy|good)|do everything|please everyone|not (?:fail|cry|complain|rest|be))\b|\bi(?:'m| am) not allowed to\b/i],
    ['cant', /\bi (?:just |really |simply )?(?:can't|cannot|can not)(?: even| ever| seem to)? (?:do (?:this|it|anything|that)|handle|cope|manage|keep up|focus|concentrate|finish|get anything|stop|change|take it|take this)\b|\bi(?:'m| am) not able to (?:do|handle|focus|finish|manage|sleep)\b/i],
    ['all', /\bi (?:just )?never (?:finish|get|manage|have (?:any )?(?:time|energy)|do anything|keep|learn|succeed|stick|win|follow)\b|\bnobody (?:helps|asked|asks|came|called|calls|sees)\b|\bno one (?:helps|asked|asks|came|called|calls|sees)\b|\bnothing (?:works|worked|ever|helps|goes|changes|matters|i do)\b|\beverything (?:(?:is|was|feels|goes|went|keeps) )?(?:\w+ )?(?:wrong|bad|falling apart|too much|against me|a mess|hopeless|pointless)\b|\bi(?:'m| am)? always (?:late|tired|the one|mess|fail|forget|end up|alone|behind|lose|the problem|disappoint|say the wrong)\b|\b(?:every time|always)(?: \w+){0,5} (?:wrong|badly|fail|fails|failed|alone|my fault|ruined|nothing)\b/i]
  ];
  /* Somebody being hurt, a death, an illness: no question belongs there ("what else could be behind it?" would be cruel) */
  const HURT = /\b(?:abus\w*|rap(?:e|ed|ist|ing)|molest\w*|assault\w*|violen\w*|threat\w*|stalk\w*|beat(?:s|en|ing)? (?:me|us|him|her|up)|(?:hit|hits|hitting|slap\w*|punch\w*|kick\w*|chok\w*|hurt|hurts|forced|forces|touched) (?:me|us|him|her)\b|slit\w*|wrists?|overdos\w*|afraid of (?:him|her)|scared of (?:him|her)|di(?:e|ed|es|ing)|dead|death|funeral|passed away|killed|murder\w*|cancer|miscarriage|divorce\w*)\b/i;
  const second = s => { const t = String(s || '').replace(/’/g, "'"); if (HURT.test(t) || /\bi(?:'m| am| was) not (?:an? |so |that )?(?!good|smart|strong|clever|allowed|able)/i.test(t) || words(t).length < 3 || words(t).length > 45 || /\?\s*$/.test(t)) return ''; const h = LOOK.find(x => x[1].test(t)); return !h || (NICE.test(t.replace(/\bnot? (?:very |so |that )?(?:good|great|happy|better|nice|fun)\b|good enough|better at/gi, '')) && !['mind', 'self', 'must'].includes(h[0])) ? '' : h[0]; };

  /* ---------- the twenty questions: Mini-IPIP (Donnellan and others 2006), public domain, ipip.ori.org ---------- */
  const BIG = [
    ['E', 1, 'Am the life of the party.'], ['A', 1, 'Sympathize with others’ feelings.'], ['C', 1, 'Get chores done right away.'], ['N', 1, 'Have frequent mood swings.'], ['I', 1, 'Have a vivid imagination.'],
    ['E', -1, 'Don’t talk a lot.'], ['A', -1, 'Am not interested in other people’s problems.'], ['C', -1, 'Often forget to put things back in their proper place.'], ['N', -1, 'Am relaxed most of the time.'], ['I', -1, 'Am not interested in abstract ideas.'],
    ['E', 1, 'Talk to a lot of different people at parties.'], ['A', 1, 'Feel others’ emotions.'], ['C', 1, 'Like order.'], ['N', 1, 'Get upset easily.'], ['I', -1, 'Have difficulty understanding abstract ideas.'],
    ['E', -1, 'Keep in the background.'], ['A', -1, 'Am not really interested in others.'], ['C', -1, 'Make a mess of things.'], ['N', -1, 'Seldom feel blue.'], ['I', -1, 'Do not have a good imagination.']];
  function big(a) { if (!Array.isArray(a) || a.length !== 20 || !a.every(x => x >= 1 && x <= 5)) return null; const o = { E: 0, A: 0, C: 0, N: 0, I: 0 }; BIG.forEach(([k, d], i) => { o[k] += (d > 0 ? a[i] : 6 - a[i]) / 4; }); return o; }

  root.Mirror = { words, sentences, english, fillers, measure, talk, spot, mark, day, think, second, HURT, big, BIG, UP, DOWN, median, differs, holm, STEP };
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
