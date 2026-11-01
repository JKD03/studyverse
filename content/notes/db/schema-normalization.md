## Modelling relationships

| Relationship | Implementation |
|---|---|
| 1:1 | foreign key with `UNIQUE` (or same primary key) |
| 1:N | foreign key on the "many" side (`orders.user_id`) |
| M:N | junction table with a composite primary key |

```sql
create table enrollments (
  student_id bigint references students(id),
  course_id  bigint references courses(id),
  enrolled_at timestamptz not null default now(),
  primary key (student_id, course_id)
);
```

## Anomalies normalisation prevents

A single table `orders(order_id, customer_name, customer_email, product, price)` causes:

- **Update anomaly**: changing a customer's email requires updating many rows (miss one → inconsistent).
- **Insertion anomaly**: you can't record a customer until they order.
- **Deletion anomaly**: deleting the last order loses the customer.

## Normal forms (the practical ladder)

- **1NF** — atomic values, no repeating groups (no comma-separated lists in a column).
- **2NF** — 1NF + no partial dependency on part of a composite key.
- **3NF** — 2NF + no transitive dependency (non-key → non-key). "Every non-key attribute depends on the key, the whole key, and nothing but the key."
- **BCNF** — every determinant is a candidate key (a stricter 3NF).

Most OLTP schemas aim for **3NF/BCNF**.

## Denormalisation — on purpose

Reads sometimes need data from many tables or expensive aggregates. Denormalise when measurement says so:

- Counters (`posts.like_count`) updated in the same transaction as the like, or asynchronously with reconciliation.
- Snapshot fields that *should not* change (`order_items.unit_price_at_purchase`).
- Read models/materialised views for dashboards.

Every denormalised copy needs a plan to stay correct: transaction, trigger, event, or periodic rebuild.

## Practical schema tips

- Use `timestamptz` (UTC) for times; integer minor units or `numeric` for money.
- Name consistently (`snake_case`, singular or plural — pick one).
- Add `created_at`/`updated_at`.
- Soft delete (`deleted_at`) only when you need history; it complicates every query and unique constraint.
- Index every foreign key you join or filter on.

## Recap

- 1:N via FK; M:N via junction table.
- Normalise to 3NF to remove anomalies.
- Denormalise deliberately, with a consistency plan.
