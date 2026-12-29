## Where did my new profile photo go?

You upload a photo and refresh. One server has the new photo while another still has the old one. Both requests succeeded.

Decide what the user needs to see immediately. Routing your own reads to a copy that has seen your write can preserve that promise while other copies catch up.

## The basics

As soon as data is stored on more than one machine (replicas, caches, regions), a question appears: **if I write a value and someone reads it a moment later, which value do they see?** On one machine the answer is obvious: the latest one. Across machines it depends on how the copies are kept in sync, and keeping them perfectly in sync costs time and availability.

An everyday example: you post a comment, refresh the page, and it's missing. Your write went to the primary database, but your read was served by a replica that hadn't received it yet. Nothing is broken; the system chose speed over immediate consistency. Whether that's acceptable depends on the data. For a comment, a second of delay is fine. For a bank balance, it is not.

Key terms:

- **Consistency** (in distributed systems): how up to date and agreed-upon the data looks to readers. (Different from the "C" in ACID, which means a transaction keeps the database's rules valid.)
- **Availability**: every request to a working node gets a response.
- **Partition**: a network failure that splits nodes into groups that can't talk to each other.
- **Replication lag**: how far behind a copy is.

## The core tension

Replicas improve availability and latency, but keeping them in sync costs coordination. Every distributed design picks a point on that spectrum per piece of data.

## CAP and PACELC

- **CAP**: during a network **P**artition, you must choose **C**onsistency (refuse or delay requests to avoid divergence) or **A**vailability (answer from what you have, possibly stale).
- **PACELC** adds: **E**lse (no partition) you trade **L**atency against **C**onsistency. Strongly consistent systems pay latency even when healthy.

Examples: a bank ledger chooses consistency; a like-counter or shopping-cart view can choose availability.

```text
Two replicas, the link between them breaks. A client writes x = 2 to replica A.
Another client reads x from replica B.

CP choice: B refuses (or waits) because it can't confirm it has the latest value.
AP choice: B answers x = 1 (stale) and the replicas reconcile after the link heals.
```

CAP is often misread. Partitions aren't optional in real networks, so the real choice is only what to do *during* one. And the choice can differ per operation and per data type in the same product.

## Consistency models (strong → weak)

| Model | Guarantee |
|---|---|
| Linearizable (strong) | reads see the latest acknowledged write, as if one copy |
| Sequential | all nodes see operations in the same order |
| Causal | causally related operations appear in order |
| Read-your-writes | you see your own updates |
| Monotonic reads | you never see time go backwards |
| Eventual | replicas converge if writes stop |

Many products mix them: strong for balances, read-your-writes for profiles, eventual for counters and feeds.

What each looks like to a user:

| Model | What a user might see if it's missing |
|---|---|
| Linearizable | two people buy the last ticket and both are told "success" |
| Causal | a reply appears before the message it answers |
| Read-your-writes | you edit your bio, reload, and see the old one |
| Monotonic reads | a comment appears, then disappears on refresh, then reappears |
| Eventual | a like count differs between two devices for a few seconds |

Session guarantees (read-your-writes, monotonic reads) are cheap to provide and fix most visible weirdness: pin a user to one replica, or read from the leader for a short time after they write.

## Quorums

With N replicas, write to W and read from R. If **R + W > N**, read and write sets overlap, so a read sees the latest acknowledged write (with version comparison). N = 3, W = 2, R = 2 is a classic choice.

| Setting (N = 3) | Effect |
|---|---|
| W = 3, R = 1 | fast reads, slow and fragile writes (all replicas needed) |
| W = 1, R = 3 | fast writes, slow reads |
| W = 2, R = 2 | balanced; tolerates one replica down for both |
| W = 1, R = 1 | fastest, but reads may be stale (R + W = 2 ≤ 3) |

Quorums aren't magic: concurrent writes, sloppy quorums (writing to substitute nodes during failures) and clock-based conflict resolution can still produce surprising results. Leaderless stores add **read repair** (fix stale replicas noticed during reads) and **anti-entropy** (background comparison with Merkle trees).

## Consensus

When nodes must **agree** on one value despite failures — leader election, replicated logs, distributed locks, configuration — use a consensus protocol (Raft, Paxos) via systems like etcd or ZooKeeper. Consensus needs a majority (tolerates ⌊(n−1)/2⌋ failures) and costs round trips, so use it for coordination, not for every request.

Raft in a paragraph: nodes elect a leader for a numbered **term**; the leader appends client commands to its log and replicates them; an entry is **committed** once a majority has stored it; if the leader fails, a node with an up-to-date log wins a new election. A majority is required so that any two majorities overlap, which means two leaders can never both commit conflicting entries.

| Cluster size | Majority | Failures tolerated |
|---|---|---|
| 3 | 2 | 1 |
| 5 | 3 | 2 |
| 7 | 4 | 3 |

Odd sizes are used because a 4-node cluster tolerates the same single failure as a 3-node one, with more coordination.

### Distributed locks, carefully

A lock service (etcd, ZooKeeper, Redis with care) can grant a lease, but a client can pause (GC, network) past its lease and keep acting as if it holds the lock. The fix is a **fencing token**: the lock service hands out an increasing number with each lease, and the protected resource rejects any request with a token lower than the last one it saw.

## Time and ordering

Clocks drift; don't order events across machines by wall-clock alone. Use logical clocks (Lamport), version vectors, or server-assigned sequence numbers. "Last write wins" by timestamp silently drops concurrent updates.

- **Lamport clock**: each node keeps a counter; increment on each event; on receiving a message, set `counter = max(local, received) + 1`. If a happened before b, then `L(a) < L(b)`.
- **Version vectors**: one counter per node. Comparing two vectors tells you whether one update happened before the other or whether they were **concurrent** (a real conflict to merge).
- **Hybrid logical clocks** combine physical time with a logical counter: close to wall-clock time, but still ordered correctly.
- **TrueTime** (Google Spanner) exposes clock uncertainty as an interval and waits it out on commit, which gives globally ordered transactions at the cost of a few milliseconds.

### Resolving conflicts

| Approach | How | Risk |
|---|---|---|
| Last-write-wins | keep the value with the highest timestamp | silently loses concurrent updates |
| Application merge | keep both versions, let code or the user merge (shopping cart = union) | more complexity |
| CRDTs | data types designed to merge automatically (counters, sets, text) | limited to those types; metadata overhead |
| Avoid conflicts | route all writes for a key to one leader | single-region write latency for that key |

## Distributed transactions

- **Two-phase commit** gives atomicity across participants but blocks if the coordinator fails.
- **Sagas** break a workflow into local transactions with compensating actions (book flight → book hotel → on failure cancel flight). Combine with idempotency and the outbox pattern.

Two-phase commit, step by step:

```text
Phase 1 (prepare): coordinator asks every participant "can you commit?"
                   each participant makes the change durable but not visible, and votes yes/no
Phase 2 (commit):  if all voted yes → coordinator says commit; otherwise → abort
```

If the coordinator crashes after participants voted yes but before telling them the outcome, they're stuck holding locks until it recovers. That blocking, plus the latency of two round trips, is why most large systems avoid 2PC across services and use sagas instead.

## Idempotency everywhere

Retries are unavoidable in distributed systems. Make operations idempotent with unique request IDs, conditional writes (`UPDATE … WHERE version = 7`), and upserts.

**Optimistic concurrency control** in practice:

```sql
UPDATE documents SET body = $1, version = version + 1
WHERE id = $2 AND version = $3;        -- 0 rows updated → someone else changed it first; reload and retry
```

## Choosing per data type

| Data | Model | Why |
|---|---|---|
| Account balance, inventory count at checkout | strong (single leader, transactions) | money and overselling |
| Usernames / unique emails | strong (unique constraint, consensus) | uniqueness can't be eventual |
| User profile | read-your-writes | the author must see their own edit |
| Social feed, like counts, view counts | eventual | a few seconds of lag is invisible |
| Chat messages in a conversation | causal / per-conversation order | replies must follow messages |
| Shopping cart | eventual with merge | never lose an added item |

## Going deeper

- **Linearizability vs serializability**: linearizability is about single objects appearing as one copy in real time; serializability is about transactions appearing to run one at a time. "Strict serializability" (Spanner) gives both.
- **The FLP result** says deterministic consensus is impossible in a fully asynchronous network with even one crash; real protocols get around it with timeouts (partial synchrony).
- **Byzantine fault tolerance** handles nodes that lie, not just crash (blockchains); it needs 3f + 1 nodes to tolerate f faulty ones and is rarely needed inside one company.
- **Multi-region**: strongly consistent writes across continents pay ~100 ms+ per commit; many systems keep a "home region" per user to keep writes local.

## In depth: models, clocks and consensus

### The ladder of guarantees

From strongest to weakest for single objects: **linearisable** (behaves like one copy, in real-time order) → **sequential** (one global order consistent with each client's order) → **causal** (cause before effect) → **session guarantees** (read-your-writes, monotonic reads) → **eventual**. For transactions: **strict serializable** > **serializable** > **snapshot isolation** > **read committed**.

Pick the weakest model that keeps the product correct, per feature: balances and inventory need strong guarantees; likes, view counts and presence don't.

### Quorums

With N replicas, writing to W and reading from R gives overlap when R + W > N, so a read sees at least one up-to-date copy. That's necessary but not sufficient for linearisability: concurrent writes and sloppy quorums (writing to substitute nodes during failures) still allow anomalies. Read repair and anti-entropy (Merkle tree comparison) converge replicas over time.

### Ordering without perfect clocks

- **Lamport clocks** give an order consistent with causality.
- **Vector clocks / version vectors** detect *concurrent* updates so they can be merged instead of silently overwritten.
- **Hybrid logical clocks** stay close to physical time while preserving causality (CockroachDB).
- **TrueTime** (Spanner) exposes clock uncertainty bounds and waits them out at commit time to get external consistency.

Last-write-wins with wall clocks loses data under clock skew; use it only where losing a concurrent update is acceptable.

### Consensus in practice

Raft elects a leader per term; the leader appends entries and commits once a majority has stored them. A 5-node cluster survives 2 failures. Reads are linearisable only if the leader confirms it's still leader (read index or leases). Consensus is expensive, so systems use it for **metadata** (who's leader, shard maps, config: etcd, ZooKeeper) and use cheaper replication for bulk data, or run one Raft group per shard (CockroachDB, TiKV).

### Conflict resolution

When multiple writers can update the same data (multi-leader, offline clients), options are: last-write-wins, application-level merge (show both, let the user choose), or **CRDTs** whose merge is mathematically guaranteed to converge (G-counters, OR-sets, sequence CRDTs for collaborative text).

### Coordinating across services

Two-phase commit gives atomicity but blocks if the coordinator fails mid-protocol. Microservices typically use **sagas**: a sequence of local transactions, each with a compensating action (refund, release seat) executed on failure, coordinated by events (choreography) or a workflow engine (orchestration, e.g. Temporal).

## Common mistakes

- Treating CAP as "pick two" for the whole system.
- Assuming wall-clock timestamps order events correctly across machines.
- Using last-write-wins for data where concurrent updates matter (counters, carts).
- Distributed locks without fencing tokens.
- Two-phase commit across microservices as the default.

## Interview tips

- For each important piece of data, say what consistency it needs and why.
- When you add replicas or caches, name the staleness and how users experience it.
- Offer sagas + idempotency when a workflow spans services.

## Recap

- CAP: during partitions choose C or A; PACELC: otherwise latency vs. consistency.
- Pick the weakest model the product tolerates, per data type.
- R + W > N for quorum consistency; consensus for coordination.
- Prefer sagas + idempotency over distributed transactions.
