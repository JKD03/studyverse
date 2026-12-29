## Can two buyers both get the last seat?

Both requests read one seat remaining. Both send a confirmation. The final count can still show zero even though the seat was sold twice.

Make the availability check and reservation one protected operation. A conditional update or a lock can force the second buyer to see the first decision.

## The basics

A **lock** is a database's way of saying "this row (or table) is being changed; wait your turn". Locks are how the database stops two transactions from changing the same data in conflicting ways at the same moment.

Think of a shared document with a "someone is editing this paragraph" marker. Others can still read the document, but anyone else who wants to edit that paragraph waits until the first editor finishes.

What you need to know as an application developer:

1. Writing a row (`UPDATE`, `DELETE`) **locks that row until your transaction ends**. Another transaction trying to write the same row waits.
2. In modern databases (PostgreSQL, MySQL InnoDB, Oracle), ordinary **reads don't take row locks**, thanks to MVCC: readers see a snapshot and never block writers.
3. You can **ask for locks explicitly** when you read a row you're about to change (`SELECT … FOR UPDATE`).
4. Locks held for a long time, or taken in inconsistent orders, cause **waiting** and **deadlocks**.

```text
T1: BEGIN; UPDATE seats SET held_by = 'ana' WHERE id = 5;    ← T1 now holds a lock on row 5
T2: BEGIN; UPDATE seats SET held_by = 'ben' WHERE id = 5;    ← T2 waits…
T1: COMMIT;                                                  ← lock released
T2: (continues; its UPDATE runs against T1's committed row)
```

## Lock types

- **Shared (read) locks** — many holders; block exclusive locks.
- **Exclusive (write) locks** — one holder; block everything else on that resource.
- **Granularity** — row, page, table. Row-level locking gives concurrency; table locks appear during some DDL.

With MVCC, ordinary `SELECT`s don't take row locks; writes lock the rows they modify until commit.

| Request held \ requested | Shared | Exclusive |
|---|---|---|
| Shared | compatible | waits |
| Exclusive | waits | waits |

### Row-level lock modes (PostgreSQL)

| Statement | Lock | Blocks |
|---|---|---|
| `SELECT … FOR UPDATE` | strongest row lock | other `FOR UPDATE`, `UPDATE`, `DELETE` on those rows |
| `SELECT … FOR NO KEY UPDATE` | taken by ordinary `UPDATE`s | other updates; doesn't block foreign-key checks |
| `SELECT … FOR SHARE` | shared | updates and deletes, but not other `FOR SHARE` |
| `SELECT … FOR KEY SHARE` | weakest | only deletes and key changes (used by foreign-key checks) |

You'll mostly use `FOR UPDATE`; the others exist so that, for example, inserting an order doesn't block updates to unrelated columns of the referenced customer row.

### Table locks and schema changes

Some DDL takes strong table locks: `ALTER TABLE … ADD COLUMN … DEFAULT …` (in older versions), `ALTER COLUMN TYPE`, plain `CREATE INDEX` (blocks writes for the whole build). On a busy table, even a quick DDL that *waits* for a lock blocks everyone queued behind it. Set a `lock_timeout` for migrations, and use online variants (`CREATE INDEX CONCURRENTLY`).

## Pessimistic locking

Lock first, then decide.

```sql
begin;
select seats_left from shows where id = 7 for update;   -- other bookers wait here
-- application checks seats_left > 0
update shows set seats_left = seats_left - 1 where id = 7;
commit;
```

Variants: `FOR UPDATE NOWAIT` (fail immediately), `FOR UPDATE SKIP LOCKED` (job queues: each worker grabs different rows).

**A job queue in plain SQL** with `SKIP LOCKED`:

```sql
BEGIN;
SELECT id, payload FROM jobs
WHERE status = 'pending'
ORDER BY run_at
LIMIT 10
FOR UPDATE SKIP LOCKED;          -- each worker gets different rows; nobody waits
-- process them …
UPDATE jobs SET status = 'done' WHERE id = ANY($1);
COMMIT;
```

Many workers can run this at once without stepping on each other. It's how several popular Postgres-backed job queues work.

## Optimistic locking

Assume conflicts are rare; detect them at write time.

```sql
update documents
set body = $1, version = version + 1
where id = $2 and version = $3;     -- 0 rows → someone else updated it; reload and retry
```

| Choose | When |
|---|---|
| Optimistic | low contention, user-facing edits, long think time |
| Pessimistic | high contention on few rows, short critical sections |
| Atomic single statement | whenever the change can be expressed as one UPDATE |

Why optimistic for user edits: a user may keep an edit form open for ten minutes. Holding a database lock that long would block everyone; instead, remember the version they loaded, and on save, fail with "this record changed since you opened it" if the version moved on.

The simplest fix of all is often a **single conditional statement**, which needs no explicit lock because the database does the check and the write atomically:

```sql
UPDATE shows SET seats_left = seats_left - 1
WHERE id = 7 AND seats_left > 0;          -- 0 rows updated → sold out
```

## Deadlocks

T1 locks row A then wants B; T2 locks B then wants A → neither can proceed. Databases detect the cycle and abort one transaction (error 40P01 in PostgreSQL).

```text
T1: UPDATE accounts … WHERE id = 1   (locks 1)
T2: UPDATE accounts … WHERE id = 2   (locks 2)
T1: UPDATE accounts … WHERE id = 2   (waits for T2)
T2: UPDATE accounts … WHERE id = 1   (waits for T1) → cycle → database aborts T2
```

Prevention:

- Access rows in a **consistent order** (e.g., sort account ids before locking).
- Keep transactions short and touch fewer rows.
- Use appropriate indexes so updates don't lock more rows than necessary (MySQL gap locks).
- Retry the aborted transaction.

