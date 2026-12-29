## How many kinds of notifications do we need?

Email and SMS each need versions with retries, logging or both. A subclass for every combination quickly creates a tangle.

Build a sender and wrap it with the behaviours required for each job. The same retry logic can serve either delivery method.

## The basics

There are two main ways for one class to reuse another's behaviour:

- **Inheritance** ("is-a"): `class Car extends Vehicle`. The subclass *becomes* a kind of the parent and gets its code.
- **Composition** ("has-a"): `class Car { Engine engine; }`. The class *holds* another object and delegates work to it.

```text
Inheritance:   Car ──is a──▶ Vehicle          Car gets Vehicle's fields and methods, fixed when you compile
Composition:   Car ──has a──▶ Engine          Car calls engine.start(); any Engine can be plugged in
```

The guideline "**favour composition over inheritance**" (from the classic *Design Patterns* book) doesn't mean never inherit. It means: reach for composition by default, and use inheritance only when the subtype genuinely *is* the parent and can stand in for it everywhere.

## Composition over inheritance

Inheritance fixes behaviour at compile time and couples subclasses to parent internals. Composition assembles behaviour from collaborating objects that can be swapped.

```text
Inheritance:  Duck ← FlyingDuck ← QuackingFlyingDuck ← RubberDuck (can't fly!)  ✗
Composition:  Duck has FlyBehavior and QuackBehavior                              ✓
```

In code, each behaviour is its own object passed to the duck:

```python
class Duck:
    def __init__(self, fly_behavior, quack_behavior):
        self.fly_behavior = fly_behavior
        self.quack_behavior = quack_behavior

    def perform_fly(self):
        return self.fly_behavior.fly()

rubber = Duck(NoFly(), Squeak())
```

```java
interface FlyBehavior { String fly(); }
class FlyWithWings implements FlyBehavior { public String fly() { return "flap flap"; } }
class NoFly implements FlyBehavior { public String fly() { return "…"; } }

final class Duck {
    private FlyBehavior fly;
    Duck(FlyBehavior fly) { this.fly = fly; }
    String performFly() { return fly.fly(); }
    void setFlyBehavior(FlyBehavior f) { this.fly = f; }   // behaviour can even change at runtime
}
```

```cpp
struct FlyBehavior { virtual ~FlyBehavior() = default; virtual std::string fly() const = 0; };
struct FlyWithWings : FlyBehavior { std::string fly() const override { return "flap flap"; } };
struct NoFly : FlyBehavior { std::string fly() const override { return "..."; } };

class Duck {
public:
    explicit Duck(std::unique_ptr<FlyBehavior> f) : fly_(std::move(f)) {}
    std::string performFly() const { return fly_->fly(); }
private:
    std::unique_ptr<FlyBehavior> fly_;
};
```

Use inheritance when the subtype truly *is* the parent and honours its contract (Liskov). Use composition for "has-a" and for behaviour that varies.

### Why inheritance causes trouble

1. **Combinatorial explosion**: fly × quack × swim variations produce a class for every combination (`FlyingQuackingDuck`, `FlyingSqueakingDuck`, …). Composition needs one class per behaviour.
2. **The fragile base class problem**: subclasses depend on how the parent works internally, so an innocent change in the parent breaks them.
3. **Inherited junk**: a subclass gets *every* method of the parent, even ones that make no sense for it (`RubberDuck.fly()`), and must override them to throw or do nothing.
4. **Fixed at compile time**: you can't change a class's parent while the program runs, but you can swap a composed object.

A classic illustration: a `Stack` implemented by extending an `ArrayList` inherits `add(index, x)` and `remove(index)`, which let callers break the stack's LIFO rule. A `Stack` that *has* a list and only exposes `push`/`pop`/`peek` can't be misused.

### When inheritance is the right tool

