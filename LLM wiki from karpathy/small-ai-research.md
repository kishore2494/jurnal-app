# The small language model: where it helps, and what brain science supports (AG-576, started 2026-12-27)

Kishore's order: use it for more than thoughts, check it properly before setting anything up, fine-tune it, look at the
brain science, and plan how a new model reaches phones. Build plan: [on-device-ai-plan.md](on-device-ai-plan.md).
Test code and results: `daylog/ai-lab/` (outside this repo).

**One rule for every use: the model finds and offers, the person decides.** It never says what somebody feels, never gives
advice, never scores a mood. Text that matches the crisis filter (`RT_HARD`) never goes to it.

## Elseself: is it only "find the thought and ask a question"?

Nearly. Its loop is: talk or type, an AI reading with one question, "Go Deeper", "Your patterns" (from 2 entries on), and
21 short guided exercises. Its real strength is its films. All of its AI runs in the cloud. Daylog has the loop's useful
half (Recurring thoughts: around it, Fits / Not me, What helped) and what Elseself cannot have: sleep, habits, places,
money and health next to the words, and words that never leave the phone.

## Uses, best first

One model turns a sentence into a list of numbers; sentences with the same meaning get close numbers. Everything below is
that one trick, so one download serves all of it.

| # | Use in Daylog | Why it should help (proof) | Strength of proof |
|---|---|---|---|
| 1 | **Search by meaning** ("days I felt lonely"), also across English, Tamil, Hindi | No health claim: finding your own past is the point of a life log. Memory cues from the person's own days are what memory-aid apps use ([HippoCamera case, 2026](https://pubmed.ncbi.nlm.nih.gov/42323193/)) | useful by itself |
| 2 | **Recurring thoughts by meaning**, not by same words | Which repeated thinking helps and which harms depends on how one does it ([Watkins 2008](https://pubmed.ncbi.nlm.nih.gov/18298268/)); so show it, ask, never judge | good theory |
| 3 | **"What helped" found by meaning**: a new entry close to an old hard one shows the person's own answer | Same as 2, and it is the person's own words | good theory |
| 4 | **Did it happen?** Spot a worry, ask about it some days later, keep the count | A worry outcome journal beat a thought log in a randomised trial; [91.4% of the worries did not come true](https://pmc.ncbi.nlm.nih.gov/articles/PMC7233480) (29 students with anxiety disorder, 10 days) | small trial, clear idea |
| 5 | **Offer three feeling words**, the person picks | Naming a feeling lowers the brain's alarm reaction ([Lieberman 2007](https://pubmed.ncbi.nlm.nih.gov/17576282/)); telling feelings apart goes with less harmful coping, r about -0.15 ([meta-analysis 2022](https://pubmed.ncbi.nlm.nih.gov/34264705/)) and it grows with practice ([2021](https://pubmed.ncbi.nlm.nih.gov/34393942/)). **It works less in a foreign language** ([26 people scanned, 2021](https://pubmed.ncbi.nlm.nih.gov/36043168/)): offer the words in the person's own language | several studies, small effects |
| 6 | **A good day like this one**: on a hard day, offer one of the person's own good memories close to the topic | Recalling good memories dampened the stress hormone after a stressor ([Speer & Delgado 2017](https://pubmed.ncbi.nlm.nih.gov/31482135/)), more so for memories with people in them ([2020](https://pubmed.ncbi.nlm.nih.gov/31464507/)) | lab studies |
| 7 | **"I should…" becomes a task with a when** | If-then plans help reach goals: g = 0.34 ([meta-analysis 2021](https://pubmed.ncbi.nlm.nih.gov/34054628/), its authors expect less after publication bias) | many trials |
| 8 | **Life areas over time** (work, family, health…) without tagging; own #tags suggested | Saves tagging; no health claim | useful by itself |
| 9 | **One more detail?** A vague line ("bad day") gets one gentle question about a moment | Training to recall specific moments helped mood, d = 0.29 against control, but it faded by follow-up ([13 studies, 2019](https://pubmed.ncbi.nlm.nih.gov/30776658/)) | helps for a while |
| 10 | Money note to category, better matching in Ask | Fewer taps | useful by itself |

Looked at and left out:
- **Counting "always / never" words**: such words are more common in anxiety and suicidal forums
  ([2018](https://pubmed.ncbi.nlm.nih.gov/30886766/)). True for groups, not for one person's Tuesday. It would label people.
- **Guessing mood or illness from text**: no.
- **An AI that writes the reflection**: the one study close to Daylog (MindScape, prompts made from phone data) had 20
  students and no control group ([2024](https://pubmed.ncbi.nlm.nih.gov/39664112/)). Wait for better proof; templates do it for now.
- **Third-person writing** ("why is Kishore upset?") lowers the reaction to bad memories in the lab
  ([2017](https://pubmed.ncbi.nlm.nih.gov/28674404/)). Needs no model: a possible plain prompt later.

How big can this be at all? Journaling as a whole: a 5% better score than control groups, small to moderate, weak studies
([meta-analysis 2022](https://pubmed.ncbi.nlm.nih.gov/35304431/)). Sleep loss lowers good mood clearly (SMD -0.27 to -1.14,
[154 studies](https://pubmed.ncbi.nlm.nih.gov/38127505/)), which is why the numbers next to the words matter.
Never promise treatment in the app or on Play.
