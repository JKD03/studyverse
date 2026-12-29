## What can you finish in a weekend?

A habit tracker sounds small until you add reminders, accounts and charts. Building every screen first can leave you with nothing usable on Sunday.

Pick one complete journey, such as recording today’s habit and seeing it after a reload. That gives the project a first finish line.

## Why build a project at all

Interviewers ask "tell me about something you built" in almost every loop, and a project you planned, built, deployed and operated yourself gives you answers that tutorials can't: real trade-offs you made, real bugs you chased, real numbers you measured. This track walks through one deliberately ordinary project from plan to postmortem, so the engineering, not the idea, becomes the story.

What separates a strong project from a weak one in an interview is rarely the idea. It's whether you can explain:

- **What** problem it solves and for whom, in one sentence.
- **Why** you chose each technology, and what you'd choose differently now.
- **How** it handles the hard parts: auth, data integrity, failures, scale.
- **What happened** when it broke, and what you changed afterwards.
- **Numbers**: latency, error rates, load you tested, improvements you measured.

Planning is where that story starts. An hour of planning saves days of rework and gives you the written decisions you'll later quote.

## The guided project: "Pulse"

Pulse is a small multi-user API for tracking habits and progress (think: create habits, log check-ins, see streaks, share a summary with a friend). It's deliberately ordinary so the engineering — not the idea — is the story. Substitute your own idea if you have one; keep the scope similar.

Why this kind of project works well:

| Property | Why it matters |
|---|---|
| Multi-user | forces real authentication and authorisation |
| Relational data | users → habits → check-ins exercises schema design and constraints |
| A time dimension | streaks and weekly summaries raise time-zone and aggregation questions |
| Sharing | read-only links raise token design and access control |
| Small | you can finish, deploy and operate it, which most side projects never do |

## Requirements first

Before the spec, talk to (or imagine) two or three users and write their goals as short user stories with acceptance criteria:

```text
As a user, I want to check in on a habit for today,
so that I can keep my streak.
Acceptance:
- Checking in twice for the same day doesn't create a duplicate.
- "Today" is based on my time zone, not the server's.
- Checking in on a past day (up to 7 days back) is allowed; future days are not.
```

Acceptance criteria turn vague wishes into testable rules, and they'll become your integration tests later.

## A one-page spec

```markdown
# Pulse — spec v1
Problem: people abandon habits because progress is invisible.
Users: individuals; optional sharing with one friend.
MVP: sign in · create/edit habits · daily check-ins · streak + weekly summary · share read-only summary link
Non-goals (v1): mobile apps, notifications, social feeds, payments
Non-functional: p95 < 200 ms for reads; 99.9% monthly availability target; data export and deletion on request
Risks: auth mistakes leaking data; time-zone bugs in streaks
```

Writing **non-goals** is as important as goals.

Each section earns its place:

- **Problem and users** keep every later decision anchored ("does this help someone see their progress?").
- **MVP** is the smallest thing that's genuinely useful. If you can remove a feature and the product still makes sense, it isn't MVP.
- **Non-goals** stop scope creep and answer the interview question "why didn't you build X?" in advance.
- **Non-functional requirements** set the bars you'll later measure against (latency, availability, privacy).
- **Risks** tell you where to spend extra care and tests.

## Data model and API sketch

```text
users(id, email, created_at)
habits(id, user_id → users, name, cadence, created_at, archived_at)
checkins(id, habit_id → habits, day DATE, note, created_at, UNIQUE(habit_id, day))
share_links(id, user_id, token_hash, expires_at)

POST /v1/habits · GET /v1/habits · PATCH /v1/habits/{id}
PUT  /v1/habits/{id}/checkins/{day}   (idempotent)
GET  /v1/summary?week=2026-W44
```

Note how `UNIQUE(habit_id, day)` plus `PUT` makes check-ins naturally idempotent.

Design notes worth writing down at this stage:

- **Why `day DATE` and not a timestamp**: a check-in belongs to a calendar day *in the user's time zone*. Storing the computed day makes uniqueness and streaks simple; storing only a UTC timestamp would make "which day was this?" depend on the zone at read time.
- **Why `token_hash`**: share-link tokens are secrets; store only a hash, like passwords, so a database leak doesn't expose working links.
- **Why `archived_at`**: archiving keeps history for streaks and summaries instead of deleting rows users might regret losing.
- **Access patterns**: "my habits", "check-ins for a habit in a date range", "weekly summary for a user". Each suggests an index, `(user_id)` on habits and `(habit_id, day)` on check-ins, which the unique constraint already provides.

## Choosing technology

Prefer what you can explain and operate. A reasonable default stack:

| Concern | Choice | Reason to give |
|---|---|---|
| Language/framework | one you know well (FastAPI, Express/Nest, Spring Boot, Go) | productivity; you'll debug it under pressure |
| Database | PostgreSQL (managed) | relational data, constraints, transactions, good free tiers |
| Auth | a provider or the framework's well-tested sessions | hand-rolled auth is the riskiest code you could write |
| Hosting | a PaaS (Render, Fly.io, Railway, Vercel for frontends) or containers on a cloud | simple deploys, logs, TLS included |
| CI | GitHub Actions | free, close to the code |

"Boring" is a compliment here: well-documented technology leaves your time for the interesting engineering.

## Architecture Decision Records

Keep each ADR short:

```markdown
# ADR-002: Use PostgreSQL
Status: accepted · Date: 2026-11-01
Context: relational data (users → habits → check-ins), need constraints and simple aggregates; small scale.
Options: PostgreSQL, DynamoDB, SQLite.
Decision: PostgreSQL (managed).
Consequences: strong constraints and SQL aggregates; need migrations and connection pooling; vertical scaling suffices for v1.
```

Write ADRs for: database, authentication approach, hosting platform, and anything you debated for more than ten minutes.

ADRs are immutable once accepted: if you change your mind, write a new ADR that **supersedes** the old one. The history of changed minds is exactly what interviewers enjoy ("we started with SQLite, moved to Postgres when we added sharing because…").

## Planning the work

Break the MVP into **vertical slices** (each one usable end to end) rather than layers (all models, then all APIs, then all UI):

```text
slice 1: sign in + create a habit + list habits         (proves auth, DB, API, deploy all work)
slice 2: check-ins + streaks                             (the core value)
slice 3: weekly summary                                  (aggregation, time zones)
slice 4: share link                                      (tokens, read-only access)
slice 5: export + delete my data                         (privacy requirement)
```

Each slice ends deployed. If you run out of time after slice 3, you still have a working product. Track slices as issues with acceptance criteria; that board becomes evidence of how you work.

## Scoping tips

- Cut until the MVP fits in two weekends.
- Prefer boring, well-documented technology.
- Decide time-zone semantics now (store the user's zone; compute "day" in it).

More:

- Time-box research spikes ("two hours to decide on the auth provider").
- Write down what "done" means for the project as a whole: deployed, documented, load-tested, one incident drill.
- Keep a list of "later" ideas so they stop distracting you without being lost.

## Turning the plan into interview material

From this phase alone you can already answer: "How did you decide what to build?", "What did you leave out and why?", "Why Postgres?", and "What were the biggest risks?". Keep the spec and ADRs in the repository's `docs/` folder and link them from the README.

## In depth: planning a portfolio-grade project

### Choose a project with real engineering depth

Pick something with users (even a few), data that changes, and at least one hard problem: concurrency (bookings), consistency (payments or inventory), scale (feeds, search), or reliability (background jobs, webhooks). A to-do app can qualify if you add auth, sharing, offline sync and real deployment; a tutorial clone can't unless you extend it meaningfully.

### A one-page design doc

1. **Problem and users**: who has the problem, how they solve it today.
2. **Goals and non-goals**: three to five goals; explicitly excluded features.
3. **Requirements**: functional user stories with acceptance criteria; non-functional targets (p95 latency, uptime, data retention, security).
4. **Architecture**: a C4 context/container diagram, data model, key APIs.
5. **Alternatives considered** and why they lost.
6. **Risks and unknowns**, with spikes to resolve them.
7. **Milestones**: a walking skeleton first (deployed end to end with one feature), then vertical slices.

### Architecture decision records

Keep short ADRs in the repo (`docs/adr/0003-use-postgres.md`): context, decision, alternatives, consequences. They're excellent interview material because they show your reasoning, not just your result.

### Estimation and scope control

Break work into tasks of at most a day, estimate with ranges, and add buffer for unknowns (integration, deployment and debugging take longer than features). Cut scope, not quality: a smaller feature set that's tested, deployed and monitored beats a larger one that only runs on your laptop.

### Definition of done for the whole project

Deployed at a public URL, CI running tests on every push, README with setup and architecture, seed data or a demo account, monitoring and error tracking, and a short write-up of the hardest problem and how you solved it.

## Common mistakes

- Starting with code before writing down what the MVP is.
- An MVP with ten features, so nothing gets finished.
- Choosing a stack to try new technology and then running out of time fighting it.
- No written decisions, so months later you can't explain why things are the way they are.

## Recap

- One-page spec with explicit non-goals and non-functional requirements.
- User stories with acceptance criteria become tests.
- Data model and API before code; plan vertical slices.
- ADRs capture the *why* — and become interview material.
