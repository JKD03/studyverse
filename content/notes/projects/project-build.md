## How soon can you discover that your design is wrong?

A polished form can look complete before a single record is saved. Connecting it to the database at the end reveals mismatched fields late.

Build one thin path from input to storage and back to the screen. Add features after that path works for a real example.

## The basics

Building a project well is mostly about **order and discipline**: get the boring foundations working first (repository, tooling, CI, database migrations, auth), then add features as thin, complete, tested slices. Projects fail far more often from a tangle of half-finished parts than from any single hard problem.

The guiding principles for this phase:

| Principle | Practice |
|---|---|
| Always have something working | build vertical slices that run end to end, deployed |
| Automate the checks | formatter, linter, type-checker and tests in CI from day one |
| Make the database enforce rules | constraints, foreign keys, unique indexes, versioned migrations |
| Security is a feature | authorisation on every query, tested explicitly |
| Write things down | an engineering log of decisions, bugs and surprises |

## Build order

1. **Skeleton**: repo, formatter, linter, test runner, CI running on every push.
2. **Schema** via versioned migrations; seed script for local data.
3. **Auth**: use a provider or framework session support; don't hand-roll crypto.
4. **First vertical slice**: one endpoint end to end (handler → service → repository → DB) with tests.
5. Remaining endpoints, each with validation, error mapping and tests.

A project layout that keeps responsibilities clear (Python shown; the same shape works in any language):

```text
pulse/
  app/
    api/            handlers: routing, request/response models, error mapping
    services/       business rules: streaks, summaries, sharing
    repositories/   SQL / ORM access, one module per aggregate
    domain/         entities, value objects, domain errors
    config.py       settings from environment variables
  migrations/       0001_init.sql, 0002_checkins.sql …
  tests/
    unit/           services with fake repositories
    integration/    HTTP test client + real Postgres
  docs/             spec, ADRs, runbooks
  .github/workflows/ci.yml
```

Local development should be one command from a fresh clone (`make dev`, `docker compose up`, or a script): start the database, run migrations, seed data, start the server. If setup takes a page of instructions, contributors (and future you) give up.

## Migrations

```sql
-- 0001_init.sql
create table habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  created_at timestamptz not null default now()
);
create index habits_user_idx on habits (user_id);
```

Migrations are append-only once shared: fix mistakes with a new migration.

```sql
-- 0002_checkins.sql
create table checkins (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null references habits(id) on delete cascade,
  day date not null,
  note text check (char_length(note) <= 280),
  created_at timestamptz not null default now(),
  unique (habit_id, day)                 -- one check-in per habit per day, enforced by the database
);
```

Why constraints matter even though the API validates: the API is only one way data gets in. Scripts, admin tools, future services and bugs bypass it. A `CHECK` or `UNIQUE` constraint holds for all of them, and it's the only reliable guard against races (two simultaneous check-ins).

## Authorization: the bug that matters most

Insecure direct object references ("change `/habits/123` to `/habits/124`") are among the most common real vulnerabilities. Scope every query by the authenticated user:

```python
def get_habit(db, user_id, habit_id):
    row = db.fetch_one(
        "select * from habits where id = %s and user_id = %s", (habit_id, user_id)
    )
    if row is None:
        raise NotFound()          # same response whether it doesn't exist or isn't yours
    return row
```

Database row-level security adds defence in depth.

```sql
alter table habits enable row level security;
create policy habits_owner on habits
  using (user_id = current_setting('app.user_id')::uuid);
```

With RLS, even a query that forgets the `user_id` filter returns only the current user's rows (the app sets `app.user_id` per request or transaction).

The identity must come from the verified session or token, never from the request body or query string.

## The core logic: streaks

Streaks are the kind of logic where subtle bugs live, which makes them perfect for unit tests.

```python
from datetime import date, timedelta

def current_streak(checkin_days: set[date], today: date) -> int:
    """Consecutive days with a check-in, ending today (or yesterday, if today isn't done yet)."""
    day = today if today in checkin_days else today - timedelta(days=1)
    streak = 0
    while day in checkin_days:
        streak += 1
        day -= timedelta(days=1)
    return streak
```

Tests pin down the tricky cases:

```python
def test_streak_counts_back_from_yesterday_when_today_missing():
    days = {date(2026, 11, 6), date(2026, 11, 7), date(2026, 11, 8)}
    assert current_streak(days, today=date(2026, 11, 9)) == 3

def test_streak_breaks_on_gap():
    days = {date(2026, 11, 9), date(2026, 11, 7)}
    assert current_streak(days, today=date(2026, 11, 9)) == 1
```

`today` must be computed in the **user's** time zone (`datetime.now(ZoneInfo(user.tz)).date()`), and passed in, so the function stays pure and testable. That one design choice prevents the most common bug in habit apps.

## Validation and errors

Validate at the edge with a schema; map domain errors to status codes in one place; return a consistent error body with a request ID.

