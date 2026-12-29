## How do you splice a song into a playlist?

You have a reference to song A, which leads to C. In a packed list, inserting B can mean shifting the whole tail. What if each song simply remembered its successor?

Let B point to C before changing A to point to B. Two links change and the rest stay put. Finding A in the first place can still take a long walk.

## The basics

A **linked list** is a chain of **nodes**. Each node holds a value and a reference (pointer) to the next node. The list itself is just a reference to the first node, the **head**; the last node points to `null`.

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next
```

```cpp
struct ListNode {
    int val;
    ListNode* next;
    ListNode(int v) : val(v), next(nullptr) {}
};
```

```java
class ListNode {
    int val;
    ListNode next;
    ListNode(int val) { this.val = val; }
}
```

Unlike an array, the nodes can live anywhere in memory. You can't jump to the 5th element; you have to follow `next` five times. In exchange, once you're holding a node, inserting or removing next to it only changes a couple of pointers, with no shifting.

| | Array | Linked list |
|---|---|---|
| Access by index | O(1) | O(n) |
| Insert/delete at the front | O(n) | O(1) |
| Insert/delete next to a node you hold | O(n) | O(1) |
| Memory | compact, cache-friendly | an extra pointer per node, scattered |

Traversal is the basic loop you'll write in every problem:

```python
node = head
while node:
    print(node.val)
    node = node.next