- A true type hierarchy where every subtype honours the parent's contract (`IOException` extends `Exception`).
- A framework expects you to extend a base class (a test case class, an Android `Activity`), and you're filling in hooks it calls.
- An abstract base class shares a skeleton with small, well-defined variation points (the Template Method pattern).

## Program to interfaces

Depend on the smallest abstraction that does the job:

```java
interface Clock { Instant now(); }
interface PaymentGateway { Receipt charge(Money amount, CardToken card); }
```

Benefits: swap implementations (Stripe → Adyen), test with fakes, and keep modules independent.

"Program to an interface" also applies to collections: accept `List`/`Iterable`/`Sequence`, not `ArrayList`, unless you truly need the specific type.

## Dependency injection

Instead of creating dependencies inside a class, **receive them**:

```java
public final class CheckoutService {
    private final PaymentGateway payments;
    private final OrderRepository orders;
    private final Clock clock;

    public CheckoutService(PaymentGateway payments, OrderRepository orders, Clock clock) {
        this.payments = payments;
        this.orders = orders;
        this.clock = clock;
    }
}
```

```python
class CheckoutService:
    def __init__(self, payments: PaymentGateway, orders: OrderRepository, clock: Clock):
        self._payments = payments
        self._orders = orders
        self._clock = clock
```

```cpp
class CheckoutService {
public:
    CheckoutService(PaymentGateway& payments, OrderRepository& orders, const Clock& clock)
        : payments_(payments), orders_(orders), clock_(clock) {}
private:
    PaymentGateway& payments_;
    OrderRepository& orders_;
    const Clock& clock_;
};
```

- **Constructor injection** (preferred): dependencies are explicit, required and immutable.
- Setter/field injection: optional dependencies; easier to misuse.
- DI frameworks (Spring, Guice, Dagger) wire graphs automatically — but the pattern works with plain constructors.

In tests: `new CheckoutService(new FakeGateway(), new InMemoryOrders(), fixedClock)` — fast and deterministic.

Compare with the version that builds its own dependencies:

```java
public final class CheckoutService {
    private final PaymentGateway payments = new StripeGateway(System.getenv("STRIPE_KEY"));   // ✗
    private final OrderRepository orders = new PostgresOrderRepository();                      // ✗
}
```

That class can only ever talk to Stripe and Postgres; testing it requires real credentials and a database; and its dependencies are invisible from outside. Injection fixes all three.

### The composition root

