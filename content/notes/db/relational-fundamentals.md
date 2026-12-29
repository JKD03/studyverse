## Which Alex placed the order?

Two customers have the same name. A spreadsheet that links orders by name makes their histories indistinguishable.

Give each customer a stable ID and store that ID on the order. A foreign key lets the database reject an order pointing to nobody.

## The basics

A **database** stores data so it survives restarts, can be queried flexibly, and stays correct when many users change it at once. A **relational database** (PostgreSQL, MySQL, SQL Server, Oracle, SQLite) organises data into **tables** and is queried with **SQL** (Structured Query Language).

Think of a table as a spreadsheet with strict rules:

```text
users
┌────┬──────────────────┬─────────┬─────────────────────┐
│ id │ email            │ name    │ created_at          │
├────┼──────────────────┼─────────┼─────────────────────┤
│ 1  │ ana@example.com  │ Ana     │ 2026-01-04 09:12:00 │
│ 2  │ ben@example.com  │ Ben     │ 2026-02-11 17:40:00 │
└────┴──────────────────┴─────────┴─────────────────────┘
```

- Each **column** has a name and a **type** (integer, text, timestamp…), and every value in it must match.
- Each **row** is one record.
- Rows have no inherent order; you ask for an order with `ORDER BY`.

SQL is **declarative**: you describe *what* you want, and the database's **query planner** decides *how* to get it (which indexes, which join method).

```sql
SELECT name, email
FROM users
WHERE created_at >= '2026-02-01'
ORDER BY name;
```

SQL statements fall into groups: **DDL** defines structure (`CREATE TABLE`, `ALTER`, `DROP`), **DML** changes data (`INSERT`, `UPDATE`, `DELETE`), **queries** read data (`SELECT`), and **transaction control** groups changes (`BEGIN`, `COMMIT`, `ROLLBACK`).

## The relational model

Data lives in **tables** (relations) of **rows** (tuples) with typed **columns** (attributes). Relationships are expressed with **keys**, not pointers.

- **Primary key**: uniquely identifies a row; never null. Prefer a stable surrogate (`id`) when natural keys can change.
- **Candidate key**: any minimal unique column set; one becomes the primary key, others get `UNIQUE` constraints.
- **Foreign key**: references a key in another table, enforcing referential integrity. Choose `ON DELETE CASCADE | SET NULL | RESTRICT` deliberately.

```sql
create table users (
  id bigint generated always as identity primary key,
  email text not null unique,
  created_at timestamptz not null default now()
);

create table orders (
  id bigint generated always as identity primary key,
  user_id bigint not null references users(id) on delete restrict,
  total_cents int not null check (total_cents >= 0),
  status text not null check (status in ('pending', 'paid', 'shipped'))
);
```

Constraints (`NOT NULL`, `UNIQUE`, `CHECK`, `FOREIGN KEY`) are the cheapest bug prevention you'll ever write: the database rejects invalid data from every code path.

### Natural vs surrogate keys

| | Natural key | Surrogate key |
|---|---|---|
| Example | email, ISBN, country code | `id bigint identity`, UUID |
| Meaning | comes from the real world | meaningless, generated |
| Problem | can change (people change email) or turn out not unique | none of those; but you still need `UNIQUE` on the natural attribute |

The usual pattern: a surrogate primary key for joins, plus `UNIQUE` constraints on the natural identifiers.

### Foreign key actions

