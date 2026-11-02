import type { QuizQuestion } from "../types";
import { mc, ms, num, open, ord, txt } from "./helpers";

// Practical software engineering: language behaviour, debugging, testing, Git, APIs, observability,
// refactoring, CI/CD (incl. Docker and secure coding) and profiling.
export const sweBank: Record<string, QuizQuestion[]> = {
  "language-fundamentals": [
    mc("E", "In Python, what does `a = [1, 2]; b = a; b.append(3); print(a)` print?", ["[1, 2]", "[1, 2, 3]", "An error", "[3]"], 1,
      "b and a reference the same list object; assignment doesn't copy.", {
        notes: ["That would need a copy.", "Correct.", "No.", "No."],
      }),
    mc("M", "What's the classic bug with `def add(item, items=[])` in Python?", ["Syntax error", "The default list is created once and shared across calls, so items accumulate", "Items is always empty", "It's slow"], 1,
      "Use items=None and create a new list inside.", {
        notes: ["Valid syntax.", "Correct.", "The opposite.", "Not the issue."],
      }),
    mc("M", "In Java, `Integer a = 127, b = 127` and `Integer c = 128, d = 128`. What do `a == b` and `c == d` give?", ["true, true", "true, false", "false, false", "false, true"], 1,
      "Integer caches −128..127, so a and b are the same object, while c and d are distinct objects. Always compare boxed values with .equals.", {
        notes: ["128 is outside the cache.", "Correct.", "127 is cached.", "Reversed."],
      }),
    ms("M", "Which are true of equals/hashCode in Java (or __eq__/__hash__ in Python)?", ["Equal objects must have equal hash codes", "Overriding equals without hashCode breaks HashMap lookups", "Mutable fields in hashCode cause trouble for keys in sets", "Different objects must have different hash codes"], [0, 1, 2],
      "Collisions are allowed; the contract only runs one way.", {
        notes: ["Correct.", "Correct.", "Correct.", "Not required."],
      }),
    txt("M", "What does JavaScript's `0.1 + 0.2 === 0.3` evaluate to?", ["false"],
      "false: binary floating point can't represent 0.1 exactly; the sum is 0.30000000000000004. Compare with a tolerance or use integers for money."),
    mc("H", "What is printed by this JavaScript?", ["0 1 2", "3 3 3", "undefined ×3", "An error"], 1,
      "var is function-scoped, so all callbacks share one i, which is 3 when they run. let creates a new binding per iteration and prints 0 1 2.", {
        context: "```js\nfor (var i = 0; i < 3; i++) setTimeout(() => console.log(i), 0);\n```",
        notes: ["That's with let.", "Correct.", "No.", "No."],
      }),
    open("M", "Explain pass-by-value vs pass-by-reference, and what Java and Python actually do.", [
      "Pass-by-value copies the value; pass-by-reference lets the callee rebind the caller's variable",
      "Java and Python pass object references by value ('call by sharing')",
      "Mutating the object is visible to the caller; reassigning the parameter isn't",
      "Example illustrating both cases",
    ], "Both Java and Python pass a copy of the reference ('call by sharing'). Inside a function, mutating the object (list.append, obj.setX) affects the caller's object, but assigning a new object to the parameter only rebinds the local name. Primitives in Java are copied outright. So `def f(x): x.append(1)` changes the caller's list, while `def g(x): x = [1]` doesn't."),
  ],

  "memory-internals": [
    mc("E", "What does a garbage collector reclaim?", ["All objects after each function", "Objects no longer reachable from roots (stack, globals, registers)", "Only large objects", "Files"], 1,
      "Reachability, not 'unused', decides collection, which is why leaks via forgotten references still happen.", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    mc("M", "Why can reference counting alone leak memory?", ["It's slow", "Reference cycles keep counts above zero even when unreachable", "It frees too early", "It can't count"], 1,
      "CPython adds a cycle detector; Swift uses weak references.", {
        notes: ["Not the leak reason.", "Correct.", "No.", "No."],
      }),
    ms("M", "Which commonly cause memory leaks in GC languages?", ["Unbounded caches or maps", "Event listeners never removed", "Static collections that only grow", "Local variables in short functions"], [0, 1, 2],
      "Anything reachable stays alive.", {
        notes: ["Correct.", "Correct.", "Correct.", "Freed when unreachable."],
      }),
    txt("M", "Which generational-GC idea says most objects die young?", ["weak generational hypothesis", "generational hypothesis"],
      "The (weak) generational hypothesis: collect the young generation often and cheaply."),
    num("M", "A Java object header is 12 bytes and an int field 4 bytes; objects are padded to multiples of 8. How many bytes does an object with two int fields take?", 24,
      "12 + 4 + 4 = 20, padded to 24."),
    mc("H", "What is a 'stop-the-world' pause?", ["A network outage", "The GC halts application threads to do part of its work, adding latency spikes", "A deadlock", "Thread starvation"], 1,
      "Concurrent collectors (G1, ZGC, Shenandoah) shrink pauses.", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    open("M", "A service's heap grows until it's OOM-killed every few days. Describe how you'd find the leak.", [
      "Confirm the trend with memory metrics (heap after GC, not just total)",
      "Take heap dumps at two points and compare dominant objects and growth",
      "Follow retention paths to the GC root holding them (cache, listener, static map)",
      "Fix (bound or evict, remove listeners), then verify with load tests",
    ], "Plot heap-after-GC over time: a rising floor means a real leak. Capture heap dumps (jmap, heapdump, tracemalloc) early and late, and diff by retained size. Inspect the dominator tree and path-to-GC-root of the growing objects; typical culprits are unbounded caches, listeners never deregistered, or a static map keyed by request data. Fix with bounded or evicting caches, weak references or removing listeners, then run a soak test to confirm the floor is flat."),
  ],

  debugging: [
    ord("E", "Order a systematic debugging process.", ["Reproduce the bug reliably", "Gather evidence (logs, stack traces, inputs)", "Form a hypothesis and test it", "Fix the root cause", "Add a regression test"],
      "Reproduce first, guess later; finish with a test so it stays fixed."),
    mc("M", "Which Git command binary-searches history to find the commit that introduced a bug?", ["git log", "git bisect", "git blame", "git stash"], 1,
      "Mark a good and a bad commit; bisect checks out midpoints until it finds the culprit (it can run a test script automatically).", {
        notes: ["Lists commits.", "Correct.", "Shows who last changed lines.", "Shelves changes."],
      }),
    ms("M", "A bug appears only in production. What helps?", ["Compare configuration and data between environments", "Add targeted logging with request ids", "Reproduce with production-like data (sanitised)", "Change code randomly until it stops"], [0, 1, 2],
      "Environment differences are a common cause.", {
        notes: ["Correct.", "Correct.", "Correct.", "No."],
      }),
    txt("M", "What's the name for explaining your code line by line to an object until you spot the bug?", ["rubber duck debugging", "rubber ducking", "rubber duck"],
      "Rubber duck debugging: articulating assumptions exposes the wrong one."),
    mc("M", "A test fails 1 time in 20 with no code changes. What's most likely?", ["The CPU is broken", "A flaky test: timing dependence, shared state, ordering or real concurrency bugs", "Tests are random by design", "The compiler"], 1,
      "Investigate rather than retrying; flaky tests hide real bugs.", {
        notes: ["Unlikely.", "Correct.", "No.", "Unlikely."],
      }),
    mc("H", "An exception is caught and re-thrown as `throw new ServiceException(\"failed\")`. What's lost?", ["Nothing", "The original cause and stack trace, unless passed as the cause", "Performance", "Type safety"], 1,
      "Always chain: new ServiceException(\"failed to load user\", e).", {
        notes: ["Context is lost.", "Correct.", "Minor.", "No."],
      }),
    open("M", "Users report intermittent 500s on checkout. Walk through your investigation.", [
      "Scope: when it started, which endpoints, what share of requests, recent deploys",
      "Correlate logs and traces by request id; find the failing dependency or exception",
      "Check metrics: latency, errors, saturation of the database and dependencies",
      "Form and test a hypothesis (reproduce or a canary rollback)",
      "Fix, add monitoring and alerts, write a short postmortem",
    ], "First, quantify and timebox: error rate, when it started, which routes, correlation with deploys or traffic. Pull traces for failing requests (by request id) to find the common exception or slow dependency, such as payment provider timeouts or DB pool exhaustion. Check dashboards for saturation (connection pools, CPU, queue depth). If a recent deploy correlates, roll back to confirm. Fix the root cause, add a test, and add an alert on the signal that would have caught it sooner."),
  ],

  testing: [
    mc("E", "What should a unit test avoid?", ["Assertions", "Real network, database and clock dependencies that make it slow or flaky", "Descriptive names", "Edge cases"], 1,
      "Isolate the unit with fakes or stubs; cover integration elsewhere.", {
        notes: ["Tests need assertions.", "Correct.", "Good names help.", "Edge cases matter."],
      }),
    mc("M", "What does the test pyramid recommend?", ["Mostly end-to-end tests", "Many fast unit tests, fewer integration tests, few end-to-end tests", "Only manual tests", "Equal numbers of each"], 1,
      "Fast feedback at the bottom; confidence in wiring at the top.", {
        notes: ["Slow and brittle.", "Correct.", "No.", "Not the point."],
      }),
    ms("M", "Which are good test-writing practices?", ["Arrange–act–assert structure", "One behaviour per test, named after it", "Deterministic inputs (inject clock and random seed)", "Asserting on private implementation details"], [0, 1, 2],
      "Testing internals makes refactoring painful.", {
        notes: ["Correct.", "Correct.", "Correct.", "Brittle."],
      }),
    txt("M", "What's the difference between a mock and a stub? Name the one that verifies interactions (e.g. 'send was called once').", ["mock", "mocks"],
      "A mock verifies interactions; a stub just returns canned data."),
    num("M", "A function takes two booleans and an enum with 3 values. How many input combinations give full combinatorial coverage?", 12, "2 × 2 × 3 = 12."),
    mc("H", "What does property-based testing do?", ["Tests object properties only", "Generates many random inputs and checks invariants (e.g. sort output is ordered and a permutation), shrinking failures to minimal cases", "Measures coverage", "Tests CSS"], 1,
      "Hypothesis (Python) and fast-check (JS) find edge cases you didn't think of.", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    open("M", "How would you test a function that sends a reminder email 24 hours after signup?", [
      "Inject the clock (no real waiting) and the email sender (fake)",
      "Unit tests: at 23h59 nothing is sent; at 24h exactly one email",
      "Idempotency: running the job twice sends once",
      "Integration test of the scheduler/queue wiring",
      "Edge cases: time zones/DST, user deleted, unsubscribed",
    ], "Separate the decision logic from side effects: inject a Clock and an EmailSender. Unit-test with a fake clock: 23:59 sends nothing, 24:00 sends exactly once, and a second run doesn't resend (idempotent via a 'sent' marker). Cover unsubscribed and deleted users and DST boundaries (store UTC). Add one integration test that the scheduled job picks up due users from a real test database and enqueues the email."),
  ],

  "git-review": [
    mc("E", "What does `git rebase main` do on a feature branch?", ["Deletes the branch", "Replays the branch's commits on top of the latest main, rewriting their hashes", "Merges main with a merge commit", "Pushes to remote"], 1,
      "Rebase gives a linear history. Don't rebase commits others already pulled.", {
        notes: ["No.", "Correct.", "That's merge.", "No."],
      }),
    mc("M", "You accidentally committed a secret and pushed it. What first?", ["Delete the line in a new commit", "Rotate or revoke the secret immediately; then purge it from history", "Force-push and forget", "Make the repo private"], 1,
      "Assume it's compromised the moment it was pushed; history rewrites don't un-leak clones.", {
        notes: ["The secret stays in history.", "Correct.", "Others may have it.", "Too late."],
      }),
    ms("M", "What makes a pull request easy to review?", ["Small and focused on one change", "A description of why, how to test, and risks", "Tests included", "Mixing a refactor with a feature and formatting changes"], [0, 1, 2],
      "Separate refactors from behaviour changes.", {
        notes: ["Correct.", "Correct.", "Correct.", "Hard to review."],
      }),
    txt("M", "Which command undoes a pushed commit safely by creating a new inverse commit?", ["git revert", "revert"], "git revert creates a new commit; it doesn't rewrite shared history."),
    mc("M", "What's the safer alternative to `git push --force` on a shared branch?", ["git push --force-with-lease", "git push -u", "git pull --rebase", "There isn't one"], 0,
      "--force-with-lease refuses if the remote moved since you last fetched.", {
        notes: ["Correct.", "Sets upstream.", "Not an alternative to push.", "There is."],
      }),
    mc("H", "In a code review, what deserves the most attention?", ["Variable naming preferences", "Correctness, security, data-loss risks and design decisions that are hard to change later", "Whitespace", "Line length"], 1,
      "Automate style with linters; spend human attention on what tools can't catch.", {
        notes: ["Minor.", "Correct.", "Automate it.", "Automate it."],
      }),
    open("M", "Describe a healthy branching and release workflow for a small team deploying daily.", [
      "Trunk-based or short-lived feature branches merged via PR",
      "CI runs tests and linting on every PR; main always deployable",
      "Feature flags for incomplete work instead of long-lived branches",
      "Automated deploys from main, with rollback",
      "Code review norms (small PRs, quick turnaround)",
    ], "Use trunk-based development: short-lived branches (a day or two) merged into main through PRs reviewed quickly. CI runs tests, linting and type checks; a PR can't merge red. main is always deployable, and incomplete features hide behind flags. Merges to main deploy automatically (staging, then production, possibly canary) with one-click rollback. Tag releases for traceability."),
  ],

  "api-implementation": [
    mc("E", "Where should request input be validated?", ["Only in the frontend", "On the server at the boundary, even if the frontend validates too", "Only in the database", "Nowhere"], 1,
      "Clients can be bypassed; servers must validate (schemas like zod or pydantic).", {
        notes: ["Bypassable.", "Correct.", "Too late for good errors.", "No."],
      }),
    mc("M", "What should an API error response contain?", ["A stack trace", "A stable error code, a human-readable message and maybe a request id; no internals", "Just 'error'", "The SQL query"], 1,
      "Stack traces and queries leak internals and help attackers.", {
        notes: ["Leaks internals.", "Correct.", "Unhelpful.", "Leaks internals."],
      }),
    ms("M", "Which are secure-coding basics for APIs?", ["Parameterised queries", "Authorisation checks on every resource access (not just authentication)", "Rate limiting", "Trusting IDs sent by the client to identify the user"], [0, 1, 2],
      "Derive identity from the verified session or token, never from a client-sent user id.", {
        notes: ["Correct.", "Correct: prevents IDOR.", "Correct.", "Classic vulnerability."],
      }),
    txt("H", "What is the vulnerability called when /orders/123 returns another user's order because ownership isn't checked?", ["IDOR", "insecure direct object reference", "broken object level authorization", "BOLA"],
      "IDOR (Insecure Direct Object Reference), also called BOLA in the OWASP API Top 10."),
    mc("M", "How should you handle a downstream timeout inside an API handler?", ["Hang forever", "Use a timeout, return a meaningful error (503/504) or a degraded response, and log with context", "Return 200 with empty data silently", "Crash the process"], 1,
      "Be explicit about failure; silent success hides problems.", {
        notes: ["No.", "Correct.", "Misleading.", "No."],
      }),
    num("M", "Your API's p99 SLO is 300 ms. It calls 3 dependencies sequentially, each with a 200 ms timeout. What's the worst-case latency from timeouts alone in ms?", 600,
      "3 × 200 = 600 ms, which blows the SLO. Use deadline budgets or parallel calls."),
    open("M", "Implement a 'create comment' endpoint robustly: describe each layer's responsibility.", [
      "Authenticate; derive user id from the session",
      "Validate body with a schema (length, required fields); sanitise or escape on output",
      "Authorise: can this user comment on this post?",
      "Persist in a transaction; handle unique or foreign-key errors with clear codes",
      "Return 201 with the resource; rate-limit; log with request id",
    ], "Middleware authenticates and attaches user id; never trust a body-supplied author. Validate the JSON (text 1–2,000 chars, valid post id) and return 400 with field errors. Check authorisation (post exists, not locked, user not blocked) and return 403/404. Insert the comment; map constraint errors to 409/422. Return 201 with the created comment. Escape on render to prevent XSS. Rate-limit per user, and log the outcome with request id and latency."),
  ],

  "logging-observability": [
    mc("E", "Why use structured (JSON) logs?", ["They're prettier", "Fields can be searched, filtered and aggregated reliably (e.g. user_id, request_id, latency_ms)", "They're smaller", "Required by law"], 1,
      "Free-text logs need fragile regexes.", {
        notes: ["Not the reason.", "Correct.", "Often larger.", "No."],
      }),
    mc("M", "What should never be logged?", ["Request ids", "Passwords, tokens, full card numbers and other secrets or PII without need", "Latency", "Error codes"], 1,
      "Logs are widely accessible and long-lived. Redact sensitive fields.", {
        notes: ["Useful.", "Correct.", "Useful.", "Useful."],
      }),
    ms("M", "Which are the RED metrics for a request-driven service?", ["Rate (requests/s)", "Errors (rate or ratio)", "Duration (latency distribution)", "Disk serial numbers"], [0, 1, 2],
      "RED for services; USE (utilisation, saturation, errors) for resources.", {
        notes: ["Correct.", "Correct.", "Correct.", "No."],
      }),
    txt("M", "What propagates through service calls so one request can be followed across services?", ["trace id", "traceparent", "correlation id", "request id", "trace context"],
      "A trace/correlation id (W3C traceparent header) links spans and logs."),
    mc("M", "Why alert on symptoms (error rate, latency SLO) rather than every cause (CPU > 80%)?", ["CPU doesn't matter", "Symptoms reflect user impact; cause-based alerts are noisy and cause alert fatigue", "Fewer dashboards", "It's cheaper"], 1,
      "Page on user-facing symptoms; keep causes on dashboards for diagnosis.", {
        notes: ["It matters for diagnosis.", "Correct.", "Not the point.", "Not the point."],
      }),
    mc("H", "Why use histograms (percentiles) instead of averages for latency?", ["They're simpler", "Averages hide tail latency; p95/p99 show what slow users experience", "Averages are wrong maths", "Histograms use less storage"], 1,
      "One 10 s request among 99 fast ones barely moves the average.", {
        notes: ["They're not simpler.", "Correct.", "Not wrong, just insufficient.", "Not the reason."],
      }),
    open("M", "Design observability for a new checkout service.", [
      "Structured logs with request/trace ids and key business events; no secrets",
      "Metrics: RED per endpoint, dependency latencies, business KPIs (checkout success rate)",
      "Distributed tracing across payment and inventory calls",
      "SLOs with burn-rate alerts; dashboards for diagnosis",
      "Runbooks linked from alerts",
    ], "Logs: JSON with trace_id, user/order ids (not card data), and events such as checkout_started and payment_failed with reason codes. Metrics: request rate, error ratio and latency histograms per endpoint, dependency call latencies and errors, pool saturation, and business metrics like checkout conversion. Traces: OpenTelemetry spans across the gateway, checkout, payment and inventory. Define SLOs (e.g. 99.9% success, p99 < 800 ms) with multi-window burn-rate alerts that page on user impact, and link each alert to a runbook and dashboard."),
  ],

  refactoring: [
    mc("E", "What must stay the same during refactoring?", ["The file names", "External behaviour", "The number of classes", "Performance exactly"], 1,
      "Refactoring changes structure, not behaviour; tests prove it.", {
        notes: ["Not required.", "Correct.", "No.", "Usually similar, not the definition."],
      }),
    mc("M", "What is a characterisation test?", ["A UI test", "A test that captures the current behaviour of legacy code (even if odd) before you change it", "A performance test", "A test written after release"], 1,
      "It creates a safety net where none existed.", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    ms("M", "Which are named refactorings?", ["Extract method", "Replace conditional with polymorphism", "Introduce parameter object", "Rewrite from scratch"], [0, 1, 2],
      "Rewrites aren't refactoring and carry high risk.", {
        notes: ["Correct.", "Correct.", "Correct.", "Not a refactoring."],
      }),
    txt("M", "Which pattern gradually replaces a legacy system by routing features one by one to new code?", ["strangler fig", "strangler", "strangler pattern", "strangler fig pattern"],
      "The strangler fig pattern: a facade routes traffic, and the legacy parts shrink over time."),
    mc("M", "When is the best time to refactor?", ["A dedicated month each year", "Continuously, when touching code (boy-scout rule) and before adding a feature to messy code", "Never", "Only after outages"], 1,
      "Small, frequent improvements beat big-bang clean-ups.", {
        notes: ["Rarely happens.", "Correct.", "Debt grows.", "Too late."],
      }),
    mc("H", "Changing a widely used function's signature across 200 call sites. What's the safest approach?", ["Edit everything in one PR by hand", "Add the new function, deprecate the old (delegating to the new), migrate callers in batches, then delete the old", "Change and see what breaks", "Duplicate the module"], 1,
      "The parallel-change (expand/contract) approach keeps every step deployable.", {
        notes: ["Risky and hard to review.", "Correct.", "No.", "No."],
      }),
    open("M", "You must add a new feature to a 2,000-line legacy module with no tests. Plan it.", [
      "Write characterisation tests around the area you'll touch",
      "Make small, safe refactorings (extract, rename) to create a seam",
      "Add the feature behind the seam with unit tests",
      "Commit in small steps; avoid unrelated rewrites",
      "Leave it better than you found it, but stay scoped",
    ], "Identify the code paths the feature touches and pin their current behaviour with characterisation tests (inputs → outputs, even if odd). Use tool-supported refactorings (extract method or class, introduce interface) to create a seam where the new behaviour can plug in. Implement the feature there with unit tests. Commit in small, reviewable steps that each keep tests green, and resist rewriting unrelated parts. Note further clean-ups as follow-ups."),
  ],

  cicd: [
    mc("E", "What is continuous integration?", ["Deploying on Fridays", "Merging small changes frequently, with automated builds and tests on every change", "Writing code in one big branch", "Manual QA"], 1,
      "It catches integration problems early.", {
        notes: ["No.", "Correct.", "The opposite.", "No."],
      }),
    mc("M", "What does a Dockerfile's layer caching mean for ordering instructions?", ["Order doesn't matter", "Copy dependency manifests and install dependencies before copying source, so code changes don't invalidate the dependency layer", "Put COPY . . first", "Use one RUN for everything"], 1,
      "Layers rebuild from the first changed instruction onwards.", {
        notes: ["It matters a lot.", "Correct.", "Invalidates the cache every change.", "Loses caching benefits."],
      }),
    ms("M", "Which make container images more secure?", ["Minimal base images (distroless/alpine/slim)", "Running as a non-root user", "Scanning images for known vulnerabilities", "Baking secrets into the image"], [0, 1, 2],
      "Secrets belong in a secret manager or runtime environment, not image layers.", {
        notes: ["Smaller attack surface.", "Correct.", "Correct.", "Leaks via layers."],
      }),
    txt("M", "What deployment strategy routes a small percentage of traffic to the new version first?", ["canary", "canary release", "canary deployment"],
      "A canary release; expand if metrics stay healthy, roll back otherwise."),
    ord("M", "Order a typical CI/CD pipeline.", ["Lint and type-check", "Unit tests", "Build the artefact or image", "Integration tests against the built artefact", "Deploy to staging", "Deploy to production (gradually)"],
      "Fast checks first fail fast; production comes last and gradually."),
    mc("H", "Blue-green vs rolling deployments: what's blue-green's main advantage?", ["Uses less infrastructure", "Instant cutover and instant rollback by switching traffic between two full environments", "No database considerations", "Faster builds"], 1,
      "The cost is double capacity during the switch, and schema changes must be compatible with both versions.", {
        notes: ["It uses more.", "Correct.", "Schemas still matter.", "Unrelated."],
      }),
    open("M", "Design a CI/CD pipeline for a web API in Docker with a database.", [
      "PR checks: lint, type-check, unit tests, build image, integration tests with a test DB",
      "Image scanned, tagged with the commit SHA, pushed to a registry",
      "Migrations run as a separate, backwards-compatible step",
      "Staging deploy with smoke tests; production canary/rolling with health checks",
      "Automatic rollback on failed health checks or SLO breach; secrets from a secret manager",
    ], "On every PR: lint, type-check, unit tests, then build the Docker image (cached layers) and run integration tests against an ephemeral Postgres. On merge: scan the image, tag it with the git SHA and push. Deploy to staging: run expand-only migrations first, roll out, then smoke tests. Production: the same image goes to a canary, metrics are watched, then a rolling rollout with readiness probes. Failed probes or error-rate alerts trigger automatic rollback. Secrets come from the platform's secret manager at runtime."),
  ],

  profiling: [
    mc("E", "What's the first rule of performance work?", ["Rewrite in C", "Measure before optimising", "Add caching", "Use more threads"], 1,
      "Intuition about hot spots is usually wrong; profile.", {
        notes: ["Rarely needed.", "Correct.", "Maybe, after measuring.", "Maybe, after measuring."],
      }),
    mc("M", "What does a flame graph show?", ["Network packets", "Sampled call stacks, where width is the share of time spent in a function and its callees", "Memory addresses", "Disk usage"], 1,
      "Wide plateaus at the top are where CPU time actually goes.", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    ms("M", "A request is slow but CPU is low. Where might the time go?", ["Waiting on I/O (database, network, disk)", "Lock contention", "Connection pool exhaustion", "Tight arithmetic loops"], [0, 1, 2],
      "Low CPU plus high latency means waiting. Look at off-CPU time or traces.", {
        notes: ["Correct.", "Correct.", "Correct.", "That would show CPU use."],
      }),
    txt("M", "Which law says the speed-up from parallelising is limited by the serial fraction of the work?", ["Amdahl's law", "Amdahl", "Amdahl law"], "Amdahl's law."),
    num("M", "Amdahl's law: 90% of a program parallelises perfectly. What's the maximum speed-up with infinitely many cores?", 10,
      "1 / (1 − 0.9) = 10×. The serial 10% dominates."),
    mc("H", "Microbenchmark shows version B 30% faster, but production sees no change. Likely reasons?", ["Benchmarks are always right", "The benchmarked code isn't the production bottleneck, or JIT warm-up and dead-code elimination skewed the microbenchmark", "Production is broken", "B is slower"], 1,
      "Use proper harnesses (JMH, benchmark.js) and profile production-like workloads.", {
        notes: ["No.", "Correct.", "Unlikely.", "Not necessarily."],
      }),
    open("M", "Your API's p99 doubled after a release. How do you find the cause?", [
      "Compare metrics before and after: which endpoints and percentiles changed",
      "Traces of slow requests to find the span that grew (database, external call, CPU)",
      "Diff the release; profile the suspect code path (CPU/alloc profiles)",
      "Confirm with a canary or rollback; fix and add a performance regression check",
    ], "Narrow it down: which endpoints regressed, from when, and at which percentiles. Pull traces of slow requests and compare span durations with pre-release traces to find the stage that grew: a new N+1 query, an added external call, or CPU in serialisation. Diff the release around that area and profile it (CPU and allocation flame graphs) under realistic load. Validate by rolling back or comparing with a canary. Fix it, and add a load-test budget in CI so it can't silently recur."),
  ],
};
