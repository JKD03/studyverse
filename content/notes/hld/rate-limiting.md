## Why

Rate limiting protects services from abuse and overload, enforces fair use between tenants, and controls cost. It's applied per user, per API key, per IP, or per endpoint.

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

**Leaky bucket** — requests enter a queue drained at a constant rate. Smooths output; adds latency.

**Fixed window counter** — count requests per calendar window (e.g., per minute). Cheap, but allows up to 2× the limit straddling a boundary.

**Sliding window log** — store timestamps of recent requests; precise but memory-hungry.

**Sliding window counter** — weight the previous window's count by overlap: `current + previous × (1 − elapsed/window)`. A good accuracy/memory balance.

## Where to enforce

- At the **edge / API gateway** for coarse protection.
- In the **service** for business rules (e.g., 5 password resets per hour).
- Client-side throttling helps but is never sufficient.

## Responding

Return **429 Too Many Requests** with `Retry-After` and optionally `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` headers. Make limits documented and predictable.

## Distributed limits

With many servers, counters must be shared (Redis). Use **atomic** operations — `INCR` with `EXPIRE`, or a Lua script implementing token bucket — to avoid race conditions. For very high throughput, keep local token buckets and periodically sync with a central store, accepting slight inaccuracy.

## Recap

- Token bucket: bursts + average rate; the default.
- Fixed windows are cheap but leaky at boundaries; sliding windows fix that.
- Enforce atomically in a shared store; return 429 + Retry-After.
