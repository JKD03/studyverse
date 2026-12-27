import type { Counts } from "./striver-sheet";

// The 12-week SDE-2 plan: what to do each week, when tracks overlap, and a pocket guide.
// Task ids are stored with people's progress, so keep an id when you reword its task.

export interface PlanTaskDef {
  id: string;
  text: string;
  /** Where to go for it. */
  link?: { label: string; href: string };
  /**
   * Problem tasks fill in from solves in these sheet sections; every other task is ticked by hand.
   * When two tasks share one section, `need` is this task's share and `after` what earlier tasks take first.
   */
  sections?: string[];
  need?: Counts;
  after?: Counts;
}
export interface PlanWeekDef { title: string; focus: string; tasks: PlanTaskDef[] }

const topic = (id: string, label: string) => ({ label, href: `/topics/${id}` });
const page = (href: string, label: string) => ({ label, href });
const sheet = (id: string, label: string) => ({ label, href: `/roadmap/a2z?section=${id}` });

export const planWeeks: PlanWeekDef[] = [
  { title: "Set up and warm up", focus: "Positioning plus the easiest DSA patterns.", tasks: [
    { id: "w1-resume", text: "Rewrite your resume around your biggest wins, with a before/after number for each", link: topic("resume", "Resume Preparation") },
    { id: "w1-linkedin", text: "Update LinkedIn headline and about; mark “open to work” for recruiters only" },
    { id: "w1-language", text: "Know your interview language: collections, sorting, heaps, deques and common pitfalls", link: topic("language-fundamentals", "Language Fundamentals") },
    { id: "w1-arrays", text: "Arrays, hashing, prefix sums: 15 problems", sections: ["arrays", "hashing"], link: sheet("arrays", "Arrays · Hashing") },
    { id: "w1-mistake-log", text: "Start a mistake log: problem, pattern missed, key insight", link: page("/notebook", "Notebook") },
  ] },
  { title: "Core patterns", focus: "Patterns that cover a third of OA questions.", tasks: [
    { id: "w2-sliding-window", text: "Two pointers and sliding window: 8 problems", sections: ["sliding-window"], link: sheet("sliding-window", "Sliding Window") },
    { id: "w2-stacks", text: "Stacks and monotonic stack: 6 problems", sections: ["stacks-queues"], link: sheet("stacks-queues", "Stacks & Queues") },
    { id: "w2-binary-search", text: "Binary search, including search on the answer: 8 problems", sections: ["binary-search"], link: sheet("binary-search", "Binary Search") },
    { id: "w2-system-map", text: "Draw a system you’ve worked on and mark what you improved, with before/after numbers", link: topic("project-deep-dive", "Project Deep Dives") },
    { id: "w2-referral-list", text: "List 10 people at target companies to ask for referrals later" },
  ] },
  { title: "Lists, heaps, trees", focus: "Pointers first, then everything that branches.", tasks: [
    { id: "w3-linked-lists", text: "Linked lists and intervals: 10 problems", sections: ["linked-list"], link: sheet("linked-list", "Linked List") },
    { id: "w3-heaps", text: "Heaps and top-K problems: 6 problems", sections: ["heaps"], link: sheet("heaps", "Heaps") },
    { id: "w3-trees", text: "Trees: traversals, BST, LCA, views: 12 problems", sections: ["binary-trees", "bst"], link: sheet("binary-trees", "Binary Trees · BST") },
    { id: "w3-runtime", text: "How your language runs: stack, heap, references, garbage collection", link: topic("memory-internals", "Memory & Runtime Internals") },
    { id: "w3-contest", text: "First LeetCode weekly contest, then review every unsolved one", link: topic("coding-rounds", "Timed Coding Rounds") },
  ] },
  { title: "Graphs and OOP basics", focus: "LLD starts alongside DSA.", tasks: [
    { id: "w4-graphs-traversal", text: "Graphs: BFS, DFS, topological sort: 12 problems", sections: ["graphs"], need: [1, 9, 2], link: sheet("graphs", "Graphs") },
    { id: "w4-graphs-paths", text: "Union-find, Dijkstra, grid problems: 6 problems", sections: ["graphs"], need: [0, 4, 2], after: [1, 9, 2], link: sheet("graphs", "Graphs") },
    { id: "w4-solid", text: "LLD: SOLID principles, composition vs inheritance, UML class diagrams", link: topic("solid", "SOLID Principles") },
    { id: "w4-testing", text: "Testing: unit vs integration, mocks, edge cases; add tests to something you own", link: topic("testing", "Unit & Integration Testing") },
    { id: "w4-contest", text: "Weekly contest plus mistake-log revision", link: page("/revision", "Revision") },
  ] },
  { title: "Dynamic programming I", focus: "One dimension, knapsacks and subsequences.", tasks: [
    { id: "w5-dp", text: "DP: 1D, knapsack, subsequences: 15 problems", sections: ["dp"], need: [1, 12, 2], link: sheet("dp", "Dynamic Programming") },
    { id: "w5-patterns", text: "Design patterns: strategy, observer, factory, builder, state, decorator", link: topic("design-patterns", "Design Patterns") },
    { id: "w5-parking-lot", text: "Machine coding, timed 90 min: parking lot", link: topic("ex-parking-lot", "Exercise: Parking Lot") },
    { id: "w5-profiling", text: "Profiling: find the slow spot in a script or service of yours, fix it, note the numbers", link: topic("profiling", "Performance Profiling") },
    { id: "w5-re-solve", text: "Re-solve 10 problems from the mistake log cold", link: page("/revision", "Revision") },
  ] },
  { title: "Dynamic programming II", focus: "Grids, strings and intervals.", tasks: [
    { id: "w6-dp", text: "DP: grids, strings, intervals: 12 problems", sections: ["dp"], need: [1, 7, 4], after: [1, 12, 2], link: sheet("dp", "Dynamic Programming") },
    { id: "w6-backtracking", text: "Backtracking and tries: 10 problems", sections: ["recursion", "tries"], link: sheet("recursion", "Recursion · Tries") },
    { id: "w6-lru-splitwise", text: "Machine coding: LRU cache and Splitwise", link: topic("ex-expense-sharing", "Exercise: Expense Sharing App") },
    { id: "w6-automation", text: "Automation and CI/CD: pipelines, scheduled jobs, safe rollouts", link: topic("cicd", "CI/CD") },
    { id: "w6-contest", text: "Weekly contest", link: topic("coding-rounds", "Timed Coding Rounds") },
  ] },
  { title: "Mixed sets, design begins", focus: "DSA moves to timed mixed practice.", tasks: [
    { id: "w7-greedy-bits", text: "Greedy and bit manipulation in timed 45-min sessions: 10 problems", sections: ["greedy", "bit-manipulation"], link: sheet("greedy", "Greedy · Bit Manipulation") },
    { id: "w7-machine-coding", text: "Machine coding: rate limiter, and elevator or movie booking", link: topic("ex-elevator", "Exercise: Elevator System") },
    { id: "w7-concurrency", text: "Concurrency: threads vs processes, locks, async, worker pools, race conditions", link: topic("concurrency", "Concurrency in Practice") },
    { id: "w7-hld-basics", text: "HLD basics: load balancers, caching, CDNs, back-of-envelope estimates", link: topic("caching", "Caching & CDNs") },
  ] },
  { title: "Data and messaging", focus: "Where the data lives and how it moves.", tasks: [
    { id: "w8-storage", text: "HLD: SQL vs NoSQL, indexing, replication, sharding, CAP", link: topic("replication-sharding", "Replication & Sharding") },
    { id: "w8-queues", text: "Queues and async processing, idempotency, retries, rate limiting", link: topic("queues", "Message Queues") },
    { id: "w8-url-shortener", text: "Design out loud: URL shortener and pastebin", link: topic("cs-url-shortener", "Case Study: URL Shortener") },
    { id: "w8-db-performance", text: "Database performance: query plans, indexes, connection pools, N+1 queries, batching", link: topic("query-optimization", "Query Optimisation") },
    { id: "w8-mixed", text: "Strings, sorting and maths: 10 problems", sections: ["strings", "sorting", "maths"], link: sheet("strings", "Strings · Sorting · Maths") },
  ] },
  { title: "Classic designs and stories", focus: "Behavioural prep and applying start.", tasks: [
    { id: "w9-news-feed", text: "Design: news feed and notification system", link: topic("cs-news-feed", "Case Study: News Feed") },
    { id: "w9-chat", text: "Design: chat app and distributed rate limiter", link: topic("cs-chat", "Case Study: Chat Application") },
    { id: "w9-star", text: "Write 8 STAR stories: ownership, conflict, failure, mentoring, ambiguity, deadline, disagreement, biggest impact", link: topic("behavioral-star", "Behavioural & STAR") },
    { id: "w9-reliability", text: "Reliability: timeouts, retries, idempotency, logs, metrics and alerts", link: topic("logging-observability", "Logging & Observability") },
    { id: "w9-apply-warm-up", text: "Apply to 3–5 warm-up companies" },
  ] },
  { title: "Mocks begin", focus: "Practise with someone watching.", tasks: [
    { id: "w10-ride-storage", text: "Design: ride-hailing or food delivery, and file storage", link: topic("cs-ride-booking", "Case Study: Ride-Booking") },
    { id: "w10-mocks", text: "Two mock interviews: one DSA, one system design", link: page("/mock-interview", "Mock interviews") },
    { id: "w10-cs", text: "CS refresh: processes and threads, memory, I/O models, TCP and HTTP basics", link: topic("processes-threads", "Processes & Threads") },
    { id: "w10-referrals", text: "Ask for referrals and apply to mid-priority companies" },
  ] },
  { title: "Sharpen", focus: "Fix the weak spots, tell the stories well.", tasks: [
    { id: "w11-mocks", text: "Two mocks: one machine coding, one behavioural", link: page("/mock-interview", "Mock interviews") },
    { id: "w11-war-stories", text: "Rehearse 2 project war stories: symptom, how you measured, root cause, fix, result in numbers", link: topic("project-deep-dive", "Project Deep Dives") },
    { id: "w11-debugging", text: "Mock a “this broke after a deploy, find out why” walkthrough", link: topic("prod-debugging", "Production Debugging") },
    { id: "w11-weak-topics", text: "Revisit the three weakest topics from your mistake log", link: page("/revision", "Revision") },
    { id: "w11-apply-top", text: "Apply to top-choice companies" },
  ] },
  { title: "Interview mode", focus: "Keep it light; you are now interviewing.", tasks: [
    { id: "w12-daily", text: "3–4 DSA problems a day, no new topics", link: page("/problems", "Problems") },
    { id: "w12-final-pass", text: "Final pass over design notes and STAR stories", link: page("/notebook", "Notebook") },
    { id: "w12-questions", text: "Prepare 3 sharp questions to ask each interviewer", link: topic("company-prep", "Company-Specific Prep") },
    { id: "w12-offers", text: "Research pay bands and plan negotiation and notice-period buyout" },
  ] },
];

