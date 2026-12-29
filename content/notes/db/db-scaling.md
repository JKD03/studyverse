## Why did a bigger database barely improve checkout?

Most of the traffic is browsing products, but the slowdown comes from many buyers trying to update the same inventory row.

Measure reads, writes and waiting separately. Read replicas can help browsing while leaving that busy row untouched.

## The basics

A database usually becomes the first bottleneck of a growing application: application servers are stateless and easy to add, but the database holds the data, enforces its rules, and coordinates every write. "Scaling the database" means getting it to handle more queries, more data, or more concurrent users, while staying correct and available.

The limits you hit, and what each one feels like:

| Limit | Symptom |
|---|---|
| CPU | queries slow down across the board under load |
| Memory | the working set no longer fits in cache; disk reads spike |
| Disk I/O | high read/write latency, especially for writes and large scans |
| Connections | "too many connections" errors; memory used per connection |
| Locks | queries waiting rather than working |
| Storage | the disk fills; backups and restores take hours |
| Single-writer throughput | writes queue up even after everything else is tuned |

Each fix below addresses a different limit, and they get progressively more expensive in complexity. The art is to use the cheapest one that solves the actual bottleneck.

## Scale in the cheapest order

1. **Fix queries and indexes** — often a 10–100× win.
2. **Connection pooling** — PostgreSQL forks a process per connection; thousands of app connections exhaust memory. PgBouncer (transaction pooling) or built-in poolers keep a small number of server connections busy.
3. **Caching** — Redis or in-process caches for hot, read-mostly data.
4. **Vertical scaling** — more CPU, RAM, faster disks. Simple and surprisingly far-reaching.
5. **Read replicas** — offload reads; accept replication lag.
6. **Partitioning** — split a huge table inside one database.
7. **Functional split** — separate databases per service/domain.
8. **Sharding** — split one logical dataset across many databases.

### Connection pooling in more detail

```text
200 app instances × 20 connections each = 4 000 database connections   ✗ (each one costs memory and a process)
200 app instances → PgBouncer → 50 database connections                  ✓
```

**Transaction pooling** hands a server connection to a client only for the duration of a transaction, so a few dozen real connections can serve thousands of clients. The trade-off: per-session features (session variables, some prepared statement modes, `LISTEN`) don't work across transactions. Serverless functions in particular need a pooler, since each invocation may open its own connection.

### Vertical scaling isn't embarrassing

A single modern database server with dozens of cores, hundreds of GB of RAM and NVMe storage handles a remarkable load. If the whole hot dataset fits in memory, most reads never touch disk. Many large companies run their core relational database on one big primary for years. Scale up until it's clearly not enough, or until a single point of failure becomes the main risk.

## Read replicas and lag

Asynchronous replicas may be seconds behind. Strategies:

- Route reads that must reflect the user's own writes to the primary for a short window (**read-your-writes**).
- Route by query type: dashboards and search on replicas, checkout on primary.
- Monitor lag and remove lagging replicas from rotation.

```text
            writes                          reads
app ───────────────▶ primary ──WAL──▶ replica 1 ◀── reports, search, list pages
                        │     ──WAL──▶ replica 2 ◀── more reads
                        └── (failover candidate)
```

Replicas scale **reads only**: every write still goes through the primary, and every replica must apply every write too. They also provide **availability**: if the primary fails, a replica is promoted.

Practical routing: many frameworks support separate read and write database connections; route a request to the primary if it wrote anything in the last few seconds (track it in the session or a cookie), otherwise to a replica.

## Table partitioning

```sql
create table events (
  id bigint, occurred_at timestamptz not null, payload jsonb
) partition by range (occurred_at);

create table events_2026_11 partition of events
  for values from ('2026-11-01') to ('2026-12-01');
```

Benefits: **partition pruning** (queries on a date range touch only relevant partitions), cheap retention (`DROP` an old partition instead of a massive `DELETE`), smaller indexes per partition.

| Partitioning type | Splits by | Typical use |
|---|---|---|
| Range | value ranges (dates) | logs, events, time-series, retention |
| List | explicit values | region, tenant tier |
| Hash | hash of a key | spreading a big table evenly when there's no natural range |

Partitioning happens **inside one database server**: it helps manageability and query pruning, not raw write capacity. Queries that don't filter on the partition key must look at every partition, so pick the key your queries use. Create future partitions ahead of time (with a scheduled job or an extension like `pg_partman`).

## Functional split

Different domains often don't need to share one database: users and auth, orders and payments, analytics events, search. Splitting by domain (often along service boundaries) spreads load and limits the blast radius of a problem. The cost: no joins or transactions across the split, so cross-domain consistency moves into application logic (events, sagas).

## Sharding

Choose a shard key matching the dominant access pattern (`tenant_id`, `user_id`). Costs: cross-shard queries, cross-shard transactions (avoid; use sagas), rebalancing, global uniqueness (use globally unique IDs). Tools like Citus or Vitess automate parts of this.

