# Spoken journal text in English letters (latin.js): report

`latin.js` turns words in 9 Indian scripts into English letters the way people type them in chats. English words, numbers, emoji and punctuation stay as they are; native digits become 0-9. Each word goes: word list → English word + ending (ஆபீஸுக்கு → officekku) → rules. The rules' letter choices were tuned on people's spellings in Dakshina train+dev (`node tools/latin-words.mjs tune`). Where the task gives a spelling, the task wins (kudichen, not kudichchen).
Lists: `tools/latin-words.mjs build`, from Aksharantar (CC0 / CC BY 4.0 parts; its Dakshina copy skipped), Dakshina 1.0 (CC BY-SA 4.0), FrequencyWords/OpenSubtitles (CC BY-SA 4.0), plus about 200 everyday English words in Tamil script and about 40 in each other script, written by hand.

## How right, on test words (`node tools/latin-words.mjs eval`)
No spelling from a test file (Dakshina `*.test.tsv`, Aksharantar `*_test.json`) went into the rules or lists; a test word can still be in a list with a spelling from another source. **Exact**: output equals one of the spellings people gave. **Letters wrong**: edits to the nearest given spelling, per letter. **Weighted**: exact, each word counted by how often it occurs. Cells: *rules only → with lists*. Marathi uses the hi list. Dakshina: 2,500 words per language, Aksharantar: 6,400 to 7,100.

| | Dakshina exact | Dakshina letters wrong | Aksharantar exact | Aksharantar letters wrong | Aksharantar weighted |
|---|---|---|---|---|---|
| ta | 76.0 → 75.8% | 3.8 → 3.8% | 50.0 → 51.7% | 11.3 → 10.9% | 69.5 → 72.5% |
| hi | 73.5 → 74.7% | 8.0 → 7.6% | 52.2 → 55.9% | 13.8 → 12.8% | 83.2 → 87.3% |
| mr | 74.4 → 74.8% | 4.0 → 3.9% | 48.6 → 51.0% | 12.7 → 12.1% | 72.3 → 75.9% |
| te | 80.7 → 80.6% | 2.9 → 2.9% | 62.7 → 64.9% | 8.3 → 7.9% | 74.2 → 81.3% |
| kn | 92.7 → 92.4% | 1.2 → 1.2% | 69.7 → 71.9% | 6.4 → 6.0% | 82.1 → 87.5% |
| ml | 88.3 → 88.1% | 1.3 → 1.3% | 58.8 → 59.6% | 8.9 → 8.7% | 74.5 → 75.8% |
| bn | 66.5 → 67.2% | 6.7 → 6.5% | 35.0 → 36.7% | 19.3 → 18.8% | 56.3 → 59.0% |
| gu | 83.6 → 83.6% | 2.8 → 2.8% | 53.2 → 53.6% | 11.8 → 11.7% | 74.2 → 74.9% |
| pa | 75.6 → 75.6% | 5.3 → 5.3% | 42.9 → 43.9% | 19.4 → 19.0% | 73.2 → 76.9% |

Tuning raised the rules' match on train+dev words from 61% to 75% (ta), 52% to 88% (ml) and 89% to 93% (kn). Dakshina test words whose most common spelling is an English word (rules → lists): ta 50 → 50% (82 words), hi 34 → 41% (390), te 67 → 70%, kn 62 → 68%, bn 50 → 53%.
Test words are mostly rare, and a list holds only the 14,000 to 15,000 most frequent words, so the lists add little there. They help with everyday words: see the weighted column and the sentences below.

## Sizes
Gzip about 124 KB per list (limit 130). Words (English) / KB raw: ta 14,434 (3,580) 566 · hi 15,418 (5,783) 464 · te 14,604 (6,128) 505 · kn 15,232 (8,155) 553 · ml 13,307 (1,317) 544 · bn 14,933 (2,751) 479 · gu 15,109 (971) 489 · pa 15,429 (2,520) 430. `latin.js` 16 KB. `node tests/latin.js`: 78 of 78.

