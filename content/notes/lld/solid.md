## Why does adding a receipt format break checkout?

A single class calculates totals, charges cards and prints receipts. Changing the printer forces a retest of payment code.

Separate responsibilities that change for different reasons. A stable boundary around printing lets a new format plug in without editing the pricing rules.

## The basics

**SOLID** is an acronym for five object-oriented design principles collected by Robert C. Martin. They aim at one goal: **code that is easy to change**. Real code changes constantly (new payment methods, new report formats, a different database), and these principles keep each change small, local and safe.

| Letter | Principle | One-line meaning |
|---|---|---|
| S | Single Responsibility | a class has one reason to change |
| O | Open/Closed | add behaviour by adding code, not by editing working code |
| L | Liskov Substitution | a subtype can stand in for its parent without surprises |
| I | Interface Segregation | small, focused interfaces instead of one fat one |
| D | Dependency Inversion | business logic depends on abstractions, not on concrete details |

They're heuristics backed by experience, not laws. The skill is noticing which one a piece of code violates and whether fixing it is worth the extra classes.

## S — Single Responsibility

A class should have one reason to change. `InvoiceService` that calculates totals, renders PDFs and sends emails changes for three different stakeholders. Split into `InvoiceCalculator`, `InvoiceRenderer`, `InvoiceMailer`.

"Reason to change" means *who* would ask for the change: finance changes tax rules, design changes the PDF layout, operations changes the email provider. If three groups can each force edits to one class, their changes collide and every edit risks breaking the others.

```python
# Before: three responsibilities in one class
class InvoiceService:
    def total(self, invoice): ...            # finance rules
    def to_pdf(self, invoice): ...           # layout
    def email(self, invoice, address): ...   # delivery

# After: each class has one job; a small coordinator wires them together
class InvoiceCalculator:
    def total(self, invoice): ...

class InvoiceRenderer:
    def to_pdf(self, invoice, total): ...

class InvoiceMailer:
    def send(self, pdf, address): ...

class InvoiceWorkflow:
    def __init__(self, calc, renderer, mailer):
        self.calc, self.renderer, self.mailer = calc, renderer, mailer
    def issue(self, invoice, address):
        pdf = self.renderer.to_pdf(invoice, self.calc.total(invoice))
        self.mailer.send(pdf, address)
```

SRP applies to functions and modules too: a function named `validate_and_save_and_notify` is telling you something.

## O — Open/Closed

Open for extension, closed for modification. Add new behaviour by adding code, not editing stable code.

```python
# Before: every new discount edits this function
def discount(order):
    if order.kind == "student": return 0.1
    if order.kind == "festival": return 0.2

# After: new discounts are new classes
class DiscountPolicy:
    def rate(self, order) -> float: ...

class StudentDiscount(DiscountPolicy):
    def rate(self, order): return 0.1
```

```java
interface DiscountPolicy { double rate(Order order); }

final class StudentDiscount implements DiscountPolicy {
    public double rate(Order order) { return 0.10; }
}
final class FestivalDiscount implements DiscountPolicy {
    public double rate(Order order) { return 0.20; }
}

final class PriceCalculator {
    private final List<DiscountPolicy> policies;
    PriceCalculator(List<DiscountPolicy> policies) { this.policies = policies; }
    long finalPrice(Order o) {
        double best = policies.stream().mapToDouble(p -> p.rate(o)).max().orElse(0);
        return Math.round(o.subtotal() * (1 - best));
    }
}
```

```cpp
struct DiscountPolicy {
    virtual ~DiscountPolicy() = default;
    virtual double rate(const Order& o) const = 0;
};
struct StudentDiscount : DiscountPolicy { double rate(const Order&) const override { return 0.10; } };
struct FestivalDiscount : DiscountPolicy { double rate(const Order&) const override { return 0.20; } };
```

Adding a "loyalty" discount is now one new class registered at startup; `PriceCalculator` and the existing discounts are untouched, so they can't break. This is the Strategy pattern in action.

