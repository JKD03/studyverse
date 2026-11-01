import { problemsFor, yt, ytList, type ProblemDef, type TrackDef } from "./types";

const GS = "Gate Smashers";
const BBG = "ByteByteGo";

export const csTrack: TrackDef = {
  id: "cs",
  code: "E",
  title: "Core Computer Science",
  summary: "Operating systems and networking fundamentals that come up in interviews and production debugging.",
  overview: `Interviewers use OS and networking questions to check that you understand what your code actually runs on:
why a thread pool is sized the way it is, why a service hangs on a lock, what happens between typing a URL and seeing a page.

The OS half builds from processes to concurrency (with LeetCode's concurrency problems for practice).
The networking half builds from the protocol stack up to HTTP, TLS, WebSockets and troubleshooting.`,
  objectives: [
    "Explain processes, threads, scheduling and memory management",
    "Use synchronisation primitives correctly and reason about deadlocks",
    "Trace a request through DNS, TCP, TLS and HTTP",
    "Troubleshoot common network failures methodically",
  ],
  completionCriteria: "Complete every topic and pass each assessment; solve ≥60% of the concurrency problems.",
  color: "#a7f4d0",
  icon: "cpu",
  topics: [
    {
      id: "processes-threads", title: "Processes & Threads", hours: 2,
      summary: "Address spaces, PCBs, threads vs. processes, user vs. kernel threads and IPC.",
      objectives: ["Contrast processes and threads", "Explain what a thread shares and owns", "List IPC mechanisms"],
      quiz: [
        { q: "Threads of the same process share…", options: ["Stacks", "Heap and address space (code, globals, open files)", "Registers", "Program counters"], answer: 1, why: "Each thread has its own stack and registers.", kind: "concept" },
        { q: "A crash (segfault) in one thread typically…", options: ["Affects only that thread", "Terminates the whole process", "Is ignored", "Restarts the OS"], answer: 1, why: "Threads share one address space and process.", kind: "concept" },
        { q: "Which is NOT an IPC mechanism?", options: ["Pipes", "Shared memory", "Message queues", "Branch prediction"], answer: 3, why: "Branch prediction is a CPU optimisation.", kind: "concept" },
      ],
      resources: [
        yt("ITc09gOrqZk", "L-1.11: Process Vs Threads in Operating System", GS, "Process vs. thread comparison.", { language: "Hindi", primary: true }),
      ],
    },
    {
      id: "scheduling", title: "CPU Scheduling & Context Switching", hours: 2, prereqs: ["processes-threads"],
      summary: "Preemptive vs. cooperative scheduling, FCFS/SJF/RR/priority/MLFQ, and the cost of context switches.",
      objectives: ["Compare scheduling algorithms", "Explain what a context switch saves and costs", "Relate scheduling to thread-pool sizing"],
      quiz: [
        { q: "Round-robin with a very small time quantum causes…", options: ["Starvation", "High context-switch overhead", "No preemption", "FIFO behaviour"], answer: 1, why: "More time is spent switching than working.", kind: "concept" },
        { q: "Shortest Job First minimises…", options: ["Throughput", "Average waiting time (if burst lengths are known)", "Context switches", "Memory use"], answer: 1, why: "But it can starve long jobs.", kind: "concept" },
        { q: "For CPU-bound work, a thread pool is typically sized around…", options: ["1", "Number of cores", "1000", "Number of requests"], answer: 1, why: "More threads only add switching overhead.", kind: "scenario" },
      ],
      resources: [
        yt("zFnrUVqtiOY", "L-2.1: Process Scheduling Algorithms (Preemption Vs Non-Preemption) | CPU Scheduling in OS", GS, "Scheduling fundamentals.", { language: "Hindi", primary: true }),
        yt("MZdVAVMgNpA", "L-2.3: First Come First Serve(FCFS) CPU Scheduling Algorithm with Example", GS, "FCFS with examples.", { language: "Hindi" }),
      ],
    },
    {
      id: "memory", title: "Memory Management & Virtual Memory", hours: 3, prereqs: ["processes-threads"],
      summary: "Stack vs. heap, paging, page tables, TLB, page faults, thrashing and memory-mapped files.",
      objectives: ["Explain virtual-to-physical translation", "Describe page faults and replacement policies", "Recognise thrashing"],
      quiz: [
        { q: "The TLB caches…", options: ["Disk blocks", "Recent virtual-to-physical page translations", "DNS records", "Instructions"], answer: 1, why: "It avoids walking page tables on every access.", kind: "concept" },
        { q: "A page fault occurs when…", options: ["The CPU overheats", "A referenced page isn't in physical memory (or access is invalid)", "The stack overflows", "A file is deleted"], answer: 1, why: "The OS loads the page or raises an error.", kind: "concept" },
        { q: "Thrashing is…", options: ["Fast paging", "Excessive paging because working sets don't fit in RAM", "A scheduling algorithm", "Garbage collection"], answer: 1, why: "The system spends most time swapping.", kind: "concept" },
      ],
      resources: [
        yt("o2_iCzS9-ZQ", "L-5.19: Virtual Memory | Page fault | Significance of virtual memory | Operating System", GS, "Virtual memory and page faults.", { language: "Hindi", primary: true }),
        yt("6c-mOFZwP_8", "L-5.9: What is Paging | Memory management |  Operating System", GS, "Paging explained.", { language: "Hindi" }),
      ],
    },
    {
      id: "synchronization", title: "Synchronisation: Mutexes & Semaphores", hours: 3, prereqs: ["processes-threads"],
      summary: "Race conditions, critical sections, mutexes, semaphores, condition variables and monitors.",
      objectives: ["Identify race conditions", "Choose mutex vs. semaphore vs. condition variable", "Implement producer–consumer"],
      quiz: [
        { q: "A counting semaphore initialised to 5 allows…", options: ["One thread", "Up to five concurrent holders", "Unlimited access", "Only reads"], answer: 1, why: "wait() decrements; it blocks at zero.", kind: "concept" },
        { q: "A key difference between a mutex and a binary semaphore is…", options: ["None", "A mutex has ownership — only the locker should unlock it", "Semaphores are faster always", "Mutexes count"], answer: 1, why: "Semaphores are signalling primitives without ownership.", kind: "concept" },
        { q: "Condition variable waits should be in a while loop because…", options: ["Style", "Spurious wakeups and changed conditions must be rechecked", "It's faster", "Compilers require it"], answer: 1, why: "Always re-check the predicate after waking.", kind: "explain" },
      ],
      resources: [
        yt("eoGkJWgxurQ", "L-3.8: Semaphores | Wait, Signal Operation | Counting Semaphore | Example| Operating system", GS, "Counting semaphores.", { language: "Hindi", primary: true }),
        yt("l5-3mbBV1BQ", "L-3.9: What is Binary Semaphore | Easiest Explanation | Operating system", GS, "Binary semaphores.", { language: "Hindi" }),
      ],
    },
    {
      id: "deadlocks", title: "Deadlocks", hours: 2, prereqs: ["synchronization"],
      summary: "Coffman conditions, prevention, avoidance (Banker's), detection and recovery; livelock and starvation.",
      objectives: ["State the four necessary conditions", "Prevent deadlocks in real code", "Distinguish deadlock, livelock and starvation"],
      quiz: [
        { q: "Which is NOT a necessary condition for deadlock?", options: ["Mutual exclusion", "Hold and wait", "Preemption", "Circular wait"], answer: 2, why: "The condition is NO preemption.", kind: "concept" },
        { q: "The most practical prevention in application code is…", options: ["Banker's algorithm", "Acquiring locks in a global order", "Rebooting", "Disabling threads"], answer: 1, why: "It breaks circular wait.", kind: "scenario" },
        { q: "Livelock means…", options: ["Threads are blocked", "Threads keep changing state in response to each other but make no progress", "Memory leak", "Normal operation"], answer: 1, why: "Like two people repeatedly stepping aside in a corridor.", kind: "concept" },
      ],
      resources: [
        yt("rWFH6PLOIEI", "L-4.1: DEADLOCK concept | Example | Necessary condition | Operating System", GS, "Deadlock conditions with examples.", { language: "Hindi", primary: true }),
      ],
    },
    {
      id: "concurrency", title: "Concurrency in Practice", hours: 4, prereqs: ["synchronization", "deadlocks"],
      summary: "Thread pools, futures, async I/O, memory visibility, atomics and classic coordination problems.",
      objectives: ["Choose threads vs. async I/O", "Explain visibility and happens-before", "Solve coordination problems with primitives"],
      quiz: [
        { q: "For thousands of mostly idle network connections, a good fit is…", options: ["One OS thread each", "Event-loop / async I/O (or virtual threads)", "One process each", "Busy-waiting"], answer: 1, why: "Async multiplexes many connections cheaply.", kind: "scenario" },
        { q: "Without synchronisation, a write by one thread…", options: ["Is always visible immediately", "May not become visible to other threads (caching/reordering)", "Crashes", "Is atomic"], answer: 1, why: "Use volatile/atomics/locks for visibility.", kind: "concept" },
        { q: "Python's GIL means CPU-bound threads…", options: ["Run fully in parallel", "Mostly don't run Python bytecode in parallel; use processes", "Are faster", "Can't be created"], answer: 1, why: "I/O-bound threads still benefit.", kind: "concept" },
      ],
      resources: [
        ytList("PLxCzCOWd7aiGz9donHRrE9I3Mwn6XdP8p", "Operating System (Complete Playlist)", GS, "Full OS course.", { language: "Hindi", primary: true }),
      ],
      completion: { notes: true, quizPct: 65, coreSolvedPct: 60 },
    },
    {
      id: "network-models", title: "OSI & TCP/IP Models", hours: 2,
      summary: "Layers, encapsulation, and where common protocols and devices sit.",
      objectives: ["Map protocols to layers", "Explain encapsulation", "Use layers to reason about failures"],
      quiz: [
        { q: "TCP and UDP operate at the…", options: ["Network layer", "Transport layer", "Application layer", "Physical layer"], answer: 1, why: "Layer 4 in OSI.", kind: "concept" },
        { q: "IP addresses and routing belong to the…", options: ["Network layer", "Data link layer", "Session layer", "Transport layer"], answer: 0, why: "Layer 3.", kind: "concept" },
        { q: "An L7 load balancer understands…", options: ["Only IPs", "Application protocols like HTTP", "Ethernet frames only", "Electrical signals"], answer: 1, why: "Layer 7 is the application layer.", kind: "concept" },
      ],
      resources: [
        yt("0y6FtKsg6J4", "What is OSI Model | Real World Examples", BBG, "OSI layers with real examples.", { language: "English", primary: true }),
        yt("P6SZLcGE4us", "Top 8 Most Popular Network Protocols Explained", BBG, "Common protocols overview.", { language: "English" }),
      ],
    },
    {
      id: "tcp-udp", title: "TCP vs. UDP", hours: 2, prereqs: ["network-models"],
      summary: "Handshakes, reliability, flow and congestion control, head-of-line blocking, and when UDP wins.",
      objectives: ["Explain the three-way handshake and teardown", "Contrast reliability guarantees", "Choose TCP or UDP for a use case"],
      quiz: [
        { q: "The TCP three-way handshake is…", options: ["SYN, ACK, FIN", "SYN, SYN-ACK, ACK", "HELLO, OK, GO", "ACK, ACK, ACK"], answer: 1, why: "Establishes sequence numbers both ways.", kind: "concept" },
        { q: "UDP is a good fit for…", options: ["Bank transfers", "Real-time voice/video and DNS queries", "File downloads", "Email"], answer: 1, why: "Low latency matters more than retransmitting late packets.", kind: "scenario" },
        { q: "Congestion control in TCP…", options: ["Encrypts data", "Adjusts sending rate to avoid overloading the network", "Orders packets", "Assigns ports"], answer: 1, why: "Slow start, congestion avoidance, etc.", kind: "concept" },
      ],
      resources: [
        yt("Xu85vTSZRWs", "TCP vs UDP Explained Visually", "ByteQuest", "Visual comparison of TCP and UDP.", { language: "English", primary: true }),
        yt("uwoD5YsGACg", "TCP vs UDP Comparison", "PowerCert Animated Videos", "Animated comparison.", { language: "English" }),
      ],
    },
    {
      id: "dns", title: "DNS", hours: 1, prereqs: ["network-models"],
      summary: "Resolution path, record types, TTLs and caching, and DNS in system design.",
      objectives: ["Trace a DNS lookup", "Know A, AAAA, CNAME, MX, TXT, NS records", "Reason about TTLs during migrations"],
      quiz: [
        { q: "A CNAME record maps…", options: ["A name to an IPv4 address", "A name to another name", "Mail servers", "Reverse lookups"], answer: 1, why: "Aliases point to a canonical name.", kind: "concept" },
        { q: "Before migrating a service to a new IP, you should…", options: ["Raise the TTL", "Lower the TTL in advance", "Delete the record", "Use UDP"], answer: 1, why: "Caches then expire quickly when you switch.", kind: "scenario" },
        { q: "DNS queries usually use…", options: ["UDP port 53 (TCP for large responses)", "TCP port 80", "UDP port 443", "ICMP"], answer: 0, why: "UDP for speed; TCP fallback.", kind: "concept" },
      ],
      resources: [
        yt("27r4Bzuj5NQ", "Everything You Need to Know About DNS: Crash Course System Design #4", BBG, "DNS resolution and records.", { language: "English", primary: true }),
      ],
    },
    {
      id: "http-https", title: "HTTP, HTTPS & TLS", hours: 3, prereqs: ["tcp-udp", "dns"],
      summary: "HTTP semantics, headers, caching, HTTP/1.1 vs. 2 vs. 3, TLS handshakes and certificates.",
      objectives: ["Explain request/response semantics and caching headers", "Compare HTTP versions", "Describe what TLS guarantees"],
      quiz: [
        { q: "HTTP/2's key improvement over HTTP/1.1 is…", options: ["Encryption", "Multiplexing many streams over one connection", "Using UDP", "Removing headers"], answer: 1, why: "Avoids opening many connections; HTTP/3 runs over QUIC/UDP.", kind: "concept" },
        { q: "TLS provides…", options: ["Only compression", "Confidentiality, integrity and server authentication", "Load balancing", "Caching"], answer: 1, why: "Certificates authenticate; symmetric keys encrypt.", kind: "concept" },
        { q: "Cache-Control: no-store means…", options: ["Cache for a day", "Never store the response in any cache", "Revalidate each time", "Only CDN may cache"], answer: 1, why: "no-cache means 'revalidate'; no-store means 'don't store'.", kind: "concept" },
      ],
      resources: [
        yt("j9QmMEWmcfo", "SSL, TLS, HTTPS Explained", BBG, "How TLS secures HTTP.", { language: "English", primary: true }),
        yt("UMwQjFzTQXw", "HTTP 1 Vs HTTP 2 Vs HTTP 3!", BBG, "HTTP versions compared.", { language: "English" }),
        yt("AlkDbnbv7dk", "What happens when you type a URL into your browser?", BBG, "The full request journey.", { language: "English" }),
      ],
    },
    {
      id: "rest-websockets", title: "REST, WebSockets & Connection Management", hours: 2, prereqs: ["http-https"],
      summary: "REST constraints, keep-alive and pooling, long polling vs. SSE vs. WebSockets, timeouts.",
      objectives: ["Choose a real-time transport", "Use connection pooling and keep-alive", "Set sensible timeouts"],
      quiz: [
        { q: "Server-Sent Events are…", options: ["Bidirectional", "One-way server-to-client streaming over HTTP", "UDP-based", "Binary only"], answer: 1, why: "WebSockets are bidirectional.", kind: "concept" },
        { q: "Reusing HTTP connections via keep-alive/pooling avoids…", options: ["DNS entirely", "Repeated TCP and TLS handshakes", "Compression", "Authentication"], answer: 1, why: "Handshakes add round trips.", kind: "concept" },
        { q: "A client without a read timeout calling a hung server will…", options: ["Retry automatically", "Wait indefinitely, tying up resources", "Fail fast", "Use UDP"], answer: 1, why: "Always set connect and read timeouts.", kind: "scenario" },
      ],
      resources: [
        yt("1BfCnjr_Vjg", "WebSockets in 100 Seconds & Beyond with Socket.io", "Fireship", "WebSockets quick overview.", { language: "English", primary: true }),
        yt("-MTSQjw5DrM", "RESTful APIs in 100 Seconds // Build an API from Scratch with Node.js Express", "Fireship", "REST quick overview.", { language: "English" }),
      ],
    },
    {
      id: "net-troubleshooting", title: "Network Troubleshooting", hours: 2, prereqs: ["rest-websockets"],
      summary: "A layered method and the tools: ping, traceroute, dig, curl, netstat/ss, tcpdump.",
      objectives: ["Debug connectivity layer by layer", "Use the right tool for each layer", "Interpret common errors"],
      quiz: [
        { q: "'Connection refused' usually means…", options: ["DNS failed", "The host is reachable but nothing listens on that port (or it's rejected)", "TLS expired", "Timeout"], answer: 1, why: "A RST came back.", kind: "scenario" },
        { q: "Which tool checks DNS resolution?", options: ["dig / nslookup", "tcpdump only", "top", "chmod"], answer: 0, why: "dig shows records and TTLs.", kind: "concept" },
        { q: "Connection timeouts (not refusals) often point to…", options: ["Wrong password", "Firewalls/security groups dropping packets or routing issues", "Bad JSON", "Too many logs"], answer: 1, why: "Dropped packets get no reply at all.", kind: "scenario" },
      ],
      resources: [
        ytList("PLxCzCOWd7aiGFBD2-2joCpWOLUrDLvVV_", "Computer Networks (Complete Playlist)", GS, "Full networking course.", { language: "Hindi", primary: true }),
      ],
    },
  ],
};

