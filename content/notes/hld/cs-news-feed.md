## Why does following a celebrity change the design?

A post from a friend reaches twenty feeds. A celebrity’s post might require ten million writes at once. Building every feed only on demand creates a different delay when readers arrive.

Compare doing the work at posting time with doing it at reading time. The number of followers helps decide where to pay that cost.

## 0. What we're building

A news feed is the scrolling home screen of a social app: posts from people and pages you follow, newest or most relevant first. Twitter/X's home timeline, Instagram's feed, LinkedIn's feed and Facebook's News Feed are all versions of it.

The core difficulty is the shape of the data. Each user follows hundreds of accounts, and each account has many followers, some with tens of millions. Building a feed means combining posts from many authors, for hundreds of millions of readers, many times a day, fast. There are two fundamental ways to do it:

```text
Fan-out on read (pull):   when I open the app, fetch recent posts from everyone I follow and merge them.
Fan-out on write (push):  when someone posts, copy the post id into every follower's precomputed feed.
```

Pull makes posting cheap and reading expensive; push does the opposite. The whole design is about choosing between them, and mixing them.

## 1. Requirements

**Functional**: users post (text/images); follow others; view a home feed of followed users' posts in (roughly) reverse-chronological or ranked order; paginate.
**Non-functional**: feed loads < 300 ms p99; new posts visible to followers within seconds (eventual consistency is fine); handles celebrity accounts.

Out of scope unless asked: comments, likes and notifications (they interact with the feed but are separate systems), ads insertion, content moderation details.

## 2. Estimates

200 M DAU × 10 feed loads/day ≈ 23 000 feed reads/s (peak ~70 000). Posts: 200 M × 0.5/day ≈ 1 200 posts/s. Average 200 followers, but some accounts have 50 M.

What follows:

- **Fan-out on write cost**: 1 200 posts/s × 200 followers ≈ 240 000 feed inserts/s on average, fine for a Redis cluster. But one post by a 50 M-follower account is 50 M inserts by itself.
- **Read cost**: 70 000 feed reads/s at peak must be fast, so they should come from memory.
- **Feed cache size**: 200 M users × 500 post ids × ~16 B ≈ 1.6 TB if everyone had a cached feed. Caching only active users (and fewer ids) keeps it to a manageable cluster.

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

- `posts` is partitioned by `post_id` (or `author_id` for "a user's own posts" pages), with post ids that are time-sortable.
- `follows` is needed in both directions: "whom do I follow?" (for pull) and "who follows me?" (for push), so store two tables or two indexes.
- The feed cache stores **only ids and scores**. Post bodies, author names and counts are fetched separately (hydration), so editing a post doesn't require updating millions of feeds.

## 5. Fan-out strategies

| Strategy | Write path | Read path | Problem |
|---|---|---|---|
| **Fan-out on write** (push) | insert post id into every follower's feed cache | read one list — fast | celebrities = millions of writes per post |
| **Fan-out on read** (pull) | write post once | merge recent posts from all followees at read time | slow reads for users following many accounts |
| **Hybrid** | push for normal authors; skip celebrities | read cached feed + merge recent celebrity posts | more logic, best of both |

The hybrid is the standard answer. Define "celebrity" by follower count (e.g., > 100 k).

Reading in the hybrid model:

```text
1. Read the user's precomputed feed (ids pushed by normal accounts).
2. Look up which celebrities the user follows (usually a short list) and fetch their recent post ids
   (each celebrity's recent posts are cached once and shared by all readers).
3. Merge the two lists by score, take the first page.
```

## 6. Architecture

```text
post service → posts DB
          └──▶ queue → fan-out workers → follower feed caches (sorted sets)
feed service: read feed cache + pull celebrity posts → hydrate (post bodies, authors) from caches → rank → page
media → object storage + CDN
```

Hydration fetches post bodies and author profiles in **batches** from caches to avoid N+1 lookups.

### The write path, step by step

1. Client uploads media first (pre-signed URL to object storage) and gets media ids.
2. `POST /posts` stores the post and returns immediately.
3. The post service publishes `post_created` to a queue.
4. Fan-out workers page through the author's followers (in batches of a few thousand), skipping inactive users, and `ZADD` the post id into each follower's feed sorted set, trimming each set to its last ~500 entries.
5. For celebrity authors, skip step 4; just add the post to the author's own "recent posts" cache.

### The read path, step by step

