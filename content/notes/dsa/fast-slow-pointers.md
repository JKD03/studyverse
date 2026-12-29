## Will this chain ever end?

A points to B, B to C, C to D and D back to B. Walking until you see an end will run forever. Recording visited nodes works but needs storage for each one.

Send one walker one link at a time and another two. Inside a loop the faster one gains one place per turn and must catch the slower one. On an open chain it reaches the end.

## The basics

The fast/slow pointer technique (also called the *tortoise and hare*) walks two pointers through the same sequence at different speeds, usually one step and two steps at a time. It solves two classic problems without any extra memory:

1. **Where is the middle?** When the fast pointer reaches the end, the slow one has gone half as far.
2. **Is there a loop?** If the sequence loops back on itself, the fast pointer can never reach an end; it keeps going round and eventually catches up with the slow one from behind.

Think of two runners on a track. On a straight road, the faster one finishes first. On a circular track, the faster one laps the slower one: they *must* meet.

## Intuition

Move one pointer one step at a time and another two steps. On a straight list the fast one simply reaches the end first — and at that moment the slow one is in the **middle**. On a list with a cycle, the fast one enters the loop and eventually laps the slow one, so they **meet**.

```text
1 → 2 → 3 → 4 → 5
              ↑       ↓
              8 ← 7 ← 6        fast gains one node per step inside the loop
```

Why they can't "jump over" each other: once both are inside the loop, the gap between them shrinks by exactly one node per step (fast moves 2, slow moves 1). A gap that shrinks by one each step must hit zero.

## Finding the middle

```python
slow = fast = head
while fast and fast.next:
    slow, fast = slow.next, fast.next.next
# slow is the middle (second middle for even lengths)
```

```cpp
ListNode* middleNode(ListNode* head) {
    ListNode *slow = head, *fast = head;
    while (fast && fast->next) { slow = slow->next; fast = fast->next->next; }
    return slow;
}
```

```java
ListNode middleNode(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) { slow = slow.next; fast = fast.next.next; }
    return slow;
}
```

On odd and even lengths:

```text
odd:   1 2 3 4 5        slow ends at 3
even:  1 2 3 4 5 6      slow ends at 4 (second middle)
```

Need the **first** middle for even lengths (common when you split a list in two, e.g. merge sort)? Start `fast` at `head.next`, or loop `while fast.next and fast.next.next`. Pick one convention and check it on lengths 1, 2, 3 and 4.

## Floyd's cycle detection and the entry point

Detecting a cycle only needs the first phase:

```python
def has_cycle(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
        if slow is fast:
            return True
    return False
```

Finding where the cycle starts adds a second phase:

```python
def detect_cycle(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
        if slow is fast:
            slow = head
            while slow is not fast:
                slow, fast = slow.next, fast.next
            return slow          # entry of the cycle
    return None
```

```cpp
ListNode* detectCycle(ListNode* head) {
    ListNode *slow = head, *fast = head;
    while (fast && fast->next) {
        slow = slow->next; fast = fast->next->next;
        if (slow == fast) {
            slow = head;
            while (slow != fast) { slow = slow->next; fast = fast->next; }
            return slow;
        }
    }
    return nullptr;
}
```

```java
ListNode detectCycle(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) {
        slow = slow.next; fast = fast.next.next;
        if (slow == fast) {
            slow = head;
            while (slow != fast) { slow = slow.next; fast = fast.next; }
            return slow;
        }
    }
    return null;
}
```

**Why resetting to head works.** Let a = distance from head to entry, b = distance from entry to meeting point, c = cycle length. When they meet, fast has travelled twice as far: 2(a + b) = a + b + kc, so a = kc − b. Walking a steps from the head and a steps from the meeting point (which is b into the cycle) lands both at the entry.

A worked example makes the algebra concrete:

```text
1 → 2 → 3 → 4 → 5
        ↑       ↓
        7  ←    6           entry = node 3, a = 2 (1 → 2 → 3), cycle 3→4→5→6→7→3, c = 5

step:  0  1  2  3  4  5
slow:  1  2  3  4  5  6
fast:  1  3  5  7  4  6     → they meet at node 6, so b = 3 (3 → 4 → 5 → 6)
check: a = kc − b → 2 = 1·5 − 3 ✓
phase 2: from 1 and from 6, one step each: (2, 7) → (3, 3) → meet at the entry, node 3
```

**Cycle length**: once they meet, keep one pointer still and walk the other around until it returns, counting steps.

### The alternative: a visited set

```python
def detect_cycle_set(head):
    seen = set()
    while head:
        if head in seen: return head
        seen.add(head)
        head = head.next
    return None
```

Simpler to explain, but O(n) extra memory. Interviewers usually ask for the O(1)-space version as the follow-up, so lead with the set if you like, then improve.

## Implicit linked lists

Anything with a function `next(x)` forms a linked list:

- **Happy Number**: `next(n)` = sum of squared digits. Either it reaches 1 or loops.
- **Find the Duplicate Number**: index i points to `nums[i]`. Values in 1..n with n+1 slots guarantee two arrows into the duplicate — the cycle entry. O(n) time, O(1) space, array unmodified.

