## What an MST is

Given a connected, undirected, weighted graph, a **minimum spanning tree** connects every vertex using V − 1 edges with the smallest possible total weight. Applications: laying cable or pipe, clustering, approximating harder problems.

## The cut property (why greedy works)

For any partition of the vertices into two sides, the lightest edge crossing the partition belongs to some MST. Both classic algorithms are just different ways of repeatedly applying this.

## Kruskal: sort edges, union greedily

```python
def kruskal(n, edges):              # edges = [(w, u, v)]
    dsu = DSU(n)
    total = used = 0
    for w, u, v in sorted(edges):
        if dsu.union(u, v):
            total += w
            used += 1
            if used == n - 1:
                break
    return total if used == n - 1 else None   # None ⇒ disconnected
```

O(E log E) for sorting; DSU operations are nearly constant.

## Prim: grow one tree

Start anywhere; repeatedly add the cheapest edge leaving the tree.

```python
import heapq
def prim(n, adj):                   # adj[u] = [(w, v)]
    seen = [False] * n
    pq = [(0, 0)]
    total = 0
    while pq:
        w, u = heapq.heappop(pq)
        if seen[u]:
            continue
        seen[u] = True
        total += w
        for wv, v in adj[u]:
            if not seen[v]:
                heapq.heappush(pq, (wv, v))
    return total
```

```cpp
// O(V^2) Prim for dense graphs (e.g. all pairs of points)
int primDense(const vector<vector<int>>& pts) {
    int n = pts.size(), total = 0;
    vector<int> best(n, INT_MAX); vector<bool> in(n, false);
    best[0] = 0;
    for (int it = 0; it < n; ++it) {
        int u = -1;
        for (int i = 0; i < n; ++i) if (!in[i] && (u == -1 || best[i] < best[u])) u = i;
        in[u] = true; total += best[u];
        for (int v = 0; v < n; ++v) if (!in[v]) {
            int d = abs(pts[u][0] - pts[v][0]) + abs(pts[u][1] - pts[v][1]);
            best[v] = min(best[v], d);
        }
    }
    return total;
}
```

```java
// O(V^2) Prim for dense graphs (e.g. all pairs of points)
int primDense(int[][] pts) {
    int n = pts.length, total = 0;
    int[] best = new int[n]; boolean[] in = new boolean[n];
    Arrays.fill(best, Integer.MAX_VALUE); best[0] = 0;
    for (int it = 0; it < n; it++) {
        int u = -1;
        for (int i = 0; i < n; i++) if (!in[i] && (u == -1 || best[i] < best[u])) u = i;
        in[u] = true; total += best[u];
        for (int v = 0; v < n; v++) if (!in[v]) {
            int d = Math.abs(pts[u][0] - pts[v][0]) + Math.abs(pts[u][1] - pts[v][1]);
            best[v] = Math.min(best[v], d);
        }
    }
    return total;
}
```

## Which one?

| Situation | Choose |
|---|---|
| Edge list given, sparse graph | Kruskal |
| Dense / complete graph (points on a plane) | Prim O(V²) |
| Adjacency list, medium density | Prim with heap O(E log V) |

## Interview twists

- **Critical vs. pseudo-critical edges**: an edge is critical if excluding it raises the MST weight (or disconnects); pseudo-critical if forcing it in still achieves the minimum.
- **Two-person traversal** (Remove Max Number of Edges): add shared edges to both DSUs first, then each person's own edges; edges that fail to union are removable.
- **Virtual node**: "build a well or connect to a neighbour" becomes an MST with a super-source connected to every house by its well cost.

## Common mistakes

- Forgetting to check that the result spans all vertices (disconnected input).
- Applying MST ideas to directed graphs (that's a different problem — arborescences).
- Confusing MST with shortest-path trees; they're generally different.

## Recap

- Cut property ⇒ greedy is optimal.
- Kruskal = sort + DSU; Prim = grow with a heap (or O(V²) for dense).
- V − 1 edges or the graph wasn't connected.
