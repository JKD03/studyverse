## What an index is

An index is a separate, sorted data structure that maps column values to row locations. The default in most relational databases is a **B-tree** (B+tree): balanced, shallow (3–4 levels for millions of rows), supporting equality, ranges, sorting and prefix matching in O(log n).

```text
            [ 50 | 100 ]
           /     |      \
   [10|30]   [60|80]   [120|150]   ← leaves hold keys + row pointers, linked for range scans
```

Other types: **hash** (equality only), **GIN** (arrays, JSONB, full-text), **GiST/SP-GiST** (geometric, ranges), **BRIN** (huge naturally ordered tables like time-series).

## Composite indexes and the leftmost-prefix rule

An index on `(a, b, c)` is sorted by a, then b, then c. It helps:

- `WHERE a = ?`
- `WHERE a = ? AND b = ?`
- `WHERE a = ? AND b > ?` (range on the last used column)
- `WHERE a = ? ORDER BY b`

It does **not** help `WHERE b = ?` alone. Order columns: **equality filters first, then range/sort columns**, and prefer more selective columns early when both are equality filters.

## Covering indexes

If the index contains every column the query needs, the database answers from the index alone (an index-only scan):

```sql
create index orders_user_created_idx on orders (user_id, created_at desc) include (total_cents);
select created_at, total_cents from orders where user_id = 42 order by created_at desc limit 20;
```

## Selectivity

Indexes pay off when a query selects a small fraction of rows. For a boolean column where 50% of rows match, a sequential scan is often faster. **Partial indexes** target the interesting slice: `create index on jobs (run_at) where status = 'pending';`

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

## The cost of indexes

Each index slows inserts/updates/deletes and uses storage and memory. Remove unused indexes; avoid duplicates (`(a)` is redundant if `(a, b)` exists, for most queries).

## Index-killers

- Functions on the column: `WHERE lower(email) = ?` (fix: expression index or store normalised).
- Leading wildcards: `LIKE '%abc'`.
- Implicit casts: comparing text to integer.
- `OR` across different columns (sometimes fixed with `UNION`).

## Recap

- B-trees support equality, ranges and ordering in O(log n).
- Composite indexes follow the leftmost-prefix rule: equality first, then range/sort.
- Use EXPLAIN ANALYZE to confirm; indexes cost writes.
