## How cheaply can we connect every office?

Three offices can be joined by cables costing 2, 3 and 9. Buying all three wastes money because the first two already connect everyone.

Choose cheap links that join separate groups. A link inside a group adds cost without reaching a new office. The aim is the total installation bill across the network.

## The basics

Suppose you must connect several towns with roads (or houses with cable, or computers with network links), every possible link has a cost, and you want *every* town reachable from every other for the least total cost. You don't need every link, just enough to connect everything, and you never want a loop, because a loop always contains a link you could drop.

A set of edges that connects all V vertices with no cycles is a **spanning tree**; it always has exactly **V − 1 edges**. A **minimum spanning tree (MST)** is a spanning tree with the smallest total weight.

```text
graph:                         MST (total 1 + 2 + 4 = 7):
A ──1── B                      A ──1── B
│ ╲     │                              │
5   3   2                              2
│     ╲ │                              │
D ──4── C                      D ──4── C

edges: A–B 1, B–C 2, A–C 3, C–D 4, A–D 5
A–C (3) and A–D (5) are left out: each would close a loop
```

The Kruskal section below traces how this tree is found.

Two facts to remember:

- An MST exists only for a **connected**, **undirected** graph. For a disconnected one, you get a minimum spanning *forest*.
- The MST may not be unique (when weights tie), but its total weight is.

## What an MST is

Given a connected, undirected, weighted graph, a **minimum spanning tree** connects every vertex using V − 1 edges with the smallest possible total weight. Applications: laying cable or pipe, clustering, approximating harder problems.

## The cut property (why greedy works)

For any partition of the vertices into two sides, the lightest edge crossing the partition belongs to some MST. Both classic algorithms are just different ways of repeatedly applying this.

Why: take an MST that *doesn't* use that lightest crossing edge e. Adding e creates a cycle, and that cycle must cross the partition somewhere else, through some edge f that is at least as heavy. Swap f for e: still a spanning tree, no heavier. So some MST contains e.

