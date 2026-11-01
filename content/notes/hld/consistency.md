## The core tension

Replicas improve availability and latency, but keeping them in sync costs coordination. Every distributed design picks a point on that spectrum per piece of data.

## CAP and PACELC

- **CAP**: during a network **P**artition, you must choose **C**onsistency (refuse or delay requests to avoid divergence) or **A**vailability (answer from what you have, possibly stale).
- **PACELC** adds: **E**lse (no partition) you trade **L**atency against **C**onsistency. Strongly consistent systems pay latency even when healthy.

Examples: a bank ledger chooses consistency; a like-counter or shopping-cart view can choose availability.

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

## Quorums

With N replicas, write to W and read from R. If **R + W > N**, read and write sets overlap, so a read sees the latest acknowledged write (with version comparison). N = 3, W = 2, R = 2 is a classic choice.

## Consensus

When nodes must **agree** on one value despite failures — leader election, replicated logs, distributed locks, configuration — use a consensus protocol (Raft, Paxos) via systems like etcd or ZooKeeper. Consensus needs a majority (tolerates ⌊(n−1)/2⌋ failures) and costs round trips, so use it for coordination, not for every request.

## Time and ordering

Clocks drift; don't order events across machines by wall-clock alone. Use logical clocks (Lamport), version vectors, or server-assigned sequence numbers. "Last write wins" by timestamp silently drops concurrent updates.

## Distributed transactions

- **Two-phase commit** gives atomicity across participants but blocks if the coordinator fails.
- **Sagas** break a workflow into local transactions with compensating actions (book flight → book hotel → on failure cancel flight). Combine with idempotency and the outbox pattern.

## Idempotency everywhere

Retries are unavoidable in distributed systems. Make operations idempotent with unique request IDs, conditional writes (`UPDATE … WHERE version = 7`), and upserts.

## Recap

- CAP: during partitions choose C or A; PACELC: otherwise latency vs. consistency.
- Pick the weakest model the product tolerates, per data type.
- R + W > N for quorum consistency; consensus for coordination.
- Prefer sagas + idempotency over distributed transactions.
