## S — Single Responsibility

A class should have one reason to change. `InvoiceService` that calculates totals, renders PDFs and sends emails changes for three different stakeholders. Split into `InvoiceCalculator`, `InvoiceRenderer`, `InvoiceMailer`.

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

## L — Liskov Substitution

Subtypes must be usable wherever the base type is expected without surprises: no stronger preconditions, no weaker postconditions, no unexpected exceptions. A `ReadOnlyList` that throws on `add()` while claiming to be a `List` violates it.

## I — Interface Segregation

Many small, client-specific interfaces beat one fat interface. A basic printer shouldn't implement `fax()` and `scan()`; split into `Printer`, `Scanner`, `Fax`.

## D — Dependency Inversion

High-level policy shouldn't depend on low-level details; both depend on abstractions.

```text
OrderService ──▶ «interface» OrderRepository ◀── PostgresOrderRepository
```

The business rule owns the interface; the database adapter implements it.

## Using SOLID sensibly

SOLID is a set of heuristics, not laws. Over-applying it produces interface-per-class mazes. In a 60-minute machine-coding round:

- Apply **SRP** and **DIP** by default (clear classes, injected dependencies).
- Apply **OCP** at the obvious axes of change the interviewer hints at (pricing, notification channels, split types).
- Don't create abstractions with exactly one implementation unless testing needs it.

## Spotting violations quickly

| Smell | Principle |
|---|---|
| Class name ends in Manager/Util and keeps growing | SRP |
| Switch on type that grows with each feature | OCP |
| Subclass overrides a method to throw | LSP |
| Implementations full of empty methods | ISP |
| `new MySqlConnection()` inside business logic | DIP |

## Recap

- One reason to change; extend by adding; substitutable subtypes; small interfaces; depend on abstractions.
- Apply where change is likely — not everywhere.
