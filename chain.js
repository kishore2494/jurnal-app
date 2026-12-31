const fs = require('fs'), E = require('./photo-eye.js'), [, , I, O] = process.argv;
(async () => { const b = fs.readFileSync('eye.bin'), e = await E.load(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), p = fs.readFileSync(I), S = 256, n = p.length / (S * S * 3), out = [], t0 = Date.now(); console.log(e.core, 'pictures', n);
  for (let i = 0; i < n; i++) { const a = new Uint8Array(S * S * 4); for (let k = 0; k < S * S; k++) for (let c = 0; c < 3; c++) a[k * 4 + c] = p[(i * S * S + k) * 3 + c];
    const s = e.near(e.see(a)), f = e.names.map((x, j) => [x, s[j]]).sort((x, y) => y[1] - x[1]); let no = -1; for (let j = e.foods; j < s.length; j++) no = Math.max(no, s[j]); out.push({ top: f.slice(0, 12).map(x => x[0]), none: no > f[0][1] || f[0][1] < .08 }); }
  console.log(I, Math.round((Date.now() - t0) / n), 'ms a picture'); fs.writeFileSync(O, JSON.stringify(out)); })();
