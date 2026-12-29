## What if two riders choose the same driver?

Both riders see the same nearby car as available. The map is already out of date by the time one taps Book.

Finding nearby drivers can tolerate some delay. Reserving a driver needs a single decision that only one rider can win.

## 0. What we're building

A ride-hailing platform like Uber, Lyft or Ola: a rider asks for a ride, the system finds a nearby available driver, the driver accepts, both see each other live on a map, and the trip ends with payment and ratings.

What makes it interesting:

- **Location data is huge and constantly changing**: every active driver sends their position every few seconds. That's far more writes than everything else combined.
- **Geospatial queries**: "available drivers within 2 km of this point" must be fast, and ordinary database indexes on latitude and longitude don't do this well.
- **Correctness under concurrency**: two riders must never get the same driver, and a payment must never be charged twice.
- **Real-time updates** to both apps throughout the trip.

### How "find nearby" works

Divide the map into **cells** and give each a short id. Points that are close together usually share a cell, or sit in neighbouring cells, so "nearby" becomes "in my cell or a neighbouring one", which is a fast key lookup instead of a scan over every driver.

| Scheme | Shape | Notes |
|---|---|---|
| Geohash | rectangles; nested by prefix length | simple, string prefixes = containment; edge effects at cell borders |
| Quadtree | squares split recursively where dense | adapts to density (more, smaller cells in cities) |
| S2 (Google) | cells on a sphere, Hilbert curve ids | good coverage of arbitrary regions |
| H3 (Uber) | hexagons at many resolutions | every neighbour is the same distance away; good for supply/demand per area |

## 1. Requirements

**Functional**: riders request a ride with pickup/drop-off; see fare estimate; nearby drivers receive the request; one driver accepts; live tracking; trip completion and payment; ratings.
**Non-functional**: matching within seconds; location updates every ~4 s from active drivers; a driver is never assigned to two trips; payments exactly-once from the user's perspective.

## 2. Estimates

1 M active drivers × 1 update / 4 s ≈ 250 000 location writes/s — the dominant load. Ride requests: 20 M/day ≈ 230/s (peak ~1 000/s).

Implications: the location path needs an in-memory, horizontally partitioned store; the trip path is modest and can use a transactional database. Location history at ~100 B per update is 250 000 × 100 B ≈ 25 MB/s ≈ 2 TB/day, so it goes to a stream and cheap storage, not the trip database.

## 3. Location service

Updates are frequent and ephemeral: keep the **current** location in memory, not in a relational table.

- Partition the map into cells using **geohash**, a quadtree, or Uber's hexagonal **H3**.
- Store `cell → set of available drivers` in Redis (or Redis GEO commands); a driver's update moves them between cells when needed.
- Persist location history asynchronously (stream to storage) for analytics and disputes.

Finding nearby drivers: look up the rider's cell and neighbouring cells, filter by distance and availability, rank by ETA.

```text
driver app ──(every ~4 s, over a persistent connection)──▶ location gateway
   → update driver:{id} = (lat, lng, heading, ts, status)
   → if the driver moved to a new cell: remove from old cell set, add to new one
   → publish to the location stream (history, analytics, live tracking)
```

Partition the location store by **city/region** first (a ride never crosses continents), then by cell. Dense cities use smaller cells, so each cell holds a manageable number of drivers.

**Straight-line distance isn't arrival time**: rank candidates by ETA from a routing service (road network, traffic), not by "as the crow flies". A driver 1 km away across a river may be 15 minutes out.

## 4. Matching and the trip state machine

```text
REQUESTED → DRIVER_ASSIGNED → DRIVER_ARRIVED → IN_PROGRESS → COMPLETED
     │              │
     └→ CANCELLED ←─┘
```

1. Matching service selects candidates and offers the trip to the best one (or a few in sequence).
2. Acceptance performs an **atomic conditional update**: `UPDATE drivers SET state='on_trip', trip_id=? WHERE id=? AND state='available'`. Exactly one trip wins; others retry with the next candidate.
3. Trip transitions are validated server-side (no jumping from REQUESTED to COMPLETED).

### Offering the ride

| Strategy | How | Trade-off |
|---|---|---|
| One at a time | offer to the best driver, wait ~10–15 s, then the next | fair, no conflicts; slower when drivers decline |
| Broadcast to a few | offer to the top 3 simultaneously; first accept wins | faster; the others see "trip taken" |
| Batched matching | collect requests for a second or two, solve an assignment problem over all requests and drivers in the area | better global matches (less total pickup time); slightly delayed |

Whichever you choose, the atomic conditional update is what guarantees a driver can't be double-booked: the database, not the matching logic, is the final arbiter.

**Driver offline mid-offer**: the offer times out and moves on. **Rider cancels mid-match**: the trip moves to CANCELLED, and any accept arriving afterwards fails the conditional update.

## 5. Real-time updates

