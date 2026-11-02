import type { QuizQuestion } from "../types";
import { mc, ms, num, open, ord, txt } from "./helpers";

// Projects & production engineering: architecture, background jobs, retries/idempotency, config
// and secrets, migrations, monitoring, deployments, incidents and performance. Scenario-heavy.
const scenario = (q: string, rubric: string[], model: string) => open("H", q, rubric, model, { minutes: 15 });

export const projectsBank: Record<string, QuizQuestion[]> = {
  "project-planning": [
    mc("E", "What should a project's first milestone be?", ["Every feature at once", "A thin end-to-end slice (walking skeleton) that's deployed", "Perfect architecture diagrams", "Choosing a logo"], 1,
      "An end-to-end slice surfaces integration and deployment problems early.", {
        notes: ["Too big.", "Correct.", "Docs without code.", "No."],
      }),
    mc("M", "How should you scope a portfolio project to impress SDE-2 interviewers?", ["As many features as possible", "A focused problem with real engineering depth (scale, reliability, trade-offs) you can explain", "Copy a tutorial", "Only a frontend"], 1,
      "Depth and decisions you can defend beat breadth.", {
        notes: ["Shallow.", "Correct.", "Interviewers notice.", "Limited depth."],
      }),
    ms("M", "What belongs in a short design doc before building?", ["Problem and goals (and non-goals)", "Proposed architecture and alternatives considered", "Risks and how you'll measure success", "The full source code"], [0, 1, 2],
      "Design docs capture decisions and reasoning, not code.", {
        notes: ["Correct.", "Correct.", "Correct.", "No."],
      }),
    txt("M", "What do you call explicitly listing what a project will NOT do?", ["non-goals", "non goals", "out of scope", "scope"],
      "Non-goals keep scope honest and discussions short."),
    num("M", "You estimate tasks at 2, 3, 5 and 8 days. Using a 1.5× buffer for unknowns, what's the planned total in days?", 27,
      "(2 + 3 + 5 + 8) × 1.5 = 18 × 1.5 = 27."),
    mc("H", "Monolith or microservices for a new two-person project?", ["Microservices from day one", "A well-modularised monolith; split services later where scaling or ownership demands it", "Serverless functions per endpoint by default", "It doesn't matter"], 1,
      "Microservices add operational cost that small teams rarely recoup early.", {
        notes: ["Premature.", "Correct.", "Can sprawl.", "It does."],
      }),
    scenario("Plan a portfolio project: a job-queue-backed URL health monitor. Outline milestones and what each proves.", [
      "Milestone 1: end-to-end slice (add URL, check once, show status) deployed",
      "Milestone 2: background scheduler and workers with retries and idempotency",
      "Milestone 3: alerting (email/webhook), dashboards and SLO metrics",
      "Milestone 4: scale and failure testing (load test, kill workers), documented trade-offs",
      "Each milestone has a measurable outcome and a write-up",
    ], "M1 (week 1): API plus DB plus UI to add a URL and record a manual check, deployed with CI: proves a walking skeleton. M2: a scheduler enqueues checks every N minutes; a worker pool performs them with timeouts and backoff, and dedupe keys stop duplicate checks: proves background processing. M3: alert on state change via webhook or email, with Prometheus metrics and a Grafana dashboard: proves observability. M4: load-test 10k URLs, kill workers mid-run, and show recovery and throughput numbers in a README with trade-offs. Each milestone ends with a demo and notes."),
  ],

  "project-build": [
    mc("E", "Where should long-running work (video encoding, sending 10k emails) happen?", ["In the HTTP request handler", "In background workers fed by a queue", "In the browser", "In a database trigger"], 1,
      "Requests should return quickly; workers retry and scale independently.", {
        notes: ["Timeouts and poor UX.", "Correct.", "Unreliable.", "Hard to operate."],
      }),
    mc("M", "What makes a job handler idempotent?", ["Running it fast", "Running it twice has the same effect as once (e.g. upserts, dedupe keys, checking state first)", "Logging", "Using a queue"], 1,
      "Queues deliver at least once, so handlers must tolerate duplicates.", {
        notes: ["No.", "Correct.", "No.", "Queues cause duplicates."],
      }),
    ms("M", "Which belong in a sensible retry policy?", ["Exponential backoff with jitter", "A maximum number of attempts, then a dead-letter queue", "Retrying only retryable errors (timeouts, 503), not validation errors", "Immediate infinite retries"], [0, 1, 2],
      "Retrying a 400 just wastes effort.", {
        notes: ["Correct.", "Correct.", "Correct.", "Retry storm."],
      }),
    num("M", "Exponential backoff starting at 1 s and doubling, without jitter: how many seconds of waiting before the 5th attempt (after 4 failures)?", 15,
      "1 + 2 + 4 + 8 = 15 s."),
    txt("M", "Where should configuration that differs per environment (DB URL, feature flags) live, per the twelve-factor app?", ["environment variables", "environment", "env vars", "env"],
      "In the environment, not in code. Secrets come from a secret manager injected at runtime."),
    mc("H", "A data pipeline must not double-count events if a batch is reprocessed. How?", ["Reprocess carefully by hand", "Make writes idempotent: deterministic keys per event, upsert or MERGE, and track processed offsets transactionally", "Never reprocess", "Add a cron job"], 1,
      "Idempotent sinks make at-least-once processing effectively exactly once.", {
        notes: ["Error-prone.", "Correct.", "Reprocessing is inevitable.", "No."],
      }),
    scenario("Design the background processing for 'export my data' (ZIP of user files, emailed link).", [
      "API enqueues an export job (returns 202 with job id); dedupe concurrent requests per user",
      "Worker streams files into a ZIP in object storage (no huge memory use)",
      "Retries with backoff, idempotent (same job id → same output), DLQ after max attempts",
      "Signed, expiring download link emailed; status visible in the UI",
      "Limits, cleanup of old exports, and metrics",
    ], "POST /exports creates job {id, user, status = queued} unless one is already running for the user, enqueues it, and returns 202. A worker streams the user's files into a multipart ZIP upload in object storage, updating progress. It's idempotent: the output key is derived from the job id, and a completed job is a no-op. Failures retry with backoff, and after N attempts the job is marked failed and dead-lettered for inspection. On success, store the object key, generate a signed URL valid 24h, and email it. A lifecycle rule deletes exports after 7 days. Track duration and failure-rate metrics."),
  ],

  "project-deploy": [
    mc("E", "Where should production secrets (API keys, DB passwords) be stored?", ["In the git repository", "In a secret manager or the platform's encrypted environment settings, injected at runtime", "In the frontend bundle", "In a README"], 1,
      "Anything in the repo or client bundle should be treated as public.", {
        notes: ["Leaks.", "Correct.", "Public.", "No."],
      }),
    mc("M", "What does a readiness probe do in Kubernetes?", ["Restarts the pod", "Tells the load balancer whether the pod can receive traffic yet", "Measures CPU", "Scales replicas"], 1,
      "Liveness restarts unhealthy pods; readiness gates traffic (e.g. during warm-up).", {
        notes: ["That's liveness.", "Correct.", "No.", "That's the autoscaler."],
      }),
    ms("M", "Which make database migrations safe during rolling deploys?", ["Backwards-compatible (expand) migrations before code that needs them", "Removing old columns only after no code uses them (contract)", "Small batches for large backfills", "Renaming a column in place in one deploy"], [0, 1, 2],
      "In-place renames break the old code still running.", {
        notes: ["Correct.", "Correct.", "Correct.", "Breaks old versions."],
      }),
    txt("M", "What lets you turn a feature on for some users without redeploying?", ["feature flag", "feature flags", "feature toggle", "toggle"],
      "Feature flags decouple deploy from release and give an instant kill switch."),
    num("M", "A rolling deploy updates 10 pods with maxUnavailable = 2 and maxSurge = 0. At least how many pods serve traffic at any time?", 8,
      "At most 2 can be down at once, so at least 10 − 2 = 8 stay available."),
    mc("H", "Why build the container image once and promote the same artefact through staging to production?", ["It's faster to type", "What you tested is exactly what runs in production; rebuilding can pull different dependencies", "Registries require it", "To save disk"], 1,
      "Build once, configure per environment.", {
        notes: ["No.", "Correct.", "No.", "Minor."],
      }),
    scenario("Your deploy just went out and error rates tripled. Walk through the next 15 minutes.", [
      "Confirm impact with dashboards and alerts; declare an incident if user-facing",
      "Roll back (or disable the feature flag) first, investigate after",
      "Communicate status to the team and stakeholders",
      "Verify recovery with metrics",
      "Preserve evidence (logs, traces, diff) for the postmortem",
    ], "Check the dashboards to confirm the spike correlates with the deploy and affects users. If so, declare an incident with a channel and incident lead. Mitigate before diagnosing: roll back to the previous image (or flip off the new feature's flag). Watch error rate and latency return to baseline. Post updates to stakeholders. Then preserve logs, traces and the diff, and schedule a blameless postmortem covering detection, why tests and canary missed it, and preventive actions."),
  ],

  "project-docs": [
    mc("E", "What's the most valuable section of a project README for reviewers?", ["Badges", "What it does, why it exists, how to run it, and the key design decisions with trade-offs", "The licence text in full", "A list of every dependency"], 1,
      "Reviewers want to understand and run it quickly, then see your engineering judgement.", {
        notes: ["Decoration.", "Correct.", "Link it.", "Lockfiles exist."],
      }),
    mc("M", "What is an Architecture Decision Record (ADR)?", ["A diagram tool", "A short document recording one decision: context, the decision, alternatives and consequences", "A test report", "A deployment log"], 1,
      "ADRs preserve the why behind choices for future readers (and interviews).", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    ms("M", "Which belong in a runbook for an alert?", ["What the alert means and its user impact", "Diagnostic steps and dashboards", "Mitigation steps (rollback, scale, failover)", "The full system history"], [0, 1, 2],
      "Runbooks are for 3 a.m.: concise and actionable.", {
        notes: ["Correct.", "Correct.", "Correct.", "Too much."],
      }),
    txt("M", "Which lightweight diagram model describes systems at context, container, component and code levels?", ["C4", "C4 model"],
      "The C4 model (Simon Brown)."),
    mc("M", "How do you document an API so clients can generate code and test calls?", ["A Word document", "An OpenAPI (Swagger) specification kept in sync with the code", "Comments only", "Screenshots"], 1,
      "Machine-readable specs power docs, client generation and contract tests.", {
        notes: ["Drifts.", "Correct.", "Not discoverable.", "No."],
      }),
    mc("H", "Your README claims '10k requests/second'. What makes that claim credible?", ["Bold text", "A reproducible benchmark: hardware, dataset, tool, command and results with percentiles", "Repeating it", "A big number"], 1,
      "Interviewers will ask how you measured.", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    scenario("Write the outline of a design write-up for your project that you'd share before an interview.", [
      "Problem, users and goals/non-goals",
      "Architecture diagram and data flow",
      "Key decisions with alternatives and trade-offs (2–4 ADR-style entries)",
      "Scale and performance numbers with how they were measured",
      "Failure modes, what you'd do next, lessons learned",
    ], "1) Problem and goals (one paragraph, plus non-goals). 2) Architecture: a C4 container diagram and the request/data flow for the main use case. 3) Decisions: e.g. Postgres over Mongo, queue-based workers, cursor pagination, each with context, alternatives and consequences. 4) Results: load-test setup and p50/p99 throughput, and cost. 5) Reliability: failure modes tested (worker crash, DB failover) and outcomes. 6) Next steps and lessons. Keep it to two pages with links to the code."),
  ],

  "prod-debugging": [
    mc("E", "Production is slow for everyone. What do you check first?", ["Rewrite the slowest function", "Dashboards: saturation of CPU, memory, DB connections and dependency latency, plus recent changes", "Restart everything immediately", "Ask users for screenshots"], 1,
      "Find what changed and what's saturated before acting.", {
        notes: ["Premature.", "Correct.", "May hide evidence.", "Slow."],
      }),
    mc("M", "Database connection-pool timeouts spike while the DB itself is idle. Likely cause?", ["The DB is down", "Connections leaked or held too long in the app (e.g. slow external calls inside transactions)", "Too many indexes", "Disk full"], 1,
      "The pool is exhausted by app-side holding, not DB load.", {
        notes: ["It's idle, not down.", "Correct.", "No.", "No."],
      }),
    ms("M", "Which tools help debug a live JVM or Python process safely?", ["Thread dumps / py-spy dump", "Sampling profilers (async-profiler, py-spy record)", "Heap snapshots (with care for pauses)", "Attaching a stepping debugger to production traffic"], [0, 1, 2],
      "Pausing production threads in a debugger hurts users.", {
        notes: ["Correct.", "Correct.", "Correct, with care.", "Disruptive."],
      }),
    txt("M", "Which Linux tool shows per-process CPU and memory interactively?", ["top", "htop"], "top (or htop)."),
    num("M", "A service runs 4 instances with 20 DB connections each, and the database allows 100. After scaling to 6 instances, how many connections are requested beyond the limit?", 20,
      "6 × 20 = 120 requested, 100 allowed: 20 over. Scale pools with instance count or add a pooler."),
    mc("H", "Latency spikes every hour on the hour. What would you suspect?", ["Random noise", "Scheduled jobs (cron, cache expiry, batch reports, backups) competing for resources", "DNS", "Users"], 1,
      "Periodic patterns point at periodic causes. Stagger them or add jitter.", {
        notes: ["Too regular.", "Correct.", "Unlikely.", "Not that regular."],
      }),
    scenario("Memory usage climbs and pods are OOM-killed every ~6 hours since Tuesday's release. Debug it.", [
      "Correlate with the release; check memory metrics per pod (steady growth vs spikes)",
      "Take heap profiles/dumps at two points; diff to find growing objects",
      "Inspect the release diff for caches, listeners or buffering changes",
      "Mitigate meanwhile (raise limits temporarily, scheduled restarts, roll back)",
      "Fix, verify with a soak test, add a memory alert",
    ], "The pattern (steady growth, then OOM) suggests a leak introduced Tuesday. Mitigate first: roll back if feasible, or raise limits temporarily. Capture heap dumps from a pod at hour 1 and hour 4 and compare retained sizes. A typical finding is a new in-process cache without eviction or a per-request listener never removed. Cross-check against the release diff. Fix (bounded LRU, remove listener), run a soak test to confirm flat memory, and add an alert on memory growth rate."),
  ],

  "incident-analysis": [
    mc("E", "What's the purpose of a blameless postmortem?", ["Find someone to blame", "Understand how the system and process allowed the failure, and fix those conditions", "Close the ticket", "Write a press release"], 1,
      "People act reasonably given what they knew; fix the system so the same mistake can't recur.", {
        notes: ["Counterproductive.", "Correct.", "No.", "No."],
      }),
    ord("M", "Order an incident response.", ["Detect and declare the incident", "Mitigate impact (rollback, failover, disable feature)", "Communicate status regularly", "Resolve and verify recovery", "Postmortem with action items"],
      "Mitigation comes before root-cause analysis."),
    ms("M", "Which belong in a postmortem?", ["Timeline with detection and response times", "Impact (users, duration, data)", "Contributing factors and root causes", "Names of who to fire"], [0, 1, 2],
      "Action items should have owners and due dates.", {
        notes: ["Correct.", "Correct.", "Correct.", "Blameful."],
      }),
    txt("M", "Which technique asks 'why?' repeatedly to dig from a symptom to underlying causes?", ["5 whys", "five whys", "5 why"], "The 5 Whys, best used to find several contributing factors rather than a single cause."),
    num("M", "An outage started at 14:02, was detected at 14:20 and mitigated at 14:35. What was the time to detect in minutes?", 18,
      "14:20 − 14:02 = 18 minutes. (Time to mitigate after detection: 15 minutes.)"),
    mc("H", "Which action item is strongest after an outage caused by a bad config push?", ["'Be more careful'", "Validate configs automatically and roll them out gradually with automatic rollback", "Add a manager approval step only", "Ban config changes on Fridays only"], 1,
      "Mechanisms beat intentions.", {
        notes: ["Not actionable.", "Correct.", "Slows things, doesn't catch errors.", "Partial at best."],
      }),
    scenario("Write the skeleton of a postmortem for: 'checkout failed for 40 minutes because a database migration locked the orders table'.", [
      "Summary with impact (failed checkouts, duration, revenue/users)",
      "Timeline: deploy, lock, alerts, detection, mitigation, recovery",
      "Contributing factors: migration took an exclusive lock on a big table; no lock timeout; ran at peak; tests on small data",
      "What went well and badly in detection and response",
      "Action items with owners: lock_timeout on migrations, online migration tooling/review, run heavy ones off-peak, staging with prod-size data, alert tuning",
    ], "Summary: from 12:10 to 12:50, 100% of checkouts failed (~4,000 users) because migration 0042 (ALTER TABLE orders ADD COLUMN … DEFAULT on an old Postgres version) took an ACCESS EXCLUSIVE lock and rewrote the table. Timeline with timestamps for deploy, first errors, page, rollback attempt, cancelling the migration and recovery. Contributing factors: no lock_timeout or statement_timeout for migrations, review didn't flag the rewrite, staging data was too small, deploy at peak, alert took 9 min. Actions (each with owner and date): enforce lock_timeout in the migration runner, adopt expand/contract with a safe-migration linter, prod-size staging snapshot, migration window policy, faster checkout-failure alert."),
  ],
};
