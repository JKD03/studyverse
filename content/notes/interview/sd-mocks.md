## Why did the interview end before you discussed failures?

You spent twenty minutes choosing a database before learning that the service must survive a regional outage.

Set a short time budget for requirements, a first design and one deep dive. Leave time to walk through a failure and explain the tradeoff.

## The basics

A **system design interview** asks you to design a large system ("design a URL shortener", "design a chat app") in about 45 minutes, talking through requirements, components, data and trade-offs with the interviewer. There's no single correct answer; you're assessed on how you **structure** an open-ended problem, the **depth** of your knowledge, and the **judgement** behind your choices.

It's very hard to practise alone, because so much of the round is a conversation: the interviewer probes, pushes back, and changes requirements. A **design mock** with a partner reproduces that conversation. The HLD track teaches the building blocks and case studies; this topic is about running and scoring realistic practice sessions.

What separates levels:

| Level | Typical expectation |
|---|---|
| New graduate / SDE-1 | a sensible, working design with the right building blocks; explains each one |
| SDE-2 | drives the session; justifies choices with numbers; goes deep on one or two components; discusses failure |
| Senior | spots the hard part early; weighs alternatives on cost, operability and evolution; anticipates scale and organisational concerns |

## Running a design mock

Use a prompt from the Mock Interview page (one of the case-study families or a new one). 45 minutes, shared whiteboard (Excalidraw, a doc, or paper on camera).

**Interviewer script**

- 0 min: give a one-line prompt ("Design a ride-booking platform").
- Answer requirement questions realistically; if the candidate doesn't ask, note it.
- ~20 min: pick a deep dive: "How do you find nearby drivers fast?" or "What happens if this service fails?"
- ~35 min: push back on one decision: "Why not fan-out on read?"
- 40 min: "What would you improve with more time?"

### Preparing as the interviewer

Before the session, read the matching HLD case study and write down:

- The **requirements** you'll confirm if asked (and which you'll leave ambiguous to see if the candidate asks).
- Rough **numbers** to give (daily users, read/write ratio) if the candidate asks for them.
- Two **deep-dive questions** and what a strong answer contains.
- One **pushback** on a likely decision, and the reasonable counter-arguments.
- One **requirement change** to throw in late ("now it must work across three regions"), to test adaptability.

### Deep-dive menu by prompt

| Prompt | Good deep dives |
|---|---|
| URL shortener | key generation without collisions; caching hot links; 301 vs 302 and analytics |
| Chat | message ordering and delivery guarantees; routing to the right connection server; offline sync |
| News feed | fan-out on write vs read; celebrity accounts; ranking and pagination |
| Ride booking | geospatial indexing; preventing double assignment; location update volume |
| File storage | chunking and dedupe; sync and conflicts; durability |
| Rate limiter | algorithm choice; atomic updates in a shared store; fail-open vs fail-closed |
| Notifications | per-channel queues; retries and idempotency; provider rate limits |

## Rubric (1–4 each)

| Criterion | What 4 looks like |
|---|---|
| Requirements & scoping | clear functional/non-functional requirements and non-goals within 5 minutes |
| Estimation & data | numbers that drive decisions; sensible data model and storage choices |
| Architecture | coherent components, a request walked end to end |
| Depth | one or two components explored with real mechanisms |
| Trade-offs & failure | explicit alternatives, costs, failure modes and mitigations |
| Communication | drives the session, checks in, adapts to feedback |

What a 2 looks like for each, to anchor scoring:

| Criterion | A 2 |
|---|---|
| Requirements & scoping | jumps to components; requirements only when prompted |
| Estimation & data | numbers computed but never used; schema hand-waved |
| Architecture | boxes without a request flow; obvious pieces missing |
| Depth | "and then we'd use Kafka" without mechanisms |
| Trade-offs & failure | one option presented as the only one; failure not mentioned |
| Communication | interviewer has to drive; doesn't check in |

## Handling pushback

Pushback is a probe, not an accusation. Restate the alternative, compare on criteria (latency, cost, complexity, consistency), and either defend or adapt: "Fan-out on read would lower write cost, but feed latency would suffer for users following thousands of accounts; a hybrid gets most of both."

