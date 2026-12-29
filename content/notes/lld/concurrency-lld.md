## Why are two threads given the same job?

Both workers check that a queue has one job before either removes it. The answer becomes stale between the check and the action.

Offer one operation that takes a job if it exists. Keeping that decision inside the queue makes it possible to enforce the rule for every caller.

## The basics

**Concurrency** means several things are in progress at the same time: many web requests handled by a server, several threads updating a cache, multiple kiosks selling tickets. When those activities share **mutable state** (data that can change), their steps can interleave in ways that produce wrong results, even though each piece of code looks correct on its own.

The simplest example is incrementing a counter. `count += 1` is really three steps: read, add, write.

```text
count = 5
Thread A: read 5
Thread B: read 5
Thread A: write 6
Thread B: write 6          ← two increments, but count is 6, not 7
```

That's a **race condition**: the result depends on the timing of threads. Races are nasty because they're intermittent: the code passes tests a thousand times and fails in production under load.

Vocabulary:

| Term | Meaning |
|---|---|
| Thread | an independent sequence of execution sharing memory with others in the process |
| Critical section | code that touches shared state and must not interleave with other threads doing the same |
| Atomic | happens all at once from other threads' point of view |
| Mutex / lock | lets only one thread into a critical section at a time |
| Thread-safe | correct no matter how threads interleave |
| Deadlock | threads wait on each other forever |

(The CS track covers how the operating system runs threads; this topic is about designing classes that stay correct when used concurrently.)

## Where concurrency bites in LLD

Any object shared by multiple threads with mutable state: parking spot allocation, seat booking, rate limiter buckets, inventory counts, caches. The classic bug is **check-then-act**:

```java
if (spot.isFree()) {          // thread A and B both see true
    spot.occupy(vehicle);     // both occupy the same spot
}
```

The fix is never "check more carefully". The check and the act must happen as **one atomic step**: inside one lock, or as one compare-and-set operation, or as one conditional database update.

Other common shapes of the same bug:

- **Read-modify-write**: `balance = balance - amount` from two threads.
- **Lazy initialisation**: `if (instance == null) instance = new X()` creates two instances.
- **Iterating while another thread modifies a collection**: crashes or skipped items.
- **Compound operations on thread-safe collections**: `if (!map.containsKey(k)) map.put(k, v)` is still a race even on a concurrent map; use `putIfAbsent`/`computeIfAbsent`.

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

```cpp
#include <atomic>
#include <mutex>

class Counter {
public:
    long increment() { return ++value_; }          // std::atomic makes ++ a single atomic step
private:
    std::atomic<long> value_{0};
};

class Account {
public:
    bool withdraw(long cents) {
        std::lock_guard<std::mutex> guard(mu_);    // released automatically at scope exit
        if (cents > balance_) return false;        // check …
        balance_ -= cents;                         // … and act, atomically together
        return true;
    }
private:
    std::mutex mu_;
    long balance_ = 0;
};
```

**Compare-and-set (CAS)**: "set this to the new value only if it still holds the value I expect". It's a single hardware instruction, so it needs no lock. If it fails, someone else changed the value first; you retry or give up. Atomics are built on it.

**Python note**: the global interpreter lock (GIL) in CPython makes some single operations atomic, but `x += 1` and check-then-act sequences still race between threads. Use locks.

### Immutability: the easiest concurrency tool

An object that can't change can be shared by any number of threads with no locking. Make value objects (money, coordinates, configuration, tickets once issued) immutable, and make "changes" return a new object. Many concurrency bugs disappear simply because there's nothing left to race on.

## Designing thread-safe classes

1. **Find the shared mutable state** (fields read and written by more than one thread).
2. **Find the invariants** that involve it ("a spot has at most one vehicle", "sum of balances is constant").
3. **Guard every access** to that state with the same lock (or make it atomic), and make each invariant-preserving operation a single critical section.
4. **Don't let references escape**: returning the internal list lets callers modify it unguarded; return a copy or an unmodifiable view.
5. **Document** whether a class is thread-safe and which lock protects what.

### Example: booking seats

```java
public final class Show {
    private final Map<SeatId, BookingId> booked = new HashMap<>();
    private final Object lock = new Object();

    public BookingId book(UserId user, Set<SeatId> seats) {
        synchronized (lock) {                               // check all + book all, atomically
            for (SeatId s : seats)
                if (booked.containsKey(s)) throw new SeatTakenException(s);
            BookingId id = BookingId.next();
            for (SeatId s : seats) booked.put(s, id);
            return id;
        }
    }
}
```

All-or-nothing: either every requested seat is booked, or none are. In a real system the same guarantee comes from a database transaction or a conditional update (`UPDATE seats SET booking_id = ? WHERE id IN (…) AND booking_id IS NULL`, and check the row count).

## Producer–consumer

A bounded `BlockingQueue` decouples producers from consumers and applies back-pressure when full — the backbone of notification dispatchers, loggers and job runners.

```python
import queue, threading

jobs = queue.Queue(maxsize=1000)       # bounded: producers block when it's full

def worker():
    while True:
        job = jobs.get()               # blocks until a job is available
        if job is None:
            break                      # sentinel: shut down
        try:
            handle(job)
        finally:
            jobs.task_done()

threads = [threading.Thread(target=worker, daemon=True) for _ in range(4)]
for t in threads:
    t.start()
```

```java
BlockingQueue<Job> jobs = new ArrayBlockingQueue<>(1000);
ExecutorService pool = Executors.newFixedThreadPool(4);
for (int i = 0; i < 4; i++) {
    pool.submit(() -> {
        while (!Thread.currentThread().isInterrupted()) {
            handle(jobs.take());       // blocks until a job is available
        }
        return null;
    });
}
```