## 25 Tamil diary sentences (made up), with the Tamil list
இன்னைக்கு காலையில சீக்கிரம் எழுந்தேன். → innaikku kaalaiyila seekkiram ezhundhen.
நான் இன்னைக்கு ஆபீஸ் போனேன். → naan innaikku office ponen.
ஆபீஸுக்கு பஸ்ல போனேன், ரொம்ப கூட்டமா இருந்துச்சு. → officekku busla ponen, romba koottamaa irundhuchu.
மதியம் மீட்டிங் ரெண்டு மணி நேரம் போச்சு. → mathiyam meeting rendu mani neram pochu.
மீட்டிங்ல என் ப்ராஜெக்ட் பத்தி பேசினோம். → meetingla en project paththi pesinom.
சாயங்காலம் டாக்டர் கிட்ட போனேன். → saayangaalam doctor kitta ponen.
டாக்டர் ரெஸ்ட் எடுக்க சொன்னாரு. → doctor rest edukka sonnaaru.
அம்மா போன் பண்ணாங்க, வீட்டுக்கு சீக்கிரம் வா னு சொன்னாங்க. → ammaa phone pannaanga, veettukku seekkiram vaa nu sonnaanga.
தம்பி கூட கிரிக்கெட் விளையாடினேன். → thambi kooda cricket vilaiyaadinen.
ராத்திரி சாப்பாடு நல்லா இருந்துச்சு. → raaththiri saappaadu nallaa irundhuchu.
இந்த வீக்கெண்ட் ஊருக்கு போகணும். → indha weekend oorukku poganum.
நேத்து ராத்திரி சரியா தூங்கல. → neththu raaththiri sariyaa thoongala.
காபி குடிச்சேன், கொஞ்சம் பரவாயில்ல. → coffee kudichen, konjam paravaayilla.
இன்னைக்கு office-ல meeting இருந்தது 3 மணிக்கு! → innaikku office-la meeting irunthathu 3 manikku!
லேப்டாப் ரிப்பேர் ஆயிடுச்சு, டென்ஷனா இருக்கு. → laptop repair aayiduchu, tensionaa irukku.
ப்ரெண்ட்ஸ் கூட மூவி பாத்தோம். → friends kooda movie paaththom.
மழை பெஞ்சதால ட்ராபிக் ரொம்ப அதிகம். → mazhai penjathaala traffic romba athikam.
நாளைக்கு எக்ஸாம் இருக்கு, படிக்கணும். → naalaikku exam irukku, padikkanum.
பாட்டி வீட்டுக்கு போய் பழம் வாங்கிட்டு வந்தேன். → paatti veettukku poi pazham vaangittu vandhen.
ஜிம்முக்கு போகல, ரொம்ப டயர்டா இருந்துச்சு. → gymkku pogala, romba tiredaa irundhuchu.
பாஸ் என் வேலைய பாராட்டினாரு, சந்தோஷமா இருக்கு. → boss en velaiya paaraattinaaru, sandhoshamaa irukku.
ட்ரெயின் லேட்டா வந்துச்சு. → train lateaa vandhuchu.
தங்கச்சி பர்த்டே கேக் வெட்டினோம். → thangachi birthday cake vettinom.
சம்பளம் வந்துச்சு, ஷாப்பிங் போனேன். → sambalam vandhuchu, shopping ponen.
இன்னைக்கு நாள் நல்லா போச்சு, நன்றி. → innaikku naal nallaa pochu, nandri.

## Still weak
- The English entries are matched by sound, and that goes wrong. In a random sample of 96 Tamil ones, about 15 were wrong (ரோட் → rhode, not road; ஷால் → shall, not shawl; பாய்ண்ட் → paint, not point) and about a third were names. Everyday spoken words mostly come from the hand-made list. English words not in a list come out phonetic (aapees).
- Tamil ந்த is "nth" in the list where people wrote it so (இருந்தது → irunthathu) but "ndh" from the rules (irundhuchu), so one text can mix both. The same goes for "th" and "dh" between vowels.
- Bengali is the weakest: the inherent vowel (o/a) and whether it is spoken at the end are guessed. Punjabi without virama (ਸਟੂਡੈਂਟਸ) and Hindi schwa in long words are also guessed.
- Endings are joined the simple way ("officekku", "tensionaa", "lateaa"), and only after English words that are in the list.
- Hindi and Marathi share one list; Marathi gets only what fits after Hindi.
- The data was fetched and the lists were built on the laptop inbook, because the Mac had no memory to spare (swap over its limit). Only small files came back to the Mac. Both copies are deleted.

# Second round: spoken Tamil with English words (only Tamil changed)

