import type { QuizQuestion } from "../types";
import { cx, mc, ms, num, ord, trace, txt } from "./helpers";

// Third wave of DSA questions, part 5: ordering, connectivity, shortest paths, MSTs, greedy and 1D DP.
export const dsaBankK: Record<string, QuizQuestion[]> = {
  "topological-sort": [
    trace("M", "What does this print?", `
from collections import deque
def can_finish(n, pre):
    adj = [[] for _ in range(n)]; indeg = [0] * n
    for a, b in pre: adj[b].append(a); indeg[a] += 1
    q = deque(i for i in range(n) if indeg[i] == 0); done = 0
    while q:
        u = q.popleft(); done += 1
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0: q.append(v)
    return done
print(can_finish(4, [(1, 0), (2, 1), (3, 2), (1, 3)]))`, 1, "Only course 0 is taken; 1, 2 and 3 form a cycle."),
    trace("H", "What does this print?", `
import heapq
def smallest_order(n, edges):
    adj = [[] for _ in range(n)]; indeg = [0] * n
    for a, b in edges: adj[a].append(b); indeg[b] += 1
    h = [i for i in range(n) if indeg[i] == 0]; heapq.heapify(h); out = []
    while h:
        u = heapq.heappop(h); out.append(u)
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0: heapq.heappush(h, v)
    return int("".join(map(str, out)))
print(smallest_order(6, [(5, 2), (5, 0), (4, 0), (4, 1), (2, 3), (3, 1)]))`, 450231, "A min-heap gives the lexicographically smallest order 4 5 0 2 3 1, printed as the integer 450231."),
    trace("H", "What does this print?", `
from collections import deque
def alien(words):
    adj = {c: set() for w in words for c in w}; indeg = {c: 0 for c in adj}
    for a, b in zip(words, words[1:]):
        for x, y in zip(a, b):
            if x != y:
                if y not in adj[x]: adj[x].add(y); indeg[y] += 1
                break
    q = deque(sorted(c for c in indeg if indeg[c] == 0)); out = ""
    while q:
        c = q.popleft(); out += c
        for d in sorted(adj[c]):
            indeg[d] -= 1
            if indeg[d] == 0: q.append(d)
    return out
print(len(alien(["wrt", "wrf", "er", "ett", "rftt"])))`, 5, "The order is wertf: all five letters."),
    trace("M", "What does this print?", `
def dfs_topo(n, edges):
    adj = [[] for _ in range(n)]
    for a, b in edges: adj[a].append(b)
    seen, order = set(), []
    def go(u):
        seen.add(u)
        for v in adj[u]:
            if v not in seen: go(v)
        order.append(u)
    for u in range(n):
        if u not in seen: go(u)
    return order[::-1]
print(dfs_topo(4, [(0, 1), (0, 2), (1, 3), (2, 3)])[0])`, 0, "Reversed post-order starts with the source 0."),
    trace("H", "What does this print?", `
from collections import deque
def min_semesters(n, rel):
    adj = [[] for _ in range(n + 1)]; indeg = [0] * (n + 1)
    for a, b in rel: adj[a].append(b); indeg[b] += 1
    q = deque(i for i in range(1, n + 1) if indeg[i] == 0); sem = taken = 0
    while q:
        sem += 1
        for _ in range(len(q)):
            u = q.popleft(); taken += 1
            for v in adj[u]:
                indeg[v] -= 1
                if indeg[v] == 0: q.append(v)
    return sem if taken == n else -1
print(min_semesters(5, [(1, 3), (2, 3), (3, 4), (4, 5)]))`, 4, "Longest chain 1 → 3 → 4 → 5 has 4 courses."),
    trace("H", "What does this print?", `
def longest_path_dag(n, edges):
    from functools import lru_cache
    adj = [[] for _ in range(n)]
    for a, b, w in edges: adj[a].append((b, w))
    @lru_cache(None)
    def best(u): return max([w + best(v) for v, w in adj[u]], default=0)
    return max(best(u) for u in range(n))
print(longest_path_dag(5, [(0, 1, 3), (0, 2, 2), (1, 3, 4), (2, 3, 6), (3, 4, 1)]))`, 9, "0 → 2 → 3 → 4 = 2 + 6 + 1."),
    mc("M", "A topological order exists if and only if the directed graph…", ["Is connected", "Has no directed cycle", "Is a tree", "Has one source"], 1, "Only DAGs can be ordered."),
    mc("H", "Kahn's algorithm reports a cycle when…", ["The queue is empty at the start", "Fewer than V vertices are output", "A vertex has in-degree 2", "Two vertices are equal"], 1, "Vertices on a cycle never reach in-degree 0."),
    mc("H", "DFS topological sort outputs vertices in…", ["Pre-order", "Reverse post-order", "In-order", "BFS order"], 1, "A vertex finishes only after everything it points to."),
    mc("M", "Is a DAG's topological order unique?", ["Always", "Only when a Hamiltonian path links consecutive vertices", "Never", "Only for trees"], 1, "Otherwise some pair is unordered."),
    ms("M", "Which are topological-sort problems?", ["Course Schedule II", "Alien Dictionary", "Parallel Courses", "Number of Islands", "Build order / task scheduling"], [0, 1, 2, 4], "Islands is connectivity."),
    num("M", "A DAG with 6 vertices and no edges has how many topological orders?", 720, "Any order: 6!."),
    num("H", "A chain DAG a → b → c → d has how many topological orders?", 1, "Fully ordered."),
    txt("M", "Name the BFS-based topological sort using in-degrees.", ["kahn", "kahn's algorithm", "kahns algorithm", "Kahn's"], "Kahn's algorithm."),
    txt("H", "Alien Dictionary must return \"\" when a word is followed by its own proper prefix, e.g. 'abc' before…", ["ab"], "'abc' before 'ab' is an invalid order."),
    cx("M", "What is the time complexity of Kahn's algorithm?", `
from collections import deque
def kahn(n, adj, indeg):
    q = deque(i for i in range(n) if indeg[i] == 0)
    out = []
    while q:
        u = q.popleft()
        out.append(u)
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    return out`, ["V + E", "v + e", "n + e"], "Each vertex and edge once."),
    ord("M", "Order the steps of Kahn's algorithm.", ["Compute in-degrees", "Queue all in-degree-0 vertices", "Pop a vertex, append it, decrement its neighbours", "Queue neighbours that reach in-degree 0", "Check that all V vertices were output"], "The final check detects cycles."),
    mc("H", "Minimum time to finish jobs with durations and dependencies (unlimited workers) is…", ["The sum of durations", "The longest weighted path in the DAG", "The number of jobs", "The shortest path"], 1, "The critical path."),
    mc("M", "Package managers resolving install order use…", ["Dijkstra", "Topological sort of the dependency graph", "Union-find", "Binary search"], 1, "Cycles mean circular dependencies."),
    mc("H", "Sort Items by Groups Respecting Dependencies needs…", ["One topological sort", "Two: one over groups and one over items within each group", "A heap only", "DP"], 1, "Nest the orders."),
    num("H", "Parallel Courses with relations 1→2, 1→3, 2→4, 3→4, 4→5: minimum semesters?", 4, "1, {2,3}, 4, 5."),
    mc("M", "In Course Schedule, the pair [a, b] means 'b before a'. The edge goes…", ["a → b", "b → a", "Both ways", "Nowhere"], 1, "Prerequisite to dependant."),
    mc("H", "Detecting a cycle in an undirected graph with Kahn-like peeling uses…", ["In-degree 0", "Repeatedly removing degree-1 vertices; anything left is on a cycle", "Sorting", "BFS levels"], 1, "Also how Minimum Height Trees finds centres."),
    txt("M", "A vertex with in-degree 0 in a DAG is called a…", ["source", "a source", "source vertex"], "A source; out-degree 0 is a sink."),
    num("M", "Minimum Height Trees of a path graph with 6 nodes: how many roots give minimum height?", 2, "Even-length paths have two centres."),
    mc("H", "Strange Printer, build systems and spreadsheet recalculation share which need?", ["Hashing", "Evaluating cells only after the cells they depend on", "Sorting by value", "Shortest paths"], 1, "Dependency order is topological order."),
    txt("H", "Which data structure turns Kahn's algorithm into 'lexicographically smallest topological order'?", ["min heap", "min-heap", "priority queue", "heap"], "Replace the queue with a min-heap."),
    num("H", "Kahn's on a DAG with V = 1 000 and E = 5 000 does about how many in-degree decrements?", 5000, "One per edge."),
  ],

  "union-find": [
    trace("M", "What does this print?", `
parent = list(range(8))
def find(x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]; x = parent[x]
    return x
def union(a, b): parent[find(a)] = find(b)
for a, b in [(0, 1), (2, 3), (1, 3), (4, 5), (6, 6)]: union(a, b)
print(len({find(x) for x in range(8)}))`, 4, "{0,1,2,3}, {4,5}, {6}, {7}."),
    trace("H", "What does this print?", `
def redundant(edges):
    parent = list(range(len(edges) + 1))
    def find(x):
        while parent[x] != x: parent[x] = parent[parent[x]]; x = parent[x]
        return x
    for a, b in edges:
        ra, rb = find(a), find(b)
        if ra == rb: return a * 10 + b
        parent[ra] = rb
print(redundant([(1, 2), (2, 3), (3, 4), (1, 4), (1, 5)]))`, 14, "(1, 4) closes the cycle 1-2-3-4."),
    trace("H", "What does this print?", `
def accounts_groups(pairs, n):
    parent = list(range(n)); size = [1] * n
    def find(x):
        while parent[x] != x: parent[x] = parent[parent[x]]; x = parent[x]
        return x
    for a, b in pairs:
        ra, rb = find(a), find(b)
        if ra == rb: continue
        if size[ra] < size[rb]: ra, rb = rb, ra
        parent[rb] = ra; size[ra] += size[rb]
    return max(size[find(x)] for x in range(n))
print(accounts_groups([(0, 1), (1, 2), (3, 4), (5, 6), (6, 7), (7, 3)], 9))`, 5, "{3,4,5,6,7} has 5 members."),
    trace("M", "What does this print?", `
def longest_consecutive(nums):
    parent, size = {}, {}
    def find(x):
        while parent[x] != x: parent[x] = parent[parent[x]]; x = parent[x]
        return x
    for x in set(nums): parent[x] = x; size[x] = 1
    for x in parent:
        if x + 1 in parent:
            a, b = find(x), find(x + 1)
            if a != b: parent[a] = b; size[b] += size[a]
    return max(size[find(x)] for x in parent)
print(longest_consecutive([100, 4, 200, 1, 3, 2, 101]))`, 4, "1, 2, 3, 4."),
    trace("H", "What does this print?", `
def equations(eqs):
    parent = {c: c for c in "abcdefghijklmnopqrstuvwxyz"}
    def find(x):
        while parent[x] != x: x = parent[x]
        return x
    for e in eqs:
        if e[1] == "=": parent[find(e[0])] = find(e[3])
    return int(all(find(e[0]) != find(e[3]) for e in eqs if e[1] == "!"))
print(equations(["a==b", "b==c", "a!=c"]) * 10 + equations(["a==b", "c!=d"]))`, 1, "a == c is forced in the first set, so it fails."),
    trace("H", "What does this print?", `
def islands_ii(m, n, positions):
    parent, out, count = {}, [], 0
    def find(x):
        while parent[x] != x: parent[x] = parent[parent[x]]; x = parent[x]
        return x
    for r, c in positions:
        if (r, c) in parent: out.append(count); continue
        parent[(r, c)] = (r, c); count += 1
        for nr, nc in ((r+1,c),(r-1,c),(r,c+1),(r,c-1)):
            if (nr, nc) in parent:
                a, b = find((r, c)), find((nr, nc))
                if a != b: parent[a] = b; count -= 1
        out.append(count)
    return out[-1] * 10 + max(out)
print(islands_ii(3, 3, [(0, 0), (0, 2), (1, 2), (2, 1), (1, 1)]))`, 23, "(1,1) joins the right-hand cells, but (0,0) stays separate: 2 islands at the end, 3 at most."),
    mc("M", "With path compression and union by rank, each operation costs amortised…", ["O(log n)", "O(α(n)), effectively constant", "O(1) worst case", "O(n)"], 1, "α is the inverse Ackermann function."),
    mc("H", "Union by size alone (no compression) bounds tree height by…", ["O(1)", "O(log n)", "O(n)", "O(√n)"], 1, "A node's tree at least doubles each time it moves down a level."),
    mc("H", "Union-find cannot efficiently…", ["Merge sets", "Check if two items share a set", "Split a set (delete an edge)", "Count sets"], 2, "Deletions need offline tricks or other structures."),
    mc("M", "Kruskal's MST uses union-find to…", ["Sort edges", "Skip edges whose endpoints are already connected", "Find shortest paths", "Count vertices"], 1, "Such edges would form a cycle."),
    ms("M", "Which problems suit union-find?", ["Number of Provinces", "Redundant Connection", "Accounts Merge", "Shortest path with weights", "Satisfiability of Equality Equations"], [0, 1, 2, 4], "Weighted shortest paths need Dijkstra."),
    num("M", "Starting with 10 singletons, after 6 successful unions how many sets remain?", 4, "Each successful union removes one set."),
    num("H", "α(n) for any n below the number of atoms in the universe is at most…", 4, "The inverse Ackermann function stays ≤ 4."),
    txt("M", "What is the other common name of union-find?", ["disjoint set union", "dsu", "disjoint-set", "disjoint set"], "Disjoint Set Union (DSU)."),
    txt("H", "Name the compression variant where each node points to its grandparent during find.", ["path halving", "halving"], "Path halving; path splitting is similar."),
    cx("M", "What is the amortised cost of m operations on n elements with both optimisations?", `
def find(x):
    if parent[x] != x:
        parent[x] = find(parent[x])
    return parent[x]
def union(a, b):
    a, b = find(a), find(b)
    if a == b: return
    if rank[a] < rank[b]: a, b = b, a
    parent[b] = a
    if rank[a] == rank[b]: rank[a] += 1`, ["m α(n)", "m alpha(n)", "m*α(n)", "mα(n)"], "Nearly linear."),
    ord("M", "Order the steps of union(a, b) with union by rank.", ["Find the roots of a and b", "Stop if they're the same", "Attach the lower-rank root under the higher-rank root", "If ranks were equal, increase the new root's rank"], "Rank only grows on ties."),
    mc("H", "Evaluate Division (a/b = 2, b/c = 3) uses weighted union-find where each node stores…", ["Its rank", "Its ratio to its parent", "Its depth", "Nothing"], 1, "Ratios multiply along the path to the root."),
    mc("M", "Making a Large Island, Most Stones Removed and Regions Cut by Slashes all reduce to…", ["Counting or sizing connected components", "Shortest paths", "Topological sort", "DP"], 0, "Union-find or DFS both work."),
    num("H", "Most Stones Removed: 6 stones form 2 connected groups (sharing rows or columns). How many can be removed?", 4, "Stones − components."),
    mc("H", "Why doesn't union-find detect cycles in a DIRECTED graph?", ["It does", "Connectivity ignores direction, so a → b, a → c, b → c looks cyclic though it isn't", "Too slow", "It needs weights"], 1, "Use DFS colouring for directed graphs."),
    txt("M", "find(x) returns the set's…", ["representative", "root", "leader", "representative root"], "The root acts as the representative."),
    mc("M", "Rank is…", ["The exact height", "An upper bound on height used for balancing", "The set size", "The number of finds"], 1, "Compression makes rank only a bound."),
    num("M", "Graph Valid Tree with n = 5 and 4 edges, no union fails. Is it a tree? (1 = yes, 0 = no)", 1, "n − 1 edges and no cycle means connected and acyclic."),
    mc("H", "Swim in Rising Water can be solved by…", ["Adding cells in increasing elevation and unioning neighbours until start and end connect", "BFS only", "Topological sort", "Sorting rows"], 0, "Or binary search + BFS, or Dijkstra on max elevation."),
    mc("M", "Python's recursive find can overflow on long chains; a fix is…", ["Never compress", "An iterative find with halving", "Use a set", "Sort first"], 1, "Loops avoid deep recursion."),
  ],

  "shortest-paths": [
    trace("M", "What does this print?", `
import heapq
def dijkstra(n, edges, s):
    adj = [[] for _ in range(n)]
    for a, b, w in edges: adj[a].append((b, w)); adj[b].append((a, w))
    dist = [float("inf")] * n; dist[s] = 0; h = [(0, s)]
    while h:
        d, u = heapq.heappop(h)
        if d > dist[u]: continue
        for v, w in adj[u]:
            if d + w < dist[v]: dist[v] = d + w; heapq.heappush(h, (dist[v], v))
    return dist
print(dijkstra(5, [(0, 1, 4), (0, 2, 1), (2, 1, 2), (1, 3, 1), (2, 3, 5), (3, 4, 3)], 0)[4])`, 7, "0 → 2 → 1 → 3 → 4 = 1 + 2 + 1 + 3."),
    trace("H", "What does this print?", `
def bellman(n, edges, s):
    dist = [float("inf")] * n; dist[s] = 0
    for _ in range(n - 1):
        for a, b, w in edges:
            if dist[a] + w < dist[b]: dist[b] = dist[a] + w
    neg = any(dist[a] + w < dist[b] for a, b, w in edges)
    return -1 if neg else dist[n - 1]
print(bellman(4, [(0, 1, 4), (0, 2, 5), (1, 2, -3), (2, 3, 4)], 0))`, 5, "0 → 1 → 2 → 3 = 4 − 3 + 4."),
    trace("H", "What does this print?", `
def cheapest_k_stops(n, flights, src, dst, k):
    dist = [float("inf")] * n; dist[src] = 0
    for _ in range(k + 1):
        nd = dist[:]
        for a, b, w in flights:
            if dist[a] + w < nd[b]: nd[b] = dist[a] + w
        dist = nd
    return dist[dst]
print(cheapest_k_stops(4, [(0, 1, 100), (1, 2, 100), (2, 0, 100), (1, 3, 600), (2, 3, 200)], 0, 3, 1))`, 700, "With one stop: 0 → 1 → 3 = 700 (the 400 route needs two stops)."),
    trace("H", "What does this print?", `
INF = float("inf")
n = 4
d = [[0, 3, INF, 7], [8, 0, 2, INF], [5, INF, 0, 1], [2, INF, INF, 0]]
for k in range(n):
    for i in range(n):
        for j in range(n):
            d[i][j] = min(d[i][j], d[i][k] + d[k][j])
print(d[1][0] * 10 + d[0][2])`, 55, "1 → 2 → 3 → 0 = 5; 0 → 1 → 2 = 5."),
    trace("M", "What does this print?", `
import heapq
def network_delay(times, n, k):
    adj = {i: [] for i in range(1, n + 1)}
    for a, b, w in times: adj[a].append((b, w))
    dist, h = {}, [(0, k)]
    while h:
        d, u = heapq.heappop(h)
        if u in dist: continue
        dist[u] = d
        for v, w in adj[u]:
            if v not in dist: heapq.heappush(h, (d + w, v))
    return max(dist.values()) if len(dist) == n else -1
print(network_delay([(2, 1, 1), (2, 3, 1), (3, 4, 1)], 4, 2))`, 2, "Node 4 hears the signal at time 2."),
    trace("H", "What does this print?", `
import heapq
def min_effort(h):
    R, C = len(h), len(h[0])
    best = [[float("inf")] * C for _ in range(R)]; best[0][0] = 0; pq = [(0, 0, 0)]
    while pq:
        e, r, c = heapq.heappop(pq)
        if (r, c) == (R - 1, C - 1): return e
        if e > best[r][c]: continue
        for nr, nc in ((r+1,c),(r-1,c),(r,c+1),(r,c-1)):
            if 0 <= nr < R and 0 <= nc < C:
                ne = max(e, abs(h[nr][nc] - h[r][c]))
                if ne < best[nr][nc]: best[nr][nc] = ne; heapq.heappush(pq, (ne, nr, nc))
print(min_effort([[1, 2, 2], [3, 8, 2], [5, 3, 5]]))`, 2, "Path 1-3-5-3-5 has max step 2."),
    mc("M", "Why does Dijkstra fail with negative edges?", ["It loops forever", "A settled vertex might later be reachable more cheaply through a negative edge", "Heaps can't store negatives", "It doesn't fail"], 1, "Greedy finalisation assumes paths only get longer."),
    mc("H", "Bellman-Ford detects a negative cycle by…", ["Counting edges", "Running one more relaxation round; any improvement means a reachable negative cycle", "Using a heap", "Sorting edges"], 1, "After V − 1 rounds, shortest paths are final unless a negative cycle exists."),
    mc("H", "Dijkstra with a binary heap runs in…", ["O(V²)", "O((V + E) log V)", "O(VE)", "O(E)"], 1, "Each edge may push once."),
    mc("M", "Floyd-Warshall's complexity is…", ["O(V²)", "O(V³)", "O(E log V)", "O(VE)"], 1, "Three nested loops over vertices."),
    ms("H", "Which correctly match algorithm to use?", ["Unweighted graph → BFS", "Non-negative weights → Dijkstra", "Negative weights, no negative cycle → Bellman-Ford", "All pairs on 400 vertices → Floyd-Warshall", "Negative cycle → Dijkstra"], [0, 1, 2, 3], "No shortest path exists with a reachable negative cycle."),
    num("M", "Floyd-Warshall on 100 vertices performs about how many inner relaxations?", 1000000, "100³."),
    num("H", "Bellman-Ford needs at most how many rounds on a graph with 50 vertices?", 49, "V − 1: a shortest simple path has at most V − 1 edges."),
    txt("M", "What is the operation 'if dist[u] + w < dist[v], update dist[v]' called?", ["relaxation", "relax", "edge relaxation", "relaxing"], "Relaxation."),
    txt("H", "Which heuristic search extends Dijkstra with an admissible estimate h(n)?", ["a*", "a star", "a-star", "astar", "A*"], "A* orders by g(n) + h(n)."),
    cx("M", "What is the time complexity of Floyd-Warshall?", `
def fw(d):
    n = len(d)
    for k in range(n):
        for i in range(n):
            for j in range(n):
                d[i][j] = min(d[i][j], d[i][k] + d[k][j])`, ["V^3", "n^3", "v^3", "n³", "V³"], "Triple loop."),
    ord("M", "Order Dijkstra's steps.", ["Set dist[source] = 0, others ∞; push (0, source)", "Pop the smallest (d, u)", "Skip if d > dist[u] (stale entry)", "Relax u's edges, pushing improved neighbours"], "Lazy deletion keeps it simple."),
    mc("H", "Cheapest Flights Within K Stops copies dist each round because…", ["It's faster", "Using updated values in the same round could chain more than one edge per round, exceeding k stops", "To avoid negatives", "It's required by Python"], 1, "Each round must extend paths by exactly one edge."),
    mc("M", "Path With Minimum Effort replaces 'sum of weights' with…", ["The product", "The maximum single step on the path", "The count of steps", "The average"], 1, "Dijkstra still works because max is monotone."),
    mc("H", "Shortest paths in a DAG with negative weights can be found in O(V + E) by…", ["Dijkstra", "Relaxing edges in topological order", "BFS", "Floyd-Warshall"], 1, "Every vertex's predecessors are final when it's processed."),
    num("M", "A grid with weights 0 or 1: which BFS variant gives O(V + E)? Answer the number in its name.", 1, "0-1 BFS."),
    mc("M", "SPFA is a queue-based variant of…", ["Dijkstra", "Bellman-Ford", "Prim", "Kruskal"], 1, "Often fast in practice, same worst case."),
    txt("M", "To reconstruct the path, store each vertex's…", ["parent", "predecessor", "prev", "previous"], "A parent/predecessor array."),
    mc("H", "Dijkstra is correct with an admissible but inconsistent A* heuristic only if…", ["Closed nodes may be reopened", "Weights are integers", "The graph is a tree", "Never"], 0, "Consistency guarantees no reopening."),
    num("H", "Dijkstra on V = 10⁵, E = 10⁶ with a binary heap: about how many heap operations (pushes)?", 1000000, "Up to one push per edge."),
    mc("M", "Johnson's algorithm computes all-pairs shortest paths on sparse graphs with negatives by…", ["Running Floyd-Warshall", "Reweighting edges with Bellman-Ford potentials, then running Dijkstra from each vertex", "BFS from each vertex", "Sorting edges"], 1, "O(VE log V)."),
  ],

  mst: [
    trace("M", "What does this print?", `
def kruskal(n, edges):
    parent = list(range(n))
    def find(x):
        while parent[x] != x: parent[x] = parent[parent[x]]; x = parent[x]
        return x
    total = 0
    for w, a, b in sorted(edges):
        ra, rb = find(a), find(b)
        if ra != rb: parent[ra] = rb; total += w
    return total
print(kruskal(5, [(1, 0, 1), (3, 0, 2), (2, 1, 2), (4, 1, 3), (5, 2, 3), (6, 3, 4), (7, 2, 4)]))`, 13, "Edges 1, 2, 4, 6."),
    trace("H", "What does this print?", `
import heapq
def prim(n, edges):
    adj = [[] for _ in range(n)]
    for a, b, w in edges: adj[a].append((w, b)); adj[b].append((w, a))
    seen, h, total = set(), [(0, 0)], 0
    while h and len(seen) < n:
        w, u = heapq.heappop(h)
        if u in seen: continue
        seen.add(u); total += w
        for e in adj[u]:
            if e[1] not in seen: heapq.heappush(h, e)
    return total
print(prim(4, [(0, 1, 10), (0, 2, 6), (0, 3, 5), (1, 3, 15), (2, 3, 4)]))`, 19, "Edges 4, 5, 10."),
    trace("H", "What does this print?", `
def min_cost_points(pts):
    n = len(pts); best = [float("inf")] * n; best[0] = 0; used = [False] * n; total = 0
    for _ in range(n):
        u = min((i for i in range(n) if not used[i]), key=lambda i: best[i])
        used[u] = True; total += best[u]
        for v in range(n):
            if not used[v]:
                best[v] = min(best[v], abs(pts[u][0] - pts[v][0]) + abs(pts[u][1] - pts[v][1]))
    return total
print(min_cost_points([[0, 0], [2, 2], [3, 10], [5, 2], [7, 0]]))`, 20, "The LeetCode example: 20."),
    trace("M", "What does this print?", `
edges = [(1, 0, 1), (1, 1, 2), (1, 0, 2), (2, 2, 3)]
parent = list(range(4))
def find(x):
    while parent[x] != x: x = parent[x]
    return x
used = 0
for w, a, b in sorted(edges):
    if find(a) != find(b): parent[find(a)] = find(b); used += 1
print(used)`, 3, "An MST of 4 vertices always has 3 edges."),
    trace("H", "What does this print?", `
def mst(n, edges, skip=-1, force=-1):
    parent = list(range(n))
    def find(x):
        while parent[x] != x: x = parent[x]
        return x
    total = 0
    if force >= 0:
        a, b, w = edges[force]; parent[find(a)] = find(b); total += w
    for i, (a, b, w) in sorted(enumerate(edges), key=lambda t: t[1][2]):
        if i == skip: continue
        if find(a) != find(b): parent[find(a)] = find(b); total += w
    return total
E = [(0, 1, 1), (1, 2, 1), (2, 3, 2), (0, 3, 2), (0, 4, 3), (3, 4, 3), (1, 4, 6)]
base = mst(5, E)
critical = sum(mst(5, E, skip=i) > base for i in range(len(E)))
print(base * 10 + critical)`, 72, "MST weight 7; edges 0 and 1 are critical (removing either raises the cost)."),
    mc("M", "An MST of a connected graph with V vertices has how many edges?", ["V", "V − 1", "E − 1", "V/2"], 1, "Any spanning tree has V − 1 edges."),
    mc("H", "The cut property says the lightest edge crossing any cut…", ["Is never in the MST", "Belongs to some MST (to every MST if it's the unique lightest)", "Is the heaviest", "Forms a cycle"], 1, "Both Prim and Kruskal rely on it."),
    mc("H", "The cycle property says the heaviest edge on any cycle…", ["Is in every MST", "Is in no MST, if it's uniquely heaviest", "Must be removed first", "Is the root"], 1, "Some other edge can always replace it."),
    mc("M", "Prim's with a binary heap runs in…", ["O(V²)", "O(E log V)", "O(V³)", "O(E α(V))"], 1, "The O(V²) array version suits dense graphs."),
    mc("M", "Kruskal's runtime is dominated by…", ["Union-find", "Sorting the edges: O(E log E)", "BFS", "Recursion"], 1, "Union-find is near-constant per edge."),
    ms("H", "Which statements about MSTs are true?", ["If all weights are distinct, the MST is unique", "An MST minimises the total weight", "An MST contains the shortest path between every pair", "Adding a constant to every weight doesn't change which edges form the MST"], [0, 1, 3], "MSTs don't preserve shortest paths."),
    num("M", "Kruskal on 8 vertices stops after accepting how many edges?", 7, "V − 1."),
    num("H", "A complete graph on 4 labelled vertices has how many spanning trees?", 16, "Cayley's formula: n^(n−2) = 4² = 16."),
    txt("M", "Name the MST algorithm that grows one tree from a start vertex.", ["prim", "prim's", "prims", "prim's algorithm"], "Prim's."),
    txt("H", "Which MST algorithm repeatedly adds each component's cheapest outgoing edge in parallel rounds?", ["boruvka", "borůvka", "boruvka's", "Borůvka's algorithm"], "Borůvka's, O(E log V)."),
    cx("M", "What is the time complexity?", `
def kruskal(n, edges):
    edges.sort()                     # E edges
    uf = UnionFind(n)                # near-constant operations
    total = 0
    for w, a, b in edges:
        if uf.union(a, b):
            total += w
    return total`, ["E log E", "e log e", "E log V", "e log v"], "Sorting dominates."),
    ord("M", "Order Kruskal's steps.", ["Sort edges by weight", "Initialise union-find with each vertex alone", "For each edge, add it if its endpoints are in different sets", "Stop after V − 1 edges"], "Greedy by weight."),
    mc("H", "Min Cost to Connect All Points with n = 1 000 points prefers O(n²) Prim over Kruskal because…", ["Kruskal is wrong", "The implicit complete graph has ~5 × 10⁵ edges to sort, while dense Prim needs no edge list", "Prim is always faster", "Manhattan distance"], 1, "Dense graphs favour array-based Prim."),
    mc("M", "Does an MST exist for a disconnected graph?", ["Yes", "No; you get a minimum spanning forest", "Only with negative weights", "Only if weights are equal"], 1, "One tree per component."),
    mc("H", "Do negative edge weights break Kruskal or Prim?", ["Yes, both", "No; only the relative order of weights matters", "Only Prim", "Only Kruskal"], 1, "Unlike Dijkstra."),
    num("M", "An MST for 6 vertices uses edges of weights 1, 2, 2, 3 and 5. What is its total?", 13, "Sum of the edges."),
    mc("M", "A real-world MST use is…", ["Sorting files", "Designing the cheapest network of cables connecting all sites", "Ranking web pages", "Compressing images only"], 1, "Also clustering (remove the heaviest MST edges)."),
    txt("H", "Removing the k − 1 heaviest edges of an MST gives k clusters. This is called…", ["single-linkage clustering", "single linkage clustering", "single linkage", "single-link clustering"], "It maximises the minimum spacing between clusters."),
    num("H", "A connected graph has V = 10 and E = 15. How many edges are NOT in its MST?", 6, "15 − 9."),
    mc("H", "Second-best MST is found by…", ["Running Kruskal twice", "Trying each non-MST edge and removing the heaviest edge on the MST path it closes", "Sorting edges descending", "BFS"], 1, "Max-edge-on-path queries make it O(E log V)."),
    mc("M", "Water distribution (wells or pipes) becomes an MST by…", ["Ignoring wells", "Adding a virtual node connected to each house with the well's cost", "Using Dijkstra", "Sorting houses"], 1, "A neat modelling trick."),
    txt("M", "A spanning tree connects every vertex using no…", ["cycles", "cycle", "loops"], "Acyclic and connected."),
    num("M", "Prim's from vertex 0 on a 5-vertex graph pops how many vertices as settled?", 5, "Every vertex joins the tree."),
  ],

  greedy: [
    trace("M", "What does this print?", `
def can_jump(a):
    reach = 0
    for i, x in enumerate(a):
        if i > reach: return 0
        reach = max(reach, i + x)
    return 1
print(can_jump([2, 3, 1, 1, 4]) * 10 + can_jump([3, 2, 1, 0, 4]))`, 10, "The second array gets stuck at index 3."),
    trace("H", "What does this print?", `
def jumps(a):
    count = end = far = 0
    for i in range(len(a) - 1):
        far = max(far, i + a[i])
        if i == end: count += 1; end = far
    return count
print(jumps([2, 3, 1, 1, 4]) * 10 + jumps([1, 1, 1, 1]))`, 23, "2 jumps and 3 jumps."),
    trace("H", "What does this print?", `
def gas_station(gas, cost):
    if sum(gas) < sum(cost): return -1
    start = tank = 0
    for i in range(len(gas)):
        tank += gas[i] - cost[i]
        if tank < 0: start, tank = i + 1, 0
    return start
print(gas_station([1, 2, 3, 4, 5], [3, 4, 5, 1, 2]))`, 3, "Starting at station 3 works."),
    trace("M", "What does this print?", `
def candy(r):
    n = len(r); c = [1] * n
    for i in range(1, n):
        if r[i] > r[i - 1]: c[i] = c[i - 1] + 1
    for i in range(n - 2, -1, -1):
        if r[i] > r[i + 1]: c[i] = max(c[i], c[i + 1] + 1)
    return sum(c)
print(candy([1, 0, 2]) * 100 + candy([1, 2, 2]))`, 504, "5 and 4 candies."),
    trace("H", "What does this print?", `
def partition_labels(s):
    last = {c: i for i, c in enumerate(s)}
    out, start, end = [], 0, 0
    for i, c in enumerate(s):
        end = max(end, last[c])
        if i == end: out.append(end - start + 1); start = i + 1
    return out
r = partition_labels("ababcbacadefegdehijhklij")
print(len(r) * 100 + max(r))`, 309, "Parts have sizes 9, 7 and 8."),
    trace("M", "What does this print?", `
def assign_cookies(g, s):
    g.sort(); s.sort(); i = 0
    for size in s:
        if i < len(g) and size >= g[i]: i += 1
    return i
print(assign_cookies([1, 2, 3], [1, 1]) * 10 + assign_cookies([1, 2], [1, 2, 3]))`, 12, "1 child, then 2 children."),
    trace("H", "What does this print?", `
def boats(people, limit):
    people.sort(); i, j, count = 0, len(people) - 1, 0
    while i <= j:
        if people[i] + people[j] <= limit: i += 1
        j -= 1; count += 1
    return count
print(boats([3, 5, 3, 4], 5))`, 4, "No two people fit together within 5."),
    mc("M", "A greedy algorithm is correct when the problem has…", ["Overlapping subproblems only", "The greedy-choice property and optimal substructure", "Negative numbers", "A sorted input"], 1, "Prove it with an exchange argument."),
    mc("H", "Coin change with coins {1, 3, 4} and amount 6: greedy gives 4 + 1 + 1. The optimum is…", ["3 coins", "2 coins (3 + 3)", "1 coin", "4 coins"], 1, "Greedy fails for non-canonical coin systems; use DP."),
    mc("H", "In Gas Station, why can you skip every station between the old start and the failure point?", ["They're empty", "Starting at any of them reaches the failure point with no more fuel than starting earlier did", "It's a heuristic", "The array is sorted"], 1, "Their prefix tanks were non-negative, so dropping them can't help."),
    ms("M", "Which problems have correct greedy solutions?", ["Jump Game", "Activity selection (max non-overlapping intervals)", "Fractional knapsack", "0/1 knapsack", "Huffman coding"], [0, 1, 2, 4], "0/1 knapsack needs DP."),
    num("M", "Fractional knapsack: capacity 10, items (value 60, weight 10) and (value 50, weight 5). Max value?", 80, "Take all of item 2 (50) and half of item 1 (30)."),
    num("H", "Huffman coding on frequencies 5, 9, 12, 13, 16, 45: what is the total weighted code length?", 224, "Merge 5+9, 12+13, 14+16, 25+30, 45+55: costs 14 + 25 + 30 + 55 + 100 = 224."),
    txt("M", "What proof technique swaps an optimal solution's choice for the greedy one without making it worse?", ["exchange argument", "exchange", "an exchange argument"], "The exchange argument."),
    txt("H", "Which data structure does Huffman coding repeatedly extract two minimums from?", ["min heap", "min-heap", "priority queue", "heap"], "A min-heap."),
    cx("M", "What is the time complexity?", `
def can_jump(a):
    reach = 0
    for i, x in enumerate(a):
        if i > reach:
            return False
        reach = max(reach, i + x)
    return True`, ["n"], "One pass."),
    ord("M", "Order the steps to justify a greedy solution.", ["State the greedy choice", "Show some optimal solution starts with it (exchange)", "Show the remaining subproblem has the same form", "Conclude by induction"], "Greedy choice + optimal substructure."),
    mc("M", "Task Scheduler's formula (maxCount − 1)·(n + 1) + numMax works because…", ["Tasks are sorted", "The most frequent task forces the frame; others fill idle slots", "It's DP", "It uses a heap"], 1, "The answer is max(that, total tasks)."),
    mc("H", "Minimum Number of Refuelling Stops is greedy with…", ["Sorting stations by fuel", "A max-heap of passed stations' fuel, refuelling from the biggest only when needed", "BFS", "Binary search"], 1, "Delay decisions until forced, then take the best option."),
    num("M", "Lemonade Change with bills [5, 5, 10, 10, 20]: can you give change to everyone? (1 = yes, 0 = no)", 0, "The last customer needs 15 but you only have two 10s."),
    mc("M", "Reorganize String (no two adjacent equal) is impossible when…", ["The string has duplicates", "The most frequent character occurs more than ⌈n/2⌉ times", "n is even", "There are more than 2 distinct letters"], 1, "Otherwise place it at even indices first."),
    txt("M", "Which classic problem is 'pick the activity that ends earliest, repeat'?", ["activity selection", "interval scheduling", "activity selection problem"], "Activity selection."),
    mc("H", "Remove K Digits, Jump Game II and Gas Station are greedy. Which is NOT?", ["Longest Increasing Subsequence length via patience sorting (greedy + binary search)", "Edit Distance", "Assign Cookies", "Boats to Save People"], 1, "Edit distance needs DP."),
    num("H", "Minimum platforms: arrivals 900, 940, 950, 1100, 1500, 1800 and departures 910, 1200, 1120, 1130, 1900, 2000. Platforms needed?", 3, "Between 11:00 and 11:20 three trains are present."),
    mc("M", "Greedy algorithms usually start by…", ["Recursion", "Sorting by the key that drives the choice", "Hashing", "BFS"], 1, "Ends, ratios, deadlines, sizes…"),
  ],

  "dp-1d": [
    trace("M", "What does this print?", `
def rob(a):
    prev = cur = 0
    for x in a: prev, cur = cur, max(cur, prev + x)
    return cur
print(rob([2, 7, 9, 3, 1]))`, 12, "2 + 9 + 1."),
    trace("H", "What does this print?", `
def coin_change(coins, amount):
    dp = [0] + [float("inf")] * amount
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a: dp[a] = min(dp[a], dp[a - c] + 1)
    return dp[amount] if dp[amount] != float("inf") else -1
print(coin_change([1, 3, 4], 6) * 10 + coin_change([2], 3) + 1)`, 20, "2 coins (3 + 3); amount 3 with only 2s is −1, so +1 gives 0."),
    trace("H", "What does this print?", `
def decode_ways(s):
    prev, cur = 1, int(s[0] != "0")
    for i in range(1, len(s)):
        nxt = cur if s[i] != "0" else 0
        if 10 <= int(s[i - 1:i + 1]) <= 26: nxt += prev
        prev, cur = cur, nxt
    return cur
print(decode_ways("226") * 10 + decode_ways("2101"))`, 31, "'226' → 3 ways; '2101' → 1 way (2 10 1)."),
    trace("M", "What does this print?", `
def lis(a):
    import bisect
    tails = []
    for x in a:
        i = bisect.bisect_left(tails, x)
        if i == len(tails): tails.append(x)
        else: tails[i] = x
    return len(tails)
print(lis([10, 9, 2, 5, 3, 7, 101, 18]))`, 4, "2, 3, 7, 18."),
    trace("H", "What does this print?", `
def word_break(s, words):
    words = set(words); dp = [True] + [False] * len(s)
    for i in range(1, len(s) + 1):
        dp[i] = any(dp[j] and s[j:i] in words for j in range(i))
    return int(dp[-1])
print(word_break("catsandog", ["cats", "dog", "sand", "and", "cat"]) * 10 + word_break("applepenapple", ["apple", "pen"]))`, 1, "'catsandog' can't be split; 'applepenapple' can."),
    trace("H", "What does this print?", `
def max_product(a):
    hi = lo = best = a[0]
    for x in a[1:]:
        cands = (x, hi * x, lo * x)
        hi, lo = max(cands), min(cands)
        best = max(best, hi)
    return best
print(max_product([2, 3, -2, 4, -1]))`, 48, "The whole array multiplies to 48."),
    trace("M", "What does this print?", `
def min_cost_stairs(cost):
    a = b = 0
    for i in range(2, len(cost) + 1):
        a, b = b, min(b + cost[i - 1], a + cost[i - 2])
    return b
print(min_cost_stairs([1, 100, 1, 1, 1, 100, 1, 1, 100, 1]))`, 6, "Skip every 100."),
    mc("M", "The two hallmarks of a DP problem are…", ["Sorting and hashing", "Optimal substructure and overlapping subproblems", "Greedy choice and recursion", "Graphs and trees"], 1, "Overlap is what memoisation exploits."),
    mc("H", "House Robber II (circular street) is solved by…", ["One pass", "Running House Robber on a[0..n−2] and a[1..n−1] and taking the max", "Sorting", "Doubling the array"], 1, "The first and last houses can't both be robbed."),
    mc("H", "Patience sorting LIS in O(n log n) keeps tails[i] = …", ["The LIS itself", "The smallest possible tail of an increasing subsequence of length i + 1", "The count", "The largest element"], 1, "tails is sorted, so binary search applies."),
    ms("M", "Which are 1D DP problems?", ["Climbing Stairs", "House Robber", "Decode Ways", "Longest Common Subsequence", "Coin Change"], [0, 1, 2, 4], "LCS uses a 2D table."),
    num("M", "Climbing Stairs with 1 or 2 steps: ways to climb 8 steps?", 34, "Fibonacci: F(9) = 34."),
    num("H", "Coin Change II: how many ways make amount 5 with coins [1, 2, 5]?", 4, "5, 2+2+1, 2+1+1+1, 1×5."),
    txt("M", "Top-down DP with caching is called…", ["memoization", "memoisation", "memoize", "memo"], "Memoisation; bottom-up is tabulation."),
    txt("H", "Maximum subarray in O(n) by 'extend or restart' is whose algorithm?", ["kadane", "kadane's", "kadanes", "kadane's algorithm"], "Kadane's."),
    cx("M", "What is the time complexity?", `
def coin_change(coins, amount):
    dp = [0] + [float("inf")] * amount
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a:
                dp[a] = min(dp[a], dp[a - c] + 1)
    return dp[amount]`, ["amount * coins", "a * c", "n * k", "amount*len(coins)", "S * n", "n*amount"], "O(amount × number of coins)."),
    ord("M", "Order the steps of solving a DP problem.", ["Define the state (what dp[i] means)", "Write the recurrence", "Set base cases", "Choose the iteration order", "Optimise space if only recent states are used"], "State, transition, base, order, space."),
    mc("M", "Coin Change II loops coins outside, amounts inside because…", ["It's faster", "That counts combinations; swapping the loops counts ordered permutations", "It saves memory", "It doesn't matter"], 1, "Order of loops changes what's counted."),
    mc("H", "Best Time to Buy and Sell Stock with Cooldown uses states…", ["One: profit", "hold, sold and rest", "Only buy/sell", "Day and price"], 1, "A small state machine per day."),
    num("M", "House Robber on [1, 2, 3, 1]: maximum?", 4, "1 + 3."),
    mc("M", "Space for Fibonacci-style DP can drop from O(n) to…", ["O(log n)", "O(1)", "O(√n)", "It can't"], 1, "Keep the last two values."),
    num("H", "Decode Ways for '11106': how many decodings?", 2, "AAJF (1 1 10 6) and KJF (11 10 6)."),
  ],
};
