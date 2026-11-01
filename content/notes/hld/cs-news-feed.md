## 1. Requirements

**Functional**: users post (text/images); follow others; view a home feed of followed users' posts in (roughly) reverse-chronological or ranked order; paginate.
**Non-functional**: feed loads < 300 ms p99; new posts visible to followers within seconds (eventual consistency is fine); handles celebrity accounts.

## 2. Estimates

200 M DAU × 10 feed loads/day ≈ 23 000 feed reads/s (peak ~70 000). Posts: 200 M × 0.5/day ≈ 1 200 posts/s. Average 200 followers, but some accounts have 50 M.

## 3. API

```http
POST /v1/posts                       { "text": "...", "mediaIds": [...] }
GET  /v1/feed?cursor=<opaque>&limit=20
POST /v1/users/{id}/follow
```

## 4. Data

```text
posts(post_id, author_id, created_at, body, media)      -- source of truth
follows(follower_id, followee_id)                        -- both directions indexed
feed_cache: user_id → list of (post_id, score)           -- Redis sorted set, last ~500 items
```

## 5. Fan-out strategies

| Strategy | Write path | Read path | Problem |
|---|---|---|---|
| **Fan-out on write** (push) | insert post id into every follower's feed cache | read one list — fast | celebrities = millions of writes per post |
| **Fan-out on read** (pull) | write post once | merge recent posts from all followees at read time | slow reads for users following many accounts |
| **Hybrid** | push for normal authors; skip celebrities | read cached feed + merge recent celebrity posts | more logic, best of both |

The hybrid is the standard answer. Define "celebrity" by follower count (e.g., > 100 k).

## 6. Architecture

```text
post service → posts DB
          └──▶ queue → fan-out workers → follower feed caches (sorted sets)
feed service: read feed cache + pull celebrity posts → hydrate (post bodies, authors) from caches → rank → page
media → object storage + CDN
```

Hydration fetches post bodies and author profiles in **batches** from caches to avoid N+1 lookups.

## 7. Ranking (briefly)

Start with reverse-chronological. Ranked feeds score candidates with features like recency, affinity with the author, engagement and content type. Score offline or with a lightweight online model; store the score in the sorted set.

## 8. Pagination

Use a cursor = last `(score, post_id)` seen. Offset pagination breaks as new posts arrive.

## 9. Bottlenecks and failures

Fan-out backlog during spikes → queue absorbs; feeds become slightly stale. Inactive users → don't fan out to users inactive for 30 days; rebuild on next login. Deleted posts → filter at hydration time.

## Trade-offs to state

Write amplification vs. read latency; freshness vs. cost; chronological vs. ranked.
