## Why does memory keep growing after a request ends?

Each request saves its result in a global list. The request finishes, but the list still points to every result.

Trace what keeps the objects reachable. Giving cached entries a lifetime can release memory that a garbage collector has no reason to reclaim yet.

## The basics

Every value your program creates lives somewhere in memory, and every value must eventually be cleaned up so the memory can be reused. How a language handles this decides a lot about it: how fast it is, which bugs are possible, and how much the programmer has to think about memory.

Two questions explain almost everything:

1. **Where does the value live?** On the **stack** (tied to a function call, freed automatically when the function returns) or on the **heap** (lives until something frees it).
2. **Who frees heap memory, and when?** The programmer (C), the owner object's destructor (C++ RAII, Rust), a reference count reaching zero (Python, Swift), or a garbage collector that periodically finds unreachable objects (Java, Go, JavaScript, C#).

The bugs differ by approach:

| Approach | Typical bugs |
|---|---|
| Manual (C, raw C++) | leaks (forgot to free), use-after-free, double free, buffer overflows |
| RAII / ownership | dangling references to destroyed objects; reference cycles with shared pointers |
| Reference counting | cycles that never reach zero (needs a cycle collector or weak references) |
| Tracing GC | "leaks" through unintended reachability; GC pause latency; high memory overhead |

## Where values live

- **Stack**: local variables and call frames; freed automatically when a function returns.
- **Heap**: dynamically allocated objects; freed manually (C++), by reference counting (Python, `shared_ptr`), or by a tracing garbage collector (Java, Go, JavaScript).

```java
void handle() {
    int count = 3;                       // primitive: lives in this stack frame
    User u = new User("Ana");            // the reference `u` is on the stack; the User object is on the heap
}                                        // frame gone: `count` and `u` disappear; the User object becomes unreachable
                                         // and the GC will reclaim it later
```

In Python, *every* value is a heap object; local variables are names (references) stored in the frame. In C++, objects can live directly on the stack (`std::string s;`), and only `new`/`make_unique`/containers' internals use the heap.

**Escape analysis** (JVM, Go): if the compiler proves an object never escapes the function, it may allocate it on the stack or eliminate it entirely, making short-lived objects nearly free.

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

```cpp
struct Node {
    std::shared_ptr<Node> next;
    std::weak_ptr<Node> prev;          // weak: doesn't keep the previous node alive, so no cycle
};

std::unique_ptr<Buffer> make_buffer() {
    return std::make_unique<Buffer>(4096);   // ownership moves to the caller; no copy
}

const std::string& bad() {
    std::string s = "temp";
    return s;                           // ✗ dangling reference: s is destroyed on return
}
```

**Move semantics** (`std::move`) transfer ownership of a resource (a buffer, a heap array inside a `vector`) from one object to another without copying. **The rule of zero**: if your class only holds RAII members (smart pointers, containers), you don't need to write a destructor, copy or move operations at all.

Tools: AddressSanitizer (`-fsanitize=address`) catches use-after-free and overflows; Valgrind finds leaks.

## Java: the JVM

- Objects on the heap; references on the stack. Generational GC: most objects die young, so the young generation is collected frequently and cheaply.
- Collectors: G1 (default), ZGC/Shenandoah (low pause). Tune heap size (`-Xmx`) to container limits.
- Leaks = unintended reachability: static collections, caches without eviction, listeners never removed, ThreadLocals in pools.
- Tools: heap dumps (`jmap`, JFR), analysers (Eclipse MAT) — compare dominator trees over time.

### How a tracing GC works

```text
GC roots: stack variables, static fields, JNI references, active threads
mark:  follow every reference from the roots; everything reached is alive
sweep / compact: reclaim everything not marked; optionally move live objects together
```

Objects are garbage when they're **unreachable**, not when you're "done" with them. A static `Map` that keeps growing holds every entry alive forever: that's the typical Java leak.

**Generational hypothesis**: most objects die young (request-scoped data, temporary strings). The young generation is small and collected often by copying the few survivors out; objects that survive several collections are promoted to the old generation, collected rarely.

