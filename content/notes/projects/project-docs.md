## Can a teammate run your project from scratch?

Your app works on your laptop because you remember three setup steps. A teammate only sees a blank page.

Follow the setup from a clean checkout. Record the missing steps, the expected result and one way to diagnose a failed start.

## The basics

Two things turn a working project into a convincing one: **documentation** that lets someone else understand, run and operate it, and **evidence** that you measured and improved it. Both are what reviewers, teammates and interviewers actually look at. A hiring manager may spend two minutes on your repository: the README decides what they take away.

Documentation has different readers with different needs:

| Reader | Needs | Document |
|---|---|---|
| A visitor / interviewer | what it is, why it's interesting, how it's built | README (top section), architecture overview |
| A new contributor | how to run it locally and make a change | README quick start, contributing notes |
| A client developer | how to call the API | API reference (OpenAPI), examples |
| The on-call engineer (you, at 2 a.m.) | what to do when something breaks | runbooks, dashboards links |
| Future you | why things are the way they are | ADRs, engineering log |

The rule for all of them: **write for someone in a hurry**. Short sections, commands that can be copied, diagrams over paragraphs, and links instead of repetition.

## Documentation people actually use

**README** — the front door:

```markdown
# Pulse
One sentence on what it does and for whom.
## Quick start   (clone → env vars → migrate → run → test, copy-pasteable)
## Architecture  (diagram + 5 bullets)
## Decisions     (links to ADRs)
## Operations    (deploy, rollback, runbooks, dashboards)
```

**API reference** — generate OpenAPI from code (FastAPI, springdoc, tsoa) so docs can't drift; include auth, error format and pagination conventions.

**Runbooks** — for each likely incident: symptoms, dashboards to check, diagnosis steps, mitigation, escalation. Example: "Summary endpoint slow → check DB CPU and slow query log → if a missing index, apply the prepared migration; if load, scale replicas."

### A README that works

```markdown
# Pulse — habit tracking API

Pulse lets people track habits with daily check-ins, streaks and a shareable weekly summary.
Live demo: https://pulse.example.com · API docs: https://pulse.example.com/docs

## Highlights
- Postgres with constraints that make check-ins idempotent (`UNIQUE(habit_id, day)`)
- Row-level authorisation tested on every endpoint
- p95 < 100 ms at 200 RPS (k6 report in docs/perf.md)
- CI/CD with automatic migrations and a practised rollback

## Quick start
    cp .env.example .env
    docker compose up -d db
    make migrate seed
    make dev          # http://localhost:8000
    make test

## Architecture
(diagram) client → API (FastAPI) → service layer → Postgres; background job for weekly summaries
```

The "Highlights" section is where you point at the engineering you're proud of, with numbers. Most READMEs never say why the project is interesting; yours should in the first ten lines.

### Architecture overview

A diagram plus a few bullets beats pages of prose:

```text
            ┌────────────┐      ┌──────────────────────────────┐      ┌──────────────┐
browser ──▶ │ CDN / TLS  │ ───▶ │ API (stateless, 2 instances) │ ───▶ │ PostgreSQL   │
            └────────────┘      │  handlers → services → repos │      │ (managed, PITR)│
                                └──────────────┬───────────────┘      └──────────────┘
                                               └──▶ logs / metrics / traces
```

- Stateless API instances behind the platform's load balancer.
- All authorisation in the service layer, enforced again by row-level security.
- Weekly summaries computed on read with an index; cache considered and rejected (see ADR-006).

### Runbook format

```markdown
## Summary endpoint slow (p95 > 300 ms)
Symptoms: SLO burn alert on GET /v1/summary.
Check: dashboard "Pulse API" → latency by route; DB dashboard → CPU, slow queries.
Diagnose:
  - One user/tenant? → traces filtered by route, look at user_id attribute.
  - Slow query? → pg_stat_statements top by total time.
Mitigate: roll back if a deploy happened in the last hour; otherwise scale API instances.
Fix: see known causes below; open an incident if not resolved in 30 min.
Known causes: missing index after a migration (2026-11 incident), large-history users.
```

A runbook's test is whether someone who didn't build the system could follow it.

## A load test

Use k6 or Locust against staging:

```javascript
import http from "k6/http";
import { check } from "k6";

export const options = { stages: [{ duration: "2m", target: 50 }, { duration: "3m", target: 200 }] };

export default function () {
  const res = http.get(`${__ENV.BASE_URL}/v1/summary?week=2026-W44`, {
    headers: { Authorization: `Bearer ${__ENV.TOKEN}` },
  });
  check(res, { "status is 200": (r) => r.status === 200 });
}
```

