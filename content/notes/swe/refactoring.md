## How do you simplify a risky billing function?

A long calculation mixes rounding, tax and discounts. A tidy rewrite could silently change the final amount by a cent.

Capture the current answers for tricky inputs. Extract one rule at a time and rerun those examples after each change.

## The basics

**Refactoring** means improving the internal structure of code (making it clearer, simpler, easier to change) **without changing what it does**. Users see no difference; developers do.

Code naturally gets messier over time. Each feature is added under deadline pressure, a quick `if` here, a copied function there, until a simple change needs edits in ten places and nobody is sure what's safe. Refactoring is the ongoing maintenance that stops this decay: like tidying a workshop so the next job is quick, rather than a once-a-year deep clean.

The defining rule: **behaviour stays the same**, and you prove it with tests. If you're also changing behaviour, that's not refactoring; do it in a separate step.

```text
refactor:      same inputs → same outputs, better code
feature work:  new behaviour
bug fix:       corrected behaviour
→ never mix them in one commit
```

Martin Fowler's book *Refactoring* catalogues dozens of named refactorings; the most common few cover most daily work.

## Definition

Refactoring changes the **structure** of code without changing its **behaviour**. Tests are the safety net that lets you prove behaviour didn't change.

## Code smells and their usual refactorings

| Smell | Refactoring |
|---|---|
| Long function | Extract function; introduce explaining variables |
| Large class / many responsibilities | Extract class; move method |
| Duplicated logic | Extract function/module (after the third copy — "rule of three") |
| Long parameter list | Introduce parameter object; pass the whole object |
| Type switches growing per feature | Replace conditional with polymorphism / strategy |
| Feature envy (method uses another class's data) | Move method to that class |
| Shotgun surgery (one change touches many files) | Consolidate responsibility |
| Primitive obsession (`String email` everywhere) | Introduce value object (`Email`) |
| Deep nesting | Guard clauses; extract function |
| Comments explaining confusing code | Rename and restructure so the comment is unnecessary |

A **code smell** isn't a bug; it's a hint that the design will make future changes harder.

## The everyday refactorings, with examples

### Extract function

```python
# Before: one function doing three things
def print_invoice(invoice):
    print("*** Invoice ***")
    total = 0
    for line in invoice.lines:
        total += line.qty * line.unit_price
    if invoice.customer.is_vip:
        total *= 0.9
    print(f"Customer: {invoice.customer.name}")
    print(f"Total: {total:.2f}")

# After: each step has a name; the top function reads like a summary
def print_invoice(invoice):
    print_banner()
    total = apply_discounts(subtotal(invoice), invoice.customer)
    print_details(invoice.customer, total)

def subtotal(invoice):
    return sum(line.qty * line.unit_price for line in invoice.lines)

def apply_discounts(amount, customer):
    return amount * 0.9 if customer.is_vip else amount
```

The extracted functions are now independently testable, and a change to the discount rule touches one small function.

### Rename

The cheapest, most valuable refactoring. `d` → `days_since_last_login`, `process()` → `reserve_inventory()`, `Manager` → what it actually manages. Use the IDE's rename so every reference changes together.

### Replace conditional with polymorphism

```java
// Before: grows with every shipping method, and appears in several places
double cost(Shipment s) {
    switch (s.method()) {
        case STANDARD: return 5 + s.weightKg() * 0.5;
        case EXPRESS:  return 12 + s.weightKg();
        case PICKUP:   return 0;
        default: throw new IllegalStateException();
    }
}

// After: each method owns its rule; adding one is a new class
interface ShippingMethod { double cost(Shipment s); }
final class Standard implements ShippingMethod { public double cost(Shipment s) { return 5 + s.weightKg() * 0.5; } }
final class Express  implements ShippingMethod { public double cost(Shipment s) { return 12 + s.weightKg(); } }
final class Pickup   implements ShippingMethod { public double cost(Shipment s) { return 0; } }
```

Worth it when the same switch appears in several places or keeps growing; a single, stable switch is fine as it is.

### Introduce parameter object / value object

```python
# Before
def search_flights(origin, destination, depart_date, return_date, adults, children, cabin): ...

# After
@dataclass(frozen=True)
class Trip:
    origin: str
    destination: str
    depart: date
    ret: date | None

@dataclass(frozen=True)
class Passengers:
    adults: int
    children: int = 0

def search_flights(trip: Trip, passengers: Passengers, cabin: Cabin): ...
```

Value objects can also validate themselves (`Email` rejects malformed addresses once, at construction), removing duplicated checks everywhere.

### Replace nested conditionals with guard clauses

Handle the special cases first and return early, so the main path isn't buried four levels deep (see the LLD Clean code topic).

## Doing it safely

1. Ensure tests cover the behaviour (add **characterisation tests** for legacy code — record current outputs, even if odd).
2. Take **small steps**; run tests after each.
3. Commit refactors separately from behaviour changes so reviewers can verify them.
4. Use IDE automated refactorings (rename, extract, inline) — they're safer than manual edits.

### Characterisation tests for legacy code

When code has no tests and you don't fully understand it, first pin down what it *currently* does:

```python
def test_legacy_price_calculation_current_behaviour():
    # Recorded from the existing implementation, including the odd rounding.
    assert legacy_price(qty=3, unit=9.99, coupon="SAVE10") == 26.97
    assert legacy_price(qty=0, unit=9.99, coupon=None) == 0
    assert legacy_price(qty=1, unit=0.10, coupon="SAVE10") == 0.09
```

These tests don't claim the behaviour is right; they guarantee your refactoring doesn't change it. Fix suspicious behaviour later, as a separate, deliberate change.

### Small steps

A refactoring that takes an afternoon should be a series of steps that each take minutes, with the tests green after every step. If tests go red, undo the last small step rather than debugging a large tangle. "Make the change easy, then make the easy change" (Kent Beck): first refactor so the feature fits naturally, then add the feature.

## Strangler fig for big rewrites

Instead of a big-bang rewrite, route one capability at a time to new code behind a stable interface until the old code can be deleted.

```text
              ┌─ /orders  ──────────▶ new orders service      (migrated)
clients → router ─ /invoices ───────▶ new invoices service   (migrated)
              └─ everything else ──▶ legacy monolith         (shrinking)
```

Big-bang rewrites are risky: the old system keeps changing while the new one is built, the new one must reach full parity before it delivers any value, and the switch-over is one enormous bet. Incremental migration delivers value early and can stop at any point.

**Branch by abstraction** is the same idea inside one codebase: introduce an interface in front of the old implementation, build the new implementation behind it, switch callers over (possibly behind a feature flag), then delete the old one.

## Quality tooling

- Formatters (Prettier, Black, clang-format) end style debates.
- Linters and static analysis (ESLint, Ruff, SpotBugs, clang-tidy) catch bugs early.
- Type checkers (TypeScript strict, mypy) prevent whole bug classes.
- Run them in CI; fail the build on violations that matter.

Static types are a refactoring superpower: rename a field and the compiler lists every place that must change.

## Technical debt

**Technical debt** is the future cost of shortcuts taken today: like financial debt, sometimes worth taking on (ship before a deadline), but it charges interest (every later change is slower) until repaid. Make it visible: tickets describing the shortcut and its cost, and regular time to pay it down, especially in code that changes often. Debt in code nobody touches costs little; debt in your busiest module costs every sprint.

## When not to refactor

Right before a deadline in risky code without tests, or code that's about to be deleted. Leave a note and a ticket instead.

Also: don't refactor code you don't need to touch just because it's ugly (the "boy scout rule" says leave code a bit better than you found it, in the area you're working in, not everywhere), and don't refactor without being able to verify behaviour.

