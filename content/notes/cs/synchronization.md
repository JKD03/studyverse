## Race conditions

A race occurs when correctness depends on the interleaving of threads accessing shared data, at least one writing. `count += 1` is load → add → store; two threads can both load 5 and both store 6.

The code that touches shared state is the **critical section**. A correct solution provides **mutual exclusion**, **progress**, and **bounded waiting**.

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

## Semaphores

An integer counter with atomic `wait()` (P, decrement or block at zero) and `signal()` (V, increment and wake a waiter).

- **Counting semaphore**: limit concurrency to N (connection pool slots).
- **Binary semaphore**: 0/1 signalling; no ownership, so any thread may signal — useful for ordering ("thread B runs after A").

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

## Producer–consumer (bounded buffer)

```text
empty = Semaphore(N), full = Semaphore(0), mutex = Lock()
producer: empty.wait(); with mutex: put(); full.signal()
consumer: full.wait();  with mutex: take(); empty.signal()
```

In practice use a library `BlockingQueue` / `queue.Queue`.

## Read-write locks and atomics

- **RW locks**: many readers or one writer — read-heavy data.
- **Atomics / CAS**: lock-free counters and flags (`compare_and_swap(expected, new)`).

## Recap

- Races come from unsynchronised read-modify-write.
- Mutex = exclusive with ownership; semaphore = counter/signal; condition variable = wait for a predicate in a loop.
- Prefer high-level primitives (blocking queues, executors) in real code.
