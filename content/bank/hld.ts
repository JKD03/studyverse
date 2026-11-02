import type { QuizQuestion } from "../types";
import { mc, ms, num, open, ord, txt } from "./helpers";

// High-level design. Open questions are design prompts with rubrics that cover requirements,
// estimates, data model, scaling, failure modes and trade-offs.
const design = (q: string, rubric: string[], model: string, minutes = 25) => open("H", q, rubric, model, { minutes });

export const hldBank: Record<string, QuizQuestion[]> = {
  "sd-framework": [
    ord("E", "Order a typical system-design interview.", ["Clarify functional and non-functional requirements", "Estimate scale (QPS, storage, bandwidth)", "Define APIs and the data model", "Draw the high-level architecture", "Deep-dive bottlenecks, failures and trade-offs"],
      "Requirements drive estimates, which drive the API and data choices, which shape the architecture; deep dives come last."),
    mc("E", "Which of these is a non-functional requirement?", ["Users can post a photo", "Feed loads in under 200 ms at p99", "Users can follow others", "Users can like a post"], 1,
      "Non-functional requirements describe qualities (latency, availability, durability), not features.", {
        notes: ["Feature.", "Correct: a latency target.", "Feature.", "Feature."],
      }),
    ms("M", "Which questions should you ask before designing?", ["What is the read/write ratio?", "How many daily active users, and how fast is it growing?", "Is strong consistency required, or is eventual OK?", "Which programming language will the interviewer use?"], [0, 1, 2],
      "Scale, access patterns and consistency needs change the design; the interviewer's language doesn't.", {
        notes: ["Shapes caching and storage.", "Shapes capacity.", "Shapes the database and replication.", "Irrelevant."],
      }),
    mc("M", "You have 45 minutes. Where should most of the time go?", ["Drawing every microservice", "Requirements and the core flow first, then one or two deep dives the interviewer cares about", "Writing code", "Listing every technology you know"], 1,
      "Depth on the important parts beats breadth on everything. Check in with the interviewer about what to deep-dive.", {
        notes: ["Breadth without depth.", "Correct.", "Rarely asked in HLD.", "Name-dropping isn't design."],
      }),
    txt("M", "What are the two main metrics for reliability targets, as in '99.9% of requests under 300 ms'? Name the latency one.", ["p99", "percentile latency", "tail latency", "p99 latency", "percentile"],
      "Percentile (tail) latency, such as p99, captures the slow requests averages hide."),
    mc("H", "An interviewer pushes back: 'What if this cache goes down?' What's the best response?", ["'It won't go down'", "Describe the failure mode (cold misses hit the database), the mitigation (replication, request coalescing, rate limits) and the trade-off", "Remove the cache", "Add a second database"], 1,
      "Interviewers want you to reason about failures: what breaks, how you degrade gracefully, and what it costs.", {
        notes: ["Everything fails.", "Correct.", "Loses the benefit.", "Doesn't address the stampede."],
      }),
    design("Walk through how you'd structure a 45-minute design of 'a photo-sharing app' before drawing anything.", [
      "Clarifies features in scope (upload, feed, follow) and out of scope",
      "States non-functional goals: availability over strict consistency, latency, durability for media",
      "Estimates scale: DAU, uploads per day, storage per day, read/write ratio",
      "Sketches APIs and core entities before the architecture",
      "Names which deep dives they'd propose (feed generation, media storage/CDN)",
    ], "Start with scope: upload photos, follow users, view a feed; skip messaging and search. Non-functional: highly available, eventually consistent feeds are fine, media must never be lost, the feed loads fast. Estimate: e.g. 10M DAU, 1M uploads a day × 2 MB ≈ 2 TB/day, read-heavy (100:1). APIs: POST /photos, POST /follow, GET /feed?cursor=. Entities: User, Photo(meta), Follow, FeedItem. Then propose deep dives: fan-out strategy for the feed, and object storage plus CDN for media."),
  ],

  estimation: [
    num("E", "About how many seconds are in a day? (Round to the nearest thousand.)", 86400, "24 × 60 × 60 = 86,400, often rounded to ~10⁵ for estimates.", { tolerance: 500 }),
    num("M", "10 million daily active users each make 20 requests a day. What is the average QPS? (Round to the nearest whole number.)", 2315,
      "2 × 10⁸ requests ÷ 86,400 s ≈ 2,315 QPS. Peak is often 2–3× the average.", { tolerance: 20 }),
    num("M", "1 million new photos a day at 2 MB each: how many terabytes per year? (1 TB = 10⁶ MB; round to the nearest 10.)", 730,
      "2 TB/day × 365 ≈ 730 TB/year, before replication (often ×3).", { tolerance: 10 }),
    mc("M", "Which is the right order of magnitude for reading 1 MB sequentially from memory, SSD and network (same datacentre)?", ["All about the same", "Memory ~µs, SSD ~hundreds of µs to ms, network round trip ~0.5 ms plus transfer", "SSD is faster than memory", "The network is faster than SSD for everything"], 1,
      "The rough latency ladder: RAM ≪ SSD < datacentre round trip ≪ cross-continent round trip (~100 ms+).", {
        notes: ["Orders of magnitude differ.", "Correct.", "No.", "No."],
      }),
    ms("M", "What are useful estimation habits?", ["Round aggressively (86,400 ≈ 10⁵)", "Separate average and peak load", "Include replication and overhead in storage", "Compute to four significant figures"], [0, 1, 2],
      "Estimates exist to choose architecture, so order of magnitude is what matters.", {
        notes: ["Speeds up mental maths.", "Peaks size the system.", "Raw data is rarely the whole story.", "False precision wastes time."],
      }),
    txt("E", "How many bytes are in a kilobyte, megabyte and gigabyte as powers of ten? Give the gigabyte one.", ["10^9", "1e9", "1000000000", "10**9", "one billion"],
      "KB ≈ 10³, MB ≈ 10⁶, GB ≈ 10⁹, TB ≈ 10¹², PB ≈ 10¹⁵ bytes."),
    design("Estimate the storage and bandwidth for a URL shortener with 100M new links a month, kept for 5 years, and 10:1 reads to writes.", [
      "Writes per second (~40) and reads per second (~400), with a peak multiplier",
      "Total links over 5 years (~6 billion)",
      "Bytes per record (short code, long URL, metadata ≈ 500 B) → a few TB",
      "Short-code length from the key space (base62⁷ ≈ 3.5 trillion)",
      "Uses the numbers to justify a decision (e.g. a KV store, caching hot links)",
    ], "100M/month ÷ 2.6M s ≈ 40 writes/s; reads ≈ 400/s (peak maybe 1–2k/s). Over 5 years: 100M × 60 = 6B links. At ~500 bytes each, 6B × 500 B = 3 TB (×3 replicas ≈ 9 TB). Seven base62 characters give 62⁷ ≈ 3.5 × 10¹², plenty of space. Conclusion: modest QPS and a few TB suit a sharded key-value store with a cache for hot links.", 15),
  ],

  "api-design": [
    mc("E", "Which HTTP method should be idempotent and is used to fully replace a resource?", ["POST", "PUT", "PATCH", "CONNECT"], 1,
      "PUT replaces the resource at a known URL; repeating it gives the same state. POST usually creates new resources.", {
        notes: ["Not idempotent by default.", "Correct.", "Partial update; not necessarily idempotent.", "Tunnelling."],
      }),
    mc("M", "Why is cursor-based pagination preferred over OFFSET for large, changing lists?", ["It's shorter to type", "It stays stable when items are inserted and avoids scanning skipped rows", "It supports random page jumps", "Browsers require it"], 1,
      "OFFSET n makes the database skip n rows, and inserts shift pages, causing duplicates or gaps. A cursor (e.g. last seen id) seeks directly.", {
        notes: ["No.", "Correct.", "OFFSET is the one that allows jumps.", "No."],
      }),
    ms("M", "Which are good REST API practices?", ["Use nouns for resources (/users/42/orders)", "Return 201 with a Location header on create", "Version the API (/v1 or a header)", "Return 200 with { error: … } for every failure"], [0, 1, 2],
      "Status codes carry meaning for clients, proxies and monitoring.", {
        notes: ["Correct.", "Correct.", "Correct.", "Hides failures from tooling."],
      }),
    txt("M", "Which header lets a client safely retry a POST without creating duplicates, when the server supports it?", ["Idempotency-Key", "idempotency key", "Idempotency Key"],
      "The server stores the result keyed by Idempotency-Key and returns it on retries."),
    mc("M", "Which status code fits 'rate limit exceeded'?", ["400", "403", "429", "503"], 2,
      "429 Too Many Requests, ideally with Retry-After.", {
        notes: ["Generic bad request.", "Forbidden: an authorisation failure.", "Correct.", "Service unavailable: server-side overload."],
      }),
    mc("H", "When would you choose gRPC over REST/JSON?", ["For public browser APIs", "For internal service-to-service calls needing low latency, streaming and strict schemas", "When you need human-readable payloads", "When caching through CDNs"], 1,
      "gRPC (HTTP/2 plus protobuf) gives compact payloads, generated clients and streaming. Browsers and CDNs favour REST.", {
        notes: ["Needs gRPC-Web proxies.", "Correct.", "Protobuf is binary.", "REST caches more easily."],
      }),
    design("Design the API for a payments 'create charge' endpoint that clients may retry on timeouts.", [
      "POST /v1/charges with amount, currency, source and an Idempotency-Key",
      "Server stores (key → request hash, response) atomically with the charge",
      "Same key with a different body → 409/422; same key → the original response",
      "Clear status codes (201, 400, 402, 409, 429) and error bodies",
      "Mentions key expiry and that the database write and key record share a transaction",
    ], "POST /v1/charges {amount, currency, source, description} with header Idempotency-Key: <uuid>. In one transaction, insert the charge and an idempotency record (key, request fingerprint, response). On retry with the same key and body, return the stored response; with the same key but a different body, return 409/422. Responses: 201 Created, 400 for validation, 402 declined, 429 rate limited. Keys expire after ~24h. Because the record and the charge commit together, a crash can't leave a charge without its key."),
  ],

  "data-modeling": [
    mc("E", "Which store fits highly relational data with transactions across tables?", ["A key-value store", "A relational database (e.g. PostgreSQL)", "A blob store", "A time-series database"], 1,
      "Joins, constraints and multi-row ACID transactions are a relational database's strengths.", {
        notes: ["No joins or multi-key transactions (usually).", "Correct.", "For files.", "For metrics."],
      }),
    mc("M", "In a wide-column store like Cassandra, how do you design tables?", ["Normalise first, then add joins", "Around queries: one table per access pattern, with the partition key chosen for the lookup", "One table for everything", "Whatever the ORM generates"], 1,
      "No joins: model data per query and denormalise. The partition key decides distribution and lookup.", {
        notes: ["There are no joins.", "Correct.", "No.", "No."],
      }),
    ms("M", "Which signals point to a document store (e.g. MongoDB)?", ["Records are read and written as whole aggregates", "The schema varies between records", "Heavy multi-entity transactions", "Nested data rarely queried across documents"], [0, 1, 3],
      "Cross-entity transactional workloads fit relational stores better.", {
        notes: ["Fits.", "Fits.", "Better in SQL.", "Fits."],
      }),
    txt("M", "Which kind of database suits 'friends of friends within 3 hops' at scale?", ["graph database", "graph", "graph db"],
      "Graph databases traverse relationships efficiently; in SQL this needs repeated self-joins."),
    mc("M", "What is the main risk of a 'hot partition'?", ["Data loss", "One shard gets disproportionate traffic and becomes the bottleneck", "Slower backups", "Schema drift"], 1,
      "A skewed key (e.g. celebrity user_id, current date) concentrates load. Add salt or compose keys to spread it.", {
        notes: ["Not inherently.", "Correct.", "Minor.", "Unrelated."],
      }),
    mc("H", "Where should you search full text such as product descriptions at scale?", ["LIKE '%term%' in SQL", "An inverted-index search engine (Elasticsearch/OpenSearch), fed from the source of truth", "A key-value store", "A graph database"], 1,
      "Inverted indexes map terms to documents with ranking. LIKE with a leading wildcard scans every row.", {
        notes: ["Full scan.", "Correct.", "No text search.", "No."],
      }),
    design("Model the data for an e-commerce order system: users, products, orders, line items, inventory.", [
      "Relational schema with keys: users, products, orders(user_id), order_items(order_id, product_id, qty, price_at_purchase)",
      "Stores the price at purchase, not just a product reference",
      "Inventory decremented in the same transaction as order creation (or reserved)",
      "Indexes for common queries (orders by user and date)",
      "Considers search (separate index) and read replicas for catalogue reads",
    ], "users(id), products(id, name, price, …), orders(id, user_id, status, created_at, total), order_items(order_id, product_id, qty, unit_price) with a composite key, inventory(product_id, available). Capture unit_price at purchase so later price changes don't rewrite history. Create the order and decrement inventory in one transaction with a check (available ≥ qty) to prevent overselling. Index orders(user_id, created_at desc). Serve product search from a separate search index and catalogue reads from replicas or a cache."),
  ],

  "load-balancing": [
    mc("E", "What does a load balancer mainly do?", ["Store data", "Spread requests across healthy servers", "Compress images", "Encrypt the database"], 1,
      "It distributes traffic, removes unhealthy targets and gives a single entry point.", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    mc("M", "What's the difference between L4 and L7 load balancing?", ["None", "L4 routes by IP/port (TCP/UDP); L7 understands HTTP and can route by path, header or cookie", "L7 is always faster", "L4 terminates TLS by definition"], 1,
      "L7 sees requests (paths, headers) and can do content routing; L4 is cheaper and protocol-agnostic.", {
        notes: ["They differ.", "Correct.", "L4 is usually lighter.", "Not necessarily."],
      }),
    ms("M", "Which load-balancing strategies exist?", ["Round robin", "Least connections", "Consistent hashing on a key", "Alphabetical by hostname"], [0, 1, 2],
      "Pick based on request cost variance and whether you need affinity.", {
        notes: ["Simple and even.", "Good for uneven request cost.", "Affinity, e.g. cache shards.", "Not a strategy."],
      }),
    txt("M", "What do you call routing all of one user's requests to the same server?", ["sticky sessions", "session affinity", "sticky session", "affinity"],
      "Sticky sessions (session affinity). They hurt even balancing and failover, so prefer stateless servers."),
    mc("M", "How does a load balancer know a server is unhealthy?", ["It guesses", "Health checks: periodic probes of an endpoint, with failure thresholds", "From the DNS TTL", "Users report it"], 1,
      "Active (probes) or passive (observed errors) checks take targets out of rotation.", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    mc("H", "Why use consistent hashing instead of hash(key) mod N to spread cache keys?", ["It's faster to compute", "Adding or removing a node remaps only about 1/N of the keys instead of nearly all of them", "It encrypts keys", "It guarantees perfect balance"], 1,
      "mod N reshuffles almost everything when N changes. Virtual nodes smooth the balance.", {
        notes: ["Not the point.", "Correct.", "No.", "Virtual nodes are still needed."],
      }),
    design("Your stateless API has one load balancer in one region. Make it highly available.", [
      "Redundant load balancers (active-active or active-passive) to avoid a single point of failure",
      "Multiple availability zones behind the balancers",
      "Health checks with connection draining for deploys",
      "DNS/anycast or global load balancing across regions if needed",
      "Autoscaling on load signals",
    ], "Run at least two load balancer instances across availability zones (managed cloud LBs already do this) with a floating IP or DNS for failover. Spread app servers across zones with health checks, and drain connections on deploy. For regional failure, add global traffic management (geo-DNS or anycast) with health-based failover to a second region. Keep servers stateless (sessions in Redis or tokens) so any instance can serve any request, and autoscale on CPU or request rate."),
  ],

  caching: [
    mc("E", "What does cache-aside (lazy loading) do on a miss?", ["Return an error", "The app reads from the database, then writes the value into the cache", "The cache writes to the database", "It waits for the next write"], 1,
      "The application owns the logic: check the cache, fall back to the database, populate the cache.", {
        notes: ["No.", "Correct.", "That's write-through.", "No."],
      }),
    mc("M", "What is a cache stampede (thundering herd)?", ["Too many cache servers", "Many requests miss on the same hot key at once and all hit the database", "Writes faster than reads", "A cache that never expires"], 1,
      "Mitigate with request coalescing (single-flight), probabilistic early refresh or locks.", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    ms("M", "Which strategies keep cached data fresh?", ["TTL expiry", "Invalidate (delete) on write", "Write-through cache updates", "Never expiring anything"], [0, 1, 2],
      "Pick the freshness and complexity you can tolerate. Deleting on write is the simplest correct choice for cache-aside.", {
        notes: ["Bounded staleness.", "Next read repopulates.", "Cache updated with the write.", "Unbounded staleness."],
      }),
    txt("E", "Which eviction policy removes the item not used for the longest time?", ["LRU", "least recently used"], "Least Recently Used: a strong default for temporal locality."),
    num("M", "A cache has a 90% hit rate, 1 ms hits and 20 ms misses. What is the average latency in ms?", 2.9,
      "0.9 × 1 + 0.1 × 20 = 0.9 + 2.0 = 2.9 ms.", { tolerance: 0.05 }),
    mc("H", "With cache-aside, why delete the key after updating the database rather than updating the cached value?", ["It's faster", "Updating the cache can race with a concurrent stale read and leave old data cached; deleting lets the next read load fresh data", "Caches can't be updated", "Deleting saves memory"], 1,
      "Concurrent writers and readers can interleave so a stale value lands last. Deleting narrows the window (and a short TTL bounds it).", {
        notes: ["Not the point.", "Correct.", "They can.", "Minor."],
      }),
    design("Design caching for a product page that gets 50k reads/s and changes a few times a day.", [
      "CDN/edge caching for static assets and possibly the rendered page",
      "Application cache (Redis) with cache-aside and a TTL",
      "Invalidate on product update (delete the key / purge the CDN)",
      "Hot-key and stampede protection (request coalescing, jittered TTLs)",
      "States the consistency trade-off (seconds of staleness acceptable)",
    ], "Cache at several layers: CDN for images and, if personalisation allows, the HTML; Redis for product data via cache-aside with a TTL of minutes plus jitter. On updates, write the database, then delete the Redis key and purge the CDN path. Protect hot keys with single-flight loading so one request refills the cache, and serve slightly stale data while refreshing. Seconds of staleness are acceptable for product details; stock and price at checkout are always read from the source of truth."),
  ],

  "replication-sharding": [
    mc("E", "What does replication give you?", ["More storage per node", "Copies of data on several nodes for availability and read scaling", "Faster writes in every case", "Automatic sharding"], 1,
      "Replicas survive node loss and serve reads; writes still go through the leader in leader-follower setups.", {
        notes: ["No.", "Correct.", "Writes must reach the replicas.", "Different concept."],
      }),
    mc("M", "What is replication lag's classic user-visible bug?", ["Lost writes", "A user writes, then reads from a replica that doesn't have it yet, so their change appears missing", "Duplicate keys", "Deadlocks"], 1,
      "Fix with read-your-writes: route that user's reads to the leader for a while, or track the replication position.", {
        notes: ["Not with synchronous commit.", "Correct.", "No.", "No."],
      }),
    ms("M", "Which are valid sharding keys or strategies?", ["Hash of user_id", "Range by timestamp", "Geographic region", "Random per write with no way to find the data"], [0, 1, 2],
      "Every read must be able to locate its shard. Ranges suit scans but risk hot spots.", {
        notes: ["Even spread.", "Range scans; hot recent shard.", "Data locality.", "Unfindable."],
      }),
    txt("M", "In leaderless replication with N replicas, what condition on read quorum R and write quorum W ensures reads see the latest write?", ["R + W > N", "R+W>N", "r + w > n"],
      "Overlapping quorums guarantee at least one replica in the read set has the latest acknowledged write."),
    num("M", "With N = 3 replicas and W = 2, what is the smallest R that guarantees overlap?", 2, "R + W > N → R > 1, so R = 2."),
    mc("H", "Why are cross-shard transactions hard?", ["They're impossible", "They need distributed coordination (e.g. two-phase commit), which adds latency and blocking on failures", "Shards can't talk", "SQL forbids them"], 1,
      "Design shard keys so most transactions stay within one shard; use sagas where you can't.", {
        notes: ["They're possible.", "Correct.", "They can.", "No."],
      }),
    design("Your single PostgreSQL primary is at 80% CPU from reads and storage will run out in a year. Plan the next steps.", [
      "Read replicas for read scaling, plus read-your-writes handling",
      "Caching for hot reads",
      "Vertical scaling or archiving cold data as cheap first steps",
      "Sharding plan: choose a key (e.g. tenant/user id), routing, and the migration approach",
      "Trade-offs: cross-shard queries, rebalancing, operational cost",
    ], "First the cheap wins: add a cache for hot reads, move reporting to read replicas, add missing indexes, archive or partition cold data, and scale up storage. Route most reads to replicas but read your own writes from the primary for a few seconds. If growth continues, shard by a key that matches access (tenant_id or user_id), keeping related rows together; add a routing layer and migrate online (dual writes or logical replication, backfill, verify, cut over). Accept that cross-shard joins move to the application or analytics systems."),
  ],

  queues: [
    mc("E", "Why put a message queue between two services?", ["To make calls synchronous", "To decouple them: absorb bursts, retry failures and let the consumer work at its own pace", "To store files", "To encrypt traffic"], 1,
      "Asynchronous messaging smooths load and isolates failures.", {
        notes: ["The opposite.", "Correct.", "No.", "No."],
      }),
    mc("M", "What delivery guarantee do most queues (SQS, Kafka consumers by default) give?", ["Exactly once end to end", "At least once, so consumers must be idempotent", "At most once only", "No guarantee"], 1,
      "Redelivery after a crash means duplicates. Make handlers idempotent (dedupe keys, upserts).", {
        notes: ["Needs extra machinery and end-to-end care.", "Correct.", "Possible, but loses messages.", "No."],
      }),
    ms("M", "Which are true of Kafka?", ["Messages are retained for a period and can be replayed", "Ordering is guaranteed within a partition", "Consumer groups split partitions among consumers", "Ordering is guaranteed across all partitions of a topic"], [0, 1, 2],
      "Use a key (e.g. order_id) to keep related events in one partition when order matters.", {
        notes: ["A log, not a mailbox.", "Correct.", "Correct.", "Only per partition."],
      }),
    txt("M", "Where do messages that repeatedly fail processing go, so they don't block the queue?", ["dead letter queue", "DLQ", "dead-letter queue", "dead letter"],
      "A dead-letter queue holds poison messages for inspection after N failed attempts."),
    mc("M", "What is backpressure?", ["A queue feature that compresses messages", "A signal or mechanism that slows producers when consumers can't keep up", "A type of retry", "Network congestion"], 1,
      "Without it, queues grow unbounded and latency explodes. Bound queues, shed load, or scale consumers.", {
        notes: ["No.", "Correct.", "No.", "Related idea, different layer."],
      }),
    mc("H", "What does the transactional outbox pattern solve?", ["Slow consumers", "Atomically saving a database change and publishing its event: write both in one transaction, then relay the outbox to the broker", "Message ordering", "Consumer scaling"], 1,
      "Avoids the dual-write problem where the database commit succeeds but publishing fails (or vice versa).", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    design("Design order processing: checkout must respond fast; payment, inventory and email happen in the background.", [
      "Checkout writes the order (pending) and an outbox event in one transaction, then returns",
      "Workers consume order events: payment, inventory reservation, email",
      "Idempotent consumers with retries, backoff and a dead-letter queue",
      "Saga or compensations if payment fails after inventory is reserved",
      "Order status updates for the client (polling or push)",
    ], "Checkout validates, inserts order(status = pending) plus an outbox row in one transaction, and returns 202 with the order id. A relay publishes outbox events to the queue. The payment worker charges with the order id as its idempotency key; the inventory worker reserves stock; the email worker sends confirmations. Each consumer is idempotent, retries with exponential backoff, and sends poison messages to a DLQ. If payment fails after reservation, a compensating event releases stock (saga). The client polls or receives a push when status changes."),
  ],

  "rate-limiting": [
    mc("E", "What does a rate limiter protect against?", ["Disk failures", "Abuse and overload: too many requests from a client or in total", "SQL injection", "Memory leaks"], 1,
      "It enforces fairness and keeps services within capacity.", {
        notes: ["No.", "Correct.", "Different control.", "No."],
      }),
    mc("M", "How does the token bucket algorithm work?", ["Count requests per fixed minute", "Tokens refill at a steady rate up to a capacity; each request spends one, and an empty bucket means reject", "Requests wait in a queue and drain at a fixed rate", "A random sample is rejected"], 1,
      "It allows bursts up to the bucket size while enforcing the average rate.", {
        notes: ["That's a fixed window.", "Correct.", "That's leaky bucket.", "No."],
      }),
    num("M", "A token bucket has capacity 10 and refills 2 tokens per second. It's full, then a client sends 16 requests at once. How many are allowed immediately?", 10,
      "Only the 10 stored tokens are available instantly; the rest wait for refills (or are rejected)."),
    ms("M", "What are the weaknesses of a fixed-window counter?", ["Bursts at window edges can allow up to 2× the limit", "It needs a timer per request", "It's simple and memory-cheap", "Counts reset abruptly"], [0, 3],
      "Simplicity is a strength. Sliding windows fix the boundary burst.", {
        notes: ["Correct.", "No: just a counter per window.", "That's a strength.", "Correct."],
      }),
    txt("M", "Which HTTP header tells a throttled client when to try again?", ["Retry-After", "retry after"], "Retry-After, sent with 429 or 503."),
    mc("H", "Rate limiting across 20 API servers: where do the counters live?", ["In each server's memory independently", "In a shared fast store (e.g. Redis) using atomic increments or Lua scripts, with a local fallback", "In the SQL database per request", "In client cookies"], 1,
      "Independent counters let a client get 20× the limit. A central store gives a global view; atomic operations avoid races.", {
        notes: ["Multiplies the limit.", "Correct.", "Too slow for every request.", "Clients can tamper."],
      }),
    design("Design a distributed rate limiter: 100 requests/minute per API key across a fleet.", [
      "Algorithm choice (token bucket or sliding window) and why",
      "Shared state in Redis with atomic operations (INCR+EXPIRE or a Lua script)",
      "Placement: gateway or middleware before business logic",
      "Failure mode: Redis down → fail open or closed, with local fallback limits",
      "Response contract: 429, Retry-After, rate-limit headers",
    ], "Enforce at the API gateway. Use a sliding-window counter or token bucket per API key in Redis; a Lua script reads the bucket, refills by elapsed time, spends a token and sets the TTL atomically. If Redis is unreachable, fall back to a conservative per-instance limit (fail open for availability, or closed for expensive endpoints). Return 429 with Retry-After and X-RateLimit-Remaining. Shard Redis by key hash for scale, and expose limits per plan in config."),
  ],

  consistency: [
    mc("E", "During a network partition, what does the CAP theorem say you must choose between?", ["Speed and cost", "Consistency and availability", "Latency and throughput", "SQL and NoSQL"], 1,
      "When nodes can't talk, you either refuse some requests (consistency) or serve possibly stale data (availability).", {
        notes: ["No.", "Correct.", "That's PACELC's normal-operation trade-off.", "No."],
      }),
    mc("M", "What does 'eventual consistency' guarantee?", ["Reads are always current", "If writes stop, all replicas eventually converge to the same value", "Writes never conflict", "Transactions are serialisable"], 1,
      "No bound on staleness in general, only convergence.", {
        notes: ["No.", "Correct.", "Conflicts can happen.", "No."],
      }),
    ms("M", "Which require strong consistency (linearisability)?", ["Preventing double-booking a seat", "A bank balance check before withdrawal", "A distributed lock or leader election", "The like count on a post"], [0, 1, 2],
      "Correctness-critical invariants need it; counters like likes tolerate staleness.", {
        notes: ["Invariant.", "Invariant.", "Must be exclusive.", "Approximate is fine."],
      }),
    txt("H", "What token prevents an old lock holder (paused by GC, say) from writing after its lock expired?", ["fencing token", "fencing tokens", "fence token"],
      "A fencing token is a monotonically increasing number checked by the storage layer, so it rejects writes with a stale token."),
    mc("M", "Which consensus algorithm is designed for understandability and is used by etcd?", ["Paxos", "Raft", "Gossip", "Two-phase commit"], 1,
      "Raft: leader election plus replicated log. Two-phase commit is an atomic commit protocol, not consensus, and blocks on coordinator failure.", {
        notes: ["Equivalent but harder to follow.", "Correct.", "For membership dissemination.", "Not consensus."],
      }),
    mc("H", "Why is a Redis SET NX PX lock on a single node risky for correctness-critical work?", ["It's too slow", "Failover can lose the lock, and pauses can let two clients believe they hold it; use fencing or a consensus-backed store", "Redis has no expiry", "It needs Lua"], 1,
      "Fine for efficiency (avoiding duplicate work), unsafe for correctness without fencing.", {
        notes: ["Speed isn't the issue.", "Correct.", "It does expire.", "Not required."],
      }),
    design("Design a distributed lock for 'only one worker processes invoice X at a time'. Discuss correctness.", [
      "Lease-based lock with expiry so crashed holders don't block forever",
      "Store in a strongly consistent system (etcd/ZooKeeper/database row) or Redis with caveats",
      "Fencing token checked by the resource being protected",
      "Idempotent processing as a second line of defence",
      "Renewal/heartbeat for long jobs",
    ], "Acquire a lease (e.g. an etcd lease or a DB row with expires_at) with a unique owner id and a monotonically increasing fencing token. Renew while working. Every write to the invoice store includes the token, and the store rejects writes with a token lower than the last seen, so a paused ex-holder can't corrupt state. Make processing idempotent (status checks, unique constraints) because leases can still overlap briefly. Redis locks are acceptable when duplicates are merely wasteful, not harmful."),
  ],

  reliability: [
    num("E", "How many minutes of downtime a year does 99.9% availability allow? (Round to the nearest whole number.)", 526,
      "0.1% of 525,600 minutes ≈ 526 minutes ≈ 8.8 hours.", { tolerance: 2 }),
    mc("M", "What does a circuit breaker do?", ["Restarts servers", "Stops calling a failing dependency for a while (open), then tests it (half-open), to avoid cascading failures", "Balances load", "Encrypts calls"], 1,
      "Failing fast frees threads and gives the dependency room to recover.", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    ms("M", "Which make retries safe?", ["Exponential backoff with jitter", "A retry budget or cap", "Idempotent operations", "Retrying immediately in a tight loop"], [0, 1, 2],
      "Tight retry loops amplify outages (retry storms).", {
        notes: ["Spreads load.", "Bounds amplification.", "Duplicates are harmless.", "Makes things worse."],
      }),
    txt("M", "What do you call the three pillars of observability? Name the one that records individual events with context.", ["logs", "logging", "structured logs"],
      "Logs (events), metrics (aggregated numbers) and traces (request paths across services)."),
    mc("M", "What is an SLO?", ["A legal contract", "An internal target for a service-level indicator, e.g. 99.9% of requests succeed over 30 days", "A type of log", "A load balancer setting"], 1,
      "The SLI is the measurement, the SLO the target, the SLA the contract with penalties. The error budget = 1 − SLO.", {
        notes: ["That's an SLA.", "Correct.", "No.", "No."],
      }),
    num("H", "Two independent services each have 99.9% availability, and a request needs both. What is the combined availability in percent? (Two decimal places.)", 99.8,
      "0.999 × 0.999 ≈ 0.998 → 99.80%. Serial dependencies multiply unavailability.", { tolerance: 0.01 }),
    design("Your service calls a flaky third-party API and timeouts are cascading into your own outage. Fix it.", [
      "Timeouts on every outbound call, shorter than the caller's deadline",
      "Retries with backoff, jitter and a budget, only for idempotent calls",
      "Circuit breaker around the dependency",
      "Bulkheads (separate pools) so one dependency can't exhaust all threads",
      "Graceful degradation: cached or default response, or an async path",
      "Metrics and alerts on dependency latency and error rates",
    ], "Give each call a timeout well below your own SLO. Retry idempotent calls a couple of times with exponential backoff, jitter and a global retry budget. Wrap the dependency in a circuit breaker so persistent failures fail fast. Isolate it in its own connection or thread pool (bulkhead) so it can't starve other work. Degrade gracefully: serve cached results or a reduced feature, or queue the work for later. Dashboard and alert on its p99 latency, error rate and breaker state."),
  ],

  "security-perf": [
    mc("E", "Where should passwords be stored?", ["Plaintext in the database", "Hashed with a slow, salted algorithm (bcrypt, scrypt, Argon2)", "Encrypted with a key in the code", "Hashed with MD5"], 1,
      "Slow, salted hashes resist offline cracking. Fast hashes like MD5 or SHA-1 are brute-forced cheaply.", {
        notes: ["Never.", "Correct.", "A leaked key reveals everything.", "Too fast and broken."],
      }),
    mc("M", "What does TLS provide?", ["Authentication of the server, confidentiality and integrity in transit", "Protection of data at rest", "Rate limiting", "Input validation"], 0,
      "TLS secures the channel. Encrypt at rest separately.", {
        notes: ["Correct.", "Different layer.", "No.", "No."],
      }),
    ms("M", "Which mitigate SQL injection?", ["Parameterised queries / prepared statements", "Least-privilege database users", "ORMs used without raw string concatenation", "Escaping only quotes by hand"], [0, 1, 2],
      "Parameters separate code from data. Manual escaping is error-prone.", {
        notes: ["Primary defence.", "Limits the blast radius.", "Parameterises for you.", "Fragile."],
      }),
    txt("M", "Which OAuth 2.0 flow should a single-page app or mobile app use?", ["authorization code with PKCE", "PKCE", "authorization code flow with PKCE", "auth code with pkce"],
      "The authorization code flow with PKCE. The implicit flow is deprecated."),
    mc("M", "What's the best first step when an endpoint is slow?", ["Rewrite it in a faster language", "Measure: profile or trace to find where time goes (database, network, CPU)", "Add more servers", "Add a cache everywhere"], 1,
      "Optimise the measured bottleneck; guessing wastes effort.", {
        notes: ["Rarely the issue.", "Correct.", "May not help.", "Maybe, after measuring."],
      }),
    mc("H", "Your JWTs can't be revoked before expiry. What's a pragmatic design?", ["Make them never expire", "Short-lived access tokens (minutes) plus revocable refresh tokens stored server-side", "Put the password in the token", "Disable logout"], 1,
      "Short access lifetimes bound exposure; the refresh step checks revocation.", {
        notes: ["Worse.", "Correct.", "Never.", "No."],
      }),
    design("Threat-model a file upload feature (profile pictures and documents).", [
      "Validate type by content (magic bytes), not extension; size limits",
      "Store in object storage with random keys, outside the web root; serve via signed URLs or a separate domain",
      "Malware scanning and image re-encoding (strips payloads and metadata)",
      "Authorisation on download; no path traversal",
      "Rate limiting and quotas",
    ], "Upload directly to object storage with presigned URLs, limited by size and content type. Verify the real type from file contents, re-encode images (stripping EXIF and embedded payloads) and scan documents for malware asynchronously before marking them available. Store with random object keys, never user-supplied paths. Serve from a separate cookieless domain or CDN with Content-Disposition and nosniff headers, through short-lived signed URLs after an authorisation check. Rate-limit uploads and enforce per-user quotas."),
  ],

  "cs-url-shortener": [
    mc("E", "What does a URL shortener's redirect usually return?", ["200 with the page", "A 301 or 302 redirect to the long URL", "404", "A JSON body"], 1,
      "302/307 lets you count every click; 301 can be cached by browsers (fewer hits, less analytics).", {
        notes: ["It doesn't proxy content.", "Correct.", "No.", "No."],
      }),
    num("M", "How many distinct codes do 7 base62 characters allow? (In billions, rounded to the nearest whole number.)", 3522,
      "62⁷ ≈ 3.52 × 10¹² = 3,522 billion.", { tolerance: 2 }),
    ms("M", "How can you generate short codes?", ["Base62-encode a unique counter (e.g. from a ticket server or ranged ids)", "Hash the long URL and take a prefix, handling collisions", "Pre-generate random codes into a pool", "Use the current timestamp in seconds alone"], [0, 1, 2],
      "Timestamps alone collide when several links are created in the same second.", {
        notes: ["Simple and collision-free.", "Deterministic dedupe, but must handle collisions.", "Fast allocation.", "Collides."],
      }),
    mc("M", "The read path dominates (100:1). Where does most latency get saved?", ["Faster code generation", "Caching code → URL in memory (Redis/CDN) for hot links", "Bigger primary database", "Shorter codes"], 1,
      "Hot links are a small fraction; a cache absorbs most redirects.", {
        notes: ["Writes are rare.", "Correct.", "Helps less.", "Irrelevant to latency."],
      }),
    txt("M", "Which HTTP status code would you pick to keep counting every click?", ["302", "307"], "302 or 307 (temporary) redirects make browsers ask again each time."),
    mc("H", "How do you prevent abuse (phishing links)?", ["Make codes longer", "Check URLs against safe-browsing lists, rate-limit creation, allow reporting and disabling of codes", "Disable redirects", "Only allow HTTPS"], 1,
      "Abuse handling is part of the product. Interviewers like seeing it.", {
        notes: ["Irrelevant.", "Correct.", "No.", "Phishing sites use HTTPS too."],
      }),
    design("Design a URL shortener (create a short link, redirect, basic click counts) for 100M new links a month.", [
      "APIs: POST /links (long URL, optional alias) → code; GET /{code} → redirect",
      "Code generation (counter + base62 or hash) and collision/alias handling",
      "Storage: KV/wide-column keyed by code; replication",
      "Read path: cache plus CDN; 302 for analytics",
      "Analytics via async click events (queue → aggregation), not synchronous counters",
      "Abuse prevention and expiry",
    ], "POST /links validates the URL, gets a unique id from a distributed id generator (pre-allocated ranges per server), base62-encodes it (7 chars), stores code → {url, owner, created, expires} in a replicated KV store, and checks custom aliases with a conditional put. GET /{code} looks up Redis (then the database), returns 302 and emits a click event to Kafka; consumers aggregate counts per link and day into an analytics store. Cache hot codes; shard the KV store by code. Rate-limit creation, scan URLs against blocklists, and support disabling."),
  ],

  "cs-chat": [
    mc("E", "Which protocol keeps a two-way, low-latency connection for chat in browsers?", ["HTTP polling every minute", "WebSockets", "FTP", "SMTP"], 1,
      "WebSockets give full-duplex messages over one long-lived connection.", {
        notes: ["Too slow and wasteful.", "Correct.", "No.", "Email."],
      }),
    mc("M", "How do you route a message to a recipient connected to a different chat server?", ["Broadcast to every server", "Track user → server in a registry (e.g. Redis) or use pub/sub channels per user or conversation", "Ask the client", "Store it and wait"], 1,
      "A presence/connection registry or a pub/sub layer lets any server forward to the right gateway.", {
        notes: ["Doesn't scale.", "Correct.", "No.", "Delivery would be delayed."],
      }),
    ms("M", "Which help guarantee message ordering in a conversation?", ["A per-conversation sequence number assigned by the server", "Partitioning messages by conversation id", "Client wall-clock timestamps alone", "Idempotent message ids for retries"], [0, 1, 3],
      "Client clocks drift. Server-assigned sequences per conversation give a total order there.", {
        notes: ["Total order per conversation.", "Keeps a conversation on one partition.", "Unreliable.", "Prevents duplicates on retry."],
      }),
    txt("M", "Which data model suits storing chat history queried by conversation and time?", ["wide-column", "wide column", "cassandra", "partition by conversation", "time-series"],
      "A wide-column store partitioned by conversation_id and clustered by message id/time gives efficient range reads."),
    mc("M", "How do offline users get messages?", ["They don't", "Persist first, then deliver; on reconnect the client syncs from its last seen sequence, and push notifications wake devices", "Email them", "Keep sockets open forever"], 1,
      "Durable storage plus a sync cursor makes delivery reliable across disconnects.", {
        notes: ["No.", "Correct.", "No.", "Impossible."],
      }),
    mc("H", "Group chat with 5,000 members: fan-out on write or read?", ["Write a copy per member always", "Store once per conversation; members read from it (fan-out on read) and only online members get real-time pushes", "Email everyone", "Disable large groups"], 1,
      "Large groups make per-member copies expensive. Push to online members and let others sync.", {
        notes: ["Fine for small groups, costly here.", "Correct.", "No.", "No."],
      }),
    design("Design a 1:1 and small-group chat service with delivery receipts and online presence.", [
      "WebSocket gateways; connection registry or pub/sub for routing",
      "Message flow: client → gateway → chat service → persist → fan out; acknowledgements",
      "Storage keyed by conversation with per-conversation sequence ids",
      "Delivered/read receipts as lightweight events; presence via heartbeats with TTL",
      "Offline sync from the last sequence, plus push notifications",
      "Scaling: shard by conversation, stateless chat service, gateways scaled horizontally",
    ], "Clients hold a WebSocket to a gateway. Sending: gateway → chat service assigns a sequence per conversation, persists to a wide-column store (partition = conversation), acknowledges the sender, then publishes to the recipients' channels; gateways holding those users push the message. Receipts are small events updating per-user read cursors. Presence: heartbeats refresh a Redis key with TTL; friends subscribe to changes. Offline clients sync with ?after=lastSeq on reconnect, and a push service wakes mobile devices. Gateways scale horizontally; chat services are stateless; storage is sharded by conversation."),
  ],

  "cs-notifications": [
    mc("E", "Why send notifications through a queue rather than inline in the request?", ["It's required by email providers", "Sending is slow and unreliable; a queue decouples it, retries failures and smooths spikes", "Queues are cheaper than HTTP", "To encrypt messages"], 1,
      "The user action shouldn't wait for, or fail because of, an email provider.", {
        notes: ["No.", "Correct.", "Not the point.", "No."],
      }),
    ms("M", "Which belong in a notification system?", ["User preferences and opt-outs per channel", "Templates with localisation", "Deduplication and rate limits per user", "Sending every event immediately regardless of preference"], [0, 1, 2],
      "Respecting preferences and avoiding spam are core requirements.", {
        notes: ["Required.", "Required.", "Prevents spam storms.", "Ignores preferences."],
      }),
    mc("M", "What should happen when the SMS provider is down?", ["Drop the messages", "Retry with backoff, fail over to a secondary provider, and dead-letter after limits", "Retry forever immediately", "Send by email instead without consent"], 1,
      "Provider redundancy and bounded retries keep delivery reliable.", {
        notes: ["Loses messages.", "Correct.", "Retry storm.", "Respect channel consent."],
      }),
    txt("M", "Which mechanism avoids sending the same notification twice when a worker retries?", ["idempotency key", "deduplication key", "dedupe key", "idempotency", "dedup key"],
      "A dedupe/idempotency key per (user, event) recorded before or with the send."),
    mc("M", "How do mobile push notifications reach a phone?", ["Directly from your server to the phone's IP", "Via the platform push services (APNs for iOS, FCM for Android) using device tokens", "Over SMS", "Through email"], 1,
      "Store device tokens per user and remove invalid tokens reported by APNs/FCM.", {
        notes: ["Phones aren't directly addressable.", "Correct.", "Different channel.", "No."],
      }),
    mc("H", "A marketing blast must reach 10M users without hurting transactional notifications. How?", ["Use the same queue", "Separate priority queues/workers so bulk sends can't starve password resets and receipts", "Send everything at once", "Disable transactional mail during blasts"], 1,
      "Priority isolation (bulkheads) protects critical paths.", {
        notes: ["Starvation risk.", "Correct.", "Overwhelms providers.", "Unacceptable."],
      }),
    design("Design a notification service: email, SMS and push, with user preferences and digests.", [
      "Producers publish events; a notification service resolves recipients, preferences and templates",
      "Per-channel queues and workers with provider adapters and failover",
      "Dedupe keys, rate limits, quiet hours, digest batching",
      "Status tracking (sent, delivered, bounced) via provider webhooks",
      "Priority separation for transactional and bulk",
    ], "Services emit domain events (order_shipped). The notification service consumes them, looks up the user's channel preferences and locale, renders templates, and enqueues per-channel jobs with a dedupe key and priority. Channel workers call providers (SES/SendGrid, Twilio, APNs/FCM) behind adapters with retries, backoff and failover, writing status. Webhooks update delivery and bounce state, and repeated bounces disable the address. A scheduler batches low-priority items into digests and enforces quiet hours and per-user rate limits. Transactional and bulk traffic use separate queues."),
  ],

  "cs-news-feed": [
    mc("E", "What is 'fan-out on write' for a feed?", ["Building the feed when the user opens the app", "Pushing each new post into every follower's precomputed feed", "Deleting old posts", "Sorting posts by likes"], 1,
      "Reads become cheap, but users with millions of followers make writes expensive.", {
        notes: ["That's fan-out on read.", "Correct.", "No.", "No."],
      }),
    mc("M", "How do you handle celebrities with 50M followers?", ["Fan out to everyone anyway", "A hybrid: fan out normal users' posts on write, and merge celebrity posts at read time", "Ban celebrities", "Only show celebrities' posts"], 1,
      "The hybrid avoids millions of writes per celebrity post while keeping reads fast for most content.", {
        notes: ["Huge write amplification.", "Correct.", "No.", "No."],
      }),
    ms("M", "Which belong in a feed system?", ["Cursor-based pagination", "A precomputed feed cache (list of post ids per user)", "A ranking service (recency plus signals)", "OFFSET pagination over a billion rows"], [0, 1, 2],
      "Store ids in the feed and hydrate post details from caches.", {
        notes: ["Stable paging.", "Fast reads.", "Relevance.", "Too slow and unstable."],
      }),
    txt("M", "What do you store in each user's feed cache: whole posts or post ids?", ["post ids", "ids", "post id", "id"],
      "Ids keep the cache small and let edits and deletes take effect when posts are hydrated."),
    mc("M", "How should deleting a post be reflected in feeds?", ["Rewrite every feed synchronously", "Filter at hydration time (the post is gone) and clean up lazily or asynchronously", "Never delete", "Rebuild all feeds nightly only"], 1,
      "Hydration checks make deletes effective immediately without massive synchronous rewrites.", {
        notes: ["Too slow.", "Correct.", "No.", "Too slow to reflect."],
      }),
    mc("H", "What's a key risk of ranking purely by engagement?", ["Slower queries", "Feedback loops that amplify sensational content; mix recency and diversity, and add guardrails", "Higher storage", "None"], 1,
      "Interviewers value awareness of product and ethics trade-offs.", {
        notes: ["Minor.", "Correct.", "Minor.", "There are risks."],
      }),
    design("Design a news feed (follow users, post, view a ranked home feed) for 100M DAU.", [
      "APIs: create post, follow, get feed with a cursor",
      "Hybrid fan-out: on write for normal users, on read for high-follower accounts",
      "Feed cache per user (Redis lists of post ids) with a size cap",
      "Post storage plus hydration from caches; media via CDN",
      "Ranking stage and pagination; handling deletes and privacy",
      "Scale numbers and asynchronous workers for fan-out",
    ], "Post creation stores the post, then enqueues fan-out. Workers push the post id into followers' feed lists (capped, e.g. at 800 ids) unless the author has a huge following. Reading: fetch the user's feed ids, merge recent posts from followed celebrities, rank (recency plus engagement signals), page with a cursor, then hydrate posts and authors from caches, filtering deleted or blocked items. Media is served from a CDN. Fan-out workers scale horizontally on the queue; Redis is sharded by user id."),
  ],

  "cs-file-storage": [
    mc("E", "Where should large binary files (photos, videos, backups) be stored?", ["In SQL BLOB columns", "In object storage (S3/GCS), with metadata in a database", "On the web server's disk", "In Redis"], 1,
      "Object stores are cheap, durable (11 nines) and scale; databases keep the searchable metadata.", {
        notes: ["Bloats the database.", "Correct.", "Lost when the server dies; doesn't scale.", "Memory is expensive."],
      }),
    mc("M", "How do clients upload big files without passing them through your API servers?", ["Base64 in JSON", "Presigned URLs that let the client upload directly to object storage", "Email attachments", "FTP"], 1,
      "Presigned, time-limited URLs offload bandwidth and keep credentials server-side.", {
        notes: ["Inflates size, burdens servers.", "Correct.", "No.", "No."],
      }),
    ms("M", "Which techniques does a sync service like Dropbox use?", ["Chunking files into blocks", "Content hashing to deduplicate identical chunks", "Delta sync: only changed chunks are uploaded", "Re-uploading the whole file on every change"], [0, 1, 2],
      "Chunk-level dedup and delta sync save bandwidth and storage.", {
        notes: ["Correct.", "Correct.", "Correct.", "Wasteful."],
      }),
    txt("M", "Which protocol family streams video in small segments at adaptive bitrates? Name one.", ["HLS", "DASH", "MPEG-DASH", "adaptive bitrate streaming", "ABR"],
      "HLS and MPEG-DASH serve segment playlists at several bitrates; players switch with bandwidth."),
    mc("M", "Why transcode uploaded videos?", ["To delete them", "To produce several resolutions and bitrates (and formats) for different devices and networks", "To encrypt them", "To shrink thumbnails"], 1,
      "Adaptive streaming needs renditions such as 240p–4K, produced by an async transcoding pipeline.", {
        notes: ["No.", "Correct.", "Separate concern.", "Thumbnails are separate."],
      }),
    mc("H", "Two devices edit the same synced file offline. What's a reasonable resolution?", ["Last write wins silently", "Detect the conflict with version vectors or revisions, keep both as 'conflicted copy', and let the user decide", "Merge bytes automatically", "Reject both"], 1,
      "Binary files can't be merged generally; preserving both versions avoids data loss.", {
        notes: ["Silently loses work.", "Correct.", "Corrupts files.", "Frustrating."],
      }),
    design("Design a video-sharing service: upload, transcode, stream, and view counts.", [
      "Upload via presigned/resumable uploads to object storage",
      "Async transcoding pipeline (queue → workers) into HLS/DASH renditions plus thumbnails",
      "Metadata DB (video, owner, status, renditions); CDN for segments",
      "Playback API returns a manifest URL; adaptive bitrate in the player",
      "View counts via async events and aggregation; abuse and copyright checks",
    ], "Clients upload in resumable chunks to object storage using presigned URLs; a completion event enqueues transcoding. Workers (autoscaled, possibly GPU) produce HLS/DASH renditions and thumbnails, write segments to storage, and set video.status = ready. Metadata lives in a relational or wide-column store. Playback returns a signed manifest URL served through a CDN; the player switches bitrate adaptively. Views are emitted as events, deduplicated and aggregated asynchronously. Moderation and fingerprinting run in the pipeline."),
  ],

  "cs-rate-limiter": [
    mc("E", "Where is the most common place to enforce API rate limits?", ["In the database", "At the API gateway or edge, before requests reach services", "In the browser", "In the CDN cache only"], 1,
      "Rejecting early saves backend capacity.", {
        notes: ["Too late and costly.", "Correct.", "Clients can bypass it.", "CDNs can help, but logic usually lives at the gateway."],
      }),
    mc("M", "Which algorithm gives smooth limits without the fixed-window edge burst, using little memory?", ["Fixed window counter", "Sliding window counter (weighted current + previous window)", "A sliding log of every request timestamp", "No limiting"], 1,
      "It approximates a true sliding window with two counters. The log is exact but stores every timestamp.", {
        notes: ["Edge bursts.", "Correct.", "Memory-heavy.", "No."],
      }),
    num("M", "Sliding window counter: limit 100/min. The previous minute had 80 requests, the current minute has 30 so far, and we're 25% into the current minute. What is the weighted count?", 90,
      "30 + 80 × (1 − 0.25) = 30 + 60 = 90, still under 100."),
    ms("M", "Which are good rate-limit keys?", ["API key or user id", "IP address (for anonymous traffic)", "Endpoint plus user (per-route limits)", "Request body hash"], [0, 1, 2],
      "Choose identity at the granularity you want fairness for.", {
        notes: ["Correct.", "Correct, with NAT caveats.", "Correct.", "Unbounded and meaningless."],
      }),
    txt("M", "Which Redis command atomically increments a counter (used in fixed-window limiting)?", ["INCR", "incr", "INCRBY"], "INCR, paired with EXPIRE for the window."),
    mc("H", "Why use a Lua script (or MULTI) for a Redis token bucket?", ["Lua is faster than C", "To read, refill, spend and write the bucket atomically in one round trip, avoiding races between servers", "Redis requires it", "To persist to disk"], 1,
      "Separate GET and SET calls race under concurrency.", {
        notes: ["No.", "Correct.", "No.", "Unrelated."],
      }),
    design("Design a rate-limiting service shared by many teams' APIs, with per-plan limits.", [
      "Rules config (per plan/endpoint/key) loaded and cached by gateways",
      "Algorithm and Redis data model; atomic operations",
      "Low-latency path: local pre-check or batching to avoid a Redis hop on every request if needed",
      "Failure policy (fail open vs closed) and monitoring",
      "Headers and 429 behaviour; tests for burst handling",
    ], "A rules service stores limits per plan, endpoint and key, and gateways cache them. On each request the gateway runs a Redis Lua token bucket keyed by (key, rule) and returns 429 with Retry-After when empty. For very high QPS, a local in-memory bucket handles most decisions and syncs with Redis periodically, trading precision for latency. Redis is sharded and replicated. If it's unavailable, use local limits (fail open) except for costly endpoints (fail closed). Emit metrics on rejections per rule."),
  ],

  "cs-ride-booking": [
    mc("E", "Which data structure helps find nearby drivers quickly?", ["A sorted list of all drivers", "A geospatial index (geohash/quadtree/H3 cells) mapping cells to drivers", "A hash of driver names", "A binary heap of ages"], 1,
      "Query the rider's cell and its neighbours instead of scanning every driver.", {
        notes: ["O(n) scan.", "Correct.", "Irrelevant.", "Irrelevant."],
      }),
    mc("M", "Drivers send location every 4 seconds. Where do current locations live?", ["Relational DB with an update per ping", "An in-memory store (e.g. Redis with geo commands) keyed by cell, with TTL; history streamed asynchronously", "Object storage", "Client only"], 1,
      "High-frequency, ephemeral writes belong in memory; persist the trip history separately.", {
        notes: ["Too write-heavy.", "Correct.", "Too slow.", "Server must match."],
      }),
    num("M", "500,000 active drivers each send a location every 4 seconds. How many location updates per second?", 125000, "500,000 ÷ 4 = 125,000 writes/s."),
    ms("M", "Which must be strongly consistent in ride booking?", ["Assigning a driver to exactly one ride", "Payment capture", "The driver's map position shown to riders", "Trip state transitions (requested → accepted → completed)"], [0, 1, 3],
      "Positions tolerate staleness; assignment, payment and state can't double-apply.", {
        notes: ["No double assignment.", "Money.", "A few seconds stale is fine.", "State machine integrity."],
      }),
    txt("M", "What do you call computing a higher price when demand exceeds supply in an area?", ["surge pricing", "dynamic pricing", "surge"],
      "Surge or dynamic pricing, computed per cell from supply and demand signals."),
    mc("H", "Two riders' requests try to grab the same driver at once. How do you prevent double-booking?", ["Hope it doesn't happen", "Atomic conditional update or lock on the driver (e.g. set status = assigned where status = available)", "Assign both", "Ask the driver to choose"], 1,
      "A compare-and-set on driver availability makes exactly one assignment win.", {
        notes: ["It will happen.", "Correct.", "No.", "Still needs atomicity."],
      }),
    design("Design ride matching: rider requests, nearby drivers get offers, one accepts.", [
      "Location ingestion via persistent connections into an in-memory geo index",
      "Matching service: candidate drivers from nearby cells, ranked by ETA",
      "Offer flow with timeouts; atomic assignment (CAS on driver state)",
      "Trip state machine persisted durably; events for pricing and billing",
      "Scale: partition geo index by region/cell; handle hotspots",
    ], "Driver apps stream locations to gateways, which update an in-memory geo index (cell → drivers, TTL) partitioned by city or region. A ride request goes to the matching service, which queries nearby cells, ranks candidates by ETA from a routing service, and offers to drivers in sequence or small batches with short timeouts. Acceptance runs a conditional update (driver available → assigned, ride requested → accepted) so only one succeeds. Trips persist in a durable store with a state machine, and events feed pricing, payments and notifications. Hot areas get finer cells and more partitions."),
  ],
};
