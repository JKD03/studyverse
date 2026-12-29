## Why does a query returning five rows take ten seconds?

The database might sort a million rows and discard nearly all of them. The size of the answer tells you little about the work behind it.

Read the execution plan and compare the rows scanned with the rows kept. That points to where an index or an earlier filter could save work.

## The basics

When you run a SQL query, the database doesn't execute your text literally. A component called the **query planner** (or optimiser) considers many ways to produce the same result (which indexes to use, which table to read first, which join algorithm) and estimates the cost of each, then runs the cheapest **execution plan** it found.

Query optimisation is the work of making those plans fast. Most slow queries come from a short list of causes:

| Cause | Typical symptom |
|---|---|
| A missing or unusable index | sequential scan over a big table |
| A query shape the planner can't optimise | functions on indexed columns, `OR`s, huge `OFFSET`s |
| Too much data fetched or sent | `SELECT *`, unbounded result sets |
| Too many round trips | N+1 queries from application code |
| Bad estimates | stale statistics, so the planner picks the wrong plan |
| Contention | queries waiting on locks rather than doing work |

The golden rule: **measure first**. Guessing which query is slow, or why, is wrong surprisingly often.

## A method, not a bag of tricks

1. **Find** the slow queries: slow-query log, `pg_stat_statements`, APM traces. Optimise by total time (frequency × duration), not just the slowest single query.
2. **Reproduce** with realistic data volumes.
3. **Explain**: `EXPLAIN (ANALYZE, BUFFERS)`.
4. **Fix the biggest node**, re-measure, repeat.

Why total time: a 2-second report that runs once a day matters less than a 20 ms query that runs 5 000 times a minute (100 seconds of database time every minute).

```sql
-- PostgreSQL: queries ranked by total time spent
SELECT query, calls, total_exec_time, mean_exec_time, rows
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 10;
```

## Reading a plan

A plan is a tree; data flows from the leaves (table and index reads) up to the root. Read it from the most indented node outwards.

```text
EXPLAIN (ANALYZE, BUFFERS)
SELECT c.name, COUNT(*) FROM customers c JOIN orders o ON o.customer_id = c.id
WHERE o.created_at >= '2026-11-01' GROUP BY c.name;

HashAggregate  (actual time=152.1..153.0 rows=4120)
  ->  Hash Join  (actual time=3.2..140.8 rows=58210)
        Hash Cond: (o.customer_id = c.id)
        ->  Seq Scan on orders o  (actual time=0.02..120.5 rows=58210)
              Filter: (created_at >= '2026-11-01')
              Rows Removed by Filter: 4 941 790
              Buffers: shared hit=1204 read=40112
        ->  Hash  (rows=100000)
              ->  Seq Scan on customers c
```

What to look at:

| Field | Tells you |
|---|---|
| `actual time` (start..end, ms) | where time goes; the biggest node is the target |
| `rows` estimated vs actual | estimates off by 10×+ → statistics or query shape problem |
| `Rows Removed by Filter` | rows read only to be thrown away: an index opportunity |
| `Buffers: read` | pages fetched from disk (slow) vs `hit` (cache) |
| `loops` | how many times a node ran (multiply its time by loops) |

Here, 5 M orders were read to keep 58 000: an index on `orders(created_at)` (or `(created_at, customer_id)`) turns that scan into a small range read.

## Make predicates sargable

A predicate is *sargable* if the database can use an index to evaluate it.

| Slow | Fast |
|---|---|
| `WHERE date(created_at) = '2026-11-01'` | `WHERE created_at >= '2026-11-01' AND created_at < '2026-11-02'` |
| `WHERE amount + 10 > 100` | `WHERE amount > 90` |
| `WHERE lower(email) = ?` | expression index on `lower(email)`, or store it lowercased |
| `WHERE status <> 'done'` (most rows) | partial index on the minority states |
| `WHERE a = 1 OR b = 2` | two indexed queries combined with `UNION` (or rely on bitmap OR) |
| `WHERE name LIKE '%son'` | trigram index, full-text search, or a reversed-string column |

