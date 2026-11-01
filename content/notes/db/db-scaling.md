## Scale in the cheapest order

1. **Fix queries and indexes** — often a 10–100× win.
2. **Connection pooling** — PostgreSQL forks a process per connection; thousands of app connections exhaust memory. PgBouncer (transaction pooling) or built-in poolers keep a small number of server connections busy.
3. **Caching** — Redis or in-process caches for hot, read-mostly data.
4. **Vertical scaling** — more CPU, RAM, faster disks. Simple and surprisingly far-reaching.
5. **Read replicas** — offload reads; accept replication lag.
6. **Partitioning** — split a huge table inside one database.
7. **Functional split** — separate databases per service/domain.
8. **Sharding** — split one logical dataset across many databases.

## Read replicas and lag

Asynchronous replicas may be seconds behind. Strategies:

- Route reads that must reflect the user's own writes to the primary for a short window (**read-your-writes**).
- Route by query type: dashboards and search on replicas, checkout on primary.
- Monitor lag and remove lagging replicas from rotation.

## Table partitioning

```sql
create table events (
  id bigint, occurred_at timestamptz not null, payload jsonb
) partition by range (occurred_at);

create table events_2026_11 partition of events
  for values from ('2026-11-01') to ('2026-12-01');
```

Benefits: **partition pruning** (queries on a date range touch only relevant partitions), cheap retention (`DROP` an old partition instead of a massive `DELETE`), smaller indexes per partition.

## Sharding

Choose a shard key matching the dominant access pattern (`tenant_id`, `user_id`). Costs: cross-shard queries, cross-shard transactions (avoid; use sagas), rebalancing, global uniqueness (use globally unique IDs). Tools like Citus or Vitess automate parts of this.

## Operational concerns

- **Backups and point-in-time recovery** — test restores regularly.
- **Schema migrations** at scale: add columns as nullable, backfill in batches, then add constraints; create indexes `CONCURRENTLY`; never lock large tables for long.
- **Vacuum / bloat** management in PostgreSQL.
- **Failover**: managed services promote a replica automatically; applications must reconnect and retry.

## Recap

- Indexes → pooling → caching → vertical → replicas → partitioning → split → shard.
- Replicas lag; design reads accordingly.
- Partitioning prunes and simplifies retention; sharding is a last resort with real costs.
