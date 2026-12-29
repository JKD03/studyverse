## Who owns the last parking space?

Two gates see one free space. If each gate both chooses and issues a ticket, two drivers may be sent to the same bay.

Let the lot reserve a space as one operation. Give the ticket a stable link to that reservation so exiting releases exactly the right space.

## The problem in plain words

Design the software for a multi-storey car park. Cars, motorbikes and trucks arrive at an entrance, get a ticket and a spot that fits them, park, and pay by duration when they leave. The software tracks which spots are free, assigns spots, computes fees and shows how many spots of each type are free.

It's the most common LLD question because it exercises every core skill in a small domain: picking classes from nouns, enums vs classes, strategies for rules that change, a clean main flow, and one genuine concurrency problem (two cars must never get the same spot).

### How to run the round

| Time | What to do |
|---|---|
| 0–5 min | clarify requirements; write down assumptions |
| 5–12 min | class diagram: entities, enums, strategies |
| 12–40 min | code the main flow (park, unpark), then fees |
| 40–50 min | tests or a small driver; edge cases |
| 50–60 min | extensions and concurrency discussion |

## Requirements (typical)

- Multiple floors; spot types: compact, regular, large, EV, motorcycle.
- Vehicles: motorcycle, car, van, truck, EV — each fits certain spot types.
- Entry issues a ticket with time and spot; exit computes the fee and frees the spot.
- Display free spots per type per floor.
- Pricing may change (hourly, weekend, EV charging).

Clarify: one entrance or many? Reservations? Payment methods in scope?

Write the agreed scope on the board, for example: "Multiple floors and entrances; no reservations; payment is a stub that always succeeds; fees are hourly, rounded up, with a different rate per vehicle type."

## Core model

```text
ParkingLot ◆── Floor ◆── Spot (id, type, occupant)
Vehicle (plate, type) ── fits ──▶ SpotType
Ticket (id, vehicle, spot, entryTime)
«interface» SpotAllocationStrategy   → NearestFirst, EvPreferred
«interface» PricingStrategy          → HourlyPricing, WeekendPricing
EntryGate, ExitGate → ParkingService
```

### Enums vs classes

`SpotType` and `VehicleType` are **enums**: fixed sets of values with no behaviour that varies per value. Making `Car`, `Truck` and `Motorbike` subclasses adds nothing unless they behave differently; a `Vehicle` with a `type` field is simpler. The rule "which vehicle fits which spot" is data:

```python
from enum import Enum, auto

class SpotType(Enum):
    MOTORCYCLE = auto(); COMPACT = auto(); REGULAR = auto(); LARGE = auto(); EV = auto()

class VehicleType(Enum):
    MOTORCYCLE = auto(); CAR = auto(); VAN = auto(); TRUCK = auto(); EV_CAR = auto()

FITS = {
    VehicleType.MOTORCYCLE: [SpotType.MOTORCYCLE, SpotType.COMPACT, SpotType.REGULAR],
    VehicleType.CAR:        [SpotType.COMPACT, SpotType.REGULAR],
    VehicleType.EV_CAR:     [SpotType.EV, SpotType.REGULAR],
    VehicleType.VAN:        [SpotType.REGULAR, SpotType.LARGE],
    VehicleType.TRUCK:      [SpotType.LARGE],
}
```

The order of each list is a preference (smallest suitable spot first), so big spots aren't wasted on small vehicles.

### Entities

```python
from dataclasses import dataclass, field
import threading

@dataclass(frozen=True)
class Vehicle:
    plate: str
    type: VehicleType

class Spot:
    def __init__(self, spot_id: str, floor: int, type: SpotType):
        self.id, self.floor, self.type = spot_id, floor, type
        self._occupant = None
        self._lock = threading.Lock()

    def try_occupy(self, vehicle) -> bool:
        with self._lock:                  # check-then-act made atomic
            if self._occupant is not None:
                return False
            self._occupant = vehicle
            return True

    def release(self):
        with self._lock:
            self._occupant = None

    @property
    def is_free(self):
        return self._occupant is None

@dataclass(frozen=True)
class Ticket:
    id: str
    vehicle: Vehicle
    spot: Spot
    entry_time: "datetime"
```

## Key flows

**Park**: `ParkingService.park(vehicle)` → allocation strategy finds a compatible free spot → `spot.tryOccupy(vehicle)` (atomic) → create `Ticket`.

