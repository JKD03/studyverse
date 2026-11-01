## The guided project: "Pulse"

Pulse is a small multi-user API for tracking habits and progress (think: create habits, log check-ins, see streaks, share a summary with a friend). It's deliberately ordinary so the engineering — not the idea — is the story. Substitute your own idea if you have one; keep the scope similar.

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

## Scoping tips

- Cut until the MVP fits in two weekends.
- Prefer boring, well-documented technology.
- Decide time-zone semantics now (store the user's zone; compute "day" in it).

## Recap

- One-page spec with explicit non-goals and non-functional requirements.
- Data model and API before code.
- ADRs capture the *why* — and become interview material.
