## A method, not a bag of tricks

1. **Find** the slow queries: slow-query log, `pg_stat_statements`, APM traces. Optimise by total time (frequency × duration), not just the slowest single query.
2. **Reproduce** with realistic data volumes.
3. **Explain**: `EXPLAIN (ANALYZE, BUFFERS)`.
4. **Fix the biggest node**, re-measure, repeat.

## Make predicates sargable

A predicate is *sargable* if the database can use an index to evaluate it.

| Slow | Fast |
|---|---|
| `WHERE date(created_at) = '2026-11-01'` | `WHERE created_at >= '2026-11-01' AND created_at < '2026-11-02'` |
| `WHERE amount + 10 > 100` | `WHERE amount > 90` |
| `WHERE lower(email) = ?` | expression index on `lower(email)`, or store it lowercased |
| `WHERE status <> 'done'` (most rows) | partial index on the minority states |

## Fix N+1 access patterns

```text
1 query: SELECT * FROM posts LIMIT 20
20 queries: SELECT * FROM users WHERE id = ?          ← N+1
```

Batch: `SELECT * FROM users WHERE id = ANY($1)` or join. ORMs hide this — enable query logging in development.

## Pagination

`OFFSET 100000` reads and discards 100 000 rows. Use **keyset pagination**:

```sql
select * from posts
where (created_at, id) < ($last_created_at, $last_id)
order by created_at desc, id desc
limit 20;
```

with an index on `(created_at desc, id desc)`.

## Only fetch what you need

Avoid `SELECT *` on wide tables in hot paths; it defeats covering indexes and transfers more data.

## Aggregations at scale

- Pre-aggregate into summary tables or materialised views refreshed on a schedule.
- Approximate counts (`reltuples`, HyperLogLog) when exactness isn't required.

## Keep the planner informed

- Up-to-date statistics (`ANALYZE`, autovacuum).
- Correct data types (no text-to-int comparisons).
- Avoid huge `IN` lists — use a join against a temp table or `= ANY(array)`.

## Lock and write performance

- Batch inserts (multi-row `INSERT` or `COPY`).
- Keep transactions short; long transactions hold locks and block vacuum.
- Bulk updates in chunks to avoid long locks and replication lag.

## Recap

- Measure → explain → fix the biggest cost → re-measure.
- Sargable predicates, keyset pagination, no N+1.
- Pre-aggregate heavy analytics; keep statistics fresh.
