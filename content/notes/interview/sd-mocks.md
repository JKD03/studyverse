## Running a design mock

Use a prompt from the Mock Interview page (one of the case-study families or a new one). 45 minutes, shared whiteboard (Excalidraw, a doc, or paper on camera).

**Interviewer script**

- 0 min: give a one-line prompt ("Design a ride-booking platform").
- Answer requirement questions realistically; if the candidate doesn't ask, note it.
- ~20 min: pick a deep dive: "How do you find nearby drivers fast?" or "What happens if this service fails?"
- ~35 min: push back on one decision: "Why not fan-out on read?"
- 40 min: "What would you improve with more time?"

## Rubric (1–4 each)

| Criterion | What 4 looks like |
|---|---|
| Requirements & scoping | clear functional/non-functional requirements and non-goals within 5 minutes |
| Estimation & data | numbers that drive decisions; sensible data model and storage choices |
| Architecture | coherent components, a request walked end to end |
| Depth | one or two components explored with real mechanisms |
| Trade-offs & failure | explicit alternatives, costs, failure modes and mitigations |
| Communication | drives the session, checks in, adapts to feedback |

## Handling pushback

Pushback is a probe, not an accusation. Restate the alternative, compare on criteria (latency, cost, complexity, consistency), and either defend or adapt: "Fan-out on read would lower write cost, but feed latency would suffer for users following thousands of accounts; a hybrid gets most of both."

## Common failure patterns

- Designing before scoping.
- A box diagram with no request flow.
- Deep dives that are just more boxes, not mechanisms.
- Never mentioning failure, consistency or bottlenecks.
- Running out of time because estimation took 15 minutes.

## After the mock

Redo the weakest section on paper within 24 hours. That single habit improves design scores faster than watching more videos.

## Recap

- Interviewer drives deep dives and pushback; candidate drives the structure.
- Score on six criteria; trade-offs and depth matter most at SDE-2.
- Redo the weak section within a day.
