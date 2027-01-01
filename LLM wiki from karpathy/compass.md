# Compass: where somebody wants to go, and what their days say (AG-798, started 2027-01-01)

Kishore: "what do you think about TELOS? There will be one GitHub repo. We can ask the user about them, the questions will open their mind, and then they fill it out."

## What Telos is (read 1 Jan 2027)

- [danielmiessler/Telos](https://github.com/danielmiessler/Telos), MIT, about 1,600 stars, October 2024. No program: two text files as examples. The chain: **problems → mission → narratives → goals → challenges → strategies → projects → journal**, so that
  every project can be followed back to the problem it is for. Around it: history, things I was wrong about, ideas, predictions, wisdom, books, metrics, traumas.
- Its later form is in [danielmiessler/LifeOS](https://github.com/danielmiessler/LifeOS) (MIT): an interview (`InterviewScan.ts`), "current state" and "ideal state" for each part of life, and how fresh each answer is.
- [theNetworkChuck/telos](https://github.com/theNetworkChuck/telos): a prompt that lets a chatbot ask the questions in 7 to 10 minutes (no licence file, nothing taken from it).
- Fabric has prompts that read the file (neglected goals, blind spots, negative thinking, a year in review). They need a big model.

**What is good:** the chain, and "why" before "what". **What does not fit our people:** it asks for world problems, pitches and SMART goals; it is an empty file; and it never looks at what somebody really does.

## What holds (looked up 1 Jan 2027)

| Claim | Found | So Compass |
|---|---|---|
| Writing life goals down changes results | 85 students, better marks ([2010](https://archive.otis.edu/sites/default/files/GoalSettingJAP2010.pdf)); a later field experiment found no effect ([CORE](https://core.ac.uk/download/401696119.pdf)) | promises nothing of the kind |
| Following the progress helps to reach a goal | 138 experiments, 19,951 people, d = 0.40, more when it is written down ([2016](https://eprints.whiterose.ac.uk/id/eprint/87431/)) | one sign in the days, counted without extra work |
| Obstacle + "when that happens, I will…" | 21 studies, 15,907 people, g = 0.34; on paper without a person 0.28; probably a little less in truth ([2021](https://www.frontiersin.org/articles/10.3389/fpsyg.2021.565202/full)) | questions 7 and 8 |

## What is built (v339)

- **Door:** ☰ Menu ▸ Compass (`RENDER.compass`, `s-compass`; also the side bar on a computer and "Have you tried…"). Files `compass.js`, `compass.css`, loaded when opened.
- **Ten questions**, one on a page, spoken or written, each can be skipped, closed in the middle it goes on there: six parts of life from 1 to 5; which one; what bothers you; an ordinary good day in a year; why; a goal with a day;
  what gets in the way; what you do then; the first step (goes on the task list); how the days show it.
- **The line that climbs** (`climb`): one step up for each of the last 28 days on which it happened, flat on the others, the 28 days before as a dotted line at the same height scale. The sign is a habit, tracked time or a word in the writing (`hasWord`: a word of its own, every script).
- **Two quiet weeks:** it shows their own plan from question 8. **After four weeks**, or when the day has passed: still true, change it, I got there, let it go. Nothing in between, no notification, no score.
- **Twelve questions about yourself**, one at a time (from the side sections of Telos, without the one on traumas: a screen is the wrong place).
- **Copy as text** in the order of a Telos file, for an assistant of their own. Nothing is sent by Daylog; the screen says that whoever runs that assistant can read it.
- Crisis words lead to Lift and are not kept. At most three directions at a time.
- **Kept in** `dp.compass`, synced item by item, in the backup: `w:` a direction (`i` = question reached while unfinished, `st` done or gone, `at` last said still true), `r:` six numbers, `q:` an answer.
- Tests: `tests/compass-test.mjs` (29), `tests/compass-flow.mjs` (60), one step in `tests/poison-flow.mjs`.

**Later, if people use it:** one of the twelve questions now and then in the evening; the chosen direction on Home; neglected directions in the weekly story.
