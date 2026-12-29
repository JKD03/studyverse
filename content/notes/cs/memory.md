## How can two programs use the same address?

Two programs each read address 4096 and get different values. Giving every program direct access to the same physical addresses would make this unsafe.

Each program sees a private address space. The operating system and hardware translate the addresses to physical storage and enforce access boundaries.

## The basics

**Memory (RAM)** is where running programs keep their instructions and data. It's fast compared with disk but limited and volatile (wiped when power is lost). The OS's **memory management** decides which program gets which part of RAM, keeps programs from reading or corrupting each other's memory, and makes the machine behave as if there were more memory than physically exists.

Memory sits in a **hierarchy**: each level is bigger, cheaper and slower than the one above.

```text
level            typical size        access time
CPU registers    a few hundred bytes  < 1 ns
L1 cache         32–64 KB per core    ~1 ns
L2 cache         256 KB–2 MB          ~4 ns
L3 cache         tens of MB (shared)  ~10–20 ns
RAM              8–512 GB             ~100 ns
SSD              hundreds of GB–TB    ~100 µs
HDD              TBs                  ~10 ms
```

Programs run fast when the data they need is high in this hierarchy. Two habits of real programs make caching work: **temporal locality** (data used now is likely used again soon) and **spatial locality** (data next to what's used now is likely used soon, which is why arrays traversed in order are fast).

Within a program, memory is divided into regions; the two you'll talk about most are the stack and the heap.

## Stack and heap

- **Stack**: per thread, LIFO frames for function calls (locals, return addresses). Fast allocation by moving a pointer; limited size (often 1–8 MB) → deep recursion overflows.
- **Heap**: dynamically allocated, shared by threads, managed by `malloc/free`, `new/delete`, or a garbage collector. Fragmentation and allocation cost matter.

```python
def area(w, h):          # w, h and result live in this call's stack frame
    result = w * h
    return result         # the frame is discarded on return

shapes = [Rect(2, 3)]     # the list and Rect objects live on the heap; `shapes` is a reference to them
```

| | Stack | Heap |
|---|---|---|
| Lifetime | ends when the function returns | until freed or garbage-collected |
| Allocation | move a pointer: very fast | find a free block: slower |
| Size | small, fixed per thread | large, grows as needed |
| Shared between threads | no | yes |
| Typical errors | stack overflow (deep recursion) | leaks, use-after-free, fragmentation |

### Memory management styles

| Style | Languages | How memory is freed | Risk |
|---|---|---|---|
| Manual | C, C++ (raw pointers) | the programmer calls `free`/`delete` | leaks, double frees, dangling pointers |
| RAII / ownership | C++ smart pointers, Rust | freed automatically when the owner goes out of scope | ownership rules to learn |
| Reference counting | Python (plus a cycle collector), Swift | freed when the count of references reaches zero | cycles need extra handling |
| Tracing garbage collection | Java, Go, JavaScript, C# | a collector finds unreachable objects and frees them | pauses, extra memory headroom |

A **memory leak** in a garbage-collected language means objects stay *reachable* when they shouldn't (an ever-growing cache, listeners never removed, a global list), so the collector can't free them.

## Virtual memory

Every process sees its own contiguous virtual address space. The **MMU** translates virtual addresses to physical frames using **page tables**, typically with 4 KB pages.

```text
virtual address = [ page number | offset ]
page table: page number → frame number (+ present, dirty, permission bits)
physical address = [ frame number | offset ]
```

Benefits: isolation between processes, the illusion of more memory than RAM, shared libraries mapped once, copy-on-write after `fork`, memory-mapped files.

### Address translation, worked through

With 4 KB pages (2¹² bytes), the low 12 bits of an address are the **offset** within the page and the rest is the **page number**.

```text
virtual address 0x3A7F  =  0011 1010 0111 1111 (binary)
page number = 0x3A7F >> 12 = 3        offset = 0x3A7F & 0xFFF = 0xA7F
page table: page 3 → frame 9
physical address = 9 × 4096 + 0xA7F = 0x9000 + 0xA7F = 0x9A7F
```

On 64-bit systems a single flat table would be enormous, so page tables are **multi-level** (four or five levels on x86-64): the page number is split into several indexes, and only the parts of the table actually in use are allocated.

**Protection bits** on each entry (read, write, execute, user/kernel) let the OS mark code read-only, make the stack non-executable, and stop user programs touching kernel memory. Violating them causes a fault that usually kills the program (segmentation fault).

## TLB

Walking multi-level page tables on every access would be slow; the **Translation Lookaside Buffer** caches recent translations. TLB misses are expensive; huge pages (2 MB/1 GB) reduce them for large-memory workloads (databases, JVMs).

The TLB holds only a few thousand entries, but thanks to locality it hits the vast majority of the time. On a context switch to another process, its entries are invalid; modern CPUs tag entries with an address-space id so they don't all need flushing.

## Page faults

Accessing a page that isn't resident triggers a fault:

- **Minor**: page is in memory but not mapped (e.g., shared page) — cheap.
- **Major**: page must be read from disk/swap — milliseconds.
- **Invalid**: illegal access → segmentation fault.

**Demand paging**: the OS doesn't load a whole program at start; pages are brought in the first time they're touched. That's why programs start quickly and why the first pass over a large file or array is slower than later passes.

**Effective access time** shows why major faults must be rare:

```text
memory access 100 ns, major page fault 8 ms, fault rate p
EAT = (1 − p) × 100 ns + p × 8 000 000 ns
p = 1/1 000  → EAT ≈ 8.1 µs   (80× slower than RAM!)
p = 1/400 000 → EAT ≈ 120 ns  (20% slower)
```

## Page replacement

When RAM is full, evict a page: **FIFO** (can suffer Belady's anomaly), **LRU** (good, costly to track exactly), **Clock/second-chance** (practical LRU approximation), **Optimal** (theoretical baseline).

Worked example with 3 frames and the reference string `7 0 1 2 0 3 0 4`:

```text
FIFO:  7 | 7 0 | 7 0 1 | 2 0 1 | 2 0 1 (hit) | 2 3 1 | 2 3 0 | 4 3 0      faults: 7
LRU:   7 | 7 0 | 7 0 1 | 2 0 1 | 2 0 1 (hit) | 2 0 3 | 2 0 3 (hit) | 4 0 3  faults: 6
```

(Frame contents after each reference; FIFO evicts the page loaded earliest, LRU the page used least recently.)

**Belady's anomaly**: with FIFO, adding more frames can *increase* faults for some reference strings. LRU and Optimal never have this problem (they're "stack algorithms").

**Clock** keeps a "referenced" bit per page and a hand sweeping around the frames: a page with the bit set gets a second chance (bit cleared, hand moves on); the first page found with the bit clear is evicted. It approximates LRU with almost no bookkeeping.

**Dirty pages** (modified since loading) must be written back to disk before eviction, so replacing clean pages is cheaper.

## Thrashing

If the combined **working sets** of running processes exceed RAM, the system spends its time paging. Symptoms: high disk I/O, low CPU utilisation, everything slow. Fixes: reduce concurrency, add RAM, fix memory usage.

The **working set** of a process is the set of pages it has used in a recent window of time. As long as each process's working set fits in its frames, faults stay rare.

## Segmentation and fragmentation

- **External fragmentation**: free memory split into small non-contiguous holes (paging avoids it).
- **Internal fragmentation**: wasted space inside allocated blocks (last partial page).

**Segmentation** divides memory into variable-sized logical segments (code, data, stack) instead of fixed pages; it matches how programs think but suffers external fragmentation. Modern systems use paging (with segmentation mostly vestigial on x86-64).

**Allocation strategies** for variable-sized blocks: first fit (fast), best fit (leaves tiny unusable holes), worst fit. Real allocators (jemalloc, tcmalloc) use size classes and per-thread caches.

## Practical connections

- Containers' memory limits → OOM killer when exceeded.
- Garbage-collected runtimes size heaps within these limits.
- `mmap` lets databases and log readers use the page cache efficiently.

More:

- **Page cache**: the OS keeps recently read file data in otherwise-free RAM. That's why "free memory" on a busy Linux server looks low, and why the second read of a file is fast.
- **Swap** lets the OS move rarely used pages to disk; a server actively swapping is usually in trouble. Many production systems run with little or no swap and rely on limits instead.
- **Cache-friendly code**: iterating a 2D array row by row in a row-major language can be several times faster than column by column, purely due to cache lines (64 bytes loaded at a time).
- **False sharing**: two threads updating different variables that share a cache line force that line to bounce between cores; padding the data apart fixes it.

## Going deeper

- **Memory-mapped files** map a file's pages into the address space, so reading memory reads the file through the page cache with no explicit `read` calls.
- **Copy-on-write** is used by `fork`, by snapshotting databases (Redis background saves), and by filesystems.
- **ASLR** (address space layout randomisation) places stack, heap and libraries at random addresses each run, making memory-corruption exploits harder.
- **NUMA** machines have memory banks attached to specific CPU sockets; accessing a remote bank is slower, so allocators and schedulers try to keep threads near their memory.

## In depth: virtual memory end to end

### Translation

A virtual address is split into page number and offset (12 bits for 4 KB pages). On x86-64, a 4-level page table maps 48-bit virtual addresses: each level is a 512-entry table indexed by 9 bits. The **TLB** caches recent translations; a miss costs a page-table walk (several memory reads). Huge pages (2 MB, 1 GB) cut TLB misses for large working sets such as databases and JVM heaps.

### Page faults

- **Minor fault**: the page is in memory but not mapped yet (first touch of a fresh allocation, shared library page): cheap.
- **Major fault**: the page must be read from disk (swap or a memory-mapped file): milliseconds.
- **Invalid access**: no mapping or wrong permissions → `SIGSEGV`.

`malloc` of a large block usually just reserves address space; physical pages are allocated on first write. Linux **overcommits** memory, so allocation succeeds and failure appears later as the **OOM killer** terminating a process.

### Replacement policies

Optimal (evict the page used furthest in the future) is a benchmark, not implementable. LRU is good but expensive to track exactly, so kernels use **clock** (second-chance) approximations with reference bits. FIFO can suffer Belady's anomaly (more frames, more faults). Thrashing happens when the combined working sets exceed RAM.

### Allocators

User-space allocators (glibc ptmalloc, jemalloc, tcmalloc, mimalloc) carve pages into size classes, keep per-thread caches to avoid lock contention, and return memory to the OS lazily. Fragmentation means RSS can stay high after a program frees most of its objects.

### Memory you should be able to explain on a dashboard

- **VSZ**: virtual size (reservations included); mostly meaningless for capacity.
- **RSS**: resident pages, including shared libraries.
- **PSS**: proportional share of shared pages; best for "how much does this process cost".
- **Page cache**: file data cached by the kernel; "used" memory that's reclaimable. Low "free" memory on Linux is normal.
- **cgroup memory limit**: containers are OOM-killed at their limit even if the host has free memory.

### Security features

ASLR randomises layout, NX/DEP marks data pages non-executable, stack canaries detect overflows, and guard pages catch stack overflows. Together they make memory-corruption bugs far harder to exploit.

## Common mistakes

- Saying virtual memory means "using the disk as RAM" (that's swapping; virtual memory is about address translation and isolation).
- Confusing internal and external fragmentation.
- Forgetting that page replacement only kicks in when physical memory is full.
- Thinking garbage collection makes leaks impossible.

## Interview tips

- For replacement numericals, write the frame contents after every reference and mark hits/faults.
- Explain the TLB as "a cache for page-table lookups".
- Connect theory to practice: OOM kills in containers, page cache, huge pages for databases.

## Recap

- Stack for call frames, heap for dynamic data; know who frees heap memory in each language.
- Virtual memory: per-process address spaces translated by page tables and the TLB.
- Page faults load pages; replacement approximates LRU (Clock).
- Thrashing = working sets exceed RAM.
