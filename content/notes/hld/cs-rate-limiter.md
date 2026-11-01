## 1. Requirements

**Functional**: limit requests per client key (user, API key, IP) per rule (e.g., 100 req/min on `/search`, 10 req/s burst); configurable rules; inform clients when limited.
**Non-functional**: adds < 5 ms latency; works across hundreds of API servers; highly available; accurate enough (small overshoot acceptable).

## 2. Placement

```text
client → API gateway (rate limiter middleware) → services
                    │
                    └─ Redis cluster (shared counters / buckets)
          rules service → cached rules in each gateway
```

Middleware in the gateway keeps limiting out of every service. Rules are loaded from configuration and cached locally with periodic refresh.

## 3. Algorithm choice

Token bucket per `(rule, client_key)`: supports bursts and average rate with two numbers (tokens, last_refill). Sliding-window counter is a good alternative for strict per-minute quotas.

## 4. Atomic updates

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

## 5. Responses

`429 Too Many Requests` with `Retry-After` and `RateLimit-*` headers. Log limited requests for abuse analysis.

## 6. Failure handling

If Redis is unreachable:
- **Fail open** (allow) for general APIs — availability over protection.
- **Fail closed** (deny) for sensitive endpoints like login or payments.
Use a short timeout and a circuit breaker so a slow Redis doesn't slow every request. Optionally fall back to a local in-memory bucket per gateway (approximate).

## 7. Scaling further

For extreme throughput, keep local buckets per gateway and sync deltas to Redis every ~100 ms, accepting small overshoot. Multi-region: limit per region or replicate counters asynchronously.

## Trade-offs to state

Accuracy vs. latency (central vs. local counters), fail-open vs. fail-closed, memory per key (log vs. counters).