Everything above is from round one. In round two, the 25 sentences come out in the new way (சந்தோஷமா sandhoshama, லேட்டா latea).
**Sources:** they were not on inbook (`latin-data` did not exist anywhere in the user folder) and were not downloaded again. So `build`/`eval` could not run, and the Dakshina/Aksharantar numbers above were not measured again. The new rule "among the 3,000 most frequent words, a mined spelling only where Dakshina or at least two Aksharantar sources agree" is written into `build` but has not run. In its place, `node tools/latin-words.mjs refine` reworked the committed ta.txt: it dropped 7,911 mined spellings that differ from the rules only where mined lists are noisy (vowel length, th/dh, k/g, double letters, zh/l: the rules win), made 197 the same way (ந்த ndh, த்த th, ச்ச ch), and added the hand lists and endings.

**What changed:** rules: த்த th, ா at the end is one a in words of 3+ syllables and after a double letter (amma, sandhoshama; vaa stays), த after a first vowel is dh (adhu, adhigama), ய்ய yy. English word + ending, one way: office+kku, latea, supera, laptopa (ை), sundayum, slowa, boringa, friendsoda, trafficla. ஆன்/ஆஃப்/செக்/மிஸ்/புக்/வெயிட்… right before பண்ண… are English (on panni). கால் after an English word is call (video call), otherwise kaal. Hand list: 999 everyday English words in 1,219 Tamil spellings, plus variants made from them (ஃப/ப, ீ/ி, டிர/ட்ர, ண்ட/ன்ட, ோ/ொ): 1,848 entries. Also Tamil words people write their own way (thatha, paati, chithappa, bayam, idli).

**Numbers:**
- 80 spoken sentences (`tests/latin-spoken.json`, written and committed before anything ran, not changed since). Run 1: 338/352 words (96.0%), 137/143 English words (95.8%). Two of the misses were bugs that round two itself brought in: my new க்ளாஸ் glass entry overwrote class, and வெயிட் came out as weight even before பண்ணேன். I fixed both. Run 2 (now part of `node tests/latin.js`): 340/352 (96.6%), 139/143 (97.2%).
- My own practice sentences, used for the tuning: 157/159 and 83/85 words.
- ta.txt: 7,952 words (5,048 English), 269 KB, 64 KB gzip (limit 130). 3,000 words through text(), list loading included: about 8 ms. `node tests/latin.js`: 105 of 105, including every letter and vowel sign of the nine scripts (4,608 words). The `lang` error in tamil() was already gone. Other languages: the code paths outside Tamil are the same as before, and their tests pass.

**Still wrong in the 80:** English words that are not in the list come out by sound (டைட் dait, சைஸ் sais, சென்டர்ல sentarla, சைக்கிள் saikkil). ச at the start is s (sennaikku). Written double letters stay (pannikkittaaru, maattikkitten, saappittom, where people write one). ஆனா aanaa (2 syllables, so aa stays). பழைய pazhaiya. வந்ததால vandhathaala. Also: வெயிட் alone is always weight, ட்ரெயின் always train (drain), and பாய் stays paai (not boy).

**10 examples (practice sentences and the task):**
```
இன்னைக்கு ஆபீஸ்ல புது மேனேஜர் ஜாயின் பண்ணாரு → innaikku officela puthu manager join pannaaru
மீட்டிங் கேன்சல் ஆயிடுச்சு சந்தோஷமா இருந்துச்சு → meeting cancel aayiduchu sandhoshama irundhuchu
ராத்திரி லேட்டா தூங்கினேன் காலையில அலாரம் கேட்கல → raathiri latea thoonginen kaalaiyila alarm ketkala
ஏசி ஆஃப் பண்ணிட்டு தூங்கினேன் → ac off pannittu thoonginen
ஃப்ரெண்ட்ஸோட பீச்சுக்கு போனோம் → friendsoda beachkku ponom
தாத்தா பாட்டி கிட்ட வீடியோ கால் பேசினேன் → thatha paati kitta video call pesinen
ஸ்விக்கில பிரியாணி ஆர்டர் பண்ணேன் → swiggyla biryani order pannen
டீம் மீட்டிங் ரொம்ப போரிங்கா இருந்துச்சு → team meeting romba boringa irundhuchu
அம்மா சமையல் செம டேஸ்டி, ரொம்ப பயமா இருந்துச்சு → amma samaiyal sema tasty, romba bayama irundhuchu
இன்னைக்கு office-ல meeting இருந்தது 3 மணிக்கு! → innaikku office-la meeting irundhathu 3 manikku!
```
