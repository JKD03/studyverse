## Why can a route with more stops be faster?

A direct bus takes 20 minutes. A transfer takes 4 minutes and then 5 more. Counting stops chooses the slower trip.

Keep the best travel time found for each stop. With nonnegative travel times, the cheapest unsettled stop can be finalized next. That is the idea behind Dijkstra’s algorithm.

## The basics

A **shortest path** problem asks for the cheapest route between vertices of a graph, where each edge has a **weight** (distance, time, cost, risk). Sat-navs, network routing protocols, flight search and game AI all solve versions of it.

Three versions come up:

| Version | Question | Typical algorithm |
|---|---|---|
| Single-source | cheapest path from s to every vertex | BFS, Dijkstra, Bellman–Ford |
| Single-pair | cheapest path from s to t | the same, stopping early (or A\*) |
| All-pairs | cheapest path between every pair | Floyd–Warshall, or run single-source from every vertex |

Every algorithm here is built on one operation, **relaxation**: if going to v through u is cheaper than the best route to v known so far, update it.

```text
relax(u, v, w):
    if dist[u] + w < dist[v]:
        dist[v] = dist[u] + w
        parent[v] = u           # remember how we got here, to rebuild the path
```

The algorithms differ only in *which* edges they relax and in what order.

Why "fewest edges" isn't enough: with weights, a path with more edges can be cheaper.

```text
A —1— B —1— C          A → B → C costs 2
 \__________5__/        A → C costs 5, despite being one edge
```

## Choosing the algorithm

| Graph | Algorithm | Complexity |
|---|---|---|
| Unweighted | BFS | O(V + E) |
| Weights 0 or 1 | 0-1 BFS (deque) | O(V + E) |
| DAG (any weights) | relax in topological order | O(V + E) |
| Non-negative weights | **Dijkstra** | O((V + E) log V) |
| Negative weights, or "at most k edges" | Bellman–Ford | O(V · E) |
| All pairs, small V (≤ ~400) | Floyd–Warshall | O(V³) |

## Dijkstra

Greedy: repeatedly settle the unsettled node with the smallest tentative distance. With non-negative weights, that distance can never improve later.

Why it can't improve: any other route to that node must leave the settled region through some unsettled node whose tentative distance is already at least as large, and the remaining edges can only add non-negative cost. (A negative edge breaks exactly this argument.)

```python
import heapq
def dijkstra(n, adj, src):          # adj[u] = [(v, w), ...]
    dist = [float("inf")] * n
    dist[src] = 0
    pq = [(0, src)]
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist[u]:
            continue                 # stale entry
        for v, w in adj[u]:
            nd = d + w
            if nd < dist[v]:
                dist[v] = nd
                heapq.heappush(pq, (nd, v))
    return dist
```

```cpp
vector<long long> dijkstra(int n, const vector<vector<pair<int,int>>>& adj, int src) {
    vector<long long> dist(n, LLONG_MAX); dist[src] = 0;
    priority_queue<pair<long long,int>, vector<pair<long long,int>>, greater<>> pq;
    pq.push({0, src});
    while (!pq.empty()) {
        auto [d, u] = pq.top(); pq.pop();
        if (d > dist[u]) continue;
        for (auto [v, w] : adj[u])
            if (d + w < dist[v]) { dist[v] = d + w; pq.push({dist[v], v}); }
    }
    return dist;
}
```

```java
long[] dijkstra(int n, List<List<int[]>> adj, int src) {
    long[] dist = new long[n];
    Arrays.fill(dist, Long.MAX_VALUE); dist[src] = 0;
    PriorityQueue<long[]> pq = new PriorityQueue<>((a, b) -> Long.compare(a[0], b[0]));
    pq.add(new long[]{0, src});
    while (!pq.isEmpty()) {
        long[] top = pq.poll();
        int u = (int) top[1];
        if (top[0] > dist[u]) continue;
        for (int[] e : adj.get(u))
            if (top[0] + e[1] < dist[e[0]]) { dist[e[0]] = top[0] + e[1]; pq.add(new long[]{dist[e[0]], e[0]}); }
    }
    return dist;
}
```

Trace on a small graph from A:

```text
edges: A→B 4, A→C 1, C→B 2, B→D 1, C→D 5

pop (0, A): dist B=4, C=1           heap: (1,C) (4,B)
pop (1, C): B = min(4, 1+2) = 3, D = 6    heap: (3,B) (4,B) (6,D)
pop (3, B): D = min(6, 3+1) = 4     heap: (4,B) (4,D) (6,D)
pop (4, B): stale (4 > 3), skip
pop (4, D): settled
pop (6, D): stale, skip
final: A 0, C 1, B 3, D 4
```

