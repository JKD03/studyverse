## How can each sale show its running total?

Receipts of 4, 6 and 3 should display balances of 4, 10 and 13. An ordinary sum collapses all three receipts into one row.

Keep each receipt and define the earlier rows it can see. A window computes that value, and a named query step can make the calculation easier to follow.

## The basics

Two SQL features turn long, nested queries into readable ones and answer questions that `GROUP BY` can't:

- A **common table expression (CTE)** is a named sub-result defined with `WITH`, used like a temporary table inside one query. It lets you build a query in steps, top to bottom.
- A **window function** computes a value for each row from a set of related rows (its "window"), **without collapsing the rows** the way `GROUP BY` does.

The difference between grouping and windowing, on the same data:

```text
employee: name  dept  salary
          Ana   Eng   120
          Ben   Eng   100
          Cy    Ops    90

GROUP BY dept → one row per dept:          window AVG(salary) OVER (PARTITION BY dept) → every row kept:
dept | avg                                 name | dept | salary | dept_avg
Eng  | 110                                 Ana  | Eng  | 120    | 110
Ops  | 90                                  Ben  | Eng  | 100    | 110
                                           Cy   | Ops  | 90     | 90
```

Windows are the tool for "rank within each group", "compare with the previous row", "running total", and "top N per group".

## Common table expressions

CTEs name intermediate results and make complex queries readable.

```sql
with dept_avg as (
  select department_id, avg(salary) as avg_salary
  from employee
  group by department_id
)
select e.name, e.salary, d.avg_salary
from employee e
join dept_avg d using (department_id)
where e.salary > d.avg_salary;
```

Several CTEs can be chained, each using the ones before it:

```sql
WITH paid AS (
  SELECT customer_id, total_cents, created_at FROM orders WHERE status = 'paid'
),
per_customer AS (
  SELECT customer_id, SUM(total_cents) AS spent, COUNT(*) AS orders FROM paid GROUP BY customer_id
),
vip AS (
  SELECT * FROM per_customer WHERE spent > 100000
)
SELECT c.name, v.spent, v.orders
FROM vip v JOIN customers c ON c.id = v.customer_id
ORDER BY v.spent DESC;
```

Each step is small enough to check on its own, which is the main reason to use CTEs. In PostgreSQL 12+, simple CTEs are inlined by the planner (no performance penalty); `MATERIALIZED` forces the result to be computed once and reused.

**Recursive CTEs** walk hierarchies (org charts, category trees):

```sql
with recursive reports as (
  select id, name, manager_id, 1 as depth from employee where id = 42
  union all
  select e.id, e.name, e.manager_id, r.depth + 1
  from employee e join reports r on e.manager_id = r.id
)
select * from reports;
```

How it runs: the first part (the **anchor**) produces the starting rows; the second part (the **recursive step**) is applied repeatedly to the rows produced in the previous round, until it produces nothing new.

```text
round 0: manager 42 (depth 1)
round 1: everyone whose manager_id = 42 (depth 2)
round 2: everyone whose manager is in round 1 (depth 3)
…until a round returns no rows
```

Other uses: generating series of dates, walking a graph of dependencies, computing a category's full path (`Electronics > Phones > Android`). On data that may contain cycles, track the visited path and stop when a node repeats, or the query never ends.

## Window functions

`function() OVER (PARTITION BY … ORDER BY … [frame])` computes across related rows **without collapsing them**.

| Function | Use |
|---|---|
| `ROW_NUMBER()` | unique sequence per partition (dedupe, pick one) |
| `RANK()` | ties share rank, gaps after (1, 1, 3) |
| `DENSE_RANK()` | ties share rank, no gaps (1, 1, 2) |
| `LAG(x, k)` / `LEAD(x, k)` | value k rows before/after |
| `SUM(x) OVER (ORDER BY t)` | running total |
| `AVG(x) OVER (ORDER BY t ROWS 6 PRECEDING)` | 7-row moving average |
| `FIRST_VALUE`, `NTILE`, `CUME_DIST` | analytics |

