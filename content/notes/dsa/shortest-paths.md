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

### Dijkstra with a different cost

Dijkstra works for any path cost that never decreases as the path grows:

- **Minimum effort**: cost = max absolute height difference so far.
- **Swim in Rising Water**: cost = max elevation so far.
- **Maximum probability**: maximise the product (use a max-heap; probabilities ≤ 1 never increase).
- **Count shortest paths**: on a strictly shorter distance reset `ways[v] = ways[u]`; on a tie add `ways[u]`.

## Bellman–Ford

Relax every edge V − 1 times. If an edge still relaxes on round V, there's a negative cycle. For "cheapest path with at most k stops", run exactly k + 1 rounds and relax from a **copy** of the previous round so a single round can't chain multiple edges.

## Floyd–Warshall

```python
for k in range(n):
    for i in range(n):
        for j in range(n):
            d[i][j] = min(d[i][j], d[i][k] + d[k][j])
```

`k` must be the outer loop: after iteration k, paths may use intermediate nodes 0..k.

## Common mistakes

- Using Dijkstra with negative edges.
- Not skipping stale heap entries (correct but slow), or using a visited set incorrectly with re-pushes.
- Overflow: initialise with `LLONG_MAX` and guard additions, or use a large-but-safe INF.

## Recap

- Match the algorithm to the weights and constraints.
- Dijkstra = greedy + heap + stale-entry skip; works for monotone path costs.
- Bellman–Ford handles negatives and edge-count limits.
