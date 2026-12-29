## Why can one frozen tab leave another working?

A browser has many jobs. Sharing memory makes communication cheap, but one job can overwrite another’s state.

Processes provide separate address spaces. Threads share an address space and need coordination. The right boundary depends on how much isolation each job needs.

## The basics

An **operating system (OS)** (Linux, Windows, macOS, Android) sits between programs and the hardware. It decides which program uses the CPU, gives each program its own memory, and mediates access to disks, networks and devices, so that many programs can run safely on one machine at once.

Two of its central ideas:

- A **program** is a file on disk (instructions and data). A **process** is a program *while it's running*: the OS has loaded it into memory and is executing it. Open the same app twice and you get two processes from one program.
- A **thread** is a single sequence of instructions being executed. Every process has at least one thread; many have several, all working inside the same process.

An everyday picture: a process is a kitchen (its own space, ingredients and equipment); threads are cooks working in that kitchen. Cooks in one kitchen share everything and must coordinate; separate kitchens can't interfere with each other at all.

Why this matters in interviews: questions like "why does Chrome use a process per tab?", "why is Python slow with threads for CPU work?", "how many threads should a server use?" are all answered by the differences between processes and threads.

## Process

A **process** is a running program with its own **virtual address space** (code, data, heap, stack), open files, and security context. The OS tracks it in a **Process Control Block (PCB)**: id, state, registers, memory mappings, open file descriptors, scheduling info.

Process states: `new → ready ⇄ running → waiting (blocked on I/O) → ready … → terminated`.

```text
          admitted          dispatched
  new ─────────────▶ ready ──────────▶ running ─────exit────▶ terminated
                       ▲   ◀──preempted──┘  │
                       │                    │ waits for I/O or an event
                       └──── I/O done ── waiting
```

- **Ready**: could run, waiting for a CPU.
- **Running**: executing on a CPU right now (one per core at a time).
- **Waiting / blocked**: can't run until something happens (disk read finishes, a packet arrives, a lock is released).

### A process's memory layout

```text
high addresses ┌──────────────────┐
               │ stack            │ ← function calls, local variables; grows down
               │        ↓         │
               │                  │
               │        ↑         │
               │ heap             │ ← dynamically allocated objects; grows up
               │ data / bss       │ ← global and static variables
               │ code (text)      │ ← the program's instructions (read-only)
low addresses  └──────────────────┘
```

These are *virtual* addresses: each process believes it owns the whole address space, and the OS and hardware map pages of it to physical memory (see the Memory topic). That's what isolates processes from each other.

## Thread

A **thread** is a unit of execution inside a process. Threads of one process:

| Shared | Per thread |
|---|---|
| code, globals, heap | stack |
| open files, sockets | registers, program counter |
| address space | thread-local storage |

So threads communicate cheaply through shared memory — and must synchronise to do it safely. A crash in one thread brings down the process.

```python
import threading

results = []                          # shared by all threads in the process

def worker(n):
    local_total = sum(range(n))       # local variable: lives on this thread's own stack
    results.append(local_total)       # shared list (append is atomic in CPython; most operations aren't)

threads = [threading.Thread(target=worker, args=(10_000,)) for _ in range(4)]
for t in threads: t.start()
for t in threads: t.join()            # wait for all to finish
```

```java
List<Integer> results = Collections.synchronizedList(new ArrayList<>());
Thread[] threads = new Thread[4];
for (int i = 0; i < 4; i++) {
    threads[i] = new Thread(() -> results.add(IntStream.range(0, 10_000).sum()));
    threads[i].start();
}
for (Thread t : threads) t.join();
```

```cpp
std::vector<std::thread> threads;
std::mutex mu;
std::vector<long> results;
for (int i = 0; i < 4; ++i)
    threads.emplace_back([&] {
        long s = 0; for (int k = 0; k < 10000; ++k) s += k;
        std::lock_guard<std::mutex> g(mu);
        results.push_back(s);
    });
for (auto& t : threads) t.join();
```

## Processes vs. threads

| | Processes | Threads |
|---|---|---|
| Isolation | strong (separate memory) | none within a process |
| Creation/switch cost | higher | lower |
| Communication | IPC | shared memory |
| Failure blast radius | one process | whole process |

Browsers run tabs as separate processes for isolation; web servers often use thread pools for cheap concurrency; Python uses multiple processes for CPU-bound parallelism because of the GIL.

### Concurrency vs parallelism

- **Concurrency**: dealing with many things at once (tasks overlap in time, maybe by taking turns on one core).
- **Parallelism**: doing many things at the same instant (on several cores).

A single-core machine can be concurrent but not parallel. Threads give concurrency always and parallelism when there are several cores and the runtime allows it.

### The Python GIL

CPython's **global interpreter lock** lets only one thread execute Python bytecode at a time. Threads still help for **I/O-bound** work (the GIL is released while waiting on the network or disk), but CPU-bound Python code doesn't speed up with threads. Use `multiprocessing` / `ProcessPoolExecutor` (separate processes, separate GILs) or native libraries (NumPy) that release the GIL. (Recent CPython versions offer an experimental free-threaded build without the GIL.)

## User vs. kernel threads

Kernel threads are scheduled by the OS. User-level/green threads (goroutines, Java virtual threads, async tasks) are multiplexed by a runtime onto fewer kernel threads — cheap to create in the hundreds of thousands, ideal for I/O-heavy workloads.

