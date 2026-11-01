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

## Aggregate behaviour

- `COUNT(*)` counts rows; `COUNT(col)` skips nulls; `COUNT(DISTINCT col)` counts unique non-nulls.
- `SUM`, `AVG`, `MIN`, `MAX` ignore nulls; aggregates over zero rows return NULL (except `COUNT`, which returns 0).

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

## Subqueries

- **Scalar**: returns one value — `where salary > (select avg(salary) from employee)`.
- **IN / EXISTS**: membership tests.
- **Correlated**: references the outer row — runs conceptually per row; planners often rewrite them as joins.
- **Derived tables**: `from (select …) as t`.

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

## Recap

- WHERE before grouping, HAVING after.
- COUNT(*) vs. COUNT(col) vs. COUNT(DISTINCT col).
- CASE/FILTER inside aggregates pivots data in one pass.
- Aggregates over empty sets return NULL — useful for "or NULL" requirements.
