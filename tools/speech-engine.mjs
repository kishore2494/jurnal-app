// Puts a built speech engine into the app: copies the two .wasm files and writes their bytes and sha256 into speech.js (ENGINE).
//   node tools/speech-engine.mjs <dir with speech-engine.wasm and speech-engine-relaxed.wasm>
//   node tools/speech-engine.mjs --check      the files in the app are the ones speech.js names (release check)
// Built by .github/workflows/speech-engine.yml from the pinned source, never taken as a ready-made binary.
import { createHash } from 'node:crypto'; import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import path from 'node:path';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), arg = process.argv[2], N = ['speech-engine.wasm', 'speech-engine-relaxed.wasm'], JS = path.join(root, 'speech.js');
if (!arg) { console.error('node tools/speech-engine.mjs <dir> | --check'); process.exit(2); }
const line = dir => 'const ENGINE = { ' + N.map(n => { const b = readFileSync(path.join(dir, n)); if (b.readUInt32BE(0) !== 0x0061736d) throw new Error(n + ' is not WebAssembly'); return `'${n}': [${b.length}, '${createHash('sha256').update(b).digest('hex')}']`; }).join(', ') + ' }';
const js = readFileSync(JS, 'utf8'), re = /const ENGINE = \{[^}]*\}/;
if (arg === '--check') { const miss = N.filter(n => !existsSync(path.join(root, n))); if (miss.length || js.match(re)[0] !== line(root)) { console.error('speech engine: ' + (miss.length ? miss.join(', ') + ' missing' : 'speech.js names other files than the ones here')); process.exit(1); } console.log('speech engine: both files are the ones speech.js names'); }
else { const l = line(arg); N.forEach(n => copyFileSync(path.join(arg, n), path.join(root, n))); writeFileSync(JS, js.replace(re, l)); console.log(l); }
