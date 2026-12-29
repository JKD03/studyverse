## Can a client multiply its quota by switching servers?

A limit of ten requests per minute becomes thirty if three servers each keep their own independent count.

Decide which requests share a budget and where that budget lives. Checking and spending a token together keeps two simultaneous requests from using the last one twice.

## 0. What we're building

A distributed rate limiter for an API platform: a shared component that decides, for every incoming request, whether the caller is still within their allowance (say 100 requests per minute) and rejects the request with `429` if not. (The algorithms themselves are covered in the Rate limiting topic; this case study is about building it as a system.)

What makes it a *systems* problem rather than a coding exercise:

- Requests for the same user arrive at **hundreds of different servers**, so the count must be shared.
- It runs on **every request**, so it must add almost no latency and never become the bottleneck.
- It must keep working, or fail sensibly, when its own storage is slow or down.
- Rules change (new plans, new endpoints) without redeploying everything.

## 1. Requirements

**Functional**: limit requests per client key (user, API key, IP) per rule (e.g., 100 req/min on `/search`, 10 req/s burst); configurable rules; inform clients when limited.
**Non-functional**: adds < 5 ms latency; works across hundreds of API servers; highly available; accurate enough (small overshoot acceptable).

Clarify early: is it per user, per API key, per IP, or a combination? Are limits per endpoint? Is it a hard limit (security) or a soft fairness limit? Is a tiny overshoot acceptable? (Almost always yes for fairness; no for, say, SMS spend.)

## 2. Estimates

Say the platform serves 1 M requests/s at peak across 300 gateway servers, and each request checks 1–2 rules: ~2 M limiter checks/s. One Redis node handles very roughly 100 000+ simple operations/s, so a cluster of ~20–40 shards (with replicas) is needed for a central store. Each key needs only a few dozen bytes; even 50 M active keys fit in a few GB of memory.

## 3. Placement

```text
client → API gateway (rate limiter middleware) → services
                    │
                    └─ Redis cluster (shared counters / buckets)
          rules service → cached rules in each gateway
```

Middleware in the gateway keeps limiting out of every service. Rules are loaded from configuration and cached locally with periodic refresh.

| Placement | Pros | Cons |
|---|---|---|
| API gateway middleware | one place, before any expensive work | gateway must know about every rule |
| Sidecar per service | per-service rules, language-independent | more moving parts |
| Inside each service (library) | full business context | duplicated logic, easy to forget |
| Separate limiter service (RPC) | central, reusable | an extra network hop per request |

### Rules

```yaml
- id: search-per-key
  match: { path: "/v1/search", method: GET }
  key: api_key
  limit: { requests: 100, per: 60s, burst: 20 }
- id: login-per-ip
  match: { path: "/v1/login" }
  key: ip
  limit: { requests: 5, per: 900s }
  on_store_failure: deny
```

Rules live in a config store; gateways cache them and reload on change (push via pub/sub, or poll every few seconds). Each rule says what to match, how to build the key, the limit, and what to do if the counter store is unavailable.

## 4. Algorithm choice

Token bucket per `(rule, client_key)`: supports bursts and average rate with two numbers (tokens, last_refill). Sliding-window counter is a good alternative for strict per-minute quotas.

## 5. Atomic updates

Two gateways reading the same bucket then writing could both admit the last token. Run the whole check-and-update **atomically** in Redis with a Lua script:

```lua
-- KEYS[1] = bucket key; ARGV = capacity, refill_per_sec, now_ms
local b = redis.call('HMGET', KEYS[1], 'tokens', 'ts')
local cap, rate, now = tonumber(ARGV[1]), tonumber(ARGV[2]), tonumber(ARGV[3])
local tokens = tonumber(b[1]) or cap
local ts = tonumber(b[2]) or now
tokens = math.min(cap, tokens + (now - ts) / 1000 * rate)
local allowed = tokens >= 1
if allowed then tokens = tokens - 1 end
redis.call('HSET', KEYS[1], 'tokens', tokens, 'ts', now)
redis.call('PEXPIRE', KEYS[1], math.ceil(cap / rate * 1000) * 2)
return allowed and 1 or 0
```

Shard Redis by `client_key` so each bucket lives on one node.

Details that matter:

- **Whose clock?** Passing `now` from each gateway means clock skew between gateways slightly distorts refills. Using Redis's own `TIME` inside the script gives one clock.
- **Expiry**: `PEXPIRE` removes idle buckets, so memory tracks *active* clients, not all clients ever seen.
- **Key naming**: `rl:{rule_id}:{client_key}`; the braces-style hash tag (in Redis Cluster) can keep related keys on one shard if a rule needs several.

