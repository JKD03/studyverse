## Can we keep a searchable list as scores arrive?

A sorted array makes lookups easy but inserting a score can shift every later entry. Suppose a node holds 50, with smaller scores to its left and larger ones to its right.

To insert 42 you can ignore the entire right side. Repeat until there is an empty spot. The savings depend on keeping the two sides reasonably balanced.

## The basics

A **binary search tree (BST)** is a binary tree that keeps its keys in order, so you can search it the way you'd search a sorted array, but also insert and delete quickly.

The idea is the same as binary search: at each node, compare your key with the node's key. Smaller? Go left. Bigger? Go right. Every step discards a whole subtree.

```python
def search(node, key):
    while node and node.val != key:
        node = node.left if key < node.val else node.right
    return node
```

| Structure | Search | Insert | Delete | Keeps order? |
|---|---|---|---|---|
| Sorted array | O(log n) | O(n) | O(n) | yes |
| Hash map | O(1) avg | O(1) avg | O(1) avg | no |
| Balanced BST | O(log n) | O(log n) | O(log n) | yes |

A BST is the structure to reach for when you need both fast updates *and* ordered queries: "what's the smallest key ≥ x?", "list everything between a and b", "what's the 5th smallest?".

## The invariant

In a binary search tree, for every node: all keys in the left subtree < node.key < all keys in the right subtree. That one rule gives you:

- **Search, insert, delete** in O(h).
- **Inorder traversal = sorted order.**
- Floor/ceiling, predecessor/successor and range queries.

```text
        8
      /   \
     3     10
    / \      \
   1   6      14
      / \    /
     4   7  13          inorder: 1 3 4 6 7 8 10 13 14
```

Note the rule is about *whole subtrees*, not just children: 7 is in 8's left subtree, so 7 must be less than 8, even though 7's parent is 6.

## Insert

Walk down as if searching; when you fall off the tree, attach the new node there.

```python
def insert(node, key):
    if not node:
        return TreeNode(key)
    if key < node.val:
        node.left = insert(node.left, key)
    elif key > node.val:
        node.right = insert(node.right, key)
    return node                     # return the (possibly new) subtree root
```

```cpp
TreeNode* insert(TreeNode* n, int key) {
    if (!n) return new TreeNode(key);
    if (key < n->val) n->left = insert(n->left, key);
    else if (key > n->val) n->right = insert(n->right, key);
    return n;
}
```

```java
TreeNode insert(TreeNode n, int key) {
    if (n == null) return new TreeNode(key);
    if (key < n.val) n.left = insert(n.left, key);
    else if (key > n.val) n.right = insert(n.right, key);
    return n;
}
```

The new node is always added as a leaf; existing nodes never move.

## Balance matters

A BST built from sorted input degenerates into a linked list: h = n. Self-balancing trees (AVL, Red-Black) keep h = O(log n) by rotating after inserts and deletes. You won't implement them in an interview, but you should know that `TreeMap`, `std::map` and `std::set` are Red-Black trees with O(log n) operations.

```text
insert 1, 2, 3, 4 in order:      1
                                  \
                                   2
                                    \
                                     3        h = n − 1 → every operation O(n)
                                      \
                                       4
```

A **rotation** rearranges three nodes so a tall side becomes shorter while keeping the BST order:

```text
    x                y
     \     left     / \
      y   ─────→   x   z
       \  rotate
        z
```

**AVL** trees keep heights of siblings within 1 (stricter, faster lookups); **Red-Black** trees allow more imbalance but need fewer rotations on update (faster writes). Both guarantee O(log n).

**Building a balanced BST from a sorted array**: pick the middle element as the root and recurse on each half. The result has height O(log n).

```python
def sorted_array_to_bst(a, lo=0, hi=None):
    if hi is None: hi = len(a) - 1
    if lo > hi: return None
    mid = (lo + hi) // 2
    root = TreeNode(a[mid])
    root.left = sorted_array_to_bst(a, lo, mid - 1)
    root.right = sorted_array_to_bst(a, mid + 1, hi)
    return root
```

## Validate with bounds

Checking only immediate children is wrong — a deep descendant can violate an ancestor.

```python
def is_valid(node, lo=float("-inf"), hi=float("inf")):
    if not node:
        return True
    if not (lo < node.val < hi):
        return False
    return is_valid(node.left, lo, node.val) and is_valid(node.right, node.val, hi)
```

