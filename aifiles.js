/* AI on this phone (Settings): the three files Daylog can read with, in one place. The maker, 1 Jan 2027: "in settings itself, can we have a separate
   page, download the vision model for the meals, the one for the entire data and journal, and voice to text, instead of asking the first time".
     photo   calories from a photo          food.js     about 55 MB
     voice   what you say becomes text      speech.js   about 40 MB, depends on the language
     words   understands what you write     mind.js     about 21 MB
   The page only shows and starts them; each file is fetched, checked, used and deleted by its own module. Asking at the first use stays,
   because most people never open Settings: here is where one gets them all at once, sees what is there, and deletes it. */
(() => {
  'use strict';
  const E = s => escapeHtml(String(s)), KEYS = ['photo', 'voice', 'words'];
  const A = {
    photo: { ico: 'camera', t: 'Calories from a photo', d: 'Take a photo of your plate. It names the dish and counts the calories.', use: 'Used in Meals', mb: 55 },
    voice: { ico: 'mic', t: 'Your voice becomes text', d: 'Talk, and your words are written into the journal of that day.', use: 'Used by Talk on the Log, and in Recordings', mb: 40 },
    words: { ico: 'search', t: 'Understands what you write', d: 'Finds a day by what you meant, brings back a thought you had before, and sees what you write about most.', use: 'Used in Search, in your journal and in Your words', mb: 21 },
  };
  const st0 = k => { const v = safeParse(localStorage.getItem(k), {}); return v && typeof v === 'object' ? v : {}; };
  let run = null, err = {}, hide = {}, sure = null, sureT = 0, tick = 0, sig = '', all = false;   // run: the photo file while it is fetched, { got, size }
  const part = n => { const m = /(\d+) of (\d+) MB/.exec(n || ''); return m && +m[2] ? +m[1] / +m[2] : 0; };
  /* one helper as the page needs it: { ok: works on this device, got: ready, busy, p: 0 to 1, note } */
  function of(k) {
    if (k === 'photo') return { ok: !window.Food || Food.can(), got: !!st0('dp.food').id, busy: !!run, p: run && run.size ? run.got / run.size : 0, note: run && run.size ? `${Math.round(run.got / 1e6)} of ${Math.round(run.size / 1e6)} MB` : '' };
    const M = k === 'voice' ? window.Speech : window.Mind; if (!M || !M.can() || hide[k]) return { ok: false };
    const s = M.state(), got = M.ready(), paused = !!s.s.off; return { ok: true, on: M.on(), got, paused, busy: M.on() && !got && !!s.busy, p: part(s.note), note: got ? '' : s.note || '' };
  }
  const have = () => KEYS.filter(k => of(k).ok), left = () => have().filter(k => !of(k).got && !of(k).paused);
  function sub() { const h = have(), n = h.filter(k => of(k).got).length; return !h.length ? 'Not possible on this device' : n ? `${n} of ${h.length} ready · nothing you log is sent` : 'Photos, voice and meaning · nothing you log is sent'; }

  const bar = p => `<span class="sp-bar" aria-hidden="true"><i style="width:${Math.max(3, Math.round(p * 100))}%"></i></span>`;
  const say = (k, x) => x.got ? 'Ready. Works without internet.' : x.paused ? 'Paused for now by a version check.' : x.busy ? 'Downloading' + (x.note ? ': ' + (/(\d+ of \d+ MB)/.exec(x.note) || [x.note])[0] : '…') : err[k] || (x.on && x.note) || `One download of about ${A[k].mb} MB`;
  function card(k) {
    const a = A[k], x = of(k); if (!x.ok) return '';
    return `<div class="card ai-c${x.got ? ' ok' : ''}" data-ai-card="${k}"><div class="ai-h"><span class="ai-ico" aria-hidden="true">${icon(a.ico, 22)}</span><div><h2>${a.t}</h2><p>${a.d}</p></div></div>
      ${k === 'voice' && !x.busy ? Speech.langsHTML() : ''}
      <div class="ai-f"><span class="ai-s" data-ai-say="${k}" aria-live="polite">${x.got ? icon('tick', 16) : ''}<span>${E(say(k, x))}</span></span>${x.busy ? `<button type="button" class="ai-del" data-ai-stop="${k}" aria-label="Stop the download: ${a.t}">Stop</button>` : x.got ? `<button type="button" class="ai-del" data-ai-del="${k}" aria-label="Delete the file: ${a.t}">${sure === k ? 'Tap again to delete' : 'Delete'}</button>` : x.paused ? '' : `<button type="button" class="btn btn-primary btn-sm" data-ai-get="${k}" aria-label="Download: ${a.t}">Download</button>`}</div>
      <div data-ai-bar="${k}">${x.busy ? bar(x.p) : ''}</div><p class="ai-use">${a.use}</p></div>`;
  }
  const cell = () => { const c = navigator.connection; return !!c && (c.saveData || c.type === 'cellular'); };
  function inner() {
    const l = left(), n = l.reduce((s, k) => s + A[k].mb, 0), busy = have().some(k => of(k).busy);
    if (!have().length) return '<div class="card"><p>This browser cannot run them. The Android app, or a newer browser, can.</p></div>';
    return `<div class="card ai-top"><p>Small AI helpers that run on this device. Each is downloaded once and then works without internet. <b>Your photos, your voice and your words are never sent.</b></p>
      ${l.length > 1 && !all && !busy ? `<button type="button" class="btn btn-primary" data-ai-all>Download all · about ${n} MB</button>${cell() ? '<p class="ai-cell">You are on mobile data now. On Wi-Fi it costs you nothing.</p>' : ''}` : ''}</div>
      ${KEYS.map(card).join('')}<p class="hint ai-foot">Deleting a file never deletes anything you logged. You can download it again.</p>`;
  }
  const html = () => `<div id="ai-page">${inner()}</div>`, box = () => document.getElementById('ai-page');
  const sigOf = () => KEYS.map(k => { const x = of(k); return [x.ok, x.got, x.busy, x.paused, x.on].join(); }).join('|') + sure + all + JSON.stringify(err);
  function draw() { const b = box(); if (!b) return; const f = document.activeElement, q = f && b.contains(f) ? f.dataset.aiGet || f.dataset.aiDel || f.dataset.aiStop : ''; b.innerHTML = inner(); sig = sigOf(); if (q) { const n = b.querySelector(`[data-ai-get="${q}"],[data-ai-del="${q}"],[data-ai-stop="${q}"]`); if (n) n.focus({ preventScroll: true }); } }
  function step() {   // twice a second while the page is on the screen: a new state draws the page again, a download in progress only moves its line
    const b = box(); if (!b || !isOn('settings')) { clearInterval(tick); tick = 0; return; }
    if (sigOf() !== sig) { const a = document.activeElement; if (!(a && a.tagName === 'SELECT' && b.contains(a))) draw(); return; }
    KEYS.forEach(k => { const x = of(k); if (!x.busy) return; const s = b.querySelector(`[data-ai-say="${k}"] span`), g = b.querySelector(`[data-ai-bar="${k}"] i`), t = say(k, x); if (s && s.textContent !== t) s.textContent = t; if (g) g.style.width = Math.max(3, Math.round(x.p * 100)) + '%'; });
  }
  function start() { sig = sigOf(); if (!tick) tick = setInterval(step, 500); if (window.Speech && Speech.can()) Speech.offer().then(v => { hide.voice = !v; }, () => {}); }

  async function get(k) {
    delete err[k]; if (!navigator.onLine) { err[k] = 'You are offline. Connect once to download it.'; draw(); return; }
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {}
    if (k === 'photo') {
      if (run) return; run = { got: 0, size: 0 }; draw();
      try { await foodLoad(); if (!Food.can()) { run = null; draw(); return; } await Food.fetch((got, size) => { run = { got, size }; }); toast('Photo to calories is ready, in Meals'); }
      catch (e) { if (/abort|stopped/i.test(e.name + e.message)) delete err.photo; else err.photo = /off/.test(e.message) ? 'Paused for now. Please try again later.' : /quota/i.test(e.name + e.message) ? 'There is not enough free space on this device.' : 'The download stopped. Tap to go on where it was.'; }
      run = null; draw(); return;
    }
    const M = k === 'voice' ? Speech : Mind, p = M.on() ? M.check(true) : M.set(true); setTimeout(step, 60); await p; draw();
  }
  async function stop(k) {   // what came so far goes too: half a file is of no use, and on Wi-Fi it is quick to fetch again
    all = false; if (k === 'photo') { await foodForget(); toast('Stopped'); } else await (k === 'voice' ? Speech : Mind).set(false); delete err[k]; draw();
  }
  async function getAll() { all = true; draw(); try { for (const k of left()) { if (!all) break; await get(k); } } finally { all = false; draw(); } }
  async function del(k) {
    if (sure !== k) { sure = k; clearTimeout(sureT); sureT = setTimeout(() => { sure = null; draw(); }, 4000); draw(); return; }
    clearTimeout(sureT); sure = null; if (k === 'photo') { await foodForget(); if (!window.Food) localStorage.removeItem('dp.food'); toast('Deleted. Your meals are untouched.'); } else await (k === 'voice' ? Speech : Mind).set(false); draw();
  }
  document.addEventListener('click', ev => { const t = ev.target.closest && ev.target.closest('[data-ai-get],[data-ai-del],[data-ai-stop],[data-ai-all]'); if (!t) return; buzz(12); if (t.dataset.aiGet) get(t.dataset.aiGet); else if (t.dataset.aiDel) del(t.dataset.aiDel); else if (t.dataset.aiStop) stop(t.dataset.aiStop); else getAll(); });
  window.AiFiles = { html, sub, start, of, get, getAll, left };
})();
