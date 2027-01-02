// Saved in English without a browser: spoken.js (talk into written form) and english.js's files and list.   node tests/english-test.mjs
import vm from 'node:vm'; import { readFileSync } from 'node:fs'; import { createHash, webcrypto } from 'node:crypto';
const R = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), bad = []; let n = 0;
const ok = (what, v, x) => { n++; if (!v) bad.push(what + (x === undefined ? '' : ': ' + JSON.stringify(x))); };

/* ---------- spoken.js ---------- */
const sp = {}; vm.createContext(sp); sp.globalThis = sp; vm.runInContext(R('spoken.js'), sp); const T = (s, l) => sp.DaylogSpoken.text(s, l);
for (const [said, written] of [
  ['இன்னைக்கு', 'இன்று'], ['ரொம்ப வேலை', 'மிகவும் வேலை'], ['வரல', 'வரவில்லை'], ['போகல', 'போகவில்லை'], ['முடியல', 'முடியவில்லை'],
  ['இருந்துச்சு', 'இருந்தது'], ['வந்துச்சு', 'வந்தது'], ['ஆபீஸ்ல', 'ஆபீஸில்'], ['வீட்ல', 'வீட்டில்'], ['காலைல', 'காலையில்'], ['தோட்டத்துல', 'தோட்டத்தில்'],
  ['போகணும்', 'போக வேண்டும்'], ['கட்டணும்', 'கட்ட வேண்டும்'], ['சொன்னாங்க', 'சொன்னார்கள்'], ['சொன்னாரு', 'சொன்னார்'], ['படிச்சேன்', 'படித்தேன்'],
  ['உடைஞ்சுடுச்சு', 'உடைந்துவிட்டது'], ['மறந்துட்டேன்', 'மறந்துவிட்டேன்'], ['தூங்கிட்டேன்', 'தூங்கிவிட்டேன்'], ['ஆயிடுச்சு', 'ஆகிவிட்டது'],
  ['பயமா', 'பயமாக'], ['பரவாயில்ல', 'பரவாயில்லை'], ['அம்மா கிட்ட', 'அம்மாவிடம்'], ['என் கிட்ட', 'என்னிடம்'], ['ரொம்ப நாள்', 'நீண்ட நாள்'],
  ['காய்ச்சல்னு', 'காய்ச்சல் என்று'], ['பண்ணேன்னு', 'செய்தேன் என்று'], ['பிரியாணி', 'biryani'], ['பீச்ல', 'beach இல்'], ['office ல', 'office இல்'], ['tired ஆ', 'tired ஆக'],
  ['பாத்துட்டு இருந்தேன்', 'பாத்துக்கொண்டு இருந்தேன்'],
  // written forms and words that look like spoken ones stay as they are
  ['சாப்பிட்டேன்', 'சாப்பிட்டேன்'], ['அம்மா', 'அம்மா'], ['நல்ல', 'நல்ல'], ['இன்னும்', 'இன்னும்'], ['சொல்ல', 'சொல்ல'], ['இந்தியா', 'இந்தியா'],
  ['கரண்ட் போயிடுச்சு', 'power போய்விட்டது'], ['Went for a walk, it was nice.', 'Went for a walk, it was nice.']]) ok('ta ' + said, T(said, 'ta') === written, T(said, 'ta'));
for (const [said, written] of [['सुबह ऑफिस गया, थक गया।', 'सुबह ऑफिस गया। थक गया।'], ['छत पे बैठा', 'छत पर बैठा'], ['आज जिम नहीं गया', 'आज gym नहीं गया'], ['बस मैं जाग रहा हूँ', 'बस मैं जाग रहा हूँ']])
  ok('hi ' + said, T(said, 'hi') === written, T(said, 'hi'));
