## Start from access patterns

Before choosing a database, list the queries: "get a user's 20 latest posts", "count clicks per URL per day", "find drivers within 2 km". The database should make the **frequent** queries cheap.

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

"SQL vs. NoSQL" is a false binary; most systems use several stores ("polyglot persistence"): Postgres for users and payments, Redis for caching, S3 for media, a search index for discovery.

## Choosing quickly

- Money, inventory, anything needing multi-row invariants → **relational**.
- Massive time-series or event writes with known reads by key → **wide-column**.
- Session, cache, counters, leaderboards → **key-value (Redis)**.
- Large files → **object storage**, with metadata in a database.

## Modelling tips

- **Normalise** in relational stores to avoid anomalies; **denormalise** deliberately for read paths (e.g., store follower counts).
- In key-value/wide-column stores, design the **partition key** to spread load and the **sort key** to serve range queries: `PK = user_id`, `SK = created_at`.
- Avoid hot partitions: don't partition by a single popular entity or by "today".
- Pick ID schemes early: auto-increment (simple, leaks volume, hard across shards), UUIDv4 (random, poor index locality), time-sortable IDs like Snowflake/ULID/UUIDv7 (ordered and distributed).

## Example: URL shortener

```text
urls(code PK, long_url, owner_id, created_at, expires_at)
clicks(code, day, count)   -- or an append-only event stream aggregated later
```

Reads are by `code` only → key-value or a relational table with a primary key; both work. Analytics are append-heavy → stream to a column store or warehouse.

## Recap

- Model from access patterns, not habits.
- Mix stores: relational for invariants, KV for speed, blobs for files.
- Partition keys decide scalability; avoid hot keys.
