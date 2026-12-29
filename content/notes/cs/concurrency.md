## How can a single worker serve two customers?

One customer waits for a file download while another needs a quick answer. Blocking until the download finishes wastes time the worker could use.

Let the first task pause while it waits and resume it when the file arrives. Overlapping work can help even with a single CPU.

## The basics

Programs often need to do many things at once: a web server handles thousands of requests, a mobile app downloads images while staying responsive, a data pipeline processes files on every core. **Concurrent programming** is the set of techniques for structuring that work so it's fast *and* correct.

The two main reasons to go concurrent:

1. **Waiting (I/O-bound work)**: most of a request's time is spent waiting on the network, a database or a disk. While one task waits, others can make progress, so a single machine can serve many users.
2. **Computing (CPU-bound work)**: splitting heavy computation across cores finishes it sooner.

Different models suit each, and choosing the wrong one is the most common performance mistake: threads for a CPU-heavy Python loop, or blocking calls inside an async server.

```text
I/O-bound request timeline (one task):   [cpu 2ms][ wait for DB 40ms ][cpu 1ms][ wait for API 60ms ][cpu 2ms]
→ the CPU is idle ~95% of the time; run many such tasks concurrently

CPU-bound job (one task):                [ cpu 4 000 ms ]
→ only more cores (parallelism) make it faster
```

## Concurrency vs. parallelism

- **Concurrency**: structuring a program as independently progressing tasks (may interleave on one core).
- **Parallelism**: tasks literally running at the same time on multiple cores.

Rob Pike's phrasing: concurrency is about *dealing with* lots of things at once; parallelism is about *doing* lots of things at once. A concurrent design can run in parallel if the hardware and runtime allow.

## Models

| Model | Good for | Examples |
|---|---|---|
| Thread pools + futures | CPU work, blocking libraries | Java `ExecutorService`, C++ `std::async`, Python `concurrent.futures` |
| Event loop / async-await | many concurrent I/O operations | Node.js, Python `asyncio`, Rust tokio |
| Green/virtual threads | blocking-style code at massive scale | Go goroutines, Java virtual threads |
| Actors / message passing | isolated state, distribution | Erlang/Akka |
| Processes | CPU parallelism in Python, isolation | `multiprocessing` |

### Thread pools and futures

```python
from concurrent.futures import ThreadPoolExecutor, ProcessPoolExecutor

# I/O-bound: fetch 50 URLs with 10 threads
with ThreadPoolExecutor(max_workers=10) as pool:
    pages = list(pool.map(fetch, urls))

# CPU-bound in Python: use processes to get around the GIL
with ProcessPoolExecutor() as pool:            # defaults to one worker per core
    results = list(pool.map(heavy_compute, chunks))
```

```java
ExecutorService pool = Executors.newFixedThreadPool(10);
List<Future<String>> futures = urls.stream().map(u -> pool.submit(() -> fetch(u))).toList();
for (Future<String> f : futures) pages.add(f.get(5, TimeUnit.SECONDS));   // wait with a timeout
pool.shutdown();
```

```cpp
std::vector<std::future<std::string>> futures;
for (const auto& u : urls) futures.push_back(std::async(std::launch::async, fetch, u));
for (auto& f : futures) pages.push_back(f.get());
```

A **future** (promise) is a placeholder for a result that will exist later. You can wait on it, attach callbacks, or combine several (`CompletableFuture.allOf`, `asyncio.gather`).

### Async / await on an event loop

One thread runs an **event loop** that juggles many tasks. When a task hits an `await` on I/O, it yields, and the loop runs another task until the I/O completes.

```python
import asyncio, aiohttp

async def fetch(session, url):
    async with session.get(url) as resp:       # yields while waiting for the network
        return await resp.text()

async def main(urls):
    async with aiohttp.ClientSession() as session:
        return await asyncio.gather(*(fetch(session, u) for u in urls))   # all run concurrently

pages = asyncio.run(main(urls))
```

Thousands of open connections cost only a few KB each. The catch: anything **blocking** (a CPU-heavy loop, `time.sleep`, a synchronous database driver) freezes every task on the loop. Offload such work to a thread or process pool (`asyncio.to_thread`, `run_in_executor`).

### Green / virtual threads

Go's goroutines and Java's virtual threads let you write plain blocking code (`resp = http.get(url)`) while the runtime parks the lightweight thread during I/O and runs others on a few OS threads. You get async's scalability without coloured `async`/`await` functions throughout the codebase.

### Actors and message passing

Each actor owns its state privately and processes messages from its mailbox one at a time, so there's no shared memory to lock. Erlang/Elixir build fault-tolerant telecoms and chat systems this way; Go's motto "share memory by communicating" expresses the same idea with channels.

```text
Go-style pipeline with channels:
producer ──ch1──▶ parser workers ×4 ──ch2──▶ writer
(each stage owns its data; channels hand items over; no locks in user code)
```

## Memory visibility

CPUs and compilers reorder and cache memory operations. Without synchronisation, one thread's write may never be seen by another, or be seen out of order. Synchronisation primitives (locks, `volatile`/atomics, thread joins) create **happens-before** relationships that guarantee visibility.

```java
private volatile boolean running = true;   // visibility for a simple flag
// For compound actions (check-then-act), volatile is NOT enough: use locks or atomics.
```

Happens-before edges you get for free: releasing a lock → a later acquire of the same lock; writing a `volatile` → a later read of it; `Thread.start()` → actions in the started thread; a thread's actions → another thread's successful `join()` on it; submitting a task → its execution in an executor.

