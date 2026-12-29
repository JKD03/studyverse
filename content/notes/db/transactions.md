## What if a transfer stops halfway?

A bank debits 20 from one account and crashes before crediting the other. Both individual updates are valid, yet the combined result loses money.

Treat the two writes as one unit. Commit them together or roll both back so a crash cannot leave half a transfer.

## The basics

A **transaction** groups several database operations into one unit that either fully happens or doesn't happen at all.

The classic example is a bank transfer: take 500 from account 1 and add 500 to account 2. If the program crashes between the two updates, money has vanished. Wrapped in a transaction, the database guarantees that either both updates are saved or neither is.

```sql
BEGIN;                                   -- start the transaction
UPDATE accounts SET balance = balance - 500 WHERE id = 1;
UPDATE accounts SET balance = balance + 500 WHERE id = 2;
COMMIT;                                  -- make both changes permanent and visible
-- or ROLLBACK; to undo everything since BEGIN
```

Transactions also solve the second hard problem: **concurrency**. Hundreds of transactions run at the same time; the database must stop them from corrupting each other's work (two people buying the last ticket, two updates overwriting each other) without making everything run one at a time.

In application code, transactions usually look like this:

```python
with db.transaction():              # BEGIN
    debit(conn, from_id, amount)
    credit(conn, to_id, amount)
                                    # COMMIT on success; ROLLBACK if an exception escapes
```

## ACID

- **Atomicity** — all statements in a transaction commit or none do. Transfer money: debit and credit together.
- **Consistency** — a transaction moves the database from one valid state to another (constraints hold).
- **Isolation** — concurrent transactions don't see each other's partial work (to a configurable degree).
- **Durability** — once committed, it survives crashes (write-ahead log flushed to disk).

```sql
begin;
update accounts set balance = balance - 500 where id = 1 and balance >= 500;
update accounts set balance = balance + 500 where id = 2;
commit;           -- or rollback on any error
```

Check affected row counts: if the first update touched 0 rows (insufficient funds), roll back.

**How durability works: the write-ahead log (WAL).** Before changing data pages, the database appends a description of the change to a sequential log and flushes it to disk at commit. If the server crashes, it replays the log on restart to redo committed changes and discard uncommitted ones. Sequential log writes are fast, which is why commits don't need to rewrite whole tables. The same log feeds replication.

## Read anomalies

| Anomaly | What happens |
|---|---|
| Dirty read | read another transaction's uncommitted write |
| Non-repeatable read | re-reading a row returns a different committed value |
| Phantom read | re-running a range query returns new rows |
| Lost update | two read-modify-write cycles overwrite each other |
| Write skew | two transactions each check a condition, then write different rows, jointly violating it (e.g., both on-call doctors go off call) |

A lost update, step by step:

```text
balance = 100
T1: SELECT balance → 100          T2: SELECT balance → 100
T1: UPDATE balance = 100 + 50     T2: UPDATE balance = 100 − 30
T1: COMMIT (150)                  T2: COMMIT (70)       ← T1's deposit is lost; should be 120
```

Write skew, step by step (rule: at least one doctor must stay on call):

```text
on call: Ana, Ben
T1 (Ana): SELECT count(*) WHERE on_call → 2, so I can leave → UPDATE Ana off call
T2 (Ben): SELECT count(*) WHERE on_call → 2, so I can leave → UPDATE Ben off call
both commit → nobody is on call. Each transaction was fine on its own snapshot.
```

## Isolation levels (SQL standard)

| Level | Dirty | Non-repeatable | Phantom |
|---|---|---|---|
| Read Uncommitted | possible | possible | possible |
| Read Committed | — | possible | possible |
| Repeatable Read | — | — | possible (standard) |
| Serializable | — | — | — |

Real engines differ: PostgreSQL's default is Read Committed, its Repeatable Read is snapshot isolation (no phantoms, but write skew possible), and Serializable uses SSI and may abort transactions with serialization failures — the application must retry. MySQL InnoDB defaults to Repeatable Read.

What each level means in practice:

