## Replication: copies for availability and read scale

**Leader-follower** (primary-replica): writes go to the leader; followers apply its log and serve reads.

- **Synchronous** replication: the leader waits for a follower before acknowledging — no data loss on failover, higher write latency.
- **Asynchronous**: faster writes, but followers lag. Reads from followers can be stale, and a failover can lose the last few writes.
- **Semi-synchronous**: wait for one follower, others async — a common compromise.

Handling lag: route a user's reads to the leader right after they write (**read-your-writes**), or use monotonic reads by pinning a user to one replica.

**Multi-leader** and **leaderless** (Dynamo-style quorums) accept writes in several places, which requires conflict resolution (last-write-wins, version vectors, CRDTs).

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

## Choosing a shard key

- Matches the dominant query (all of a user's data on one shard → `user_id`).
- High cardinality and evenly distributed.
- Avoids celebrity/hot entities; split those further (append a suffix bucket).

## Costs of sharding

- **Cross-shard queries and joins** become scatter-gather.
- **Cross-shard transactions** need two-phase commit or sagas — avoid them by design.
- **Rebalancing** must happen online.
- **Global secondary indexes** are expensive; consider a separate search index.

## Scaling ladder (do the cheap things first)

1. Indexes and query fixes.
2. Vertical scaling.
3. Caching.
4. Read replicas.
5. Functional partitioning (separate databases per service).
6. Sharding.

## Recap

- Replication = availability + read scale; mind lag.
- Sharding = write scale; the shard key is the most important decision.
- Consistent hashing limits data movement when nodes change.
