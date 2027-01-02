/* Only for old browsers (Chrome and Android System WebView before 87): index.html asks for this file when something below is missing, so
   a current phone never runs it. It adds what the app uses and the browser does not have; nothing that exists is replaced. Written in old
   JavaScript on purpose. If app.js cannot be read even so (before about Chrome 64), it says what to do instead of leaving the screen empty.
   Tried with real old Chromiums: tests/old-flow.mjs. */
(function () {
  'use strict';
  /* gap in flex boxes came with Chrome 84, as did appearance without -webkit- */
  if (!(window.CSS && CSS.supports && CSS.supports('appearance', 'none'))) document.write('<link rel="stylesheet" href="old-gap.css?' + (document.currentScript.src.split('?')[1] || '') + '">');
  if (typeof globalThis === 'undefined') window.globalThis = window;
  function add(o, k, f) { if (o && !o[k]) Object.defineProperty(o, k, { value: f, writable: true, configurable: true, enumerable: false }); }
  var A = Array.prototype, E = window.Element && Element.prototype;
  add(A, 'flat', function (n) { n = n === undefined ? 1 : Math.floor(n) || 0; return n < 1 ? A.slice.call(this) : A.reduce.call(this, function (r, x) { if (Array.isArray(x)) A.push.apply(r, x.flat(n - 1)); else r.push(x); return r; }, []); });
  add(A, 'flatMap', function (f, t) { return A.map.call(this, f, t).flat(); });
  add(Object, 'fromEntries', function (it) { var r = {}; Array.from(it).forEach(function (e) { r[e[0]] = e[1]; }); return r; });
  add(String.prototype, 'matchAll', function (re) { var s = String(this), r = new RegExp(re.source, re.flags.indexOf('g') < 0 ? re.flags + 'g' : re.flags), out = [], m; while ((m = r.exec(s))) { out.push(m); if (m[0] === '') r.lastIndex++; } return out[Symbol.iterator](); });
  add(Promise, 'allSettled', function (l) { return Promise.all(Array.from(l).map(function (p) { return Promise.resolve(p).then(function (v) { return { status: 'fulfilled', value: v }; }, function (e) { return { status: 'rejected', reason: e }; }); })); });
  add(window, 'queueMicrotask', function (f) { Promise.resolve().then(f); });
  function kids() { A.slice.call(arguments); while (this.lastChild) this.removeChild(this.lastChild); this.append.apply(this, arguments); }
  add(E, 'replaceChildren', kids); if (window.DocumentFragment) add(DocumentFragment.prototype, 'replaceChildren', kids);
  function read(how) { return function () { var b = this; return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; r[how](b); }); }; }
  if (window.Blob) { add(Blob.prototype, 'arrayBuffer', read('readAsArrayBuffer')); add(Blob.prototype, 'text', read('readAsText')); }
  window.addEventListener('load', function () {
    var ok = false; try { ok = typeof APP_VERSION !== 'undefined'; } catch (e) { }
    if (ok) return;
    var v = (/Chrom(?:e|ium)\/(\d+)/.exec(navigator.userAgent) || [])[1], s = document.getElementById('splash'), d = document.createElement('div'); if (s) s.parentNode.removeChild(s);
    d.id = 'too-old'; d.setAttribute('role', 'alert'); d.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;z-index:2000;background:#f4f6fb;color:#1b2140;padding:72px 28px;font:16px/1.5 sans-serif;overflow:auto';
    d.innerHTML = /Android/.test(navigator.userAgent)
      ? '<h1 style="font-size:24px;margin:0 0 12px">This phone needs one update first</h1><p>Daylog is drawn by the part of Android called <b>Android System WebView</b>' + (v ? ' (here: version ' + v + ')' : '') + ', and this one is too old.</p><p>Update <b>Android System WebView</b>, or Chrome, in your app store. Then open Daylog again.</p><p>Anything you wrote before is still on this phone.</p>'
      : '<h1 style="font-size:24px;margin:0 0 12px">This browser is too old for Daylog</h1><p>Update it, or open Daylog in another browser.</p><p>Anything you wrote here before is still in this browser.</p>';
    document.body.appendChild(d);
  });
})();
