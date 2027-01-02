/* How what you say is written down (speech.js), next to the language you speak: in its own letters, in English letters ("naan office
   ponen"), or in English. All of it happens on this device.
   latin   latin.js (rules) and data/latin/<script>.txt (words people spell another way, English words first)
   en      english-worker.js and one file per language, fetched once: the part "English" below
   What you really said is never lost: a changed text keeps the first one on its recording, as `orig` { t: what was said, out: what
   it became, as: latin | en }, which also goes along to your own Google Drive. The buttons under a recording change it back or to another
   form. A text you have edited yourself is never touched: then `out` or the paragraph in the journal no longer matches.
   The choice is dp.speech `as`, on this device like the language. Texts that wait for the English file are in dp.speech `turn`. */
(() => {
  'use strict';
  const NAME = { ta: 'Tanglish', hi: 'Hinglish', mr: '', te: 'Tenglish', kn: 'Kanglish', ml: 'Manglish', bn: '', gu: '', pa: '' };
  const TRY = { ta: ['நான் ஆபீஸ் போனேன்', 'naan office ponen'], hi: ['मैं ऑफिस गया', 'main office gaya'] };
  const SCRIPT = [['hi', /[\u0900-\u0963\u0966-\u097F]/g], ['bn', /[\u0980-\u09FF]/g], ['pa', /[\u0A00-\u0A7F]/g], ['gu', /[\u0A80-\u0AFF]/g], ['ta', /[\u0B80-\u0BFF]/g], ['te', /[\u0C00-\u0C7F]/g], ['kn', /[\u0C80-\u0CFF]/g], ['ml', /[\u0D00-\u0D7F]/g]];
  const E = s => escapeHtml(String(s)), S = () => Speech._.S(), put = o => Speech._.put(o), L = () => Speech._.L;
  const script = t => { let best = '', n = 0; SCRIPT.forEach(([c, r]) => { const k = (String(t).match(r) || []).length; if (k > n) { best = c; n = k; } }); return best; };   // the Indian letters most of a text is in, '' for none
  const English = window.DaylogEnglish || null;
  const latin = l => NAME[l] !== undefined, en = l => !!English && English.can(l), forms = l => [''].concat(latin(l) ? 'latin' : [], en(l) ? 'en' : []);   // '' = its own letters
  const mine = () => Speech._.langs().filter(l => forms(l).length > 1), as = () => { const a = S().as; return a && mine().some(l => forms(l).includes(a)) ? a : ''; };
  const own = l => (L()[l] ? L()[l][0].replace(/ \+ English$/, '') : 'its own') + ' letters', label = (f, l) => f === 'latin' ? 'English letters' + (l && NAME[l] ? ` (${NAME[l]})` : '') : f === 'en' ? 'English, translated (testing)' : l ? own(l) : 'Their own letters';

  /* ---------- one text into another form ---------- */
  const got = {};
  function loadLatin() { return got.js || (got.js = window.DaylogLatin ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'latin.js?v=' + APP_VERSION.slice(1); s.onload = ok; s.onerror = () => { got.js = null; s.remove(); no(new Error('latin.js')); }; document.head.appendChild(s); })); }
  const words = c => got[c] || (got[c] = fetch('data/latin/' + c + '.txt').then(r => { if (!r.ok) throw new Error('list ' + r.status); return r.text(); }).catch(() => { got[c] = null; return ''; }));   // without the list the rules still give something readable
  async function toLatin(t) { await loadLatin(); const lists = {}; for (const c of DaylogLatin.scripts(t)) lists[c] = await words(c); return DaylogLatin.text(t, lists); }
  const turn = (t, l, f) => f === 'latin' ? toLatin(t) : f === 'en' ? English.turn(t, l) : Promise.resolve(t);
  /* a recording that was just heard → { text, orig }; wait = it stays as it was said for now and is changed when the English file is here */
  async function first(t, l) {
    const f = as(); if (!f || !t || !forms(l).includes(f) || (f === 'latin' && !script(t))) return { text: t };
    try { if (f === 'en' && !English.ready(l)) return { text: t, wait: 1 }; const x = (await turn(t, l, f)).trim(); return x && x !== t ? { text: x, orig: { t, out: x, as: f } } : { text: t }; } catch (e) { try { logErr('write in', e); } catch (x) {} return { text: t, wait: f === 'en' ? 1 : 0 }; }
  }

  /* ---------- a text that is in the journal already ---------- */
  const said = r => r.orig && r.orig.out === r.transcript ? r.orig : null, langOf = r => r.said && r.said.l && L()[r.said.l] ? r.said.l : script((said(r) || { t: r.transcript }).t);
  const change = async (id, f) => {   // → true, false (no room), 'edited', 'gone'
    const r = Speech._.item(id); if (!r || r.del || !r.transcript) return 'gone'; const o = said(r), t = o ? o.t : r.transcript, l = langOf(r); if ((o ? o.as : '') === f) return true; if (!Speech._.inJournal(r)) return 'edited';
    const x = f ? (await turn(t, l, f)).trim() : t, n = Speech._.item(id); if (!x) return true; if (!n || n.transcript !== r.transcript || !Speech._.inJournal(n)) return 'edited';
    while (Speech._.typing()) await new Promise(k => setTimeout(k, 1500)); if (await Speech._.store(id, x, n.transcript) === false) return false;
    const m = Speech._.item(id); await Speech._.mark(id, { orig: f && m.transcript !== t ? { t, out: m.transcript, as: f } : undefined }); return true;
  };
  const list = () => [..._recs.values()].concat([..._media.values()].filter(r => r.kind === 'voice')).filter(r => r.transcript && !r.del && (!r.state || r.state === 'done') && Speech._.item(r.id));
  const older = f => list().filter(r => { const o = said(r), l = langOf(r); return l && forms(l).includes(f) && (o ? o.as : '') !== f && (o || script(r.transcript) || (f === 'en' && l !== 'en' && !latin(l))) && Speech._.inJournal(r); });
  let busy = null, left = 0, stop = false;   // busy: the ids being changed now
  async function many(ids, f) {
    if (busy) return; busy = ids.slice(); stop = false; let n = 0, kept = 0; paint();
    try { for (const id of ids) { left = busy.length; if (stop) break; const v = await change(id, f); if (v === false) break; v === 'edited' ? kept++ : n++; busy = busy.filter(x => x !== id); paint(); } }
    catch (e) { try { logErr('write in', e); } catch (x) {} toast(f === 'en' ? 'That did not work. Your text is unchanged.' : 'Connect to the internet once for this', true); busy = null; paint(); return; }
    busy = null; paint(); if (n || kept) toast(ids.length === 1 ? kept ? 'You changed this text in the journal, so it stays as it is' : `Changed, also in ${Speech._.item(ids[0]).day === todayStr() ? 'today’s journal' : 'the journal of ' + prettyDate(Speech._.item(ids[0]).day)}` : `${n} ${n === 1 ? 'text' : 'texts'} changed`);
  }
  const wait = id => put({ turn: [...new Set((S().turn || []).concat(id))] });
  async function waiting() { const q = (S().turn || []).filter(id => Speech._.item(id)), f = as(); if (!q.length || busy) return; if (f !== 'en') { put({ turn: null }); return; } const go = q.filter(id => English.ready(langOf(Speech._.item(id)))); if (!go.length) return; await many(go, 'en'); put({ turn: q.filter(id => !go.includes(id)) }); }

  /* ---------- the screen ---------- */
  const paint = () => { Speech._.redraw(); recRefresh(); refreshMediaSlots(); };
  function pickHTML() {   // under "I speak"
    const m = mine(), a = as(); if (!m.length) return ''; const l = m.length === 1 ? m[0] : '', all = [...new Set(m.flatMap(forms))], x = TRY[l || m[0]];
    return `<label class="sp-as">Write it in<select data-sp-as>${all.map(f => `<option value="${f}"${f === a ? ' selected' : ''}>${E(label(f, l))}</option>`).join('')}</select></label>${a === 'latin' && x ? `<p class="sp-ashint">${E(x[0])} becomes “${E(x[1])}”.</p>` : a === 'en' ? `<p class="sp-ashint">${English.hint(m)}</p>` : ''}`;
  }
  function olderHTML() {   // in the card on Recordings
    if (busy && busy.length > 1) return `<div class="sp-row"><span>Changing ${left} texts…</span> <button type="button" class="sp-now" data-wi-stop>Stop</button></div>`;
    const f = as(); if (!f || !_recReady || busy || (f === 'en' && !mine().every(l => !en(l) || English.ready(l)))) return ''; const n = older(f).length; return n ? `<button type="button" class="btn btn-ghost btn-sm sp-old" data-wi-old>Change ${n === 1 ? 'the older text' : 'the ' + n + ' older texts'} to ${f === 'en' ? 'English' : 'English letters'} too</button>` : '';
  }
  function formHTML(r, small) {   // under one text
    if (!r.transcript || r.missing) return ''; const o = said(r), l = langOf(r); if (!l || (!o && !script(r.transcript) && !(en(l) && l !== 'en'))) return ''; const f = forms(l), cur = o ? o.as : ''; if (f.length < 2 || (small && !o)) return '';
    if (busy && busy.includes(r.id)) return '<div class="sp-row"><span>Changing the text…</span></div>';
    return `<div class="wi-row" role="group" aria-label="Write this in">${f.map(x => `<button type="button" data-wi="${x}" data-wi-id="${r.id}" aria-pressed="${x === cur}">${E(x === 'en' ? 'English' : x ? NAME[l] || 'English letters' : own(l).replace(/ letters$/, ''))}</button>`).join('')}</div>`;
  }
  document.addEventListener('change', ev => { const t = ev.target; if (!t || !t.dataset || t.dataset.spAs == null) return; put({ as: t.value || null }); if (t.value === 'en') English.get(mine().filter(en)).then(waiting, () => {}); else if (t.value === 'latin') toLatin('அ').catch(() => {}); paint(); });
  document.addEventListener('change', ev => {   // the choice and its example follow the language, wherever they are shown (Recordings, Talk, AI on this phone)
    const t = ev.target; if (!t || !t.dataset || (t.dataset.spAs == null && t.dataset.spLang == null)) return; const f = t.dataset.spAs != null ? '[data-sp-as]' : `[data-sp-lang="${t.dataset.spLang}"]`;
    document.querySelectorAll('.sp-langs').forEach(b => { const had = b.contains(document.activeElement), d = document.createElement('div'); d.innerHTML = Speech.langsHTML(); b.replaceWith(d.firstElementChild); const n = had && document.querySelector('.sp-langs ' + f); if (n) n.focus({ preventScroll: true }); });
  });
  document.addEventListener('click', ev => {
    const t = ev.target.closest && ev.target.closest('[data-wi],[data-wi-old],[data-wi-stop]'); if (!t) return; ev.stopPropagation(); if (t.dataset.wiStop !== undefined) { stop = true; return; } if (busy) { toast('One moment, another text is being changed'); return; }
    if (t.dataset.wiOld !== undefined) { many(older(as()).map(r => r.id), as()); return; }
    const f = t.dataset.wi, id = t.dataset.wiId, l = langOf(Speech._.item(id)); if (t.getAttribute('aria-pressed') === 'true') return; buzz(8); if (f === 'en' && !English.ready(l)) { English.get([l]).then(() => many([id], 'en'), () => {}); toast('Fetching the file for English once'); return; } many([id], f);
  });
  setTimeout(() => { if (window.Speech && Speech.on() && as() === 'latin') mine().filter(latin).forEach(l => loadLatin().then(() => words(l === 'mr' ? 'hi' : l), () => {})); waiting(); }, 9000);   // the lists again after an update, so it works without internet
  window.WriteIn = { as, mine, forms, script, first, change, older, wait, waiting, pickHTML, olderHTML, formHTML, label, said, _: { toLatin, many, busy: () => busy } };
})();