export const csTrackResources = [
  ytList("PLxCzCOWd7aiGz9donHRrE9I3Mwn6XdP8p", "Operating System (Complete Playlist)", GS, "Complete OS course.", { language: "Hindi", primary: true }),
  ytList("PLxCzCOWd7aiGFBD2-2joCpWOLUrDLvVV_", "Computer Networks (Complete Playlist)", GS, "Complete networking course.", { language: "Hindi" }),
];

export const csProblems: ProblemDef[] = problemsFor("concurrency", [
  ["print-in-order", "Print in Order", "E", "ordering with signals", 15, "foundation", "Two latches/semaphores: first releases second, second releases third."],
  ["print-foobar-alternately", "Print FooBar Alternately", "M", "ping-pong semaphores", 20, "core", "Two semaphores starting at 1 and 0, each thread releases the other."],
  ["print-zero-even-odd", "Print Zero Even Odd", "M", "three-way coordination", 25, "core", "Zero thread decides who goes next based on parity."],
  ["building-h2o", "Building H2O", "M", "barrier + semaphores", 25, "core", "Allow two H and one O per molecule; use a barrier to group them."],
  ["fizz-buzz-multithreaded", "Fizz Buzz Multithreaded", "M", "condition coordination", 25, "core", "One shared counter; each thread waits until it's their number type."],
  ["the-dining-philosophers", "The Dining Philosophers", "M", "deadlock avoidance", 30, "revision", "Break the cycle: order forks, or limit concurrent diners to n−1."],
]);
