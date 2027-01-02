// The word lists of latin.js (data/latin/<lang>.txt): the most frequent words whose usual spelling in English letters is not what the rules give.
//   node tools/latin-words.mjs fetch     downloads the sources into $LATIN_DATA (default /private/tmp/latin-data), keeps only what is needed
//   node tools/latin-words.mjs build     writes data/latin/*.txt from what fetch kept
//   node tools/latin-words.mjs refine    without the sources: the committed ta.txt gets the hand lists, endings and rules as they are now
//   node tools/latin-words.mjs tune      which letters fit people's spellings best (for the choices in latin.js)
//   node tools/latin-words.mjs eval      rules only / with the lists, on the test words (no spelling of a test file went into a list)
// Sources, each pinned and checked (size + hash) before anything of it is used. Raw data is never committed; only the lists are.
//   Aksharantar (AI4Bharat), huggingface.co/datasets/ai4bharat/Aksharantar @ e418c1fc928d9f5393af33268472cf20c1891be8, sha256 per zip below.
//     Licence per part (dataset card): mined from Samanantar and IndicCorp: CC0; existing sources and Wikidata: CC0; collected by hand
//     (AK-Freq, AK-NEI, AK-NEF, AK-Uni): CC BY 4.0; the rows from Dakshina are skipped here (Dakshina itself is used, below).
//   Dakshina 1.0 (Google Research), storage.googleapis.com/gresearch/dakshina/dakshina_dataset_v1.0.tar, 2008340480 bytes, md5 below: CC BY-SA 4.0.
//     Used: the romanization lexicons (train and dev build the lists, test only measures: no spelling from a test file is ever used) and word counts of its Wikipedia text.
//   FrequencyWords (Hermit Dave, from OpenSubtitles 2018), github.com/hermitdave/FrequencyWords @ 525f9b560de45753a5ea01069454e72e9aa541c6: CC BY-SA 4.0.
//     Word counts of film subtitles (spoken language) for bn hi ml ta te, and the English word list.
// The lists are therefore CC BY-SA 4.0 (licences/cc-by-sa-4.0.txt); the notice is in the first line of each list.
// A downloaded file is only ever read as text here; nothing in it is run.
import { createHash } from 'node:crypto'; import { createReadStream, createWriteStream, existsSync } from 'node:fs'; import { mkdir, readFile, writeFile, rm, open, stat } from 'node:fs/promises';
import { createInflateRaw, createGunzip, gzipSync } from 'node:zlib'; import { fileURLToPath } from 'node:url'; import path from 'node:path'; import readline from 'node:readline';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), TMP = process.env.LATIN_DATA || '/private/tmp/latin-data', W = path.join(TMP, 'work');
const LANGS = ['ta', 'hi', 'mr', 'te', 'kn', 'ml', 'bn', 'gu', 'pa'], AK3 = { ta: 'tam', hi: 'hin', mr: 'mar', te: 'tel', kn: 'kan', ml: 'mal', bn: 'ben', gu: 'guj', pa: 'pan' };
const AK = { rev: 'e418c1fc928d9f5393af33268472cf20c1891be8', zip: { tam: [97129851, 'd019cffcdc2264870a96b8ffaea0b66a3b175c8c7d56c095d9f6dd4bbeb313a2'], hin: [33100386, '208c2d1b128234e6dc777b750779b4f5e6214ab43244039349b530bf9868bdaf'],
  mar: [41821084, '47aab4119094f44e907d017a26aff5a33590bb42e115f19e79b957c5eb0056ef'], tel: [72402915, '08f1c2841f4d02fcc2a56362f7760ec16fc52d8a199029c68d44024ab0d22c1a'], kan: [87634360, 'a0c18fa0a8bf06b34d413b09c3e7b9505b74ba3f7f1fa2ae724793fc3fc7d650'],
  mal: [130628425, '182a7c4e30cb6144e35accdddb5669c6001bc18d68184dec2ec34cdc8a6cce09'], ben: [33167377, '4ab6edcc6ab556040d8f43ee75eec73cc25af0cf72d09e4650dab26b196d5fe7'], guj: [31121598, '2b83105a76c8d9b93007fc6fb6b5593b9ef45e0ae7d753036fe7a2c82a4b6208'],
  pan: [12700117, 'd4d13450866a02974fd887f124ec73bcd5afe71d3c2c859bb0e9faab2d95b48d'] } };
const AK_OK = new Set(['IndicCorp', 'Samanantar', 'Existing', 'Wikidata', 'AK-Freq', 'AK-NEI', 'AK-NEF', 'AK-Uni']);   // every part but the copy of Dakshina
const DK = { url: 'https://storage.googleapis.com/gresearch/dakshina/dakshina_dataset_v1.0.tar', size: 2008340480, md5: 'a560868b1d6702602c4ea4e83794fa26' };
const FW = { rev: '525f9b560de45753a5ea01069454e72e9aa541c6', files: { ta: ['ta_full.txt', 562582], hi: ['hi_full.txt', 437828], te: ['te_full.txt', 312669], ml: ['ml_50k.txt', 1545908], bn: ['bn_50k.txt', 1119693], en: ['en_50k.txt', 622749] } };
const FW_SHA = { ta: '62105bea7448f5243dc4bfbed5311dd607f08af21fa026c776d2a373c10a24f8', hi: '7ea1238ba983a3aae456c73d14e5f031ec59a1316d665af9b120d0c0fee61a8c', te: 'fdc46467588bdbf1963e37b4f1b3d87a9a9848b860a31117437b435854c63300',
  ml: 'da3be7b22ee5c9f5456723b5f87bc0fd99dae875efef19a13df5464a0e201882', bn: '2fd6c08f29335f26af983c26821537e5ed5e42dfdf43275a0c646a15d18d636e', en: '5351ff405b1126ef555791dd4d9798a48e3e9a501a9fc481a9da957752cfb458' };
const ONLY = process.argv[3] ? process.argv[3].split(',') : null, pick = a => ONLY ? a.filter(l => ONLY.includes(l)) : a, TOP = 300000, hex = b => createHash('sha256').update(b).digest('hex');

async function get(url, size, sha) {   // a small file, checked
  for (let n = 1; ; n++) try { const r = await fetch(url); if (!r.ok) throw new Error(url + ': ' + r.status); const b = Buffer.from(await r.arrayBuffer());
    if (b.length !== size || (sha && hex(b) !== sha)) throw new Error(url + ' is not the file that was checked (' + b.length + ' ' + hex(b) + ')'); return b; } catch (e) { if (n > 2) throw e; await new Promise(r => setTimeout(r, 3000 * n)); }
}
async function download(url, file, size, sha) {   // a big file to disk, checked
  if (existsSync(file) && (await stat(file)).size === size) return; const r = await fetch(url); if (!r.ok) throw new Error(url + ': ' + r.status);
  const h = createHash('sha256'), out = createWriteStream(file); for await (const c of r.body) { h.update(c); if (!out.write(c)) await new Promise(f => out.once('drain', f)); } await new Promise(f => out.end(f));
  if ((await stat(file)).size !== size || h.digest('hex') !== sha) { await rm(file); throw new Error(url + ' is not the file that was checked'); }
}
// Word counts: words of one script, lossy when there are too many different ones (the rare ones go first).
const counter = () => { const m = new Map(); let floor = 1; return { m, add(w, n = 1) { m.set(w, (m.get(w) || 0) + n); if (m.size > 700000) { for (const [k, v] of m) if (v <= floor) m.delete(k); floor++; } } }; };
const RANGE = { ta: [0xB80, 0xBFF], hi: [0x900, 0x97F], mr: [0x900, 0x97F], te: [0xC00, 0xC7F], kn: [0xC80, 0xCFF], ml: [0xD00, 0xD7F], bn: [0x980, 0x9FF], gu: [0xA80, 0xAFF], pa: [0xA00, 0xA7F] };
const wordsOf = (line, l) => { const [a, b] = RANGE[l], out = []; let w = ''; for (const ch of line) { const c = ch.codePointAt(0); if ((c >= a && c <= b && !(c >= a + 0x64 && c <= a + 0x6F)) || c === 0x200C || c === 0x200D) w += ch; else { if (w) out.push(w); w = ''; } } if (w) out.push(w); return out.map(clean).filter(Boolean); };
const clean = w => w.normalize('NFC').replace(/^[‌‍]+|[‌‍]+$/g, '');
const writeTop = (file, m, n = TOP) => writeFile(file, [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x.join('\t')).join('\n') + '\n');

