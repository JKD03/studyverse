## Intuition

A binary tree is a recursive structure: a node plus a left tree and a right tree. Almost every tree problem is solved by deciding **what each subtree should report back** and **what to do with it at the current node**.

```text
        1
       / \
      2   3        preorder  (root, L, R): 1 2 4 5 3
     / \           inorder   (L, root, R): 4 2 5 1 3
    4   5          postorder (L, R, root): 4 5 2 3 1
                   level order:            1 | 2 3 | 4 5
```

## Two styles of recursion

**Top-down** — pass information down (path sums, max on the path, bounds):

```python
def good_nodes(node, best=float("-inf")):
    if not node:
        return 0
    good = node.val >= best
    best = max(best, node.val)
    return good + good_nodes(node.left, best) + good_nodes(node.right, best)
```

**Bottom-up (post-order)** — subtrees return a summary (height, balanced?, gain):

```python
def diameter(root):
    best = 0
    def height(n):
        nonlocal best
        if not n:
            return 0
        l, r = height(n.left), height(n.right)
        best = max(best, l + r)      # path through n
        return 1 + max(l, r)         # what the parent can use
    height(root)
    return best
```

```cpp
int best = 0;
int height(TreeNode* n) {
    if (!n) return 0;
    int l = height(n->left), r = height(n->right);
    best = max(best, l + r);
    return 1 + max(l, r);
}
```

```java
int best = 0;
int height(TreeNode n) {
    if (n == null) return 0;
    int l = height(n.left), r = height(n.right);
    best = Math.max(best, l + r);
    return 1 + Math.max(l, r);
}
```

The same shape solves Balanced Binary Tree (return −1 on imbalance) and Maximum Path Sum (return `node.val + max(0, l, r)`, update global with `node.val + max(0,l) + max(0,r)`).

## Level order (BFS)

```python
from collections import deque
def level_order(root):
    if not root: return []
    q, out = deque([root]), []
    while q:
        level = []
        for _ in range(len(q)):          # exactly this level
            n = q.popleft()
            level.append(n.val)
            if n.left: q.append(n.left)
            if n.right: q.append(n.right)
        out.append(level)
    return out
```

Right side view = last of each level; zigzag = reverse odd levels.

## Lowest common ancestor

```python
def lca(root, p, q):
    if not root or root is p or root is q:
        return root
    l, r = lca(root.left, p, q), lca(root.right, p, q)
    return root if l and r else l or r
```

## Construction from traversals

Preorder's first element is the root; its index in inorder splits left/right subtree sizes. Use a value→index map for O(n).

## Trees as graphs

For "distance k from target" or "time to burn the tree", record parent pointers, then BFS outward in all three directions.

## Iterative traversals

Inorder with a stack: push the left spine, pop and visit, move to the right child, repeat. Morris traversal achieves O(1) extra space by temporarily threading right pointers.

## Complexity

O(n) time for traversals; O(h) stack space, where h is O(log n) when balanced and O(n) when skewed.

## Common mistakes

- Confusing depth (from root) with height (from leaves).
- Using a global variable without resetting it between test cases.
- Returning the wrong thing upward (full path instead of single-branch gain).

## Recap

- Decide what each subtree returns; combine at the node.
- BFS by level with `for _ in range(len(q))`.
- O(h) recursion space; skewed trees make h = n.
