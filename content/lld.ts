import { problemsFor, yt, ytList, type ProblemDef, type TopicDef, type TrackDef } from "./types";

const CNC = "Concept && Coding - by Shrayansh";

function exercise(t: Omit<TopicDef, "kind" | "checklist" | "completion" | "mastery"> & { steps: string[] }): TopicDef {
  const { steps, ...rest } = t;
  return {
    ...rest,
    kind: "exercise",
    checklist: [
      "List requirements and clarify assumptions (write them down)",
      "Identify core entities and their responsibilities",
      "Draw a class diagram with relationships and key methods",
      ...steps,
      "Implement the core flow in your interview language and run it",
      "Write at least three unit tests, including an edge case",
      "Explain how you'd extend it for one new requirement without modifying existing classes",
    ],
    completion: { notes: true, quizPct: 65, checklist: true },
    mastery: { quizPct: 80, revisionsPassed: 1 },
  };
}

export const lldTrack: TrackDef = {
  id: "lld",
  code: "C",
  title: "Low-Level Design & OOP",
  summary: "Object-oriented design, SOLID, design patterns, UML, clean code and machine-coding exercises.",
  overview: `Low-level design and machine-coding rounds test whether you can turn requirements into clean, extensible, working code
in about an hour. The first seven topics are principles; the six exercises are full machine-coding drills with checklists.

For each exercise, time-box yourself (60–90 minutes), write runnable code, and tests. Ask your partner to review it against the checklist.`,
  objectives: [
    "Model a problem with cohesive classes and clear responsibilities",
    "Apply SOLID and common design patterns where they genuinely help",
    "Produce class diagrams and runnable machine-coding solutions",
    "Reason about concurrency in shared-state designs",
  ],
  completionCriteria: "Complete all principle topics and all six machine-coding exercise checklists, and pass each assessment.",
  color: "#a7d3f4",
  icon: "boxes",
  topics: [
    {
      id: "oop-pillars", title: "OOP Pillars", hours: 3,
      summary: "Encapsulation, abstraction, inheritance and polymorphism — what they buy you and how they're misused.",
      objectives: ["Explain each pillar with a concrete example", "Use polymorphism to replace conditionals", "Protect invariants with encapsulation"],
      quiz: [
        { q: "Encapsulation primarily protects…", options: ["Performance", "An object's invariants by controlling access to its state", "Memory", "Inheritance chains"], answer: 1, why: "State changes go through methods that keep the object valid.", kind: "concept" },
        { q: "Replacing a type-switch with overridden methods is an example of…", options: ["Encapsulation", "Runtime polymorphism", "Composition", "Overloading"], answer: 1, why: "Dynamic dispatch picks the behaviour by the object's type.", kind: "concept" },
        { q: "Method overloading is resolved…", options: ["At runtime", "At compile time by parameter types", "By the garbage collector", "Randomly"], answer: 1, why: "Overloading is static; overriding is dynamic.", kind: "concept" },
      ],
      resources: [
        yt("b3GccK5_KSQ", "Lecture 43 : 4 Pillars of OOPs Concept -Inheritance, Polymorphism, Encapsulation & Abstraction", "Love Babbar (CodeHelp - by Babbar)", "The four pillars with C++ examples.", { language: "Hindi", primary: true }),
        yt("i_5pvt7ag7E", "Lecture 42: OOPs Concepts in C++ || Part-1", "Love Babbar (CodeHelp - by Babbar)", "Classes, objects, constructors.", { language: "Hindi" }),
      ],
    },
    {
      id: "composition", title: "Composition, Interfaces & Dependency Injection", hours: 3, prereqs: ["oop-pillars"],
      summary: "Prefer composition over inheritance, program to interfaces, and inject dependencies for testability.",
      objectives: ["Recognise inheritance misuse", "Design against interfaces", "Inject dependencies through constructors"],
      quiz: [
        { q: "'Favour composition over inheritance' mainly avoids…", options: ["Interfaces", "Fragile, tightly coupled class hierarchies", "Objects", "Tests"], answer: 1, why: "Composition swaps behaviour without deep hierarchies.", kind: "concept" },
        { q: "Constructor injection makes a class easier to…", options: ["Serialise", "Test with fakes and reconfigure", "Inherit", "Make static"], answer: 1, why: "Dependencies are explicit and replaceable.", kind: "concept" },
        { q: "A Square inheriting Rectangle with independent setWidth/setHeight violates…", options: ["DRY", "Liskov substitution", "YAGNI", "KISS"], answer: 1, why: "Code expecting a Rectangle breaks when width and height are tied.", kind: "scenario" },
      ],
      resources: [
        yt("hxGOiiR9ZKg", "The Flaws of Inheritance", "CodeAesthetic", "Why composition often beats inheritance.", { language: "English", primary: true }),
      ],
    },
    {
      id: "solid", title: "SOLID Principles", hours: 3, prereqs: ["composition"],
      summary: "Single responsibility, open/closed, Liskov, interface segregation and dependency inversion — with code.",
      objectives: ["Spot violations of each principle", "Refactor towards SOLID without over-engineering", "Explain trade-offs"],
      quiz: [
        { q: "The Open/Closed principle says classes should be…", options: ["Open to modification", "Open for extension, closed for modification", "Closed to everyone", "Public"], answer: 1, why: "Add behaviour via new types/strategies rather than editing stable code.", kind: "concept" },
        { q: "Dependency inversion means high-level modules depend on…", options: ["Low-level modules", "Abstractions", "Databases", "Frameworks"], answer: 1, why: "Both depend on interfaces; details plug in.", kind: "concept" },
        { q: "An interface forcing printers to implement fax() violates…", options: ["SRP", "ISP", "LSP", "OCP"], answer: 1, why: "Clients shouldn't depend on methods they don't use.", kind: "scenario" },
      ],
      resources: [
        yt("UsNl8kcU4UA", "SOLID Design Principles | Complete Guide with Code Examples", "Coder Army", "Each principle with code.", { language: "Hindi", primary: true }),
        yt("kF7rQmSRlq0", "SOLID Principles: Do You Really Understand Them?", "Alex Hyett", "A critical look at SOLID.", { language: "English" }),
      ],
    },
    {
      id: "design-patterns", title: "Design Patterns", hours: 6, prereqs: ["solid"],
      summary: "Creational, structural and behavioural patterns that recur in machine-coding rounds.",
      objectives: ["Apply Strategy, Observer, Factory, Builder, Singleton, Decorator, Adapter, State and Command", "Explain when a pattern is overkill", "Combine patterns in a design"],
      quiz: [
        { q: "Choosing a pricing algorithm at runtime is a textbook case for…", options: ["Singleton", "Strategy", "Adapter", "Builder"], answer: 1, why: "Encapsulate interchangeable algorithms behind one interface.", kind: "pattern" },
        { q: "Notifying many subscribers when an event happens suggests…", options: ["Observer", "Decorator", "Facade", "Prototype"], answer: 0, why: "Subjects publish; observers subscribe.", kind: "pattern" },
        { q: "A major downside of Singleton is…", options: ["Too many instances", "Hidden global state that hurts testing and concurrency", "Slow construction", "It can't have methods"], answer: 1, why: "Prefer injecting a single instance.", kind: "concept" },
        { q: "Adding behaviour to an object without subclassing, by wrapping it, is…", options: ["Decorator", "Factory", "State", "Iterator"], answer: 0, why: "Decorators wrap and extend.", kind: "pattern" },
      ],
      resources: [
        yt("OuNOyFg942M", "27. All Creational Design Patterns | Prototype, Singleton, Factory, AbstractFactory, Builder Pattern", CNC, "All creational patterns.", { language: "Hindi", primary: true }),
        yt("WxGtmIBZszk", "32. All Structural Design Patterns | Decorator, Proxy, Composite, Adapter, Bridge, Facade, FlyWeight", CNC, "All structural patterns.", { language: "Hindi" }),
        yt("DBDnUkTobaE", "41. All Behavioral Design Patterns | Strategy, Observer, State, Template, Command, Visitor, Memento", CNC, "All behavioural patterns.", { language: "Hindi" }),
      ],
    },
    {
      id: "uml", title: "UML & Class Diagrams", hours: 2, prereqs: ["oop-pillars"],
      summary: "Class diagrams, relationships (association, aggregation, composition, inheritance) and sequence diagrams.",
      objectives: ["Draw class diagrams quickly on a whiteboard", "Choose the right relationship", "Use sequence diagrams for flows"],
      quiz: [
        { q: "Composition (filled diamond) implies…", options: ["Independent lifetimes", "The part's lifetime is owned by the whole", "Inheritance", "An interface"], answer: 1, why: "Destroying the whole destroys its parts.", kind: "concept" },
        { q: "A sequence diagram shows…", options: ["Class fields", "Messages between objects over time for one scenario", "Database tables", "Deployment nodes"], answer: 1, why: "Great for walking through a request flow.", kind: "concept" },
        { q: "A dashed line with a hollow triangle means…", options: ["Inheritance", "Interface realisation", "Association", "Dependency"], answer: 1, why: "A class implements an interface.", kind: "concept" },
      ],
      resources: [
        yt("6XrL5jXmTwM", "UML class diagrams", "Lucid Software", "Class diagram notation.", { language: "English", primary: true }),
        yt("nPJyyO9pb5s", "What is UML Diagrams | Class & Sequence Diagrams with Real Examples", "Coder Army", "Class and sequence diagrams.", { language: "Hindi" }),
      ],
    },
    {
      id: "clean-code", title: "Clean Code, Error Handling & Extensibility", hours: 3, prereqs: ["solid"],
      summary: "Naming, small functions, cohesion, error handling strategies and designing for change.",
      objectives: ["Write readable, intention-revealing code", "Choose exceptions vs. result types", "Identify likely axes of change"],
      quiz: [
        { q: "Which is generally better error handling in library code?", options: ["Swallow exceptions silently", "Fail fast with specific errors and context", "Return null everywhere", "Print and continue"], answer: 1, why: "Callers need to know what failed and why.", kind: "concept" },
        { q: "Deeply nested conditionals are often flattened with…", options: ["More nesting", "Guard clauses / early returns", "Global variables", "Comments"], answer: 1, why: "Handle edge cases first and exit.", kind: "concept" },
        { q: "A function named process() that validates, saves and emails violates…", options: ["Single responsibility / clear naming", "Polymorphism", "Encapsulation", "None"], answer: 0, why: "Split into focused functions with descriptive names.", kind: "scenario" },
      ],
      resources: [
        yt("CFRhGnuXG-4", "Why You Shouldn't Nest Your Code", "CodeAesthetic", "Guard clauses and extraction.", { language: "English", primary: true }),
        yt("rQlMtztiAoA", "Abstraction Can Make Your Code Worse", "CodeAesthetic", "When abstraction hurts.", { language: "English" }),
      ],
    },
    {
      id: "concurrency-lld", title: "Concurrency in Low-Level Design", hours: 4, prereqs: ["design-patterns"],
      summary: "Thread safety, locks, atomics, concurrent collections and producer/consumer in object designs.",
      objectives: ["Identify shared mutable state", "Choose locks, atomics or immutable designs", "Implement a thread-safe component"],
      quiz: [
        { q: "Two threads increment a shared counter without synchronisation. The result can be…", options: ["Always correct", "Lower than expected due to lost updates", "Higher than expected", "An exception always"], answer: 1, why: "Read-modify-write isn't atomic.", kind: "concept" },
        { q: "The simplest way to make a value object thread-safe is…", options: ["Add locks to every getter", "Make it immutable", "Use volatile on everything", "Use a singleton"], answer: 1, why: "Immutable objects can be shared freely.", kind: "concept" },
        { q: "Acquiring locks in a consistent global order prevents…", options: ["Starvation always", "Deadlocks from circular waits", "Race conditions", "GC pauses"], answer: 1, why: "Ordering breaks the circular-wait condition.", kind: "concept" },
      ],
      resources: [
        yt("TpYIcJN9EV8", "29. Multithreading and Concurrency in Java: Part1 | Threads, Process and their Memory Model in depth", CNC, "Threads and the memory model.", { language: "Hindi", primary: true }),
      ],
    },
    exercise({
      id: "ex-parking-lot", title: "Exercise: Parking Lot", hours: 2, prereqs: ["design-patterns", "uml"],
      summary: "Multi-floor lot with spot types, tickets, fees and pluggable pricing.",
      objectives: ["Model spots, vehicles, tickets and gates", "Use Strategy for pricing and spot allocation", "Handle concurrent entry"],
      steps: ["Make spot allocation and pricing pluggable strategies", "Prevent two vehicles from taking the same spot concurrently"],
      quiz: [
        { q: "Pricing rules differ for weekends and EVs. The cleanest approach is…", options: ["if/else in Ticket", "A PricingStrategy interface with implementations", "Global constants", "Subclass ParkingLot per rule"], answer: 1, why: "New rules are new classes, not edits.", kind: "pattern" },
        { q: "Where should 'find a free spot' live?", options: ["Vehicle", "A SpotAllocator / floor service", "Ticket", "Payment"], answer: 1, why: "It's a responsibility of the lot's allocation logic.", kind: "scenario" },
        { q: "Two gates assign the last spot simultaneously. Fix?", options: ["Ignore", "Synchronise allocation or atomically mark the spot occupied", "Add more spots", "Use two databases"], answer: 1, why: "Allocation must be atomic.", kind: "concept" },
      ],
      resources: [
        yt("kzfrbkDcYjA", "Design Parking Lot | Low Level Design (LLD), UML, Concurrency & Code Explained", "Shubh Patel", "Parking lot LLD with code.", { primary: true }),
      ],
    }),
    exercise({
      id: "ex-elevator", title: "Exercise: Elevator System", hours: 2, prereqs: ["design-patterns", "uml"],
      summary: "Multiple elevators, request scheduling, direction/state handling and a controller.",
      objectives: ["Model elevator state with the State pattern", "Implement a scheduling strategy (e.g., SCAN/LOOK)", "Simulate requests over time"],
      steps: ["Model elevator states (idle, moving up/down, doors open) explicitly", "Implement a dispatch strategy and explain its trade-offs"],
      quiz: [
        { q: "An elevator's behaviour depends on whether it's idle, moving or doors-open. Pattern?", options: ["State", "Builder", "Adapter", "Flyweight"], answer: 0, why: "Each state handles events differently.", kind: "pattern" },
        { q: "The SCAN (elevator) algorithm…", options: ["Serves requests in arrival order", "Moves in one direction serving requests, then reverses", "Always returns to floor 0", "Picks randomly"], answer: 1, why: "It avoids constant direction changes.", kind: "concept" },
        { q: "Which component should decide which elevator serves a hall call?", options: ["Each Button", "A central Dispatcher/Controller with a strategy", "The Floor", "The Door"], answer: 1, why: "Centralised dispatch with a pluggable strategy.", kind: "scenario" },
      ],
      resources: [
        yt("fODT0ldeBiU", "Low-Level Design Interview: Design an Elevator w/ a Ex-Meta Staff Engineer", "Hello Interview", "Elevator LLD interview breakdown.", { language: "English", primary: true }),
      ],
    }),
    exercise({
      id: "ex-expense-sharing", title: "Exercise: Expense Sharing App", hours: 2, prereqs: ["design-patterns"],
      summary: "Groups, expenses split equally/exactly/by percentage, balances and debt simplification.",
      objectives: ["Model users, groups, expenses and splits", "Use Strategy for split types with validation", "Compute and simplify balances"],
      steps: ["Implement equal, exact and percentage splits with validation", "Compute net balances and a simplified settle-up plan"],
      quiz: [
        { q: "Split types (equal, exact, percent) are best modelled as…", options: ["A big switch", "Split strategies implementing a common interface", "Separate apps", "Enums only"], answer: 1, why: "Each split validates and computes shares independently.", kind: "pattern" },
        { q: "Money should be represented as…", options: ["Floats", "Integer minor units (e.g., paise/cents) or decimal types", "Strings", "Doubles rounded at the end"], answer: 1, why: "Floats accumulate rounding errors.", kind: "concept" },
        { q: "Simplifying debts typically starts from…", options: ["Each expense separately", "Each person's net balance", "Alphabetical order", "The largest expense"], answer: 1, why: "Net creditors and debtors can be matched greedily.", kind: "scenario" },
      ],
      resources: [
        yt("2QvlBrhLLHc", "Splitwise Low Level Design (LLD) Java | Simplify Debts Algorithm, Strategy Pattern & Code", "Shubh Patel", "Expense sharing LLD.", { primary: true }),
      ],
    }),
    exercise({
      id: "ex-notification-dispatcher", title: "Exercise: Notification Dispatcher", hours: 2, prereqs: ["design-patterns", "concurrency-lld"],
      summary: "Send notifications over pluggable channels with templates, retries and per-user preferences.",
      objectives: ["Abstract channels behind an interface", "Apply Observer/Strategy/Decorator where useful", "Add retries without tangling business logic"],
      steps: ["Add a new channel (e.g., Slack) without modifying existing channel classes", "Wrap channels with a retry/backoff decorator"],
      quiz: [
        { q: "Adding retries to every channel without editing them suggests…", options: ["Decorator", "Singleton", "Prototype", "Visitor"], answer: 0, why: "Wrap any channel with retry behaviour.", kind: "pattern" },
        { q: "Channel selection by user preference belongs in…", options: ["Each channel class", "A dispatcher that consults preferences", "The template", "The database driver"], answer: 1, why: "Keep routing separate from sending.", kind: "scenario" },
        { q: "To send notifications without blocking the caller…", options: ["Thread.sleep", "Queue them to a worker pool (producer/consumer)", "Send synchronously", "Use recursion"], answer: 1, why: "Producer/consumer decouples callers from slow channels.", kind: "concept" },
      ],
      resources: [
        yt("DBDnUkTobaE", "41. All Behavioral Design Patterns | Strategy, Observer, State, Template, Command, Visitor, Memento", CNC, "Observer and Strategy in practice.", { language: "Hindi", primary: true }),
      ],
    }),
    exercise({
      id: "ex-rate-limiter-lld", title: "Exercise: In-Process Rate Limiter", hours: 2, prereqs: ["concurrency-lld"],
      summary: "A thread-safe, pluggable rate limiter library with token bucket and sliding window.",
      objectives: ["Design a RateLimiter interface with multiple algorithms", "Make it thread-safe", "Test time-dependent code with an injectable clock"],
      steps: ["Implement token bucket and sliding-window limiters behind one interface", "Inject a clock so tests control time deterministically"],
      quiz: [
        { q: "Why inject a Clock into the rate limiter?", options: ["Speed", "Tests can control time deterministically", "It's required by Java", "To use UTC"], answer: 1, why: "Time-dependent logic needs a fake clock to test.", kind: "explain" },
        { q: "Per-key buckets in a concurrent map need…", options: ["No synchronisation", "Atomic or synchronised updates per bucket", "A global lock for reads only", "Garbage collection"], answer: 1, why: "Concurrent requests for one key race otherwise.", kind: "concept" },
        { q: "Unbounded per-key state is a risk because…", options: ["It's slow", "Memory grows with every distinct key; evict idle buckets", "Keys collide", "Locks fail"], answer: 1, why: "Expire idle buckets.", kind: "scenario" },
      ],
      resources: [
        yt("YXkOdWBwqaA", "Rate Limiter System Design: Token Bucket, Leaky Bucket, Scaling", "ByteByteGo", "Algorithms to implement.", { language: "English", primary: true }),
      ],
    }),
    exercise({
      id: "ex-library", title: "Exercise: Library Management System", hours: 2, prereqs: ["design-patterns", "uml"],
      summary: "Books vs. copies, members, loans, holds, fines and search.",
      objectives: ["Distinguish catalogue items from physical copies", "Model loan lifecycles and holds", "Keep fine policies pluggable"],
      steps: ["Separate Book (title) from BookItem (copy) and model loan states", "Implement holds/reservations and a pluggable fine policy"],
      quiz: [
        { q: "Why separate Book from BookItem?", options: ["Fewer classes", "One title can have many physical copies with independent state", "Inheritance", "Speed"], answer: 1, why: "Copies are borrowed; titles are searched.", kind: "concept" },
        { q: "Fine calculation varies by member type. Approach?", options: ["Hard-code in Loan", "FinePolicy strategy chosen per member type", "Subclass Book", "Global function"], answer: 1, why: "Keeps the rule replaceable.", kind: "pattern" },
        { q: "When a reserved book is returned, notifying the next member suggests…", options: ["Observer / event", "Singleton", "Adapter", "Builder"], answer: 0, why: "Returns publish an event; holds subscribe.", kind: "pattern" },
      ],
      resources: [
        ytList("PL6W8uoQQ2c61X_9e6Net0WdYZidm7zooW", "Low Level Design from Basics to Advanced", CNC, "Full LLD course including system exercises.", { language: "Hindi", primary: true }),
      ],
    }),
  ],
};

