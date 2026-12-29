## Why does typing lag during a long export?

With one CPU, an export that never yields can make a short keystroke wait behind minutes of work.

Give tasks turns and decide who runs next. Shorter turns help responsiveness but switching tasks also consumes time.

## The basics

A computer usually has far more runnable threads than CPU cores: your laptop may have 8 cores and 2 000 threads. The **CPU scheduler** is the part of the OS that decides, moment to moment, which thread runs on each core and for how long.

It does this by **time slicing**: a thread runs for a short slice (a few milliseconds), then the OS may pause it and run another. Switching happens so often that every program appears to run continuously.

Most threads spend most of their time **waiting** (for a key press, a network reply, a disk read) and only need the CPU in short **bursts**. A good scheduler keeps the CPU busy with whoever is ready, while making interactive programs feel instant.

Terms used throughout:

| Term | Meaning |
|---|---|
| Burst time | how long a thread needs the CPU before it next blocks or finishes |
| Arrival time | when it became ready |
| Quantum / time slice | the maximum time it runs before the scheduler may switch |
| Preemption | the OS interrupting a running thread to run another |
| Starvation | a ready thread never getting the CPU |

## The scheduler's job

Choose which ready thread runs on each CPU, balancing **throughput**, **latency/response time**, **fairness** and **CPU utilisation**.

- **Preemptive**: the OS can interrupt a running thread (timer interrupt). All modern general-purpose OSes.
- **Non-preemptive / cooperative**: a thread runs until it yields or blocks.

These goals conflict: maximising throughput favours letting long jobs run uninterrupted; minimising response time favours switching often to interactive tasks; fairness means giving everyone a share even if that's less efficient. Every algorithm is a different compromise.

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

### Worked example: FCFS vs SJF vs Round Robin

Three processes, all arriving at time 0:

```text
process  burst
P1       24
P2        3
P3        3
```

**FCFS** (order P1, P2, P3):

```text
| P1 ........................ | P2 | P3 |
0                            24   27   30
waiting: P1 = 0, P2 = 24, P3 = 27  → average 17
```

**SJF** (shortest first: P2, P3, P1):

```text
| P2 | P3 | P1 ........................ |
0    3    6                            30
waiting: P2 = 0, P3 = 3, P1 = 6  → average 3
```

**Round Robin**, quantum 4:

```text
| P1 | P2 | P3 | P1 | P1 | P1 | P1 | P1 |
0    4    7    10   14   18   22   26   30
waiting: P1 = 30 − 24 = 6, P2 = 7 − 3 = 4, P3 = 10 − 3 = 7  → average 5.67
response: P1 = 0, P2 = 4, P3 = 7
```

Lessons: FCFS suffers the **convoy effect** (two short jobs stuck behind one long one); SJF is optimal for average waiting time but needs to know burst lengths in advance and can starve long jobs; Round Robin gives everyone a quick first response at a modest cost in average waiting time.

### SRTF (preemptive SJF)

When a new job arrives with a shorter remaining time than the running one, preempt. It minimises average waiting time when arrivals are staggered. Real schedulers can't know future burst lengths, so they **predict** them from history (an exponential average of past bursts).

### Choosing the Round Robin quantum

- Too small (e.g. 0.1 ms): most time goes on context switches.
- Too large (e.g. 1 s): interactive programs feel laggy; it degenerates into FCFS.
- Rule of thumb: most CPU bursts should finish within one quantum (typical values: 1–100 ms).

### Priority scheduling and aging

Each thread has a priority; the highest runs first. Low-priority threads may never run if high-priority work keeps arriving (**starvation**). **Aging** raises a thread's priority the longer it waits, guaranteeing it eventually runs.

### Multilevel feedback queue

```text
queue 0 (highest, quantum 8 ms)    ← new and interactive tasks
queue 1 (quantum 16 ms)            ← tasks that used a full slice get demoted here
queue 2 (lowest, FCFS)             ← long-running CPU-bound work
periodically: boost everyone back to queue 0 (prevents starvation)
```

Interactive tasks block before using their slice, so they stay high; CPU hogs drift down. The scheduler learns each task's behaviour without being told.

### Linux CFS in one paragraph

The Completely Fair Scheduler gives each task a share of CPU proportional to its weight (derived from its `nice` value). It tracks each task's **virtual runtime** (CPU time used, scaled by weight) in a red-black tree and always runs the task with the smallest virtual runtime. Tasks that sleep a lot (interactive ones) have small virtual runtimes and run promptly when they wake. EEVDF, its successor, adds deadline-like latency guarantees.

## Context switching

Saving the current thread's registers, program counter and stack pointer, and loading another's. Switching between processes may also change page tables and flush/tag the TLB. Direct cost is microseconds; indirect cost (cold caches) can dominate.

Implications:

