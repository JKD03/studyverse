## Why should uploading a video take ten minutes?

The file arrives in three seconds, then converting it for phones takes ten minutes. Keeping the upload request open forces the browser to wait and risks repeating the work after a timeout.

Save the file, record a job and return its ID. A worker can do the slow conversion later while the viewer checks its status.

## The basics

A **message queue** is a buffer between two parts of a system. One side (the **producer**) puts messages in; the other side (the **consumer**) takes them out and processes them, in its own time.

A restaurant is a good picture: the waiter (producer) clips order tickets onto a rail (queue) and goes back to the tables; the cooks (consumers) take tickets off the rail as fast as they can. The waiter never waits for food to be cooked, and if a rush comes in, tickets pile up on the rail instead of the waiter blocking.

Synchronous vs asynchronous:

```text
synchronous:   user → API → send email (2 s) → resize image (5 s) → respond      (user waits 7 s)
asynchronous:  user → API → enqueue 2 jobs → respond (50 ms)
                              workers pick up the jobs and finish them in the background
```

Terms:

- **Message**: a small record describing work or an event (`{"type": "order_placed", "order_id": 42}`).
- **Acknowledge (ack)**: the consumer tells the queue it finished a message, so it can be removed.
- **Topic**: a named stream of messages that several consumers can subscribe to.
- **Consumer group**: a set of consumers sharing the work of one subscription.

## Why go asynchronous

A queue lets a producer hand off work and move on. Benefits: smoothing traffic spikes, isolating slow or flaky dependencies, retrying independently, and scaling consumers separately. Cost: eventual consistency and more moving parts.

```text
API ──enqueue──▶ [ queue ] ──▶ worker 1
                             └─▶ worker 2     (scale workers with queue depth)
```

Use async when the user doesn't need the result immediately: sending email, transcoding video, updating feeds, analytics.

| Benefit | Example |
|---|---|
| Faster responses | the checkout returns once the order is saved; receipt emails go out later |
| Absorb spikes | a flash sale queues 50 000 orders/s that workers process at 5 000/s |
| Isolate failures | the email provider is down; messages wait and retry, checkout keeps working |
| Fan-out | one `order_placed` event feeds billing, shipping, analytics and recommendations |
| Independent scaling | add video-transcoding workers without touching the API servers |