- **Read Committed**: each *statement* sees data committed before it started. Two `SELECT`s in one transaction can see different data.
- **Repeatable Read / snapshot isolation**: the whole *transaction* sees one snapshot taken at its first query. Consistent reads, but two transactions can still make decisions on stale snapshots (write skew).
- **Serializable**: the result is as if transactions ran one after another. The database detects dangerous interleavings and aborts one transaction, which you retry.

```python
def run_serializable(fn, attempts=5):
    for i in range(attempts):
        try:
            with db.transaction(isolation="serializable"):
                return fn()
        except SerializationFailure:
            if i == attempts - 1:
                raise
            time.sleep(random.uniform(0, 0.05 * 2 ** i))     # backoff before retrying
```

Higher isolation is safer and costs more aborts or blocking; most applications run at Read Committed and protect specific invariants explicitly (locks, constraints, atomic updates).

## MVCC

Multi-Version Concurrency Control keeps multiple row versions. Readers see a **snapshot** and don't block writers; writers don't block readers. Old versions are cleaned later (PostgreSQL VACUUM, InnoDB purge). Long-running transactions keep old versions alive and bloat storage.

```text
row id=7, versions:
  v1: balance=100   created by tx 90, deleted by tx 95
  v2: balance=150   created by tx 95
a transaction that started before tx 95 committed still sees v1; newer ones see v2
```

## Preventing lost updates

- Atomic updates: `UPDATE counters SET n = n + 1 WHERE id = ?`.
- Pessimistic: `SELECT … FOR UPDATE` then update.
- Optimistic: version column; `UPDATE … WHERE id = ? AND version = ?` and retry on 0 rows.
- Serializable isolation with retries.

```sql
-- atomic: the database does the read-modify-write in one step
UPDATE accounts SET balance = balance + 50 WHERE id = 7;

-- pessimistic: lock the row until commit; other writers wait
BEGIN;
SELECT balance FROM accounts WHERE id = 7 FOR UPDATE;
-- … application logic decides the new balance …
UPDATE accounts SET balance = $1 WHERE id = 7;
COMMIT;

-- optimistic: no lock; detect a conflicting change at write time
UPDATE documents SET body = $1, version = version + 1
WHERE id = $2 AND version = $3;           -- 0 rows → someone else won; reload and retry
```

| Approach | Best when |
|---|---|
| Atomic update | the change can be expressed in SQL (`+ 1`, `- amount`) |
| `FOR UPDATE` | conflicts are common and the logic must read first |
| Optimistic versioning | conflicts are rare; long user edits (forms, documents) |
| Serializable | complex invariants across many rows; you can retry |

For **write skew**, lock the rows the decision depends on (`SELECT … FOR UPDATE` on both doctors), turn the invariant into a constraint, or use Serializable.

## Constraints as concurrency control

`UNIQUE`, `CHECK` and exclusion constraints are enforced by the database even under concurrency, which makes them the most reliable guard:

```sql
-- no double booking of a seat
ALTER TABLE bookings ADD CONSTRAINT one_booking_per_seat UNIQUE (show_id, seat_id);

-- no overlapping room reservations (PostgreSQL exclusion constraint)
ALTER TABLE reservations ADD CONSTRAINT no_overlap
  EXCLUDE USING gist (room_id WITH =, tstzrange(starts_at, ends_at) WITH &&);

-- balance can never go negative, whatever code path writes it
ALTER TABLE accounts ADD CONSTRAINT non_negative CHECK (balance >= 0);
```

An application check ("is the seat free?") followed by an insert is a race; the constraint makes the second insert fail cleanly.

## Practical guidance

- Keep transactions short; never wait for user input or external HTTP calls inside one.
- Retry on serialization failures and deadlocks (idempotently).
- Use constraints to enforce invariants under concurrency (`UNIQUE` prevents double booking far more reliably than application checks).

More:

- **Savepoints** let you roll back part of a transaction (`SAVEPOINT s1; … ROLLBACK TO s1;`).
- **Autocommit**: outside an explicit transaction, each statement is its own transaction.
- **Side effects outside the database** (sending an email, charging a card) can't be rolled back. Do them after commit, or record them in an outbox table inside the transaction and send them from a worker.
- **Idempotency** keys make retries of whole transactions safe.

