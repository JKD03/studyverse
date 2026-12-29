## What exactly has run out of room?

A shop has two possible problems. Many shoppers read the same catalog, or the catalog itself grows too large for one machine.

Extra copies help share reads. Splitting products across machines shares storage and write load. Diagnose which limit you hit before paying for either design.

## The basics

Sooner or later one database machine isn't enough. There are two separate reasons, with two separate fixes:

| Problem | Fix | What it means |
|---|---|---|
| Too many **reads**, or one machine failing would take the system down | **Replication** | keep *copies* of the same data on several machines |
| Too many **writes**, or too much **data** for one machine | **Sharding** (partitioning) | split the data so each machine holds a *different part* |

```text
Replication (same data everywhere):        Sharding (different data on each):
   leader ──▶ replica 1                     shard A: users 0–999 999
          └─▶ replica 2                     shard B: users 1 000 000–1 999 999
   writes → leader, reads → any copy        shard C: users 2 000 000–2 999 999
```

Real systems usually do both: the data is split into shards, and each shard is replicated.

Before either, remember the cheaper steps: a missing index or a bad query is the most common reason a database "can't keep up" (see the scaling ladder at the end).

## Replication: copies for availability and read scale

**Leader-follower** (primary-replica): writes go to the leader; followers apply its log and serve reads.

- **Synchronous** replication: the leader waits for a follower before acknowledging — no data loss on failover, higher write latency.
- **Asynchronous**: faster writes, but followers lag. Reads from followers can be stale, and a failover can lose the last few writes.
- **Semi-synchronous**: wait for one follower, others async — a common compromise.

How it works underneath: the leader records every change in a log (PostgreSQL's write-ahead log, MySQL's binlog). Followers stream that log and apply the same changes in the same order, so they converge to the same state.

Handling lag: route a user's reads to the leader right after they write (**read-your-writes**), or use monotonic reads by pinning a user to one replica.

```text
1. User updates their profile → write goes to the leader.
2. Page reloads, read goes to a replica that's 300 ms behind → old profile shown.
Fix: for ~a few seconds after a user writes, read their own data from the leader
(or from a replica known to have caught up to the write's log position).
```

### Failover

When the leader dies, a follower is promoted:

1. **Detect** the failure (missed heartbeats for some seconds; too short a timeout causes false failovers).
2. **Choose** the most up-to-date follower (consensus or an orchestrator decides, so two nodes don't both think they're leader).
3. **Reconfigure** clients and other followers to use the new leader.

