## How can a tiny link remember a long address?

A short code has far less space than the full address. Trying to squeeze any possible URL into six characters will eventually produce collisions.

Treat the code as a lookup key. Store the full address once, make the key unique and optimize the far more frequent redirect.

## 0. What we're building

A URL shortener turns a long address like `https://example.com/blog/2026/11/a-very-long-article-title?utm_source=newsletter` into a short one like `https://sho.rt/aZ3kP9q`. Visiting the short link redirects the browser to the long one. Short links are easier to share in messages and print, and the service can count clicks.

It's a favourite first design question because it's small enough to finish in 45 minutes but touches every core idea: unique ID generation, a read-heavy workload, caching, database choice, sharding, analytics and abuse.

## 1. Requirements

**Functional**: create a short link for a long URL (optional custom alias and expiry); redirect short → long; basic click analytics.
**Non-functional**: redirects < 50 ms p99, very high availability, links never collide, codes not trivially enumerable (nice to have).
**Out of scope**: user management beyond ownership, link previews, spam scanning details.

Questions worth asking first:

- Should the same long URL always produce the same code, or a new one each time? (Usually a new one per user, so each owner gets their own stats.)
- Can links be edited or deleted? (Deleting is easy; changing the target of a printed link is a product decision.)
- How long do links live by default? (Forever, unless an expiry is set.)

## 2. Estimates

- 100 M new links/month ≈ 40 writes/s (peak ~100).
- Read:write ≈ 100:1 → ~4 000 redirects/s average, ~10 000 peak.
- Storage: 100 M × 12 months × 5 years × ~500 B ≈ 3 TB. Small.

What the numbers tell us: writes are trivial for any database; reads are the hot path and very cacheable (a small set of links gets most clicks); 3 TB fits in one database, so sharding is for later growth or availability, not a day-one need.

## 3. API

```http
POST /v1/urls   { "longUrl": "...", "alias": "optional", "expiresAt": "optional" }
→ 201 { "code": "aZ3kP9q", "shortUrl": "https://sho.rt/aZ3kP9q" }

GET /{code}     → 302 Location: <longUrl>     (404 if missing, 410 if expired)
GET /v1/urls/{code}/stats?from=…&to=…
```

Validation on create: the long URL is well-formed and uses `http`/`https` (not `javascript:`), is under a length limit (e.g. 2 KB), and isn't on a blocklist. Custom aliases are checked against reserved words (`api`, `login`, `admin`) and profanity.

## 4. Data model

```text
urls(code PK, long_url, owner_id, created_at, expires_at)
click_events(code, ts, referrer, country)   → stream → daily aggregates
```

Reads are point lookups by `code`, so a key-value store or a relational table keyed by `code` both work. Analytics are append-heavy and go to a separate pipeline.

| Store | Why it fits | Why it might not |
|---|---|---|
| PostgreSQL / MySQL | simple, transactional uniqueness for aliases, easy to start | manual sharding past one node |
| DynamoDB / Cassandra | horizontal scale built in, key lookups are their sweet spot | uniqueness for custom aliases needs conditional writes |
| Redis only | very fast | not a durable primary store for billions of links |

A relational table with `code` as the primary key is a fine default answer; mention the key-value alternative and when you'd switch.

## 5. Key generation

| Option | Pros | Cons |
|---|---|---|
| Hash(long URL) → take 7 chars | stateless | collisions must be checked; same URL → same code |
| Global counter → base62 | no collisions, short | sequential codes are guessable; counter is a coordination point |
| Pre-generated key service | fast, unique, non-sequential | another service to run |

A practical answer: each app server leases a **range** of counter values (e.g., 10 000 at a time) from a coordinator, then encodes `shuffle(counter)` in base62. No per-request coordination; codes don't reveal volume. 62⁷ ≈ 3.5 × 10¹² codes.

### Base62 encoding

Base62 uses `0–9`, `a–z`, `A–Z`: URL-safe and compact.

```python
ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"

def base62(n):
    if n == 0:
        return ALPHABET[0]
    out = []
    while n:
        n, r = divmod(n, 62)
        out.append(ALPHABET[r])
    return "".join(reversed(out))     # 125 → "21"; 3.5 × 10¹² needs 7 characters
```

### Why not just hash?

Hashing (MD5/SHA of the URL, first 7 base62 characters) needs no coordination, but different URLs can collide, so every insert must check and retry with a salt. It also gives every user the same code for the same URL, which breaks per-owner analytics. It's acceptable; the counter-range approach is simpler to reason about.

### Making codes non-guessable

Sequential counters let anyone enumerate every link (`aaaaab`, `aaaaac`…) and reveal how many links exist. Fixes: apply a reversible bit-shuffle or a block cipher (a format-preserving permutation) to the counter before encoding, or generate random codes and check uniqueness. Private links should be longer (10+ characters) and random.

### Custom aliases

Insert with a uniqueness constraint; if it conflicts, return `409 Conflict`. Keep aliases and generated codes in the same namespace (same table) so they can't collide, and reserve the counter's alphabet space or prefix if needed.

## 6. Architecture

```text
client → CDN/edge → LB → redirect service → cache (Redis) → DB
                                   └──▶ click event queue → analytics workers → warehouse
```

