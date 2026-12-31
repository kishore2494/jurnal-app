/* A prepared backup file from a stranger may not run anything in Daylog: neither a script it brings along, nor HTML hidden in a name, an id or a colour.
   node tests/inject-flow.mjs [chromium|firefox|webkit] · PLAYWRIGHT=<path to playwright> */
import http from 'node:http'; import { readFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), KIND = process.argv[2] || 'chromium';
const pw = await import(process.env.PLAYWRIGHT || 'playwright'), engine = (pw.default || pw)[KIND] || pw[KIND];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); try { const b = readFileSync(f); r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
let bad = 0; const ok = (n, v, x) => { console.log((v ? 'ok   ' : 'FAIL ') + n + (v ? '' : '  ' + JSON.stringify(x || '').slice(0, 900))); if (!v) bad++; };
const b = await engine.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), p = await c.newPage();
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await p.waitForFunction(() => typeof WHATS_NEW !== 'undefined' && typeof RENDER !== 'undefined');

/* 1. The page itself: only script files run (index.html, Content-Security-Policy) */
const r = await p.evaluate(async () => {
  const box = document.createElement('div'), said = []; document.addEventListener('securitypolicyviolation', e => said.push(e.violatedDirective)); window.__in = [];
  box.innerHTML = `<img src="data:," onerror="__in.push('img')"><iframe srcdoc="<script>parent.__in.push('frame')<\/script>"></iframe><a href="javascript:__in.push('link')">x</a><svg onload="__in.push('svg')"></svg><button onclick="__in.push('button')">x</button>`;
  document.body.appendChild(box); box.querySelector('a').click(); box.querySelector('button').click();
  const s = document.createElement('script'); s.textContent = "__in.push('script')"; box.appendChild(s);
  const d = document.createElement('script'); d.src = "data:text/javascript,__in.push('data')"; box.appendChild(d);
  await new Promise(r => setTimeout(r, 900)); box.remove(); return { ran: window.__in, said };
});
ok('HTML that got in as text runs no script, in no form', r.ran.length === 0 && r.said.length >= 4, r);
await b.close(); srv.close(); console.log(bad ? bad + ' FAILED' : 'ALL OK'); process.exit(bad ? 1 : 0);
