## The format

You get a problem (parking lot, cab booking, splitwise, snake-and-ladder, in-memory key-value store…) and 60–120 minutes to produce **working, runnable code** that's well structured and extensible. Some companies ask you to extend it live afterwards.

## Time plan for 90 minutes

| Minutes | Activity |
|---|---|
| 0–10 | Requirements: list them, confirm priorities, mark stretch goals |
| 10–20 | Model: entities, relationships, interfaces at the axes of change; a quick class sketch |
| 20–70 | Code the core flow end to end first, then add features in priority order |
| 70–80 | Driver/demo + a few tests |
| 80–90 | Walk through extension points, known limitations |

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

## What interviewers look for

- **It runs** and demonstrates the main flows.
- **Separation of concerns**: no God class; business logic isn't in `main`.
- **Extensibility** at the obvious places (strategies, interfaces).
- **Validation and errors** with meaningful exceptions.
- **Readable names**, small methods.
- Thread-safety awareness where the domain implies concurrency.

## Pitfalls

- Spending 40 minutes on the class diagram.
- Building every feature halfway instead of the core fully.
- Over-engineering: factories of factories, interfaces with one implementation and no reason.
- No demo — the interviewer can't see it work.

## Prepare a skeleton

Before interview season, create a minimal project template in your language with build/test configured, a sample model/service/repository and a test. In the round, you save 10 minutes of setup.

## Recap

- Core flow end to end first; features in priority order.
- Clean layering, strategies at axes of change, in-memory repositories behind interfaces.
- Always finish with a running demo and an extension story.
