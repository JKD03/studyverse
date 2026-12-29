## Will a month of photos fit on one disk?

Ten thousand people each upload two 3 MB photos per day. That is 60 GB a day, or about 1.8 TB in 30 days, before extra copies.

A quick multiplication exposes a storage limit before you draw the architecture. Keep the units and assumptions visible so you can change one number and try again.

## The basics

**Back-of-the-envelope estimation** means working out rough numbers (requests per second, storage, bandwidth, memory) in a minute or two using simple arithmetic and rounded assumptions. The aim is the right **order of magnitude**, not an exact figure: is this 10 requests per second or 100 000? 10 GB or 10 PB?

Why it matters: the same feature needs completely different designs at different scales. A rough number tells you whether one database is enough, whether you need a cache, a CDN, sharding, or just a bigger machine.

The units you need fluently:

| Unit | Bytes | Rough feel |
|---|---|---|
| KB | 10³ | a short text message with metadata |
| MB | 10⁶ | a photo, a minute of MP3 |
| GB | 10⁹ | a film, RAM in a phone |
| TB | 10¹² | a large disk |
| PB | 10¹⁵ | a big company's photo store |

(Engineers mix 1 000 and 1 024 freely in estimates; the 2.4% difference never changes a design decision.)

## Why estimate

Numbers decide architecture. 50 QPS fits on one server; 500 000 QPS needs sharding, caching and careful hot-key handling. Estimates should be **quick, rounded and explicit about assumptions** — the interviewer cares about reasoning, not decimals.

## Handy constants

| Quantity | Value |
|---|---|
| Seconds per day | ≈ 86 400 ≈ 10⁵ |
| Seconds per year | ≈ 3.15 × 10⁷ |
| 1 million requests/day | ≈ 12 QPS |
| 1 KB × 1 billion | 1 TB |
| Char (ASCII) / int / long | 1 B / 4 B / 8 B |
| UUID | 16 B (36 characters as text) |
| Timestamp | 8 B |
| Typical row with a few columns | 100 B – 1 KB |

### What one machine can roughly do

These are ballpark figures for a single modern server; real numbers depend heavily on the workload, but they tell you when you've outgrown one box.

| Component | Rough capacity |
|---|---|
| Stateless web/app server | thousands to tens of thousands of simple requests/s |
| Relational database (single primary) | thousands to tens of thousands of simple queries/s; writes lower |
| Redis / in-memory cache node | ~100 000+ operations/s |
| Kafka partition | tens of MB/s |
| Memory per server | tens to hundreds of GB |
| Network card | 10–25 Gbit/s ≈ 1–3 GB/s |

If your estimate is far below these, a simple design is enough. If it's near or above, you need to scale that component out.

## Latency intuition (orders of magnitude)

```text
L1 cache reference ............... ~1 ns
Main memory reference ............ ~100 ns
SSD random read .................. ~100 µs
Round trip within a datacenter ... ~0.5 ms
Disk seek (HDD) .................. ~10 ms
Cross-continent round trip ....... ~150 ms
```

Memory is ~1000× faster than SSD; network hops across regions dominate everything else.

Consequences you can say out loud:

- A request that makes **10 sequential calls** inside one datacenter spends ~5 ms just on network round trips; make independent calls in parallel.
- A user in Sydney talking to a server in Virginia pays ~200 ms per round trip before any work happens, so put content near users (CDN, regional deployments).
- Reading 1 MB sequentially from memory takes microseconds; from SSD around a millisecond; from a spinning disk, several milliseconds.

## The core formulas

```text
average QPS  = daily active users × actions per user per day / 86 400 (≈ 10⁵)
peak QPS     = average × peak factor (2–3× for most products, 10× for flash events)
storage/day  = new items per day × size per item
total        = storage/day × retention days × replication factor (usually 3)
bandwidth    = QPS × response size
cache memory = hot fraction of the data (often ~20%) × item size
servers      = peak QPS / QPS one server handles (then add headroom for failures)
```

## A worked example: photo-sharing feed

Assumptions: 50 M DAU, each views the feed 10 times/day and posts 0.2 photos/day; photo 500 KB, metadata 1 KB.

- **Read QPS**: 50 M × 10 / 10⁵ ≈ 5 000 QPS average; peak ×3 ≈ **15 000 QPS**.
- **Write QPS**: 50 M × 0.2 / 10⁵ ≈ **100 QPS** (peak ~300). Read:write ≈ 50:1 → cache-friendly.
- **Storage/day**: 10 M photos × 500 KB = 5 TB/day → ~1.8 PB/year in object storage. Metadata: 10 M × 1 KB = 10 GB/day.
- **Egress bandwidth**: if each feed view loads 10 thumbnails of 50 KB: 5 000 × 10 × 50 KB ≈ 2.5 GB/s → **CDN required**.
- **Cache size**: keeping the hottest 20% of a day's metadata reads in memory is a few GB — fits comfortably in a Redis cluster.

Each number led to a decision: object storage + CDN for media, caching for reads, modest write path.

## A second example: chat messaging

Assumptions: 100 M DAU, 40 messages sent per user per day, average message 200 B including metadata, keep messages 5 years, 3 replicas.

