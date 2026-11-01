## Intuition

Move one pointer one step at a time and another two steps. On a straight list the fast one simply reaches the end first — and at that moment the slow one is in the **middle**. On a list with a cycle, the fast one enters the loop and eventually laps the slow one, so they **meet**.

```text
1 → 2 → 3 → 4 → 5
              ↑       ↓
              8 ← 7 ← 6        fast gains one node per step inside the loop
```

## Finding the middle

```python
slow = fast = head
while fast and fast.next:
    slow, fast = slow.next, fast.next.next
# slow is the middle (second middle for even lengths)
```

## Floyd's cycle detection and the entry point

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

## Implicit linked lists

Anything with a function `next(x)` forms a linked list:

- **Happy Number**: `next(n)` = sum of squared digits. Either it reaches 1 or loops.
- **Find the Duplicate Number**: index i points to `nums[i]`. Values in 1..n with n+1 slots guarantee two arrows into the duplicate — the cycle entry. O(n) time, O(1) space, array unmodified.

## Complexity

O(n) time, O(1) space — the selling point versus a visited hash set.

## Common mistakes

- Checking `fast.next.next` without checking `fast.next` first.
- Comparing values instead of node identity in cycle detection.
- Starting `fast` at `head.next` in one place and `head` in another, breaking the entry-point math.

## Recap

- Fast/slow gives the middle in one pass and detects cycles in O(1) space.
- After meeting, reset one pointer to the head to find the entry.
- Look for hidden `next()` functions to apply the same idea.
