## 1. Requirements

**Functional**: create a short link for a long URL (optional custom alias and expiry); redirect short → long; basic click analytics.
**Non-functional**: redirects < 50 ms p99, very high availability, links never collide, codes not trivially enumerable (nice to have).
**Out of scope**: user management beyond ownership, link previews, spam scanning details.

## 2. Estimates

- 100 M new links/month ≈ 40 writes/s (peak ~100).
- Read:write ≈ 100:1 → ~4 000 redirects/s average, ~10 000 peak.
- Storage: 100 M × 12 months × 5 years × ~500 B ≈ 3 TB. Small.

## 3. API

```http
POST /v1/urls   { "longUrl": "...", "alias": "optional", "expiresAt": "optional" }
→ 201 { "code": "aZ3kP9q", "shortUrl": "https://sho.rt/aZ3kP9q" }

GET /{code}     → 302 Location: <longUrl>     (404 if missing, 410 if expired)
GET /v1/urls/{code}/stats?from=…&to=…
```

## 4. Data model

```text
urls(code PK, long_url, owner_id, created_at, expires_at)
click_events(code, ts, referrer, country)   → stream → daily aggregates
```

Reads are point lookups by `code`, so a key-value store or a relational table keyed by `code` both work. Analytics are append-heavy and go to a separate pipeline.

## 5. Key generation

| Option | Pros | Cons |
|---|---|---|
| Hash(long URL) → take 7 chars | stateless | collisions must be checked; same URL → same code |
| Global counter → base62 | no collisions, short | sequential codes are guessable; counter is a coordination point |
| Pre-generated key service | fast, unique, non-sequential | another service to run |

A practical answer: each app server leases a **range** of counter values (e.g., 10 000 at a time) from a coordinator, then encodes `shuffle(counter)` in base62. No per-request coordination; codes don't reveal volume. 62⁷ ≈ 3.5 × 10¹² codes.

## 6. Architecture

```text
client → CDN/edge → LB → redirect service → cache (Redis) → DB
                                   └──▶ click event queue → analytics workers → warehouse
```

Redirect path: check cache → on miss read DB, populate cache → respond 302 → publish click event asynchronously (never block the redirect on analytics).

## 7. 301 vs. 302

301 (permanent) is cached by browsers, cutting load but hiding clicks. 302 keeps every click visible. Choose 302 if analytics matter; mention the trade-off.

## 8. Bottlenecks and failure modes

- Hot links → cache (and short edge caching).
- DB growth → shard by `code` hash; reads stay single-shard.
- Key range coordinator failure → servers hold leased ranges; coordinator replicated.
- Abuse → rate limit creation per user/IP; scan destinations asynchronously.

## Trade-offs to state

Simplicity vs. unguessable codes; 302 analytics vs. 301 caching; synchronous vs. async analytics.
