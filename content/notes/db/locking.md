## Lock types

- **Shared (read) locks** — many holders; block exclusive locks.
- **Exclusive (write) locks** — one holder; block everything else on that resource.
- **Granularity** — row, page, table. Row-level locking gives concurrency; table locks appear during some DDL.

With MVCC, ordinary `SELECT`s don't take row locks; writes lock the rows they modify until commit.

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

## Deadlocks

T1 locks row A then wants B; T2 locks B then wants A → neither can proceed. Databases detect the cycle and abort one transaction (error 40P01 in PostgreSQL).

Prevention:

- Access rows in a **consistent order** (e.g., sort account ids before locking).
- Keep transactions short and touch fewer rows.
- Use appropriate indexes so updates don't lock more rows than necessary (MySQL gap locks).
- Retry the aborted transaction.

## Advisory locks

Application-defined locks (`pg_advisory_lock(key)`) coordinate work like "only one instance runs this cron job" without locking table rows.

## Diagnosing

PostgreSQL: `pg_locks` joined with `pg_stat_activity` shows who's blocking whom; enable `log_lock_waits`. MySQL: `SHOW ENGINE INNODB STATUS` prints the latest deadlock.

## Recap

- Shared vs. exclusive; MVCC readers don't block writers.
- Pessimistic (`FOR UPDATE`) for hot rows; optimistic (version column) for low contention.
- Deadlocks: consistent lock order, short transactions, retries.
