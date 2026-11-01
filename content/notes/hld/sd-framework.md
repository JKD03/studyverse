## What the round evaluates

A design interview is a conversation about trade-offs. Interviewers look for: **scoping** (do you build the right thing?), **structure** (do you drive?), **depth** (can you go deep on one component?), and **judgment** (do you justify choices and know their costs?). There is no single correct architecture.

## A 45-minute structure

| Minutes | Step | Output |
|---|---|---|
| 0–5 | Requirements | 3–5 functional requirements, key non-functional ones, out of scope |
| 5–10 | Estimation | Peak QPS, storage growth, read/write ratio |
| 10–15 | API + data model | Core endpoints; main entities and access patterns |
| 15–25 | High-level design | Boxes and arrows; walk one request end to end |
| 25–40 | Deep dives | 1–2 components the interviewer cares about |
| 40–45 | Wrap-up | Bottlenecks, failure modes, what you'd do next |

## Functional vs. non-functional requirements

- **Functional** — what the system does: "users can shorten a URL", "followers see new posts".
- **Non-functional** — how well it does it: latency targets, availability (99.9% ≈ 8.8 h downtime/year), durability, consistency needs, scale, cost, compliance.

Non-functional requirements drive the architecture. "Reads under 100 ms globally" implies caching and edge distribution; "never lose a payment" implies durable writes and idempotency.

## Questions worth asking

- Who are the users and how many (DAU)? Read-heavy or write-heavy?
- What latency and availability are acceptable? Is stale data OK — for how long?
- Which features matter most for this interview? What can be dropped?
- Are there hard constraints (region, regulation, existing systems)?

## Driving the discussion

- **Say what you're doing**: "I'll write requirements, then estimate, then sketch the API."
- **Start simple**: a single service and database, then scale the parts the numbers say will break.
- **Name trade-offs explicitly**: "Fan-out on write makes reads fast but celebrity posts expensive."
- **Check in**: "Would you like me to go deeper on storage or on delivery?"

## Common mistakes

- Jumping to Kafka/Kubernetes before knowing the requirements.
- Spending 20 minutes on estimation precision.
- Drawing boxes without explaining a request flow.
- Never mentioning failure — every component fails.

## Recap

- Requirements → estimates → API/data → high-level → deep dives → trade-offs.
- Non-functional requirements shape the design.
- Drive, justify, and check in.
