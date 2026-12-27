# On-device AI models — the plan (written 2026-12-26)

> **2026-12-27: step 1 is built and different from this page.** MiniLM was dropped (no Tamil or Hindi) and the general engine too
> (14 MB, 16 s to start on a cheap phone). See [small-ai-training.md](small-ai-training.md). Step 2 (a small writer) is still only a plan.

Kishore asked for "small on-device models, fine-tuned for Daylog, sketched out as a plan". This is the plan.
Rule that shapes all of it: **journal text never leaves the phone, and no user's text is ever used for training.**

## The short version

1. **Start with a 23 MB embedding model, not a chatbot.** It understands meaning, so it can improve things Daylog
   already has: Recurring thoughts, search, auto-tags.
2. **Then a 270M text model as an optional download (about 250–300 MB)** for one-line summaries. This is the one to fine-tune.
3. **Skip 1B and larger models for now.** Downloads of 0.5–2.6 GB do not fit a free habit app.
4. Every step sits behind a switch, off by default, and the app must work the same without it.

## What it would do in the app

| Feature | Today (no AI) | With a model | Step |
|---|---|---|---|
| Recurring thoughts | counts the same words and phrases | groups the same thought in different words ("boss shouted", "manager was angry") | 1 |
| Search | matches letters | finds by meaning ("days I felt lonely") | 1 |
| Tag suggestions | none | offers your own past #tags for a new entry, one tap to accept | 1 |
| Weekly summary | numbers and templates | two plain sentences about the week, from the numbers plus your words | 2 |
| Journal prompts | fixed list | one question that follows from yesterday's entry | 2 |

Not planned: mood guessing from text, diagnosis, advice, or anything that speaks as a therapist. Text that matches the
crisis filter (`RT_HARD`) never goes to a model; it keeps showing the Lift page.

## The models (file sizes read from the model repos on 2026-12-26)

