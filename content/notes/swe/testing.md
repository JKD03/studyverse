## How do you know a discount applies at exactly 100?

A cart worth 120 passes with either a strict or inclusive comparison. The bug appears only at the threshold.

Try 99, 100 and 101 and write down the expected totals first. These cases make the boundary visible and catch an accidental rule change later.

## The basics

**Automated tests** are code that checks other code. A test runs a piece of your program with known inputs and asserts that the result is what it should be. Run hundreds of them in seconds after every change, and you find out immediately when something breaks, instead of hearing about it from users.

Tests give you three things:

1. **Confidence to change code.** Refactoring, upgrading libraries and adding features are safe when tests would catch regressions.
2. **Documentation that can't go stale.** A test named `test_refund_rejected_after_30_days` states a business rule and proves it holds.
3. **Better design.** Code that's hard to test (needs a real database, the real clock, the network) usually has tangled dependencies; making it testable untangles it.

Vocabulary:

| Term | Meaning |
|---|---|
| Unit test | tests one small piece (a function, a class) in isolation, in milliseconds |
| Integration test | tests several pieces together, often with real infrastructure (database, HTTP) |
| End-to-end (E2E) test | drives the whole system like a user (a real browser clicking through) |
| Regression test | a test added for a bug so it can never silently return |
| Assertion | the check: `assert total == 120` |
| Fixture | setup shared by tests: sample data, a fresh database, a configured object |
| Test runner | the tool that finds and runs tests: pytest, JUnit, Vitest, GoogleTest |

## The test pyramid

```text
        /\        few end-to-end tests (real browser/app, slow, brittle)
       /  \
      /----\      some integration tests (real DB, HTTP, queues)
     /      \
    /--------\    many unit tests (pure logic, milliseconds)
```

Invert it and you get a slow, flaky suite nobody trusts.

Why: E2E tests are valuable (they test what users experience) but slow, brittle, and when they fail they don't say *where*. Unit tests are fast and pinpoint failures but can't catch wiring mistakes between components. The pyramid balances the two: lots of cheap, precise tests; a few broad ones on critical journeys (sign up, checkout).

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

```java
@Test
void withdrawRejectsAmountAboveBalance() {
    Account account = new Account(100);                          // arrange
    assertThrows(InsufficientFunds.class, () -> account.withdraw(150));   // act + assert
    assertEquals(100, account.balance());                        // state unchanged
}
```

```cpp
TEST(Account, WithdrawRejectsAmountAboveBalance) {
    Account account(100);
    EXPECT_THROW(account.withdraw(150), InsufficientFunds);
    EXPECT_EQ(account.balance(), 100);
}
```

### What to test

For each unit, think about:

- **The happy path**: normal input gives the expected result.
- **Boundaries**: empty, one element, maximum size, zero, negative, exactly at a limit (30 days vs 31 days).
- **Error paths**: invalid input, missing data, a dependency failing.
- **Invariants**: things that must always hold (shares sum to the total; a balance never goes negative).

**Parametrised tests** cover many cases compactly:

```python
import pytest

@pytest.mark.parametrize("amount, people, expected", [
    (100, 3, [34, 33, 33]),
    (90, 3, [30, 30, 30]),
    (1, 2, [1, 0]),
])
def test_equal_split_sums_to_total(amount, people, expected):
    assert EqualSplit().shares(amount, list(range(people))) == dict(enumerate(expected))
```

**Property-based testing** (Hypothesis, jqwik, fast-check) generates hundreds of random inputs and checks properties ("for any amount and any number of people, the shares sum to the amount"), and shrinks any failing input to a minimal example. It finds edge cases you'd never think to write.

## Test doubles

| Double | What it does | Use for |
|---|---|---|
| Fake | working lightweight implementation (in-memory repo) | most collaborators |
| Stub | returns canned answers | simple queries |
| Mock | verifies interactions (was `send` called?) | side effects at boundaries (email, payments) |
| Spy | records calls on a real object | occasional verification |

Over-mocking couples tests to implementation: refactors break tests without breaking behaviour. Prefer fakes and assert on outcomes.

```python
class InMemoryOrders:                       # a fake: real behaviour, no database
    def __init__(self): self.rows = {}
    def save(self, order): self.rows[order.id] = order
    def by_id(self, oid): return self.rows.get(oid)

def test_place_order_saves_it_and_sends_confirmation():
    orders, mailer = InMemoryOrders(), Mock()
    service = OrderService(orders, mailer, clock=FakeClock(0))
    order = service.place(cart_with(2, "book"))
    assert orders.by_id(order.id).status == "placed"                    # outcome
    mailer.send_confirmation.assert_called_once_with(order.id)          # boundary side effect
```

Doubles are only easy to plug in when dependencies are **injected** (passed in), which is why testability and dependency injection go together (see the LLD composition topic).

## Integration tests

Test the seams with real infrastructure: repository against a real PostgreSQL (Testcontainers, or an embedded/in-process Postgres), HTTP handlers through the framework's test client, message consumers against a real broker. Reset state between tests (transactions rolled back, truncation, unique IDs per test).

Integration tests catch what unit tests can't: SQL that doesn't run, ORM mappings that are wrong, a missing database index or constraint, serialisation mismatches, framework configuration. Mocking the database in a repository test proves nothing about the SQL.

```python
def test_create_order_endpoint(client, db):            # fixtures: framework test client + real test DB
    resp = client.post("/v1/orders", json={"items": [{"sku": "A1", "qty": 2}]}, headers=auth_for(USER))
    assert resp.status_code == 201
    row = db.fetch_one("SELECT status, total_cents FROM orders WHERE id = %s", resp.json()["id"])
    assert row == ("pending", 4000)
```

