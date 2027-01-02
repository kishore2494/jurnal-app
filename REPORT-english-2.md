# Saved in English, part 2: a spoken-to-written step, and files for the app (2 Jan 2027)

Follows REPORT-english.md. Engine and models as there (Firefox Translations, bergamot-translator 3.0, beam 1, Firefox's settings).

## A. spoken.js, and whether it is good enough

Method: 60 new diary sentences per language (Tamil, Hindi), new topics, made up the way people talk and with my English references,
written first. Then spoken.js was built on the first 30 and on 20 more dev sentences per language; it was committed (1cddea9) before
the 60 were translated, once. Marked as strictly as before. Lists with every output and mark: english-report/diary60-ta.md,
diary60-hi.md, diary30-te-kn-ml.md.

| | right | mostly | wrong | usable | person or "not" turned around |
|---|---|---|---|---|---|
| Tamil, as spoken | 9 | 28 | 23 | 37 / 60 | |
| Tamil, with spoken.js | 21 | 25 | 14 | **46 / 60** | 6 (20, 23, 25, 28, 45, 50) |
| Hindi, as spoken | 18 | 27 | 15 | 45 / 60 | 9 |
| Hindi, with spoken.js | 20 | 26 | 14 | **46 / 60** | 7 (4, 9, 11, 20, 25, 38, 51) |
| Telugu, as spoken | 5 | 7 | 18 | 12 / 30 | |
| Kannada, as spoken | 1 | 12 | 17 | 13 / 30 | |
| Malayalam, as spoken | 5 | 11 | 14 | 16 / 30 | |

**Goal (48 of 60 usable, at most 3 turned around): not reached, in any language.** Tamil improves a lot (37 to 46) but misses by
2 and turns the person or a "not" around 6 times. Hindi barely moves (45 to 46): its errors are in the model, not the spoken form.
Telugu, Kannada, Malayalam (tiny models, no rules) are far off: 40 to 53% usable.

Wrong with spoken.js. Tamil: 3 power cut made "went to power" (my rule), 19 "only two thousand", 20 who said sorry, 23 "the mosquito
couldn't stand it", 25 boss scolded "everyone", 28 Ramesh is sad instead of me, 30 "bought a dental pain", 37 gas cylinder "set on
fire", 40 "eleven in the morning", 41 "weight is less than three kilos", 44 "didn't know where I was", 45 "no water on the road",
49 medicine became "machine", 50 "they paid the bill". Hindi: 4 didi went (not we), 9 "his grandfather", 11 "he went to yoga",
14 "I was pushed", 17 "I was found in the bag", 20 who was sorry, 23 "the mosquitoes were disturbed", 25 "Bob scolded everyone",
30 "yesterday the dentist", 38 "he went to the park", 41 "the weight was three kilos", 47 "the guitar has begun to learn", 51 Nani
became "I am in the hospital" (my rule), 57 "gone to my mother".

What spoken.js does (25 KB): Tamil, 239 spoken words to written ones, 68 ending rules (-ல, -ச்சு, -ட்டேன், -றேன், -ங்க, -ணும்,
-லாம் as it is), கிட்ட, ரொம்ப நாள், "was doing" (-ட்டு இரு); Hindi talk cut at commas; after translating, a Hindi "He/She" that stands
for nobody named becomes "I". English words in English letters, measured: for all of them it hurt as often as it helped (office,
manager, ticket: the model knows them in Tamil letters). So I tested each word alone and only 20 it gets wrong (பீச் "peach",
கோட் "coat", ஜிம் "Jim", போர் "war") plus 22 dishes (பிரியாணி "a lion") go in English letters; Hindi only जिम and बोरिंग.

Not blind, after the run: the two rules that turned meaning (3 and 51) were taken out or narrowed; on the same 60 this changed 5
outputs and no total (Tamil 3 fixed, 38 now wrong; Hindi 4, 51, 57 still wrong but no longer "my"/"I"). The numbers above are the
blind ones. Also: I wrote both the test sentences and the rules, so the word table may know a few test words (dishes, gym, beach).
This leans the Tamil number up, not down.

## B. Files (branch extra-english; nothing else touched)

- `spoken.js`, `english-worker.js` (messages as asked, one language at a time, line breaks and English lines kept, long sentences cut),
  `english-engine.js` (Mozilla's glue, unchanged, sha256 faff1ef6…), `licences/mpl-2.0.txt` and a line in licences.html.
- `english.js` (`DaylogEnglish`: can, ready, get, turn, hint, forget; dp.english; look() every 3 hours; cache daylog-english-1).
  **LANGS is empty**: no language reached the goal; the numbers are in a comment there.
- `tools/english-packs.mjs` + `.json` (pinned versions, bytes, sha256 before and after zstd). Downloads incl. the engine (1.9 MB):
  Tamil 27.8 MB, Hindi 17.1, Telugu 17.5, Kannada 17.3, Malayalam 17.1; all five 86 MB.
- `tests/english-test.mjs`: 79 checks (43 of spoken.js; english.js: list, 3-hour rule, F-Droid, download, damaged part, resume,
  language change, four tries then a toast, paused, newer, forget). Passes.
- `tests/english-real.mjs`: Chromium (playwright-core 1.66) with the real files, by hand.

Chromium on this laptop (shared, CPU at 100% from other work, turbo off), 321 Tamil words in 52 lines:
- worker: first time (start, load engine and model, translate) 13.0 s, then 10.1 s = 32 words a second; peak of the largest
  browser process 395 MB; same text as the same worker file in node: yes.
- 4 times slower processor: Chromium's throttling does not reach a dedicated worker, so the same worker file ran on the page's
  thread: 14.7 s / 11.2 s normal, **92.8 s / 58.3 s** slowed (6 words a second), peak 358 to 446 MB. Same text: yes.
So on a slow phone a 300-word day would take about a minute and a half, in the background; memory is the bigger worry on 2 GB phones.

## What is weak

- The model, not only the spoken form: Hindi written-style sentences still lose "I", and tense and "not yet" slip in both languages.
- The rules are hand-made for Tamil (Chennai-style talk); other dialects and the ASR's own spellings will miss the table.
- English-side pronoun fixing is fragile: it cannot see a noun subject (it made "Nani" into "I" before it was narrowed).
- Not measured: real ASR output (TinyASR's Tamil has 23% wrong words) in front of this; that will make it worse.