/** Which weeks (1-based, inclusive) each strand runs. */
export const planStrands: { name: string; from: number; to: number; color: string }[] = [
  { name: "Resume & positioning", from: 1, to: 2, color: "var(--color-secondary-300)" },
  { name: "DSA core", from: 1, to: 8, color: "var(--color-you-500)" },
  { name: "Language & engineering", from: 3, to: 11, color: "var(--color-rival-500)" },
  { name: "LLD & machine coding", from: 4, to: 7, color: "var(--color-sky-300)" },
  { name: "System design", from: 7, to: 10, color: "var(--color-butter-300)" },
  { name: "Behavioural stories", from: 9, to: 11, color: "var(--color-coral-300)" },
  { name: "Mocks & applying", from: 9, to: 12, color: "var(--color-mint-300)" },
];

export interface StudyDayPlan { goalMinutes: number; goalLabel: string; plan: string }
const weekday: StudyDayPlan = { goalMinutes: 90, goalLabel: "1.5–2 h", plan: "2–3 DSA problems. Take 25 min at most before a hint, then re-solve it cold two days later. Log every miss." };
/** Monday first. The goal bar fills at the lower end of each range. */
export const studyDays: StudyDayPlan[] = [
  weekday, weekday, weekday, weekday, weekday,
  { goalMinutes: 180, goalLabel: "3–4 h", plan: "Design block: one machine-coding problem as working code, or one system design drawn end to end out loud." },
  { goalMinutes: 120, goalLabel: "2–3 h", plan: "Weekly contest, then your mistake log. 30 min on one behavioural story. Plan next week." },
];

