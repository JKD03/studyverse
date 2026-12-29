## Why does every new discount require editing checkout?

A checkout method contains a growing chain of special cases for holiday, member and bulk prices. A new promotion risks changing the old ones.

Move each pricing rule behind the same small operation. Checkout can ask for a price without knowing every discount formula. This recurring arrangement is called Strategy.

## The basics

A **design pattern** is a named, reusable solution to a problem that keeps coming up in object-oriented code. The classic catalogue is the 1994 book *Design Patterns* by the "Gang of Four", which grouped 23 patterns into three families:

| Family | Concerned with | Examples |
|---|---|---|
| Creational | how objects are created | Factory, Builder, Singleton, Prototype |
| Structural | how objects are composed into bigger structures | Adapter, Decorator, Facade, Proxy, Composite |
| Behavioural | how objects communicate and share responsibility | Strategy, Observer, State, Command, Template Method, Chain of Responsibility, Iterator |

Patterns are valuable mainly as **vocabulary**. Saying "the pricing rules are a Strategy" or "inventory observes order events" tells another engineer a whole design in a few words. They are not goals in themselves: code full of patterns that solve no real problem is harder to read than plain code.

Most patterns are applications of two ideas you already know: **program to an interface** and **favour composition over inheritance**.

## How to use patterns in interviews

Patterns are named solutions to recurring design problems. Use them when they remove a real pain (growing conditionals, tight coupling), name them so the interviewer recognises your intent, and skip them when a function would do.

## Creational

- **Factory method / simple factory** — centralise object creation: `VehicleFactory.create(type)`. Hides constructors and branching.
- **Builder** — construct complex objects step by step with optional parts and validation at `build()`.
- **Singleton** — one instance. Prefer creating one instance at startup and **injecting** it; classic singletons hide global state and complicate tests.

```java
Pizza p = new Pizza.Builder("large").cheese().olives().build();
```

### Factory

```python
class NotifierFactory:
    _registry = {"email": EmailNotifier, "sms": SmsNotifier, "push": PushNotifier}

    @classmethod
    def create(cls, channel: str, **config):
        try:
            return cls._registry[channel](**config)
        except KeyError:
            raise ValueError(f"unknown channel {channel}")
```

The branching on type lives in exactly one place. Callers ask for "email" and get something that satisfies the `Notifier` interface. A registry (a dict of name → class) keeps the factory itself closed to modification.

### Builder

```java
public final class HttpRequest {
    private final String url, method; private final Map<String, String> headers; private final Duration timeout;
    private HttpRequest(Builder b) { url = b.url; method = b.method; headers = Map.copyOf(b.headers); timeout = b.timeout; }

    public static final class Builder {
        private final String url; private String method = "GET";
        private final Map<String, String> headers = new HashMap<>(); private Duration timeout = Duration.ofSeconds(10);
        public Builder(String url) { this.url = url; }
        public Builder method(String m) { this.method = m; return this; }
        public Builder header(String k, String v) { headers.put(k, v); return this; }
        public Builder timeout(Duration t) { this.timeout = t; return this; }
        public HttpRequest build() {
            if (url == null || url.isBlank()) throw new IllegalStateException("url required");
            return new HttpRequest(this);               // validated, immutable result
        }
    }
}
```

Use a builder when a constructor would need many parameters, several of them optional (the "telescoping constructor" problem). In Python, keyword arguments with defaults and a `@dataclass` often replace it.

### Singleton, and why to be careful

A singleton guarantees one instance and global access. The guarantee is sometimes right (one connection pool, one configuration), but global access hides dependencies and makes tests share state. Create the one instance in the composition root and inject it instead; you get "only one" without "reachable from anywhere".

## Structural

- **Adapter** — make an incompatible interface fit the one you expect (wrap a third-party SMS SDK in your `SmsSender`).
- **Decorator** — wrap an object to add behaviour while keeping its interface (`RetryingSender(LoggingSender(EmailSender()))`).
- **Facade** — a simple entry point over a complex subsystem.
- **Proxy** — a stand-in that controls access (caching, lazy loading, authorisation).
- **Composite** — treat trees of objects uniformly (folders and files share `size()`).

### Adapter

```python
class SmsSender(Protocol):                  # what our code expects
    def send(self, phone: str, text: str) -> None: ...

class VendorSmsAdapter:                     # wraps a third-party SDK with a different shape
    def __init__(self, client):
        self._client = client
    def send(self, phone, text):
        self._client.messages.create(to=phone, body=text, from_=SENDER_ID)
```

Switching vendors means writing a new adapter; nothing else changes.

### Decorator

```java
interface Sender { void send(Message m); }

final class LoggingSender implements Sender {
    private final Sender inner;
    LoggingSender(Sender inner) { this.inner = inner; }
    public void send(Message m) {
        log.info("sending {}", m.id());
        inner.send(m);                 // same interface, extra behaviour around the call
    }
}

Sender s = new RetryingSender(new LoggingSender(new EmailSender()), 3);
```

