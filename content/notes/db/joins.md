## Why did a customer disappear from the report?

You need every customer and their order count. Matching only customers who have orders silently removes the people with zero orders.

Start with the customers you must keep and attach any matching orders. A left join preserves the empty matches, and counting order IDs returns zero for them.

## The basics

Normalised data is spread across tables: customers in one, orders in another, products in a third. A **join** puts related rows back together for a query, by matching values in key columns.

```sql
SELECT c.name, o.id AS order_id, o.total_cents
FROM customers c
JOIN orders o ON o.customer_id = c.id;
```

Read it as: "for every pair of a customer row and an order row where the order's `customer_id` equals the customer's `id`, output one combined row". The `ON` clause is the matching rule; `c` and `o` are **aliases** (short names) that make it clear which table each column comes from.

Two ideas cover almost every join question:

1. **Which rows survive** when there's no match? That's what the join *type* decides.
2. **How many rows come out** per input row? One customer with three orders produces three rows. That multiplication is where most join bugs come from.

## Join types

```text
employees            departments
id name dept_id      id name
1  Ana  10           10 Eng
2  Ben  20           30 Sales
3  Cy   NULL
```

| Join | Rows returned |
|---|---|
| `INNER JOIN` | Ana–Eng (only matches) |
| `LEFT JOIN` | Ana–Eng, Ben–NULL, Cy–NULL (all employees) |
| `RIGHT JOIN` | Ana–Eng, NULL–Sales (all departments) |
| `FULL OUTER JOIN` | all of the above |
| `CROSS JOIN` | every pair (3 × 2 = 6) |

```sql
SELECT e.name, d.name AS department
FROM employees e
LEFT JOIN departments d ON d.id = e.dept_id;
```

The result:

```text
name | department
Ana  | Eng
Ben  | NULL        ← dept 20 doesn't exist
Cy   | NULL        ← no department at all
```

`JOIN` on its own means `INNER JOIN`. `RIGHT JOIN` is rarely used; swap the table order and use `LEFT JOIN` instead, which reads more naturally ("keep everything from the first table").

**Joining more than two tables** is a chain: each `JOIN` adds one table to the rows built so far.

```sql
SELECT c.name, p.name AS product, oi.quantity
FROM customers c
JOIN orders o       ON o.customer_id = c.id
JOIN order_items oi ON oi.order_id = o.id
JOIN products p     ON p.id = oi.product_id
WHERE o.created_at >= '2026-11-01';
```

**`USING` and natural joins**: `JOIN orders USING (customer_id)` works when both tables have a column with the same name. Avoid `NATURAL JOIN`, which silently joins on *every* same-named column (including `created_at`).

## Anti-joins and semi-joins

"Customers who never ordered":

```sql
-- LEFT JOIN … IS NULL
select c.name
from customers c
left join orders o on o.customer_id = c.id
where o.id is null;

-- NOT EXISTS (null-safe, often the clearest)
select c.name
from customers c
where not exists (select 1 from orders o where o.customer_id = c.id);
```

Semi-join ("customers who ordered at least once") uses `EXISTS` — it doesn't duplicate customers with many orders, unlike an inner join.

```sql
SELECT c.name
FROM customers c
WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);
```

Why not `NOT IN (SELECT customer_id FROM orders)`? If any `customer_id` in orders is NULL, `NOT IN` returns no rows at all (see the NULL rules in the fundamentals topic). `NOT EXISTS` doesn't have that trap.

## Self joins

Compare rows within one table:

```sql
-- employees earning more than their managers
select e.name as employee
from employee e
join employee m on e.manager_id = m.id
where e.salary > m.salary;

-- days warmer than the previous calendar day
select today.id
from weather today
join weather yesterday on today.record_date = yesterday.record_date + interval '1 day'
where today.temperature > yesterday.temperature;
```

The trick is giving the same table two aliases (`e` and `m`) and treating them as two different tables. Other self-join uses: finding duplicate rows (`a.email = b.email AND a.id < b.id`), pairs of users in the same city, consecutive events.

## ON vs. WHERE with outer joins

```sql
-- Keeps all customers; only joins 2026 orders
select c.id, o.id
from customers c
left join orders o on o.customer_id = c.id and o.created_at >= '2026-01-01';

-- Silently becomes an INNER JOIN: customers without 2026 orders are dropped
select c.id, o.id
from customers c
left join orders o on o.customer_id = c.id
where o.created_at >= '2026-01-01';
```

Why: in the second query, customers with no matching order get `o.created_at = NULL`, and `NULL >= '2026-01-01'` is not true, so `WHERE` throws them away. Conditions on the **right** table of a left join belong in `ON`; conditions on the **left** table belong in `WHERE`.

## Duplicate explosion

Joining a 1:N relationship multiplies rows. Aggregating after two independent 1:N joins (orders and reviews) double-counts. Aggregate each side in a subquery/CTE first, then join the aggregates.

```sql
-- Wrong: a customer with 3 orders and 2 reviews produces 6 rows, so totals are inflated
SELECT c.id, SUM(o.total_cents), COUNT(r.id)
FROM customers c
LEFT JOIN orders o  ON o.customer_id = c.id
LEFT JOIN reviews r ON r.customer_id = c.id
GROUP BY c.id;

-- Right: aggregate each relationship separately, then join one row per customer
WITH o AS (SELECT customer_id, SUM(total_cents) AS spent FROM orders GROUP BY customer_id),
     r AS (SELECT customer_id, COUNT(*) AS reviews FROM reviews GROUP BY customer_id)
SELECT c.id, COALESCE(o.spent, 0) AS spent, COALESCE(r.reviews, 0) AS reviews
FROM customers c
LEFT JOIN o ON o.customer_id = c.id
LEFT JOIN r ON r.customer_id = c.id;
```

