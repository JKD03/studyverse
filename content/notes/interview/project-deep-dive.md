## What will the interviewer ask after the demo?

A demo shows what the product does. It rarely shows why you chose a design or what went wrong at scale.

Choose one request, trace it through the system and point out the hardest decision. Bring an example of a rejected alternative and the evidence behind your choice.

## The basics

In a **project deep dive**, the interviewer picks something you've built (from your resume, or asks you to choose) and spends 20–45 minutes digging into it: what it does, how it's built, why you made the choices you made, what went wrong, and what you'd change. Some companies run it as a dedicated round; in others it's the first part of a hiring-manager or system design conversation.

It's the round where you have the most control, because you choose the material. It's also where vague preparation shows most: interviewers ask follow-up after follow-up until they find the edge of your understanding.

What it tests:

| Signal | What they're checking |
|---|---|
| Depth | do you understand how your system really works, down to the parts you didn't write? |
| Ownership | what did *you* decide, build and fix, as opposed to the team? |
| Judgement | were your trade-offs reasonable for the constraints at the time? |
| Impact | did it matter, and can you show it with numbers? |
| Growth | what did you learn, and what would you do differently now? |

## Structure your story

Prepare a 3–5 minute overview you can expand for 20–30 minutes:

1. **Context** — the product, users, scale, and why the project mattered.
2. **Your role** — team size, what *you* owned. Use "I" for your work, "we" for the team's.
3. **Architecture** — a diagram you can draw in under five minutes.
4. **The hard parts** — two or three technical challenges and how you solved them.
5. **Trade-offs** — what you chose, what you rejected, what it cost.
6. **Results** — measurable outcomes with baselines.
7. **Lessons** — what you'd do differently now.

### An example opening (about two minutes)

```text
"I built the notification platform at a mid-size e-commerce company, about 4 million users.
Before it, each team called email and SMS providers directly: duplicated code, no preferences,
and a provider outage once silently dropped order confirmations for six hours.

I was one of three engineers; I owned the delivery pipeline and the retry/idempotency design.
Architecture: an API that accepts notification requests with idempotency keys, per-channel queues,
and workers that rate-limit to each provider's quota. [draws it]

Two hard parts: making retries safe without duplicate SMS, and handling campaign bursts of
a million messages without starving password-reset codes.

Result: delivery success went from ~97% to 99.6%, duplicates dropped to near zero, and four teams
deleted their own integrations. If I did it again, I'd add per-tenant fairness from day one."
```

It gives context, scale, ownership, architecture, hard parts, results and a lesson, and it invites the follow-ups you've prepared for.

## Choosing which project to present

Pick the project with the most **technical decisions you personally made and can defend**, not necessarily the most famous one. Good signs: real users or real load, a non-trivial design choice, at least one production problem you debugged, and numbers. A well-understood personal project (like the guided project in the Projects track) beats a big team project where your part was small and fuzzy.

Prepare two: interviewers sometimes ask for a second, or one may not fit the role.

## Questions you will get

- "Walk me through the architecture." → draw it; trace one request.
- "What was the hardest bug?" → symptom, investigation, root cause, fix, prevention.
- "Why did you choose X over Y?" → criteria and constraints at the time.
- "How did it fail in production?" → an incident and what changed afterwards.
- "How would it scale 10×?" → identify the first bottleneck from real numbers.
- "What would you change?" → honest, specific improvements (shows growth, not weakness).

Write a short answer to each for your top two projects.

More probes to prepare for:

- "What exactly did you do, versus the rest of the team?"
- "How did you test it? How did you know it worked?"
- "How is the data modelled? Show me the main tables or documents."
- "What happens if [the database / the queue / a provider] is down?"
- "How did you deploy it? How did you roll back a bad release?"
- "How did you measure that improvement?"
- "What did you disagree with someone about, and how was it resolved?"
- "If you had to delete one component, which would it be?"

### Answering "why X over Y"

Use the same shape as an ADR: the **context and constraints at the time**, the **options**, the **criteria**, the **decision**, and its **consequences**. "We chose PostgreSQL over DynamoDB because the data was relational, we needed multi-row transactions for orders, the scale was moderate, and the team knew SQL; the cost was that we'd need to shard eventually, which we judged was years away." Acknowledging the cost is what makes it sound like a decision rather than a habit.

