// Saved in English with the real files, in Chromium: english.js fetches them (as from the models page), the worker translates
// about 300 Tamil words; seconds, and the peak memory of the browser's processes. The same worker file also runs in node, and both
// must give the same text. By hand, not in CI (needs the files).
//   node tests/english-real.mjs <packs dir from tools/english-packs.mjs> [text file]     THROTTLE=4: a processor 4 times slower   PLAYWRIGHT=path
import http from 'node:http'; import path from 'node:path'; import vm from 'node:vm'; import { readFileSync } from 'node:fs'; import { readFile } from 'node:fs/promises'; import { fileURLToPath } from 'node:url'; import { execFileSync } from 'node:child_process';
const pw = await import(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), [PACKS, TEXT] = process.argv.slice(2), RATE = +process.env.THROTTLE || 1;
if (!PACKS) { console.error('node tests/english-real.mjs <packs dir> [text file]'); process.exit(2); }
/* about 300 words of made-up spoken Tamil diary (no real diary), a line each */
const text = TEXT ? readFileSync(TEXT, 'utf8').trim() : ['இன்னைக்கு ஆபீஸ்ல ரொம்ப வேலை, tired ஆ இருக்கு.', 'காலைல சீக்கிரம் எந்திரிச்சு walking போனேன், நல்லா இருந்துச்சு.',
  'அம்மா கிட்ட ஃபோன்ல பேசினேன், அவங்களுக்கு கொஞ்சம் காய்ச்சல்னு சொன்னாங்க.', 'மீட்டிங் ரெண்டு மணி நேரம் போச்சு, ஒண்ணுமே முடிவு பண்ணல.',
  'ராத்திரி சரியா தூக்கம் வரல, ரெண்டு மணி வரைக்கும் மொபைல் பாத்துட்டு இருந்தேன்.', 'லஞ்ச்க்கு பிரியாணி சாப்பிட்டேன், அப்புறம் ரொம்ப தூக்கமா இருந்துச்சு.',
  'இன்னைக்கு gym போகல, நாளைக்கு கண்டிப்பா போகணும்.', 'பஸ் லேட்டா வந்துச்சு, அதனால ஆபீஸ்க்கு அரை மணி நேரம் லேட்.', 'தம்பி exam ல நல்ல மார்க் வாங்கிருக்கான், ரொம்ப சந்தோஷம்.',
  'மழை பெஞ்சதால வீட்லயே இருந்துட்டேன், ஒரு படம் பாத்தேன்.', 'மேனேஜர் என் work ஐ appreciate பண்ணாரு, கொஞ்சம் confidence வந்துச்சு.',
  'தலைவலி ரொம்ப அதிகமா இருந்துச்சு, ஒரு டேப்லெட் போட்டுட்டு படுத்துட்டேன்.', 'நண்பனோட கல்யாணத்துக்கு மதுரை போறேன், ட்ரெயின் டிக்கெட் புக் பண்ணிட்டேன்.',
  'ஈவினிங் பீச்ல கொஞ்ச நேரம் உக்காந்திருந்தேன், மனசு லேசா இருந்துச்சு.', 'சம்பளம் இன்னும் வரல, rent கட்டணும், கொஞ்சம் டென்ஷனா இருக்கு.',
  'பாட்டி வீட்டுக்கு போயிருந்தோம், அவங்க செஞ்ச வடை சூப்பரா இருந்துச்சு.', 'கோட்ல ஒரு bug இருந்துச்சு, அத fix பண்ண முழு நாளும் ஆயிடுச்சு.',
  'இன்னைக்கு யார் கூடவும் பேசல, கொஞ்சம் lonely ஆ feel பண்ணேன்.', 'பொண்டாட்டி கூட சின்ன சண்டை, அப்புறம் சமாதானம் ஆயிட்டோம்.', 'வெயில் தாங்க முடியல, மூணு தடவ குளிச்சேன்.',
  'புது ஷூ வாங்கினேன், ஆனா கொஞ்சம் டைட்டா இருக்கு.', 'டாக்டர் சுகர் கம்மி பண்ண சொன்னாரு, இனிமே ஸ்வீட் சாப்பிட கூடாது.', 'பையனுக்கு school ல annual day, அவன் டான்ஸ் ஆடினான், செம cute.',
  'ட்ராஃபிக்ல ஒரு மணி நேரம் மாட்டிக்கிட்டேன், செம கடுப்பு.', 'இன்டர்வியூ நல்லா பண்ணேன்னு நினைக்கிறேன், result அடுத்த வாரம் சொல்லுவாங்க.', 'கோயிலுக்கு போயிட்டு வந்தேன், ரொம்ப கூட்டமா இருந்துச்சு.',
  'லேப்டாப் charge இல்லாம off ஆயிடுச்சு, save பண்ணாத work எல்லாம் போச்சு.', 'ரெண்டு நாளா கால் வலிக்குது, நாளைக்கு டாக்டர பாக்கணும்.',
  'காலைல டீ குடிச்சுட்டு பேப்பர் படிச்சேன். அப்புறம் கடைக்கு போய் காய்கறி வாங்கினேன்.', 'இன்னைக்கு நாள் பரவாயில்ல. நாளைக்கு presentation இருக்கு, கொஞ்சம் பயமா இருக்கு.',
  '', '🎙️ Evening walk', 'Went to the beach with friends.', 'ஈவினிங் பீச்ல கொஞ்ச நேரம் உக்காந்திருந்தேன், மனசு லேசா இருந்துச்சு.', 'அப்புறம் வீட்டுக்கு வந்து சாப்பிட்டேன்.',
  'நாளைக்கு சீக்கிரம் எந்திரிக்கணும்.', 'ரொம்ப நாள் கழிச்சு அப்பா கூட பேசினேன், சந்தோஷமா இருந்துச்சு.', 'இன்னைக்கு நல்ல நாள்.',
  'நேத்து அண்ணன் வீட்டுக்கு போனேன், அவங்க பையன் ரொம்ப வளந்துட்டான்.', 'இன்னைக்கு சமையல் நானே பண்ணேன், எல்லாருக்கும் பிடிச்சுது.', 'வேலை முடிய லேட் ஆயிடுச்சு, வீட்டுக்கு பத்து மணிக்கு தான் வந்தேன்.',
  'அவன் இன்னும் reply பண்ணல.', 'மழை வரும்னு நினைச்சேன், ஆனா வரல.', 'தோசை சாப்பிட்டுட்டு ஆபீஸ் கிளம்பினேன்.', 'அப்பா கூட ரொம்ப நாள் கழிச்சு பேசினேன்.',
  'பக்கத்து வீட்டுக்காரங்க புது கார் வாங்கிருக்காங்க.', 'ரொம்ப நாளா ஜிம் போகல, வெயிட் ஏறிடுச்சு.', 'தங்கச்சி கல்யாணத்துக்கு ஷாப்பிங் பண்ணோம்.', 'காலைல இருந்து தலை சுத்துது.',
  'பரீட்சைக்கு இன்னும் படிக்கவே இல்ல, டென்ஷனா இருக்கு.', 'குழந்தைங்க பார்க்ல விளையாடிட்டு இருந்தாங்க.', 'ரோட்ல ஒரு accident பாத்தேன், ரொம்ப பயமா இருந்துச்சு.'].join('\n');