## Going deeper

- **Automated large-scale refactoring** tools (codemods, OpenRewrite, jscodeshift) apply mechanical changes across thousands of files safely.
- **Mikado method**: for tangled changes, try the goal, note what breaks, revert, fix the prerequisites first (bottom-up), and repeat.
- **Architecture refactoring**: extracting a module or service follows the same rules at a larger scale: tests at the boundary, small steps, dual-running and verification.

## In depth: refactoring safely at any scale

### The loop

Make sure behaviour is covered by tests (add characterisation tests for legacy code), make one small behaviour-preserving change, run tests, commit, repeat. Keep refactoring commits separate from behaviour changes so reviewers can verify each.

### A catalogue worth knowing by name

- **Extract / inline function or variable** to name intent or remove pointless indirection.
- **Introduce parameter object** for groups of parameters that travel together.
- **Replace conditional with polymorphism** (or a lookup table) for repeated type switches.
- **Move function / move field** to the class whose data it uses (fixing feature envy).
- **Split phase**: separate parsing from processing, or computation from formatting.
- **Replace primitive with value object** (`Money`, `Email`).
- **Encapsulate collection**: return copies or read-only views.
- **Remove dead code** and flags that are always on.

### Example: replace conditional with a table

```python
# before
def shipping_cost(order):
    if order.method == "standard":
        return 500 if order.weight_kg < 5 else 900
    elif order.method == "express":
        return 1500 + 200 * order.weight_kg
    elif order.method == "pickup":
        return 0
    raise ValueError(order.method)

# after: each rule is data or a small function; a new method is one entry
SHIPPING_RULES = {
    "standard": lambda o: 500 if o.weight_kg < 5 else 900,
    "express":  lambda o: 1500 + 200 * o.weight_kg,
    "pickup":   lambda o: 0,
}

def shipping_cost_v2(order):
    try:
        return SHIPPING_RULES[order.method](order)
    except KeyError:
        raise ValueError(f"unknown shipping method {order.method}") from None
```

### Large-scale refactoring

- **Parallel change** (expand → migrate → contract) for interfaces used in many places.
- **Branch by abstraction**: introduce an interface, implement the new version behind it, switch callers gradually, delete the old one, all on main.
- **Strangler fig** for replacing whole systems feature by feature behind a routing facade.
- **Automated codemods** (IDE refactorings, OpenRewrite, jscodeshift, libcst) for mechanical changes across thousands of files.

### Deciding what to refactor

Refactor code you're about to change, code where bugs cluster, and code that's hard to test. Measure with change frequency × complexity ("hotspots" from git history) rather than refactoring stable code nobody touches.

## Common mistakes

- Mixing refactoring and behaviour changes in one commit or PR.
- Refactoring without tests, then "fixing" the bugs it introduced.
- Big-bang rewrites.
- Abstracting too early (after one copy instead of three).
- Gold-plating code that isn't changing.

## Interview tips

- When reviewing code in an interview, name smells and the refactoring you'd apply.
- Explain how you'd make legacy code safe to change (characterisation tests).
- A behavioural story about incrementally migrating a legacy system shows maturity.

## Recap

- Same behaviour, better structure, proven by tests.
- Learn the smell → refactoring map.
- Small steps, separate commits, automated tools.
- Strangle big systems incrementally; manage technical debt deliberately.
