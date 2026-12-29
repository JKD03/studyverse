## Why does opening an inbox take ten queries?

Messages are stored by sender. Showing one recipient’s latest conversations now means searching across many senders and sorting the results.

Write down the most common question before choosing the storage layout. A recipient and time index speeds up the inbox, at the cost of extra work when a message arrives.

## The basics

**Data modelling** is deciding what data you store, how it's shaped, how pieces relate, and where it lives. In system design it's usually the decision that's most expensive to change later: you can rewrite a service in a month, but migrating billions of rows to a different schema or database takes careful months of work.

Three questions drive every data model:

1. **What are the entities?** Users, posts, orders, messages, files.
2. **How do they relate?** One user has many posts; a post has many likes; users follow users (many-to-many).
3. **How will they be read and written?** Which queries are frequent, which must be fast, how much data, how often it changes.

```text
users(id, name, created_at)
posts(id, author_id → users.id, body, created_at)
follows(follower_id → users.id, followee_id → users.id, created_at)
likes(user_id, post_id, created_at)
```

That schema answers "what's stored". The design question is whether it serves the access patterns at the required scale, and which database family fits.

## Start from access patterns

Before choosing a database, list the queries: "get a user's 20 latest posts", "count clicks per URL per day", "find drivers within 2 km". The database should make the **frequent** queries cheap.

A good habit is a small table on the whiteboard:

| Access pattern | Frequency | Latency need | Shape |
|---|---|---|---|
| Get post by id | very high | < 10 ms | point lookup |
| User's latest 20 posts | high | < 50 ms | range by (author, time) |
| Home feed | very high | < 100 ms | merge of followees' posts |
| Search posts by text | medium | < 300 ms | full-text |
| Daily active users report | low | minutes OK | aggregation over everything |

Each row suggests an index, a cache, or a separate store. The last row belongs in an analytics warehouse, not the production database.

## The families

| Type | Examples | Strengths | Watch out for |
|---|---|---|---|
| Relational | PostgreSQL, MySQL | ACID transactions, joins, constraints, ad-hoc queries | horizontal write scaling needs sharding |
| Key-value | Redis, DynamoDB | O(1) lookups, massive scale | queries limited to the key |
| Document | MongoDB | flexible nested records | cross-document joins/transactions are limited or costly |
| Wide-column | Cassandra, ScyllaDB | very high write throughput, partitioned by key | model per query; no ad-hoc joins |
| Search | Elasticsearch, OpenSearch | full-text, faceting | not a primary source of truth |
| Graph | Neo4j | multi-hop relationship queries | niche scaling patterns |
| Object storage | S3, GCS | cheap durable blobs | not for small, hot records |
| Time-series | TimescaleDB, InfluxDB, Prometheus | metrics and events by time, downsampling | not for general queries |
| Columnar warehouse | BigQuery, Snowflake, ClickHouse | scanning billions of rows for analytics | slow single-row lookups and updates |

"SQL vs. NoSQL" is a false binary; most systems use several stores ("polyglot persistence"): Postgres for users and payments, Redis for caching, S3 for media, a search index for discovery.

### What "NoSQL" actually trades away

Most NoSQL stores scale horizontally by **partitioning data by key** from day one. The price: queries must include the partition key, joins happen in your application, and multi-item transactions are limited. Relational databases give you flexible queries and strong guarantees on one machine (or a sharded cluster you manage). Modern relational databases also store JSON, and modern NoSQL stores offer some transactions, so the line is blurrier than it used to be.

## Choosing quickly

- Money, inventory, anything needing multi-row invariants → **relational**.
- Massive time-series or event writes with known reads by key → **wide-column**.
- Session, cache, counters, leaderboards → **key-value (Redis)**.
- Large files → **object storage**, with metadata in a database.
- Text search, typo tolerance, facets → **search index**, fed from the primary store.
- "Friends of friends who like X" across many hops → **graph**, or precomputed relationships.
- Default when unsure at interview scale → **PostgreSQL**, then explain what would make you move off it.

## Relationships

| Relationship | Relational model | Key-value / document model |
|---|---|---|
| One-to-one | foreign key with a unique constraint, or same table | embed in the same item |
| One-to-many | foreign key on the "many" side (`posts.author_id`) | embed if small and bounded (order lines); otherwise separate items keyed by parent id |
| Many-to-many | join table (`follows(follower_id, followee_id)`) | adjacency items in both directions (`user#1 → follows → user#2`, `user#2 → followed_by → user#1`) |

**Embed or reference?** Embed data that is read together, owned by the parent, and bounded in size (addresses in a user profile). Reference data that is shared, large, unbounded, or updated independently (comments on a post can grow without limit).

## Modelling tips

- **Normalise** in relational stores to avoid anomalies; **denormalise** deliberately for read paths (e.g., store follower counts).
- In key-value/wide-column stores, design the **partition key** to spread load and the **sort key** to serve range queries: `PK = user_id`, `SK = created_at`.
- Avoid hot partitions: don't partition by a single popular entity or by "today".
- Pick ID schemes early: auto-increment (simple, leaks volume, hard across shards), UUIDv4 (random, poor index locality), time-sortable IDs like Snowflake/ULID/UUIDv7 (ordered and distributed).

### Denormalisation, carefully

Storing `posts.like_count` saves counting `likes` rows on every read, but now two places hold "the number of likes" and they can disagree. Keep the derived value updatable from the source of truth (a transaction, a trigger, or an asynchronous job), and decide how stale it may be. Counters for viral content can be sharded (several counter rows summed on read) to avoid one hot row.

### Partition key design (wide-column / DynamoDB / sharded SQL)

