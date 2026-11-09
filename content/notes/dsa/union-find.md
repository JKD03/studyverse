## The basics

Imagine a party where people arrive alone and gradually form friend groups: "Ana and Ben are friends", "Ben and Cy are friends". At any moment you want to answer "are Ana and Cy in the same group?" quickly, even as new friendships keep arriving.

**Union-find** (also called **disjoint set union**, DSU) is the data structure for exactly that. It keeps a collection of non-overlapping groups and supports:

- **find(x)**: which group is x in? It returns one member of the group, the **representative** (or root).
- **union(a, b)**: merge a's group with b's group.

Two elements are in the same group iff `find(a) == find(b)`.

Internally, each group is a tree. Every element points to a parent; the root points to itself. `find` follows parent pointers up to the root; `union` makes one root point to the other.

```text
parent: [0, 0, 1, 3, 3]

  0       3
  |       |
  1       4
  |
  2           groups: {0, 1, 2} and {3, 4}
```

## Intuition

Disjoint Set Union (DSU, union-find) maintains a collection of groups and supports two operations:

- `find(x)` — which group is x in? (returns a representative "root")
- `union(a, b)` — merge the groups of a and b.

It answers "are these connected?" incrementally as edges arrive — perfect for Kruskal's MST, redundant edges, and grouping by shared attributes.

### Why it needs optimising

The naive version can build long chains (union 0–1, 1–2, 2–3, …), making `find` O(n). Two tricks fix that:

1. **Union by size (or rank)**: attach the *smaller* tree under the larger one's root. Tree height then stays O(log n), because an element's depth only increases when its tree at least doubles in size.
2. **Path compression**: during `find`, point every node you pass directly (or halfway) to the root, so the next `find` is almost instant.

```text
before find(3):   0 ← 1 ← 2 ← 3       after:   0 ← 1
                                               0 ← 2
                                               0 ← 3      (all point straight at the root)
```

## Implementation with both optimisations

```python
class DSU:
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n
        self.components = n

    def find(self, x):
        while self.parent[x] != x:
            self.parent[x] = self.parent[self.parent[x]]   # path halving
            x = self.parent[x]
        return x

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False                                    # already connected
        if self.size[ra] < self.size[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra                                # union by size
        self.size[ra] += self.size[rb]
        self.components -= 1
        return True
```

```cpp
struct DSU {
    vector<int> p, sz;
    DSU(int n) : p(n), sz(n, 1) { iota(p.begin(), p.end(), 0); }
    int find(int x) { return p[x] == x ? x : p[x] = find(p[x]); }
    bool unite(int a, int b) {
        a = find(a); b = find(b);
        if (a == b) return false;
        if (sz[a] < sz[b]) swap(a, b);
        p[b] = a; sz[a] += sz[b];
        return true;
    }
};
```

```java
class DSU {
    int[] p, sz;
    DSU(int n) { p = new int[n]; sz = new int[n]; for (int i = 0; i < n; i++) { p[i] = i; sz[i] = 1; } }
    int find(int x) { return p[x] == x ? x : (p[x] = find(p[x])); }
    boolean union(int a, int b) {
        a = find(a); b = find(b);
        if (a == b) return false;
        if (sz[a] < sz[b]) { int t = a; a = b; b = t; }
        p[b] = a; sz[a] += sz[b];
        return true;
    }
}
```

With path compression **and** union by rank/size, each operation is amortised O(α(n)) — effectively constant.

α is the inverse Ackermann function, which grows so slowly that it's at most 4 for any n that fits in the universe. In interviews, "amortised nearly O(1)" is the right phrase.

The `union` returning `False` when the elements were already connected is useful: that's exactly the signal for "this edge would create a cycle".

### Trace

```text
n = 5, unions: (0,1) (2,3) (1,3) (0,4)

union(0,1): roots 0,1 → parent[1]=0, size[0]=2        groups {0,1} {2} {3} {4}
union(2,3): roots 2,3 → parent[3]=2, size[2]=2        groups {0,1} {2,3} {4}
union(1,3): roots 0,2 (equal size) → parent[2]=0      groups {0,1,2,3} {4}
union(0,4): roots 0,4 → parent[4]=0                   groups {0,1,2,3,4}
components: 5 → 4 → 3 → 2 → 1
```

