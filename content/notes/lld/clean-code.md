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

- **No magic numbers**: `MAX_SPOTS_PER_FLOOR = 50`.
- **Comments explain why**, not what.

## Error handling

- **Fail fast** at boundaries: validate inputs and reject bad states immediately with specific errors.
- **Exceptions** for exceptional conditions; **result types** (`Optional`, `Result`, `Either`) when absence/failure is an expected outcome the caller must handle.
- Don't swallow exceptions; if you catch, add context or handle meaningfully.
- Define domain errors (`SpotUnavailableError`) rather than throwing generic `RuntimeException`.
- Keep error handling separate from the happy path where possible.

## Extensibility without over-engineering

1. Identify **axes of change** from the requirements ("pricing may change", "new vehicle types").
2. Put an interface or strategy at exactly those axes.
3. Keep everything else concrete and simple.

YAGNI (you aren't gonna need it) balances OCP. An interface with one implementation and no testing benefit is noise.

## Maintainability habits

- Immutability by default (`final`, frozen dataclasses, `const`).
- Pure functions for calculations — trivial to test.
- Consistent formatting (let a formatter decide).
- Keep public APIs small; hide helpers.

## Machine-coding checklist

- Compiles and runs with a small `main`/driver demonstrating the flow.
- Clear package/module structure (models, services, strategies).
- Input validation and meaningful errors.
- A handful of unit tests for core logic and an edge case.
- A short note on how to extend it.

## Recap

- Intention-revealing names, small functions, guard clauses.
- Fail fast; specific domain errors; never swallow exceptions.
- Extensibility only along real axes of change.
