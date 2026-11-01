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

## A worked example: photo-sharing feed

Assumptions: 50 M DAU, each views the feed 10 times/day and posts 0.2 photos/day; photo 500 KB, metadata 1 KB.

- **Read QPS**: 50 M × 10 / 10⁵ ≈ 5 000 QPS average; peak ×3 ≈ **15 000 QPS**.
- **Write QPS**: 50 M × 0.2 / 10⁵ ≈ **100 QPS** (peak ~300). Read:write ≈ 50:1 → cache-friendly.
- **Storage/day**: 10 M photos × 500 KB = 5 TB/day → ~1.8 PB/year in object storage. Metadata: 10 M × 1 KB = 10 GB/day.
- **Egress bandwidth**: if each feed view loads 10 thumbnails of 50 KB: 5 000 × 10 × 50 KB ≈ 2.5 GB/s → **CDN required**.
- **Cache size**: keeping the hottest 20% of a day's metadata reads in memory is a few GB — fits comfortably in a Redis cluster.

Each number led to a decision: object storage + CDN for media, caching for reads, modest write path.

## Tips

- Round aggressively: 86 400 → 10⁵.
- Write assumptions on the board so the interviewer can adjust them.
- Always derive **peak**, not just average.
- Convert to a decision: "15 k QPS of reads means a cache in front of the DB."

## Common mistakes

- Estimating without stating DAU or per-user actions.
- Forgetting replication factor (×3) in storage.
- Ignoring bandwidth for media-heavy systems.

## Recap

- DAU × actions / 10⁵ = average QPS; multiply for peak.
- Storage = writes/day × size × retention × replication.
- Turn every number into a design decision.
