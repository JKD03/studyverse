## How should a map store roads?

A city has 10,000 junctions but most connect to three or four neighbours. A grid of every possible pair would have 100 million cells, mostly empty.

For route finding, store a list of roads leaving each junction. For a small dense map where direct connections are checked constantly, a grid may be worth its space.

## The basics

A **graph** is a set of things (**vertices**, or nodes) and the connections between them (**edges**). Trees and linked lists are special graphs, but graphs in general can have cycles, can be disconnected, and can have any number of connections per node.

Graphs model almost everything relational:

| Real thing | Vertices | Edges |
|---|---|---|
| Road map | intersections | roads (weighted by distance) |
| Social network | people | friendships (undirected) or follows (directed) |
| Course prerequisites | courses | "A must come before B" (directed) |
| The web | pages | links (directed) |
| A maze or game board | cells or positions | legal moves |

Recognising that a problem *is* a graph problem is often the hardest step. The give-away is usually "things connected to other things", "can you get from A to B", "dependencies", or "minimum number of moves".

## Vocabulary

- **Vertices** (nodes) and **edges** (connections).
- **Directed** edges have a direction (u → v); **undirected** go both ways.
- **Weighted** edges carry a cost.
- **Degree**: number of edges at a node (in-degree / out-degree when directed).
- A **DAG** is a directed acyclic graph; a **tree** is a connected acyclic undirected graph with V − 1 edges.

More terms you'll need:

- **Path**: a sequence of vertices joined by edges. **Cycle**: a path that returns to its start.
- **Connected** (undirected): every vertex can reach every other. A **connected component** is a maximal connected piece.
- **Strongly connected** (directed): every vertex can reach every other following edge directions.
- **Dense vs sparse**: dense graphs have E close to V²; sparse ones have E close to V. Most real graphs are sparse.
- **Bipartite**: vertices split into two groups with every edge going between the groups (equivalently, no odd-length cycle).
- **Self-loop** (u → u) and **multi-edges** (two edges between the same pair) appear in some inputs; ask.

```text
undirected:  0 — 1          directed:   0 → 1
             |   |                      ↑   ↓
             3 — 2                      3 ← 2      (a directed cycle)
```

## Three ways to store a graph

| Representation | Space | Edge check | Iterate neighbours | Best for |
|---|---|---|---|---|
| Edge list `[(u, v, w)]` | O(E) | O(E) | O(E) | Kruskal, Bellman–Ford, input format |
| Adjacency list | O(V + E) | O(deg) | O(deg) | almost everything |
| Adjacency matrix | O(V²) | O(1) | O(V) | dense graphs, Floyd–Warshall |

The same small graph in each form:

```text
edges: (0,1) (0,3) (1,2) (2,3)          undirected, 4 vertices

edge list:  [(0,1), (0,3), (1,2), (2,3)]

adjacency list:              adjacency matrix:
0: [1, 3]                        0 1 2 3
1: [0, 2]                    0 [ 0 1 0 1 ]
2: [1, 3]                    1 [ 1 0 1 0 ]
3: [0, 2]                    2 [ 0 1 0 1 ]
                             3 [ 1 0 1 0 ]
```

Building an adjacency list from an edge list:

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

```python
adj = [[] for _ in range(n)]
for u, v, w in edges:
    adj[u].append((v, w))
    adj[v].append((u, w))            # if undirected
```

**When nodes aren't numbers** (city names, words, coordinates), use a dictionary keyed by the node, or map each distinct node to an integer id first. Integer ids make arrays usable for `visited`, `dist` and union-find.

## Implicit graphs

Many problems never hand you edges:

- **Grids**: cell (r, c) connects to its 4 (or 8) neighbours. Use direction arrays `[(1,0), (-1,0), (0,1), (0,-1)]` and a bounds check.
- **State spaces**: lock combinations, board states, words differing by one letter. Nodes are states; edges are legal moves. Generate neighbours on the fly.
- **Functional graphs**: every node has exactly one outgoing edge (`i → nums[i]`).

```python
DIRS = ((1, 0), (-1, 0), (0, 1), (0, -1))

def neighbours(r, c, R, C):
    for dr, dc in DIRS:
        nr, nc = r + dr, c + dc
        if 0 <= nr < R and 0 <= nc < C:
            yield nr, nc
```

A grid with R rows and C columns has R·C vertices and at most 4·R·C edges, so a traversal is O(R·C). To use arrays or union-find on a grid, flatten each cell to one id: `id = r * C + c`.

**State-space example: Open the Lock.** Each state is a 4-digit string; each move turns one wheel up or down, giving 8 neighbours. There are 10⁴ states, so BFS over them is cheap even though the "graph" was never written down.

**Word Ladder**: words are nodes, an edge joins words that differ by one letter. Comparing every pair is O(N² · L); instead, generate neighbours by changing each position to each of 26 letters and checking a set (O(N · L · 26)), or bucket words by wildcard patterns like `h*t`.

## Degree reasoning

Some "graph" problems are just counting: the town judge has in-degree n − 1 and out-degree 0; a star graph's center appears in every edge.

Other facts that come from degrees alone:

