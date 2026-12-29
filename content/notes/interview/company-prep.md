## What should you study with three evenings left?

You have a broad syllabus and a role that emphasizes backend debugging. Dividing time equally can leave the most relevant skill untested.

Read the role and interview outline, then try one representative task. Spend the remaining sessions on gaps that task exposed.

## The basics

General preparation (patterns, design fundamentals, stories) gets you most of the way. **Company-specific preparation** in the final weeks adjusts it to the loop you're actually facing: which rounds there are, what each emphasises, what the company values, and the practical logistics.

A typical software engineering loop has some combination of:

| Stage | Format | What it filters for |
|---|---|---|
| Recruiter screen | 20–30 min call | role fit, logistics, salary expectations, motivation |
| Online assessment | 60–90 min automated coding test | baseline problem solving |
| Technical phone screen | 45–60 min coding with an engineer | coding and communication |
| Onsite / virtual loop | 3–6 interviews in a day or over several days | coding, design, LLD/machine coding, behavioural, hiring manager |
| Team matching | conversations with teams | mutual fit (at some companies) |

Every company mixes these differently, and levels matter: a new-graduate loop may have no system design at all, while an SDE-2 loop almost always does. Knowing the exact shape of your loop lets you spend the last weeks on what will actually be assessed.

## Research the loop (from reliable sources)

- The company's **official careers pages and interview guides** (many publish what each round assesses).
- Your **recruiter** — ask directly: number of rounds, types (coding, design, LLD, behavioural, bar raiser/hiring manager), language expectations, whether design is expected at your level.
- Engineers you know at the company. Treat anonymous forum posts as anecdotes, not facts — question lists there may be outdated or fabricated.

Questions to ask the recruiter (they want you to succeed and will usually answer):

- How many rounds, and what is each one? How long?
- Which language can I use? Will I have an editor that runs code, or a plain document/whiteboard?
- Is system design or machine coding part of the loop at this level?
- Is there a behavioural or values round? Which values matter most?
- What's the timeline for decisions, and is there team matching afterwards?
- Is there anything you'd recommend I focus on?

Also understand the **product**: use it, read the engineering blog, and skim recent talks or posts about their architecture. It gives you better questions to ask and helps in design rounds ("for a delivery app like yours, I'd assume…").

## Map values to stories