```text
heap:  [ eden | survivor S0 | survivor S1 ] [        old generation        ]
        new objects here     survivors copied back and forth    long-lived objects
```

**Pauses**: some phases stop all application threads ("stop the world"). G1 targets pauses around 200 ms by default; ZGC and Shenandoah keep them under a few milliseconds by doing most work concurrently. A service with tight latency SLOs often benefits from a low-pause collector.

**In containers**: set the heap relative to the container limit (`-XX:MaxRAMPercentage=75`), leaving room for metaspace, thread stacks, direct buffers and the OS. A JVM whose total memory exceeds the limit is killed by the OOM killer without a Java stack trace.

```java
class EventBus {
    private static final List<Listener> listeners = new ArrayList<>();
    static void register(Listener l) { listeners.add(l); }
    // ✗ no unregister: every listener (and everything it references) stays reachable forever
}
```

## Python: CPython

- Everything is an object with a reference count; objects are freed when the count hits zero. A cyclic garbage collector handles reference cycles.
- Objects carry overhead (an `int` ≈ 28 bytes); use `array`, NumPy or `__slots__` for many small objects.
- Use context managers (`with`) for files, locks and connections.
- Tools: `tracemalloc`, `memory_profiler`, `objgraph`.

```python
import sys
x = []
y = x
sys.getrefcount(x)        # ≥ 3: x, y, and the argument passed to getrefcount
del y                     # count drops by one; when it reaches zero the list is freed immediately
```

Immediate freeing makes Python's memory use predictable, and it's why `with open(...)` closes files right away in CPython. Cycles (an object that references itself, parent ↔ child links) are found by the cycle collector, which runs periodically.

**Memory per object** adds up: a list of a million Python ints uses tens of MB (each int is an object plus a pointer in the list), while a NumPy array of a million 64-bit ints uses 8 MB. For large datasets, use NumPy/pandas, `array`, generators (process one item at a time), or `__slots__` on classes with many instances.

```python
class Point:
    __slots__ = ("x", "y")      # no per-instance __dict__: much smaller objects
    def __init__(self, x, y):
        self.x, self.y = x, y
```

**Common Python leaks**: caches without bounds (`functools.lru_cache(maxsize=None)` on a function called with ever-new arguments), module-level lists that collect data, reference cycles with `__del__` methods (older versions), and holding references to large objects in long-lived closures.

## Object overhead and allocation pressure

High allocation rates cause GC pressure and latency spikes. Remedies: reuse buffers, avoid boxing in hot paths (Java), stream large data instead of loading it whole, prefer primitive arrays for numeric work.

- **Boxing** (Java): a `List<Integer>` stores pointers to `Integer` objects (16+ bytes each), versus 4 bytes per `int` in an `int[]`.
- **Streaming**: read a 10 GB file line by line instead of loading it whole.
- **Object pools** help only for genuinely expensive objects (connections, large buffers); for ordinary objects, modern allocators and GCs are faster than pooling.

## Pass by value vs. reference (interview favourite)

- Java and Python pass **references by value**: reassigning a parameter doesn't affect the caller; mutating the object does.
- C++ passes by value unless you use references (`T&`) or pointers; prefer `const T&` for large read-only arguments.

```python
def reassign(lst):
    lst = [99]            # rebinds the local name only; caller unaffected

def mutate(lst):
    lst.append(99)        # changes the shared object; caller sees it

nums = [1, 2]
reassign(nums)            # nums == [1, 2]
mutate(nums)              # nums == [1, 2, 99]
```

```java
void reassign(StringBuilder sb) { sb = new StringBuilder("new"); }   // caller unaffected
void mutate(StringBuilder sb) { sb.append("!"); }                      // caller sees "!"
```

```cpp
void byValue(std::vector<int> v) { v.push_back(1); }          // copies; caller unaffected
void byRef(std::vector<int>& v) { v.push_back(1); }           // caller's vector changes
void readOnly(const std::vector<int>& v) { /* no copy, no change */ }
```

## Diagnosing memory problems

