## Requirements (typical)

- Multiple floors; spot types: compact, regular, large, EV, motorcycle.
- Vehicles: motorcycle, car, van, truck, EV — each fits certain spot types.
- Entry issues a ticket with time and spot; exit computes the fee and frees the spot.
- Display free spots per type per floor.
- Pricing may change (hourly, weekend, EV charging).

Clarify: one entrance or many? Reservations? Payment methods in scope?

## Core model

```text
ParkingLot ◆── Floor ◆── Spot (id, type, occupant)
Vehicle (plate, type) ── fits ──▶ SpotType
Ticket (id, vehicle, spot, entryTime)
«interface» SpotAllocationStrategy   → NearestFirst, EvPreferred
«interface» PricingStrategy          → HourlyPricing, WeekendPricing
EntryGate, ExitGate → ParkingService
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

## Extensibility points

- New vehicle type → add to the `fits` mapping; no changes to allocation code.
- New pricing → new `PricingStrategy`.
- New allocation (e.g., closest to exit) → new `SpotAllocationStrategy`.
- Display boards → observe spot occupancy events.

## Tests worth writing

- Car can't take a motorcycle spot; motorcycle can take a compact spot if allowed.
- Lot full → `LotFullError`.
- Fee rounds up partial hours; weekend pricing applies.
- 100 threads parking concurrently never double-assign a spot.

## Discussion points

Atomic spot assignment, clock injection for fees, how to persist state (DB with a unique constraint on active spot occupancy), and how gates communicate in a multi-entrance lot.
