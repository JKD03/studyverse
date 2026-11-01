## The four pillars, practically

**Encapsulation** — bundle state with the behaviour that maintains it, and hide the state. A `BankAccount` exposes `deposit()`/`withdraw()`, never a public `balance` field, so the rule "balance never goes negative" lives in one place.

```java
public final class BankAccount {
    private long balanceCents;                    // hidden state
    public void withdraw(long cents) {
        if (cents <= 0) throw new IllegalArgumentException("amount must be positive");
        if (cents > balanceCents) throw new InsufficientFundsException();
        balanceCents -= cents;                    // invariant protected here
    }
    public long balanceCents() { return balanceCents; }
}
```

**Abstraction** — expose *what* something does, hide *how*. `PaymentGateway.charge(amount)` hides retries, HTTP calls and provider quirks. Good abstractions reduce what callers must know.

**Inheritance** — an "is-a" relationship that reuses and specialises behaviour. Use it for true subtypes that honour the parent's contract. Deep hierarchies become fragile: a change in the base ripples everywhere.

**Polymorphism** — one interface, many implementations, chosen at runtime.

```python
class Shape:
    def area(self) -> float: ...

class Circle(Shape):
    def __init__(self, r): self.r = r
    def area(self): return 3.14159 * self.r ** 2

class Rect(Shape):
    def __init__(self, w, h): self.w, self.h = w, h
    def area(self): return self.w * self.h

total = sum(s.area() for s in shapes)     # no type checks needed
```

Polymorphism is how you eliminate `if type == ...` chains: each new type brings its own behaviour.

## Overloading vs. overriding

| | Overloading | Overriding |
|---|---|---|
| Same name, different… | parameters | implementation in a subclass |
| Resolved | at compile time | at runtime (dynamic dispatch) |

## Other vocabulary interviewers use

- **Cohesion**: how focused a class is. Aim high.
- **Coupling**: how much classes depend on each other's internals. Aim low.
- **Interface vs. abstract class**: interfaces define capabilities (can implement many); abstract classes share partial implementation (single inheritance in Java).

## Common mistakes

- Getters and setters for every field — that's not encapsulation, it's exposure.
- Using inheritance for code reuse between unrelated concepts.
- God classes that "manage" everything.

## Recap

- Encapsulation protects invariants; abstraction hides complexity.
- Inheritance only for genuine substitutable subtypes.
- Polymorphism replaces type-based conditionals.
