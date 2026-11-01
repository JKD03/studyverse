## Measure first

Intuition about performance is wrong surprisingly often. Define the goal (e.g., "p95 of `/search` under 200 ms at 500 RPS"), measure the current state, find the bottleneck, change one thing, measure again.

## Kinds of profiling

- **CPU profiling** (sampling): where is time spent? Tools: `perf`, async-profiler/JFR (JVM), py-spy/cProfile (Python), Chrome DevTools Performance (frontend), pprof (Go).
- **Memory profiling**: what is allocated and retained? Heap snapshots, allocation profilers, `tracemalloc`.
- **I/O and wait analysis**: time blocked on DB, network, locks — traces and wall-clock profilers reveal it; CPU profilers alone won't.

## Reading a flame graph

```text
x-axis: share of samples (wider = more time)      y-axis: call stack depth
[            main            ]
[   handle_request    ][ gc ]
[ parse ][ query_db ]
```

Look for wide plateaus — functions with large self-time — and unexpected frames (JSON serialization, regex compilation, logging).

## Benchmarks and load tests

- **Micro-benchmarks** need a harness (JMH, Google Benchmark, pytest-benchmark) to handle warm-up, JIT and dead-code elimination; use realistic inputs.
- **Load tests** (k6, Locust, Gatling) measure the whole system: ramp traffic, watch latency percentiles, error rates and resource saturation, find the knee where latency explodes.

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

## Frontend specifics

Core Web Vitals (LCP, INP, CLS), bundle size (code-split heavy modules like 3D libraries), image formats and sizes, avoiding layout thrash, and long tasks on the main thread.

## Recap

- Goal → measure → bottleneck → change one thing → re-measure.
- Flame graphs show where CPU goes; traces show where waiting goes.
- Use proper harnesses for benchmarks and load tests.