- Thousands of runnable threads waste time switching.
- **CPU-bound pools** ≈ number of cores.
- **I/O-bound pools** can be larger: roughly `cores × (1 + wait/compute)`.
- Event loops and green threads avoid kernel context switches for I/O waits.

Example: a service on 8 cores whose requests spend 90 ms waiting on a database for every 10 ms of CPU: `8 × (1 + 90/10) = 80` threads keep the cores busy. More than that just adds switching and memory.

## Multiprocessor scheduling

- **Per-core run queues** avoid contention on one global queue; **load balancing** moves tasks between cores when queues are uneven.
- **CPU affinity**: keeping a task on the same core preserves its warm caches.
- **NUMA**: on large servers, memory attached to one CPU socket is slower to reach from another; schedulers try to keep tasks near their memory.

## Real-time scheduling

Real-time systems (audio, robotics, avionics) need deadlines met, not just good averages. **Rate-monotonic** (fixed priority by period) and **earliest-deadline-first** scheduling give guarantees under analysable conditions. Linux offers `SCHED_FIFO` and `SCHED_RR` real-time policies above normal tasks.

## Priority inversion

A low-priority thread holds a lock needed by a high-priority thread while a medium-priority thread keeps the low one off the CPU. Fix: **priority inheritance** (temporarily boost the lock holder).

The famous example is the Mars Pathfinder lander (1997), which kept resetting because of priority inversion; engineers fixed it remotely by enabling priority inheritance on a mutex.

## Going deeper

- **Schedulers in runtimes**: Go's scheduler multiplexes goroutines onto OS threads with work stealing; Java virtual threads do the same on a carrier thread pool; Node.js runs one event loop and offloads blocking work to a small thread pool.
- **Containers and cgroups**: Kubernetes CPU limits are enforced by the scheduler with quotas per period; a container hitting its limit is **throttled**, which shows up as latency spikes even when the machine is idle.
- **Tail latency**: a request that becomes runnable just after its thread was descheduled may wait a whole quantum; reducing thread oversubscription often lowers p99 latency more than faster code does.

## In depth: real schedulers

### Classic algorithms in one table

| Algorithm | Preemptive | Strength | Weakness |
| --- | --- | --- | --- |
| FCFS | no | simple | convoy effect |
| SJF / SRTF | no / yes | optimal average wait | needs burst estimates, starves long jobs |
| Round robin | yes | fair, good response | context-switch overhead if quantum is small |
| Priority | either | importance-aware | starvation (fix with aging) |
| Multilevel feedback queue | yes | favours interactive jobs adaptively | tuning |

SJF needs burst lengths, so real systems estimate them with an exponential average: `τₙ₊₁ = α·tₙ + (1 − α)·τₙ`.

### Linux CFS and EEVDF

CFS gives each runnable task a **virtual runtime** that advances more slowly for higher-weight (lower `nice`) tasks, keeps tasks in a red-black tree ordered by vruntime, and always runs the leftmost (least served) task. Since Linux 6.6, EEVDF replaces it, adding deadlines so latency-sensitive tasks get scheduled sooner while keeping fairness. Real-time classes (`SCHED_FIFO`, `SCHED_RR`) run before normal tasks.

### Context switches

Saving and restoring registers takes microseconds, but the hidden costs are larger: cold CPU caches and TLB flushes (for process switches). High context-switch rates (`vmstat`'s `cs` column) usually mean too many threads contending.

### Multicore scheduling

Per-CPU run queues avoid a global lock; load balancing migrates tasks between cores; **CPU affinity** pins tasks for cache locality; NUMA awareness keeps tasks near their memory. Containers are limited with cgroups CPU quotas, and hitting the quota causes **throttling**: latency spikes even at low average CPU usage.

### Priority inversion

A high-priority task waits on a lock held by a low-priority task, which is preempted by a medium-priority task, so the high-priority task waits indefinitely (the Mars Pathfinder bug). **Priority inheritance** temporarily raises the lock holder's priority.

### Reading load

`load average` counts runnable tasks *plus* tasks in uninterruptible sleep (usually disk I/O) averaged over 1, 5 and 15 minutes. A load of 8 on an 8-core machine is full but fine; 40 means work is waiting.

## Common mistakes

- Mixing up waiting, turnaround and response time in calculations.
- Claiming SJF is practical as-is (it needs future knowledge).
- Sizing every thread pool to "lots", causing context-switch overhead and memory waste.
- Forgetting that preemption is what makes Round Robin responsive.

## Interview tips

- For scheduling numericals, draw the Gantt chart first, then compute the metrics from it.
- State the trade-off each algorithm makes (throughput, response, fairness).
- Link thread-pool sizing to CPU-bound vs I/O-bound work.

## Recap

- Preemptive schedulers trade throughput vs. responsiveness vs. fairness.
- RR quantum size matters; SJF minimises waiting but starves; aging fixes starvation.
- MLFQ and CFS adapt to how tasks behave.
- Context switches are costly — size thread pools to the workload.
