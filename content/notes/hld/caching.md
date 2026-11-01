## Where caches live

Browser → CDN edge → reverse proxy → application (in-process) → distributed cache (Redis/Memcached) → database buffer pool. Each layer trades freshness for speed.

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

## Eviction

LRU (most common), LFU (keeps popular items), TTL-based expiry. Size the cache for the **working set**, not the whole dataset — often a small fraction of keys serve most traffic.

## Invalidation — the hard part

- Prefer **delete on write** over updating the cache (avoids races that leave stale values).
- Use short TTLs as a safety net.
- For strict freshness, version keys (`user:42:v7`) or use change-data-capture to invalidate.

## Failure modes

- **Stampede / thundering herd**: a hot key expires and thousands of requests hit the DB. Fix: request coalescing (single-flight), a short lock, early probabilistic refresh, jittered TTLs.
- **Penetration**: repeated lookups for keys that don't exist. Fix: cache negative results briefly, Bloom filters.
- **Avalanche**: many keys expire together or the cache cluster fails. Fix: jitter, replicas, circuit breakers.
- **Hot keys**: one key overwhelms one shard. Fix: local in-process caches, key replication.

## CDNs

CDNs cache content at edge locations near users. Ideal for static assets, images, video segments and cacheable API responses. Control with `Cache-Control` headers, versioned asset URLs (`app.3f9a.js`), and purge APIs. Personalised or rapidly changing data usually shouldn't be edge-cached.

## Recap

- Cache-aside + TTL + delete-on-write is the default.
- Plan for stampedes, penetration and hot keys.
- CDNs move static and cacheable content to the edge.
