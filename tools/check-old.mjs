// Every script of the app must be readable by Chrome 66 (ES2019), or an old phone shows an empty screen: one ?. or ?? makes a whole file unreadable.
// Also: old.css and old-gap.css are up to date. Uses the JavaScript parser inside node. node tools/check-old.mjs
import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import path from 'node:path';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const LATER = ['english-engine.js'];   // Mozilla's own file, loaded in a worker and only after "English" was picked
const code = `const a = require('internal/deps/acorn/acorn/dist/acorn'), fs = require('fs'), later = ${JSON.stringify(LATER)}; let bad = 0, n = 0;
for (const f of fs.readdirSync('.').filter(f => f.endsWith('.js') && !later.includes(f))) { n++; try { const t = fs.readFileSync(f, 'utf8'); a.parse(t, { ecmaVersion: 2019, onToken: x => { if (x.type.label === 'regexp' && /\\\\p\\{(Ext|Emoji|RGI)/.test(x.value.pattern)) throw Object.assign(new Error('this emoji word is unknown before Chrome 71, use EMO'), { pos: x.start }); } }); } catch (e) { bad++; console.log(f + ': an old browser cannot read this: ' + e.message + ' → ' + fs.readFileSync(f, 'utf8').slice(Math.max(0, e.pos - 50), e.pos + 30).replace(/\\s+/g, ' ')); } }
console.log(n + ' scripts, ' + bad + ' unreadable for old browsers'); process.exit(bad ? 1 : 0);`;
try { process.stdout.write(execFileSync(process.execPath, ['--no-warnings', '--expose-internals', '-e', code], { cwd: root, encoding: 'utf8' })); process.stdout.write(execFileSync(process.execPath, [path.join(root, 'tools', 'old-css.mjs'), '--check'], { encoding: 'utf8' })); } catch (e) { process.stdout.write(String(e.stdout || e)); process.exit(1); }
