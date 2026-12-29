## Why can an account balance become negative?

Every screen can change a shared balance directly. One screen forgets to check the available amount and the account breaks its own rule.

Give the account control over withdrawals. Callers ask for an operation and the account enforces its rules in one place.

## The basics

**Object-oriented programming (OOP)** organises a program around **objects**: bundles of data (fields, attributes) together with the operations on that data (methods). A **class** is the blueprint; an **object** (instance) is one thing built from it.

```python
class Account:                         # the blueprint
    def __init__(self, owner):
        self.owner = owner             # data the object carries
        self.balance = 0
    def deposit(self, amount):         # behaviour that works on that data
        self.balance += amount

a = Account("Ana")                     # an object (instance)
b = Account("Ben")                     # another, with its own data
a.deposit(50)                          # a.balance == 50, b.balance == 0
```

```cpp
class Account {
public:
    explicit Account(std::string owner) : owner_(std::move(owner)) {}
    void deposit(long amount) { balance_ += amount; }
    long balance() const { return balance_; }
private:
    std::string owner_;
    long balance_ = 0;
};
```

```java
public class Account {
    private final String owner;
    private long balance;
    public Account(String owner) { this.owner = owner; }
    public void deposit(long amount) { balance += amount; }
    public long balance() { return balance; }
}
```

Why it matters for **low-level design (LLD)** interviews: LLD questions ("design a parking lot", "design a library system") are about choosing the right classes, giving each a clear job, and connecting them so the code is easy to extend and test. The four pillars below are the vocabulary for explaining those choices.

Some terms you'll use constantly:

| Term | Meaning |
|---|---|
| Constructor | the method that sets up a new object (`__init__`, `Account(...)`) |
| Instance vs class (static) member | belongs to one object vs shared by the class |
| Access modifiers | `public` (anyone), `protected` (subclasses), `private` (the class only); Python uses the `_name` convention |
| Interface | a named set of method signatures with no implementation (a capability) |
| Abstract class | a class that can't be instantiated and may leave some methods for subclasses |
| `this` / `self` | the object a method was called on |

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

```python
class BankAccount:
    def __init__(self):
        self._balance_cents = 0               # "private" by convention

    def withdraw(self, cents):
        if cents <= 0:
            raise ValueError("amount must be positive")
        if cents > self._balance_cents:
            raise InsufficientFunds()
        self._balance_cents -= cents          # invariant protected here

    @property
    def balance_cents(self):                  # read-only view
        return self._balance_cents
```

```cpp
class BankAccount {
public:
    void withdraw(long cents) {
        if (cents <= 0) throw std::invalid_argument("amount must be positive");
        if (cents > balanceCents_) throw InsufficientFunds();
        balanceCents_ -= cents;               // invariant protected here
    }
    long balanceCents() const { return balanceCents_; }
private:
    long balanceCents_ = 0;
};
```

An **invariant** is a rule that must always hold for an object to be valid ("balance ≥ 0", "end date after start date", "an order's total equals the sum of its lines"). Encapsulation means every change goes through methods that check it, so no code anywhere can break it.

**Tell, don't ask**: instead of `if account.getBalance() >= x: account.setBalance(account.getBalance() - x)` scattered around callers, tell the object `account.withdraw(x)` and let it enforce its own rules.

**Abstraction** — expose *what* something does, hide *how*. `PaymentGateway.charge(amount)` hides retries, HTTP calls and provider quirks. Good abstractions reduce what callers must know.

```python
from abc import ABC, abstractmethod

class PaymentGateway(ABC):
    @abstractmethod
    def charge(self, amount_cents: int, card_token: str) -> str: ...   # returns a receipt id

class StripeGateway(PaymentGateway):
    def charge(self, amount_cents, card_token):
        # HTTP call, retries, error mapping … all hidden from callers
        ...
```

Encapsulation and abstraction are related but different: encapsulation *hides data* to protect invariants; abstraction *hides complexity* so callers can think at a higher level.

**Inheritance** — an "is-a" relationship that reuses and specialises behaviour. Use it for true subtypes that honour the parent's contract. Deep hierarchies become fragile: a change in the base ripples everywhere.

```java
abstract class Vehicle {
    private final String plate;
    protected Vehicle(String plate) { this.plate = plate; }
    public String plate() { return plate; }
    public abstract int wheels();             // each subtype must say
}
class Car extends Vehicle {
    Car(String plate) { super(plate); }
    public int wheels() { return 4; }
}
class Motorbike extends Vehicle {
    Motorbike(String plate) { super(plate); }
    public int wheels() { return 2; }
}
```

The test for inheritance is substitutability (the Liskov principle): anywhere a `Vehicle` is expected, a `Car` must work without surprises. If you find yourself overriding a method to throw "not supported", the hierarchy is wrong.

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

```cpp
struct Shape { virtual ~Shape() = default; virtual double area() const = 0; };
struct Circle : Shape { double r; explicit Circle(double r) : r(r) {} double area() const override { return 3.14159 * r * r; } };
struct Rect : Shape { double w, h; Rect(double w, double h) : w(w), h(h) {} double area() const override { return w * h; } };

double total(const std::vector<std::unique_ptr<Shape>>& shapes) {
    double t = 0;
    for (auto& s : shapes) t += s->area();   // dynamic dispatch through the vtable
    return t;
}
```

```java
interface Shape { double area(); }
record Circle(double r) implements Shape { public double area() { return Math.PI * r * r; } }
record Rect(double w, double h) implements Shape { public double area() { return w * h; } }

double total = shapes.stream().mapToDouble(Shape::area).sum();
```

Polymorphism is how you eliminate `if type == ...` chains: each new type brings its own behaviour.

