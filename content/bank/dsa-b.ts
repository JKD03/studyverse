import type { QuizQuestion } from "../types";
import { mc, ms, num, open, ord, txt } from "./helpers";

// DSA: trees, graphs, greedy, DP and maths. Original questions.
export const dsaBankB: Record<string, QuizQuestion[]> = {
  bst: [
    mc("E", "What does an in-order traversal of a binary search tree produce?", ["Keys in insertion order", "Keys in sorted order", "Level-by-level keys", "Keys in reverse insertion order"], 1,
      "Left subtree < node < right subtree, so in-order (left, node, right) visits keys in ascending order.", {
        notes: ["The BST shape, not insertion order, decides it.", "Correct.", "That's level order.", "No."],
      }),
    mc("M", "What is the worst-case height of an unbalanced BST after inserting n keys in sorted order?", ["O(log n)", "O(n)", "O(√n)", "O(1)"], 1,
      "Sorted inserts make every node a right child: the tree degenerates into a linked list.", {
        notes: ["Only if balanced.", "Correct.", "No.", "No."],
      }),
    num("M", "In the BST built by inserting 8, 3, 10, 1, 6, 14, 4, 7, 13, what is the in-order successor of 6?", 7,
      "6's right subtree contains only 7, so the successor is the leftmost node there: 7."),
    mc("M", "How do you validate a BST correctly?", ["Check node.left < node < node.right at every node", "Pass down (low, high) bounds and check every node lies strictly inside them", "Check that the in-order traversal has no duplicates", "Compare each node with its parent only"], 1,
      "Local checks miss violations deeper down, like a right-subtree node smaller than an ancestor. Bounds (or a strictly increasing in-order) catch them.", {
        notes: ["Fails on [5, 4, 6, null, null, 3, 7].", "Correct.", "Sorted order matters, not just uniqueness.", "Misses ancestor constraints."],
      }),
    ms("M", "Which operations are O(log n) in a balanced BST (AVL or red-black)?", ["Search", "Insert", "Delete", "Find the k-th smallest without subtree sizes"], [0, 1, 2],
      "Search, insert and delete follow one root-to-leaf path. The k-th smallest needs size-augmented nodes for O(log n); otherwise it's O(k + log n).", {
        notes: ["One path.", "One path plus rebalancing.", "One path plus rebalancing.", "Needs augmentation."],
      }),
    txt("M", "What do you call a BST that keeps its height O(log n) using rotations? Name one kind.", ["AVL", "AVL tree", "red-black tree", "red black tree", "red-black", "treap", "splay tree", "B-tree"],
      "AVL and red-black trees (among others) rebalance with rotations after inserts and deletes."),
    open("M", "Find the Kth Smallest Element in a BST: give two approaches and their costs.", [
      "In-order traversal, stopping at the k-th node: O(h + k) time",
      "Iterative version with an explicit stack avoids visiting the whole tree",
      "For frequent queries, augment nodes with subtree sizes for O(h) per query",
    ], "An in-order traversal visits keys in sorted order, so stop at the k-th visited node: O(h + k) time, O(h) stack with an iterative traversal. If the tree changes often and k-th queries are frequent, store each node's subtree size and descend: if size(left) ≥ k go left; if k = size(left) + 1 return the node; otherwise go right with k − size(left) − 1. That's O(h) per query."),
  ],

  heaps: [
    mc("E", "What are the costs of push and pop on a binary heap?", ["O(1) and O(1)", "O(log n) and O(log n)", "O(n) and O(log n)", "O(log n) and O(n)"], 1,
      "Both sift along one root-to-leaf path. Peeking at the top is O(1).", {
        notes: ["Only peek is O(1).", "Correct.", "Push isn't linear.", "Pop isn't linear."],
      }),
    mc("M", "To find the k largest of n numbers, which heap do you keep?", ["A max-heap of all n", "A min-heap of size k", "A max-heap of size k", "Two heaps"], 1,
      "The min-heap's top is the smallest of the k largest so far. Replace it when a bigger number arrives. O(n log k).", {
        notes: ["Works but O(n + k log n) and O(n) memory.", "Correct.", "Can't tell which to evict.", "That's for medians."],
      }),
    num("M", "In an array-based binary heap (0-indexed), what is the left child index of the node at index 4?", 9,
      "Left child = 2i + 1 = 9; right child = 2i + 2 = 10; parent = (i − 1) // 2."),
    mc("H", "How long does building a heap from n elements take with bottom-up heapify?", ["O(n log n)", "O(n)", "O(log n)", "O(n²)"], 1,
      "Most nodes are near the bottom and sift only a little; the sum of heights is O(n).", {
        notes: ["That's n separate pushes.", "Correct.", "Too small.", "Too big."],
      }),
    ms("M", "Which problems are naturally solved with a heap?", ["Merge k Sorted Lists", "Find Median from Data Stream", "Top K Frequent Elements", "Valid Parentheses"], [0, 1, 2],
      "Each repeatedly needs the current smallest or largest. Parentheses need a stack.", {
        notes: ["Heap of list heads.", "Max-heap low half, min-heap high half.", "Heap of size k by frequency.", "Stack."],
      }),
    ord("M", "Order the steps of popping the minimum from a binary min-heap.", ["Save the root (the minimum)", "Move the last element to the root", "Shrink the heap by one", "Sift the new root down, swapping with its smaller child, until order is restored"],
      "Moving the last leaf up keeps the tree complete; sifting down restores heap order in O(log n)."),
    open("H", "Design Find Median from Data Stream with O(log n) inserts and O(1) median.", [
      "A max-heap for the lower half and a min-heap for the upper half",
      "Keep sizes balanced (differ by at most one)",
      "Insert into the right heap, then rebalance by moving one top across",
      "The median comes from the tops: one top, or the average of both",
    ], "Keep lo as a max-heap of the smaller half and hi as a min-heap of the larger half. Insert x into lo if x ≤ lo.top, else into hi, then rebalance so the sizes differ by at most one (move a top across). The median is the top of the larger heap, or the average of both tops when the sizes are equal. Insert is O(log n); median is O(1)."),
  ],

  tries: [
    mc("E", "What does each edge in a trie represent?", ["A whole word", "One character", "A hash value", "A word's length"], 1,
      "Paths spell prefixes one character at a time; a flag marks nodes that end a word.", {
        notes: ["Words are paths, not edges.", "Correct.", "No hashing.", "No."],
      }),
    mc("M", "How long does inserting or searching a word of length L in a trie take?", ["O(log n)", "O(L)", "O(n)", "O(n · L)"], 1,
      "You follow one edge per character, regardless of how many words are stored.", {
        notes: ["Independent of n.", "Correct.", "Independent of n.", "Far too much."],
      }),
    num("M", "Inserting \"tea\", \"ten\" and \"to\" into an empty trie creates how many nodes, not counting the root?", 5,
      "t (shared), e (shared by tea/ten), a, n, o = 5 nodes."),
    ms("M", "Which problems suit a trie?", ["Autocomplete by prefix", "Word Search II (many words on one board)", "Longest common prefix of many strings", "Shortest path in a weighted graph"], [0, 1, 2],
      "Tries share prefixes. Word Search II prunes the board search when no word has the current prefix.", {
        notes: ["Walk to the prefix node, then collect.", "One trie for all words.", "Walk while nodes have one child.", "That's Dijkstra."],
      }),
    txt("M", "Which trie node field marks that a complete word ends there?", ["isEnd", "is_end", "end", "isWord", "is_word", "terminal", "end of word", "isEndOfWord"],
      "An end-of-word flag separates \"car\" from a stored \"cart\", where \"car\" is only a prefix."),
    mc("H", "Compared with a hash set of words, when is a trie clearly better?", ["Exact lookups of single words", "Many prefix queries, such as autocomplete or 'does any word start with…'", "Minimising memory for short random keys", "Sorting numbers"], 1,
      "Hash sets can't answer prefix queries without scanning. Tries answer them in O(prefix length), though they can use more memory.", {
        notes: ["A hash set is simpler and as fast.", "Correct.", "Tries often use more memory.", "Irrelevant."],
      }),
    open("M", "Implement startsWith(prefix) and search(word) on a trie. What's the difference?", [
      "Both walk the trie character by character",
      "Both fail if a character's child is missing",
      "search also requires the final node's end-of-word flag",
      "startsWith succeeds if the walk completes",
    ], "Walk from the root following the child for each character; if a child is missing, return false. startsWith returns true once the walk finishes. search additionally checks that the final node is marked end-of-word, so a stored \"apple\" doesn't make \"app\" a word unless it was inserted. Both are O(L)."),
  ],

  "graph-representations": [
    mc("E", "Which representation suits a sparse graph with V vertices and E edges?", ["Adjacency matrix", "Adjacency list", "Edge list sorted by weight", "Incidence matrix"], 1,
      "Adjacency lists use O(V + E) space; a matrix always uses O(V²).", {
        notes: ["O(V²) wastes space.", "Correct.", "Good for Kruskal, not traversal.", "O(V · E)."],
      }),
    mc("M", "When is an adjacency matrix the better choice?", ["Very sparse graphs", "Dense graphs or frequent 'is there an edge u→v?' checks in O(1)", "Graphs with millions of vertices", "Trees"], 1,
      "The matrix gives O(1) edge lookup and suits dense graphs where E ≈ V².", {
        notes: ["Too much memory.", "Correct.", "V² explodes.", "Trees are sparse."],
      }),
    num("E", "How many edges does a complete undirected graph on 6 vertices have?", 15, "n(n − 1)/2 = 6·5/2 = 15."),
    num("M", "An undirected graph has degrees 3, 2, 2, 1, 2. How many edges does it have?", 5,
      "The degrees sum to twice the edge count (handshaking lemma): 10 / 2 = 5."),
    ms("M", "Which are true for a tree with n nodes?", ["It has exactly n − 1 edges", "It is connected and acyclic", "There is exactly one path between any two nodes", "Every node has degree at most 2"], [0, 1, 2],
      "These characterise trees. Node degree can be anything (a star has a centre of degree n − 1).", {
        notes: ["Correct.", "Correct.", "Correct.", "A star tree breaks this."],
      }),
    txt("M", "What do you call grid problems where each cell is a node joined to its 4 neighbours?", ["implicit graph", "grid graph", "implicit", "grid"],
      "An implicit graph: neighbours are computed on the fly (row ± 1, col ± 1) instead of stored."),
    open("M", "Clone Graph: explain how to deep-copy a connected undirected graph.", [
      "A hash map from original node to its clone",
      "BFS or DFS over the original",
      "Create clones on first visit and wire neighbour lists from the map",
      "The map also prevents infinite loops on cycles",
      "O(V + E)",
    ], "Traverse with BFS/DFS and keep map[original] = clone. When visiting a node, for each neighbour create its clone if missing (and enqueue it), then append map[neighbour] to the current clone's neighbours. The map doubles as the visited set, so cycles don't loop forever. O(V + E) time and space."),
  ],

  bfs: [
    mc("E", "Why does BFS find shortest paths in an unweighted graph?", ["It visits nodes in order of increasing distance from the source", "It uses recursion", "It sorts the edges", "It visits each node twice"], 0,
      "All nodes at distance d are dequeued before any at distance d + 1.", {
        notes: ["Correct.", "BFS is iterative with a queue.", "No sorting.", "Each node once."],
      }),
    mc("M", "When should you mark a node as visited in BFS?", ["When you dequeue it", "When you enqueue it", "After processing all its neighbours", "Never: use the queue size"], 1,
      "Marking on enqueue stops the same node being queued several times.", {
        notes: ["Allows duplicates in the queue.", "Correct.", "Too late.", "Leads to infinite loops on cycles."],
      }),
    num("M", "In Rotting Oranges, grid [[2,1,1],[1,1,0],[0,1,1]] (2 = rotten, 1 = fresh): how many minutes until every orange is rotten?", 4,
      "Multi-source BFS from the rotten orange spreads level by level; the farthest fresh orange (bottom-right) is reached at minute 4."),
    ms("M", "Which problems are BFS (often multi-source)?", ["Rotting Oranges", "01 Matrix (distance to nearest 0)", "Word Ladder", "Detect a cycle in a directed graph"], [0, 1, 2],
      "The first three are shortest steps in unweighted graphs. Directed cycle detection uses DFS colours or Kahn's algorithm.", {
        notes: ["Multi-source from all rotten.", "Multi-source from all zeros.", "Each word is a node.", "DFS colours or Kahn."],
      }),
    txt("M", "What is BFS called when it starts with several sources in the queue at once?", ["multi-source BFS", "multi source bfs", "multisource bfs"],
      "Multi-source BFS computes each cell's distance to the nearest source in one O(V + E) pass."),
    mc("H", "What does 0–1 BFS use for edge weights of only 0 and 1?", ["A priority queue", "A deque: push 0-weight edges to the front and 1-weight edges to the back", "Two queues alternating", "Plain DFS"], 1,
      "The deque stays ordered by distance, giving shortest paths in O(V + E) without Dijkstra's log factor.", {
        notes: ["Works but adds log V.", "Correct.", "Not quite the same.", "DFS doesn't give shortest paths."],
      }),
    open("H", "Word Ladder: explain an efficient BFS and its complexity.", [
      "Each word is a node; edges join words one letter apart",
      "BFS from the start word; the level number is the ladder length",
      "Generate neighbours by changing each position to a–z and checking a word set (or use wildcard buckets)",
      "Remove or mark words when enqueued",
      "About O(N · L · 26) set lookups (N words of length L)",
    ], "BFS from beginWord. For each dequeued word, try every position with every letter (or precomputed patterns like h*t → [hot, hit]). If a candidate is in the dictionary and unvisited, mark it and enqueue it with distance + 1. The first time endWord is dequeued gives the shortest length. Each word generates L × 26 candidates, so it's about O(N·L·26) with O(1) set lookups. Bidirectional BFS cuts this further."),
  ],

  dfs: [
    mc("E", "What does DFS naturally use?", ["A queue", "Recursion or an explicit stack", "A priority queue", "A hash map only"], 1,
      "DFS goes as deep as possible before backtracking: LIFO order.", {
        notes: ["That's BFS.", "Correct.", "That's Dijkstra.", "You still need an order."],
      }),
    num("M", "How many islands are in this grid (1 = land, 4-directional)?", 3,
      "Flood-fill from each unvisited land cell: {(0,0),(0,1),(1,0),(1,1)}, {(2,2)} and {(3,3),(3,4)} make 3 islands.",
      { context: "```\n1 1 0 0 0\n1 1 0 0 0\n0 0 1 0 0\n0 0 0 1 1\n```" }),
    mc("M", "How does DFS detect a cycle in a directed graph?", ["A visited set is enough", "Three colours: an edge to a 'visiting' (on-stack) node means a cycle", "Count the edges", "Compare with the number of vertices"], 1,
      "A back edge to a node still on the recursion stack closes a cycle. Visiting a finished node is fine.", {
        notes: ["Gives false positives with diamond shapes.", "Correct.", "Not sufficient.", "Only works for undirected trees."],
      }),
    ms("M", "What can DFS compute?", ["Connected components", "Topological order (reverse post-order)", "Shortest paths in a weighted graph", "Bridges and articulation points (Tarjan)"], [0, 1, 3],
      "Weighted shortest paths need Dijkstra or Bellman–Ford.", {
        notes: ["One DFS per component.", "Post-order, then reverse.", "Needs Dijkstra/Bellman–Ford.", "Discovery and low-link times."],
      }),
    txt("M", "What risk does recursive DFS on a 10⁶-cell grid carry in most languages?", ["stack overflow", "stack overflow error", "recursion limit", "recursion depth"],
      "Deep recursion can overflow the call stack. Use an explicit stack (or BFS) for big grids."),
    mc("H", "In Pacific Atlantic Water Flow, why search from the oceans inwards?", ["It's required by the problem", "Two traversals (one per ocean) replace a search from every cell, giving O(m·n) instead of O((m·n)²)", "It avoids recursion", "It finds shortest paths"], 1,
      "Searching uphill from each ocean's border marks every cell that can reach it; the answer is the intersection.", {
        notes: ["It's a design choice.", "Correct.", "Recursion is still fine.", "It's about reachability."],
      }),
    open("M", "Number of Islands: describe the DFS solution and its costs.", [
      "Scan every cell; each unvisited land cell starts a new island",
      "DFS/flood-fill marks the whole island visited (or sinks it)",
      "The island count is the number of DFS starts",
      "O(m·n) time; O(m·n) worst-case stack, or use BFS",
    ], "Loop over all cells. When you find land that hasn't been visited, increment the count and DFS to its 4 neighbours, marking land visited (or setting it to water). Every cell is visited a constant number of times: O(m·n). Recursion depth can reach m·n on a fully-land grid, so an iterative stack or BFS is safer."),
  ],

  "topological-sort": [
    mc("E", "Which graphs have a topological order?", ["Any directed graph", "Directed acyclic graphs (DAGs)", "Undirected graphs", "Trees only"], 1,
      "A cycle means no ordering can put every edge forwards.", {
        notes: ["Cycles prevent it.", "Correct.", "Edges have no direction.", "Too narrow."],
      }),
    ord("M", "Order the steps of Kahn's algorithm.", ["Compute every node's in-degree", "Queue all nodes with in-degree 0", "Pop a node, append it to the order, and decrement its neighbours' in-degrees", "Queue any neighbour whose in-degree drops to 0", "If the order has fewer than V nodes, there's a cycle"],
      "Kahn's algorithm peels off nodes with no remaining prerequisites; leftovers mean a cycle."),
    num("M", "Course Schedule: 4 courses with prerequisites [1←0], [2←0], [3←1], [3←2]. How many courses have in-degree 0 at the start?", 1,
      "Only course 0 has no prerequisites."),
    mc("M", "How does DFS produce a topological order?", ["Pre-order", "Reverse post-order (add a node after its descendants finish, then reverse)", "In-order", "Level order"], 1,
      "A node finishes only after everything reachable from it, so reversing finish order puts dependencies first.", {
        notes: ["Can put a node before its dependencies' dependents incorrectly.", "Correct.", "Only for binary trees.", "That's BFS."],
      }),
    ms("M", "Which problems need a topological sort?", ["Course Schedule II", "Alien Dictionary", "Build order of dependent packages", "Minimum spanning tree"], [0, 1, 2],
      "Each orders items by dependency constraints. MSTs are about undirected weights.", {
        notes: ["Order courses by prerequisites.", "Derive letter order from adjacent words.", "Order by dependencies.", "Kruskal or Prim."],
      }),
    txt("M", "Name the BFS-based topological sort algorithm.", ["Kahn", "Kahn's", "Kahn's algorithm"], "Kahn's algorithm (1962) uses in-degrees and a queue."),
    open("H", "Alien Dictionary: explain how to derive the letter order.", [
      "Compare each pair of adjacent words; the first differing letters give an edge a → b",
      "Invalid if a longer word comes before its own prefix (e.g. 'abc' before 'ab')",
      "Topologically sort the letters (Kahn or DFS)",
      "A cycle means no valid order",
      "Include letters with no constraints",
    ], "Collect every letter as a node. For each adjacent pair of words, find the first position where they differ and add the edge word1[i] → word2[i]; if no difference exists and word1 is longer, the input is invalid. Run Kahn's algorithm; if not every letter is output, there's a cycle. Cost is O(total characters + edges)."),
  ],

  "union-find": [
    mc("E", "What does union-find (disjoint set union) maintain?", ["A sorted list", "A partition of elements into disjoint sets with fast find and union", "Shortest paths", "A priority queue"], 1,
      "find(x) returns x's set representative; union merges two sets.", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    mc("M", "Which two optimisations make union-find nearly O(1) per operation?", ["Sorting and hashing", "Path compression and union by rank/size", "Memoisation and recursion", "Binary search and heaps"], 1,
      "Together they give amortised O(α(n)), the inverse Ackermann function, which is under 5 for any practical n.", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    num("M", "After union(0,1), union(2,3) and union(1,3) on elements 0–5, how many disjoint sets are there?", 3,
      "{0,1,2,3}, {4}, {5}."),
    ms("M", "Which problems suit union-find?", ["Number of Connected Components", "Redundant Connection (find the extra edge)", "Kruskal's MST", "Topological sort"], [0, 1, 2],
      "Union-find answers connectivity questions as edges arrive. Topological ordering needs directed traversal.", {
        notes: ["Count roots.", "The first edge joining an already-connected pair.", "Skip edges inside one component.", "Needs Kahn or DFS."],
      }),
    txt("H", "What is the amortised cost per operation with both optimisations, in terms of a famous slow-growing function?", ["O(α(n))", "inverse ackermann", "alpha(n)", "α(n)", "O(alpha(n))"],
      "Inverse Ackermann, α(n) ≤ 4 for any input you'll ever see."),
    mc("M", "Can union-find support deleting an edge?", ["Yes, in O(1)", "Not efficiently; offline tricks (reverse time) or other structures are needed", "Yes, with path compression", "Only for trees"], 1,
      "Union-find only merges. To handle deletions, process them in reverse as additions, or use a dynamic connectivity structure.", {
        notes: ["No.", "Correct.", "Compression makes undo harder.", "No."],
      }),
    open("M", "Redundant Connection: explain the union-find solution.", [
      "Process edges in order",
      "If find(u) == find(v), this edge closes a cycle: it's the answer",
      "Otherwise union(u, v)",
      "O(E · α(V))",
    ], "Start with every node in its own set. For each edge (u, v), if u and v already share a root, adding the edge creates a cycle, so return it (the last such edge is the answer, as the problem requires). Otherwise union them. With path compression and union by rank this is effectively linear."),
  ],

  "shortest-paths": [
    mc("E", "Which algorithm finds shortest paths with non-negative edge weights?", ["BFS", "Dijkstra", "DFS", "Kahn's algorithm"], 1,
      "Dijkstra greedily settles the nearest unsettled node using a priority queue.", {
        notes: ["Only for unweighted edges.", "Correct.", "No distance order.", "That's topological sort."],
      }),
    mc("M", "Why does Dijkstra fail with negative edge weights?", ["It runs too slowly", "A settled node could later be reached more cheaply through a negative edge", "Priority queues can't store negatives", "It only works on trees"], 1,
      "Dijkstra assumes distances only grow along a path. Use Bellman–Ford for negative edges.", {
        notes: ["Not the issue.", "Correct.", "They can.", "It works on general graphs."],
      }),
    num("M", "Shortest distance from A to D? Edges: A→B (1), A→C (4), B→C (2), B→D (6), C→D (1).", 4, "A→B→C→D = 1 + 2 + 1 = 4."),
    mc("M", "What is Dijkstra's time with a binary heap?", ["O(V²)", "O((V + E) log V)", "O(V · E)", "O(E)"], 1,
      "Each edge relaxation may push into the heap at O(log V).", {
        notes: ["That's the array version, good for dense graphs.", "Correct.", "That's Bellman–Ford.", "Too optimistic."],
      }),
    ms("M", "Which are true of Bellman–Ford?", ["Handles negative edge weights", "Detects negative cycles reachable from the source", "Runs in O(V · E)", "Is faster than Dijkstra on non-negative graphs"], [0, 1, 2],
      "It relaxes every edge V − 1 times; a further improvement means a negative cycle. It's slower than Dijkstra.", {
        notes: ["Correct.", "Correct.", "Correct.", "It's slower."],
      }),
    txt("M", "Which algorithm finds shortest paths between all pairs in O(V³)?", ["Floyd-Warshall", "Floyd Warshall", "Floyd–Warshall", "Floyd"],
      "Floyd–Warshall: dp over intermediate vertices k."),
    open("H", "Cheapest Flights Within K Stops: why does plain Dijkstra need adjusting, and what works?", [
      "The cheapest path may use too many stops, so state must include stops used",
      "Bellman–Ford limited to K + 1 rounds (copying distances each round)",
      "Or Dijkstra/BFS over (node, stops) states",
      "Complexity: O(K · E) for the bounded Bellman–Ford",
    ], "Minimising cost alone can pick a cheap path with too many stops. Run Bellman–Ford for exactly K + 1 rounds, relaxing every edge from a copy of the previous round's distances so each round adds at most one edge: O(K·E). Alternatively, search over (node, stops) states with a priority queue, pruning states that exceed K stops."),
  ],

  mst: [
    mc("E", "What does a minimum spanning tree connect?", ["Two given vertices", "All vertices with minimum total edge weight and no cycles", "Only the heaviest edges", "A directed path"], 1,
      "A spanning tree of an undirected connected graph with V − 1 edges and the smallest total weight.", {
        notes: ["That's a shortest path.", "Correct.", "No.", "MSTs are for undirected graphs."],
      }),
    mc("M", "How does Kruskal's algorithm work?", ["Grow from one vertex with a heap", "Sort edges by weight and add each one that doesn't form a cycle (checked with union-find)", "Relax edges V − 1 times", "BFS level by level"], 1,
      "Greedy by edge weight, with union-find rejecting edges inside one component.", {
        notes: ["That's Prim.", "Correct.", "That's Bellman–Ford.", "No."],
      }),
    num("M", "How many edges does a spanning tree of a connected graph with 7 vertices have?", 6, "Any spanning tree has V − 1 = 6 edges."),
    num("M", "Total MST weight? Edges: A–B 1, B–C 2, A–C 3, C–D 4, B–D 5.", 7,
      "Kruskal picks A–B (1), B–C (2), skips A–C (cycle), picks C–D (4): 1 + 2 + 4 = 7."),
    ms("M", "Which are true?", ["If all edge weights are distinct, the MST is unique", "Prim's algorithm with a binary heap runs in O(E log V)", "An MST always contains the globally lightest edge", "An MST is also a shortest-path tree from any vertex"], [0, 1, 2],
      "The lightest edge is always safe (cut property). MSTs minimise total weight, not distances from a source.", {
        notes: ["Correct.", "Correct.", "Correct, by the cut property.", "Different objective."],
      }),
    txt("M", "Which MST algorithm grows a single tree from a start vertex using a priority queue?", ["Prim", "Prim's", "Prim's algorithm"],
      "Prim's algorithm repeatedly adds the cheapest edge leaving the current tree."),
    open("M", "Min Cost to Connect All Points (Manhattan distance): which approach and why?", [
      "It's an MST over a complete graph of n points",
      "Prim's with an O(n²) array (no heap) suits the dense graph",
      "Kruskal would sort O(n²) edges: O(n² log n)",
      "Track the minimum distance from the tree to each point",
    ], "Every pair of points is an edge, so the graph is complete with about n²/2 edges. Prim's algorithm with a simple distance array runs in O(n²): repeatedly pick the unvisited point closest to the tree, add its distance, and update the others' best distances. Kruskal would need to sort all O(n²) edges, which is slower."),
  ],

  greedy: [
    mc("E", "When is a greedy algorithm correct?", ["Always", "When locally optimal choices provably lead to a global optimum (an exchange argument or the greedy-choice property)", "When the input is sorted", "When dynamic programming is too slow"], 1,
      "Greedy needs a proof. Without one, a counterexample usually exists.", {
        notes: ["Coin change with coins {1, 3, 4} and amount 6 breaks greedy.", "Correct.", "Sorting often helps but isn't sufficient.", "Speed isn't correctness."],
      }),
    num("M", "Coins {1, 3, 4}, amount 6. How many coins does greedy (largest coin first) use?", 3,
      "Greedy takes 4 + 1 + 1 = 3 coins, but the optimum is 3 + 3 = 2. That's why coin change needs DP in general."),
    mc("M", "How do you solve Jump Game (can you reach the last index) greedily?", ["Try every path", "Track the furthest reachable index; fail if the current index ever exceeds it", "Always jump the maximum distance", "Sort the jumps"], 1,
      "Track reach = max(reach, i + nums[i]). O(n), O(1).", {
        notes: ["Exponential.", "Correct.", "Can overshoot a better landing spot.", "Order matters."],
      }),
    ms("M", "Which are greedy problems?", ["Activity selection (most non-overlapping intervals)", "Gas Station", "Jump Game II", "0/1 Knapsack"], [0, 1, 2],
      "0/1 knapsack needs DP. Fractional knapsack is the greedy version.", {
        notes: ["Earliest finish first.", "Reset the start when the tank goes negative.", "BFS-like reach levels.", "Needs DP."],
      }),
    num("H", "Gas Station: gas = [1,2,3,4,5], cost = [3,4,5,1,2]. Which starting index (0-based) completes the circuit?", 3,
      "Total gas ≥ total cost, so a start exists. Resetting the start each time the running tank goes negative leaves index 3."),
    txt("M", "What proof technique shows a greedy choice is safe by swapping it into any optimal solution?", ["exchange argument", "exchange"],
      "The exchange argument: transform an optimal solution step by step to include the greedy choice without making it worse."),
    open("M", "Partition Labels: explain the greedy approach.", [
      "Record the last occurrence of each character",
      "Scan, extending the current partition's end to the max last-occurrence seen",
      "When the index reaches the end, close the partition",
      "O(n) time, O(1) space for a fixed alphabet",
    ], "Precompute last[c]. Walk the string keeping end = max(end, last[s[i]]). When i == end, every character seen so far finishes inside this window, so emit its size and start a new one. O(n) with a 26-entry table."),
  ],

  "dp-1d": [
    mc("E", "What two properties make a problem suitable for dynamic programming?", ["Sorted input and small n", "Optimal substructure and overlapping subproblems", "Greedy choice and recursion", "Graphs and cycles"], 1,
      "Optimal answers are built from optimal sub-answers, and the same subproblems recur, so caching pays off.", {
        notes: ["No.", "Correct.", "Greedy is different.", "No."],
      }),
    num("E", "Climbing Stairs (1 or 2 steps at a time): how many ways are there to climb 5 steps?", 8,
      "ways(n) = ways(n−1) + ways(n−2) with ways(1) = 1 and ways(2) = 2: 1, 2, 3, 5, 8."),
    num("M", "House Robber on [2, 7, 9, 3, 1]: what is the maximum amount without robbing two adjacent houses?", 12,
      "dp[i] = max(dp[i−1], dp[i−2] + nums[i]): best is 2 + 9 + 1 = 12."),
    mc("M", "Coin Change (fewest coins): what is the recurrence?", ["dp[a] = dp[a − 1] + 1", "dp[a] = min over coins c ≤ a of dp[a − c] + 1", "dp[a] = max over coins of dp[a − c]", "dp[a] = sum over coins of dp[a − c]"], 1,
      "Try every coin as the last one. Summing instead counts combinations (Coin Change II).", {
        notes: ["Only works for coin 1.", "Correct.", "Max is wrong.", "That counts ways."],
      }),
    num("M", "Coin Change with coins [1, 2, 5] and amount 11: what is the fewest number of coins?", 3, "5 + 5 + 1 = 11 with 3 coins."),
    mc("H", "What is the time complexity of Longest Increasing Subsequence with patience sorting (binary search)?", ["O(n²)", "O(n log n)", "O(n)", "O(2ⁿ)"], 1,
      "Keep tails[k] = the smallest tail of an increasing subsequence of length k + 1, and binary search where each element goes.", {
        notes: ["That's the plain DP.", "Correct.", "Not known to be possible in general.", "Brute force."],
      }),
    open("M", "Decode Ways: explain the DP and its edge cases.", [
      "dp[i] = number of ways to decode the first i characters",
      "Add dp[i−1] if s[i−1] is '1'–'9'",
      "Add dp[i−2] if the two-digit s[i−2..i−1] is 10–26",
      "Zeros: '0' alone isn't valid; '30' or a leading '0' gives 0 ways",
      "O(n) time, O(1) space with two variables",
    ], "Let dp[0] = 1. For each position, a single digit 1–9 extends dp[i−1], and a two-digit number 10–26 extends dp[i−2]. A lone '0' contributes nothing, so strings like '06' or '30' decode 0 ways. Only the last two values matter, so space is O(1)."),
  ],

  "dp-2d": [
    num("E", "Unique Paths in a 3 × 3 grid (moves right or down only): how many paths are there?", 6,
      "C(4, 2) = 6: choose which 2 of the 4 moves go down."),
    mc("M", "What is the recurrence for Longest Common Subsequence?", ["dp[i][j] = dp[i−1][j−1] + 1 always", "If a[i] == b[j] then dp[i−1][j−1] + 1, else max(dp[i−1][j], dp[i][j−1])", "dp[i][j] = min(dp[i−1][j], dp[i][j−1]) + 1", "dp[i][j] = dp[i][j−1] + dp[i−1][j]"], 1,
      "Match: extend the diagonal. Mismatch: drop one character from either string.", {
        notes: ["Only on a match.", "Correct.", "That's edit-distance-like.", "That counts paths."],
      }),
    num("M", "What is the length of the longest common subsequence of \"abcde\" and \"ace\"?", 3, "\"ace\"."),
    num("H", "What is the edit distance (insert, delete, replace) from \"horse\" to \"ros\"?", 3,
      "horse → rorse (replace h with r) → rose (delete r) → ros (delete e): 3 operations."),
    mc("M", "How can you reduce Unique Paths' space from O(m·n)?", ["You can't", "Keep one row: dp[j] += dp[j − 1]", "Use recursion", "Store only the corners"], 1,
      "Each row depends only on the row above and the current row.", {
        notes: ["You can.", "Correct.", "Recursion without a memo is exponential.", "Not enough."],
      }),
    ms("M", "Which are 2-D DP problems?", ["Longest Common Subsequence", "Edit Distance", "0/1 Knapsack (items × capacity)", "Two Sum"], [0, 1, 2],
      "Each tracks two indices or dimensions. Two Sum is hashing.", {
        notes: ["i, j over two strings.", "i, j over two strings.", "Item × remaining capacity.", "Hash map."],
      }),
    open("H", "0/1 Knapsack: give the DP, its complexity, and the space optimisation.", [
      "dp[i][w] = best value using the first i items with capacity w",
      "dp[i][w] = max(dp[i−1][w], dp[i−1][w − wt_i] + val_i) when wt_i ≤ w",
      "O(n · W) time, which is pseudo-polynomial",
      "1-D array iterating w from high to low so each item is used once",
    ], "The state is (item, capacity). Each item is skipped or taken: dp[i][w] = max(dp[i−1][w], dp[i−1][w−wt]+val). That's O(n·W), polynomial in the numeric value W, not its bit length (pseudo-polynomial). With one array, loop w downwards so dp[w − wt] still holds the previous item's value. Looping upwards would allow unlimited copies (unbounded knapsack)."),
  ],

  "dp-advanced": [
    mc("M", "What is a bitmask DP's state for the Travelling Salesman Problem?", ["dp[city]", "dp[mask][last] = min cost to visit the cities in mask, ending at last", "dp[i][j] over two strings", "dp[cost]"], 1,
      "O(2ⁿ · n) states with O(n) transitions each: O(2ⁿ · n²), feasible for n up to about 20.", {
        notes: ["Loses which cities were visited.", "Correct.", "That's string DP.", "No."],
      }),
    mc("M", "What is interval DP's typical shape (e.g. Burst Balloons, Matrix Chain)?", ["dp[i] over a prefix", "dp[l][r] over a subarray, trying every split point k in (l, r)", "dp over a tree", "dp over bitmasks"], 1,
      "Solve shorter intervals first; O(n³) for n² intervals with n splits each.", {
        notes: ["Too little state.", "Correct.", "Tree DP is different.", "Bitmask is different."],
      }),
    num("H", "How many states does a bitmask DP over 15 items have (just the masks)?", 32768, "2¹⁵ = 32,768."),
    mc("H", "In Burst Balloons, why choose the LAST balloon to burst in (l, r)?", ["It's faster", "Then its neighbours are fixed (l and r), which makes the subproblems independent", "It's the only valid order", "It avoids recursion"], 1,
      "If k is burst last, the coins are nums[l]·nums[k]·nums[r] and (l, k), (k, r) don't interact.", {
        notes: ["Not the reason.", "Correct.", "Any order is valid in the problem.", "Still recursive."],
      }),
    ms("M", "Which use DP on trees?", ["House Robber III", "Binary Tree Maximum Path Sum", "Diameter of a tree", "Merge Intervals"], [0, 1, 2],
      "Each combines children's results in a post-order pass.", {
        notes: ["Rob or skip each node.", "Best downward path from each child.", "Heights of children.", "Sorting."],
      }),
    txt("M", "What is the DP technique that stores answers only for the states actually reached, usually with recursion and a cache?", ["top-down", "memoization", "top down", "memoisation"],
      "Top-down memoisation computes only the reachable states; bottom-up tabulation fills the whole table in order."),
    open("H", "Regular Expression Matching ('.' and '*'): describe the DP.", [
      "dp[i][j] = does s[i:] match p[j:] (or prefixes, consistently)",
      "first_match = i < len(s) and p[j] in {s[i], '.'}",
      "If p[j+1] == '*': dp[i][j+2] (zero copies) or (first_match and dp[i+1][j])",
      "Otherwise: first_match and dp[i+1][j+1]",
      "O(m · n)",
    ], "Define dp[i][j] = whether s[i:] matches p[j:]. When the next pattern character is '*', either skip 'x*' entirely (dp[i][j+2]) or, if the current characters match, consume one character of s and stay on the star (dp[i+1][j]). Otherwise both must match and advance. With memoisation or a table it's O(|s|·|p|)."),
  ],

  "bit-manipulation": [
    mc("E", "What does x & (x − 1) do?", ["Doubles x", "Clears the lowest set bit", "Sets every bit", "Negates x"], 1,
      "Subtracting 1 flips the lowest set bit and every bit below it; AND clears them.", {
        notes: ["That's x << 1.", "Correct.", "No.", "That's −x."],
      }),
    num("E", "What is 5 XOR 3?", 6, "101 ⊕ 011 = 110 = 6."),
    mc("M", "How do you find the one element that appears once when every other appears twice?", ["Sort and scan", "XOR all elements: pairs cancel to 0", "Sum and divide", "Hash set only"], 1,
      "x ⊕ x = 0 and x ⊕ 0 = x, so the XOR of everything is the single element: O(n) time, O(1) space.", {
        notes: ["O(n log n).", "Correct.", "Doesn't isolate it.", "O(n) space."],
      }),
    num("M", "How many set bits (1s) does 29 have in binary?", 4, "29 = 11101₂ has four 1s."),
    ms("M", "Which expressions test whether x > 0 is a power of two?", ["x & (x − 1) == 0", "popcount(x) == 1", "x % 2 == 0", "(x & −x) == x"], [0, 1, 3],
      "Powers of two have exactly one set bit. Even numbers like 6 aren't powers of two.", {
        notes: ["Correct.", "Correct.", "6 is even.", "Correct: x & −x isolates the lowest set bit."],
      }),
    txt("M", "What does x & −x isolate, in two's complement?", ["lowest set bit", "the lowest set bit", "least significant set bit", "lowest bit", "rightmost set bit"],
      "−x = ~x + 1, so the only bit shared with x is the lowest 1. This is what Fenwick trees use."),
    open("M", "Counting Bits (for 0..n, the number of 1s in each): give an O(n) method.", [
      "Reuse earlier answers (DP)",
      "bits[i] = bits[i >> 1] + (i & 1), or bits[i] = bits[i & (i − 1)] + 1",
      "O(n) time, no per-number loops",
    ], "Each number shares bits with a smaller one: shifting right drops the last bit, so bits[i] = bits[i >> 1] + (i & 1). Equivalently, clearing the lowest set bit gives bits[i] = bits[i & (i−1)] + 1. Filling the array in order is O(n)."),
  ],

  math: [
    mc("E", "What does Euclid's algorithm compute?", ["LCM directly", "The greatest common divisor via gcd(a, b) = gcd(b, a mod b)", "Prime factors", "Square roots"], 1,
      "It runs in O(log min(a, b)). Then lcm = a / gcd · b.", {
        notes: ["LCM comes from the GCD.", "Correct.", "No.", "No."],
      }),
    num("E", "What is gcd(48, 18)?", 6, "48 mod 18 = 12; 18 mod 12 = 6; 12 mod 6 = 0, so the gcd is 6."),
    num("M", "How many primes are at most 30?", 10, "2, 3, 5, 7, 11, 13, 17, 19, 23, 29."),
    mc("M", "What is the Sieve of Eratosthenes' time to find all primes up to n?", ["O(n²)", "O(n log log n)", "O(n log n)", "O(√n)"], 1,
      "Crossing out multiples of each prime p costs n/p; the sum over primes is n log log n.", {
        notes: ["Too slow.", "Correct.", "Close, but looser.", "That's trial division for one number."],
      }),
    mc("M", "Why compute answers 'modulo 1,000,000,007' in counting problems?", ["Tradition", "To keep numbers in 64-bit range while staying exact modulo a large prime", "Because it speeds up loops", "To round answers"], 1,
      "Counts can be astronomically large; (a·b) mod p stays bounded. Being prime also allows modular inverses.", {
        notes: ["There's a real reason.", "Correct.", "Not about speed.", "It isn't rounding."],
      }),
    num("M", "What is 3¹³ mod 7? (Use fast exponentiation, or notice 3⁶ ≡ 1 mod 7.)", 3,
      "By Fermat, 3⁶ ≡ 1 (mod 7), so 3¹³ = (3⁶)²·3 ≡ 3."),
    open("M", "How do you check whether a single number n is prime efficiently, and why does √n suffice?", [
      "Trial divide by 2, then odd numbers up to √n",
      "If n = a·b with a ≤ b, then a ≤ √n, so any factor pair has one side ≤ √n",
      "O(√n) time",
      "Use a sieve when there are many queries up to a bound",
    ], "Handle n < 2 and even numbers, then test odd divisors d while d·d ≤ n. Any composite n = a·b has a factor at most √n, so finding none proves primality. That's O(√n). For many queries up to N, precompute a sieve once in O(N log log N)."),
  ],

  "advanced-graphs": [
    mc("M", "What does Tarjan's or Kosaraju's algorithm find?", ["Shortest paths", "Strongly connected components in a directed graph", "Minimum spanning trees", "Maximum flow"], 1,
      "Both run in O(V + E). Kosaraju uses two DFS passes, one on the reversed graph.", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    mc("M", "What is a bridge in an undirected graph?", ["An edge with maximum weight", "An edge whose removal increases the number of connected components", "A self-loop", "An edge in every MST"], 1,
      "Found by DFS low-link values: edge (u, v) is a bridge if low[v] > disc[u].", {
        notes: ["No.", "Correct.", "No.", "Not necessarily."],
      }),
    num("M", "A directed graph has edges 1→2, 2→3, 3→1, 3→4, 4→5, 5→4. How many strongly connected components are there?", 2,
      "{1, 2, 3} and {4, 5}."),
    ms("H", "Which algorithms solve maximum flow?", ["Ford–Fulkerson with augmenting paths", "Edmonds–Karp (BFS augmenting paths, O(V·E²))", "Dinic's algorithm", "Prim's algorithm"], [0, 1, 2],
      "Augmenting-path families solve max flow. Prim builds MSTs.", {
        notes: ["Correct.", "Correct.", "Correct, with level graphs and blocking flows.", "MST."],
      }),
    txt("H", "What theorem says the maximum flow equals the capacity of the minimum s–t cut?", ["max-flow min-cut", "max flow min cut", "max-flow min-cut theorem", "maxflow mincut"],
      "Max-flow min-cut is why flow algorithms also solve bipartite matching and cut problems."),
    mc("H", "In Critical Connections in a Network (bridges), which condition marks edge (u, v) with v a DFS child of u?", ["disc[v] < disc[u]", "low[v] > disc[u]", "low[v] ≤ disc[u]", "low[u] > disc[v]"], 1,
      "If v's subtree can't reach u or above except through (u, v), removing the edge disconnects it.", {
        notes: ["That's a back edge.", "Correct.", "Then a back edge bypasses (u, v).", "Wrong roles."],
      }),
    open("H", "Reconstruct Itinerary: why does Hierholzer's algorithm apply, and how does it work here?", [
      "Every ticket must be used exactly once: an Eulerian path in a directed multigraph",
      "Sort each node's destinations (lexical order) or use a min-heap",
      "DFS: always take the smallest unused edge; append the node after its edges are exhausted",
      "Reverse the post-order to get the itinerary",
      "O(E log E)",
    ], "Using every ticket once is an Eulerian path. Hierholzer: from JFK, repeatedly take the lexicographically smallest unused outgoing edge (sorted lists or a min-heap), recursing; when a node has no edges left, append it to the route. The reversed post-order is a valid itinerary, and the lexical choice makes it the smallest one. Sorting dominates: O(E log E)."),
  ],
};
