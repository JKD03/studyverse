## Where values live

- **Stack**: local variables and call frames; freed automatically when a function returns.
- **Heap**: dynamically allocated objects; freed manually (C++), by reference counting (Python, `shared_ptr`), or by a tracing garbage collector (Java, Go, JavaScript).

## C++: ownership and RAII

Resource Acquisition Is Initialisation: tie a resource's lifetime to an object's scope so destructors release it — even when exceptions fly.

```cpp
{
    auto conn = std::make_unique<Connection>(url);   // exclusive owner
    std::lock_guard<std::mutex> lock(m);              // released at scope end
    conn->send(data);
}                                                     // both freed here
```

- `unique_ptr`: single owner, movable, zero overhead.
- `shared_ptr`: reference-counted shared ownership (atomic increments cost something); break cycles with `weak_ptr`.
- Avoid raw `new`/`delete` in application code. Watch for dangling references to destroyed objects.

## Java: the JVM

- Objects on the heap; references on the stack. Generational GC: most objects die young, so the young generation is collected frequently and cheaply.
- Collectors: G1 (default), ZGC/Shenandoah (low pause). Tune heap size (`-Xmx`) to container limits.
- Leaks = unintended reachability: static collections, caches without eviction, listeners never removed, ThreadLocals in pools.
- Tools: heap dumps (`jmap`, JFR), analysers (Eclipse MAT) — compare dominator trees over time.

## Python: CPython

- Everything is an object with a reference count; objects are freed when the count hits zero. A cyclic garbage collector handles reference cycles.
- Objects carry overhead (an `int` ≈ 28 bytes); use `array`, NumPy or `__slots__` for many small objects.
- Use context managers (`with`) for files, locks and connections.
- Tools: `tracemalloc`, `memory_profiler`, `objgraph`.

## Object overhead and allocation pressure

High allocation rates cause GC pressure and latency spikes. Remedies: reuse buffers, avoid boxing in hot paths (Java), stream large data instead of loading it whole, prefer primitive arrays for numeric work.

## Pass by value vs. reference (interview favourite)

- Java and Python pass **references by value**: reassigning a parameter doesn't affect the caller; mutating the object does.
- C++ passes by value unless you use references (`T&`) or pointers; prefer `const T&` for large read-only arguments.

## Recap

- Stack is automatic; heap is managed by you, refcounts or GC.
- C++: RAII and smart pointers; Java: GC and reachability leaks; Python: refcounting + cycle GC.
- Measure memory with profilers before optimising.
