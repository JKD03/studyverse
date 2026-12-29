## How do you find one order among ten million?

Reading orders from the first row until you find a matching ID gets slower as the table grows.

Maintain a smaller ordered guide from IDs to rows. Lookups get cheaper, but every new order has to update the guide too.

## The basics

Without help, finding rows that match a condition means reading **every row** in the table (a *sequential scan* or *full table scan*). That's fine for a thousand rows and painful for a hundred million.

An **index** is like the index at the back of a book: a sorted list of values with pointers to where each value appears. To find "page about joins", you look up "joins" in the index (fast, because it's sorted) and jump straight to the pages, instead of reading the book cover to cover.

```sql
-- without an index on email: read all 10 M rows
SELECT * FROM users WHERE email = 'ana@example.com';

CREATE INDEX users_email_idx ON users (email);
-- now: a few page reads through the index, then one row fetch
```

The trade-off:

| | Without index | With index |
|---|---|---|
| Find matching rows | O(n): read everything | O(log n): walk the tree |
| Insert/update/delete | just the table | the table **and every index** on it |
| Storage | table only | extra space per index |

So: index the columns your important queries filter, join and sort on; don't index everything.

Primary keys and `UNIQUE` constraints create indexes automatically. Foreign keys do **not** in PostgreSQL; add those yourself when you join or filter on them.

## What an index is

An index is a separate, sorted data structure that maps column values to row locations. The default in most relational databases is a **B-tree** (B+tree): balanced, shallow (3–4 levels for millions of rows), supporting equality, ranges, sorting and prefix matching in O(log n).

```text
            [ 50 | 100 ]
           /     |      \
   [10|30]   [60|80]   [120|150]   ← leaves hold keys + row pointers, linked for range scans
```

Why "shallow" matters: each node is a disk page (often 8 KB) holding hundreds of keys, so the tree fans out enormously. Three levels cover hundreds of millions of keys, and the top levels are almost always cached in memory, so a lookup costs one or two real disk reads.

Because leaves are linked in sorted order, a **range query** (`WHERE created_at BETWEEN … AND …`) finds the first matching leaf and then reads sideways; and `ORDER BY` on the indexed column can return rows already sorted, skipping a sort step.

Other types: **hash** (equality only), **GIN** (arrays, JSONB, full-text), **GiST/SP-GiST** (geometric, ranges), **BRIN** (huge naturally ordered tables like time-series).

| Index type | Good for | Example |
|---|---|---|
| B-tree | `=`, `<`, `>`, `BETWEEN`, `ORDER BY`, `LIKE 'abc%'` | almost everything |
| Hash | `=` only | rarely needed over B-tree |
| GIN | "contains": arrays, `jsonb @>`, full-text search | `WHERE tags @> '{sql}'` |
| GiST | geometry, ranges, nearest-neighbour | "bookings overlapping this range", "points near here" |
| BRIN | huge append-only tables ordered by time | logs, sensor readings |

## Composite indexes and the leftmost-prefix rule

An index on `(a, b, c)` is sorted by a, then b, then c. It helps:

- `WHERE a = ?`
- `WHERE a = ? AND b = ?`
- `WHERE a = ? AND b > ?` (range on the last used column)
- `WHERE a = ? ORDER BY b`

It does **not** help `WHERE b = ?` alone. Order columns: **equality filters first, then range/sort columns**, and prefer more selective columns early when both are equality filters.

A phone book is a composite index on `(last_name, first_name)`: easy to find "Smith, John" or all Smiths, useless for finding everyone named John.

```sql
-- query: a user's latest orders
SELECT id, total_cents, created_at
FROM orders
WHERE user_id = 42 AND status = 'paid'
ORDER BY created_at DESC
LIMIT 20;

-- good index: equality columns, then the sort column
CREATE INDEX orders_user_status_created_idx ON orders (user_id, status, created_at DESC);
```

With that index, the database jumps to `(42, 'paid')`, reads the first 20 entries already in date order, and stops. No sort, no scan of other users' orders.

Why a range column must come last: in an index on `(created_at, user_id)`, rows for user 42 are scattered through every date, so `WHERE created_at > X AND user_id = 42` still scans every entry after X.

## Covering indexes

If the index contains every column the query needs, the database answers from the index alone (an index-only scan):

```sql
create index orders_user_created_idx on orders (user_id, created_at desc) include (total_cents);
select created_at, total_cents from orders where user_id = 42 order by created_at desc limit 20;
```

`INCLUDE` adds columns to the leaf entries without making them part of the sort key, so they're available for reading but don't affect ordering or uniqueness.

## Selectivity

Indexes pay off when a query selects a small fraction of rows. For a boolean column where 50% of rows match, a sequential scan is often faster. **Partial indexes** target the interesting slice: `create index on jobs (run_at) where status = 'pending';`

Why a scan can beat an index: an index lookup jumps to scattered table pages one row at a time (random I/O); a sequential scan reads pages in order, which disks and caches handle much faster. Past roughly 5–20% of a table, the planner usually prefers the scan, and it's right to.

**Selectivity** = fraction of rows matched. High-cardinality columns (email, id) are very selective; low-cardinality columns (status, boolean, country) aren't, unless the value you search for is rare.

## Special-purpose indexes

```sql
-- expression index: case-insensitive email lookups can use it
CREATE INDEX users_lower_email_idx ON users (lower(email));
SELECT * FROM users WHERE lower(email) = lower($1);

-- unique partial index: one active subscription per user
CREATE UNIQUE INDEX one_active_sub ON subscriptions (user_id) WHERE cancelled_at IS NULL;

-- GIN index on JSONB
CREATE INDEX events_payload_idx ON events USING gin (payload);
SELECT * FROM events WHERE payload @> '{"type": "signup"}';
```

## Reading EXPLAIN

```sql
explain analyze
select * from orders where user_id = 42 order by created_at desc limit 20;
```

Look for:

- **Seq Scan** on a large table where you expected an index.
- **Rows estimated vs. actual** far apart → stale statistics (`ANALYZE`).
- **Sort** nodes that an index could provide.
- Expensive **Nested Loop** with many outer rows.
- The node with the largest **actual time** — that's your bottleneck.

```text
Limit  (actual time=0.04..0.09 rows=20)
  ->  Index Scan using orders_user_created_idx on orders  (rows=20)
        Index Cond: (user_id = 42)
Planning Time: 0.2 ms   Execution Time: 0.1 ms
```

versus, without the index:

```text
Limit  (actual time=812.4..812.4 rows=20)
  ->  Sort  (Sort Key: created_at DESC)
        ->  Seq Scan on orders  (Filter: user_id = 42, Rows Removed by Filter: 9 999 800)
Execution Time: 812.6 ms
```

`EXPLAIN` alone shows the *plan* with estimates; `EXPLAIN ANALYZE` actually runs the query and shows real times and row counts (careful with `UPDATE`/`DELETE`: wrap them in a transaction and roll back). The Query optimisation topic goes deeper.

## The cost of indexes

Each index slows inserts/updates/deletes and uses storage and memory. Remove unused indexes; avoid duplicates (`(a)` is redundant if `(a, b)` exists, for most queries).

- A table with 10 indexes does 11 writes per insert.
- Indexes compete for memory with the data itself; an index that doesn't fit in cache is much slower.
- Databases track usage (`pg_stat_user_indexes.idx_scan` in PostgreSQL); an index with zero scans over weeks is a candidate for removal.
- Building an index on a busy table: use `CREATE INDEX CONCURRENTLY` (PostgreSQL) to avoid blocking writes.

## Index-killers

- Functions on the column: `WHERE lower(email) = ?` (fix: expression index or store normalised).
- Leading wildcards: `LIKE '%abc'`.
- Implicit casts: comparing text to integer.
- `OR` across different columns (sometimes fixed with `UNION`).

More:

- `WHERE created_at::date = '2026-11-09'` → rewrite as a range: `created_at >= '2026-11-09' AND created_at < '2026-11-10'`.
- `WHERE a + 1 = 5` → `WHERE a = 4`.
- Negations (`<>`, `NOT IN`) usually match most rows, so an index rarely helps.
- `LIKE 'abc%'` can use a B-tree (with the right collation or `text_pattern_ops`); `LIKE '%abc%'` needs a trigram (GIN `pg_trgm`) or full-text index.

## Clustered vs non-clustered (heap) tables

- In **MySQL InnoDB** and **SQL Server** (by default), the table itself is stored as a B-tree ordered by the primary key (a *clustered index*). Secondary indexes point to the primary key. A random UUID primary key scatters inserts across the tree and causes page splits; a sequential or time-ordered key keeps inserts at the end.
- In **PostgreSQL**, tables are unordered *heaps*; every index points to a physical row location. `CLUSTER` reorders a table once, but it isn't maintained.

## Going deeper

- **LSM trees** (RocksDB, Cassandra) buffer writes in memory and flush sorted files, merging them in the background. They make writes very fast at the cost of read and compaction work; B-trees are the opposite trade.
- **Bloom filters** in LSM stores let a read skip files that definitely don't contain a key.
- **Index-only scans** in PostgreSQL also need the *visibility map* to know rows are visible to all transactions; frequent `VACUUM` keeps them effective.
- **Statistics and the planner**: the planner estimates selectivity from histograms of column values collected by `ANALYZE`. Correlated columns (city and postcode) can fool it; extended statistics help.

## In depth: B-trees, composite indexes and plans

### What a B-tree index stores

Sorted keys with pointers to rows (heap TIDs in Postgres; the primary key in InnoDB secondary indexes, since InnoDB tables are clustered by primary key). Lookups, range scans and ordered output all walk the sorted structure in O(log n) plus the matching rows.

### Composite index rules

For `INDEX (a, b, c)`:

- Usable for `a = ?`, `a = ? AND b = ?`, `a = ? AND b > ?`, `a = ? ORDER BY b`.
- Not (efficiently) usable for `b = ?` alone; the leading column must be constrained (some engines have skip scans).
- Put **equality columns first, then the range or sort column**. A range on b stops c from being used for seeking.

```sql
-- serves: WHERE user_id = ? AND status = 'open' ORDER BY created_at DESC LIMIT 20
CREATE INDEX orders_user_status_created ON orders (user_id, status, created_at DESC);

-- covering: answer from the index alone (index-only scan)
CREATE INDEX orders_user_created_inc ON orders (user_id, created_at) INCLUDE (total_cents);

-- partial: index only the rows queries care about
CREATE INDEX jobs_pending ON jobs (run_at) WHERE status = 'pending';

-- expression: make case-insensitive lookups indexable
CREATE INDEX users_email_lower ON users (lower(email));
```

### Other index types (Postgres)

GIN for `jsonb` containment, arrays and full-text search; GiST for ranges, geometry and nearest-neighbour; BRIN for huge, naturally ordered tables (time-series), storing min/max per block range in a tiny index; hash indexes for pure equality.

### Reading a plan

`EXPLAIN (ANALYZE, BUFFERS)` shows each node with estimated and actual rows, loops, time and buffer reads. Look for:

- **Seq Scan** on a large table with a selective filter (missing index or non-sargable predicate).
- **Rows estimate far from actual** (stale statistics, correlated columns: run `ANALYZE`, add extended statistics).
- **Sort** or **Hash** spilling to disk (raise `work_mem` for that query, or add an index that provides order).
- **Nested Loop** with many outer rows (should probably be a hash join).

### Costs of indexes

Every index slows writes, uses memory and disk, and adds WAL. Drop unused ones (`pg_stat_user_indexes.idx_scan = 0`), avoid duplicates (an index on `(a)` is redundant with `(a, b)` for most queries), and create indexes on live tables with `CREATE INDEX CONCURRENTLY`.

## Common mistakes

- Indexing every column "just in case".
- Composite indexes in the wrong order (range column first).
- No index on foreign keys used in joins.
- Wrapping indexed columns in functions or casts in `WHERE`.
- Trusting that an index is used without checking `EXPLAIN`.

## Interview tips

- When you write a query, name the index that serves it, including column order.
- Explain why equality columns come before range/sort columns.
- Mention the write cost of indexes when someone suggests adding many.

## Recap

- B-trees support equality, ranges and ordering in O(log n).
- Composite indexes follow the leftmost-prefix rule: equality first, then range/sort.
- Covering and partial indexes target hot queries cheaply.
- Use EXPLAIN ANALYZE to confirm; indexes cost writes.