Many companies publish values or principles and evaluate behavioural answers against them (Amazon's Leadership Principles are the best-known example). For each value:

1. Write what it means in practice (not a paraphrase).
2. Attach one or two STAR stories with evidence.
3. Prepare a "failure" or "learning" variant.

```text
Value: "Customer obsession"
In practice: decisions start from user impact; you dig into real customer data and complaints.
Story 1: redesigned the retry flow after reading 200 support tickets; duplicate charges −98%.
Story 2 (learning): shipped a feature users didn't want; now I validate with 5 users before building.
Likely follow-ups: "How did you know it was what customers needed?" "What did you trade off?"
```

Don't force a value into a story where it doesn't fit; one strong story per value beats three stretched ones.

## Adjust technical focus

| Company signal | Emphasis |
|---|---|
| Heavy distributed systems product | system design depth, consistency, scaling |
| Product engineering teams | API design, data modelling, end-to-end ownership |
| Machine-coding round listed | LLD exercises under time limits |
| Strong algorithms reputation | timed DSA mocks, harder graph/DP problems |

Other adjustments:

- **Startups** often care about breadth and shipping: expect practical coding, a project deep dive, and questions about owning things end to end.
- **Domain-specific companies** (payments, maps, streaming) may ask design questions close to their product; review the relevant case studies (payments → idempotency and ledgers; maps/rides → geospatial indexing).
- **Frontend or mobile roles** add UI architecture, performance and platform questions.

## A two-week plan

Use the Analytics and Readiness pages in Studyverse to choose what to work on — weakest common topics first.

```text
Week 1: daily — 2 timed problems from weak topics + 1 revision item; 2 mocks (1 DSA, 1 design); 4 STAR stories polished
Week 2: daily — 1 timed problem + revisions; 3 mocks; company values mapping; rest the day before
```

Don't start brand-new hard topics in the last week; consolidate.

A more detailed day, mid-preparation:

```text
45 min  two timed medium problems from weakest patterns (talk aloud, log honestly)
20 min  spaced-revision items due today
30 min  one design topic: read the case study, then redraw it from memory
15 min  rehearse one STAR story aloud with a timer
```

Consistency beats intensity: an hour or two every day for a few weeks builds more than a weekend cram.

## The last 48 hours

- Light review only: your notes on mistakes, pattern summaries, your story bank.
- One easy warm-up problem on the day, to get into the talking-while-coding rhythm.
- Prepare your questions for each interviewer.
- Sleep. Tired candidates make the errors they'd never make otherwise.

## Logistics

Test your setup (camera, mic, editor, internet), know the time zone, prepare questions to ask interviewers (team, on-call, how success is measured), and sleep.

Checklist for virtual interviews:

- Quiet room, good lighting, camera at eye level, notifications off.
- A backup plan: phone hotspot, the recruiter's phone number in case the link fails.
- The coding platform opened and tested beforehand; know how to run code and switch languages.
- Water, paper and a pen for sketching.
- Join a few minutes early.

For onsite interviews: travel plans, the address and contact, and what to bring (ID, sometimes a laptop).

## During the loop

- Treat each round independently; a weak round doesn't decide the outcome, and dwelling on it hurts the next one.
- Between rounds, take a few minutes to reset: water, a short walk, a deep breath.
- Ask your questions at the end of each round; it's also your chance to evaluate them.

## After the interviews

- Send a short thank-you note to the recruiter if appropriate.
- Write down every question you were asked and how you did, while it's fresh. It's the best data for your next preparation cycle.
- If you get an offer, understand the full package (base, bonus, equity, benefits, level) and negotiate respectfully with competing data if you have it.
- If you don't, ask the recruiter for any feedback (some companies share it) and when you can reapply.

## A note on outcomes

Interview results depend on many factors outside your control — role availability, interviewer calibration, team fit. Preparation improves your odds; it doesn't guarantee an offer. Treat each loop as data for the next.

Many strong engineers fail loops at companies they later join, or join excellent teams after rejections elsewhere. Keep a log of loops, rounds and lessons, and adjust your preparation each time.

## In depth: tailoring preparation to a company

### Research checklist

- **Product**: use it; note one thing you'd improve and how you'd build it.
- **Business**: how it makes money, competitors, recent launches and news.
- **Engineering**: tech blog, open-source projects, stack (job posts, StackShare), scale numbers they've published.
- **Interview process**: ask the recruiter for the format, number of rounds, focus areas and language rules; read candidate reports for patterns.
- **Values**: leadership principles or culture docs, mapped to your behavioural stories.

### Process differences to plan for

| Company type | Typical emphasis |
| --- | --- |
| Large tech (Google, Meta, Amazon, Microsoft) | standardised DSA rounds, system design for mid-level and above, structured behavioural rounds |
| Product startups | practical coding, take-homes, product sense, ownership, breadth |
| Indian product companies and unicorns | DSA plus machine coding (LLD) rounds, then HLD |
| Fintech / infrastructure | correctness, concurrency, reliability, security |

### Questions to ask interviewers

What does success look like in the first six months? What's the biggest technical challenge the team faces? How do you handle on-call and incidents? How are technical decisions made and documented? How does code review work? What do you enjoy most about working here?

### Logistics and offers

Schedule onsites so offers land close together, prepare your environment for virtual rounds, and keep notes after each round. Negotiate with market data (levels.fyi), competing offers and a clear, polite ask; consider level, growth and team, not only compensation.

## Common mistakes

- Preparing from rumoured question lists instead of building real skills.
- Not asking the recruiter about the format and being surprised by a round.
- Cramming new hard topics the night before.
- Ignoring the behavioural round.
- Untested interview setups.

## Recap

- Official sources and recruiters over rumours; know the exact shape of your loop.
- Values → evidence-based stories.
- A focused two-week plan driven by your weak areas; consolidate at the end.
- Test logistics, rest, and treat each loop as data for the next.
