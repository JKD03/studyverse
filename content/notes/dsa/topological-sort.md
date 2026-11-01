## Intuition

A topological order lists the nodes of a directed graph so that every edge goes from earlier to later — prerequisites before the courses that need them. It exists **only for DAGs**: a cycle means some task waits on itself.

```text
edges: A→C, B→C, C→D         valid orders: A B C D  or  B A C D
```

## Kahn's algorithm (BFS on in-degrees)

```python
from collections import deque
def topo_order(n, edges):
    adj = [[] for _ in range(n)]
    indeg = [0] * n
    for u, v in edges:            # u must come before v
        adj[u].append(v)
        indeg[v] += 1
    q = deque(i for i in range(n) if indeg[i] == 0)
    order = []
    while q:
        u = q.popleft()
        order.append(u)
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    return order if len(order) == n else []      # [] ⇒ cycle
```

```cpp
vector<int> topoOrder(int n, const vector<pair<int,int>>& edges) {
    vector<vector<int>> adj(n); vector<int> indeg(n, 0), order;
    for (auto [u, v] : edges) { adj[u].push_back(v); ++indeg[v]; }
    queue<int> q;
    for (int i = 0; i < n; ++i) if (!indeg[i]) q.push(i);
    while (!q.empty()) {
        int u = q.front(); q.pop(); order.push_back(u);
        for (int v : adj[u]) if (--indeg[v] == 0) q.push(v);
    }
    return (int)order.size() == n ? order : vector<int>{};
}
```

```java
int[] topoOrder(int n, int[][] edges) {
    List<List<Integer>> adj = new ArrayList<>();
    for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
    int[] indeg = new int[n];
    for (int[] e : edges) { adj.get(e[0]).add(e[1]); indeg[e[1]]++; }
    ArrayDeque<Integer> q = new ArrayDeque<>();
    for (int i = 0; i < n; i++) if (indeg[i] == 0) q.add(i);
    int[] order = new int[n]; int k = 0;
    while (!q.isEmpty()) {
        int u = q.poll(); order[k++] = u;
        for (int v : adj.get(u)) if (--indeg[v] == 0) q.add(v);
    }
    return k == n ? order : new int[0];
}
```

**Watch the edge direction.** In Course Schedule, `[a, b]` means "take b before a", so the edge is `b → a`.

## DFS post-order

Run DFS; when a node finishes (all descendants done), push it to a list. Reverse the list for a topological order. Combine with grey/black colouring to detect cycles.

## DP over a DAG

Processing nodes in topological order guarantees all predecessors are finalised first:

- **Parallel Courses III**: `finish[v] = time[v] + max(finish[u] for u → v)`.
- **Longest Increasing Path in a Matrix**: edges point to larger neighbours (a DAG); memoised DFS or Kahn's by levels.
- Longest/shortest path in a DAG, even with negative weights, in O(V + E).

## Leaf trimming

Minimum Height Trees: repeatedly remove all leaves (degree-1 nodes) in layers, like Kahn's on an undirected tree. The last one or two nodes are the centres.

## Reverse graphs

Find Eventual Safe States: reverse every edge and run Kahn's from terminal nodes; nodes that reach in-degree 0 are safe.

## Complexity

O(V + E) for both Kahn's and DFS.

## Common mistakes

- Reversed edge direction.
- Returning a partial order without detecting the cycle.
- Expecting a unique order — many valid orders usually exist (use a min-heap if the lexicographically smallest is required).

## Recap

- Topological order ⇔ DAG.
- Kahn's: repeatedly take in-degree-0 nodes; fewer than V popped ⇒ cycle.
- Topological order is the evaluation order for DAG DP.
