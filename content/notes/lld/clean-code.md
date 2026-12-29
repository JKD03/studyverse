## What does a call like charge(50, true, false) mean?

A reviewer has to open the function to learn which flag enables a refund. Swapping the flags still looks valid.

Name the choices where they are used and keep each function focused on one decision. The next reader can check intent against behaviour directly.

## The basics

**Clean code** is code that another engineer (or you, in six months) can read, understand and change safely without needing the author to explain it. It isn't about style preferences; it's about cost. Most of a codebase's lifetime is spent being read and modified, so code that's easy to read is cheaper to own.

Clean code tends to have these properties:

| Property | What it looks like |
|---|---|
| Readable | names say what things are and do; the main path is easy to follow |
| Small units | functions and classes that each do one thing |
| Explicit | dependencies are passed in; nothing relies on hidden global state |
| Predictable | no surprising side effects; errors are specific and handled deliberately |
| Tested | behaviour is pinned down by tests, so changes are safe |
| Consistent | one way of doing each thing across the codebase |

In LLD and machine-coding interviews, clean code is a large part of what's assessed: two solutions that both "work" are judged on how easy they are to understand and extend.

## Readability first

Code is read far more often than written. In a machine-coding round, readable code is also faster to debug under time pressure.

- **Names reveal intent**: `remainingCapacity`, not `rc`; `findAvailableSpot()`, not `process()`.
- **Small functions** that do one thing at one level of abstraction.
- **Guard clauses** instead of nested `if`s:

```python
def checkout(cart, user):
    if not cart.items:
        raise EmptyCartError()
    if not user.is_verified:
        raise UnverifiedUserError(user.id)
    total = pricing.total(cart)
    return payments.charge(user, total)
```

```java
Receipt checkout(Cart cart, User user) {
    if (cart.isEmpty()) throw new EmptyCartException();
    if (!user.isVerified()) throw new UnverifiedUserException(user.id());
    Money total = pricing.total(cart);
    return payments.charge(user, total);
}
```

```cpp
Receipt checkout(const Cart& cart, const User& user) {
    if (cart.empty()) throw EmptyCartError{};
    if (!user.isVerified()) throw UnverifiedUserError{user.id()};
    Money total = pricing_.total(cart);
    return payments_.charge(user, total);
}
```

Compare the nested version, where the happy path drifts right and the error cases are far from their conditions:

```python
def checkout(cart, user):
    if cart.items:
        if user.is_verified:
            total = pricing.total(cart)
            return payments.charge(user, total)
        else:
            raise UnverifiedUserError(user.id)
    else:
        raise EmptyCartError()
```

- **No magic numbers**: `MAX_SPOTS_PER_FLOOR = 50`.
- **Comments explain why**, not what.

### Naming guidelines

| Kind | Guideline | Good | Weak |
|---|---|---|---|
| Classes | nouns for things | `ParkingTicket`, `SpotAllocator` | `Data`, `Manager`, `Helper` |
| Methods | verbs for actions | `allocateSpot()`, `calculateFare()` | `doIt()`, `handle()` |
| Booleans | read as a question | `isAvailable`, `hasExpired` | `flag`, `status2` |
| Collections | plural | `freeSpots` | `list1` |
| Units | include them | `timeoutMs`, `priceCents` | `timeout`, `price` |

A name that needs a comment to explain it is a name worth changing.

### One level of abstraction per function

```python
def issue_invoice(order):                 # reads like a summary
    invoice = build_invoice(order)
    pdf = render(invoice)
    store(pdf)
    notify_customer(order.customer, pdf)
```

Each called function hides its details. Mixing high-level steps with byte-level string formatting in one function forces readers to switch levels constantly.

## Functions

- **Few parameters**: three or more often means a missing object (`create_booking(user, room, start, end, guests)` → `create_booking(user, BookingRequest(...))`).
- **No boolean flag arguments**: `render(doc, True)` hides meaning; split into `render_draft(doc)` and `render_final(doc)`, or use a named enum.
- **Command–query separation**: a function either changes state (command) or returns information (query), not both. `get_next_id()` that also increments a counter surprises callers.
- **No hidden side effects**: a function called `validate` shouldn't also save to the database.

## Error handling

- **Fail fast** at boundaries: validate inputs and reject bad states immediately with specific errors.
- **Exceptions** for exceptional conditions; **result types** (`Optional`, `Result`, `Either`) when absence/failure is an expected outcome the caller must handle.
- Don't swallow exceptions; if you catch, add context or handle meaningfully.
- Define domain errors (`SpotUnavailableError`) rather than throwing generic `RuntimeException`.
- Keep error handling separate from the happy path where possible.

```python
# Swallowed: the bug is now invisible
try:
    charge(card, amount)
except Exception:
    pass

# Handled with intent and context
try:
    charge(card, amount)
except CardDeclined as e:
    raise PaymentFailed(order_id=order.id, reason=e.code) from e
```

Choosing between an empty result and an exception, shown in Java:

```java
Optional<Spot> findFreeSpot(VehicleType type);     // absence is normal → Optional

Spot reserve(SpotId id) {                          // absence is a bug or a race → exception
    Spot s = spots.get(id);
    if (s == null) throw new UnknownSpotException(id);
    if (!s.isFree()) throw new SpotUnavailableException(id);
    return s.reserve();
}
```

Return empty collections, not `null`, so callers can always iterate.

## Extensibility without over-engineering