Decorators stack in any order at runtime, which is why they beat subclasses like `LoggingRetryingEmailSender`.

### Composite

```python
class Node:
    def size(self) -> int: ...

class File(Node):
    def __init__(self, n): self.n = n
    def size(self): return self.n

class Folder(Node):
    def __init__(self, children): self.children = children
    def size(self): return sum(c.size() for c in self.children)   # same call, whole tree
```

**Facade** example: `CheckoutFacade.place_order(cart, card)` hides inventory, pricing, payment and notification services behind one call. **Proxy** example: a `CachingProductRepository` with the same interface as the real repository, answering from a cache when it can.

## Behavioural

- **Strategy** — interchangeable algorithms behind an interface (pricing, routing, split rules). The most useful pattern in machine coding.
- **Observer** — subscribers react to events (order placed → email, analytics, inventory).
- **State** — behaviour changes with internal state; each state is a class handling events (elevator, vending machine, order lifecycle).
- **Command** — encapsulate a request as an object (undo/redo, queues, macro recording).
- **Template method** — base class defines the algorithm skeleton; subclasses fill steps.
- **Chain of responsibility** — pass a request along handlers until one handles it (middleware, approval flows, logging levels).
- **Iterator** — traverse without exposing internals.

```python
class OrderPlaced:                      # Observer
    def __init__(self):
        self._subscribers = []
    def subscribe(self, fn):
        self._subscribers.append(fn)
    def publish(self, order):
        for fn in self._subscribers:
            fn(order)

events = OrderPlaced()
events.subscribe(send_confirmation_email)
events.subscribe(reserve_inventory)
```

### Strategy

```python
class SplitStrategy(Protocol):
    def shares(self, amount: int, users: list, params) -> dict: ...

class EqualSplit:
    def shares(self, amount, users, params):
        base, extra = divmod(amount, len(users))
        return {u: base + (1 if i < extra else 0) for i, u in enumerate(users)}

class PercentSplit:
    def shares(self, amount, users, params):
        assert sum(params.values()) == 100
        return {u: amount * params[u] // 100 for u in users}   # remainder handling omitted

def split(amount, users, strategy: SplitStrategy, params=None):
    return strategy.shares(amount, users, params)
```

Adding an "exact amounts" split is a new class; `split` never changes. (See the expense-sharing case study.)

### State

```java
interface VendingState {
    VendingState insertCoin(Machine m, int cents);
    VendingState select(Machine m, String item);
}

final class Idle implements VendingState {
    public VendingState insertCoin(Machine m, int cents) { m.addCredit(cents); return new HasCredit(); }
    public VendingState select(Machine m, String item) { m.display("Insert coins first"); return this; }
}

final class HasCredit implements VendingState {
    public VendingState insertCoin(Machine m, int cents) { m.addCredit(cents); return this; }
    public VendingState select(Machine m, String item) {
        if (!m.canAfford(item)) { m.display("Not enough credit"); return this; }
        m.dispense(item);
        return new Idle();
    }
}
```

Each state handles every event, so there's no giant `switch (state)` in every method, and illegal transitions are impossible by construction. For a handful of states, an enum plus a transition table is also fine and often simpler.

### Command

```python
class Command(Protocol):
    def execute(self): ...
    def undo(self): ...

class InsertText:
    def __init__(self, doc, pos, text): self.doc, self.pos, self.text = doc, pos, text
    def execute(self): self.doc.insert(self.pos, self.text)
    def undo(self): self.doc.delete(self.pos, len(self.text))

history = []
def run(cmd):
    cmd.execute()
    history.append(cmd)

def undo_last():
    if history:
        history.pop().undo()
```

Because requests are objects, they can be queued, logged, retried, scheduled or undone.

### Template method and chain of responsibility

```python
class DataImporter:                          # Template method
    def run(self, path):                     # fixed skeleton
        rows = self.parse(self.read(path))
        valid = [r for r in rows if self.validate(r)]
        self.save(valid)
    def read(self, path): return open(path).read()
    def parse(self, raw): raise NotImplementedError   # subclasses fill in steps
    def validate(self, row): return True
    def save(self, rows): ...

class CsvImporter(DataImporter):
    def parse(self, raw): return list(csv.DictReader(raw.splitlines()))
```

Chain of responsibility is how web middleware works: each handler (auth, rate limit, logging) either handles the request or passes it to the next one. Approval flows ("under $100: team lead; under $10 000: manager; otherwise: director") follow the same shape.

## Matching problems to patterns

