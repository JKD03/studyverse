## Which road closure would cut a town off?

Closing a road on a ring leaves a detour. Closing the only road into a village isolates it. Running a fresh search for every road repeats almost the same work.

During one exploration, record whether a branch has another way back to an earlier junction. That extra information reveals which connections are essential.

## The basics

The core graph tools (BFS, DFS, Dijkstra, topological sort, union-find, MST) solve most interview graph problems. This topic covers the next layer: questions about a graph's **structure** rather than about one path.

| Question | Concept | Algorithm |
|---|---|---|
| Which single link, if cut, splits the network? | bridge | Tarjan's low-link DFS |
| Which single server, if it fails, splits the network? | articulation point | Tarjan's low-link DFS |
| Can I walk every road exactly once? | Eulerian path | Hierholzer |
| Which groups of web pages all link to each other? | strongly connected components | Kosaraju or Tarjan |
| Shortest path when moves cost 0 or 1 | 0-1 BFS | deque |
| Shortest path when "where I am" includes extra info | composite state | BFS/Dijkstra over states |

All of them are built from the same DFS and BFS you already know, plus one or two extra numbers per vertex.

Two terms first:

- In a DFS, a **tree edge** leads to a vertex seen for the first time; a **back edge** leads to an ancestor that's still on the current path. In an undirected graph, every non-tree edge is a back edge, and back edges are exactly what create cycles.
- **Discovery time** `disc[u]`: a counter recording the order in which DFS first reaches each vertex.

## Bridges and articulation points (Tarjan)

A **bridge** is an edge whose removal disconnects the graph; an **articulation point** is such a vertex. One DFS finds them using:

- `disc[u]` — the time u was first visited.
- `low[u]` — the earliest discovery time reachable from u's subtree using at most one back edge.

Edge (u, v) with v a DFS child is a bridge iff `low[v] > disc[u]` — v's subtree can't reach u or above any other way.

```text
0 — 1 — 2          the triangle 0–1–3 is a cycle, so none of its edges are bridges
 \  |              1–2 is a bridge: 2 can only reach the rest through it
   3

DFS from 0: disc 0:0, 1:1, 2:2, 3:3
low[2] = 2 (no back edge)     → low[2] > disc[1] → (1, 2) is a bridge
low[3] = 0 (back edge 3–0)    → low[1] = 0       → (0, 1) and (1, 3) are not bridges
```

The same test in code:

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

```cpp
vector<vector<int>> adj, bridges;
vector<int> disc, low;
int timer_ = 0;
void dfs(int u, int parent) {
    disc[u] = low[u] = timer_++;
    for (int v : adj[u]) {
        if (v == parent) continue;
        if (disc[v] == -1) {
            dfs(v, u);
            low[u] = min(low[u], low[v]);
            if (low[v] > disc[u]) bridges.push_back({u, v});
        } else low[u] = min(low[u], disc[v]);
    }
}
```

```java
List<List<Integer>> bridges = new ArrayList<>();
int[] disc, low; int timer = 0; List<List<Integer>> adj;
void dfs(int u, int parent) {
    disc[u] = low[u] = timer++;
    for (int v : adj.get(u)) {
        if (v == parent) continue;
        if (disc[v] == -1) {
            dfs(v, u);
            low[u] = Math.min(low[u], low[v]);
            if (low[v] > disc[u]) bridges.add(List.of(u, v));
        } else low[u] = Math.min(low[u], disc[v]);
    }
}
```

Use an iterative DFS (or raise the recursion limit) for 10⁵ nodes in Python.

**Articulation points** use almost the same test with `>=`: a non-root vertex u is an articulation point if some DFS child v has `low[v] >= disc[u]` (v's subtree can't get above u without going through u). The root is an articulation point iff it has two or more DFS children.

**Parallel edges**: if the input can contain two edges between the same pair, skip the parent *edge* (by edge id), not the parent *vertex*; otherwise you'll miss that the double edge isn't a bridge.