Dangers: with async replication the new leader may be missing the last writes; and a "split brain", where the old leader comes back still accepting writes, must be prevented with fencing (the old leader's writes are rejected).

**Multi-leader** and **leaderless** (Dynamo-style quorums) accept writes in several places, which requires conflict resolution (last-write-wins, version vectors, CRDTs).

| Model | Writes go to | Good for | Hard part |
|---|---|---|---|
| Single leader | one node | most applications; simple consistency | write throughput, failover |
| Multi-leader | a leader in each region | multi-region writes, offline clients | write conflicts |
| Leaderless | any replicas (quorum) | very high availability (Cassandra, DynamoDB) | conflicts, tuning quorums |

**Quorums**: with N replicas, write to W and read from R. If `R + W > N`, every read overlaps at least one replica with the latest write. N = 3, W = 2, R = 2 is the usual setting: one replica can be down for both reads and writes.

## Partitioning (sharding): splitting data for write scale

| Strategy | How | Pros | Cons |
|---|---|---|---|
| Range | `user_id 1–1M → shard A` | range scans | hot spots (recent/popular ranges) |
| Hash | `hash(key) mod N` | even spread | resharding moves almost everything; no range scans |
| Consistent hashing | keys and nodes on a ring | adding a node moves ~1/N of keys | needs virtual nodes for balance |
| Directory | lookup service maps key → shard | flexible | the directory is another component to scale |

```text
Consistent hashing ring (virtual nodes spread each server around the ring)

      A1 ── k1 ── B1
     /              \
   C2                A2      key → first node clockwise
     \              /
      B2 ── k2 ── C1
```

Why `hash % N` hurts: going from 4 to 5 shards changes `hash % N` for about 80% of keys, so almost all data must move. Consistent hashing moves only the keys in the new node's arcs.

A popular practical alternative is **many fixed logical partitions**: create, say, 1 024 partitions up front and assign them to physical nodes. Adding a node moves whole partitions; keys never change partition. (Kafka, Elasticsearch, Riak and many sharded SQL setups work this way.)

## Choosing a shard key

- Matches the dominant query (all of a user's data on one shard → `user_id`).
- High cardinality and evenly distributed.
- Avoids celebrity/hot entities; split those further (append a suffix bucket).

| System | Good shard key | Why |
|---|---|---|
| Social app | user_id | a user's posts, settings and inbox live together |
| Chat | conversation_id | a conversation's messages are read together |
| Multi-tenant SaaS | tenant_id | tenants never query each other's data |
| E-commerce orders | customer_id (or order_id) | depends on whether "my orders" or "order by id" dominates |
| Time-series | device_id + time bucket | spreads writes; bounds partition size |

**Bad keys**: country (a few huge values), creation date (all new writes hit one shard), a boolean or status (two or three values).

## Costs of sharding

- **Cross-shard queries and joins** become scatter-gather.
- **Cross-shard transactions** need two-phase commit or sagas — avoid them by design.
- **Rebalancing** must happen online.
- **Global secondary indexes** are expensive; consider a separate search index.
- **Unique constraints** across shards (unique email) need a separate lookup table or a global id service.
- **Operations multiply**: backups, schema migrations and monitoring now happen N times.

### Secondary indexes on sharded data

- **Local index** (each shard indexes its own rows): writes are cheap, but a query by the indexed column must ask every shard.
- **Global index** (the index is partitioned by the indexed value): reads go to one index shard, but every write may update a different shard, usually asynchronously.

### Routing

Something must know which shard holds a key: a smart client library, a routing proxy (Vitess's VTGate, a mongos router), or the database itself (Cassandra nodes forward requests). The routing table must be highly available; if it's wrong, requests go to the wrong place.

### Resharding online

```text
1. Create the new shard(s) and start copying the affected key ranges (bulk copy + change stream).
2. Keep copying changes until the new shard is nearly caught up.
3. Briefly pause writes to the moving range (or use dual-write), apply the last changes.
4. Flip routing to the new shard; verify; clean up the old copy later.
```

## Replication + sharding together

```text
shard 1: leader (zone A), followers (zones B, C)
shard 2: leader (zone B), followers (zones A, C)
shard 3: leader (zone C), followers (zones A, B)
```

Spreading leaders across zones balances write load, and every shard survives the loss of any one zone.

## Scaling ladder (do the cheap things first)

1. Indexes and query fixes.
2. Vertical scaling.
3. Caching.
4. Read replicas.
5. Functional partitioning (separate databases per service).
6. Sharding.

Each step costs more complexity than the one before. Sharding is powerful but permanent, so reach it only when the numbers (write QPS, data size, single-node limits) say so.

## Going deeper

- **Consensus-based replication** (Raft, Paxos) commits a write once a majority of replicas have it; leader election is built in, and there's no data loss on failover. etcd, CockroachDB, Spanner and TiDB use it.
- **NewSQL / distributed SQL** databases (Spanner, CockroachDB, YugabyteDB) shard and replicate automatically while keeping SQL and transactions, at the cost of higher write latency from consensus.
- **Change streams** let other systems (caches, search, warehouses) follow the replication log without querying the database.
- **Hot-key mitigation**: split a celebrity's data across sub-keys, cache aggressively in front, or give that entity a dedicated shard.

## In depth: replication logs and resharding

### What replicas actually copy

- **Statement-based**: replay SQL statements; breaks with non-deterministic functions (`NOW()`, `RAND()`).
- **Physical / WAL shipping** (Postgres streaming replication): byte-level page changes; replicas must run the same version.
- **Logical / row-based** (MySQL binlog ROW, Postgres logical replication): row changes per table, usable across versions and by external consumers (CDC).

### Replication lag and what users see

Asynchronous replicas lag by milliseconds normally and by minutes under load. Guarantees to provide where it matters:

- **Read-your-writes**: after a user writes, route their reads to the leader for a few seconds, or wait until the replica has applied the write's log position.
- **Monotonic reads**: pin each user to one replica so time never appears to go backwards.
- **Consistent prefix**: in partitioned systems, causally related writes (question and answer) must be seen in order.

### Failover hazards

Promoting an async replica can lose the last acknowledged writes. If the old leader comes back and still believes it's leader, you get **split brain**. Prevent it with a consensus-based coordinator (etcd/ZooKeeper, Patroni), **fencing tokens** that storage checks before accepting writes, and STONITH-style isolation of the old leader.

### Partitioning schemes

- **Range**: efficient range scans; risk of hot ranges (all of today's writes). Split hot ranges automatically (Bigtable, CockroachDB).
- **Hash**: even spread; range queries scatter to every shard.
- **Consistent hashing with virtual nodes**: adding a node moves about 1/n of the keys; virtual nodes (100–200 per server) smooth the distribution.
- **Directory / lookup service**: a table maps tenants to shards, so a large tenant can be moved alone.

### Resharding without downtime

1. Pre-split into many more logical shards than machines (e.g. 4 096 slots on 16 nodes), so growth moves whole slots instead of rehashing keys.
2. Copy a slot to its new node while writes continue (snapshot + log catch-up).
3. Briefly pause writes to that slot, apply the tail of the log, and flip the routing.
4. Clients refresh routing on a "moved" error (Redis Cluster's `MOVED`, Vitess, Citus).

### Cross-shard operations

Choose shard keys so the hottest queries hit one shard (shard by tenant for SaaS). For the rest: scatter-gather with limits, global secondary indexes maintained asynchronously, sagas instead of distributed transactions, and globally unique IDs that don't need coordination.

## Common mistakes

- Sharding before trying indexes, caching and replicas.
- Reading from async replicas right after a write and showing users stale data.
- Choosing a shard key that doesn't appear in the hot queries, forcing scatter-gather everywhere.
- `hash % N` sharding with no plan for changing N.
- Assuming failover is instant and lossless with asynchronous replication.

## Interview tips

- Say which problem you're solving: read scale/availability (replicate) or write/data scale (shard).
- Name the shard key and justify it with the dominant access pattern.
- Mention replication lag and how you'd handle read-your-writes.

## Recap

- Replication = availability + read scale; mind lag and failover.
- Sharding = write scale; the shard key is the most important decision.
- Consistent hashing or fixed logical partitions limit data movement when nodes change.
- Climb the scaling ladder from the cheapest step.
