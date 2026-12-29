## Why do two increments sometimes add just one?

Two workers read 10, each calculates 11, and both store 11. One completed increment vanishes.

Protect the whole read, change and write sequence, or use a single atomic increment. Protecting only the final write still leaves the stale reads.

## The basics

When several threads share data, their steps interleave unpredictably: the scheduler can pause a thread between any two instructions. **Synchronisation** means coordinating threads so that shared data stays correct and threads wait for each other only when they must.

There are two different needs:

1. **Mutual exclusion**: "only one thread at a time may do this" (update a balance, modify a list).
2. **Ordering / signalling**: "this thread must wait until that one has done something" (a consumer waits until a producer adds an item).

The OS and language runtimes provide primitives for both: **mutexes** (locks), **semaphores**, **condition variables**, **read-write locks** and **atomic operations**. Most bugs come from using none, using the wrong one, or holding one too long.

A quick illustration of why it's needed:

```text
shared: tickets_left = 1
Thread A: if tickets_left > 0:        Thread B: if tickets_left > 0:
              (paused here)                         tickets_left -= 1   → 0, sells ticket
              tickets_left -= 1   → −1, sells ticket too
```

Both checks passed before either update happened: the classic check-then-act race.

## Race conditions

A race occurs when correctness depends on the interleaving of threads accessing shared data, at least one writing. `count += 1` is load → add → store; two threads can both load 5 and both store 6.

The code that touches shared state is the **critical section**. A correct solution provides **mutual exclusion**, **progress**, and **bounded waiting**.

- **Mutual exclusion**: at most one thread in the critical section at a time.
- **Progress**: if nobody is in the critical section, a thread that wants to enter isn't blocked forever by threads that don't.
- **Bounded waiting**: a waiting thread gets in after a bounded number of other entries (no starvation).