async function* resumable(url, size) {   // a long download that goes on where it stopped when the connection stalls
  for (let off = 0, tries = 0; off < size;) {
    const ac = new AbortController(); let t; const arm = () => { clearTimeout(t); t = setTimeout(() => ac.abort(), 60000); };
    try { arm(); const r = await fetch(url, { headers: off ? { Range: `bytes=${off}-` } : {}, signal: ac.signal }); if (r.status !== (off ? 206 : 200)) throw new Error(url + ': ' + r.status);
      for await (const c of r.body) { arm(); off += c.length; yield c; } }
    catch (e) { if (++tries > 30) throw e; console.log('resuming at ' + off + ' (' + e.message + ')'); await new Promise(f => setTimeout(f, 3000)); }
    finally { clearTimeout(t); }
  }
}
async function fetchDakshina() {   // 2 GB, streamed: the lexicons are kept, the Wikipedia text only counted
  if (existsSync(path.join(W, 'dk', 'done'))) return; await mkdir(path.join(W, 'dk'), { recursive: true }); await mkdir(path.join(W, 'freq'), { recursive: true });
  const body = process.env.DK_FILE ? createReadStream(process.env.DK_FILE) : resumable(DK.url, DK.size); const md5 = createHash('md5'); let buf = Buffer.alloc(0), left = 0, pad = 0, cur = null, total = 0;
  const startFile = name => { const m = name.match(/^dakshina_dataset_v1\.0\/(\w+)\/(lexicons|native_script_wikipedia)\/\1\.(translit\.sampled\.(train|dev|test)\.tsv|wiki-filt\.train\.text\.sorted\.tsv\.gz)$/);
    if (!m || !RANGE[m[1]]) return null; const l = m[1]; if (m[4]) return { l, parts: [], end() { return writeFile(path.join(W, 'dk', l + '.' + m[4] + '.tsv'), Buffer.concat(this.parts)); }, write(c) { this.parts.push(Buffer.from(c)); } };
    const done = path.join(W, 'freq', l + '.wiki.tsv'); if (existsSync(done)) return null;   // counted in an earlier run
    const tmp = path.join(TMP, l + '.wiki.gz'), out = createWriteStream(tmp);   // the piece goes to disk first, then it is counted and deleted
    return { l, async write(c) { if (!out.write(c)) await new Promise(f => out.once('drain', f)); }, async end() {
      await new Promise(f => out.end(f)); const cnt = counter(), rl = readline.createInterface({ input: createReadStream(tmp).pipe(createGunzip()), crlfDelay: Infinity });
      for await (const line of rl) for (const w of wordsOf(line, l)) cnt.add(w); await writeTop(done, cnt.m); await rm(tmp); console.log('counted', l, cnt.m.size); } }; };
  for await (const chunk of body) {
    md5.update(chunk); if ((total >> 27) !== ((total + chunk.length) >> 27)) console.log('dakshina ' + ((total + chunk.length) >> 20) + ' MB'); total += chunk.length; buf = buf.length ? Buffer.concat([buf, chunk]) : Buffer.from(chunk);
    while (buf.length) {
      if (left) { const n = Math.min(left, buf.length); if (cur) await cur.write(buf.subarray(0, n)); buf = buf.subarray(n); left -= n; if (!left) { if (cur) await cur.end(); cur = null; } continue; }
      if (pad) { const n = Math.min(pad, buf.length); buf = buf.subarray(n); pad -= n; continue; }
      if (buf.length < 512) break; const h = buf.subarray(0, 512); buf = buf.subarray(512); if (h.every(x => x === 0)) continue;
      const str = (o, n) => h.subarray(o, o + n).toString('utf8').replace(/\0.*$/s, ''), size = parseInt(str(124, 12).trim() || '0', 8), name = (str(345, 155) ? str(345, 155) + '/' : '') + str(0, 100);
      left = size; pad = (512 - size % 512) % 512; cur = h[156] === 48 || h[156] === 0 ? startFile(name) : null; if (!left && cur) { await cur.end(); cur = null; }
    }
  }
  if (total !== DK.size || md5.digest('hex') !== DK.md5) throw new Error('dakshina: not the file that was checked'); await writeFile(path.join(W, 'dk', 'done'), '');
}
async function fetchSubtitles() {
  await mkdir(path.join(W, 'freq'), { recursive: true });
  for (const [l, [f, size]] of Object.entries(FW.files)) { const out = path.join(W, 'freq', l + (l === 'en' ? '.txt' : '.subs.tsv')); if (existsSync(out)) continue;
    const b = await get(`https://raw.githubusercontent.com/hermitdave/FrequencyWords/${FW.rev}/content/2018/${l}/${f}`, size, FW_SHA[l]); if (!FW_SHA[l]) console.log('sha256', l, hex(b));
    await writeFile(out, b.toString('utf8').split('\n').map(x => x.trim().split(' ')).filter(x => x.length === 2).map(x => x.join('\t')).join('\n') + '\n'); }
}
async function zipEntries(file) {   // the central directory of a zip (no zip64: every entry here is below 4 GB)
  const fh = await open(file), { size } = await fh.stat(), tail = Buffer.alloc(Math.min(size, 65557)); await fh.read(tail, 0, tail.length, size - tail.length);
  const e = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6])), n = tail.readUInt16LE(e + 10), cdSize = tail.readUInt32LE(e + 12), cdOff = tail.readUInt32LE(e + 16), cd = Buffer.alloc(cdSize); await fh.read(cd, 0, cdSize, cdOff);
  const out = []; for (let i = 0, p = 0; i < n; i++) { const method = cd.readUInt16LE(p + 10), csize = cd.readUInt32LE(p + 20), nl = cd.readUInt16LE(p + 28), xl = cd.readUInt16LE(p + 30), cl = cd.readUInt16LE(p + 32), off = cd.readUInt32LE(p + 42);
    const lh = Buffer.alloc(30); await fh.read(lh, 0, 30, off); out.push({ name: cd.subarray(p + 46, p + 46 + nl).toString(), method, csize, data: off + 30 + lh.readUInt16LE(26) + lh.readUInt16LE(28) }); p += 46 + nl + xl + cl; }
  await fh.close(); return out;
}
async function fetchAksharantar(l) {   // the rows of the frequent words (and all test rows); the zip is deleted afterwards
  const out = path.join(W, 'ak', l + '.tsv'); if (existsSync(out)) return; await mkdir(path.join(W, 'ak'), { recursive: true });
  const keep = new Set(); for (const f of [l + '.wiki.tsv', l + '.subs.tsv']) if (existsSync(path.join(W, 'freq', f))) for (const x of (await readFile(path.join(W, 'freq', f), 'utf8')).split('\n')) { const w = x.split('\t')[0]; if (w) keep.add(w); }
  if (l === 'mr' || l === 'hi') for (const x of (await readFile(path.join(W, 'freq', (l === 'mr' ? 'hi' : 'mr') + '.wiki.tsv'), 'utf8')).split('\n')) keep.add(x.split('\t')[0]);
  const EN = await english(), foreign = FOREIGN[l], loanish = (w, en) => foreign(w) || en.length >= 4 && (EN.idx.get(key(en)) || []).some(e => dist(en, e) <= Math.max(1, Math.floor(e.length / 3)));   // and the rows that may be English words
  const a = AK3[l], zip = path.join(TMP, a + '.zip'); await download(`https://huggingface.co/datasets/ai4bharat/Aksharantar/resolve/${AK.rev}/${a}.zip`, zip, ...AK.zip[a]);
  const rows = [], test = [], seen = new Set();
  for (const e of await zipEntries(zip)) {
    const part = e.name.match(/_(train|valid|test)\.json$/); if (!part || e.method !== 8) continue;
    const rl = readline.createInterface({ input: createReadStream(zip, { start: e.data, end: e.data + e.csize - 1 }).pipe(createInflateRaw()), crlfDelay: Infinity });
    for await (const line of rl) { if (!line.trim()) continue; const d = JSON.parse(line), w = clean(d['native word'] || ''), en = String(d['english word'] || '').toLowerCase(); if (!w || !/^[a-z]+$/.test(en)) continue;
      if (part[1] === 'test') test.push(w + '\t' + en); else if (AK_OK.has(d.source) && (keep.has(w) || loanish(w, en))) { const k = w + '\t' + en + '\t' + d.source; if (!seen.has(k)) { seen.add(k); rows.push(k); } } }
  }
  await writeFile(path.join(W, 'ak', l + '.test.tsv'), test.join('\n') + '\n'); await writeFile(out, rows.join('\n') + '\n'); await rm(zip); console.log('aksharantar', l, rows.length, 'rows,', test.length, 'test');
}