```python
class CheckinBody(BaseModel):
    note: str | None = Field(default=None, max_length=280)

@router.put("/v1/habits/{habit_id}/checkins/{day}", status_code=200)
def put_checkin(habit_id: UUID, day: date, body: CheckinBody, user=Depends(current_user)):
    today = user_today(user)
    if day > today or day < today - timedelta(days=7):
        raise ValidationError("check-ins are allowed for the last 7 days only")
    habit = habits.get_owned(user.id, habit_id)           # 404 if not yours
    return checkins.upsert(habit.id, day, body.note)      # INSERT … ON CONFLICT (habit_id, day) DO UPDATE
```

`PUT` to a specific day plus an upsert makes retries harmless: sending the same request twice leaves one check-in.

## Tests that earn their keep

- **Unit**: streak calculation across time zones and missing days; summary aggregation.
- **Integration**: create → check in → summary via the HTTP test client against a real database; "user B cannot read user A's habit" (must return 404).
- **Contract**: response shapes for clients if you have a frontend.

```python
def test_other_users_cannot_read_my_habit(client, make_user):
    ana, ben = make_user(), make_user()
    habit_id = client.post("/v1/habits", json={"name": "Read"}, headers=ana.auth).json()["id"]
    assert client.get(f"/v1/habits/{habit_id}", headers=ben.auth).status_code == 404
    assert client.put(f"/v1/habits/{habit_id}/checkins/2026-11-09", headers=ben.auth).status_code == 404
```

Every endpoint that takes an id deserves one of these tests. They're short and they catch the most damaging class of bug.

## CI

Run lint, type-check and tests on every push; block merges to main on failures. Cache dependencies to keep it fast.

Integration tests need a database in CI: use a service container (Postgres in GitHub Actions `services:`), run migrations, then the tests. Keep the whole pipeline under about five minutes so you actually wait for it.

## Engineering log

Keep dated notes: decisions, bugs, surprises. "Spent 3 hours on a streak bug caused by UTC vs. local day boundaries — fixed by computing days in the user's zone and adding property tests" is exactly the story interviewers want.

A simple format:

```text
2026-11-09
- Bug: users in UTC+5:30 saw yesterday's check-in as "today" after 18:30 UTC.
  Cause: server computed `date.today()` in UTC. Fix: compute in the user's zone; added tests at 23:59/00:01 local.
- Decision: share links expire after 30 days (ADR-005).
- Surprise: ORM lazy-loading caused 21 queries on GET /habits; switched to one query with a join.
```

## In depth: building the service like a professional

### Project skeleton

`src/` organised by feature or layer (routes → services → repositories), configuration from environment variables validated at startup, migrations in version control, a seed script, a test suite with unit and integration tests, linting and formatting in pre-commit hooks and CI, and a Docker Compose file for local dependencies.

### Authentication done right

- Passwords hashed with bcrypt/Argon2; never logged.
- Sessions in `HttpOnly; Secure; SameSite` cookies, or short-lived JWT access tokens with rotating refresh tokens.
- Email verification and password reset tokens that are random, single-use, short-lived and stored hashed.
- Rate-limited login and reset endpoints; optional MFA.
- Or delegate to an identity provider (OAuth/OIDC) and spend your time elsewhere.

### Validation and errors

Validate every input at the boundary with a schema (Zod, Pydantic, Bean Validation), return field-level 400/422 errors, map domain errors to statuses centrally, and never leak stack traces. Enforce critical rules in the database too (unique constraints, foreign keys, checks), because application checks race.

### Authorisation tests

For every resource endpoint, test that the owner succeeds, another user gets 403/404, and an anonymous user gets 401. IDOR bugs are the most common flaw in student projects and an easy thing to demonstrate rigour on.

### Testing strategy

```python
def test_cannot_read_another_users_note(client, alice, bob):
    note = client.as_user(alice).post("/notes", json={"text": "secret"}).json()
    resp = client.as_user(bob).get(f"/notes/{note['id']}")
    assert resp.status_code in (403, 404)
```

Unit tests for business rules, integration tests against a real database (Testcontainers), API tests for auth and error contracts, and one or two end-to-end tests for the main journey.

### Background work

Emails, image processing and webhooks belong in a job queue with retries and idempotent handlers, not in the request path.

## Common mistakes

- Building all the models, then all the endpoints, then discovering the deploy doesn't work.
- Trusting client-sent user ids, or forgetting the owner filter on one endpoint.
- Business rules (streaks) tangled into handlers, so they can't be unit-tested.
- Using the server's time zone for user-facing dates.
- Editing applied migrations instead of adding new ones.

## Recap

- Skeleton + CI first; vertical slices next.
- Constraints and migrations make the database guard your invariants.
- Scope every query by the authenticated user, and test it.
- Keep business logic pure and tested; keep an engineering log.