Classic software-only solutions (Peterson's algorithm for two threads) exist, but on modern CPUs they need memory barriers to work; real systems use hardware atomic instructions (test-and-set, compare-and-swap) to build locks.

## Mutex (lock)

Only one thread holds it; others block. The holder must release it (ownership).

```python
lock = threading.Lock()
with lock:
    balance -= amount
```

```cpp
std::mutex m;
{
    std::lock_guard<std::mutex> guard(m);   // RAII unlock
    balance -= amount;
}
```

```java
private final Object lock = new Object();
synchronized (lock) { balance -= amount; }
```

**Spinlocks** busy-wait instead of sleeping — good only for very short critical sections on multicore systems.

Why spinning can be better: putting a thread to sleep and waking it costs a context switch (microseconds). If the lock will be free in a few nanoseconds, spinning is cheaper. On a single core, spinning is pointless (the holder can't run while you spin), so kernels and runtimes use **adaptive** locks: spin briefly, then sleep.

**Reentrant (recursive) locks** let the thread that holds a lock acquire it again (Java's `synchronized`, `ReentrantLock`, Python's `RLock`); a plain `Lock` would deadlock against itself.

Always release locks on every path, including errors; `with`, `lock_guard` and `synchronized` do this automatically, and `try/finally` does it for explicit locks.

## Semaphores

An integer counter with atomic `wait()` (P, decrement or block at zero) and `signal()` (V, increment and wake a waiter).

- **Counting semaphore**: limit concurrency to N (connection pool slots).
- **Binary semaphore**: 0/1 signalling; no ownership, so any thread may signal — useful for ordering ("thread B runs after A").

```python
import threading

db_slots = threading.Semaphore(10)        # at most 10 concurrent queries

def query(sql):
    with db_slots:                        # wait() on entry, signal() on exit
        return run(sql)

done = threading.Semaphore(0)             # ordering: B waits for A
def a():
    setup()
    done.release()                        # signal
def b():
    done.acquire()                        # wait until A has signalled
    use_setup()
```

**Mutex vs binary semaphore**: a mutex has an **owner** (only the thread that locked it may unlock it) and is for mutual exclusion; a semaphore has no owner and is mainly for signalling and counting resources.

## Condition variables and monitors

Wait for a **condition** while releasing the lock atomically; another thread signals after changing state. Always wait in a loop (spurious wakeups, stolen conditions):

```python
cond = threading.Condition()

def take():
    with cond:
        while not queue:
            cond.wait()
        return queue.pop(0)

def put(item):
    with cond:
        queue.append(item)
        cond.notify()
```

A **monitor** bundles a lock with condition variables (Java's `synchronized` + `wait/notify`).

Why "atomically release the lock and sleep" matters: if a thread released the lock and *then* went to sleep, a producer could add an item and notify in between, and the consumer would sleep forever having missed the signal (a **lost wakeup**). `wait()` does both as one step and reacquires the lock before returning.

Why a `while` loop and not `if`: a woken thread isn't guaranteed the condition still holds. Another consumer may have taken the item first, or the wakeup may be spurious. Re-check every time.

`notify()` wakes one waiter; `notify_all()` wakes all. Use `notify_all` when waiters wait for different conditions on the same variable.

## Producer–consumer (bounded buffer)

```text
empty = Semaphore(N), full = Semaphore(0), mutex = Lock()
producer: empty.wait(); with mutex: put(); full.signal()
consumer: full.wait();  with mutex: take(); empty.signal()
```

In practice use a library `BlockingQueue` / `queue.Queue`.

`empty` counts free slots, `full` counts filled ones, and the mutex protects the buffer itself. Order matters: waiting on `empty` *inside* the mutex would deadlock (a producer would sleep holding the lock the consumer needs).

## Classic problems

- **Readers–writers**: many readers may read at once, but writers need exclusive access. Naive solutions starve writers (or readers); read-write locks with fairness policies solve it.
- **Dining philosophers**: five philosophers, five forks, each needs two forks to eat. Everyone picking up the left fork first deadlocks. Fixes: a global order (always pick up the lower-numbered fork first), allowing at most four to try, or picking up both forks atomically.
- **Sleeping barber**: a coordination problem about waiting rooms and wakeups, solved with semaphores.

These exist to illustrate deadlock, starvation and lost wakeups; interviewers like the dining philosophers ordering fix.

## Read-write locks and atomics

- **RW locks**: many readers or one writer — read-heavy data.
- **Atomics / CAS**: lock-free counters and flags (`compare_and_swap(expected, new)`).

```text
compare_and_swap(addr, expected, new):    (one indivisible hardware instruction)
    if *addr == expected: *addr = new; return true
    else: return false

lock-free increment:
    loop:
        old = counter
        if compare_and_swap(&counter, old, old + 1): break   # retry if someone changed it
```

In Java, atomics and read-write locks come ready-made:

```java
AtomicLong hits = new AtomicLong();
hits.incrementAndGet();                         // no lock

ReadWriteLock rw = new ReentrantReadWriteLock();
rw.readLock().lock();  try { return cache.get(k); } finally { rw.readLock().unlock(); }
```

**ABA problem**: a CAS sees value A, another thread changes it to B and back to A, and the CAS succeeds although the state changed in between. Version counters (tagged pointers) fix it in lock-free data structures.

## Memory visibility

On multicore CPUs, a write by one thread isn't necessarily visible to another immediately: values sit in caches and both compilers and CPUs reorder instructions. Synchronisation primitives also act as **memory barriers**: everything written before a lock is released is visible to the next thread that acquires it. In Java, `volatile` guarantees visibility (not atomicity of compound operations); in C++, `std::atomic` with memory orders.

## Choosing a primitive

| Need | Use |
|---|---|
| Protect shared data | mutex (or a monitor) |
| Limit to N concurrent users of a resource | counting semaphore |
| Wait until some condition becomes true | condition variable (in a loop) |
| Many readers, few writers | read-write lock |
| A single counter or flag | atomic variable |
| Hand work between threads | a blocking queue |
| Wait for N tasks to finish | latch / barrier / `join` |

## In depth: building correct synchronisation

### From hardware up

Atomic instructions (compare-and-swap, fetch-and-add, load-linked/store-conditional) plus **memory barriers** are the foundation. Mutexes are built from an atomic flag plus a way to sleep: Linux **futexes** stay entirely in user space when uncontended and only enter the kernel to sleep or wake waiters.

### Condition variables, the right way

A condition variable lets a thread sleep until a predicate *might* be true. Always wait in a loop (spurious wakeups, and another thread may have consumed the item first), and change the predicate while holding the lock:

```python
import threading
from collections import deque

class BoundedQueue:
    def __init__(self, capacity):
        self.items, self.capacity = deque(), capacity
        self.lock = threading.Lock()
        self.not_empty = threading.Condition(self.lock)
        self.not_full = threading.Condition(self.lock)

    def put(self, x):
        with self.not_full:
            while len(self.items) >= self.capacity:
                self.not_full.wait()
            self.items.append(x)
            self.not_empty.notify()

    def get(self):
        with self.not_empty:
            while not self.items:
                self.not_empty.wait()
            x = self.items.popleft()
            self.not_full.notify()
            return x
```

### Semaphores

A counting semaphore limits concurrent access to N (connection slots, rate limits); a binary semaphore can signal between threads (unlike a mutex, any thread may release it). Classic exercises: ordering threads (Print in Order), alternating output (Print FooBar Alternately), and building H₂O molecules with barriers.

### Readers–writers

Shared/exclusive locks let many readers proceed together. Reader-preferring locks can starve writers; writer-preferring ones block new readers once a writer waits. Copy-on-write snapshots and RCU (read-copy-update, used in the Linux kernel) make reads lock-free by publishing new versions atomically.

### Lock-free structures

Built on CAS loops: read the current value, compute the new one, CAS; retry on failure. They avoid blocking but face the **ABA problem** (fix with version tags) and memory reclamation challenges (hazard pointers, epoch-based reclamation). Use well-tested library implementations (`ConcurrentLinkedQueue`, `AtomicLong`, Go channels) rather than writing your own.

### Memory models

Without synchronisation, compilers and CPUs reorder reads and writes, and other threads may see stale values. Language memory models (Java's happens-before, C++ `std::atomic` orderings) define when writes become visible: unlocking a mutex happens-before the next lock of it; a `volatile`/atomic write happens-before subsequent reads of it.

## Common mistakes

- Waiting on a condition with `if` instead of `while`.
- Holding a lock while doing I/O or calling unknown code.
- Forgetting to release a lock on an error path.
- Using a semaphore as a mutex and having the wrong thread release it.
- Assuming a write is visible to other threads without any synchronisation.

## Interview tips

- Explain mutex vs semaphore in terms of ownership and purpose.
- Write the bounded-buffer solution and justify the order of waits.
- For dining philosophers, give the lock-ordering fix and say which deadlock condition it breaks.

## Recap

- Races come from unsynchronised read-modify-write.
- Mutex = exclusive with ownership; semaphore = counter/signal; condition variable = wait for a predicate in a loop.
- CAS-based atomics for simple lock-free counters; beware ABA.
- Prefer high-level primitives (blocking queues, executors) in real code.
