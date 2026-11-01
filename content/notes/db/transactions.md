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

## Read anomalies

| Anomaly | What happens |
|---|---|
| Dirty read | read another transaction's uncommitted write |
| Non-repeatable read | re-reading a row returns a different committed value |
| Phantom read | re-running a range query returns new rows |
| Lost update | two read-modify-write cycles overwrite each other |
| Write skew | two transactions each check a condition, then write different rows, jointly violating it (e.g., both on-call doctors go off call) |

## Isolation levels (SQL standard)

| Level | Dirty | Non-repeatable | Phantom |
|---|---|---|---|
| Read Uncommitted | possible | possible | possible |
| Read Committed | — | possible | possible |
| Repeatable Read | — | — | possible (standard) |
| Serializable | — | — | — |

Real engines differ: PostgreSQL's default is Read Committed, its Repeatable Read is snapshot isolation (no phantoms, but write skew possible), and Serializable uses SSI and may abort transactions with serialization failures — the application must retry. MySQL InnoDB defaults to Repeatable Read.

## MVCC

Multi-Version Concurrency Control keeps multiple row versions. Readers see a **snapshot** and don't block writers; writers don't block readers. Old versions are cleaned later (PostgreSQL VACUUM, InnoDB purge). Long-running transactions keep old versions alive and bloat storage.

## Preventing lost updates

- Atomic updates: `UPDATE counters SET n = n + 1 WHERE id = ?`.
- Pessimistic: `SELECT … FOR UPDATE` then update.
- Optimistic: version column; `UPDATE … WHERE id = ? AND version = ?` and retry on 0 rows.
- Serializable isolation with retries.

## Practical guidance

- Keep transactions short; never wait for user input or external HTTP calls inside one.
- Retry on serialization failures and deadlocks (idempotently).
- Use constraints to enforce invariants under concurrency (`UNIQUE` prevents double booking far more reliably than application checks).

## Recap

- ACID: all-or-nothing, valid states, isolation, durability via WAL.
- Know the anomalies and which levels prevent them; engines differ.
- MVCC gives snapshots; prevent lost updates with atomic, locked or versioned writes.
