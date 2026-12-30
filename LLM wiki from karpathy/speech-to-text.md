# Write down what I say: recordings become text on the device (AG-697, 2026-12-31)

Kishore asked: when he speaks a recording for his journal, turn it into text on the phone, in the background is fine, and let
Hidden patterns use it. Off until switched on: ☰ ▸ Recordings ▸ **Write down what I say**.

**State:** in v328 (live 31 Dec), but its switch is hidden until the language files are published. Tested with a stand-in recognizer. The real engine is in the app, but its accuracy and
speed have not been measured by us. Numbers below marked "theirs" are the makers' own.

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
| `speech-audio.js` | any recording as pieces of sound of about 5 minutes, cut where it is quiet; global `DaylogSound` |
| `speech-worker.js` | runs the engine away from the screen; ended after a quiet minute |
| `speech-engine.wasm`, `-relaxed.wasm` | the engine; built by `.github/workflows/speech-engine.yml` from source, put in by `tools/speech-engine.mjs` |
| `tools/speech-packs.mjs`, `.json` | fetch the 22 language files (785 MB), check them, cut them, write `speech.json` for the daylog-models page |
| `tests/speech-flow.mjs` | the whole path in three browsers, with a stand-in recognizer |

## When the switch shows

Only when `speech.json` is on the daylog-models page (right `api`, not `off`): `look()` in `speech.js`, asked when Recordings opens,
at most every three hours. So v328 can be live before the files are: nobody sees a switch that cannot work, and publishing the
files switches the offer on without another deploy. The What's new lines for it are not in v328; add them in the version after.

## What happens to a recording

1. Saved: it joins the queue in `dp.speech` (only on the device that recorded it; a copy from Drive waits for a tap).
2. It waits while somebody records, and below 20% battery without a charger. It works only while Daylog is open.
3. Each piece's words are kept in the database `daylog-speech`, so closing the app loses at most one piece.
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
a new engine needs a new app version first. `"off": true` pauses it for everybody. Every piece is checked by SHA-256.
GitHub Pages allows 1 GB per site; all 22 packs plus the word model take about 0.8 GB.
The page is put together by a workflow (draft: `~/Documents/p/daylog/ai-lab/engine/speech-pages.yml`, waits for Kishore's yes):
it fetches the language files at the pinned revision, so they are never stored in git.
