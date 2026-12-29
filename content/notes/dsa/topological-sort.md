## Which course can I take first?

Databases requires Programming, and Backend requires both. An alphabetical schedule puts Backend first and fails immediately.

Start with courses that have no unmet prerequisites. After each course, reduce the counts for the ones it unlocks. If work remains but nothing is available, a cycle is blocking the schedule.

## The basics

Some tasks must happen before others: you put on socks before shoes, compile a library before the program that uses it, take Calculus I before Calculus II. Draw each task as a vertex and each "must come before" rule as an arrow, and you get a **directed graph** of dependencies.

A **topological sort** is any ordering of the vertices where every arrow points forward: each task appears after everything it depends on.

```text
socks → shoes        undershirt → shirt → tie
trousers → shoes     shirt → belt
                     trousers → belt

one valid order: undershirt, trousers, socks, shirt, shoes, tie, belt
```

There are usually many valid orders. And there might be **none**: if A needs B and B needs A, nothing can go first. A directed graph has a topological order exactly when it has no directed cycle, i.e. it's a **DAG** (directed acyclic graph).

Build systems (Make, Bazel), package managers (npm, pip resolving dependencies), spreadsheet recalculation, course planners and database migration runners all do this.

## Intuition

A topological order lists the nodes of a directed graph so that every edge goes from earlier to later — prerequisites before the courses that need them. It exists **only for DAGs**: a cycle means some task waits on itself.

```text
edges: A→C, B→C, C→D         valid orders: A B C D  or  B A C D
```

The key observation: in any DAG, at least one vertex has **no incoming edges** (nothing it waits for). That vertex can safely go first. Remove it, and the rest is still a DAG, so repeat.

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

Trace with edges `0→1, 0→2, 1→3, 2→3`:

```text
indeg: [0, 1, 1, 2]       queue: [0]
pop 0 → indeg [_, 0, 0, 2]  queue: [1, 2]     order: 0
pop 1 → indeg 3 becomes 1   queue: [2]        order: 0 1
pop 2 → indeg 3 becomes 0   queue: [3]        order: 0 1 2
pop 3                                          order: 0 1 2 3
```

**Cycle detection comes free**: vertices on a cycle never reach in-degree 0, so they're never popped. If `len(order) < n`, there's a cycle, and the vertices left with positive in-degree are on or behind it.

### Levels: what can run in parallel

Process the queue level by level (like level-order BFS). Every vertex in one level has all its prerequisites in earlier levels, so a level can run in parallel. The number of levels is the minimum number of "semesters" (Parallel Courses) when there's no limit on how many tasks run at once.

## DFS post-order

Run DFS; when a node finishes (all descendants done), push it to a list. Reverse the list for a topological order. Combine with grey/black colouring to detect cycles.

```python
def topo_dfs(n, adj):
    WHITE, GREY, BLACK = 0, 1, 2
    color, out = [WHITE] * n, []
    def dfs(u):
        color[u] = GREY
        for v in adj[u]:
            if color[v] == GREY:
                raise ValueError("cycle")
            if color[v] == WHITE:
                dfs(v)
        color[u] = BLACK
        out.append(u)              # u finishes after everything it points to
    for u in range(n):
        if color[u] == WHITE:
            dfs(u)
    return out[::-1]
```

Why reversing post-order works: a vertex finishes only after everything reachable from it has finished, so it appears *later* in the post-order list than all its dependants. Reversed, it appears earlier.

| | Kahn's (BFS) | DFS post-order |
|---|---|---|
| Cycle detection | `len(order) < n` | grey vertex reached |
| Gives levels (parallel batches) | yes | no |
| Lexicographically smallest order | use a min-heap instead of a queue | awkward |
| Recursion depth risk | none | yes, on long chains |

## DP over a DAG

Processing nodes in topological order guarantees all predecessors are finalised first:

- **Parallel Courses III**: `finish[v] = time[v] + max(finish[u] for u → v)`.
- **Longest Increasing Path in a Matrix**: edges point to larger neighbours (a DAG); memoised DFS or Kahn's by levels.
- Longest/shortest path in a DAG, even with negative weights, in O(V + E).

```python
def longest_path_dag(n, edges, weight):        # weight[v] = time of task v
    adj, indeg = [[] for _ in range(n)], [0] * n
    for u, v in edges:
        adj[u].append(v); indeg[v] += 1
    finish = weight[:]                          # earliest finish time of each task
    q = deque(i for i in range(n) if indeg[i] == 0)
    while q:
        u = q.popleft()
        for v in adj[u]:
            finish[v] = max(finish[v], finish[u] + weight[v])
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    return max(finish)                          # project duration (critical path)
```

That's the **critical path method** used in project planning: the longest chain of dependent tasks sets the minimum project duration.

