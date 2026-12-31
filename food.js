/* Photo to calories (Meals ▸ Photo): a picture of the plate, five guesses, a tap on the dish, a tap on the amount, and a range such as
   "370 to 620 kcal" on the meal. Everything happens on this device: the picture is shrunk to 256 × 256, read by a small network
   (photo-eye.js in food-worker.js) and dropped. It is not kept and not sent.
   The network gives a list of numbers for the picture; the file holds such a list for every dish name, and the closest names are the
   guesses. It never sees an amount: a photo cannot tell how deep a bowl is, so the amount is always the person's own tap.
   Calories: food-table.js. A dish typed by name needs no file at all, so this works before the download and without one.
   Its own memory: the numbers (never the picture) of a photo whose dish was tapped stay on this device, up to 150 of them. The next photo that is
   close to one of them lifts that dish: with one earlier photo of a dish the first guess was right 89 times in 100, without 73 (measured, learn.py).
   What is kept: on the meal itself, cal: { d: dish, u: amount, g: grams of one, q: how many, k, lo, hi } in dp.meals; and dp.food, on this
   device only: which file is here. The file (about 50 MB) comes once from daylog-models/, food.json names it. See small-ai-models.md. */
(() => {
  'use strict';
  const CACHE = 'daylog-food-1', API = 1;
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), BASE = new URL((local && localStorage.getItem('dp.foodBase')) || (window.DAYLOG_EDITION === 'foss' ? 'https://kishore2494.github.io/daylog-models/' : '../daylog-models/'), document.baseURI).href;
  const S = () => { const v = safeParse(localStorage.getItem('dp.food'), {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };
  const put = o => { const s = Object.assign(S(), o); Object.keys(s).forEach(k => s[k] == null && delete s[k]); safeSet('dp.food', JSON.stringify(s)); };
  const E = s => escapeHtml(String(s)), nap = ms => new Promise(r => setTimeout(r, ms)), up1 = s => s.charAt(0).toUpperCase() + s.slice(1);
  const simd = () => { try { return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])); } catch (e) { return false; } };
  const can = () => typeof Worker === 'function' && typeof caches !== 'undefined' && !!(self.crypto && crypto.subtle) && simd();

  /* ---------- the table ---------- */
  const LIST = FOOD_TABLE.split('\n').map(l => { const [n, k, s, a, r] = l.split('|'); return { n, k: +k, s: +s, r: +r, a: a.split(';').map(x => { const i = x.lastIndexOf('='); return [x.slice(0, i), +x.slice(i + 1)]; }) }; });
  const PIC = { '🥟': 'samosa,momos,dumplings,gyoza,modak,kachori,ravioli,veg puff,samosa chaat', '🍛': 'malai kofta,paneer butter masala,shahi paneer,kadai paneer,palak paneer,aloo gobi,aloo masala,dum aloo,bhindi masala,baingan bharta,misal pav,mutton curry,butter chicken,chicken curry,egg curry,fish curry,prawn curry,keema,thali,bisi bele bath', '🍢': 'paneer tikka,kebab,takoyaki,tandoori chicken,chicken 65,gobi manchurian', '🧆': 'pakora,bajji,bonda,medu vada,vada pav,dahi vada,falafel,cutlet,dabeli,pani puri,bhel puri,sev puri,meatballs,fried calamari,crab cakes', '🥘': 'pav bhaji,paella,huevos rancheros,baked beans,kothu parotta,stir fried vegetables', '🫓': 'poori,uttapam,parotta,papad,puttu,dhokla,ragi mudda', '🍥': 'jalebi,murukku', '🍮': 'gulab jamun,kheer,payasam,rasmalai,rasgulla,halwa,gajar halwa,creme brulee,panna cotta,chocolate mousse,bread pudding,tiramisu', '🍬': 'laddu,barfi,mysore pak,ghevar,baklava,macarons,dates', '🍦': 'kulfi,frozen yogurt', '🍨': 'ice cream', '🥣': 'coconut chutney,green chutney,rasam,curd,soup,poha,corn flakes,granola with yogurt,hummus,clam chowder,lobster bisque,french onion soup,miso soup,hot and sour soup,tomato soup,chicken soup,risotto,mashed potato', '🍊': 'orange,pomelo or grapefruit', '🍇': 'grapes,raisins', '🍉': 'watermelon', '🥭': 'papaya,mango', '🍍': 'pineapple', '🍐': 'pear,guava', '🍓': 'strawberries', '🥝': 'kiwi', '🥑': 'avocado,guacamole,avocado toast', '🍒': 'pomegranate,lychee or longan', '🍈': 'jackfruit', '🥥': 'coconut water', '🍪': 'biscuits', '🥔': 'baked potato,potato chips', '🍠': 'sweet potato', '🍫': 'chocolate bar,brownie', '🥜': 'almonds,cashews,mixture,peanuts', '🧃': 'juice,sugarcane juice', '🥤': 'soft drink,energy drink,milkshake,smoothie,protein shake,cold coffee', '🍋': 'lemonade', '🍺': 'beer', '🍷': 'wine', '🥃': 'whisky', '☕': 'hot chocolate', '🌯': 'shawarma,breakfast burrito,burrito', '🥩': 'baby back ribs,filet mignon,foie gras,prime rib,steak,beef carpaccio,beef tartare,pork chop', '🍩': 'donuts,beignets,churros', '🍲': 'bibimbap,kimchi,pho', '🥖': 'bruschetta,garlic bread,bun', '🥐': 'cannoli,croissant', '🍰': 'carrot cake,cheesecake,red velvet cake,strawberry shortcake,plain cake,chocolate cake', '🎂': 'birthday cake', '🧁': 'cup cakes,muffin', '🥧': 'apple pie', '🦪': 'mussels,oysters,scallops,ceviche,escargots', '🥪': 'croque madame,pulled pork sandwich,grilled cheese sandwich', '🌱': 'edamame', '🍟': 'french fries,poutine,onion rings', '🍝': 'gnocchi,lasagna,macaroni and cheese', '🍣': 'grilled salmon,sashimi,sushi,tuna tartare', '🌭': 'hot dog,sausages', '🌮': 'nachos,tacos,chicken quesadilla', '🍜': 'pad thai', '🥞': 'pancakes', '🧇': 'waffles', '🦆': 'peking duck', '🥯': 'bagel', '🍿': 'popcorn', '🌽': 'sweet corn', '🍱': 'tofu dish', '🥗': 'chicken salad' };   // where the meals' own guess (mealGuess) has only a bowl, or the wrong thing
  const PICS = {}; for (const k in PIC) PIC[k].split(',').forEach(d => { PICS[d] = k; });
  const BY = new Map(LIST.map(f => [f.n, f])), round = x => x < 100 ? Math.max(5, Math.round(x / 5) * 5) : Math.round(x / 10) * 10;
  const calc = (f, g, q) => { const k = f.k * g * q / 100; return k < 3 ? { k: 0, lo: 0, hi: 5 } : { k: round(k), lo: round(k * (1 - f.s / 100)), hi: round(k * (1 + f.s / 100)) }; };
  const STEPS = [.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20], many = q => q === .5 ? '½' : q % 1 ? Math.floor(q) + '½' : String(q);
  const amount = (u, q) => q === 1 ? u : many(q) + (q < 1 ? ' ' : ' × ') + u, num = n => n.toLocaleString('en-US');
  /* the words someone types: every word must start a word of the name; names that begin with it come first */
  const OTHER = { roti: 'chapati', phulka: 'chapati', puri: 'poori', dahi: 'curd', yogurt: 'curd', yoghurt: 'curd', tea: 'chai', coke: 'soft drink', cola: 'soft drink', pepsi: 'soft drink', rice: 'white rice', maggi: 'instant noodles', bhindi: 'bhindi masala', okra: 'bhindi masala', brinjal: 'baingan bharta', eggplant: 'baingan bharta', sabzi: 'mixed vegetable curry', sabji: 'mixed vegetable curry', curry: 'mixed vegetable curry', kuzhambu: 'sambar', chapathi: 'chapati', dosai: 'plain dosa', vadai: 'medu vada', bonda: 'bonda', bajji: 'bajji', egg: 'boiled eggs', omelet: 'omelette', donut: 'donuts', doughnut: 'donuts', fries: 'french fries', chips: 'potato chips', noodles: 'hakka noodles', shrimp: 'prawn curry', mutton: 'mutton curry', chicken: 'chicken curry', fish: 'fish curry', cake: 'plain cake', bread: 'bread toast', toast: 'bread toast', parathas: 'paratha', porotta: 'parotta', chaat: 'samosa chaat', oatmeal: 'oats porridge', porridge: 'oats porridge', cereal: 'corn flakes', coffee: 'filter coffee', whiskey: 'whisky', cookies: 'biscuits', cookie: 'biscuits', lamb: 'mutton curry', cupcake: 'cup cakes', chickpea: 'chole', chana: 'chole', lentils: 'dal', daal: 'dal', payasam: 'payasam', lemonade: 'lemonade', nimbu: 'lemonade' };
  function find(q) {
    const w = q.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').trim().split(/\s+/).filter(Boolean); if (!w.length) return [];
    const hit = LIST.filter(f => w.every(x => f.n.split(/[ -]/).some(p => p.startsWith(x)))).sort((a, b) => (a.n.startsWith(w[0]) ? 0 : 1) - (b.n.startsWith(w[0]) ? 0 : 1) || a.n.length - b.n.length);
    const o = Object.keys(OTHER).filter(k => w[0].length > 2 && k.startsWith(w[0])).map(k => BY.get(OTHER[k])).filter(f => f && !hit.includes(f)); return (OTHER[w[0]] ? o.concat(hit) : hit.concat(o)).slice(0, 12);
  }
  /* a meal's own name ("Aloo paratha & curd") -> the dish it is mostly about */
  function match(name) { const n = String(name || '').toLowerCase().trim(); if (BY.has(n)) return BY.get(n); const h = LIST.filter(f => n.includes(f.n)).sort((a, b) => b.n.length - a.n.length)[0]; return h || find(n)[0] || null; }

  /* ---------- the file ---------- */
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  let info = null, getting = null;
  async function list() { if (info) return info; const r = await fetch(BASE + 'food.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('list ' + r.status); const j = await r.json(); if (j.off || j.api !== API || !j.eye) throw new Error('off'); return info = Object.assign({ size: j.eye.parts.reduce((s, p) => s + p[0], 0) }, j.eye); }
  const have = async () => { const p = S().parts; if (!p) return false; const c = await caches.open(CACHE); for (const u of p) if (!(await c.match(u))) return false; return true; };
  function get(on) {
    if (getting) { getting.on = on; return getting.p; }
    const me = getting = { on, ac: new AbortController() }, off = me.ac.signal; me.p = (async () => { try {
      const w = await list(), c = await caches.open(CACHE), urls = w.parts.map((p, i) => BASE + w.file + '.' + i + '?' + p[1].slice(0, 12)); let got = 0;
      for (let i = 0; i < urls.length; i++) {
        if (!(await c.match(urls[i]))) { let b; for (let n = 0; ; n++) try { const r = await fetch(urls[i], { cache: 'no-store', signal: off }); if (!r.ok) throw new Error('part ' + r.status); b = await r.arrayBuffer(); if (hex(await crypto.subtle.digest('SHA-256', b)) !== w.parts[i][1]) throw new Error('damaged'); break; } catch (e) { if (n > 1 || off.aborted) throw e; await nap(1200 * (n + 1)); } if (off.aborted) throw new Error('stopped'); await c.put(urls[i], new Response(b)); }
        got += w.parts[i][0]; me.on(got, w.size);
      }
      if (off.aborted) throw new Error('stopped'); put({ id: w.id, eye: w.sees || w.id, parts: urls }); for (const q of await c.keys()) if (!urls.includes(q.url) && q.url !== SEEN) await c.delete(q);
    } finally { getting = null; } })(); return me.p;
  }

  /* ---------- the worker, ended after a quiet minute: it holds about 100 MB while it works ---------- */
  let wk = null, ready = null, n = 0, t0 = 0; const wait = new Map();
  function end() { clearTimeout(t0); if (wk) wk.terminate(); wk = ready = null; wait.forEach(x => x[1](new Error('stopped'))); wait.clear(); }
  function ask(o, tr, on) {
    clearTimeout(t0); if (!wk) { wk = new Worker('food-worker.js?v=' + APP_VERSION.slice(1)); wk.onerror = e => { if (e.preventDefault) e.preventDefault(); end(); };
      wk.onmessage = e => { const d = e.data, x = wait.get(d.k); if (!x) return; if (d.at != null) { if (x[2]) x[2](d.at); return; } wait.delete(d.k); if (!wait.size) t0 = setTimeout(end, 60000); d.err ? x[1](new Error(d.err)) : x[0](d); }; }
    return new Promise((ok, no) => { const k = ++n; wait.set(k, [ok, no, on]); wk.postMessage(Object.assign({ k }, o), tr || []); });
  }
  const start = () => ready || (ready = ask({ load: { cache: CACHE, parts: S().parts } }), ready.catch(() => { ready = null; }), ready);

  /* ---------- what was on earlier photos: [[dish, 768 whole numbers as text]…], newest first, only for the kind of reader they were made with (food.json: eye.sees); a better file of the same kind keeps them ---------- */
  const SEEN = BASE + 'food-seen', cos = (a, b) => { let s = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { s += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; } return s / Math.sqrt(x * y || 1); };
  async function seen() { try { const r = await (await caches.open(CACHE)).match(SEEN), j = r && await r.json(); return j && j.id === S().eye ? j.list : []; } catch (e) { return []; } }
  async function remember(dish, v) { try { const l = await seen(); l.unshift([dish, btoa(String.fromCharCode(...new Uint8Array(v.buffer, v.byteOffset, v.length)))]); await (await caches.open(CACHE)).put(SEEN, new Response(JSON.stringify({ id: S().eye, list: l.slice(0, 150) }))); } catch (e) {} }
  function rank(r, mem) {   // closeness to the name, plus a lift from the closest earlier photo of that dish
    const at = new Map(r.names.map((n, i) => [n, i])), up = {}; let best = 0; for (const [d, b] of mem) { const c = cos(r.v, Int8Array.from(atob(b), x => x.charCodeAt(0))); best = Math.max(best, c); if (at.has(d) && c > .5) up[d] = Math.max(up[d] || 0, (c - .5) * .2); }
    const f = r.names.slice(0, r.foods).map((n, i) => [n, r.s[i] + (up[n] || 0), r.s[i]]).sort((a, b) => b[1] - a[1]); let no = -1, top = -1; for (let i = 0; i < r.s.length; i++) if (i < r.foods) top = Math.max(top, r.s[i]); else no = Math.max(no, r.s[i]);
    return { top: f.slice(0, 12).map(x => x[0]), none: best < .75 && (no > top || top < .08) };
  }

  /* ---------- the picture: the middle square, 256 × 256, halved step by step so that nothing flickers ---------- */
  async function shrink(file, size) {
    let im; try { im = await createImageBitmap(file, { imageOrientation: 'from-image', resizeWidth: 1024, resizeQuality: 'medium' }); } catch (e) { im = await new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(file); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = () => { URL.revokeObjectURL(u); no(new Error('picture')); }; i.src = u; }); }
    const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, q = Math.min(w, h); if (!q) throw new Error('picture'); let s = Math.max(size, Math.min(1024, q)), c = document.createElement('canvas');
    c.width = c.height = s; let g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, (w - q) / 2, (h - q) / 2, q, q, 0, 0, s, s); if (im.close) im.close(); const show = c;
    while (s > size) { const t = Math.max(size, s >> 1), d = document.createElement('canvas'); d.width = d.height = t; g = d.getContext('2d', { willReadFrequently: t === size }); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, s, s, 0, 0, t, t); c = d; s = t; }
    return { data: c.getContext('2d').getImageData(0, 0, size, size).data, url: await new Promise(r => show.toBlob(b => r(b ? URL.createObjectURL(b) : ''), 'image/jpeg', .85)) };
  }

  /* ---------- the sheet ---------- */
  let st = null;   // { step, day, slot, file, url, guess: [dish], none, added: [meal ids], dish, u, q, edit: meal id }
  const el = () => document.getElementById('fd-sheet'), isOpen = () => !!st;
  const icon2 = (n, s) => mlSvg(n, s || 18), emo = d => PICS[d] || mealGuess(d).emoji;
  function open(o) {
    if (!el()) { const d = document.createElement('div'); d.id = 'fd-sheet'; d.className = 'sharesheet ml-scrim'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Photo to calories'); document.body.appendChild(d); d.addEventListener('click', tap); d.addEventListener('input', typed); }
    const h = new Date().getHours(); st = Object.assign({ step: 'start', day: todayStr(), slot: h < 11 ? 'b' : h < 16 ? 'l' : h < 19 ? 's' : 'd', added: [], q: 1, u: 0 }, o);
    if (st.edit) { const p = mealPlan().find(x => x.id === st.edit); if (!p) { st = null; return; } st.day = p.day; st.slot = p.slot; const c = p.cal, f = c ? BY.get(c.d) : null; if (f) { const i = f.a.findIndex(a => a[0] === c.u); pick(f, i < 0 ? 0 : i, c.q); } else { const m = match(p.name); if (m) pick(m); else { st.step = 'type'; st.text = p.name; } } }
    if (can()) { list().then(w => { if (st && (st.step === 'start' || st.step === 'need')) paint(); const c = navigator.connection; if (S().id && S().id !== w.id && (!c || (!c.saveData && c.type !== 'cellular'))) get(() => {}).catch(() => {}); }, () => {});   // a better file is out: fetched quietly, used from the next start of the reader
      have().then(y => { if (st) { st.have = y; if (y) start().catch(() => {}); } }); }
    paint(); el().classList.add('on');
  }
  function close() { if (st && st.url) URL.revokeObjectURL(st.url); st = null; const e = el(); if (e) { e.classList.remove('on'); e.innerHTML = ''; } mealsRefresh(); }
  function back() {   // the phone's Back button: one step, then out
    if (!st) return false; const s = st;
    if (s.step === 'pick' && !s.edit) s.step = s.guess ? 'guess' : 'type'; else if (s.step === 'type' && !s.edit && (s.guess || s.file)) s.step = s.guess ? 'guess' : 'need'; else { close(); return true; }
    paint(); return true;
  }
  function pick(f, u, q) { st.dish = f; st.u = u || 0; st.q = q || 1; st.step = 'pick'; }
  const mb = b => Math.max(1, Math.round(b / 1e6)) + ' MB';
  function head(t, sub, bk) { return `<div class="ml-grip" aria-hidden="true"></div><div class="ml-sh-h">${bk ? `<button class="ml-x" data-fd="back" aria-label="Back">${icon2('chevL')}</button>` : ''}<div class="ml-sh-t"><b id="fd-t" tabindex="-1">${t}</b>${sub ? `<span>${sub}</span>` : ''}</div><button class="ml-x" data-fd="close" aria-label="Close">${icon2('x')}</button></div>`; }
  const shot = (cls, on) => st.url ? `<div class="fd-pic ${cls || ''}"><img src="${st.url}" alt="Your photo">${on || ''}</div>` : '';
  const row = (f, i, big) => { const a = f.a[0], c = calc(f, a[1], 1); return `<button class="fd-row ${big ? 'big' : ''}" data-fd-dish="${E(f.n)}"><span class="ml-emo" aria-hidden="true">${emo(f.n)}</span><span class="fd-row-t"><b>${E(up1(f.n))}</b><span>${c.k ? `about ${num(c.k)} kcal a ${E(a[0])}` : 'almost no calories'}</span></span>${icon2('chevR', 18)}</button>`; };
  const slots = () => `<div class="ml-slots" role="radiogroup" aria-label="Meal">${MEAL_SLOTS.map(o => `<button class="ml-slotb ml-s-${o.k} ${o.k === st.slot ? 'on' : ''}" data-fd-slot="${o.k}" role="radio" aria-checked="${o.k === st.slot}">${icon2(o.ico, 14)}${o.label}</button>`).join('')}</div>`;
  function html() {
    const s = st;
    if (s.step === 'start') return head(s.added.length ? 'Anything else?' : 'What did you eat?', E(mealDayLabel(s.day)))
      + `<div class="fd-start"><div class="fd-ways">${can() ? `<button class="fd-way main" data-fd="camera">${icon2('camera', 26)}<span>Take a photo</span></button><button class="fd-way" data-fd="gallery">${icon2('image', 24)}<span>Choose a photo</span></button>` : ''}<button class="fd-way" data-fd="type">${icon2('search', 24)}<span>Type the dish</span></button></div>
        ${s.added.length ? '' : again()}<p class="ml-sh-note">${can() ? 'The photo is read on this device. It is not sent anywhere and not kept.' : 'This browser cannot read photos, but typing the dish works.'}</p></div>`;
    if (s.step === 'need') return head('One file first', s.busy ? 'You can keep using Daylog meanwhile' : 'Needed once, then it works offline')
      + shot('small') + (s.busy ? `<div class="fd-bar" role="progressbar" aria-label="Download" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div><p class="ml-sh-note" id="fd-got">Starting…</p>`
        : `<p class="fd-p">${s.err ? E(s.err) : `To see what is on the plate, Daylog needs a file${info ? ` of ${mb(info.size)}` : ''}. It stays on this device, so your photos never have to leave it.`}</p><button class="btn btn-primary ml-go" data-fd="get">${s.err ? 'Try again' : `Get the file${info ? ` (${mb(info.size)})` : ''}`}</button><button class="fd-plain" data-fd="type">Type the dish instead</button>`);
    if (s.step === 'look') return head('Looking…', 'A few seconds') + shot('look', '<i class="fd-scan" aria-hidden="true"></i>') + `<div class="fd-bar" role="progressbar" aria-label="Looking at the photo" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>`;
    if (s.step === 'guess') { const g = s.guess.filter(f => !s.done || !s.done.includes(f.n));
      if (s.none && !s.added.length) return head('I do not see a dish', 'Come closer, use more light, or type it') + shot('small')
        + `<div class="fd-ways"><button class="fd-way" data-fd="again">${icon2('camera', 24)}<span>Another photo</span></button><button class="fd-way" data-fd="type">${icon2('search', 24)}<span>Type the dish</span></button></div><p class="fd-or">Or is it one of these?</p><div class="fd-rows">${g.slice(0, 3).map(f => row(f)).join('')}</div>`;
      return head(s.added.length ? 'What else is on the plate?' : 'Is it one of these?', s.added.length ? E(s.last) : 'Tap the one you ate') + shot('small')
        + `<div class="fd-rows">${g.slice(0, 5).map((f, i) => row(f, i, !i && !s.added.length)).join('')}<button class="fd-row none" data-fd="type"><span class="ml-emo" aria-hidden="true">${icon2('search', 20)}</span><span class="fd-row-t"><b>${s.added.length ? 'Something else' : 'None of these'}</b><span>type the dish</span></span>${icon2('chevR', 18)}</button></div>`
        + (s.added.length ? `<button class="btn btn-primary ml-go" data-fd="close">Done</button>` : `<button class="fd-plain" data-fd="again">Another photo</button>`); }
    if (s.step === 'type') return head('Type the dish', E(mealDayLabel(s.day)), !!(s.guess || s.file) && !s.edit) + `<label class="ml-q">${icon2('search', 17)}<input type="search" id="fd-q" placeholder="Dosa, pizza, banana…" autocomplete="off" maxlength="60" enterkeyhint="search" value="${E(s.text || '')}"></label><div class="fd-rows" id="fd-res">${found()}</div>`;
    if (s.step === 'pick') { const f = s.dish, a = f.a[s.u], c = calc(f, a[1], s.q), i = STEPS.indexOf(s.q);
      return head(E(up1(f.n)), 'How much?', !s.edit) + `<div class="fd-units" role="radiogroup" aria-label="Size">${f.a.map((x, j) => `<button class="ml-f ${j === s.u ? 'on' : ''}" data-fd-u="${j}" role="radio" aria-checked="${j === s.u}">${E(up1(x[0]))}<small>${x[1] < 10 ? x[1] : Math.round(x[1])} g</small></button>`).join('')}</div>
        <div class="fd-step"><button class="fd-pm" data-fd="less" ${i <= 0 ? 'disabled' : ''} aria-label="Less">${icon2('minus', 22)}</button><b aria-live="polite">${many(s.q)}</b><button class="fd-pm" data-fd="more" ${i >= STEPS.length - 1 ? 'disabled' : ''} aria-label="More">${icon2('plus', 22)}</button></div>
        <div class="fd-sum" aria-live="polite"><b>${c.k ? `About ${num(c.k)} kcal` : 'Almost no calories'}</b>${c.k ? `<span>likely between ${num(c.lo)} and ${num(c.hi)}</span>` : ''}</div>
        ${s.edit ? '' : slots()}<button class="btn btn-primary ml-go" data-fd="add">${s.edit ? 'Save' : `Add to ${mealSlotLabel(s.slot).toLowerCase()}`}</button>
        <p class="ml-sh-note">Worked out from ${f.r ? 'a plain recipe' : 'an average dish'}. How much oil and sugar went in changes it. Not medical advice.</p>`; }
    return '';
  }
  /* what was eaten lately, the same meal of the day first: one tap adds it again with the same amount */
  function usual() {
    const seen = {}, from = addDays(todayStr(), -45); mealPlan().forEach(p => { if (!p.eaten || !p.cal || !(p.cal.k > 0) || p.day < from || p.day > todayStr()) return; const k = p.name.toLowerCase(), x = seen[k] || (seen[k] = { p, n: 0 }); x.n += p.slot === st.slot ? 3 : 1; if (p.day >= x.p.day) x.p = p; });
    const now = new Set(mealPlan().filter(p => p.day === st.day && p.slot === st.slot).map(p => p.name.toLowerCase())); return Object.keys(seen).filter(k => !now.has(k)).map(k => seen[k]).sort((a, b) => b.n - a.n || (a.p.day < b.p.day ? 1 : -1)).slice(0, 3).map(x => x.p);
  }
  const again = () => { const u = usual(); return u.length ? `<p class="fd-or">Eaten lately, one tap to add to ${mealSlotLabel(st.slot).toLowerCase()}</p><div class="fd-rows">${u.map(p => `<button class="fd-row" data-fd-again="${E(p.id)}"><span class="ml-emo" aria-hidden="true">${E(p.emoji || '🍲')}</span><span class="fd-row-t"><b>${E(p.name)}</b><span>${mealCalText(p)} · ${E(amount(p.cal.u, p.cal.q))}</span></span>${icon2('plus', 18)}</button>`).join('')}</div>` : ''; };
  function found() { const q = (st.text || '').trim(), r = q ? find(q) : ['idli', 'chapati', 'white rice', 'dal', 'chicken curry', 'chai', 'banana'].map(x => BY.get(x)).filter(Boolean);
    return r.map((f, i) => row(f, i)).join('') || `<p class="ml-sh-note">“${E(q)}” is not in the list of ${LIST.length} dishes. Try a simpler word, such as “curry” or “rice”.</p>`; }
  function paint() { const e = el(); if (!e || !st) return; const was = e.dataset.step; e.innerHTML = `<div class="ml-card fd-card">${html()}</div>`; if (was !== st.step) { e.dataset.step = st.step; const f = st.step === 'type' ? document.getElementById('fd-q') : document.getElementById('fd-t'); if (f) f.focus({ preventScroll: true }); } else e.firstChild.style.animation = 'none'; }
  function bar(x, t) { const b = el() && el().querySelector('.fd-bar'); if (!b) return; b.setAttribute('aria-valuenow', Math.round(x * 100)); b.firstChild.style.transform = `scaleX(${x})`; const g = document.getElementById('fd-got'); if (g && t) g.textContent = t; }

  /* ---------- from a photo to guesses ---------- */
  async function took(file) {
    if (!st || !file) return; const me = st; st.file = file; st.guess = null; st.done = []; st.none = false; st.v = null;
    try { const p = await shrink(file, 256); if (st !== me) return; if (st.url) URL.revokeObjectURL(st.url); st.url = p.url; st.data = p.data; } catch (e) { if (st === me) toast('That picture could not be opened. Try another one.', true); return; }
    if (!(await have())) { if (st !== me) return; st.step = 'need'; paint(); return; } look();
  }
  async function look() {
    const me = st; st.step = 'look'; st.err = ''; paint();
    try { await start(); const r = await ask({ see: st.data }, [], x => { if (st === me) bar(x); }), k = rank(r, await seen()); if (st !== me) return; st.guess = k.top.map(x => BY.get(x)).filter(Boolean); st.none = k.none; st.v = r.v; st.step = 'guess'; paint(); buzz(8); }
    catch (e) { if (st !== me) return; const gone = /missing/.test(e.message); if (gone) put({ id: null, eye: null, parts: null }); else try { logErr('food', e); } catch (x) {} st.step = 'need'; st.err = gone ? 'The file is no longer on this device: the browser cleared it to make room.' : 'This device could not read the photo. Typing the dish works.'; paint(); }
  }
  async function fetchIt() {
    const me = st; st.busy = true; st.err = ''; paint(); if (!navigator.onLine) { st.busy = false; st.err = 'You are offline. The file is needed once, then this works without internet.'; paint(); return; }
    try { await get((g, t) => { if (st && st.busy) bar(g / t, `${Math.round(g / 1e6)} of ${mb(t)}`); }); if (st) st.have = true; if (st === me) { st.busy = false; if (st.data) look(); else { st.step = 'start'; paint(); } } else if (!st) toast('Photo to calories is ready'); }
    catch (e) { if (st === me) { st.busy = false; st.err = /quota/i.test(e.name + e.message) ? 'There is not enough room on this device for the file.' : e.message === 'off' || /^list/.test(e.message) ? 'The file is not available right now. Typing the dish works.' : 'The download stopped. It goes on where it left off.'; paint(); } }
  }
  function camera(how) { let i = document.getElementById('fd-' + how); if (!i) { i = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', id: 'fd-' + how, hidden: true }); if (how === 'camera') i.setAttribute('capture', 'environment'); i.addEventListener('change', () => { const f = i.files && i.files[0]; i.value = ''; took(f); }); document.body.appendChild(i); } i.click(); }
  function add() {
    const f = st.dish, a = f.a[st.u], cal = Object.assign({ d: f.n, u: a[0], g: a[1], q: st.q }, calc(f, a[1], st.q)); buzz(12);
    if (st.edit) { const plan = mealPlan(), p = plan.find(x => x.id === st.edit); if (p) { p.cal = cal; if (!mealSavePlan(plan)) { toast('Could not save: this phone has no room left.', true); return; } } close(); toast(`${up1(f.n)}: about ${num(cal.k)} kcal`); return; }
    const past = st.day <= todayStr(), it = mealAdd(st.day, st.slot, { name: up1(f.n), emoji: emo(f.n) }, Object.assign({ cal }, past ? { eaten: true } : {})); if (!it) { toast('Could not save: this phone has no room left.', true); return; }
    st.added.push(it.id); st.last = `Added ${f.n}, about ${num(cal.k)} kcal`; (st.done = st.done || []).push(f.n); mealsRefresh(); if (st.v) remember(f.n, st.v);
    if (st.guess) { st.step = 'guess'; paint(); } else { const id = it.id, t = st.last; close(); undoToast(t, () => { mealSavePlan(mealPlan().filter(x => x.id !== id)); mealsRefresh(); }); }
  }
  function tap(e) {
    const t = e.target; if (!st) return; if (!t.closest('.ml-card')) { close(); return; } let b;
    if ((b = t.closest('[data-fd-dish]'))) { pick(BY.get(b.dataset.fdDish)); paint(); return; }
    if ((b = t.closest('[data-fd-again]'))) {
      const p = mealPlan().find(x => x.id === b.dataset.fdAgain); if (!p) return; const it = mealAdd(st.day, st.slot, { name: p.name, emoji: p.emoji }, Object.assign({ cal: Object.assign({}, p.cal) }, st.day <= todayStr() ? { eaten: true } : {})); buzz(12);
      if (!it) { toast('Could not save: this phone has no room left.', true); return; } close(); undoToast(`Added ${p.name}, ${mealCalText(p)}`, () => { mealSavePlan(mealPlan().filter(x => x.id !== it.id)); mealsRefresh(); }); return;
    }
    if ((b = t.closest('[data-fd-u]'))) { st.u = +b.dataset.fdU; paint(); const x = el().querySelector(`[data-fd-u="${st.u}"]`); if (x) x.focus({ preventScroll: true }); return; }
    if ((b = t.closest('[data-fd-slot]'))) { st.slot = b.dataset.fdSlot; paint(); return; }
    if (!(b = t.closest('[data-fd]'))) return; const a = b.dataset.fd;
    if (a === 'close') close(); else if (a === 'back') back(); else if (a === 'camera' || a === 'gallery') camera(a); else if (a === 'type') { st.step = 'type'; st.text = ''; paint(); } else if (a === 'again') { st.step = 'start'; st.guess = null; paint(); }
    else if (a === 'get') fetchIt(); else if (a === 'add') add(); else if (a === 'less' || a === 'more') { st.q = STEPS[Math.max(0, Math.min(STEPS.length - 1, STEPS.indexOf(st.q) + (a === 'more' ? 1 : -1)))]; buzz(5); paint(); const x = el().querySelector(`[data-fd="${a}"]`); if (x && !x.disabled) x.focus({ preventScroll: true }); }
  }
  function typed(e) { if (e.target.id !== 'fd-q' || !st) return; st.text = e.target.value; const r = document.getElementById('fd-res'); if (r) r.innerHTML = found(); }
  async function forget() { end(); if (getting) { const p = getting.p; getting.ac.abort(); await p.catch(() => {}); } put({ id: null, eye: null, parts: null }); try { await caches.delete(CACHE); } catch (e) {} }
  window.Food = { open, back, isOpen, close, forget, can, fetch: on => { if (!getting) return get(on); const o = getting.on; getting.on = (a, b) => { o(a, b); on(a, b); }; return getting.p; }, _t: { PIC, LIST, find, match, calc, amount, seen, rank, st: () => st } };
})();
