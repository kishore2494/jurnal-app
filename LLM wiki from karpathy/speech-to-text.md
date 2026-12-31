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
2. It waits while somebody records, and below 20% battery without a charger. It works only while Daylog is open.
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

## Next: also with the app closed (Android, AG-702, not started)

On the web and in the Play app the work happens while Daylog is open. Closed in the middle, it goes on at the next opening.
For "closed" the Android shell needs its own copy of the engine. Decide after the engine is measured on a real phone, and only
after build 135 is through review.

- Engine: the same pinned source built for arm64 as a native library (about 1 MB), started by WorkManager with "battery not low",
  one job at a time, and never while the recorder runs.
- Sound: `MediaExtractor` and `MediaCodec` give 16 kHz sound in small steps, so long recordings need little memory.
- Files: the web side already has the language file in its own store, which native code cannot read. So the plugin fetches and
  checks its own copy from the same `speech.json`, and the web copy is deleted when the plugin says it is ready.
- Result: the plugin only writes `<id>.words.json` next to the recording. `speech.js` picks it up in `one()` in place of the
  worker, so the journal, the queue, the undo and the numbers stay in one place.
- No new permission. Works without a notification, because WorkManager jobs of this length do not need one.

## Changing the language files

`speech.json` on the daylog-models page: `{ api, off, vad, para, lid, packs }`. `api` is the file version the engine reads (10):
a new engine needs a new app version first. Every piece is checked by SHA-256.
GitHub Pages allows 1 GB per site; all 22 packs plus the word model take about 0.8 GB.
The page is put together by `.github/workflows/pages.yml` in `kishore2494/daylog-models` (about 5 minutes): the word model from that
repository, plus the language files, fetched at the pinned revision with this repository's `tools/speech-packs.mjs` (branch `main`).
They are never stored in git. A push there, also of a new word model, rebuilds the whole page.

**To pause it for everybody:** set `SPEECH_OFF` to `'yes'` in that workflow and push. The app shows "Paused for now" and keeps every
recording. An app that is already set up looks at the list once a day, so the pause can take a day to reach everybody.
