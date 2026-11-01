## 1. Requirements

**Functional**: riders request a ride with pickup/drop-off; see fare estimate; nearby drivers receive the request; one driver accepts; live tracking; trip completion and payment; ratings.
**Non-functional**: matching within seconds; location updates every ~4 s from active drivers; a driver is never assigned to two trips; payments exactly-once from the user's perspective.

## 2. Estimates

1 M active drivers × 1 update / 4 s ≈ 250 000 location writes/s — the dominant load. Ride requests: 20 M/day ≈ 230/s (peak ~1 000/s).

## 3. Location service

Updates are frequent and ephemeral: keep the **current** location in memory, not in a relational table.

- Partition the map into cells using **geohash**, a quadtree, or Uber's hexagonal **H3**.
- Store `cell → set of available drivers` in Redis (or Redis GEO commands); a driver's update moves them between cells when needed.
- Persist location history asynchronously (stream to storage) for analytics and disputes.

Finding nearby drivers: look up the rider's cell and neighbouring cells, filter by distance and availability, rank by ETA.

## 4. Matching and the trip state machine

```text
REQUESTED → DRIVER_ASSIGNED → DRIVER_ARRIVED → IN_PROGRESS → COMPLETED
     │              │
     └→ CANCELLED ←─┘
```

1. Matching service selects candidates and offers the trip to the best one (or a few in sequence).
2. Acceptance performs an **atomic conditional update**: `UPDATE drivers SET state='on_trip', trip_id=? WHERE id=? AND state='available'`. Exactly one trip wins; others retry with the next candidate.
3. Trip transitions are validated server-side (no jumping from REQUESTED to COMPLETED).

## 5. Real-time updates

Rider and driver apps hold WebSocket connections. The driver's location updates are forwarded to the rider during the trip (throttled).

## 6. Pricing and payments

Fare estimate from route distance/time and surge multiplier (supply/demand per cell). Payment on completion through a payment service with **idempotency keys** per trip; capture is retried safely. Ledger entries are append-only.

## 7. Data

```text
trips(trip_id, rider_id, driver_id, state, pickup, dropoff, fare, created_at, updated_at)   -- SQL, ACID
drivers(driver_id, state, vehicle, rating)
driver_locations: in-memory geo index; history → event stream → storage
```

## 8. Bottlenecks and failures

Location write volume → in-memory geo index sharded by region/cell; dense cities split into smaller cells. Matching service failure → stateless instances; trip state in the DB. Network drops → clients resend idempotently; server state is authoritative.

## Trade-offs to state

Cell size (precision vs. lookup cost), offering to one driver vs. broadcasting, in-memory location freshness vs. durability.
