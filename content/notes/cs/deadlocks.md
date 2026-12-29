## Why does a healthy server stop making progress?

One transfer locks account A and waits for B. Another locks B and waits for A. Neither can reach the step that releases its lock.

Require both transfers to lock accounts in the same order. Drawing the waiting cycle makes it easier to see which rule would break it.

## The basics

A **deadlock** is a standstill: two or more threads (or processes, or database transactions) each wait for something another one holds, so none of them can ever continue. Nothing crashes and no error appears; the program just stops making progress.

The everyday picture is a four-way junction where every car has pulled halfway in and is waiting for the car on its right to move. Each car holds a piece of the junction and waits for another piece. Nobody can move unless someone backs out.

In code it usually looks like two locks taken in opposite orders:

```text
Thread 1: lock(A) … lock(B)        Thread 2: lock(B) … lock(A)

t1: Thread 1 locks A
t2: Thread 2 locks B
t3: Thread 1 tries B → waits for Thread 2
t4: Thread 2 tries A → waits for Thread 1      ← both wait forever
```

The bug only appears when the timing lines up, so a program can run fine for weeks and then hang under load.

## Definition

A set of threads is deadlocked when each waits for a resource held by another in the set, so none can proceed.

"Resources" are anything that can be held exclusively: locks, database rows, file handles, a limited pool of connections, even memory.

## Coffman conditions (all four are necessary)

1. **Mutual exclusion** — resources can't be shared.
2. **Hold and wait** — a thread holds one resource while waiting for another.
3. **No preemption** — resources can't be forcibly taken.
4. **Circular wait** — a cycle of threads each waiting on the next.

Break any one and deadlock is impossible.

The four strategies for dealing with deadlocks follow from that:

| Strategy | Idea | Used where |
|---|---|---|
| Prevention | design so one condition can never hold | application code (lock ordering) |
| Avoidance | grant requests only if the system stays safe | textbooks; some specialised systems |
| Detection and recovery | let it happen, find cycles, break them | databases |
| Ignore it | assume it's rare; restart if needed | many general-purpose OSes ("ostrich algorithm") |

## Prevention in practice

- **Lock ordering** (breaks circular wait): always acquire locks in a global order, e.g., by account id.

```python
def transfer(a, b, amount):
    first, second = (a, b) if a.id < b.id else (b, a)
    with first.lock:
        with second.lock:
            a.balance -= amount
            b.balance += amount
```

```java
void transfer(Account a, Account b, long amount) {
    Account first = a.id() < b.id() ? a : b, second = first == a ? b : a;
    synchronized (first) {
        synchronized (second) {
            a.withdraw(amount);
            b.deposit(amount);
        }
    }
}
```

```cpp
void transfer(Account& a, Account& b, long amount) {
    std::scoped_lock lock(a.mu, b.mu);      // locks both without deadlock, whatever the order
    a.balance -= amount;
    b.balance += amount;
}
```

- **Acquire all at once** (breaks hold-and-wait): `std::scoped_lock(m1, m2)` locks multiple mutexes deadlock-free.
- **Try-lock with timeout and back-off** (adds preemption): release held locks if the second can't be acquired.
- **Avoid nested locks** and keep critical sections small; don't call unknown code (callbacks) while holding a lock.

```python
import random, time

def lock_both(l1, l2):
    while True:
        l1.acquire()
        if l2.acquire(timeout=0.01):
            return                                  # got both
        l1.release()                                # give back what we hold (preemption)
        time.sleep(random.uniform(0, 0.005))        # random back-off avoids livelock
```

Which condition each technique breaks:

| Technique | Condition broken |
|---|---|
| Global lock order | circular wait |
| Acquire all locks at once (or one coarse lock) | hold and wait |
| Try-lock + release on failure | no preemption |
| Lock-free data structures, immutable data | mutual exclusion |

## Avoidance: Banker's algorithm

Grant a request only if the system stays in a **safe state** (some order lets every process finish). Requires knowing maximum demands in advance — rare outside textbooks, but a common exam/interview question.

### Worked example

One resource type, 12 units in total.

```text
process   max need   allocated   still needs
P0        10         5           5
P1         4         2           2
P2         9         2           7
available = 12 − (5 + 2 + 2) = 3
```

Is this safe? Look for a process whose remaining need ≤ available:

```text
available 3  → P1 needs 2 ✓ → P1 finishes, releases 2 → available 5
available 5  → P0 needs 5 ✓ → P0 finishes, releases 5 → available 10
available 10 → P2 needs 7 ✓ → P2 finishes
safe sequence: P1, P0, P2  → the state is safe
```

Now suppose P2 asks for 1 more unit. Pretend to grant it (available 2, P2 still needs 6) and re-check: P1 (needs 2) can finish → available 4; P0 needs 5 > 4 and P2 needs 6 > 4. No order lets everyone finish: **unsafe**, so the request is refused (P2 waits). An unsafe state isn't a deadlock yet, but it *could* lead to one.

With several resource types, "needs ≤ available" is checked per type (vectors), but the procedure is the same.

## Detection and recovery

Build a **wait-for graph**; a cycle means deadlock. Recover by aborting a victim or rolling it back. Databases do exactly this: they detect deadlocks between transactions and abort one, expecting the client to retry.

