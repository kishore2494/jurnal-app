# Can the phone put spoken Tamil / Hindi into English by itself? Part 1: measured (2 Jan 2027)

Candidate: Firefox Translations (Mozilla, MPL 2.0): engine bergamot-translator 3.0 (wasm, 5.0 MB, no mozIntGemm so its fallback
gemm), one model per language into English. ta 3.0 base-memory (model 31.6 MB, lex 4.9, vocab 1.1; 25 MB as downloaded, zstd);
hi, te, kn, ml 3.0 tiny (17.1 + 4.6-5.0 + 0.9-1.1 MB; 15 MB as downloaded). Run in node with Mozilla's own glue file and exactly
the settings of Firefox's translations-engine.worker.js (beam 1, int8shiftAlphaAll, max-length-break 128). No browser needed.

## a) Written sentences: FLEURS test transcripts against the English of the same id

| | sentences | chrF | BLEU |
|---|---|---|---|
| Tamil | 336 | 56.9 | 27.4 |
| Hindi | 265 | 62.3 | 35.8 |
| Telugu | 302 | 59.9 | 32.3 |
| Kannada | 344 | 57.1 | 29.0 |
| Malayalam | 344 | 57.7 | 30.1 |

sacrebleu 2.x defaults (chrF2, BLEU 13a), one reference. FLEURS sentences are FLoRes sentences (Wikipedia-style). Duplicate
recordings counted once. For written, news-like text this is a usable level: the meaning mostly comes through.

## b) Talk: IN22-Conv

Not measured. ai4bharat/IN22-Conv is a gated dataset (HTTP 401 "GatedRepo", needs a Hugging Face account), and the other official
route, BPCC/additional/IN22_testset.zip, is gated the same way. No unofficial copies were used.

## c) Diary sentences the way people talk (30 Tamil, 30 Hindi, made up, English mixed in both scripts)

Full lists with every output, reference and mark: english-report/diary-ta.md, english-report/diary-hi.md.
Marked strictly: a sentence that says something the person did not say is wrong, also when only the person is wrong ("he" for "I").

| 30 sentences each | right | mostly | wrong | usable | chrF / BLEU |
|---|---|---|---|---|---|
| Tamil as spoken | 4 | 14 | 12 | **18** | 47.6 / 24.0 |
| Tamil rewritten by hand into written Tamil | 12 | 14 | 4 | **26** | 57.2 / 32.0 |
| Tamil, English words in English letters | 4 | 13 | 13 | 17 | 46.6 / 22.1 |
| Tamil piece by piece (cut at , and .) | 7 | 10 | 13 | 17 | 47.1 / 21.9 |
| Hindi as spoken | 7 | 11 | 12 | **18** | 52.8 / 27.1 |
| Hindi, English words in English letters | 7 | 10 | 13 | 17 | 53.2 / 27.8 |
| Hindi piece by piece (cut at , । .) | 7 | 17 | 6 | **24** | 50.0 / 20.0 |

What goes wrong:
- Tamil: spoken forms the model has not seen in writing. பிரியாணி became "a lion", கோட் (code) "coat", கடுப்பு (irritated)
  "slutty", டைட்டா "shoet", டாக்டர் சுகர் "Dr. Sugar". Meaning turned around: "the rent is paid" (has to be paid), "It's not going to
  be a good day" (today was okay), "I'll tell you the result" (they will tell me), "told her she had a fever" (she told me).
  Written Tamil fixes most of it (26/30): the model is trained on written text, and the gap is spoken style, not the languages mixed.
- Hindi: the words come through, but the person does not. Hindi talk leaves out "I", and the model writes "He got up early",
  "She spoke to her mother", "He stayed at home" in 8 of 30. Cut into pieces it mostly writes no subject or "I": 24/30.
- English words in English letters does not help either language (17 vs 18).

## d) A larger model on the same data

ai4bharat/indictrans2-indic-en-dist-200M is gated on Hugging Face (401, account needed), and its fairseq copy on BPCC too, so
it was not used. Stand-in, free to download: facebook/nllb-200-distilled-600M (CC-BY-NC 4.0, fine for a measurement, not for
the app), CPU, beam 4, peak 3.65 GB. Only the diary sets were run: the FLEURS run was stopped on purpose part way (and its files
removed), so there are no FLEURS numbers for it.

| diary, as spoken | right | mostly | wrong | usable | chrF / BLEU |
|---|---|---|---|---|---|
| Tamil, NLLB 600M | 9 | 10 | 11 | 19 | 50.5 / 29.3 |
| Hindi, NLLB 600M | 13 | 11 | 6 | 24 | 60.1 / 36.9 |

So a model 10 to 30 times larger does not solve spoken Tamil either (19 vs 18 usable, same kind of faults: "breakfast" for
biryani, "Dr. Sugar", "the rent is paid"). For Hindi it is clearly better as spoken (24 vs 18), about what Bergamot gets
when the text is cut into pieces.

## Answer

| | good enough for a diary? |
|---|---|
| Tamil | **No**, as spoken (18/30 usable, 12 wrong, several turned around). Yes-ish only if the talk is first in written Tamil (26/30). |
| Hindi | **No** as spoken (18/30, mostly "he" for "I"); close when cut into pieces (24/30, 6 wrong). |
| Telugu, Kannada, Malayalam | Not tested on talk (no free conversational test set). On written sentences like Tamil (chrF 57-60); expect the same spoken-style problem. |

Part 2 (english-worker.js, packs, Chromium speed) was therefore not built under TASK.md's rule (Tamil needs 2/3 usable, it has 60%).
TASK-2.md asks to go on with a spoken-to-written step in front of the translator: that is the next step.

Speed in node on this laptop (CPU fully loaded by other work, turbo off): about 30 Tamil words a second, one thread.

Reproduce: translate/fetch-models.mjs (models, checked by SHA-256), translate/eval/run-bergamot.mjs, run-nllb.py, score.py, lists.mjs.
