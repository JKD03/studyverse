## Who gets served next?

Three customers arrive A, B, C. A should get served first. Now type A, B, C and press Undo. C should disappear first.

The same arrivals demand opposite removal orders. A queue keeps the oldest item ready. A stack keeps the newest one ready.

## The basics

A **stack** and a **queue** are both containers that restrict *which* element you can take out next.

- **Stack**: like a pile of plates. You add (`push`) on top and remove (`pop`) from the top. The last item in is the first out: **LIFO**.
- **Queue**: like a line at a counter. You add (`enqueue`) at the back and remove (`dequeue`) from the front. The first item in is the first out: **FIFO**.

```text
stack:  push 1, push 2, push 3 → [1, 2, 3]   pop → 3
queue:  add 1, add 2, add 3    → [1, 2, 3]   remove → 1
```

| Operation | Stack | Queue |
|---|---|---|
| Add | `push` (top) | `enqueue` / `offer` (back) |
| Remove | `pop` (top) | `dequeue` / `poll` (front) |
| Look without removing | `peek` / `top` | `peek` / `front` |
| Cost | O(1) | O(1) |

Both are usually built on a dynamic array (stack) or a ring buffer / linked list (queue). The restriction is the point: it makes the code's intent obvious and every operation O(1).

## Intuition

- **Stack (LIFO)**: the most recent unfinished thing is handled first — nested brackets, undo, recursion, expression parsing.
- **Queue (FIFO)**: process in arrival order — BFS, scheduling, buffering.
- **Deque**: both ends — sliding windows, 0-1 BFS.

Use the right library type: `list`/`collections.deque` (Python), `std::stack`/`std::queue`/`std::deque` (C++), `ArrayDeque` (Java — avoid the legacy `Stack` class).

```python
stack = []
stack.append(1); stack.append(2)
top = stack[-1]; stack.pop()

from collections import deque
q = deque()
q.append(1); q.append(2)
front = q.popleft()
```

```cpp
stack<int> st; st.push(1); st.push(2); int top = st.top(); st.pop();
queue<int> q;  q.push(1);  q.push(2);  int front = q.front(); q.pop();
```

```java
Deque<Integer> st = new ArrayDeque<>(); st.push(1); st.push(2); int top = st.peek(); st.pop();
Deque<Integer> q = new ArrayDeque<>();  q.offer(1); q.offer(2); int front = q.poll();
```

### The call stack

Every function call pushes a *frame* (its local variables and where to return) onto the program's call stack; returning pops it. That's why recursion and an explicit stack are interchangeable, and why very deep recursion causes a *stack overflow*. Converting recursive DFS into a loop with your own stack is a common follow-up.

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

```cpp
bool isValid(string s) {
    stack<char> st;
    for (char c : s) {
        if (c == '(' || c == '[' || c == '{') { st.push(c); continue; }
        if (st.empty()) return false;
        char o = st.top(); st.pop();
        if ((c == ')' && o != '(') || (c == ']' && o != '[') || (c == '}' && o != '{')) return false;
    }
    return st.empty();
}
```

```java
boolean isValid(String s) {
    Deque<Character> st = new ArrayDeque<>();
    for (char c : s.toCharArray()) {
        if (c == '(' || c == '[' || c == '{') { st.push(c); continue; }
        if (st.isEmpty()) return false;
        char o = st.pop();
        if ((c == ')' && o != '(') || (c == ']' && o != '[') || (c == '}' && o != '{')) return false;
    }
    return st.isEmpty();
}
```

Why a stack: the bracket that must close next is always the most recently opened one.

**Decode String** `3[a2[c]]` → push `(count, prefixSoFar)` on `[`; on `]` pop and build `prefix + inner * count`.

```python
def decode_string(s):
    stack, cur, num = [], "", 0
    for c in s:
        if c.isdigit():
            num = num * 10 + int(c)
        elif c == "[":
            stack.append((cur, num))
            cur, num = "", 0
        elif c == "]":
            prev, k = stack.pop()
            cur = prev + cur * k
        else:
            cur += c
    return cur          # "3[a2[c]]" → "accaccacc"
```

**Reverse Polish Notation**: push numbers; an operator pops b then a and pushes `a op b`. Order matters for `−` and `/` (and truncation toward zero).

```text
["2", "1", "+", "3", "*"]
push 2, push 1, "+" → pop 1, pop 2 → push 3, push 3, "*" → push 9
```

**Basic Calculator** with parentheses: keep `result` and `sign`; on `(` push both and reset; on `)` pop and combine.

**Simplify Path** (`/a/./b/../../c/` → `/c`): split on `/`, push directory names, pop on `..`, ignore `.` and empty parts.

**Removing adjacent duplicates** ("abbaca" → "ca"): push characters; if the new one equals the top, pop instead. The stack holds the answer so far.

## Design problems

**Min Stack** — store `(value, min_so_far)` so `getMin` is O(1).

```python
class MinStack:
    def __init__(self):
        self.st = []                     # (value, min of everything up to here)
    def push(self, x):
        m = min(x, self.st[-1][1]) if self.st else x
        self.st.append((x, m))
    def pop(self): self.st.pop()
    def top(self): return self.st[-1][0]
    def getMin(self): return self.st[-1][1]
```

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

**Stack using queues** — after pushing x, rotate the queue (pop from the front and push to the back) `size − 1` times so x is at the front. Push becomes O(n), pop O(1).