OCP is applied at the **axes of change you expect**. You can't make code open to every possible change, and trying produces needless abstraction.

## L — Liskov Substitution

Subtypes must be usable wherever the base type is expected without surprises: no stronger preconditions, no weaker postconditions, no unexpected exceptions. A `ReadOnlyList` that throws on `add()` while claiming to be a `List` violates it.

Checklist for a subtype:

- **Preconditions** can't be stronger: if the parent accepts any positive amount, the subtype can't demand amounts over 100.
- **Postconditions** can't be weaker: if the parent guarantees a sorted result, so must the subtype.
- **Invariants** of the parent must still hold.
- **No new exceptions** that callers of the parent wouldn't expect.

Classic violations: `Square extends Rectangle` (setting width also changes height), `Penguin extends Bird` where `Bird.fly()` exists, a `CachedRepository` that silently returns stale data where callers rely on fresh reads. The fix is usually to rethink the hierarchy: split `Bird` into `Bird` and `FlyingBird`, or share an interface instead of inheriting.

## I — Interface Segregation

Many small, client-specific interfaces beat one fat interface. A basic printer shouldn't implement `fax()` and `scan()`; split into `Printer`, `Scanner`, `Fax`.

```java
// Fat interface: every implementer must provide everything
interface Machine { void print(Doc d); void scan(Doc d); void fax(Doc d); }

// Segregated: implement only what you can do; clients depend only on what they use
interface Printer { void print(Doc d); }
interface Scanner { void scan(Doc d); }
interface Fax { void fax(Doc d); }

final class BasicPrinter implements Printer { public void print(Doc d) { /* … */ } }
final class OfficeMachine implements Printer, Scanner, Fax { /* all three */ }
```

ISP also protects *clients*: a report module that only reads orders should depend on an `OrderReader` interface, not on an `OrderRepository` with `delete` and `update`, so it can't misuse them and isn't affected when they change.

## D — Dependency Inversion

High-level policy shouldn't depend on low-level details; both depend on abstractions.

```text
OrderService ──▶ «interface» OrderRepository ◀── PostgresOrderRepository
```

The business rule owns the interface; the database adapter implements it.

```python
from typing import Protocol

class OrderRepository(Protocol):              # owned by the business layer
    def save(self, order) -> None: ...
    def by_id(self, order_id) -> "Order | None": ...

class OrderService:
    def __init__(self, repo: OrderRepository):
        self._repo = repo                      # depends on the abstraction
    def place(self, order):
        order.validate()
        self._repo.save(order)

class PostgresOrderRepository:                 # a detail, in the infrastructure layer
    def save(self, order): ...
    def by_id(self, order_id): ...

class InMemoryOrderRepository:                 # for tests
    def __init__(self): self._rows = {}
    def save(self, order): self._rows[order.id] = order
    def by_id(self, order_id): return self._rows.get(order_id)
```

"Inversion" refers to the direction of the arrow: without DIP, the business layer imports the database layer; with DIP, the database layer imports (implements) an interface defined by the business layer. The core of the application then has no knowledge of SQL, HTTP or vendors, which is the idea behind "clean", "hexagonal" and "ports and adapters" architectures.

DIP (a design principle) is not the same as dependency injection (a technique for supplying dependencies), but injection is the usual way to achieve it.

## Using SOLID sensibly

SOLID is a set of heuristics, not laws. Over-applying it produces interface-per-class mazes. In a 60-minute machine-coding round:

- Apply **SRP** and **DIP** by default (clear classes, injected dependencies).
- Apply **OCP** at the obvious axes of change the interviewer hints at (pricing, notification channels, split types).
- Don't create abstractions with exactly one implementation unless testing needs it.

Signs you've gone too far: an interface for every class, factories that create one thing, five files to add a field, and nobody can follow a request through the code. Simple and direct beats "flexible" when the flexibility is never used (YAGNI: you aren't gonna need it).

