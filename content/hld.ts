import { yt, ytList, type TopicDef, type TrackDef } from "./types";

const BBG = "ByteByteGo";
const GSEN = "Gaurav Sen";
const HELLO = "Hello Interview";

/** Every case study walks the same interview-shaped path. */
function caseStudy(t: Omit<TopicDef, "kind" | "checklist" | "completion" | "mastery"> & { focus: string[] }): TopicDef {
  const { focus, ...rest } = t;
  return {
    ...rest,
    kind: "case_study",
    checklist: [
      "Write functional and non-functional requirements (with explicit out-of-scope items)",
      "Do a back-of-the-envelope estimate: QPS (peak), storage and bandwidth",
      "Define the core API endpoints with request/response shapes",
      "Choose the datastore(s) and sketch the data model",
      "Draw the high-level architecture and walk one request end to end",
      ...focus,
      "Identify bottlenecks and single points of failure, and how you'd scale them",
      "Summarise the key trade-offs you made and what you'd revisit with more time",
    ],
    completion: { notes: true, quizPct: 65, checklist: true },
    mastery: { quizPct: 80, revisionsPassed: 1 },
  };
}

export const hldTrack: TrackDef = {
  id: "hld",
  code: "B",
  title: "High-Level System Design",
  summary: "Requirements, estimation, building blocks, distributed-systems trade-offs and seven guided case studies.",
  overview: `SDE-2 loops almost always include a system design round. You are expected to drive the conversation:
clarify requirements, estimate scale, propose an architecture, go deep on one or two components, and discuss trade-offs.

The first twelve topics are building blocks. The seven case studies then make you assemble them. Each case study has a
checklist that mirrors a 45-minute interview — tick each step only after you've written it down or explained it aloud to your partner.`,
  objectives: [
    "Run a structured 45-minute design interview from requirements to trade-offs",
    "Estimate traffic, storage and bandwidth to justify design choices",
    "Choose between caching, replication, sharding, queues and consistency models",
    "Design seven common systems and defend the trade-offs",
  ],
  completionCriteria: "Complete every building-block topic and all seven case-study checklists, and pass each assessment.",
  color: "#b9a7f4",
  icon: "network",
  topics: [
    {
      id: "sd-framework", title: "Requirements & the Interview Framework", hours: 3,
      summary: "Functional vs. non-functional requirements, scoping, and a repeatable structure for design rounds.",
      objectives: ["Separate functional and non-functional requirements", "Scope a problem in under five minutes", "Use a consistent interview structure"],
      quiz: [
        { q: "Which is a non-functional requirement?", options: ["Users can upload photos", "99.9% of reads complete in < 200 ms", "Users can follow others", "Admins can ban users"], answer: 1, why: "Latency, availability, durability and scale are qualities of the system, not features.", kind: "concept" },
        { q: "What should you do first in a design interview?", options: ["Draw the database schema", "Clarify requirements and scope", "Pick Kafka", "Estimate cost in dollars"], answer: 1, why: "Designing the wrong system well still fails the round.", kind: "scenario" },
        { q: "Why state what is out of scope?", options: ["To finish faster", "It focuses time on what matters and shows judgment", "Interviewers require it legally", "It reduces QPS"], answer: 1, why: "Explicit scoping is a senior signal.", kind: "explain" },
      ],
      resources: [
        yt("i7twT3x5yv8", "System Design Interview: A Step-By-Step Guide", BBG, "A step-by-step structure for design interviews.", { language: "English", primary: true }),
        yt("o-k7h2G3Gco", "How to Crack Any System Design Interview", BBG, "How interviewers evaluate design rounds.", { language: "English" }),
      ],
    },
    {
      id: "estimation", title: "Capacity Estimation", hours: 2, prereqs: ["sd-framework"],
      summary: "Back-of-the-envelope maths for QPS, storage, bandwidth and memory — and how numbers drive design.",
      objectives: ["Convert DAU into average and peak QPS", "Estimate storage growth over years", "Use latency numbers to reason about design"],
      quiz: [
        { q: "10 M DAU each making 10 requests/day is roughly how many requests per second on average?", options: ["~12", "~1 200", "~120 000", "~12 000 000"], answer: 1, why: "10⁸ / 86 400 ≈ 1 160 QPS.", kind: "scenario" },
        { q: "A common rule of thumb for peak traffic is…", options: ["Equal to average", "2–3× the average (or more for spiky products)", "0.5× average", "100× average"], answer: 1, why: "Traffic is not uniform; design for peaks.", kind: "concept" },
        { q: "Storing 1 KB per write at 1 000 writes/s for a year needs about…", options: ["3 GB", "30 GB", "~31 TB", "300 PB"], answer: 2, why: "1 KB × 1 000 × 31.5 M s ≈ 31.5 TB.", kind: "scenario" },
      ],
      resources: [
        yt("UC5xf8FbdJc", "Back-Of-The-Envelope Estimation / Capacity Planning", BBG, "Estimation techniques with worked numbers.", { language: "English", primary: true }),
      ],
    },
    {
      id: "api-design", title: "API Design", hours: 3, prereqs: ["sd-framework"],
      summary: "REST resources, pagination, idempotency, versioning, error contracts and when to use RPC or streaming.",
      objectives: ["Design resource-oriented REST endpoints", "Use cursor pagination and idempotency keys", "Choose REST vs. gRPC vs. WebSockets"],
      quiz: [
        { q: "Why prefer cursor pagination over OFFSET for large, changing datasets?", options: ["It's shorter to write", "OFFSET gets slower with depth and skips/duplicates rows when data changes", "Cursors are required by HTTP", "It sorts automatically"], answer: 1, why: "A cursor seeks from a stable position using an index.", kind: "concept" },
        { q: "An idempotency key on POST /payments ensures…", options: ["Faster responses", "Retries don't create duplicate charges", "Encryption", "Rate limiting"], answer: 1, why: "The server stores the result per key and replays it on retry.", kind: "concept" },
        { q: "Which HTTP method is NOT idempotent by definition?", options: ["GET", "PUT", "DELETE", "POST"], answer: 3, why: "Repeating a POST can create multiple resources.", kind: "concept" },
      ],
      resources: [
        yt("_gQaygjm_hg", "Good APIs Vs Bad APIs: 7 Tips for API Design", BBG, "Practical API design guidelines.", { language: "English", primary: true }),
        yt("14K_a2kKTxU", "API Pagination: Making Billions of Products Scrolling Possible", BBG, "Offset vs. cursor pagination.", { language: "English" }),
        yt("m6DtqSb1BDM", "Build a robust Payments service using Idempotency Keys", "Arpit Bhayani", "Implementing idempotency keys end to end.", { language: "English" }),
      ],
    },
    {
      id: "data-modeling", title: "Data Modeling & SQL vs. NoSQL", hours: 3, prereqs: ["sd-framework"],
      summary: "Choosing relational, key-value, document, wide-column or graph stores from access patterns.",
      objectives: ["Model data from access patterns", "Compare SQL and NoSQL trade-offs honestly", "Pick partition keys that avoid hot spots"],
      quiz: [
        { q: "A strong reason to choose a relational database is…", options: ["Unlimited horizontal writes", "Multi-row transactions and flexible ad-hoc queries/joins", "No schema", "Lower latency always"], answer: 1, why: "ACID transactions and joins are relational strengths.", kind: "concept" },
        { q: "Wide-column stores like Cassandra are best when…", options: ["You need complex joins", "You have huge write volume with known query patterns by partition key", "Data is tiny", "You need strong cross-row transactions"], answer: 1, why: "They're designed around partition-key access and high write throughput.", kind: "scenario" },
        { q: "A hot partition is caused by…", options: ["Too many replicas", "A partition key that concentrates traffic on one shard", "Using SQL", "Small values"], answer: 1, why: "E.g., partitioning by celebrity user id or by date.", kind: "concept" },
      ],
      resources: [
        yt("kkeFE6iRfMM", "How To Choose The Right Database?", BBG, "Database categories and selection criteria.", { language: "English", primary: true }),
        yt("QzLhb1WBFjQ", "SQL vs NoSQL - Tradeoffs", GSEN, "SQL vs. NoSQL trade-offs in design interviews.", { language: "English" }),
      ],
    },
    {
      id: "load-balancing", title: "Load Balancing & Proxies", hours: 2, prereqs: ["sd-framework"],
      summary: "L4 vs. L7 balancing, algorithms, health checks, reverse proxies and API gateways.",
      objectives: ["Explain L4 vs. L7 load balancing", "Choose a balancing algorithm", "Avoid the load balancer becoming a SPOF"],
      quiz: [
        { q: "An L7 load balancer can route based on…", options: ["Only IP and port", "HTTP path, headers and cookies", "MAC address", "Disk usage"], answer: 1, why: "L7 understands the application protocol.", kind: "concept" },
        { q: "Least-connections balancing is preferable to round-robin when…", options: ["All requests are identical", "Request durations vary widely", "There is one server", "Using UDP only"], answer: 1, why: "It accounts for servers still busy with long requests.", kind: "scenario" },
        { q: "Sticky sessions are a smell because…", options: ["They're slow", "They make servers stateful, hurting failover and even load", "They need TLS", "They break DNS"], answer: 1, why: "Prefer stateless servers with shared session storage.", kind: "explain" },
      ],
      resources: [
        yt("LQuuoHTyYz8", "What is a LOAD BALANCER really about?", BBG, "What load balancers do and where they sit.", { language: "English", primary: true }),
        yt("dBmxNsS3BGE", "Top 6 Load Balancing Algorithms Every Developer Should Know", BBG, "Round robin, least connections, hashing and more.", { language: "English" }),
        yt("RqfaTIWc3LQ", "Reverse Proxy vs API Gateway vs Load Balancer", BBG, "Distinguishing the three components.", { language: "English" }),
      ],
    },
    {
      id: "caching", title: "Caching & CDNs", hours: 3, prereqs: ["load-balancing", "data-modeling"],
      summary: "Cache-aside, write-through/back, eviction, invalidation, stampedes, and edge caching with CDNs.",
      objectives: ["Pick a caching strategy and eviction policy", "Handle invalidation, TTLs and stampedes", "Decide what belongs on a CDN"],
      quiz: [
        { q: "In cache-aside, on a cache miss the application…", options: ["Returns an error", "Reads the database, then populates the cache", "Writes to the cache only", "Calls the CDN"], answer: 1, why: "The app owns loading data into the cache.", kind: "concept" },
        { q: "A cache stampede happens when…", options: ["The cache is too big", "A hot key expires and many requests hit the database at once", "TTL is infinite", "Keys are short"], answer: 1, why: "Mitigate with request coalescing, locks or jittered TTLs.", kind: "concept" },
        { q: "What is a good fit for a CDN?", options: ["Per-user bank balances", "Static assets and cacheable media", "Write-heavy counters", "Database transactions"], answer: 1, why: "CDNs cache content close to users at the edge.", kind: "scenario" },
      ],
      resources: [
        yt("dGAgxozNWFE", "Cache Systems Every Developer Should Know", BBG, "Cache layers from browser to database.", { language: "English", primary: true }),
        yt("wh98s0XhMmQ", "Caching Pitfalls Every Developer Should Know", BBG, "Stampedes, penetration and avalanche.", { language: "English" }),
        yt("RI9np1LWzqw", "What Is A CDN? How Does It Work?", BBG, "How CDNs serve content from the edge.", { language: "English" }),
      ],
    },
    {
      id: "replication-sharding", title: "Replication, Partitioning & Sharding", hours: 4, prereqs: ["data-modeling"],
      summary: "Leader-follower and multi-leader replication, replication lag, sharding strategies and consistent hashing.",
      objectives: ["Explain sync vs. async replication and lag", "Compare range, hash and directory sharding", "Use consistent hashing to rebalance"],
      quiz: [
        { q: "Asynchronous replication risks…", options: ["Slower writes", "Losing recent writes on leader failure and stale reads from followers", "No reads", "Higher consistency"], answer: 1, why: "Followers may lag behind the leader.", kind: "concept" },
        { q: "Consistent hashing minimises…", options: ["Latency", "The number of keys that move when nodes are added or removed", "Storage", "Replication"], answer: 1, why: "Only keys between neighbours on the ring move.", kind: "concept" },
        { q: "Range-based sharding by timestamp tends to cause…", options: ["Even load", "A hot shard for recent data", "Fewer queries", "No rebalancing"], answer: 1, why: "All new writes land in the latest range.", kind: "scenario" },
      ],
      resources: [
        yt("_1IKwnbscQU", "7 Must-know Strategies to Scale Your Database", BBG, "Indexes, replication, sharding and more.", { language: "English", primary: true }),
        yt("5faMjKuB9bc", "What is DATABASE SHARDING?", GSEN, "Sharding fundamentals.", { language: "English" }),
        yt("UF9Iqmg94tk", "Consistent Hashing | Algorithms You Should Know #1", BBG, "Consistent hashing and virtual nodes.", { language: "English" }),
        yt("aE2UPg3Ckck", "All Types of Database Replication Discussed", "Hussein Nasser", "Synchronous, asynchronous and multi-master replication.", { language: "English" }),
      ],
    },
    {
      id: "queues", title: "Message Queues & Async Processing", hours: 3, prereqs: ["load-balancing"],
      summary: "Queues vs. logs (Kafka), delivery semantics, consumer groups, back-pressure, retries and DLQs.",
      objectives: ["Decide when to go asynchronous", "Explain at-least-once delivery and idempotent consumers", "Design retries with dead-letter queues"],
      quiz: [
        { q: "With at-least-once delivery, consumers must be…", options: ["Single-threaded", "Idempotent", "Stateless only", "Written in Java"], answer: 1, why: "Duplicates will happen; processing twice must be safe.", kind: "concept" },
        { q: "Kafka preserves ordering…", options: ["Globally across a topic", "Within a partition", "Never", "Only for small messages"], answer: 1, why: "Choose the partition key to keep related events ordered.", kind: "concept" },
        { q: "A dead-letter queue is for…", options: ["Deleted users", "Messages that repeatedly fail processing", "High-priority messages", "Encryption keys"], answer: 1, why: "It isolates poison messages for inspection.", kind: "concept" },
      ],
      resources: [
        yt("-RDyEFvnTXI", "Apache Kafka Fundamentals You Should Know", BBG, "Topics, partitions, consumer groups and offsets.", { language: "English", primary: true }),
        yt("UNUz1-msbOM", "System Design: Why is Kafka fast?", BBG, "Sequential I/O and zero-copy explained.", { language: "English" }),
      ],
    },
    {
      id: "rate-limiting", title: "Rate Limiting", hours: 2, prereqs: ["caching"],
      summary: "Token bucket, leaky bucket, fixed and sliding windows, and distributed counters.",
      objectives: ["Compare rate-limiting algorithms", "Place limiters at the right layer", "Return correct responses and headers"],
      quiz: [
        { q: "Token bucket allows…", options: ["No bursts", "Bursts up to the bucket size while enforcing an average rate", "Unlimited requests", "Only one request per minute"], answer: 1, why: "Tokens refill at a fixed rate; a full bucket permits a burst.", kind: "concept" },
        { q: "Fixed-window counters can allow…", options: ["Exactly the limit always", "Up to 2× the limit around a window boundary", "Fewer than the limit", "No requests"], answer: 1, why: "Requests at the end of one window and start of the next both count separately.", kind: "concept" },
        { q: "The standard HTTP status for rate-limited requests is…", options: ["403", "404", "429", "503"], answer: 2, why: "429 Too Many Requests, ideally with Retry-After.", kind: "concept" },
      ],
      resources: [
        yt("YXkOdWBwqaA", "Rate Limiter System Design: Token Bucket, Leaky Bucket, Scaling", BBG, "Algorithms and distributed rate limiting.", { language: "English", primary: true }),
      ],
    },
    {
      id: "consistency", title: "Consistency, Availability & Distributed Systems", hours: 4, prereqs: ["replication-sharding", "queues"],
      summary: "CAP and PACELC, consistency models, quorums, consensus, clocks and idempotency.",
      objectives: ["Explain CAP/PACELC with real examples", "Use quorum reads/writes", "Recognise when you need consensus"],
      quiz: [
        { q: "CAP says that during a network partition a system must choose between…", options: ["Latency and throughput", "Consistency and availability", "SQL and NoSQL", "Caching and sharding"], answer: 1, why: "Partition tolerance isn't optional in distributed systems.", kind: "concept" },
        { q: "With N replicas, quorum reads/writes satisfy R + W > N so that…", options: ["Writes are faster", "Every read overlaps at least one replica with the latest write", "Replicas never fail", "No coordination is needed"], answer: 1, why: "Overlapping sets guarantee a reader sees the latest acknowledged write.", kind: "concept" },
        { q: "Leader election and replicated logs are typically built with…", options: ["Round-robin DNS", "Consensus protocols like Raft or Paxos", "CDNs", "Cron jobs"], answer: 1, why: "Consensus agrees on a single value despite failures.", kind: "concept" },
      ],
      resources: [
        yt("BHqjEjzAicA", "CAP Theorem Simplified", BBG, "CAP with practical framing.", { language: "English", primary: true }),
        yt("--YbYCfMnxc", "CAP Theorem - From the First Principles", "Arpit Bhayani", "A deeper look at CAP.", { language: "English" }),
      ],
    },
    {
      id: "reliability", title: "Fault Tolerance, Reliability & Observability", hours: 3, prereqs: ["consistency"],
      summary: "Redundancy, timeouts, retries with backoff, circuit breakers, SLOs, and logs/metrics/traces.",
      objectives: ["Design for failure with redundancy and graceful degradation", "Apply timeouts, retries and circuit breakers", "Define SLIs/SLOs and observability signals"],
      quiz: [
        { q: "Retries without jitter and backoff can cause…", options: ["Better availability", "Retry storms that overload a recovering service", "Lower latency", "Data loss only"], answer: 1, why: "Synchronized retries amplify load.", kind: "concept" },
        { q: "A circuit breaker…", options: ["Encrypts traffic", "Stops calling a failing dependency for a while and fails fast", "Balances load", "Shards data"], answer: 1, why: "It protects both caller and callee.", kind: "concept" },
        { q: "The three pillars of observability are…", options: ["CPU, RAM, disk", "Logs, metrics and traces", "Dev, test, prod", "HTTP, TCP, IP"], answer: 1, why: "Together they explain what happened, how much, and where.", kind: "concept" },
      ],
      resources: [
        yt("ytx6jr2TyxI", "Observability vs Monitoring - Whats the difference?", "Better Stack", "Monitoring vs. observability.", { language: "English", primary: true }),
        yt("XYvQHjWJJTE", "Distributed Tracing in Microservices | System Design", "ByteMonk", "How tracing follows requests across services.", { language: "English" }),
      ],
    },
    {
      id: "security-perf", title: "Security & Performance Bottlenecks", hours: 3, prereqs: ["reliability"],
      summary: "AuthN/AuthZ, encryption, secrets, abuse prevention, and finding/fixing bottlenecks systematically.",
      objectives: ["Cover authentication, authorization and data protection in a design", "Identify the bottleneck from metrics", "Apply targeted performance fixes"],
      quiz: [
        { q: "Authorization answers…", options: ["Who are you?", "What are you allowed to do?", "How fast is it?", "Where is it stored?"], answer: 1, why: "Authentication proves identity; authorization grants permissions.", kind: "concept" },
        { q: "p99 latency jumps while CPU is low and DB connection waits are high. Likely bottleneck?", options: ["CPU", "The database connection pool / database", "The CDN", "DNS"], answer: 1, why: "Waiting on connections points at the database tier.", kind: "scenario" },
        { q: "Secrets such as API keys should be stored…", options: ["In the Git repo", "In a secrets manager / environment variables with restricted access", "In client JavaScript", "In logs"], answer: 1, why: "Never ship secrets to clients or source control.", kind: "concept" },
      ],
      resources: [
        yt("j9QmMEWmcfo", "SSL, TLS, HTTPS Explained", BBG, "Encryption in transit.", { language: "English", primary: true }),
        yt("BTjxUS_PylA", "8 Most Important System Design Concepts You Should Know", BBG, "Recap of key building blocks.", { language: "English" }),
      ],
    },
    caseStudy({
      id: "cs-url-shortener", title: "Case Study: URL Shortener", hours: 3, prereqs: ["estimation", "api-design", "caching", "replication-sharding"],
      summary: "Short-code generation, redirect latency, read-heavy caching and analytics.",
      objectives: ["Choose a key-generation scheme and justify collisions/predictability", "Design for a 100:1 read/write ratio", "Add click analytics asynchronously"],
      focus: ["Compare key generation: counter + base62, hashing, pre-generated key service", "Explain 301 vs. 302 and its effect on analytics and caching"],
      quiz: [
        { q: "With base62 codes of length 7, roughly how many unique codes exist?", options: ["≈ 62 million", "≈ 7 billion", "≈ 3.5 trillion", "≈ 62 quadrillion"], answer: 2, why: "62⁷ ≈ 3.52 × 10¹² — plenty for years.", kind: "scenario" },
        { q: "Why might you choose 302 over 301 redirects?", options: ["302 is faster", "Browsers cache 301s, so you'd lose click analytics", "301 is deprecated", "302 is more secure"], answer: 1, why: "A cached permanent redirect bypasses your servers.", kind: "explain" },
        { q: "The redirect path is read-heavy. The most impactful optimisation is…", options: ["Sharding by date", "Caching code → URL in memory (and at the edge)", "Using a graph DB", "Synchronous analytics writes"], answer: 1, why: "Hot links dominate traffic and cache well.", kind: "scenario" },
      ],
      resources: [
        yt("HHUi8F_qAXM", "How Does a URL Shortener Work?", BBG, "Key generation and redirect flow.", { language: "English", primary: true }),
        yt("qSJAvd5Mgio", "Design a URL Shortener (Bitly) - System Design Interview", "NeetCodeIO", "Interview-style walkthrough.", { language: "English" }),
        yt("iUU4O1sWtJA", "Beginner System Design Interview: Design Bitly w/ a Ex-Meta Staff Engineer", HELLO, "Mock-style breakdown.", { language: "English" }),
      ],
    }),
    caseStudy({
      id: "cs-chat", title: "Case Study: Chat Application", hours: 4, prereqs: ["cs-url-shortener", "queues", "consistency"],
      summary: "Real-time delivery over WebSockets, message storage, ordering, presence and offline sync.",
      objectives: ["Design persistent connections and routing between chat servers", "Store and order messages per conversation", "Handle presence, receipts and offline delivery"],
      focus: ["Explain how a message reaches a recipient connected to a different server", "Design message IDs/ordering and read receipts"],
      quiz: [
        { q: "The usual transport for real-time chat delivery is…", options: ["HTTP polling every minute", "WebSockets (persistent bidirectional connections)", "SMTP", "FTP"], answer: 1, why: "Low-latency push in both directions.", kind: "concept" },
        { q: "Messages in a conversation are best ordered by…", options: ["Client wall-clock time", "A per-conversation sequence or time-sortable ID assigned server-side", "Random UUIDs", "Message length"], answer: 1, why: "Client clocks drift; server-assigned sequences are reliable.", kind: "scenario" },
        { q: "A chat server crashes. Users reconnect elsewhere. What prevents message loss?", options: ["Nothing", "Messages are persisted before acknowledgement and clients sync from their last seen ID", "Bigger servers", "Sticky sessions"], answer: 1, why: "Durable storage + client-side cursors make delivery recoverable.", kind: "explain" },
      ],
      resources: [
        yt("okrR1KXNLtA", "FAANG System Design Interview: Design A Chat System (WhatsApp, Facebook Messenger, Discord, Slack)", BBG, "Full chat system walkthrough.", { language: "English", primary: true }),
        yt("vvhC64hQZMk", "WHATSAPP System Design: Chat Messaging Systems for Interviews", GSEN, "WhatsApp-style messaging design.", { language: "English" }),
        yt("cr6p0n0N-VA", "Design Whatsapp: System Design Interview w/ a Ex-Meta Senior Manager", HELLO, "Interview breakdown.", { language: "English" }),
      ],
    }),
    caseStudy({
      id: "cs-notifications", title: "Case Study: Notification Service", hours: 3, prereqs: ["queues", "rate-limiting"],
      summary: "Fan-out to push, email and SMS providers with preferences, templating, retries and deduplication.",
      objectives: ["Decouple producers from channel workers with queues", "Respect user preferences and rate limits", "Guarantee at-least-once delivery without spamming duplicates"],
      focus: ["Design retry, backoff and dead-letter handling per channel", "Explain deduplication and user preference checks"],
      quiz: [
        { q: "Why put a queue between the notification API and channel workers?", options: ["Encryption", "To absorb bursts, retry independently per channel and decouple from slow providers", "To sort notifications", "It's required by APNs"], answer: 1, why: "Providers are slow/unreliable; queues isolate failures.", kind: "explain" },
        { q: "To avoid sending the same notification twice after a retry…", options: ["Never retry", "Use an idempotency/dedupe key per notification", "Send faster", "Use UDP"], answer: 1, why: "Track sent keys and skip repeats.", kind: "concept" },
        { q: "Where should 'quiet hours' and opt-outs be enforced?", options: ["In the client only", "Server-side before enqueueing/sending", "In the CDN", "Nowhere"], answer: 1, why: "Server-side checks are authoritative.", kind: "scenario" },
      ],
      resources: [
        yt("kIP8L-CSl2Y", "Designing Notifications Service for Instagram", "Arpit Bhayani", "Notification service design.", { language: "English", primary: true }),
        yt("e8cX9pQdu7Y", "Design Notifications System Design", "Piyush Garg", "Notification system walkthrough."),
      ],
    }),
    caseStudy({
      id: "cs-news-feed", title: "Case Study: News Feed", hours: 4, prereqs: ["caching", "queues", "replication-sharding"],
      summary: "Fan-out on write vs. read, celebrity handling, ranking and feed caching.",
      objectives: ["Compare push, pull and hybrid fan-out", "Handle celebrity accounts", "Paginate and cache feeds"],
      focus: ["Choose fan-out-on-write vs. read and handle high-follower accounts", "Design feed pagination and ranking inputs"],
      quiz: [
        { q: "Fan-out on write is costly for…", options: ["Users with few followers", "Celebrities with millions of followers", "Inactive users", "Text posts"], answer: 1, why: "One post becomes millions of feed writes.", kind: "scenario" },
        { q: "A hybrid approach typically…", options: ["Uses no cache", "Pushes posts from normal users and pulls celebrity posts at read time", "Pulls everything", "Pushes everything"], answer: 1, why: "It balances write amplification against read latency.", kind: "concept" },
        { q: "Feed pagination should use…", options: ["OFFSET", "A cursor (e.g., last seen post id/score)", "Page numbers", "Random sampling"], answer: 1, why: "Feeds change constantly; cursors are stable.", kind: "concept" },
      ],
      resources: [
        yt("Qj4-GruzyDU", "Design FB News Feed System Design Interview w/ ex: Meta Senior Manager", HELLO, "News feed interview breakdown.", { language: "English", primary: true }),
        yt("Ox-aXX2qekU", "Design Scalable News Feed System Similar to Instagram, Facebook & Twitter | System Design", "Irtiza Hafiz", "Fan-out strategies in depth.", { language: "English" }),
      ],
    }),
    caseStudy({
      id: "cs-file-storage", title: "Case Study: File Storage & Sync", hours: 4, prereqs: ["api-design", "consistency"],
      summary: "Chunked uploads to object storage, metadata service, deduplication, sync and conflict handling.",
      objectives: ["Upload large files reliably with chunks and pre-signed URLs", "Separate metadata from blob storage", "Sync changes and resolve conflicts"],
      focus: ["Design chunking, resumable uploads and content-hash deduplication", "Explain how clients learn about changes and resolve conflicting edits"],
      quiz: [
        { q: "Why upload files directly to object storage with pre-signed URLs?", options: ["It's encrypted by default", "It keeps large payloads off application servers", "It's required by HTTP", "It compresses files"], answer: 1, why: "App servers authorise; storage handles the bytes.", kind: "explain" },
        { q: "Chunking files enables…", options: ["Smaller metadata", "Resumable uploads, parallelism and delta sync/dedupe", "Strong consistency", "Fewer users"], answer: 1, why: "Only changed chunks need re-uploading.", kind: "concept" },
        { q: "Two devices edit the same file offline. A safe default is…", options: ["Silently keep the last write", "Keep both versions and surface a conflict copy", "Delete both", "Reject all edits"], answer: 1, why: "Never silently lose user data.", kind: "scenario" },
      ],
      resources: [
        yt("_UZ1ngy-kOI", "Design Dropbox or Google Drive w/ a Ex-Meta Staff Engineer System Design Interview", HELLO, "File storage interview breakdown.", { language: "English", primary: true }),
        yt("bIhXn_3jBo0", "System Design - Part 15 | Design Dropbox | Cloud Storage, Google Drive, OneDrive", "Nikhil Lohia", "Dropbox-style design.", { language: "English" }),
      ],
    }),
    caseStudy({
      id: "cs-rate-limiter", title: "Case Study: Distributed Rate Limiter", hours: 3, prereqs: ["rate-limiting", "consistency"],
      summary: "A shared, low-latency limiter across many API servers with per-user and per-endpoint rules.",
      objectives: ["Implement token bucket atomically in a shared store", "Handle limiter failures (fail open vs. closed)", "Support configurable rules"],
      focus: ["Show how counters update atomically (e.g., Redis Lua) across servers", "Decide fail-open vs. fail-closed and justify"],
      quiz: [
        { q: "Why must the check-and-decrement be atomic?", options: ["For speed", "Concurrent requests could both pass the limit (race condition)", "For logging", "For TLS"], answer: 1, why: "Read-then-write races allow over-admission.", kind: "explain" },
        { q: "If the shared limiter store is down, failing open means…", options: ["Reject all requests", "Allow requests through without limiting", "Restart servers", "Return 429"], answer: 1, why: "Preserves availability at the cost of protection.", kind: "concept" },
        { q: "A sliding-window log is accurate but costs…", options: ["O(1) memory", "Memory proportional to requests in the window per key", "Nothing", "A database per user"], answer: 1, why: "It stores each request timestamp.", kind: "complexity" },
      ],
      resources: [
        yt("MIJFyUPG4Z4", "Design a Distributed Rate Limiter w/ a Ex-Meta Staff Engineer: System Design Breakdown", HELLO, "Distributed rate limiter breakdown.", { language: "English", primary: true }),
        yt("SgWb6tWx3S8", "System Design Mock Interview: Design a Rate Limiter (with Meta Engineering Manager)", "Aced (formerly Exponent)", "Mock interview format.", { language: "English" }),
      ],
    }),
    caseStudy({
      id: "cs-ride-booking", title: "Case Study: Ride-Booking Platform", hours: 4, prereqs: ["cs-chat", "data-modeling"],
      summary: "Location updates at scale, geospatial matching, trip state machines and payments.",
      objectives: ["Ingest frequent driver location updates", "Find nearby drivers with geospatial indexes", "Model the trip lifecycle reliably"],
      focus: ["Design driver location ingestion and a geospatial index (geohash/quadtree/H3)", "Model the trip state machine and prevent double-assignment of drivers"],
      quiz: [
        { q: "Driver locations update every few seconds. They're best stored in…", options: ["A relational table with an index per update", "An in-memory geospatial index/cache with periodic persistence", "Object storage", "A CDN"], answer: 1, why: "High-frequency ephemeral data favours memory.", kind: "scenario" },
        { q: "Geohashing helps by…", options: ["Encrypting coordinates", "Mapping nearby locations to shared prefixes for fast proximity queries", "Compressing images", "Routing payments"], answer: 1, why: "Neighbouring cells share prefixes.", kind: "concept" },
        { q: "To prevent two riders being assigned the same driver…", options: ["Hope", "Use an atomic conditional update / lock on driver state", "Assign randomly", "Use eventual consistency only"], answer: 1, why: "Compare-and-set ensures one winner.", kind: "explain" },
      ],
      resources: [
        yt("lsKU38RKQSo", "Design Uber w/ a Ex-Meta Staff Engineer: System Design Interview breakdown", HELLO, "Ride-sharing interview breakdown.", { language: "English", primary: true }),
        yt("DGtalg5efCw", "Uber - System Design Interview Question (Ride Sharing Service)", "TechPrep", "Ride-sharing design walkthrough.", { language: "English" }),
      ],
    }),
  ],
};

export const hldTrackResources = [
  ytList("PLMCXHnjXnTnvo6alSjVkgxV-VH6EPyvoX", "System Design Playlist", GSEN, "Gaurav Sen's system design series.", { language: "English", primary: true }),
  ytList("PLCRMIe5FDPsd0gVs500xeOewfySTsmEjf", "System Design Fundamentals", BBG, "Short explainers for each building block.", { language: "English" }),
  ytList("PLCRMIe5FDPseVvwzRiCQBmNOVUIZSSkP8", "System Design Interview", BBG, "Interview-focused design walkthroughs.", { language: "English" }),
  ytList("PL6W8uoQQ2c63W58rpNFDwdrBnq5G3EfT7", "High Level Design from Basics to Advanced", "Concept && Coding - by Shrayansh", "HLD series in Hindi.", { language: "Hindi" }),
];
