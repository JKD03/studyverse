## The test pyramid

```text
        /\        few end-to-end tests (real browser/app, slow, brittle)
       /  \
      /----\      some integration tests (real DB, HTTP, queues)
     /      \
    /--------\    many unit tests (pure logic, milliseconds)
```

Invert it and you get a slow, flaky suite nobody trusts.

## What makes a good unit test

- **Fast and deterministic**: no network, no real clock, no randomness without a seed.
- **Tests behaviour through a public interface**, not private implementation details.
- **One reason to fail**, clearly named: `test_withdraw_rejects_amount_above_balance`.
- **Arrange–Act–Assert** structure.

```python
def test_bucket_rejects_after_capacity():
    clock = FakeClock(now=0)                         # arrange
    limiter = TokenBucket(capacity=2, rate=1, clock=clock)
    results = [limiter.allow("k") for _ in range(3)] # act
    assert results == [True, True, False]            # assert
```

## Test doubles

| Double | What it does | Use for |
|---|---|---|
| Fake | working lightweight implementation (in-memory repo) | most collaborators |
| Stub | returns canned answers | simple queries |
| Mock | verifies interactions (was `send` called?) | side effects at boundaries (email, payments) |
| Spy | records calls on a real object | occasional verification |

Over-mocking couples tests to implementation: refactors break tests without breaking behaviour. Prefer fakes and assert on outcomes.

## Integration tests

Test the seams with real infrastructure: repository against a real PostgreSQL (Testcontainers, or an embedded/in-process Postgres), HTTP handlers through the framework's test client, message consumers against a real broker. Reset state between tests (transactions rolled back, truncation, unique IDs per test).

## TDD in brief

Red → green → refactor: write a failing test, make it pass minimally, then clean up. Useful for well-specified logic and bug fixes (write the failing regression test first).

## Coverage

A diagnostic, not a goal. 100% line coverage can still miss edge cases; focus on **business rules, boundaries and error paths**. Mutation testing measures whether tests actually detect changes.

## Flaky tests

Quarantine and fix quickly — common causes: shared state, order dependence, sleeps instead of waiting on conditions, real time, real network.

## Recap

- Many fast unit tests, some integration tests, few E2E.
- Test behaviour; prefer fakes; mock only at boundaries.
- Coverage is a hint; flakiness is a bug.
