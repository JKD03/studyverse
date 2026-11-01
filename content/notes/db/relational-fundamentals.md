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

## NULL and three-valued logic

`NULL` means "unknown". Any comparison with it yields `UNKNOWN`, which `WHERE` treats as false.

| Expression | Result |
|---|---|
| `NULL = NULL` | UNKNOWN |
| `NULL <> 1` | UNKNOWN |
| `NULL IS NULL` | TRUE |
| `x NOT IN (1, NULL)` | never TRUE — a classic trap |

Use `IS NULL`, `IS DISTINCT FROM`, and `COALESCE(col, default)`. Prefer `NOT EXISTS` over `NOT IN` when the subquery can contain nulls.

## How a SELECT is evaluated (logically)

```text
FROM / JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT/OFFSET
```

That's why a `SELECT` alias can't be used in `WHERE` but can be used in `ORDER BY`. The optimiser may execute differently, but results must match this order.

## Set semantics

`UNION` removes duplicates (costs a sort/hash); `UNION ALL` keeps them and is faster. `INTERSECT` and `EXCEPT` exist too.

## Recap

- Keys and constraints encode the rules of your data.
- NULL is unknown: use IS NULL; beware NOT IN with nulls.
- Logical order: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT.