```cpp
bool valid(TreeNode* n, long lo, long hi) {
    if (!n) return true;
    if (n->val <= lo || n->val >= hi) return false;
    return valid(n->left, lo, n->val) && valid(n->right, n->val, hi);
}
```

```java
boolean valid(TreeNode n, long lo, long hi) {
    if (n == null) return true;
    if (n.val <= lo || n.val >= hi) return false;
    return valid(n.left, lo, n.val) && valid(n.right, n.val, hi);
}
```

(Use `long` bounds so nodes equal to `Integer.MIN_VALUE`/`MAX_VALUE` work.)

An equivalent check: do an inorder traversal and confirm each value is strictly greater than the previous one.

```text
looks valid at every parent–child pair, but isn't:
        5
       / \
      1   6
         / \
        3   7       3 is in 5's right subtree but 3 < 5
```

## Delete

1. Leaf → remove.
2. One child → replace the node with that child.
3. Two children → copy the **inorder successor** (min of right subtree) into the node, then delete the successor from the right subtree.

```python
def delete(node, key):
    if not node:
        return None
    if key < node.val:
        node.left = delete(node.left, key)
    elif key > node.val:
        node.right = delete(node.right, key)
    else:
        if not node.left: return node.right       # 0 or 1 child
        if not node.right: return node.left
        succ = node.right
        while succ.left:
            succ = succ.left                      # smallest in the right subtree
        node.val = succ.val
        node.right = delete(node.right, succ.val)
    return node
```

Why the successor: it's the next key in sorted order, so putting it in the deleted node's place keeps everything on the left smaller and everything on the right larger. The successor has no left child, so deleting it is the easy case.

## Ordered queries

**Floor** (largest key ≤ x) and **ceiling** (smallest key ≥ x) walk down once, remembering the best candidate:

```python
def floor(node, x):
    best = None
    while node:
        if node.val == x: return x
        if node.val < x:
            best = node.val          # candidate; maybe something bigger to the right
            node = node.right
        else:
            node = node.left
    return best
```

**Range sum / range listing** (all keys in [lo, hi]): skip the left subtree when `node.val < lo` and the right when `node.val > hi`. Output-sensitive: O(h + k) for k results.

**Inorder successor of a node**: if it has a right subtree, the leftmost node there; otherwise, the nearest ancestor for which this node is in the left subtree (walk from the root, recording the last node where you went left).

## LCA in a BST

Walk from the root: if both p and q are smaller, go left; if both larger, go right; otherwise the current node is the split point — the LCA. O(h), no recursion needed.

## Kth smallest and iterators

Inorder with an explicit stack lets you stop after k pops — and the same stack powers a BST iterator with O(h) memory and amortised O(1) `next()`.

```python
class BSTIterator:
    def __init__(self, root):
        self.st = []
        self._push_left(root)
    def _push_left(self, n):
        while n:
            self.st.append(n)
            n = n.left
    def next(self):
        n = self.st.pop()
        self._push_left(n.right)
        return n.val
    def has_next(self):
        return bool(self.st)
```

If kth-smallest queries are frequent and the tree changes, store the **size of each subtree** in its node: go left if k ≤ size(left), answer the node if k = size(left) + 1, otherwise go right with k − size(left) − 1. That's an *order-statistic tree*.

**Two Sum IV (BST)**: run a forward iterator and a reverse iterator and move them like two pointers on a sorted array: O(n) time, O(h) space.

## Recover a swapped BST

In the inorder sequence, a swap creates one descent (adjacent swap) or two descents (non-adjacent). Record the first `prev > curr` pair's `prev` and the last pair's `curr`, then swap their values.

```text
correct inorder: 1 2 3 4 5 6
swap 2 and 5:    1 5 3 4 2 6     descents: 5>3 and 4>2 → first = 5, second = 2
```

## Library equivalents

| Need | Python | Java | C++ |
|---|---|---|---|
| Sorted set | `sortedcontainers.SortedList` (or `bisect` on a list) | `TreeSet` | `std::set` |
| Sorted map | `SortedDict` | `TreeMap` | `std::map` |
| Floor / ceiling | `bisect_right − 1` / `bisect_left` | `floor`, `ceiling`, `floorKey` | `prev(upper_bound)`, `lower_bound` |
| Allow duplicates | `SortedList` | `TreeMap<key, count>` | `std::multiset` |

## Complexity

