## Who is two introductions away?

You know Jo and Lee. Jo knows Sam. Lee knows Pat. Following Jo’s contacts indefinitely could overlook a much shorter route through Lee.

Visit all direct contacts before friends of friends. A queue keeps those layers in order, so the first visit gives the fewest hops when every connection costs one hop.

## The basics

**Breadth-first search (BFS)** visits a graph's vertices in order of their distance from a starting vertex: the start itself, then all its neighbours, then all *their* new neighbours, and so on. Think of a stone dropped in water: the ripple reaches nearby points first and spreads outwards one ring at a time.

The engine is a **queue**. You take the oldest discovered vertex from the front, and add its undiscovered neighbours to the back. Because the queue is first-in-first-out, every vertex at distance d is processed before any vertex at distance d + 1.

You also need a **visited** set (or a distance array) so you never add the same vertex twice. Graphs can have cycles; without it, BFS would loop forever.

## Intuition

Breadth-first search explores a graph in waves: first everything 1 edge away, then 2, then 3. Because of that order, the first time BFS reaches a node is along a **shortest path in edges**. That makes BFS the tool for shortest paths in unweighted graphs, grids and state spaces.

```text
level 0:  S
level 1:  neighbours of S
level 2:  their unvisited neighbours …
```

A trace on a small graph, starting at A:

```text
A — B — D
|   |
C — E — F

queue          visit   discovered (distance)
[A]            A       B(1), C(1)
[B, C]         B       D(2), E(2)
[C, D, E]      C       (E already discovered)
[D, E]         D       –
[E]            E       F(3)
[F]            F       –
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

### Recovering the path itself

Store each vertex's **parent** when you discover it, then walk back from the target:

```python
def shortest_path(start, target, neighbours):
    parent = {start: None}
    q = deque([start])
    while q:
        u = q.popleft()
        if u == target:
            path = []
            while u is not None:
                path.append(u)
                u = parent[u]
            return path[::-1]
        for v in neighbours(u):
            if v not in parent:
                parent[v] = u
                q.append(v)
    return None
```

## Level-by-level processing

When you need "number of steps" explicitly (minutes in Rotting Oranges), process the queue in chunks of its current size and increment a counter after each chunk.

```python
def shortest_path_binary_matrix(grid):            # 8-directional, 0 = open
    n = len(grid)
    if grid[0][0] or grid[n - 1][n - 1]:
        return -1
    q, seen, steps = deque([(0, 0)]), {(0, 0)}, 1
    while q:
        for _ in range(len(q)):                   # exactly one level
            r, c = q.popleft()
            if (r, c) == (n - 1, n - 1):
                return steps
            for dr in (-1, 0, 1):
                for dc in (-1, 0, 1):
                    nr, nc = r + dr, c + dc
                    if 0 <= nr < n and 0 <= nc < n and not grid[nr][nc] and (nr, nc) not in seen:
                        seen.add((nr, nc))
                        q.append((nr, nc))
        steps += 1
    return -1
```

## Multi-source BFS

Seed the queue with **all** sources at distance 0. The wave spreads from every source simultaneously, so each cell's distance is to its *nearest* source.

- Rotting Oranges: all rotten oranges.
- 01 Matrix: all zeros.
- As Far from Land as Possible: all land cells.

```python
def oranges_rotting(grid):
    R, C = len(grid), len(grid[0])
    q, fresh = deque(), 0
    for r in range(R):
        for c in range(C):
            if grid[r][c] == 2: q.append((r, c))
            elif grid[r][c] == 1: fresh += 1
    minutes = 0
    while q and fresh:
        for _ in range(len(q)):
            r, c = q.popleft()
            for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nr, nc = r + dr, c + dc
                if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] == 1:
                    grid[nr][nc] = 2               # mark on enqueue
                    fresh -= 1
                    q.append((nr, nc))
        minutes += 1
    return minutes if fresh == 0 else -1
```

Running a separate BFS from every source would cost O(sources × cells); multi-source BFS costs O(cells) once.

## State-space BFS

Nodes are configurations. For Open the Lock, each 4-digit state has 8 neighbours (each wheel ±1). Pre-mark dead ends as visited. For Word Ladder, precompute buckets like `h*t → [hot, hit]` so neighbour lookup is fast instead of comparing every word pair.

```python
def open_lock(deadends, target):
    dead = set(deadends)
    if "0000" in dead: return -1
    q, seen = deque([("0000", 0)]), {"0000"}
    while q:
        s, d = q.popleft()
        if s == target: return d
        for i in range(4):
            digit = int(s[i])
            for move in (-1, 1):
                t = s[:i] + str((digit + move) % 10) + s[i + 1:]
                if t not in seen and t not in dead:
                    seen.add(t)
                    q.append((t, d + 1))
    return -1
