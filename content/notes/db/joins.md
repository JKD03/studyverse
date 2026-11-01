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

## Duplicate explosion

Joining a 1:N relationship multiplies rows. Aggregating after two independent 1:N joins (orders and reviews) double-counts. Aggregate each side in a subquery/CTE first, then join the aggregates.

## Join algorithms (what the planner chooses)

- **Nested loop** — great when the outer side is small and the inner side has an index.
- **Hash join** — builds a hash table on the smaller input; good for large unsorted equi-joins.
- **Merge join** — both inputs sorted on the key.

## Recap

- Inner for matches; left for "keep everything on the left"; anti-join with NOT EXISTS.
- Outer-join filters on the right table belong in ON.
- Aggregate before joining multiple 1:N relationships.