/* ---------- build ---------- */
const lines = async f => existsSync(f) ? (await readFile(f, 'utf8')).split('\n').filter(Boolean).map(x => x.split('\t')) : [];
const add = (m, w, k, n) => { let x = m.get(w); if (!x) m.set(w, x = new Map()); x.set(k, (x.get(k) || 0) + n); };
const best = m => { let b = '', n = -1; for (const [k, v] of m) if (v > n || (v === n && k.length < b.length)) { b = k; n = v; } return b; };
const SRC_W = { 'AK-Freq': 3, 'AK-NEI': 2, 'AK-NEF': 2, 'AK-Uni': 2, Samanantar: 1, Existing: 2, Wikidata: 1, IndicCorp: 1 };
async function data(l) {   // evidence of one language: people's spellings (Dakshina), other spellings (Aksharantar), counts, test words
  const dk = new Map(), ak = new Map(), akSrc = new Map(), freq = new Map(), dkTest = new Map(), akTest = new Map();
  for (const part of ['train', 'dev']) for (let [w, r, n] of await lines(path.join(W, 'dk', `${l}.${part}.tsv`))) if (/^[a-z]+$/.test(r = (r || '').toLowerCase())) add(dk, clean(w), r, +n || 1);
  for (let [w, r, n] of await lines(path.join(W, 'dk', `${l}.test.tsv`))) if (/^[a-z]+$/.test(r = (r || '').toLowerCase())) { add(dkTest, clean(w), r, +n || 1); }
  for (const [w, r] of await lines(path.join(W, 'ak', `${l}.test.tsv`))) add(akTest, w, r, 1);
  for (const [w, r, src] of await lines(path.join(W, 'ak', `${l}.tsv`))) { add(ak, w, r, SRC_W[src] || 1); let x = akSrc.get(w); if (!x) akSrc.set(w, x = new Map()); if (!x.has(r)) x.set(r, new Set()); x.get(r).add(src); }
  for (const [f, wt] of [[l + '.wiki.tsv', 1], [l + '.subs.tsv', 3]]) { const rows = await lines(path.join(W, 'freq', f)), sum = rows.reduce((s, x) => s + +x[1], 0) || 1; for (const [w, n] of rows) freq.set(w, (freq.get(w) || 0) + wt * 1e6 * n / sum); }
  return { dk, ak, akSrc, freq, dkTest, akTest };
}
// Sounds of a spelling, loose: what Indian scripts do not tell apart (k/g, t/d, p/b/f, s/sh/ch/z) is one letter; vowels count only at the start.
function key(s) {
  s = s.replace(/^wr/, 'r').replace(/^kn/, 'n').replace(/igh/g, 'i').replace(/ph/g, 'f').replace(/ck/g, 'k').replace(/x/g, 'ks').replace(/qu/g, 'kv').replace(/q/g, 'k').replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/wh/g, 'v').replace(/w/g, 'v')
    .replace(/[fb]/g, 'p').replace(/z/g, 's').replace(/d/g, 't').replace(/g/g, 'k').replace(/j/g, 's').replace(/[sc]h/g, 's').replace(/[tdkgpb]h/g, m => m[0]).replace(/zh/g, 'l').replace(/h/g, '').replace(/y/g, '').replace(/e$/, '');
  const v = /^[aeiou]/.test(s) ? 'V' : ''; return v + s.replace(/[aeiou]/g, '').replace(/(.)\1+/g, '$1').replace(/d/g, 't');
}
const dist = (a, b) => { const d = Array.from({ length: b.length + 1 }, (_, j) => j); for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return d[b.length]; };
async function english() {
  const rows = await lines(path.join(W, 'freq', 'en.txt')), rank = new Map(), idx = new Map();
  rows.forEach(([w], i) => { if (/^[a-z]{2,}$/.test(w) && i < 40000 && !rank.has(w)) rank.set(w, i); });
  for (const [w] of rank) if (w.length > 2) { const k = key(w); let a = idx.get(k); if (!a) idx.set(k, a = []); if (a.length < 8) a.push(w); }
  return { rank, idx };
}
// A word written the English way in this script? English spellings among people's spellings, or a spelling (or the rules) that sounds like a frequent English word.
function loan(w, d, EN, rules, foreign) {
  const votes = new Map(), dkv = d.dk.get(w), akv = d.ak.get(w), src = d.akSrc.get(w) && new Map([...d.akSrc.get(w)].map(([r, x]) => [r, [...x].find(y => y !== 'IndicCorp')])), r0 = rules(w), k0 = key(r0); let dkAll = 0, dkEn = 0, direct = 0;
  const vote = (e, n) => votes.set(e, (votes.get(e) || 0) + n);
  for (const [r, n] of dkv || []) { dkAll += n; if (EN.rank.has(r) && r.length > 2) { dkEn += n; vote(r, n); } }
  if (dkAll >= 3 && dkEn / dkAll < .34) return '';   // people wrote it their own way
  for (const [r, n] of akv || []) { const s = src && src.get(r), m = s === 'Samanantar' || s === 'Existing' ? 2 : 1;
    if (r.length > 2 && EN.rank.has(r)) { vote(r, n * m); direct++; } else if (/s$/.test(r) && EN.rank.has(r.slice(0, -1))) { vote(r.slice(0, -1), n * m); direct++; } }
  const near = [r0, ...(dkv ? dkv.keys() : []), ...(akv ? akv.keys() : [])];
  for (const c of near) for (const e of EN.idx.get(key(c)) || []) if (dist(c, e) <= Math.max(1, Math.floor(e.length / 3))) vote(e, c === r0 ? .6 : .5);
  let e = '', n = 0, top = 0; for (const [k, v] of votes) { const sc = v * (1.5 - EN.rank.get(k) / 40000); if (sc > top) { e = k; n = v; top = sc; } }
  if (!e || key(e) !== k0 || e.length < 3 || EN.rank.has(r0) && (votes.has(r0) || !direct)) return '';   // the rules already give an English word
  const pe = dkv && dkv.get(e) || 0; if (pe >= 2 && dkEn / dkAll >= .34 && (e.length > 4 || foreign && pe / dkAll >= .5)) return e;   // people wrote it the English way
  if (!foreign) return '';   // otherwise only what looks borrowed
  if (Math.min(...near.map(c => dist(c, e))) > Math.max(1, Math.floor(e.length / 4))) return '';   // no spelling of it is close enough
  return direct && n >= 2 || n >= .5 && e.length > 3 && EN.rank.get(e) < 20000 ? e : '';
}
// What only a borrowed word looks like: Tamil words never end in k, t, p, s, ng…; a Hindi word has no ऑ; Telugu and Kannada words end in a vowel.
const FOREIGN = {
  ta: w => /[டஸஷஜங]்$/.test(w) || /[ஸஷஜஹஃ]/.test(w) || /^ட|^[க-ஹ]்[க-ஹ]/.test(w) || /[கப]்[டதஸ]|[டகப]்ர|[கப]்ள/.test(w),
  hi: w => /[ऑॉॅऍ]|फ़|ज़|िंग$|शन$|^[क-ह]्[क-ह]/.test(w), gu: w => /[ઑૉૅઍ]|િંગ$|શન$/.test(w), pa: w => /ਫ਼|ਜ਼|ਿੰਗ$|ਸ਼ਨ$/.test(w), bn: w => /্যা|িং$|শন$|^[ক-হ]্[ক-হ]/.test(w),
  te: w => /్$|ఫ|ింగ్|షన్/.test(w), kn: w => /್$|ಫ|ಿಂಗ್|ಷನ್/.test(w), ml: w => /ഫ|ിംഗ്|ിങ്|ഷൻ|ൺ$/.test(w)
};
FOREIGN.mr = FOREIGN.hi;
// Spellings that are careful rather than casual (poanaen, agachchi): people type ponen, agachi.
const SCHOLARLY = { ta: /ae|oa|uu|chch|cch|ngk|ngg|nthth|ndhdh|njch|ththa/ };
// Tamil, always the same way in the rules and in the list: ந்த ndh, த்த th, ச்ச ch, and one a at the end where the rules write one.
function sameWay(w, v, r) {
  if (w.includes('ந்த')) v = v.replace(/nth/g, 'ndh'); if (w.includes('த்த')) v = v.replace(/t?thth|tth/g, 'th'); if (w.includes('ச்ச')) v = v.replace(/c?chch|cch/g, 'ch');
  if (/aa$/.test(v) && !/aa$/.test(r) && /a$/.test(r)) v = v.slice(0, -1); return v;
}
// Two spellings that differ only where a mined list is noisy (vowel length, th/dh, k/g, double letters, zh/l): the rules win.
const canon = s => s.replace(/aa/g, 'a').replace(/ee/g, 'i').replace(/oo|uu/g, 'u').replace(/ae/g, 'e').replace(/oa/g, 'o').replace(/zh/g, 'l').replace(/[cs]h/g, 's').replace(/([a-z])\1/g, '$1')
  .replace(/th|dh/g, 't').replace(/d/g, 't').replace(/g/g, 'k').replace(/b/g, 'p').replace(/j/g, 's').replace(/c/g, 's').replace(/([a-z])\1/g, '$1');