```text
shard router: hash(tenant_id) → shard
shard 1: tenants A–F      shard 2: tenants G–M      shard 3: tenants N–Z
each shard: a primary + replicas
```

**Multi-tenant SaaS** is the easiest case to shard: almost every query includes `tenant_id`, and tenants never join with each other. Large tenants can get dedicated shards. (See the HLD Replication and sharding topic for strategies and rebalancing.)

## Archiving and data lifecycle

Not all data needs to stay in the hot database forever. Move old orders, logs and events to cheaper storage (an archive table, object storage in Parquet, a data warehouse) and keep the production tables small. Smaller tables mean smaller indexes, faster backups, faster restores and more of the working set in memory.

## Separating analytics

Heavy reports and ad-hoc analysis compete with user traffic for CPU and I/O. Options, from simple to robust:

1. Run reports on a read replica.
2. Pre-aggregate into summary tables or materialised views on a schedule.
3. Stream changes (CDC) into a columnar warehouse (BigQuery, Snowflake, ClickHouse) built for scans.

## Operational concerns

- **Backups and point-in-time recovery** — test restores regularly.
- **Schema migrations** at scale: add columns as nullable, backfill in batches, then add constraints; create indexes `CONCURRENTLY`; never lock large tables for long.
- **Vacuum / bloat** management in PostgreSQL.
- **Failover**: managed services promote a replica automatically; applications must reconnect and retry.

More:

- **Monitoring**: CPU, memory, cache hit ratio, I/O latency, connections, replication lag, slow queries, lock waits, disk space growth. Alert before the disk is full, not when it is.
- **Capacity planning**: track growth rates (rows/day, GB/month, peak QPS) and project when each limit will be reached.
- **Managed databases** (RDS, Cloud SQL, Aurora, Neon, Supabase) handle backups, replicas, failover and patching; you still own schema, queries and capacity.

## Going deeper

- **Distributed SQL** (CockroachDB, Spanner, YugabyteDB, TiDB) shards and replicates automatically with consensus, keeping SQL and transactions; writes pay a few milliseconds of consensus latency.
- **Storage–compute separation** (Aurora, Neon, AlloyDB) moves the storage layer into a replicated service, making replicas and failover faster and storage effectively unlimited.
- **Write-heavy workloads** may suit log-structured stores (Cassandra, ScyllaDB) better than tuning a relational primary.
- **Hot rows** (a global counter, a popular product's stock) can bottleneck even a big server; shard the counter into N rows summed on read, or batch updates in memory.

## In depth: a scaling path for a growing database

### Stage 1: one primary, done well

Correct indexes, keyset pagination, connection pooling (PgBouncer), sensible `work_mem`/`shared_buffers`, healthy autovacuum, and query fixes from `pg_stat_statements`. Most products never need more than this plus a large instance.

### Stage 2: replicas and caching

- **Read replicas** for read-heavy endpoints and reporting; route reads that can tolerate lag, and handle read-your-writes for the user who just wrote.
- **Caching** (Redis) for hot, rarely changing data.
- **High availability**: a synchronous or semi-synchronous standby with automatic failover (Patroni, RDS Multi-AZ), tested regularly.

### Stage 3: partitioning and offloading

- **Declarative partitioning** by time or tenant: queries prune partitions, indexes stay small, and dropping a month of data is instant.
- **Move workloads off the primary**: analytics to a warehouse via CDC, search to Elasticsearch, blobs to object storage, queues to a broker.
- **Archive** cold rows to cheap storage.

### Stage 4: sharding

When write throughput or data size exceeds one primary, shard by a key that keeps most queries on one shard (tenant ID, user ID). Options: application-level routing, Citus (Postgres), Vitess (MySQL), or a distributed SQL database (CockroachDB, Spanner, YugabyteDB) that shards and replicates automatically at the cost of higher write latency.

### Operational essentials at every stage

- **Backups** with point-in-time recovery (base backups + archived WAL), restore-tested.
- **Monitoring**: replication lag, connection count, cache hit ratio, slow queries, bloat, disk growth and transaction ID wraparound in Postgres.
- **Zero-downtime migrations** (expand → migrate → contract) because schema changes get riskier as tables grow.
- **Capacity planning**: track growth and know which limit you'll hit first (CPU, IOPS, connections, storage).

## Common mistakes

- Sharding before fixing queries, adding indexes, pooling and caching.
- Sending all reads to replicas and showing users stale data right after they write.
- Partitioning by a key that queries don't filter on.
- Thousands of direct database connections from serverless or autoscaled apps.
- Never testing a restore.

## Interview tips

- Walk the ladder in order and say which bottleneck each step fixes.
- Mention replication lag the moment you add replicas.
- Bring up connection pooling; it's the most commonly forgotten step.

## Recap

- Indexes → pooling → caching → vertical → replicas → partitioning → split → shard.
- Replicas lag; design reads accordingly.
- Partitioning prunes and simplifies retention; sharding is a last resort with real costs.
- Keep production data small; move analytics and archives elsewhere.