Somewhere, *something* must create the real objects. Do it in one place at startup (the `main` function, or the framework's configuration), and pass objects down. Everything else just receives what it needs. This keeps `new ConcreteThing()` out of business logic.

```python
def main():
    clock = SystemClock()
    db = connect(os.environ["DATABASE_URL"])
    service = CheckoutService(StripeGateway(os.environ["STRIPE_KEY"]), PostgresOrders(db), clock)
    run_server(service)
```

## Delegation and decoration

Composition enables patterns that inheritance makes awkward:

- **Delegation**: a class forwards calls to a member (`Stack.push` → `self._items.append`), exposing only what it wants.
- **Decorator**: wrap an object in another that implements the same interface and adds behaviour (logging, caching, retries) before/after delegating. You can stack decorators in any combination at runtime.

```python
class RetryingGateway(PaymentGateway):
    def __init__(self, inner: PaymentGateway, attempts=3):
        self._inner, self._attempts = inner, attempts
    def charge(self, amount, card):
        for i in range(self._attempts):
            try:
                return self._inner.charge(amount, card)
            except TransientError:
                if i == self._attempts - 1:
                    raise

gateway = RetryingGateway(LoggingGateway(StripeGateway(key)))
```

- **Strategy**: inject the varying algorithm (pricing rule, sort order, fly behaviour) as an object.

## Liskov substitution in one example

If `Square extends Rectangle` and `setWidth` also changes height, code that sets width then height and expects `area = w × h` breaks. The model is wrong: a mutable square is not a substitutable rectangle. Prefer separate types sharing a `Shape` interface.

```java
void resize(Rectangle r) {
    r.setWidth(5);
    r.setHeight(4);
    assert r.area() == 20;      // fails for a Square: area is 16
}
```

Rules a substitutable subtype must follow: accept at least everything the parent accepts (no stronger preconditions), promise at least what the parent promises (no weaker postconditions), keep the parent's invariants, and not throw new kinds of errors callers don't expect.

## Going deeper

- **Mixins and traits** (Python multiple inheritance with small mixin classes, Scala/Rust traits, Java default methods) share small, independent pieces of behaviour without deep hierarchies. Keep them stateless and focused.
- **Composition in functional style**: passing functions as parameters (`sorted(items, key=…)`) is the lightest-weight form of the Strategy pattern.
- **Object graphs** built by DI should be mostly acyclic; a cycle (A needs B, B needs A) usually means a missing abstraction or a responsibility in the wrong class.

## In depth: composing systems from small parts

### Composition patterns you'll use constantly

- **Strategy**: inject the varying algorithm (`PricingStrategy`, `RetryPolicy`).
- **Decorator**: wrap an object to add behaviour (`LoggingRepository(CachingRepository(SqlRepository()))`).
- **Adapter**: wrap a third-party API in your own interface so it can be swapped and faked.
- **Composite**: treat individual objects and groups uniformly (a `Folder` of `File`s and `Folder`s both implementing `size()`).

### Dependency injection without a framework

Construct the object graph in one place, the **composition root** (usually `main` or app startup), and pass dependencies into constructors everywhere else:

```python
from typing import Protocol

class Clock(Protocol):
    def now(self) -> float: ...

class Notifier(Protocol):
    def send(self, user_id: str, text: str) -> None: ...

class ReminderService:
    def __init__(self, clock: Clock, notifier: Notifier):
        self._clock, self._notifier = clock, notifier

    def remind_if_due(self, user_id, due_at):
        if self._clock.now() >= due_at:
            self._notifier.send(user_id, "Your task is due")

# composition root
# service = ReminderService(SystemClock(), EmailNotifier(smtp_client))
# in tests: ReminderService(FakeClock(1000), RecordingNotifier())
```

Frameworks (Spring, Guice, Dagger, .NET's container) automate wiring and lifetimes, but the design principle is the same.

### Lifetimes

- **Transient**: a new instance per use (cheap, stateless helpers).
- **Scoped**: one per request or unit of work (database session, request context).
- **Singleton**: one per application (connection pools, configuration). A singleton that depends on a scoped object is a bug (it captures one request's object forever).

### Interfaces: how big?

Define interfaces where there's a real seam: an external system (payments, email, storage), a policy likely to vary, or a boundary you want to test in isolation. Interfaces with exactly one implementation and no test double are often noise; add them when the second implementation arrives.

### Composition over inheritance, concretely

A `Bird` hierarchy with `fly()` breaks for penguins. Model capabilities as components instead: a bird *has* a movement behaviour (`Flying`, `Swimming`, `Walking`), which can be combined and swapped at runtime. Game engines push this to the extreme with entity-component systems.

## Common mistakes

- Inheriting to reuse a couple of helper methods ("utility base classes").
- Subclasses that override parent methods to throw `UnsupportedOperationException`.
- Constructing dependencies inside business classes (`new`, global singletons), making them untestable.
- Injecting a huge "service locator" or "context" object instead of the two things a class needs.

## Interview tips

- When you draw a class, say what it *has* (injected collaborators) and what it *is* (interfaces it implements).
- Point out where you'd swap implementations: payment providers, notification channels, pricing strategies, clocks.
- If you use inheritance, justify substitutability in one sentence.

## Recap

- Composition swaps behaviour; inheritance hard-codes it.
- Depend on interfaces; inject dependencies through constructors.
- Build real objects in one composition root.
- Subtypes must be substitutable.
