// English letters for Indian scripts (latin.js) with the word lists in data/latin. Made-up sentences only.
//   node tests/latin.js
import fs from 'node:fs'; await import('../latin.js'); const L = globalThis.DaylogLatin, R = [], dir = new URL('../data/latin/', import.meta.url);
const lists = {}; for (const l of ['ta', 'hi', 'te', 'kn', 'ml', 'bn', 'gu', 'pa']) { const f = new URL(l + '.txt', dir); if (fs.existsSync(f)) lists[l] = fs.readFileSync(f, 'utf8'); }
const ok = (n, v, x) => { R.push(!!v); console.log((v ? 'ok   ' : 'FAIL ') + n + (v || x === undefined ? '' : ' → ' + JSON.stringify(x))); };
const eq = (s, want) => { const got = L.text(s, lists); ok(s + ' → ' + want, got === want, got); };
const one = (s, ...want) => { const got = L.text(s, lists); ok(s + ' → ' + want.join(' / '), want.includes(got), got); };
/* what stays as it is */
eq('', ''); eq('Went to the office at 9:30, then home 🙂', 'Went to the office at 9:30, then home 🙂'); ok('nothing at all', L.text(null) === '' && L.text(undefined, lists) === '');
eq('௧௨௩ ১২৩ ४५६ ౭౮ ೯೦ ൧ ૨ ੩', '123 123 456 78 90 1 2 3'); eq('नमस्ते।\nकैसे हो?', 'namaste.\nkaise ho?');
ok('lists are not needed', L.text('நான் வீட்டுக்கு போனேன்') === 'naan veettukku ponen', L.text('நான் வீட்டுக்கு போனேன்'));
/* which lists */
ok('scripts: one', JSON.stringify(L.scripts('இன்னைக்கு office')) === '["ta"]'); ok('scripts: several, in order', JSON.stringify(L.scripts('मैं ঘর నేను ஆம்')) === '["hi","bn","te","ta"]');
ok('scripts: none', JSON.stringify(L.scripts('just English 123')) === '[]' && JSON.stringify(L.scripts('')) === '[]');
/* Tamil: the way people write it */
eq('நான் இன்னைக்கு ஆபீஸ் போனேன்', 'naan innaikku office ponen'); eq('ரொம்ப', 'romba'); eq('வீட்டுக்கு', 'veettukku'); eq('நல்ல', 'nalla'); eq('இருந்துச்சு', 'irundhuchu');
eq('பழம்', 'pazham'); eq('தம்பி', 'thambi'); eq('குடிச்சேன்', 'kudichen'); eq('கொஞ்சம்', 'konjam'); eq('ரெண்டு', 'rendu'); eq('நன்றி', 'nandri'); one('அது', 'athu', 'adhu');
one('சாப்பிட்டேன்', 'saapitten', 'sapten', 'saptten', 'saappitten');
/* Tamil: English words in Tamil letters, also with Tamil endings */
eq('மீட்டிங்', 'meeting'); eq('டாக்டர்', 'doctor'); eq('பஸ்', 'bus'); eq('ப்ராஜெக்ட்', 'project'); eq('வீக்கெண்ட்', 'weekend');
eq('ஆபீஸுக்கு', 'officekku'); eq('மீட்டிங்ல', 'meetingla'); eq('பஸ்ல', 'busla'); eq('ஜிம்முக்கு போகல', 'gymkku pogala'); eq('டென்ஷனா இருக்கு', 'tensionaa irukku');
eq('இன்னைக்கு office-ல meeting இருந்தது 3 மணிக்கு!', 'innaikku office-la meeting irunthathu 3 manikku!');
eq('Priya வீட்டுக்கு வந்தா.', 'Priya veettukku vandhaa.');
/* Hindi (Devanagari) */
eq('मैं आज ऑफिस गया था', 'main aaj office gaya tha'); one('कमरा', 'kamra', 'kamraa'); one('करना', 'karna', 'karnaa'); eq('लड़का', 'ladka'); one('अच्छा', 'achha', 'accha', 'acha', 'achcha');
eq('दोस्त', 'dost'); eq('समझ', 'samajh'); one('ज्ञान', 'gyan', 'gyaan'); eq('मीटिंग', 'meeting'); eq('डॉक्टर', 'doctor');
eq('आज office में meeting थी 3 बजे!', 'aaj office mein meeting thi 3 baje!');
/* Marathi (with the Hindi list) */
one('मी घरी गेलो', 'mi ghari gelo', 'mee ghari gelo', 'me ghari gelo'); one('आम्ही', 'amhi', 'aamhi');
/* Bengali */
one('আমি', 'ami', 'aami'); one('তুমি কেমন আছো', 'tumi kemon acho', 'tumi kemon achho'); one('ভালো', 'bhalo', 'valo'); one('আজ অফিসে মিটিং ছিল', 'aaj offise meeting chhilo', 'aj office e meeting chilo', 'aaj officee meeting chhilo', 'aaj offise miting chhilo', 'aj offise meeting chilo', 'aj officee meeting chilo');
/* Telugu */
eq('నేను', 'nenu'); one('ఇంటికి వెళ్ళాను', 'intiki vellanu', 'intiki vellaanu'); one('పుస్తకం', 'pustakam', 'pusthakam'); eq('ఆఫీసుకి', 'officeki'); one('డాక్టర్', 'doctor');
/* Kannada */
one('ನಾನು', 'naanu', 'nanu'); one('ಮನೆಗೆ ಹೋದೆ', 'manege hode'); one('ಬೆಂಗಳೂರು', 'bengaluru', 'bengalooru'); one('ಡಾಕ್ಟರ್', 'doctor');
/* Malayalam */
one('ഞാൻ', 'njaan', 'njan'); eq('എന്റെ', 'ente'); one('വീട്ടിൽ', 'veettil', 'vittil'); one('പറഞ്ഞ്', 'paranju'); one('ഡോക്ടർ', 'doctor');
/* Gujarati */
one('હું ઘરે ગયો', 'hun ghare gayo', 'hu ghare gayo'); one('કેમ છો', 'kem chho', 'kem cho'); one('ડૉક્ટર', 'doctor');
/* Punjabi (Gurmukhi) */
one('ਮੈਂ ਘਰ ਗਿਆ', 'main ghar gaya', 'main ghar gia', 'mai ghar gaya'); eq('ਪੱਕਾ', 'pakka'); one('ਸਤ ਸ੍ਰੀ ਅਕਾਲ', 'sat sri akal', 'sat shri akal');
/* the rules alone (no list), word by word */
ok('rules: Tamil k/g, t/d, th/dh by their neighbours', L.word('தங்கம்', 'ta') === 'thangam' && L.word('கட்சி', 'ta') === 'katchi' && L.word('வந்தேன்', 'ta') === 'vandhen', [L.word('தங்கம்', 'ta'), L.word('கட்சி', 'ta'), L.word('வந்தேன்', 'ta')]);
ok('rules: Hindi drops the silent a', L.word('कमरा', 'hi').startsWith('kamr') && L.word('समझ', 'hi') === 'samajh' && L.word('मंत्र', 'hi') === 'mantra', [L.word('कमरा', 'hi'), L.word('मंत्र', 'hi')]);
ok('rules: Malayalam chillu and the u at the end', L.word('അവൻ', 'ml') === 'avan' && L.word('പറഞ്ഞ്', 'ml') === 'paranju', [L.word('അവൻ', 'ml'), L.word('പറഞ്ഞ്', 'ml')]);
ok('rules: an old chillu (with a joiner) is the same', L.word('അവന്‍', 'ml') === 'avan', L.word('അവന്‍', 'ml'));
ok('a list can be given already read', L.text('பஸ்', { ta: L.parse(lists.ta || '') }) === (lists.ta ? 'bus' : 'pas'));
ok('a list with a word that is not there changes nothing', L.text('அது', { ta: 'அவன் avan\n' }) === L.text('அது'));
ok('nothing leaks: no DOM needed', typeof document === 'undefined');
console.log(`${R.filter(Boolean).length} of ${R.length}`); process.exit(R.every(Boolean) ? 0 : 1);