```text
without polymorphism:                      with polymorphism:
if shape.kind == "circle": …               total += shape.area()
elif shape.kind == "rect": …               (adding Triangle = one new class;
elif shape.kind == "triangle": …            no existing code changes)
```

In C++, a method must be `virtual` to be overridable at runtime, and a base class used polymorphically needs a `virtual` destructor. In Java, methods are virtual by default; in Python everything is dynamically dispatched ("duck typing": if it has an `area()` method, it can be used as a shape).

## Overloading vs. overriding

| | Overloading | Overriding |
|---|---|---|
| Same name, different… | parameters | implementation in a subclass |
| Resolved | at compile time | at runtime (dynamic dispatch) |

```java
class Printer {
    void print(int x) { … }          // overloads: same name, different parameter types
    void print(String s) { … }
}
class Animal { String sound() { return "…"; } }
class Dog extends Animal {
    @Override String sound() { return "woof"; }   // override: same signature, new behaviour
}
```

Python has no overloading by signature (a later `def` replaces an earlier one); use default arguments or `functools.singledispatch`.

## Relationships between classes

| Relationship | Meaning | Example | In code |
|---|---|---|---|
| Association | uses / knows about | a `Driver` drives a `Car` | a field or a parameter |
| Aggregation | has-a, parts can exist alone | a `Team` has `Player`s | a list of references the team doesn't own |
| Composition | has-a, parts live and die with the whole | an `Order` has `OrderLine`s | the whole creates and owns the parts |
| Inheritance | is-a | a `Car` is a `Vehicle` | `extends` / `: public` / `class Car(Vehicle)` |
| Dependency | temporarily uses | a `ReportService` uses a `Clock` in one method | a parameter or local variable |

These map directly onto UML class diagrams (see the UML topic).

## Other vocabulary interviewers use

- **Cohesion**: how focused a class is. Aim high.
- **Coupling**: how much classes depend on each other's internals. Aim low.
- **Interface vs. abstract class**: interfaces define capabilities (can implement many); abstract classes share partial implementation (single inheritance in Java).
- **Immutability**: an object whose state can't change after construction (Java `record`, Python `@dataclass(frozen=True)`, C++ `const` members). Immutable objects are thread-safe and safe to share, and make great value objects (money, dates, coordinates).
- **Value object vs entity**: a value object is defined by its values (two `Money(5, "USD")` are equal); an entity has an identity that persists as its values change (a `User` with id 42 is the same user after changing their email).

## Equality and hashing

Objects that represent values should define equality by content, and whenever equality is overridden, the hash must agree with it (equal objects → equal hashes), or they break inside hash maps and sets. Java records, Python dataclasses and C++ `operator==` (with a `std::hash` specialisation) give you this.

## In depth: what the pillars buy you, and what they cost

### Encapsulation is about invariants

A class should make invalid states unrepresentable. An `Account` with a public `balance` field can be set negative by any caller; one with `deposit()` and `withdraw()` can enforce the rule in one place.

```python
class Account:
    def __init__(self, owner, overdraft_limit=0):
        self._owner = owner
        self._balance = 0
        self._limit = overdraft_limit

    @property
    def balance(self):
        return self._balance            # read-only from outside

    def deposit(self, amount):
        if amount <= 0:
            raise ValueError("deposit must be positive")
        self._balance += amount

    def withdraw(self, amount):
        if amount <= 0:
            raise ValueError("withdrawal must be positive")
        if self._balance - amount < -self._limit:
            raise ValueError("insufficient funds")
        self._balance -= amount
```

Returning internal mutable collections (`return self._items`) leaks encapsulation just as badly as public fields; return a copy or a read-only view.

### Abstraction: depend on what, not how

Callers should depend on the smallest interface that expresses what they need (`Iterable`, `PaymentGateway`, `Clock`). Good abstractions are named after the domain concept, hide one decision that's likely to change (which provider, which storage), and don't leak implementation types in their signatures.

### Inheritance: is-a and substitutability

Inheritance is right when the subclass is genuinely usable anywhere the parent is (Liskov). It's wrong when it's only used to reuse code: the subclass inherits every future change to the parent, including ones that break its assumptions (the fragile base class problem). Prefer shallow hierarchies (one or two levels) and composition for reuse.

### Polymorphism: replacing conditionals

When the same `switch` on a type appears in several places, each new type means editing all of them. Moving each branch into a class that implements a shared interface means a new type is one new class. That's polymorphism's real value: localising change.

### Equality, hashing and identity

Value objects (Money, Point, Email) should be immutable and compare by value: implement `__eq__` and `__hash__` together (or `equals`/`hashCode` in Java), using the same fields. Entities (User, Order) compare by identity (their ID). Mutable objects used as hash keys are a classic source of "disappearing" map entries.

### Interview checklist

Can you explain why a field is private, why a method belongs on this class, why inheritance was chosen over composition here, and how you'd add a new variant without editing existing classes?

## Common mistakes

- Getters and setters for every field — that's not encapsulation, it's exposure.
- Using inheritance for code reuse between unrelated concepts.
- God classes that "manage" everything.
- Public mutable fields that let any code break invariants.
- Forgetting a virtual destructor in a C++ base class.

## Interview tips

- Name each class's single responsibility and its invariants.
- Explain why something is an interface (several implementations, testability) rather than a concrete class.
- Prefer composition, and justify any inheritance with "is-a and substitutable".

## Recap

- Encapsulation protects invariants; abstraction hides complexity.
- Inheritance only for genuine substitutable subtypes.
- Polymorphism replaces type-based conditionals.
- High cohesion, low coupling; immutable value objects where you can.
