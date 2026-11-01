## Composition over inheritance

Inheritance fixes behaviour at compile time and couples subclasses to parent internals. Composition assembles behaviour from collaborating objects that can be swapped.

```text
Inheritance:  Duck ← FlyingDuck ← QuackingFlyingDuck ← RubberDuck (can't fly!)  ✗
Composition:  Duck has FlyBehavior and QuackBehavior                              ✓
```

```python
class Duck:
    def __init__(self, fly_behavior, quack_behavior):
        self.fly_behavior = fly_behavior
        self.quack_behavior = quack_behavior

    def perform_fly(self):
        return self.fly_behavior.fly()

rubber = Duck(NoFly(), Squeak())
```

Use inheritance when the subtype truly *is* the parent and honours its contract (Liskov). Use composition for "has-a" and for behaviour that varies.

## Program to interfaces

Depend on the smallest abstraction that does the job:

```java
interface Clock { Instant now(); }
interface PaymentGateway { Receipt charge(Money amount, CardToken card); }
```

Benefits: swap implementations (Stripe → Adyen), test with fakes, and keep modules independent.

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

- **Constructor injection** (preferred): dependencies are explicit, required and immutable.
- Setter/field injection: optional dependencies; easier to misuse.
- DI frameworks (Spring, Guice, Dagger) wire graphs automatically — but the pattern works with plain constructors.

In tests: `new CheckoutService(new FakeGateway(), new InMemoryOrders(), fixedClock)` — fast and deterministic.

## Liskov substitution in one example

If `Square extends Rectangle` and `setWidth` also changes height, code that sets width then height and expects `area = w × h` breaks. The model is wrong: a mutable square is not a substitutable rectangle. Prefer separate types sharing a `Shape` interface.

## Recap

- Composition swaps behaviour; inheritance hard-codes it.
- Depend on interfaces; inject dependencies through constructors.
- Subtypes must be substitutable.
