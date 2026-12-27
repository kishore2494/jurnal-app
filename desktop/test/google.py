# A pretend Google for the sign-in test of Daylog for Windows and Mac: /auth sends the "browser" back, /token hands out passes, /ctl changes what happens.
# It checks what the real one checks: id, key, the PKCE proof, the address to come back to. Usage: python3 desktop/test/google.py 8795
import base64, hashlib, json, sys, threading, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlencode, urlparse
DRIVE = 'https://www.googleapis.com/auth/drive.file'; codes, good, st = {}, set(), {'n': 0, 'auth': []}
class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def out(self, code, o, more={}):
        b = json.dumps(o).encode(); self.send_response(code); self.send_header('Content-Type', 'application/json'); self.send_header('Access-Control-Allow-Origin', '*'); self.send_header('Content-Length', str(len(b)))
        for k, v in more.items(): self.send_header(k, v)
        self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        u = urlparse(self.path); q = {k: v[0] for k, v in parse_qs(u.query).items()}
        if u.path == '/ctl':
            if 'revoke' in q: good.clear()
            return self.out(200, {'asked': st['auth']})
        if u.path != '/auth': return self.out(404, {})
        st['auth'].append({k: q.get(k, '') for k in ('scope', 'prompt', 'login_hint', 'access_type')}); who = q.get('login_hint', ''); back = q.get('redirect_uri', '')
        if q.get('client_id') != 'test-id' or q.get('response_type') != 'code' or q.get('code_challenge_method') != 'S256' or not back.startswith('http://127.0.0.1:'): return self.out(400, {'error': 'bad request'})
        if who == 'never@x': return self.out(200, {})   # the person looks at the page and does nothing
        if who == 'deny@x': return self.out(302, {}, {'Location': back + '?' + urlencode({'error': 'access_denied', 'state': q['state']})})
        st['n'] += 1; c = '4/0A%d+/=' % st['n']; codes[c] = {'c': q['code_challenge'], 'b': back, 'scope': 'openid' if who == 'nobox@x' else DRIVE}
        if who == 'forged@x':   # another program knocks first, without the right state
            for s in ('?code=evil&state=guess', '/favicon.ico', '?code=evil'):
                try: urllib.request.urlopen(back + ('/' if s[0] == '?' else '') + s, timeout=3)
                except Exception as e: st['auth'][-1]['knock'] = getattr(e, 'code', 0)
        self.out(302, {}, {'Location': back + '?' + urlencode({'state': q['state'], 'code': c})})
    def do_POST(self):
        q = {k: v[0] for k, v in parse_qs(self.rfile.read(int(self.headers['Content-Length'])).decode()).items()}
        if q.get('client_id') != 'test-id' or q.get('client_secret') != 'test-key': return self.out(401, {'error': 'invalid_client'})
        st['n'] += 1; o = {'access_token': 'pass%d' % st['n'], 'expires_in': 3599, 'token_type': 'Bearer', 'scope': DRIVE}
        if q.get('grant_type') == 'refresh_token':
            return self.out(200, o) if q.get('refresh_token') in good else self.out(400, {'error': 'invalid_grant'})
        c = codes.pop(q.get('code'), None); h = base64.urlsafe_b64encode(hashlib.sha256(q.get('code_verifier', '').encode()).digest()).rstrip(b'=').decode()
        if not c or c['c'] != h or c['b'] != q.get('redirect_uri') or len(q.get('code_verifier', '')) < 43: return self.out(400, {'error': 'invalid_grant'})
        r = '1//%d' % st['n']; good.add(r); self.out(200, dict(o, refresh_token=r, scope=c['scope']))
ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1])), H).serve_forever()
