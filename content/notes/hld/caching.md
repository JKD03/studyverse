## Why query the database a thousand times for the same page?

Every visitor to a match sees the same score. Rebuilding the scoreboard for each refresh ties up the database and adds a round trip.

Reuse a recent answer. Now decide how many seconds of delay fans can tolerate and what should happen when a goal is scored.

## The basics

A **cache** is a small, fast store that keeps copies of data you're likely to need again, so you don't have to fetch or compute it from the slow, authoritative source (the database, a remote service, disk) every time.

It works because real access patterns are skewed: a small fraction of items gets most of the requests (the front page, popular products, today's posts, the logged-in user's profile). Keep those few items in memory and most requests never reach the database.

```text
without a cache:   app → database (5–20 ms, limited throughput)
with a cache:      app → Redis (≈ 0.5 ms)  → only on a miss: database
```

Vocabulary:

- **Hit**: the item was in the cache. **Miss**: it wasn't, so you went to the source.
- **Hit ratio** = hits / (hits + misses). At a 95% hit ratio, the database sees only 5% of reads.
- **TTL** (time to live): how long an entry stays before it expires.
- **Eviction**: removing entries when the cache is full.
- **Invalidation**: removing or updating entries because the source data changed.

The price of caching is **staleness**: the copy can be out of date. Every caching decision is a decision about how stale is acceptable, for how long, for which data.

## Where caches live

Browser → CDN edge → reverse proxy → application (in-process) → distributed cache (Redis/Memcached) → database buffer pool. Each layer trades freshness for speed.

| Layer | Example | Shared across users? | Typical content |
|---|---|---|---|
| Browser | HTTP cache, `localStorage` | no | static assets, API responses with `Cache-Control` |
| CDN | Cloudflare, CloudFront | yes | images, video, JS/CSS, public pages |
| Reverse proxy | NGINX, Varnish | yes | rendered pages, API responses |
| In-process | a dictionary / Caffeine / Guava in each server | no (per server) | config, very hot small objects |
| Distributed | Redis, Memcached | yes | sessions, query results, computed objects |
| Database | buffer pool, query cache | yes | pages and index blocks |

In-process caches are the fastest (no network) but each server holds its own copy, which wastes memory and makes invalidation harder. A distributed cache is one shared copy over the network.

## Strategies

| Strategy | How it works | Good for | Risk |
|---|---|---|---|
| **Cache-aside** (lazy loading) | app reads cache; on miss reads DB and fills cache | most read-heavy apps | stale data until TTL/invalidation |
| **Read-through** | cache library loads from DB on miss | simpler app code | same as cache-aside |
| **Write-through** | write cache and DB synchronously | read-after-write consistency | slower writes |
| **Write-back** (write-behind) | write cache, flush to DB later | write-heavy counters | data loss if cache dies |
| **Write-around** | write DB only; cache filled on read | write-once, read-rarely data | first read is a miss |

```python
def get_user(user_id):
    key = f"user:{user_id}"
    cached = redis.get(key)
    if cached:
        return deserialize(cached)
    user = db.fetch_user(user_id)
    redis.set(key, serialize(user), ex=300 + random.randint(0, 60))   # TTL with jitter
    return user

def update_user(user_id, fields):
    db.update_user(user_id, fields)
    redis.delete(f"user:{user_id}")          # invalidate after the write commits
```

## What to cache

- **Hot, read-mostly data**: profiles, product pages, configuration, feature flags.
- **Expensive results**: aggregated counts, rendered HTML, search results, ML predictions.
- **Session and rate-limit state**: short-lived, high-throughput, naturally key-value.

Avoid caching data that changes on almost every read, data that must be exactly current (account balances at the moment of payment), or huge objects that evict everything else.

**Cache key design**: include everything the value depends on (`feed:user:42:page:1:lang:en`), keep keys short, and put a version prefix in them (`v3:user:42`) so a format change can't serve old-format data.

## Eviction

LRU (most common), LFU (keeps popular items), TTL-based expiry. Size the cache for the **working set**, not the whole dataset — often a small fraction of keys serve most traffic.

| Policy | Evicts | Strength | Weakness |
|---|---|---|---|
| LRU | least recently used | adapts to changing popularity | a one-off scan can flush hot items |
| LFU | least frequently used | keeps consistently popular items | slow to adapt; needs decay |
| TTL | expired entries | bounds staleness | doesn't manage memory by itself |
| Random | a random entry | cheap, surprisingly decent | unpredictable |

Redis lets you choose per instance (`allkeys-lru`, `allkeys-lfu`, `volatile-ttl`, …). Modern caches use variants like W-TinyLFU that combine recency and frequency.

## Invalidation — the hard part

- Prefer **delete on write** over updating the cache (avoids races that leave stale values).
- Use short TTLs as a safety net.
- For strict freshness, version keys (`user:42:v7`) or use change-data-capture to invalidate.

**Why delete instead of update**: two concurrent writers can update the database in one order and the cache in the other, leaving the cache permanently wrong. Deleting means the next reader reloads whatever the database holds.

**The remaining race** (cache-aside): reader A misses and reads the old value from the DB; writer B updates the DB and deletes the key; A then writes its old value into the cache. Mitigations: short TTLs, delayed double-delete (delete again a moment after the write), or versioned values that refuse to overwrite a newer version.

**Change data capture**: a process tails the database's change log and deletes affected cache keys. The application can't forget to invalidate, and every writer (including batch jobs and migrations) is covered.

## Failure modes

