# How a language model reaches phones, and what happens when it changes (AG-582, 2026-12-27)

Code: `mind.js` (`check`, `get`, `readAll`, `swap`, `drop`). Why we use one: [small-ai-research.md](small-ai-research.md).

## In one paragraph

The model is one file on Daylog's own site (`https://kishore2494.github.io/daylog-models/`), next to the app, not inside it.
A small list, `models.json`, says which model is the right one. Once a day the app reads that list. A new model there means:
fetch it on Wi-Fi, check it, test it on this phone, read the person's entries again in the background, then switch. No Play
update is needed, because the Play app loads the same web files.

## Step by step

1. `models.json` names a model: `{ "words": { id, file, parts: [[bytes, sha256], …], minApp, test: [[a, b, c], …] }, "off": false }`.
2. The app fetches the file in pieces of about 4 MB. The first download starts when the person switches it on. Updates wait
   for a connection that is not mobile data. A dropped connection continues from the last finished piece.
3. Every piece is checked against its fingerprint (sha256). A wrong piece is thrown away and fetched again, three tries.
4. The model must pass its own test on this phone: for each line of three, a must be closer to b than to c. If it fails, the
   phone keeps the old one and does not try that model again by itself. An error while loading is not a failed test: it gets
   three tries on three days first.
5. It reads all entries in the background, newest first, only while Daylog is open and not below 20% battery. **The old
   model keeps answering until this is done.**
6. Then the switch, in one step. The old file and its numbers are deleted.

## What a change does to old results

| Thing | What happens |
|---|---|
| Numbers per sentence (`daylog-mind`) | belong to one model, never mixed; worked out again from the entries |
| Fits / Not me, What helped, Did it happen? | kept: they are stored as words (`dp.thoughts`), not as numbers |
| Limits ("how close is close enough") | travel inside the model file, because every model has its own scale |
| Entries, tags, tasks | not touched |
| Backup and sync | contain no model and no numbers, so a restore on another phone just reads again |

## Going back, and stopping it

- **Going back:** put the older model's lines back into `models.json`. Phones follow within a day of being opened online.
- **Off for everybody:** `"off": true`. The app hides the offers and stops reading; nothing is lost.
- **`minApp`:** a model that needs newer app code names the version; older apps leave it alone.
- A person who switches it off deletes the file and all numbers at once.

## When the browser throws the file away

Browsers may clear stored files (Safari after some weeks without a visit, any browser when the phone is full). The app notices
at the next use, or when the stored file is damaged, empties the store and fetches it again: at once the first time, after that
at most once a day, and on Wi-Fi. The numbers of the sentences stay valid, they belong to the same model. Until the file is
back the app works as if the switch were off (`lost()` in `mind.js`).

WebKit's **private window** loses files this big within a minute, so `tests/mind-flow.mjs` uses a real profile there.

## Making a new one

`daylog/ai-lab/` (not in this repo): `test/run.py` scores a model on every job, `gh/` trains (small-ai-training.md), `heads/` makes the small parts on top, `engine/pack.py`
makes the one file, `engine/check.mjs` compares it with the original program, `engine/publish.py` cuts it into pieces and
writes `models.json`. **Rule: a new model goes out only if it beats the one in use on the same tests, and no job gets clearly
worse.** Training text comes from free public sets only; never from a person's entries.

## The file of Photo to calories

Same page, own list: `daylog-models/food.json` = `{ api: 1, eye: { id, sees, file, parts: [[bytes, sha256], …] } }`, pieces `<file>.0`, `.1`… Made with
`node tools/photo-eye/pack.mjs <eye.bin> <folder> <id>`.
- A new `id` there is fetched quietly the next time somebody opens Photo to calories, not on mobile data, and used from the next start of the reader.
- `sees` names the kind of picture numbers. As long as it stays the same, the photos a person confirmed keep counting; another network needs another `sees`.
- `"off": true` stops new downloads; typing a dish always works. An app with another `api` leaves the file alone.
