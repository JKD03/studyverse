## Which rooms belong to the same island of corridors?

Follow one corridor to its end and you may miss a turn from an earlier room. A loop can also take you back to a room you already explored.

Mark each room on entry and remember unfinished turns. When you hit a dead end, back up to the most recent fork. Repeat from an unseen room to find a separate component.

## The basics

**Depth-first search (DFS)** explores a graph by going as deep as possible along one path before backing up. Exploring a cave system with a ball of string works the same way: take a passage and follow it until it dead-ends, then rewind the string to the last fork and try the next passage.

DFS is naturally **recursive**: to explore a vertex, mark it visited, then explore each unvisited neighbour. The recursion's call stack remembers where to back up to. You can also write it with an explicit stack.

Like BFS, DFS needs a **visited** set to avoid looping forever on cycles, and it costs O(V + E). Unlike BFS, it does **not** find shortest paths; the first route it finds to a vertex may be very long. Its strength is structure: components, cycles, orderings, regions.

## Intuition

Depth-first search follows one path as far as it can, then backs up and tries the next branch. It's the natural tool for **reachability**, **connected components**, **cycle detection** and anything that needs to "fully explore before deciding".

```text
A — B — D
|   |
C — E — F

DFS from A (neighbours in alphabetical order):
A → B → D (dead end, back to B) → E → C (back to E) → F
visit order: A B D E C F
```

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

```python
def dfs_iterative(start, adj, seen):
    stack = [start]
    seen[start] = True
    while stack:
        u = stack.pop()
        for v in adj[u]:
            if not seen[v]:
                seen[v] = True        # mark when pushed, like BFS
                stack.append(v)
```

The iterative version visits vertices in a slightly different order than the recursive one, which doesn't matter for reachability or components. When the *order* matters (post-order for topological sort, entry/exit times), push `(node, state)` pairs or a "children processed" marker.

### Pre-order and post-order on graphs

Work done **before** exploring the neighbours happens in pre-order (on the way in); work done **after** the loop happens in post-order (on the way out). Post-order is when a vertex knows that everything reachable from it is finished, which is why topological sort and SCC algorithms use it.

## Grid flood fill

Number of Islands: for each unvisited land cell, DFS sinks the entire island; count the starts. Max Area of Island: return `1 + sum(dfs(neighbours))`.

```python
def num_islands(grid):
    R, C = len(grid), len(grid[0])
    def sink(r, c):
        if not (0 <= r < R and 0 <= c < C) or grid[r][c] != "1":
            return
        grid[r][c] = "0"                     # mark visited by changing the cell
        sink(r + 1, c); sink(r - 1, c); sink(r, c + 1); sink(r, c - 1)
    count = 0
    for r in range(R):
        for c in range(C):
            if grid[r][c] == "1":
                count += 1
                sink(r, c)
    return count
```

```cpp
void sink(vector<vector<char>>& g, int r, int c) {
    if (r < 0 || c < 0 || r >= (int)g.size() || c >= (int)g[0].size() || g[r][c] != '1') return;
    g[r][c] = '0';
    sink(g, r + 1, c); sink(g, r - 1, c); sink(g, r, c + 1); sink(g, r, c - 1);
}
```

```java
void sink(char[][] g, int r, int c) {
    if (r < 0 || c < 0 || r >= g.length || c >= g[0].length || g[r][c] != '1') return;
    g[r][c] = '0';
    sink(g, r + 1, c); sink(g, r - 1, c); sink(g, r, c + 1); sink(g, r, c - 1);
}
```

Modifying the grid saves a visited array; if the input must stay unchanged, use a separate `seen` set. Flood Fill (paint bucket), Island Perimeter, and Count Sub Islands are variations.

## Border-first DFS

When "regions touching the border are special" (Surrounded Regions, Number of Enclaves, Pacific Atlantic):

1. DFS from every border cell that qualifies, marking what's reachable.
2. Everything unmarked is the answer (or gets flipped).

Pacific Atlantic reverses the flow: DFS **uphill** from each ocean's border; cells reachable from both oceans are the answer.

Reversing the question is a general trick: instead of asking "can each cell reach the border?" (a search from every cell), ask "which cells can the border reach?" (one search per border).

## Cycle detection

**Undirected**: a visited neighbour that isn't your parent means a cycle. (Union-find works too.)

```python
def has_cycle_undirected(n, adj):
    seen = [False] * n
    def dfs(u, parent):
        seen[u] = True
        for v in adj[u]:
            if not seen[v]:
                if dfs(v, u): return True
            elif v != parent:
                return True               # back to an ancestor other than the one we came from
        return False
    return any(not seen[u] and dfs(u, -1) for u in range(n))
```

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

Why one visited set isn't enough for directed graphs: in `A → B, A → C, C → B`, DFS reaches B twice, but there is no cycle. Reaching a *finished* (black) vertex is harmless; only reaching one still on the current path (grey) closes a loop.

**Find Eventual Safe States** is the same colouring: a node is safe iff its DFS finishes without hitting a grey node.

## Bipartite check (two-colouring)

Colour the start 0; colour each neighbour the opposite colour. If a neighbour already has the same colour, the graph has an odd cycle and isn't bipartite. Run from every uncoloured node to cover all components.

## Path problems

