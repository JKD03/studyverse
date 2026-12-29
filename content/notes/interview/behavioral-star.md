## Why does a good teamwork story sound vague?

Saying the team fixed a late release leaves out what you did and why it mattered.

Give enough context to explain the deadline, name your responsibility, walk through one decision and finish with the outcome. That sequence gives the interviewer something concrete to ask about.

## The basics

**Behavioural interviews** ask about your past behaviour to predict your future behaviour: "Tell me about a time you disagreed with a colleague", "Describe a project that failed", "When did you take ownership of something outside your role?". The assumption is simple: how you actually handled real situations is better evidence than what you say you'd do in hypothetical ones.

They're not soft or optional. At many companies the behavioural round carries as much weight as a coding round, and a strong technical candidate can be rejected for weak answers here, especially at SDE-2 and above, where collaboration, ownership and judgement are core to the job.

What interviewers listen for:

| Signal | Evidence in your answer |
|---|---|
| Ownership | you took responsibility; "I" for your actions |
| Judgement | you explain *why* you chose what you did |
| Collaboration | you worked with others, handled disagreement respectfully |
| Impact | concrete results, ideally measured |
| Self-awareness | honest reflection on what you'd change |
| Communication | a clear, structured, concise story |

The **STAR** method gives your stories a structure that makes all of that easy to hear.

## STAR(L)

- **Situation** — brief context (1–2 sentences).
- **Task** — your responsibility or the goal.
- **Action** — what *you* did, step by step, and why. This is 50–60% of the answer.
- **Result** — measurable outcome; what happened to the people/system.
- **Learning** — what you'd repeat or change (shows reflection).

Target 1.5–3 minutes; leave room for follow-ups.

A rough time budget for a two-minute answer:

```text
Situation + Task   ~20 s   just enough context to follow
Action             ~70 s   the decisions, the steps, the reasoning, the obstacles
Result             ~20 s   numbers, outcomes, what changed
Learning           ~10 s   one honest takeaway
```

## Example: disagreement with a senior engineer

> **S**: Our team planned to add a second database to store user events for analytics. **T**: I owned the events pipeline and believed the plan would double our on-call surface. **A**: I measured current event volume and query patterns, prototyped a partitioned table plus a nightly export in our existing Postgres, and wrote a one-page comparison of cost, latency and operational load. I shared it with the senior engineer one-on-one first, asked what risks I was missing, and incorporated their concern about query isolation by adding a read replica. **R**: We shipped the simpler design in three weeks instead of eight, with analytics queries isolated on the replica; no new on-call rotation was needed. **L**: Bringing data and asking for critique early turned a disagreement into a joint decision.

Why it works: the conflict is about a technical decision (not personalities); the actions are specific and show respect (one-on-one first, asking for risks, incorporating feedback); the result is measured; and the learning is genuine.

## Example: a failure

> **S**: I led the rollout of a new caching layer for product pages. **T**: The goal was to cut page latency before a sale. **A**: I tested it thoroughly in staging but didn't load-test with production-like key cardinality. On launch, cache memory filled within an hour and evictions caused a thundering herd on the database; checkout latency tripled for about 25 minutes. I rolled back the cache, then reproduced the problem with a replay of production traffic, found that personalised pages were creating millions of unique keys, and changed the design to cache only the shared part of the page. **R**: The second launch cut p95 page latency by 45% with a stable hit ratio of 92%, and I added a production-traffic replay step to our release checklist, which caught two similar issues later that year. **L**: Staging behaviour isn't production behaviour; I now ask "what's different about real traffic?" before any performance launch.

A good failure story owns the mistake without excuses, shows the recovery and the root-cause work, and ends with a lasting systemic change, not just "I'll be more careful".

## Build a story bank (8–10 stories)

| Competency | Prompt |
|---|---|
| Conflict / disagreement | "Tell me about a time you disagreed with a teammate or manager." |
| Failure | "Tell me about a mistake you made." |
| Ownership | "Something you drove without being asked." |
| Ambiguity | "A project with unclear requirements." |
| Deadline / prioritisation | "You couldn't do everything — what did you cut?" |
| Influence | "Convincing others without authority." |
| Mentoring | "Helping someone grow." |
| Customer focus | "Going beyond the ticket for users." |
| Technical depth | "Your hardest technical problem." |

Each story should cover several competencies, so you can reuse it with a different emphasis.

A way to organise the bank:

