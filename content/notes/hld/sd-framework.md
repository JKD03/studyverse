## What does building a chat app actually mean?

A two-person support chat and a live event with a million viewers both show messages. Sending every message directly to every viewer might be fine in one and overwhelm the other.

Start with who sends what, how many people receive it and what delay is acceptable. Those answers narrow the design before you choose a database.

## The basics: what "system design" means

**High-level design (HLD)** is deciding how a whole software system is put together: which services exist, where data lives, how requests flow between them, and how it all keeps working when traffic grows or parts fail. It sits above code. Instead of functions and classes, you reason about servers, databases, caches, queues and networks.

A tiny system and a huge one do the same job differently:

```text
A weekend project:                 A system with 50 million daily users:
browser → one server → one DB      browser → CDN → load balancer → many app servers
                                                    ↓              ↓         ↓
                                                  cache      message queue  sharded DB
                                                                  ↓          + replicas
                                                               workers
```

Everything on the right exists to solve a specific problem the left one would hit: too many requests for one machine, a database that can't keep up, slow responses far from the server, work that doesn't need to happen while the user waits, or a single failure taking everything down. Good design means adding each piece **only when a requirement or a number calls for it**.

The building blocks you'll combine in every design (each has its own topic in this track):

| Block | Solves |
|---|---|
| Load balancer | spreading requests over many servers; removing failed ones |
| Cache | serving repeated reads fast without hitting the database |
| CDN | serving static files (images, video, JS) from near the user |
| Database (SQL / NoSQL) | durable storage with the right query model |
| Replication | more read capacity and survival of a machine failure |
| Sharding | more write capacity and more storage than one machine holds |
| Message queue | decoupling, buffering bursts, doing work asynchronously |
| Object storage | cheap, durable storage for large files |
| Rate limiter | protecting the system from abuse and overload |

## What the round evaluates

A design interview is a conversation about trade-offs. Interviewers look for: **scoping** (do you build the right thing?), **structure** (do you drive?), **depth** (can you go deep on one component?), and **judgment** (do you justify choices and know their costs?). There is no single correct architecture.

At different levels the bar shifts: a new graduate is expected to produce a sensible working design and explain it; a senior engineer is expected to lead the conversation, spot the hard part early, and discuss failure, cost and operations unprompted.

## A 45-minute structure

| Minutes | Step | Output |
|---|---|---|
| 0–5 | Requirements | 3–5 functional requirements, key non-functional ones, out of scope |
| 5–10 | Estimation | Peak QPS, storage growth, read/write ratio |
| 10–15 | API + data model | Core endpoints; main entities and access patterns |
| 15–25 | High-level design | Boxes and arrows; walk one request end to end |
| 25–40 | Deep dives | 1–2 components the interviewer cares about |
| 40–45 | Wrap-up | Bottlenecks, failure modes, what you'd do next |

### Step by step, with a running example ("design a URL shortener")