| Problem hint | Pattern |
|---|---|
| "Rules/algorithms vary and will grow" | Strategy |
| "Notify several components when X happens" | Observer |
| "Behaviour depends on status" | State |
| "Third-party API doesn't match our interface" | Adapter |
| "Add logging/retry/caching around existing calls" | Decorator / Proxy |
| "Undo" | Command (+ Memento) |
| "Complex object with many optional fields" | Builder |
| "Create one of several types based on input" | Factory |
| "Tree of things treated the same" | Composite |
| "Same steps, a few vary per type" | Template Method |
| "Pipeline of checks or handlers" | Chain of Responsibility |
| "One simple entry point over many services" | Facade |

## Patterns in everyday libraries

- Java's `InputStream` wrappers (`BufferedInputStream(new FileInputStream(f))`) are Decorators.
- `Iterator`/`for … in` loops are the Iterator pattern built into languages.
- GUI event listeners and JavaScript `addEventListener` are Observers.
- `Collections.sort(list, comparator)` takes a Strategy.
- Web framework middleware is a Chain of Responsibility.
- ORMs' lazy-loading entities are Proxies.

## Going deeper

- **Memento** saves an object's state so it can be restored (undo snapshots) without exposing its internals.
- **Visitor** adds operations over a fixed set of node types (compilers walking a syntax tree) without changing the node classes.
- **Flyweight** shares common immutable state between many small objects (glyphs in a text editor) to save memory.
- **Anti-patterns** are named *bad* designs: God Object, Spaghetti Code, Golden Hammer (using one favourite tool for everything), Premature Optimisation.
- In functional styles, many patterns shrink: Strategy becomes a function parameter, Command becomes a closure, Observer becomes a list of callbacks.

## In depth: patterns by the problem they solve

### Creational

- **Factory method / simple factory**: centralise "which concrete class?" decisions (`NotifierFactory.for_channel("sms")`).
- **Abstract factory**: create families that must match (dark-theme widgets, AWS vs GCP clients).
- **Builder**: readable construction of objects with many optional parts, with validation in `build()`; also immutable results.
- **Prototype**: clone a configured instance.
- **Singleton**: one instance; prefer letting the DI container manage a single instance over a global accessor.

### Structural

- **Adapter**: make an incompatible interface fit yours.
- **Decorator**: add responsibilities by wrapping (retries, caching, logging, metrics around a client).
- **Proxy**: same interface, controls access (lazy loading, remote calls, permission checks, caching).
- **Facade**: a simple front door to a complex subsystem.
- **Composite**: trees of uniform nodes.
- **Flyweight**: share immutable intrinsic state across many objects.

### Behavioural

- **Strategy**: interchangeable algorithms.
- **Observer / pub-sub**: notify subscribers of changes; watch for memory leaks from forgotten subscriptions.
- **Command**: requests as objects, enabling queues, undo/redo and audit logs.
- **State**: behaviour that depends on an object's state, as classes instead of conditionals (vending machine, order lifecycle, TCP connection).
- **Chain of responsibility**: middleware pipelines and approval chains.
- **Template method**: fixed algorithm skeleton with overridable steps (often replaced by strategy + composition).
- **Iterator, Visitor, Mediator, Memento** for traversal, operations over hierarchies, decoupled coordination and snapshots.

### A worked combination: undoable editor commands

```python
class Command:
    def execute(self): ...
    def undo(self): ...

class InsertText(Command):
    def __init__(self, doc, pos, text):
        self.doc, self.pos, self.text = doc, pos, text
    def execute(self):
        self.doc.content = self.doc.content[:self.pos] + self.text + self.doc.content[self.pos:]
    def undo(self):
        self.doc.content = self.doc.content[:self.pos] + self.doc.content[self.pos + len(self.text):]

class Editor:
    def __init__(self, doc):
        self.doc, self.history, self.redo_stack = doc, [], []
    def run(self, cmd):
        cmd.execute()
        self.history.append(cmd)
        self.redo_stack.clear()          # a new action invalidates redo
    def undo(self):
        if self.history:
            cmd = self.history.pop()
            cmd.undo()
            self.redo_stack.append(cmd)
    def redo(self):
        if self.redo_stack:
            self.run(self.redo_stack.pop())
```

### Using patterns in interviews

Name a pattern only when it solves a problem in front of you, and say what it buys ("a new channel becomes a new class"). Forcing patterns in costs time and readability.

## Common mistakes

- Using a pattern because it's familiar, not because the problem has the pain it solves.
- Singletons as convenient globals.
- Deep decorator or chain stacks that nobody can debug.
- Naming classes after patterns (`OrderStrategyFactoryManager`) instead of after what they do.

## Interview tips

- Introduce a pattern with its reason: "pricing rules will grow, so each rule is a Strategy".
- Strategy, Observer, State, Factory, Builder and Decorator cover most LLD rounds; know each with a 10-line example.
- If the interviewer pushes for simplicity, show you can drop a pattern without losing clarity.

## Recap

- Strategy, Observer, State, Factory, Builder, Decorator, Adapter cover most interviews.
- Name the pattern and the pain it removes.
- Patterns are composition + interfaces with good names.
- Don't add patterns that don't earn their keep.