export interface GuideCard { title: string; body: string; url?: string }
export const planGuide: Record<"rounds" | "tips" | "resources", GuideCard[]> = {
  rounds: [
    { title: "Online assessment", body: "2–3 DSA problems in 60–90 min, auto-graded. Speed and correctness on mediums." },
    { title: "DSA rounds", body: "1–2 rounds of medium to hard problems. Optimal complexity, clean code, edge cases, clear talk-through." },
    { title: "LLD / machine coding", body: "60–120 min to build working, extensible code: classes, interfaces, design patterns, sometimes concurrency." },
    { title: "System design", body: "45–60 min on a large-scale system: requirements, estimates, APIs, data, scaling, trade-offs." },
    { title: "Manager & behavioural", body: "Ownership, impact, conflict, mentoring, and a deep dive into a project you led." },
    { title: "Technical deep dive", body: "Your main language, testing, concurrency and debugging, and how you would track down a production problem." },
  ],
  tips: [
    { title: "Your current project is an interview round.", body: "Be ready to draw it, explain every trade-off, and give real numbers." },
    { title: "Aim at roles that fit your strengths.", body: "Search for the work you want: backend, platform, automation, performance. Ask how much of the job it really is." },
    { title: "Lead with your new title, show the scope behind it.", body: "Resume bullets should read as ownership: “designed”, “led”, “cut run time by 40%”." },
    { title: "Talk before you code.", body: "Clarify, state brute force, optimise, code cleanly, then test edge cases. Silence reads as stuck." },
    { title: "Working and extensible beats clever.", body: "Clean classes, interfaces, and a runnable demo in the time box." },
    { title: "Drive the system design conversation.", body: "Requirements, rough numbers, API, data model, high level, then deep-dive and bottlenecks." },
    { title: "Apply in waves.", body: "Lower-priority companies first to warm up, top choices once mocks feel easy." },
    { title: "Plan for the notice period.", body: "Know yours, whether it can be bought out, and use competing offers to negotiate." },
    { title: "Don’t cram the last week.", body: "Light practice, sleep, and revision of your own notes only." },
  ],
  resources: [
    { title: "NeetCode 150", body: "DSA. Pattern-wise problem list with video solutions.", url: "https://neetcode.io/practice" },
    { title: "Striver’s A2Z sheet", body: "DSA. Built into the next tab.", url: "https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet" },
    { title: "Refactoring.Guru", body: "LLD. Clear design-pattern explanations with code.", url: "https://refactoring.guru/design-patterns" },
    { title: "System Design Interview, Vol 1 & 2", body: "HLD. Alex Xu’s books; ByteByteGo has the same content online.", url: "https://bytebytego.com" },
    { title: "Designing Data-Intensive Applications", body: "HLD depth. Replication, partitioning and consistency chapters.", url: "https://dataintensive.net" },
    { title: "Pramp / interviewing.io", body: "Mocks. Free peer mocks, or paid ones with experienced engineers.", url: "https://www.pramp.com" },
    { title: "One good book on your language", body: "For example Fluent Python for Python, or Effective Java for Java." },
    { title: "Brendan Gregg", body: "Systems. Methods and tools for finding where time goes.", url: "https://www.brendangregg.com" },
    { title: "levels.fyi", body: "Pay. Compare SDE-2 bands before negotiating.", url: "https://www.levels.fyi" },
  ],
};