| Model | Job | Download | Runs in | Verdict |
|---|---|---|---|---|
| [all-MiniLM-L6-v2](https://huggingface.co/Xenova/all-MiniLM-L6-v2/tree/main/onnx) int8 | meaning of a sentence | 23 MB | the web app (transformers.js / ONNX) | **Step 1.** English only |
| [multilingual-e5-small](https://huggingface.co/Xenova/multilingual-e5-small/tree/main/onnx) int8 | same, many languages | 118 MB + 17 MB tokenizer | the web app | later, if many people write in Tamil, Hindi and so on |
| [EmbeddingGemma 300M](https://huggingface.co/onnx-community/embeddinggemma-300m-ONNX/tree/main/onnx) q4 | same, better quality | 197 MB + 20 MB tokenizer | the web app or native | only if MiniLM is not good enough |
| [Gemma 3 270M](https://huggingface.co/litert-community/gemma-3-270m-it/tree/main) q8 | writes short text | 304 MB (`.litertlm`) | native, through LiteRT-LM | **Step 2.** Made for fine-tuning |
| Gemma 3 1B int4 | writes better text | [529 MB per Google's 2025 post](https://developers.googleblog.com/gemma-3-on-mobile-and-web-with-google-ai-edge/) | native | too big for now |
| [Gemma 4 E2B](https://developers.google.com/edge/litert-lm/overview) | near-assistant quality | 2.58 GB | native | no |
| [Gemini Nano (ML Kit GenAI)](https://developers.google.com/ml-kit/genai) | writes text | 0 MB, already on the phone | listed phones only | a free bonus path on phones that have it |

Google measured 25 conversations with the int4 Gemma 3 270M at 0.75% battery on a Pixel 9 Pro
([post](https://developers.googleblog.com/en/introducing-gemma-3-270m/)). Our own phones still need measuring.

## Step 1 — meaning, in the web app (no Play build needed)

- The model runs in a Web Worker, so typing and scrolling stay smooth. It downloads once, only after the switch is
  turned on, and is kept in a cache of its own (the pattern `sw.js` already uses for the Focus media).
- Each entry becomes a list of 384 numbers, made once when the entry is saved and stored in IndexedDB. Stored as
  8-bit numbers, a year of daily entries is about 140 KB. It is derived data: left out of backups and the Sheet sync.
- Recurring thoughts then groups by meaning. The words shown stay the person's own words, as now.
- **Go / no-go test before any UI:** 300 made-up entries with known themes. Ship only if grouping beats today's word
  counter on that set, and one entry takes under 150 ms on a mid-range phone.
- Biggest unknown: speed inside the Android WebView on cheap phones. Measure this first, before anything else.

### Measured on 2026-12-27 (made-up diaries, all-MiniLM-L6-v2 int8, one thread, in the browser)

| | Today: same words | By meaning |
|---|---|---|
| Hidden themes found (20 diaries of 30 days, 60 themes) | 8 | **46** |
| Days matched (1 = perfect) | 0.32 | 0.68 |
| Groups shown that are no theme, per diary | 2.5 | 2.3 |

- The limit for "same thought" (average similarity 0.22) was chosen on six other themes, then used once here. **The lines were written by Claude, about half of a theme sharing a word**, so the
  gap will be smaller in real diaries. Two of six groups shown were still no theme: showing fewer, surer ones comes before any UI.
- **Speed on the Mac:** 10 ms a sentence, 65 ms for a 60-word entry; slowed 4×: 40 and 236 ms; 6×: 59 and 360 ms. So work sentence by sentence in the background, not entry by entry.
- **Download is about 40 MB, not 23:** model 23.0 MB, tokenizer 0.7, engine 14.3 (3.7 compressed), transformers.js 0.5.
- **Real phone, a very cheap one (realme RMX3231, 2 GB RAM, Android 11, in Chrome):** 195 ms a sentence (slowest tenth 254), 1,140 ms for a 60-word entry (1,463), 16 s to start the first time with the files coming over USB.
  This misses the limit written above (150 ms an entry), but that limit is for a mid-range phone, which is **not measured yet**. On this phone it is usable only in the background, once per entry: a year of daily entries would take about 7 minutes, one time.
- Not measured: memory use, battery, and the WebView inside the Play app.

## Step 2 — a small writer, in the native app (needs a Play build)

- A Capacitor plugin around LiteRT-LM (Kotlin). The model is an optional download from Settings, Wi-Fi by default,
  with the size shown and a delete button. It is never inside the app package.
- Offered only when the phone has 6 GB RAM or more and 1 GB free space (starting values, to be tuned after measuring).
- The model gets **numbers and short quotes, and writes two sentences.** The app checks the answer: every number in it
  must be in the input. If the check fails, the template sentence of today is shown.

### Fine-tuning (free)

1. Write about 3,000 made-up weeks with a script: numbers, short diary lines, and the two ideal sentences. Kishore
   reads 100 of them. No real entry is used, not even his own.
2. LoRA fine-tune of Gemma 3 270M on a free Kaggle T4 (the account and the CLI already work, see the TRIBE run).
   Google's guide: [fine-tune Gemma 3 270M and run it on-device](https://developers.googleblog.com/en/own-your-ai-fine-tune-gemma-3-270m-for-on-device/).
3. Convert to `.litertlm`, 8-bit.
4. Judge on 200 weeks it never saw: wrong numbers (must be 0 after the check), advice or diagnosis (must be 0), and a
   blind comparison against the template sentences. If people do not prefer it clearly, do not ship it.

## Cost, limits, privacy

- Money: 0. Kaggle is free and Hugging Face hosts the public model files. A fine-tuned Gemma can be hosted there too.
- Gemma has its own licence terms (passing it on means passing the terms on). Read them before step 2 ships.
- Google Play: nothing is collected or sent, so the Data safety answers stay as they are. AI-written text needs a way to
  report a bad answer; check Play's AI-generated content policy before step 2.
- Privacy page: one new line, "The optional AI model runs on your phone. Your words are not sent anywhere."

## Order of work

1. Speed test of MiniLM in the WebView on a real phone. Stop here if it is too slow.
2. Theme-grouping test on made-up entries against today's Recurring thoughts.
3. Recurring thoughts by meaning, then search by meaning, both behind a Labs switch.
4. Look at how many people turn it on. Only then the 270M writer.

Kishore said go to the speed test on 2026-12-27.
