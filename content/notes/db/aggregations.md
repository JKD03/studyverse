## Which store earned the most today?

Store A made sales of 3 and 8. Store B made one sale of 10. Choosing the biggest receipt would name the wrong store.

Group the receipts by store before adding them. Now compare 11 with 10. Decide whether a filter belongs on individual receipts or on the finished totals.

## The basics

An **aggregate function** turns many rows into one value: how many orders, the total revenue, the average rating, the most recent login.

```sql
SELECT COUNT(*) AS orders, SUM(total_cents) AS revenue, AVG(total_cents) AS avg_order
FROM orders
WHERE status = 'paid';
```

The result:

```text
orders | revenue  | avg_order
1 204  | 8 913 550 | 7 403.28
```

**GROUP BY** splits the rows into groups first, and the aggregates are computed once per group: "revenue per day", "orders per customer", "average salary per department".

```text
orders (before grouping)          GROUP BY customer_id → one row per customer
customer_id | total               customer_id | COUNT(*) | SUM(total)
1           | 30                  1           | 2        | 80
1           | 50                  2           | 1        | 20
2           | 20
```

The core aggregates:

| Function | Returns |
|---|---|
| `COUNT(*)` | number of rows |
| `COUNT(col)` | number of non-null values |
| `COUNT(DISTINCT col)` | number of distinct non-null values |
| `SUM(col)`, `AVG(col)` | total, mean (ignoring nulls) |
| `MIN(col)`, `MAX(col)` | smallest, largest |
| `STRING_AGG(col, ', ')` / `ARRAY_AGG(col)` | values concatenated / collected (PostgreSQL) |

## GROUP BY and HAVING

```sql
select department_id, count(*) as headcount, avg(salary) as avg_salary
from employee
where active                       -- filters rows before grouping
group by department_id
having count(*) >= 5               -- filters groups after aggregation
order by avg_salary desc;
```

Every selected column must be grouped or aggregated (PostgreSQL allows functionally dependent columns when grouping by a primary key).

Why the rule: after grouping, a department with 12 employees becomes one row. Selecting `name` would be ambiguous: which of the 12 names? You either group by it (more groups) or aggregate it (`MAX(name)`, `STRING_AGG(name, ', ')`).

**WHERE vs HAVING**: `WHERE` filters individual rows *before* grouping (cheap, and it can use indexes); `HAVING` filters groups *after* aggregation, so it's the only place an aggregate condition like `COUNT(*) >= 5` can go. Put every condition that doesn't need an aggregate in `WHERE`.

**Grouping by expressions** is common for time series:

```sql
SELECT date_trunc('month', created_at) AS month, COUNT(*) AS signups
FROM users
GROUP BY 1                      -- "the first selected column"
ORDER BY 1;
```

Note: days with zero signups simply don't appear. To show them, join against a generated calendar (`generate_series`) with a `LEFT JOIN` and `COALESCE(count, 0)`.

## Aggregate behaviour

- `COUNT(*)` counts rows; `COUNT(col)` skips nulls; `COUNT(DISTINCT col)` counts unique non-nulls.
- `SUM`, `AVG`, `MIN`, `MAX` ignore nulls; aggregates over zero rows return NULL (except `COUNT`, which returns 0).

Consequences worth knowing:

- `AVG(rating)` is the average of the ratings that exist, not of all rows. If missing ratings should count as zero, use `AVG(COALESCE(rating, 0))`.
- `SUM` over no rows is NULL, not 0: wrap it in `COALESCE(SUM(x), 0)` for reports.
- `AVG` of an integer column returns a decimal in PostgreSQL, but integer division (`SUM(a) / COUNT(*)`) truncates: multiply by `1.0` first.
- `COUNT(DISTINCT a, b)` isn't portable; use `COUNT(DISTINCT (a, b))` in PostgreSQL or count from a `SELECT DISTINCT` subquery.

## Conditional aggregation

Pivot categories into columns in one pass:

```sql
select
  date_trunc('day', created_at) as day,
  count(*) filter (where status = 'completed') as completed,      -- PostgreSQL
  sum(case when status = 'cancelled' then 1 else 0 end) as cancelled,  -- portable
  round(avg(case when status <> 'completed' then 1.0 else 0 end), 2) as cancel_rate
from trips
group by 1;
```

The trick: a `CASE` (or `FILTER`) inside the aggregate decides, row by row, whether that row contributes. One scan produces many counts at once, instead of one query per status.

```text
day        | completed | cancelled | cancel_rate
2026-11-01 | 412       | 38        | 0.08
2026-11-02 | 455       | 51        | 0.10
```

Ratios are just two aggregates divided: `AVG(CASE WHEN … THEN 1.0 ELSE 0 END)` is "the fraction of rows matching".

## Subqueries

- **Scalar**: returns one value — `where salary > (select avg(salary) from employee)`.
- **IN / EXISTS**: membership tests.
- **Correlated**: references the outer row — runs conceptually per row; planners often rewrite them as joins.
- **Derived tables**: `from (select …) as t`.

```sql
-- correlated: employees paid above their own department's average
SELECT e.name, e.salary
FROM employee e
WHERE e.salary > (SELECT AVG(salary) FROM employee x WHERE x.department_id = e.department_id);

-- derived table: average number of orders per customer
SELECT AVG(n) FROM (SELECT customer_id, COUNT(*) AS n FROM orders GROUP BY customer_id) AS t;
```

### The "Nth highest" family