```text
Story: "Caching launch rollback"          competencies: failure, ownership, technical depth, learning
Story: "Events DB disagreement"           competencies: conflict, influence, data-driven decisions
Story: "Onboarding runbook"               competencies: mentoring, initiative, team impact
Story: "Payment retry redesign"           competencies: technical depth, customer focus, ambiguity
…
For each: one-line summary · key numbers · what I'd do differently · likely follow-up questions
```

Draw stories from work, internships, significant projects, open source, or leadership roles in clubs or competitions if you're early in your career. Recent stories (last two or three years) are better than old ones.

## Follow-up questions to expect

Interviewers dig into the parts that are vague or too good to be true:

- "What exactly did *you* do?" (if you said "we" a lot)
- "Why did you decide that? What else did you consider?"
- "How did the other person react? What happened to the relationship?"
- "How did you measure that result?"
- "Looking back, what would you do differently?"
- "What would have happened if you hadn't stepped in?"

If a story can't survive three "why?"s, choose a different one.

## Pitfalls

- "We" everywhere — the interviewer can't evaluate you.
- No result, or a vague one.
- Fake weaknesses ("I work too hard").
- Blaming others in conflict or failure stories.
- Rambling situations; get to the action quickly.

Also:

- **Hypothetical answers** ("I would…") when asked for a real example; if you truly have none, say so and offer the closest real experience.
- **Stories with no conflict or difficulty**: a story where everything went smoothly shows little.
- **Over-rehearsed scripts** that sound recited; know the beats, not the exact words.
- **Badmouthing** past employers or colleagues, even when they were wrong.

## Common question types and what they're really asking

| Question | What they want to know |
|---|---|
| "Tell me about yourself." | a 60–90 second career narrative leading to why this role |
| "Why this company / this team?" | genuine, specific interest, not a generic compliment |
| "Greatest strength / weakness?" | self-awareness; a real weakness plus what you're doing about it |
| "A time you received difficult feedback." | coachability; you changed something as a result |
| "A time you had to say no." | prioritisation and judgement under pressure |
| "A time you went beyond your role." | ownership and initiative |
| "Where do you see yourself in a few years?" | ambition that's compatible with the role |

## Questions to ask them

Prepare three or four genuine questions; they show interest and help you decide: "What does success look like in the first six months?", "How does the team handle on-call and incidents?", "How are technical decisions made and documented?", "What's the biggest challenge the team faces this year?".

## Practise

Say each story aloud with a timer, then have your partner ask "Why did you do that?" and "What would you do differently?" Record behavioural mocks on the Mock Interview page — your partner can score clarity, ownership, impact and reflection.

## In depth: building a story bank

### Map stories to themes

Prepare 8–10 stories and map each to several themes:

| Theme | Example prompt |
| --- | --- |
| Conflict | Tell me about a disagreement with a teammate |
| Failure | Tell me about a time you failed or made a mistake |
| Ownership | A time you took responsibility beyond your role |
| Ambiguity | A project with unclear requirements |
| Influence | Convincing others without authority |
| Deadline | Delivering under time pressure |
| Learning | Picking up something new quickly |
| Customer focus | Going out of your way for a user |
| Quality | Raising the bar or pushing back on a shortcut |
| Feedback | Receiving critical feedback |

### STAR with the right proportions

- **Situation** and **Task** (20%): just enough context.
- **Action** (60%): what *you* did, step by step, with reasoning and alternatives considered.
- **Result** (20%): quantified outcome, what you learned, what changed afterwards.

### Example: failure

*Situation*: I shipped a migration that locked our orders table for six minutes during peak hours. *Task*: restore service and make sure it couldn't happen again. *Action*: I rolled back, apologised to the on-call lead, wrote the postmortem, discovered the `ALTER TABLE` was waiting behind a long report query, and introduced `lock_timeout` plus a migration checklist and a CI check that flags table-rewriting migrations. *Result*: no migration-related outages in the following year, and the checklist was adopted by two other teams. I learned to test migrations against production-sized data.

### Company-specific framing

Amazon maps questions to Leadership Principles; Google looks for "Googleyness" (collaboration, comfort with ambiguity) and leadership; startups probe ownership and speed. Read the company's values and make sure your story bank covers each.

### Delivery

Two to three minutes per answer, practise aloud, avoid blaming others, and end with what you learned. Expect follow-ups ("what would you do differently?", "how did the other person react?") and keep details ready.

## Recap

- STAR + learning, with most time on your actions.
- 8–10 reusable stories mapped to competencies, each surviving three "why?"s.
- Own failures honestly, and end with systemic changes.
- Quantify results; ask thoughtful questions back.
