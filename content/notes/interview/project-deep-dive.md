## Structure your story

Prepare a 3–5 minute overview you can expand for 20–30 minutes:

1. **Context** — the product, users, scale, and why the project mattered.
2. **Your role** — team size, what *you* owned. Use "I" for your work, "we" for the team's.
3. **Architecture** — a diagram you can draw in under five minutes.
4. **The hard parts** — two or three technical challenges and how you solved them.
5. **Trade-offs** — what you chose, what you rejected, what it cost.
6. **Results** — measurable outcomes with baselines.
7. **Lessons** — what you'd do differently now.

## Questions you will get

- "Walk me through the architecture." → draw it; trace one request.
- "What was the hardest bug?" → symptom, investigation, root cause, fix, prevention.
- "Why did you choose X over Y?" → criteria and constraints at the time.
- "How did it fail in production?" → an incident and what changed afterwards.
- "How would it scale 10×?" → identify the first bottleneck from real numbers.
- "What would you change?" → honest, specific improvements (shows growth, not weakness).

Write a short answer to each for your top two projects.

## Quantify honestly

| Weak | Strong |
|---|---|
| "Made the API faster" | "Cut p95 of the search API from 1.2 s to 280 ms by adding a composite index and caching facet counts" |
| "Improved reliability" | "Reduced weekly paging incidents from 6 to 1 by adding retries with jitter and a circuit breaker around the payments client" |

If you don't know an exact number, give an honest approximation and say how you measured it. Never invent metrics; interviewers probe.

## SDE-2 signals

Ownership beyond your tickets, influencing design decisions, handling ambiguity, mentoring, and operating what you built (on-call, monitoring, incidents).

## Practise with your partner

Present for five minutes, then let your partner interrupt with "why?" and "what if?" for twenty. Note every question you fumbled and prepare a better answer.

## Recap

- Context → role → architecture → hard parts → trade-offs → results → lessons.
- Prepare answers to the standard follow-ups.
- Quantify with honest baselines; show ownership.