Record p50/p95/p99, error rate and the throughput where latency starts climbing.

Making the test meaningful:

- **Realistic data**: seed staging with a production-like distribution, including "heavy" users with years of check-ins, not ten rows each.
- **Realistic mix**: weight endpoints the way real traffic would (mostly reads, some writes).
- **Ramp up** gradually to find the **knee**, the load at which latency starts rising sharply.
- **Watch the system, not just the client**: database CPU, connection pool usage, memory, error logs during the run.
- **Keep the script in the repository** so you can rerun the exact same test after changes.

```text
results, staging, 2 API instances, db-small
target RPS   p50     p95     p99     errors
50           18 ms   41 ms   70 ms   0%
100          20 ms   55 ms   110 ms  0%
200          31 ms   480 ms  1.9 s   0.4%     ← knee: p95 jumps; DB CPU 95%
```

## One evidence-based optimisation

Typical candidates: a missing composite index for the summary query, an N+1 in habit listing, or caching the weekly summary per user with invalidation on check-in. Report it like an engineer:

> `GET /v1/summary` p95 went from 480 ms to 95 ms at 200 RPS after adding an index on `checkins(habit_id, day)` and batching habit lookups. Verified with the same k6 script on staging.

The full loop, as you'd write it up:

1. **Observe**: at 200 RPS, p95 for the summary was 480 ms and database CPU was saturated.
2. **Locate**: `EXPLAIN ANALYZE` on the summary query showed a sequential scan over all check-ins; traces showed one extra query per habit (N+1).
3. **Change**: a composite index and one batched query instead of N.
4. **Verify**: same script, same data: p95 95 ms, DB CPU 40%.
5. **Guard**: a test asserting the endpoint issues at most 2 queries; the migration is in version control.

That paragraph, with its numbers, is one of the strongest things you can say in an interview, because it shows a method rather than a guess.

## Other documents worth having

- **CONTRIBUTING / development notes**: how to run tests, coding conventions, how to add a migration.
- **SECURITY**: how auth works, what's encrypted, how to report a vulnerability.
- **CHANGELOG**: notable changes per release.
- **Data and privacy**: what personal data you store, retention, how export and deletion work.

## Keeping docs alive

- Generate what you can (API reference from code, diagrams as code with Mermaid).
- Put docs next to the code and update them in the same pull request as the change.
- Delete stale docs; wrong documentation is worse than none.
- Link runbooks from alerts, so they're found exactly when needed.

## In depth: documentation that impresses reviewers

### README structure

1. One-line description and a live demo link or GIF.
2. Features, written as user outcomes.
3. Architecture diagram and tech stack with one-line reasons.
4. Quick start in three commands or fewer.
5. Configuration (environment variables table).
6. Testing, linting and deployment commands.
7. Design decisions and trade-offs (link ADRs).
8. Known limitations and future work.

### Performance write-ups that are credible

State the scenario, the method and the numbers:

```text
Scenario: GET /feed?limit=20 for a user following 500 accounts, 2 M posts in the database
Tool: k6, 50 virtual users, constant 200 req/s for 5 minutes, staging (2 vCPU, 4 GB)

Before: p50 310 ms, p95 820 ms, p99 1.4 s, 0.3% errors (DB connection timeouts)
Cause:  sequential scan on posts(author_id) + N+1 author lookups (EXPLAIN ANALYZE attached)
Change: composite index (author_id, created_at DESC), batched author fetch, Redis cache (60 s TTL)
After:  p50 38 ms, p95 95 ms, p99 160 ms, 0% errors; DB CPU 85% → 22%
Trade-off: feed may be up to 60 s stale; cache invalidated on new post by followed authors
```

### API documentation

Generate an OpenAPI spec from code (FastAPI, springdoc, tsoa) and publish Swagger/Redoc. Include authentication instructions, example requests and responses, error codes and rate limits.

### Operational docs

A runbook per known failure ("queue backlog growing", "database CPU high"), a deployment and rollback guide, and an architecture overview for a new contributor. Keep them in the repo so they're reviewed and versioned with the code.

### Writing style

Short sentences, concrete numbers, diagrams (Mermaid renders on GitHub), and honesty about limitations. Reviewers trust a project more when it says what it doesn't do.

## Common mistakes

- A README that only says how to install dependencies.
- Hand-written API docs that drifted from the code months ago.
- Load tests with toy data, or reporting averages instead of percentiles.
- Claiming performance numbers without saying how they were measured.

## Recap

- README, generated API docs, and runbooks, each for a specific reader.
- Load-test with realistic data and percentiles, and find the knee.
- One measured before/after improvement is worth more than ten guesses.
- Keep docs next to code and update them with the code.
