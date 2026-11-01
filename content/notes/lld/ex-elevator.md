## Requirements (typical)

- N elevators, M floors.
- Hall calls (up/down buttons on floors) and car calls (buttons inside an elevator).
- Each elevator has direction, current floor, door state, capacity.
- A controller assigns hall calls to elevators.
- Simulate time steps; emergency stop; maintenance mode.

## Core model

```text
ElevatorSystem
 ├── Dispatcher (uses «interface» DispatchStrategy → NearestCar, LookStrategy)
 ├── Elevator ×N (id, currentFloor, direction, state, stops: sorted set)
 │      └── «interface» ElevatorState → Idle, MovingUp, MovingDown, DoorsOpen, Maintenance
 └── Request (floor, direction?, type: HALL | CAR)
```

## State pattern for each elevator

| State | on step() | on new stop |
|---|---|---|
| Idle | if stops exist → choose direction → Moving | add stop, start moving |
| MovingUp | move +1; if floor in stops → DoorsOpen | add stop |
| DoorsOpen | after dwell time → remove stop → next state | add stop |
| Maintenance | ignore | reject |

Each state class decides transitions, keeping `Elevator` free of tangled conditionals.

## LOOK scheduling

Keep serving requests in the current direction until none remain ahead, then reverse. Store stops in two sorted sets (`up_stops`, `down_stops`) or one sorted set plus direction.

```python
class Elevator:
    def next_target(self):
        if self.direction == UP:
            ahead = [f for f in self.stops if f >= self.floor]
            if ahead:
                return min(ahead)
            self.direction = DOWN
        behind = [f for f in self.stops if f <= self.floor]
        if behind:
            return max(behind)
        self.direction = UP if self.stops else IDLE
        return min(self.stops) if self.stops else None
```

## Dispatch strategy

Score each elevator for a hall call: distance, whether it's already moving towards the floor in the requested direction, current load. Assign to the lowest score. Make it a strategy so you can swap in a smarter algorithm.

## Tests worth writing

- Single elevator serves 3 → 7 → 2 in LOOK order.
- Hall call is assigned to the nearest idle elevator.
- Doors don't open while moving; maintenance rejects requests.

## Discussion points

Fairness vs. efficiency, starvation of far floors, peak-hour zoning, thread-safety of the request queue, and how a real system handles sensor events asynchronously.
