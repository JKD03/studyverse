## What if someone calls the lift while it is moving?

A lift heading from floor 1 to 8 receives requests for 4 and 2. Serving requests strictly in arrival order can make it travel past people and double back.

Separate the car’s current motion from the rule for choosing its next stop. Then test the rule with a request ahead and another behind.

## The problem in plain words

Design the control software for a bank of elevators in a building. People press **up/down buttons on a floor** (hall calls) and **floor buttons inside a car** (car calls). The system decides which elevator answers each hall call, in what order each elevator visits its stops, when doors open and close, and what happens in special modes (maintenance, emergency).

It's popular because it's a natural fit for the **State** pattern (an elevator behaves differently when idle, moving or with doors open), the **Strategy** pattern (dispatch and scheduling algorithms are swappable), and it raises real concurrency questions (button presses arrive while elevators move).

Unlike most LLD problems, it's a **simulation**: time advances in steps (or ticks), and each step moves elevators, opens doors, and serves stops. Making time explicit (a `step()` method driven by a clock) is what makes it testable.

## Requirements (typical)

- N elevators, M floors.
- Hall calls (up/down buttons on floors) and car calls (buttons inside an elevator).
- Each elevator has direction, current floor, door state, capacity.
- A controller assigns hall calls to elevators.
- Simulate time steps; emergency stop; maintenance mode.

Clarify: do we model passengers (weight/capacity) or only calls? Can a hall call be reassigned if a better elevator becomes free? What happens to calls when an elevator goes into maintenance? (Reassign them.)

## Core model

```text
ElevatorSystem
 ├── Dispatcher (uses «interface» DispatchStrategy → NearestCar, LookStrategy)
 ├── Elevator ×N (id, currentFloor, direction, state, stops: sorted set)
 │      └── «interface» ElevatorState → Idle, MovingUp, MovingDown, DoorsOpen, Maintenance
 └── Request (floor, direction?, type: HALL | CAR)
```

The request types:

```python
from enum import Enum, auto
from dataclasses import dataclass

class Direction(Enum):
    UP = auto(); DOWN = auto(); IDLE = auto()

class RequestType(Enum):
    HALL = auto(); CAR = auto()

@dataclass(frozen=True)
class Request:
    floor: int
    type: RequestType
    direction: Direction | None = None     # only for hall calls
```

## State pattern for each elevator

| State | on step() | on new stop |
|---|---|---|
| Idle | if stops exist → choose direction → Moving | add stop, start moving |
| MovingUp | move +1; if floor in stops → DoorsOpen | add stop |
| DoorsOpen | after dwell time → remove stop → next state | add stop |
| Maintenance | ignore | reject |

Each state class decides transitions, keeping `Elevator` free of tangled conditionals.

```python
class ElevatorState:
    def step(self, e: "Elevator") -> "ElevatorState": ...
    def add_stop(self, e: "Elevator", floor: int) -> "ElevatorState": ...

class Idle(ElevatorState):
    def step(self, e):
        target = e.next_target()
        if target is None:
            return self
        if target == e.floor:
            return DoorsOpen(dwell=e.dwell_ticks)
        return Moving()

    def add_stop(self, e, floor):
        e.stops.add(floor)
        return self

class Moving(ElevatorState):
    def step(self, e):
        target = e.next_target()
        if target is None:
            return Idle()
        e.floor += 1 if target > e.floor else -1
        return DoorsOpen(dwell=e.dwell_ticks) if e.floor in e.stops else self

    def add_stop(self, e, floor):
        e.stops.add(floor)
        return self

class DoorsOpen(ElevatorState):
    def __init__(self, dwell):
        self.remaining = dwell
    def step(self, e):
        e.stops.discard(e.floor)
        self.remaining -= 1
        return self if self.remaining > 0 else Idle()
    def add_stop(self, e, floor):
        if floor != e.floor:
            e.stops.add(floor)
        else:
            self.remaining += 1            # someone pressed the current floor: hold the doors
        return self

class Maintenance(ElevatorState):
    def step(self, e): return self
    def add_stop(self, e, floor): raise ElevatorUnavailable(e.id)

class Elevator:
    def __init__(self, eid, floor=0, dwell_ticks=2):
        self.id, self.floor, self.dwell_ticks = eid, floor, dwell_ticks
        self.direction, self.stops = Direction.IDLE, set()
        self.state: ElevatorState = Idle()

    def step(self):
        self.state = self.state.step(self)

    def add_stop(self, floor):
        self.state = self.state.add_stop(self, floor)
```

A safety rule like "doors never open while moving" is guaranteed by construction: only `DoorsOpen` represents open doors, and the only way into it is arriving at a stop.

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

Why LOOK and not "nearest stop first": nearest-first (shortest seek time) can bounce between nearby floors forever while someone on the top floor waits; that's **starvation**. LOOK sweeps in one direction, so every stop is reached within one round trip.

| Algorithm | Behaviour | Problem |
|---|---|---|
| FCFS | serve calls in arrival order | lots of wasted travel |
| Nearest first (SSTF) | always go to the closest stop | starvation of far floors |
| SCAN | sweep to the end, reverse | travels to the end even if no stops there |
| LOOK | sweep only as far as the last stop, reverse | the usual choice |

Trace: elevator at floor 3 going up, stops {7, 2, 5}:

```text
3 → 5 (stop) → 7 (stop) → no stops above → reverse → 2 (stop) → idle
```

## Dispatch strategy

Score each elevator for a hall call: distance, whether it's already moving towards the floor in the requested direction, current load. Assign to the lowest score. Make it a strategy so you can swap in a smarter algorithm.