A quick sanity check for any join: predict the number of rows before running it. If the result has more rows than the "one" side and you expected one per entity, something multiplied.

## Non-equi joins

Joins don't have to use `=`:

```sql
-- assign each order to the price tier it falls in
SELECT o.id, t.name AS tier
FROM orders o
JOIN price_tiers t ON o.total_cents >= t.min_cents AND o.total_cents < t.max_cents;

-- events that happened during each session
SELECT s.id, e.id
FROM sessions s
JOIN events e ON e.user_id = s.user_id AND e.ts BETWEEN s.started_at AND s.ended_at;
```

Range joins like these can be slow on large tables; indexes on the range columns (or range types with GiST indexes in PostgreSQL) help.

## LATERAL: a subquery per row

"Each customer's three most recent orders" needs a per-customer `LIMIT`. `LATERAL` lets a subquery reference the current outer row:

```sql
SELECT c.name, recent.id, recent.created_at
FROM customers c
CROSS JOIN LATERAL (
  SELECT o.id, o.created_at
  FROM orders o
  WHERE o.customer_id = c.id
  ORDER BY o.created_at DESC
  LIMIT 3
) AS recent;
```

With an index on `orders(customer_id, created_at DESC)`, each subquery is a tiny index scan. (Window functions solve the same problem; see the next topics.)

## Join algorithms (what the planner chooses)

- **Nested loop** — great when the outer side is small and the inner side has an index.
- **Hash join** — builds a hash table on the smaller input; good for large unsorted equi-joins.
- **Merge join** — both inputs sorted on the key.

| Algorithm | Cost (roughly) | Best when |
|---|---|---|
| Nested loop (with index) | outer rows × index lookup (log n) | small outer side, indexed join key on the inner side |
| Hash join | O(n + m), memory for the smaller side | large inputs, equality joins, no useful order |
| Merge join | O(n + m) after sorting | both inputs already sorted (index order) or needed sorted anyway |

You see which one was chosen in `EXPLAIN` output (see Query optimisation). A slow join is usually a nested loop over a large outer table with no index on the inner join column, or a hash join that spills to disk because memory is too small.

**Index every foreign key you join on.** Without an index on `orders.customer_id`, "orders of customer 42" scans the whole orders table.

## Going deeper

- **Join order**: the planner reorders joins to start from the most selective table; with many tables (10+) it uses heuristics, and bad row estimates can produce bad orders.
- **Join elimination**: some planners drop a join entirely if no columns from that table are used and a foreign key guarantees a match.
- **Distributed joins**: in sharded databases, joining on the shard key keeps joins local; joining across shards requires shuffling data between nodes, which is why schemas are often designed so the hottest joins are co-located.

## In depth: join semantics and algorithms

### Semantics checklist

- **INNER**: matching pairs only.
- **LEFT**: every left row; right columns NULL when unmatched. Conditions on the right table belong in `ON`, or they turn it into an inner join.
- **FULL**: everything from both sides.
- **CROSS**: every pair; useful to generate combinations (dates × products) before a LEFT JOIN to fill gaps.
- **SEMI** (`EXISTS`): left rows with at least one match, each once. **ANTI** (`NOT EXISTS`): left rows with none.
- **LATERAL**: the right side is a subquery that can reference the left row (top-N per group).

```sql
-- three most recent orders per customer
SELECT c.id, o.id AS order_id, o.created_at
FROM customers c
CROSS JOIN LATERAL (
  SELECT id, created_at FROM orders
  WHERE customer_id = c.id
  ORDER BY created_at DESC
  LIMIT 3
) o;
```

### Fan-out bugs

Joining a parent to two independent child tables multiplies rows (orders × payments × shipments) and inflates `SUM`s. Aggregate each child in a subquery or CTE first, then join the aggregates.

### How databases execute joins

- **Nested loop**: for each outer row, look up matches; fast when the outer side is small and the inner side has an index on the join key.
- **Hash join**: build a hash table on the smaller input, probe with the larger; best for large unsorted equality joins; needs memory (`work_mem`) or spills to disk.
- **Merge join**: both inputs sorted on the key (often via indexes), walked together; good for large pre-sorted inputs and some range joins.

The planner chooses by estimated row counts, so bad statistics produce bad join choices. `EXPLAIN ANALYZE` shows estimated vs actual rows per node; large mismatches are the first thing to fix.

### Self joins and inequality joins

Self joins relate rows of the same table (employee → manager, consecutive days: `t1.day = t2.day + 1`). Inequality joins (`t1.start < t2.end AND t2.start < t1.end`) find overlaps but can be expensive; range types with GiST indexes help in Postgres.

### Practice

LeetCode SQL: Combine Two Tables, Employees Earning More Than Their Managers, Customers Who Never Order, Rising Temperature, Average Time of Process per Machine, Students and Examinations (cross join + left join), Managers with at Least 5 Direct Reports, Confirmation Rate, Department Highest Salary, Trips and Users.

## Common mistakes

- Filtering the right table of a `LEFT JOIN` in `WHERE`.
- `NOT IN` with a nullable subquery.
- Summing after joining two independent 1:N relationships.
- Forgetting a join condition and getting an accidental cross join.
- Joining on columns with different types (implicit casts can disable indexes).

## Interview tips

- Say which join type and why ("left join, because customers with no orders must still appear").
- Predict row counts out loud; it catches duplicate explosions.
- Prefer `EXISTS`/`NOT EXISTS` for "has any" / "has none" questions.

## Recap

- Inner for matches; left for "keep everything on the left"; anti-join with NOT EXISTS.
- Outer-join filters on the right table belong in ON.
- Aggregate before joining multiple 1:N relationships.
- Index join keys; the planner picks nested loop, hash or merge accordingly.
