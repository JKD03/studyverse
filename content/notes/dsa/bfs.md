## Intuition

Breadth-first search explores a graph in waves: first everything 1 edge away, then 2, then 3. Because of that order, the first time BFS reaches a node is along a **shortest path in edges**. That makes BFS the tool for shortest paths in unweighted graphs, grids and state spaces.

```text
level 0:  S
level 1:  neighbours of S
level 2:  their unvisited neighbours …
```

## Template

```python
from collections import deque

def bfs(start, neighbours):
    dist = {start: 0}
    q = deque([start])
    while q:
        node = q.popleft()
        for nxt in neighbours(node):
            if nxt not in dist:            # mark when enqueued
                dist[nxt] = dist[node] + 1
                q.append(nxt)
    return dist
```

```cpp
vector<int> bfs(int s, const vector<vector<int>>& adj) {
    vector<int> dist(adj.size(), -1);
    queue<int> q; q.push(s); dist[s] = 0;
    while (!q.empty()) {
        int u = q.front(); q.pop();
        for (int v : adj[u]) if (dist[v] == -1) { dist[v] = dist[u] + 1; q.push(v); }
    }
    return dist;
}
```

```java
int[] bfs(int s, List<List<Integer>> adj) {
    int[] dist = new int[adj.size()];
    Arrays.fill(dist, -1);
    ArrayDeque<Integer> q = new ArrayDeque<>();
    q.add(s); dist[s] = 0;
    while (!q.isEmpty()) {
        int u = q.poll();
        for (int v : adj.get(u)) if (dist[v] == -1) { dist[v] = dist[u] + 1; q.add(v); }
    }
    return dist;
}
```

## Level-by-level processing

When you need "number of steps" explicitly (minutes in Rotting Oranges), process the queue in chunks of its current size and increment a counter after each chunk.

## Multi-source BFS

Seed the queue with **all** sources at distance 0. The wave spreads from every source simultaneously, so each cell's distance is to its *nearest* source.

- Rotting Oranges: all rotten oranges.
- 01 Matrix: all zeros.
- As Far from Land as Possible: all land cells.

## State-space BFS

Nodes are configurations. For Open the Lock, each 4-digit state has 8 neighbours (each wheel ±1). Pre-mark dead ends as visited. For Word Ladder, precompute buckets like `h*t → [hot, hit]` so neighbour lookup is fast instead of comparing every word pair.

**Bidirectional BFS** — search from both ends and stop when the frontiers meet — often cuts the explored states dramatically.

## Complexity

O(V + E) time and O(V) space. For grids, V = rows × cols.

## Common mistakes

- Marking visited on dequeue → the same node is enqueued many times.
- Using BFS on weighted graphs (use Dijkstra or 0-1 BFS).
- Forgetting the start can already be the target (distance 0) or be blocked.

## Interview tips

- Say "unweighted shortest path → BFS" out loud.
- For grids, write the direction array and bounds check once, cleanly.

## Recap

- BFS order ⇒ first visit is the shortest path in edges.
- Mark visited on enqueue.
- Multi-source and state-space BFS cover most "minimum steps" problems.