```python
class DispatchStrategy(Protocol):
    def choose(self, elevators, request) -> "Elevator": ...

class NearestSuitable:
    def choose(self, elevators, req):
        def cost(e):
            if isinstance(e.state, Maintenance):
                return float("inf")
            distance = abs(e.floor - req.floor)
            on_the_way = (
                (e.direction == Direction.UP and req.direction == Direction.UP and e.floor <= req.floor) or
                (e.direction == Direction.DOWN and req.direction == Direction.DOWN and e.floor >= req.floor)
            )
            if e.direction == Direction.IDLE or on_the_way:
                return distance
            return distance + 2 * len(e.stops) + 10      # busy elsewhere: penalise
        best = min(elevators, key=cost)
        if cost(best) == float("inf"):
            raise NoElevatorAvailable()
        return best

class Dispatcher:
    def __init__(self, elevators, strategy: DispatchStrategy):
        self.elevators, self.strategy = elevators, strategy

    def hall_call(self, floor, direction):
        e = self.strategy.choose(self.elevators, Request(floor, RequestType.HALL, direction))
        e.add_stop(floor)
        return e.id

    def car_call(self, elevator_id, floor):
        self.elevators[elevator_id].add_stop(floor)     # car calls go to that car

    def tick(self):
        for e in self.elevators:
            e.step()
```

Hall calls are assigned by the dispatcher; car calls always belong to the car they were pressed in. Keeping that distinction explicit in the model avoids a common bug.

## Concurrency

Button presses arrive from many sources while the simulation ticks. Simple, safe options:

- **Single-threaded event loop**: all events (button presses, ticks, sensor signals) go into one queue; one thread processes them in order. No locks in the elevator logic at all. This is how many real controllers are structured.
- **Lock per elevator**: if events are handled on several threads, guard each elevator's `stops` and `state` with its own lock, and never hold two elevator locks at once.

## Special modes

- **Maintenance**: the elevator stops accepting stops; its outstanding hall calls are reassigned by the dispatcher.
- **Emergency / fire service**: all cars return to the ground floor and open doors; hall calls are ignored. That's a system-level mode that overrides each elevator's state.
- **Overload**: if weight exceeds capacity, doors stay open and the car doesn't move.
- **Peak-hour zoning**: morning rush sends idle cars to the lobby; some cars serve only floors 1–20, others 21–40. Both are just different dispatch strategies.

## Tests worth writing

- Single elevator serves 3 → 7 → 2 in LOOK order.
- Hall call is assigned to the nearest idle elevator.
- Doors don't open while moving; maintenance rejects requests.
- A call for the current floor while doors are open extends the dwell instead of creating a stop.
- Reassignment: putting a car into maintenance moves its hall calls to other cars.

Because time is a `tick()`, tests are deterministic: create the system, press buttons, tick N times, assert floors and states.

## Discussion points

Fairness vs. efficiency, starvation of far floors, peak-hour zoning, thread-safety of the request queue, and how a real system handles sensor events asynchronously.

## In depth: an elevator system walkthrough

### Requirements to confirm

Number of elevators and floors; hall calls (up/down buttons per floor) vs car calls (floor buttons inside); capacity; door timing; emergency stop and fire mode; displays. Usually a simulation driven by ticks, not real hardware.

### Components

- `Elevator`: current floor, direction, state (idle, moving, doors open, maintenance), and two sorted sets of stops (up, down).
- `Dispatcher`: assigns hall calls to elevators via a pluggable strategy.
- `Request`: floor, direction (for hall calls), time.
- `Controller`: advances the simulation and feeds requests.

### Scheduling one elevator (LOOK)

```python
import bisect

class Elevator:
    def __init__(self, floor=0):
        self.floor, self.direction = floor, 0       # -1 down, 0 idle, 1 up
        self.up, self.down = [], []                 # sorted stop lists

    def add_stop(self, f):
        target = self.up if f > self.floor or (f == self.floor and self.direction >= 0) else self.down
        if f not in target:
            bisect.insort(target, f)

    def step(self):
        """Move one floor; return the floor if the elevator stops there."""
        if self.direction >= 0 and self.up:
            self.direction = 1
        elif self.down:
            self.direction = -1
        elif self.up:
            self.direction = 1
        else:
            self.direction = 0
            return None
        self.floor += self.direction
        stops = self.up if self.direction == 1 else self.down
        if self.floor in stops:
            stops.remove(self.floor)
            return self.floor
        return None
```

Serve all stops in the current direction, then reverse only if requests remain (LOOK), which avoids starvation of distant floors that pure nearest-first scheduling causes.

### Dispatch strategies

Nearest car already moving toward the caller in the right direction; otherwise nearest idle car; avoid full cars; at peak times, park idle cars at the lobby (up-peak) or spread them out. Make the strategy pluggable so it can change per time of day.

### States and safety

Model elevator states explicitly (state pattern): doors can't open while moving; maintenance cars ignore calls; fire mode recalls all cars to the ground floor and ignores hall calls; emergency stop overrides everything. Inject a clock or tick so behaviour is testable deterministically.

## Common mistakes

- One giant `Elevator.step()` with nested `if state == …` branches.
- Treating hall calls and car calls the same way.
- No explicit notion of time, which makes the design untestable.
- Forgetting to reassign calls when a car goes out of service.

## Recap

- Elevator behaviour by State; scheduling by LOOK; assignment by a Dispatch strategy.
- Hall calls are dispatched; car calls belong to their car.
- Model time as ticks; a single event queue removes most concurrency issues.
- Special modes override normal behaviour at the system level.