**Contract tests** check that a service and its consumers agree on an API's shape (Pact), so services can be deployed independently without full E2E environments.

## End-to-end tests

Drive the real UI (Playwright, Cypress, Selenium) or the public API through a deployed environment. Keep them few and focused on critical journeys; make them robust by waiting for conditions (an element appears) rather than sleeping, using stable selectors (roles, test ids) rather than CSS paths, and seeding data through APIs.

## TDD in brief

Red → green → refactor: write a failing test, make it pass minimally, then clean up. Useful for well-specified logic and bug fixes (write the failing regression test first).

```text
red:      write test_split_rejects_negative_amount → run → fails (no validation yet)
green:    add `if amount < 0: raise InvalidSplit` → run → passes
refactor: tidy names and duplication with the safety net in place → run → still passes
```

TDD pays off most on logic with clear rules (pricing, parsing, state machines) and on bug fixes. It's less useful while exploring an unclear design, where a quick prototype first may be better.

## Coverage

A diagnostic, not a goal. 100% line coverage can still miss edge cases; focus on **business rules, boundaries and error paths**. Mutation testing measures whether tests actually detect changes.

**Mutation testing** (mutmut, PIT, Stryker) changes your code in small ways (`<` to `<=`, `+` to `-`) and reruns the tests; a mutation that no test notices reveals an untested behaviour.

## Flaky tests

Quarantine and fix quickly — common causes: shared state, order dependence, sleeps instead of waiting on conditions, real time, real network.

| Cause | Fix |
|---|---|
| Shared state between tests | fresh fixtures per test; roll back transactions |
| Order dependence | run tests in random order to expose it |
| `sleep(2)` hoping something finished | wait for a condition with a timeout |
| Real clock (midnight, DST, month end) | inject a fake clock |
| Real network or third parties | fakes or recorded responses |
| Concurrency | deterministic schedulers; assert eventual state with polling |

A flaky test is worse than no test: people learn to ignore red builds, and real failures slip through.

## Testing in CI

Run the fast suite on every push and block merges on failures; run slower suites (E2E, load tests) on merge or nightly. Keep the main suite under a few minutes, or developers stop running it locally.

## Going deeper

- **Snapshot tests** compare output to a saved file (rendered HTML, API responses); quick to write, but easy to approve blindly.
- **Fuzzing** throws random or mutated inputs at parsers and security-sensitive code to find crashes.
- **Testing in production**: canary releases, feature flags and synthetic monitoring complement pre-release tests.
- **Test data builders** (`an_order().with_items(3).paid().build()`) keep test setup readable as models grow.

## In depth: tests that catch bugs without slowing you down

### What to test at each level

- **Unit**: pure logic, edge cases, error paths. Fast and isolated; no network, disk or clock.
- **Integration**: your code with real dependencies (database, queue, HTTP) in containers; covers SQL, migrations, serialisation and configuration.
- **Contract**: a consumer's expectations of a provider's API, verified on both sides without running both together.
- **End-to-end**: a few critical user journeys through the real stack.

### Designing testable code

Inject dependencies (clock, random, HTTP client, repository) so tests can substitute fakes. Keep business logic in pure functions where possible. Avoid hidden globals and singletons.

```python
import pytest

class FakeClock:
    def __init__(self, t): self.t = t
    def now(self): return self.t

def is_expired(token, clock):
    return clock.now() >= token["expires_at"]

@pytest.mark.parametrize("now, expected", [(99, False), (100, True), (101, True)])
def test_is_expired_boundaries(now, expected):
    assert is_expired({"expires_at": 100}, FakeClock(now)) is expected
```

### Test doubles, used well

Stubs return canned data; fakes are working lightweight implementations (in-memory repository); mocks verify interactions; spies record calls. Mock at **boundaries you own** (your `PaymentGateway` interface), not deep internals, so refactoring doesn't break tests that still describe correct behaviour.

### Finding edge cases systematically

Boundaries (0, 1, max, max + 1), empty and null inputs, duplicates, unicode, time zones and DST, concurrency, and failure of each dependency. **Property-based testing** (Hypothesis, jqwik) generates inputs and shrinks failures to minimal examples: "sorting twice equals sorting once", "decode(encode(x)) == x".

### Measuring test quality

Coverage shows what's never executed but not whether assertions are meaningful. **Mutation testing** (mutmut, PIT) changes the code and checks that tests fail, which is a much better signal.

### Keeping suites healthy

Fast feedback (unit suite in seconds), parallel execution, isolated test data (transactions rolled back or unique schemas), no sleeps (wait for conditions), quarantining and fixing flaky tests quickly, and a failing test on main treated as an incident.

## Common mistakes

- Testing private methods and internal calls instead of behaviour.
- Mocking everything, so tests pass while the real system is broken.
- One giant test that checks ten things and fails for unclear reasons.
- No tests for error paths and boundaries.
- Tolerating flaky tests.

## Interview tips

- After coding, list the test cases you'd write: normal, boundaries, errors.
- In machine-coding rounds, a few focused unit tests are a strong signal.
- Mention injecting clocks and dependencies for deterministic tests.

## Recap

- Many fast unit tests, some integration tests, few E2E.
- Test behaviour; prefer fakes; mock only at boundaries.
- Cover boundaries and error paths; property-based tests find the cases you didn't think of.
- Coverage is a hint; flakiness is a bug.