The pattern: leave the indexed column **bare** on one side of the comparison and move all computation to the other side.

## Fix N+1 access patterns

```text
1 query: SELECT * FROM posts LIMIT 20
20 queries: SELECT * FROM users WHERE id = ?          ← N+1
```

Batch: `SELECT * FROM users WHERE id = ANY($1)` or join. ORMs hide this — enable query logging in development.

```python
# N+1: one query for posts, then one per post for its author
posts = db.query("SELECT * FROM posts ORDER BY created_at DESC LIMIT 20")
for p in posts:
    p.author = db.query_one("SELECT * FROM users WHERE id = %s", p.author_id)

# Batched: two queries total, however many posts
posts = db.query("SELECT * FROM posts ORDER BY created_at DESC LIMIT 20")
authors = {u.id: u for u in db.query("SELECT * FROM users WHERE id = ANY(%s)", [list({p.author_id for p in posts})])}
for p in posts:
    p.author = authors[p.author_id]
```

Each query has a fixed cost (network round trip, parsing, planning) of perhaps 0.5–1 ms. Twenty extra queries add 10–20 ms to every page load; with 200 rows it's 200 ms. ORMs offer eager loading (`select_related`/`prefetch_related`, `JOIN FETCH`, `include`) for exactly this.

## Pagination

`OFFSET 100000` reads and discards 100 000 rows. Use **keyset pagination**:

```sql
select * from posts
where (created_at, id) < ($last_created_at, $last_id)
order by created_at desc, id desc
limit 20;
```

with an index on `(created_at desc, id desc)`.

The `id` tiebreaker matters: without it, two posts with the same `created_at` could be skipped or repeated across pages. Keyset pagination can't jump to "page 500" directly, which is rarely needed; "next page" and "previous page" are what users actually do.

## Only fetch what you need

Avoid `SELECT *` on wide tables in hot paths; it defeats covering indexes and transfers more data.

Also: add `LIMIT` to anything shown in a UI, filter in the database rather than in application code, and don't fetch large text/JSON columns for list views that don't display them.

## Rewriting queries

- **Correlated subqueries** that run per row can often become a join or a window function.
- **`EXISTS` instead of `COUNT(*) > 0`**: `EXISTS` stops at the first match; `COUNT` counts them all.
- **`UNION ALL` instead of `UNION`** when duplicates are impossible or acceptable (skips a sort/hash).
- **Filter early**: push conditions into CTEs/subqueries so fewer rows reach joins and sorts (modern planners often do this for you; check the plan).
- **Avoid `DISTINCT` as a fix for duplicate rows** caused by a bad join; fix the join (often with `EXISTS`).

## Aggregations at scale

- Pre-aggregate into summary tables or materialised views refreshed on a schedule.
- Approximate counts (`reltuples`, HyperLogLog) when exactness isn't required.
- Move heavy analytics to a read replica or a warehouse, so reports can't slow down the application.

## Keep the planner informed

- Up-to-date statistics (`ANALYZE`, autovacuum).
- Correct data types (no text-to-int comparisons).
- Avoid huge `IN` lists — use a join against a temp table or `= ANY(array)`.

**Parameterised queries and plan caching**: prepared statements reuse plans, which saves planning time. But a generic plan can be bad for skewed data (a status that matches 0.1% of rows vs 90%). PostgreSQL re-plans with custom plans for the first few executions to detect this.

## Lock and write performance

- Batch inserts (multi-row `INSERT` or `COPY`).
- Keep transactions short; long transactions hold locks and block vacuum.
- Bulk updates in chunks to avoid long locks and replication lag.

```sql
-- update a huge table in chunks of 10 000 rows, repeating until 0 rows are updated
UPDATE orders SET archived = true
WHERE id IN (
  SELECT id FROM orders WHERE archived = false AND created_at < '2024-01-01' LIMIT 10000
);
```

## Configuration and hardware (briefly)

