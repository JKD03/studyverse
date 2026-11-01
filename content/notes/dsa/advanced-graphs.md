## Bridges and articulation points (Tarjan)

A **bridge** is an edge whose removal disconnects the graph; an **articulation point** is such a vertex. One DFS finds them using:

- `disc[u]` — the time u was first visited.
- `low[u]` — the earliest discovery time reachable from u's subtree using at most one back edge.

Edge (u, v) with v a DFS child is a bridge iff `low[v] > disc[u]` — v's subtree can't reach u or above any other way.

```python
def critical_connections(n, connections):
    adj = [[] for _ in range(n)]
    for u, v in connections:
        adj[u].append(v); adj[v].append(u)
    disc = [-1] * n
    low = [0] * n
    timer = 0
    bridges = []

    def dfs(u, parent):
        nonlocal timer
        disc[u] = low[u] = timer; timer += 1
        for v in adj[u]:
            if v == parent:
                continue
            if disc[v] == -1:
                dfs(v, u)
                low[u] = min(low[u], low[v])
                if low[v] > disc[u]:
                    bridges.append([u, v])
            else:
                low[u] = min(low[u], disc[v])

    dfs(0, -1)
    return bridges
```

Use an iterative DFS (or raise the recursion limit) for 10⁵ nodes in Python.

## Eulerian paths (Hierholzer)

An Eulerian path uses **every edge exactly once**. In a directed graph it exists iff the graph is connected (ignoring isolated nodes) and either all nodes are balanced (circuit) or exactly one node has `out − in = 1` (start) and one has `in − out = 1` (end).

Hierholzer: DFS greedily along unused edges; when a node has no unused edges, append it to the route; reverse at the end. For Reconstruct Itinerary, visit destinations in lexical order (sort adjacency lists, pop from the end of reverse-sorted lists).

## 0-1 BFS

When edge weights are only 0 or 1, use a deque: push 0-weight neighbours to the **front** and 1-weight neighbours to the **back**. The deque stays sorted by distance — Dijkstra's correctness at BFS speed, O(V + E). Example: Minimum Cost to Make a Valid Path, where following an arrow is free and changing it costs 1.

## BFS over composite states

Sometimes the node is more than a position:

- **(position, keys collected)**, **(node, visited mask)**, **(board string)**.
- Bus Routes: treat **buses** as nodes, connected when they share a stop. BFS from all buses serving the source.
- Sliding Puzzle: encode the 2×3 board as a string; precompute which indices the blank can swap with.

The state space size determines complexity — always estimate it before coding.

## Functional graphs

If every node has exactly one outgoing edge (`edges[i]`), each component is a cycle with trees feeding into it. Longest Cycle in a Graph: walk from each unvisited node, recording the step at which each node was seen *in this walk*; revisiting a node from the current walk gives a cycle of length `step − firstSeen`.

## Strongly connected components (awareness)

In directed graphs, SCCs are maximal sets where every node reaches every other. Kosaraju (two DFS passes, one on the reversed graph) or Tarjan's low-link algorithm find them in O(V + E). Condensing SCCs yields a DAG — useful for dependency analysis.

## Word Ladder II

BFS level by level from the start, recording for each word the set of parents **from the previous level only**. Stop after the level containing the target, then DFS backwards to enumerate all shortest paths. Building parents layer-by-layer is what keeps it from exploding.

## Recap

- `low[v] > disc[u]` ⇒ bridge.
- Hierholzer builds Eulerian paths by appending on backtrack.
- 0-1 BFS replaces Dijkstra for 0/1 weights.
- Choose the node definition carefully; estimate the state space.
