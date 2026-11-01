## The scheduler's job

Choose which ready thread runs on each CPU, balancing **throughput**, **latency/response time**, **fairness** and **CPU utilisation**.

- **Preemptive**: the OS can interrupt a running thread (timer interrupt). All modern general-purpose OSes.
- **Non-preemptive / cooperative**: a thread runs until it yields or blocks.

## Classic algorithms

| Algorithm | Idea | Pros | Cons |
|---|---|---|---|
| FCFS | run in arrival order | simple | convoy effect: short jobs wait behind long ones |
| SJF / SRTF | shortest (remaining) job first | minimal average waiting time | needs burst estimates; starves long jobs |
| Round Robin | each runs for a time quantum, then goes to the back | fair, responsive | quantum too small → overhead; too large → FCFS |
| Priority | highest priority first | expresses importance | starvation; fix with **aging** |
| Multilevel feedback queue | multiple queues; demote CPU hogs, keep interactive tasks high | adapts automatically | complex tuning |

Linux's CFS (and newer EEVDF) approximates fair sharing by tracking virtual runtime per task.

### Quick metric definitions

- **Turnaround time** = completion − arrival.
- **Waiting time** = turnaround − burst.
- **Response time** = first run − arrival.

## Context switching

Saving the current thread's registers, program counter and stack pointer, and loading another's. Switching between processes may also change page tables and flush/tag the TLB. Direct cost is microseconds; indirect cost (cold caches) can dominate.

Implications:

- Thousands of runnable threads waste time switching.
- **CPU-bound pools** ≈ number of cores.
- **I/O-bound pools** can be larger: roughly `cores × (1 + wait/compute)`.
- Event loops and green threads avoid kernel context switches for I/O waits.

## Priority inversion

A low-priority thread holds a lock needed by a high-priority thread while a medium-priority thread keeps the low one off the CPU. Fix: **priority inheritance** (temporarily boost the lock holder).

## Recap

- Preemptive schedulers trade throughput vs. responsiveness vs. fairness.
- RR quantum size matters; SJF minimises waiting but starves; aging fixes starvation.
- Context switches are costly — size thread pools to the workload.
