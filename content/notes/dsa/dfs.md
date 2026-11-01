## Intuition

Depth-first search follows one path as far as it can, then backs up and tries the next branch. It's the natural tool for **reachability**, **connected components**, **cycle detection** and anything that needs to "fully explore before deciding".

## Template (recursive and iterative)

```python
def count_components(n, adj):
    seen = [False] * n
    def dfs(u):
        seen[u] = True
        for v in adj[u]:
            if not seen[v]:
                dfs(v)
    comps = 0
    for u in range(n):
        if not seen[u]:
            comps += 1
            dfs(u)
    return comps
```

```cpp
void dfs(int u, const vector<vector<int>>& adj, vector<bool>& seen) {
    seen[u] = true;
    for (int v : adj[u]) if (!seen[v]) dfs(v, adj, seen);
}
```

```java
void dfs(int u, List<List<Integer>> adj, boolean[] seen) {
    seen[u] = true;
    for (int v : adj.get(u)) if (!seen[v]) dfs(v, adj, seen);
}
```

For very deep graphs (a 10⁶-cell grid path), use an explicit stack to avoid stack overflow.

## Grid flood fill

Number of Islands: for each unvisited land cell, DFS sinks the entire island; count the starts. Max Area of Island: return `1 + sum(dfs(neighbours))`.

## Border-first DFS

When "regions touching the border are special" (Surrounded Regions, Number of Enclaves, Pacific Atlantic):

1. DFS from every border cell that qualifies, marking what's reachable.
2. Everything unmarked is the answer (or gets flipped).

Pacific Atlantic reverses the flow: DFS **uphill** from each ocean's border; cells reachable from both oceans are the answer.

## Cycle detection

**Undirected**: a visited neighbour that isn't your parent means a cycle. (Union-find works too.)

**Directed**: use three colours — white (unvisited), grey (on the current path), black (finished). Reaching a grey node is a back edge ⇒ cycle.

```python
WHITE, GREY, BLACK = 0, 1, 2
def has_cycle(n, adj):
    color = [WHITE] * n
    def dfs(u):
        color[u] = GREY
        for v in adj[u]:
            if color[v] == GREY or (color[v] == WHITE and dfs(v)):
                return True
        color[u] = BLACK
        return False
    return any(color[u] == WHITE and dfs(u) for u in range(n))
```

## Bipartite check (two-colouring)

Colour the start 0; colour each neighbour the opposite colour. If a neighbour already has the same colour, the graph has an odd cycle and isn't bipartite. Run from every uncoloured node to cover all components.

## DFS vs. BFS

| Need | Choose |
|---|---|
| Shortest path (unweighted) | BFS |
| Components, reachability | either (DFS is shorter to write) |
| Cycle detection in directed graphs | DFS with colours (or Kahn's) |
| Topological order | DFS post-order or Kahn's BFS |

## Complexity

O(V + E) time, O(V) space (visited + recursion stack).

## Common mistakes

- Forgetting to iterate over all nodes (disconnected graphs).
- Using a single visited set for directed cycle detection.
- Recursion depth limits in Python — `sys.setrecursionlimit` or go iterative.

## Recap

- DFS explores deeply; great for components, regions and cycles.
- Border-first DFS for "connected to the edge" problems.
- Grey/black colouring detects directed cycles.
