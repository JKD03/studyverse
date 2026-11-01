## Why go asynchronous

A queue lets a producer hand off work and move on. Benefits: smoothing traffic spikes, isolating slow or flaky dependencies, retrying independently, and scaling consumers separately. Cost: eventual consistency and more moving parts.

```text
API ──enqueue──▶ [ queue ] ──▶ worker 1
                             └─▶ worker 2     (scale workers with queue depth)
```

Use async when the user doesn't need the result immediately: sending email, transcoding video, updating feeds, analytics.

## Queues vs. logs

| | Message queue (SQS, RabbitMQ) | Log/stream (Kafka, Kinesis) |
|---|---|---|
| Consumption | message deleted after ack | messages retained; consumers track offsets |
| Replay | no | yes, by resetting offsets |
| Ordering | best-effort or FIFO queues | per partition |
| Fan-out | one consumer per message (or pub/sub topics) | many consumer groups read the same log |

**Kafka model**: a topic has partitions; each partition is an ordered, append-only log. Within a **consumer group**, each partition is read by one consumer — parallelism is bounded by partition count. Choose the **partition key** (e.g., `order_id`) to keep related events ordered.

## Delivery semantics

- **At-most-once**: may lose messages, never duplicates.
- **At-least-once**: never loses (with acks and retries), may duplicate — the common default.
- **Exactly-once**: achievable within some systems (Kafka transactions) but end-to-end effectively means at-least-once + **idempotent consumers**.

Idempotent consumer pattern: record processed message IDs (or use a natural unique key with an upsert) so reprocessing has no extra effect.

## Retries and dead letters

- Retry with **exponential backoff and jitter**.
- After N failures move the message to a **dead-letter queue** for inspection and replay.
- Distinguish transient failures (timeouts → retry) from permanent ones (validation → DLQ immediately).

## Back-pressure

If producers outpace consumers, queue depth grows. Monitor lag, autoscale consumers, and if necessary shed load or rate-limit producers rather than letting latency grow unbounded.

## Transactional outbox

Writing to the database and publishing an event can't be atomic across two systems. Write the event into an `outbox` table in the same DB transaction; a relay publishes outbox rows to the queue. This avoids "saved but never published" bugs.

## Recap

- Queues decouple, smooth spikes and isolate failures.
- Kafka orders within a partition; pick keys carefully.
- At-least-once + idempotent consumers + DLQ is the practical recipe.