## Patterns

- **Cycle detection**: an edge whose endpoints already share a root is redundant.
- **Component counting**: start with n, decrement on each successful union. Network Connected needs `components − 1` cables (and at least n − 1 edges).
- **Grouping by shared attribute**: Accounts Merge unions emails that appear in the same account, then groups emails by root. Map strings to integer ids first.
- **Offline constraints**: Satisfiability of Equality Equations — union all `==` first, then any `!=` inside one set is a contradiction.
- **Rows and columns as nodes**: Most Stones Removed — union each stone's row with its column (offset columns by 10⁴); answer = stones − components.
- **Component sizes**: Making a Large Island — label each island and its size, then for each 0 add sizes of *distinct* neighbouring roots.

### Redundant Connection

A tree with one extra edge: return the edge that creates the cycle.

```python
def find_redundant_connection(edges):
    dsu = DSU(len(edges) + 1)               # nodes are 1..n
    for a, b in edges:
        if not dsu.union(a, b):
            return [a, b]                   # already connected → this edge closes a cycle
```

### Number of Islands II (grid, cells added over time)

Each time a land cell is added, count it as a new component, then union it with each neighbouring land cell (each successful union removes one component). Flatten `(r, c)` to `r * C + c`. BFS would have to recount from scratch after every addition; DSU handles each in near O(1).

### Weighted union-find (Evaluate Division)

Store, alongside each parent pointer, the ratio `value(x) / value(parent(x))`. Path compression multiplies ratios along the way. Then `a / b` = `weight(a) / weight(b)` when they share a root. The same idea tracks parity (is x in the same "colour" as its root?) for bipartite checks online.

### Kruskal's MST

Sort edges by weight; add each edge whose endpoints aren't already connected. DSU makes the "already connected?" check near O(1), so the sort (O(E log E)) dominates. See the MST notes.

## DSU vs. BFS/DFS

Both find components. DSU wins when edges arrive incrementally or you need repeated connectivity checks; BFS/DFS wins when you also need paths or distances. DSU can't delete edges.

| Need | DSU | BFS/DFS |
|---|---|---|
| Components after all edges are known | fine | fine |
| Connectivity after each new edge | near O(1) per edge | recompute each time |
| Path or distance between two nodes | no | yes |
| Removing edges | no (process offline in reverse) | yes |

**Deletions trick**: if edges are only removed, process the operations *in reverse*, so removals become additions (offline reversal).

## Complexity

Initialisation O(n); each `find`/`union` amortised O(α(n)). Space O(n).

Union by size alone gives O(log n) per operation; path compression alone gives amortised O(log n); both together give O(α(n)).

## Going deeper

- **Rollback DSU**: skip path compression, record each union on a stack, and undo them in reverse. Used for offline dynamic connectivity and divide-and-conquer over time.
- **Persistent DSU** keeps every version of the structure, for queries like "were a and b connected after the first k edges?".
- **DSU on trees / small-to-large merging** reuses the "attach the smaller to the larger" idea to merge sets of data (not just ids) in O(n log n) total.
- **Kruskal's reconstruction tree** builds a tree of union operations; queries like "the minimum maximum edge on any path between u and v" become LCA queries.

## Common mistakes

- Comparing `parent[a] == parent[b]` instead of `find(a) == find(b)`.
- Union without find — linking non-roots corrupts the structure.
- Recursion depth in Python's recursive `find` — use the iterative version.
- Forgetting to map non-integer keys (emails, coordinates) to ids, or offsetting rows and columns into the same id range.
- Counting components by `len(set(parent))` without calling `find` first (parents may not be roots).

## Interview tips

- Write the DSU class first: it's 15 lines and makes the main solution short.
- Say "union by size + path compression, so near-constant amortised".
- Explain what the elements are (cells, emails, rows and columns) before what gets unioned.

## Recap

- `find` + `union` with path compression and union by size ≈ O(1).
- Detect cycles, count components, group by shared keys.
- Weighted DSU tracks ratios or parity along the way.
- Can't undo unions; reverse the timeline for deletions.
