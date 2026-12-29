## What can you demonstrate when the timer rings?

A parking app with a detailed class diagram but no working entry or exit leaves the main behaviour untested.

Implement one vehicle entering, paying and leaving. Use that path to decide which boundaries matter before adding more vehicle types.

## The basics

A **machine-coding round** asks you to build a small but complete program in 60–120 minutes: a parking lot system, a Splitwise clone, a snake-and-ladder game, an in-memory key-value store, a cab-booking backend. Unlike a DSA round, the hard part isn't the algorithm. It's producing **working, well-structured, extensible code** under time pressure, often followed by the interviewer asking you to add a feature live.

It sits between the LLD and coding rounds:

| Round | Mostly tests | Output |
|---|---|---|
| DSA coding | algorithms, problem solving | one function, 20–40 lines |
| LLD / object design | modelling, patterns, discussion | class diagram, some code |
| **Machine coding** | modelling **and** implementation **and** time management | a runnable mini-project, 300–800 lines |

Companies that use it (common in Indian product companies and some startups) want evidence that you write code the way you would at work: clean separation, sensible abstractions, validation, a demo, and maybe tests.

## The format

You get a problem (parking lot, cab booking, splitwise, snake-and-ladder, in-memory key-value store…) and 60–120 minutes to produce **working, runnable code** that's well structured and extensible. Some companies ask you to extend it live afterwards.

Typical rules: your own IDE and language; no external libraries beyond the standard library (sometimes a test framework); input via a command-line driver or a `main` method, not a UI; in-memory storage only. Ask if any of these are unclear.

## Time plan for 90 minutes

| Minutes | Activity |
|---|---|
| 0–10 | Requirements: list them, confirm priorities, mark stretch goals |
| 10–20 | Model: entities, relationships, interfaces at the axes of change; a quick class sketch |
| 20–70 | Code the core flow end to end first, then add features in priority order |
| 70–80 | Driver/demo + a few tests |
| 80–90 | Walk through extension points, known limitations |

### Requirements, written down

For "design an in-memory key-value store with TTL", the first ten minutes might produce:

```text
Must:
  1. put(key, value, ttl_seconds?) / get(key) / delete(key)
  2. expired keys behave as missing
  3. thread-safe for concurrent callers
Should:
  4. keys(prefix) listing
  5. transactions: begin / commit / rollback (nested?)  ← ask
Could:
  6. persistence snapshot to disk
  7. eviction when over a max size (LRU)
Assumptions: string keys and values; single process; time from an injected clock.
```

Prioritising out loud is itself part of the evaluation: it shows you'll deliver the important things first under pressure.

## Structure that scales

```text
src/
  models/        # entities and value objects (immutable where possible)
  services/      # business logic
  strategies/    # pluggable rules (pricing, allocation, splitting)
  repositories/  # in-memory implementations behind interfaces
  exceptions/
  Main / app     # demo driver
tests/
```

In-memory storage is fine — behind a `Repository` interface so a database could replace it.

### A worked skeleton: snake and ladder

```python
from dataclasses import dataclass, field
from typing import Protocol
import random

class Dice(Protocol):
    def roll(self) -> int: ...

class RandomDice:
    def __init__(self, count=1, rng=None):
        self.count, self.rng = count, rng or random.Random()   # inject a seeded Random for repeatable runs
    def roll(self):
        return sum(self.rng.randint(1, 6) for _ in range(self.count))

class FixedDice:                             # for tests and the demo: deterministic rolls
    def __init__(self, rolls): self.rolls = iter(rolls)
    def roll(self): return next(self.rolls)

@dataclass
class Board:
    size: int
    jumps: dict[int, int]                    # snakes (head → tail) and ladders (bottom → top)

    def __post_init__(self):
        for start, end in self.jumps.items():
            if not (1 < start < self.size and 1 <= end <= self.size):
                raise ValueError(f"jump {start}->{end} is off the board")

    def resolve(self, position: int) -> int:
        while position in self.jumps:        # chained jumps
            position = self.jumps[position]
        return position

@dataclass
class Player:
    name: str
    position: int = 0

class Game:
    def __init__(self, board: Board, players: list[Player], dice: Dice):
        if len(players) < 2:
            raise ValueError("need at least two players")
        self.board, self.players, self.dice = board, players, dice
        self.turn, self.winner = 0, None

    def play_turn(self) -> str:
        if self.winner:
            raise RuntimeError("game over")
        p = self.players[self.turn % len(self.players)]
        roll = self.dice.roll()
        target = p.position + roll
        if target <= self.board.size:        # overshooting the last square wastes the turn
            p.position = self.board.resolve(target)
        if p.position == self.board.size:
            self.winner = p
        self.turn += 1
        return f"{p.name} rolled {roll} and moved to {p.position}"

if __name__ == "__main__":
    board = Board(100, {14: 4, 17: 7, 3: 22, 5: 8, 99: 2})
    game = Game(board, [Player("Ana"), Player("Ben")], RandomDice())
    while not game.winner:
        print(game.play_turn())
    print(f"{game.winner.name} wins!")
```

Things this shows an interviewer: an injectable `Dice` (testable, and "two dice" or "crooked dice" are new classes, not edits); validation at construction; a clear rule for overshooting; chained jumps; a runnable demo; and the game loop isn't in `main`.

Likely live extensions, and why the design absorbs them:

| Extension | Change |
|---|---|
| Two dice | `RandomDice(count=2)` |
| A crooked die that only rolls even numbers | a new `Dice` implementation |
| Multiple winners (play until one remains) | a different end condition in `Game` |
| A cell that grants an extra turn | add `bonus_cells` to `Board` and one check in `play_turn` |

## What interviewers look for

- **It runs** and demonstrates the main flows.
- **Separation of concerns**: no God class; business logic isn't in `main`.
- **Extensibility** at the obvious places (strategies, interfaces).
- **Validation and errors** with meaningful exceptions.
- **Readable names**, small methods.
- Thread-safety awareness where the domain implies concurrency.

A typical scoring sheet looks like: working code (30%), design and modularity (30%), extensibility (15%), code quality and readability (15%), edge cases and validation (10%). Note how much weight sits on structure, not just on "it works".

## Pitfalls

- Spending 40 minutes on the class diagram.
- Building every feature halfway instead of the core fully.
- Over-engineering: factories of factories, interfaces with one implementation and no reason.
- No demo — the interviewer can't see it work.

More:

- **Printing from business logic**: return results from services; only the driver prints.
- **Hard-coding** rules that the problem says will vary (pricing, split types).
- **Ignoring invalid input**: negative amounts, unknown ids, duplicate registrations.
- **Silent failure**: catching exceptions and continuing, so the demo "works" while doing the wrong thing.
- **Never compiling until the end**: build and run every 10–15 minutes.

## Common problems to practise

| Problem | Key design points |
|---|---|
| Parking lot | spot types and allocation strategy; pricing strategy; atomic spot assignment |
| Splitwise / expense sharing | split strategies with validation; balance netting; integer money |
| Snake and ladder | board validation; dice abstraction; turn rules |
| In-memory key-value store | TTL with an injected clock; transactions with a stack of change sets; thread safety |
| Cab booking | driver matching strategy; trip state machine; pricing |
| Library management | book vs copy; holds queue; fine policies |
| Elevator | state pattern; dispatch strategy; time as ticks |
| Rate limiter | algorithm interface; per-key locking; fake clock tests |
| Food delivery / restaurant ordering | menu, cart, order lifecycle, restaurant and rider assignment |
| Chess / tic-tac-toe | board model, move validation per piece, game state, win detection |

The LLD track's case studies cover several of these in depth.

## Prepare a skeleton

Before interview season, create a minimal project template in your language with build/test configured, a sample model/service/repository and a test. In the round, you save 10 minutes of setup.

Practise end to end: pick a problem, set a 90-minute timer, and build it including a demo. Then review your own code the next day as if you were the interviewer. Doing five problems this way teaches more than reading twenty solutions.

## During the round

- Narrate briefly as you work, especially design decisions ("pricing will be a strategy because the prompt mentions weekend rates").
- Commit or save working states so you can always demo something.
- At around two-thirds of the time, stop adding features and make sure the core runs cleanly with a demo.
- In the final walkthrough, lead with what works, then extension points, then honest known limitations ("not thread-safe yet; I'd add a lock per spot").

## In depth: winning a machine-coding round

### The 90-minute plan

| Minutes | Activity |
| --- | --- |
| 0–10 | Clarify requirements; list must-haves and nice-to-haves; confirm in-memory storage and interface (CLI, methods) |
| 10–25 | Entities, relationships, interfaces; identify extension points and concurrency needs |
| 25–70 | Implement core flows end to end first, then edge cases |
| 70–80 | Demo with a driver script covering main and failure scenarios |
| 80–90 | Explain design, extensibility and what you'd add next |

### What evaluators look for

- **It runs** and covers the core requirements.
- **Separation of concerns**: models, services, repositories, strategies; no 500-line `main`.
- **Extensibility**: a new requirement (new vehicle type, new split type, new pricing rule) is a new class, demonstrated live.
- **Correctness**: validation, clear exceptions, concurrency where shared state exists.
- **Readability**: naming, small methods, consistent style.

### Example skeleton for a booking problem

```python
from dataclasses import dataclass, field
import threading

@dataclass
class Show:
    id: str
    seats: set
    booked: dict = field(default_factory=dict)
    lock: threading.Lock = field(default_factory=threading.Lock, repr=False)

class BookingService:
    def __init__(self, repo, pricing, notifier):
        self.repo, self.pricing, self.notifier = repo, pricing, notifier

    def book(self, user, show_id, seats):
        show = self.repo.get_show(show_id)
        with show.lock:
            unknown = set(seats) - show.seats
            if unknown:
                raise ValueError(f"unknown seats {sorted(unknown)}")
            taken = [s for s in seats if s in show.booked]
            if taken:
                raise RuntimeError(f"seats already booked: {taken}")
            for s in seats:
                show.booked[s] = user
        price = self.pricing.price(show, seats)
        self.notifier.notify(user, f"booked {sorted(seats)} for {price}")
        return price
```

### Common problems to practise

Parking lot, Splitwise, snake and ladder, tic-tac-toe, chess move validation, elevator, library, movie booking, food delivery, rate limiter, logger, LRU cache, file system, cab booking, inventory management, chat room, pub-sub queue.

## Recap

- Core flow end to end first; features in priority order.
- Clean layering, strategies at axes of change, in-memory repositories behind interfaces.
- Inject randomness and time so behaviour is testable and demoable.
- Always finish with a running demo and an extension story.