- In any undirected graph, the sum of degrees is 2E (each edge counts at both ends), so the number of odd-degree vertices is even.
- A connected undirected graph has an **Euler path** (uses every edge once) iff it has 0 or 2 odd-degree vertices.
- In a DAG, a vertex with in-degree 0 can go first in a topological order (the basis of Kahn's algorithm).
- **Minimum Number of Vertices to Reach All Nodes** in a DAG: exactly the vertices with in-degree 0.

## Cloning graphs

Copy with a map `original → clone`, creating clones on first visit (BFS or DFS). The map doubles as the visited set and prevents infinite loops on cycles.

```python
def clone_graph(node):
    if not node: return None
    copies = {node: Node(node.val)}
    stack = [node]
    while stack:
        cur = stack.pop()
        for nb in cur.neighbors:
            if nb not in copies:
                copies[nb] = Node(nb.val)
                stack.append(nb)
            copies[cur].neighbors.append(copies[nb])
    return copies[node]
```

## Choosing an algorithm once you have the graph

| Question | Tool |
|---|---|
| Can I reach B from A? Which nodes are connected? | DFS or BFS |
| Fewest edges from A to B (unweighted) | BFS |
| Cheapest path, non-negative weights | Dijkstra |
| Cheapest path with negative weights | Bellman–Ford |
| All-pairs shortest paths, small V | Floyd–Warshall |
| Order tasks with dependencies; detect a cycle in a directed graph | topological sort |
| Merge groups, count components as edges arrive | union-find |
| Connect everything at minimum total cost | minimum spanning tree (Kruskal / Prim) |
| Two-colouring, "split into two groups" | BFS/DFS colouring (bipartite check) |

## Complexity

Building an adjacency list is O(V + E). A traversal (DFS or BFS) visits each vertex once and looks at each edge once (twice if undirected): O(V + E) time, O(V) extra space for the visited set and the stack or queue.

## Going deeper

- **Compressed sparse row (CSR)** stores all neighbour lists in one flat array plus an offsets array. It's what high-performance graph libraries use: cache-friendly and compact.
- **Edge-centric problems** (bridges, articulation points) use DFS discovery times and "low-link" values (Tarjan's algorithm).
- **Multigraphs and hypergraphs**: when edges can repeat or connect more than two nodes, keep an explicit edge list with ids.
- **Graph databases** (Neo4j) and adjacency tables in SQL (an `edges(src, dst)` table with recursive CTEs) are the production versions of these structures (see the DB notes).

## In depth: choosing and building representations

### The three representations

| | Adjacency list | Adjacency matrix | Edge list |
| --- | --- | --- | --- |
| Memory | O(V + E) | O(V²) | O(E) |
| Is (u, v) an edge? | O(deg u) | O(1) | O(E) |
| Iterate neighbours | O(deg u) | O(V) | O(E) |
| Best for | most sparse graphs | dense graphs, Floyd–Warshall | Kruskal, Bellman–Ford |

Real graphs (roads, social networks, the web) are sparse, so adjacency lists are the default.

### Implicit graphs

Many interview graphs are never built: the nodes and edges are computed on the fly.

- **Grids**: a cell is a node; neighbours are the 4 (or 8) adjacent passable cells.
- **State graphs**: a node is a full state (lock combination, board position, `(row, col, keys_collected)`), and an edge is one legal move. The number of states is the real complexity.
- **Word graphs**: words differing by one letter. Instead of comparing every pair (O(n²·L)), bucket words by wildcard patterns like `h*t`: words in the same bucket are neighbours.

```python
from collections import defaultdict

def word_buckets(words):
    buckets = defaultdict(list)
    for w in words:
        for i in range(len(w)):
            buckets[w[:i] + "*" + w[i + 1:]].append(w)
    return buckets      # neighbours of w = union of its buckets, minus w
```

### Encoding nodes

Map arbitrary labels (strings, coordinates) to integers 0..V − 1 once, then use lists instead of dictionaries; it's faster and simpler. A cell `(r, c)` becomes `r * C + c`.

### Compressed sparse row (CSR)

For static graphs, store all neighbours in one flat array, plus an `offset` array where node u's neighbours are `nbrs[offset[u]:offset[u + 1]]`. It's how graph libraries and databases store huge graphs: two arrays, perfectly cache-friendly.

### Properties to check before choosing an algorithm

Directed or undirected? Weighted? Negative weights? Can it have cycles (is it a DAG or a tree)? Connected? Multiple edges or self-loops? Each answer changes the right algorithm: BFS for unweighted, Dijkstra for non-negative, Bellman–Ford for negative, DP over topological order for DAGs.

### Problem ladder

Core: Find if Path Exists in Graph, Find the Town Judge (in/out degree), Find Center of Star Graph, Clone Graph, Number of Provinces, Course Schedule, Is Graph Bipartite?, Keys and Rooms, All Paths From Source to Target. Advanced: Word Ladder (bucket trick), Evaluate Division (weighted graph), Reconstruct Itinerary, Minimum Height Trees, Graph Valid Tree, Number of Connected Components in an Undirected Graph.

## Common mistakes

- Forgetting to add both directions for undirected edges.
- Using a matrix for V = 10⁵ (10¹⁰ cells).
- Off-by-one with 1-indexed node labels.
- Assuming the graph is connected — loop over all nodes to cover every component.
- Rebuilding the neighbour list inside a loop, turning O(V + E) into O(V · E).

## Interview tips

- Before coding, ask: directed or undirected? weighted? can there be cycles, self-loops, duplicate edges? is it connected?
- Say how you'll represent it and why ("adjacency list: sparse graph, O(V + E)").
- For grids and state spaces, say explicitly "this is a graph whose nodes are … and edges are …".

## Recap

- Adjacency lists are the default: O(V + E).
- Grids and state spaces are graphs with implicit edges.
- Degrees alone answer some questions.
- Always ask: directed? weighted? connected? cycles?