```python
def transfer(conn, a, b, amount):
    first, second = sorted([a, b])                 # same lock order in every transfer
    with conn.transaction():
        conn.execute("SELECT 1 FROM accounts WHERE id IN (%s, %s) ORDER BY id FOR UPDATE", (first, second))
        conn.execute("UPDATE accounts SET balance = balance - %s WHERE id = %s", (amount, a))
        conn.execute("UPDATE accounts SET balance = balance + %s WHERE id = %s", (amount, b))
```

Deadlocks can't be ruled out completely in a busy system, so application code should treat "deadlock detected" (and serialization failures) as retryable errors.

### MySQL gap locks (briefly)

InnoDB at Repeatable Read locks not just matching rows but the **gaps** between index entries, to prevent phantoms. An `UPDATE … WHERE status = 'x'` without an index on `status` may lock far more than intended and cause surprising deadlocks; good indexes keep locked ranges small.

## Advisory locks

Application-defined locks (`pg_advisory_lock(key)`) coordinate work like "only one instance runs this cron job" without locking table rows.

```sql
SELECT pg_try_advisory_lock(42);   -- true: you have it; false: another instance is running the job
-- … run the job …
SELECT pg_advisory_unlock(42);
```

Transaction-scoped variants (`pg_advisory_xact_lock`) release automatically at commit or rollback, which avoids forgetting to unlock.

## Lock waits and timeouts

- `lock_timeout`: give up waiting for a lock after N ms (essential for migrations).
- `statement_timeout`: cancel any statement that runs too long.
- `idle_in_transaction_session_timeout`: kill sessions that opened a transaction and went quiet, holding locks.

A single forgotten open transaction (a script paused at a breakpoint, a leaked connection) can hold locks that block a whole application.

## Diagnosing

PostgreSQL: `pg_locks` joined with `pg_stat_activity` shows who's blocking whom; enable `log_lock_waits`. MySQL: `SHOW ENGINE INNODB STATUS` prints the latest deadlock.

```sql
-- PostgreSQL: who is blocked, and by whom
SELECT blocked.pid AS blocked_pid, blocked.query AS blocked_query,
       blocking.pid AS blocking_pid, blocking.query AS blocking_query
FROM pg_stat_activity blocked
JOIN pg_stat_activity blocking ON blocking.pid = ANY(pg_blocking_pids(blocked.pid));
```

## In depth: lock modes, deadlocks and safe migrations

### Row locks in Postgres

| Clause | Blocks | Typical use |
| --- | --- | --- |
| `FOR UPDATE` | other updates, deletes and all row locks | read-modify-write |
| `FOR NO KEY UPDATE` | same, but not foreign-key checks | updates that don't change keys (taken by plain `UPDATE`) |
| `FOR SHARE` | updates and deletes | ensure a row doesn't change |
| `FOR KEY SHARE` | deletes and key updates | foreign-key checks |

Add `NOWAIT` to fail immediately or `SKIP LOCKED` to skip locked rows. `SKIP LOCKED` makes a table into a concurrent job queue:

```sql
BEGIN;
SELECT id, payload FROM jobs
WHERE status = 'pending' AND run_at <= now()
ORDER BY run_at
LIMIT 10
FOR UPDATE SKIP LOCKED;
-- process, then
UPDATE jobs SET status = 'done' WHERE id = ANY(:ids);
COMMIT;
```

### Deadlocks

Two transactions each hold a lock the other needs. Postgres checks for cycles after `deadlock_timeout` (1 s) and aborts one with an error. Prevent them by locking rows in a consistent order (sort IDs before `SELECT … FOR UPDATE`), keeping transactions short, and avoiding user interaction inside a transaction. Retry the aborted transaction.

### Table locks and migrations

DDL takes strong locks. `ALTER TABLE` needs `ACCESS EXCLUSIVE`, which waits behind every running query, and while it waits, every *new* query queues behind it. A migration stuck behind one long query can take the whole table offline.

Safe migration habits:

- `SET lock_timeout = '3s'` before DDL and retry on failure.
- `CREATE INDEX CONCURRENTLY` / `DROP INDEX CONCURRENTLY`.
- Add constraints as `NOT VALID`, then `VALIDATE CONSTRAINT` separately (a weaker lock).
- Add columns nullable or with constant defaults (instant in PG 11+); backfill in batches.
- Never rewrite a large table in one transaction during peak traffic.

### Hot rows

A single counter row updated by every request serialises all writers. Spread writes across N sub-rows and sum them on read, buffer increments in memory or Redis and flush periodically, or redesign so the hot value is derived.

### Advisory locks

`pg_advisory_xact_lock(key)` takes an application-defined lock, handy for "only one worker runs this job" or per-tenant serialisation without a real row to lock.

## Common mistakes

- Read-then-update without `FOR UPDATE`, versioning or a conditional update.
- Locking rows and then making a slow external call before committing.
- Inconsistent lock order across code paths.
- Running DDL on busy tables without a lock timeout.
- Using `FOR UPDATE` on a query that scans a whole table, locking everything.

## Interview tips

- For a "two users book the last seat" question, give three answers: a conditional update, `FOR UPDATE`, and a unique constraint, and say when each fits.
- Explain why MVCC readers don't block writers.
- Mention consistent lock ordering and retries for deadlocks.

## Recap

- Shared vs. exclusive; MVCC readers don't block writers.
- Pessimistic (`FOR UPDATE`) for hot rows; optimistic (version column) for low contention.
- `SKIP LOCKED` builds safe job queues; advisory locks coordinate jobs.
- Deadlocks: consistent lock order, short transactions, retries.
