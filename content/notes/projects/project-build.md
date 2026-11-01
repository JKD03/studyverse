## Build order

1. **Skeleton**: repo, formatter, linter, test runner, CI running on every push.
2. **Schema** via versioned migrations; seed script for local data.
3. **Auth**: use a provider or framework session support; don't hand-roll crypto.
4. **First vertical slice**: one endpoint end to end (handler → service → repository → DB) with tests.
5. Remaining endpoints, each with validation, error mapping and tests.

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

## Validation and errors

Validate at the edge with a schema; map domain errors to status codes in one place; return a consistent error body with a request ID.

## Tests that earn their keep

- **Unit**: streak calculation across time zones and missing days; summary aggregation.
- **Integration**: create → check in → summary via the HTTP test client against a real database; "user B cannot read user A's habit" (must return 404).
- **Contract**: response shapes for clients if you have a frontend.

## CI

Run lint, type-check and tests on every push; block merges to main on failures. Cache dependencies to keep it fast.

## Engineering log

Keep dated notes: decisions, bugs, surprises. "Spent 3 hours on a streak bug caused by UTC vs. local day boundaries — fixed by computing days in the user's zone and adding property tests" is exactly the story interviewers want.

## Recap

- Skeleton + CI first; vertical slices next.
- Scope every query by the authenticated user.
- Test business rules and authorization explicitly; keep an engineering log.
