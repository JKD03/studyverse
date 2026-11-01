## Where concurrency bites in LLD

Any object shared by multiple threads with mutable state: parking spot allocation, seat booking, rate limiter buckets, inventory counts, caches. The classic bug is **check-then-act**:

```java
if (spot.isFree()) {          // thread A and B both see true
    spot.occupy(vehicle);     // both occupy the same spot
}
```

## Tools, from simplest to most specialised

1. **Avoid shared mutable state** — immutable value objects, confine state to one thread, or pass messages.
2. **Synchronised blocks / mutexes** — make check-then-act atomic.
3. **Atomic variables** — `AtomicInteger`, `compareAndSet` for counters and flags.
4. **Concurrent collections** — `ConcurrentHashMap.computeIfAbsent`, `BlockingQueue`.
5. **Read-write locks** — many readers, few writers.

```java
public final class Spot {
    private final AtomicReference<Vehicle> occupant = new AtomicReference<>();
    public boolean tryOccupy(Vehicle v) {
        return occupant.compareAndSet(null, v);     // exactly one thread wins
    }
    public void release() { occupant.set(null); }
}
```

```python
import threading

class Counter:
    def __init__(self):
        self._value = 0
        self._lock = threading.Lock()

    def increment(self):
        with self._lock:          # read-modify-write is now atomic
            self._value += 1
            return self._value
```

## Producer–consumer

A bounded `BlockingQueue` decouples producers from consumers and applies back-pressure when full — the backbone of notification dispatchers, loggers and job runners.

## Deadlocks

Four conditions: mutual exclusion, hold-and-wait, no preemption, circular wait. Break one — most practically, **acquire locks in a consistent global order** (e.g., by account id) and keep critical sections short. Use `tryLock` with timeouts where appropriate.

## Granularity

- One global lock: simple, but serialises everything.
- Per-object locks (per spot, per account): more parallelism, risk of deadlock when locking several.
- Lock striping: hash keys into N locks — a middle ground.

## Testing concurrent code

Inject executors and clocks; run many threads against the component and assert invariants (no spot assigned twice, counter equals the number of increments). Thread sanitizers and stress loops catch races that unit tests miss.

## Recap

- Find shared mutable state and check-then-act sequences.
- Prefer immutability; then atomics/locks; then concurrent collections.
- Order locks to avoid deadlocks; keep critical sections small.