**Unpark**: `ParkingService.unpark(ticket)` → `PricingStrategy.fee(ticket, now)` → payment → `spot.release()`.

```python
class ParkingService:
    def __init__(self, lot, allocator, pricing, clock):
        self.lot, self.allocator, self.pricing, self.clock = lot, allocator, pricing, clock
        self.active = {}

    def park(self, vehicle):
        for spot in self.allocator.candidates(self.lot, vehicle):
            if spot.try_occupy(vehicle):          # atomic; retry next candidate if lost the race
                ticket = Ticket(new_id(), vehicle, spot, self.clock.now())
                self.active[ticket.id] = ticket
                return ticket
        raise LotFullError(vehicle.type)

    def unpark(self, ticket_id):
        ticket = self.active.pop(ticket_id)
        fee = self.pricing.fee(ticket, self.clock.now())
        ticket.spot.release()
        return Receipt(ticket, fee)
```

The same service in Java:

```java
public final class ParkingService {
    private final ParkingLot lot;
    private final SpotAllocationStrategy allocator;
    private final PricingStrategy pricing;
    private final Clock clock;
    private final Map<String, Ticket> active = new ConcurrentHashMap<>();

    public ParkingService(ParkingLot lot, SpotAllocationStrategy allocator, PricingStrategy pricing, Clock clock) {
        this.lot = lot; this.allocator = allocator; this.pricing = pricing; this.clock = clock;
    }

    public Ticket park(Vehicle v) {
        for (Spot spot : allocator.candidates(lot, v)) {
            if (spot.tryOccupy(v)) {
                Ticket t = new Ticket(UUID.randomUUID().toString(), v, spot, clock.instant());
                active.put(t.id(), t);
                return t;
            }
        }
        throw new LotFullException(v.type());
    }

    public Receipt unpark(String ticketId) {
        Ticket t = active.remove(ticketId);
        if (t == null) throw new InvalidTicketException(ticketId);
        Money fee = pricing.fee(t, clock.instant());
        t.spot().release();
        return new Receipt(t, fee);
    }
}
```

Why `try_occupy` and a loop instead of "find a free spot, then occupy it": with several entrances, two threads can find the same free spot at the same moment. Making occupation atomic and moving on to the next candidate if you lose the race is the correct, lock-light pattern.

## Strategies

### Spot allocation

```python
class SpotAllocationStrategy(Protocol):
    def candidates(self, lot, vehicle) -> Iterable[Spot]: ...

class NearestFirst:
    """Lowest floor first; within a floor, the smallest suitable spot type."""
    def candidates(self, lot, vehicle):
        for floor in lot.floors:
            for spot_type in FITS[vehicle.type]:
                for spot in floor.free_spots(spot_type):
                    yield spot
```

For large lots, each floor keeps a set (or queue) of free spot ids per type, updated on occupy/release, so finding a candidate is O(1) instead of scanning every spot.

### Pricing

```python
import math

class PricingStrategy(Protocol):
    def fee(self, ticket, exit_time) -> int: ...       # cents

class HourlyPricing:
    RATES = {VehicleType.MOTORCYCLE: 100, VehicleType.CAR: 300, VehicleType.EV_CAR: 300,
             VehicleType.VAN: 500, VehicleType.TRUCK: 800}
    def fee(self, ticket, exit_time):
        hours = max(1, math.ceil((exit_time - ticket.entry_time).total_seconds() / 3600))
        return hours * self.RATES[ticket.vehicle.type]

class WeekendPricing:
    def __init__(self, base, multiplier=1.5):
        self.base, self.multiplier = base, multiplier
    def fee(self, ticket, exit_time):
        fee = self.base.fee(ticket, exit_time)
        return round(fee * self.multiplier) if exit_time.weekday() >= 5 else fee
```

`WeekendPricing` wraps another strategy (a decorator), so rules combine without a class for every combination. Money is in integer cents, never floats.

## Display boards (Observer)

Spots publish "occupied" and "released" events; each floor's display subscribes and keeps a count per type. The display logic never polls spots, and new subscribers (a mobile app, an analytics counter) can be added without touching the spot code.

## Extensibility points

- New vehicle type → add to the `fits` mapping; no changes to allocation code.
- New pricing → new `PricingStrategy`.
- New allocation (e.g., closest to exit) → new `SpotAllocationStrategy`.
- Display boards → observe spot occupancy events.
- Reservations → a `Reservation` that holds a spot for a time window; allocation skips reserved spots.
- Payments → a `PaymentProcessor` interface (cash, card, app) called during unpark; release the spot only after payment succeeds.