**Circular queue** — fixed array, `head` index and `size`; `tail = (head + size) % capacity`. This is the ring buffer behind many real producer/consumer systems.

```text
capacity 5, head = 3, size = 3:   [ e | _ | _ | c | d ]     items in order: c, d, e
enqueue x → slot (3 + 3) % 5 = 1
```

## Simulation with a stack

**Asteroid Collision**: only a right-moving asteroid on the stack can hit a left-moving newcomer. Pop while the newcomer is bigger; handle equal sizes; push if it survives.

```python
def asteroid_collision(asteroids):
    st = []
    for a in asteroids:
        alive = True
        while alive and a < 0 and st and st[-1] > 0:
            if st[-1] < -a:
                st.pop()                 # top explodes, keep checking
            elif st[-1] == -a:
                st.pop(); alive = False  # both explode
            else:
                alive = False            # newcomer explodes
        if alive:
            st.append(a)
    return st
```

**Daily Temperatures, Next Greater Element, Stock Span**: these use a *monotonic* stack (next topic).

## Queues in practice

- **BFS** explores a graph level by level because a queue hands back nodes in the order they were discovered.
- **Task scheduling** (Task Scheduler, round-robin): a queue of waiting work; a cooldown can be modelled with a second queue of `(ready_time, task)`.
- **Moving average / recent counter**: keep a queue of recent timestamps and pop from the front while the oldest is too old.
- **Priority queue** is a different structure (a heap): it hands back the *smallest* element, not the oldest. See the heaps topic.

## Complexity

Push/pop/peek are O(1) (amortised for dynamic arrays and the two-stack queue).

## Going deeper

- **Expression evaluation with precedence**: Dijkstra's shunting-yard algorithm uses an operator stack to convert infix (`3 + 4 * 2`) to postfix, respecting precedence and parentheses. Basic Calculator II is a simplified version: apply `*` and `/` immediately, push `+` and `−` terms, sum the stack at the end.
- **Bounded queues and backpressure**: real systems use fixed-size ring buffers; when full, producers block or drop. Message queues (Kafka, SQS) are this idea at scale (see the HLD notes).
- **Lock-free queues** for multi-threaded code use atomic compare-and-swap on head and tail indices.
- **Deque as both**: a deque can serve as a stack and a queue at once, which is why Java recommends `ArrayDeque` for both.

## In depth: ring buffers and deques

A **ring buffer** (circular buffer) stores a fixed-capacity queue in an array, with indices that wrap around using modulo. It never moves elements, never allocates after creation, and is cache-friendly, which is why it's used in audio pipelines, network card queues, logging and the LMAX Disruptor.

```python
class RingBuffer:
    def __init__(self, capacity):
        self.buf = [None] * capacity
        self.head = 0          # index of the oldest element
        self.size = 0

    def push(self, x):
        if self.size == len(self.buf):
            raise OverflowError("full")
        self.buf[(self.head + self.size) % len(self.buf)] = x
        self.size += 1

    def pop(self):
        if self.size == 0:
            raise IndexError("empty")
        x = self.buf[self.head]
        self.buf[self.head] = None
        self.head = (self.head + 1) % len(self.buf)
        self.size -= 1
        return x
```

Design choices:

- **Full vs empty**: tracking `size` (as above) is clearest. Alternatively keep `head` and `tail` and leave one slot unused, so `head == tail` means empty and `(tail + 1) % n == head` means full.
- **Overwrite policy**: logging and metrics buffers often overwrite the oldest entry when full instead of rejecting.
- **Power-of-two capacity** lets you replace `% n` with `& (n − 1)`.
- A **single-producer, single-consumer** ring buffer can be lock-free: the producer only writes `tail`, the consumer only writes `head`, and memory barriers order the reads and writes.

### Deques

Python's `collections.deque` is a doubly linked list of fixed-size blocks, giving O(1) appends and pops at both ends but O(n) indexing in the middle. Java's `ArrayDeque` is a growable ring buffer. Both are the right tool for BFS queues, sliding-window maxima and work-stealing schedulers. Never use `list.pop(0)` as a queue in Python: it shifts every element.

### Amortised analysis of a queue from two stacks

Push onto `in`; to pop, if `out` is empty, move everything from `in` to `out`, then pop `out`. One pop can cost O(n), but each element moves from `in` to `out` exactly once, so any sequence of m operations costs O(m) in total: **amortised O(1)** per operation. The same accounting argument explains dynamic array appends and monotonic stacks.

## Common mistakes

- Popping from an empty stack — check first.
- Using `list.pop(0)` as a queue in Python (O(n)); use `deque.popleft()`.
- Integer division semantics differ: Python `//` floors, C++/Java truncate toward zero.
- Java's `Stack` and `Vector` are synchronised legacy classes; `ArrayDeque` is faster.
- In Java, `push`/`pop` on an `ArrayDeque` work at the *front*; `offer`/`poll` add at the back and remove from the front. Mixing them up turns a queue into a stack.

## Interview tips

- When you see nesting or "most recent", say "stack" early.
- For designs, state the amortised argument explicitly.
- Narrate the stack contents for a short example; it shows the interviewer your invariant.

## Recap

- Stacks handle nesting and most-recent-first; queues handle arrival order.
- Recursion is an implicit stack; you can always make it explicit.
- Two stacks make a queue with amortised O(1).
- Ring buffers implement bounded queues in O(1).