## 6. Responses

`429 Too Many Requests` with `Retry-After` and `RateLimit-*` headers. Log limited requests for abuse analysis.

Return remaining-quota headers on successful responses too, so clients can slow down before hitting the limit.

## 7. Failure handling

If Redis is unreachable:
- **Fail open** (allow) for general APIs — availability over protection.
- **Fail closed** (deny) for sensitive endpoints like login or payments.
Use a short timeout and a circuit breaker so a slow Redis doesn't slow every request. Optionally fall back to a local in-memory bucket per gateway (approximate).

Redis itself runs with replicas and automatic failover; a failover may reset some counters, which briefly lets a little extra traffic through. That's acceptable for fairness limits.

## 8. Scaling further

For extreme throughput, keep local buckets per gateway and sync deltas to Redis every ~100 ms, accepting small overshoot. Multi-region: limit per region or replicate counters asynchronously.

| Approach | Latency added | Accuracy | Complexity |
|---|---|---|---|
| Central Redis per request | ~0.5–1 ms | high | low |
| Local buckets + periodic sync | ~0 | approximate (overshoot ∝ sync interval × servers) | medium |
| Local only, limit ÷ number of servers | 0 | poor if load is uneven across servers | lowest |
| Per-region central stores | ~0.5–1 ms | per region; global limit approximate | medium |

**Hot keys**: one enormous customer can make their bucket a hot key on one Redis shard. Options: give that customer local buckets with periodic sync, split their limit across several sub-keys, or put them on a dedicated limiter shard.

## 9. Observability and operations

- Metrics: checks per second, allowed vs rejected per rule and per client tier, Redis latency and errors, fail-open events.
- Dashboards showing top limited clients help support teams answer "why am I getting 429s?".
- **Shadow mode**: deploy new rules as "log only" first, measure how many requests they *would* reject, then enforce.

## 10. Beyond fixed limits

- **Concurrency limits**: cap in-flight requests per client, not just rate; protects against slow, expensive requests.
- **Weighted costs**: expensive endpoints consume more tokens.
- **Adaptive load shedding**: when backends are overloaded, reject low-priority traffic first regardless of per-client limits.

## Trade-offs to state

Accuracy vs. latency (central vs. local counters), fail-open vs. fail-closed, memory per key (log vs. counters), a gateway middleware vs. a separate service.

## Interview checklist

- Requirements: key, limits, latency budget, acceptable overshoot.
- Placement in the gateway with rules cached locally.
- Token bucket (or sliding counter) in Redis, updated atomically with a script.
- 429 + Retry-After + remaining-quota headers.
- Fail-open vs fail-closed per rule; scaling with local buckets; hot keys.

## In depth: building the limiter as a service

### Architecture

```text
client → API gateway ──(check key, rule)──▶ limiter (sidecar or library)
                                               │ local token buckets
                                               └─ periodic sync / atomic Lua calls ─▶ Redis Cluster
rules service (config, cached locally) ─▶ limiter
```

- **Rules**: stored centrally ("free plan: 100 requests/min per API key on /search"), cached in each limiter, hot-reloaded.
- **State**: counters in a sharded Redis Cluster keyed by `rule:key:window`; one atomic Lua script per check.
- **Placement**: as a library or sidecar next to the gateway to avoid an extra network hop.

### Making checks cheap

- Batch: take 10 tokens locally at a time and spend them without asking Redis (small overshoot allowed).
- Shard hot keys: a giant customer's counter split into N sub-counters across shards.
- Short-circuit: if a key was rejected recently, reject locally until its window resets.

### Correctness details

- Use the store's clock (Redis `TIME`) rather than each server's clock to avoid skew between limiter nodes.
- Make check-and-decrement atomic; read-then-write in two calls lets concurrent requests overshoot.
- Set TTLs on every counter so idle keys disappear.

### Responses and client behaviour

Return 429 with `Retry-After` and `RateLimit-Limit/Remaining/Reset` headers. Document the limits. Well-behaved clients back off with jitter; abusive ones get escalated blocks at the WAF.

### Rolling out rules safely

Run new rules in **shadow mode** (log would-be rejections), review who'd be affected, notify customers, then enforce gradually. Keep per-rule dashboards of allowed and rejected requests and an emergency override to lift a rule.

### Multi-region

A truly global limit needs cross-region coordination on every request, which is slow. Usually each region enforces its share of the quota and regions rebalance shares every few seconds based on observed traffic.

