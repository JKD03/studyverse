import type { QuizQuestion } from "../types";
import { mc, ms, num, open, ord, txt } from "./helpers";

// Low-level design: OO principles, patterns and machine-coding exercises. Open exercises are
// assessed on object boundaries, interfaces, extensibility, testability and SOLID.
const exercise = (q: string, rubric: string[], model: string) => open("H", q, rubric, model, { minutes: 30 });

export const lldBank: Record<string, QuizQuestion[]> = {
  "oop-pillars": [
    mc("E", "Which pillar hides internal state behind methods?", ["Inheritance", "Encapsulation", "Polymorphism", "Abstraction"], 1,
      "Encapsulation keeps fields private and exposes behaviour, so invariants can't be broken from outside.", {
        notes: ["Reuse through subclassing.", "Correct.", "Many forms behind one interface.", "Modelling only what matters."],
      }),
    mc("M", "Which is an example of runtime polymorphism?", ["Two methods with the same name and different parameters", "Calling shape.area() where shape is declared as Shape but is a Circle at runtime", "A static utility method", "A constant"], 1,
      "Dynamic dispatch picks the overriding method from the object's runtime type. Overloading is resolved at compile time.", {
        notes: ["That's overloading (compile time).", "Correct.", "No dispatch.", "No."],
      }),
    ms("M", "Which are signs that encapsulation is broken?", ["Public mutable fields that callers set directly", "Getters that return internal mutable collections", "Methods that validate input before changing state", "Callers duplicating validation before every call"], [0, 1, 3],
      "Validation inside the object is good encapsulation. Leaking mutable internals lets callers bypass it.", {
        notes: ["Bypasses invariants.", "Callers can mutate state.", "That's the fix.", "Logic leaked outside."],
      }),
    txt("M", "Writing two methods named add(int, int) and add(double, double) in one class is called…", ["overloading", "method overloading"],
      "Overloading: same name, different parameter lists, resolved at compile time."),
    mc("M", "What does abstraction give you in a payment module?", ["Faster code", "Callers depend on PaymentGateway.charge() without knowing Stripe or PayPal details", "Fewer classes", "Automatic tests"], 1,
      "Abstraction exposes what something does, not how, so implementations can change.", {
        notes: ["Not inherently.", "Correct.", "Often more.", "No."],
      }),
    mc("H", "Square extends Rectangle, and setWidth also changes the height. Which principle does this break, and why?", ["Encapsulation, because fields are private", "Liskov substitution: code that sets width then height on a Rectangle gets surprising results with a Square", "Single responsibility", "Interface segregation"], 1,
      "Subtypes must honour the base type's contract. Model them separately or make shapes immutable.", {
        notes: ["Not the issue.", "Correct.", "Not the issue.", "Not the issue."],
      }),
    open("M", "Explain encapsulation with a BankAccount example: what's private, what's exposed, and why?", [
      "Balance is private; no public setter",
      "deposit/withdraw methods validate (positive amounts, sufficient funds)",
      "The invariant (balance never negative) can't be broken from outside",
      "Optionally: immutable transaction history returned as a copy or read-only view",
    ], "Keep balance private and expose deposit(amount) and withdraw(amount), which reject non-positive amounts and overdrafts. Because nothing else can assign balance, the invariant always holds. Expose history as an unmodifiable view or copy so callers can't alter records. Encapsulation keeps the rules in one place, making them testable and changeable."),
  ],

  composition: [
    mc("E", "What does 'favour composition over inheritance' mean?", ["Never use inheritance", "Build behaviour by combining objects (has-a) rather than deep subclass trees (is-a) where possible", "Use more interfaces only", "Avoid classes"], 1,
      "Composition is flexible at runtime and avoids fragile base classes.", {
        notes: ["Too absolute.", "Correct.", "Related but incomplete.", "No."],
      }),
    mc("M", "Why can inheritance be fragile?", ["It's slow", "Subclasses depend on base-class internals, so base changes can silently break them", "It uses more memory", "It can't be tested"], 1,
      "The 'fragile base class' problem: overriding hooks couple subclasses to implementation details.", {
        notes: ["Not meaningfully.", "Correct.", "Negligible.", "It can."],
      }),
    ms("M", "Which suggest composition over inheritance?", ["Behaviour should change at runtime (e.g. swap a pricing strategy)", "Combinations would explode as subclasses (FlyingSwimmingDuck…)", "A true is-a relationship with shared behaviour and no variation", "You want to reuse a class you don't control without depending on its internals"], [0, 1, 3],
      "Inheritance fits a genuine, stable is-a hierarchy.", {
        notes: ["Strategy objects.", "Combine capabilities instead.", "Inheritance can be fine.", "Wrap it."],
      }),
    txt("M", "Which pattern adds responsibilities by wrapping an object that has the same interface?", ["decorator", "decorator pattern"],
      "Decorator: e.g. BufferedReader wraps a Reader. Behaviour stacks by composition."),
    mc("M", "Which is a composition relationship?", ["Car is a Vehicle", "Car has an Engine whose lifetime it owns", "Dog extends Animal", "List implements Collection"], 1,
      "Composition is a strong has-a with ownership; aggregation is a weaker has-a.", {
        notes: ["Inheritance.", "Correct.", "Inheritance.", "Interface implementation."],
      }),
    mc("H", "What is dependency injection?", ["A security vulnerability", "Passing an object's collaborators in (constructor or parameters) instead of creating them inside, so they can be swapped and mocked", "A database feature", "A logging framework"], 1,
      "DI inverts control of construction, which enables testing and configuration.", {
        notes: ["That's 'injection' attacks, unrelated.", "Correct.", "No.", "No."],
      }),
    open("M", "A NotificationService does `new SmtpEmailClient()` inside its constructor. Refactor for testability and explain.", [
      "Introduce an EmailSender interface",
      "Inject the implementation via the constructor",
      "Tests pass a fake or mock sender",
      "Production wiring (composition root or DI container) chooses SMTP",
    ], "Define interface EmailSender { send(to, subject, body) }. Change the constructor to NotificationService(EmailSender sender). Production code constructs it with SmtpEmailClient in one place (the composition root or a DI container); tests pass a FakeEmailSender that records calls. The service now depends on an abstraction, not a concrete class (dependency inversion), and can be tested without a mail server."),
  ],

  solid: [
    mc("E", "What does the Single Responsibility Principle say?", ["A class has one method", "A class should have one reason to change (one actor or responsibility)", "Only one class per file", "Use one database"], 1,
      "Separate things that change for different reasons, e.g. invoice calculation vs invoice printing.", {
        notes: ["Too literal.", "Correct.", "Unrelated.", "No."],
      }),
    mc("M", "Which change follows the Open/Closed Principle for adding a new discount type?", ["Add another if/else branch in calculatePrice", "Add a new DiscountPolicy implementation without modifying existing code", "Copy the class", "Use a global flag"], 1,
      "Open for extension (new classes), closed for modification (no edits to tested code).", {
        notes: ["Modifies existing code each time.", "Correct.", "Duplication.", "No."],
      }),
    ms("M", "Which violate the Interface Segregation Principle?", ["A Printer interface forcing fax() and scan() on a basic printer", "Implementations throwing UnsupportedOperationException for half the methods", "Small role interfaces such as Readable and Writable", "Clients depending on methods they never call"], [0, 1, 3],
      "Small, role-specific interfaces fix these.", {
        notes: ["Fat interface.", "Symptom of a fat interface.", "That's the fix.", "The core violation."],
      }),
    txt("M", "Which SOLID letter says high-level modules should depend on abstractions, not concrete low-level modules?", ["D", "dependency inversion", "DIP"],
      "D: the Dependency Inversion Principle."),
    mc("M", "A subclass's override throws for inputs the base method accepted. Which principle is broken?", ["SRP", "OCP", "Liskov Substitution", "ISP"], 2,
      "Subtypes can't strengthen preconditions or weaken postconditions.", {
        notes: ["No.", "No.", "Correct.", "No."],
      }),
    ord("M", "Order a refactor of a 500-line OrderService that validates, prices, saves and emails.", ["Write characterisation tests around current behaviour", "Extract validation, pricing, persistence and notification into separate classes", "Define interfaces for persistence and notification and inject them", "Run the tests after each step"],
      "Tests first, small extractions, then inversion of dependencies, keeping behaviour stable."),
    open("H", "Show how a payment system can follow all five SOLID principles in brief.", [
      "S: PaymentProcessor orchestrates; separate classes for fraud checks, gateways, receipts",
      "O: new payment methods are new PaymentMethod implementations",
      "L: every PaymentMethod honours the charge/refund contract",
      "I: small interfaces (Refundable separate from Chargeable)",
      "D: processor depends on interfaces injected at construction",
    ], "PaymentProcessor coordinates only (SRP), delegating to FraudChecker, PaymentMethod and ReceiptSender. New methods like UPI or wallets are added as PaymentMethod implementations (OCP). Each implementation honours charge(amount) semantics: same currency handling and errors as typed results, no surprise exceptions (LSP). Refunds live in a separate Refundable interface so methods without refunds don't fake them (ISP). The processor receives its collaborators as interfaces via its constructor (DIP), making it testable with fakes."),
  ],

  "design-patterns": [
    mc("M", "Which pattern ensures exactly one instance, and what's its main downside?", ["Factory, too many classes", "Singleton, hidden global state that makes testing and concurrency harder", "Observer, memory leaks", "Adapter, slower calls"], 1,
      "Prefer injecting a single instance from the composition root over a static Singleton.", {
        notes: ["Wrong pattern.", "Correct.", "Different pattern.", "Different pattern."],
      }),
    mc("M", "A vending machine behaves differently in Idle, HasMoney and Dispensing. Which pattern models that cleanly?", ["Singleton", "State", "Builder", "Proxy"], 1,
      "Each state is a class handling events; transitions replace big switch statements.", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    ms("M", "Match the intent: which statements are correct?", ["Strategy swaps algorithms behind one interface", "Observer notifies subscribers when a subject changes", "Adapter converts one interface into another that clients expect", "Builder guarantees a single instance"], [0, 1, 2],
      "Builder constructs complex objects step by step; Singleton is about one instance.", {
        notes: ["Correct.", "Correct.", "Correct.", "Mixed up with Singleton."],
      }),
    txt("M", "Which pattern builds a request through a chain of handlers, each deciding to process it or pass it on (e.g. logging levels, middleware)?", ["chain of responsibility", "chain-of-responsibility"],
      "Chain of Responsibility: middleware pipelines and log handlers."),
    mc("H", "Which pattern lets you build commands that can be queued, logged and undone?", ["Command", "Facade", "Flyweight", "Prototype"], 0,
      "Command objects encapsulate an action plus its undo, so they can be stored, queued and replayed.", {
        notes: ["Correct.", "Simplifies a subsystem.", "Shares state for many small objects.", "Clones."],
      }),
    open("H", "Design a logging framework with levels, multiple outputs (console, file) and pluggable formats.", [
      "Logger API with levels and a threshold",
      "Appender/Handler interface (console, file, remote): Strategy and Observer-like fan-out",
      "Formatter interface (plain, JSON) injected per appender",
      "Thread safety and buffering or async writing",
      "Configuration without code changes; extensible by adding classes",
    ], "Logger(name, level, appenders) exposes debug/info/warn/error and drops messages below its threshold. Each Appender implements append(LogRecord) and owns a Formatter (PlainFormatter, JsonFormatter). ConsoleAppender and FileAppender (with rotation) plug in, and new outputs are new classes (OCP). Records are immutable value objects. For performance, an AsyncAppender wraps another appender with a bounded queue and a writer thread. LoggerFactory builds loggers from configuration so levels and outputs change without code edits."),
  ],

  uml: [
    mc("E", "In a class diagram, what does a hollow triangle arrow mean?", ["Composition", "Inheritance/generalisation (points to the parent)", "Dependency", "Association"], 1,
      "A hollow triangle points from subclass to superclass. A dashed line with one means interface realisation.", {
        notes: ["A filled diamond.", "Correct.", "A dashed open arrow.", "A plain line."],
      }),
    mc("M", "A filled diamond on the Order end of Order—OrderLine means…", ["OrderLine owns Order", "Composition: OrderLines are part of the Order and die with it", "Aggregation: shared parts", "Inheritance"], 1,
      "Filled diamond = composition (strong ownership); hollow diamond = aggregation.", {
        notes: ["Reversed.", "Correct.", "That's the hollow diamond.", "No."],
      }),
    ms("M", "What do sequence diagrams show well?", ["The order of messages between objects for one scenario", "Synchronous vs asynchronous calls", "Return values and lifelines", "The complete class hierarchy"], [0, 1, 2],
      "Class diagrams show structure; sequence diagrams show interactions over time.", {
        notes: ["Correct.", "Correct.", "Correct.", "That's a class diagram."],
      }),
    txt("E", "Which UML visibility symbol means private?", ["-", "minus"], "+ public, − private, # protected, ~ package."),
    mc("M", "What does the multiplicity 1..* on an association end mean?", ["Exactly one", "One or more", "Zero or one", "Any number including zero"], 1,
      "0..1 optional, 1 exactly one, * or 0..* any, 1..* at least one.", {
        notes: ["That's 1.", "Correct.", "That's 0..1.", "That's *."],
      }),
    mc("H", "In an interview, how much UML should you draw for a machine-coding round?", ["Every class with every field", "A lightweight class diagram of key entities and relationships plus one sequence for the main flow, then code", "None ever", "Only use-case diagrams"], 1,
      "UML is a communication tool. Enough to align on the design quickly.", {
        notes: ["Wastes time.", "Correct.", "Sketching helps alignment.", "Too high-level."],
      }),
    open("M", "Describe (in words) a class diagram for a library: Book, BookCopy, Member, Loan.", [
      "Book (title, ISBN) 1 — * BookCopy (barcode, status)",
      "Member 1 — * Loan; Loan references exactly one BookCopy",
      "Loan has dates (borrowed, due, returned) and fine calculation",
      "Distinguishes the abstract Book from physical copies",
    ], "Book holds metadata (ISBN, title, authors) and has 1..* BookCopy objects, each with a barcode and status (available, loaned, lost). Member (id, name, limits) has 0..* Loans. Loan links one Member and one BookCopy, with borrowedAt, dueAt and returnedAt, and computes fines through a FinePolicy interface. Separating Book from BookCopy lets several copies of one title be loaned independently."),
  ],

  "clean-code": [
    mc("E", "Which name is best for a function that returns active users created this month?", ["getData()", "process()", "findActiveUsersCreatedThisMonth()", "f()"], 2,
      "Names should state intent so readers don't need the body.", {
        notes: ["Vague.", "Vague.", "Correct.", "Meaningless."],
      }),
    mc("M", "What does 'guard clause' refactoring do?", ["Adds security checks", "Returns early for edge cases to avoid deep nesting", "Wraps code in try/catch", "Adds comments"], 1,
      "Early returns flatten if/else pyramids and keep the main path obvious.", {
        notes: ["Not specifically.", "Correct.", "No.", "No."],
      }),
    ms("M", "Which are code smells?", ["Long parameter lists", "Duplicated logic in several places", "Magic numbers like `if (status == 3)`", "Small, well-named functions"], [0, 1, 2],
      "Use parameter objects, extract shared functions and named constants or enums.", {
        notes: ["Smell.", "Smell.", "Smell.", "Good practice."],
      }),
    txt("M", "What does DRY stand for?", ["don't repeat yourself", "dont repeat yourself"], "Don't Repeat Yourself: one authoritative place for each piece of knowledge."),
    mc("M", "When are comments most valuable?", ["Restating what each line does", "Explaining why: non-obvious decisions, constraints and trade-offs", "Commenting out old code", "Every getter"], 1,
      "Code shows what; comments should capture intent the code can't express.", {
        notes: ["Noise.", "Correct.", "Delete it; version control remembers.", "Noise."],
      }),
    mc("H", "When is a little duplication better than abstraction?", ["Never", "When two pieces look alike but change for different reasons; a premature abstraction couples them", "Always", "Only in tests"], 1,
      "'Duplication is cheaper than the wrong abstraction.' Wait for the third occurrence and a clear concept.", {
        notes: ["Too strict.", "Correct.", "No.", "Not only."],
      }),
    open("M", "Refactor this function's structure (describe the steps): `function handle(o) { if (o) { if (o.items.length) { if (o.user.active) { … 40 lines … } } } }`", [
      "Guard clauses: return early when o is missing, has no items, or the user is inactive",
      "Extract the 40-line body into well-named functions (validate, price, save)",
      "Rename handle and o to intention-revealing names",
      "Keep behaviour the same, with tests before refactoring",
    ], "Add tests that pin current behaviour. Rename to processOrder(order). Replace nested ifs with guards: if (!order) return; if (order.items.length === 0) return; if (!order.user.active) return. Split the body into calculateTotals(order), applyDiscounts(order) and persistOrder(order), each with a clear name. The main function now reads like a summary, and each step can be tested on its own."),
  ],

  "concurrency-lld": [
    mc("E", "What is a race condition?", ["A fast algorithm", "When the result depends on the timing of unsynchronised concurrent access to shared state", "A deadlock", "A memory leak"], 1,
      "E.g. two threads doing count++ (read-modify-write) can lose updates.", {
        notes: ["No.", "Correct.", "Different problem.", "No."],
      }),
    mc("M", "How do you make a shared counter thread-safe in Java?", ["Mark it static", "Use AtomicInteger or synchronise increments", "Use a larger int", "Make it volatile only"], 1,
      "volatile gives visibility but not atomic read-modify-write.", {
        notes: ["Irrelevant.", "Correct.", "Irrelevant.", "Not atomic for ++."],
      }),
    ms("M", "Which help avoid deadlock?", ["Acquire locks in a consistent global order", "Use tryLock with timeouts", "Hold locks for as little time as possible", "Nest locks in whatever order is convenient"], [0, 1, 2],
      "Inconsistent ordering creates circular wait.", {
        notes: ["Breaks circular wait.", "Breaks hold-and-wait indefinitely.", "Reduces contention.", "Causes deadlock."],
      }),
    txt("M", "Which classic pattern has producers adding to and consumers taking from a bounded buffer?", ["producer-consumer", "producer consumer", "bounded buffer"],
      "Producer–consumer, usually with a blocking queue."),
    mc("M", "Why are immutable objects helpful under concurrency?", ["They're faster to allocate", "They can be shared between threads without locks because no one can change them", "They use less memory", "They prevent deadlocks in every case"], 1,
      "No mutation means no data races on that object.", {
        notes: ["Not the point.", "Correct.", "Not necessarily.", "Other locks can still deadlock."],
      }),
    mc("H", "Check-then-act on a map (if !map.containsKey(k) then map.put(k, v)) in a concurrent map: what's the issue and fix?", ["No issue with ConcurrentHashMap", "Two threads can both pass the check; use putIfAbsent or computeIfAbsent, which are atomic", "Use a bigger map", "Add volatile"], 1,
      "Each call is thread-safe, but the compound action isn't.", {
        notes: ["Compound actions still race.", "Correct.", "No.", "No."],
      }),
    open("H", "Design a thread-safe in-memory key-value cache with TTL and LRU eviction.", [
      "Data structure: hash map plus doubly linked list (LRU), entries with expiry",
      "Thread safety: a lock around compound operations, or lock striping/segments for scale",
      "Expiry: lazy on access plus periodic cleanup",
      "Clear API (get, put, delete) with documented behaviour",
      "Testability: injectable clock",
    ], "Store entries (key, value, expiresAt) in a HashMap pointing to nodes of a doubly linked list ordered by recency. get: under the lock, look up; if expired, remove and miss; else move to the front. put: insert or update at the front; if over capacity, evict the tail. A single ReentrantLock is simplest; for high concurrency, shard into N segments by key hash, each with its own lock and LRU. A background task removes expired entries periodically. Inject a Clock so tests can advance time."),
  ],

  "ex-parking-lot": [
    mc("E", "Which entity should decide whether a vehicle fits a spot?", ["The Vehicle class with a switch on spot types", "A Spot (or fitting policy) that knows which vehicle sizes it accepts", "The main() method", "The database"], 1,
      "Put the rule with the data it needs; a policy object keeps it extensible.", {
        notes: ["Grows with every new spot type.", "Correct.", "No.", "No."],
      }),
    mc("M", "How should pricing support hourly, flat and weekend rates?", ["if/else in Ticket", "A PricingStrategy interface with implementations chosen by configuration", "Hard-code hourly", "Ask the user"], 1,
      "Strategy keeps pricing extensible (Open/Closed).", {
        notes: ["Modification for each rule.", "Correct.", "Not flexible.", "No."],
      }),
    ms("M", "Which classes belong in a parking lot design?", ["ParkingLot, Floor, Spot", "Vehicle (with types), Ticket", "PricingStrategy, Payment", "HttpServer"], [0, 1, 2],
      "Keep the domain model separate from delivery mechanisms like HTTP.", {
        notes: ["Structure.", "Core entities.", "Behaviour.", "Infrastructure, out of scope."],
      }),
    txt("M", "Which concurrency risk arises when two entry gates assign the same free spot?", ["race condition", "double allocation", "race"],
      "A race: make allocation atomic (lock per floor or compare-and-set on the spot)."),
    num("M", "A lot charges ₹20 for the first hour and ₹10 for each additional started hour. What does a 3 h 10 min stay cost?", 50,
      "First hour 20, then 3 more started hours (2nd, 3rd, and the partial 4th) × 10 = 30, total 50."),
    mc("H", "How do you find the nearest free spot of the right size quickly?", ["Scan every spot each time", "Keep per-size min-heaps (or ordered sets) of free spots by distance from the entrance", "Pick randomly", "Ask the attendant"], 1,
      "O(log n) allocate and release instead of O(n) scans.", {
        notes: ["O(n).", "Correct.", "Not nearest.", "No."],
      }),
    exercise("Machine coding: design a parking lot (multiple floors, spot sizes, tickets, pricing, payments).", [
      "Entities and relationships: ParkingLot → Floors → Spots; Vehicle types; Ticket; Payment",
      "Interfaces: SpotAllocationStrategy, PricingStrategy, PaymentProcessor",
      "Thread-safe allocation and release",
      "Extensible: new vehicle/spot types and pricing without modifying core classes",
      "Clear entry/exit flow and error handling (lot full, lost ticket)",
      "Testability (injected clock and strategies)",
    ], "Classes: ParkingLot(floors, allocator, pricing), Floor(spots), Spot(id, size, occupiedBy), Vehicle(plate, size), Ticket(id, vehicle, spot, entryTime), Payment. Entry: allocator.allocate(vehicle) atomically reserves a fitting spot (per-size free-spot sets guarded by a lock) and issues a Ticket; if none fit, raise LotFull. Exit: pricing.price(ticket, clock.now()), process payment, then release the spot. Interfaces such as SpotAllocationStrategy (nearest-first), PricingStrategy (hourly, flat, weekend) and PaymentProcessor allow extension. Inject a Clock for tests. Lost tickets apply a max-day charge policy."),
  ],

  "ex-elevator": [
    mc("E", "Which pattern fits an elevator's Idle / MovingUp / MovingDown / DoorsOpen behaviour?", ["Factory", "State machine (State pattern)", "Adapter", "Singleton"], 1,
      "Transitions and allowed actions depend on the current state.", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    mc("M", "What does the SCAN ('elevator') scheduling algorithm do?", ["Serves requests in arrival order", "Keeps moving in one direction serving requests on the way, then reverses", "Always goes to the nearest request", "Random order"], 1,
      "Reduces back-and-forth and avoids starvation better than nearest-first.", {
        notes: ["FCFS: lots of travel.", "Correct.", "Can starve far floors.", "No."],
      }),
    ms("M", "Which should be separate, swappable components?", ["The dispatch strategy (which car takes a hall call)", "Per-car scheduling (stop order)", "Door control with safety rules", "The floor numbering system"], [0, 1, 2],
      "Strategies let you test and change policies independently.", {
        notes: ["Strategy.", "Strategy.", "Safety logic in one place.", "Configuration, not a component."],
      }),
    txt("M", "What do you call a request made by pressing a button on a floor (not inside the car)?", ["hall call", "hall request", "external request", "landing call"],
      "Hall (external) calls are dispatched to a car; car (internal) calls go to that car."),
    num("M", "A car at floor 5 moving up has stops at 7, 9 and 2. Using SCAN, at which floor is the third stop?", 2,
      "It continues up through 7 and 9, then reverses down to 2."),
    mc("H", "How do you test the elevator controller deterministically?", ["Run it in real time", "Drive it with simulated time ticks and injected events; assert on states and stops", "Only manual testing", "Use random inputs only"], 1,
      "A tick-based simulation with an injected clock makes behaviour reproducible.", {
        notes: ["Slow and flaky.", "Correct.", "Insufficient.", "Use them in addition, not only."],
      }),
    exercise("Machine coding: design an elevator system with N cars and M floors.", [
      "Entities: ElevatorSystem, ElevatorCar (state, direction, current floor, stop set), Request (hall/car)",
      "Dispatcher strategy for hall calls (nearest suitable car, load)",
      "Car scheduling (SCAN/LOOK) and a state machine for doors and movement",
      "Concurrency: requests arrive while cars move (event queue or synchronised state)",
      "Extensibility and testability: strategies, simulated clock",
    ], "ElevatorSystem holds cars and a Dispatcher. A hall call (floor, direction) is assigned by the dispatcher strategy, e.g. the car already moving towards that floor in the same direction with the fewest stops, else the nearest idle car. Each ElevatorCar keeps sorted up/down stop sets and a State (Idle, MovingUp, MovingDown, DoorsOpen). On each tick it moves one floor or opens doors when the floor is in its stop set (LOOK algorithm), reversing when no stops remain ahead. Requests arrive on a thread-safe queue processed by the controller loop. Strategies and the clock are injected for deterministic tests."),
  ],

  "ex-expense-sharing": [
    mc("E", "Alice pays 300 for dinner shared equally by Alice, Bob and Cara. What does Bob owe Alice?", ["300", "150", "100", "0"], 2,
      "Each share is 100; Alice paid all of it, so Bob and Cara each owe her 100.", {
        notes: ["That's the whole bill.", "Two-way split.", "Correct.", "No."],
      }),
    mc("M", "How should different split types (equal, exact, percentage) be modelled?", ["One method with flags", "A Split strategy per type, validated (exact amounts sum to the total; percentages to 100)", "Separate apps", "Only support equal splits"], 1,
      "Strategy plus validation per type keeps it extensible and correct.", {
        notes: ["Hard to extend.", "Correct.", "No.", "Too limited."],
      }),
    num("M", "Split 100 equally among 3 people in paise (integer cents). The first person gets the extra paise. How many paise does the first person owe? (100 rupees = 10,000 paise.)", 3334,
      "10,000 / 3 = 3,333 remainder 1, so the first share is 3,334 and the others 3,333. Use integer minor units to avoid floating-point drift."),
    ms("M", "Which are good practices for money in code?", ["Integer minor units (paise/cents) or a decimal type", "Store the currency with amounts", "Distribute rounding remainders deterministically", "Use binary floating point for balances"], [0, 1, 2],
      "Binary floating point can't represent 0.1 exactly, so balances drift.", {
        notes: ["Correct.", "Correct.", "Correct.", "Causes rounding errors."],
      }),
    txt("H", "Minimising the number of settle-up transactions among n people is NP-hard in general. What simple greedy matching is commonly used instead?", ["largest creditor with largest debtor", "match max creditor and max debtor", "greedy", "max heap of creditors and debtors"],
      "Repeatedly settle the biggest debtor against the biggest creditor; it gives at most n − 1 transfers."),
    mc("M", "Where should balances live?", ["Recomputed from all expenses on every request only", "A balance ledger updated per expense (or derived and cached), with expenses as the source of truth", "In the UI", "In a text file"], 1,
      "Expenses are the source of truth; a maintained balance sheet keeps reads fast.", {
        notes: ["Fine at small scale, slow later.", "Correct.", "No.", "No."],
      }),
    exercise("Machine coding: design an expense-sharing app (groups, expenses with split types, balances, settle up).", [
      "Entities: User, Group, Expense(paidBy, amount, splits), Split types, BalanceSheet",
      "Split strategies with validation; integer minor units and remainder handling",
      "Balance updates per expense; simplify debts",
      "Settle-up records as transactions; editing/deleting expenses reverses effects",
      "Extensible and testable design",
    ], "User, Group(members), Expense(id, paidBy, amountMinor, currency, splits, createdBy). A SplitStrategy (Equal, Exact, Percent) produces per-user shares and validates sums, with remainders assigned deterministically. BalanceSheet keeps a net amount per pair or user; adding an expense credits the payer and debits participants, and deleting applies the inverse. Settlement is recorded as a payment expense. simplifyDebts() nets balances and greedily matches the largest creditors and debtors. Strategies are injected; amounts are integers."),
  ],

  "ex-notification-dispatcher": [
    mc("E", "Which pattern lets you add a new channel (WhatsApp) without changing the dispatcher?", ["Singleton", "A Channel/Sender interface with one implementation per channel (Strategy)", "A switch statement", "Global variables"], 1,
      "The dispatcher depends on the abstraction; new channels are new classes.", {
        notes: ["No.", "Correct.", "Needs modification.", "No."],
      }),
    mc("M", "How should failed sends be handled?", ["Ignore them", "Retry with backoff up to a limit, then record the failure (or dead-letter it)", "Retry forever", "Crash the app"], 1,
      "Bounded retries plus a failure record keep delivery reliable and visible.", {
        notes: ["Silent loss.", "Correct.", "Retry storms.", "No."],
      }),
    ms("M", "Which belong in the design?", ["User channel preferences", "Templates with variables", "Rate limiting per user", "Hard-coded message text in the dispatcher"], [0, 1, 2],
      "Hard-coded text blocks localisation and reuse.", {
        notes: ["Correct.", "Correct.", "Correct.", "Anti-pattern."],
      }),
    txt("M", "Which pattern notifies many listeners when an event occurs, e.g. OrderPlaced → email, SMS, analytics?", ["observer", "observer pattern", "pub/sub", "publish subscribe", "pub-sub"],
      "Observer (or pub/sub at system scale)."),
    mc("M", "How do you avoid sending the same notification twice when an event is redelivered?", ["Hope", "Record a dedupe key (eventId + channel + user) and skip duplicates", "Send twice to be safe", "Disable retries"], 1,
      "Idempotency at the consumer.", {
        notes: ["No.", "Correct.", "Spam.", "Loses reliability."],
      }),
    mc("H", "The email provider is slow. How do you keep the dispatcher responsive?", ["Call it synchronously", "Asynchronous per-channel queues and worker pools (bulkheads), so one slow channel doesn't block others", "Increase the timeout to 60 s", "Drop email"], 1,
      "Isolation keeps SMS and push flowing while email recovers.", {
        notes: ["Blocks everything.", "Correct.", "Worse.", "No."],
      }),
    exercise("Machine coding: design a notification dispatcher supporting email, SMS and push with preferences, templates and retries.", [
      "NotificationRequest → Dispatcher resolves preferences and renders templates",
      "Channel interface with implementations; registry or factory for lookup",
      "Retry policy (backoff, max attempts) and failure recording",
      "Dedupe/idempotency and rate limiting",
      "Async processing with per-channel queues; testable with fake channels",
    ], "Dispatcher.dispatch(request{userId, eventType, data, dedupeKey}): skip if the dedupe key was seen; load UserPreferences to choose channels; TemplateRenderer renders per channel and locale; enqueue a Job per channel. A ChannelRegistry maps type → Channel (EmailChannel, SmsChannel, PushChannel implementing send(Message): Result). Workers per channel execute jobs with a RetryPolicy (exponential backoff, max 5) and write a DeliveryRecord. A RateLimiter per user and channel guards spam. Everything is injected, so tests use FakeChannel and a fake clock."),
  ],

  "ex-rate-limiter-lld": [
    mc("E", "What should a RateLimiter interface expose?", ["A thread pool", "A method like boolean allow(String clientKey)", "Database access", "HTTP routes"], 1,
      "A small interface lets algorithms vary behind it.", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    mc("M", "How do you support token bucket, fixed window and sliding log interchangeably?", ["One class with modes", "Implementations of a RateLimiter interface created by a factory from configuration", "Copy-paste", "Global functions"], 1,
      "Strategy plus factory: callers don't change when the algorithm does.", {
        notes: ["Harder to extend.", "Correct.", "No.", "No."],
      }),
    num("M", "Token bucket: capacity 5, refill 1 token/second, starts full. A client makes 5 requests at t = 0 and 3 more at t = 2 s. How many of the 3 at t = 2 are allowed?", 2,
      "The bucket is empty after t = 0; by t = 2 it has refilled 2 tokens, so 2 of the 3 pass."),
    ms("M", "What does a correct in-memory limiter need?", ["Thread safety per client bucket", "An injectable clock for testing", "Eviction of idle client entries", "A database write per request"], [0, 1, 2],
      "Per-request database writes would be far too slow.", {
        notes: ["Correct.", "Correct.", "Prevents memory growth.", "No."],
      }),
    txt("M", "Which Java map method atomically creates a bucket for a new client key?", ["computeIfAbsent", "putIfAbsent"],
      "ConcurrentHashMap.computeIfAbsent creates the per-key bucket atomically."),
    mc("H", "Refill tokens lazily or with a background thread?", ["Background thread per client", "Lazily on each allow() call, from elapsed time since the last refill", "Never refill", "A cron job"], 1,
      "Lazy refill is O(1), needs no threads and is exact with an injected clock.", {
        notes: ["Thousands of threads.", "Correct.", "No.", "Too coarse."],
      }),
    exercise("Machine coding: implement a rate-limiter library with pluggable algorithms and per-client limits.", [
      "RateLimiter interface; TokenBucket and SlidingWindow implementations",
      "Per-client state in a concurrent map; thread-safe updates",
      "Lazy refill using an injected Clock",
      "Config-driven factory; limits per client tier",
      "Unit tests covering bursts, refill and concurrency",
    ], "interface RateLimiter { boolean allow(String key); }. TokenBucketLimiter holds ConcurrentHashMap<String, Bucket>; Bucket(tokens, lastRefill) is synchronised per bucket: refill = (now − last) × rate, capped at capacity; if tokens ≥ 1, decrement and allow. SlidingWindowLimiter keeps a deque of timestamps per key, or two-counter weighting. RateLimiterFactory.create(config) picks the algorithm and limits per tier. Clock is injected; a cleanup task evicts idle keys. Tests advance a fake clock to verify burst and refill behaviour and hammer allow() from several threads."),
  ],

  "ex-library": [
    mc("E", "Why separate Book from BookCopy?", ["Fewer tables", "A title can have several physical copies, each loaned independently", "Faster search", "It's required by SQL"], 1,
      "Metadata is shared; availability is per copy.", {
        notes: ["More, actually.", "Correct.", "Not the reason.", "No."],
      }),
    mc("M", "How should fine rules (per day, capped, waived for members) be modelled?", ["Hard-coded in Loan", "A FinePolicy interface with implementations", "In the UI", "Not at all"], 1,
      "Policies change; Strategy keeps Loan stable.", {
        notes: ["Rigid.", "Correct.", "No.", "Fines are a requirement."],
      }),
    num("M", "Fine is ₹5 per day late, capped at ₹100. A book returned 30 days late costs how much?", 100, "30 × 5 = 150, capped at 100."),
    ms("M", "Which rules belong in the domain model?", ["A member can't exceed their loan limit", "A copy can't be loaned twice at once", "Reservations queue in order", "Button colours"], [0, 1, 2],
      "UI concerns stay out of the domain.", {
        notes: ["Invariant.", "Invariant.", "Business rule.", "UI."],
      }),
    txt("M", "Which pattern notifies members waiting for a reserved book when a copy is returned?", ["observer", "observer pattern", "pub/sub"],
      "Observer: returns publish an event; the reservation service notifies the next member in the queue."),
    mc("H", "How do you prevent two librarians issuing the same copy simultaneously?", ["Trust them", "Atomic status change (compare-and-set: available → loaned) or a row lock in the transaction", "Check status, then set it in separate steps", "Use timestamps"], 1,
      "Check-then-act races. Make the transition atomic.", {
        notes: ["No.", "Correct.", "Races.", "Not sufficient."],
      }),
    exercise("Machine coding: design a library management system (catalogue, members, loans, returns, reservations, fines).", [
      "Entities: Book, BookCopy, Member, Loan, Reservation",
      "Services: LoanService (issue/return with limits), ReservationService (FIFO queue per book)",
      "FinePolicy strategy; injected clock",
      "Atomic copy state transitions; validation errors as typed results",
      "Search by title/author/ISBN; extensible member types",
    ], "Catalogue holds Book(isbn, title, authors) → BookCopy(barcode, status). LoanService.issue(member, copy) checks the member's limit and outstanding fines, then atomically changes copy status from available to loaned and creates Loan(dueAt = now + period). return(copy) closes the loan, computes the fine via FinePolicy, and if reservations exist, holds the copy for the next member and notifies them (Observer). ReservationService keeps a FIFO queue per Book. MemberType (Student, Faculty) supplies limits and periods. Clock and policies are injected for testing."),
  ],
};