const A = (en, s) => sp.DaylogSpoken.after(en, s, 'hi');
ok('hi: nobody named, so "He" is me', A('He went to the temple. There was a crowd.', 'मंदिर गया, भीड़ थी') === 'I went to the temple. There was a crowd.', A('He went to the temple. There was a crowd.', 'मंदिर गया, भीड़ थी'));
ok('hi: वो names him', A('He cried.', 'वो रो पड़ा') === 'He cried.');
ok('hi: उसने names him', A('He said sorry to me.', 'उसने मुझसे sorry बोला') === 'He said sorry to me.');
ok('hi: somebody else is in hospital (हैं)', A('She is in the hospital.', 'नानी अस्पताल में हैं') === 'She is in the hospital.');
ok('hi: a feeling of mine (लग रहा है)', A('He is scared.', 'डर लग रहा है') === 'I am scared.', A('He is scared.', 'डर लग रहा है'));
ok('hi: his after the same I', A('He went to his brother\'s house.', 'भैया के घर गया') === 'I went to my brother\'s house.');
ok('hi: "her" of somebody named stays', A('Didi went to buy a saree for her engagement.', 'दीदी की सगाई के लिए साड़ी लेने गए') === 'Didi went to buy a saree for her engagement.');
ok('other languages pass through', sp.DaylogSpoken.text('ఈరోజు', 'te') === 'ఈరోజు' && sp.DaylogSpoken.after('He went.', 'x', 'ta') === 'He went.');

/* ---------- english.js, with a pretend models page and Cache API ---------- */
const sha = b => createHash('sha256').update(b).digest('hex'), BASE = 'https://x.test/daylog-models/';
const part = s => { const b = Buffer.from(s); return [b, [b.length, sha(b)]]; }, files = {}, fetched = [], toasts = [];
const listOf = (over = {}) => { const e = part('engine'), L = {}; files['english/engine.0'] = e[0];
  for (const l of ['ta', 'hi']) { L[l] = { v: '3.0' }; for (const k of ['model', 'lex', 'vocab']) { const a = part(l + k + 'a'), b = part(l + k + 'b'); files[`english/${l}-${k}.0`] = a[0]; files[`english/${l}-${k}.1`] = b[0]; L[l][k] = { f: `english/${l}-${k}`, parts: [a[1], b[1]] }; } }
  return Object.assign({ api: 1, off: false, engine: { f: 'english/engine', parts: [e[1]] }, langs: L }, over); };
let list = listOf(), damage = 0, broken = '';
const fetch = async (u) => { fetched.push(u); const p = u.replace(BASE, '').split('?')[0];
  if (p === 'english.json') return { ok: true, status: 200, json: async () => list };
  if (p === broken || !files[p]) return { ok: false, status: 404 };
  let b = files[p]; if (damage > 0) { damage--; b = Buffer.from('xx' + b); }
  return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
const store = new Map(), cache = { match: async k => store.get(k), put: async (k, r) => { store.set(k, r); }, keys: async () => [...store.keys()].map(url => ({ url })), delete: async q => store.delete(q.url || q) };
const mem = {}, box = { window: { DAYLOG_EDITION: 'web' }, document: { baseURI: 'https://x.test/daily-pulse/' }, location: { hostname: 'x.test' }, navigator: { onLine: true },
  localStorage: { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } },
  caches: { open: async () => cache, delete: async () => { store.clear(); return true; } }, crypto: webcrypto, fetch, Response: class { constructor(b) { this.b = b; } },
  Worker: function () {}, DecompressionStream: function () {}, WebAssembly, URL, setTimeout: (f) => setTimeout(f, 0), clearTimeout, toast: t => toasts.push(t), console };
box.self = box; box.window.Speech = { _: { redraw: () => { box.redraws = (box.redraws || 0) + 1; } } };
vm.createContext(box); vm.runInContext(R('english.js'), box); const E = box.window.DaylogEnglish;
const sleep = () => new Promise(r => setTimeout(r, 5));