// Endings written onto an English word (ஆபீஸுக்கு, ఆఫీసుకి): the grammar, by hand. A vowel sign first means the word's last consonant takes it.
const ENDS = {
  ta: 'ுக்கு க்கு ல ுல ில் ில ை யை ைய ோட யோட ோடு ுடன் ும் யும் லயும் ுலயும் ல்லயும் ா ே யா யே ான யான ுக்காக க்காக ல்ல ுக்குள்ள க்குள்ள ிலிருந்து ுலேருந்து லேருந்து லருந்து லிருந்து இருந்து கள் களை களில் களுக்கு ுக்கும் க்கும் லதான் ுலதான் யில் ுங்க ிங் ால ஸ் ஸோட ஸ்ல னு ன்னு ங்குற ஓட வா வே வும் வுக்கு வோட வில',
  hi: 'ों ें ो वाला वाले वाली',
  te: 'కి కు లో ని ను తో లు కే గా ల్లో ుకి ుకు ులో ుని ును ుతో ులు ుకే',
  kn: 'ಗೆ ಿಗೆ ುಗೆ ನಲ್ಲಿ ಿನಲ್ಲಿ ಲ್ಲಿ ನ್ನು ಅನ್ನು ಿಂದ ನಿಂದ ಗಳು ಗಳಲ್ಲಿ ಿನ ನ ು',
  ml: 'ിൽ ിലെ ിന് ിനു ിന്റെ ുകൾ ും ിലേക്ക് ിനെ ൽ ന്റെ യിൽ ില്',
  bn: 'ে এ ের র টা টি গুলো য় তে কে',
  gu: 'માં ને નો ની નું થી',
  pa: 'ਾਂ ਤੇ ਦਾ ਦੀ ਦੇ ਨੂੰ ਚ'
};
// English words people use every day, in the script, by hand: they are rare in Wikipedia and film subtitles.
const EXTRA = {
  ta: `டைட் tight சைஸ் size சைக்கிள் cycle சென்டர் center சைட் site பாயிண்ட் point பாய்ண்ட் point ஸ்னாக்ஸ் snacks ரைஸ் rice ஆங்கர் anger ரிலாக்ஸ் relax ஜாயின் join ரிசைன் resign ப்ரமோஷன் promotion ப்ரொமோஷன் promotion ஹைக் hike இன்க்ரிமெண்ட் increment அப்ரைசல் appraisal ரிவ்யூ review ஃபீட்பேக் feedback அப்டேட் update ஸ்டேட்டஸ் status டாஸ்க் task டிக்கெட்ஸ் tickets பக் bug ஃபிக்ஸ் fix ரிலீஸ் release டெஸ்ட் test டெஸ்டிங் testing கோட் code கோடிங் coding டேட்டா data சர்வர் server சிஸ்டம் system சாஃப்ட்வேர் software ஹார்ட்வேர் hardware நெட்வொர்க் network இன்டர்நெட் internet வைஃபை wifi நெட் net லாகின் login பாஸ்வேர்ட் password அக்கவுண்ட் account ஃபைல் file ஃபோல்டர் folder டாக்குமெண்ட் document ஷீட் sheet எக்செல் excel ஸ்லைட் slide ப்ரிண்ட் print ப்ரிண்டர் printer ஸ்கேன் scan காப்பி copy பேஸ்ட் paste டைப் type கீபோர்ட் keyboard மவுஸ் mouse மானிட்டர் monitor ஸ்கிரீன் screen டெஸ்க் desk சேர் chair கேபின் cabin ஃப்ளோர் floor லிஃப்ட் lift பில்டிங் building கம்பெனி company ஸ்டார்ட்அப் startup பிசினஸ் business கஸ்டமர் customer க்ளையன்ட் client சேல்ஸ் sales மார்கெட்டிங் marketing ஃபைனான்ஸ் finance அக்கவுண்ட்ஸ் accounts ஹெச்ஆர் hr அட்மின் admin பாஸ் boss சீனியர் senior ஜூனியர் junior கொலீக் colleague இன்டர்ன் intern ட்ரெயினிங் training ஷிஃப்ட் shift ஓவர்டைம் overtime ஷெட்யூல் schedule கேலண்டர் calendar அப்பாயின்ட்மென்ட் appointment கால்ஸ் calls கான்ஃபரன்ஸ் conference ஜூம் zoom டீம்ஸ் teams வீடியோகால் videocall டிஸ்கஷன் discussion டிசிஷன் decision அப்ரூவல் approval சைன் sign ஃபார்ம் form அப்ளிகேஷன் application ரெஸ்யூம் resume ஜாப் job ஜாப்ஸ் jobs வேகன்சி vacancy ஆஃபர் offer ஆஃபர்லெட்டர் offerletter சாலரி salary சேலரி salary போனஸ் bonus இன்சென்டிவ் incentive டாக்ஸ் tax பிஎஃப் pf லோன் loan இஎம்ஐ emi பட்ஜெட் budget பேமெண்ட் payment பேமென்ட் payment கேஷ் cash ஏடிஎம் atm கார்ட் card க்ரெடிட் credit கிரெடிட் credit டெபிட் debit ட்ரான்ஸ்ஃபர் transfer பேலன்ஸ் balance சேவிங்ஸ் savings இன்வெஸ்ட்மென்ட் investment ஷேர் share ஷேர்ஸ் shares ஸ்டாக் stock மார்க்கெட் market ப்ராஃபிட் profit லாஸ் loss இன்சூரன்ஸ் insurance பாலிசி policy ரீசார்ஜ் recharge ஜிபே gpay போன்பே phonepe யுபிஐ upi ஆன்லைன் online ஆஃப்லைன் offline காஸ்ட்லி costly சீப் cheap டிஸ்கவுண்ட் discount சேல் sale ஆஃபர்ஸ் offers ரிஃபண்ட் refund ரிட்டர்ன் return எக்ஸ்சேஞ்ச் exchange ஆர்டர் order டெலிவரி delivery கூரியர் courier பேக்கேஜ் package அமேசான் amazon ஃப்ளிப்கார்ட் flipkart ஸ்விக்கி swiggy ஸ்விகி swiggy க்யூ queue டோல் toll ரினியூ renew ரெனியூ renew சப்ஸ்க்ரிப்ஷன் subscription மெம்பர்ஷிப் membership ஜிம்மெம்பர்ஷிப் gymmembership வாரண்டி warranty கேரண்டி guarantee ரசீது receipt பாஸ்புக் passbook செக்புக் chequebook ஃபைன் fine பார்க்கிங் parking ஹெல்மெட் helmet லைசென்ஸ் license ஆர்சி rc ஸ்பீடு speed ஆக்சிடென்ட் accident ஸ்கிராட்ச் scratch டென்ட் dent சீட்பெல்ட் seatbelt ஹார்ன் horn ப்ரேக் brake கியர் gear க்ளட்ச் clutch இன்டிகேட்டர் indicator ஓவர்டேக் overtake டர்ன் turn யூடர்ன் uturn லெஃப்ட் left ரைட் right ஸ்ட்ரெய்ட் straight கார்னர் corner ஜங்ஷன் junction பிரிட்ஜ் bridge ஃப்ளைஓவர் flyover சப்வே subway ஜொமாட்டோ zomato ஊபர் uber ஓலா ola
மொபைல் mobile ஸ்மார்ட்போன் smartphone ஐபோன் iphone ஆண்ட்ராய்ட் android ஆப் app ஆப்ஸ் apps டவுன்லோட் download அப்லோட் upload இன்ஸ்டால் install அன்இன்ஸ்டால் uninstall சார்ஜிங் charging பேட்டரி battery ஹெட்ஃபோன் headphone இயர்ஃபோன் earphone ஹெட்செட் headset ப்ளூடூத் bluetooth சிம் sim நம்பர் number காண்டாக்ட் contact மிஸ்டுகால் missedcall வாய்ஸ் voice மெசேஜ்ஸ் messages சாட் chat க்ரூப் group குரூப் group ஸ்டேட்டஸ் status ஸ்டோரி story போஸ்ட் post லைக் like லைக்ஸ் likes கமெண்ட் comment கமெண்ட்ஸ் comments ஃபாலோ follow ஃபாலோவர்ஸ் followers ரீல் reel ரீல்ஸ் reels ஷார்ட்ஸ் shorts யூட்யூப் youtube யூடியூப் youtube இன்ஸ்டாகிராம் instagram இன்ஸ்டா insta ஃபேஸ்புக் facebook ட்விட்டர் twitter லிங்க்ட்இன் linkedin நெட்ஃபிளிக்ஸ் netflix ஹாட்ஸ்டார் hotstar ப்ரைம் prime கூகுள் google மேப் map மேப்ஸ் maps லொகேஷன் location ஜிபிஎஸ் gps நோட்டிஃபிகேஷன் notification அலாரம் alarm ரிமைண்டர் reminder டைமர் timer கேமரா camera ஃபோட்டோஸ் photos வீடியோஸ் videos செல்ஃபீ selfie எடிட் edit ஃபில்டர் filter பேக்கப் backup ஸ்டோரேஜ் storage மெமரி memory ஹேங் hang ஸ்லோ slow ஃபாஸ்ட் fast சிக்னல் signal ரேஞ்ச் range டேட்டாபேக் datapack ஓடிபி otp பாஸ்வேர்டு password அப்டேட்ஸ் updates செட்டிங்ஸ் settings சைலண்ட் silent வைப்ரேட் vibrate ஸ்பீக்கர் speaker வால்யூம் volume ம்யூட் mute ஸ்விட்ச் switch பட்டன் button டச் touch கீ key லேப்டாப் laptop டேப் tab கம்ப்யூட்டர் computer சிஸ்டம் system டிவி tv ரிமோட் remote ஃப்ரிட்ஜ் fridge வாஷிங்மெஷின் washingmachine மிக்ஸி mixie ஓவன் oven கீசர் geyser இன்வெர்ட்டர் inverter ஹீட்டர் heater கூலர் cooler
ப்ரேக்ஃபாஸ்ட் breakfast பிரேக்ஃபாஸ்ட் breakfast லன்ச் lunch டின்னர் dinner ஸ்நாக்ஸ் snacks பிஸ்கட் biscuit ப்ரெட் bread பட்டர் butter ஜாம் jam சீஸ் cheese பீட்சா pizza பிட்சா pizza பர்கர் burger சாண்ட்விச் sandwich நூடுல்ஸ் noodles ஃப்ரைட்ரைஸ் friedrice ஃப்ரைஸ் fries சிப்ஸ் chips பாப்கார்ன் popcorn கேக் cake ஸ்வீட் sweet ஸ்வீட்ஸ் sweets சாக்லெட் chocolate ஐஸ்க்ரீம் icecream மில்க்ஷேக் milkshake ஜூஸ் juice கூல்டிரிங்க்ஸ் cooldrinks கூல்ட்ரிங்க் cooldrink சோடா soda வாட்டர் water பாட்டில் bottle டீ tea காஃபி coffee கிரீன்டீ greentea எக் egg ஆம்லெட் omelette ஆம்லேட் omelette சிக்கன் chicken மட்டன் mutton ஃபிஷ் fish ப்ரான் prawn பனீர் paneer மஷ்ரூம் mushroom சாலட் salad சூப் soup ஃப்ரூட்ஸ் fruits ஃப்ரூட் fruit ஆப்பிள் apple ஆரஞ்ச் orange க்ரேப்ஸ் grapes கேரட் carrot பீன்ஸ் beans கேபேஜ் cabbage டொமேட்டோ tomato ஆனியன் onion பொட்டேட்டோ potato ரெஸ்டாரன்ட் restaurant ஹோட்டல் hotel கேண்டீன் canteen மெஸ் mess பேக்கரி bakery கஃபே cafe மெனு menu பார்சல் parcel டேஸ்ட் taste டேஸ்டி tasty ஸ்பைசி spicy ஹெல்தி healthy ஜங்க் junk ஃபுட் food டயட் diet கலோரி calorie கலோரீஸ் calories ப்ரோட்டீன் protein சுகர் sugar சால்ட் salt ஆயில் oil குக் cook குக்கிங் cooking ரெசிபி recipe ஸ்டவ் stove குக்கர் cooker கேஸ் gas சிலிண்டர் cylinder ப்ளேட் plate கப் cup ஸ்பூன் spoon டிஃபன் tiffin டிஃபன்பாக்ஸ் tiffinbox லஞ்ச்பாக்ஸ் lunchbox
கிரிக்கெட் cricket ஃபுட்பால் football வாலிபால் volleyball பேஸ்கட்பால் basketball டென்னிஸ் tennis பேட்மிண்டன் badminton ஷட்டில் shuttle செஸ் chess கேரம் carrom கபடி kabaddi ஸ்விம்மிங் swimming சைக்கிளிங் cycling ஜாகிங் jogging ரன்னிங் running வாக் walk வாக்கிங் walking ஜிம் gym வொர்க்அவுட் workout எக்சர்சைஸ் exercise ஸ்ட்ரெச்சிங் stretching புஷ்அப் pushup புஷ்அப்ஸ் pushups ட்ரெட்மில் treadmill வெயிட் weight வெயிட்லாஸ் weightloss ஃபிட்னஸ் fitness ஃபிட் fit ட்ரெயினர் trainer கோச் coach ப்ராக்டீஸ் practice மேட்ச் match டோர்னமெண்ட் tournament டீம் team ப்ளேயர் player ஸ்கோர் score கோல் goal வின் win வின்னர் winner ஃபைனல் final ஸ்டேடியம் stadium கிரவுண்ட் ground பேட் bat ஷூஸ் shoes ஜெர்சி jersey ஐபிஎல் ipl வேர்ல்ட்கப் worldcup கேம் game கேம்ஸ் games வீடியோகேம் videogame பப்ஜி pubg ஸ்டெப்ஸ் steps கிலோமீட்டர் kilometer கிலோ kilo
ஹேப்பி happy சேட் sad அப்செட் upset டென்ஷன் tension ஸ்ட்ரெஸ் stress டிப்ரெஸ் depress டிப்ரஷன் depression ஆங்சைட்டி anxiety பயம் bayam ஃபீல் feel ஃபீலிங் feeling ஃபீலிங்ஸ் feelings மூட் mood போரிங் boring போர்டம் boredom டயர்ட் tired லோன்லி lonely எக்சைட்டட் excited எக்சைட்மென்ட் excitement சர்ப்ரைஸ் surprise ஷாக் shock கன்ஃபியூஸ் confuse கன்ஃப்யூஷன் confusion நெர்வஸ் nervous ரிலாக்ஸ் relax ரிலாக்ஸ்டு relaxed பீஸ் peace பீஸ்ஃபுல் peaceful கூல் cool ஆங்க்ரி angry ஹர்ட் hurt சாரி sorry தேங்க்ஸ் thanks தேங்க்யூ thankyou வெல்கம் welcome ப்ளீஸ் please ஓகே ok ஓக்கே okay ஃபைன் fine குட் good பேட் bad நைஸ் nice சூப்பர் super ஆசம் awesome செம்ம sema ஃபன் fun ஜாலி jolly ப்ரௌட் proud கான்ஃபிடன்ஸ் confidence கான்ஃபிடன்ட் confident மோட்டிவேஷன் motivation இன்ஸ்பிரேஷன் inspiration ஹோப் hope ட்ரஸ்ட் trust லவ் love க்ரஷ் crush ப்ரேக்அப் breakup மிஸ் miss கில்டி guilty ஜெலஸ் jealous ஈகோ ego ஃப்ரீ free பிஸி busy லேஸி lazy ஆக்டிவ் active எனர்ஜி energy பாசிட்டிவ் positive நெகட்டிவ் negative ப்ரஷர் pressure பேஷன்ஸ் patience
ஃபேமிலி family பேரன்ட்ஸ் parents மம்மி mummy டாடி daddy ஹஸ்பண்ட் husband வைஃப் wife பேபி baby கிட்ஸ் kids சன் son டாட்டர் daughter ப்ரதர் brother சிஸ்டர் sister அங்கிள் uncle ஆண்ட்டி aunty ஆண்டி aunty கசின் cousin ரிலேட்டிவ்ஸ் relatives நெய்பர் neighbour ஃப்ரெண்ட்ஷிப் friendship பெஸ்ட்ஃப்ரெண்ட் bestfriend கேர்ள்ஃப்ரெண்ட் girlfriend பாய்ஃப்ரெண்ட் boyfriend மேரேஜ் marriage வெட்டிங் wedding ரிசப்ஷன் reception என்கேஜ்மென்ட் engagement ஆனிவர்சரி anniversary பர்த்டே birthday பார்ட்டி party ஃபங்ஷன் function கெட்டுகெதர் gettogether கிஃப்ட் gift கிஃப்ட்ஸ் gifts சர்ப்ரைஸ் surprise கேக் cake ஃபோட்டோஷூட் photoshoot செலிப்ரேஷன் celebration ஃபெஸ்டிவல் festival ஹாலிடேஸ் holidays வெகேஷன் vacation லீவ் leave
ட்ராவல் travel டிராவல் travel ட்ரிப் trip டூர் tour ஜர்னி journey பஸ் bus ட்ரெயின் train ஃப்ளைட் flight ஏர்போர்ட் airport ஸ்டேஷன் station பஸ்ஸ்டாண்ட் busstand ஸ்டாப் stop பிளாட்பார்ம் platform டிக்கெட் ticket ரிசர்வேஷன் reservation புக்கிங் booking சீட் seat விண்டோ window பேக் bag லக்கேஜ் luggage சூட்கேஸ் suitcase பாஸ்போர்ட் passport விசா visa ஹோட்டல் hotel ரூம் room ரிசார்ட் resort லாட்ஜ் lodge செக்இன் checkin செக்அவுட் checkout டாக்சி taxi கேப் cab ஆட்டோ auto பைக் bike ஸ்கூட்டி scooty கார் car ட்ரைவ் drive ட்ரைவர் driver டிரைவர் driver பெட்ரோல் petrol டீசல் diesel பங்க் bunk டயர் tyre பஞ்சர் puncture சர்வீஸ் service ஹைவே highway ரோடு road ரோட் road சிக்னல் signal ஜாம் jam டிராஃபிக் traffic ப்ரிட்ஜ் bridge மெட்ரோ metro லோக்கல் local லாங் long ட்ரைவ் drive பீச் beach ஹில்ஸ் hills டெம்பிள் temple சர்ச் church மால் mall தியேட்டர் theatre தியேட்டர்ல theatrela பார்க் park ஜூ zoo மியூசியம் museum சிட்டி city டவுன் town வில்லேஜ் village மேப் map லொகேஷன் location அட்ரஸ் address ரூட் route லேட் late டைம் time ஏர்லி early ஆன்டைம் ontime வெயிட் wait வெயிட்டிங் waiting
டாக்டர் doctor டாக்டர்ஸ் doctors நர்ஸ் nurse ஹாஸ்பிட்டல் hospital ஹாஸ்பிடல் hospital க்ளினிக் clinic கிளினிக் clinic மெடிக்கல் medical ஃபார்மசி pharmacy மெடிசின் medicine மாத்திரை maathirai டேப்லெட் tablet டேப்லெட்ஸ் tablets சிரப் syrup இன்ஜெக்ஷன் injection ஊசி oosi ட்ரிப்ஸ் drips ஸ்கேன் scan எக்ஸ்ரே xray ப்ளட் blood ப்ளட்டெஸ்ட் bloodtest டெஸ்ட் test ரிப்போர்ட் report ரிப்போர்ட்ஸ் reports பிபி bp சுகர் sugar ப்ரஷர் pressure கொலஸ்ட்ரால் cholesterol தைராய்டு thyroid ஃபீவர் fever கோல்ட் cold காஃப் cough ஹெட்ஏக் headache ஸ்டமக் stomach பெயின் pain பேக்பெயின் backpain இன்ஃபெக்ஷன் infection அலர்ஜி allergy வைரஸ் virus கோவிட் covid கொரோனா corona வேக்சின் vaccine மாஸ்க் mask சானிடைசர் sanitizer ஆபரேஷன் operation சர்ஜரி surgery அட்மிட் admit டிஸ்சார்ஜ் discharge ஐசியூ icu ஆம்புலன்ஸ் ambulance எமர்ஜென்சி emergency செக்கப் checkup ஹெல்த் health ஹெல்த்செக்கப் healthcheckup டென்டிஸ்ட் dentist கண்ணாடி kannadi ஸ்லீப் sleep இன்சோம்னியா insomnia வெயிட் weight பீரியட்ஸ் periods ப்ரெக்னன்ட் pregnant டெலிவரி delivery பேபி baby ஹெல்தி healthy அன்ஹெல்தி unhealthy ரெஸ்ட் rest வீக்னஸ் weakness டிசைனர் designer
ஸ்கூல் school காலேஜ் college யுனிவர்சிட்டி university க்ளாஸ் class கிளாஸ் class க்ளாஸ்ரூம் classroom டீச்சர் teacher டீச்சர்ஸ் teachers ப்ரின்சிபல் principal ஸ்டூடண்ட் student ஸ்டூடண்ட்ஸ் students ஃப்ரெண்ட்ஸ் friends ஹோம்வொர்க் homework அசைன்மென்ட் assignment ப்ராஜெக்ட் project ரெக்கார்டு record நோட்ஸ் notes நோட் note புக் book புக்ஸ் books பென் pen பென்சில் pencil பேக் bag யூனிஃபார்ம் uniform எக்ஸாம் exam எக்ஸாம்ஸ் exams டெஸ்ட் test க்விஸ் quiz ரிசல்ட் result ரிசல்ட்ஸ் results மார்க் mark மார்க்ஸ் marks ரேங்க் rank ஃபெயில் fail அரியர் arrear அரியர்ஸ் arrears செமஸ்டர் semester செம் sem டியூஷன் tuition கோச்சிங் coaching ட்யூஷன் tuition ஃபீஸ் fees அட்மிஷன் admission சர்டிஃபிகேட் certificate டிகிரி degree இன்ஜினியரிங் engineering லேப் lab லைப்ரரி library கேம்பஸ் campus ப்ளேஸ்மென்ட் placement ஹாஸ்டல் hostel ஸ்டடி study ஸ்டடீஸ் studies ரிவிஷன் revision சிலபஸ் syllabus மேத்ஸ் maths சயின்ஸ் science இங்கிலீஷ் english ஹிஸ்டரி history ஃபிசிக்ஸ் physics கெமிஸ்ட்ரி chemistry பயாலஜி biology கம்ப்யூட்டர்சயின்ஸ் computerscience பிடிஎம் ptm ஆனுவல்டே annualday ஸ்போர்ட்ஸ்டே sportsday ஸ்போர்ட்ஸ் sports லீவ் leave பெல் bell இண்டர்வல் interval ப்ரேக் break வேன் van
டைம் time டே day டேஸ் days வீக் week வீக்கெண்ட் weekend வீக்எண்ட் weekend மந்த் month இயர் year மண்டே monday டியூஸ்டே tuesday வெட்னஸ்டே wednesday தர்ஸ்டே thursday ஃப்ரைடே friday சாட்டர்டே saturday சண்டே sunday மார்னிங் morning ஆஃப்டர்நூன் afternoon ஈவினிங் evening நைட் night மிட்நைட் midnight டுடே today டுமாரோ tomorrow எஸ்டர்டே yesterday ஹவர் hour ஹவர்ஸ் hours மினிட் minute மினிட்ஸ் minutes செகண்ட் second டேட் date டெட்லைன் deadline டைமிங் timing லேட்டு late சீக்கிரம் seekiram வீக்லி weekly டெய்லி daily மந்த்லி monthly ஜனவரி january ஃபிப்ரவரி february மார்ச் march ஏப்ரல் april மே may ஜூன் june ஜூலை july ஆகஸ்ட் august செப்டம்பர் september அக்டோபர் october நவம்பர் november டிசம்பர் december நியூஇயர் newyear க்ரிஸ்மஸ் christmas பொங்கல் pongal தீபாவளி deepavali
ஹோம் home ஹவுஸ் house ரூம் room பெட்ரூம் bedroom ஹால் hall கிச்சன் kitchen பாத்ரூம் bathroom டாய்லெட் toilet பால்கனி balcony டெரஸ் terrace கேட் gate டோர் door விண்டோ window டேபிள் table சோஃபா sofa பெட் bed பில்லோ pillow பெட்ஷீட் bedsheet கர்ட்டன் curtain ஃபேன் fan லைட் light பல்ப் bulb ஏசி ac கரண்ட் current பவர்கட் powercut வாட்டர் water டேங்க் tank பைப் pipe சோப் soap ஷாம்பு shampoo பேஸ்ட் paste ப்ரஷ் brush டவல் towel ஷவர் shower க்ளீனிங் cleaning வாஷிங் washing லாண்ட்ரி laundry அயர்ன் iron ட்ரெஸ் dress டிரெஸ் dress ஷர்ட் shirt டீஷர்ட் tshirt பேண்ட் pant ஜீன்ஸ் jeans சாரீ saree சுடிதார் chudithar ஜாக்கெட் jacket ஸ்வெட்டர் sweater ஷூ shoe செருப்பு seruppu வாட்ச் watch கண்ணாடி kannadi பர்ஸ் purse வாலட் wallet கீ key சாவி saavi ஷாப்பிங் shopping ஷாப் shop சூப்பர்மார்க்கெட் supermarket மார்க்கெட் market கடை kadai க்ரோசரி grocery லிஸ்ட் list பில் bill ரென்ட் rent ஓனர் owner ஹவுஸ்ஓனர் houseowner அப்பார்ட்மென்ட் apartment ஃப்ளாட் flat வாட்ச்மேன் watchman செக்யூரிட்டி security மெயிட் maid ப்ளம்பர் plumber எலக்ட்ரீஷியன் electrician பெயிண்ட் paint ரிப்பேர் repair சர்வீஸ் service
ப்ளான் plan ப்ளானிங் planning கோல் goal கோல்ஸ் goals டார்கெட் target ட்ரீம் dream லைஃப் life கேரியர் career ஃப்யூச்சர் future பாஸ்ட் past சான்ஸ் chance லக் luck லக்கி lucky ட்ரை try எஃபர்ட் effort ஹார்ட்வொர்க் hardwork சக்சஸ் success ஃபெயிலியர் failure ப்ராப்ளம் problem இஷ்யூ issue சொல்யூஷன் solution ஐடியா idea டிசைட் decide சேஞ்ச் change ஹேபிட் habit ஹேபிட்ஸ் habits ரொட்டீன் routine டிசிப்ளின் discipline ஃபோகஸ் focus டைரி diary ஜர்னல் journal ரைட்டிங் writing ரீடிங் reading ம்யூசிக் music சாங் song சாங்ஸ் songs மூவி movie மூவீஸ் movies ஃபிலிம் film வெப்சீரிஸ் webseries சீரிஸ் series எபிசோட் episode ஷோ show சீரியல் serial நியூஸ் news ஹீரோ hero ஹீரோயின் heroine ட்ரெய்லர் trailer டிக்கெட்ஸ் tickets கான்செர்ட் concert டான்ஸ் dance சிங்கிங் singing ட்ராயிங் drawing பெயிண்டிங் painting ஹாபி hobby கார்டன் garden ப்ளான்ட்ஸ் plants டாக் dog பப்பி puppy
மீட்டிங் meeting மீட்டிங்ஸ் meetings ஆஃபீஸ் office ஆபீஸ் office வொர்க் work வர்க் work வொர்க்ஃப்ரம்ஹோம் workfromhome ஃப்ரம் from ஹோம் home ரிமோட் remote ஹைப்ரிட் hybrid லீவ் leave பர்மிஷன் permission ஹாஃப்டே halfday ஃபுல்டே fullday ஓவர் over ஃபினிஷ் finish ஸ்டார்ட் start டன் done பெண்டிங் pending அர்ஜென்ட் urgent இம்பார்டன்ட் important சீரியஸ் serious சிம்பிள் simple ஈஸி easy டஃப் tough ஹார்ட் hard க்ளியர் clear க்ளோஸ் close ஓப்பன் open ஸ்டாப் stop ரெடி ready செட் set டீல் deal மேனேஜ் manage மேனேஜ்மென்ட் management லீடர் leader லீட் lead டீம்லீட் teamlead ப்ராசஸ் process ஸ்டெப் step லெவல் level ரோல் role பொசிஷன் position போஸ்ட் post இன்டர்வியூ interview செலக்ட் select செலக்ஷன் selection ரிஜெக்ட் reject அப்ரூவ் approve கன்ஃபர்ம் confirm கேன்சல் cancel போஸ்ட்போன் postpone ப்ரீபோன் prepone ரிஸ்க் risk சப்போர்ட் support ஹெல்ப் help இம்ப்ரஸ் impress இம்ப்ரூவ் improve டெவலப் develop டெவலப்பர் developer இன்ஜினியர் engineer டிசைன் design டிசைனர் designer அனலிஸ்ட் analyst கன்சல்டன்ட் consultant அக்கவுண்டன்ட் accountant லாயர் lawyer போலீஸ் police ஸ்டேஷனரி stationery
ஓகே ok யெஸ் yes நோ no ஷ்யூர் sure மே may பட் but ஆல்சோ also ஜஸ்ட் just ஒன்லி only ஃபுல் full எக்ஸ்ட்ரா extra டபுள் double சிங்கிள் single டோட்டல் total ஃபர்ஸ்ட் first லாஸ்ட் last நெக்ஸ்ட் next ஸ்பெஷல் special நார்மல் normal டிஃபரன்ட் different செம்ம sema வெரி very டூ too மச் much பிக் big ஸ்மால் small நியூ new ஓல்ட் old ஹாட் hot கோல்ட் cold ஹீட் heat ரெயின் rain சம்மர் summer விண்டர் winter க்ளைமேட் climate வெதர் weather
ஆபீஸ் office ஆஃபீஸ் office ஆபிஸ் office மீட்டிங் meeting டாக்டர் doctor பஸ் bus ப்ராஜெக்ட் project ப்ரொஜெக்ட் project வீக்கெண்ட் weekend போன் phone ஃபோன் phone டென்ஷன் tension லேப்டாப் laptop
காபி coffee காஃபி coffee டீ tea மூவி movie எக்ஸாம் exam ஜிம் gym ட்ரெயின் train டிரெயின் train லேட் late பர்த்டே birthday கேக் cake ஷாப்பிங் shopping ரிப்பேர் repair ட்ராஃபிக் traffic ட்ராபிக் traffic டிராபிக் traffic
டயர்ட் tired ப்ரெண்ட் friend ப்ரெண்ட்ஸ் friends ஃப்ரெண்ட் friend ஃப்ரெண்ட்ஸ் friends ஓகே ok சாரி sorry தேங்க்ஸ் thanks ப்ளீஸ் please ஸ்கூல் school காலேஜ் college க்ளாஸ் class கிளாஸ் class டீச்சர் teacher
ஸ்டூடண்ட் student ஹாஸ்பிடல் hospital மெசேஜ் message மொபைல் mobile சார்ஜ் charge சார்ஜர் charger வாட்ஸ்அப் whatsapp வீடியோ video போட்டோ photo ஃபோட்டோ photo செல்ஃபி selfie கார் car பைக் bike ஆட்டோ auto
டிக்கெட் ticket ஸ்டேஷன் station ஏர்போர்ட் airport ஃப்ளைட் flight ப்ளைட் flight ஹோட்டல் hotel ரூம் room பார்ட்டி party சிக்கன் chicken பிரியாணி biryani ஐஸ்கிரீம் icecream சாக்லேட் chocolate ஜூஸ் juice
வாக்கிங் walking ரன்னிங் running யோகா yoga டயட் diet ஹெல்த் health ஃபீவர் fever பீவர் fever மெடிசின் medicine டேப்லெட் tablet ஸ்ட்ரெஸ் stress ஹேப்பி happy போரிங் boring ஜாலி jolly சூப்பர் super
ஃபேமிலி family பேமிலி family லவ் love மேரேஜ் marriage வெட்டிங் wedding சேலரி salary லீவ் leave லீவு leave ஹாலிடே holiday வொர்க் work ஒர்க் work டார்கெட் target டெட்லைன் deadline கிளையன்ட் client
க்ளையண்ட் client மேனேஜர் manager டீம் team ஈமெயில் email மெயில் mail கம்ப்யூட்டர் computer இன்டர்வியூ interview ரிசல்ட் result மார்க் mark மார்க்ஸ் marks ஃபீஸ் fees பேங்க் bank கார்டு card பில் bill
ரெண்ட் rent ஷாப் shop மால் mall ஆர்டர் order டெலிவரி delivery பார்சல் parcel கிஃப்ட் gift டிரெஸ் dress ட்ரெஸ் dress ஷர்ட் shirt ஷூ shoe பேக் bag கிரிக்கெட் cricket மேட்ச் match கேம் game டிவி tv
சீரியல் serial நியூஸ் news ரெஸ்ட் rest டைம் time மார்னிங் morning ஈவினிங் evening நைட் night லஞ்ச் lunch டின்னர் dinner கிச்சன் kitchen க்ளீன் clean கிளீன் clean ப்ளான் plan பிளான் plan ஐடியா idea
ப்ராப்ளம் problem பிராப்ளம் problem சான்ஸ் chance ட்ரை try ஃபர்ஸ்ட் first லாஸ்ட் last நெக்ஸ்ட் next வீக் week மந்த் month லைட் light பவர் power கரண்ட் current ஃபேன் fan ஏசி ac மெஷின் machine லேப் lab
ரிப்போர்ட் report ப்ரசன்டேஷன் presentation பிரசன்டேஷன் presentation அப்பார்ட்மெண்ட் apartment பிளாட் flat ஃப்ளாட் flat லிஃப்ட் lift பார்க் park பீச் beach டூர் tour ட்ரிப் trip`,
  hi: `ऑफिस office ऑफ़िस office मीटिंग meeting डॉक्टर doctor प्रोजेक्ट project वीकेंड weekend फोन phone फ़ोन phone टेंशन tension लैपटॉप laptop कॉफी coffee कॉफ़ी coffee मूवी movie एग्जाम exam जिम gym
ट्रेन train बर्थडे birthday केक cake शॉपिंग shopping ट्रैफिक traffic ट्रैफ़िक traffic बॉस boss थैंक्स thanks सॉरी sorry ओके ok प्लीज please प्लीज़ please स्कूल school कॉलेज college क्लास class टीचर teacher
हॉस्पिटल hospital मैसेज message मोबाइल mobile वीडियो video फोटो photo बाइक bike टिकट ticket स्टेशन station होटल hotel पार्टी party टीम team मैनेजर manager सैलरी salary डेडलाइन deadline क्लाइंट client`,
  te: `ఆఫీసు office ఆఫీస్ office మీటింగ్ meeting డాక్టర్ doctor బస్సు bus బస్ bus ఫోన్ phone ప్రాజెక్ట్ project వీకెండ్ weekend టెన్షన్ tension`,
  kn: `ಆಫೀಸ್ office ಆಫೀಸು office ಮೀಟಿಂಗ್ meeting ಡಾಕ್ಟರ್ doctor ಬಸ್ bus ಫೋನ್ phone ಪ್ರಾಜೆಕ್ಟ್ project ಟೆನ್ಷನ್ tension`,
  ml: `ഓഫീസ് office മീറ്റിംഗ് meeting ഡോക്ടർ doctor ബസ് bus ഫോൺ phone പ്രോജക്ട് project ടെൻഷൻ tension`,
  bn: `অফিস office মিটিং meeting ফোন phone প্রজেক্ট project টেনশন tension`,
  gu: `ઓફિસ office મીટિંગ meeting ડૉક્ટર doctor ડોક્ટર doctor ફોન phone પ્રોજેક્ટ project ટેન્શન tension`,
  pa: `ਮੀਟਿੰਗ meeting ਡਾਕਟਰ doctor ਫ਼ੋਨ phone ਫੋਨ phone ਪ੍ਰੋਜੈਕਟ project ਟੈਨਸ਼ਨ tension`
};
// Tamil words people write their own way (the rules give thaaththaa, paatti, sithappaa, payam), by hand.
const NATIVE = { ta: 'தாத்தா thatha பாட்டி paati சித்தப்பா chithappa சித்தி chithi பெரியப்பா periyappa பெரியம்மா periyamma அத்தை athai மாமா maama மாமி maami அண்ணி anni தங்கச்சி thangachi ' +
  'பயம் bayam பயமா bayama பயமாக bayamaaga பயந்து bayandhu பயந்துட்டேன் bayandhutten பயமாயிருக்கு bayamaairukku பயப்படாதே bayappadaadhe சந்தோஷம் sandhosham சந்தோஷமா sandhoshama ' +
  'இட்லி idli தோசை dosai சப்பாத்தி chapathi பூரி poori வடை vadai சாம்பார் saambar ரசம் rasam ' +
  'பார்க்கும் paarkkum பார்க்க paarkka பார்க்கல paarkkala பார்க்கணும் paarkkanum பார்க்கலாம் paarkkalaam பார்க்கிறேன் paarkkiren பார்க்குறேன் paarkkuren பார்க்கவே paarkkave பார்க்காம paarkkaama' };
