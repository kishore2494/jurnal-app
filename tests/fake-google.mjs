// A strict pretend Google (Drive v3 + Sheets v4 + the sign-in script) shared by several browser contexts.
// It refuses what the docs do not allow, so a wrong request shows up here and not on a real account.
// Used by tests/drive-flow.mjs. Facts it is built on: "LLM wiki from karpathy/drive-sync-plan.md".
// It is a real web server on another port (= another origin), so the browser's own CORS, 308 and Range rules are tested too.
// The test's app server swaps the two Google addresses in drive.js for this one (see `swap`).
import http from 'node:http';
import { gunzipSync } from 'node:zlib';
export const G = { files: new Map(), n: 0, calls: [], bad: [], fail: null, valid: new Set(), pass: 0, signin: 'ok', sheets: new Map(), clock: 0, ids: new Set(), sessions: new Map(), quota: { limit: '16106127360', usage: '1000000' }, hideRange: false, part: null, slow: 0, email: 'test@example.com' };
const J = (route, status, body) => route.fulfill({ status, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: JSON.stringify(body) });
const sameId = id => { if (!id) return; if (!G.ids.has(id)) throw 'an id Google did not hand out'; if (G.files.has(id)) throw [409, 'fileIdInUse']; };
const E = (route, status, reason, message) => { if (status >= 400 && status !== 401 && status !== 404 && !G.expected) G.bad.push(status + ' ' + reason + ' ' + (message || '')); return J(route, status, { error: { code: status, message, status: reason, errors: [{ reason, message }] } }); };
const pick = (f, fields) => { const o = {}; fields.split(',').forEach(k => { k = k.trim(); if (f[k] !== undefined) o[k] = f[k]; }); return o; };
const now = () => new Date(Date.parse('2026-12-26T00:00:00Z') + 1000 * ++G.clock).toISOString();
function make(meta, content) { const id = meta.id || 'g' + (++G.n) + 'x'; const f = { size: content ? String(content.length) : undefined, id, name: meta.name, mimeType: meta.mimeType || 'application/octet-stream', properties: meta.properties || {}, parents: meta.parents || ['root'], createdTime: now(), trashed: false, content, description: meta.description, webViewLink: 'https://example.invalid/' + id };
  if (f.mimeType.endsWith('spreadsheet')) G.sheets.set(id, [{ sheetId: 0, title: 'Sheet1', gridProperties: { rowCount: 1000, columnCount: 26 }, cells: [] }]); G.files.set(id, f); return f; }
const props = p => { const k = Object.entries(p || {}); if (k.length > 30) throw 'more than 30 properties'; k.forEach(([a, b]) => { if (Buffer.byteLength(a + b) > 124) throw 'property over 124 bytes: ' + a; if (typeof b !== 'string') throw 'property not a string: ' + a; }); };
const binned = f => f.trashed || (f.parents || []).some(p => G.files.get(p) && binned(G.files.get(p)));
export async function google(ctx) {
  await ctx.route('https://accounts.google.com/gsi/client', r => r.fulfill({ contentType: 'text/javascript', body: `window.google={accounts:{oauth2:{hasGrantedAllScopes:(r,s)=>String(r.scope).split(' ').includes(s),initTokenClient:c=>({requestAccessToken:()=>{ if(!c.client_id||c.scope!=='https://www.googleapis.com/auth/drive.file') throw Error('bad client'); fetch('https://signin.invalid/token').then(r=>r.json()).then(r=>{ if(r.type) c.error_callback(r); else c.callback(r); }); }})}}};` }));
  await ctx.route('https://signin.invalid/**', r => { if (G.signin === 'ok') { const t = 'tok' + (++G.pass); G.valid.add(t); return J(r, 200, { access_token: t, expires_in: 3599, scope: 'https://www.googleapis.com/auth/drive.file', token_type: 'Bearer' }); }
    return J(r, 200, G.signin === 'closed' ? { type: 'popup_closed' } : { error: 'access_denied' }); });
}
let base = '';
export const swap = js => js.replaceAll("'https://www.googleapis.com/drive", `'${base}/www/drive`).replaceAll("'https://www.googleapis.com/upload", `'${base}/www/upload`).replaceAll("'https://sheets.googleapis.com", `'${base}/sheets`);
/* Node's request and reply, in the shape the handler below uses. Every reply closes its connection: on a kept-open one the
   browser may silently send a failed request again. */
