## STAR(L)

- **Situation** — brief context (1–2 sentences).
- **Task** — your responsibility or the goal.
- **Action** — what *you* did, step by step, and why. This is 50–60% of the answer.
- **Result** — measurable outcome; what happened to the people/system.
- **Learning** — what you'd repeat or change (shows reflection).

Target 1.5–3 minutes; leave room for follow-ups.

## Example: disagreement with a senior engineer

> **S**: Our team planned to add a second database to store user events for analytics. **T**: I owned the events pipeline and believed the plan would double our on-call surface. **A**: I measured current event volume and query patterns, prototyped a partitioned table plus a nightly export in our existing Postgres, and wrote a one-page comparison of cost, latency and operational load. I shared it with the senior engineer one-on-one first, asked what risks I was missing, and incorporated their concern about query isolation by adding a read replica. **R**: We shipped the simpler design in three weeks instead of eight, with analytics queries isolated on the replica; no new on-call rotation was needed. **L**: Bringing data and asking for critique early turned a disagreement into a joint decision.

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

## Pitfalls

- "We" everywhere — the interviewer can't evaluate you.
- No result, or a vague one.
- Fake weaknesses ("I work too hard").
- Blaming others in conflict or failure stories.
- Rambling situations; get to the action quickly.

## Practise

Say each story aloud with a timer, then have your partner ask "Why did you do that?" and "What would you do differently?" Record behavioural mocks on the Mock Interview page — your partner can score clarity, ownership, impact and reflection.

## Recap

- STAR + learning, with most time on your actions.
- 8–10 reusable stories mapped to competencies.
- Own failures honestly; quantify results.
