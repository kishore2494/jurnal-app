# The small language model: which one, how it is trained, how good it is (AG-576, 2026-12-27)

What it does in the app: features.md ▸ Understand meaning. Why these uses: [small-ai-research.md](small-ai-research.md).
How a file reaches phones: [small-ai-models.md](small-ai-models.md). Work folder: `daylog/ai-lab/` (not a repo).

## The model

- **Base: [bekko-embedding-v1-a8m](https://huggingface.co/hotchpotch/bekko-embedding-v1-a8m)** (MIT licence). 4 layers, 384 numbers
  a sentence, about 100 languages. It reads text and gives numbers. It cannot write or chat, so it cannot invent anything.
- **Made small:** its table of 256,000 word pieces is cut to the 65,000 used in English and Indian languages (English typed
  in Tamil and Hindi included), stored in 4 bits; the layers in 8 bits. About 21 MB instead of 418.
- **Own engine** (`words.js`, 19 KB, source in `ai-lab/engine/`): whole-number maths in WebAssembly, plain JavaScript when a
  browser cannot. The general engines cost 14 MB of download and 16 s of start on the realme; ours starts in 0.2 s there.

### Why this one (all small models, same tests)

| Model | Same thought, English | Same thought, mixed languages | Search, first 5 right | English likeness (people's scores) | English to Tamil | English to Hindi | Same kind of request, Tamil |
|---|---|---|---|---|---|---|---|
| words only, no AI | 0.17 | 0.13 | 0.16 | 0.49 | -0.14 | -0.02 | 0.01 |
| all-MiniLM-L6 (English) | **0.57** | 0.09 | 0.71 | 0.82 | -0.21 | -0.08 | 0.03 |
| multilingual-e5-small | 0.44 | 0.37 | 0.69 | 0.84 | 0.40 | 0.60 | 0.52 |
| paraphrase-multilingual-MiniLM | 0.50 | 0.32 | **0.76** | 0.84 | 0.08 | 0.54 | 0.20 |
| **bekko a8m** | 0.43 | **0.56** | 0.71 | **0.85** | **0.43** | **0.67** | **0.55** |

First three columns: made-up lines (`ai-lab/test/`). The others: public sets scored by people (STS benchmark, 1,379 pairs;
IndicCrosslingualSTS; MASSIVE, 2,974 requests). MiniLM was the plan until 27 Dec: it knows no Tamil or Hindi at all.

## Training

- **Goal:** keep the languages, lift "same thought" in English to the level of much bigger models.
- **How:** three bigger free models together (all-mpnet-base-v2, gte-base, e5-base-v2; picked on theme set A, 0.74) say for
  102,000 lines which ones are close. The small model learns to see the same closeness, with half of the lines swapped for
  their translation, so what it learns in English arrives in Tamil, Hindi, Tanglish and Hinglish too. It is also held near its old self.
- **Text used:** public sets only: HappyDB (CC-BY-4.0), GoEmotions (Apache 2.0), Tatoeba (CC-BY 2.0), OpenSubtitles through
  OPUS, english-to-hinglish (Apache 2.0). Tanglish is made from Tamil by a script (`data.py`). No entry of any person, Kishore's
  included. Nothing written by Claude is trained on; Claude wrote only test lines.
- **Where:** GitHub's free runners, from the temporary branches `lab-model` and `lab-check` of the public repo (no GPU was free
  on Kaggle that evening). Round 1: ten settings side by side, 70 minutes each (nine finished). All nine beat the untouched
  model on dev (2.66–2.77, before 2.37), and more steps helped, so round 2 runs eight settings for 290 minutes, with 30,000
  short phrases added (`phrases.py`), because search words and money lines are short. The winner is chosen on dev scores only (set A, held-out
  translations, agreement with the teacher), never on the tests in the table.

### Round 1, the winner's file as a phone reads it (`ai-lab/models/round1-c.bin`, 21.5 MB)

| Test | words only | bekko untouched | trained, round 1 |
|---|---|---|---|
| Same thought, English | 0.17 | 0.43 | **0.45** |
| Same thought, mixed languages | 0.13 | 0.56 | **0.70** |
| Search, first 5 right | 0.16 | 0.71 | **0.72** |
| Lines about money kept together | – | **0.63** | 0.46 |
| English likeness | 0.49 | **0.85** | 0.83 |
| English to Tamil | -0.14 | 0.43 | **0.47** |
| English to Hindi | -0.02 | **0.67** | 0.63 |
| Same kind of request, Tamil / Hindi | 0.01 / 0.02 | 0.55 / 0.60 | **0.58 / 0.64** |
| Same request, Tamil / Hindi | 0.00 / 0.02 | 0.64 / 0.72 | **0.72 / 0.76** |

The untouched column is the full 418 MB program, the trained one the 21.5 MB file. Better in the mixed languages, a little
worse on likeness scores, clearly worse on money lines. The app has no job that depends on the money test.

## The small parts on top (`ai-lab/heads/`)

Simple sums on the 384 numbers, packed in the same file, made again for every new model:

- **worry / to-do / plain:** learned from public sentences picked by phrases ("I'm afraid he will", "I need to") plus their translations.
- **feeling words** and **areas of life:** learned from 1,473 diary lines whose writers ticked their own feelings and topics (Lemotif, MIT).
  An area shows only where 8 of 10 were right on lines left out of the fitting.
- **limits** (how close is close enough): theme set A only.
- **Groups of thoughts** are judged whole, not pair by pair (`groups.py`): join at 0.32, drop lines that sit loosely, and show a
  group only if its lines are clearly closer to each other than to the next best lines (gap 0.1). On set B this took wrong groups
  from 3.1 a diary to 0.35, with the same number of right thoughts found (28%). Few and right beats many.
- On 60 fresh lines that no limit was tuned on: 7 of 15 worries, 7 of 15 to-dos, none of 30 plain lines marked wrongly.
