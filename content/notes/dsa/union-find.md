## Intuition

Disjoint Set Union (DSU, union-find) maintains a collection of groups and supports two operations:

- `find(x)` — which group is x in? (returns a representative "root")
- `union(a, b)` — merge the groups of a and b.

It answers "are these connected?" incrementally as edges arrive — perfect for Kruskal's MST, redundant edges, and grouping by shared attributes.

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

## Patterns

- **Cycle detection**: an edge whose endpoints already share a root is redundant.
- **Component counting**: start with n, decrement on each successful union. Network Connected needs `components − 1` cables (and at least n − 1 edges).
- **Grouping by shared attribute**: Accounts Merge unions emails that appear in the same account, then groups emails by root. Map strings to integer ids first.
- **Offline constraints**: Satisfiability of Equality Equations — union all `==` first, then any `!=` inside one set is a contradiction.
- **Rows and columns as nodes**: Most Stones Removed — union each stone's row with its column (offset columns by 10⁴); answer = stones − components.
- **Component sizes**: Making a Large Island — label each island and its size, then for each 0 add sizes of *distinct* neighbouring roots.

## DSU vs. BFS/DFS

Both find components. DSU wins when edges arrive incrementally or you need repeated connectivity checks; BFS/DFS wins when you also need paths or distances. DSU can't delete edges.

## Common mistakes

- Comparing `parent[a] == parent[b]` instead of `find(a) == find(b)`.
- Union without find — linking non-roots corrupts the structure.
- Recursion depth in Python's recursive `find` — use the iterative version.

## Recap

- `find` + `union` with path compression and union by size ≈ O(1).
- Detect cycles, count components, group by shared keys.
- Can't undo unions.