- **All paths from source to target in a DAG**: backtracking DFS that appends to a path and pops on return. No visited set is needed in a DAG, because there are no cycles.
- **Does a path exist?** DFS from the source and check whether the target gets marked.
- **Keys and Rooms / Reachability**: DFS from room 0, collecting keys; check every room was seen.
- **Longest path in a DAG**: DFS with memoisation, `longest(u) = 1 + max(longest(v))`. (In a general graph, longest simple path is NP-hard.)
- **Longest Increasing Path in a Matrix**: the "increasing" rule makes the grid a DAG, so DFS + memo gives O(R·C).

## Edge classification and discovery times

Record `tin[u]` when you enter a vertex and `tout[u]` when you leave. Then:

- u is an ancestor of v in the DFS tree iff `tin[u] < tin[v]` and `tout[v] < tout[u]`.
- **Bridges** (edges whose removal disconnects the graph) and **articulation points** are found in one DFS using `low[u]` = the earliest `tin` reachable from u's subtree with one back edge (Tarjan). Critical Connections in a Network is exactly this.

## DFS vs. BFS

| Need | Choose |
|---|---|
| Shortest path (unweighted) | BFS |
| Components, reachability | either (DFS is shorter to write) |
| Cycle detection in directed graphs | DFS with colours (or Kahn's) |
| Topological order | DFS post-order or Kahn's BFS |
| All paths / backtracking over a graph | DFS |
| Memory on very wide graphs | DFS (stack ≈ depth) |
| Memory on very deep graphs | BFS (queue ≈ width) |

## Complexity

O(V + E) time, O(V) space (visited + recursion stack). For grids, O(R·C).

## Going deeper

- **Strongly connected components**: Kosaraju runs DFS to get finish order, reverses the graph, and runs DFS in reverse finish order; Tarjan does it in one DFS with low-link values. Both are O(V + E).
- **Euler paths** (use every edge exactly once): Hierholzer's algorithm is a DFS that adds vertices to the path in post-order (Reconstruct Itinerary).
- **DFS on implicit huge spaces** needs a depth limit or memoisation, or it can wander forever.

## In depth: DFS timestamps, cycles and connectivity

### Discovery and finish times

Record a counter when DFS enters a node (`tin`) and leaves it (`tout`). Then:

- u is an ancestor of v in the DFS tree iff `tin[u] < tin[v]` and `tout[v] < tout[u]`.
- In a directed graph, an edge to a node that's been entered but not finished (grey) is a **back edge**, meaning a cycle.
- Reverse finish order is a topological order of a DAG.

### Three colours for directed cycles

```python
def has_cycle(n, adj):
    WHITE, GREY, BLACK = 0, 1, 2
    colour = [WHITE] * n
    def dfs(u):
        colour[u] = GREY
        for v in adj[u]:
            if colour[v] == GREY:
                return True                 # back edge
            if colour[v] == WHITE and dfs(v):
                return True
        colour[u] = BLACK                   # fully explored, safe forever
        return False
    return any(colour[u] == WHITE and dfs(u) for u in range(n))
```

In an **undirected** graph you only need visited plus the parent: any visited neighbour that isn't the parent closes a cycle.

### Bridges and articulation points (Tarjan)

`low[u]` is the smallest `tin` reachable from u's subtree using at most one back edge. A tree edge (u, v) is a **bridge** if `low[v] > tin[u]`: v's subtree can't reach u or above any other way. u is an **articulation point** if some child v has `low[v] ≥ tin[u]` (and the root is one if it has two or more DFS children). One DFS, O(V + E): Critical Connections in a Network.

### Strongly connected components

Kosaraju: DFS once to get finish order; DFS the reversed graph in decreasing finish order; each tree is an SCC. Tarjan's algorithm finds them in one pass with a stack and low-links. Collapsing SCCs gives a DAG (the condensation), which turns many directed-graph problems into DAG problems.

### Recursion depth in practice

Python's default recursion limit is 1000, and a 1000×1000 grid DFS can go a million deep. Either raise the limit and run in a thread with a bigger stack, or write DFS iteratively with an explicit stack. Iterative DFS that pushes all neighbours at once visits nodes in a different order from recursive DFS; that's fine for connectivity but not for timestamps, where you need to push `(node, iterator)` pairs.

### Flood fill and boundary tricks

For "regions not connected to the border" (Surrounded Regions, Number of Enclaves, Number of Closed Islands), start DFS from the border cells and mark what they reach; everything unmarked is enclosed. For "cells reaching both oceans", DFS uphill from each ocean and intersect.

### Problem ladder

Core: Number of Islands, Max Area of Island, Flood Fill, Surrounded Regions, Pacific Atlantic Water Flow, Number of Enclaves, Clone Graph, Course Schedule, Find Eventual Safe States, All Paths From Source to Target. Advanced: Critical Connections in a Network, Longest Increasing Path in a Matrix (DFS + memo), Making A Large Island, Number of Distinct Islands, Count Sub Islands, Reconstruct Itinerary.

## Common mistakes

- Forgetting to iterate over all nodes (disconnected graphs).
- Using a single visited set for directed cycle detection.
- Recursion depth limits in Python — `sys.setrecursionlimit` or go iterative.
- Checking bounds *after* indexing the grid.
- Treating the edge back to your parent as a cycle in undirected graphs (or forgetting parallel edges when they exist).

## Interview tips

- Say why DFS fits (components, cycles, "explore everything") or why BFS would be better (shortest steps).
- For grids, mention whether you'll mutate the input or use a visited set.
- Offer the iterative version if recursion depth could be a problem.

## Recap

- DFS explores deeply; great for components, regions and cycles.
- Border-first DFS for "connected to the edge" problems.
- Grey/black colouring detects directed cycles.
- Post-order (finish time) powers topological sort and SCCs.