## Distributed transactions (briefly)

When one business operation spans several databases or services, a single ACID transaction isn't available. Options: two-phase commit (atomic but blocking and slow), or sagas with compensating actions and the outbox pattern (see the HLD Consistency and Queues topics).

## Going deeper

- **Group commit** batches the WAL flushes of many concurrent transactions into one disk write, which is how databases sustain thousands of commits per second.
- **Snapshot isolation anomalies** were what led to Serializable Snapshot Isolation (SSI), which tracks read/write dependencies between concurrent transactions and aborts one when a cycle could form.
- **Long transactions** in PostgreSQL prevent VACUUM from removing dead row versions anywhere in the database and can cause severe bloat; monitor `pg_stat_activity` for idle-in-transaction sessions.

## In depth: isolation anomalies and how engines prevent them

### The anomalies

- **Dirty read**: seeing another transaction's uncommitted change.
- **Non-repeatable read**: reading the same row twice and getting different values.
- **Phantom**: re-running a range query and getting new rows.
- **Lost update**: two read-modify-write cycles overwrite each other.
- **Write skew**: two transactions read overlapping data, each makes a decision, and they write *different* rows, together violating a constraint (two on-call doctors both go off call).

### What each level prevents

| Level | Dirty | Non-repeatable | Phantom | Lost update | Write skew |
| --- | --- | --- | --- | --- | --- |
| Read Committed (Postgres default) | ✓ | ✗ | ✗ | ✗ | ✗ |
| Repeatable Read / snapshot (Postgres) | ✓ | ✓ | ✓ | ✓ (aborts) | ✗ |
| Serializable (Postgres SSI) | ✓ | ✓ | ✓ | ✓ | ✓ |

MySQL InnoDB's Repeatable Read uses snapshots for plain reads but next-key locks for locking reads, so its behaviour differs; always check your engine.

### Preventing lost updates

```sql
-- 1. atomic update
UPDATE accounts SET balance = balance - 100 WHERE id = 1 AND balance >= 100;

-- 2. pessimistic lock
BEGIN;
SELECT balance FROM accounts WHERE id = 1 FOR UPDATE;
UPDATE accounts SET balance = :new WHERE id = 1;
COMMIT;

-- 3. optimistic concurrency with a version column
UPDATE documents SET body = :body, version = version + 1
WHERE id = :id AND version = :expected_version;   -- 0 rows → someone else won; retry or report
```

### MVCC in Postgres

Each row version carries the transaction IDs that created and deleted it. A snapshot sees versions committed before it started. Updates write new versions instead of overwriting, so readers never block writers. The cost: dead versions accumulate until **VACUUM** removes them, and long-running transactions hold back cleanup, causing bloat.

### Serializable in practice

SSI detects dangerous read/write dependency patterns and aborts one transaction with SQLSTATE `40001`. Applications must retry the whole transaction (with backoff), so keep serializable transactions short and free of external side effects such as sending emails.

### Durability

On commit, the WAL record is flushed (`fsync`) before success is reported. `synchronous_commit = off` trades a small window of possible loss for lower latency; synchronous replication extends durability to a standby.

## Common mistakes

- Making HTTP calls or waiting for users inside a transaction.
- Read-then-write logic at Read Committed without locks or versioning (lost updates).
- Ignoring the affected-row count of conditional updates.
- Not retrying serialization failures and deadlocks.
- Relying on application-level uniqueness checks.

## Interview tips

- Name the anomaly a scenario risks (lost update, write skew) before proposing a fix.
- Offer the simplest fix first: an atomic update or a constraint.
- Mention that Serializable needs retries.

## Recap

- ACID: all-or-nothing, valid states, isolation, durability via WAL.
- Know the anomalies and which levels prevent them; engines differ.
- MVCC gives snapshots; prevent lost updates with atomic, locked or versioned writes.
- Constraints are the most reliable concurrency guard.