The three parts of `OVER (…)`:

- **PARTITION BY**: splits rows into independent groups (like `GROUP BY`, but rows aren't merged). Omit it and the whole result is one partition.
- **ORDER BY**: the order within each partition; needed for ranking, `LAG`/`LEAD` and running totals.
- **Frame**: which rows around the current one are included (`ROWS BETWEEN 6 PRECEDING AND CURRENT ROW`).

Ranking functions compared on salaries 100, 100, 90:

```text
salary | ROW_NUMBER | RANK | DENSE_RANK
100    | 1          | 1    | 1
100    | 2          | 1    | 1
90     | 3          | 3    | 2
```

### Running totals and moving averages

```sql
SELECT day, revenue,
       SUM(revenue) OVER (ORDER BY day) AS running_total,
       AVG(revenue) OVER (ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) AS avg_7d,
       revenue - LAG(revenue) OVER (ORDER BY day) AS change_vs_yesterday,
       revenue * 1.0 / SUM(revenue) OVER () AS share_of_total
FROM daily_revenue;
```

`SUM(revenue) OVER ()` (an empty window) is the grand total on every row, which makes "percentage of total" a one-liner.

**Frame subtlety**: with `ORDER BY` and no explicit frame, the default is `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`, which includes *all rows tied* with the current one. For a running total over a column with duplicates, write `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` if you want strictly row-by-row behaviour.

### Top 3 salaries per department

```sql
select department, employee, salary
from (
  select d.name as department, e.name as employee, e.salary,
         dense_rank() over (partition by e.department_id order by e.salary desc) as rnk
  from employee e join department d on d.id = e.department_id
) ranked
where rnk <= 3;
```

Window functions are computed after `WHERE`, `GROUP BY` and `HAVING`, so you can't filter on them in the same query's `WHERE`; wrap the query in a subquery or CTE and filter outside, as above. (Some databases add a `QUALIFY` clause for exactly this.)

Choose the function by how ties should behave: `ROW_NUMBER` for exactly three rows, `RANK`/`DENSE_RANK` to include everyone tied for a place.

### Deduplicate keeping the latest row

```sql
select * from (
  select *, row_number() over (partition by email order by updated_at desc) as rn
  from contacts
) t where rn = 1;
```

### Gaps and islands (consecutive runs)

Within a run of consecutive ids (or dates), `id − ROW_NUMBER()` is constant:

```sql
with busy as (
  select id, visit_date, people,
         id - row_number() over (order by id) as grp
  from stadium where people >= 100
)
select id, visit_date, people
from busy
where grp in (select grp from busy group by grp having count(*) >= 3)
order by visit_date;
```

Why it works:

```text
id:          2  3  4  7  8
row_number:  1  2  3  4  5
id − rn:     1  1  1  3  3      ← each consecutive run shares one value
```

The same trick on dates (`visit_date − row_number() * interval '1 day'`) finds streaks: "users who logged in on 7 consecutive days".

### Consecutive values with LAG

```sql
select distinct num as consecutive_nums
from (
  select num, lag(num, 1) over (order by id) as p1, lag(num, 2) over (order by id) as p2
  from logs
) t
where num = p1 and num = p2;
```

### Sessionising events

Split a user's clicks into sessions whenever there's a gap of more than 30 minutes:

```sql
WITH marked AS (
  SELECT user_id, ts,
         CASE WHEN ts - LAG(ts) OVER (PARTITION BY user_id ORDER BY ts) > interval '30 minutes'
              THEN 1 ELSE 0 END AS new_session
  FROM clicks
)
SELECT user_id, ts,
       SUM(new_session) OVER (PARTITION BY user_id ORDER BY ts) AS session_no
FROM marked;
```

The pattern "flag the start of each group with `LAG`, then a running `SUM` of the flags numbers the groups" solves many gaps-and-islands questions.

## Window functions vs alternatives

| Question | Without windows | With windows |
|---|---|---|
| Rank within a group | correlated subquery counting bigger values (O(n²)) | `RANK() OVER (PARTITION BY …)` |
| Previous row's value | self-join on "id − 1" or "max(ts) < current" | `LAG()` |
| Running total | correlated `SUM` per row | `SUM() OVER (ORDER BY …)` |
| Top N per group | `IN (SELECT … GROUP BY …)` only gives top 1 | `ROW_NUMBER() … WHERE rn <= N` |

## Performance notes

- Windows sort each partition by its `ORDER BY`; an index on `(partition columns, order columns)` can avoid the sort.
- Several windows with the same `OVER (…)` share one sort; define it once with `WINDOW w AS (…)` and use `OVER w`.
- Recursive CTEs over big graphs can explode; add depth limits.

## In depth: window functions as a problem-solving tool

### Anatomy

`fn(...) OVER (PARTITION BY a ORDER BY b ROWS BETWEEN x AND y)`: partition into groups, order within each group, and optionally restrict the frame of rows the function sees. Unlike `GROUP BY`, every row stays.

### Patterns you'll use repeatedly

```sql
-- top N per group
SELECT * FROM (
  SELECT e.*, DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rnk
  FROM employees e
) ranked
WHERE rnk <= 3;

-- running total and 7-day moving average
SELECT day,
       SUM(amount) OVER (ORDER BY day) AS running_total,
       AVG(amount) OVER (ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) AS avg_7d
FROM daily_sales;

-- change since the previous row
SELECT day, price, price - LAG(price) OVER (PARTITION BY item ORDER BY day) AS delta
FROM prices;

-- gaps and islands: consecutive login streaks
WITH numbered AS (
  SELECT user_id, login_date,
         login_date - (ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY login_date))::int AS grp
  FROM (SELECT DISTINCT user_id, login_date FROM logins) d
)
SELECT user_id, MIN(login_date) AS start_day, MAX(login_date) AS end_day, COUNT(*) AS days
FROM numbered
GROUP BY user_id, grp;
```

In the islands query, consecutive dates minus their row number give a constant, so each streak shares a group key.

### Frames, carefully

With `ORDER BY` and no explicit frame, the default is `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`, which includes **all ties** of the current row's value. `ROWS` counts physical rows. `LAST_VALUE` with the default frame returns the current row, a common surprise; use `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`.

### Recursive CTEs

An anchor query plus a recursive part joined to the CTE itself, combined with `UNION ALL`, until no new rows appear. Use them for org charts, category trees, bill of materials and graph reachability; guard against cycles with a depth limit or a visited path array.

```sql
WITH RECURSIVE chain AS (
  SELECT id, manager_id, name, 1 AS depth FROM employees WHERE id = :start
  UNION ALL
  SELECT e.id, e.manager_id, e.name, c.depth + 1
  FROM employees e JOIN chain c ON e.id = c.manager_id
  WHERE c.depth < 20
)
SELECT * FROM chain;
```

### Practice

LeetCode SQL: Rank Scores, Consecutive Numbers, Department Top Three Salaries, Last Person to Fit in the Bus (running sum), Restaurant Growth (moving average), Game Play Analysis III, Human Traffic of Stadium (islands), Find the Start and End Number of Continuous Ranges, Exchange Seats, Movie Rating.

## Common mistakes

- Filtering on a window result in the same `WHERE`.
- Using `RANK` when exactly N rows are required (ties return more).
- Forgetting `PARTITION BY`, so ranks run across the whole table.
- Relying on the default `RANGE` frame with duplicate order values.
- Recursive CTEs on data with cycles and no stop condition.

## Interview tips

- For "per group" questions, decide: collapse rows (`GROUP BY`) or keep them (window)?
- Explain tie behaviour when picking `ROW_NUMBER` / `RANK` / `DENSE_RANK`.
- Build long queries as CTE steps and narrate each one.

## Recap

- CTEs for readability; recursive CTEs for hierarchies.
- Windows compute per row over partitions: ranking, LAG/LEAD, running totals.
- ROW_NUMBER for picking one, DENSE_RANK for top-N with ties, `id − row_number` for islands.
- Filter window results in an outer query.
