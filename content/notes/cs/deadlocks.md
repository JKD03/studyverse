## Definition

A set of threads is deadlocked when each waits for a resource held by another in the set, so none can proceed.

## Coffman conditions (all four are necessary)

1. **Mutual exclusion** — resources can't be shared.
2. **Hold and wait** — a thread holds one resource while waiting for another.
3. **No preemption** — resources can't be forcibly taken.
4. **Circular wait** — a cycle of threads each waiting on the next.

Break any one and deadlock is impossible.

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

- **Acquire all at once** (breaks hold-and-wait): `std::scoped_lock(m1, m2)` locks multiple mutexes deadlock-free.
- **Try-lock with timeout and back-off** (adds preemption): release held locks if the second can't be acquired.
- **Avoid nested locks** and keep critical sections small; don't call unknown code (callbacks) while holding a lock.

## Avoidance: Banker's algorithm

Grant a request only if the system stays in a **safe state** (some order lets every process finish). Requires knowing maximum demands in advance — rare outside textbooks, but a common exam/interview question.

## Detection and recovery

Build a **wait-for graph**; a cycle means deadlock. Recover by aborting a victim or rolling it back. Databases do exactly this: they detect deadlocks between transactions and abort one, expecting the client to retry.

## Related failures

- **Livelock**: threads keep reacting to each other (both back off and retry in lockstep) without progress. Fix with randomised back-off.
- **Starvation**: a thread never gets a resource because others are always preferred. Fix with fair locks or aging.

## The dining philosophers

Five philosophers, five forks; each needs both neighbours' forks. Naive "pick left then right" can deadlock. Solutions: one philosopher picks right first (ordering), allow at most four to sit (a semaphore of 4), or acquire both atomically.

## Recap

- Four conditions; break one.
- Lock ordering is the everyday fix; try-lock with back-off is the fallback.
- Databases detect and abort; your code must retry.