A reliable structure for responding:

1. **Acknowledge**: "That's a fair alternative."
2. **Compare on criteria**: latency, cost, complexity, consistency, operability.
3. **Decide**: defend with the deciding reason, or adapt ("you're right, given the 50 ms requirement, let's…").
4. **Note the trade-off** you're accepting.

Changing your mind for a good reason is a positive signal. Clinging to a choice without arguments, or abandoning it the moment it's questioned, are both negative.

## Candidate's opening five minutes

The first five minutes set the tone. A strong opening sounds like:

```text
"Let me make sure I understand the scope. Users can request a ride, see an estimate, get matched with a
nearby driver, and track the trip; payments at the end. Out of scope for now: scheduled rides, pooling.
Non-functionally: matching within a few seconds, a driver never double-booked, high availability.
Roughly how many active drivers and rides per day should I plan for?
… OK, so location updates will dominate: about 250k writes per second. I'll estimate quickly,
sketch the API, then the high-level design, and then I'd like to go deep on location and matching.
Does that sound good?"
```

It shows scoping, numbers that matter, a plan, and a check-in in under a minute.

## Common failure patterns

- Designing before scoping.
- A box diagram with no request flow.
- Deep dives that are just more boxes, not mechanisms.
- Never mentioning failure, consistency or bottlenecks.
- Running out of time because estimation took 15 minutes.

Also: naming technologies without explaining what problem they solve ("we'll use Kafka and Redis and Cassandra"), and designing for a billion users when the stated scale is a hundred thousand.

## Feedback

Use the same three-point format as coding mocks: one strength with a moment, the most important change with a moment, and one specific practice task ("Redo the location-index deep dive on paper, including how drivers move between cells"). Score each rubric criterion and log the session.

## After the mock

Redo the weakest section on paper within 24 hours. That single habit improves design scores faster than watching more videos.

Other follow-ups that pay off:

- Compare your design with the HLD case study and note one thing it does that you didn't.
- Write a one-page version of your design (requirements, numbers, diagram, two trade-offs). Explaining it in writing exposes gaps.
- Keep a personal list of "mechanisms I can explain in depth" (consistent hashing, token buckets, fan-out, geohashing, idempotency keys) and add to it after each mock.

## Cadence

Start after you've studied the HLD fundamentals and a few case studies. One design mock per week is plenty early on; rotate prompts so you see every case-study family at least twice, and rotate interviewers so you face different styles.

## In depth: practising system design

### Mock format

45–60 minutes with an interviewer who plays a product manager at first (answering requirement questions) and then pushes on depth and failure. Use a whiteboard tool (Excalidraw) and keep the diagram updated as the design evolves.

### Rubric

- **Requirements and scope**: functional and non-functional, explicit non-goals.
- **Estimation**: numbers that inform decisions.
- **High-level design**: complete request path, sensible components.
- **Data**: model, storage choice and partitioning tied to access patterns.
- **Deep dives**: correctness and scale of the hardest parts.
- **Trade-offs and failure handling**: named, justified.
- **Communication**: structured, checks in, adapts to the interviewer.

### Common feedback and fixes

- *Too long on requirements* → time-box to 5–8 minutes.
- *Generic boxes* → say what each component stores and why.
- *No numbers* → estimate QPS and storage even roughly.
- *Ignored failures* → for each component ask "what if this dies or is slow?".
- *Buzzword technology choices* → tie every choice to a requirement and name an alternative.

### Building depth

After each mock, read how a real company solved a similar problem (engineering blogs from Discord, Uber, Netflix, Slack, Stripe), and redo the design with what you learned. Keep a personal library of building blocks you can explain deeply: caching strategies, sharding schemes, queues, consensus, rate limiting, ID generation, search indexing.

## Recap

- Interviewer drives deep dives and pushback; candidate drives the structure.
- Score on six criteria; trade-offs and depth matter most at SDE-2.
- Handle pushback by comparing on criteria, then deciding.
- Redo the weak section within a day.
