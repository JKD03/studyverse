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

### Consecutive values with LAG

```sql
select distinct num as consecutive_nums
from (
  select num, lag(num, 1) over (order by id) as p1, lag(num, 2) over (order by id) as p2
  from logs
) t
where num = p1 and num = p2;
```

## Recap

- CTEs for readability; recursive CTEs for hierarchies.
- Windows compute per row over partitions: ranking, LAG/LEAD, running totals.
- ROW_NUMBER for picking one, DENSE_RANK for top-N with ties, `id − row_number` for islands.