## Language notes

- **Python**: the GIL lets only one thread execute Python bytecode at a time; threads help I/O-bound work, processes help CPU-bound work.
- **Java**: `java.util.concurrent` (executors, `ConcurrentHashMap`, `CompletableFuture`, latches, semaphores); virtual threads for I/O-heavy servers.
- **C++**: `std::thread`, `std::mutex`, `std::condition_variable`, `std::atomic`, and the memory model's orderings.
- **JavaScript**: single-threaded event loop; `Promise`/`async`/`await` for I/O; Web Workers / worker threads for CPU work.
- **Go**: goroutines and channels; `sync.WaitGroup`, `sync.Mutex`; the race detector (`go test -race`).

## Coordination primitives you'll use

- **CountDownLatch / Event**: wait until N things happen.
- **Barrier**: N threads wait for each other at a point.
- **Semaphore**: limit concurrency or signal order.
- **Futures/promises**: a value available later; compose instead of blocking.

```python
sem = asyncio.Semaphore(20)                 # at most 20 requests in flight

async def polite_fetch(session, url):
    async with sem:
        return await fetch(session, url)
```

Bounding concurrency matters: firing 10 000 requests at once can exhaust sockets, overload the remote server, or get you rate-limited.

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

Variations (print FooBar alternately, print zero-even-odd, building H₂O molecules) all reduce to "each thread waits for a signal, does its step, then signals the next": events, semaphores or condition variables.

## Cancellation and timeouts

Every concurrent operation needs a way to stop: a timeout on each network call, cancellation when the user navigates away, and shutdown that lets in-flight work finish. Futures support `cancel()`; asyncio tasks support `task.cancel()` and `asyncio.timeout()`; Go uses `context.Context` passed through every call.

## Testing and debugging concurrent code

- Run stress tests with many threads and assert invariants.
- Use race detectors (Go `-race`, ThreadSanitizer for C/C++) and deterministic schedulers or fake clocks where possible.
- Log with thread/task ids; capture thread dumps when something hangs.

## Pitfalls

- Shared mutable state without synchronisation.
- Blocking calls inside an event loop (freezes everything).
- Unbounded queues/thread creation under load.
- Forgetting timeouts and cancellation.
- Mixing models carelessly (calling blocking database drivers from async code).

## Going deeper

- **Amdahl's law**: if a fraction s of the work is serial, the maximum speed-up on any number of cores is 1/s. With 10% serial work, 100 cores give less than 10×.
- **Structured concurrency** (Python `TaskGroup`, Java `StructuredTaskScope`, Kotlin scopes) ties child tasks to a parent's lifetime, so failures and cancellations propagate and no task leaks.
- **Reactive streams** (RxJava, Reactor) model asynchronous data flows with back-pressure.

## In depth: choosing a concurrency model

### Workload first

- **CPU-bound**: parallelism across cores (processes in Python, threads elsewhere). More threads than cores just adds switching.
- **I/O-bound**: concurrency without many threads: async I/O, event loops, or cheap green threads, because work is mostly waiting.
- **Mixed**: an async front end with a bounded worker pool for CPU-heavy steps.

### Amdahl and Gustafson

Amdahl: with a fraction p parallelisable, speedup on n cores is `1 / ((1 − p) + p / n)`, capped at `1 / (1 − p)`. Even 5% serial work limits you to 20×. Gustafson notes that bigger problems often have larger parallel parts, so scaled speedup can grow with n. Contention, synchronisation and memory bandwidth reduce real speedups further.

### Async I/O in Python

```python
import asyncio

async def fetch(session_id, delay):
    await asyncio.sleep(delay)             # stands in for a network call
    return f"{session_id} done"

async def main():
    sem = asyncio.Semaphore(10)            # bound concurrency
    async def guarded(i):
        async with sem:
            return await asyncio.wait_for(fetch(i, 0.1), timeout=2)
    results = await asyncio.gather(*(guarded(i) for i in range(100)), return_exceptions=True)
    return results

# asyncio.run(main())
```

Never call blocking functions inside a coroutine; use `asyncio.to_thread` or an executor. Bound concurrency with semaphores so you don't open 10 000 connections at once.

### Structured concurrency and cancellation

Child tasks should not outlive their parent scope (Python `TaskGroup`, Kotlin coroutine scopes, Java's structured concurrency): if one fails, siblings are cancelled and the error propagates. Cancellation must be cooperative and clean up resources.

### Message passing vs shared memory

Go channels and actors (Erlang, Akka) pass ownership of data between tasks, avoiding most locks; shared memory with locks is faster for some workloads but easier to get wrong. Either way, bound your queues to get backpressure.

### Performance pitfalls

False sharing (independent variables on one cache line), lock convoys, thundering herds on wakeups, and oversubscription. Profile with lock contention tools and per-thread CPU views before adding more threads.

### Practice

LeetCode concurrency problems: Print in Order, Print FooBar Alternately, Print Zero Even Odd, Building H2O, Fizz Buzz Multithreaded, The Dining Philosophers, Design Bounded Blocking Queue, Web Crawler Multithreaded.

## Recap

- Pick the model by workload: CPU → threads/processes; I/O → async or green threads.
- Visibility requires happens-before via synchronisation.
- Bound concurrency; time out and cancel.
- Use high-level coordination primitives; avoid blocking the event loop.