The "stale entry" check replaces a decrease-key operation: rather than updating an entry in the heap, push a new one and ignore the old one when it surfaces.

**Single target**: you can stop as soon as the target is popped; its distance is final at that point.

**Network Delay Time** is plain Dijkstra: the answer is the maximum finite distance, or −1 if some node is unreachable.

### Dijkstra with a different cost

Dijkstra works for any path cost that never decreases as the path grows:

- **Minimum effort**: cost = max absolute height difference so far.
- **Swim in Rising Water**: cost = max elevation so far.
- **Maximum probability**: maximise the product (use a max-heap; probabilities ≤ 1 never increase).
- **Count shortest paths**: on a strictly shorter distance reset `ways[v] = ways[u]`; on a tie add `ways[u]`.

### Dijkstra on an expanded state

When the cost depends on more than the vertex, put the extra information in the state: `(vertex, fuel_left)`, `(cell, keys_held)`, `(city, stops_used)`. Each state is a node in a bigger graph, and Dijkstra runs on that.

## 0-1 BFS

When every edge costs 0 or 1, a deque replaces the heap: push 0-cost neighbours to the front and 1-cost neighbours to the back. The deque stays sorted by distance, so it's Dijkstra in O(V + E).

```python
from collections import deque

def zero_one_bfs(n, adj, src):          # adj[u] = [(v, w)] with w in {0, 1}
    dist = [float("inf")] * n
    dist[src] = 0
    dq = deque([src])
    while dq:
        u = dq.popleft()
        for v, w in adj[u]:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                (dq.appendleft if w == 0 else dq.append)(v)
    return dist
```

## Shortest paths in a DAG

Process vertices in topological order and relax each vertex's outgoing edges once. Every predecessor is final before you use it, so it's correct even with **negative** weights, in O(V + E). Negate the weights to get the *longest* path (the critical path in project scheduling).

## Bellman–Ford

Relax every edge V − 1 times. If an edge still relaxes on round V, there's a negative cycle. For "cheapest path with at most k stops", run exactly k + 1 rounds and relax from a **copy** of the previous round so a single round can't chain multiple edges.

```python
def cheapest_price(n, flights, src, dst, k):     # at most k stops = k + 1 edges
    dist = [float("inf")] * n
    dist[src] = 0
    for _ in range(k + 1):
        prev = dist[:]                           # this round uses only last round's values
        for u, v, w in flights:
            if prev[u] + w < dist[v]:
                dist[v] = prev[u] + w
    return dist[dst] if dist[dst] != float("inf") else -1
```

Why V − 1 rounds: a shortest path without cycles has at most V − 1 edges, and after round i every shortest path with at most i edges has been found.

**Negative cycles**: if a negative cycle is reachable, "shortest" is undefined: you could loop forever and keep getting cheaper. Currency arbitrage detection is exactly this (edge weight = −log(exchange rate)).

**SPFA** (queue-based Bellman–Ford, relaxing only from vertices whose distance changed) is often faster in practice but has the same worst case.

## Floyd–Warshall

```python
for k in range(n):
    for i in range(n):
        for j in range(n):
            d[i][j] = min(d[i][j], d[i][k] + d[k][j])
```

`k` must be the outer loop: after iteration k, paths may use intermediate nodes 0..k.

Initialise `d[i][i] = 0`, `d[i][j] = w` for each edge, and infinity otherwise. After it finishes, a negative `d[i][i]` means i is on a negative cycle. Find the City With the Smallest Number of Neighbors at a Threshold Distance is a direct application. The same triple loop with booleans (`reach[i][j] |= reach[i][k] and reach[k][j]`) computes reachability (transitive closure), as in Course Schedule IV.

## Rebuilding the path

Store `parent[v] = u` whenever you relax `u → v`. To print the path to t, follow parents back to the source and reverse. For Floyd–Warshall, store `next[i][j]` (the first hop) and update it alongside `d`.

## Complexity summary

| Algorithm | Time | Space | Negative weights? |
|---|---|---|---|
| BFS | O(V + E) | O(V) | no weights |
| 0-1 BFS | O(V + E) | O(V) | no |
| DAG relaxation | O(V + E) | O(V) | yes |
| Dijkstra (binary heap) | O((V + E) log V) | O(V + E) | no |
| Bellman–Ford | O(V · E) | O(V) | yes, detects cycles |
| Floyd–Warshall | O(V³) | O(V²) | yes, detects cycles |

## Going deeper

