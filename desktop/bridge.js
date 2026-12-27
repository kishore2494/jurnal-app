/* What the web app sees in Daylog for Windows and Mac (devices.js uses it). The program puts this in the page before
   anything else runs, only on Daylog's own address. KIND, VERSION and SIGNIN are filled in by the program.
   Google (drive.js): token({ interactive, account }) gives { token, expiresIn } or throws { code }, like the Play app's DriveAuth. */
(function () {
  if (window.DaylogDesktop || window.top !== window) return;
  var wk = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.daylog, wv = window.chrome && window.chrome.webview, n = 0, open = {};
  if (wv) wv.addEventListener('message', function (ev) { var m = ev.data, p = m && open[m.id]; if (!p) return; delete open[m.id]; p(m.r); });
  function ask(op, arg) {
    if (wk) return wk.postMessage({ op: op, arg: arg == null ? null : arg });
    return new Promise(function (res) { var id = ++n; open[id] = res; wv.postMessage({ id: id, op: op, arg: arg == null ? null : arg }); });
  }
  function token(o) { return ask('token', { interactive: !!(o && o.interactive), account: String(o && o.account || '') }).then(function (r) { if (r && r.token) return r; throw Object.assign(new Error(r && r.why || 'no pass'), { code: r && r.code || 'signin' }); }); }
  window.DaylogDesktop = Object.freeze({ kind: 'KIND', version: 'VERSION', signIn: 'SIGNIN' === 'yes', token: token, clear: function () { return Promise.resolve(); }, forget: function () { return ask('forget'); }, apps: function (date) { return ask('apps', String(date)); }, setCounting: function (on) { return ask('count', !!on); } });
})();