const words = text.split(/\s+/).filter(w => /[஀-௿]/.test(w)).length;

/* the same worker file in node: its Cache API reads the packs dir */
const list = JSON.parse(readFileSync(path.join(PACKS, 'english.json'), 'utf8')), keys = x => x.parts.map((p, i) => `/m/${x.f}.${i}?${p[1].slice(0, 12)}`);
const files = { engine: keys(list.engine), model: keys(list.langs.ta.model), lex: keys(list.langs.ta.lex), vocab: keys(list.langs.ta.vocab) };
async function inNode() {
  const got = [], box = { console, WebAssembly, performance, TextDecoder, TextEncoder, Blob, Response, DecompressionStream, setTimeout, clearTimeout, location: { href: 'http://x/' },
    caches: { open: async () => ({ match: async k => new Response(readFileSync(path.join(PACKS, k.slice(3).split('?')[0]))) }) }, postMessage: d => got.push(d) };
  box.self = box; box.importScripts = (...f) => f.forEach(x => vm.runInContext(readFileSync(path.join(ROOT, x), 'utf8'), box, { filename: x })); vm.createContext(box);
  vm.runInContext(readFileSync(path.join(ROOT, 'english-worker.js'), 'utf8'), box);
  const ask = q => new Promise((ok, no) => { const n = got.length; box.onmessage({ data: q }); const t = setInterval(() => { if (got.length > n) { clearInterval(t); const d = got[n]; d.err ? no(new Error(d.err)) : ok(d); } }, 20); });
  await ask({ k: 1, load: Object.assign({ cache: 'x', from: 'ta' }, files) }); const t = performance.now(), out = (await ask({ k: 2, tr: text, from: 'ta' })).out; return { out, s: (performance.now() - t) / 1000 };
}
const node = await inNode();