Redirect path: check cache → on miss read DB, populate cache → respond 302 → publish click event asynchronously (never block the redirect on analytics).

Create path:

```text
client → LB → API service → validate → take next id from the leased range → encode
       → INSERT into urls → return code (optionally pre-warm the cache)
```

The redirect and create paths can be separate services: they have very different traffic and scaling needs, and an outage in link creation shouldn't break existing links.

### Caching

- Cache `code → long_url` with a TTL (hours to days); popularity is very skewed, so a few GB of cache covers most traffic.
- Cache negative results ("this code doesn't exist") briefly, to stop scanners hammering the database with random codes.
- For viral links, an edge (CDN) cache of the redirect response for a short time (seconds to minutes) removes even the cache round trip, at the cost of losing per-click analytics for those cached hits unless the CDN reports them.

## 7. 301 vs. 302

301 (permanent) is cached by browsers, cutting load but hiding clicks. 302 keeps every click visible. Choose 302 if analytics matter; mention the trade-off.

## 8. Analytics pipeline

```text
redirect service → click event { code, ts, ip-derived country, referrer, user agent }
               → queue/stream (Kafka) → stream processor → per-code per-day counts
               → OLAP store (ClickHouse / BigQuery) → stats API reads aggregates
```

- Never write a counter row per click in the main database: 10 000 updates/s on popular rows causes hot-row contention.
- Aggregate in the stream (counts per code per minute) and write aggregates.
- Store raw events cheaply (object storage) for re-processing.
- Strip or truncate IPs for privacy; keep only what the stats need.

## 9. Scaling further

- **Database**: shard by `hash(code)`; every redirect is a single-shard lookup. Add read replicas for availability.
- **Multi-region**: replicate the `urls` table to every region (asynchronously; new links take a moment to appear elsewhere) and serve redirects locally. Route link creation to one primary region, or give each region its own counter range.
- **Expiry**: a `expires_at` check on read, plus a background job that deletes expired rows in batches (and evicts them from cache).

## 10. Bottlenecks and failure modes

- Hot links → cache (and short edge caching).
- DB growth → shard by `code` hash; reads stay single-shard.
- Key range coordinator failure → servers hold leased ranges; coordinator replicated.
- Abuse → rate limit creation per user/IP; scan destinations asynchronously.
- Cache cluster down → redirects fall back to the database; make sure it can absorb the full read load for a while, or degrade gracefully.
- Analytics pipeline down → redirects keep working; events buffer in the queue and are processed later.
- An app server crashes holding an unused range → those ids are simply never used. Gaps are fine.

## 11. Abuse and safety

Short links hide destinations, which attracts phishing and malware. Mitigations: check URLs against safe-browsing lists at creation and periodically; rate-limit creation per account and IP; show an interstitial warning page for flagged links; let users report links; disable links quickly via a blocklist checked on redirect (cached).

## Trade-offs to state

Simplicity vs. unguessable codes; 302 analytics vs. 301 caching; synchronous vs. async analytics.

## Interview checklist

- Numbers that show it's read-heavy and small.
- A collision-free code generation scheme, with its trade-offs.
- The redirect path with cache, and analytics off the critical path.
- 301 vs 302.
- Sharding by code, multi-region reads, abuse handling.

## In depth: the details that separate good answers

### ID generation options

| Approach | Pros | Cons |
| --- | --- | --- |
| Auto-increment + base62 | short, no collisions | central counter, guessable |
| Pre-allocated ranges per server (ticket server) | no per-request coordination | gaps if a server dies |
| Snowflake-style 64-bit IDs | decentralised, time-sortable | 11 base62 characters |
| Hash of URL (truncated MD5/SHA) | same URL → same code | collisions must be detected and retried |
| Random 7-char code + uniqueness check | unguessable | collision retries as the space fills |

62⁷ ≈ 3.5 × 10¹² codes: at 100 M new links a month, that lasts thousands of years. Shuffle sequential IDs with a reversible permutation (e.g. a small Feistel cipher) before encoding if codes mustn't be enumerable.

```python
ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"

def base62(n):
    out = []
    while True:
        n, r = divmod(n, 62)
        out.append(ALPHABET[r])
        if n == 0:
            return "".join(reversed(out))
```

### The read path is everything

Redirects outnumber creations 100:1 or more. Serve them from a cache (Redis or an in-process LRU) and even from the CDN edge for viral links. The mapping is immutable after creation (unless edited or expired), which makes caching unusually safe: long TTLs, invalidate only on edit or delete.

### Redirect status

301 (permanent) lets browsers cache the redirect and skip your servers on repeat clicks: lower load, less analytics. 302/307 sends every click through you: accurate analytics, more traffic. Many shorteners use 302 for that reason.

### Analytics without slowing redirects

Emit a click event (code, timestamp, referrer, country, user agent) to a queue after sending the redirect, aggregate in a stream processor into per-link counters, and store raw events in cheap columnar storage for later queries.

### Abuse and lifecycle

Scan submitted URLs against malware and phishing blocklists, rate-limit creation per user and IP, support takedowns, and expire links with an `expires_at` column checked on read plus a background cleanup job. Custom aliases need a unique constraint and a reserved-word list (`/admin`, `/api`).

