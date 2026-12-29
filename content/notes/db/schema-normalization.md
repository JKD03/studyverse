## Why did changing an address take twenty edits?

A customer’s current address is repeated on every row of a contact export. Miss one edit and two different addresses now claim to be current.

Store a fact once with the thing it describes. Historical delivery addresses are separate facts and may need their own snapshots.

## The basics

**Schema design** is deciding which tables exist, which columns they have, and how they reference each other. **Normalisation** is a set of rules for doing that so each fact is stored in **exactly one place**.

Why "one place" matters: if a customer's email is written into every one of their 200 orders, changing the email means updating 200 rows. Miss one and the database now contradicts itself, and nothing tells you which copy is right.

Compare two designs for the same data:

```text
Unnormalised (one wide table):
orders(order_id, customer_name, customer_email, product_name, product_price, quantity)

Normalised:
customers(id, name, email)
products(id, name, price)
orders(id, customer_id → customers, created_at)
order_items(order_id → orders, product_id → products, quantity, unit_price_at_purchase)
```

The normalised version needs joins to rebuild the wide view, but every fact (a customer's email, a product's current price) lives in one row.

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

The junction table often carries facts about the relationship itself (`enrolled_at`, `grade`, a role in a team). The composite primary key prevents enrolling the same student twice; add an index on `(course_id, student_id)` too if you query "students in a course", because the primary key's index only helps when `student_id` is given.

**1:1 relationships** are less common than they look. Split a table into two 1:1 tables only for a reason: optional data that's rarely present, data with different access rules (sensitive fields), or very large columns that most queries don't need.

**Self-referencing relationships**: an `employees.manager_id` that references `employees.id` models a hierarchy; a `follows(follower_id, followee_id)` table models a social graph.

## Anomalies normalisation prevents

A single table `orders(order_id, customer_name, customer_email, product, price)` causes:

- **Update anomaly**: changing a customer's email requires updating many rows (miss one → inconsistent).
- **Insertion anomaly**: you can't record a customer until they order.
- **Deletion anomaly**: deleting the last order loses the customer.

## Functional dependencies

Normal forms are defined with **functional dependencies**: `A → B` means "if you know A, B is determined". In a `customers` table, `customer_id → email`. In an `order_items` table, `(order_id, product_id) → quantity`.

Normalisation is about making sure every dependency points from a **key** to the other columns, and nowhere else.

## Normal forms (the practical ladder)

- **1NF** — atomic values, no repeating groups (no comma-separated lists in a column).
- **2NF** — 1NF + no partial dependency on part of a composite key.
- **3NF** — 2NF + no transitive dependency (non-key → non-key). "Every non-key attribute depends on the key, the whole key, and nothing but the key."
- **BCNF** — every determinant is a candidate key (a stricter 3NF).

Most OLTP schemas aim for **3NF/BCNF**.

### Each step, with an example

**Violates 1NF**: a `tags` column containing `"sql,postgres,indexing"`. You can't index, join or constrain individual tags. Fix: a `post_tags(post_id, tag)` table.

```text
posts(id, title, tags)                     →   posts(id, title)
  7, "Indexes", "sql,postgres"                 post_tags(post_id, tag)
                                                 7, "sql"
                                                 7, "postgres"
```

**Violates 2NF**: `order_items(order_id, product_id, quantity, product_name)` with key `(order_id, product_id)`. `product_name` depends only on `product_id` (part of the key). Fix: move `product_name` to `products`.

**Violates 3NF**: `employees(id, name, department_id, department_name)`. `department_name` depends on `department_id`, which depends on `id`: a transitive dependency. Fix: a `departments(id, name)` table.

**Violates BCNF** (rare in practice): a table where some non-key column determines part of a candidate key, e.g. `(student, course, instructor)` where each instructor teaches only one course. Fix: split into `(instructor, course)` and `(student, instructor)`.

Higher normal forms (4NF, 5NF) deal with independent multi-valued facts; you'll rarely need to name them, but the instinct ("don't put two independent lists in one table") is the same.

## Denormalisation — on purpose

Reads sometimes need data from many tables or expensive aggregates. Denormalise when measurement says so:

- Counters (`posts.like_count`) updated in the same transaction as the like, or asynchronously with reconciliation.
- Snapshot fields that *should not* change (`order_items.unit_price_at_purchase`).
- Read models/materialised views for dashboards.

Every denormalised copy needs a plan to stay correct: transaction, trigger, event, or periodic rebuild.

**Snapshots are not denormalisation mistakes.** The price a customer paid must not change when the product's price changes later, so copying it into the order line is *correct* modelling: it's a different fact ("price at purchase time") from the product's current price.

```sql
-- keeping a counter consistent in the same transaction
BEGIN;
INSERT INTO likes (user_id, post_id) VALUES ($1, $2);
UPDATE posts SET like_count = like_count + 1 WHERE id = $2;
COMMIT;
```

## OLTP vs OLAP schemas

| | OLTP (the application database) | OLAP (analytics warehouse) |
|---|---|---|
| Workload | many small reads/writes | large scans and aggregations |
| Design | normalised (3NF) | denormalised: **star schema** |
| Example | `orders`, `order_items`, `customers` | `fact_sales(date_key, product_key, store_key, amount)` + dimension tables |

