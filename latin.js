/* English letters for Indian scripts, the way people type them in chats: நான் இன்னைக்கு ஆபீஸ் போனேன் → "naan innaikku office ponen".
   DaylogLatin.text(s, lists): every word of an Indian script in English letters; words already in English letters, numbers, emoji and
   punctuation stay as they are, native digits become 0-9, spaces and line breaks stay. lists: { ta: text of data/latin/ta.txt, … }
   (any of them may be missing: then the rules alone). DaylogLatin.scripts(s): which lists a text needs, e.g. ['ta'].
   A word goes: its list (the usual spelling of frequent words, English words written in the script: ஆபீஸ் → office) → an English word
   of the list with an ending (ஆபீஸுக்கு → officekku) → the rules below. The lists: tools/latin-words.mjs. No DOM: page, worker or node. */
((root) => {
  'use strict';
  // The nine script blocks have the same layout (ISCII): offset 0x15 is ka in each of them. Odia has no list, the rules only.
  const BLOCK = ['hi', 'bn', 'pa', 'gu', 'or', 'ta', 'te', 'kn', 'ml'], LIST = { hi: 'hi', bn: 'bn', pa: 'pa', gu: 'gu', ta: 'ta', te: 'te', kn: 'kn', ml: 'ml' };
  const DEAD = -1, INH = 0, VIR = 0x4D, PAIR = [0x15, 0x17, 0x1A, 0x1C, 0x1F, 0x21, 0x24, 0x26, 0x2A, 0x2C];   // k g ch j t d t d p b: the next letter is the same with h
  const C = { 0x15: 'k', 0x16: 'kh', 0x17: 'g', 0x18: 'gh', 0x19: 'ng', 0x1A: 'ch', 0x1B: 'chh', 0x1C: 'j', 0x1D: 'jh', 0x1E: 'nj', 0x1F: 't', 0x20: 'th', 0x21: 'd', 0x22: 'dh', 0x23: 'n',
    0x24: 't', 0x25: 'th', 0x26: 'd', 0x27: 'dh', 0x28: 'n', 0x29: 'n', 0x2A: 'p', 0x2B: 'ph', 0x2C: 'b', 0x2D: 'bh', 0x2E: 'm', 0x2F: 'y', 0x30: 'r', 0x31: 'r', 0x32: 'l', 0x33: 'l', 0x34: 'zh', 0x35: 'v',
    0x36: 'sh', 0x37: 'sh', 0x38: 's', 0x39: 'h' };
  const NUKTA = { 0x15: 'q', 0x16: 'kh', 0x17: 'g', 0x1C: 'z', 0x21: 'd', 0x22: 'dh', 0x2B: 'f', 0x2F: 'y', 0x30: 'r', 0x38: 'sh' };   // the letter with a dot below
  const PRE = { hi: { 0x58: [0x15, 1], 0x59: [0x16, 1], 0x5A: [0x17, 1], 0x5B: [0x1C, 1], 0x5C: [0x21, 1], 0x5D: [0x22, 1], 0x5E: [0x2B, 1], 0x5F: [0x2F, 1], 0x29: [0x28, 0], 0x31: [0x30, 0], 0x34: [0x33, 0], 0x72: [0x05, 0] },
    bn: { 0x5C: [0x21, 1], 0x5D: [0x22, 1], 0x5F: [0x2F, 1], 0x4E: [0x24, 2], 0x70: [0x30, 0], 0x71: [0x35, 3] }, pa: { 0x59: [0x16, 1], 0x5A: [0x17, 1], 0x5B: [0x1C, 1], 0x5C: [0x21, 1], 0x5E: [0x2B, 1], 0x33: [0x32, 0], 0x36: [0x36, 0] },
    ml: { 0x7A: [0x23, 2], 0x7B: [0x28, 2], 0x7C: [0x30, 2], 0x7D: [0x32, 2], 0x7E: [0x33, 2], 0x7F: [0x15, 2], 0x4E: [0x30, 2] }, or: { 0x5C: [0x21, 1], 0x5D: [0x22, 1], 0x5F: [0x2F, 1], 0x71: [0x35, 3] } };   // [consonant, 1 nukta / 2 without vowel / 3 w]
  const V = { 0x05: 'a', 0x06: 'aa', 0x07: 'i', 0x08: 'ee', 0x09: 'u', 0x0A: 'oo', 0x0B: 'ru', 0x0C: 'lu', 0x0D: 'e', 0x0E: 'e', 0x0F: 'e', 0x10: 'ai', 0x11: 'o', 0x12: 'o', 0x13: 'o', 0x14: 'au', 0x60: 'ru', 0x61: 'lu' };
  // Per language: long vowels, the vowel in a bare consonant, whether it is dropped the Hindi way, and letters that differ.
  const OPT = {
    ta: { aa: 'aa', ee: 'ee', oo: 'oo', E: 'e', O: 'o', td: 'd', kg: 'g', vdh: 'th', sch: 's', cch: 0, tth: 0, fa: 1 },
    hi: { aa: 'a', ee: 'i', oo: 'u', E: 'e', O: 'o', drop: 1, ph: 'f', chh: 'chh', ri: 'ri' },
    gu: { aa: 'a', ee: 'i', oo: 'u', E: 'e', O: 'o', drop: 1, ph: 'f', chh: 'chh', ri: 'ru' },
    pa: { aa: 'a', ee: 'i', oo: 'u', E: 'e', O: 'o', drop: 1, ph: 'f', chh: 'ch', ri: 'ri' },
    bn: { aa: 'a', ee: 'i', oo: 'u', E: 'e', O: 'o', drop: 2, inh: 'o', ai: 'oi', au: 'ou', ph: 'f', chh: 'ch', ri: 'ri', y: 'j', v: 'b' },
    or: { aa: 'a', ee: 'i', oo: 'u', E: 'e', O: 'o', inh: 'a', ph: 'ph', chh: 'chh', ri: 'ru', y: 'j' },
    te: { aa: 'aa', ee: 'ee', oo: 'oo', E: 'e', O: 'o', ph: 'ph', chh: 'chh', ri: 'ru' },
    kn: { aa: 'a', ee: 'i', oo: 'u', E: 'e', O: 'o', ph: 'ph', chh: 'ch', ri: 'ru' },
    ml: { aa: 'aa', ee: 'ee', oo: 'oo', E: 'e', O: 'o', ph: 'f', chh: 'ch', ri: 'ri', end: 'u' }
  };
  const blockOf = c => c >= 0x900 && c < 0xD80 ? BLOCK[(c - 0x900) >> 7] : '';
  const isMark = o => (o >= 0x3E && o <= 0x4D) || o === 0x01 || o === 0x02 || o === 0x03 || o === 0x3C || o === 0x57 || o === 0x62 || o === 0x63 || o === 0x70 || o === 0x71 || o === 0x75;

  // A word → its sounds: { c: consonant offset or 0, v: vowel offset, INH (the bare consonant) or DEAD, nk: dot below, m: anusvara/visarga, w: 1 for a w }
  function units(w, lang) {
    const base = 0x900 + (BLOCK.indexOf(lang) << 7), pre = PRE[lang] || {}, out = []; let twice = 0;
    for (const ch of w) {
      const o = ch.codePointAt(0) - base, last = out[out.length - 1];
      if (o < 0 || o > 0x7F) { if (ch === '‍' && last && last.c && last.v === DEAD && lang === 'ml') last.chillu = 1; continue; }
      if (lang === 'ta' && o === 0x03) out.push({ c: 0, v: 0, m: 0x03 });
      else if (pre[o]) { const [c, k] = pre[o]; if (c === 0x05) out.push({ c: 0, v: 0x05 }); else out.push({ c, v: k === 2 ? DEAD : INH, nk: k === 1, w: k === 3, chillu: k === 2 && lang === 'ml', twice }); twice = 0; }
      else if (o >= 0x15 && o <= 0x39) { out.push({ c: o, v: INH, twice }); twice = 0; }
      else if ((o >= 0x05 && o <= 0x14) || o === 0x60 || o === 0x61) out.push({ c: 0, v: o });
      else if (lang === 'pa' && (o === 0x72 || o === 0x73)) out.push({ c: 0, v: o === 0x72 ? 0x05 : 0x09, carrier: 1 });
      else if (o === 0x3C) { if (last && last.c) last.nk = true; }
      else if (o === VIR) { if (last && last.c) last.v = DEAD; }
      else if ((o >= 0x3E && o <= 0x4C) || o === 0x57 || o === 0x62 || o === 0x63) {
        const v = o === 0x57 ? 0x14 : o >= 0x62 ? o - 2 : o - 0x38;
        if (last && (last.c && last.v === INH || last.carrier)) { last.v = v; last.carrier = 0; } else if (last && last.c === 0 && o === 0x57) last.v = 0x14; else out.push({ c: 0, v });
      }
      else if (o === 0x01 || o === 0x02 || o === 0x03 || o === 0x70) { if (last) last.m = o === 0x70 ? 0x02 : o; else out.push({ c: 0, v: 0, m: o }); }
      else if (o === 0x71) twice = 1;
      else if (o === 0x75 && last) last.yak = 1;
    }
    return out;
  }
  const vowel = (v, o, lang) => v === 0x0D && lang !== 'ta' ? 'a' : v === 0x06 ? o.aa : v === 0x08 ? o.ee : v === 0x0A ? o.oo : v === 0x0F ? o.E : v === 0x13 ? o.O : v === 0x10 && o.ai ? o.ai : v === 0x14 && o.au ? o.au : v === 0x0B || v === 0x60 ? o.ri || 'ru' : V[v] || '';
  const stop = c => c === 0x15 || c === 0x1A || c === 0x1F || c === 0x24 || c === 0x2A || c === 0x31;
  const live = u => !!u && (u.c === 0 ? u.v > 0 : u.v !== DEAD);

  // Tamil: one letter stands for k/g, s/ch, t/d, th/dh, p/b: which one depends on the neighbours.
  function tamil(us, o) {
    let s = '';
    for (let i = 0; i < us.length; i++) {
      const u = us[i], p = us[i - 1], n = us[i + 1], deadP = p && p.c && p.v === DEAD ? p.c : 0, mid = live(p);
      if (!u.c) { if (u.m === 0x03 && n && n.c === 0x2A) { s += 'f'; i++; if (us[i].v !== DEAD) s += vowel(us[i].v || 0x05, o); continue; } s += u.v > 0 ? vowel(u.v, o, 'ta') : u.m === 0x03 ? 'h' : ''; continue; }
      let c = u.c, l;
      if (c === 0x15) l = deadP === 0x19 ? 'g' : deadP && !stop(deadP) && deadP !== 0x15 ? o.kg : mid ? o.kg : 'k';
      else if (c === 0x1A) l = deadP === 0x1A ? 'ch' : deadP === 0x1E ? 'j' : deadP === 0x1F || deadP === 0x31 ? 'ch' : u.v === DEAD && !n ? 'ch' : !p ? o.sch : 's';
      else if (c === 0x1F) l = deadP === 0x1F ? 't' : deadP === 0x23 || mid ? 'd' : deadP ? 't' : u.v === DEAD ? 't' : o.td || 't';
      else if (c === 0x24) l = deadP === 0x24 ? 'th' : deadP === 0x28 || deadP === 0x29 ? 'dh' : i === 1 && !p.c ? 'dh' : mid ? o.vdh : 'th';   // அது adhu, அதிகம் adhigam
      else if (c === 0x2A) l = deadP === 0x2E || deadP === 0x29 || deadP === 0x23 ? 'b' : mid && o.pb ? 'b' : 'p';
      else if (c === 0x31) l = deadP === 0x29 ? 'dr' : 'r';
      else if (c === 0x1E) l = n && n.c === 0x1A && u.v === DEAD ? 'n' : 'nj';
      else if (c === 0x19) l = n && n.c === 0x15 && u.v === DEAD ? 'n' : 'ng';
      else l = C[c];
      if (u.v === DEAD) l = c === 0x15 ? 'k' : c === 0x1F ? 't' : c === 0x2A ? 'p' : c === 0x1A ? 'ch' : c === 0x24 ? 'th' : c === 0x2F && p ? (n && n.c === 0x2F ? 'y' : 'i') : l;   // no vowel after it: never g, d, b; ய் after a vowel is i
      if (u.v === DEAD && n && n.c === c) l = c === 0x1A ? ['', 'c', 'ch'][o.cch] : c === 0x24 ? ['', 't', 'th'][o.tth] : c === 0x31 ? 't' : l;   // the first of two: ச்ச ch, த்த tth, ற்ற tr
      // ா at the end is one a in a word of three syllables or more, and after a double letter (அம்மா amma, சந்தோஷமா sandhoshama); short words keep aa (வா vaa)
      const fa = o.fa && u.v === 0x06 && !n && (us.filter(live).length > 2 || deadP === c);
      s += l + (u.v === DEAD ? '' : fa ? 'a' : vowel(u.v || 0x05, o));
    }
    return s;
  }
  // Hindi, Gujarati, Punjabi, Bengali drop the bare vowel at the end and between a vowel and a full syllable: कमरा kamra, करना karna.
  function drops(us, o) {
    const d = [], L = us.length - 1; if (!o.drop || L < 1) return d;
    const last = us[L], before = us[L - 1];
    if (o.drop === 2) { if (last.c && last.v === INH && !last.m && !(before.c && before.v === DEAD) && !(last.c === 0x24 && before.v === 0x07)) d[L] = 1; }   // Bengali: not after two consonants or -ito
    else if (last.c && last.v === INH && !last.m && !(before.c && before.v === DEAD && (last.c === 0x2F || last.c === 0x30 || last.c === 0x35))) d[L] = 1;
    for (let i = L - 1; i >= 1; i--) { const u = us[i], n = us[i + 1]; if (u.c && u.v === INH && !u.m && live(us[i - 1]) && n.c && n.v !== DEAD && !d[i + 1] && !u.twice) d[i] = 1; }
    return d;
  }
  function rules(w, lang, opt) {
    const o = Object.assign({}, OPT[lang], opt), us = units(w, lang); if (lang === 'ta') return tamil(us, o);
    const d = drops(us, o), inh = o.inh || 'a', late = lang === 'hi' || lang === 'gu' || lang === 'pa' || lang === 'bn' || lang === 'or'; let s = '';
    for (let i = 0; i < us.length; i++) {
      const u = us[i], n = us[i + 1], p = us[i - 1];
      if (u.c) {
        let l = u.nk && NUKTA[u.c] ? ((lang === 'bn' || lang === 'pa') && (u.c === 0x21 || u.c === 0x22) ? (u.c === 0x21 ? 'r' : 'rh') : NUKTA[u.c]) : C[u.c];
        if (lang === 'ml') { if (u.c === 0x24) l = 'th'; else if (u.c === 0x1F) l = (u.v !== DEAD || !n) && (live(p) || p && p.c === 0x23 && p.v === DEAD) ? 'd' : 't';
          else if (u.c === 0x2A && p && p.c === 0x2E && p.v === DEAD) l = 'b'; else if (u.c === 0x15 && p && p.c === 0x19 && p.v === DEAD) l = 'g'; else if (u.c === 0x19 && n && n.c === 0x15 && u.v === DEAD) l = 'n'; }   // Malayalam: ത th, ട between vowels d, മ്പ mb, ങ്ക ng
        if (u.c === 0x2B && !u.nk) l = o.ph; else if (u.c === 0x1B) l = o.chh; else if (u.c === 0x2F && !u.nk && o.y && !(p && p.c && p.v === DEAD)) l = o.y;
        if (lang === 'bn' && u.c === 0x2C && p && p.c && p.v === DEAD && p.c !== 0x2E) l = 'w';   // ব after a consonant: bishwas
        if (lang === 'bn' && u.c === 0x2F && p && p.c && p.v === DEAD && u.v === 0x06) l = '';   // ম্যা: ma
        if (u.c === 0x35 || u.w) l = p && p.c && p.v === DEAD && late ? 'w' : o.v || 'v';
        if (u.c === 0x1E && n && n.c === 0x1A) l = 'n'; if (u.c === 0x1C && n && n.c === 0x1E && u.v === DEAD) { s += lang === 'hi' || lang === 'gu' ? 'gy' : 'gn'; i++; u.v = n.v; u.m = n.m; l = ''; }
        if (lang === 'ml' && u.c === 0x31) l = p && p.c === 0x31 && p.v === DEAD || p && p.c === 0x28 && p.v === DEAD ? 't' : 'r';
        if (u.twice) l = l[0] + l;
        if (u.v === DEAD && n && n.c && !u.chillu) {   // a consonant before another: two of the same are written twice, ch + chh once
          if (n.c === u.c && l.length > 1 && !(lang === 'ml' && (u.c === 0x1E || u.c === 0x19 || u.c === 0x1A || u.c === 0x24))) l = l[0];
          else if (n.c === u.c + 1 && PAIR.indexOf(u.c) >= 0) l = u.c === 0x1A ? '' : l[0];
          else if (lang === 'ml' && (u.c === 0x1E || u.c === 0x19 || u.c === 0x1A || u.c === 0x24) && n.c === u.c) l = '';
          else if (lang === 'ml' && u.c === 0x31 && n.c === 0x31) l = 't';
        }
        s += l;
        if (u.v === INH) { if (!d[i]) s += inh; } else if (u.v > 0) s += vowel(u.v, o, lang); else if (u.v === DEAD && !n && o.end && !u.chillu) s += o.end;
      } else if (u.v > 0) s += vowel(u.v, o, lang);
      if (u.m === 0x02) { const nx = n && n.c, lab = nx === 0x2A || nx === 0x2B || nx === 0x2C || nx === 0x2D || nx === 0x2E || (lang === 'te' || lang === 'kn') && nx >= 0x2F && nx !== 0x31 && nx !== 0x34;
        s += lang === 'bn' ? 'ng' : lang === 'ml' ? 'm' : lab ? 'm' : !n && (lang === 'te' || lang === 'kn' || lang === 'or') ? 'm' : 'n'; }
      else if (u.m === 0x01) s += o.cb === undefined ? 'n' : o.cb; else if (u.m === 0x03) s += 'h';
    }
    return s;
  }

  // A list: "native latin" per line, "=latin" for an English word; "~ ending ending …" are the endings that may follow an English word.
  const parsed = new Map();
  function parse(t) {
    if (t && typeof t === 'object') return t; if (typeof t !== 'string' || !t) return null; let p = parsed.get(t); if (p) return p;
    p = { w: new Map(), en: new Set(), end: [] };
    for (const line of t.split('\n')) { if (!line || line[0] === '#') continue; if (line[0] === '~') { p.end = line.slice(1).trim().split(' ').filter(Boolean).sort((a, b) => b.length - a.length); continue; }
      const k = line.indexOf(' '); if (k < 1) continue; let v = line.slice(k + 1); const w = line.slice(0, k); if (v[0] === '=') { v = v.slice(1); p.en.add(w); } p.w.set(w, v); }
    if (parsed.size > 8) parsed.clear(); parsed.set(t, p); return p;
  }
  function word(w, lang, list) {
    w = w.normalize('NFC'); const p = parse(list);
    if (p) {
      const v = p.w.get(w); if (v !== undefined) return v;
      const base = 0x900 + (BLOCK.indexOf(lang) << 7);
      for (const e of p.end) {   // an English word with an ending: ஆபீஸுக்கு → office + kku
        if (e.length >= w.length || w.slice(-e.length) !== e) continue; const raw = w.slice(0, -e.length), o = e.codePointAt(0) - base, V = String.fromCodePoint(base + VIR), k = raw.length;
        const twice = k > 3 && raw[k - 2] === V && (raw[k - 1] === raw[k - 3] || lang === 'ta' && raw.slice(-3) === 'ங்க');   // ஜிம்ம + ுக்கு: ஜிம், the m written twice; போரிங்க + ா: போரிங்
        const stem = [raw, o >= 0x3E && o <= 0x4C ? raw + V : '', twice ? raw.slice(0, -1) : ''].find(x => x && p.en.has(x));   // ஆபீஸ + ுக்கு: the word is ஆபீஸ்
        if (!stem) continue; const a = rules(w, lang), b = rules(stem, lang); let t = a.indexOf(b) === 0 ? a.slice(b.length) : rules(e, lang);
        if (twice && stem.length < k && (t[0] === b[b.length - 1] || t[0] === 'g' || t[0] === 'k')) t = t.slice(1);
        const en = p.w.get(stem);
        if (lang !== 'hi' && lang !== 'bn' && lang !== 'gu' && lang !== 'pa' && o === 0x41 && t[0] === 'u' && (lang !== 'ta' || /^u(kk|l)/.test(t))) t = t.slice(1);   // ஆபீஸுக்கு: officekku, not officeukku
        if (lang === 'ta') { if (en[en.length - 1] === 'y' && t[0] === 'y' || en[en.length - 1] === 'w' && t[0] === 'v') t = t.slice(1); t = t.replace(/^([yv]?)(aa|ai$)/, '$1a').replace(/^lla/, 'la'); }   // ஸ்லோவா slowa   // one way: latea, supera, laptopa, sundayum
        return en + t;
      }
    }
    return rules(w, lang);
  }
  function text(s, lists) {
    s = String(s == null ? '' : s); if (!/[ऀ-ൿ]/.test(s)) return s; lists = lists || {};
    const parts = []; let out = '', w = '', wl = '';
    const flush = () => { if (w) { parts.push(out, [w.normalize('NFC'), wl]); out = ''; } w = ''; wl = ''; };
    for (const ch of s) {
      const c = ch.codePointAt(0), l = blockOf(c), o = l ? (c - 0x900) & 0x7F : -1;
      if (l && o >= 0x66 && o <= 0x6F) { flush(); out += String(o - 0x66); }
      else if (c === 0x964 || c === 0x965) { flush(); out += '.'; }
      else if (l && (l === wl || !w || !isMark(o))) { if (l !== wl) flush(); w += ch; wl = l; }
      else if ((c === 0x200C || c === 0x200D) && w) w += ch;
      else { flush(); out += ch; }
    }
    flush(); parts.push(out); out = '';
    for (let i = 0; i < parts.length; i++) {
      const x = parts[i]; if (typeof x === 'string') { out += x; continue; }
      const nx = parts[i + 2], pv = parts[i - 2], tl = x[1] === 'ta' && lists.ta && parse(lists.ta);
      const verb = x[1] === 'ta' && VERB[x[0]] && (/^\s+$/.test(parts[i + 1]) && nx && /^பண்ண/.test(nx[0]) || AFTER[x[0]] && tl && pv && tl.en.has(pv[0]) && /^\s+$/.test(parts[i - 1]));   // ஆன் பண்ணி: on panni; வீடியோ கால்: video call
      out += verb ? VERB[x[0]] : word(x[0], x[1], LIST[x[1]] ? lists[LIST[x[1]]] : null);
    }
    return out;
  }
  // Tamil words that are an English verb before பண்ணு (ஆன் பண்ணி on panni), and a Tamil word otherwise (கால் kaal, leg)
  const AFTER = { 'கால்': 1, 'கால்ல': 1, 'கால்ஸ்': 1 };   // and after an English word
  const VERB = { 'கால்ல': 'callla', 'கால்ஸ்': 'calls', 'ஆன்': 'on', 'ஆஃப்': 'off', 'ஆப்': 'off', 'கால்': 'call', 'மிஸ்': 'miss', 'செக்': 'check', 'புக்': 'book', 'செட்': 'set', 'சேவ்': 'save', 'போஸ்ட்': 'post', 'டைப்': 'type', 'ஓப்பன்': 'open', 'க்ளோஸ்': 'close', 'ஷேர்': 'share', 'சைன்': 'sign', 'பிக்': 'pick', 'டிராப்': 'drop', 'ட்ராப்': 'drop', 'ஸ்டார்ட்': 'start', 'பிளான்': 'plan', 'ப்ளான்': 'plan', 'வாஷ்': 'wash', 'வெயிட்': 'wait', 'க்ளீன்': 'clean', 'கிளீன்': 'clean', 'பேக்': 'pack', 'பே': 'pay', 'ட்ரை': 'try', 'டிரை': 'try', 'யூஸ்': 'use', 'லாக்': 'lock' };
  function scripts(s) {
    const seen = []; for (const ch of String(s == null ? '' : s)) { const l = LIST[blockOf(ch.codePointAt(0))]; if (l && seen.indexOf(l) < 0) seen.push(l); } return seen;
  }
  root.DaylogLatin = { text, scripts, word, rules, parse };
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this);