const T = { html: 'text/html', js: 'text/javascript', wasm: 'application/wasm', json: 'application/json' };
const srv = http.createServer(async (q, r) => { const u = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (u === '/blank.html') { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end('<!doctype html><meta charset="utf-8"><script src="/spoken.js"></script><script src="/english.js"></script>'); return; }
  const f = u.startsWith('/m/') ? path.join(PACKS, u.slice(3)) : path.join(ROOT, u);
  try { const b = await readFile(f); r.writeHead(200, { 'Content-Type': T[f.split('.').pop()] || 'application/octet-stream' }); r.end(b); } catch (e) { r.writeHead(404); r.end(); } });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const O = `http://127.0.0.1:${srv.address().port}`;
const peak = () => { try { return Math.round(+execFileSync('powershell', ['-NoProfile', '-Command', "(Get-Process chrome,chrome-headless-shell,headless_shell -ErrorAction SilentlyContinue | Where-Object { $_.Path -like '*ms-playwright*' } | Measure-Object PeakWorkingSet64 -Maximum).Maximum"]).toString().trim() / 1048576); } catch (e) { return null; } };
const b = await (pw.chromium || pw.default.chromium).launch();
try {
  const c = await b.newContext({ serviceWorkers: 'block' }), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(O + '/blank.html'); await p.evaluate(m => localStorage.setItem('dp.speechBase', m), O + '/m/'); await p.reload();
  await p.evaluate(() => { DaylogEnglish._.LANGS.ta = 'Tamil'; });   // as if Tamil were offered
  const dl = await p.evaluate(async () => { const t = performance.now(); await DaylogEnglish.get(['ta']); return (performance.now() - t) / 1000; });
  /* MAIN=1: the same english-worker.js on the page's own thread. Chromium's "slower processor" (CDP) does not reach a dedicated
     worker, so the 4 times slower run is done this way; run it also without THROTTLE to compare like with like. */
  const main = !!process.env.MAIN || RATE > 1;
  if (RATE > 1) await (await c.newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: RATE });
  const r = await p.evaluate(async ([s, main, f]) => {
    let turn = t => DaylogEnglish.turn(t, 'ta');
    if (main) {
      const load = x => { const q = new XMLHttpRequest(); q.open('GET', '/' + x, false); q.send(); (0, eval)(q.responseText); }; let got = null;
      window.importScripts = (...a) => a.forEach(load); window.postMessage = d => got(d); load('english-worker.js');
      const ask = d => new Promise((ok, no) => { got = x => x.err ? no(new Error(x.err)) : ok(x); window.onmessage({ data: d }); });
      let loaded = false; turn = async t => { if (!loaded) { await ask({ k: 1, load: Object.assign({ cache: 'daylog-english-1', from: 'ta' }, f) }); loaded = true; } return (await ask({ k: 2, tr: t, from: 'ta' })).out; };
    }
    let t = performance.now(); const a = await turn(s), first = (performance.now() - t) / 1000;
    t = performance.now(); const z = await turn(s); return { a, z, first, again: (performance.now() - t) / 1000 }; }, [text, main, JSON.parse(await p.evaluate(() => localStorage.getItem('dp.english'))).files.ta]);
  const mb = peak();
  console.log(`processor ${RATE === 1 ? 'normal' : RATE + ' times slower'}, ${main ? "on the page's thread" : 'in the worker'}; ${words} Tamil words in ${text.split('\n').length} lines`);
  console.log(`fetch and check the files from this computer: ${dl.toFixed(1)} s`);
  console.log(`first time (start, load engine and model, translate): ${r.first.toFixed(1)} s; again (translate only): ${r.again.toFixed(1)} s = ${Math.round(words / r.again)} words a second`);
  console.log(`peak memory of the largest browser process: ${mb} MB`);
  console.log(`same text as the worker in node (${node.s.toFixed(1)} s there): ${r.a === node.out && r.z === node.out ? 'yes' : 'NO'}`);
  if (r.a !== node.out) console.log('browser:\n' + r.a + '\nnode:\n' + node.out);
  if (errs.length) console.log('page errors: ' + errs.join(' | '));
  if (process.env.SHOW) console.log(r.a);
} finally { await b.close(); srv.close(); }