- **Stampede / thundering herd**: a hot key expires and thousands of requests hit the DB. Fix: request coalescing (single-flight), a short lock, early probabilistic refresh, jittered TTLs.
- **Penetration**: repeated lookups for keys that don't exist. Fix: cache negative results briefly, Bloom filters.
- **Avalanche**: many keys expire together or the cache cluster fails. Fix: jitter, replicas, circuit breakers.
- **Hot keys**: one key overwhelms one shard. Fix: local in-process caches, key replication.

Single-flight in a sentence: when many requests miss on the same key at once, only the first loads it; the rest wait for that result instead of all querying the database.

**Cold start**: after a cache restart, the hit ratio is zero and the database takes the full load. Warm critical keys before taking traffic, or bring cache nodes back gradually.

## Distributed cache design

- **Partitioning**: keys are spread across nodes with consistent hashing, so adding a node moves only a fraction of keys.
- **Replication**: a replica per shard keeps the cache available if a node dies (Redis primary/replica, Redis Cluster).
- **Persistence**: Redis can snapshot or log to disk, but treat the cache as disposable; the database is the source of truth.
- **Data structures**: Redis offers more than strings (hashes, sorted sets for leaderboards, sets, streams, HyperLogLog for approximate counts), which makes it useful beyond caching.
- **Memcached vs Redis**: Memcached is a simple, multithreaded, pure cache; Redis adds data structures, replication, persistence and scripting.

## CDNs

CDNs cache content at edge locations near users. Ideal for static assets, images, video segments and cacheable API responses. Control with `Cache-Control` headers, versioned asset URLs (`app.3f9a.js`), and purge APIs. Personalised or rapidly changing data usually shouldn't be edge-cached.

- **Pull CDN**: the edge fetches from your origin on the first miss, then caches. Simple; first request in each region is slow.
- **Push CDN**: you upload content ahead of time. Good for large, predictable assets (video releases).
- **Versioned URLs** make invalidation trivial: a new deploy references `app.7c21.js`, so the old file can be cached forever (`max-age=31536000, immutable`).
- **Origin shield**: an extra caching layer between edges and origin so a global miss hits your servers once, not once per edge.

## Measuring a cache

Track hit ratio (overall and per key prefix), latency (p50/p99), eviction rate, memory use, and the database load the cache is absorbing. A falling hit ratio after a deploy usually means a key format changed.

## Going deeper

- **Write-back for counters**: increment in Redis (`INCR`) and flush aggregates to the database every few seconds; you accept losing a few seconds of counts on a crash.
- **Near caches** (an in-process cache in front of Redis) cut network hops for ultra-hot keys; invalidate them with pub/sub messages or keep their TTL very short.
- **Probabilistic early expiration**: each reader refreshes a key slightly before its TTL with a probability that rises as expiry approaches, so refreshes spread out instead of stampeding.
- **Cache consistency in multi-region setups**: each region has its own cache; invalidations must be broadcast, or regions accept short, bounded staleness.

## In depth: consistency, stampedes and sizing

### Invalidation strategies, ranked by safety

1. **Short TTL only**: simplest; staleness bounded by the TTL.
2. **Delete on write** (cache-aside): update the DB, then delete the key; the next read refills. A race remains: a reader can read the old value from a lagging replica and write it back after your delete. **Delayed double delete** (delete again after a second) or versioned values close most of it.
3. **Write-through**: write the cache and DB together; reads are fresh but writes are slower and the cache may hold data nobody reads.
4. **CDC-driven invalidation**: a consumer of the DB's change log deletes or updates keys, so every write path is covered, including ones that bypass the app (scripts, migrations).

Facebook's Memcache paper adds **leases**: a miss hands out a token, and only the holder of a fresh token may fill the key, which prevents both stale sets and stampedes.

### Stampedes and hot keys

- **Request coalescing** (single-flight): concurrent misses for one key wait on one recomputation.
- **Probabilistic early expiration**: refresh a key slightly before it expires, with probability rising as expiry approaches, so refreshes are spread out.
- **Stale-while-revalidate**: serve the old value while one request refreshes it in the background.
- **Jitter TTLs** so keys created together don't expire together.
- **Hot keys**: replicate the key under several names (`key#1..8`) or keep a small in-process cache on each app server for the hottest items.

### Penetration and avalanche

- **Cache penetration**: lookups for keys that don't exist always miss and hit the DB. Cache negative results briefly or check a Bloom filter first.
- **Cache avalanche**: the cache cluster restarts or many keys expire together and the DB is overwhelmed. Warm the cache before taking traffic, rate-limit refills, and keep the DB protected with load shedding.

### Eviction policies

LRU suits recency-heavy workloads; LFU (or W-TinyLFU, used by Caffeine) handles skewed popularity better and resists one-off scans that would flush an LRU cache. Redis approximates LRU/LFU by sampling keys. Always set `maxmemory` and a policy, or the cache will fail writes when full.

### Sizing

Working set × object size × overhead (Redis uses roughly 50–100 bytes of overhead per key). Measure the hit-ratio curve: past a point, doubling memory adds little. A 90% → 99% improvement cuts database reads 10×, which is often worth far more than the memory.

## Common mistakes

- Caching without an invalidation plan ("we'll just use a TTL" for data that must be fresh).
- Updating the cache on write instead of deleting it, and racing.
- Identical TTLs for millions of keys created together.
- Treating the cache as durable storage.
- Caching personalised responses in a shared cache or CDN (one user sees another's data).

## Interview tips

- Say which data is cached, with which strategy, what TTL, and how it's invalidated.
- Quote the read:write ratio from your estimate to justify the cache.
- Mention stampede protection for hot keys; it's a common follow-up.

## Recap

- Cache-aside + TTL + delete-on-write is the default.
- Size for the working set; LRU or LFU for eviction.
- Plan for stampedes, penetration, avalanches and hot keys.
- CDNs move static and cacheable content to the edge.