Why it matters in practice: bridges and articulation points are single points of failure in networks, power grids and road systems. "Critical Connections in a Network" is literally this.

## Eulerian paths (Hierholzer)

An Eulerian path uses **every edge exactly once**. In a directed graph it exists iff the graph is connected (ignoring isolated nodes) and either all nodes are balanced (circuit) or exactly one node has `out − in = 1` (start) and one has `in − out = 1` (end).

For an undirected graph: an Eulerian circuit exists iff every vertex has even degree; an Eulerian path iff exactly 0 or 2 vertices have odd degree (start at one of the odd ones). This is the Königsberg bridges puzzle.

Hierholzer: DFS greedily along unused edges; when a node has no unused edges, append it to the route; reverse at the end. For Reconstruct Itinerary, visit destinations in lexical order (sort adjacency lists, pop from the end of reverse-sorted lists).

```python
from collections import defaultdict

def find_itinerary(tickets):
    adj = defaultdict(list)
    for a, b in sorted(tickets, reverse=True):
        adj[a].append(b)                  # reverse-sorted, so pop() gives the smallest
    route = []
    def visit(u):
        while adj[u]:
            visit(adj[u].pop())           # use each edge once
        route.append(u)                   # post-order: append when stuck
    visit("JFK")
    return route[::-1]
```

Why post-order: the greedy walk may hit a dead end before using every edge. Appending only when a vertex has no unused edges left, then reversing, splices the detours into the right places automatically.

**De Bruijn sequences** (Cracking the Safe) are an Eulerian circuit on a graph whose vertices are (n−1)-digit strings and whose edges append one digit.

## 0-1 BFS

When edge weights are only 0 or 1, use a deque: push 0-weight neighbours to the **front** and 1-weight neighbours to the **back**. The deque stays sorted by distance — Dijkstra's correctness at BFS speed, O(V + E). Example: Minimum Cost to Make a Valid Path, where following an arrow is free and changing it costs 1.

```python
from collections import deque

def min_cost_grid(grid):          # 1 right, 2 left, 3 down, 4 up
    R, C = len(grid), len(grid[0])
    dirs = {1: (0, 1), 2: (0, -1), 3: (1, 0), 4: (-1, 0)}
    dist = [[float("inf")] * C for _ in range(R)]
    dist[0][0] = 0
    dq = deque([(0, 0)])
    while dq:
        r, c = dq.popleft()
        for k, (dr, dc) in dirs.items():
            nr, nc = r + dr, c + dc
            if 0 <= nr < R and 0 <= nc < C:
                w = 0 if grid[r][c] == k else 1
                if dist[r][c] + w < dist[nr][nc]:
                    dist[nr][nc] = dist[r][c] + w
                    (dq.appendleft if w == 0 else dq.append)((nr, nc))
    return dist[R - 1][C - 1]
```

Minimum Obstacle Removal to Reach Corner is the same pattern: stepping onto an obstacle costs 1, onto an empty cell 0.

## BFS over composite states

Sometimes the node is more than a position:

- **(position, keys collected)**, **(node, visited mask)**, **(board string)**.
- Bus Routes: treat **buses** as nodes, connected when they share a stop. BFS from all buses serving the source.
- Sliding Puzzle: encode the 2×3 board as a string; precompute which indices the blank can swap with.

The state space size determines complexity — always estimate it before coding.

```text
Shortest Path to Get All Keys: grid 30×30, up to 6 keys
states = 30 × 30 × 2⁶ = 57 600   → BFS is easily fast enough
Sliding Puzzle 2×3: 6! = 720 boards (only half reachable) → trivial
```

Bus Routes, written out (the trick is choosing *buses* as nodes):

