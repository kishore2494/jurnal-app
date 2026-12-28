/* Daylog on an iPhone or iPad (28 Dec 2026). Used by the app and by iphone.html.
   No iPhone browser lets a website add itself to the Home Screen, or even open that menu: Apple keeps it in the
   browser's own Share menu. So this file knows which phone and browser is looking, and shows exactly those taps,
   with a picture of the real button. What each iPhone can and cannot do: LLM wiki, features.md ("iPhone").
   The one thing to get right: Safari and the Home Screen app keep SEPARATE data. Install first, write second. */
(function () {
  'use strict';
  const APP_URL = 'https://kishore2494.github.io/daily-pulse/iphone.html';

  /* ---------- which device, which browser ----------
     Read "Version/27", never "OS 18_7": Safari 26 and 27 report a frozen old iOS number. */
  const APPS = [   // order matters: Threads and Messenger also carry the names of Instagram and Facebook
    ['threads', /\bBarcelona/i, 'Threads'], ['instagram', /\bInstagram/i, 'Instagram'], ['messenger', /\bMessenger|FBAN\/Messenger/i, 'Messenger'],
    ['facebook', /\bFB[\w_]+\/|\bFacebook/i, 'Facebook'], ['whatsapp', /\bWAiOS\//i, 'WhatsApp'], ['x', /\bTwitter/i, 'X'], ['tiktok', /musical_ly|Bytedance/i, 'TikTok'],
    ['reddit', /\bReddit\//i, 'Reddit'], ['snapchat', /\bSnapchat/i, 'Snapchat'], ['linkedin', /LinkedInApp/i, 'LinkedIn'], ['pinterest', /\bPinterest/i, 'Pinterest'],
    ['line', /\bLine\//i, 'LINE'], ['wechat', /MicroMessenger/i, 'WeChat'], ['google', /\bGSA\//, 'the Google app'],
  ];
  function info(ua, touch, standalone, telegram) {
    ua = ua || '';
    const pad = /iPad/.test(ua) || (/Macintosh/.test(ua) && touch > 1);   // an iPad calls itself a Mac
    if (!pad && !/iPhone|iPod/.test(ua)) return { ios: false };
    if (standalone) return { ios: true, pad, installed: true };   // first: the installed app looks like an unknown web view
    const hit = APPS.find(a => a[1].test(ua)); let app = hit ? hit[0] : telegram ? 'telegram' : '';
    const br = /CriOS\//.test(ua) ? 'chrome' : /FxiOS\//.test(ua) ? 'firefox' : /EdgiOS\//.test(ua) ? 'edge' : /OPT\/|OPiOS\//.test(ua) ? 'opera' : /DuckDuckGo\//.test(ua) ? 'duck' : 'safari';
    if (!app && br === 'safari' && !/Safari\//.test(ua)) app = 'other';
    return { ios: true, pad, installed: false, app, appName: hit ? hit[2] : app === 'telegram' ? 'Telegram' : 'this app', br: app ? '' : br, v: +((ua.match(/Version\/(\d+)/) || [])[1] || 0) };
  }
  function now() {
    let alone = navigator.standalone === true;
    try { alone = alone || window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches; } catch (e) {}
    return info(navigator.userAgent, navigator.maxTouchPoints || 0, alone, !!window.TelegramWebviewProxy);
  }
  /* The guide for it. "out": this browser cannot do it, go to Safari first. */
  function planId(i) {
    if (!i || !i.ios) return '';
    if (i.installed) return 'installed';
    if (i.app) return 'app';
    if (i.br === 'chrome') return 'chrome';
    if (i.br !== 'safari') return 'out';
    if (i.pad) return 'pad';
    return i.v >= 27 ? 's27' : i.v === 26 ? 's26' : 's18';
  }

  /* ---------- pictures: the browser's own buttons, drawn simply, the one to tap ringed ---------- */
  const T = (x, y, s, o) => `<text x="${x}" y="${y}" font-size="${(o && o.s) || 12}" font-weight="${(o && o.w) || 500}" text-anchor="${(o && o.a) || 'start'}" fill="${(o && o.c) || '#1c1c1e'}">${s}</text>`;
  const SHARE = (x, y, c) => `<g transform="translate(${x} ${y})" fill="none" stroke="${c || '#0a7aff'}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M-3.6-2.2H-6.2V8.2H6.2V-2.2H3.6M0 3V-8.4M-3.2-5.4 0-8.6 3.2-5.4"/></g>`;
  const RING = (x, y, w, h, r) => `<rect class="ah-ring" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
  const DOTS = (x, y) => `<g fill="#1c1c1e"><circle cx="${x - 5}" cy="${y}" r="1.7"/><circle cx="${x}" cy="${y}" r="1.7"/><circle cx="${x + 5}" cy="${y}" r="1.7"/></g>`;
  const PAGE = (x, y) => `<g transform="translate(${x} ${y})" fill="none" stroke="#1c1c1e" stroke-width="1.6" stroke-linecap="round"><rect x="-6.5" y="-7" width="13" height="8" rx="2"/><path d="M-6.5 4.4H6.5M-6.5 7.6H2"/></g>`;
  const PLUS = (x, y) => `<g transform="translate(${x} ${y})" fill="none" stroke="#1c1c1e" stroke-width="1.6" stroke-linecap="round"><rect x="-7" y="-7" width="14" height="14" rx="3.4"/><path d="M0-3.4V3.4M-3.4 0H3.4"/></g>`;
  const pill = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="#fff"/>`;
  const BACK = (x, y) => `<path d="M${x + 3} ${y - 6}l-6 6 6 6" fill="none" stroke="#b9b9c0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  const ADDR = 'kishore2494.github.io';
  const PIC = {
    // Safari 26: the three dots, right of the address; Safari 27: the page button, left of it
    bar26: [54, BACK(29, 27) + `<circle cx="29" cy="27" r="17" fill="#fff"/>` + BACK(29, 27) + pill(54, 10, 190, 34) + PAGE(74, 27) + T(149, 31, ADDR, { a: 'middle' }) + `<circle cx="269" cy="27" r="17" fill="#fff"/>` + DOTS(269, 27) + RING(249, 7, 40, 40, 20)],
    bar27: [54, `<circle cx="29" cy="27" r="17" fill="#fff"/>` + BACK(29, 27) + pill(54, 10, 190, 34) + PAGE(74, 27) + T(156, 31, ADDR, { a: 'middle' }) + `<circle cx="269" cy="27" r="17" fill="#fff"/>` + RING(57, 10, 34, 34, 17)],
    bar18: [82, pill(18, 8, 264, 30) + T(150, 27, ADDR, { a: 'middle' }) + BACK(34, 60) + `<path d="M91 54l6 6-6 6" fill="none" stroke="#b9b9c0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` + SHARE(150, 60) + `<g fill="none" stroke="#0a7aff" stroke-width="1.7" stroke-linejoin="round"><path d="M200 53c3-1.6 6-1.6 8 0v13c-2-1.6-5-1.6-8 0zM216 53c-3-1.6-6-1.6-8 0v13c2-1.6 5-1.6 8 0z"/><rect x="258" y="55" width="11" height="11" rx="2.4"/><path d="M262 55v-1.6a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-2"/></g>` + RING(132, 42, 36, 36, 12)],
    barChrome: [54, pill(14, 10, 226, 34) + T(118, 31, ADDR, { a: 'middle' }) + SHARE(222, 27, '#1c1c1e') + DOTS(268, 27) + RING(206, 10, 34, 34, 17)],
    barPad: [54, BACK(22, 27) + pill(62, 10, 150, 34) + T(137, 31, ADDR, { a: 'middle', s: 11 }) + SHARE(238, 27) + `<path d="M270 19.5v15M262.5 27h15" stroke="#0a7aff" stroke-width="1.8" stroke-linecap="round"/>` + RING(220, 9, 36, 36, 12)],
    menu: [96, `<rect x="118" y="8" width="164" height="80" rx="18" fill="#fff"/>` + SHARE(140, 28, '#1c1c1e') + T(160, 32, 'Share', { s: 13 }) + `<g fill="#c7c7cd"><rect x="134" y="51" width="12" height="12" rx="3"/><rect x="160" y="54" width="84" height="6" rx="3"/><rect x="134" y="70" width="12" height="12" rx="3"/><rect x="160" y="73" width="64" height="6" rx="3"/></g>` + RING(124, 12, 152, 32, 13)],
    sheet26: [136, `<rect x="14" y="8" width="272" height="136" rx="22" fill="#fff"/>` + [0, 1, 2].map(k => `<circle cx="${52 + k * 65}" cy="38" r="17" fill="#ececf0"/><rect x="${36 + k * 65}" y="61" width="32" height="5" rx="2.5" fill="#c7c7cd"/>`).join('') + `<circle cx="247" cy="38" r="17" fill="#ececf0"/><path d="M241 36l6 6 6-6" fill="none" stroke="#1c1c1e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` + T(247, 67, 'View More', { a: 'middle', s: 9.5 }) + RING(222, 15, 50, 59, 14) + `<rect x="26" y="84" width="248" height="40" rx="13" fill="#ececf0"/>` + PLUS(47, 104) + T(66, 108, 'Add to Home Screen', { s: 13 }) + RING(24, 82, 252, 44, 14)],
    sheet18: [128, `<rect x="14" y="8" width="272" height="130" rx="16" fill="#f7f7fa"/><g fill="#fff"><rect x="26" y="18" width="248" height="100" rx="11"/></g><g fill="#c7c7cd"><rect x="40" y="31" width="92" height="6" rx="3"/><rect x="246" y="28" width="12" height="12" rx="3"/><rect x="40" y="103" width="60" height="6" rx="3"/><rect x="246" y="100" width="12" height="12" rx="3"/></g><path d="M26 50H274M26 88H274" stroke="#e3e3e8"/>` + T(40, 74, 'Add to Home Screen', { s: 13 }) + PLUS(252, 69) + RING(24, 51, 252, 36, 10)],
    add26: [118, `<rect x="14" y="8" width="272" height="118" rx="22" fill="#fff"/>` + T(132, 33, 'Add to Home Screen', { a: 'middle', s: 12.5, w: 700 }) + `<rect x="224" y="16" width="50" height="27" rx="13.5" fill="#0a7aff"/>` + T(249, 34, 'Add', { a: 'middle', c: '#fff', w: 700, s: 12.5 }) + RING(220, 12, 58, 35, 17) + `<image href="icons/icon-192.png" x="28" y="54" width="26" height="26"/>` + T(64, 71, 'Daylog', { s: 13 }) + `<path d="M28 88H272" stroke="#e3e3e8"/>` + T(28, 107, 'Open as Web App', { s: 12.5 }) + `<rect x="236" y="94" width="36" height="20" rx="10" fill="#34c759"/><circle cx="262" cy="104" r="8" fill="#fff"/>`],
    add18: [84, `<rect x="14" y="8" width="272" height="90" rx="16" fill="#fff"/>` + T(34, 32, 'Cancel', { c: '#0a7aff', s: 12.5 }) + T(150, 32, 'Add to Home Screen', { a: 'middle', s: 12.5, w: 700 }) + T(255, 32, 'Add', { a: 'middle', c: '#0a7aff', w: 700, s: 13 }) + RING(236, 14, 38, 28, 10) + `<image href="icons/icon-192.png" x="28" y="48" width="26" height="26"/>` + T(64, 65, 'Daylog', { s: 13 })],
  };
  const pic = k => { const [h, s] = PIC[k]; return `<svg class="ah-pic" viewBox="0 0 300 ${h}" aria-hidden="true" focusable="false"><rect width="300" height="${h}" fill="#e2e4ec"/>${s}</svg>`; };

  /* ---------- the steps ---------- */
  const DONE26 = ['Leave <b>Open as Web App</b> on and tap <b>Add</b>.', 'add26'], MORE = ['Tap <b>View More</b>, then <b>Add to Home Screen</b>.', 'sheet26'];
  const STEPS = {
    s27: [['Tap the <b>page button</b>, left of the address.', 'bar27', 'You see a Share button (a square with an arrow) instead? Tap that and go on with step 3.'], ['Tap <b>Share</b>.', 'menu'], MORE, DONE26],
    s26: [['Tap the <b>three dots</b>, right of the address.', 'bar26', 'You see a Share button (a square with an arrow) instead? Tap that and go on with step 3.'], ['Tap <b>Share</b>.', 'menu'], MORE, DONE26],
    s18: [['Tap the <b>Share</b> button in the bar at the bottom.', 'bar18', 'No bar? Scroll up a little and it comes back.'], ['Scroll down and tap <b>Add to Home Screen</b>.', 'sheet18'], ['Tap <b>Add</b>.', 'add18']],
    pad: [['Tap the <b>Share</b> button at the top right.', 'barPad'], ['Tap <b>Add to Home Screen</b>. If it is not there, tap <b>View More</b> or scroll down.', 'sheet18'], ['Tap <b>Add</b>. If there is a switch <b>Open as Web App</b>, leave it on.', 'add26']],
    chrome: [['Tap the <b>Share</b> button, right of the address.', 'barChrome'], ['Scroll down, or tap <b>View More</b>, and choose <b>Add to Home Screen</b>.', 'sheet18'], ['Tap <b>Add</b>. If there is a switch <b>Open as Web App</b>, leave it on.', 'add26']],
  };
  const LAST = 'Open <b>Daylog</b> from its new icon and start writing there.';
  function stepsHTML(id) {
    return `<ol class="ah-steps">${STEPS[id].map(([t, p, n]) => `<li><p>${t}</p>${pic(p)}${n ? `<p class="ah-note">${n}</p>` : ''}</li>`).join('')}<li class="ah-last"><p>${LAST}</p></li></ol>
      <details class="ah-help"><summary>I cannot find “Add to Home Screen”</summary><p>Scroll the Share menu all the way down and tap <b>Edit Actions</b>. There you can add <b>Add to Home Screen</b> to the list. In a private tab, open this page in a normal tab first.</p></details>`;
  }
  /* Another app's own browser, or a browser that cannot do it well: Safari has to open the page. The links below are
     not promised by Apple, so the taps by hand and "Copy link" are always there too. */
  function outLink(i, url) {
    const e = encodeURIComponent(url);
    return i.app === 'instagram' ? 'instagram://extbrowser/?url=' + e : i.app === 'threads' ? 'barcelona://extbrowser/?url=' + e : i.app === 'messenger' ? 'fb-messenger://extbrowser/?url=' + e : url.replace(/^https:/, 'x-safari-https:');
  }
  const NAME = { firefox: 'Firefox', edge: 'Edge', opera: 'Opera', duck: 'DuckDuckGo' };
  function outHTML(i, url) {
    const who = i.app ? (i.app === 'other' ? 'This app’s' : i.appName.replace(/^the /, 'The ') + '’s') + ' own browser' : NAME[i.br] || 'This browser';
    return `<p class="ah-lead">${who} cannot add Daylog properly. <b>Open this page in Safari first</b>, then follow the steps there.</p>
      <div class="ah-btns"><button type="button" class="btn btn-sun btn-primary" data-ah-out="${url}">Open in Safari</button><button type="button" class="btn btn-ghost" data-ah-copy="${url}">Copy the link</button></div>
      <p class="ah-note" data-ah-hand${i.app ? '' : ' hidden'}>Nothing happened? ${i.app ? 'Tap the menu (<b>···</b>) in the corner of this window and choose <b>Open in browser</b> or <b>Open in Safari</b>. Or copy' : 'Copy'} the link, open Safari and paste it there.</p>`;
  }
  function guideHTML(i, url) {
    const id = planId(i); if (!id) return '';
    if (id === 'installed') return `<p class="ah-lead"><b>Daylog is already on your Home Screen.</b> You are looking at it.</p>`;
    return id === 'app' || id === 'out' ? outHTML(i, url || APP_URL) : stepsHTML(id);
  }

  /* An arrow on the glass, next to the real button (places measured in Apple's simulator; iOS 27 and iPad are read from
     pictures). It cannot know Safari's tab layout, so the words name the button too. The rest of the way is in the same
     bubble, because Safari's menu covers the steps. Scrolling down makes Safari hide the button, so the arrow goes too. */
  const REST = 'then Add to Home Screen', REST26 = 'then Share, View More, Add to Home Screen';
  const POINT = { s27: ['b', '28.4%', 'Tap the page button', REST26], s26: ['b', '85.6%', 'Tap the three dots', REST26], s18: ['b', '50%', 'Tap the Share button', REST], pad: ['t', '86%', 'Tap the Share button', REST], chrome: ['t', '78%', 'Tap the Share button', REST] };
  let ptT = 0, ptTop = false;   // ptTop: the page has been at its top since the arrow came (the way up may be animated)
  const ptScroll = () => { if (window.scrollY <= 90) ptTop = true; else if (ptTop) unpoint(); };
  function point(i) {
    const p = POINT[planId(i || now())]; unpoint(); if (!p) return;
    ptTop = window.scrollY <= 90; if (window.scrollY > 0) window.scrollTo(0, 0);
    const el = document.createElement('div'); el.className = 'ah-point ah-' + p[0]; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<span><b>${p[2]}</b>${p[3]}</span><i style="left:${p[1]}"></i>`; document.body.appendChild(el);
    ptT = setTimeout(unpoint, 30000); window.addEventListener('scroll', ptScroll, { passive: true });
  }
  function unpoint() { clearTimeout(ptT); window.removeEventListener('scroll', ptScroll); const o = document.querySelector('.ah-point'); if (o) o.remove(); }

  const CSS = `.ah-steps{list-style:none;margin:0;padding:0;display:grid;gap:18px;counter-reset:ah;text-align:left}
.ah-steps li{counter-increment:ah;position:relative;padding-left:44px}
.ah-steps li::before{content:counter(ah);position:absolute;left:0;top:-3px;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:15px;background:linear-gradient(100deg,#ffc163,#ff8a4c 50%,#ff5a72);color:#1b0f0a}
.ah-steps p{margin:0;font-size:16.5px;line-height:1.4}
.ah-pic{display:block;width:100%;max-width:340px;height:auto;margin-top:10px;border-radius:16px;font-family:-apple-system,system-ui,sans-serif}
.ah-ring{fill:none;stroke:#ff6a3d;stroke-width:3;animation:ah-p 1.5s ease-in-out infinite}
.ah-note,.ah-steps p.ah-note{font-size:14px;opacity:.72;margin-top:8px}
.ah-lead{font-size:17px;line-height:1.45;margin:0 0 14px}
.ah-btns{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0 6px}
.ah-help{margin-top:18px;font-size:15px;text-align:left}.ah-help summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:700;text-decoration:underline;text-underline-offset:3px}.ah-help p{margin:0;opacity:.85}
.ah-point{position:fixed;left:0;right:0;z-index:2147483000;pointer-events:none;height:96px}
.ah-point.ah-b{bottom:calc(6px + env(safe-area-inset-bottom,0px))}.ah-point.ah-t{top:calc(6px + env(safe-area-inset-top,0px))}
.ah-point span{position:absolute;left:50%;transform:translateX(-50%);box-sizing:border-box;width:max-content;max-width:calc(100% - 24px);text-align:center;background:#ff6a3d;color:#1b0f0a;font:500 14px/1.3 system-ui,sans-serif;padding:10px 18px 11px;border-radius:20px;box-shadow:0 8px 30px rgba(0,0,0,.35)}
.ah-point b{display:block;font-size:17px;font-weight:800}
.ah-point.ah-b span{bottom:29px}.ah-point.ah-t span{top:29px}
.ah-point i{position:absolute;width:0;height:0;margin-left:-13px;border:13px solid transparent;animation:ah-b .8s ease-in-out infinite alternate}
.ah-point.ah-b i{bottom:4px;border-top:20px solid #ff6a3d;border-bottom:0}.ah-point.ah-t i{top:4px;border-bottom:20px solid #ff6a3d;border-top:0}
@keyframes ah-p{50%{stroke-opacity:.25}}@keyframes ah-b{to{transform:translateY(-8px)}}
@media (prefers-reduced-motion:reduce){.ah-ring,.ah-point i{animation:none}}`;
  function style() { if (document.getElementById('ah-css')) return; const s = document.createElement('style'); s.id = 'ah-css'; s.textContent = CSS; document.head.appendChild(s); }

  /* ---------- taps ---------- */
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {}
    const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;left:-999px;top:0'; document.body.appendChild(t); t.select();
    let ok = false; try { t.setSelectionRange(0, text.length); ok = document.execCommand('copy'); } catch (e) {} t.remove(); return ok;
  }
  document.addEventListener('click', async ev => {
    const t = ev.target; if (!t || !t.closest) return;
    const o = t.closest('[data-ah-out]'), c = t.closest('[data-ah-copy]');
    if (o) {
      const box = o.closest('.ah-btns').parentElement; location.href = outLink(now(), o.dataset.ahOut);
      setTimeout(() => { if (document.visibilityState === 'visible') { const h = box.querySelector('[data-ah-hand]'); if (h) { h.hidden = false; h.style.opacity = 1; } } }, 2500);
      return;
    }
    if (c) { const ok = await copy(c.dataset.ahCopy); c.textContent = ok ? 'Copied. Paste it in Safari' : c.dataset.ahCopy; return; }
    if (t.closest('[data-ah-point]')) point();
  });

  /* The picture an iPhone shows while the installed app opens (without one: plain white, also at night). iOS takes it from
     the page at the moment of "Add", and only in the exact size of this screen, so the page draws it itself. Same colour
     and logo place as the app's own opening screen in index.html. Loading the icon here also puts it in Safari's cache:
     on a slow line iOS otherwise gives the new app a plain letter as its icon. */
  function startPicture() {
    const i = now(); if (!i.ios || i.installed || i.app) return;
    const img = new Image();
    img.onload = () => { try {
      const d = window.devicePixelRatio || 2, a = Math.min(screen.width, screen.height), b = Math.max(screen.width, screen.height);
      (i.pad ? [[a, b, 'portrait'], [b, a, 'landscape']] : [[a, b, 'portrait']]).forEach(([w, h, way]) => {
        const c = document.createElement('canvas'); c.width = Math.round(w * d); c.height = Math.round(h * d);
        const g = c.getContext('2d'), s = 96 * d, x = (c.width - s) / 2, y = c.height / 2 - 98 * d, r = 24 * d;
        g.fillStyle = '#0b1226'; g.fillRect(0, 0, c.width, c.height);
        g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + s, y, x + s, y + s, r); g.arcTo(x + s, y + s, x, y + s, r); g.arcTo(x, y + s, x, y, r); g.arcTo(x, y, x + s, y, r); g.closePath(); g.clip();
        g.drawImage(img, x, y, s, s);
        const l = document.createElement('link'); l.rel = 'apple-touch-startup-image'; l.media = '(orientation: ' + way + ')'; l.href = c.toDataURL('image/png'); document.head.appendChild(l);
      });
    } catch (e) {} };
    img.src = 'icons/icon-180.png';
  }
  if (document.readyState === 'complete') setTimeout(startPicture, 300); else window.addEventListener('load', () => setTimeout(startPicture, 300));

  window.AddHome = { info, now, planId, guideHTML, stepsHTML, outLink, point, unpoint, style, pic, copy, STEPS, URL: APP_URL };
})();