A star schema puts measurements in a central **fact table** and descriptive attributes in **dimension tables** (date, product, customer). It's deliberately redundant because analytics queries read far more than they write.

## Practical schema tips

- Use `timestamptz` (UTC) for times; integer minor units or `numeric` for money.
- Name consistently (`snake_case`, singular or plural — pick one).
- Add `created_at`/`updated_at`.
- Soft delete (`deleted_at`) only when you need history; it complicates every query and unique constraint.
- Index every foreign key you join or filter on.

More:

- **Enumerations**: a `CHECK (status IN (...))` is easy to change; a lookup table (`order_statuses`) is better if statuses have attributes or are managed by users.
- **Polymorphic associations** (`comments(commentable_type, commentable_id)` pointing at posts *or* photos) can't have real foreign keys. Prefer separate nullable foreign keys with a check that exactly one is set, or separate tables.
- **JSON columns** are fine for genuinely unstructured, rarely-queried data (third-party payloads, user settings). If you filter or join on a field, it probably wants to be a column.
- **Soft delete and uniqueness**: with `deleted_at`, make unique constraints partial (`UNIQUE (email) WHERE deleted_at IS NULL`) so a deleted user's email can be reused.
- **Audit history**: an append-only history table (or event table) is often better than soft deletes for "who changed what, when".

## Designing a schema, step by step

1. List the entities and their attributes from the requirements.
2. Choose primary keys; mark natural identifiers `UNIQUE`.
3. Draw relationships with cardinalities; add foreign keys or junction tables.
4. Normalise to 3NF (look for repeated groups, partial and transitive dependencies).
5. Add constraints for every business rule the database can enforce (`CHECK`, `NOT NULL`, uniqueness).
6. List the main queries and add indexes for them.
7. Only then, denormalise specific hot paths, each with a consistency plan.

## Going deeper

- **Temporal tables** keep the history of every row (valid-from / valid-to), so you can ask "what did this look like last March?".
- **Entity–attribute–value** (EAV) tables (`attributes(entity_id, name, value)`) look flexible but make queries and constraints painful; JSON columns usually serve that need better.
- **Normalisation and performance**: joins on indexed keys are cheap in modern databases; most "joins are slow" problems are missing indexes, not normalisation.

## In depth: normal forms with one running example

### Start: a flat order sheet

`orders(order_id, customer_name, customer_email, customer_city, product_ids "1,4,9", product_names, quantities, order_date)`

- **1NF** violation: lists inside a cell. Split into one row per order line: `order_lines(order_id, product_id, product_name, quantity)`.
- **2NF** violation: with key `(order_id, product_id)`, `product_name` depends only on `product_id`. Move it to `products(product_id, name, price)`.
- **3NF** violation: in `orders(order_id, customer_email, customer_city)`, city depends on the customer, not the order. Move customer details to `customers(customer_id, email, city)` and reference `customer_id`.
- **BCNF**: every determinant must be a candidate key; rarely different from 3NF in practice, but worth checking when a table has overlapping composite keys.

### Final schema

```sql
CREATE TABLE customers (
  id bigserial PRIMARY KEY,
  email text NOT NULL UNIQUE,
  city text
);
CREATE TABLE products (
  id bigserial PRIMARY KEY,
  name text NOT NULL,
  price_cents integer NOT NULL CHECK (price_cents >= 0)
);
CREATE TABLE orders (
  id bigserial PRIMARY KEY,
  customer_id bigint NOT NULL REFERENCES customers(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE order_lines (
  order_id bigint REFERENCES orders(id) ON DELETE CASCADE,
  product_id bigint REFERENCES products(id),
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price_cents integer NOT NULL,         -- price at purchase time: a fact, not redundancy
  PRIMARY KEY (order_id, product_id)
);
CREATE INDEX ON orders (customer_id, created_at DESC);
```

### When to denormalise on purpose

Store derived values when reads vastly outnumber writes and you can keep them correct: a `comment_count` updated in the same transaction, a materialised view refreshed on a schedule, a search index fed by CDC. Historical facts (price at purchase, shipping address used) aren't denormalisation at all; they must be copied.

### Modelling patterns

- Many-to-many: junction table with a composite primary key plus attributes of the relationship (role, joined_at).
- Hierarchies: adjacency list (`parent_id`) with recursive CTEs; materialised path or closure tables for fast subtree queries.
- Polymorphic relations: prefer separate foreign-key columns or separate tables over `(target_type, target_id)`, which can't be enforced.
- Soft deletes complicate uniqueness: use partial unique indexes (`WHERE deleted_at IS NULL`).

## Common mistakes

- Comma-separated lists in a column.
- Copying mutable facts (names, emails) into many tables "for convenience".
- Losing historical facts by *not* snapshotting (order prices that change when the catalogue changes).
- Soft deletes added everywhere by default.
- Junction tables without a uniqueness constraint, allowing duplicate relationships.

## Interview tips

- Sketch tables with keys and foreign keys; say "this is 3NF" and point out any deliberate denormalisation.
- Name the anomaly a design would cause, not just the normal form it violates.
- Justify every denormalised column with a query and a consistency mechanism.

## Recap

- 1:N via FK; M:N via junction table.
- Normalise to 3NF to remove anomalies; every fact in one place.
- Snapshots of historical facts are correct, not redundant.
- Denormalise deliberately, with a consistency plan.