export const lldTrackResources = [
  ytList("PL6W8uoQQ2c61X_9e6Net0WdYZidm7zooW", "Low Level Design from Basics to Advanced", CNC, "Comprehensive LLD course.", { language: "Hindi", primary: true }),
  ytList("PLTCrU9sGybupCpY20eked6blbHI4zZ55k", "Low Level Design Primer Course", "sudoCODE", "LLD primer.", { language: "English" }),
];

export const lldProblems: ProblemDef[] = [
  ...problemsFor("ex-parking-lot", [
    ["design-parking-system", "Design Parking System", "E", "class design", 15, "foundation", "Track remaining capacity per car type."],
  ]),
  ...problemsFor("clean-code", [
    ["design-browser-history", "Design Browser History", "M", "class design", 20, "core", "A list plus a current index; visiting truncates forward history."],
    ["design-underground-system", "Design Underground System", "M", "class design", 25, "core", "Map check-ins by id; aggregate (start, end) → (total, count)."],
    ["design-authentication-manager", "Design Authentication Manager", "M", "class design", 20, "core", "Map token → expiry; treat expired tokens as absent."],
  ]),
  ...problemsFor("ex-notification-dispatcher", [
    ["design-twitter", "Design Twitter", "M", "class design + heap", 35, "core", "Merge followees' recent tweets with a heap by timestamp."],
  ]),
];
