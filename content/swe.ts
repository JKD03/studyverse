import { yt, ytList, type TrackDef } from "./types";

export const sweTrack: TrackDef = {
  id: "swe",
  code: "F",
  title: "Software Engineering & Practical Coding",
  summary: "Your interview language in depth, debugging, testing, Git, APIs, observability, refactoring, CI/CD and profiling.",
  overview: `SDE-2 interviewers expect production instincts: you write tests without being asked, you debug methodically,
you can explain what the runtime does with your objects, and you know how code gets safely to production.

Notes adapt code to your preferred language where possible (set it in Settings). Several topics include a practical checklist —
do them in a real repository, ideally a project you'll discuss in interviews.`,
  objectives: [
    "Use your interview language's collections and idioms fluently",
    "Debug systematically and write effective unit and integration tests",
    "Ship code safely with review, CI/CD and observability",
    "Profile and fix performance problems with evidence",
  ],
  completionCriteria: "Complete every topic (including practical checklists) and pass each assessment.",
  color: "#f4b9a7",
  icon: "wrench",
  topics: [
    {
      id: "language-fundamentals", title: "Language Fundamentals & Collections", hours: 4,
      summary: "Core types, collections and their complexities, equality/hashing, immutability and idioms in C++, Java and Python.",
      objectives: ["Know the complexity of standard collection operations", "Implement equality and hashing correctly", "Write idiomatic code in your interview language"],
      quiz: [
        { q: "In Java, overriding equals() without hashCode() breaks…", options: ["Printing", "HashMap/HashSet lookups", "Sorting", "Serialization"], answer: 1, why: "Equal objects must have equal hash codes.", kind: "concept" },
        { q: "Python's list.pop(0) costs…", options: ["O(1)", "O(n)", "O(log n)", "O(n²)"], answer: 1, why: "Use collections.deque for queues.", kind: "complexity" },
        { q: "C++ std::map is typically implemented as…", options: ["A hash table", "A balanced BST (red-black tree), O(log n)", "A sorted vector", "A linked list"], answer: 1, why: "std::unordered_map is the hash table.", kind: "concept" },
      ],
      resources: [
        yt("WgMPrLX-zsA", "Lecture19: C++ STL in 1 Video (Re-Uploaded)", "Love Babbar (CodeHelp - by Babbar)", "C++ STL containers and algorithms.", { language: "Hindi", primary: true }),
        ytList("PL6W8uoQQ2c63f469AyV78np0rbxRFppkx", "JAVA from Basics to Advanced", "Concept && Coding - by Shrayansh", "Java language series.", { language: "Hindi" }),
      ],
    },
    {
      id: "memory-internals", title: "Memory & Runtime Internals", hours: 3, prereqs: ["language-fundamentals"],
      summary: "Stack vs. heap, references, garbage collection, RAII/smart pointers, leaks and object overhead.",
      objectives: ["Explain how your language manages memory", "Diagnose leaks and excessive allocation", "Use RAII / try-with-resources / context managers"],
      quiz: [
        { q: "A memory leak in a garbage-collected language is usually…", options: ["Impossible", "Objects kept reachable unintentionally (e.g., ever-growing caches/listeners)", "Stack overflow", "A compiler bug"], answer: 1, why: "GC frees only unreachable objects.", kind: "concept" },
        { q: "std::unique_ptr expresses…", options: ["Shared ownership", "Exclusive ownership with automatic release", "No ownership", "Reference counting across threads"], answer: 1, why: "shared_ptr is for shared ownership.", kind: "concept" },
        { q: "Python's `with open(...) as f:` guarantees…", options: ["Faster reads", "The file is closed even if an exception occurs", "Encryption", "Async I/O"], answer: 1, why: "Context managers release resources deterministically.", kind: "concept" },
      ],
      resources: [
        yt("MMO2c57XHzM", "Lecture28: Reference Variable | Static vs Dynamic Memory | Part-1", "Love Babbar (CodeHelp - by Babbar)", "Stack vs. heap memory in C++.", { language: "Hindi", primary: true }),
      ],
    },
    {
      id: "debugging", title: "Debugging", hours: 2,
      summary: "Reproduce, isolate, hypothesise, verify: debuggers, logging, bisecting and rubber-ducking.",
      objectives: ["Follow a systematic debugging loop", "Use a debugger with breakpoints and watches", "Bisect regressions with git bisect"],
      quiz: [
        { q: "The first step when fixing a reported bug is…", options: ["Rewrite the module", "Reproduce it reliably", "Add more features", "Blame the compiler"], answer: 1, why: "You can't verify a fix you can't reproduce.", kind: "concept" },
        { q: "git bisect helps you…", options: ["Merge branches", "Binary-search history for the commit that introduced a bug", "Format code", "Rebase"], answer: 1, why: "O(log n) commits to test.", kind: "concept" },
        { q: "After fixing a bug, you should…", options: ["Close the ticket", "Add a regression test that fails without the fix", "Delete logs", "Disable tests"], answer: 1, why: "Prevents the bug returning.", kind: "scenario" },
      ],
      resources: [
        yt("TcTSqhpm80Y", "21+ Browser Dev Tools & Tips You Need To Know", "Fireship", "DevTools debugging techniques.", { language: "English", primary: true }),
        yt("UFc-RPbq8kg", "Problem-Solving for Developers - A Beginner's Guide", "Fireship", "Structured problem solving.", { language: "English" }),
      ],
      checklist: ["Use a debugger to step through a failing test in your project", "Find a past regression with git bisect (or practise on a toy repo)"],
      completion: { notes: true, quizPct: 65, checklist: true },
    },
    {
      id: "testing", title: "Unit & Integration Testing", hours: 3, prereqs: ["debugging"],
      summary: "The test pyramid, good unit tests, fakes vs. mocks, integration tests with real dependencies, and TDD.",
      objectives: ["Write fast, deterministic unit tests", "Choose fakes, stubs or mocks appropriately", "Write integration tests against real infrastructure"],
      quiz: [
        { q: "A good unit test is…", options: ["Slow and thorough", "Fast, deterministic, and tests behaviour through a public interface", "Dependent on test order", "Calling real third-party APIs"], answer: 1, why: "Flaky or slow tests get ignored.", kind: "concept" },
        { q: "Mocking every collaborator tends to…", options: ["Improve design", "Couple tests to implementation details", "Speed up production", "Find more bugs"], answer: 1, why: "Prefer fakes and testing observable behaviour.", kind: "explain" },
        { q: "Testing your repository layer against a real PostgreSQL in a container is…", options: ["A unit test", "An integration test", "A load test", "Unnecessary"], answer: 1, why: "It verifies the real integration.", kind: "concept" },
      ],
      resources: [
        yt("u6QfIXgjwGQ", "Software Testing Explained in 100 Seconds", "Fireship", "Testing types overview.", { language: "English", primary: true }),
        yt("Jv2uxzhPFl4", "Test-Driven Development // Fun TDD Introduction with JavaScript", "Fireship", "TDD intro.", { language: "English" }),
      ],
      checklist: ["Write unit tests for a pure function including edge cases", "Write one integration test that uses a real database or HTTP server"],
      completion: { notes: true, quizPct: 65, checklist: true },
    },
    {
      id: "git-review", title: "Git & Code Review", hours: 2,
      summary: "Branching, rebasing vs. merging, clean history, pull requests and giving/receiving review.",
      objectives: ["Use branches, rebase and interactive history cleanup safely", "Write reviewable PRs", "Give specific, kind, actionable review comments"],
      quiz: [
        { q: "Rebasing a shared branch that others have pulled…", options: ["Is always safe", "Rewrites history others depend on — avoid or coordinate", "Deletes commits permanently", "Is required"], answer: 1, why: "Rebase local/feature branches; merge shared ones.", kind: "concept" },
        { q: "A reviewable pull request is…", options: ["As large as possible", "Small, focused, with a clear description and tests", "Without description", "Mixing refactors and features"], answer: 1, why: "Small PRs get better reviews.", kind: "concept" },
        { q: "A helpful review comment is…", options: ["'This is wrong'", "Specific, explains why, and suggests an alternative", "Only nitpicks", "Silent approval"], answer: 1, why: "Focus on correctness and clarity, kindly.", kind: "scenario" },
      ],
      resources: [
        yt("hwP7WQkmECE", "Git Explained in 100 Seconds", "Fireship", "Git basics.", { language: "English", primary: true }),
        yt("ecK3EnyGD8o", "13 Advanced (but useful) Git Techniques and Shortcuts", "Fireship", "Advanced Git techniques.", { language: "English" }),
      ],
    },
    {
      id: "api-implementation", title: "API Implementation & Error Handling", hours: 3, prereqs: ["testing"],
      summary: "Layered services, validation at the boundary, error mapping, idempotency, pagination and security basics in code.",
      objectives: ["Structure handlers, services and repositories", "Validate input and map errors to status codes", "Implement idempotent endpoints"],
      quiz: [
        { q: "Input validation belongs…", options: ["Only in the frontend", "At the API boundary on the server (plus optional client checks)", "In the database only", "Nowhere"], answer: 1, why: "Clients can be bypassed.", kind: "concept" },
        { q: "An unexpected exception in a handler should return…", options: ["200 with the stack trace", "500 with a generic message, while logging details server-side", "404", "Nothing"], answer: 1, why: "Don't leak internals.", kind: "scenario" },
        { q: "Business logic is best kept…", options: ["In HTTP handlers", "In a service layer independent of the web framework", "In SQL triggers only", "In the client"], answer: 1, why: "Easier to test and reuse.", kind: "concept" },
      ],
      resources: [
        yt("hltLrjabkiY", "APIs Explained in 6 Minutes!", "ByteByteGo", "API fundamentals.", { language: "English", primary: true }),
        yt("_gQaygjm_hg", "Good APIs Vs Bad APIs: 7 Tips for API Design", "ByteByteGo", "API design tips.", { language: "English" }),
      ],
    },
    {
      id: "logging-observability", title: "Logging & Observability", hours: 2, prereqs: ["api-implementation"],
      summary: "Structured logs, log levels, correlation IDs, metrics (RED/USE), tracing and alerting in code.",
      objectives: ["Emit structured logs with context", "Instrument key metrics", "Propagate trace/correlation IDs"],
      quiz: [
        { q: "Structured logging means…", options: ["Logging in capital letters", "Emitting machine-parseable key/value (e.g., JSON) records", "Logging less", "Only error logs"], answer: 1, why: "Enables querying and aggregation.", kind: "concept" },
        { q: "Which should never be logged?", options: ["Request IDs", "Passwords, tokens and full card numbers", "Latency", "Status codes"], answer: 1, why: "Logs are widely accessible and retained.", kind: "concept" },
        { q: "The RED method tracks…", options: ["Rate, Errors, Duration", "RAM, Energy, Disk", "Reads, Edits, Deletes", "Routes, Endpoints, Domains"], answer: 0, why: "Service-level health signals.", kind: "concept" },
      ],
      resources: [
        yt("jhS_VD247Qo", "Logging & Observability Full Course (Prometheus, Grafana, OpenTelemetry)", "Boot dev", "Hands-on observability course.", { language: "English", primary: true }),
      ],
    },
    {
      id: "refactoring", title: "Refactoring & Code Quality", hours: 2, prereqs: ["testing"],
      summary: "Code smells, safe refactoring steps under tests, and keeping quality high with linters and conventions.",
      objectives: ["Recognise common code smells", "Refactor in small, test-backed steps", "Use static analysis and conventions"],
      quiz: [
        { q: "Refactoring means…", options: ["Adding features", "Changing structure without changing behaviour", "Rewriting from scratch", "Fixing bugs only"], answer: 1, why: "Behaviour is preserved, verified by tests.", kind: "concept" },
        { q: "The safest way to refactor legacy code without tests is…", options: ["Big-bang rewrite", "Add characterisation tests first, then refactor in small steps", "Just be careful", "Delete it"], answer: 1, why: "Tests lock in current behaviour.", kind: "scenario" },
        { q: "'Shotgun surgery' is a smell where…", options: ["One change requires edits across many classes", "A class is too small", "Tests are slow", "Names are long"], answer: 0, why: "Responsibilities are scattered.", kind: "concept" },
      ],
      resources: [
        yt("CFRhGnuXG-4", "Why You Shouldn't Nest Your Code", "CodeAesthetic", "Refactoring nested code.", { language: "English", primary: true }),
        ytList("PLGLfVvz_LVvSuz6NuHAzpM52qKM6bPlCV", "Code Refactoring", "Derek Banas", "Refactoring techniques series.", { language: "English" }),
      ],
    },
    {
      id: "cicd", title: "CI/CD", hours: 2, prereqs: ["git-review", "testing"],
      summary: "Pipelines, build/test/deploy stages, environments, deployment strategies, feature flags and rollbacks.",
      objectives: ["Design a CI pipeline", "Compare blue-green, canary and rolling deploys", "Plan safe rollbacks and migrations"],
      quiz: [
        { q: "A canary deployment…", options: ["Deploys to everyone at once", "Routes a small share of traffic to the new version first and watches metrics", "Deploys only on weekends", "Skips tests"], answer: 1, why: "Limits blast radius.", kind: "concept" },
        { q: "Database migrations should be…", options: ["Destructive in the same deploy as code changes", "Backward compatible so old and new code can run during rollout", "Manual only", "Skipped"], answer: 1, why: "Expand → migrate → contract.", kind: "scenario" },
        { q: "Feature flags let you…", options: ["Skip code review", "Decouple deploying code from releasing a feature", "Avoid tests", "Encrypt code"], answer: 1, why: "Turn features on gradually or off quickly.", kind: "concept" },
      ],
      resources: [
        yt("42UP1fxi2SY", "CI/CD In 5 Minutes | Is It Worth The Hassle: Crash Course System Design #2", "ByteByteGo", "CI/CD fundamentals.", { language: "English", primary: true }),
        yt("AWVTKBUnoIg", "Top 5 Most-Used Deployment Strategies", "ByteByteGo", "Deployment strategies compared.", { language: "English" }),
      ],
    },
    {
      id: "profiling", title: "Performance Profiling", hours: 2, prereqs: ["memory-internals", "logging-observability"],
      summary: "Measuring before optimising: CPU and memory profilers, flame graphs, benchmarks and load tests.",
      objectives: ["Read a flame graph", "Write a fair micro-benchmark", "Find allocation hot spots"],
      quiz: [
        { q: "In a flame graph, the width of a frame represents…", options: ["Call depth", "Share of samples (time) spent in that function and its callees", "Memory", "Alphabetical order"], answer: 1, why: "Wide frames are where time goes.", kind: "concept" },
        { q: "Micro-benchmarks are often misleading because of…", options: ["Too much data", "JIT warm-up, dead-code elimination and unrealistic inputs", "Fast CPUs", "Logging"], answer: 1, why: "Use harnesses like JMH/pytest-benchmark/Google Benchmark.", kind: "concept" },
        { q: "The first step to fix 'the app is slow' is…", options: ["Rewrite in Rust", "Measure where the time goes", "Add caching everywhere", "Buy servers"], answer: 1, why: "Optimise the measured bottleneck.", kind: "scenario" },
      ],
      resources: [
        yt("BHqxD9qr6Gw", "Performance debugging in DevTools", "Chrome for Developers", "Browser performance profiling.", { language: "English", primary: true }),
        yt("7A70hBrPL4I", "Record and analyze a performance trace #DevToolsTips", "Chrome for Developers", "Recording traces.", { language: "English" }),
      ],
    },
  ],
};

export const sweTrackResources = [
  ytList("PL0vfts4VzfNiI1BsIK5u7LpPaIDKMJIDN", "100 Seconds of Code", "Fireship", "Short explainers on tools and concepts.", { language: "English", primary: true }),
];