```python
from collections import defaultdict, deque

def num_buses_to_destination(routes, source, target):
    if source == target: return 0
    stop_to_buses = defaultdict(list)
    for b, route in enumerate(routes):
        for s in route:
            stop_to_buses[s].append(b)
    q = deque((b, 1) for b in stop_to_buses[source])
    seen_bus = set(stop_to_buses[source])
    seen_stop = {source}
    while q:
        b, rides = q.popleft()
        for s in routes[b]:
            if s == target: return rides
            if s in seen_stop: continue
            seen_stop.add(s)
            for nb in stop_to_buses[s]:
                if nb not in seen_bus:
                    seen_bus.add(nb)
                    q.append((nb, rides + 1))
    return -1
```

## Functional graphs

If every node has exactly one outgoing edge (`edges[i]`), each component is a cycle with trees feeding into it. Longest Cycle in a Graph: walk from each unvisited node, recording the step at which each node was seen *in this walk*; revisiting a node from the current walk gives a cycle of length `step − firstSeen`.

```python
def longest_cycle(edges):
    n, best = len(edges), -1
    visited_at = [0] * n                 # global step when first visited (0 = never)
    step = 1
    for start in range(n):
        if visited_at[start]: continue
        walk_start, u = step, start
        while u != -1 and not visited_at[u]:
            visited_at[u] = step
            step += 1
            u = edges[u]
        if u != -1 and visited_at[u] >= walk_start:   # met a node from this walk → cycle
            best = max(best, step - visited_at[u])
    return best
```

Each node is visited once overall, so it's O(n). Maximum Employees to Be Invited to a Meeting combines functional-graph cycles with longest chains feeding into 2-cycles.

## Strongly connected components

In directed graphs, SCCs are maximal sets where every node reaches every other. Kosaraju (two DFS passes, one on the reversed graph) or Tarjan's low-link algorithm find them in O(V + E). Condensing SCCs yields a DAG — useful for dependency analysis.

Kosaraju in three steps:

1. DFS the graph and record vertices in order of **finish time**.
2. Reverse every edge.
3. Process vertices in **decreasing** finish time; each DFS on the reversed graph from an unvisited vertex collects exactly one SCC.

```python
def kosaraju(n, adj):
    order, seen = [], [False] * n
    def dfs1(u):
        seen[u] = True
        for v in adj[u]:
            if not seen[v]: dfs1(v)
        order.append(u)                      # finish time
    for u in range(n):
        if not seen[u]: dfs1(u)
    radj = [[] for _ in range(n)]
    for u in range(n):
        for v in adj[u]: radj[v].append(u)
    comp = [-1] * n
    def dfs2(u, c):
        comp[u] = c
        for v in radj[u]:
            if comp[v] == -1: dfs2(v, c)
    c = 0
    for u in reversed(order):
        if comp[u] == -1:
            dfs2(u, c); c += 1
    return comp                              # comp[u] = SCC id
```

Why it works: the vertex that finishes last lies in a "source" SCC of the condensation DAG. In the reversed graph that SCC becomes a sink, so a DFS from it can't leak into other components.

Uses: 2-SAT (a formula is satisfiable iff no variable and its negation share an SCC), finding mutually dependent modules, and simplifying any directed-graph problem to a DAG problem.

## Word Ladder II

BFS level by level from the start, recording for each word the set of parents **from the previous level only**. Stop after the level containing the target, then DFS backwards to enumerate all shortest paths. Building parents layer-by-layer is what keeps it from exploding.

## Other advanced tools (awareness level)

| Problem | Tool | Cost |
|---|---|---|
| Maximum flow / minimum cut | Edmonds–Karp (BFS augmenting paths), Dinic | O(V E²), O(V² E) |
| Maximum bipartite matching | Hopcroft–Karp, or flow | O(E √V) |
| Assignment with costs | Hungarian algorithm | O(n³) |
| LCA queries on a tree | binary lifting or Euler tour + sparse table | O(log n) or O(1) per query |
| Shortest paths from every vertex, sparse graph | Johnson | O(V E log V) |

Max-flow min-cut is the one most worth knowing exists: the maximum amount you can push from s to t equals the minimum total capacity of edges whose removal separates them. Matching problems ("assign workers to jobs they can do") reduce to it.

## Complexity

Tarjan, Hierholzer, Kosaraju and 0-1 BFS are all O(V + E). Composite-state BFS is O(states × moves per state).