```text
wait-for graph: an edge T1 → T2 means "T1 waits for a lock T2 holds"
T1 → T2 → T3 → T1   ← cycle: deadlock; abort one of them (often the youngest or cheapest)
```

**Resource-allocation graphs** show both processes and resources; with single-instance resources, a cycle means deadlock; with multi-instance resources, a cycle means deadlock is *possible*.

Choosing a victim: least work done, fewest locks held, lowest priority, or youngest. Repeatedly picking the same victim causes starvation; databases mitigate it by considering how often a transaction has been aborted.

## Related failures

- **Livelock**: threads keep reacting to each other (both back off and retry in lockstep) without progress. Fix with randomised back-off.
- **Starvation**: a thread never gets a resource because others are always preferred. Fix with fair locks or aging.

| | Threads blocked? | Progress? | Typical fix |
|---|---|---|---|
| Deadlock | yes, waiting forever | none | lock ordering, timeouts, detection |
| Livelock | no, busy retrying | none | randomised back-off |
| Starvation | some wait indefinitely | others progress | fairness, aging |

## The dining philosophers

Five philosophers, five forks; each needs both neighbours' forks. Naive "pick left then right" can deadlock. Solutions: one philosopher picks right first (ordering), allow at most four to sit (a semaphore of 4), or acquire both atomically.

```python
forks = [threading.Lock() for _ in range(5)]

def philosopher(i):
    left, right = i, (i + 1) % 5
    first, second = min(left, right), max(left, right)   # global order: lower fork first
    while True:
        think()
        with forks[first]:
            with forks[second]:
                eat()
```

Philosopher 4 needs forks 4 and 0, so with ordering they pick up fork 0 first, which breaks the cycle.

## Deadlocks in real systems

- **Databases**: transactions updating rows in different orders (see the DB Locking topic); the database detects the cycle and aborts one with a "deadlock detected" error. Retry it.
- **Thread pools**: a task submits a subtask to the same bounded pool and waits for it; if every worker is doing that, nobody is left to run subtasks (**thread-starvation deadlock**). Use separate pools or non-blocking composition (futures).
- **Async code**: blocking on an async result from inside the event loop that must produce it.
- **Distributed systems**: services waiting on each other's locks or quotas; use timeouts on every call so waits can't be infinite.

**Diagnosing a hang**: take a thread dump (`jstack` for Java, `py-spy dump` for Python, `gdb` for native code). Look for threads `BLOCKED` waiting for locks held by each other; the JVM even reports "Found one Java-level deadlock".

## In depth: preventing deadlocks in real code

### Mapping the four conditions to fixes

| Condition | Break it by |
| --- | --- |
| Mutual exclusion | sharing immutable data or using lock-free structures |
| Hold and wait | acquiring all locks at once, or releasing before waiting |
| No preemption | `tryLock` with timeout, releasing held locks and retrying |
| Circular wait | a global lock order (by ID, address or rank) |

Lock ordering is the most common practical fix:

```python
import threading

class Account:
    def __init__(self, id_, balance):
        self.id, self.balance, self.lock = id_, balance, threading.Lock()

def transfer(a, b, amount):
    first, second = (a, b) if a.id < b.id else (b, a)   # global order by id
    with first.lock:
        with second.lock:
            if a.balance < amount:
                raise ValueError("insufficient funds")
            a.balance -= amount
            b.balance += amount
```

### Avoidance with the banker's algorithm

The system knows each process's maximum need and grants a request only if a safe sequence still exists in which every process can finish. It's elegant but impractical for most software (maximum needs aren't known); it appears in OS courses and some resource managers.

### Detection and recovery

Databases build a wait-for graph and abort a victim when they find a cycle; the application retries. JVM thread dumps (`jstack`) report Java-level deadlocks directly; for native code, `gdb` backtraces of all threads show who holds what.

### Deadlocks you'll meet outside textbooks

- Two services calling each other synchronously with bounded thread pools (distributed deadlock).
- A thread pool where tasks wait for other tasks submitted to the same full pool.
- Calling user callbacks while holding a lock (the callback takes another lock).
- Database transactions updating the same rows in different orders.
- `async` code that blocks on a future from the same event loop thread.

### Livelock and starvation

Livelock: threads keep reacting to each other (both back off and retry at the same moment); add randomised backoff. Starvation: a thread never gets the resource; use fair locks or queues, and aging for priorities.

## Common mistakes

- Taking the same pair of locks in different orders in different functions.
- Holding a lock while calling code that might take other locks (callbacks, listeners, logging handlers).
- Waiting without a timeout anywhere a cycle is possible.
- Confusing an unsafe state with a deadlock in Banker's problems.

## Interview tips

- List the four Coffman conditions and immediately say which one your fix breaks.
- For Banker's questions, show the "need" table and the safe sequence step by step.
- Mention that databases detect deadlocks and that clients must retry.

## Recap

- Four conditions; break one.
- Lock ordering is the everyday fix; try-lock with back-off is the fallback.
- Banker's algorithm keeps the system in a safe state; detection finds cycles in a wait-for graph.
- Databases detect and abort; your code must retry.
