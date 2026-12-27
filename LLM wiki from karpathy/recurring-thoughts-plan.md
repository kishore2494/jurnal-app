# Recurring thoughts: what Elseself really does, what the research says, what Daylog should do (2026-12-27)

Kishore, 2026-12-27: do not only build on what the reel says, find out what that app really does, then research the
topic and see whether Daylog can do more. **Status: steps 1, 2 and 3 built on 2026-12-27 with his yes, not deployed (features.md ▸ Around it, Fits / Not me, What helped). Steps 4 and 5 are proposals.**
What exists today: features.md ▸ Recurring thoughts and ▸ Threads. The small AI: on-device-ai-plan.md.

## Elseself, the app in the reel

Read from its store page, privacy policy, website and store pictures. Not used by hand: it is iPhone only and we have no iPhone.

- One developer. Released 2026-11-17, English, 18+, **0 ratings** in the US, India and UK stores on 2026-12-27. $9.95 a month or $54.99 a year. Account and internet needed, 15 minutes of voice a day.
- **Flow:** talk or type → a short AI reading that quotes you, with a question → optional "Go Deeper" → "Your patterns" (joins as few as **2** moments, shows the moments behind it, and can be marked as not quite right) → one of 21 guided exercises of 3–5 minutes. No streaks, no scores.
- **All of the AI is in the cloud.** Its own policy: ElevenLabs turns voice into text and may keep it, OpenAI finds the links, Anthropic writes the readings, Supabase stores recordings and words. The store pictures say "End-to-end encrypted", which does not fit that policy. Apple's label lists data used to track.
- **What it is really good at is films.** Two animated shorts had 1,019,931 and 267,161 views, plus free quizzes. The views have not turned into ratings.

Good ideas in it: show the moments behind a pattern, let the person say it is wrong, end in something to do, no scores.
Weak: a pattern from 2 moments, everything leaves the phone, and it knows only what was said, not how the day went.

## What the research says

| Finding | Source | For Daylog |
|---|---|---|
| Therapy aimed at the repeating thoughts themselves works better (g = −0.99) than general therapy (−0.56); 55 studies, 4,970 people | [PubMed 39916353](https://pubmed.ncbi.nlm.nih.gov/39916353/) | The topic is worth it. These are therapies, not apps |
| **Mello**, an app only for repeating negative thoughts, offers a short exercise at the moment they come: repeating thoughts d = 0.87, anxiety 0.61, depression 0.50 after 6 weeks. 55 young people, compared with no treatment; 17 of 29 still used it in week 6 | [trial](https://pmc.ncbi.nlm.nih.gov/articles/PMC10753417/) | Help **at the moment**, not only a chart later |
| Mello's users liked seeing how they felt at different times, tied to activities and people. When low they got stuck and did not open it | [interviews](https://pmc.ncbi.nlm.nih.gov/articles/PMC11635320/) | Show what was around the thought. Ask very little on a bad day |
| Concrete "how" questions help; abstract "why" questions keep a bad mood going | [review](https://pmc.ncbi.nlm.nih.gov/articles/PMC2672052/), [trial](https://pubmed.ncbi.nlm.nih.gov/22085757/) | Never ask "why do you always…". Ask what happened, and what is next |
| Journal prompts made from phone data: less negative feeling and loneliness over 8 weeks. 20 students, small | [MindScape](https://pubmed.ncbi.nlm.nih.gov/39664112/) | Phone data plus words is promising, not proven |
| People skip what does not fit them; relevance decides | [LumiJo](https://eprints.gla.ac.uk/391838/), 12 people | Fewer, surer thoughts, and a "Not me" button |
| Setting a fixed "worry time": worked in one trial, the internet version did not | [2026](https://pubmed.ncbi.nlm.nih.gov/39119056/), [2015](https://pubmed.ncbi.nlm.nih.gov/26511764/) | Do not build it |

Reviews of AI journals complain mostly about answers that repeat after some weeks, and about "patterns" after three days ([one](https://dev.to/thesythesis/what-people-tell-their-journals-15i4), [two](https://macaron.im/blog/ai-journal-app)). These are blogs, some selling a rival app: weak evidence.

## Where Daylog can go further

Elseself knows only what was said. Daylog also has the sleep, the apps, the places, the people, the mood and the hour of
the same day, on the phone. No app we looked at joins a repeating thought with all of that without sending it away.

Order of work, each step useful alone:

1. **What was around it** (no AI, no download). On the page a thought opens: sleep the night before, screen time and top app, weekday, place, people and habits on its days against the other days. Same honesty rules as the Lens (at least 5 days on each side, counts shown, "a pattern, not a cause"). Today the page has only mood, sleep and next-day mood.
2. **"Fits" / "Not me"** on every thought. "Not me" hides it for good, with Undo and a list to bring it back.
3. **What helped.** One concrete question on that page: "What helped, or what is one small next step?" The answer is kept, and shown the next time the thought comes back: "Last time you wrote: …". The advice is the person's own words, so nothing is invented.
4. **It is back / it is fading.** A quiet line when a thought returns after 3 weeks away, or has gone quiet. After saving an entry, never while typing, at most once a day, can be switched off.
5. **By meaning**, behind a Labs switch, a 40 MB download the person asks for. Finds the same thought in other words (46 of 60 against 8 of 60 on made-up diaries). Before any screen: fewer wrong groups (now 2 of 6 shown), and a check on a mid-range phone.

Rules for all five: crisis words are never a statistic and never get question 3 or line 4 (the Lift page instead); no
"why"; no diagnosis and no promise that it treats anything; no scores or streaks for thoughts; nothing leaves the phone.

**Recommendation: build 1, 2 and 3 first, together.** They need no AI, work on every phone, and are what Elseself cannot do.
Then 4, then 5.

For the marketing: short animated films about one human pattern are what worked for Elseself, not the app's screens.
