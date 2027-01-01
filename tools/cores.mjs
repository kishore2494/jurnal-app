// Puts the fast steps of our two small engines into words.js and photo-eye.js: node tools/cores.mjs <folder with words.wasm, words-dot.wasm, eye.wasm, eye-dot.wasm>
// Their source is engine/cores in https://github.com/kishore2494/daylog (Rust); engine/build.sh there makes the folder engine/out/cores. Anyone gets the same bytes.
import { readFileSync, writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import path from 'node:path';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), dir = process.argv[2]; if (!dir) { console.error('name the folder with the four .wasm files'); process.exit(2); }
for (const [js, name] of [['words.js', 'words'], ['photo-eye.js', 'eye']]) {
  const b = ['-dot', ''].map(x => { const w = readFileSync(path.join(dir, name + x + '.wasm')); if (!WebAssembly.validate(w)) throw new Error(name + x + ' is not WebAssembly'); return w.toString('base64'); });
  const f = path.join(root, js), s = readFileSync(f, 'utf8'), n = s.replace(/^const CORES = \['[^']*', '[^']*'\];.*$/m, () => `const CORES = ['${b[0]}', '${b[1]}'];   // the fast steps as WebAssembly, with relaxed SIMD (Chrome 114) and with SIMD (Chrome 91): engine/cores of kishore2494/daylog`);
  if (!n.includes(b[1])) throw new Error(js + ': no line with CORES'); writeFileSync(f, n); console.log(js, n === s ? 'unchanged' : 'changed');
}