```python
def is_happy(n):
    def nxt(x):
        return sum(int(d) ** 2 for d in str(x))
    slow, fast = n, nxt(n)
    while fast != 1 and slow != fast:
        slow, fast = nxt(slow), nxt(nxt(fast))
    return fast == 1

def find_duplicate(nums):
    slow = fast = nums[0]
    while True:
        slow, fast = nums[slow], nums[nums[fast]]
        if slow == fast: break
    slow = nums[0]
    while slow != fast:
        slow, fast = nums[slow], nums[fast]
    return slow
```

Other functional graphs: repeated application of any function on a finite set (a random number generator's state, `x → x² mod m`) must eventually cycle. Pollard's rho factoring algorithm uses exactly this.

## Problems built on the middle

- **Palindrome Linked List**: find the middle, reverse the second half, compare the halves, (optionally) reverse back to restore the input.
- **Reorder List**: middle + reverse + weave.
- **Sort List**: split at the middle, sort each half, merge (merge sort on a list).
- **Delete the Middle Node**: walk `slow` one node behind the middle (start `fast` two ahead), then unlink.

## Complexity

O(n) time, O(1) space — the selling point versus a visited hash set.

For cycle detection, slow walks at most a + c steps before they meet, so the whole thing is O(a + c) = O(n).

## Going deeper

- **Brent's algorithm** detects cycles with fewer function evaluations: one pointer stays put while the other walks a power-of-two number of steps, then teleports. Useful when `next(x)` is expensive.
- **Why speeds 1 and 2?** Any two different speeds would eventually meet in a cycle, but 1 and 2 make the gap shrink by exactly one per step, so they can't skip past each other, and the entry-point algebra stays simple.
- **Arrays as graphs.** "Values 1..n in an array of size n + 1" is the hint that each index has exactly one outgoing edge, which makes it a functional graph: a set of "rho" shapes, tails leading into cycles.

## In depth: Floyd's algorithm, proved

### Why the pointers meet

Once both pointers are inside a cycle of length c, the fast pointer gains one node on the slow pointer each step. The gap shrinks by exactly 1, so it reaches 0 within c steps; it can't jump over. Total time is O(tail + c) = O(n).

### Why resetting finds the cycle entry

Let `a` be the distance from the head to the entry, and `b` the distance from the entry to the meeting point. When they meet, slow has walked `a + b`, fast has walked `2(a + b)`, and fast's extra distance is a whole number of laps: `a + b = k·c`. So `a = k·c − b`: walking `a` steps from the meeting point lands exactly on the entry (it finishes the lap, plus whole laps). Start one pointer at the head and one at the meeting point, move both one step at a time, and they meet at the entry.

```python
def detect_cycle(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
        if slow is fast:
            slow = head
            while slow is not fast:
                slow, fast = slow.next, fast.next
            return slow
    return None
```

### Implicit linked lists

Any function `f` from a finite set to itself defines a "list" `x, f(x), f(f(x)), …` that must eventually cycle. That turns several array and number problems into cycle detection:

- **Find the Duplicate Number**: `f(i) = nums[i]`. With n + 1 values in 1..n, two indices point to the duplicate, which is the cycle's entry. O(n) time, O(1) space, array unmodified.
- **Happy Number**: `f(n) = sum of squared digits`; either reaches 1 or cycles.
- **Circular Array Loop**: follow jumps, but only through elements moving in the same direction, and reject self-loops.
- **Pollard's rho** factorisation uses `f(x) = x² + c mod n` and Floyd (or Brent) to find a factor.

### Middle-finding variants

`while fast and fast.next` stops slow at the second middle of an even list; starting `fast = head.next` stops at the first middle, which is what you want when you'll split the list (Sort List) or delete the middle node.

### Brent's algorithm

Brent's variant keeps one pointer still and teleports it to the other after 1, 2, 4, 8, … steps. It evaluates `f` fewer times than Floyd, which matters when `f` is expensive.

### Problem ladder

Foundation: Linked List Cycle, Middle of the Linked List, Happy Number. Core: Linked List Cycle II, Palindrome Linked List, Delete the Middle Node, Remove Nth Node From End, Reorder List, Maximum Twin Sum of a Linked List. Advanced: Find the Duplicate Number, Circular Array Loop, Intersection of Two Linked Lists (two-pointer length trick).

## Common mistakes

- Checking `fast.next.next` without checking `fast.next` first.
- Comparing values instead of node identity in cycle detection.
- Starting `fast` at `head.next` in one place and `head` in another, breaking the entry-point math.
- Forgetting that an empty list or a one-node list without a cycle must return immediately.
- Modifying the list (reversing half) and not restoring it when the problem says not to change the input.

## Interview tips

- Say what each pointer represents before you start, and why they must meet.
- If asked "why does resetting to head find the entry?", write the 2(a + b) = a + b + kc line.
- Test on lengths 1, 2, 3 and 4, and on a cycle that starts at the head.

## Recap

- Fast/slow gives the middle in one pass and detects cycles in O(1) space.
- After meeting, reset one pointer to the head to find the entry.
- Look for hidden `next()` functions to apply the same idea.
- Middle-finding is the first step of palindrome, reorder and sort on lists.
