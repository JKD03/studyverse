## Can two requests spend the same token?

One token is left. Two callers ask if they may proceed and both see it. Checking and deducting in separate methods lets both through.

Expose one operation that returns a decision and spends the token together. Supply a clock so tests can advance time without sleeping.

## The problem in plain words

Implement a rate limiter **class** (or small library) that application code calls before doing work: `if limiter.allow(user_id): handle(request) else: reject()`. It must support at least two algorithms, work correctly when many threads call it at once, keep memory bounded when there are millions of keys, and be testable without waiting in real time.

This is the in-process, object-level version of the problem. The algorithms are explained in the HLD Rate limiting topic, and the distributed (Redis-backed) version in the HLD case study. Here the focus is on interfaces, thread safety and testability.

What a strong answer shows:

- A small `RateLimiter` interface with interchangeable implementations (**Strategy**), created from configuration (**Factory**).
- An injected **Clock**, so tests control time.
- Correct, fine-grained **locking** (per key, not one global lock).
- **Bounded memory** through eviction of idle keys.

## Requirements (typical)

- `allow(key) → bool` for a client key.
- Multiple algorithms: token bucket and sliding window, chosen by configuration.
- Thread-safe for concurrent callers.
- Deterministic tests.
- Bounded memory for many keys.

Possible extras to ask about: `allow(key, cost)` for weighted requests; returning *how long until* the next request will be allowed (for a `Retry-After` header); different limits per key (plans).

## Design

```text
«interface» RateLimiter { boolean allow(String key); }
TokenBucketLimiter(capacity, refillPerSec, Clock)
SlidingWindowLimiter(limit, window, Clock)
«interface» Clock { long nowNanos(); }   ← SystemClock, FakeClock (tests)
RateLimiterFactory.from(config)
```

A richer result type is useful if the caller needs headers:

```java
public record Decision(boolean allowed, long remaining, long retryAfterMillis) {}
public interface RateLimiter { Decision tryAcquire(String key); }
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

```python
import threading, time

class TokenBucket:
    def __init__(self, capacity, rate_per_sec, clock=time.monotonic):
        self.capacity, self.rate, self.clock = capacity, rate_per_sec, clock
        self._buckets = {}                         # key → [tokens, last]
        self._buckets_lock = threading.Lock()      # protects the dict itself
        self._key_locks = {}

    def _bucket(self, key):
        with self._buckets_lock:
            if key not in self._buckets:
                self._buckets[key] = [self.capacity, self.clock()]
                self._key_locks[key] = threading.Lock()
            return self._buckets[key], self._key_locks[key]

    def allow(self, key):
        b, lock = self._bucket(key)
        with lock:                                 # per-key critical section
            now = self.clock()
            b[0] = min(self.capacity, b[0] + (now - b[1]) * self.rate)
            b[1] = now
            if b[0] >= 1:
                b[0] -= 1
                return True
            return False
```

```cpp
class TokenBucketLimiter {
public:
    TokenBucketLimiter(double capacity, double perSec, std::function<double()> nowSeconds)
        : capacity_(capacity), rate_(perSec), now_(std::move(nowSeconds)) {}

    bool allow(const std::string& key) {
        Bucket* b;
        {
            std::lock_guard<std::mutex> g(mapMu_);
            auto [it, inserted] = buckets_.try_emplace(key);
            if (inserted) { it->second.tokens = capacity_; it->second.last = now_(); }
            b = &it->second;                              // unordered_map nodes are stable
        }
        std::lock_guard<std::mutex> g(b->mu);
        double now = now_();
        b->tokens = std::min(capacity_, b->tokens + (now - b->last) * rate_);
        b->last = now;
        if (b->tokens >= 1) { b->tokens -= 1; return true; }
        return false;
    }
private:
    struct Bucket { std::mutex mu; double tokens = 0; double last = 0; };
    double capacity_, rate_;
    std::function<double()> now_;
    std::mutex mapMu_;
    std::unordered_map<std::string, Bucket> buckets_;
};
```

Why a lock *per key*: with one global lock, every request for every user waits on every other user. Per-key locks let unrelated keys proceed in parallel; only requests for the same key serialise, which is exactly the set that must.

**Monotonic clocks**: use `System.nanoTime()` / `time.monotonic()` / `steady_clock`, never wall-clock time, which can jump backwards when the system clock is adjusted and would "refill" or "drain" buckets incorrectly.

## Sliding window log

Keep a deque of timestamps per key; drop those older than `now − window`; allow if `size < limit`. Accurate, memory proportional to the limit.

```python
from collections import deque

class SlidingWindowLog:
    def __init__(self, limit, window_sec, clock=time.monotonic):
        self.limit, self.window, self.clock = limit, window_sec, clock
        self._logs = defaultdict(deque)
        self._lock = threading.Lock()              # simple; per-key locks as above for scale

    def allow(self, key):
        now = self.clock()
        with self._lock:
            log = self._logs[key]
            while log and log[0] <= now - self.window:
                log.popleft()                      # forget requests outside the window
            if len(log) < self.limit:
                log.append(now)
                return True
            return False
