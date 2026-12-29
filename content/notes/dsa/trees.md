## How tall is a reporting structure?

One manager has two teams. One team goes down three levels and the other only one. Adding their depths would count sideways movement as distance.

Ask each team for its own height, keep the larger answer and add one for the manager. Hierarchies split naturally into smaller versions of the same question.

## The basics

A **tree** is a set of nodes connected by edges with one special node, the **root**, and no cycles. Every node except the root has exactly one **parent**. A **binary tree** limits each node to at most two children, called **left** and **right**.

```python
class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right
```

```cpp
struct TreeNode {
    int val;
    TreeNode *left, *right;
    TreeNode(int v) : val(v), left(nullptr), right(nullptr) {}
};
```

```java
class TreeNode {
    int val;
    TreeNode left, right;
    TreeNode(int val) { this.val = val; }
}
```

Vocabulary you'll hear constantly:

| Term | Meaning |
|---|---|
| Leaf | a node with no children |
| Depth of a node | number of edges from the root down to it (root has depth 0) |
| Height of a node | number of edges on the longest path down to a leaf |
| Height of the tree | height of the root |
| Subtree | a node together with all its descendants |
| Ancestor / descendant | anything above / below on the path to the root |

Shapes that matter:

- **Full**: every node has 0 or 2 children.
- **Complete**: every level is full except possibly the last, which fills from the left. Heaps are complete trees, which is why they fit in an array.
- **Perfect**: every level is completely full: 2^(h+1) − 1 nodes.
- **Balanced**: left and right subtree heights differ by at most 1 everywhere, so the height is O(log n).
- **Skewed / degenerate**: every node has one child; really a linked list, height n − 1.

Trees model anything hierarchical: file systems, HTML documents, organisation charts, expression parsing (`(2 + 3) * 4`), decision processes.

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

When to use each traversal:

| Traversal | Use it when… |
|---|---|
| Preorder | you need the parent before the children: copying/serialising a tree, passing values down |
| Inorder | the tree is a BST: inorder gives sorted order |
| Postorder | you need the children's answers first: heights, sizes, deleting a tree, evaluating expressions |
| Level order | you need levels or the shortest number of edges from the root |

```python
def preorder(n, out):
    if not n: return
    out.append(n.val)
    preorder(n.left, out)
    preorder(n.right, out)
```

The three depth-first traversals differ only in *where* the `append` sits relative to the two recursive calls.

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

The key distinction in these "global answer" problems: what you **return to the parent** (a path that continues upward, so it can use only one branch) is different from what you **record as a candidate answer** (a path that bends at this node and can use both branches).

### Small problems, one line each

```python
def max_depth(n): return 0 if not n else 1 + max(max_depth(n.left), max_depth(n.right))
def invert(n):
    if n: n.left, n.right = invert(n.right), invert(n.left)
    return n
def same_tree(a, b):
    if not a or not b: return a is b
    return a.val == b.val and same_tree(a.left, b.left) and same_tree(a.right, b.right)
def is_symmetric(root):
    def mirror(a, b):
        if not a or not b: return a is b
        return a.val == b.val and mirror(a.left, b.right) and mirror(a.right, b.left)
    return mirror(root, root)
```

**Path Sum** (root-to-leaf sum equals target): pass `target − node.val` down; at a leaf, check it's 0. **Path Sum III** (any downward path) uses prefix sums along the root-to-node path with a hash map, the same trick as counting subarrays with sum k.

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

Other level-based problems: minimum depth (BFS stops at the first leaf, which can be much faster than DFS), average of each level, connecting each node to its right neighbour (Populating Next Right Pointers), and maximum width (number nodes by heap index: left child `2i`, right child `2i + 1`, width = last − first + 1 per level).

## Lowest common ancestor

```python
def lca(root, p, q):
    if not root or root is p or root is q:
        return root
    l, r = lca(root.left, p, q), lca(root.right, p, q)
    return root if l and r else l or r
```

How to read it: each call returns "p or q (or their LCA) if found in this subtree, else null". If both sides report something, this node is where the paths split, so it's the LCA. In a BST it's simpler: walk down from the root until p and q fall on different sides.

## Construction from traversals

Preorder's first element is the root; its index in inorder splits left/right subtree sizes. Use a value→index map for O(n).

```python
def build_tree(preorder, inorder):
    idx = {v: i for i, v in enumerate(inorder)}
    it = iter(preorder)
    def build(lo, hi):                     # inorder range [lo, hi]
        if lo > hi: return None
        root = TreeNode(next(it))
        mid = idx[root.val]
        root.left = build(lo, mid - 1)     # build left first: preorder order
        root.right = build(mid + 1, hi)
        return root
    return build(0, len(inorder) - 1)
```

