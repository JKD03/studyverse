## Stack and heap

- **Stack**: per thread, LIFO frames for function calls (locals, return addresses). Fast allocation by moving a pointer; limited size (often 1–8 MB) → deep recursion overflows.
- **Heap**: dynamically allocated, shared by threads, managed by `malloc/free`, `new/delete`, or a garbage collector. Fragmentation and allocation cost matter.

## Virtual memory

Every process sees its own contiguous virtual address space. The **MMU** translates virtual addresses to physical frames using **page tables**, typically with 4 KB pages.

```text
virtual address = [ page number | offset ]
page table: page number → frame number (+ present, dirty, permission bits)
physical address = [ frame number | offset ]
```

Benefits: isolation between processes, the illusion of more memory than RAM, shared libraries mapped once, copy-on-write after `fork`, memory-mapped files.

## TLB

Walking multi-level page tables on every access would be slow; the **Translation Lookaside Buffer** caches recent translations. TLB misses are expensive; huge pages (2 MB/1 GB) reduce them for large-memory workloads (databases, JVMs).

## Page faults

Accessing a page that isn't resident triggers a fault:

- **Minor**: page is in memory but not mapped (e.g., shared page) — cheap.
- **Major**: page must be read from disk/swap — milliseconds.
- **Invalid**: illegal access → segmentation fault.

## Page replacement

When RAM is full, evict a page: **FIFO** (can suffer Belady's anomaly), **LRU** (good, costly to track exactly), **Clock/second-chance** (practical LRU approximation), **Optimal** (theoretical baseline).

## Thrashing

If the combined **working sets** of running processes exceed RAM, the system spends its time paging. Symptoms: high disk I/O, low CPU utilisation, everything slow. Fixes: reduce concurrency, add RAM, fix memory usage.

## Segmentation and fragmentation

- **External fragmentation**: free memory split into small non-contiguous holes (paging avoids it).
- **Internal fragmentation**: wasted space inside allocated blocks (last partial page).

## Practical connections

- Containers' memory limits → OOM killer when exceeded.
- Garbage-collected runtimes size heaps within these limits.
- `mmap` lets databases and log readers use the page cache efficiently.

## Recap

- Virtual memory: per-process address spaces translated by page tables and the TLB.
- Page faults load pages; replacement approximates LRU.
- Thrashing = working sets exceed RAM.
