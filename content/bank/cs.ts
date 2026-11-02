import type { QuizQuestion } from "../types";
import { mc, ms, num, open, ord, txt } from "./helpers";

// Operating systems and networking: conceptual, scenario and debugging questions.
export const csBank: Record<string, QuizQuestion[]> = {
  "processes-threads": [
    mc("E", "What do threads of the same process share?", ["Nothing", "Address space (heap, globals, open files), but each has its own stack and registers", "Only the stack", "Separate memory, like processes"], 1,
      "That sharing makes threads cheap to communicate with, and makes data races possible.", {
        notes: ["They share a lot.", "Correct.", "Stacks are per thread.", "That's processes."],
      }),
    mc("M", "Why is a context switch between processes usually costlier than between threads of one process?", ["Processes have more code", "Switching address spaces changes page tables and flushes TLB entries", "Threads don't need registers saved", "It isn't"], 1,
      "Threads share the address space, so the memory-mapping state stays put.", {
        notes: ["Irrelevant.", "Correct.", "They do.", "It usually is."],
      }),
    ms("M", "Which are true of fork() on Unix?", ["It creates a child process that's a copy of the parent", "Memory is shared copy-on-write until either side writes", "It returns 0 in the child and the child's PID in the parent", "The child shares the parent's stack pages for writing"], [0, 1, 2],
      "Copy-on-write makes fork cheap; writes give each process its own page.", {
        notes: ["Correct.", "Correct.", "Correct.", "Writes trigger copies."],
      }),
    txt("M", "What is a finished child process called whose exit status the parent hasn't collected (with wait)?", ["zombie", "zombie process", "defunct"],
      "A zombie: it keeps a process-table entry until it's reaped."),
    mc("M", "In Python (CPython), why might CPU-bound work not speed up with threads?", ["Threads aren't real", "The Global Interpreter Lock lets only one thread run Python bytecode at a time; use processes or native code", "Python has no threads", "The OS blocks them"], 1,
      "I/O-bound work still benefits from threads because the GIL is released during I/O.", {
        notes: ["They're OS threads.", "Correct.", "It does.", "No."],
      }),
    num("M", "A program forks twice in sequence (fork(); fork();) with no conditions. Counting the original, how many processes exist?", 4,
      "Each fork doubles the processes: 1 → 2 → 4."),
    open("M", "Explain when you'd choose processes over threads for a server workload.", [
      "Isolation: a crash or memory corruption in one process doesn't take down the others",
      "Bypassing a runtime lock (e.g. the Python GIL) for CPU-bound work",
      "Security boundaries and resource limits per worker",
      "Costs: higher memory and more expensive IPC than shared memory",
    ], "Use processes when isolation matters (one bad request shouldn't crash every worker), to get true parallelism in runtimes with a global lock, or to sandbox untrusted work with separate permissions and limits. Threads are lighter and share memory easily, making them better for many concurrent I/O tasks that need shared state. The price of processes is more memory and slower IPC (pipes, sockets, shared memory segments)."),
  ],

  scheduling: [
    mc("E", "Which scheduling policy can starve long jobs?", ["Round robin", "Shortest Job First", "FCFS", "Lottery"], 1,
      "A steady stream of short jobs keeps postponing long ones. Aging fixes it.", {
        notes: ["Everyone gets a turn.", "Correct.", "Order of arrival.", "Probabilistic fairness."],
      }),
    num("M", "FCFS: jobs arrive at time 0 with burst times 24, 3, 3 (in that order). What is the average waiting time?", 17,
      "Waits are 0, 24 and 27: average 51/3 = 17. Running the short jobs first would give 3."),
    num("M", "Same jobs, Shortest Job First (3, 3, 24). Average waiting time?", 3, "Waits are 0, 3 and 6: average 3."),
    mc("M", "What does a very small round-robin time quantum cause?", ["Starvation", "Excessive context-switch overhead", "Deadlock", "Higher throughput"], 1,
      "Switching costs dominate. Too large a quantum degenerates into FCFS.", {
        notes: ["RR doesn't starve.", "Correct.", "No.", "Lower, actually."],
      }),
    ms("M", "Which are goals of interactive OS schedulers?", ["Low response time", "Fairness", "Favour I/O-bound tasks to keep devices busy", "Maximise each job's runtime"], [0, 1, 2],
      "Multilevel feedback queues boost interactive (I/O-bound) tasks.", {
        notes: ["Correct.", "Correct.", "Correct.", "No."],
      }),
    txt("H", "Which problem occurs when a high-priority task waits on a lock held by a low-priority task that a medium task keeps preempting?", ["priority inversion"],
      "Priority inversion, famously on Mars Pathfinder. Fixed by priority inheritance."),
    open("M", "Explain a multilevel feedback queue scheduler in brief.", [
      "Several queues with different priorities and quanta",
      "New jobs start high; using a full quantum demotes them",
      "Interactive (short-burst) jobs stay high priority",
      "Periodic priority boost prevents starvation",
    ], "There are several queues, highest priority first, with longer quanta lower down. A new job starts at the top; if it uses its whole quantum (CPU-bound) it's demoted, and if it yields early (I/O-bound) it stays. The scheduler always runs the highest non-empty queue, so interactive tasks feel responsive. To prevent starvation and adapt to behaviour changes, all jobs are periodically boosted back to the top."),
  ],

  memory: [
    mc("E", "What is virtual memory?", ["Disk space only", "Each process sees its own address space, mapped by the OS and MMU onto physical memory (and disk)", "Faster RAM", "GPU memory"], 1,
      "It gives isolation, lets programs use more memory than physically available, and simplifies linking.", {
        notes: ["Disk is only the backing store.", "Correct.", "No.", "No."],
      }),
    num("E", "With 4 KB pages, how many bits of a virtual address form the page offset?", 12, "4096 = 2¹², so 12 offset bits; the remaining bits are the page number."),
    mc("M", "What does the TLB do?", ["Stores files", "Caches recent virtual-to-physical page translations so most accesses skip the page-table walk", "Manages threads", "Encrypts memory"], 1,
      "A TLB miss costs a page-table walk; a TLB flush on context switch hurts.", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    ms("M", "What causes a page fault?", ["Accessing a page that's on disk (swapped out)", "First touch of a lazily allocated page", "A copy-on-write page being written", "Reading a register"], [0, 1, 2],
      "Not all page faults are errors; most are the OS doing lazy work.", {
        notes: ["Major fault.", "Minor fault.", "COW fault.", "No."],
      }),
    txt("M", "What do you call it when a system spends most of its time paging in and out instead of doing work?", ["thrashing"],
      "Thrashing: the working set exceeds RAM."),
    mc("H", "Why can a process's memory usage keep rising even though the program frees objects?", ["The OS ignores free", "Fragmentation: freed chunks can't be returned or reused for larger allocations; or a leak via lingering references", "Virtual memory is unlimited", "Pages are always 4 KB"], 1,
      "Allocators keep freed memory for reuse, and fragmentation prevents returning it. Also check for real leaks.", {
        notes: ["No.", "Correct.", "No.", "Unrelated."],
      }),
    open("M", "Stack vs heap: compare allocation, lifetime and typical problems.", [
      "Stack: automatic, LIFO, per thread, fast; lifetime tied to the function call",
      "Heap: dynamic, lifetime controlled by the program or GC, slower allocation",
      "Stack problems: overflow from deep recursion or big local arrays",
      "Heap problems: leaks, fragmentation, use-after-free (in manual languages)",
    ], "The stack holds call frames (locals, return addresses) per thread. Allocation is a pointer bump and objects die when the function returns. Its limit is small (MBs), so deep recursion overflows it. The heap holds dynamically sized or long-lived objects shared across calls. Allocation goes through an allocator or GC, and lifetimes are manual or collected. Risks are leaks, fragmentation and, in C/C++, dangling pointers and use-after-free."),
  ],

  synchronization: [
    mc("E", "What is a critical section?", ["A section of the disk", "Code that accesses shared state and must not run in more than one thread at a time", "Kernel code", "A failing test"], 1,
      "Mutual exclusion protects it.", {
        notes: ["No.", "Correct.", "Not necessarily.", "No."],
      }),
    mc("M", "What's the difference between a mutex and a counting semaphore?", ["None", "A mutex allows one holder (with ownership); a semaphore allows up to N concurrent holders and has no owner", "Semaphores are faster", "Mutexes work across machines"], 1,
      "Semaphores limit concurrency (e.g. a pool of 10 connections).", {
        notes: ["They differ.", "Correct.", "Not inherently.", "No."],
      }),
    ms("M", "Why must condition-variable waits be in a loop: while (!condition) wait()?", ["Spurious wakeups can occur", "Another thread may consume the condition before this one re-acquires the lock", "It's faster", "notify_all wakes everyone, but only some can proceed"], [0, 1, 3],
      "Always re-check the predicate after waking.", {
        notes: ["Correct.", "Correct.", "No.", "Correct."],
      }),
    num("M", "Two threads each run `count++` 1,000 times on a shared unsynchronised int starting at 0. What is the maximum possible final value?", 2000,
      "2000 if no updates are lost. Lost updates can make it much lower: the minimum possible is 2."),
    txt("M", "What do you call a lock that busy-waits in a loop instead of sleeping?", ["spinlock", "spin lock"],
      "A spinlock: good only for very short critical sections on multicore machines."),
    mc("H", "What does a memory barrier (fence) guarantee?", ["Mutual exclusion", "Ordering: memory operations before it become visible before those after it, preventing CPU or compiler reordering across it", "Garbage collection", "Faster code"], 1,
      "Locks include barriers; lock-free code must use them explicitly (or atomics with ordering).", {
        notes: ["No.", "Correct.", "No.", "Usually slower."],
      }),
    open("H", "Implement a bounded blocking queue with a mutex and condition variables (describe the logic).", [
      "Mutex protecting the buffer and count",
      "notFull and notEmpty condition variables",
      "put: while full, wait(notFull); insert; signal(notEmpty)",
      "take: while empty, wait(notEmpty); remove; signal(notFull)",
      "Waits in while-loops to handle spurious wakeups",
    ], "Keep a circular buffer, a count, one mutex and two condition variables. put(x): lock; while count == capacity, wait(notFull); add x; count++; signal(notEmpty); unlock. take(): lock; while count == 0, wait(notEmpty); remove an item; count−−; signal(notFull); unlock; return the item. Loops re-check after spurious wakeups or stolen signals."),
  ],

  deadlocks: [
    ms("M", "Which are the Coffman conditions that must all hold for deadlock?", ["Mutual exclusion", "Hold and wait", "No preemption", "Circular wait", "Starvation"], [0, 1, 2, 3],
      "All four must hold; breaking any one prevents deadlock (lock ordering breaks circular wait). Starvation is a different problem.", {
        notes: ["Correct.", "Correct.", "Correct.", "Correct.", "Related but not a deadlock condition."],
      }),
    mc("E", "Thread A holds lock 1 and waits for lock 2; thread B holds lock 2 and waits for lock 1. What's the simplest fix?", ["Add more threads", "Always acquire locks in the same global order (1 then 2)", "Use sleep()", "Increase priority"], 1,
      "Consistent ordering makes a cycle impossible.", {
        notes: ["No.", "Correct.", "Doesn't fix it.", "No."],
      }),
    ms("M", "Which strategies handle deadlock?", ["Prevention (break a Coffman condition)", "Avoidance (e.g. the Banker's algorithm)", "Detection and recovery (abort a victim)", "Ignoring it if rare (ostrich algorithm)"], [0, 1, 2, 3],
      "All four are recognised strategies; general-purpose OSes mostly ignore it, while databases detect and abort.", {
        notes: ["Valid.", "Valid.", "Valid.", "Valid in practice."],
      }),
    txt("M", "What do you call it when threads keep reacting to each other and changing state but make no progress?", ["livelock"],
      "Livelock: e.g. two people stepping aside in the same direction forever."),
    mc("M", "How does a database typically resolve a detected deadlock?", ["Waits forever", "Aborts one transaction (the victim) with an error; the app retries", "Merges the transactions", "Restarts the server"], 1,
      "Applications must be ready to retry.", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    num("H", "Dining philosophers: 5 philosophers and 5 forks. If every philosopher grabs their left fork at the same moment, how many can eat?", 0,
      "Each holds one fork and waits for another: a circular wait with nobody eating. Breaking the symmetry (one picks right first) fixes it."),
    open("M", "Your service hangs occasionally under load; thread dumps show threads BLOCKED waiting on each other's locks. What do you do?", [
      "Capture thread dumps and identify the lock cycle",
      "Fix with consistent lock ordering or smaller lock scope",
      "Prefer higher-level concurrency (concurrent collections, message passing)",
      "Add tryLock with timeouts and metrics to detect it in future",
      "Regression test or stress test",
    ], "Take several thread dumps (jstack, or the JVM's deadlock detection) and map which thread holds which lock while waiting for another to find the cycle. Fix the root cause: acquire locks in a global order, shrink critical sections so locks aren't nested, or replace hand-rolled locking with concurrent data structures or single-owner message passing. Add tryLock timeouts with logging as a safety net, and a stress test that reproduces the interleaving."),
  ],

  concurrency: [
    mc("E", "What's the difference between concurrency and parallelism?", ["None", "Concurrency is structuring many tasks to make progress (possibly interleaved); parallelism is executing at the same instant on several cores", "Parallelism needs threads, concurrency doesn't", "Concurrency is faster"], 1,
      "A single-core machine can be concurrent but not parallel.", {
        notes: ["They differ.", "Correct.", "Not exactly.", "No."],
      }),
    mc("M", "Why does an event loop (Node.js, asyncio) handle many connections with one thread?", ["It's magic", "Non-blocking I/O: while one request waits on the network, the loop serves others", "It uses hidden threads for everything", "It drops connections"], 1,
      "Great for I/O-bound work; CPU-heavy work blocks the loop.", {
        notes: ["No.", "Correct.", "Only some (e.g. file I/O in libuv).", "No."],
      }),
    ms("M", "What blocks a Node.js event loop?", ["A synchronous JSON.parse on a 200 MB string", "A tight CPU loop computing hashes", "fs.readFileSync in a request handler", "Awaiting a database query"], [0, 1, 2],
      "Awaiting yields to the loop; synchronous work doesn't.", {
        notes: ["Blocks.", "Blocks.", "Blocks.", "Doesn't block."],
      }),
    txt("M", "Which Go primitive passes values between goroutines, embodying 'share memory by communicating'?", ["channel", "channels", "chan"],
      "Channels: typed conduits that can also synchronise."),
    num("M", "A thread pool has 8 threads; each task waits on I/O 90% of the time and computes 10%. Roughly how many threads would keep 8 cores busy? (Use cores × (1 + wait/compute).)", 80,
      "8 × (1 + 0.9/0.1) = 8 × 10 = 80. CPU-bound pools want about one thread per core."),
    mc("H", "Two goroutines/threads increment a counter without synchronisation; tests pass locally. Why is that not proof of safety?", ["Tests are always right", "Races depend on timing and may surface only under load or on other hardware; use a race detector", "Counters are atomic", "Compilers prevent races"], 1,
      "Go's -race, ThreadSanitizer and similar tools catch races deterministically.", {
        notes: ["No.", "Correct.", "Not plain ints.", "No."],
      }),
    open("M", "Compare threads, async/await and processes for a web scraper fetching 10,000 URLs.", [
      "The work is I/O-bound: async/await or a thread pool both fit",
      "Async gives many concurrent requests with low overhead",
      "Processes only if parsing is CPU-heavy (or the GIL limits threads)",
      "Concurrency limits (semaphore), timeouts and retries regardless",
    ], "Fetching is I/O-bound, so async/await (aiohttp, Node fetch) handles thousands of in-flight requests on one thread cheaply; a thread pool also works with more overhead per request. If parsing pages is CPU-intensive, hand it to a process pool. Whatever you choose, cap concurrency with a semaphore (politeness and memory), set timeouts, retry with backoff, and respect robots.txt and rate limits."),
  ],

  "network-models": [
    ord("E", "Order the TCP/IP model's layers from top to bottom.", ["Application", "Transport", "Internet", "Link"],
      "HTTP lives at the application layer, TCP/UDP at transport, IP at internet, Ethernet/Wi-Fi at link."),
    mc("E", "At which layer does a router mainly operate?", ["Application", "Transport", "Network (IP)", "Physical only"], 2,
      "Routers forward packets by IP address; switches forward frames by MAC address (link layer).", {
        notes: ["No.", "No.", "Correct.", "No."],
      }),
    ms("M", "Which pairs are correct (protocol → layer)?", ["HTTP → application", "TCP → transport", "IP → network", "Ethernet → transport"], [0, 1, 2],
      "Ethernet is link layer.", {
        notes: ["Correct.", "Correct.", "Correct.", "Link layer."],
      }),
    txt("M", "What do you call wrapping data with each lower layer's header as it goes down the stack?", ["encapsulation"],
      "Encapsulation; the receiver decapsulates."),
    num("M", "How many usable host addresses does a /24 IPv4 subnet have?", 254, "2⁸ = 256 addresses, minus the network and broadcast addresses = 254."),
    mc("M", "What does NAT do on a home router?", ["Encrypts traffic", "Maps many private addresses to one public IP by rewriting addresses and ports", "Assigns domain names", "Blocks all incoming traffic by law"], 1,
      "That's why devices behind NAT aren't directly reachable without port forwarding.", {
        notes: ["No.", "Correct.", "That's DNS.", "A side effect, not the purpose."],
      }),
    open("M", "Trace what happens at each layer when your laptop sends an HTTP request to a server.", [
      "Application builds the HTTP request (after DNS resolution)",
      "Transport: TCP segments with ports and a handshake (TLS on top for HTTPS)",
      "Network: IP packets with source/destination addresses, routed hop by hop",
      "Link: frames to the next hop's MAC address (found via ARP)",
      "The reverse at the receiver",
    ], "The browser resolves the hostname via DNS, opens a TCP connection (three-way handshake, then TLS), and writes the HTTP request. TCP splits it into segments with port numbers and sequence numbers. IP wraps segments into packets addressed to the server, routed hop by hop. At each hop, the link layer frames the packet for the next device's MAC address, resolved by ARP on the local network. The server unwraps layer by layer and hands the bytes to the web server."),
  ],

  "tcp-udp": [
    ord("E", "Order TCP's three-way handshake.", ["Client sends SYN", "Server replies SYN-ACK", "Client sends ACK"],
      "Both sides agree initial sequence numbers before data flows."),
    mc("E", "Which suits live video calls better, and why?", ["TCP, because it's reliable", "UDP, because late data is useless; retransmission delays hurt more than occasional loss", "Neither", "FTP"], 1,
      "Real-time media tolerates loss but not delay. QUIC/WebRTC add selective reliability on UDP.", {
        notes: ["Head-of-line blocking adds latency.", "Correct.", "No.", "No."],
      }),
    ms("M", "Which does TCP provide?", ["Reliable, in-order byte stream", "Flow control (receiver window)", "Congestion control", "Message boundaries"], [0, 1, 2],
      "TCP is a byte stream; applications must frame messages themselves.", {
        notes: ["Correct.", "Correct.", "Correct.", "No: it's a stream."],
      }),
    txt("M", "What does TCP's sliding window (advertised by the receiver) protect against?", ["overwhelming the receiver", "flow control", "receiver overload", "buffer overflow"],
      "Flow control: the sender can't exceed the receiver's buffer space."),
    num("M", "Bandwidth-delay product: a 100 Mbps link with 80 ms round-trip time. How many megabytes can be in flight? (1 MB = 8 Mb.)", 1,
      "100 Mb/s × 0.08 s = 8 Mb = 1 MB. The TCP window must be at least this big to fill the pipe.", { tolerance: 0.01 }),
    mc("H", "Many connections stuck in TIME_WAIT on a client making short-lived calls: what's the usual fix?", ["Reboot", "Reuse connections (keep-alive/pooling) instead of opening one per request", "Disable TCP", "Increase the MTU"], 1,
      "TIME_WAIT is normal after an active close; connection reuse avoids churning ephemeral ports.", {
        notes: ["No.", "Correct.", "No.", "Irrelevant."],
      }),
    open("M", "Explain TCP congestion control in brief: slow start, congestion avoidance and reacting to loss.", [
      "Congestion window (cwnd) limits data in flight alongside the receiver window",
      "Slow start: cwnd grows exponentially until a threshold",
      "Congestion avoidance: additive increase (~1 MSS per RTT)",
      "On loss: multiplicative decrease (halve, or reset on timeout)",
      "Mentions modern variants (CUBIC, BBR)",
    ], "The sender keeps a congestion window limiting unacknowledged bytes. It starts small and doubles each RTT (slow start) until it hits ssthresh or loss occurs. It then grows linearly (additive increase). On loss detected by duplicate ACKs it halves the window (multiplicative decrease, fast recovery); on a timeout it falls back to slow start. This AIMD behaviour shares bandwidth fairly. CUBIC is Linux's default, and BBR models bandwidth and RTT instead of reacting to loss."),
  ],

  dns: [
    ord("M", "Order a recursive resolver's lookup of www.example.com with a cold cache.", ["Ask a root server, which refers to the .com TLD servers", "Ask a .com server, which refers to example.com's authoritative servers", "Ask the authoritative server for www.example.com", "Cache the answer for its TTL and return it to the client"],
      "Root → TLD → authoritative, with caching at every step afterwards."),
    mc("E", "Which DNS record maps a name to an IPv4 address?", ["MX", "A", "CNAME", "TXT"], 1,
      "AAAA is for IPv6; CNAME aliases one name to another; MX is for mail.", {
        notes: ["Mail.", "Correct.", "Alias.", "Arbitrary text (SPF, verification)."],
      }),
    ms("M", "Which statements about TTL are true?", ["It sets how long resolvers may cache a record", "Lower it before a planned migration so changes propagate quickly", "High TTLs reduce lookup latency and load", "TTL changes take effect instantly everywhere"], [0, 1, 2],
      "Old cached answers live until their previous TTL expires.", {
        notes: ["Correct.", "Correct.", "Correct.", "Caches honour the old TTL."],
      }),
    txt("M", "Which record type would you use to point blog.example.com at myapp.hosting.net?", ["CNAME"], "CNAME aliases one hostname to another (not allowed at the zone apex)."),
    mc("M", "DNS mostly uses which transport?", ["TCP only", "UDP port 53, falling back to TCP for large responses and zone transfers", "HTTP only", "ICMP"], 1,
      "DNS over HTTPS/TLS also exists for privacy.", {
        notes: ["No.", "Correct.", "DoH is an option, not the default.", "No."],
      }),
    mc("H", "Users report your site is down, but it works for you. DNS was changed an hour ago. Likely cause?", ["The server crashed", "Some resolvers still cache the old record until the old TTL expires", "TCP is broken", "The browser is outdated"], 1,
      "Check with dig against different resolvers; lower TTLs before migrations.", {
        notes: ["It works for you.", "Correct.", "No.", "No."],
      }),
    open("M", "How does DNS-based load balancing or failover work, and what are its limits?", [
      "Several A records or a health-checked DNS service returns healthy endpoints",
      "Geo-DNS can route users to the nearest region",
      "Limits: caching delays failover (TTL); clients may pin one IP",
      "Often combined with load balancers or anycast for fast failover",
    ], "DNS can return several addresses (round-robin) or, with managed DNS, answer based on health checks and geography, sending users to a healthy, nearby region. But resolvers and clients cache answers for the TTL (and sometimes longer), so failover is slow and imprecise, and DNS can't see per-request load. It's usually used for coarse regional routing, with real balancing done by load balancers or anycast."),
  ],

  "http-https": [
    mc("E", "Which status code means 'resource not found'?", ["200", "301", "404", "500"], 2,
      "4xx are client errors; 5xx are server errors.", {
        notes: ["OK.", "Moved permanently.", "Correct.", "Server error."],
      }),
    ms("M", "Which are idempotent HTTP methods by specification?", ["GET", "PUT", "DELETE", "POST"], [0, 1, 2],
      "Repeating them has the same effect as doing them once; POST isn't.", {
        notes: ["Correct.", "Correct.", "Correct.", "Not idempotent."],
      }),
    mc("M", "What does HTTP/2 add over HTTP/1.1?", ["Encryption", "Multiplexing many requests over one connection, header compression and binary framing", "A new set of methods", "UDP transport"], 1,
      "HTTP/3 then moves to QUIC over UDP to avoid TCP head-of-line blocking.", {
        notes: ["TLS is separate, though usually used.", "Correct.", "No.", "That's HTTP/3."],
      }),
    txt("M", "Which response header tells caches how long they may reuse a response?", ["Cache-Control", "cache control", "Expires"],
      "Cache-Control: max-age=…, with directives like no-store, private and immutable."),
    ord("H", "Order the main steps of a TLS 1.3 handshake.", ["ClientHello with supported ciphers and a key share", "ServerHello with its key share; both derive session keys", "Server sends its certificate and a signature proving key ownership (encrypted)", "Both send Finished; application data flows"],
      "TLS 1.3 needs one round trip (or zero with resumption)."),
    mc("M", "What does a browser check in a server's TLS certificate?", ["Only the expiry date", "That it chains to a trusted CA, matches the hostname and is valid (not expired or revoked)", "The server's IP", "The certificate's file size"], 1,
      "That's what stops a man-in-the-middle presenting their own certificate.", {
        notes: ["Not only.", "Correct.", "Not usually.", "No."],
      }),
    open("M", "Explain what happens when you type https://example.com and press Enter.", [
      "DNS resolution (with caching)",
      "TCP handshake then TLS handshake with certificate validation (or QUIC for HTTP/3)",
      "HTTP request and response; caching headers; redirects",
      "The browser parses HTML and fetches sub-resources, possibly over one multiplexed connection",
      "Rendering",
    ], "The browser checks its caches, then resolves example.com via DNS. It opens a TCP connection and completes a TLS handshake, verifying the certificate chain and hostname (HTTP/3 does this over QUIC). It sends GET / with headers and cookies; the server returns HTML (maybe after redirects) with caching headers. The browser parses the HTML, builds the DOM, fetches CSS/JS/images (multiplexed over HTTP/2 or 3), runs scripts, lays out and paints the page."),
  ],

  "rest-websockets": [
    mc("E", "Which technology gives a persistent two-way channel between browser and server?", ["REST", "WebSockets", "DNS", "SMTP"], 1,
      "WebSockets upgrade an HTTP connection into a full-duplex message stream.", {
        notes: ["Request/response.", "Correct.", "No.", "No."],
      }),
    mc("M", "When are Server-Sent Events enough instead of WebSockets?", ["Never", "When only the server pushes updates (feeds, notifications); SSE is plain HTTP and auto-reconnects", "For binary games", "For file uploads"], 1,
      "One-way push over HTTP is simpler to operate.", {
        notes: ["Often enough.", "Correct.", "Needs two-way.", "Not designed for it."],
      }),
    ms("M", "Which are operational concerns with WebSockets at scale?", ["Load balancers must support long-lived connections and upgrades", "Reconnection and state resync after disconnects", "Routing messages to the right server holding a user's socket", "They can't use TLS"], [0, 1, 2],
      "wss:// uses TLS.", {
        notes: ["Correct.", "Correct.", "Correct.", "They can (wss)."],
      }),
    txt("M", "Which HTTP status code does the server return to accept a WebSocket upgrade?", ["101", "101 Switching Protocols"], "101 Switching Protocols."),
    mc("M", "What is long polling?", ["Polling every hour", "The client sends a request that the server holds open until data is available (or a timeout), then the client immediately asks again", "A WebSocket variant", "DNS caching"], 1,
      "A fallback for push when WebSockets or SSE aren't available.", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    mc("H", "Why add heartbeats (ping/pong) to WebSocket connections?", ["To encrypt data", "Detect dead peers and keep idle connections alive through proxies and NATs that time them out", "To compress messages", "Required by HTTP"], 1,
      "Without them, half-open connections linger unnoticed.", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    open("M", "Choose between polling, long polling, SSE and WebSockets for: (a) a stock ticker, (b) collaborative editing, (c) checking a report's status every few minutes.", [
      "(a) SSE (or WebSockets): server-to-client stream",
      "(b) WebSockets: frequent two-way messages with low latency",
      "(c) Simple polling: infrequent and cheap",
      "Justifies with direction, frequency and operational cost",
    ], "(a) A ticker only pushes server → client, so SSE is simplest (auto-reconnect, HTTP-friendly); WebSockets also work. (b) Collaborative editing sends many small edits both ways with low latency: WebSockets. (c) A status check every few minutes is fine with plain polling. Holding a connection open for something that rarely changes wastes resources."),
  ],

  "net-troubleshooting": [
    mc("E", "Which tool checks basic reachability and round-trip time?", ["ping", "ls", "grep", "top"], 0,
      "ping uses ICMP echo; some hosts block it, so no reply isn't proof of downtime.", {
        notes: ["Correct.", "No.", "No.", "No."],
      }),
    mc("M", "Which tool shows each hop on the path to a host?", ["dig", "traceroute (tracert on Windows)", "netstat", "curl"], 1,
      "It sends probes with increasing TTL and reports which router dropped each one.", {
        notes: ["DNS.", "Correct.", "Sockets.", "HTTP."],
      }),
    ms("M", "curl to a service hangs. What would you check?", ["DNS resolution (dig/nslookup)", "Whether the port is reachable (nc -vz host port)", "Firewall/security group rules", "The colour scheme of the terminal"], [0, 1, 2],
      "Work up the stack: name → route → port → TLS → HTTP.", {
        notes: ["Correct.", "Correct.", "Correct.", "Irrelevant."],
      }),
    txt("M", "Which command-line tool queries DNS records in detail (e.g. `… example.com A +short`)?", ["dig", "nslookup", "host"], "dig (or nslookup/host)."),
    mc("M", "'Connection refused' vs 'connection timed out': what's the difference?", ["Same thing", "Refused: the host answered but nothing listens on that port (RST). Timed out: no answer, often a firewall or routing issue", "Refused means DNS failed", "Timed out means wrong password"], 1,
      "The distinction tells you where to look.", {
        notes: ["They differ.", "Correct.", "No.", "No."],
      }),
    mc("H", "TLS errors appear only from some clients after a certificate renewal. Likely cause?", ["The CPU is slow", "The server isn't sending the intermediate certificate, and only clients that cache intermediates succeed", "DNS TTL", "HTTP/2"], 1,
      "Serve the full chain. Test with openssl s_client -showcerts.", {
        notes: ["No.", "Correct.", "Unrelated.", "Unrelated."],
      }),
    open("M", "A service in Kubernetes can't reach a database. Describe a systematic debugging path.", [
      "Check DNS resolution from the pod (nslookup/dig of the DB host)",
      "Check TCP connectivity to the port (nc/telnet) from the pod",
      "Check network policies, security groups and firewall rules",
      "Check credentials and TLS settings once connected; read logs on both sides",
      "Isolate by testing from another pod or node",
    ], "Exec into the pod. Resolve the DB hostname (is DNS correct?), then test TCP to the port with nc -vz: refused means nothing is listening; timeout suggests network policy, security group or routing. Review Kubernetes NetworkPolicies, cloud security groups and the DB's allowed sources. If TCP works, test authentication and TLS (wrong CA, SSL mode) and read the DB logs for rejected connections. Compare with a debug pod in the same namespace and node to narrow it down."),
  ],
};
