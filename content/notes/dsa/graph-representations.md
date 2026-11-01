## Vocabulary

- **Vertices** (nodes) and **edges** (connections).
- **Directed** edges have a direction (u → v); **undirected** go both ways.
- **Weighted** edges carry a cost.
- **Degree**: number of edges at a node (in-degree / out-degree when directed).
- A **DAG** is a directed acyclic graph; a **tree** is a connected acyclic undirected graph with V − 1 edges.

## Three ways to store a graph

| Representation | Space | Edge check | Iterate neighbours | Best for |
|---|---|---|---|---|
| Edge list `[(u, v, w)]` | O(E) | O(E) | O(E) | Kruskal, Bellman–Ford, input format |
| Adjacency list | O(V + E) | O(deg) | O(deg) | almost everything |
| Adjacency matrix | O(V²) | O(1) | O(V) | dense graphs, Floyd–Warshall |

```python
from collections import defaultdict
def build(n, edges, directed=False):
    adj = defaultdict(list)          # or [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        if not directed:
            adj[v].append(u)
    return adj
```

```cpp
vector<vector<int>> build(int n, const vector<vector<int>>& edges, bool directed = false) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) {
        adj[e[0]].push_back(e[1]);
        if (!directed) adj[e[1]].push_back(e[0]);
    }
    return adj;
}
```

```java
List<List<Integer>> build(int n, int[][] edges, boolean directed) {
    List<List<Integer>> adj = new ArrayList<>();
    for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
    for (int[] e : edges) {
        adj.get(e[0]).add(e[1]);
        if (!directed) adj.get(e[1]).add(e[0]);
    }
    return adj;
}
```

For weighted graphs store pairs `(neighbour, weight)`.

## Implicit graphs

Many problems never hand you edges:

- **Grids**: cell (r, c) connects to its 4 (or 8) neighbours. Use direction arrays `[(1,0), (-1,0), (0,1), (0,-1)]` and a bounds check.
- **State spaces**: lock combinations, board states, words differing by one letter. Nodes are states; edges are legal moves. Generate neighbours on the fly.
- **Functional graphs**: every node has exactly one outgoing edge (`i → nums[i]`).

## Degree reasoning

Some "graph" problems are just counting: the town judge has in-degree n − 1 and out-degree 0; a star graph's center appears in every edge.

## Cloning graphs

Copy with a map `original → clone`, creating clones on first visit (BFS or DFS). The map doubles as the visited set and prevents infinite loops on cycles.

## Common mistakes

- Forgetting to add both directions for undirected edges.
- Using a matrix for V = 10⁵ (10¹⁰ cells).
- Off-by-one with 1-indexed node labels.
- Assuming the graph is connected — loop over all nodes to cover every component.

## Recap

- Adjacency lists are the default: O(V + E).
- Grids and state spaces are graphs with implicit edges.
- Always ask: directed? weighted? connected? cycles?