Other DAG DP: counting the number of paths from s to t (`ways[v] += ways[u]`), and **Course Schedule IV** (is u a prerequisite of v?), where each vertex's set of ancestors is the union of its parents' sets, computed in topological order.

## Leaf trimming

Minimum Height Trees: repeatedly remove all leaves (degree-1 nodes) in layers, like Kahn's on an undirected tree. The last one or two nodes are the centres.

## Reverse graphs

Find Eventual Safe States: reverse every edge and run Kahn's from terminal nodes; nodes that reach in-degree 0 are safe.

## Inferring the graph: Alien Dictionary

You're given words sorted in an unknown alphabet. Compare each pair of *adjacent* words: the first position where they differ gives one edge (`word1[i] → word2[i]`). Then topologically sort the letters.

```text
words: wrt, wrf, er, ett, rftt
wrt vs wrf → t → f
wrf vs er  → w → e
er  vs ett → r → t
ett vs rftt → e → r
order: w e r t f
```

Edge case: if a word is followed by its own prefix (`abc` before `ab`), the input is invalid.

## Complexity

O(V + E) for both Kahn's and DFS. With a min-heap for the smallest lexicographic order, O(V log V + E).

## Going deeper

- **Counting topological orders** is hard in general (#P-complete); for small n, DP over subsets works in O(2ⁿ · n).
- **Incremental topological order**: when edges arrive one at a time (dependency managers), specialised algorithms update the order without recomputing everything.
- **Strongly connected components** collapse each cycle into one super-node; the resulting *condensation graph* is always a DAG, so you can topologically sort a graph with cycles at the level of its SCCs.
- **Build systems** add caching: a task is re-run only if one of its inputs (an earlier vertex) changed.

## In depth: DAGs as a computing model

### Two algorithms, two strengths

- **Kahn's (BFS on in-degrees)**: naturally detects cycles (fewer than V nodes output), naturally produces *levels* (everything that can run in parallel), and makes "lexicographically smallest order" easy with a min-heap.
- **DFS post-order**: shorter to write recursively and gives finish times, but needs three colours to detect cycles.

### DP over a topological order

Once nodes are in topological order, any "best path" quantity can be computed by relaxing edges in that order, because every predecessor is final before its successors are processed. This gives O(V + E) longest paths in a DAG (impossible in general graphs), shortest paths with negative weights, path counting and critical-path scheduling.

```python
from collections import deque

def longest_path_dag(n, edges, weight):
    adj = [[] for _ in range(n)]
    indeg = [0] * n
    for u, v in edges:
        adj[u].append(v)
        indeg[v] += 1
    order, q = [], deque(i for i in range(n) if indeg[i] == 0)
    while q:
        u = q.popleft()
        order.append(u)
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    best = list(weight)                   # longest path ending at each node
    for u in order:
        for v in adj[u]:
            best[v] = max(best[v], best[u] + weight[v])
    return max(best)
```

Parallel Courses III (minimum time to finish all courses with durations) is exactly this.

### Deriving the graph

The hard part is often building the graph:

- **Alien Dictionary**: compare adjacent words; the first differing letter gives one edge. A word followed by its own prefix is invalid.
- **Sequence Reconstruction**: the order is unique iff Kahn's queue never holds more than one node.
- **Sort Items by Groups**: two levels of topological sort, one over groups and one within each group.
- **Build systems, spreadsheets, package managers** are DAG evaluators; a cycle is a configuration error you must report clearly.

### Peeling leaves in undirected graphs

Kahn's idea also works on undirected trees: repeatedly remove leaves (degree 1). The last one or two nodes left are the tree's centres, which is how Minimum Height Trees is solved in O(n).

### Problem ladder

Core: Course Schedule, Course Schedule II, Find All Possible Recipes from Given Supplies, Find Eventual Safe States, Minimum Height Trees, Parallel Courses. Advanced: Alien Dictionary, Parallel Courses III, Sort Items by Groups Respecting Dependencies, Longest Increasing Path in a Matrix (as a DAG), Largest Color Value in a Directed Graph, Build a Matrix With Conditions, Sequence Reconstruction.

## Common mistakes

- Reversed edge direction.
- Returning a partial order without detecting the cycle.
- Expecting a unique order — many valid orders usually exist (use a min-heap if the lexicographically smallest is required).
- Adding duplicate edges and double-counting in-degrees (dedupe with a set when inferring edges).
- Forgetting isolated vertices (in-degree 0, no edges) in the output.

## Interview tips

- Say "dependencies → DAG → topological sort" early.
- State the edge direction you've chosen and stick to it.
- Mention cycle detection: interviewers often ask "what if there's a cycle?".

## Recap

- Topological order ⇔ DAG.
- Kahn's: repeatedly take in-degree-0 nodes; fewer than V popped ⇒ cycle.
- DFS: reverse post-order.
- Topological order is the evaluation order for DAG DP (critical paths, counting paths).