When *not* to use a queue: when the caller needs the answer to continue (fetching a user's profile to render a page), or when the added complexity outweighs a work item that takes a few milliseconds.

## Two messaging patterns

- **Point-to-point (work queue)**: each message is processed by **one** consumer. Good for jobs: "resize this image".
- **Publish/subscribe**: each message goes to **every** subscribed group. Good for events: "an order was placed" (billing, email and analytics each get a copy).

```text
work queue:   producer → [ q ] → one of {w1, w2, w3}
pub/sub:      producer → topic → billing group, email group, analytics group (each gets every event)
```

## Queues vs. logs

| | Message queue (SQS, RabbitMQ) | Log/stream (Kafka, Kinesis) |
|---|---|---|
| Consumption | message deleted after ack | messages retained; consumers track offsets |
| Replay | no | yes, by resetting offsets |
| Ordering | best-effort or FIFO queues | per partition |
| Fan-out | one consumer per message (or pub/sub topics) | many consumer groups read the same log |

**Kafka model**: a topic has partitions; each partition is an ordered, append-only log. Within a **consumer group**, each partition is read by one consumer — parallelism is bounded by partition count. Choose the **partition key** (e.g., `order_id`) to keep related events ordered.

```text
topic "orders", 3 partitions, key = order_id
partition 0: [o7-created, o7-paid, o7-shipped, o4-created …]   ← all o7 events in order
partition 1: [o2-created, o2-paid …]
partition 2: [o9-created …]

consumer group "billing": c1 ← p0, c2 ← p1, c3 ← p2   (a 4th consumer would sit idle)
consumer group "analytics": reads the same partitions independently, at its own offsets
```

Because messages stay in the log for a retention period (days, or forever with compaction), a new consumer can read history from the start, and a buggy consumer can be fixed and replayed from yesterday's offset.

| Choose a queue (SQS, RabbitMQ) when… | Choose a log (Kafka, Kinesis, Pulsar) when… |
|---|---|
| jobs are independent tasks | events are facts many systems need |
| you want per-message retries and delays | you need replay or reprocessing |
| ordering doesn't matter much | ordering per key matters |
| throughput is moderate | throughput is very high (MB/s per partition) |

## Delivery semantics

- **At-most-once**: may lose messages, never duplicates.
- **At-least-once**: never loses (with acks and retries), may duplicate — the common default.
- **Exactly-once**: achievable within some systems (Kafka transactions) but end-to-end effectively means at-least-once + **idempotent consumers**.

Idempotent consumer pattern: record processed message IDs (or use a natural unique key with an upsert) so reprocessing has no extra effect.

Why duplicates are unavoidable: a consumer can finish the work and crash *before* its ack reaches the queue. The queue, seeing no ack, redelivers. Only the consumer can make the second delivery harmless.

```sql
-- idempotent "charge for order" consumer
INSERT INTO processed_messages (message_id) VALUES ($1);   -- unique; fails on a duplicate
UPDATE accounts SET balance = balance - $2 WHERE id = $3;
-- both in one transaction: either both happen, or neither
```

**Visibility timeout** (SQS) / **ack deadline**: when a consumer receives a message, it's hidden from others for a while; if the consumer doesn't ack in time, the message reappears. Set it longer than the normal processing time.

## Ordering

- Global ordering across everything doesn't scale (one partition = one consumer).
- Per-key ordering is usually what you actually need: all events for one order, one user, one conversation. Partition by that key.
- Retries can reorder: if message 1 fails and is retried after message 2 succeeded, they're processed out of order. Either block the key until 1 succeeds, or make handlers tolerate it (use version numbers, ignore older updates).

## Retries and dead letters

- Retry with **exponential backoff and jitter**.
- After N failures move the message to a **dead-letter queue** for inspection and replay.
- Distinguish transient failures (timeouts → retry) from permanent ones (validation → DLQ immediately).

```text
attempt 1 fails → wait ~1 s (± jitter)
attempt 2 fails → wait ~2 s
attempt 3 fails → wait ~4 s
…
attempt 6 fails → move to DLQ, alert a human
```

A **poison message** (one that always crashes the consumer) without a DLQ blocks a partition forever or burns CPU retrying. Always have one.

## Back-pressure

If producers outpace consumers, queue depth grows. Monitor lag, autoscale consumers, and if necessary shed load or rate-limit producers rather than letting latency grow unbounded.

Signals to watch: queue depth / consumer lag (messages or seconds behind), age of the oldest message, processing time per message, error and DLQ rates. Autoscale workers on lag, not on CPU.

## Transactional outbox

Writing to the database and publishing an event can't be atomic across two systems. Write the event into an `outbox` table in the same DB transaction; a relay publishes outbox rows to the queue. This avoids "saved but never published" bugs.

```text
BEGIN;
  INSERT INTO orders (...);
  INSERT INTO outbox (event_type, payload) VALUES ('order_placed', '{...}');
COMMIT;

relay (poller or CDC on the outbox table): publish each new outbox row → mark it sent
```

The relay may publish a row twice (crash after publish, before marking sent), which is fine because consumers are idempotent.

## Sagas: multi-step workflows without distributed transactions

An order touches payments, inventory and shipping, each with its own database. A **saga** runs the steps as a sequence of local transactions connected by messages; if a step fails, earlier steps are undone by **compensating actions** (refund the payment, release the stock).

- **Choreography**: each service reacts to the previous service's event. Simple for short flows; hard to see the whole process.
- **Orchestration**: a coordinator tells each service what to do next and tracks state. Easier to reason about and monitor for longer flows.

## Going deeper

- **Delayed and scheduled messages** implement reminders and retries ("try again in 10 minutes").
- **Log compaction** keeps only the latest message per key, turning a topic into a durable changelog of current state.
- **Stream processing** (Kafka Streams, Flink) computes rolling aggregates, joins and windows over event streams continuously, e.g. "orders per minute per region".
- **Priority queues**: separate queues per priority with more workers on the urgent one are simpler and more predictable than true priority ordering.

## In depth: delivery semantics and stream processing

### What the broker can and can't promise

- **At-most-once**: acknowledge before processing; crashes lose messages.
- **At-least-once**: acknowledge after processing; crashes cause redelivery and duplicates. This is the practical default.
- **Exactly-once** end to end needs the processing result and the consumer's position to commit **atomically**: Kafka transactions (consume-transform-produce), or writing results and the offset in the same database transaction, or idempotent writes keyed by message ID.

### Ordering and parallelism

Kafka orders messages only within a partition, and a partition is consumed by one consumer in a group. Choose the key so that messages that must stay in order (all events for one order ID) share a partition, and use enough partitions for parallelism. A single slow message blocks its partition; for independent tasks, a work queue (SQS, RabbitMQ) with competing consumers parallelises better.

### Retries without poisoning the pipeline

- Retry transient failures with backoff, then move the message to a **retry topic** with a delay, and finally to a **dead-letter queue** with the error attached.
- Alert on DLQ growth and provide a replay tool.
- Make handlers idempotent: dedupe by message ID in a table with a unique constraint, or design operations as upserts.

### The outbox pattern

Writing to the database and publishing to the broker are two systems; if the app crashes between them, they diverge. Instead, insert the event into an `outbox` table **in the same transaction** as the business change, and have a relay (or CDC) publish outbox rows and mark them sent. Consumers still need to dedupe, because the relay can publish twice.

### Backpressure and lag

Monitor **consumer lag** (messages or seconds behind). Scale consumers up to the partition count, batch writes downstream, and make producers block or shed load when queues are full instead of growing them without bound.

### Streams beyond queues

Stream processors (Kafka Streams, Flink) keep state (counts, joins, windows) and handle **event time vs processing time**: late events are assigned to the window they belong to, up to a watermark. Log compaction keeps the latest value per key, turning a topic into a replayable table.

## Common mistakes

- Assuming exactly-once delivery and writing non-idempotent consumers.
- No dead-letter queue, so one bad message blocks progress.
- Too few partitions to scale consumers later (partition count is hard to increase without reshuffling keys).
- Using a queue for request/response work where the caller waits anyway.
- Publishing an event and writing the database separately, without an outbox.

## Interview tips

- Say what goes on the queue, who consumes it, and what happens on failure.
- State the delivery guarantee you assume ("at-least-once, consumers dedupe on order id").
- Mention the partition key whenever ordering matters.

## Recap

- Queues decouple, smooth spikes and isolate failures.
- Work queues hand each job to one worker; pub/sub gives each group every event.
- Kafka orders within a partition; pick keys carefully.
- At-least-once + idempotent consumers + DLQ is the practical recipe; the outbox makes publishing reliable.