1. **Is memory growing without bound?** Plot it over hours. A sawtooth (grows, GC drops it) is normal; a rising floor is a leak.
2. **What's holding it?** Take two heap snapshots some time apart and compare which object types grew (Eclipse MAT, `tracemalloc` snapshots, Chrome DevTools for Node).
3. **Who references them?** Follow the path from GC roots to the growing objects; the root (a static map, a cache, a listener list) is the bug.
4. **Is it GC overhead rather than a leak?** Check GC logs: frequent long collections with little memory freed means the heap is too small for the live data.

## Going deeper

- **Rust's ownership model** checks lifetimes at compile time: no GC, no use-after-free, no data races, at the cost of satisfying the borrow checker.
- **Memory fragmentation**: long-running processes with varied allocation sizes can hold memory the allocator can't return to the OS; allocators like jemalloc reduce it.
- **Off-heap memory**: Java direct buffers, memory-mapped files and native libraries use memory outside the GC heap, invisible to heap dumps.
- **Weak references and caches**: `WeakHashMap`, `weakref` let caches drop entries when nothing else uses them.

## In depth: garbage collectors and leaks

### How collectors find garbage

- **Reference counting** (CPython): free an object when its count reaches zero; immediate and predictable, but cycles need a separate cycle detector, and counting costs on every assignment.
- **Tracing** (JVM, Go, .NET, JavaScript): start from roots (stacks, globals, registers) and mark everything reachable; everything else is garbage.

### Generational collection

Most objects die young, so the JVM allocates into a young generation (cheap bump-pointer allocation in thread-local buffers) and collects it often by copying survivors; long-lived objects are promoted to the old generation, collected less often. Collectors trade throughput against pause time:

- **G1** (default): region-based, aims for a pause-time target.
- **ZGC / Shenandoah**: mostly concurrent, sub-millisecond pauses on huge heaps, at some throughput cost.
- **Parallel**: maximum throughput for batch jobs, longer pauses.

Go's collector is concurrent mark-and-sweep tuned for low latency, controlled by `GOGC` and a soft memory limit.

### Leaks in garbage-collected languages

A leak is memory that's **reachable but no longer needed**:

- Caches without size limits or expiry.
- Listeners and callbacks never unregistered.
- Static/global collections that only grow.
- `ThreadLocal`s in thread pools holding large objects.
- Closures capturing big objects.
- Unbounded queues when consumers fall behind.

Diagnose with heap dumps (JVM: `jcmd <pid> GC.heap_dump`, Eclipse MAT dominator trees; Python: `tracemalloc` snapshots compared over time; Go: `pprof` heap profiles), looking for the path from GC roots to the growing objects.

### Allocation pressure

Even without leaks, allocating heavily causes frequent GCs and latency spikes. Reuse buffers, avoid boxing in hot loops, stream large data instead of materialising it, and use primitive collections where available. In Python, `__slots__` removes per-instance dictionaries, and arrays/NumPy store numbers compactly instead of as objects.

### Containers

Set the JVM heap relative to the container limit (`-XX:MaxRAMPercentage`), leaving room for metaspace, thread stacks, direct buffers and native memory; otherwise the kernel OOM-kills the container even though the heap looks fine.

## Common mistakes

- Thinking "garbage collected" means "can't leak".
- Returning references or pointers to local variables in C++.
- Setting the JVM heap equal to the container limit.
- Loading huge datasets fully into Python lists of objects.
- Confusing "pass a reference" with "pass by reference".

## Interview tips

- Explain stack vs heap with a two-line example and who frees what.
- For "how would you find a memory leak?", describe heap snapshots compared over time and following retention paths.
- Mention RAII and smart pointers for C++, generational GC for Java, refcounting + cycle GC for Python.

## Recap

- Stack is automatic; heap is managed by you, refcounts or GC.
- C++: RAII and smart pointers; Java: GC and reachability leaks; Python: refcounting + cycle GC.
- Allocation pressure and boxing cost real time; stream and use compact structures.
- Measure memory with profilers before optimising.