1. Feed service reads the first page of ids from the user's sorted set (plus celebrity merge).
2. Hydrate in bulk: `MGET` post objects, author profiles, like counts, and "have I liked this?" from caches; fall back to databases on misses.
3. Filter out deleted posts, blocked or muted authors, and content the user shouldn't see.
4. Rank (or keep chronological), build the response and an opaque cursor.

## 7. Ranking (briefly)

Start with reverse-chronological. Ranked feeds score candidates with features like recency, affinity with the author, engagement and content type. Score offline or with a lightweight online model; store the score in the sorted set.

A typical ranked pipeline has stages:

```text
candidate generation (a few thousand: followed posts + some recommended)
  → lightweight scoring (cheap model, cut to a few hundred)
  → heavy ranking (richer model with many features)
  → re-ranking rules (diversity: not five posts in a row from one author; freshness; ads slots)
```

## 8. Pagination

Use a cursor = last `(score, post_id)` seen. Offset pagination breaks as new posts arrive.

"New posts since you last looked" is the opposite direction: the client sends the score of the top item it has, and the server returns anything above it (shown as a "12 new posts" banner rather than shifting what the user is reading).

## 9. Following and unfollowing

- **Follow**: add the edge; optionally backfill the followee's recent posts into the follower's feed so the new follow is visible immediately.
- **Unfollow**: remove the edge; filter that author's posts at read time (cheap), and let them age out of the cached feed rather than scanning to delete them.

## 10. Bottlenecks and failures

Fan-out backlog during spikes → queue absorbs; feeds become slightly stale. Inactive users → don't fan out to users inactive for 30 days; rebuild on next login. Deleted posts → filter at hydration time.

More:

- **Feed cache loss** (a Redis node dies): rebuild that user's feed on demand by pulling from followees, which is slower but correct. The cache is derived data.
- **Hot posts** (a viral post hydrated by millions): cache the post object with replication, or in-process near-caches on feed servers.
- **Like and view counts**: high-write counters; aggregate asynchronously and accept slightly stale numbers.
- **Celebrity threshold changes**: an account that crosses the threshold just stops being fanned out; readers start pulling it.

## Trade-offs to state

Write amplification vs. read latency; freshness vs. cost; chronological vs. ranked; storing ids vs. full posts in feeds (smaller, easier to edit vs. one more lookup).

## Interview checklist

- Numbers showing why pure push and pure pull both fail at scale.
- The hybrid: push for normal accounts, pull for celebrities.
- Feeds store ids; hydrate in batches from caches.
- Cursor pagination by score.
- Inactive users, deletes, blocks and cache rebuilds handled.

## In depth: fan-out, ranking and freshness

### Fan-out strategies in numbers

Suppose the average user has 200 followers and posts once a day, but some accounts have 50 million followers.

- **Push (fan-out on write)**: each post writes 200 feed entries on average. Reads are a single list fetch. A celebrity post means 50 M writes, which takes minutes and floods storage.
- **Pull (fan-out on read)**: reading the feed merges recent posts from every followed account (hundreds of queries). Writes are free; reads are expensive.
- **Hybrid**: push for normal accounts; for accounts above a follower threshold, skip fan-out and merge their recent posts at read time. Also skip fan-out to inactive users and build their feeds when they return.

### Feed storage

Store per-user feeds as capped lists of post IDs (e.g. 500 most recent) in Redis sorted sets or a wide-column store. Hydrate post bodies, authors and counters from separate caches in batch. Deleted or hidden posts are filtered at hydration time.

### Ranking pipeline

1. **Candidate generation**: pushed IDs + pulled celebrity posts + recommendations (a few thousand).
2. **Filtering**: blocked users, seen posts, policy violations.
3. **Scoring**: a lightweight model first, then a heavier model on the top few hundred, using features such as affinity with the author, recency, engagement velocity and content type.
4. **Diversity and business rules**: don't show five posts from one author in a row; insert ads.

Precompute features offline where possible and keep the online path under its latency budget (e.g. 200 ms p99).

### Pagination and freshness

Rank a page set once and paginate it with a cursor so users don't see duplicates or jumps; re-rank on pull-to-refresh. A "new posts" banner polls a cheap count instead of refetching the feed.

### Counters

Like and view counts are high-write, low-precision data: increment sharded counters or buffer increments in memory and flush periodically. Show approximate numbers ("1.2 M").

