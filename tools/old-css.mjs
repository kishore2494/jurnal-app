// Writes old.css and old-gap.css: the parts of our styles that old browsers cannot read, said in words they know. node tools/old-css.mjs [--check]
//   old.css      inset (Chrome 87) as top/right/bottom/left; env() (69), min(), max(), clamp() (79) as one plain value
//   old-gap.css  gap between flex children (Chrome 84) as margins
// index.html loads them before styles.css and only in such a browser (old.js), so whatever styles.css says about a side or a margin wins.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import path from 'node:path';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = f => readFileSync(path.join(root, f), 'utf8'), check = process.argv.includes('--check');
const FILES = ['styles.css', 'compass.css', 'food.css', 'hidden.css', 'mirror.css', 'rings.css', 'week.css'], src = FILES.map(read); src.unshift(...[...read('index.html').matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).filter(x => !x.includes('.nojs')));
function split(s, c) { const r = []; let d = 0, q = '', a = 0; for (let i = 0; i < s.length; i++) { const x = s[i]; if (q) { if (x === q) q = ''; } else if (x === '"' || x === "'") q = x; else if (x === '(' || x === '[') d++; else if (x === ')' || x === ']') d--; else if (x === c && !d) { r.push(s.slice(a, i)); a = i + 1; } } r.push(s.slice(a)); return r.map(x => x.trim()).filter(Boolean); }
function rules(s, at, out) { let i = 0; while (i < s.length) { const o = s.indexOf('{', i); if (o < 0) break; let d = 1, j = o + 1; while (j < s.length && d) { if (s[j] === '{') d++; else if (s[j] === '}') d--; j++; } const head = s.slice(i, o).split(';').pop().trim(), body = s.slice(o + 1, j - 1); i = j;
  if (/^@(media|supports)/.test(head)) { if (!/^@supports/.test(head)) rules(body, at.concat(head), out); } else if (!head.startsWith('@')) out.push([at, head, body]); } return out; }
/* env(), min(), max(), clamp() in old words: no safe area, and the part that follows the width of the phone */
function plainer(v) { const m = /(^|[^a-z-])(env|min|max|clamp)\(/.exec(v); if (!m) return v; const a = m.index + m[1].length, o = a + m[2].length; let d = 0, j = o; do { if (v[j] === '(') d++; else if (v[j] === ')') d--; j++; } while (d && j < v.length);
  const x = split(v.slice(o + 1, j - 1), ','), pick = m[2] === 'env' ? x[1] || '0px' : m[2] === 'clamp' ? x[1] : m[2] === 'min' ? x.find(y => /v[wh]|%/.test(y) && y !== '100%') || x.find(y => y !== '100%') : x.find(y => !/calc/.test(y)) || x[0]; return plainer(v.slice(0, a) + pick + v.slice(j)); }
const inset = [], gap = [];
for (const s of src) for (const [at, head, body] of rules(s.replace(/\/\*[\s\S]*?\*\//g, ''), [], [])) {
  const d = {}; for (const x of split(body, ';')) { const k = x.indexOf(':'); d[x.slice(0, k).trim()] = x.slice(k + 1).trim(); }
  const sel = split(head, ',').filter(x => !/:(where|is|has)\(|:focus-visible|::backdrop/.test(x)); if (!sel.length) continue; const put = (to, sl, t) => to.push(at.reduceRight((b, a) => `${a}{${b}}`, `${sl.join(',')}{${t}}`));
  if (d.inset) { const imp = /!important/.test(d.inset) ? '!important' : '', v = split(d.inset.replace('!important', ''), ' '), [t, r = t, b = t, l = r] = v; put(inset, sel, `top:${t}${imp};right:${r}${imp};bottom:${b}${imp};left:${l}${imp}`); }
  const old = Object.entries(d).filter(([k, v]) => /(^|[^a-z-])(env|min|max|clamp)\(/.test(v) && !/gradient|color-mix|url\(/.test(v) && !(d.inset && k === 'inset')); const own = old.filter(([k]) => k.startsWith('--')), other = old.filter(([k]) => !k.startsWith('--'));
  if (other.length) put(inset, sel, other.map(([k, v]) => `${k}:${plainer(v)}`).join(';')); if (own.length) put(gap, sel, own.map(([k, v]) => `${k}:${plainer(v)}!important`).join(';'));   // a browser keeps an own property it cannot read, so this one has to win
  const g = d.gap || d['column-gap']; if (g && /^(inline-)?flex/.test(d.display || '') && !/^0/.test(g)) { const v = split(g, ' '), row = v[0], col = v[1] || v[0], plain = sel.filter(x => !/::/.test(x)); if (!plain.length) continue;
    if (/^column/.test(d['flex-direction'] || d['flex-flow'] || '')) put(gap, plain.map(x => x + '>*+*'), `margin-top:${row}`);
    else if (/wrap/.test(d['flex-wrap'] || d['flex-flow'] || '') && d['flex-wrap'] !== 'nowrap') put(gap, plain.map(x => x + '>*'), `margin-right:${col};margin-bottom:${row}`);
    else put(gap, plain.map(x => x + '>*+*'), `margin-left:${col}`); }
}
const head = t => `/* Made by tools/old-css.mjs out of our style files, do not change by hand. ${t} */\n`; let bad = 0;
for (const [f, t] of [['old.css', head('Only for browsers before Chrome 87: inset, env(), min(), max(), clamp().') + inset.join('\n') + '\n'], ['old-gap.css', head('Only for browsers before Chrome 84: gap in flex boxes.') + gap.join('\n') + '\n']]) { const p = path.join(root, f), same = existsSync(p) && readFileSync(p, 'utf8') === t; if (check && !same) { console.log(f + ' is not up to date: node tools/old-css.mjs'); bad = 1; } if (!check) writeFileSync(p, t); console.log(f, (t.length / 1024).toFixed(1) + ' KB', same ? 'same' : 'changed'); }
process.exit(bad);
