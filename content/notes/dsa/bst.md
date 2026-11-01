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

## Balance matters

A BST built from sorted input degenerates into a linked list: h = n. Self-balancing trees (AVL, Red-Black) keep h = O(log n) by rotating after inserts and deletes. You won't implement them in an interview, but you should know that `TreeMap`, `std::map` and `std::set` are Red-Black trees with O(log n) operations.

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

## Delete

1. Leaf → remove.
2. One child → replace the node with that child.
3. Two children → copy the **inorder successor** (min of right subtree) into the node, then delete the successor from the right subtree.

## LCA in a BST

Walk from the root: if both p and q are smaller, go left; if both larger, go right; otherwise the current node is the split point — the LCA. O(h), no recursion needed.

## Kth smallest and iterators

Inorder with an explicit stack lets you stop after k pops — and the same stack powers a BST iterator with O(h) memory and amortised O(1) `next()`.

## Recover a swapped BST

In the inorder sequence, a swap creates one descent (adjacent swap) or two descents (non-adjacent). Record the first `prev > curr` pair's `prev` and the last pair's `curr`, then swap their values.

## Complexity

| Operation | Balanced | Skewed |
|---|---|---|
| Search/insert/delete | O(log n) | O(n) |
| Inorder traversal | O(n) | O(n) |

## Common mistakes

- Validating only parent–child pairs.
- Duplicate-key policy unclear — ask whether duplicates go left, right or are disallowed.
- Forgetting to return the (possibly new) subtree root in recursive insert/delete.

## Recap

- Left < node < right everywhere → inorder is sorted.
- Validate with (low, high) bounds.
- Real libraries keep trees balanced; plain BSTs can degrade to O(n).
