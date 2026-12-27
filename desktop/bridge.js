/* What the web app sees in Daylog for Windows and Mac (devices.js uses it). The program puts this in the page before
   anything else runs, only on Daylog's own address. KIND and VERSION are filled in by the program. */
(function () {
  if (window.DaylogDesktop || window.top !== window) return;
  var wk = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.daylog, wv = window.chrome && window.chrome.webview, n = 0, open = {};
  if (wv) wv.addEventListener('message', function (ev) { var m = ev.data, p = m && open[m.id]; if (!p) return; delete open[m.id]; p(m.r); });
  function ask(op, arg) {
    if (wk) return wk.postMessage({ op: op, arg: arg == null ? null : arg });
    return new Promise(function (res) { var id = ++n; open[id] = res; wv.postMessage({ id: id, op: op, arg: arg == null ? null : arg }); });
  }
  window.DaylogDesktop = Object.freeze({ kind: 'KIND', version: 'VERSION', apps: function (date) { return ask('apps', String(date)); }, setCounting: function (on) { return ask('count', !!on); } });
})();