1. Identify **axes of change** from the requirements ("pricing may change", "new vehicle types").
2. Put an interface or strategy at exactly those axes.
3. Keep everything else concrete and simple.

YAGNI (you aren't gonna need it) balances OCP. An interface with one implementation and no testing benefit is noise.

**DRY** (don't repeat yourself) means each piece of *knowledge* lives in one place, not that similar-looking code must always be merged. Two functions that look alike today but change for different reasons should stay separate; merging them couples unrelated features ("the wrong abstraction is worse than duplication").

## Maintainability habits

- Immutability by default (`final`, frozen dataclasses, `const`).
- Pure functions for calculations — trivial to test.
- Consistent formatting (let a formatter decide).
- Keep public APIs small; hide helpers.
- Delete dead code; version control remembers it.
- Keep related things together (a feature's model, service and tests near each other).

## Code smells to recognise

| Smell | Symptom | Usual fix |
|---|---|---|
| Long method | scrolling to read one function | extract functions |
| Large class | many unrelated fields and methods | split by responsibility |
| Long parameter list | 4+ parameters | introduce a parameter object |
| Primitive obsession | strings and ints for money, ids, emails | small value types (`Money`, `Email`) |
| Feature envy | a method uses another object's data more than its own | move the method |
| Switch on type | the same `if kind ==` in several places | polymorphism / strategy |
| Shotgun surgery | one change edits many files | gather the responsibility in one place |
| Data clumps | the same three fields always travel together | make them a class |

Refactoring (see the SWE track) is the disciplined way to remove these: small steps, with tests passing after each one.

## Testing as part of clean code

Tests are documentation that can't go out of date. Good unit tests are fast, deterministic, test behaviour rather than internals, and have descriptive names:

```python
def test_parking_fails_when_no_spot_of_that_type_is_free():
    lot = ParkingLot(floors=[Floor(spots=[Spot(SpotType.CAR)])])
    lot.park(Car("A"))
    with pytest.raises(NoSpotAvailable):
        lot.park(Car("B"))
```

Code that is hard to test (needs a database, a clock, the network) is usually telling you its dependencies should be injected.

## Machine-coding checklist

- Compiles and runs with a small `main`/driver demonstrating the flow.
- Clear package/module structure (models, services, strategies).
- Input validation and meaningful errors.
- A handful of unit tests for core logic and an edge case.
- A short note on how to extend it.

A typical structure:

```text
parking/
  model/       Vehicle, Spot, Ticket, enums
  strategy/    PricingStrategy, SpotAllocationStrategy (+ implementations)
  service/     ParkingLot (orchestrates), TicketService
  exception/   NoSpotAvailable, InvalidTicket
  Main         a short demo of the main flow
tests/         core logic + one edge case each
```

## In depth: readable, robust, extensible code

### Functions

- Do one thing at one level of abstraction; extract the rest into named helpers.
- Prefer few parameters; group related ones into a value object.
- Avoid flag arguments (`render(True)`); write two functions.
- Return early on invalid input (guard clauses) to keep the happy path unindented.
- Command–query separation: a function either changes state or returns information, not both.

### Errors

- Validate at the boundary and fail fast with a clear message; inside the domain, assume valid data.
- Raise specific exceptions (`InsufficientFunds`, `SeatAlreadyBooked`), not generic ones.
- Never swallow exceptions; if you catch, either recover, translate with context, or re-raise.
- Clean up resources with `with` / try-with-resources / `defer`.
- Make illegal states unrepresentable with types (an `Email` value object can't hold an invalid string).

```python
class SeatUnavailable(Exception):
    def __init__(self, show_id, seat):
        super().__init__(f"seat {seat} for show {show_id} is already booked")
        self.show_id, self.seat = show_id, seat

def book(show, seat, user):
    if seat not in show.seats:
        raise ValueError(f"unknown seat {seat}")
    if show.booked.get(seat):
        raise SeatUnavailable(show.id, seat)
    show.booked[seat] = user
```

### Naming

Names should reveal intent and use the domain's language (`overdue_loans`, not `list2`). Booleans read as predicates (`is_active`, `has_expired`). Avoid abbreviations except universal ones (`id`, `url`).

### Extensibility without speculation

Make the code easy to change where change is likely and simple everywhere else. Put variation behind interfaces (strategy, plugins, configuration) when a second case is real or clearly coming. YAGNI and the rule of three keep you from building frameworks for one use.

### Smells to fix in review

Long functions, large classes, duplicated logic that drifts apart, primitive obsession, feature envy (a method using another class's data more than its own), shotgun surgery (one change touches many files), long parameter lists, comments explaining confusing code instead of fixing it, and dead code.

## Common mistakes

- Clever one-liners that save a line and cost a minute of reading.
- Comments that repeat the code (`i += 1  # increment i`) or have gone stale.
- Catch-all exception handlers that hide bugs.
- Premature abstraction, and premature optimisation.
- Inconsistent naming for the same concept (`user`, `customer`, `client` for one thing).

## Interview tips

- Write the happy path cleanly first, then add validation with guard clauses.
- Name things carefully as you go; renaming later under time pressure rarely happens.
- Leave two minutes to tidy names and remove debug prints.

## Recap

- Intention-revealing names, small functions, guard clauses.
- Fail fast; specific domain errors; never swallow exceptions.
- Extensibility only along real axes of change; DRY knowledge, not just text.
- Tests and small, injected dependencies keep code safe to change.
