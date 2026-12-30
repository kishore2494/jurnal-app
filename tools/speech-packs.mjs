// The language files of "Write down what I say", cut for the daylog-models page.
//   node tools/speech-packs.mjs <out dir> [pack …]     no pack named: all of them (about 800 MB)
// Reads tools/speech-packs.json (where they come from, bytes, sha256), fetches each file, checks it, cuts it into pieces of 4 MB
// (<out>/speech/<name>.0, .1, …) and writes <out>/speech.json, the list speech.js reads. FROM=dir takes files that are already there.
// A fetched file is only ever read as bytes here; nothing in it is run.
import { createHash } from 'node:crypto'; import { mkdir, readFile, writeFile } from 'node:fs/promises'; import { fileURLToPath } from 'node:url'; import path from 'node:path';
const [out, ...only] = process.argv.slice(2), PART = 4e6, sha = b => createHash('sha256').update(b).digest('hex');
if (!out) { console.error('node tools/speech-packs.mjs <out dir> [pack …]'); process.exit(2); }
const src = JSON.parse(await readFile(path.join(path.dirname(fileURLToPath(import.meta.url)), 'speech-packs.json'), 'utf8')), list = { api: src.api, packs: {} }; await mkdir(path.join(out, 'speech'), { recursive: true });
const bad = only.filter(p => !src.packs[p]); if (bad.length) { console.error('no such pack: ' + bad.join(', ')); process.exit(2); }
async function cut(name, [file, size, want]) {
  let b; for (let n = 1; ; n++) try { if (process.env.FROM) b = await readFile(path.join(process.env.FROM, file)); else { const r = await fetch(src.from + file); if (!r.ok) throw new Error(file + ': ' + r.status); b = Buffer.from(await r.arrayBuffer()); }
    if (b.length !== size || sha(b) !== want) throw new Error(file + ' is not the file that was checked'); break; } catch (e) { if (n > 2 || process.env.FROM) throw e; await new Promise(r => setTimeout(r, 3000 * n)); }
  const parts = []; for (let i = 0; i * PART < b.length; i++) { const p = b.subarray(i * PART, (i + 1) * PART); await writeFile(path.join(out, 'speech', name + '.' + i), p); parts.push([p.length, sha(p)]); }
  console.log(name, (size / 1e6).toFixed(1) + ' MB', parts.length); return { f: 'speech/' + name, parts };
}
for (const k of ['vad', 'para', 'lid']) list[k] = await cut(k, src.files[k]);
const todo = only.length ? only : Object.keys(src.packs); for (let i = 0; i < todo.length; i += 4) (await Promise.all(todo.slice(i, i + 4).map(async p => [p, await cut(p, src.packs[p])]))).forEach(([p, x]) => { list.packs[p] = x; });
await writeFile(path.join(out, 'speech.json'), JSON.stringify(list) + '\n'); console.log('speech.json: ' + todo.length + ' packs');