- **Messages/s**: 100 M × 40 / 10⁵ = **40 000/s** average, ~100 000/s peak. That's a lot of small writes: a write-optimised store (wide-column or log-structured) partitioned by conversation.
- **Storage/day**: 4 × 10⁹ messages × 200 B = 800 GB/day → ×365 × 5 years ≈ 1.5 PB → ×3 replicas ≈ **4.4 PB**. Old messages belong in cheaper storage tiers.
- **Connections**: if 20% of DAU are online at peak, that's 20 M open WebSocket connections. At ~50 000–100 000 connections per gateway server, you need a few hundred gateway servers.
- **Fan-out**: group messages multiply deliveries; a 100-member group turns one write into 100 deliveries.

## A third example: read-heavy key lookup (URL shortener)

100 M new links/month, 100:1 read:write, links stored 5 years, 500 B per row.

- Writes: 100 M / (30 × 10⁵) ≈ **35/s**. Reads: ~3 500/s average, ~10 000/s peak.
- Storage: 100 M × 60 months × 500 B = **3 TB** (fits on one large DB, or a few shards for comfort).
- Code length: 62⁷ ≈ 3.5 × 10¹² possible 7-character base62 codes, far more than the 6 × 10⁹ links we'll create. 6 characters (≈ 5.7 × 10¹⁰) would also work.
- Cache: 20% of daily reads' distinct links × 500 B is well under a GB.

## Tips

- Round aggressively: 86 400 → 10⁵.
- Write assumptions on the board so the interviewer can adjust them.
- Always derive **peak**, not just average.
- Convert to a decision: "15 k QPS of reads means a cache in front of the DB."
- Use powers of ten and keep the exponents straight: 10⁸ × 10³ B = 10¹¹ B = 100 GB.
- Sanity-check against the "one machine" table above.

## Going deeper

- **Tail latency adds up**: if one page needs 100 backend calls and each has a 1% chance of being slow, about 63% of page loads hit at least one slow call (1 − 0.99¹⁰⁰). That's why p99 latency matters more than averages in fan-out systems.
- **Little's law**: concurrent requests in flight = arrival rate × average time in system. At 1 000 requests/s with 200 ms each, ~200 are in progress at once, which sizes thread pools and connection pools.
- **Headroom**: run at no more than ~50–70% of capacity so a failed node's traffic, or a spike, doesn't overload the rest.
- **Cost estimates** follow the same arithmetic: storage per GB-month, egress per GB, compute per instance-hour. A design that's technically fine but costs ten times more than needed is a weak design.

## In depth: estimation you can do in your head

### Numbers to memorise

| Quantity | Value |
| --- | --- |
| Seconds per day | ≈ 86 400 ≈ 10⁵ |
| Seconds per month | ≈ 2.6 × 10⁶ |
| 1 million requests/day | ≈ 12 QPS |
| 1 billion requests/day | ≈ 12 000 QPS |
| L1 / RAM / SSD / disk seek | 1 ns / 100 ns / 100 µs / 10 ms |
| Same-datacentre round trip | 0.5 ms |
| Cross-continent round trip | 100–150 ms |
| Read 1 MB from RAM / SSD / network (1 Gbps) | 0.25 ms / 1 ms / 10 ms |
| One server (simple API) | 1 000–10 000 QPS |
| One Postgres primary | ~10 000 simple writes/s |
| One Redis node | ~100 000 ops/s |

### A worked example: photo sharing

- 100 M DAU, each views 50 photos and uploads 0.2 per day.
- Reads: 5 × 10⁹ / 10⁵ ≈ **50 000 QPS** average, ~150 000 peak.
- Uploads: 2 × 10⁷ / 10⁵ ≈ **200 uploads/s**.
- Storage: 2 × 10⁷ photos × 2 MB = **40 TB/day**, ~15 PB/year before replication. That decides object storage plus a CDN, not a database.
- Metadata: 2 × 10⁷ rows/day × 500 B = 10 GB/day: one sharded SQL cluster handles it for years.
- Egress: 50 000 views/s × 200 KB thumbnails = 10 GB/s: only a CDN can serve this.

### How to round

Round aggressively to powers of 10 and say so. Keep one significant figure: "about 50 000 QPS". Estimates exist to pick an *architecture class* (one server, a cluster, a sharded fleet, a CDN), so a factor of 2 rarely matters and a factor of 100 always does.

### Derived quantities interviewers like

- **Servers needed** = peak QPS ÷ per-server QPS, plus headroom (×1.3) and N+1 for failures.
- **Cache size**: cache the hot 20% of daily reads; 20% of 10⁸ items × 1 KB = 20 GB, i.e. a few Redis nodes.
- **Concurrency** (Little's law): in-flight requests = QPS × latency. 10 000 QPS × 200 ms = 2 000 concurrent requests, which sizes thread pools and connection pools.
- **Bandwidth** = QPS × payload size; check ingress and egress separately.
- **Shards** = total data ÷ comfortable size per node (1–2 TB for an OLTP database).

## Common mistakes

- Estimating without stating DAU or per-user actions.
- Forgetting replication factor (×3) in storage.
- Ignoring bandwidth for media-heavy systems.
- Mixing bits and bytes (network speeds are usually quoted in bits: 10 Gbit/s ≈ 1.25 GB/s).
- Producing numbers and then not using them to make any decision.

## Interview tips

- Spend about five minutes here, not twenty.
- Say "let me round to make the arithmetic easy" and do it.
- End each number with what it implies for the design.

## Recap

- DAU × actions / 10⁵ = average QPS; multiply for peak.
- Storage = writes/day × size × retention × replication.
- Know the latency ladder and what one machine can do.
- Turn every number into a design decision.
