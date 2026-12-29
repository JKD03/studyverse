## Why did two developers build incompatible APIs?

One developer expects a booking to contain a payment. Another expects payment to happen later through a callback. The same nouns hid a disagreement about timing.

Sketch what the objects hold, then draw the messages for one booking in order. A class diagram and a sequence diagram answer different questions.

## The basics

**UML** (Unified Modeling Language) is a standard visual notation for describing software. It defines over a dozen diagram types, but in practice, and in LLD interviews, two do almost all the work:

| Diagram | Shows | Use it to |
|---|---|---|
| **Class diagram** | the static structure: classes, their fields and methods, and how they relate | agree on the model before coding |
| **Sequence diagram** | one scenario as messages between objects over time | walk through a flow and check every object has what it needs |

Others worth recognising: **activity diagrams** (flowcharts of a process), **state machine diagrams** (states and transitions, e.g. an order or elevator), **use case diagrams** (actors and what they can do), **component/deployment diagrams** (closer to system design).

You don't need perfect notation on a whiteboard. You need a diagram that is **clear, consistent and matches the code you write**. Use the standard symbols where they help communication, and label anything ambiguous.

## Class diagrams in five minutes

Each class is a box with three compartments: name, attributes, operations. Visibility: `+` public, `-` private, `#` protected.

```text
┌───────────────────────┐
│ ParkingLot            │
├───────────────────────┤
│ - floors: List<Floor> │
├───────────────────────┤
│ + park(v): Ticket     │
│ + unpark(t): Receipt  │
└───────────────────────┘
```

Conventions:

- Interfaces are marked `«interface»`; abstract classes and methods are written in *italics* (or marked `{abstract}`).
- Static members are underlined.
- Attributes: `- name: Type`; operations: `+ method(param: Type): ReturnType`.
- Enums are boxes marked `«enumeration»` listing their values.

```text
┌──────────────────────┐        ┌───────────────────────────┐
│ «interface»          │        │ «enumeration»             │
│ PricingStrategy      │        │ VehicleType               │
├──────────────────────┤        ├───────────────────────────┤
│ + price(t): Money    │        │ MOTORBIKE                 │
└──────────────────────┘        │ CAR                       │
                                │ TRUCK                     │
                                └───────────────────────────┘
```

## Relationships

| Relationship | Notation | Meaning | Example |
|---|---|---|---|
| Association | solid line | objects know each other | `Driver — Car` |
| Aggregation | hollow diamond ◇ | whole has parts that can exist alone | `Team ◇— Player` |
| Composition | filled diamond ◆ | whole owns parts' lifetime | `House ◆— Room` |
| Inheritance | solid line, hollow triangle △ | is-a | `Car △— Vehicle` |
| Realisation | dashed line, hollow triangle | implements interface | `EmailSender ┄△ Sender` |
| Dependency | dashed arrow | uses temporarily | `ReportService ┄> Clock` |

Add **multiplicity** at line ends: `1`, `0..1`, `*`, `1..*`.

How each relationship shows up in code:

| Relationship | Typical code |
|---|---|
| Association | a field referencing another object (`Car driver;`) |
| Aggregation | a collection of objects the owner didn't create and doesn't destroy (`List<Player> players` passed in) |
| Composition | the owner creates and fully controls the parts (`order.addLine(...)` creates `OrderLine`s internally) |
| Inheritance | `extends` / `: public Base` / `class Car(Vehicle)` |
| Realisation | `implements Sender` / pure virtual base / `Protocol` |
| Dependency | a method parameter or a local variable (`generate(report, clock)`) |

The diamond always sits on the **whole**: `House ◆— Room` means a house is composed of rooms.

Multiplicity examples:

```text
ParkingLot 1 ◆──── 1..* Floor          a lot has one or more floors; floors die with the lot
Floor      1 ◆──── *    Spot           a floor has any number of spots
Ticket     * ────── 1   Vehicle        many tickets over time can reference one vehicle
Spot       1 ────── 0..1 Vehicle       a spot holds at most one vehicle at a time
```

## A complete small example

```text
               «interface»
             PricingStrategy
            + price(ticket): Money
                 △        △
       ┄┄┄┄┄┄┄┄┄┄┘        └┄┄┄┄┄┄┄┄┄┄┄┄┄
  HourlyPricing                  FlatPricing

ParkingLot 1 ◆── 1..* Floor 1 ◆── * Spot
ParkingLot ──> PricingStrategy           (association: the lot uses a strategy)
EntryGate ┄┄> SpotAllocator              (dependency)
Ticket ── Vehicle, Ticket ── Spot

        Vehicle (abstract)
        △      △       △
      Car  Motorbike  Truck
```

Reading it out loud: "A parking lot is made of floors, which are made of spots. Pricing is a strategy interface with hourly and flat implementations, injected into the lot. Tickets link a vehicle to a spot. Vehicles form a small hierarchy." That one sentence is the summary an interviewer wants.

## Sequence diagrams

Show one scenario as messages over time. Great for explaining a flow before coding:

```text
Driver      EntryGate      SpotAllocator      TicketService
  │ arrive ──▶│                 │                   │
  │           │ findSpot(car) ─▶│                   │
  │           │◀── spot ────────│                   │
  │           │ issue(car, spot) ──────────────────▶│
  │◀── ticket ┤                                     │
```

Elements:

- **Lifelines**: one vertical line per participant (an object or an actor), left to right in rough order of involvement.
- **Messages**: solid arrows for calls; dashed arrows for returns (often omitted for brevity).
- **Activation bars**: thin rectangles showing when a participant is busy handling a call.
- **Fragments**: boxes labelled `alt` (if/else), `opt` (optional), `loop` around a group of messages.

```text
Rider        TripService        Matcher         DriverApp
  │ request ──▶│                   │                │
  │            │ findCandidates ──▶│                │
  │            │◀── [d1, d2, d3] ──│                │
  │            │ ┌ loop [until accepted or none left] ───────────┐
  │            │ │ offer(trip) ───────────────────────────────▶ │
  │            │ │◀────────────── accept / decline / timeout ── │
  │            │ └───────────────────────────────────────────────┘
  │◀ assigned ─┤                   │                │
```

Drawing the sequence often reveals missing pieces: "how does the gate know which spots are free?" means the allocator needs to be asked, which means it needs a data structure of free spots per type.

## State machine diagrams

When an object's behaviour depends on its status (orders, elevators, tickets, vending machines), draw its states and the events that move between them. It doubles as the specification for the State pattern or an enum-based transition table.

```text
          pay()           ship()           deliver()
CREATED ───────▶ PAID ───────▶ SHIPPED ───────▶ DELIVERED
   │              │
   │ cancel()     │ cancel() / refund
   ▼              ▼
CANCELLED ◀───────┘
```

Every arrow not drawn is an illegal transition the code must reject.

## From requirements to a class diagram

1. Underline the **nouns** in the requirements → candidate classes (lot, floor, spot, vehicle, ticket, payment).
2. Underline the **verbs** → candidate methods (park, unpark, pay, find spot).
3. Drop nouns that are just attributes (a "spot number" is a field, not a class).
4. Decide relationships and multiplicities.
5. Mark the **axes of change** as interfaces (pricing, spot allocation, payment method).
6. Walk the main use case as a sequence diagram; fix anything that doesn't work.

## Whiteboard tips

- Start with nouns from the requirements → candidate classes. Verbs → methods.
- Draw only the classes that matter for the flow you'll code.
- Mark interfaces and strategy points explicitly — that's where extensibility lives.
- Keep the diagram and code in sync; if you rename in code, rename on the board.
- Write key fields and methods, not every getter.
- Use plain arrows with labels when you forget a symbol; clarity beats notation.

## Text-based diagrams

In design documents, diagrams as text (PlantUML, Mermaid) can be versioned with the code and reviewed in pull requests:

```text
classDiagram
  class ParkingLot { -floors: List~Floor~ +park(v) Ticket }
  ParkingLot "1" *-- "1..*" Floor
  Vehicle <|-- Car
  PricingStrategy <|.. HourlyPricing
```

(That's Mermaid syntax: `*--` composition, `o--` aggregation, `<|--` inheritance, `<|..` realisation.)

## In depth: diagrams that communicate

### Relationship strength, weakest to strongest

1. **Dependency** (dashed arrow): uses temporarily, e.g. as a parameter.
2. **Association** (solid line): holds a reference.
3. **Aggregation** (hollow diamond): whole–part, part can live independently (Team ◇— Player).
4. **Composition** (filled diamond): part's lifetime is owned by the whole (Order ◆— OrderLine).
5. **Generalisation** (hollow triangle, solid line): inheritance; **realisation** (hollow triangle, dashed): implements an interface.

Add **multiplicities** at both ends (`1`, `0..1`, `*`, `1..*`) and role names where the meaning isn't obvious.

### A class diagram in text

```text
┌──────────────────────┐        ┌───────────────────────┐
│ ParkingLot           │1      *│ Level                 │
│ - levels: List<Level>│◆───────│ - spots: List<Spot>   │
│ + park(v): Ticket    │        │ + findSpot(v): Spot?  │
└──────────────────────┘        └───────────┬───────────┘
                                            │1
                                            ◆
                                            │*
                         ┌──────────────────┴────────────┐
                         │ Spot                          │
                         │ - type: SpotType              │
                         │ - vehicle: Vehicle?           │
                         │ + canFit(v: Vehicle): bool    │
                         └───────────────────────────────┘
```

### Sequence diagrams for behaviour

Use them for the one or two flows that matter most (park a car, process a payment): lifelines across the top, messages as arrows downward in time, activation bars for work, and `alt`/`opt`/`loop` fragments for branches. They reveal missing responsibilities: if an arrow has nowhere sensible to go, a class is missing.

### State diagrams for lifecycles

Orders, tickets, elevators and payments have states with legal transitions. Drawing them first prevents bugs like refunding an order that was never paid; the diagram translates directly into a state pattern or a transition table.

### Tools

Mermaid and PlantUML keep diagrams as text in the repo, reviewed like code. In interviews, a quick box-and-arrow sketch with multiplicities beats a perfect UML diagram that took 15 minutes.

## Common mistakes

- Drawing every class and getter; the diagram stops being readable.
- Putting the composition diamond on the wrong end.
- Inheritance where composition belongs (`Car extends Engine`).
- A diagram that no longer matches the code you wrote.

## Interview tips

- Spend about 5 minutes on the class diagram, then code; return to it if the design changes.
- Narrate the main flow with a quick sequence sketch.
- Point at the interfaces and say what new requirement each one absorbs.

## Recap

- Boxes with fields and methods; know the six relationships.
- Composition ◆ owns lifetime; aggregation ◇ doesn't.
- Use a sequence diagram to walk through the main flow, and a state diagram for lifecycles.
- Clarity and consistency with the code matter more than perfect notation.