| Operation | Balanced | Skewed |
|---|---|---|
| Search/insert/delete | O(log n) | O(n) |
| Inorder traversal | O(n) | O(n) |
| Floor/ceiling/successor | O(log n) | O(n) |
| Range query with k results | O(log n + k) | O(n) |

## Going deeper

- **Treaps** combine a BST on keys with a heap on random priorities: expected O(log n) height without rotation-heavy bookkeeping, and easy split/merge.
- **B-trees and B+ trees** are BSTs with many keys per node, tuned for disks: each node is a disk page, so a lookup touches only 3–4 pages for billions of rows. Every major database index is one (see the DB notes).
- **Skip lists** give the same ordered operations with randomised linked lists; Redis sorted sets use them.
- **Augmented trees** store extra data per node (subtree size, subtree sum, max end of an interval) to answer richer queries in O(log n), e.g. interval trees.

## In depth: balanced trees and order statistics

### Why balance matters

Every BST operation costs O(h). Inserting sorted keys into a plain BST produces a chain with h = n. Self-balancing trees keep h = O(log n) by rotating after updates:

- **AVL**: every node's subtrees differ in height by at most 1. Very strictly balanced, so lookups are fast; more rotations on writes.
- **Red-black**: colours plus rules (no red node has a red child; every root-to-leaf path has the same number of black nodes) guarantee h ≤ 2 log₂(n + 1). Fewer rotations; used by Java's `TreeMap`, C++'s `std::map` and the Linux scheduler.
- **Treaps and skip lists** use randomness for expected O(log n).
- **B-trees** have hundreds of keys per node, so a tree over a billion keys is only 3–4 levels deep: ideal for disks and databases.

A rotation is a local rearrangement of three pointers that preserves in-order sequence:

```python
def rotate_right(y):
    x = y.left
    y.left = x.right       # x's right subtree moves under y
    x.right = y
    return x               # x is the new subtree root
```

### Order statistics

Store each node's subtree size. Then the k-th smallest element is found by comparing k with the left subtree's size, and "rank of x" sums the sizes of left subtrees you pass. Both take O(h). This answers Kth Smallest Element in a BST in O(h) per query after updates, and powers Count of Smaller Numbers After Self (or use a Fenwick tree).

### Using BST order

- **Validate**: pass down (low, high) bounds; checking only children misses violations deeper in the tree.
- **Successor**: if the node has a right subtree, go right then all the way left; otherwise it's the nearest ancestor you reached by going left.
- **Range queries**: prune subtrees outside [lo, hi] (Range Sum of BST).
- **Iterator**: keep a stack of the left spine; `next()` pops, then pushes the left spine of the popped node's right child. Amortised O(1), O(h) memory.
- **Recover a BST** with two swapped nodes: in-order traversal finds the first and last places where `prev > cur`; Morris traversal makes it O(1) space.

### In practice

Python has no built-in balanced BST; use `sortedcontainers.SortedList` (a list of sorted lists, very fast in practice) or `bisect` on a list for small sizes. In Java, `TreeMap.floorKey`, `ceilingKey`, `headMap` and `tailMap` answer most "nearest key" questions directly.

### Problem ladder

Foundation: Search in a BST, Insert into a BST, Minimum Absolute Difference in BST, Convert Sorted Array to BST. Core: Validate BST, Kth Smallest Element in a BST, Lowest Common Ancestor of a BST, Delete Node in a BST, BST Iterator, Two Sum IV, Trim a BST, Inorder Successor. Advanced: Recover Binary Search Tree, Serialize and Deserialize BST, Count of Smaller Numbers After Self, Contains Duplicate III (ordered set), Largest BST Subtree, My Calendar I.

## Common mistakes

- Validating only parent–child pairs.
- Duplicate-key policy unclear — ask whether duplicates go left, right or are disallowed.
- Forgetting to return the (possibly new) subtree root in recursive insert/delete.
- Claiming O(log n) for a plain BST without saying "if balanced".
- Using `int` bounds when node values can be the integer limits.

## Interview tips

- State the invariant out loud; most BST solutions follow directly from it.
- Use inorder = sorted whenever a question is really about sorted order.
- Ask whether the tree is balanced before quoting complexities.

## Recap

- Left < node < right everywhere → inorder is sorted.
- Validate with (low, high) bounds.
- Delete with two children → swap in the inorder successor.
- Real libraries keep trees balanced; plain BSTs can degrade to O(n).
