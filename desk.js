/* Desk (26 Dec 2026): Daylog on a computer or a big tablet.
   The maker: "people can download from browser … Mac, Linux and Windows … a lot of variants … adaptable".
   Three shapes, picked by the WINDOW, not by the device, so a resized window changes shape live:
     under 760 px wide (or under 480 px tall)   the phone layout, untouched
     760 px and up                              an icon rail on the left, cards in 1–2 columns
     1180 px and up                             a full sidebar, cards in 2–3 columns
   This file: the sidebar (#side), the card columns, keyboard shortcuts and "Install app".
   desk.css holds the looks and loads for the same media query. On a phone nothing here runs except
   the listener that remembers the browser's install offer.
   app.js calls: Desk.nav() at the end of renderNav(), Desk.installRow() in Settings. */
(function () {
  'use strict';
  const MQ = '(min-width: 760px) and (min-height: 480px)', FULLBAR = '(min-width: 1180px)';
  const media = q => { try { return window.matchMedia ? window.matchMedia(q) : null; } catch (e) { return null; } };
  const mq = media(MQ), mqFull = media(FULLBAR);
  const on = () => !!(mq && mq.matches);
  const $ = id => document.getElementById(id);
  const root = document.documentElement;

  /* ---------- Card columns ----------
     A screen is a flat list of cards. place() gives each one a column and a row, like bricks: the next
     card goes to the shortest column. A card keeps its column while the screen stays open (keep), so
     nothing jumps sideways when a card grows as you type. Items marked full span every column and keep
     the reading order: nothing that comes after one can slip in above it. */
  const U = 4, GAP = 16;
  function place(items, n, keep) {
    const top = Array(n).fill(0), out = [];
    for (const it of items) {
      if (it.full || n === 1) {
        const t = Math.max(...top), span = Math.max(1, Math.ceil(it.h / U));
        out.push({ col: 0, cols: n, row: t / U + 1, span });
        top.fill(it.h > 0 ? t + span * U + GAP : t);
        continue;
      }
      let c = keep && keep.has(it.key) ? keep.get(it.key) : -1;
      if (!(c >= 0 && c < n)) { c = 0; for (let i = 1; i < n; i++) if (top[i] < top[c]) c = i; if (keep && it.h > 0) keep.set(it.key, c); }
      const span = Math.max(1, Math.ceil(it.h / U));
      out.push({ col: c, cols: 1, row: top[c] / U + 1, span });
      if (it.h > 0) top[c] += span * U + GAP;
    }
    return out;
  }
  /* Screens whose cards may sit side by side, and the most columns each may use. Anything else (writing,
     lists, a settings page) stays one readable column. */
  const COLS = { today: 2, time: 2, dash: 3, gym: 2, habits: 2, awards: 3, meals: 2, settings: 2, cal: 2, waves: 2, screen: 3, brain: 3, money: 2 };
  const MINCOL = 390, MINOF = { awards: 340, brain: 320 };   // how narrow a column may get
  const FULL = '.lhero, .nv-story, .fresh-card, .deep-card, .seg-row, .range-row, .hint, .set-about, .log-footer, .hab-top, .aw-hero, .ml-hero, .st-step, .st-foot, .dash-more, .back-btn, ' +
    '.dash-st, .brain-top, #otd-slot, .dl-top, .dl-shelf, .dl-foot, [data-desk-full]';
  const watch = new Map();   // screen element -> { keep, ro }
  let entered = '';
  const key = (el, i, seen) => {
    const h = el.querySelector('h2, h3, .card-t'); let k = el.id || (h && h.textContent.trim().slice(0, 40)) || el.className.replace(/\b(rise|on)\b/g, '').trim() || 'x' + i;
    const n = (seen.get(k) || 0) + 1; seen.set(k, n); return n > 1 ? k + '#' + n : k;
  };
  function colsFor(name, sec, width) {
    if (!COLS[name] || sec.querySelector(':scope > .back-btn')) return 1;
    if (Array.from(sec.children).filter(k => k.offsetHeight > 0 && !k.matches(FULL)).length < 2) return 1;   // one card alone: no empty column beside it
    return Math.max(1, Math.min(COLS[name], Math.floor((width + GAP) / ((MINOF[name] || MINCOL) + GAP))));
  }
  function lay(box, name) {
    const w = watch.get(box); if (!w) return;
    const n = on() ? colsFor(name, box, box.clientWidth) : 1;
    const kids = Array.from(box.children);
    if (n < 2) {
      if (w.n > 1) { box.classList.remove('dk-cols'); box.style.removeProperty('--dk-n'); kids.forEach(k => { k.style.gridColumn = k.style.gridRow = ''; }); }
      w.n = 1; return;
    }
    if (w.n !== n) { w.keep.clear(); w.n = n; box.classList.add('dk-cols'); box.style.setProperty('--dk-n', n); }
    const seen = new Map();
    const pos = place(kids.map((el, i) => ({ h: el.offsetHeight, full: el.matches(FULL), key: key(el, i, seen) })), n, w.keep);
    pos.forEach((p, i) => { const s = kids[i].style, c = p.cols > 1 ? '1 / -1' : String(p.col + 1), r = p.row + ' / span ' + p.span;
      if (s.gridColumn !== c) s.gridColumn = c; if (s.gridRow !== r) s.gridRow = r; });
  }
  function arm(box, name) {
    let w = watch.get(box);
    if (!w) {
      w = { keep: new Map(), n: 1, ro: null }; watch.set(box, w);
      /* Runs before the paint, so a card that grows never overlaps the next one. Only the cards are watched:
         moving rows changes the box's height, and watching that too is the browser's "ResizeObserver loop"
         error. A new number of columns changes the cards' widths, so that waits for the next frame. */
      if (window.ResizeObserver) w.ro = new ResizeObserver(() => { if ((on() ? colsFor(name, box, box.clientWidth) : 1) === w.n) lay(box, name); else requestAnimationFrame(() => lay(box, name)); });
      if (window.MutationObserver) new MutationObserver(() => { see(box, w); lay(box, name); }).observe(box, { childList: true });
    }
    see(box, w); lay(box, name);
  }
  function see(box, w) { if (!w.ro) return; w.ro.disconnect(); Array.from(box.children).forEach(k => w.ro.observe(k)); }
  function layout() {
    const sec = document.querySelector('.screen.on'); if (!sec) return;
    const name = sec.id.slice(2);
    if (name !== entered) { entered = name; const w = watch.get(sec); if (w) w.keep.clear(); }
    if (!COLS[name]) return;
    if (!on() && !watch.has(sec)) return;   // a phone never gets an observer
    arm(sec, name);
    const st = $('dash-st'); if (st && name === 'dash') arm(st, 'dash');
  }

  /* ---------- Sidebar ---------- */
  /* What the sidebar lists, in order: your pinned tabs, the rest of your tabs, then the pages the phone
     keeps in its side menu. Pure, for the tests. */
  function model(cfg, extra) {
    const vis = cfg.filter(n => !n.hidden && n.k !== 'settings');
    return { pin: vis.filter(n => n.primary), rest: vis.filter(n => !n.primary), extra: extra || [], hidden: cfg.filter(n => n.hidden).length };
  }
  const EXTRA = [['recordings', 'mic', 'Recordings'], ['letters', 'message', 'Letters'], ['trips', 'route', 'Trips'], ['brain', 'zap', 'Brain gym'], ['screen', 'phone', 'Screen time'], ['lift', 'heart', 'Lift']];
  // same rules as the side menu: no Trips or Screen time where they can hold nothing
  const extraOn = k => k === 'trips' ? !(tripMode() === 'update' && !tripsAll().length) : k === 'screen' ? !(stMode() === 'web' && !stHasData()) : true;
  let sig = '';
  function nav() {
    if (!on()) { const s = $('side'); if (s) { s.remove(); sig = ''; root.classList.remove('desk'); } layout(); return; }
    root.classList.add('desk');
    let el = $('side');
    if (!el) {
      el = document.createElement('nav'); el.id = 'side'; el.className = 'side'; el.setAttribute('aria-label', 'Main'); sig = '';
      document.body.insertBefore(el, document.body.querySelector('.app'));
      el.addEventListener('click', click);
    }
    const cur = ((document.querySelector('.screen.on') || {}).id || 's-today').slice(2);
    root.dataset.scr = cur;
    const m = model(navCfg(), EXTRA.filter(x => $('s-' + x[0]) && extraOn(x[0])));
    const menuOn = !!($('drawer') && $('drawer').classList.contains('on'));
    const st = loggedStreak(), can = installKind() !== 'installed' && installKind() !== 'none';
    let i = 0;
    const row = (k, ico, label, cls) => { const h = cls === 'num' ? ++i : 0;
      return `<button type="button" class="sd-b${k === cur || (k === 'settings' && cur === 'custom') ? ' on' : ''}" data-side="${k}"${k === cur ? ' aria-current="page"' : ''} title="${escapeHtml(label)}${h && h < 10 ? ' (' + h + ')' : ''}"><span class="sd-i">${icon(ico, 21)}</span><span class="sd-l">${escapeHtml(label)}</span>${h && h < 10 ? `<kbd>${h}</kbd>` : ''}</button>`; };
    const html = `<div class="sd-top"><img src="icons/icon-192.png" alt="" width="36" height="36"><span class="sd-name">Daylog</span>${st > 1 ? `<span class="sd-st">${icon('flame', 14)}${st}</span>` : ''}</div>
      <div class="sd-list">${window.DeskDay && DeskDay.full() ? row('day', 'sun', 'My day') : ''}${m.pin.map(n => row(n.k, n.ico, n.label, 'num')).join('')}<div class="sd-hr"></div>${m.rest.map(n => row(n.k, n.ico, n.label, 'num')).join('')}<div class="sd-hr"></div>${m.extra.map(x => row(x[0], x[1], x[2])).join('')}</div>
      <div class="sd-foot">${window.Drive && Drive.state() === 'tap' ? `<button type="button" class="sd-b sd-inst" data-side="__drive" title="Google Drive: tap to sync"><span class="sd-i">${icon('cloud', 21)}</span><span class="sd-l">Tap to sync</span></button>` : ''}${can ? `<button type="button" class="sd-b sd-inst" data-side="__install" title="Install app"><span class="sd-i">${icon('download', 21)}</span><span class="sd-l">${program() ? 'Download app' : 'Install app'}</span></button>` : ''}
        ${row('settings', 'settings', (navCfg().find(n => n.k === 'settings') || {}).label || 'Settings')}
        <button type="button" class="sd-b${menuOn ? ' on' : ''}" data-side="__menu" title="Add more features, edit this menu"><span class="sd-i">${icon('plus', 21)}</span><span class="sd-l">More</span></button></div>`;
    if (html !== sig) { const sc = el.querySelector('.sd-list'), y = sc ? sc.scrollTop : 0; el.innerHTML = html; sig = html; const n = el.querySelector('.sd-list'); if (n) n.scrollTop = y; }
    layout();
  }
  function click(ev) {
    const b = ev.target.closest('[data-side]'); if (!b) return;
    const k = b.dataset.side;
    if (k === '__menu') openDrawer(); else if (k === '__install') install(); else if (k === '__drive') Drive.tapSync(); else navigateTo(k);
  }

  /* ---------- Keyboard: 1–9 open a tab, / searches, ? lists the keys ---------- */
  function typing(t) { return !!(t && t.closest && t.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]')); }
  document.addEventListener('keydown', ev => {
    if (!on() || ev.ctrlKey || ev.metaKey || ev.altKey || ev.isComposing || ev.defaultPrevented || typing(ev.target)) return;
    if (root.classList.contains('locked') || (typeof lockIsOpen === 'function' && lockIsOpen()) || popOpenEl() || root.classList.contains('fs-on')) return;
    if (root.dataset.scr === 'brain') return;                    // its games are played with the number keys
    if (/^[1-9]$/.test(ev.key)) { const b = [...document.querySelectorAll('#side .sd-list .sd-b')].filter(x => x.querySelector('kbd'))[+ev.key - 1]; if (b) { ev.preventDefault(); navigateTo(b.dataset.side); } }
    else if (ev.key === '/') { ev.preventDefault(); navigateTo('search'); const q = document.querySelector('#s-search input'); if (q) q.focus(); }
    else if (ev.key === '?') { ev.preventDefault(); sheet('Keyboard shortcuts', `<dl class="dk-keys"><dt><kbd>1</kbd> to <kbd>9</kbd></dt><dd>Open a tab from the sidebar</dd><dt><kbd>←</kbd> <kbd>→</kbd> <kbd>T</kbd></dt><dd>On My day: the day before, the day after, today</dd><dt><kbd>/</kbd></dt><dd>Search everything you wrote</dd><dt><kbd>Esc</kbd></dt><dd>Close what is open</dd><dt><kbd>?</kbd></dt><dd>This list</dd></dl>`); }
  });

  /* ---------- Install: the web app as its own window on Windows, Mac and Linux (and phones) ---------- */
  let offer = null;
  window.addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); offer = ev; again(); });
  window.addEventListener('appinstalled', () => { offer = null; try { toast('Daylog is installed. Open it like any other app.'); } catch (e) {} again(); });
  const again = () => { try { nav(); const s = document.querySelector('.screen.on'); if (s && s.id === 's-settings') renderSettingsIfShown(); } catch (e) {} };   // before app.js has loaded there is nothing to refresh
  /* Which way of installing fits this browser. Pure (ua, platform facts in), for the tests. */
  function kindOf(x) {
    if (x.native) return 'none';
    if (x.standalone) return 'installed';
    if (x.offer) return 'prompt';
    const u = x.ua || '', phone = /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && x.touch > 1);
    if (phone) return 'ios';
    if (/Android/.test(u)) return 'android';
    if (/Firefox\//.test(u)) return /Windows/.test(u) ? 'firefox-win' : 'firefox';
    if (/Edg\//.test(u)) return 'edge';
    if (/Chrome\//.test(u)) return 'chrome';
    if (/Macintosh/.test(u) && /Safari\//.test(u)) return 'safari';
    return 'other';
  }
  function installKind() {
    const nat = !!(window.Capacitor && (window.Capacitor.isNativePlatform ? window.Capacitor.isNativePlatform() : true));
    const m = q => { const r = media(q); return !!(r && r.matches); };
    return kindOf({ native: nat || !!window.DaylogDesktop, standalone: m('(display-mode: standalone)') || m('(display-mode: window-controls-overlay)') || navigator.standalone === true, offer: !!offer, ua: navigator.userAgent, touch: navigator.maxTouchPoints || 0 });
  }
  /* Daylog for Windows and Mac: real files, saved by the browser at once (GitHub sends them as downloads). The same
     addresses as on landing.html. */
  const GET = 'https://github.com/kishore2494/daily-pulse/releases/latest/download/';
  const PROGRAM = {
    win: { name: 'Windows', file: 'Daylog.exe', then: ['Open <b>Daylog.exe</b>. It installs itself.', 'If Windows says it protected your PC, choose <b>More info</b>, then <b>Run anyway</b>. Daylog is not registered with Microsoft yet.'] },
    mac: { name: 'Mac', file: 'Daylog.dmg', then: ['Open <b>Daylog.dmg</b> and pull Daylog onto <b>Applications</b>.', 'Your Mac says it could not check Daylog and offers to throw it away. Nothing is wrong with the file, it is only not registered with Apple yet: choose <b>Done</b>, not the blue button (<b>Move to Bin</b> or <b>Move to Trash</b>). Then open <b>System Settings ▸ Privacy &amp; Security</b>, scroll down and choose <b>Open Anyway</b>. Only once.'] },
  };
  /* Which program fits this computer: 'win', 'mac', or '' (Linux, a phone, an iPad that calls itself a Mac). Pure. */
  function programOf(ua, touch) { return /Android|iPhone|iPad|iPod/.test(ua) ? '' : /Windows/.test(ua) ? 'win' : /Macintosh/.test(ua) && !(touch > 1) ? 'mac' : ''; }
  const program = () => window.DaylogDesktop ? '' : programOf(navigator.userAgent, navigator.maxTouchPoints || 0);
  const getLink = (os, cls) => `<a class="${cls}" data-dk-get="${os}" href="${GET}${PROGRAM[os].file}">Download for ${PROGRAM[os].name}</a>`;
  const HOW = {
    chrome: ['Open the browser menu (three dots, top right).', 'Choose <b>Cast, save and share</b>, then <b>Install page as app</b>.'],
    edge: ['Open the browser menu (three dots, top right).', 'Choose <b>More tools</b> or <b>Apps</b>, then <b>Install this site as an app</b>.'],
    safari: ['In the menu bar at the top of the screen, open <b>File</b>.', 'Choose <b>Add to Dock</b>, then <b>Add</b>. This needs macOS Sonoma or newer.'],
    'firefox-win': ['Look for the small window icon at the right end of the address bar and choose it to put Daylog on the taskbar.', 'No icon there? Open this page in Edge or Chrome and install it from there.'],
    firefox: ['Firefox on this system cannot install web apps.', 'Open this page in Chrome, Edge, Brave or Chromium and choose Install there. In Firefox, Daylog still works in a normal tab.'],
    ios: ['Tap the <b>Share</b> button.', 'Choose <b>Add to Home Screen</b>.'],
    android: ['Open the browser menu (three dots).', 'Choose <b>Add to Home screen</b> or <b>Install app</b>.'],
    other: ['Look for <b>Install</b> or <b>Add to desktop</b> in your browser menu.', 'If it is not there, open this page in Chrome, Edge or Brave.'],
  };
  function install(web) {
    const k = installKind(), os = program();
    if (os && !web) return sheet(`Daylog for ${PROGRAM[os].name}`, `<p class="hint">A small program, about 1 MB, with its own window. It can also count how long you use each app on this computer, once you say yes in it.</p>${getLink(os, 'btn btn-primary')}
      <ol class="dk-how">${PROGRAM[os].then.map(s => `<li>${s}</li>`).join('')}</ol>
      <p class="hint">It starts with an empty diary. To bring your days, connect the same Google Drive in both, or save a backup file here (Settings ▸ Backup &amp; restore) and choose it there.</p>
      ${k === 'installed' ? '' : '<button type="button" class="btn btn-ghost" id="dk-web">Add it from this browser instead</button>'}`);   // already added from the browser: Screen time still offers the program
    if (k === 'prompt') { const o = offer; offer = null; close(); o.prompt(); if (o.userChoice) o.userChoice.then(() => again(), () => {}); return; }
    if (!HOW[k]) return;
    if (k === 'ios' && window.AddHome) {   // the taps for this very iPhone, with pictures (addhome.js)
      const i = AddHome.now(), can = AddHome.STEPS[AddHome.planId(i)]; AddHome.style();
      return sheet('Daylog on your Home Screen', `<div class="dk-guide">${AddHome.guideHTML(i)}<p class="hint"><b>What you wrote here does not move by itself:</b> Safari and the Home Screen app keep separate diaries. Save a backup first (Settings ▸ Backup &amp; restore), then choose that file in the new app.</p></div>${can ? '<button type="button" class="btn btn-ghost" data-dk-x data-ah-point>Show me where to tap</button>' : ''}`);
    }
    sheet('Install Daylog', `<p class="hint">Daylog opens in its own window, with its own icon, and works offline.</p><ol class="dk-how">${HOW[k].map(s => `<li>${s}</li>`).join('')}</ol>
      <p class="hint">${k === 'safari' ? 'The app in the Dock starts empty: Safari keeps what you wrote here for itself. Save a backup first (Settings ▸ Backup &amp; restore), then choose that file in the app.' : 'Installing does not move your data. The installed app has the same data as this browser. To bring your phone’s data here, use Settings ▸ Backup &amp; restore.'}</p>`);
  }
  function installRow() {
    const k = installKind(); if (k === 'none' || k === 'installed') return '';
    return `<button class="set-row" id="set-install"><span class="set-ico">${icon('download', 21)}</span><span class="set-txt"><span class="set-lbl">${k === 'ios' ? 'Add to your Home Screen' : program() ? `Download for ${PROGRAM[program()].name}` : 'Install Daylog'}</span><span class="set-sub">${k === 'ios' ? 'Its own icon, and Safari cannot erase it' : program() ? 'Its own window, and app time for this computer' : 'Its own window and icon'}</span></span><span class="set-go" aria-hidden="true">›</span></button>`;
  }
  document.addEventListener('click', ev => { const t = ev.target.closest && ev.target.closest('#set-install, #dk-web'); if (t) install(t.id === 'dk-web'); });

  /* a small dialog, in the app's own dialog look */
  function sheet(title, html) {
    let m = $('dk-sheet'); if (!m) { m = document.createElement('div'); m.id = 'dk-sheet'; m.className = 'copy-modal'; document.body.appendChild(m);
      m.addEventListener('click', ev => { if (ev.target === m || ev.target.closest('[data-dk-x]')) close(); }); }
    m.innerHTML = `<div class="copy-box" role="dialog" aria-modal="true" aria-label="${title}"><div class="copy-head"><h2>${title}</h2></div>${html}<div class="copy-actions"><button type="button" class="btn btn-primary" data-dk-x>Done</button></div></div>`;
    m.classList.add('on'); const b = m.querySelector('[data-dk-x]'); if (b) b.focus();
  }
  function close() { const m = $('dk-sheet'); if (!m || !m.classList.contains('on')) return false; m.classList.remove('on'); m.innerHTML = ''; return true; }
  /* Esc closes whatever is open, on every shape. The app's own Esc handlers run first; this one acts only
     if the pop-up that was open at key-down is still there, so one press never closes two things. */
  let escOn = null;
  window.addEventListener('keydown', ev => { if (ev.key === 'Escape') { try { escOn = popOpenEl(); } catch (e) { escOn = null; } } }, true);
  window.addEventListener('keydown', ev => { if (ev.key !== 'Escape' || !escOn || ev.isComposing) return; const was = escOn; escOn = null;
    if (ev.defaultPrevented || popOpenEl() !== was) return; ev.preventDefault(); if (!close()) handleBack(); });

  /* ---------- the guided tour's card sits next to what it points at ----------
     Right of it, else left, below, above; with no free side, the corner that hides the least. */
  function besideAt(s, w, h, W, H) {
    const g = 16, e = 20, cl = (v, a, b) => Math.max(a, Math.min(v, b));
    if (!s) return { left: Math.round((W - w) / 2), top: Math.round((H - h) / 2) };
    const y = cl(s.top, e, H - h - e), x = cl(s.left, e, W - w - e);
    const free = [[s.right + g, y], [s.left - g - w, y], [x, s.bottom + g], [x, s.top - g - h]].filter(([l, t]) => l >= e && t >= e && l + w <= W - e && t + h <= H - e);
    const over = ([l, t]) => Math.max(0, Math.min(l + w, s.right) - Math.max(l, s.left)) * Math.max(0, Math.min(t + h, s.bottom) - Math.max(t, s.top));
    const [l, t] = free[0] || [[W - w - e, H - h - e], [W - w - e, e], [e, H - h - e], [e, e]].sort((a, b) => over(a) - over(b))[0];
    return { left: Math.round(l), top: Math.round(t) };
  }
  function beside(card, spot) {
    const p = besideAt(spot && spot.getBoundingClientRect(), card.offsetWidth, card.offsetHeight, document.documentElement.clientWidth, window.innerHeight);
    Object.assign(card.style, { left: p.left + 'px', top: p.top + 'px', right: 'auto', bottom: 'auto' });
  }

  /* ---------- "this phone" reads "this computer" on a computer ----------
     Only in the app's own small print (never in a box, a journal or a name), and only on screen: nothing
     is stored. A phone, a tablet and the Play app keep the words as written. */
  const isComputer = ua => /Windows NT|Macintosh|X11|CrOS/.test(ua || '') && !/Android|Mobile|jsdom/i.test(ua || '');
  const COPY = '.hint, .set-sub, .set-about, .wn-item, .fs-note, .st-foot, .lk-sub, .fresh-l, .ob-lead, .ob-inner li, .ob-privacy, .ob-points, .tour-b, .blk-nopic, .media-empty, .sg-peek, .toast, .confirm-box p';
  const device = t => t.replace(/\b([Tt])his phone\b/g, '$1his computer');
  function reword(node) {
    if (!node || node.nodeType !== 1) return;
    const list = [...(node.matches(COPY) ? [node] : []), ...node.querySelectorAll(COPY)];
    for (const el of list) { if (!/his phone/.test(el.textContent) || el.closest('[contenteditable]')) continue;
      const w = document.createTreeWalker(el, 4); let n; while ((n = w.nextNode())) if (/his phone/.test(n.data)) n.data = device(n.data); }
  }
  if (isComputer(navigator.userAgent) && !(navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)) && window.MutationObserver)
    new MutationObserver(ms => { for (const m of ms) if (m.type === 'characterData') reword(m.target.parentElement); else m.addedNodes.forEach(n => reword(n.nodeType === 3 ? n.parentElement : n)); })
      .observe(document.documentElement, { childList: true, subtree: true, characterData: true });

  const flip = () => { try { renderNav(); } catch (e) {} };
  [mq, mqFull].forEach(m => { if (m && m.addEventListener) m.addEventListener('change', flip); });

  /* On Screen time in a browser on a computer: the program is what counts there. */
  function getHTML() { const os = program(); return os ? `<span>To count the apps on this ${os === 'mac' ? 'Mac' : 'PC'}, use Daylog for ${PROGRAM[os].name}: a browser cannot see them.</span><button class="btn btn-primary btn-sm" id="set-install">Get Daylog for ${PROGRAM[os].name}</button>` : ''; }
  window.Desk = { on, nav, layout, install, installRow, getHTML, close, beside, _t: { besideAt, place, model, kindOf, programOf, PROGRAM, GET, colsFor, isComputer, device, COLS, U, GAP } };
})();