Preorder + inorder or postorder + inorder determine a tree with distinct values uniquely; preorder + postorder alone does not (unless the tree is full).

**Serialize and Deserialize**: preorder with a marker for null children (`1,2,#,#,3,4,#,#,5,#,#`) is enough to rebuild the tree exactly, because the markers record its shape.

## Trees as graphs

For "distance k from target" or "time to burn the tree", record parent pointers, then BFS outward in all three directions.

## Iterative traversals

Inorder with a stack: push the left spine, pop and visit, move to the right child, repeat. Morris traversal achieves O(1) extra space by temporarily threading right pointers.

```python
def preorder_iterative(root):
    if not root: return []
    out, st = [], [root]
    while st:
        n = st.pop()
        out.append(n.val)
        if n.right: st.append(n.right)   # right first, so left is processed first
        if n.left: st.append(n.left)
    return out
```

Postorder iteratively: do a modified preorder (root, right, left) and reverse the output.

## Complexity

O(n) time for traversals; O(h) stack space, where h is O(log n) when balanced and O(n) when skewed. BFS uses O(w) space where w is the widest level (up to n/2 for a complete tree).

## Going deeper

- **Counting nodes in a complete tree** in O(log² n): compare the leftmost and rightmost depths; if equal, the subtree is perfect (2^h − 1 nodes); otherwise recurse.
- **Binary lifting** precomputes each node's 2^k-th ancestor to answer LCA queries in O(log n) after O(n log n) setup.
- **Euler tour**: recording entry and exit times in a DFS turns "is u an ancestor of v?" into an interval check and subtree queries into range queries.
- **Tree DP**: many problems ("House Robber III", "Binary Tree Cameras") return a small tuple per node, e.g. (best if this node is used, best if it isn't).
- **N-ary trees and tries** generalise children from two to many; the same recursion applies with a loop over children.

## In depth: traversals without a stack

### Morris in-order traversal

Recursive and stack-based traversals use O(h) extra memory. **Morris traversal** uses O(1) by temporarily threading each node's in-order predecessor back to it:

1. If the current node has no left child, visit it and go right.
2. Otherwise find its predecessor (rightmost node of the left subtree).
   - If the predecessor's right pointer is empty, point it at the current node (create a thread) and go left.
   - If it already points at the current node, the left subtree is done: remove the thread, visit the node, go right.

```python
def morris_inorder(root):
    out, cur = [], root
    while cur:
        if not cur.left:
            out.append(cur.val)
            cur = cur.right
            continue
        pred = cur.left
        while pred.right and pred.right is not cur:
            pred = pred.right
        if pred.right is None:
            pred.right = cur          # thread back
            cur = cur.left
        else:
            pred.right = None         # restore the tree
            out.append(cur.val)
            cur = cur.right
    return out
```

Each edge is walked at most a few times, so it's still O(n) time. The tree is modified during the walk and restored by the end, so it isn't safe while other threads read the tree.

### Reconstructing trees

- Pre-order + in-order, or post-order + in-order, determine a tree uniquely when values are distinct. The root comes from pre/post-order; its position in the in-order sequence splits left from right.
- Pre-order + post-order alone are **not** enough: a node with one child could have it on either side.
- With null markers, a single pre-order (or level-order) sequence is enough; that's how LeetCode serialises trees.

### Height, diameter and the "return one thing, record another" trick

Many hard tree problems compute one value to return to the parent and update a different global answer at each node: diameter (return height, record left + right), maximum path sum (return the best downward path, record the best bent path), longest univalue path, and binary tree cameras (return a state). Recognising this shape turns most "hard" tree problems into a single post-order DFS.

## Common mistakes

- Confusing depth (from root) with height (from leaves).
- Using a global variable without resetting it between test cases.
- Returning the wrong thing upward (full path instead of single-branch gain).
- Treating a node with one child as a leaf in "minimum depth" (a leaf has *no* children).
- Forgetting the null checks before reading `node.left.val`.

## Interview tips

- Decide what the recursive function returns, in one sentence, before coding.
- Test on an empty tree, a single node, and a skewed tree.
- Mention the O(h) space and that a skewed tree makes it O(n).

## Recap

- Decide what each subtree returns; combine at the node.
- Preorder passes down, postorder collects up, inorder sorts a BST, BFS gives levels.
- BFS by level with `for _ in range(len(q))`.
- O(h) recursion space; skewed trees make h = n.