```

Sometimes the state must include more than a position: **Shortest Path in a Grid with Obstacles Elimination** uses `(r, c, eliminations_left)`; **Shortest Path Visiting All Nodes** uses `(node, bitmask_of_visited)`. If the same cell can be worth revisiting with different "resources", the resource belongs in the state.

**Bidirectional BFS** — search from both ends and stop when the frontiers meet — often cuts the explored states dramatically.

Why: if each state has b neighbours and the answer is d steps away, one-sided BFS explores about b^d states; two searches meeting in the middle explore about 2·b^(d/2). Always expand the smaller frontier.

## Weighted variants

- **0-1 BFS**: edges cost 0 or 1. Use a deque: push 0-cost neighbours to the *front*, 1-cost to the *back*. O(V + E). (Minimum Cost to Make at Least One Valid Path in a Grid.)
- **Positive weights**: plain BFS is wrong; use Dijkstra (a priority queue instead of a queue).
- **Small integer weights**: split an edge of weight k into k unit edges conceptually, or use Dial's algorithm (an array of buckets).

## BFS on trees and topological order

On a tree, BFS is level-order traversal (see the trees notes). On a DAG, Kahn's algorithm is BFS that starts from all vertices with in-degree 0 (see topological sort).

## Bipartite check with BFS

Colour the start 0; every neighbour gets the opposite colour. A neighbour that already has the *same* colour means an odd cycle: not bipartite. Run from every uncoloured vertex to cover all components. (Is Graph Bipartite, Possible Bipartition.)

## Complexity

O(V + E) time and O(V) space. For grids, V = rows × cols. State-space BFS costs O(states × neighbours per state).

## Going deeper

- **Why the first visit is shortest**: BFS dequeues vertices in non-decreasing distance order (the queue only ever holds vertices from two consecutive levels). Any later path to a visited vertex would arrive from a vertex at the same or a greater distance, so it can't be shorter.
- **A\*** search adds a heuristic estimate of the remaining distance to Dijkstra's priority; with an admissible heuristic (never overestimates), it's still optimal and explores far fewer states. Grid pathfinding in games uses it with Manhattan distance.
- **Iterative deepening DFS** gets BFS's shortest-path guarantee with DFS's O(depth) memory by running depth-limited DFS with limits 0, 1, 2, …; useful for huge state spaces.
- **Counting shortest paths**: when you discover v from u at `dist[u] + 1`, add `ways[u]` to `ways[v]`; when you find v again at the same distance, add again.

## In depth: BFS variants

### Correctness in one sentence

BFS pops nodes in non-decreasing distance order, because the queue always holds at most two consecutive distance levels: everything at distance d before anything at d + 1. So the first time a node is reached, it's by a shortest path (in edges).

### Level-by-level processing

Process `len(queue)` items per iteration when you need the level number (minimum steps, rotting oranges minutes, right side view):

```python
from collections import deque

def shortest_path_grid(grid, start, goal):
    R, C = len(grid), len(grid[0])
    q, seen, steps = deque([start]), {start}, 0
    while q:
        for _ in range(len(q)):
            r, c = q.popleft()
            if (r, c) == goal:
                return steps
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] == 0 and (nr, nc) not in seen:
                    seen.add((nr, nc))          # mark on enqueue, not on dequeue
                    q.append((nr, nc))
        steps += 1
    return -1
```

### Multi-source BFS

Push every source at distance 0. The result is each cell's distance to its *nearest* source, computed in one O(V + E) pass: 01 Matrix, Rotting Oranges, Walls and Gates, As Far from Land as Possible, Map of Highest Peak.

### 0-1 BFS

When edge weights are only 0 or 1, use a deque: push 0-weight neighbours to the front and 1-weight neighbours to the back. It's Dijkstra without the heap: O(V + E). Minimum Cost to Make at Least One Valid Path in a Grid and Minimum Obstacle Removal are this.

### Bidirectional BFS

Search from both ends and stop when the frontiers meet. With branching factor b and distance d, the work drops from about bᵈ to 2·b^(d/2). Always expand the smaller frontier. Word Ladder becomes dramatically faster.

### State-space BFS

Put everything that affects future moves into the state: `(r, c, keys)` for Shortest Path to Get All Keys, `(r, c, eliminations_left)` for Shortest Path in a Grid with Obstacles Elimination, `(node, visited_mask)` for Shortest Path Visiting All Nodes. The visited set is over states, and the state count is your complexity.

### BFS on trees

Level order traversal, zigzag order, right side view, maximum width (track positional indices `2i` and `2i + 1`, normalised per level to avoid huge numbers) and minimum depth (BFS stops at the first leaf, which DFS can't).

### Problem ladder

Core: Binary Tree Level Order Traversal, Rotting Oranges, 01 Matrix, Shortest Path in Binary Matrix, Open the Lock, Nearest Exit from Entrance in Maze, Snakes and Ladders, Minimum Genetic Mutation. Advanced: Word Ladder, Word Ladder II, Shortest Path to Get All Keys, Shortest Path in a Grid with Obstacles Elimination, Bus Routes, Shortest Path Visiting All Nodes, Minimum Cost to Make at Least One Valid Path in a Grid, Sliding Puzzle.

## Common mistakes

- Marking visited on dequeue → the same node is enqueued many times.
- Using BFS on weighted graphs (use Dijkstra or 0-1 BFS).
- Forgetting the start can already be the target (distance 0) or be blocked.
- Using a Python list with `pop(0)` as the queue (O(n) per pop).
- Leaving resources out of the state, so a cell visited once with no eliminations left blocks a later, better visit.

## Interview tips

- Say "unweighted shortest path → BFS" out loud.
- For grids, write the direction array and bounds check once, cleanly.
- Ask what counts as a step and whether diagonal moves are allowed.

## Recap

- BFS order ⇒ first visit is the shortest path in edges.
- Mark visited on enqueue.
- Level-by-level loops count steps; parents recover the path.
- Multi-source and state-space BFS cover most "minimum steps" problems.
- 0/1 weights → deque; general weights → Dijkstra.