| `ON DELETE …` | Deleting a user with orders… | Use when |
|---|---|---|
| `RESTRICT` / `NO ACTION` | fails | children must not be orphaned or lost (orders, payments) |
| `CASCADE` | deletes their orders too | children are owned parts (a post's attachments) |
| `SET NULL` | sets `orders.user_id` to NULL | the child can exist without the parent |

## Common data types

| Data | Good type (PostgreSQL names) | Notes |
|---|---|---|
| Identifiers | `bigint` identity, or `uuid` | `int` runs out at ~2.1 billion |
| Short/long text | `text` / `varchar(n)` | limit length with a `CHECK` if it matters |
| Money | `bigint` cents or `numeric(12,2)` | never `float`/`real` |
| Moments in time | `timestamptz` | stored in UTC, converted on display |
| Calendar dates | `date` | birthdays, due dates |
| Yes/no | `boolean` | |
| Enumerations | `text` + `CHECK`, or an enum type | |
| Semi-structured | `jsonb` | flexible, indexable; don't use it to avoid designing a schema |

## The four everyday statements

```sql
INSERT INTO users (email, name) VALUES ('cy@example.com', 'Cy') RETURNING id;

SELECT id, name FROM users WHERE email = 'cy@example.com';

UPDATE orders SET status = 'paid' WHERE id = 42 AND status = 'pending';

DELETE FROM sessions WHERE expires_at < now();
```

Always ask what an `UPDATE` or `DELETE` matches before running it: a missing `WHERE` changes every row. Run the same condition as a `SELECT` first, and do risky changes inside a transaction you can roll back.

**Upsert** (insert, or update if it already exists):

```sql
INSERT INTO page_views (page_id, day, views) VALUES (7, current_date, 1)
ON CONFLICT (page_id, day) DO UPDATE SET views = page_views.views + 1;
```

## NULL and three-valued logic

`NULL` means "unknown". Any comparison with it yields `UNKNOWN`, which `WHERE` treats as false.

| Expression | Result |
|---|---|
| `NULL = NULL` | UNKNOWN |
| `NULL <> 1` | UNKNOWN |
| `NULL IS NULL` | TRUE |
| `x NOT IN (1, NULL)` | never TRUE — a classic trap |

Use `IS NULL`, `IS DISTINCT FROM`, and `COALESCE(col, default)`. Prefer `NOT EXISTS` over `NOT IN` when the subquery can contain nulls.

Why `NOT IN` breaks: `x NOT IN (1, NULL)` means `x <> 1 AND x <> NULL`. The second part is UNKNOWN for every x, so the whole condition is never TRUE, and the query silently returns nothing.

More NULL behaviour worth remembering:

- Aggregates ignore NULLs: `AVG(score)` averages only non-null scores; `COUNT(score)` counts non-null values, while `COUNT(*)` counts rows.
- `NULL + 1` is NULL; `'a' || NULL` is NULL in PostgreSQL.
- A `UNIQUE` column can hold many NULLs (they're not equal to each other) in most databases.
- `ORDER BY` puts NULLs last ascending in PostgreSQL (first in MySQL); say `NULLS FIRST/LAST` when it matters.

## How a SELECT is evaluated (logically)

```text
FROM / JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT/OFFSET
```

That's why a `SELECT` alias can't be used in `WHERE` but can be used in `ORDER BY`. The optimiser may execute differently, but results must match this order.

```sql
SELECT user_id, SUM(total_cents) AS spent       -- 5. compute output columns
FROM orders                                     -- 1. start from orders
WHERE status = 'paid'                           -- 2. keep paid orders
GROUP BY user_id                                -- 3. one group per user
HAVING SUM(total_cents) > 10000                 -- 4. keep big spenders
ORDER BY spent DESC                             -- 6. alias is visible here
LIMIT 10;                                       -- 7. top ten
```

## Set semantics

`UNION` removes duplicates (costs a sort/hash); `UNION ALL` keeps them and is faster. `INTERSECT` and `EXCEPT` exist too.

```sql
SELECT email FROM customers
UNION
SELECT email FROM newsletter_subscribers;        -- every email once

SELECT user_id FROM orders
EXCEPT
SELECT user_id FROM refunds;                     -- users with orders but no refunds
```

The queries combined must return the same number of columns with compatible types.

## ACID in one table

Relational databases group changes into **transactions** with four guarantees (covered in depth in the Transactions topic):

| Property | Meaning |
|---|---|
| Atomicity | all of a transaction's changes happen, or none do |
| Consistency | constraints hold before and after |
| Isolation | concurrent transactions don't see each other's half-done work (to a chosen degree) |
| Durability | once committed, it survives crashes |

## Relational vs other models

Relational databases shine when data has many relationships, you need ad-hoc queries, and correctness under concurrency matters (money, orders, inventory). Document, key-value and wide-column stores trade some of that for simpler horizontal scaling or flexible shapes (see the HLD Data modelling topic). Many modern systems use a relational database as the source of truth and add other stores around it.

## Going deeper

- **Relational algebra** (selection, projection, join, union, difference) is the theory SQL is built on; the planner rewrites your query in those terms to find a fast plan.
- **Generated and computed columns**, **views** (saved queries) and **materialised views** (saved results, refreshed on demand) help keep logic in one place.
- **Row-level security** lets the database itself restrict which rows each user can see (used by Supabase and multi-tenant apps).
- **Stored procedures and triggers** run code inside the database; powerful for invariants, but logic hidden there is easy to forget about.

## In depth: how SQL really evaluates

### Logical processing order

`FROM`/`JOIN` → `WHERE` → `GROUP BY` → `HAVING` → `SELECT` (including window functions) → `DISTINCT` → `ORDER BY` → `LIMIT`/`OFFSET`. That's why a `SELECT` alias can't be used in `WHERE`, why aggregates belong in `HAVING`, and why you filter on a window function's result only from an outer query. The planner may execute things in a different physical order, but results must match this logical order.

### NULL is "unknown"

SQL uses three-valued logic: comparisons with NULL yield UNKNOWN, and `WHERE` keeps only TRUE rows.

```sql
-- returns no rows even when x is NULL
SELECT * FROM t WHERE x = NULL;
-- correct
SELECT * FROM t WHERE x IS NULL;
-- NULL-safe equality (Postgres)
SELECT * FROM t WHERE x IS NOT DISTINCT FROM :value;
-- NOT IN with a NULL in the list matches nothing
SELECT * FROM customers WHERE id NOT IN (SELECT customer_id FROM orders);   -- dangerous
SELECT * FROM customers c WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);
```

Aggregates skip NULLs (`COUNT(col)` vs `COUNT(*)`, `AVG`), `GROUP BY` puts all NULLs in one group, and `ORDER BY` places them first or last depending on the database (control with `NULLS LAST`).

### Keys and constraints as documentation

Primary keys, foreign keys, `UNIQUE`, `NOT NULL` and `CHECK` constraints are enforced by the database for every client, script and migration, not just your app. They also give the planner information (a unique key means at most one match). Index foreign key columns: joins and `ON DELETE` checks need them.

### Types matter

Use `numeric`/`decimal` or integer cents for money, `timestamptz` for instants (stored in UTC), `text` with a `CHECK` or a domain for constrained strings, `uuid`/`bigint` for IDs, and `jsonb` for genuinely flexible attributes. Mismatched types in comparisons cause implicit casts that can prevent index use.

### Practice

LeetCode SQL 50 covers these fundamentals: Recyclable and Low Fat Products, Find Customer Referee (the NULL trap), Big Countries, Article Views I, Invalid Tweets, Replace Employee ID With The Unique Identifier, Customer Who Visited but Did Not Make Any Transactions.

## Common mistakes

- Missing constraints, so bad data enters through some forgotten code path.
- `float` for money; `timestamp` without time zone for real moments.
- `NOT IN` with a subquery that can return NULL.
- Using `SELECT *` in application code (breaks when columns change, fetches more than needed).
- `UPDATE`/`DELETE` without a `WHERE`, or without checking it first.

## Interview tips

- Put keys and constraints in every schema you sketch; they show you think about correctness.
- Explain NULL handling when filtering on nullable columns.
- Recite the logical evaluation order when explaining why a query behaves as it does.

## Recap

- Keys and constraints encode the rules of your data.
- NULL is unknown: use IS NULL; beware NOT IN with nulls.
- Logical order: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT.
- Pick types deliberately: bigint ids, integer money, timestamptz.