Rider and driver apps hold WebSocket connections. The driver's location updates are forwarded to the rider during the trip (throttled).

The trip service subscribes to the assigned driver's location stream and pushes positions to the rider's connection every few seconds. On reconnect, apps fetch the trip's current state by id, so a dropped connection never leaves the app confused. Push notifications cover the app being in the background ("Your driver has arrived").

## 6. Pricing and payments

Fare estimate from route distance/time and surge multiplier (supply/demand per cell). Payment on completion through a payment service with **idempotency keys** per trip; capture is retried safely. Ledger entries are append-only.

- **Surge pricing**: a background job computes demand (requests) and supply (available drivers) per H3 cell every minute or so and sets a multiplier; the estimate shown to the rider is locked in for a few minutes so the price doesn't change under them.
- **Payment flow**: authorise (hold) the estimated amount when the trip starts; capture the final fare on completion; refund or adjust if needed. The payment provider call uses the trip id as an idempotency key, so a retried capture can't charge twice.
- **Ledger**: every money movement is an immutable entry (rider debit, driver credit, platform fee); balances are sums of entries, which makes audits and corrections possible.

## 7. Data

```text
trips(trip_id, rider_id, driver_id, state, pickup, dropoff, fare, created_at, updated_at)   -- SQL, ACID
drivers(driver_id, state, vehicle, rating)
driver_locations: in-memory geo index; history → event stream → storage
```

Trips are sharded by city or by trip id; each trip's state transitions are single-row conditional updates (`WHERE state = 'DRIVER_ASSIGNED'`), which makes illegal transitions impossible even with retries and races. Every transition also emits an event (for notifications, analytics and the ledger) through an outbox.

## 8. Bottlenecks and failures

Location write volume → in-memory geo index sharded by region/cell; dense cities split into smaller cells. Matching service failure → stateless instances; trip state in the DB. Network drops → clients resend idempotently; server state is authoritative.

More:

- **Location node failure**: current positions are lost for that shard, but drivers resend every few seconds, so the index rebuilds itself within one update interval.
- **City-level outage**: regions are independent deployments; one city's problem doesn't affect others.
- **Hot spots** (stadium emptying, airport): many requests in a few cells; smaller cells and batched matching help.
- **GPS noise**: snap locations to roads and smooth jumps before showing them or charging by distance.

## 9. Safety and trust (worth a sentence)

Share trip details with contacts, record routes for disputes, detect unusual stops, verify drivers, and rate both sides. These shape requirements (location history retention, audit logs) even if you don't design them fully.

## Trade-offs to state

Cell size (precision vs. lookup cost), offering to one driver vs. broadcasting, in-memory location freshness vs. durability, greedy instant matching vs. batched optimal matching.

## Interview checklist

- Location updates dominate: in-memory geo index partitioned by city and cell.
- Nearby search via cells + neighbours, ranked by ETA.
- A trip state machine with atomic conditional updates (no double booking).
- WebSockets for live tracking; state recoverable on reconnect.
- Idempotent payments, an append-only ledger, and surge per cell.

## In depth: geospatial matching and trip consistency

### Location ingestion

Drivers send GPS every few seconds: with 1 M online drivers that's ~250 000 updates per second. Updates go to a location service that keeps only the latest position in memory, indexed by cell (geohash, Google S2 or Uber's H3 hexagons), sharded by city or region. History is streamed to cheap storage for analytics, ETA models and dispute resolution.

### Finding nearby drivers

Look up the rider's cell and its neighbours (rings of hexagons with H3), filter available drivers with the right vehicle type, then rank candidates by **ETA** from a routing engine (road graph + live traffic), not by straight-line distance. Expand the search radius if too few candidates.

### Matching without double booking

- Offer the trip to the best candidate with a timeout (10–15 s); on decline or timeout, offer to the next.
- Reserve the driver with an atomic compare-and-set on their state (`available → offered:trip_42`), so two riders can't be matched to the same driver.
- At scale, batch matching over short windows (a few seconds) solves an assignment problem across many riders and drivers, improving global wait times over greedy nearest-driver matching.

### Trip state machine

`requested → matched → driver_arriving → in_progress → completed` (plus cancellation states). Persist each transition durably with the expected previous state (optimistic concurrency), emit events for other services (pricing, payments, notifications), and reject invalid transitions. Phones go offline mid-trip, so the server must tolerate gaps and reconcile when the app reconnects.

### Pricing and payments

Surge multipliers come from supply/demand per cell over recent minutes, computed by a stream processor and cached. Fares are quoted upfront, locked at request time, and charged at the end through a payment service with idempotency keys; failed charges retry asynchronously without blocking the rider.

### Reliability

Region-level partitioning limits blast radius; the matching path keeps working if analytics or surge computation are degraded (fall back to the last multiplier). Fraud checks (GPS spoofing via impossible speeds, collusion) run asynchronously with the ability to hold payouts.