Memory settings (`shared_buffers`, `work_mem` for sorts and hashes), connection pooling (PgBouncer: thousands of app connections share a few dozen database connections), and fast storage all matter, but they come **after** fixing queries and indexes. A missing index can't be fixed by a bigger server.

## A worked optimisation

Problem: the "my orders" page takes 900 ms.

1. `pg_stat_statements` shows `SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20` with mean 850 ms, 40 000 calls/hour.
2. `EXPLAIN ANALYZE`: `Seq Scan on orders` (10 M rows) + `Sort`.
3. Fix: `CREATE INDEX CONCURRENTLY orders_user_created_idx ON orders (user_id, created_at DESC);`
4. Re-measure: `Index Scan … rows=20`, 0.3 ms. Database CPU drops noticeably.
5. Follow-up: the list view only shows four columns; selecting just those and `INCLUDE`-ing them in the index enables an index-only scan.

## In depth: a repeatable optimisation workflow

### 1. Find what's actually slow

Use `pg_stat_statements` (Postgres) or the slow query log (MySQL) and sort by **total time** (calls × mean), not just the slowest single query: a 5 ms query called 50 000 times a minute matters more than a 2 s report run hourly.

### 2. Explain with real data

Run `EXPLAIN (ANALYZE, BUFFERS)` on production-like data with the real parameters; plans change with data distribution. Compare estimated and actual rows node by node.

### 3. Apply the usual fixes

- **Make predicates sargable**: `created_at >= '2025-01-01' AND created_at < '2025-01-02'` instead of `created_at::date = '2025-01-01'`; avoid functions on indexed columns unless you have an expression index; avoid leading wildcards.
- **Add the right index** (equality columns, then range/sort, then `INCLUDE` for covering).
- **Fix N+1 access** from ORMs with eager loading or batched `IN` queries.
- **Keyset pagination** instead of deep `OFFSET`.
- **Rewrite** `OR` across columns as `UNION ALL`, correlated subqueries as joins or `LATERAL`, and `NOT IN` as `NOT EXISTS`.
- **Aggregate before joining** to cut intermediate row counts.
- **Batch writes**: multi-row `INSERT`, `COPY`, and fewer, larger transactions.

### 4. Measure again

Confirm the improvement on realistic data and check that writes didn't get slower from new indexes.

### Example: from 2.3 s to 4 ms

```sql
-- before: seq scan on 40 M rows, sort spilling to disk
SELECT * FROM events
WHERE account_id = 42 AND date(created_at) = current_date
ORDER BY created_at DESC LIMIT 50;

-- after: sargable range + matching index → index scan, no sort
CREATE INDEX CONCURRENTLY events_account_created ON events (account_id, created_at DESC);
SELECT id, kind, created_at FROM events
WHERE account_id = 42
  AND created_at >= current_date AND created_at < current_date + 1
ORDER BY created_at DESC LIMIT 50;
```

### Beyond single queries

Connection pooling (PgBouncer in transaction mode) for many short connections; read replicas for read-heavy endpoints; partitioning large tables by time so queries prune partitions and old data drops instantly; materialised views or summary tables for dashboards; and caching results in Redis when the data tolerates staleness. Keep autovacuum healthy, because table and index bloat slow every scan.

## Common mistakes

- Optimising the query you *think* is slow instead of the one that costs the most total time.
- Testing on a tiny development database where everything is fast.
- Adding indexes without checking that the plan uses them.
- Fixing duplicate rows with `DISTINCT` instead of fixing the join.
- Huge single-statement updates that lock tables and stall replicas.

## Interview tips

- Describe the method (find → explain → fix the biggest node → re-measure) before any trick.
- Read a plan bottom-up out loud: what is scanned, how many rows, where time goes.
- Connect each fix to a plan change ("this turns the seq scan into an index range scan").

## Recap

- Measure → explain → fix the biggest cost → re-measure.
- Sargable predicates, keyset pagination, no N+1.
- Fetch only what you need; batch writes; keep transactions short.
- Pre-aggregate heavy analytics; keep statistics fresh.
