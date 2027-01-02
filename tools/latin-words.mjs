// The word lists of latin.js (data/latin/<lang>.txt): the most frequent words whose usual spelling in English letters is not what the rules give.
//   node tools/latin-words.mjs fetch     downloads the sources into $LATIN_DATA (default /private/tmp/latin-data), keeps only what is needed
//   node tools/latin-words.mjs build     writes data/latin/*.txt from what fetch kept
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
  for (const [w, r, src] of await lines(path.join(W, 'ak', `${l}.tsv`))) { add(ak, w, r, SRC_W[src] || 1); if (src !== 'IndicCorp') { let x = akSrc.get(w); if (!x) akSrc.set(w, x = new Map()); x.set(r, src); } }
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
  const votes = new Map(), dkv = d.dk.get(w), akv = d.ak.get(w), src = d.akSrc.get(w), r0 = rules(w), k0 = key(r0); let dkAll = 0, dkEn = 0, direct = 0;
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
const SCHOLARLY = { ta: /ae|oa|chch|ngk|ngg|nthth|ndhdh/ };
// Endings written onto an English word (ஆபீஸுக்கு, ఆఫీసుకి): the grammar, by hand. A vowel sign first means the word's last consonant takes it.
const ENDS = {
  ta: 'ுக்கு க்கு ல ுல ில் ில ை யை ைய ோட யோட ோடு ுடன் ும் யும் லயும் ுலயும் ா ே ுக்காக க்காக ல்ல ுக்குள்ள க்குள்ள ிலிருந்து ுலேருந்து லேருந்து கள் களை களில் களுக்கு ுக்கும் க்கும் லதான் ுலதான் யில் ுங்க ிங் ால',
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
  ta: `ஆபீஸ் office ஆஃபீஸ் office ஆபிஸ் office மீட்டிங் meeting டாக்டர் doctor பஸ் bus ப்ராஜெக்ட் project ப்ரொஜெக்ட் project வீக்கெண்ட் weekend போன் phone ஃபோன் phone டென்ஷன் tension லேப்டாப் laptop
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
async function build() {
  const D = await latin(), EN = await english(); await mkdir(path.join(ROOT, 'data', 'latin'), { recursive: true });
  for (const l of pick(['ta', 'hi', 'te', 'kn', 'ml', 'bn', 'gu', 'pa'])) {
    const sets = l === 'hi' ? [['hi', 1], ['mr', .5]] : [[l, 1]], rules = w => D.rules(w, l), foreign = FOREIGN[l], out = new Map(), en = new Set(), score = new Map();
    { const d = await data(l), t = EXTRA[l].split(/\s+/); for (let i = 0; i + 1 < t.length; i += 2) { out.set(t[i], t[i + 1]); en.add(t[i]); score.set(t[i], 1e9); } }
    const endings = ENDS[l].split(' ').filter(e => e.length > 1), inflected = w => endings.some(e => w.length > e.length + 2 && w.endsWith(e));   // an English word with an ending goes through the endings of latin.js
    for (const [x, wt] of sets) {
      const d = await data(x), all = new Set([...d.freq.keys()].filter(w => d.freq.get(w) > .05).concat([...d.dk.keys()]));
      for (const w of all) {
        if (out.has(w) || !/^[ऀ-ൿ]+$/.test(w)) continue; const f = wt * ((d.freq.get(w) || 0) + (d.dk.has(w) ? .5 : 0)), r = rules(w);
        const e = !inflected(w) && loan(w, d, EN, rules, foreign(w)); if (e) { if (e !== r) { out.set(w, e); en.add(w); score.set(w, f * 4 + 1); } continue; }
        const dkv = d.dk.get(w); let b = '';
        if (dkv) { b = best(SCHOLARLY[l] ? new Map([...dkv].filter(([k]) => !SCHOLARLY[l].test(k))) : dkv); if (!b) continue; if ((dkv.get(r) || 0) * 2 >= dkv.get(b) || dkv.get(b) <= 2 && d.ak.has(w) && d.ak.get(w).has(r)) continue; if (dist(key(b), key(r)) > 1 || dist(b, r) > Math.max(2, r.length / 2)) continue; }   // a spelling of another word (Dakshina has some): not taken
        else if (d.ak.has(w)) { const akv = d.ak.get(w); b = best(SCHOLARLY[l] ? new Map([...akv].filter(([k]) => !SCHOLARLY[l].test(k))) : akv); if (!b) continue; if (akv.has(r) || f < .5 || dist(key(b), key(r)) > 1 || dist(b, r) > Math.max(2, r.length / 2)) continue; }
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
else if (stage === 'tune') await tune();
else if (stage === 'eval') await evaluate();
else { console.error('node tools/latin-words.mjs fetch|tune|build|eval'); process.exit(2); }
