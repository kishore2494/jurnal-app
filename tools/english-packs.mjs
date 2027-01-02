// The files of "save it in English", cut for the daylog-models page: the engine of Firefox Translations (bergamot-translator 3.0,
// wasm) and per language a model into English (model, lex, vocab). Mozilla, MPL 2.0. Its glue is in the app: english-engine.js.
//   node tools/english-packs.mjs <out dir> [lang …]     no language named: all in english-packs.json (ta, hi, te, kn, ml; about 110 MB)
// Reads tools/english-packs.json (pinned: version, bytes and SHA-256 as fetched, and after unpacking zstd), fetches each file, checks
// it, unpacks it, checks it again, gzips it, cuts it into pieces of 4 MB (<out>/english/<name>.0, .1, …) and writes <out>/english.json:
//   { api, off, engine: { f, parts }, langs: { ta: { v, model: { f, parts }, lex, vocab } } }   parts = [[bytes, sha256]…] of the pieces
// ENGLISH_OFF=yes writes off: true (the app then offers nothing). FROM=dir takes files that are already there (the last part of the
// file's path as the name). A fetched file is only read as bytes here; nothing in it is run.
import { createHash } from 'node:crypto'; import { mkdir, readFile, writeFile } from 'node:fs/promises'; import { fileURLToPath } from 'node:url'; import path from 'node:path'; import zlib from 'node:zlib';
const [out, ...only] = process.argv.slice(2), PART = 4e6, sha = b => createHash('sha256').update(b).digest('hex');
if (!out) { console.error('node tools/english-packs.mjs <out dir> [lang …]'); process.exit(2); }
if (!zlib.zstdDecompressSync) { console.error('needs node 22.15 or newer (zstd)'); process.exit(2); }
const src = JSON.parse(await readFile(path.join(path.dirname(fileURLToPath(import.meta.url)), 'english-packs.json'), 'utf8'));
const bad = only.filter(l => !src.langs[l]); if (bad.length) { console.error('no such language: ' + bad.join(', ')); process.exit(2); }
await mkdir(path.join(out, 'english'), { recursive: true });

async function get([file, size, want]) {
  for (let n = 1; ; n++) try {
    let b; if (process.env.FROM) b = await readFile(path.join(process.env.FROM, file.split('/').pop())); else { const r = await fetch(src.from + file); if (!r.ok) throw new Error(file + ': ' + r.status); b = Buffer.from(await r.arrayBuffer()); }
    if (b.length !== size || sha(b) !== want) throw new Error(file + ' is not the file that was checked'); return b;
  } catch (e) { if (n > 2 || process.env.FROM) throw e; await new Promise(r => setTimeout(r, 3000 * n)); }
}
async function unpack(x) {
  const b = zlib.zstdDecompressSync(await get(x));
  if (b.length !== x[3] || sha(b) !== x[4]) throw new Error(x[0] + ' did not unpack to the file that was checked'); return b;
}
async function cut(name, b) {
  const z = zlib.gzipSync(b, { level: 9 }), parts = [];
  for (let i = 0; i * PART < z.length; i++) { const p = z.subarray(i * PART, (i + 1) * PART); await writeFile(path.join(out, 'english', name + '.' + i), p); parts.push([p.length, sha(p)]); }
  console.log(name, (b.length / 1e6).toFixed(1) + ' MB, gzipped ' + (z.length / 1e6).toFixed(1) + ' MB in ' + parts.length); return { f: 'english/' + name, parts };
}
const list = { api: src.api, off: process.env.ENGLISH_OFF === 'yes', engine: await cut('engine', await get(src.engine)), langs: {} };
for (const l of only.length ? only : Object.keys(src.langs)) {
  const p = src.langs[l], x = { v: p.v };
  for (const k of ['model', 'lex', 'vocab']) x[k] = await cut(l + '-' + k, await unpack(p[k]));
  list.langs[l] = x;
}
await writeFile(path.join(out, 'english.json'), JSON.stringify(list) + '\n'); console.log('english.json: ' + Object.keys(list.langs).join(', '));
