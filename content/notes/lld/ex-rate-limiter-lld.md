## Requirements (typical)

- `allow(key) → bool` for a client key.
- Multiple algorithms: token bucket and sliding window, chosen by configuration.
- Thread-safe for concurrent callers.
- Deterministic tests.
- Bounded memory for many keys.

## Design

```text
«interface» RateLimiter { boolean allow(String key); }
TokenBucketLimiter(capacity, refillPerSec, Clock)
SlidingWindowLimiter(limit, window, Clock)
«interface» Clock { long nowNanos(); }   ← SystemClock, FakeClock (tests)
RateLimiterFactory.from(config)
```

## Token bucket, thread-safe per key

```java
public final class TokenBucketLimiter implements RateLimiter {
    private static final class Bucket { double tokens; long last; }
    private final ConcurrentHashMap<String, Bucket> buckets = new ConcurrentHashMap<>();
    private final double capacity, refillPerNano;
    private final Clock clock;

    public TokenBucketLimiter(double capacity, double refillPerSec, Clock clock) {
        this.capacity = capacity;
        this.refillPerNano = refillPerSec / 1_000_000_000.0;
        this.clock = clock;
    }

    @Override public boolean allow(String key) {
        Bucket b = buckets.computeIfAbsent(key, k -> {
            Bucket nb = new Bucket(); nb.tokens = capacity; nb.last = clock.nowNanos(); return nb;
        });
        synchronized (b) {                         // per-key lock: keys don't contend
            long now = clock.nowNanos();
            b.tokens = Math.min(capacity, b.tokens + (now - b.last) * refillPerNano);
            b.last = now;
            if (b.tokens >= 1) { b.tokens -= 1; return true; }
            return false;
        }
    }
}
```

## Sliding window log

Keep a deque of timestamps per key; drop those older than `now − window`; allow if `size < limit`. Accurate, memory proportional to the limit.

## Memory bounds

Evict idle buckets (last access older than a few windows) with a periodic sweeper or an LRU/size-bounded cache (Caffeine in Java).

## Tests with a fake clock

```python
def test_bucket_refills():
    clock = FakeClock(0)
    rl = TokenBucket(capacity=2, rate_per_sec=1, clock=clock)
    assert rl.allow("a") and rl.allow("a")
    assert not rl.allow("a")
    clock.advance(seconds=1)
    assert rl.allow("a")
```

Also: different keys are independent; concurrent calls never allow more than capacity within an instant.

## Discussion points

Lock granularity (per key vs. global), floating-point drift, distributed version (see HLD case study), and how to expose `remaining` and `retryAfter` for HTTP headers.
