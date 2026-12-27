// Google sign-in of the real program against desktop/test/google.py (--google http://127.0.0.1:8795). The page may see only the one-hour pass.
const D = window.DaylogDesktop, o = {}, ctl = q => fetch('http://127.0.0.1:8795/ctl?' + (q || '')).then(r => r.json());
const ask = (interactive, account) => D.token({ interactive, account }).then(r => r, e => ({ no: e.code }));
o.offered = D.signIn === true; o.tapFirst = (await ask(false)).no === 'tap';
o.denied = (await ask(true, 'deny@x')).no === 'denied'; o.boxEmpty = (await ask(true, 'nobox@x')).no === 'denied'; o.stillNone = (await ask(false)).no === 'tap';
const a = await ask(true, 'forged@x'); o.forged = /^pass/.test(a.token || '') && a.expiresIn === 3599; o.onlyThePass = Object.keys(a).sort().join() === 'expiresIn,token';
const b = await ask(false); o.renewed = /^pass/.test(b.token || '') && b.token !== a.token;
const first = ask(true, 'never@x'); await new Promise(r => setTimeout(r, 400)); const c = await ask(true, ''); o.secondTry = (await first).no === 'closed' && /^pass/.test(c.token || '');
const seen = (await ctl()).asked, last = seen[seen.length - 1], f = seen.find(x => x.login_hint === 'forged@x'); o.onlyDrive = seen.every(x => x.scope === 'https://www.googleapis.com/auth/drive.file' && x.access_type === 'offline'); o.choose = last.login_hint === '' && /select_account/.test(last.prompt); o.knocks = f.knock === 404;
await ctl('revoke=1'); o.takenAway = (await ask(false)).no === 'tap' && (await ask(false)).no === 'tap';
await ask(true, ''); await D.forget(); o.forgotten = (await ask(false)).no === 'tap';
localStorage.setItem('dp.onboarded', '1'); localStorage.setItem('dp.toured', '1'); localStorage.setItem('dp.labsDrive', '1');
o.page = Drive.offered() && !document.querySelector('script[src*="accounts.google"]');   // the Drive page is there, and Google's web sign-in is not loaded
return JSON.stringify(Object.assign({ ok: Object.values(o).every(Boolean) }, o));
