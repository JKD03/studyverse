## Process

A **process** is a running program with its own **virtual address space** (code, data, heap, stack), open files, and security context. The OS tracks it in a **Process Control Block (PCB)**: id, state, registers, memory mappings, open file descriptors, scheduling info.

Process states: `new → ready ⇄ running → waiting (blocked on I/O) → ready … → terminated`.

## Thread

A **thread** is a unit of execution inside a process. Threads of one process:

| Shared | Per thread |
|---|---|
| code, globals, heap | stack |
| open files, sockets | registers, program counter |
| address space | thread-local storage |

So threads communicate cheaply through shared memory — and must synchronise to do it safely. A crash in one thread brings down the process.

## Processes vs. threads

| | Processes | Threads |
|---|---|---|
| Isolation | strong (separate memory) | none within a process |
| Creation/switch cost | higher | lower |
| Communication | IPC | shared memory |
| Failure blast radius | one process | whole process |

Browsers run tabs as separate processes for isolation; web servers often use thread pools for cheap concurrency; Python uses multiple processes for CPU-bound parallelism because of the GIL.

## User vs. kernel threads

Kernel threads are scheduled by the OS. User-level/green threads (goroutines, Java virtual threads, async tasks) are multiplexed by a runtime onto fewer kernel threads — cheap to create in the hundreds of thousands, ideal for I/O-heavy workloads.

## Creating processes

Unix: `fork()` duplicates the process (copy-on-write pages), `exec()` replaces its image; the parent `wait()`s. Zombie = finished child not yet reaped; orphan = child whose parent died (adopted by init).

## Inter-process communication

Pipes, named pipes (FIFOs), message queues, shared memory (fastest; needs synchronisation), sockets (also across machines), signals, memory-mapped files.

## Recap

- Process = isolated address space; thread = execution path sharing it.
- Threads share heap and globals, not stacks.
- Pick processes for isolation, threads for cheap sharing, green threads for massive I/O concurrency.
