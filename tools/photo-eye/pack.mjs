// node tools/photo-eye/pack.mjs <eye.bin> <folder> <id>: the file in pieces of 4 MB and food.json, as food.js asks for them (they go to the daylog-models page)
import { createHash } from 'node:crypto'; import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import path from 'node:path';
const [, , src, dir, id] = process.argv, b = readFileSync(src), P = 4e6, parts = []; if (b.toString('latin1', 0, 4) !== 'DFM1' || !/^[\w-]+$/.test(id || '')) throw new Error('usage: pack.mjs <eye.bin> <folder> <id>'); mkdirSync(dir, { recursive: true });
for (let i = 0; i * P < b.length; i++) { const p = b.subarray(i * P, (i + 1) * P); writeFileSync(path.join(dir, `food-${id}.bin.${i}`), p); parts.push([p.length, createHash('sha256').update(p).digest('hex')]); }
writeFileSync(path.join(dir, 'food.json'), JSON.stringify({ api: 1, eye: { id, sees: 'siglip2-b32-256', file: `food-${id}.bin`, parts } })); console.log(parts.length, 'pieces', b.length, 'bytes');
