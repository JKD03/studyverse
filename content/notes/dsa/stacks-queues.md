## Intuition

- **Stack (LIFO)**: the most recent unfinished thing is handled first — nested brackets, undo, recursion, expression parsing.
- **Queue (FIFO)**: process in arrival order — BFS, scheduling, buffering.
- **Deque**: both ends — sliding windows, 0-1 BFS.

Use the right library type: `list`/`collections.deque` (Python), `std::stack`/`std::queue`/`std::deque` (C++), `ArrayDeque` (Java — avoid the legacy `Stack` class).

## Parsing with a stack

```python
def is_valid(s):
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for ch in s:
        if ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
        else:
            stack.append(ch)
    return not stack
```

**Decode String** `3[a2[c]]` → push `(count, prefixSoFar)` on `[`; on `]` pop and build `prefix + inner * count`.

**Reverse Polish Notation**: push numbers; an operator pops b then a and pushes `a op b`. Order matters for `−` and `/` (and truncation toward zero).

**Basic Calculator** with parentheses: keep `result` and `sign`; on `(` push both and reset; on `)` pop and combine.

## Design problems

**Min Stack** — store `(value, min_so_far)` so `getMin` is O(1).

**Queue using two stacks** — push to `inbox`; on pop/peek, if `outbox` is empty, pour all of `inbox` into it. Each element moves once ⇒ amortised O(1).

```python
class MyQueue:
    def __init__(self):
        self.inbox, self.outbox = [], []
    def push(self, x):
        self.inbox.append(x)
    def pop(self):
        self.peek()
        return self.outbox.pop()
    def peek(self):
        if not self.outbox:
            while self.inbox:
                self.outbox.append(self.inbox.pop())
        return self.outbox[-1]
```

**Circular queue** — fixed array, `head` index and `size`; `tail = (head + size) % capacity`. This is the ring buffer behind many real producer/consumer systems.

## Simulation with a stack

**Asteroid Collision**: only a right-moving asteroid on the stack can hit a left-moving newcomer. Pop while the newcomer is bigger; handle equal sizes; push if it survives.

## Complexity

Push/pop/peek are O(1) (amortised for dynamic arrays and the two-stack queue).

## Common mistakes

- Popping from an empty stack — check first.
- Using `list.pop(0)` as a queue in Python (O(n)); use `deque.popleft()`.
- Integer division semantics differ: Python `//` floors, C++/Java truncate toward zero.

## Interview tips

- When you see nesting or "most recent", say "stack" early.
- For designs, state the amortised argument explicitly.

## Recap

- Stacks handle nesting and most-recent-first; queues handle arrival order.
- Two stacks make a queue with amortised O(1).
- Ring buffers implement bounded queues in O(1).