## Tests worth writing

- Car can't take a motorcycle spot; motorcycle can take a compact spot if allowed.
- Lot full → `LotFullError`.
- Fee rounds up partial hours; weekend pricing applies.
- 100 threads parking concurrently never double-assign a spot.
- Unparking an unknown or already-used ticket fails cleanly.

Inject a fake clock so fee tests don't depend on real time: park at 10:00, set the clock to 12:01, expect three hours.

## Discussion points

Atomic spot assignment, clock injection for fees, how to persist state (DB with a unique constraint on active spot occupancy), and how gates communicate in a multi-entrance lot.

With persistence: a `parking_sessions(spot_id, vehicle_plate, entry_time, exit_time)` table with a unique index on `spot_id WHERE exit_time IS NULL` makes the database enforce "one active vehicle per spot", even across many gate servers. Lost tickets: look up the active session by plate. Gate hardware failures: the gate retries with the same request id, so a retry can't create a second ticket.

## In depth: a parking lot design walkthrough

### Requirements to confirm

Multiple levels and entry/exit gates; spot types (motorcycle, compact, large, EV, accessible); which vehicles fit which spots; tickets with entry time; fees by duration with configurable rules; payment; a display of free spots per level and type. Out of scope unless asked: reservations, valet, licence-plate recognition.

### Core model

```python
from enum import Enum
import itertools, threading, time

class VehicleType(Enum):
    MOTORCYCLE = 1
    CAR = 2
    TRUCK = 3

class SpotType(Enum):
    SMALL = 1
    COMPACT = 2
    LARGE = 3

FITS = {VehicleType.MOTORCYCLE: [SpotType.SMALL, SpotType.COMPACT, SpotType.LARGE],
        VehicleType.CAR: [SpotType.COMPACT, SpotType.LARGE],
        VehicleType.TRUCK: [SpotType.LARGE]}

class ParkingLot:
    def __init__(self, spots, pricing):
        self._free = {t: [s for s in spots if s.type == t] for t in SpotType}
        self._tickets = {}
        self._ids = itertools.count(1)
        self._pricing = pricing
        self._lock = threading.Lock()

    def park(self, vehicle):
        with self._lock:
            for spot_type in FITS[vehicle.type]:       # smallest fitting spot first
                if self._free[spot_type]:
                    spot = self._free[spot_type].pop()
                    ticket_id = next(self._ids)
                    self._tickets[ticket_id] = (spot, vehicle, time.time())
                    return ticket_id
        raise RuntimeError("lot full for this vehicle type")

    def leave(self, ticket_id):
        with self._lock:
            spot, vehicle, entered = self._tickets.pop(ticket_id)
            self._free[spot.type].append(spot)
        return self._pricing.fee(vehicle, entered, time.time())
```

### Design choices to explain

- **Fit rules in one table** rather than scattered `if`s; adding a vehicle type edits one place.
- **Free-spot pools per type** make allocation O(1); a min-heap keyed by distance to the entrance supports "nearest spot".
- **Pricing as a strategy** (hourly, flat-then-hourly, weekend, EV surcharge as a decorator).
- **Thread safety**: allocation and release are atomic; multiple gates can call `park` concurrently. Per-level locks reduce contention.
- **Observer** for displays: levels publish counts when spots change.
- **Payment** behind an interface, so cash, card and app payments are separate implementations.

### Edge cases

Lost tickets (charge a policy fee, look up by plate), a vehicle leaving without paying, a spot out of service, a full lot (reject at the gate before the barrier opens), and clock changes (store UTC timestamps and use a monotonic clock for durations).

## Common mistakes

- A `Car`/`Truck`/`Motorbike` class hierarchy with no behaviour differences.
- Pricing logic inside `ParkingLot` or `Ticket` (hard to change).
- "Find free spot, then occupy" without atomicity.
- Floats for money; `datetime.now()` called directly inside business logic.
- Spending 20 minutes on the diagram and never running the code.

## Recap

- Enums for types, a data mapping for compatibility.
- Strategies for allocation and pricing; observers for displays.
- Atomic `try_occupy` with fallback to the next candidate.
- Inject the clock; money in integer cents; test the edge cases.