1. **Requirements.** Functional: create a short link for a long URL; redirect a short link; optional custom alias and expiry. Out of scope: analytics dashboard, user accounts. Non-functional: redirects fast (p99 < 50 ms), highly available (a broken link breaks other people's pages), links never collide.
2. **Estimation.** 100 M new links/month ≈ 40 writes/s; reads 100× writes ≈ 4 000 redirects/s, peak ~12 000. Storage: 100 M × 12 months × 5 years × ~500 B ≈ 3 TB. Conclusion: read-heavy, modest storage, a cache will absorb most reads.
3. **API.** `POST /links {url, alias?, expiresAt?} → {code}` and `GET /{code} → 301/302 redirect`.
4. **Data model.** `links(code PK, long_url, created_at, expires_at, owner)`; the only hot access pattern is lookup by `code`.
5. **High-level design.** Client → load balancer → stateless app servers → cache (code → URL) → database. Walk one redirect: cache hit returns in a millisecond; on a miss read the DB and fill the cache.
6. **Deep dive.** How codes are generated without collisions (counter + base62, or random + uniqueness check), and how to handle a viral link (cache, CDN-level redirects).
7. **Wrap-up.** Bottlenecks: the database write path is tiny, the read path is the cache; failure: cache node loss just means more DB reads; next steps: analytics through an asynchronous queue.

That outline, said out loud in the first minute, already shows structure.

## Functional vs. non-functional requirements

- **Functional** — what the system does: "users can shorten a URL", "followers see new posts".
- **Non-functional** — how well it does it: latency targets, availability (99.9% ≈ 8.8 h downtime/year), durability, consistency needs, scale, cost, compliance.

Non-functional requirements drive the architecture. "Reads under 100 ms globally" implies caching and edge distribution; "never lose a payment" implies durable writes and idempotency.

| Non-functional requirement | Design consequence |
|---|---|
| Low latency worldwide | CDN, regional deployments, caches near users |
| High availability | redundancy at every layer, health checks, failover, no single point of failure |
| Strong consistency (money, inventory) | single-leader writes, transactions, careful replication |
| Eventual consistency acceptable (likes, feeds) | async replication, caches, queues |
| Durability (never lose data) | replicated storage, write-ahead logs, backups |
| Spiky traffic | queues to buffer, autoscaling, rate limiting |
| Low cost | fewer moving parts, object storage tiers, batch processing |
| Privacy / compliance | data residency, encryption, audit logs |

### Availability in numbers

| Availability | Downtime per year | Per month |
|---|---|---|
| 99% ("two nines") | ~3.65 days | ~7.3 h |
| 99.9% | ~8.8 h | ~44 min |
| 99.99% | ~53 min | ~4.4 min |
| 99.999% | ~5 min | ~26 s |

Each extra nine roughly needs another layer of redundancy and automation. Components in **series** multiply availabilities (two 99.9% services in a chain ≈ 99.8%); redundant components in **parallel** improve it (two independent 99% replicas ≈ 99.99%).

## Questions worth asking

- Who are the users and how many (DAU)? Read-heavy or write-heavy?
- What latency and availability are acceptable? Is stale data OK — for how long?
- Which features matter most for this interview? What can be dropped?
- Are there hard constraints (region, regulation, existing systems)?
- What's the shape of the data: small records or large files? Do we need search, ordering, or just key lookups?
- Is this mobile, web, or an internal API? Do clients stay connected (chat) or make single requests?

## Driving the discussion

- **Say what you're doing**: "I'll write requirements, then estimate, then sketch the API."
- **Start simple**: a single service and database, then scale the parts the numbers say will break.
- **Name trade-offs explicitly**: "Fan-out on write makes reads fast but celebrity posts expensive."
- **Check in**: "Would you like me to go deeper on storage or on delivery?"

### Walking a request

The best way to prove a diagram works is to narrate one request through it, saying what each box does:

```text
1. Client sends GET /abc123 to the nearest edge (CDN/DNS routes it).
2. Load balancer picks a healthy app server.
3. App server checks Redis for "abc123" → hit → 302 redirect. (~1 ms)
4. On a miss: read the links table by primary key, write the result to Redis with a TTL.
5. Asynchronously, publish a "clicked" event to a queue for analytics.
```

Walking both a **write path** and a **read path** catches most missing pieces.

## Deep-dive menu

When the interviewer asks you to go deeper, these are the usual areas. Know two or three angles for each:

- **Data**: schema and indexes, SQL vs NoSQL choice, partition key, hot partitions, replication lag.
- **Scaling reads**: caching strategy and invalidation, read replicas, CDN.
- **Scaling writes**: sharding, batching, write-behind queues, append-only logs.
- **Consistency**: what must be strongly consistent, idempotency keys, exactly-once vs at-least-once.
- **Reliability**: what happens when X fails, retries with backoff, timeouts, circuit breakers, multi-region.
- **Real-time**: WebSockets vs long polling vs server-sent events; connection fan-out.
- **Operations**: metrics, alerts, deploys, migrations, cost.

## Trade-off vocabulary

| Choice | Gain | Cost |
|---|---|---|
| Cache | latency, DB load | staleness, invalidation complexity |
| Denormalise | fast reads | write amplification, inconsistency risk |
| Async (queue) | resilience, smooth bursts | eventual consistency, harder debugging |
| Replicas | read throughput, availability | replication lag |
| Sharding | write throughput, storage | cross-shard queries, rebalancing |
| Microservices | independent scaling and deploys | network calls, operational overhead |
| Strong consistency | correctness | latency, lower availability under partition |

Saying "we gain X at the cost of Y, which is acceptable because Z" is the sentence interviewers want to hear.

## In depth: how strong candidates run the interview

### Requirements as a contract

Write the requirements down where the interviewer can see them and get agreement before designing. Separate:

- **Functional**: 3–5 core use cases, phrased as user actions ("post a photo", "see a feed of people I follow").
- **Non-functional**: scale (DAU, QPS, data size), latency targets (p99), availability (99.9% vs 99.99%), consistency needs per feature, durability, security and compliance (GDPR, data residency).
- **Out of scope**: say explicitly what you won't design (ads, search, analytics) so you're not penalised for skipping it.

### Design in layers

1. **API first**: a handful of endpoints with request and response fields. It forces you to decide what data flows where.
2. **Data model**: entities, keys and the main access patterns. Choose storage per access pattern, not per habit.
3. **High-level diagram**: client → edge (DNS, CDN, load balancer) → services → stores, plus async paths (queues, workers).
4. **Walk a request end to end** through the diagram. Interviewers often catch gaps here (where is the session checked? who invalidates the cache?).
5. **Deep dives** on the two or three hardest parts: the hot path, the biggest data store, the trickiest consistency requirement.
6. **Failure and scale**: what breaks at 10× traffic, what happens when each component dies.

### Trade-off vocabulary

Every decision should come with its cost:

| Choice | You gain | You pay |
| --- | --- | --- |
| Cache | latency, DB load | staleness, invalidation complexity |
| Async queue | decoupling, burst absorption | eventual consistency, duplicate handling |
| Denormalisation | fast reads | write fan-out, consistency |
| Sharding | write scale | cross-shard queries, rebalancing |
| Strong consistency | simple reasoning | latency, availability under partitions |
| Microservices | team independence | network calls, distributed failures |

### What "senior" sounds like

- Quantifying: "at 50 k QPS with 2 KB responses that's 100 MB/s, so one region's egress is fine".
- Naming failure modes unprompted: thundering herds, hot keys, retry storms, split brain.
- Operational thinking: how you'd deploy, monitor, roll back and run on-call for it.
- Saying when something is overkill: "at 100 QPS a single Postgres primary with a replica is plenty".

### Practice prompts

URL shortener, paste bin, rate limiter, key-value store, chat, news feed, notification system, file storage, video streaming, ride hailing, search autocomplete, web crawler, distributed job scheduler, payments, leaderboard, ticket booking.

## Common mistakes

- Jumping to Kafka/Kubernetes before knowing the requirements.
- Spending 20 minutes on estimation precision.
- Drawing boxes without explaining a request flow.
- Never mentioning failure — every component fails.
- Designing for a billion users when the stated scale is ten thousand.
- Staying silent while thinking; the interviewer can't credit reasoning they can't hear.

## Interview tips

- Write requirements and numbers on the board where both of you can see them.
- Start with the simplest design that meets the requirements, then evolve it as numbers demand.
- Close with "If I had more time, I'd look at…" and name the weakest part of your own design.

## Recap

- Requirements → estimates → API/data → high-level → deep dives → trade-offs.
- Non-functional requirements shape the design.
- Walk a read and a write through every diagram.
- Drive, justify, and check in.