```

## Sliding window counter

Two counters per key (current and previous window) give a close approximation with O(1) memory:

```python
def allow(self, key):
    now = self.clock()
    window_start = now - (now % self.window)
    st = self._state[key]                         # [window_start, current_count, previous_count]
    if st[0] != window_start:
        st[2] = st[1] if window_start - st[0] == self.window else 0   # slide or reset
        st[0], st[1] = window_start, 0
    elapsed = (now - window_start) / self.window
    estimate = st[1] + st[2] * (1 - elapsed)
    if estimate < self.limit:
        st[1] += 1
        return True
    return False
```

## Choosing the algorithm from configuration

```java
public final class RateLimiterFactory {
    public static RateLimiter from(LimiterConfig c, Clock clock) {
        return switch (c.algorithm()) {
            case TOKEN_BUCKET -> new TokenBucketLimiter(c.capacity(), c.refillPerSecond(), clock);
            case SLIDING_LOG -> new SlidingWindowLogLimiter(c.limit(), c.window(), clock);
            case SLIDING_COUNTER -> new SlidingWindowCounterLimiter(c.limit(), c.window(), clock);
        };
    }
}
```

Callers depend only on `RateLimiter`; switching algorithms is a configuration change.

**Per-key limits**: a `CompositeLimiter` can look up each key's plan (free: 10/min, pro: 1 000/min) and delegate to a limiter for that plan.

## Memory bounds

Evict idle buckets (last access older than a few windows) with a periodic sweeper or an LRU/size-bounded cache (Caffeine in Java).

Note the subtlety: evicting a bucket is the same as giving that key a full bucket again. That's harmless for a token bucket if the key has been idle long enough to refill completely anyway, which is why "idle for longer than capacity / rate" is a safe eviction rule.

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

```python
def test_concurrent_callers_never_exceed_capacity():
    clock = FakeClock(0)                          # time frozen: no refills during the test
    rl = TokenBucket(capacity=50, rate_per_sec=1, clock=clock)
    allowed = []
    def hit():
        allowed.append(rl.allow("k"))
    threads = [threading.Thread(target=hit) for _ in range(200)]
    for t in threads: t.start()
    for t in threads: t.join()
    assert sum(allowed) == 50
```

A `FakeClock` is a tiny class whose `now()` returns a number the test controls. It turns time-dependent behaviour into ordinary, instant, repeatable tests.

## Discussion points

Lock granularity (per key vs. global), floating-point drift, distributed version (see HLD case study), and how to expose `remaining` and `retryAfter` for HTTP headers.

- **Floating point**: tokens as doubles accumulate tiny errors; storing integer "millitokens" or computing tokens from timestamps avoids drift.
- **Retry-after** for a token bucket: `(1 − tokens) / rate` seconds.
- **Going distributed**: replace the in-memory map with a shared store and do the read-update atomically there (a Redis Lua script); keep the same `RateLimiter` interface so callers don't change.

## In depth: an in-process rate limiter walkthrough

### API

`allow(key: str, cost: int = 1) -> bool`, with pluggable algorithms behind a `RateLimiter` interface and an injectable clock.

### Implementation with per-key locking

```python
import threading, time
from collections import deque

class SlidingLogLimiter:
    def __init__(self, limit, window_s, clock=time.monotonic):
        self.limit, self.window, self.clock = limit, window_s, clock
        self._logs = {}
        self._locks = {}
        self._global = threading.Lock()

    def _lock_for(self, key):
        with self._global:                       # short global lock just to create per-key state
            if key not in self._locks:
                self._locks[key] = threading.Lock()
                self._logs[key] = deque()
            return self._locks[key]

    def allow(self, key):
        lock = self._lock_for(key)
        with lock:
            now, log = self.clock(), self._logs[key]
            while log and log[0] <= now - self.window:
                log.popleft()
            if len(log) < self.limit:
                log.append(now)
                return True
            return False
```

### Trade-offs to discuss

- **Token bucket**: O(1) memory per key, allows bursts up to capacity; usually the best default.
- **Sliding log**: exact, but memory grows with the limit.
- **Fixed window**: simplest, with boundary bursts.
- **Lock granularity**: one global lock is correct but contended; per-key locks (or lock striping over N locks) scale better.
- **Memory**: evict idle keys with a TTL sweep or an LRU bound, or memory grows with every IP ever seen.
- **Time**: use a monotonic clock so wall-clock adjustments can't grant or steal tokens.

### Extending

Decorators (`@rate_limited(key=lambda req: req.user_id)`), multiple rules per key (reject if any is exceeded), and returning retry-after information instead of a bare boolean.

## Common mistakes

- One global lock around everything.
- Using wall-clock time.
- No eviction, so memory grows with every key ever seen.
- Tests that `sleep()` for real, making them slow and flaky.
- `check` then `consume` as two separate synchronised calls (a race between them).

## Recap

- One interface, several algorithms, chosen by a factory from config.
- Per-key locking; monotonic, injected clocks.
- Evict idle keys safely to bound memory.
- Fake clocks make the tests instant and deterministic.
