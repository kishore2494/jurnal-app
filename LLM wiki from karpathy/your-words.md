# Your words: how you talk, how you think (AG-744, started 2026-12-31)

Kishore: Daylog writes down what people say all day; use it to show "how I think, how my communication level was, what is my personality",
with feedback, "like my therapist". If another model is needed, ask first, then download it. This page: what holds, what does not, what is built.

## What the science allows

| Wish | What was found | So Daylog |
|---|---|---|
| Personality from what somebody says | 555 real interviews with the people's own scores: best r = 0.27 for three big models ([2507.14355](https://arxiv.org/abs/2507.14355)). A model trained for it reached 0.72 for conscientiousness, but openness stayed hard ([JMIR 2026](https://www.jmir.org/2026/1/e87129)) | never guesses it. It asks the 20 questions of the [Mini-IPIP](https://ipip.ori.org/MiniIPIPKey.htm) (free for any use; alpha .65 to .77, so rough) and lays the days next to the answers |
| Thinking traps | people who mark them agree poorly ([2511.01482](https://arxiv.org/abs/2511.01482)) | shows the sentence and asks a question; no names of traps |
| "Always", "never" | clearly more in forums on anxiety, depression and suicidal thoughts than elsewhere, 63 forums ([2018](https://doi.org/10.1177/2167702617747074)) | may count them against the person's own usual; says nothing about illness |
| Filler words | noticing them made all 6 speakers use fewer at once ([2016](https://doi.org/10.1002/jaba.267)); six people is little | shows them in the person's own text |
| Telling the same thing again in less time (4/3/2) | faster and with fewer hesitations in learners of a language ([2011](https://www.lrdc.pitt.edu/perfettilab/pubpdfs/de%20Jong%20Language%20Learning.pdf)) | the exercise after "How you talk" |

**Therapist:** Daylog asks good questions about the person's own words. It is not a therapist, does not diagnose, and does not say it treats anything.
Google Play wants "not a medical device and does not diagnose, treat, cure, or prevent any medical condition" in the store text of health apps, and a
reminder to see a professional ([policy](https://support.google.com/googleplay/android-developer/answer/16679511)). Crisis words (`rtHard`) lead to Lift, as everywhere.

## Measured with our small words model (31 Dec 2026, `ai-lab/think/`)

2,530 letters to therapists, marked by people (Shreevastava, MIT; only for measuring), five-fold:
- **"There is something here worth a second look": AUC 0.79.** Of the tenth it is surest about 97% right (63% by chance).
- **Which trap it is: no.** AUC 0.62 to 0.76 for each kind; of the surest tenth only 9 to 28% right.
- Counting nine kinds of words alone: AUC 0.69. These are letters about real trouble; an ordinary diary holds far less, so the share that is right will be lower there.

## What the speech engine keeps (31 Dec 2026, `ai-lab/talk/`)

250 public recordings of free talk with every "um" written out (DisfluencySpeech, Apache 2.0), 11.3% of words wrong:

| Said | Times said | Times written |
|---|---|---|
| um, uh, huh | 130 | **0** |
| the same word twice ("I I") | 91 | 5 |
| like, you know, I mean, well, just, kind of, I guess | 268 | 251 |

- So padding words can be counted from the text; "um" and stumbles cannot. The screen says so. Counting them needs the sound itself
  (voice without a word between two word times): possible later, not built.
- Pace and pauses come from the word times and are already kept per recording (`dp.voice`).

## Padding words: how right the rules are

Checked against 2,750 publicly marked transcripts (60,181 words, `ai-lab/talk/marked.json`; "right" = of what we mark, how much people marked too):

| Word | Right | Found |
|---|---|---|
| you know | 99% | 98% |
| well | 100% | 97% |
| like | 58% | 64% (the marks themselves are uneven) |
| so | 21%, so it is **not** counted | |

In those recorded phone calls people use 3.26 of them per 100 words: the "about 3" on the screen is that number, not a goal.
Sentences worth a second look: of 3,671 sentences from ordinary public diaries the rules pick 8; of letters to therapists they pick 260 of 1,597 with a
marked trap and 38 of 933 without. On made-up days without any pattern at most 5 of 40 runs show a finding.

## What is built (v333, behind Hidden patterns)

- **Door:** Stats ▸ Your words (`#yw-door`), and "See how you talk" on the Recordings card. Files: `mirror-facts.js` (counts, pure), `mirror.js` (screens),
  `mirror.css`; loaded when opened. Everything is worked out on the device; nothing is downloaded for it.
- **Talking:** pace, pauses, padding words, long sentences, against the person's own usual. The exercise "Tell it again, shorter" (60, 45, 30 seconds):
  `Speech.once` turns the sound into words and forgets it; only the numbers are kept.
- **Thinking:** back or ahead, reasons, always and never, I or we; low days (about the lowest third) against good days. A difference is told only with
  8 days and 40 sentences on both sides, a day-level shuffle test (1,500 times) and Holm's correction.
- **Talk it through:** one own sentence, six questions one at a time, with what speaks for and against it. The question steps are written, not generated.
  Sentences about violence, abuse, death or illness (`Mirror.HURT`) are never questioned; crisis words go to Lift.
- **You:** the 20 Mini-IPIP questions; the days are laid next to each answer. Never a guess from the words.
- **Kept in** `dp.mirror`, a list synced item by item and in the backup: `b:` answers, `t:` a thought talked through, `p:` exercise numbers, `n:` do not show again.
- Tests: `tests/words-test.mjs` (62), `tests/words-flow.mjs` (61, three engines), two in `tests/speech-flow.mjs`.

**Later:** a bigger writing model as an optional download, only if a test on made-up entries shows it asks better questions than the written ones.
