## How can one script slow everyone down?

A service handles 100 requests a second. One client sends 500 at once. A single shared waiting line leaves regular users stuck behind that burst.

Give each client a budget. The choice is how much of a burst to allow and how quickly to refill the budget.

## The basics

A **rate limiter** caps how many requests a client may make in a period of time, for example 100 requests per minute per user. Requests beyond the limit are rejected (or delayed) instead of being processed.

Everyday examples: a login page that locks you out after 5 wrong passwords in 15 minutes; a public API allowing 1 000 calls per hour per key; an SMS provider limiting how many codes a phone number can request.

Three things define a limit:

1. **Who** is limited (the key): user id, API key, IP address, tenant, or a combination like `(user, endpoint)`.
2. **How much** is allowed: a count per window, or a sustained rate plus a burst.
3. **What happens** at the limit: reject with `429`, queue, slow down, or degrade (serve cached data).

## Why

Rate limiting protects services from abuse and overload, enforces fair use between tenants, and controls cost. It's applied per user, per API key, per IP, or per endpoint.

| Threat or need | What the limiter prevents |
|---|---|
| Brute-force login, credential stuffing | thousands of password guesses |
| Scraping, spam, fake signups | automated abuse |
| A buggy client retrying in a tight loop | one customer taking the whole service down |
| Noisy neighbours in a multi-tenant system | one tenant starving the others |
| Expensive downstream calls (SMS, LLMs, payments) | runaway costs |
| Overload during spikes | collapse of everything instead of rejecting some |

## Algorithms

**Token bucket** — a bucket holds up to `capacity` tokens and refills at `rate` per second. Each request takes a token; no token → reject. Allows short bursts up to `capacity` while enforcing the long-run rate. The most common choice.

```python
class TokenBucket:
    def __init__(self, capacity, rate):
        self.capacity, self.rate = capacity, rate
        self.tokens, self.updated = capacity, time.monotonic()

    def allow(self):
        now = time.monotonic()
        self.tokens = min(self.capacity, self.tokens + (now - self.updated) * self.rate)
        self.updated = now
        if self.tokens >= 1:
            self.tokens -= 1
            return True
        return False
```

Note the lazy refill: nothing runs in the background. Each request computes how many tokens accumulated since the last request. That's why the state per key is just two numbers (tokens, last update time).

```text
capacity 5, rate 1 token/s
t=0.0  burst of 5 requests → all allowed, 0 tokens left
t=0.1  request → rejected (0.1 tokens)
t=2.0  request → allowed (2.0 tokens accumulated → 1.0 left)
```

**Leaky bucket** — requests enter a queue drained at a constant rate. Smooths output; adds latency.

**Fixed window counter** — count requests per calendar window (e.g., per minute). Cheap, but allows up to 2× the limit straddling a boundary.

```text
limit 100/minute
12:00:59  100 requests (window 12:00 full)
12:01:00  100 requests (new window)
→ 200 requests in about one second
```

**Sliding window log** — store timestamps of recent requests; precise but memory-hungry.

**Sliding window counter** — weight the previous window's count by overlap: `current + previous × (1 − elapsed/window)`. A good accuracy/memory balance.

```text
limit 100/min; previous minute had 80 requests; 15 s into the current minute with 30 so far
estimate = 30 + 80 × (1 − 15/60) = 30 + 60 = 90 → allowed (10 left)
```

### Comparing them

| Algorithm | Memory per key | Bursts | Accuracy | Notes |
|---|---|---|---|---|
| Token bucket | 2 numbers | allowed up to capacity | good | default for APIs |
| Leaky bucket | queue | smoothed out | exact output rate | adds latency; good for protecting a fragile downstream |
| Fixed window | 1 counter | up to 2× at edges | rough | simplest; fine for coarse limits |
| Sliding log | 1 timestamp per request | none beyond limit | exact | expensive at high limits |
| Sliding counter | 2 counters | small error | very good | good general choice |

## Where to enforce

- At the **edge / API gateway** for coarse protection.
- In the **service** for business rules (e.g., 5 password resets per hour).
- Client-side throttling helps but is never sufficient.

Layered limits are normal: a per-IP limit at the CDN stops floods early and cheaply; a per-API-key limit at the gateway enforces plans; a per-user business limit in the service protects sensitive actions. Also limit **concurrency** (in-flight requests per client), not just rate: ten slow requests can hurt more than a hundred fast ones.

## Responding

Return **429 Too Many Requests** with `Retry-After` and optionally `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` headers. Make limits documented and predictable.

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 12
RateLimit-Limit: 100
RateLimit-Remaining: 0
RateLimit-Reset: 12

{ "error": { "code": "rate_limited", "message": "Too many requests. Try again in 12 seconds." } }
```

Well-behaved clients respond with exponential backoff and jitter. Returning remaining-quota headers on *every* response lets clients slow down before they hit the wall.

## Distributed limits

With many servers, counters must be shared (Redis). Use **atomic** operations — `INCR` with `EXPIRE`, or a Lua script implementing token bucket — to avoid race conditions. For very high throughput, keep local token buckets and periodically sync with a central store, accepting slight inaccuracy.

Why atomicity matters: two servers both read "99 of 100 used", both allow, both write 100, and the client gets 101. `INCR` is atomic, so each request gets a distinct count.

```text
fixed window in Redis:
  key = "rl:{user}:{minute}"
  count = INCR key
  if count == 1: EXPIRE key 60
  allow if count <= limit
