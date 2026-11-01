## How to use patterns in interviews

Patterns are named solutions to recurring design problems. Use them when they remove a real pain (growing conditionals, tight coupling), name them so the interviewer recognises your intent, and skip them when a function would do.

## Creational

- **Factory method / simple factory** — centralise object creation: `VehicleFactory.create(type)`. Hides constructors and branching.
- **Builder** — construct complex objects step by step with optional parts and validation at `build()`.
- **Singleton** — one instance. Prefer creating one instance at startup and **injecting** it; classic singletons hide global state and complicate tests.

```java
Pizza p = new Pizza.Builder("large").cheese().olives().build();
```

## Structural

- **Adapter** — make an incompatible interface fit the one you expect (wrap a third-party SMS SDK in your `SmsSender`).
- **Decorator** — wrap an object to add behaviour while keeping its interface (`RetryingSender(LoggingSender(EmailSender()))`).
- **Facade** — a simple entry point over a complex subsystem.
- **Proxy** — a stand-in that controls access (caching, lazy loading, authorisation).
- **Composite** — treat trees of objects uniformly (folders and files share `size()`).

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

## Recap

- Strategy, Observer, State, Factory, Builder, Decorator, Adapter cover most interviews.
- Name the pattern and the pain it removes.
- Don't add patterns that don't earn their keep.
