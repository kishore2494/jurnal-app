# Write down what I say: recordings become text on the device (AG-697, 2026-12-31)

Kishore asked: when he speaks a recording for his journal, turn it into text on the phone, in the background is fine, and let
Hidden patterns use it. Off until switched on: **Talk** on the Log ▸ Write it down for me (v331), or ☰ ▸ Recordings ▸ **Write down what I say**.

**State:** live for everybody since v329 (31 Dec 2026). The language files were published the same day, on Kishore's "yes publish
the language files and deploy v329".
v330 (same day): changing the language or the switch while a file is on its way stops that download and starts the right one (`gen`).

## Measured (31 Dec 2026)

`tests/speech-real.mjs`: the app, its own engine, 30 public recordings of real people per language (FLEURS; Indian English from
Common Voice). Read sentences in quiet rooms: free talk in a noisy place will be worse. No recording of Kishore's was used.

| Language | Words wrong | Letters wrong | Speed on the Mac |
|---|---|---|---|
| English, Indian speakers | 7.0% | 2.3% | 23 times as fast as talking |
| English, US | 7.6% | 3.7% | 26 |
| Hindi | 10.0% | 5.8% | 15 |
| Tamil | 22.9% | 6.5% | 11 |

- Tamil's wrong words are mostly endings and joined or split words. It also ended 26 of 30 texts with a stray `'`; `tidy()` takes it out.
- A 5-minute recording as the phone saves it (m4a) was in the journal after 14 seconds on the Mac.
- **realme C11 2021** (2 GB memory, one of the slowest phones in use): English 0.6 times as fast as talking, about 20 seconds
  to load. Tamil 0.24 times. So a minute of talk takes about 1.6 minutes there in English and 4 in Tamil. At most 301 MB of
  memory; opening a 5-minute m4a takes 3.5 seconds.
- That led to short pieces on slow devices (`piece()`: about 45 seconds of work, from the measured speed in `dp.speech.x`) and to going
  on inside a recording without opening its beginning again (`pieces(blob, ms, from, len)`).
- Tried and dropped: the quickest search (beam 1). English 25% faster but 8.9% wrong, Tamil no faster and worse.
- A computer voice is a bad test: Apple's "Aman" babbled for 3 seconds at the start of one file and the engine wrote that down.

## The recognizer: TinyASR

- [github.com/dkaraush/tinyasr](https://github.com/dkaraush/tinyasr), by the Telegram team. Code and models Apache 2.0 since
  29 Dec 2026 (older articles say GPL). Pinned: code commit `c2e03f26`, models revision `0b8ad96c`.
- Why it: a small WebAssembly program (about 0.9 MB, one thread), one language file of 31 to 39 MB, long recordings with
  constant memory, times per word, punctuation, and packs made for Tamil, Telugu, Kannada, Malayalam and Hindi mixed with
  English. Theirs: English 7.8% wrong words, Hindi 10.4%, Tamil 25%.
- Left out: Whisper (slow on one thread, weak in Tamil and Hindi at this size); Android's own recognizer (many phones send
  the sound to a server, no files, no web version).
- One recording is read in one language. With two languages chosen, a small extra file decides which.

## Files

| File | Job |
|---|---|
| `speech.js` | switch, language files, queue, text into the journal, the screen; global `Speech` |
| `speech-audio.js` | any recording as pieces of sound of 20 seconds to 5 minutes, cut where it is quiet; global `DaylogSound` |
| `speech-worker.js` | runs the engine away from the screen; ended after a quiet minute |
| `speech-engine.wasm`, `-relaxed.wasm` | the engine; built by `.github/workflows/speech-engine.yml` from source, put in by `tools/speech-engine.mjs` |
| `tools/speech-packs.mjs`, `.json` | fetch the 22 language files (785 MB), check them, cut them, write `speech.json` for the daylog-models page |
| `tests/speech-flow.mjs` | the whole path in three browsers, with a stand-in recognizer |
| `tests/speech-real.mjs` | how well it hears: real engine, real recordings; by hand, not in CI |

## When the switch shows

Only when `speech.json` is on the daylog-models page (right `api`, not `off`): `look()` in `speech.js`, asked when Recordings opens,
at most every three hours. So nobody sees a switch that cannot work.

## What happens to a recording

1. Saved: it joins the queue in `dp.speech` (only on the device that recorded it; a copy from Drive waits for a tap).
2. It waits while somebody records, and below 20% battery without a charger. On the web it works only while Daylog is open; the Android app from build 136 goes on without it.
3. Each piece's words are kept in the database `daylog-speech`, so closing the app loses at most one piece (about 45 seconds of work).
4. The text goes through `recSaveTranscript` into that day's journal, below its line "🎙️ title". While somebody types, it waits.
5. Voice notes: the Log's go into the journal, those of notes and memories show under the player, a sealed letter is not read.
6. Older recordings are only offered with a button. A text taken out by hand stays out.

## What Hidden patterns gets

- The words, like typed ones. The header line "🎙️ …" is removed first everywhere (`REC_HEAD`; same rule in `mind.js`, `hidden.js`).
- `dp.voice` = `{ day: { id: [words, seconds of speech, seconds of pauses, language] } }`, in the backup file only. From it
  two daily numbers: `v_pace` (words a minute, spoken) and `v_pause` (share of pauses). A day counts from 40 words and
  15 seconds, in the language spoken most, because languages are counted differently.
- A pause is a gap of 0.5 to 10 seconds. No feelings are read out of the voice.

## Also with the app closed: Android build 136 (AG-702, live on Google Play since 2026-12-31)

On the web, and in the Android app up to build 135, the work happens while Daylog is open. Build 136 has the recognizer as native code.

- **Engine:** `libdaylogspeech.so` (arm64, 32-bit arm, x86_64; about 1 MB each), the same pinned source as the wasm, built by the workflow
  "speech engine for Android" in the private repository `daylog-native`. The bridge is `android/speech/speech_jni.c`; it has no network calls.
- **Who does what:** `speech.js` stays in charge (files, queue, text, journal). `SpeechPlugin.java` only turns a recording into words.
- **Language file:** `speech.js` fetches and checks it as before, hands it over in parts (`toPhone`), and deletes its own copy. Nothing is fetched twice.
- **Start:** `RecorderService` names a finished recording to `SpeechStore.recorded`, also with Daylog closed. `SpeechService` works at once if Android
  allows it, `SpeechJob` (Android's JobScheduler, "battery not low", kept over a restart) in any case.
- **A process of its own (`:speech`):** a crash or a lack of memory there cannot close Daylog. The two processes share only files in `files/speech`.
- **Stopped half way:** the words of each piece (about 45 seconds of work) are on disk; it goes on from there.
- **Into the journal:** the next time Daylog opens, `byPhone()` takes the finished words. Nothing native writes the journal.
- **A language changed half way:** the recording begins again in the new language (`same()` in `SpeechWork.java`).
- **Five stops at the same place** without a new piece = "could not be written down" (a phone that closes apps quickly also ends the work).
- It waits while somebody records and below 20% battery without a charger. No notification, no new permission, no new Play form.
- Tests: `SpeechSoundTest` (sound at 16 kHz), `Build136Test` (emulator: real engine, real English file, killed in the middle, two languages, another language in the middle), and the
  section "the Android app from build 136" in `tests/speech-flow.mjs`.

**Measured on the realme C11 2021** (32-bit, 2 GB; test app next to the real one, live site with v332's `speech.js`, 31 Dec 2026):
language file fetched and handed over in 71 seconds, 0.9 times as fast as talking (the web way: 0.6), at most 113 MB of memory (the web way: 301).
An 11-second recording was in the journal after 23 seconds, most of it loading. 140 seconds of talk took 178 seconds with Daylog closed
(only the process `:speech` left); the text was in the journal, every sentence once, six seconds after opening Daylog.

## Write it in: Tamil letters, Tanglish or English (v340, AG-818, live 2 January 2027)

Kishore, 2 January 2027: Tamil speech came out right, but he wants it as Tanglish, or in English, chosen in the settings. Choice beside the
language (Recordings ▸ Change, Talk, Settings ▸ AI on this phone): `dp.speech.as` = none, `latin` or `en`.

| File | Job |
|---|---|
| `write-in.js` | the choice, one text into another form and back, the older texts; global `WriteIn` |
| `latin.js`, `data/latin/*.txt` | Indian scripts in English letters: rules, and lists of words people spell another way; built by `tools/latin-words.mjs` |
| `english.js`, `english-worker.js`, `english-engine.js`, `spoken.js` | the translator: files, worker, Mozilla's glue (unchanged, MPL 2.0), talk into written Tamil first |
| `tools/english-packs.mjs`, `.json` | fetch, check and cut the files for the daylog-models page (`english.json`) |
| `tests/write-flow.mjs`, `latin.js`, `english-test.mjs`, `english-real.mjs` | the path in three browsers; letters; rules; the real files in Chromium (by hand) |

- **What was said is never lost:** the recording keeps `orig` = `{ t, out, as }`; in Google Drive it is the field `og` (`latin:…` or `en:…`).
  Every change starts from `t`, never from the changed text.
- **An edited text is left alone:** only a paragraph that still stands word for word in the journal is changed (`inJournal`).
- **"Your words" reads `orig.t`:** a translation is not somebody's way of talking.
- **Tanglish, measured 2 January 2027** on 80 made-up diary sentences with the accepted spellings written before the first run (`tests/latin-spoken.json`):
  340 of 352 words, 139 of 143 English words (afterwards ten missed everyday words were added by hand). One way everywhere: officekku, latea, supera, trafficla,
  amma, irundhuchu. Weak: English words outside the list come out by sound; வெயிட் alone is always weight, கேட் is always gate.
  Other languages (share of everyday words spelled as people do): Hindi 87, Kannada 88, Telugu 81, Punjabi 77, Malayalam 76, Gujarati 75, Bengali 59.
- The lists are mined (Aksharantar, Dakshina, FrequencyWords; CC BY-SA 4.0), 64 KB for Tamil and about 125 KB for each other language, fetched when first needed. New
  English words: the hand list in `tools/latin-words.mjs`, then `node tools/latin-words.mjs refine`.
- **English, measured 2 January 2027** on 60 new made-up spoken sentences, rules written before the one measured run: Tamil 46 of 60 usable
  (37 without `spoken.js`), in 6 the person or a "not" was turned around. Goal 48 and 3, so it is marked "testing" and says that one sentence in four is
  wrong. Hindi 46 and 7, Telugu 12 of 30, Kannada 13, Malayalam 16: not offered. Files 27.8 MB for Tamil, up to 395 MB of memory, 300 words
  in 10 to 13 s on a busy laptop, about a minute on a processor four times slower.
- **A larger model does not solve it:** NLLB-200 600M (2.4 GB) makes the same kind of mistakes in spoken Tamil ("her clothes looked great" for a vadai).
- Not in the F-Droid edition: the engine is a ready-made program from Mozilla; it would have to be built from source there.
- English shows only while `english.json` is on the daylog-models page (there since 2 January 2027); `ENGLISH_OFF` in its pages.yml pauses it.

## A sound that is kept nowhere (v333)

`Speech.once(blob, ms, onProgress)` gives `{ text, how: [words, talking s, pauses s], lang }` for one sound and leaves no trace: no recording, no journal text,
no numbers in `dp.voice`. In a browser it uses the same worker; in the Android app the id `once` is dropped on the phone before and after. Used by the exercise in "Your words".

## Changing the language files

`speech.json` on the daylog-models page: `{ api, off, vad, para, lid, packs }`. `api` is the file version the engine reads (10):
a new engine needs a new app version first. Every piece is checked by SHA-256.
GitHub Pages allows 1 GB per site; all 22 packs plus the word model take about 0.8 GB.
The page is put together by `.github/workflows/pages.yml` in `kishore2494/daylog-models` (about 5 minutes): the word model from that
repository, plus the language files, fetched at the pinned revision with this repository's `tools/speech-packs.mjs` (branch `main`).
They are never stored in git. A push there, also of a new word model, rebuilds the whole page.

**To pause it for everybody:** set `SPEECH_OFF` to `'yes'` in that workflow and push. The app shows "Paused for now" and keeps every
recording. An app that is already set up looks at the list once a day, so the pause can take a day to reach everybody.