```

A token bucket needs read-compute-write, so it runs as one Lua script (Redis executes scripts atomically) storing `tokens` and `updated` in a hash.

Design choices for the shared store:

- **Fail open or fail closed?** If Redis is unreachable, most APIs allow traffic (fail open) rather than reject everyone; security-critical limits (login attempts) may fail closed.
- **Latency**: a Redis round trip per request adds ~0.5–1 ms; local buckets avoid it.
- **Hot keys**: one huge customer's counter is one hot Redis key; shard it or use local approximations.
- **Multi-region**: separate limits per region (simple, slightly generous) or asynchronous global sync.

## Designing the limiter as a system

In a "design a rate limiter" interview, cover:

1. **Requirements**: per-key limits, low added latency (< 1–2 ms), distributed, configurable rules, accurate enough, highly available.
2. **Rules**: stored in config (`{key: "api_key", endpoint: "/search", limit: 100, window: "1m"}`), cached in each limiter instance, hot-reloaded on change.
3. **Placement**: middleware in the gateway or a sidecar, calling a shared counter store.
4. **Algorithm**: token bucket or sliding window counter, with the trade-off stated.
5. **Storage**: Redis cluster with keys sharded by limit key; TTLs clean up idle keys.
6. **Failure behaviour**: fail open, with alerts.
7. **Observability**: count of rejected requests per rule and per client, to tune limits and spot abuse.

## Going deeper

- **Adaptive limits / load shedding**: instead of fixed numbers, reject more requests as latency or CPU rises (concurrency limits that adjust like TCP congestion control, e.g. AIMD).
- **Priority-aware shedding**: when overloaded, drop low-priority traffic (background sync, analytics) before user-facing requests.
- **Cost-based limits**: charge expensive endpoints more tokens than cheap ones (a search costs 10, a read costs 1); LLM APIs limit tokens per minute, not just requests.
- **Quotas vs rate limits**: quotas cap totals over long periods (10 000 calls per month for a billing plan) and are usually tracked in a database, not in a fast counter.

## In depth: distributed limiters that hold up

### Implementations in Redis

- **Fixed window**: `INCR key:{user}:{minute}` + `EXPIRE`. Cheap, but allows 2× bursts across window boundaries.
- **Sliding window counter**: weight the previous window's count by how much of it overlaps the current sliding window. Two counters per key, accurate within a few percent.
- **Sliding log**: a sorted set of timestamps; remove old ones, count, add. Exact but O(requests) memory.
- **Token bucket**: store `(tokens, last_refill)`; a Lua script refills lazily, checks and decrements atomically in one round trip.
- **GCRA** stores a single "theoretical arrival time" per key, giving token-bucket behaviour with one value.

```python
import time

class TokenBucket:
    def __init__(self, rate, capacity):
        self.rate, self.capacity = rate, capacity
        self.tokens, self.last = capacity, time.monotonic()

    def allow(self, cost=1):
        now = time.monotonic()
        self.tokens = min(self.capacity, self.tokens + (now - self.last) * self.rate)
        self.last = now
        if self.tokens >= cost:
            self.tokens -= cost
            return True
        return False
```

### Where to enforce

At the edge (CDN/WAF) for IP floods, at the API gateway for per-key quotas, and inside services for protecting expensive dependencies. Use several dimensions together: per user, per API key, per IP, per endpoint and global.

### Accuracy vs latency

A central Redis check adds a network round trip per request. Alternatives: local token buckets per node with the quota divided by node count, periodically synced; or batch "leases" of tokens from the central store. Both allow brief overshoot, which is usually fine for abuse protection but not for billing quotas.

### Failure policy

Decide upfront whether the limiter **fails open** (allow traffic when Redis is down; favours availability) or **fails closed** (reject; favours protection). Most public APIs fail open for normal endpoints and closed for expensive or abuse-prone ones like login and SMS sending.

### Beyond fixed quotas

**Adaptive concurrency limits** (TCP-style AIMD on in-flight requests, as in Netflix's concurrency-limits library) protect a service based on measured latency rather than a guessed rate. **Load shedding** drops low-priority traffic first when the server is saturated, independent of per-client quotas.

## Common mistakes

- Non-atomic read-then-write counters that let bursts through.
- Fixed windows for strict limits (2× burst at boundaries).
- Limiting only by IP: users behind one corporate NAT share an IP, and attackers rotate IPs.
- No `Retry-After`, so clients retry immediately and make overload worse.
- Rate limiting inside each server separately, so the effective limit grows with the number of servers.

## Interview tips

- Name the key, the algorithm, the store and the failure behaviour.
- Draw where the limiter sits (gateway middleware) and the call to Redis.
- Mention the fixed-window boundary problem and how the sliding counter fixes it.

## Recap

- Token bucket: bursts + average rate; the default.
- Fixed windows are cheap but leaky at boundaries; sliding windows fix that.
- Enforce atomically in a shared store; return 429 + Retry-After.
- Decide fail-open vs fail-closed per limit.
