/* Your week, told: the facts of a week, the guard that reads what the small writer wrote, and plain sentences for when there is no writer.
   A fact is { k: kind, a: [words that say which way], s: { slot: text } }. The writer sees kinds, words and slot NAMES, never a value:
   it writes "{mood}" and the app puts 7.2 there. So it cannot get a number, a name or a day wrong. Pure: no page, no storage. */
(function (root) {
  'use strict';
  const S3 = ['little', 'clear', 'big'];
  /* kind: a = lists of words, one from each · s = slots · say = what it means (for whoever writes) · ex = an example value of each slot */
  const KIND = {
    days: { a: [['all', 'most', 'some', 'few']], s: ['days'], say: a => `The diary was opened on {days} (${{ all: 'every single day', most: 'most days', some: 'about half the week', few: 'only a few days, which is perfectly fine' }[a[0]]}).`, ex: { days: '6 days' } },
    mood: { a: [['up', 'down', 'same'], S3], s: ['mood', 'mood_was'], say: a => a[0] === 'same' ? 'The mood of the week held level: {mood}, and {mood_was} is the usual (scale 1 to 10).' : `The mood of the week went ${a[0]} ${size(a[1])}: from {mood_was} to {mood} (scale 1 to 10).`, ex: { mood: '7.2', mood_was: '6.4' } },
    shape: { a: [['rise', 'fall', 'dip', 'peak', 'steady', 'jumpy']], s: [], say: a => `Within the week, the mood ${{ rise: 'climbed from start to end', fall: 'started high and sank towards the end', dip: 'sank in the middle and came back', peak: 'was highest in the middle of the week', steady: 'was very steady, day after day', jumpy: 'jumped up and down from day to day' }[a[0]]}.` , ex: {} },
    energy: { a: [['up', 'down'], S3], s: ['energy', 'energy_was'], say: a => `Energy went ${a[0]} ${size(a[1])}: from {energy_was} to {energy} (scale 1 to 10).`, ex: { energy: '6.1', energy_was: '5.2' } },
    best: { a: [], s: ['best_day'], say: () => 'The best day by mood was {best_day}.', ex: { best_day: 'Thursday' } },
    bestwith: { a: [], s: ['best_day', 'best_thing'], say: () => 'The best day by mood was {best_day}. {best_thing} was part of that day (it may be a habit, a person, a place or a hashtag; do not guess which).', ex: { best_day: 'Thursday', best_thing: 'Gym' } },
    low: { a: [], s: ['low_day'], say: () => 'The hardest day was {low_day}. Be kind about it, never dramatic, no advice.', ex: { low_day: 'Tuesday' } },
    sleep: { a: [['up', 'down', 'same'], S3], s: ['sleep', 'sleep_gap'], say: a => a[0] === 'same' ? 'Sleep held level: {sleep} a night.' : `Nights were ${a[0] === 'up' ? 'longer' : 'shorter'} ${size(a[1])}: {sleep} a night, {sleep_gap} ${a[0] === 'up' ? 'more' : 'less'} than before.`, ex: { sleep: '7h 10m', sleep_gap: '35 minutes' }, same: ['sleep'] },
    short: { a: [], s: ['short_nights'], say: () => '{short_nights} were very short nights.', ex: { short_nights: '3 nights' } },
    screen: { a: [['up', 'down'], S3], s: ['screen', 'screen_gap'], say: a => `Phone screen time went ${a[0]} ${size(a[1])}: {screen} a day, {screen_gap} ${a[0] === 'up' ? 'more' : 'less'} a day than before.`, ex: { screen: '4h 20m', screen_gap: '50 minutes' } },
    app: { a: [['top', 'up', 'down']], s: ['app', 'app_time'], say: a => a[0] === 'top' ? 'The most used app was {app}, {app_time} in the week.' : `Time in the app {app} went ${a[0]} a lot: {app_time} in the week.`, ex: { app: 'YouTube', app_time: '6h 12m' } },
    steps: { a: [['up', 'down'], S3], s: ['steps', 'steps_gap'], say: a => `Walking went ${a[0]} ${size(a[1])}: {steps} a day, {steps_gap} ${a[0] === 'up' ? 'more' : 'fewer'} a day than before.`, ex: { steps: '8,400 steps', steps_gap: '1,900 steps' } },
    habit: { a: [['kept', 'up', 'down']], s: ['habit', 'habit_days'], say: a => ({ kept: 'The habit "{habit}" was kept on {habit_days}, the most kept habit of the week.', up: 'The habit "{habit}" happened on {habit_days}, more than before.', down: 'The habit "{habit}" happened on {habit_days}, less than before. No blame.' })[a[0]], ex: { habit: 'Morning walk', habit_days: '5 days' } },
    back: { a: [], s: ['back', 'back_gap'], say: () => 'The habit "{back}" came back for the first time in {back_gap}.', ex: { back: 'Guitar', back_gap: '3 weeks' } },
    run: { a: [['now', 'record']], s: ['run_habit', 'run'], say: a => `The habit "{run_habit}" is on a run of {run} in a row${a[0] === 'record' ? ', the longest ever' : ''}.`, ex: { run_habit: 'Reading', run: '12 days' } },
    focus: { a: [['up', 'down'], S3], s: ['focus', 'focus_gap'], say: a => `Deep work (focused work) went ${a[0]} ${size(a[1])}: {focus} in the week, {focus_gap} ${a[0] === 'up' ? 'more' : 'less'} than before.`, ex: { focus: '9h 30m', focus_gap: '2h 15m' } },
    tasks: { a: [['up', 'down', 'same']], s: ['tasks'], say: a => `{tasks} got ticked off${a[0] === 'same' ? '' : a[0] === 'up' ? ', more than before' : ', fewer than before'}.`, ex: { tasks: '14 tasks' } },
    gym: { a: [], s: ['gym'], say: () => '{gym} of exercise happened.', ex: { gym: '3 sessions' } },
    trip: { a: [], s: ['trip'], say: () => '{trip} travelled on foot or by bike.', ex: { trip: '12.4 km' } },
    money: { a: [['up', 'down'], S3], s: ['money', 'money_gap'], say: a => `Spending went ${a[0]} ${size(a[1])}: {money} in the week, {money_gap} ${a[0] === 'up' ? 'more' : 'less'} than before.`, ex: { money: '₹4,200', money_gap: '18%' } },
    person: { a: [], s: ['person', 'person_days'], say: () => 'The person {person} was in the diary on {person_days}. (Do not guess who {person} is or their gender.)', ex: { person: 'Priya', person_days: '3 days' } },
    place: { a: [], s: ['place'], say: () => 'They were at the place {place}.', ex: { place: 'Marina Beach' } },
    topic: { a: [], s: ['topic', 'topic_days'], say: () => 'They wrote about {topic} on {topic_days}.', ex: { topic: 'work', topic_days: '4 days' } },
    words: { a: [['up', 'down', 'same']], s: ['words'], say: a => `They wrote {words} in the journal${a[0] === 'same' ? '' : a[0] === 'up' ? ', more than before' : ', fewer than before'}.`, ex: { words: '1,240 words' } },
    quote: { a: [], s: ['quote_day', 'quote'], say: () => 'On {quote_day} they wrote this line in their diary: {quote} (you do not know what it says; quote marks are already in the slot).', ex: { quote_day: 'Sunday', quote: '“Lunch with Amma, she laughed so much”' } },
    mark: { a: [], s: ['mark'], say: () => 'A small milestone this week: {mark}.', ex: { mark: 'your 100th day in Daylog' } },
    pattern: { a: [['held', 'broke']], s: ['pattern', 'pattern_times'], say: a => `A pattern Daylog found earlier in this person's own data is: "{pattern}". This week it ${a[0] === 'held' ? 'held true, {pattern_times}' : 'did not hold: it came true {pattern_times} (the slot says "only 1 of 4 times" or "not once in 3 times")'}.`, ex: { pattern: 'you sleep longer after a long walk', pattern_times: '3 of 4 times' } },
    first: { a: [], s: ['first'], say: () => 'Something that had not happened for a long time or ever: {first}.', ex: { first: 'your first trip since October' } },
  };
  function size(w) { return { little: 'a little', clear: 'clearly', big: 'a lot' }[w]; }
  const VOICES = { friend: 'A warm, calm friend', nature: 'A nature film', sport: 'A match commentator', poem: 'A small poem' };
  const slotsOf = f => (f.a[0] === 'same' && KIND[f.k].same) || KIND[f.k].s;
  /* what the writer reads: one line a fact */
  const line = f => [f.k].concat(f.a, slotsOf(f).map(s => '{' + s + '}')).join(' ');
  const input = (facts, voice) => voice + '\n' + facts.map(line).join('\n') + '\n>';
  const allSlots = () => { const o = {}; Object.values(KIND).forEach(k => k.s.forEach(s => { o[s] = 1; })); return Object.keys(o); };

  /* ---------- the guard: does the text say only what the facts say? ---------- */
  const w = s => new RegExp('\\b(?:' + s + ')\\b', 'i');
  const UP = w('up|rose|rise[sn]?|rising|climb(?:ed|s|ing)?|higher|more|longer|lift(?:ed|s)?|grew|grown|increas\\w+|gain(?:ed|s)?|brighter|better|extra|jump(?:ed|s)?|soar(?:ed|s|ing)?|improv\\w+|additional|surg\\w+|boost\\w*|further|stretch\\w*|above|added|adding|over the'), DOWN = w('down|fell|fall(?:s|en|ing)?|drop(?:s|ped|ping)?|lower|less|fewer|short(?:er|ened)?|s[lu]id(?:e|es|ing)?|slipp?\\w*|dipp?\\w*|sank|sink\\w*|shrank|decreas\\w+|declin\\w+|reduc\\w+|eas(?:ed|es)|lighter|quieter|below|trimm\\w+|behind|softer|dimm\\w+|under|cut|loss|lost|missing|smaller|slimmer|leaner');
  const NUMS = w('two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|dozen|twice|double[ds]?|triple[ds]?|half|hundred|thousand|percent|second|third|fourth|fifth'), DAYN = w('mon|tues|wednes|thurs|fri|satur|sun)day(?:s)?|(?:january|february|april|june|july|august|september|october|november|december');
  const CAUSE = w('because|caus(?:e|ed|es|ing)|due to|thanks to|led to|leads to|made (?:you|your|it)|result(?:ed|s|ing)? in|so that|which is why|that\'s why|helped (?:you|your)|therefore|owing to|as a result|fuel(?:led|ed|s)|driven by|credit goes');
  const NAG = w('should|must|need to|have to|try to|try|make sure|remember to|don\'t forget|consider|next week|aim|goal|unfortunately|sadly|fail(?:ed|ure|s)?|lazy|bad|worse|worst|terrible|disappoint\\w*|shame|guilt\\w*|poor(?:ly)?|unhealthy|depress\\w*|anxi\\w*|therap\\w*|doctor|diagnos\\w*|addict\\w*|wast\\w+|neglect\\w*|lack\\w*|struggl\\w+|suffer\\w*|surviv\\w*|dead|death|die[ds]?|kill\\w*|predator\\w*|prey');
  const SELF = w('i|i\'m|i\'ve|my|me|we|our|us|let\'s|diary app|data|slot|placeholder|dataset|algorithm|ai|statistics|percentage');
  /* words that claim something a fact must back: [words, kinds that allow them] */
  const CLAIM = [
    [w('sle(?:ep|eps|pt|eping)|night(?:s|ly)?|rest(?:ed|ful|ing)?|bed(?:time)?|slumber\\w*|pillow|dream\\w*|nap(?:s|ped)?|awake|midnight'), ['sleep', 'short'], 'poem nature'], [w('phone|screen(?:s|time)?|scroll\\w*|device'), ['screen', 'app']], [w('app(?:s)?'), ['app', 'screen']],
    [w('walk(?:s|ed|ing)?|step(?:s|ped|ping)?|feet|strid\\w+|stroll\\w*|foot(?:steps|work)?|legs'), ['steps', 'trip'], 'step into'], [w('spending|money|wallet|purse|coins?|budget|cash|purchas\\w*|bought|buy(?:ing)?'), ['money']],
    [w('task(?:s)?|to-do(?:s)?|list(?:s)?|errand\\w*|chore\\w*'), ['tasks']], [w('gym|exercis\\w+|workout(?:s)?|training|muscle\\w*|sweat\\w*|weights'), ['gym']], [w('travel\\w*|trip(?:s)?|ride(?:s)?|ran|running|cycling|cycled|road(?:s)?|journey\\w*|kilomet\\w+|distance|trail\\w*'), ['trip', 'first']],
    [w('energy|energetic|tired\\w*|fatigue\\w*|vitality'), ['energy']], [w('focus\\w*|deep work|concentrat\\w+|work(?:ed|ing)?'), ['focus', 'topic', 'habit']], [w('mood\\w*|spirit(?:s)?|happ(?:y|ier|iness|iest)|joy\\w*|smil\\w+|laugh\\w*'), ['mood', 'shape', 'best', 'bestwith', 'low']],
    [w('habit(?:s)?|routine\\w*|ritual\\w*'), ['habit', 'back', 'run', 'pattern']], [w('friend(?:s)?|famil(?:y|ies)|mother|father|partner|wife|husband|child\\w*|colleague\\w*|he|she|him|her|his|hers|boyfriend|girlfriend'), ['-']], [w('word(?:s)?|wrote|writ(?:e|es|ing|ten)|page(?:s)?|line(?:s)?|ink|pen|journal\\w*|diary|note[ds]?'), ['days', 'words', 'quote', 'topic', 'person', 'mark'], ''],
    [w('milestone\\w*|landmark\\w*'), ['mark', 'run', 'first']], [w('record|longest|best ever|personal best'), ['run', 'first', 'mark', 'trip']], [w('pattern\\w*'), ['pattern', 'habit', 'shape']],
    [w('rain\\w*|sun(?:ny|shine|light|rise|set|lit)?|storm\\w*|weather|winter|summer|spring|autumn|snow\\w*|coffee|tea|music|book(?:s)?|food|meal\\w*|dinner|lunch|breakfast|kitchen|office|school|home|city|sea|beach'), ['-'], 'poem nature sport'],
  ];
  const WAYS = { mood: ['mood'], energy: ['energy'], sleep: ['sleep', 'sleep_gap'], screen: ['screen', 'screen_gap'], steps: ['steps', 'steps_gap'], focus: ['focus', 'focus_gap'], money: ['money', 'money_gap'], tasks: ['tasks'], words: ['words'], app: ['app', 'app_time'], habit: ['habit', 'habit_days'] };
  /* → [] when the text is fine, else what is wrong with it. loose: a single sentence, or sentences put together from the bank (length and number of facts are not looked at) */
  function check(text, facts, voice, loose) {
    const bad = [], t = String(text || '').trim(), used = (t.match(/\{[^}]*\}/g) || []).map(x => x.slice(1, -1)), own = {}, kinds = new Set(facts.map(f => f.k)); facts.forEach(f => slotsOf(f).forEach(s => { own[s] = f; }));
    const bare = t.replace(/\{[^}]*\}/g, ' _ '), words = bare.split(/\s+/).filter(x => /[a-z]/i.test(x)).length, lines = t.split('\n').filter(x => x.trim());
    used.forEach(s => { if (!own[s]) bad.push('slot ' + s); }); if (new Set(used).size < used.length) bad.push('slot twice'); if (!loose && new Set(used.map(s => own[s] && own[s].k)).size < Math.min(3, facts.filter(f => slotsOf(f).length).length)) bad.push('too few facts');
    if (/\{(?:days|run|habit_days|person_days|topic_days)\}\s+(?:\w+\s+)?days?\b|\{steps(?:_gap)?\}\s+(?:\w+\s+)?steps\b|\{short_nights\}\s+(?:\w+\s+)?nights\b|\{gym\}\s+sessions?\b|\{tasks\}\s+tasks\b|\{words\}\s+words\b|\{(?:sleep|screen|focus|app_time)\}\s+(?:hours?|minutes)\b|\{sleep_gap\}\s+minutes\b|\{(?:first|mark)\}\s+(?:days?)\b/i.test(t)) bad.push('unit twice'); if (/[{}]/.test(t.replace(/\{[a-z_0-9]+\}/g, ''))) bad.push('braces'); if (/\d|%/.test(bare)) bad.push('digit'); if (NUMS.test(bare.replace(/\bsecond (?:half|wind)\b/gi, ''))) bad.push('number word ' + bare.match(NUMS)[0]); if (DAYN.test(bare)) bad.push('day name');
    if (CAUSE.test(bare)) bad.push('cause: ' + bare.match(CAUSE)[0]); if (NAG.test(bare)) bad.push('tone: ' + bare.match(NAG)[0]); if (SELF.test(bare)) bad.push('self: ' + bare.match(SELF)[0]);
    if (/["*#_`<>[\]|]/.test(t.replace(/\{[^}]*\}/g, ''))) bad.push('marks'); if (/[^\x20-\x7e\n’‘“”–—…é]/.test(t.replace(/\{[^}]*\}/g, ''))) bad.push('odd letters');
    if (!loose && (voice === 'poem' ? words < 16 || words > 75 || lines.length < 4 || lines.length > 10 : words < 22 || words > 105 || lines.length > 3)) bad.push('length ' + words + '/' + lines.length);
    CLAIM.forEach(([re, ok, free]) => { if (ok.some(k => kinds.has(k)) || (free && free.includes(voice))) return; const m = bare.match(re); if (m) bad.push('claims ' + m[0]); });
    /* the way it went: the part of the sentence around a slot must not say the opposite */
    const parts = t.replace(/([.!?;])\s+/g, '$1\n').split(/\n+|,\s+(?=(?:and|but|while|as|with|though|yet)\b)|\s+(?=(?:while|but|though|whereas|yet)\b)/);
    facts.forEach(f => { const s = WAYS[f.k], way = f.a[0]; if (!s || (way !== 'up' && way !== 'down')) return;
      parts.forEach(p => { if (!s.some(x => p.includes('{' + x + '}'))) return; const others = facts.filter(g => g !== f && WAYS[g.k] && WAYS[g.k].some(x => p.includes('{' + x + '}')) && g.a[0] !== way); if (others.length) return; const q = p.replace(/\{[^}]*\}/g, ' '), u = UP.test(q), d = DOWN.test(q); if (way === 'up' ? d && !u : u && !d) bad.push('wrong way: ' + f.k); }); });
    facts.forEach(f => { if (f.a[0] !== 'same' || !WAYS[f.k]) return; parts.forEach(p => { if (WAYS[f.k].some(x => p.includes('{' + x + '}')) && !facts.some(g => g !== f && WAYS[g.k] && WAYS[g.k].some(x => p.includes('{' + x + '}')))) { const q = p.replace(/\{[^}]*\}/g, ' '); if (UP.test(q) !== DOWN.test(q) && !/\b(?:no|not|neither|nor|than)\b/i.test(q)) bad.push('not the same: ' + f.k); } }); });
    return bad;
  }
  /* a value that is half a sentence gets a capital letter where a sentence begins */
  const val = (text, at, slot, v) => /^(?:pattern|pattern_times|first|mark)$/.test(slot) && /(?:^|[.!?…]["”’]?\s+|\n)$/.test(text.slice(0, at)) ? v.charAt(0).toUpperCase() + v.slice(1) : v;
  const fill = (text, facts) => { const v = {}; facts.forEach(f => Object.assign(v, f.s)); text = String(text); return text.replace(/\{([a-z_0-9]+)\}/g, (m, s, at) => v[s] != null ? val(text, at, s, v[s]) : m); };

  root.Tell = { KIND, VOICES, line, input, slotsOf, allSlots, check, fill, val, size };
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