- **A\*** adds a heuristic `h(v)` estimating the remaining cost and orders the heap by `dist + h`. If h never overestimates, A\* is still optimal and explores far less. Grid games use Manhattan or Euclidean distance as h.
- **Johnson's algorithm** reweights edges with one Bellman–Ford run so they become non-negative, then runs Dijkstra from every vertex: all pairs in O(V E log V), better than Floyd–Warshall on sparse graphs.
- **Bidirectional Dijkstra** searches from both ends; road-routing engines add precomputation (contraction hierarchies) to answer continental queries in milliseconds.
- **Dial's algorithm** uses an array of buckets indexed by distance when weights are small integers: O(V + E + max_distance).

## In depth: correctness and variants of shortest paths

### Why Dijkstra works

When Dijkstra pops the closest unsettled node u, its distance is final: any other path to u would have to leave the settled set through some node w with `dist[w] ≥ dist[u]`, and with non-negative edges it can only get longer from there. A negative edge breaks exactly this argument.

```python
import heapq

def dijkstra(n, adj, src):
    dist = [float("inf")] * n
    dist[src] = 0
    pq = [(0, src)]
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist[u]:
            continue                       # stale entry (lazy deletion)
        for v, w in adj[u]:
            nd = d + w
            if nd < dist[v]:
                dist[v] = nd
                heapq.heappush(pq, (nd, v))
    return dist
```

Complexity: O((V + E) log V) with a binary heap. For dense graphs (E ≈ V²) the O(V²) array version is faster.

### Bellman–Ford and negative cycles

Relax every edge V − 1 times: a shortest simple path has at most V − 1 edges, so after round k all paths with ≤ k edges are correct. If a V-th round still improves something, a negative cycle is reachable. Limiting the rounds to k + 1 (and relaxing from a *copy* of the previous round) solves Cheapest Flights Within K Stops.

### All pairs

Floyd–Warshall's loop order matters: `k` must be outermost. After iteration k, `d[i][j]` is the shortest path using only intermediate nodes 0..k. O(V³), fine up to about 400 nodes. It also computes reachability (transitive closure) and detects negative cycles (`d[i][i] < 0`).

### Changing what "cost" means

Dijkstra works for any path cost that never decreases as you extend a path:

- **Bottleneck** (minimise the maximum edge): Path With Minimum Effort, Swim in Rising Water.
- **Probability** (maximise a product of values ≤ 1): Path with Maximum Probability, using a max-heap.
- **Extra state**: `(node, stops)`, `(node, fuel)`, `(node, discount_used)`; run Dijkstra on the expanded state graph.

### A*

A* orders the queue by `g(n) + h(n)`, where h is a heuristic estimate of the remaining distance. If h never overestimates (admissible) and satisfies the triangle inequality (consistent), A* is optimal and usually explores far fewer nodes; Manhattan distance on grids is the classic heuristic. With h = 0 it is Dijkstra.

### Counting and reconstructing paths

Keep a `parent` array to rebuild one shortest path. To count shortest paths, keep `ways[v]`: when you find a strictly shorter distance, reset `ways[v] = ways[u]`; when equal, add `ways[u]` (Number of Ways to Arrive at Destination).

### Problem ladder

Core: Network Delay Time, Path With Minimum Effort, Cheapest Flights Within K Stops, Path with Maximum Probability, Find the City With the Smallest Number of Neighbors at a Threshold Distance, Minimum Cost to Make at Least One Valid Path in a Grid. Advanced: Swim in Rising Water, Number of Ways to Arrive at Destination, Minimum Weighted Subgraph With the Required Paths, The Maze II/III, Second Minimum Time to Reach Destination, Minimum Cost to Reach Destination in Time.

## Common mistakes

- Using Dijkstra with negative edges.
- Not skipping stale heap entries (correct but slow), or using a visited set incorrectly with re-pushes.
- Overflow: initialise with `LLONG_MAX` and guard additions, or use a large-but-safe INF.
- In "at most k stops", relaxing from the current round's array instead of a copy, which lets one round use several edges.
- Putting the `k` loop inside in Floyd–Warshall.

## Interview tips

- Ask about weights first: none, 0/1, non-negative, negative?
- Say why Dijkstra's greedy choice is safe (no negative edges).
- If the cost isn't a simple sum, check it's monotone before using Dijkstra.

## Recap

- Match the algorithm to the weights and constraints.
- Everything is relaxation in a clever order.
- Dijkstra = greedy + heap + stale-entry skip; works for monotone path costs.
- Bellman–Ford handles negatives and edge-count limits; Floyd–Warshall does all pairs for small V.