## In depth: flows, matchings and Euler paths

### Eulerian paths (Hierholzer)

An undirected graph has an Eulerian circuit iff every vertex has even degree (and edges are connected); an Eulerian path iff exactly zero or two vertices have odd degree. For directed graphs, compare in- and out-degrees. Hierholzer's algorithm walks until stuck, appending vertices to the route in post-order, then reverses it: O(E).

```python
from collections import defaultdict

def find_itinerary(tickets):
    graph = defaultdict(list)
    for a, b in sorted(tickets, reverse=True):
        graph[a].append(b)            # pop() then yields the smallest destination
    route = []
    def visit(u):
        while graph[u]:
            visit(graph[u].pop())
        route.append(u)
    visit("JFK")
    return route[::-1]
```

Cracking the Safe builds a De Bruijn sequence the same way: nodes are (n − 1)-digit strings and edges append one digit.

### Maximum flow

Push flow from source to sink along **augmenting paths** in the residual graph (which includes reverse edges that let you undo earlier choices). Ford–Fulkerson finds any path; **Edmonds–Karp** uses BFS for O(V·E²); **Dinic's** uses BFS level graphs and blocking flows, which is much faster in practice. The **max-flow min-cut theorem**: the maximum flow equals the capacity of the smallest set of edges whose removal disconnects source from sink.

### Bipartite matching

Model workers and jobs as two sides with unit-capacity edges from a super-source and to a super-sink; the max flow is the maximum matching. Kuhn's augmenting-path algorithm is simpler (O(V·E)); Hopcroft–Karp is O(E·√V). **König's theorem**: in a bipartite graph, minimum vertex cover = maximum matching. Weighted assignment uses the Hungarian algorithm (O(n³)).

### 2-SAT

Each clause (a ∨ b) becomes implications ¬a → b and ¬b → a. The formula is satisfiable iff no variable shares an SCC with its negation; assign values from the reverse topological order of SCCs. O(n + m).

### Other algorithms worth recognising

- **Tarjan/Kosaraju** for SCCs and condensation DAGs.
- **Lowest common ancestor** with binary lifting: precompute `up[k][v]` = 2ᵏ-th ancestor, answer queries in O(log n) (Kth Ancestor of a Tree Node).
- **Euler tour + segment tree** turns subtree queries into range queries.
- **Minimum cost flow** for assignment with costs.
- **Travelling salesman** is NP-hard; exact solutions use bitmask DP for n ≤ 20.

### Problem ladder

Core: Reconstruct Itinerary, Critical Connections in a Network, Is Graph Bipartite?, Possible Bipartition, Kth Ancestor of a Tree Node, Find Eventual Safe States. Advanced: Cracking the Safe, Valid Arrangement of Pairs, Maximum Students Taking Exam (matching), Maximum Number of Accepted Invitations, Minimum Number of Days to Disconnect Island, Shortest Path Visiting All Nodes, Find the Shortest Superstring, Count Subtrees With Max Distance Between Cities.

## Common mistakes

- Skipping the parent vertex instead of the parent edge when parallel edges exist.
- Using `>=` for bridges or `>` for articulation points (they differ).
- Building Eulerian paths in pre-order instead of post-order.
- Forgetting the 2-cycle special cases in functional-graph problems.
- Not estimating the state space before writing a composite-state BFS.

## Interview tips

- Name the concept ("these are bridges; Tarjan's low-link finds them in one DFS").
- Draw a small graph and compute `disc`/`low` by hand to show you understand the test.
- For state-space problems, say what a state is and how many there are before coding.

## Recap

- `low[v] > disc[u]` ⇒ bridge; `low[v] >= disc[u]` ⇒ articulation point (non-root).
- Hierholzer builds Eulerian paths by appending on backtrack.
- 0-1 BFS replaces Dijkstra for 0/1 weights.
- SCCs collapse a directed graph into a DAG.
- Choose the node definition carefully; estimate the state space.
