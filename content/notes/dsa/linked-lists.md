## Intuition

A linked list stores elements in nodes that point to the next node. You trade O(1) random access for O(1) insertion/removal **once you hold the node**. Most interview problems are about rewiring pointers carefully.

```text
head → [1] → [2] → [3] → null          singly linked
null ← [1] ⇄ [2] ⇄ [3] → null          doubly linked
```

## Technique 1: the dummy head

When the head itself might change (deletions, merges), start with a sentinel. You return `dummy.next` at the end and never special-case the head.

```python
def merge_two(a, b):
    dummy = tail = ListNode()
    while a and b:
        if a.val <= b.val:
            tail.next, a = a, a.next
        else:
            tail.next, b = b, b.next
        tail = tail.next
    tail.next = a or b
    return dummy.next
```

## Technique 2: reversal

Keep three references and flip one arrow per step.

```python
def reverse(head):
    prev = None
    while head:
        nxt = head.next
        head.next = prev
        prev, head = head, nxt
    return prev
```

```cpp
ListNode* reverseList(ListNode* head) {
    ListNode* prev = nullptr;
    while (head) {
        ListNode* nxt = head->next;
        head->next = prev;
        prev = head;
        head = nxt;
    }
    return prev;
}
```

```java
ListNode reverseList(ListNode head) {
    ListNode prev = null;
    while (head != null) {
        ListNode nxt = head.next;
        head.next = prev;
        prev = head;
        head = nxt;
    }
    return prev;
}
```

**Reverse in k-groups**: check that k nodes remain, reverse exactly those, attach the tail to the result of processing the rest.

## Technique 3: gap pointers

To remove the nth node from the end, move `fast` n steps ahead, then advance both until `fast` reaches the end — `slow` is just before the target.

## Technique 4: combine primitives

Reorder List = find middle (fast/slow) + reverse second half + weave. Palindrome check = find middle + reverse + compare. Sort List = split at middle + merge sort.

## Design: LRU cache

```text
map: key → node                    (O(1) lookup)
list: MRU ⇄ … ⇄ LRU                (O(1) move-to-front / evict-tail)
get(k): move node to front, return value
put(k, v): update or insert at front; if over capacity, remove tail and its map entry
```

Sentinel head and tail nodes in the doubly linked list remove all boundary checks. In Python, `OrderedDict.move_to_end` gives the same behaviour; in Java, `LinkedHashMap` with access order.

## Complexity

| Operation | Singly | Doubly |
|---|---|---|
| Access kth | O(k) | O(k) |
| Insert/delete after a known node | O(1) | O(1) |
| Delete a known node | O(n) (need predecessor) | O(1) |

## Common mistakes

- Losing the rest of the list by overwriting `next` before saving it.
- Forgetting to set the new tail's `next` to null (creating cycles).
- Not handling lists of length 0, 1 or 2.

## Interview tips

- Draw the pointers on the whiteboard before coding; narrate each rewiring.
- Ask whether you may modify the input list.

## Recap

- Dummy heads remove edge cases; reversal is three pointers.
- Big problems are compositions of middle-finding, reversing and merging.
- LRU = hash map + doubly linked list.