A good partition key has **high cardinality** (many distinct values), **even traffic**, and appears in **every hot query**.

| Workload | Partition key | Sort key |
|---|---|---|
| Messages in a chat | conversation_id | message time / id |
| User timeline | user_id | post time |
| IoT readings | device_id + day (bucket) | timestamp |
| Orders by customer | customer_id | order time |

Bucketing by time (`device_id#2026-11-09`) caps how big one partition grows. Adding a random suffix (`counter#0..9`) spreads a known hot key over several partitions at the cost of reading all of them.

### Time-sortable IDs

A Snowflake-style 64-bit id packs `timestamp (41 bits) | machine id (10 bits) | sequence (12 bits)`. IDs are unique without coordination, roughly ordered by time (good for index locality and "latest first" queries), and fit in a `BIGINT`. ULID and UUIDv7 do the same in 128 bits.

## Example: URL shortener

```text
urls(code PK, long_url, owner_id, created_at, expires_at)
clicks(code, day, count)   -- or an append-only event stream aggregated later
```

Reads are by `code` only → key-value or a relational table with a primary key; both work. Analytics are append-heavy → stream to a column store or warehouse.

## Example: chat messages

```text
messages
  partition key: conversation_id
  sort key:      message_id (time-sortable)
  columns:       sender_id, body, attachments, edited_at

conversations_by_user
  partition key: user_id
  sort key:      last_message_at DESC
```

"Load the last 50 messages of a conversation" is one partition read in sorted order. "List my conversations by recent activity" is a separate table maintained on every send: a denormalised, query-specific table, which is normal in wide-column modelling ("one table per query").

## Schema evolution

- Add columns as nullable or with defaults; backfill in batches; then tighten constraints.
- Rename via **expand–contract**: add the new column, write both, backfill, switch reads, stop writing the old one, drop it later.
- Version documents (`schema_version`) in schemaless stores so readers know how to interpret old items.
- Large migrations run online and resumably; never lock a busy table for minutes.

## Going deeper

- **Event sourcing** stores every change as an immutable event and derives current state from them. You get a full audit trail and can rebuild new read models, at the cost of complexity.
- **CQRS** (command–query responsibility segregation) separates the write model from one or more read models (search index, cache, feed tables) kept in sync asynchronously.
- **Change data capture (CDC)** streams the database's write-ahead log (via Debezium or similar) into Kafka, so caches, search indexes and warehouses stay in sync without dual writes from the application.
- **Multi-tenancy**: a `tenant_id` on every row (shared tables), schema per tenant, or database per tenant; it's a trade-off between isolation, cost and operational effort.

## In depth: picking storage by access pattern

### Start from queries

List every read and write with its frequency and latency budget, e.g.:

- "Get the 20 latest messages in a conversation" (10 000/s, p99 < 50 ms).
- "Post a message" (2 000/s).
- "Search messages by keyword" (50/s, p99 < 1 s).

Each line points at a store: a wide-column table partitioned by `conversation_id` and clustered by time for the first two, a search index fed asynchronously for the third.

### The main families

| Store | Strengths | Weak at | Examples |
| --- | --- | --- | --- |
| Relational | joins, transactions, constraints, ad-hoc queries | horizontal write scaling | Postgres, MySQL |
| Key-value | O(1) lookups at huge scale | queries beyond the key | DynamoDB, Redis |
| Wide-column | high write throughput, time-ordered partitions | joins, ad-hoc queries | Cassandra, Bigtable |
| Document | flexible nested records read as a unit | cross-document transactions (historically) | MongoDB |
| Search | full-text, ranking, facets | being the source of truth | Elasticsearch, OpenSearch |
| Graph | multi-hop traversals | bulk analytics | Neo4j |
| Time-series | append-heavy metrics, downsampling | random updates | TimescaleDB, Prometheus |
| Object storage | cheap durable blobs | low-latency small reads | S3, GCS |
| Columnar warehouse | analytics scans | point updates | BigQuery, Snowflake |

### Keys decide scalability

- A partition key must spread **load**, not just data. `user_id` spreads well; `country` or `date` creates hot partitions.
- Add a bucket suffix for hot keys (`post_id#0..15`) and merge on read.
- In DynamoDB-style stores, a **single-table design** uses composite keys (`PK = USER#42`, `SK = ORDER#2025-01-01#991`) so one query returns an entity and its children in order.
- Time-sortable IDs (Snowflake, ULID, UUIDv7) keep B-tree inserts at the right edge of the index and let you sort by ID instead of a separate timestamp.

### Consistency across stores

When the same data lives in several stores (DB + cache + search index), write to one source of truth and propagate changes asynchronously: a transactional outbox or change data capture (Debezium reading the DB's log) into a queue that updates the others. Never dual-write from the app without a recovery plan; one of the writes will eventually fail.

### Schema evolution

Add columns as nullable or with constant defaults, backfill in batches, then add constraints. Rename by adding a new column and migrating, never in place, while old code is still running.

## Common mistakes

- Choosing a database by popularity instead of access patterns.
- Partition keys that create hot spots (a celebrity's user_id, today's date).
- Embedding unbounded lists (all comments inside the post document).
- Writing to two stores from the application without a plan for when one write fails (use CDC or an outbox table).
- Using floating point for money.

## Interview tips

- List the entities and the top 3–5 access patterns before naming a database.
- Say why you'd pick each store, and what you'd give up.
- Draw the primary key / partition key for the hottest table explicitly.

## Recap

- Model from access patterns, not habits.
- Mix stores: relational for invariants, KV for speed, blobs for files, search for text.
- Partition keys decide scalability; avoid hot keys.
- Evolve schemas with expand–contract, never with big-bang locks.