```

## Intuition

A linked list stores elements in nodes that point to the next node. You trade O(1) random access for O(1) insertion/removal **once you hold the node**. Most interview problems are about rewiring pointers carefully.

```text
head → [1] → [2] → [3] → null          singly linked
null ← [1] ⇄ [2] ⇄ [3] → null          doubly linked
```

Variants you should recognise:

- **Singly linked**: `next` only. Most interview problems.
- **Doubly linked**: `prev` and `next`. Removing a node you hold is O(1). Used in LRU caches and browser history.
- **Circular**: the tail points back to the head. Round-robin scheduling, Josephus problem.

### Inserting and deleting

```text
insert X after node A:      A → B        becomes   A → X → B
  X.next = A.next           (first, so B isn't lost)
  A.next = X

delete the node after A:    A → X → B    becomes   A → B
  A.next = A.next.next
```

Order matters: if you set `A.next = X` first, you've lost your only reference to B.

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

Remove all nodes with value `val` shows why the dummy helps: the first several nodes may all need deleting.

```python
def remove_elements(head, val):
    dummy = ListNode(0, head)
    prev = dummy
    while prev.next:
        if prev.next.val == val:
            prev.next = prev.next.next     # skip it; don't advance prev
        else:
            prev = prev.next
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

Tracing the reversal on a three-node list:

```text
prev=null  head=1 → 2 → 3
step 1:  null ← 1    2 → 3        prev=1 head=2
step 2:  null ← 1 ← 2    3        prev=2 head=3
step 3:  null ← 1 ← 2 ← 3         prev=3 head=null  → return 3
```

The recursive version: reverse the rest, then make the next node point back at you.

```python
def reverse_rec(head):
    if not head or not head.next:
        return head
    new_head = reverse_rec(head.next)
    head.next.next = head
    head.next = None
    return new_head
```

It's elegant but uses O(n) stack, which can overflow on long lists.

**Reverse a sublist (positions left..right)**: walk a `prev` pointer to just before `left`, then repeatedly move the node after the current one to the front of the sublist. One pass, O(1) space.

**Reverse in k-groups**: check that k nodes remain, reverse exactly those, attach the tail to the result of processing the rest.

## Technique 3: gap pointers

To remove the nth node from the end, move `fast` n steps ahead, then advance both until `fast` reaches the end — `slow` is just before the target.

```python
def remove_nth_from_end(head, n):
    dummy = ListNode(0, head)
    slow = fast = dummy
    for _ in range(n + 1):        # gap of n + 1 so slow stops *before* the target
        fast = fast.next
    while fast:
        slow, fast = slow.next, fast.next
    slow.next = slow.next.next
    return dummy.next
```

**Intersection of two lists**: walk pointer A through list A then list B, and pointer B through B then A. Both travel `lenA + lenB` steps, so they arrive at the intersection node at the same time (or both reach `null` if there isn't one).

## Technique 4: combine primitives

Reorder List = find middle (fast/slow) + reverse second half + weave. Palindrome check = find middle + reverse + compare. Sort List = split at middle + merge sort.

```python
def reorder_list(head):            # L0 → Ln → L1 → Ln−1 → …
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
    second = reverse(slow.next)
    slow.next = None               # cut the list in two
    first = head
    while second:
        a, b = first.next, second.next
        first.next, second.next = second, a
        first, second = a, b
```

**Add Two Numbers** (digits stored in reverse) is a merge-style walk with a carry: sum the two digits plus carry, create a node for `sum % 10`, carry `sum // 10`, and don't forget a final carry node.

**Merge k sorted lists**: push each list's head into a min-heap, pop the smallest, push its successor: O(N log k). Pairwise divide-and-conquer merging is also O(N log k).

**Copy List with Random Pointer**: either a hash map from old node → new node (O(n) space), or interleave copies (`A → A' → B → B'`), set `A'.random = A.random.next`, then unweave (O(1) extra space).

## Design: LRU cache

```text
map: key → node                    (O(1) lookup)
list: MRU ⇄ … ⇄ LRU                (O(1) move-to-front / evict-tail)
get(k): move node to front, return value
put(k, v): update or insert at front; if over capacity, remove tail and its map entry
```

Sentinel head and tail nodes in the doubly linked list remove all boundary checks. In Python, `OrderedDict.move_to_end` gives the same behaviour; in Java, `LinkedHashMap` with access order.

```python
class Node:
    def __init__(self, k=0, v=0):
        self.k, self.v, self.prev, self.next = k, v, None, None

class LRUCache:
    def __init__(self, capacity):
        self.cap, self.map = capacity, {}
        self.head, self.tail = Node(), Node()        # sentinels
        self.head.next, self.tail.prev = self.tail, self.head

    def _remove(self, n):
        n.prev.next, n.next.prev = n.next, n.prev

    def _push_front(self, n):
        n.next, n.prev = self.head.next, self.head
        self.head.next.prev = n
        self.head.next = n

    def get(self, k):
        if k not in self.map: return -1
        n = self.map[k]
        self._remove(n); self._push_front(n)
        return n.v

    def put(self, k, v):
        if k in self.map: self._remove(self.map[k])
        n = self.map[k] = Node(k, v)
        self._push_front(n)
        if len(self.map) > self.cap:
            lru = self.tail.prev
            self._remove(lru)
            del self.map[lru.k]
```

## Complexity

| Operation | Singly | Doubly |
|---|---|---|
| Access kth | O(k) | O(k) |
| Insert/delete after a known node | O(1) | O(1) |
| Delete a known node | O(n) (need predecessor) | O(1) |
| Search by value | O(n) | O(n) |

## Going deeper

- **Why linked lists are slow in practice.** Each `next` is likely a cache miss. Python lists, Java `ArrayList` and C++ `vector` beat linked lists for most workloads even when Big-O says otherwise. Linked structures win when you hold node references and splice often (LRU, free lists, adjacency lists).
- **Deleting a node given only that node** (not the head): copy the next node's value into it and delete the next node instead. It fails for the tail, and it's a trick, not a real deletion; say so.
- **Skip lists** add express lanes on top of a sorted linked list, giving O(log n) expected search. Redis uses them for sorted sets.
- **XOR linked lists** store `prev XOR next` in one field to save memory: a curiosity, not something to use.

## In depth: pointer manipulation without fear

### Draw before you code

Most linked-list bugs come from losing a reference. Before writing code, draw three nodes and decide, for each assignment, what you must save first. A reliable order when reversing:

```python
def reverse_between(head, left, right):
    dummy = ListNode(0, head)
    prev = dummy
    for _ in range(left - 1):
        prev = prev.next
    cur = prev.next
    for _ in range(right - left):
        nxt = cur.next            # node to move
        cur.next = nxt.next       # unlink it
        nxt.next = prev.next      # insert it right after prev
        prev.next = nxt
    return dummy.next
```

This "move the next node to the front" form reverses a sublist in one pass with no extra memory.

### The reusable building blocks

Hard problems are combinations of four small routines. Write each once and reuse it:

1. **Find the middle** with fast/slow pointers.
2. **Reverse** a list (or the first k nodes) iteratively.
3. **Merge** two sorted lists with a dummy head.
4. **Split** a list after n nodes, returning the rest.

Sort List = split at middle + recurse + merge (O(n log n), O(log n) stack; a bottom-up version merges runs of size 1, 2, 4, … for O(1) space). Reorder List = middle + reverse second half + interleave. Palindrome List = middle + reverse + compare.

### Designing with linked lists

- **LRU cache**: a hash map from key to node plus a doubly linked list ordered by recency. Use dummy head and tail nodes so insertion and removal never special-case the ends.
- **LFU cache**: key → node, frequency → doubly linked list, plus the current minimum frequency.
- **Skip lists** stack sorted linked lists with random "express lanes", giving expected O(log n) search; Redis sorted sets use them.

### Deep copies

Copy List with Random Pointer: either map each old node to its copy (O(n) space) or interleave copies (`A → A' → B → B'`), set `A'.random = A.random.next`, then unweave. The interleaving trick is a classic O(1)-space answer.

### Memory and performance

Each node is a separate allocation with a pointer (8 bytes) plus object overhead, scattered across memory. Traversal is cache-unfriendly, so arrays often win in practice even for insert-heavy workloads at small sizes. Linked lists shine when you already hold a node reference and need O(1) splice or removal.

### Problem ladder

Foundation: Reverse Linked List, Merge Two Sorted Lists, Remove Linked List Elements, Middle of the Linked List. Core: Remove Nth Node From End, Reorder List, Add Two Numbers, Copy List with Random Pointer, Odd Even Linked List, Rotate List, Swap Nodes in Pairs, Sort List, LRU Cache. Advanced: Reverse Nodes in k-Group, Merge k Sorted Lists, LFU Cache, Design Skiplist.

## Common mistakes

- Losing the rest of the list by overwriting `next` before saving it.
- Forgetting to set the new tail's `next` to null (creating cycles).
- Not handling lists of length 0, 1 or 2.
- Dereferencing `node.next.next` without checking `node.next` first.
- Returning `head` instead of `dummy.next` after the head may have changed.

## Interview tips

- Draw the pointers on the whiteboard before coding; narrate each rewiring.
- Ask whether you may modify the input list.
- Reach for a dummy node any time the head might change.
- Many hard list problems are 2–3 easy primitives in a row; name them.

## Recap

- Dummy heads remove edge cases; reversal is three pointers.
- Save `next` before rewiring.
- Gap pointers find the kth from the end in one pass.
- Big problems are compositions of middle-finding, reversing and merging.
- LRU = hash map + doubly linked list.
