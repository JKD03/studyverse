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

## Whiteboard tips

- Start with nouns from the requirements → candidate classes. Verbs → methods.
- Draw only the classes that matter for the flow you'll code.
- Mark interfaces and strategy points explicitly — that's where extensibility lives.
- Keep the diagram and code in sync; if you rename in code, rename on the board.

## Recap

- Boxes with fields and methods; know the six relationships.
- Composition ◆ owns lifetime; aggregation ◇ doesn't.
- Use a sequence diagram to walk through the main flow.