## Spotting violations quickly

| Smell | Principle |
|---|---|
| Class name ends in Manager/Util and keeps growing | SRP |
| Switch on type that grows with each feature | OCP |
| Subclass overrides a method to throw | LSP |
| Implementations full of empty methods | ISP |
| `new MySqlConnection()` inside business logic | DIP |
| Unit tests need a real database or network | DIP |
| Changing one feature touches many unrelated files | SRP (shotgun surgery) |

## Worked example: a notification feature

Requirement: send order updates by email; product says SMS and push are coming.

1. **SRP**: `OrderService` decides *when* to notify; a `Notifier` decides *how*.
2. **OCP / Strategy**: `Notifier` is an interface with `EmailNotifier`, later `SmsNotifier`, `PushNotifier`.
3. **DIP**: `OrderService` receives a list of `Notifier`s in its constructor; it never imports an email library.
4. **ISP**: notifiers expose only `send(user, message)`, not provider-specific configuration.
5. **LSP**: every notifier honours the same contract (best-effort, throws only `NotificationFailed`).

Adding SMS later is one class and one line in the composition root.

## In depth: SOLID with realistic examples

### S: one reason to change

An `InvoiceService` that calculates totals, renders PDFs and emails customers changes when tax rules change (finance), when the PDF layout changes (design) and when email providers change (ops). Split by **actor**: `InvoiceCalculator`, `InvoiceRenderer`, `InvoiceMailer`, coordinated by a thin application service.

### O: extension points where change is likely

You can't make everything open for extension, so put extension points where requirements actually vary: payment methods, notification channels, discount rules, export formats. A registry of handlers keyed by type replaces a growing `if/elif` chain:

```python
class DiscountRule:
    def applies(self, order) -> bool: raise NotImplementedError
    def amount(self, order) -> int: raise NotImplementedError

class BulkDiscount(DiscountRule):
    def applies(self, order): return order.quantity >= 10
    def amount(self, order): return order.subtotal // 10

class Checkout:
    def __init__(self, rules):
        self._rules = rules                  # new rule = new class, no edits here

    def total(self, order):
        discount = sum(r.amount(order) for r in self._rules if r.applies(order))
        return order.subtotal - discount
```

### L: behavioural contracts

A subtype must not **strengthen preconditions** (accept fewer inputs), **weaken postconditions** (promise less), or break invariants. A `ReadOnlyList` that throws on `add()` violates the `List` contract; the fix is a hierarchy where mutability is a separate, narrower interface (Kotlin's `List` vs `MutableList`).

### I: role interfaces

Split fat interfaces by client need. A `Repository` with 20 methods forces every fake to implement all 20; `UserReader` and `UserWriter` let a read-only report service depend only on reading. Smaller interfaces also make it obvious which clients are affected by a change.

### D: own your abstractions

The high-level module (domain/policy) defines the interface it needs (`OrderRepository`), and the low-level module (Postgres adapter) implements it. Dependencies then point *inward* toward the domain. This is the heart of hexagonal / ports-and-adapters and clean architecture.

### When SOLID goes too far

Dozens of one-method classes, interfaces with a single implementation, and indirection that hides simple logic are the over-applied version. Optimise for code that's easy to change *in the ways it actually changes*.

## Common mistakes

- Treating SOLID as a checklist to maximise rather than tools to apply where change is likely.
- Splitting classes so finely that a simple feature spans ten files.
- Confusing dependency inversion with "use a DI framework".
- Fixing LSP violations by adding `instanceof` checks in callers.

## Interview tips

- When you introduce an interface, say which principle it serves and what change it makes easy.
- Mention SOLID by name sparingly; show it through clean class boundaries instead.
- If asked to critique code, scan for the smells in the table above.

## Recap

- One reason to change; extend by adding; substitutable subtypes; small interfaces; depend on abstractions.
- Apply where change is likely — not everywhere.
- DIP + injection keep business logic independent of databases and vendors.