| Model | Example | Cost per unit | Good for |
|---|---|---|---|
| OS (kernel) threads | Java platform threads, pthreads | ~1 MB stack reserved, kernel scheduling | CPU work, moderate concurrency |
| Green threads / coroutines | goroutines, Java virtual threads, Kotlin coroutines | a few KB, runtime scheduling | 100 000s of mostly-waiting tasks |
| Async/await on an event loop | Node.js, Python asyncio | tiny; one thread | many network connections, I/O-bound services |

The trade-off for async/event loops: one CPU-heavy task blocks every other task on that loop, because nothing preempts it.

## Creating processes

Unix: `fork()` duplicates the process (copy-on-write pages), `exec()` replaces its image; the parent `wait()`s. Zombie = finished child not yet reaped; orphan = child whose parent died (adopted by init).

```c
pid_t pid = fork();
if (pid == 0) {
    execlp("ls", "ls", "-l", NULL);   // child: becomes the `ls` program
    _exit(1);                         // only reached if exec failed
} else {
    int status;
    waitpid(pid, &status, 0);         // parent: wait for the child, collecting its exit status
}
```

**Copy-on-write**: after `fork()`, parent and child share the same physical memory pages, marked read-only. Only when one of them writes to a page does the OS copy that page. That's why `fork()` of a large process is fast.

This is exactly what a shell does for every command you type: fork, exec the program in the child, wait in the parent.

## Inter-process communication

Pipes, named pipes (FIFOs), message queues, shared memory (fastest; needs synchronisation), sockets (also across machines), signals, memory-mapped files.

| Mechanism | Direction | Across machines? | Notes |
|---|---|---|---|
| Pipe (`cmd1 \| cmd2`) | one-way byte stream | no | parent–child; shell pipelines |
| Named pipe (FIFO) | one-way | no | unrelated processes, via a filesystem path |
| Unix domain socket | two-way | no | fast local client–server (Docker, databases) |
| TCP socket | two-way | yes | everything networked |
| Shared memory | both | no | fastest; you must synchronise (semaphores) |
| Signals | notifications only | no | `SIGTERM` (please stop), `SIGKILL` (stop now), `SIGINT` (Ctrl-C) |
| Message queues | structured messages | no (OS-level) | POSIX/System V queues |

## Going deeper

- **Threads in Linux** are processes that share an address space (both are "tasks" created by `clone()` with different sharing flags).
- **Thread pools and executors** avoid creating a thread per task: a fixed set of workers pulls tasks from a queue (see the LLD concurrency topic).
- **Containers** (Docker) are processes with extra isolation: namespaces give them their own view of process ids, network and filesystem; cgroups limit their CPU and memory. They're not virtual machines; they share the host kernel.
- **Graceful shutdown**: on `SIGTERM`, a server should stop accepting new work, finish in-flight requests, and exit; orchestrators send `SIGKILL` if it doesn't within a grace period.

## In depth: what the kernel actually does

### Process creation on Unix

`fork()` creates a child that's a copy of the parent: same memory (shared copy-on-write until either side writes), same open file descriptors, a new PID. `exec()` replaces the program image in place. A shell runs a command with fork → exec in the child → `wait()` in the parent.

```python
import os

pid = os.fork()
if pid == 0:                                   # child
    os.execvp("ls", ["ls", "-l"])              # never returns on success
else:                                          # parent
    _, status = os.waitpid(pid, 0)             # reap the child: no zombie
    print("child exited with", os.waitstatus_to_exitcode(status))
```

Forking a multithreaded process copies only the calling thread, so locks held by other threads stay locked forever in the child. That's why `posix_spawn` or fork-then-immediately-exec is the safe pattern, and why Python's multiprocessing defaults to `spawn` on some platforms.

### Threads in Linux

Linux implements both with `clone()`: a thread is a task that shares the address space, file table and signal handlers with its creator. Each thread has its own stack (often 8 MB of virtual memory, committed lazily), registers and thread-local storage.

### Zombies, orphans and PID 1

A finished child stays a **zombie** (just an exit status) until the parent reaps it. If the parent dies first, the child is reparented to PID 1, which reaps it. In containers your app often *is* PID 1, so it must reap children and handle `SIGTERM`, or you should run a tiny init like `tini`.

### Inter-process communication

Pipes and FIFOs (byte streams), Unix domain sockets (fast local client/server, can pass file descriptors), shared memory with semaphores (fastest, needs synchronisation), message queues, signals (asynchronous notifications), and memory-mapped files.

### User threads, kernel threads and runtimes

Green threads and coroutines (Go goroutines, Java virtual threads, Python asyncio tasks) are scheduled by a runtime onto a small number of OS threads (M:N). They make millions of concurrent tasks cheap, but a task that makes a blocking system call or runs a long CPU loop can stall others unless the runtime handles it (Go hands off the OS thread; asyncio does not).

### Choosing between them

Processes for isolation and true parallelism in Python (GIL); threads for shared-memory parallelism in Java, C++, Go; event loops or coroutines for very many I/O-bound connections.

## Common mistakes

- Saying threads have separate heaps (they share one; only stacks are separate).
- Using threads for CPU-bound Python and expecting a speed-up.
- Forgetting that an uncaught crash in any thread can kill the whole process.
- Leaving zombie processes by never calling `wait`.

## Interview tips

- Answer "process vs thread" with the shared/per-thread table plus one real example (Chrome tabs, web server thread pools).
- Mention concurrency vs parallelism and the GIL if Python comes up.
- For "how many threads?", ask whether the work is CPU-bound or I/O-bound.

## Recap

- Process = isolated address space; thread = execution path sharing it.
- Threads share heap and globals, not stacks.
- Pick processes for isolation, threads for cheap sharing, green threads for massive I/O concurrency.
- fork + exec + wait is how Unix starts programs; copy-on-write makes fork cheap.