```sql
-- Second highest distinct salary, NULL if it doesn't exist
select max(salary) as second_highest
from employee
where salary < (select max(salary) from employee);

-- Nth highest with OFFSET (wrap in a scalar subquery so an empty result yields NULL)
select (select distinct salary from employee order by salary desc offset n - 1 limit 1);
```

### Highest earners per department

```sql
select d.name as department, e.name as employee, e.salary
from employee e
join department d on d.id = e.department_id
where (e.department_id, e.salary) in (
  select department_id, max(salary) from employee group by department_id
);
```

(Window functions handle top-N per group more generally — next topic.)

## Duplicates and DISTINCT

- `SELECT DISTINCT a, b` removes duplicate output rows; it's a grouping without aggregates.
- Finding duplicate values: group and keep groups with more than one row.

```sql
SELECT email, COUNT(*) AS copies
FROM users
GROUP BY email
HAVING COUNT(*) > 1;
```

- Deleting duplicates while keeping one (the lowest id):

```sql
DELETE FROM users u
USING users keep
WHERE u.email = keep.email AND u.id > keep.id;
```

## Multi-level summaries

`GROUPING SETS`, `ROLLUP` and `CUBE` compute several groupings in one query, e.g. totals per (region, month), per region, and overall:

```sql
SELECT region, date_trunc('month', created_at) AS month, SUM(total_cents)
FROM orders
GROUP BY ROLLUP (region, date_trunc('month', created_at));
```

Subtotal rows have NULL in the rolled-up columns; `GROUPING(col)` tells you whether a NULL is a subtotal marker or real data.

## Performance notes

- Aggregating a whole large table is a full scan; there's no shortcut for exact `COUNT(*)` on a big PostgreSQL table. For dashboards, keep pre-aggregated summary tables or materialised views.
- `WHERE` conditions that use an index reduce the rows fed into the aggregation.
- `GROUP BY` uses hashing or sorting; an index on the grouping columns can let the planner read rows already grouped.
- `COUNT(DISTINCT …)` on huge data is expensive; approximate counts (HyperLogLog) are often good enough for analytics.

## In depth: grouping, conditional aggregation and subqueries

### Conditional aggregation (pivoting)

```sql
SELECT
  date_trunc('month', created_at) AS month,
  COUNT(*)                                   AS orders,
  COUNT(*) FILTER (WHERE status = 'refunded') AS refunds,       -- Postgres
  SUM(CASE WHEN country = 'IN' THEN total_cents ELSE 0 END) AS india_revenue
FROM orders
GROUP BY 1
ORDER BY 1;
```

`SUM(CASE …)` is portable; `FILTER` is clearer where supported. `AVG(CASE WHEN cond THEN 1.0 ELSE 0 END)` gives a rate directly.

### Subquery shapes

- **Scalar** subquery in `SELECT` or `WHERE`: must return at most one row.
- **IN / EXISTS** for membership; prefer `EXISTS` / `NOT EXISTS` when NULLs are possible.
- **Correlated** subqueries reference the outer row; modern planners often decorrelate them into joins, but a correlated subquery per row on a huge table can still be slow.
- **Derived tables / CTEs** to aggregate first and join later, avoiding fan-out.

### Classic interview queries

```sql
-- Nth highest distinct salary
SELECT DISTINCT salary FROM employees ORDER BY salary DESC OFFSET :n - 1 LIMIT 1;

-- duplicates
SELECT email FROM users GROUP BY email HAVING COUNT(*) > 1;

-- customers who bought every product
SELECT customer_id FROM purchases
GROUP BY customer_id
HAVING COUNT(DISTINCT product_id) = (SELECT COUNT(*) FROM products);
```

The last one is **relational division**: "for all" questions become "count matches equals count required".

### Multi-level totals

`GROUP BY ROLLUP(region, city)` adds subtotals per region and a grand total; `CUBE` adds every combination; `GROUPING SETS` lists exactly the groupings you want. `GROUPING(col)` tells which rows are subtotals.

### Performance

Aggregations over millions of rows scan a lot of data. Index the filter columns, pre-aggregate into summary tables or materialised views for dashboards, and consider approximate functions (HyperLogLog for `COUNT(DISTINCT)`) at very large scale.

### Practice

LeetCode SQL: Duplicate Emails, Second Highest Salary, Nth Highest Salary, Not Boring Movies, Average Selling Price, Percentage of Users Attended a Contest, Queries Quality and Percentage, Monthly Transactions I, Immediate Food Delivery II, Game Play Analysis IV, Customers Who Bought All Products, Count Salary Categories.

## Common mistakes

- Selecting a column that isn't grouped or aggregated.
- Putting a row-level filter in `HAVING` (works but wastes work) or an aggregate condition in `WHERE` (error).
- Forgetting that aggregates ignore NULLs, or that `SUM` of nothing is NULL.
- Integer division in ratios.
- Joining before aggregating and counting duplicates (see the Joins topic).

## Interview tips

- Say "WHERE before grouping, HAVING after" when you write the query.
- For "per-group" questions, decide first: group-by + aggregate, or a window function?
- Mention NULL behaviour when an aggregate column is nullable.

## Recap

- WHERE before grouping, HAVING after.
- COUNT(*) vs. COUNT(col) vs. COUNT(DISTINCT col).
- CASE/FILTER inside aggregates pivots data in one pass.
- Aggregates over empty sets return NULL — useful for "or NULL" requirements.
