## Concurrency vs. parallelism

- **Concurrency**: structuring a program as independently progressing tasks (may interleave on one core).
- **Parallelism**: tasks literally running at the same time on multiple cores.

## Models

| Model | Good for | Examples |
|---|---|---|
| Thread pools + futures | CPU work, blocking libraries | Java `ExecutorService`, C++ `std::async`, Python `concurrent.futures` |
| Event loop / async-await | many concurrent I/O operations | Node.js, Python `asyncio`, Rust tokio |
| Green/virtual threads | blocking-style code at massive scale | Go goroutines, Java virtual threads |
| Actors / message passing | isolated state, distribution | Erlang/Akka |
| Processes | CPU parallelism in Python, isolation | `multiprocessing` |

## Memory visibility

CPUs and compilers reorder and cache memory operations. Without synchronisation, one thread's write may never be seen by another, or be seen out of order. Synchronisation primitives (locks, `volatile`/atomics, thread joins) create **happens-before** relationships that guarantee visibility.

```java
private volatile boolean running = true;   // visibility for a simple flag
// For compound actions (check-then-act), volatile is NOT enough: use locks or atomics.
```

## Language notes

- **Python**: the GIL lets only one thread execute Python bytecode at a time; threads help I/O-bound work, processes help CPU-bound work.
- **Java**: `java.util.concurrent` (executors, `ConcurrentHashMap`, `CompletableFuture`, latches, semaphores); virtual threads for I/O-heavy servers.
- **C++**: `std::thread`, `std::mutex`, `std::condition_variable`, `std::atomic`, and the memory model's orderings.

## Coordination primitives you'll use

- **CountDownLatch / Event**: wait until N things happen.
- **Barrier**: N threads wait for each other at a point.
- **Semaphore**: limit concurrency or signal order.
- **Futures/promises**: a value available later; compose instead of blocking.

## Classic exercise: print in order

```python
from threading import Event

class Foo:
    def __init__(self):
        self.first_done, self.second_done = Event(), Event()
    def first(self, print_first):
        print_first(); self.first_done.set()
    def second(self, print_second):
        self.first_done.wait(); print_second(); self.second_done.set()
    def third(self, print_third):
        self.second_done.wait(); print_third()
```

## Pitfalls

- Shared mutable state without synchronisation.
- Blocking calls inside an event loop (freezes everything).
- Unbounded queues/thread creation under load.
- Forgetting timeouts and cancellation.

## Recap

- Pick the model by workload: CPU → threads/processes; I/O → async or green threads.
- Visibility requires happens-before via synchronisation.
- Use high-level coordination primitives; avoid blocking the event loop.
