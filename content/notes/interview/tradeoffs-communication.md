## A template for any trade-off

**Options → criteria → choice → cost → when I'd revisit**

> "For storing sessions we could use signed JWTs or server-side sessions in Redis. The criteria were revocation, latency and operational complexity. I chose Redis sessions because we needed instant revocation for compromised accounts; the cost is an extra network hop and a dependency to run. If we went multi-region, I'd revisit this because cross-region session lookups get expensive."

That answer shows you know alternatives, evaluate them deliberately, and understand consequences.

## Common trade-off axes

| Axis | Example |
|---|---|
| Consistency vs. availability/latency | strong reads from the leader vs. stale reads from replicas |
| Simplicity vs. flexibility | one service vs. microservices |
| Performance vs. cost | more cache memory vs. more DB load |
| Time-to-market vs. robustness | ship with a manual step vs. automate first |
| Read cost vs. write cost | denormalised feeds vs. computing at read time |
| Build vs. buy | self-hosted queue vs. managed service |

## Explaining at the right depth

Practise each core concept at two levels:

- **Two-minute version**: the problem it solves, the key idea, one example.
- **Ten-minute version**: the mechanism, edge cases, failure modes, alternatives.

Start with the short version and let the interviewer pull you deeper. Watch their reactions; if they look lost, pause and use an example.

## Signposting and structure

- "There are three reasons — first… second… third…"
- "Let me first give the high-level picture, then go into the storage layer."
- "To summarise: …"

Structure makes you sound organised and makes it easy for the interviewer to take notes.

## Handling not knowing

"I haven't used Cassandra in production. From what I understand it partitions by key and favours availability; I'd verify consistency settings before relying on it." Honest + reasoned beats bluffing every time.

## Recap

- Options → criteria → choice → cost → revisit.
- Two depths for every concept.
- Signpost, summarise, and be honest about gaps.