ok('only Tamil is offered, and not before its file is published', Object.keys(E._.LANGS).join() === 'ta' && !E.can('ta') && !E.can('hi') && E.hint(['hi']) === '');
E._.LANGS.hi = 'Hindi';   // as if it had reached the goal
ok('not before the list was seen', !E.can('ta')); await sleep(); await sleep();
ok('the list was asked for once', fetched.filter(u => u.endsWith('english.json')).length === 1, fetched);
ok('can after the list was seen', E.can('ta') && JSON.parse(mem['dp.english']).open === 1);
ok('the switch is drawn again when the answer changes', box.redraws >= 1);
E.can('ta'); await sleep(); ok('asked at most every three hours', fetched.filter(u => u.endsWith('english.json')).length === 1);
ok('not in a language that is not in the list', !E.can('te'));
box.window.DAYLOG_EDITION = 'foss'; ok('not in the F-Droid edition', !E.can('ta')); box.window.DAYLOG_EDITION = 'web';
ok('size before the download, from the list', /one more download of about 1 MB\. About one sentence in four comes out wrong, so what you said is kept under the recording/.test(E.hint(['ta'])), E.hint(['ta']));

fetched.length = 0; damage = 1; await E.get(['ta']);
const parts = fetched.filter(u => !u.endsWith('english.json'));
ok('all parts of the engine and Tamil fetched', parts.length === 8, parts);   // engine 1, model/lex/vocab 2 each, one damaged part again
ok('a damaged part is fetched again', new Set(parts).size === 7);
ok('ready', E.ready('ta') && !E.ready('hi'));
ok('hint when ready', E.hint(['ta']) === 'Translated on this device. About one sentence in four comes out wrong, so what you said is kept under the recording: one tap brings it back.', E.hint(['ta']));
ok('keys point at the models page, with the start of the sha', JSON.parse(mem['dp.english']).files.ta.model[0].startsWith(BASE + 'english/ta-model.0?'));

const one = JSON.parse(mem['dp.english']).files.ta.lex[1]; store.delete(one); fetched.length = 0; await E.get(['ta']);
ok('goes on where it stopped: only the missing part', fetched.filter(u => !u.endsWith('english.json')).length === 1 && fetched.includes(one), fetched);

fetched.length = 0; await E.get(['hi']);
ok('another language: the engine is not fetched again', !fetched.some(u => u.includes('english/engine')), fetched);
ok('the files of the language no longer chosen are gone', ![...store.keys()].some(k => k.includes('/ta-')) && E.ready('hi') && !E.ready('ta'));

broken = 'english/ta-model.1'; let threw = false; try { await E.get(['ta']); } catch (e) { threw = true; }
ok('a part that never comes: rejects, with a toast in plain words', threw && /Could not fetch the English files/.test(toasts.at(-1)), toasts);
ok('tried four times', fetched.filter(u => u.includes('english/ta-model.1')).length === 4); broken = '';
list = listOf({ off: true }); threw = false; try { await E.get(['ta']); } catch (e) { threw = true; }
ok('paused on the models page', threw && /paused/.test(toasts.at(-1))); list = listOf();
list = listOf({ api: 2 }); threw = false; try { await E.get(['ta']); } catch (e) { threw = true; }
ok('files for a newer app', threw && /newer Daylog/.test(toasts.at(-1))); list = listOf();
threw = false; try { await E.turn('இன்னைக்கு', 'te'); } catch (e) { threw = /not offered/.test(e.message); } ok('turn: not in a language that is not offered', threw);
threw = false; try { await E.turn('இன்னைக்கு', 'ta'); } catch (e) { threw = /not ready/.test(e.message); } ok('turn: not before the files are here', threw);

await E.forget(); ok('forget: cache and dp.english gone', store.size === 0 && mem['dp.english'] === undefined);
ok('the worker reads the same cache name', R('english-worker.js').includes('caches.open(cache)') && R('english.js').includes("'daylog-english-1'"));
ok('english-engine.js is the file of Mozilla, unchanged', sha(readFileSync(new URL('../english-engine.js', import.meta.url))) === 'faff1ef6285b0d26f01787776fd49299dfb756ecb9688aa990c250e66797b47d');
ok('the licence is listed', R('licences.html').includes('licences/mpl-2.0.txt') && R('licences/mpl-2.0.txt').startsWith('Mozilla Public License Version 2.0'));

console.log(bad.length ? 'FAIL\n' + bad.slice(0, 30).join('\n') : `english: ${n} checks`); process.exit(bad.length ? 1 : 0);