**Thread pools** (executors) reuse a fixed number of threads instead of creating one per task, which bounds resource use. Size them by the work: CPU-bound work ≈ number of cores; I/O-bound work can use more, since threads spend most of their time waiting.

## Deadlocks

Four conditions: mutual exclusion, hold-and-wait, no preemption, circular wait. Break one — most practically, **acquire locks in a consistent global order** (e.g., by account id) and keep critical sections short. Use `tryLock` with timeouts where appropriate.

```java
void transfer(Account a, Account b, long cents) {
    Account first = a.id() < b.id() ? a : b;       // always lock the lower id first
    Account second = first == a ? b : a;
    synchronized (first) {
        synchronized (second) {
            a.withdraw(cents);
            b.deposit(cents);
        }
    }
}
```

Without the ordering, `transfer(A, B)` and `transfer(B, A)` running together can each lock one account and wait forever for the other.

Related failures: **livelock** (threads keep reacting to each other and make no progress) and **starvation** (one thread never gets the lock). Fair locks and backoff with randomness help.

## Granularity

- One global lock: simple, but serialises everything.
- Per-object locks (per spot, per account): more parallelism, risk of deadlock when locking several.
- Lock striping: hash keys into N locks — a middle ground.

Rule of thumb: start coarse and correct; refine only where profiling shows contention. Never do slow work (network calls, disk I/O) while holding a lock.

## Higher-level tools

| Tool | Use |
|---|---|
| `ConcurrentHashMap` / `computeIfAbsent` | thread-safe maps with atomic compound operations |
| `CountDownLatch` | wait until N tasks have finished |
| `Semaphore` | limit concurrent access to N (e.g. 10 simultaneous API calls) |
| `ReadWriteLock` | many concurrent readers, exclusive writers |
| `CompletableFuture` / `async`/`await` | compose asynchronous operations without blocking threads |
| Actors / single-threaded event loops | each piece of state owned by one thread; communicate by messages |

## Testing concurrent code

Inject executors and clocks; run many threads against the component and assert invariants (no spot assigned twice, counter equals the number of increments). Thread sanitizers and stress loops catch races that unit tests miss.

```python
def test_no_spot_is_assigned_twice():
    lot = ParkingLot(spots=10)
    results = []
    def park():
        results.append(lot.try_park(Car()))
    threads = [threading.Thread(target=park) for _ in range(100)]
    for t in threads: t.start()
    for t in threads: t.join()
    assigned = [r for r in results if r is not None]
    assert len(assigned) == 10 and len(set(assigned)) == 10
```

## In depth: thread-safe designs

### Choose the simplest safe strategy

1. **Don't share**: confine state to one thread, or pass messages through queues.
2. **Share immutable data**: no synchronisation needed.
3. **Use thread-safe building blocks**: concurrent maps, atomic counters, blocking queues.
4. **Lock**: protect compound invariants with a lock, keeping critical sections short.

### Check-then-act races

`if seat not in booked: booked[seat] = user` is two steps; two threads can both pass the check. Make the compound action atomic: a lock around both, a `putIfAbsent`/`setdefault`-style atomic operation, or a database unique constraint.

```python
import threading

class SeatMap:
    def __init__(self, seats):
        self._owner = {s: None for s in seats}
        self._lock = threading.Lock()

    def book(self, seat, user):
        with self._lock:                         # check and set as one step
            if self._owner[seat] is not None:
                return False
            self._owner[seat] = user
            return True

    def book_many(self, seats, user):
        with self._lock:                         # all-or-nothing for a group
            if any(self._owner[s] is not None for s in seats):
                return False
            for s in seats:
                self._owner[s] = user
            return True
```

For fine-grained locking (one lock per seat), acquire multiple locks in a **fixed global order** (sorted seat IDs) to avoid deadlock.

### Producer–consumer

A bounded `queue.Queue` / `BlockingQueue` decouples producers from consumers and provides backpressure: `put` blocks when full, `get` blocks when empty. Shut down with a poison pill per consumer or a cancellation flag plus timeouts.

### Thread pools and futures

Submit tasks to an executor sized for the workload (CPU-bound: about the number of cores; I/O-bound: more), collect futures, and handle exceptions from each. Never block a pool thread waiting for another task in the same small pool (pool-induced deadlock).

### Common LLD concurrency problems

Print in order, FooBar alternately, H2O, dining philosophers, bounded blocking queue, thread-safe LRU cache, rate limiter, web crawler with a worker pool, ticket booking, bank transfers. Each tests the same ideas: atomic compound operations, ordering with conditions or semaphores, and avoiding deadlock.

### Testing concurrent code

Stress tests with many threads and randomised timing, deterministic schedulers where available, race detectors (Go's `-race`, ThreadSanitizer), and invariants checked at the end (total money conserved, no seat double-booked).

## Common mistakes

- Making the check thread-safe and the act thread-safe separately, but not the pair.
- Holding a lock while calling out to code you don't control (callbacks, network).
- Different code paths guarding the same field with different locks.
- `volatile`/atomics used for compound updates that need a lock.
- Starting a thread per task with no bound.

## Interview tips

- When the problem has shared resources (spots, seats, inventory), say "this is check-then-act; I'll make allocation atomic" before you're asked.
- Name the mechanism (lock, CAS, conditional update) and its scope.
- Mention that in a multi-server system the atomicity moves to the database or a distributed lock.

## Recap

- Find shared mutable state and check-then-act sequences.
- Prefer immutability; then atomics/locks; then concurrent collections.
- Order locks to avoid deadlocks; keep critical sections small.
- Bounded queues and thread pools for producer–consumer work.