The mirror image is the **cycle property**: the heaviest edge on any cycle is not needed (when weights are distinct, it's in no MST).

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

```cpp
long long kruskal(int n, vector<array<int,3>> edges) {      // {w, u, v}
    sort(edges.begin(), edges.end());
    DSU dsu(n);
    long long total = 0; int used = 0;
    for (auto& [w, u, v] : edges)
        if (dsu.unite(u, v)) { total += w; if (++used == n - 1) break; }
    return used == n - 1 ? total : -1;
}
```

```java
long kruskal(int n, int[][] edges) {                          // {w, u, v}
    Arrays.sort(edges, (a, b) -> Integer.compare(a[0], b[0]));
    DSU dsu = new DSU(n);
    long total = 0; int used = 0;
    for (int[] e : edges)
        if (dsu.union(e[1], e[2])) { total += e[0]; if (++used == n - 1) break; }
    return used == n - 1 ? total : -1;
}
```

O(E log E) for sorting; DSU operations are nearly constant.

Trace:

```text
vertices A B C D, edges sorted by weight:
A–B 1, B–C 2, A–C 3, C–D 4, A–D 5

A–B 1: different groups → take   {A,B} {C} {D}       total 1
B–C 2: different groups → take   {A,B,C} {D}         total 3
A–C 3: same group (cycle) → skip
C–D 4: different groups → take   {A,B,C,D}           total 7  (3 edges = V − 1, stop)
```

Each accepted edge is the lightest edge crossing the cut between its endpoint's group and the rest, so the cut property says it's safe.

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

Prim looks like Dijkstra, with one difference: the heap key is the **single edge weight** connecting to the tree, not the total distance from the start.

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

Min Cost to Connect All Points is the classic dense case: n points, all n(n−1)/2 pairs are edges. Kruskal would sort ~n²/2 edges (O(n² log n)); the O(n²) Prim above avoids building the edge list at all.

## Which one?

| Situation | Choose |
|---|---|
| Edge list given, sparse graph | Kruskal |
| Dense / complete graph (points on a plane) | Prim O(V²) |
| Adjacency list, medium density | Prim with heap O(E log V) |
| Edges arrive over time, need connectivity too | Kruskal (its DSU answers that) |

## Interview twists

- **Critical vs. pseudo-critical edges**: an edge is critical if excluding it raises the MST weight (or disconnects); pseudo-critical if forcing it in still achieves the minimum.
- **Two-person traversal** (Remove Max Number of Edges): add shared edges to both DSUs first, then each person's own edges; edges that fail to union are removable.
- **Virtual node**: "build a well or connect to a neighbour" becomes an MST with a super-source connected to every house by its well cost.

```python
def min_cost_to_supply_water(n, wells, pipes):     # houses 1..n
    edges = [(w, 0, i + 1) for i, w in enumerate(wells)]   # 0 = the virtual "water source"
    edges += [(w, a, b) for a, b, w in pipes]
    return kruskal(n + 1, edges)
```

The virtual node turns a "choose per vertex" cost into an ordinary edge, so the plain algorithm handles it.

- **Clustering into k groups**: run Kruskal but stop when k components remain; the next edge you would add is the maximum possible minimum spacing between clusters (single-linkage clustering).
- **Minimax path** (minimise the largest edge on a path between u and v): the path between them in the MST is optimal. So "minimum effort"-style questions can also be solved with Kruskal by adding edges in order until u and v connect.

## Complexity

| Algorithm | Time | Space |
|---|---|---|
| Kruskal | O(E log E) | O(V + E) |
| Prim (binary heap) | O(E log V) | O(V + E) |
| Prim (array, dense) | O(V²) | O(V) |

## Going deeper

- **Borůvka's algorithm**: every component simultaneously picks its cheapest outgoing edge; repeat. O(E log V), and it parallelises well.
- **Second-best MST**: for each non-tree edge (u, v), adding it creates a cycle; removing the heaviest tree edge on the u–v path gives a candidate. With LCA + binary lifting this is O(E log V).
- **Directed version (arborescence)**: Chu–Liu/Edmonds' algorithm. Greedy edge choice doesn't work there.
- **Steiner trees** (connect only a subset of vertices, possibly through others) are NP-hard; the MST gives a 2-approximation.
- **Euclidean MST** of points in the plane can be found in O(n log n) using the Delaunay triangulation.

## In depth: MST proofs and applications

### The cut property

Split the vertices into any two groups. The lightest edge crossing between them belongs to some minimum spanning tree. Proof sketch: take an MST without that edge; adding it creates a cycle that crosses the cut at least twice; removing the other crossing edge (which is no lighter) gives a spanning tree no heavier.

Every MST algorithm is this property applied repeatedly:

- **Kruskal** processes edges from lightest to heaviest and keeps an edge if it joins two different components (union-find). O(E log E).
- **Prim** grows one tree and always adds the lightest edge leaving it (heap). O(E log V), or O(V²) with an array for dense graphs.
- **Borůvka** adds every component's lightest outgoing edge at once, halving the number of components each round. Parallel-friendly.

### The cycle property

The heaviest edge on any cycle is in no MST (if it's strictly heaviest). This is how you check whether an edge is "critical" or "pseudo-critical" (Find Critical and Pseudo-Critical Edges in MST): an edge is critical if removing it raises the MST weight, and pseudo-critical if forcing it in doesn't.

### Dense geometric graphs

Min Cost to Connect All Points has n points and an implicit complete graph of n²/2 edges. Building and sorting all edges is O(n² log n); array-based Prim is O(n²) with no edge list:

```python
def min_cost_connect_points(pts):
    n = len(pts)
    best = [float("inf")] * n
    best[0] = 0
    used = [False] * n
    total = 0
    for _ in range(n):
        u = min((i for i in range(n) if not used[i]), key=best.__getitem__)
        used[u] = True
        total += best[u]
        ux, uy = pts[u]
        for v in range(n):
            if not used[v]:
                d = abs(ux - pts[v][0]) + abs(uy - pts[v][1])
                if d < best[v]:
                    best[v] = d
    return total
```

### Modelling tricks

- **Virtual node**: Optimize Water Distribution adds a node "well" connected to each house with that house's well cost; the MST then decides where to dig wells and where to lay pipes.
- **Clustering**: removing the k − 1 heaviest MST edges gives k clusters with the largest possible minimum gap between clusters.
- **Minimax paths**: the path between two nodes in the MST minimises the maximum edge weight on the path, which answers bottleneck queries.

### Properties worth stating

An MST has V − 1 edges. If all weights are distinct it's unique. Negative weights are fine (only the order matters). Adding a constant to every weight doesn't change the MST, but it does change shortest paths, which is why MSTs don't give shortest paths.

### Problem ladder

Core: Min Cost to Connect All Points, Connecting Cities With Minimum Cost, Minimum Spanning Tree (GfG), Kruskal's/Prim's implementations. Advanced: Find Critical and Pseudo-Critical Edges in Minimum Spanning Tree, Optimize Water Distribution in a Village, Remove Max Number of Edges to Keep Graph Fully Traversable, Checking Existence of Edge Length Limited Paths, Swim in Rising Water (MST view).

## Common mistakes

- Forgetting to check that the result spans all vertices (disconnected input).
- Applying MST ideas to directed graphs (that's a different problem — arborescences).
- Confusing MST with shortest-path trees; they're generally different.
- Using total distance from the start as Prim's key (that's Dijkstra).
- Overflowing an `int` total on large weights.

## Interview tips

- Say "connect everything at minimum total cost → MST", and name the cut property if asked why greedy works.
- Choose Kruskal or Prim by density and say why.
- Look for a virtual node when vertices have their own "standalone" cost.

## Recap

- Cut property ⇒ greedy is optimal.
- Kruskal = sort + DSU; Prim = grow with a heap (or O(V²) for dense).
- V − 1 edges or the graph wasn't connected.
- Virtual nodes and early stopping (clustering) extend the basic algorithm.