// The usual other spellings of an English word in Tamil letters: ஃப/ப, ீ/ி, டிர/ட்ர at the start, ண்ட/ன்ட, ோ/ொ.
function variants(w) {
  const out = new Set([w]), swaps = [[/ஃப/g, 'ப'], [/^([க-ஹ])ி(ர|ள|ல)/, '$1்$2'], [/^([க-ஹ])்(ர|ள|ல)/, '$1ி$2'], [/ீ/g, 'ி'], [/ண்ட/g, 'ன்ட'], [/ன்ட/g, 'ண்ட'], [/ோ/g, 'ொ'], [/^ப(?=[ாிீுூெேைொோ]?[க-ஹ])/, 'ஃப']];
  for (const [a, b] of swaps) for (const x of [...out]) { const y = x.replace(a, b); if (y !== x && out.size < 12) out.add(y); }
  return [...out];
}
function hand(l) {
  const out = [], seen = new Set(), t = EXTRA[l].split(/\s+/), n = (NATIVE[l] || '').split(/\s+/);
  for (let i = 0; i + 1 < n.length; i += 2) { out.push([n[i], n[i + 1], 0]); seen.add(n[i]); }
  for (let i = 0; i + 1 < t.length; i += 2) for (const w of l === 'ta' ? variants(t[i]) : [t[i]]) if (!seen.has(w)) { seen.add(w); out.push([w, t[i + 1], 1]); }
  return out;
}
// Without the sources (they are deleted after a build): the committed list gets the hand lists, the endings and the rules of latin.js as they are now.
async function refine() {
  const D = await latin();
  for (const l of pick(['ta'])) {
    const f = path.join(ROOT, 'data', 'latin', l + '.txt'), old = (await readFile(f, 'utf8')).split('\n'), head = old.filter(x => x[0] === '#'), out = new Map(), en = new Set();
    const h = hand(l); let dropped = 0, changed = 0;
    for (const [w, v, isEn] of h) { out.set(w, v); if (isEn) en.add(w); }
    for (const line of old) { if (!line || line[0] === '#' || line[0] === '~') continue; const k = line.indexOf(' '), w = line.slice(0, k); let v = line.slice(k + 1); if (out.has(w)) continue;
      if (v[0] === '=') { out.set(w, v.slice(1)); en.add(w); continue; }
      if (ENDS[l].split(' ').some(e => w.endsWith(e) && (en.has(w.slice(0, -e.length)) || en.has(w.slice(0, -e.length) + '்')))) { dropped++; continue; }   // an English word with an ending: latin.js puts it together
      const r = D.rules(w, l), b = sameWay(w, v, r); if ((SCHOLARLY[l] && SCHOLARLY[l].test(b)) || canon(b) === canon(r) || b === r) { dropped++; continue; } if (b !== v) changed++; out.set(w, b); }
    const txt = head.join('\n') + '\n~ ' + ENDS[l] + '\n' + [...out.keys()].sort().map(w => w + ' ' + (en.has(w) ? '=' : '') + out.get(w)).join('\n') + '\n';
    await writeFile(f, txt); console.log(l, out.size, 'words,', en.size, 'English,', h.length, 'by hand,', dropped, 'mined spellings dropped (the rules win),', changed, 'made the same way,', (gzipSync(txt).length / 1024).toFixed(0) + ' KB gzip');
  }
}
async function build() {
  const D = await latin(), EN = await english(); await mkdir(path.join(ROOT, 'data', 'latin'), { recursive: true });
  for (const l of pick(['ta', 'hi', 'te', 'kn', 'ml', 'bn', 'gu', 'pa'])) {
    const sets = l === 'hi' ? [['hi', 1], ['mr', .5]] : [[l, 1]], rules = w => D.rules(w, l), foreign = FOREIGN[l], out = new Map(), en = new Set(), score = new Map();
    for (const [w, v, isEn] of hand(l)) { out.set(w, v); if (isEn) en.add(w); score.set(w, 1e9); }
    const endings = ENDS[l].split(' ').filter(e => e.length > 1), inflected = w => endings.some(e => w.length > e.length + 2 && w.endsWith(e));   // an English word with an ending goes through the endings of latin.js
    for (const [x, wt] of sets) {
      const d = await data(x), all = new Set([...d.freq.keys()].filter(w => d.freq.get(w) > .05).concat([...d.dk.keys()])), rank = new Map([...d.freq].sort((a, b) => b[1] - a[1]).map(([w], i) => [w, i]));
      for (const w of all) {
        if (out.has(w) || !/^[ऀ-ൿ]+$/.test(w)) continue; const f = wt * ((d.freq.get(w) || 0) + (d.dk.has(w) ? .5 : 0)), r = rules(w);
        const e = !inflected(w) && loan(w, d, EN, rules, foreign(w)); if (e) { if (e !== r) { out.set(w, e); en.add(w); score.set(w, f * 4 + 1); } continue; }
        const dkv = d.dk.get(w); let b = '';
        if (dkv) { b = best(SCHOLARLY[l] ? new Map([...dkv].filter(([k]) => !SCHOLARLY[l].test(k))) : dkv); if (!b) continue; if ((dkv.get(r) || 0) * 2 >= dkv.get(b) || dkv.get(b) <= 2 && d.ak.has(w) && d.ak.get(w).has(r)) continue; if (dist(key(b), key(r)) > 1 || dist(b, r) > Math.max(2, r.length / 2)) continue; }   // a spelling of another word (Dakshina has some): not taken
        else if (d.ak.has(w)) { const akv = d.ak.get(w); b = best(SCHOLARLY[l] ? new Map([...akv].filter(([k]) => !SCHOLARLY[l].test(k))) : akv); if (!b) continue; if (akv.has(r) || f < .5 || dist(key(b), key(r)) > 1 || dist(b, r) > Math.max(2, r.length / 2)) continue; }
        if (b && l === 'ta') { if (rank.get(w) < 3000 && !(dkv && dkv.get(b)) && !(d.akSrc.get(w) && d.akSrc.get(w).get(b) && d.akSrc.get(w).get(b).size >= 2)) continue;   // a frequent word: only what people or two sources agree on
          b = sameWay(w, b, r); if (canon(b) === canon(r)) continue; }
        if (b && b !== r) { out.set(w, b); score.set(w, f); }
      }
    }
    const endList = ENDS[l].split(' '), VIR = String.fromCodePoint(0x900 + (['hi', 'bn', 'pa', 'gu', 'or', 'ta', 'te', 'kn', 'ml'].indexOf(l) << 7) + 0x4D);
    for (const w of [...out.keys()]) if (!en.has(w) && endList.some(e => w.endsWith(e) && (en.has(w.slice(0, -e.length)) || en.has(w.slice(0, -e.length) + VIR)))) out.delete(w);   // an English word with an ending: latin.js puts it together
    const head = `# Daylog latin word list (${l}), made by tools/latin-words.mjs from Aksharantar (AI4Bharat; CC0, CC BY 4.0), Dakshina (Google; CC BY-SA 4.0), FrequencyWords (Hermit Dave, OpenSubtitles; CC BY-SA 4.0) and everyday English words written by hand. This list: CC BY-SA 4.0.\n~ ${endList.join(' ')}\n`;
    const ranked = [...out.keys()].sort((a, b) => score.get(b) - score.get(a)), make = n => head + ranked.slice(0, n).sort().map(w => w + ' ' + (en.has(w) ? '=' : '') + out.get(w)).join('\n') + '\n';
    let lo = 0, hi = ranked.length; while (lo < hi) { const m = Math.ceil((lo + hi) / 2); if (gzipSync(make(m)).length <= 128000) lo = m; else hi = m - 1; }
    const txt = make(lo); await writeFile(path.join(ROOT, 'data', 'latin', l + '.txt'), txt);
    console.log(l, lo, 'of', ranked.length, 'words,', [...en].filter(w => ranked.indexOf(w) < lo).length, 'English,', endList.length, 'endings,', (Buffer.byteLength(txt) / 1024).toFixed(0) + ' KB,', (gzipSync(txt).length / 1024).toFixed(0) + ' KB gzip');
  }
}
const latin = async () => { await import(new URL('../latin.js', import.meta.url).href); return globalThis.DaylogLatin; };
// Rules only: which choice of letters fits people's spellings best (train and dev words), one choice at a time, twice over.
async function tune() {
  const D = await latin(), GRID = { aa: ['aa', 'a'], ee: ['ee', 'i'], oo: ['oo', 'u'], E: ['e', 'ee'], O: ['o', 'oo'] },
    X = { ta: { td: ['d', 't'], pb: [0, 1], cch: [0, 1, 2], tth: [0, 1, 2], kg: ['g', 'k'], vdh: ['dh', 'th'], sch: ['s', 'ch'] }, bn: { inh: ['o', 'a'], drop: [2, 1, 0], chh: ['chh', 'ch'], ph: ['f', 'ph'], cb: ['n', ''] } };
  for (const l of pick(LANGS)) {
    const d = await data(l), words = [...d.dk].map(([w, m]) => [w, m]), g = Object.assign({}, GRID, X[l] || (l === 'ta' ? {} : { ph: ['ph', 'f'], chh: ['chh', 'ch'], cb: ['n', ''], drop: [1, 0] }));
    if (['te', 'kn', 'ml'].includes(l)) delete g.drop;
    const acc = o => words.reduce((s, [w, m]) => s + (m.has(D.rules(w, l === 'mr' ? 'hi' : l, o)) ? 1 : 0), 0) / words.length, o = {};
    for (let pass = 0; pass < 2; pass++) for (const k of Object.keys(g)) { let bv = -1, bx; for (const x of g[k]) { const a = acc(Object.assign({}, o, { [k]: x })); if (a > bv) { bv = a; bx = x; } } o[k] = bx; }
    console.log(l, words.length, 'words', (acc(o) * 100).toFixed(1) + '%', 'now ' + (acc({}) * 100).toFixed(1) + '%', JSON.stringify(o));
  }
}
// Held-out words: share equal to one of the spellings people gave, and letters wrong (edits to the nearest spelling, per letter of it).
async function evaluate() {
  const D = await latin(), rows = [];
  for (const l of pick(LANGS)) {
    const ll = l === 'mr' ? 'hi' : l, f = path.join(ROOT, 'data', 'latin', ll + '.txt'), list = existsSync(f) ? await readFile(f, 'utf8') : null, d = await data(l);
    for (const [name, test] of [['Dakshina', d.dkTest], ['Aksharantar', d.akTest]]) {
      if (!test.size) continue; const r = { l, name, n: test.size };
      for (const [k, li] of [['rules', null], ['lists', list]]) { let ok = 0, ed = 0, ch = 0, wo = 0, wa = 0; for (const [w, m] of test) { const o = D.word(w, ll, li), f = 1 + (d.freq.get(w) || 0); wa += f; if (m.has(o)) { ok++; wo += f; } let b = 1e9, bl = 1; for (const x of m.keys()) { const e = dist(o, x); if (e < b) { b = e; bl = x.length; } } ed += b; ch += bl; } r[k] = [(100 * ok / test.size).toFixed(1), (100 * ed / ch).toFixed(1), (100 * wo / wa).toFixed(1)]; }
      rows.push(r); console.log(`| ${l} | ${name} | ${r.n} | ${r.rules[0]}% | ${r.rules[1]}% | ${r.rules[2]}% | ${r.lists[0]}% | ${r.lists[1]}% | ${r.lists[2]}% |`);
    }
  }
}

const stage = process.argv[2];
if (stage === 'fetch') { await mkdir(W, { recursive: true }); await fetchSubtitles(); await fetchDakshina(); for (const l of LANGS) await fetchAksharantar(l); console.log('fetched into ' + W); }
else if (stage === 'dakshina') await fetchDakshina();
else if (stage === 'build') await build();
else if (stage === 'refine') await refine();
else if (stage === 'tune') await tune();
else if (stage === 'eval') await evaluate();
else { console.error('node tools/latin-words.mjs fetch|tune|build|eval'); process.exit(2); }