export async function listen() {
  const srv = http.createServer((q, r) => { const b = []; q.on('data', c => b.push(c)); q.on('end', () => {
    const [, host, path] = /^\/(www|sheets)(\/.*)$/.exec(q.url) || [], body = Buffer.concat(b); if (!host) { r.writeHead(404); return r.end(); }
    const route = {
      request: () => ({ url: () => `https://${host}.googleapis.com${path}`, method: () => q.method, headers: () => q.headers, postData: () => body.toString(), postDataBuffer: () => body }),
      abort: () => q.socket.destroy(),
      fulfill: async o => { if (G.slow) await new Promise(f => setTimeout(f, G.slow)); const h = { ...o.headers, connection: 'close', 'content-length': Buffer.byteLength(o.body || '') }; if (o.contentType) h['content-type'] = o.contentType; r.writeHead(o.status, h); r.end(o.body || ''); },
    };
    handle(route).catch(e => { G.bad.push('the pretend Google broke: ' + (e && e.stack || e)); r.destroy(); });
  }); });
  await new Promise(f => srv.listen(0, '127.0.0.1', f)); base = `http://127.0.0.1:${srv.address().port}`; return srv;
}
async function handle(route) {
    const q = route.request(), u = new URL(q.url()), m = q.method(); if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': q.headers()['access-control-request-headers'] || '*', 'access-control-allow-methods': 'GET, POST, PATCH, PUT' } });
    if (m === 'PUT') return put(route, q, u);   // the session address is the pass
    G.calls.push(m + ' ' + u.host.split('.')[0] + u.pathname.replace(/g\d+x/, 'ID'));
    if (!G.valid.has((q.headers().authorization || '').replace('Bearer ', ''))) return E(route, 401, 'authError', 'Invalid Credentials');
    if (G.fail) { const f = G.fail(m, u); if (f === 'net') return route.abort('internetdisconnected'); if (f) return E(route, f[0], f[1], 'made to fail'); }
    try {
      if (u.host.startsWith('sheets')) {
        const id = u.pathname.split('/')[3].split(':')[0], f = G.files.get(id), sh = G.sheets.get(id); if (!f || binned(f) || !sh) return E(route, 404, 'NOT_FOUND', 'Requested entity was not found.');
        if (m === 'GET') return J(route, 200, { sheets: sh.map(s => ({ properties: { sheetId: s.sheetId, title: s.title } })) });
        const w = JSON.parse(JSON.stringify(sh)), get = i => { const s = w.find(x => x.sheetId === i); if (!s) throw 'No sheet with id: ' + i; return s; };
        for (const r of JSON.parse(q.postData()).requests) { const [k, v] = Object.entries(r)[0]; if (Object.keys(r).length !== 1) throw 'one request each';
          if (k === 'addSheet') { const p = v.properties; if (w.some(x => x.sheetId === p.sheetId)) throw 'sheetId exists'; if (w.some(x => x.title === p.title)) throw `A sheet with the name "${p.title}" already exists.`; if (p.gridProperties.frozenRowCount >= p.gridProperties.rowCount) throw 'cannot freeze all rows'; w.push({ ...p, cells: [] }); }
          else if (k === 'updateSheetProperties') { const s = get(v.properties.sheetId); if (v.fields !== 'gridProperties(rowCount,columnCount,frozenRowCount)') throw 'fields ' + v.fields; if (v.properties.gridProperties.frozenRowCount >= v.properties.gridProperties.rowCount) throw 'cannot freeze all rows'; Object.assign(s.gridProperties, v.properties.gridProperties); s.cells = s.cells.slice(0, s.gridProperties.rowCount).map(r => r.slice(0, s.gridProperties.columnCount)); }
          else if (k === 'updateCells') { const s = get(v.start.sheetId); if (v.fields !== 'userEnteredValue') throw 'fields'; if (v.rows.length > s.gridProperties.rowCount) throw 'Attempting to write row beyond the grid'; v.rows.forEach((r, i) => { if (r.values.length > s.gridProperties.columnCount) throw 'column beyond the grid'; s.cells[i] = r.values.map(c => { const e = c.userEnteredValue; if (!e) return ''; const [t, x] = Object.entries(e)[0]; if (t === 'stringValue' && (typeof x !== 'string' || x.length > 50000)) throw 'bad string'; if (t === 'numberValue' && typeof x !== 'number') throw 'bad number'; if (!['stringValue', 'numberValue'].includes(t)) throw 'bad value ' + t; return x; }); }); }
          else if (k === 'deleteSheet') { get(v.sheetId); if (w.length === 1) throw 'You can\'t remove all the sheets in a document.'; w.splice(w.findIndex(x => x.sheetId === v.sheetId), 1); }
          else if (k === 'repeatCell') get(v.range.sheetId); else throw 'unknown request ' + k; }
        G.sheets.set(id, w); return J(route, 200, { spreadsheetId: id, replies: [] });
      }
      const up = u.pathname.startsWith('/upload/'), id = (u.pathname.match(/files\/([^/]+)$/) || [])[1], fields = u.searchParams.get('fields') || 'id,name,mimeType';
      if (u.pathname.endsWith('/about')) return J(route, 200, { user: { emailAddress: G.email }, storageQuota: G.quota });
      if (u.pathname.endsWith('/files/generateIds')) { const ids = Array.from({ length: Math.min(1000, +u.searchParams.get('count') || 10) }, () => 'g' + (++G.n) + 'x'); ids.forEach(i => G.ids.add(i)); return J(route, 200, { ids, space: 'drive' }); }
      if (id && (!G.files.has(id))) return E(route, 404, 'notFound', 'File not found');
      if (m === 'GET' && !id) {
        const s = u.searchParams.get('q'), kinds = [...s.matchAll(/properties has \{ key='dl' and value='(\w+)' \}/g)].map(x => x[1]); if (!/^trashed=false and \(.*\)$/.test(s) || !kinds.length) throw 'q not understood: ' + s;
        const f0 = (fields.match(/files\((.*)\)/) || [])[1]; return J(route, 200, { files: [...G.files.values()].filter(f => !binned(f) && kinds.includes(f.properties.dl)).map(f => pick(f, f0)) });
      }
      if (m === 'GET') { const f = G.files.get(id); if (u.searchParams.get('alt') !== 'media') return J(route, 200, pick(f, fields)); const g = /^bytes=(\d+)-(\d+)$/.exec(q.headers().range || ''); if (g) { const b = f.content.subarray(+g[1], +g[2] + 1); return route.fulfill({ status: 206, headers: { 'access-control-allow-origin': '*', 'content-range': `bytes ${g[1]}-${+g[1] + b.length - 1}/${f.content.length}` }, contentType: f.mimeType, body: b }); }
        return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: f.mimeType, body: f.content }); }
      if (up && u.searchParams.get('uploadType') === 'resumable') {
        const meta = JSON.parse(q.postData()), h = q.headers(), size = +h['x-upload-content-length']; props(meta.properties); sameId(meta.id); (meta.parents || []).forEach(p => { if (!G.files.has(p)) throw ['404']; }); if (!(size > 0) || !h['x-upload-content-type']) throw 'resumable headers';
        const sid = 's' + (G.sessions.size + 1); G.sessions.set(sid, { meta, size, got: Buffer.alloc(0), type: h['x-upload-content-type'] });
        return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'Location', location: `${base}/www/upload/drive/v3/files?uploadType=resumable&upload_id=${sid}` }, body: '' });
      }
      let meta, content;
      if (up) { if (u.searchParams.get('uploadType') !== 'multipart') throw 'uploadType'; const b = (q.headers()['content-type'].match(/^multipart\/related; boundary=(\S+)$/) || [])[1]; const raw = q.postDataBuffer(), sep = Buffer.from('--' + b); const cuts = []; for (let i = raw.indexOf(sep); i >= 0; i = raw.indexOf(sep, i + 1)) cuts.push(i); if (cuts.length !== 3 || raw.length > 5 * 1024 * 1024) throw 'multipart body';
        const part = i => { const p = raw.subarray(cuts[i] + sep.length + 2, cuts[i + 1] - 2), h = p.indexOf('\r\n\r\n'); return p.subarray(h + 4); }; meta = JSON.parse(part(0).toString()); content = Buffer.from(part(1)); sameId(meta.id); }
      else meta = JSON.parse(q.postData());
      props(meta.properties);
      if (m === 'POST') { (meta.parents || []).forEach(p => { if (!G.files.has(p)) throw ['404']; }); return J(route, 200, pick(make(meta, content), fields)); }
      if (m === 'PATCH') { if (meta.parents) throw 'The parents field is not directly writable in update requests.'; const f = G.files.get(id); if (meta.name) f.name = meta.name; if ('trashed' in meta) f.trashed = meta.trashed; f.properties = { ...f.properties, ...meta.properties }; props(f.properties); if (content) f.content = content; return J(route, 200, pick({ ...f, trashed: binned(f) }, fields)); }
      throw 'method ' + m;
    } catch (e) { if (Array.isArray(e) && e[0] === 409) return J(route, 409, { error: { code: 409, message: 'A file already exists with the provided ID.', errors: [{ reason: e[1] }] } }); if (Array.isArray(e)) return E(route, 404, 'notFound', 'parent gone'); return E(route, 400, 'badRequest', String(e && e.stack || e)); }
}
// one piece of a resumable upload. G.part(session, buffer) may return 'net' (nothing arrives), 'lost' (it arrives, the reply does not) or a status
async function put(route, q, u) {
  const s = G.sessions.get(u.searchParams.get('upload_id')), H = { 'access-control-allow-origin': '*' }; G.calls.push('PUT upload');
  if (!s || s.dead) return route.fulfill({ status: 404, headers: H, body: '' });
  const cr = q.headers()['content-range'] || '', body = q.postDataBuffer() || Buffer.alloc(0), ask = /^bytes \*\/(\d+)$/.exec(cr), g = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(cr);
  const no = m => { G.bad.push('PUT ' + m); return route.fulfill({ status: 400, headers: H, body: m }); };
  const done = () => { if (!s.file) { if (G.files.has(s.meta.id)) return route.fulfill({ status: 409, headers: H, body: '{}' }); s.file = make(s.meta, s.got); } return J(route, 200, { id: s.file.id }); };
  const more = () => route.fulfill({ status: 308, headers: { ...H, ...(G.hideRange ? {} : { 'access-control-expose-headers': 'Range' }), ...(s.got.length ? { range: `bytes=0-${s.got.length - 1}` } : {}) }, body: '' });
  const say = G.part && G.part(s, body); if (say === 'net') return route.abort('internetdisconnected'); if (typeof say === 'number') return route.fulfill({ status: say, headers: H, body: '' });
  if (ask) return +ask[1] !== s.size ? no('size') : s.got.length === s.size ? done() : more();
  if (!g || +g[3] !== s.size || +g[2] - +g[1] + 1 !== body.length) return no('range ' + cr + ' with ' + body.length);
  if (+g[1] !== s.got.length) return no(`piece starts at ${g[1]}, but ${s.got.length} bytes are here`);
  if (+g[2] + 1 < s.size && body.length % 262144) return no('a piece must be a multiple of 256 KB');
  s.got = Buffer.concat([s.got, body]); s.pieces = (s.pieces || 0) + 1;
  if (say === 'lost') return route.abort('internetdisconnected');
  return s.got.length === s.size ? done() : more();
}
export const states = () => [...G.files.values()].filter(f => !binned(f) && f.properties.dl === 'state').map(f => ({ id: f.id, name: f.name, props: f.properties, body: (() => { try { return JSON.parse(gunzipSync(f.content)); } catch (e) { return null; } })() }));
export const live = k => [...G.files.values()].filter(f => !binned(f) && f.properties.dl === k);
