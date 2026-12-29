## Which part of a slow request deserves attention?

A request takes two seconds. Formatting takes ten milliseconds and a database call takes 1.8 seconds. Even perfect formatting barely changes the wait.

Measure where the time goes first. Optimize the expensive step and repeat the same measurement to see whether the user gained anything.

## The basics

**Performance work** is making software faster or cheaper: lower latency for users, more throughput per server, less memory, smaller bills. **Profiling** is measuring where a program actually spends its time and memory, so you optimise the part that matters.

The reason profiling comes first: programs usually spend most of their time in a small fraction of their code, and that fraction is rarely where you'd guess. A function you suspect may account for 2% of runtime, while 70% goes to JSON serialisation, a regex compiled in a loop, or waiting on one database query. Optimising the wrong 2% wastes effort and adds complexity for nothing.

Two kinds of slowness need different tools:

| Kind | The program is… | Found with |
|---|---|---|
| **CPU-bound** | busy computing | CPU profilers, flame graphs |
| **Wait-bound** (I/O, locks) | idle, waiting on a database, network, disk or lock | distributed traces, wall-clock profilers, database stats |

A web request that takes 800 ms with 20 ms of CPU is a waiting problem: a CPU profiler will show almost nothing. Check which kind you have before choosing a tool.

## Measure first

Intuition about performance is wrong surprisingly often. Define the goal (e.g., "p95 of `/search` under 200 ms at 500 RPS"), measure the current state, find the bottleneck, change one thing, measure again.

The loop:

```text
1. goal:        p95 of /search < 200 ms at 500 requests/s
2. baseline:    load test → p95 = 640 ms
3. locate:      traces → 480 ms of each request is one SQL query
4. hypothesis:  missing composite index on (tenant_id, created_at)
5. change one thing: add the index
6. re-measure:  p95 = 150 ms → goal met; stop (or pick the next bottleneck)
```

"Stop when the goal is met" matters: performance work has no natural end, and every optimisation costs readability.

**Amdahl's law** keeps priorities honest: if a part takes 10% of the time, making it infinitely fast saves at most 10%. Always attack the largest slice first.

## Kinds of profiling

- **CPU profiling** (sampling): where is time spent? Tools: `perf`, async-profiler/JFR (JVM), py-spy/cProfile (Python), Chrome DevTools Performance (frontend), pprof (Go).
- **Memory profiling**: what is allocated and retained? Heap snapshots, allocation profilers, `tracemalloc`.
- **I/O and wait analysis**: time blocked on DB, network, locks — traces and wall-clock profilers reveal it; CPU profilers alone won't.

**Sampling vs instrumenting profilers**: a sampling profiler peeks at the call stack many times per second (low overhead, safe even in production); an instrumenting profiler records every function call (exact counts, but slows the program and distorts timings of tiny functions).

```bash
# Python: sample a running process without restarting it, and write a flame graph
py-spy record -o profile.svg --pid 12345

# Python: profile a script deterministically and sort by cumulative time
python -m cProfile -s cumulative app.py | head -30

# JVM: 60 s of CPU samples with async-profiler, as a flame graph
./profiler.sh -d 60 -f cpu.html <pid>

# Linux, any native program
perf record -g ./server && perf report
```

Reading cProfile output:

```text
cProfile output (excerpt)
   ncalls  tottime  cumtime  filename:lineno(function)
        1    0.001    4.812  app.py:10(main)
     5000    0.034    4.310  report.py:22(build_row)
     5000    3.980    3.980  {method 'loads' of 'json' …}     ← 83% of the run: parsing JSON per row
```

`tottime` is time in the function itself; `cumtime` includes everything it called. Large `tottime` marks a hot function; large `cumtime` with small `tottime` means look at its callees.

## Reading a flame graph

```text
x-axis: share of samples (wider = more time)      y-axis: call stack depth
[            main            ]
[   handle_request    ][ gc ]
[ parse ][ query_db ]
```

Look for wide plateaus — functions with large self-time — and unexpected frames (JSON serialization, regex compilation, logging).

Reading rules:

- **Width** is proportional to time (samples); the left-to-right order is alphabetical, not chronological.
- A frame's **self time** is the part of its width not covered by children above it.
- Start from the widest frames near the top that have little above them: that's where the CPU actually burns.
- Surprising frames are the best clues: `logging.format`, `re.compile`, `copy.deepcopy`, GC, string concatenation.

## Benchmarks and load tests

- **Micro-benchmarks** need a harness (JMH, Google Benchmark, pytest-benchmark) to handle warm-up, JIT and dead-code elimination; use realistic inputs.
- **Load tests** (k6, Locust, Gatling) measure the whole system: ramp traffic, watch latency percentiles, error rates and resource saturation, find the knee where latency explodes.

```python
# timeit for quick comparisons in Python (runs many iterations, reports the best)
import timeit
timeit.timeit("''.join(parts)", setup="parts = ['x'] * 10_000", number=1_000)
```

A whole-system load test with k6:

```javascript
// k6 load test: ramp to 200 virtual users and assert latency
import http from "k6/http";
export const options = {
  stages: [{ duration: "2m", target: 200 }, { duration: "5m", target: 200 }],
  thresholds: { http_req_duration: ["p(95)<200"], http_req_failed: ["rate<0.01"] },
};
export default function () { http.get("https://staging.example.com/search?q=shoes"); }
```

Pitfalls of benchmarking: measuring cold start instead of steady state (or vice versa without meaning to), inputs far smaller than production, a compiler optimising the benchmark away, noisy shared machines, and comparing single runs. Repeat runs and look at the distribution.