### Answering "how would it scale 10×?"

Start from real numbers, find the first bottleneck, and fix that one, rather than listing every scaling technique you know:

```text
today: 300 req/s peak, DB CPU 45%, one primary + one replica
10×:   3 000 req/s → the primary hits CPU limits first (writes are 20% of traffic)
step 1: move read-heavy endpoints to replicas, add caching for product pages (most reads)
step 2: write load ~600/s is fine for one primary after query tuning; shard only if writes grow further
watch: connection counts (add a pooler), queue consumer lag
```

## Quantify honestly

| Weak | Strong |
|---|---|
| "Made the API faster" | "Cut p95 of the search API from 1.2 s to 280 ms by adding a composite index and caching facet counts" |
| "Improved reliability" | "Reduced weekly paging incidents from 6 to 1 by adding retries with jitter and a circuit breaker around the payments client" |

If you don't know an exact number, give an honest approximation and say how you measured it. Never invent metrics; interviewers probe.

Kinds of numbers worth knowing for your project: scale (users, requests per second, data size), performance (latency percentiles before and after), reliability (error rates, incidents, uptime), business outcomes (conversion, support tickets, cost), and delivery (how long it took, team size).

## Handling what you don't know

You'll eventually hit a question about a part someone else built. Say so plainly, then reason about it: "I didn't build the search indexing, but as I understand it, changes are streamed from the database to Elasticsearch; if I had to guess at the lag, I'd check the consumer's offset metrics." Honesty plus reasoning scores well; bluffing is usually detected by the next follow-up.

## SDE-2 signals

Ownership beyond your tickets, influencing design decisions, handling ambiguity, mentoring, and operating what you built (on-call, monitoring, incidents).

Concretely, stories that show you: proposed a design and got buy-in; changed a decision after data proved you wrong; owned an incident end to end; improved a team process (CI, code review, on-call runbooks); helped a junior engineer ship something; or pushed back on a requirement with a better alternative.

## Practise with your partner

Present for five minutes, then let your partner interrupt with "why?" and "what if?" for twenty. Note every question you fumbled and prepare a better answer.

Also practise drawing the architecture from memory in under five minutes, and explaining it to someone non-technical in one minute; both are surprisingly hard the first time.

## In depth: telling your project's story

### A five-minute structure

1. **Problem** (30 s): who it's for and why it matters.
2. **Your role** (15 s): what you personally owned.
3. **Architecture** (90 s): a diagram with the main components and data flow.
4. **Hardest problem** (90 s): what made it hard, options considered, what you chose and why.
5. **Results** (30 s): numbers (users, latency, reliability, time saved).
6. **Lessons** (30 s): what you'd do differently.

### Prepare answers to the predictable follow-ups

- Why this database/framework/queue? What else did you consider?
- How does authentication and authorisation work end to end?
- What happens when component X fails or is slow?
- How would you scale it 10× or 100×? What breaks first?
- How did you test it? What bugs reached production, and how did you find them?
- What would you change if you started again?
- What did you learn that you've used since?

### Evidence beats adjectives

"Reduced p95 latency from 800 ms to 95 ms by adding a composite index and batching author lookups" beats "made it much faster". Bring artifacts: a diagram, a dashboard screenshot, an ADR, a postmortem.

### Ownership and honesty

Use "I" for what you did and "we" for the team. If you don't know a detail of a component someone else built, say so and explain what you do know. Interviewers probe until they find the edge of your knowledge; meeting that edge calmly is a positive signal.

## Common mistakes

- "We" for everything, so the interviewer can't tell what you did.
- Listing technologies instead of explaining decisions.
- No numbers, or numbers you can't explain.
- Defensiveness about past choices instead of discussing their trade-offs.
- Choosing a project you only partly understand.

## Recap

- Context → role → architecture → hard parts → trade-offs → results → lessons.
- Prepare answers to the standard follow-ups; answer "why" with constraints, options and costs.
- Quantify with honest baselines; show ownership.
- When you don't know, say so and reason out loud.