**The latency knee**: as load increases, latency stays flat, then rises sharply once a resource saturates (queues form). Run systems below the knee with headroom; the load test tells you where it is.

## Frequent wins

| Finding | Fix |
|---|---|
| Accidental O(n²) (nested lookups) | hash maps, sorting, better algorithm |
| N+1 database queries | batch or join |
| Missing index | composite index matching the query |
| Repeated expensive computation | cache/memoise |
| Large payloads | pagination, compression, field selection |
| Excessive allocation | reuse buffers, avoid boxing, stream data |
| Blocking I/O in an event loop | offload to worker threads or use async clients |
| Lock contention | shorter critical sections, sharded locks |
| Sequential independent calls | run them concurrently |
| Work done per request that could be done once | precompute at startup or build time |

An accidental O(n²), concretely:

```python
# Before: `in` on a list inside a loop → O(n × m)
active = [u for u in users if u.id in banned_ids_list]

# After: build a set once → O(n + m)
banned = set(banned_ids_list)
active = [u for u in users if u.id in banned]
```

With 100 000 users and 50 000 banned ids, that's ~5 × 10⁹ comparisons versus ~150 000 operations.

## Frontend specifics

Core Web Vitals (LCP, INP, CLS), bundle size (code-split heavy modules like 3D libraries), image formats and sizes, avoiding layout thrash, and long tasks on the main thread.

| Metric | Measures | Good |
|---|---|---|
| LCP (Largest Contentful Paint) | how fast the main content appears | < 2.5 s |
| INP (Interaction to Next Paint) | how fast the page responds to input | < 200 ms |
| CLS (Cumulative Layout Shift) | how much the layout jumps | < 0.1 |

Common fixes: serve images in modern formats at the right size with lazy loading, split JavaScript so each page ships only what it needs, avoid long tasks (> 50 ms) on the main thread, and reserve space for images and ads so the page doesn't jump. Chrome DevTools' Performance and Lighthouse panels profile all of this; field data (real users) beats lab data.

## Performance in production

- Continuous profilers (Pyroscope, Datadog, Google Cloud Profiler) sample production all the time with low overhead, so you can compare before and after a deploy.
- Track latency percentiles per endpoint and alert on regressions.
- Capacity planning uses load-test results plus traffic growth to decide when to scale.

## Going deeper

- **CPU caches** dominate low-level performance: contiguous arrays beat pointer-chasing structures, and data layout (struct of arrays vs array of structs) can matter more than the algorithm's constant factor.
- **JIT warm-up** (JVM, JavaScript, PyPy) means the first seconds of a process are slower; benchmarks and autoscaling must account for it.
- **Tail latency** in fan-out systems is dominated by the slowest dependency; hedged requests and timeouts help more than average-case speedups.
- **Profile-guided optimisation** feeds real profiles back into the compiler to optimise hot paths.

## In depth: finding where time and memory go

### Choose the right profile

- **CPU (on-CPU)**: where cycles are spent; sampling profilers (`perf`, `py-spy`, async-profiler, `pprof`) with low overhead, safe in production.
- **Off-CPU / wall-clock**: where threads wait (locks, I/O, sleeps); essential when latency is high but CPU is low.
- **Allocation / heap**: who allocates and what's retained (`tracemalloc`, JFR, `pprof -alloc_space`).
- **Lock contention**: which locks threads queue on.
- **Tracing**: per-request timing across services when the bottleneck is a dependency.

```bash
py-spy record -o profile.svg --pid 4242          # flame graph of a running Python process
py-spy dump --pid 4242                           # what every thread is doing right now
perf record -g -p 4242 -- sleep 30 && perf report
go tool pprof -http=:8080 http://localhost:6060/debug/pprof/profile?seconds=30
```

### Reading flame graphs

The x-axis is the proportion of samples (not time order); each box is a function, and boxes above it are what it called. Look for **wide plateaus at the top** (functions doing the work themselves) and wide towers you didn't expect (logging, serialisation, regex compilation, JSON encoding in a loop).

### Benchmarking correctly

Warm up (JIT, caches), run many iterations, report distributions (p50/p99) rather than one number, control the environment (CPU frequency scaling, noisy neighbours), and compare before/after on the same machine. Use JMH for Java, `pytest-benchmark` or `timeit` for Python, and Go's `testing.B`. For services, use constant-rate load generators (k6, wrk2, vegeta) to avoid **coordinated omission**, which hides latency when the system stalls.

### Typical big wins

Better algorithms or data structures, removing N+1 queries, caching repeated work, batching I/O, avoiding unnecessary serialisation and copying, reducing allocations in hot loops, and moving work off the request path. Micro-optimisations come last.

### Amdahl for optimisation

If a function takes 20% of runtime, making it infinitely fast gives at most a 1.25× speedup. Always optimise the biggest measured cost first, and re-profile after every change, because the bottleneck moves.

## Common mistakes

- Optimising without a goal or a baseline.
- Using a CPU profiler on a wait-bound problem.
- Micro-optimising code that accounts for a sliver of runtime.
- Benchmarking on toy inputs.
- Changing several things at once, so you can't tell what helped.

## Interview tips

- Describe the loop: goal, baseline, locate the bottleneck, one change, re-measure.
- Distinguish CPU-bound from wait-bound and name the right tool for each.
- Quote numbers: "p95 went from 640 ms to 150 ms after adding a composite index".

## Recap

- Goal → measure → bottleneck → change one thing → re-measure.
- Flame graphs show where CPU goes; traces show where waiting goes.
- Use proper harnesses for benchmarks and load tests.
- The big wins are algorithms, queries and avoiding unnecessary work.
