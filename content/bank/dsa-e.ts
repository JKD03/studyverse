import type { QuizQuestion } from "../types";
import { bigOForms, cx, mc, ms, num, ord, trace, txt } from "./helpers";

// Second wave of DSA questions: BSTs, heaps, tries and graphs.
export const dsaBankE: Record<string, QuizQuestion[]> = {
  bst: [
    txt("E", "Insert 5, 3, 8, 1, 4 into an empty BST, then traverse it inorder. Write the values separated by spaces.", ["1 3 4 5 8"],
      "Inorder traversal of any BST visits the keys in sorted order, whatever the insertion order."),
    num("M", "Insert 1, 2, 3, 4, 5 in that order into an unbalanced BST. How many levels does the tree have?", 5,
      "Each key becomes the right child of the previous one, so the tree degenerates into a 5-level chain and operations become O(n). Self-balancing trees prevent this."),
    num("M", "Kth Smallest Element in a BST for [5, 3, 6, 2, 4, null, null, 1] with k = 3?", 3,
      "The inorder sequence is 1, 2, 3, 4, 5, 6, and the third value is 3. An iterative inorder traversal can stop after k pops."),
    num("M", "In the BST [6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], what is the lowest common ancestor of 2 and 4?", 2,
      "Walk from the root: both keys are < 6, so go left to 2. 2 is one of the keys and 4 is in its subtree, so the walk stops there."),
    txt("M", "Is [5, 1, 4, null, null, 3, 6] a valid BST? Answer true or false.", ["false", "no"],
      "4 is the root's right child but is less than 5. Each node has to fit the (low, high) bounds inherited from all its ancestors."),
    cx("M", "What is the time complexity of searching a BST of height h?", `
def search(node, key):
    while node and node.val != key:
        node = node.left if key < node.val else node.right
    return node`, ["h"],
      "One step per level, so O(h): O(log n) if balanced and O(n) if skewed."),
    txt("M", "A BST iterator keeps a stack of left spines. What is the **amortised** cost of next()? Answer in Big-O.", bigOForms("1"),
      "Each node is pushed and popped exactly once over the whole traversal, so n calls cost O(n) in total. The stack uses O(h) space."),
    num("M", "Delete the root 5 from [5, 3, 6, 2, 4, null, 7], replacing it with its inorder successor. What is the new root's value?", 6,
      "The successor is the smallest key in the right subtree, which is 6. Copy 6 into the root, then delete the original 6 node (it has at most one child)."),
    ord("M", "Order the steps to delete a BST node that has two children.", [
      "Find the node to delete",
      "Find its inorder successor (the leftmost node in its right subtree)",
      "Copy the successor's value into the node",
      "Delete the successor from the right subtree (it has at most one child)",
    ], "The successor is the next larger key, so putting it in the node's place keeps the BST order."),
    mc("M", "Why isn't checking node.left.val < node.val < node.right.val at every node enough to validate a BST?", ["A deeper descendant can break an ancestor's bound even when every parent–child pair looks fine", "Because duplicate values are always invalid", "It's enough; it's just slower", "Because leaves have no children"], 0,
      "In [5, 1, 6, null, null, 3, 7], 3 < 6 is fine locally, but 3 sits in 5's right subtree. Pass (low, high) bounds down, or check that the inorder sequence is strictly increasing.", {
        notes: ["Correct.", "Duplicate handling is a separate convention.", "It gives wrong answers.", "Leaves aren't the problem."],
      }),
    num("M", "How many structurally unique BSTs can store the keys 1..4?", 14,
      "The Catalan number C₄ = 14. For each root i, multiply the counts for the left (i − 1 keys) and right (4 − i keys) subtrees: 5 + 2 + 2 + 5."),
    num("E", "Convert Sorted Array [−10, −3, 0, 5, 9] to a height-balanced BST by always choosing the middle element (lower middle). What is the root?", 0,
      "Index 2 is the middle, so 0 becomes the root, [−10, −3] builds the left subtree and [5, 9] the right."),
    txt("M", "Two Sum IV in the BST [5, 3, 6, 2, 4, null, 7] with target 9: does a pair exist? Answer true or false.", ["true", "yes"],
      "5 + 4 = 9 (and 2 + 7 = 9). Use two inorder iterators from both ends, or a hash set during the traversal."),
    txt("H", "Two nodes of a BST were swapped, giving the inorder sequence [1, 3, 2, 4]. Which two values were swapped? Write them separated by a space.", ["3 2", "2 3"],
      "Look for drops in the inorder sequence: 3 > 2 is the only one, so 3 and 2 were swapped. With two separate drops, swap the first drop's larger value with the second drop's smaller value."),
    ms("M", "Which operations are O(log n) in a balanced BST but degrade to O(n) in a fully skewed one?", ["Search", "Insert", "Find the minimum", "Full inorder traversal"], [0, 1, 2],
      "These depend on height. A full traversal visits every node and is O(n) either way."),
  ],

  heaps: [
    num("E", "In a 0-based array heap, what is the index of the left child of index 3?", 7,
      "left = 2i + 1 = 7 and right = 2i + 2 = 8."),
    num("E", "In a 0-based array heap, what is the parent index of index 10?", 4,
      "parent = (i − 1) // 2 = 9 // 2 = 4."),
    txt("M", "Push 5, 3, 8, 1 into an empty array-based **min-heap**. Write the final array separated by spaces.", ["1 3 8 5"],
      "[5] → push 3, sift up → [3, 5] → push 8 → [3, 5, 8] → push 1 at index 3, swap with 5 then with 3 → [1, 3, 8, 5]."),
    num("M", "Kth Largest Element in [3, 2, 1, 5, 6, 4] with k = 2?", 5,
      "Keep a min-heap of size k. After the scan, the root (5) is the k-th largest. Quickselect averages O(n)."),
    num("M", "Last Stone Weight for [2, 7, 4, 1, 8, 1]: what weight is left?", 1,
      "Smash the two heaviest each time: 8,7 → 1; 4,2 → 2; 2,1 → 1; 1,1 → 0; leaving 1. A max-heap makes each round O(log n)."),
    num("M", "Task Scheduler with tasks [A, A, A, B, B, B] and cooldown n = 2: how many time units are needed?", 8,
      "A B idle A B idle A B. The formula is (maxCount − 1) × (n + 1) + (number of tasks with maxCount) = 2 × 3 + 2 = 8, or the task count if that's larger."),
    txt("M", "Reorganize String \"aab\" so no two adjacent characters match: what is the result?", ["aba"],
      "Repeatedly take the most frequent character that differs from the previous one (a max-heap of counts). It's impossible if any count > (n + 1) / 2."),
    num("M", "K Closest Points to Origin for [[1, 3], [−2, 2]] with k = 1: what is the **squared** distance of the chosen point?", 8,
      "(−2)² + 2² = 8 < 1 + 9 = 10. Compare squared distances to avoid square roots."),
    cx("M", "What is the time complexity of building a heap from n items with bottom-up heapify?", `
import heapq

def build(a):
    heapq.heapify(a)   # sift down from the last parent to the root
    return a`, ["n"],
      "Most nodes are near the bottom and sift down only a little. Summing height × count over the levels gives O(n), not O(n log n)."),
    cx("M", "Top-k largest with a size-k min-heap: what is the time complexity for n items?", `
import heapq

def top_k(a, k):
    h = []
    for x in a:
        heapq.heappush(h, x)
        if len(h) > k:
            heapq.heappop(h)
    return h`, ["n log k"],
      "The heap never exceeds k + 1 items, so each push or pop is O(log k)."),
    num("M", "Find Median from Data Stream: after adding 1, 2, 3, 4, what is the median?", 2.5,
      "The max-heap holds {1, 2} and the min-heap holds {3, 4}. With equal sizes, the median is (2 + 3) / 2.", { tolerance: 0.001 }),
    ord("M", "Order the steps of popping the minimum from an array-based min-heap.", [
      "Save the root (the minimum)",
      "Move the last element to the root and shrink the array",
      "Sift down: swap with the smaller child while it is smaller",
      "Return the saved minimum",
    ], "Swapping with the smaller child keeps the heap property. The sift-down follows one path, so O(log n)."),
    ms("M", "Which binary-heap operations are O(log n)?", ["Push", "Pop the minimum", "Peek at the minimum", "Search for an arbitrary value", "Decrease-key at a known index"], [0, 1, 4],
      "Push, pop and decrease-key each sift along one path. Peek is O(1), and searching for an arbitrary value is O(n) because a heap isn't sorted."),
    mc("M", "Why is bottom-up heapify O(n) rather than O(n log n)?", ["Half the nodes are leaves and do no work, and the cost per node is bounded by its height, which sums to O(n)", "Because it skips half the array", "Because it uses binary search", "It's actually O(n log n)"], 0,
      "Σ (nodes at height h) × h = Σ n/2^(h+1) × h, which converges to O(n). Pushing items one by one would be O(n log n).", {
        notes: ["Correct.", "Every node is considered.", "No binary search is involved.", "That's the one-by-one insertion method."],
      }),
    num("H", "IPO with k = 2, starting capital w = 0, profits = [1, 2, 3] and capital = [0, 1, 1]: what is the final capital?", 4,
      "Only project 0 is affordable, so take it (w = 1). Projects 1 and 2 unlock, so take the most profitable, 3 (w = 4). Use a min-heap by capital and a max-heap by profit."),
  ],

  tries: [
    num("E", "Insert \"to\", \"tea\", \"ted\", \"ten\", \"i\", \"in\", \"inn\" into a trie. How many nodes are there, not counting the root?", 9,
      "t, o, e, a, d, n under 't' (6 nodes) and i, n, n under 'i' (3 nodes). Shared prefixes share nodes."),
    cx("M", "What is the time complexity of searching a trie for a word of length L?", `
def search(root, word):
    node = root
    for ch in word:
        if ch not in node.children:
            return False
        node = node.children[ch]
    return node.is_end`, ["L"],
      "One child lookup per character, independent of how many words are stored."),
    num("M", "Replace Words with dictionary [\"cat\", \"bat\", \"rat\"] and sentence \"the cattle was rattled by the battery\": how many words get replaced?", 3,
      "cattle → cat, rattled → rat and battery → bat. Walk each word down the trie and stop at the first node that ends a root."),
    txt("M", "Same Replace Words example: write the resulting sentence.", ["the cat was rat by the bat"],
      "Every word with a dictionary root as a prefix is replaced by its shortest such root."),
    num("H", "Maximum XOR of Two Numbers in [3, 10, 5, 25, 2, 8]?", 28,
      "5 XOR 25 = 28. Insert the numbers bit by bit (from the high bit) into a binary trie, then for each number greedily follow the opposite bit."),
    txt("M", "Search Suggestions System with products [\"mobile\", \"mouse\", \"moneypot\", \"monitor\", \"mousepad\"]: after typing \"mou\", what are the suggestions? Write them in order, separated by spaces.", ["mouse mousepad"],
      "The lexicographically smallest (up to 3) products with the prefix \"mou\" are mouse and mousepad. Sorting plus binary search, or a trie that stores the top 3 at each node."),
    mc("M", "Why use a trie instead of a hash set for autocomplete?", ["A trie finds every word with a given prefix by walking to the prefix node; a hash set has to check every word", "A trie always uses less memory", "Hash sets can't store strings", "Trie lookups are O(1) whatever the word length"], 0,
      "Prefix queries are what tries are for. Tries often use more memory than a hash set, and lookups cost O(L).", {
        notes: ["Correct.", "Pointer overhead often makes them bigger.", "They can.", "They're O(L)."],
      }),
    ord("M", "Order the steps to insert a word into a trie.", [
      "Start at the root",
      "For each character, create the child node if it's missing",
      "Move to that child",
      "After the last character, mark the node as the end of a word",
    ], "The end marker distinguishes \"app\" from merely being a prefix of \"apple\"."),
    ms("M", "Which problems are commonly solved with a trie?", ["Autocomplete / search suggestions", "Word Search II (many words on one board)", "Maximum XOR of Two Numbers", "LRU Cache"], [0, 1, 2],
      "Character tries handle prefixes and multi-word search, and binary tries handle XOR maximisation. LRU uses a hash map plus a linked list."),
    num("M", "A binary trie stores 32-bit integers from the most significant bit down. How many levels (edges from root to leaf) does each number take?", 32,
      "One level per bit, so lookups take a constant 32 steps."),
    num("E", "Insert \"apple\", \"app\" and \"ape\" into a trie. How many nodes are there, not counting the root?", 6,
      "a-p-p-l-e is 5 nodes. \"app\" reuses them (with an end marker on the second p), and \"ape\" adds one 'e' under \"ap\"."),
    mc("H", "In Word Search II, why build a trie of the words instead of running a separate DFS per word?", ["One DFS from each cell can follow the trie and match every word sharing the path at once, and dead branches stop early", "Tries make the board smaller", "It avoids the need for a visited set", "It turns the DFS into BFS"], 0,
      "Running a search per word repeats the same board walks. With a trie, every prefix that no word has prunes the search immediately. Removing found leaves prunes it further.", {
        notes: ["Correct.", "The board is unchanged.", "You still mark visited cells.", "It's still DFS."],
      }),
  ],

  "graph-representations": [
    num("E", "An undirected graph has 5 vertices and 7 edges. How many entries do all the adjacency lists hold in total?", 14,
      "Each undirected edge appears in both endpoints' lists: 2E = 14."),
    num("E", "How many cells does an adjacency matrix for 1,000 vertices have?", 1000000,
      "V² = 10⁶. Fine for 1,000 vertices, but impossible for 10⁶ sparse vertices, where adjacency lists use O(V + E)."),
    num("M", "What is the maximum number of edges in a simple undirected graph with 10 vertices?", 45,
      "One edge per pair: C(10, 2) = 10 × 9 / 2 = 45."),
    num("M", "What is the maximum number of edges in a simple **directed** graph with 10 vertices (no self-loops)?", 90,
      "Each ordered pair: 10 × 9 = 90."),
    cx("M", "Visiting every edge through adjacency lists: what is the time complexity?", `
def all_edges(adj):
    for u in range(len(adj)):
        for v in adj[u]:
            visit(u, v)`, ["V + E", "E + V"],
      "Each vertex's list is touched once and the lists hold O(E) entries in total."),
    cx("M", "Visiting every edge through an adjacency matrix: what is the time complexity?", `
def all_edges(mat):
    V = len(mat)
    for u in range(V):
        for v in range(V):
            if mat[u][v]:
                visit(u, v)`, ["V^2", "V*V"],
      "Every cell is checked whether it holds an edge or not, so O(V²) even for a sparse graph."),
    txt("M", "Handshake lemma: in an undirected graph, the sum of all degrees equals 2 × (what)?", ["E", "edges", "number of edges", "the number of edges"],
      "Each edge adds 1 to the degree of both endpoints. So the number of odd-degree vertices is always even."),
    num("E", "Find Center of Star Graph with edges [[1,2], [2,3], [4,2]]: which node is the center?", 2,
      "The center appears in every edge, so it's whichever endpoint the first two edges share. O(1)."),
    num("M", "Find the Town Judge with n = 3 and trust = [[1,3], [2,3]]?", 3,
      "Person 3 is trusted by everyone else (in-degree n − 1) and trusts nobody (out-degree 0)."),
    mc("M", "When is an adjacency matrix the better choice?", ["Dense graphs, or when you need O(1) 'is there an edge u–v?' checks", "Sparse graphs with millions of vertices", "When memory is tight", "When you mostly iterate over neighbours"], 0,
      "A matrix costs V² memory but answers edge queries in O(1). Lists win for sparse graphs and neighbour iteration.", {
        notes: ["Correct.", "V² memory would explode.", "The matrix uses more memory.", "Lists iterate neighbours in O(degree)."],
      }),
    ms("M", "Which of these are true for every tree with n nodes?", ["It has exactly n − 1 edges", "It is connected", "It has no cycles", "It has exactly one cycle"], [0, 1, 2],
      "A tree is a connected, acyclic graph, and either property plus n − 1 edges implies the other. Adding any edge creates exactly one cycle."),
    num("M", "A 3 × 4 grid is treated as a graph with 4-directional moves between cells. How many edges does it have?", 17,
      "Horizontal: 3 rows × 3 = 9. Vertical: 2 × 4 columns = 8. Total 17."),
    ord("E", "Order the steps to build an undirected adjacency list from an edge list.", [
      "Create an empty list for each vertex",
      "For each edge (u, v), append v to adj[u]",
      "Also append u to adj[v]",
    ], "Undirected edges go in both directions. For a directed graph, skip the last step."),
    txt("M", "Which representation stores just the (u, v, weight) triples and is what Kruskal's algorithm sorts?", ["edge list", "list of edges", "edges list"],
      "An edge list is compact and easy to sort by weight, but finding a vertex's neighbours means scanning every edge."),
  ],

  bfs: [
    num("E", "Rotting Oranges on [[2,1,1], [1,1,0], [0,1,1]]: how many minutes until every orange is rotten?", 4,
      "Multi-source BFS from every rotten orange at once, counting levels. The far corner rots at minute 4."),
    num("M", "Shortest Path in Binary Matrix (8-directional) on [[0,0,0], [1,1,0], [1,1,0]]: how many cells are on the shortest clear path?", 4,
      "(0,0) → (0,1) → (1,2) → (2,2). Path length counts cells, so 4."),
    num("M", "Word Ladder from \"hit\" to \"cog\" with word list [hot, dot, dog, lot, log, cog]: how many words are in the shortest sequence?", 5,
      "hit → hot → dot → dog → cog. BFS over words, with neighbours one letter apart."),
    num("M", "Open the Lock with deadends [\"0201\", \"0101\", \"0102\", \"1212\", \"2002\"] and target \"0202\": what is the minimum number of turns?", 6,
      "BFS over the 10⁴ states with 8 neighbours each, skipping deadends. One shortest route is 0000 → 1000 → 1100 → 1200 → 1201 → 1202 → 0202."),
    txt("M", "01 Matrix on [[0,0,0], [0,1,0], [1,1,1]]: write the distance matrix row by row, separated by spaces.", ["0 0 0 0 1 0 1 2 1"],
      "Multi-source BFS starting from every 0. The bottom-middle cell is 2 steps from the nearest 0."),
    cx("M", "What is the time complexity of BFS with adjacency lists?", `
from collections import deque

def bfs(adj, s):
    dist = {s: 0}
    q = deque([s])
    while q:
        u = q.popleft()
        for v in adj[u]:
            if v not in dist:
                dist[v] = dist[u] + 1
                q.append(v)
    return dist`, ["V + E", "E + V"],
      "Each vertex is enqueued once and each edge is examined a constant number of times."),
    cx("M", "BFS over an m × n grid with 4-directional moves: what is the time complexity?", `
def grid_bfs(g, start):
    q = deque([start]); seen = {start}
    while q:
        r, c = q.popleft()
        for dr, dc in ((1,0), (-1,0), (0,1), (0,-1)):
            ...  # enqueue unseen, in-bounds, open neighbours`, ["m * n", "mn", "n * m", "nm"],
      "Every cell is processed once with 4 neighbour checks each."),
    mc("M", "Why does BFS find shortest paths in an **unweighted** graph?", ["It visits vertices in non-decreasing order of distance, so the first time it reaches a vertex is via a shortest path", "It tries every path", "It always picks the cheapest edge", "It uses recursion"], 0,
      "The queue holds all distance-d vertices before any distance-(d + 1) vertex. With weights you need Dijkstra.", {
        notes: ["Correct.", "It doesn't enumerate paths.", "That's Dijkstra or Prim.", "BFS is iterative."],
      }),
    mc("M", "In BFS, why mark a vertex as visited when it's **enqueued** rather than when it's dequeued?", ["Otherwise the same vertex can be enqueued many times from different neighbours", "It makes the distances wrong otherwise", "Python requires it", "It saves a pointer"], 0,
      "Marking at dequeue still gives correct distances, but the queue can blow up with duplicates (up to O(E) entries).", {
        notes: ["Correct.", "Distances are still right; it's the waste that matters.", "It's an algorithmic choice, not a language rule.", "That's not the reason."],
      }),
    ord("M", "Order the steps of BFS from a source s.", [
      "Mark s as visited and enqueue it",
      "Dequeue a vertex u",
      "For each unvisited neighbour v of u, mark it and enqueue it",
      "Repeat until the queue is empty",
    ], "The FIFO order processes distances level by level."),
    ms("M", "Which problems are naturally multi-source BFS (start with many cells in the queue)?", ["Rotting Oranges", "01 Matrix", "As Far from Land as Possible", "Word Ladder"], [0, 1, 2],
      "All the sources start at distance 0. Word Ladder has a single start (or uses bidirectional BFS)."),
    txt("M", "When edge weights are only 0 or 1, which structure turns BFS into a shortest-path algorithm (push 0-edges to the front, 1-edges to the back)?", ["deque", "double-ended queue", "0-1 BFS deque"],
      "0-1 BFS with a deque runs in O(V + E) instead of Dijkstra's O(E log V)."),
    num("M", "Minimum Genetic Mutation from \"AACCGGTT\" to \"AACCGGTA\" with bank [\"AACCGGTA\"]: how many mutations?", 1,
      "One character changes (T → A in the last position), and the result is in the bank."),
    num("H", "As Far from Land as Possible on [[1,0,1], [0,0,0], [1,0,1]]: what is the maximum distance from water to the nearest land?", 2,
      "The center cell is Manhattan distance 2 from every corner. Multi-source BFS from all land cells finds it."),
    trace("M", "With BFS from 0, what is dist[4]?", `
adj = {0: [1, 2], 1: [3], 2: [3], 3: [4], 4: []}
# BFS from 0, dist[v] = number of edges on the shortest path`, 3,
      "0 → 1 → 3 → 4 (or via 2). Level 1 is {1, 2}, level 2 is {3}, and level 3 is {4}."),
  ],

  dfs: [
    num("E", "Number of Islands for [[1,1,0,0,0], [1,1,0,0,0], [0,0,1,0,0], [0,0,0,1,1]]?", 3,
      "The top-left 2 × 2 block, the single cell in the middle and the pair in the bottom right. Every DFS started from an unseen land cell finds one island."),
    num("M", "Max Area of Island for [[0,1,1], [1,1,0], [0,0,1]]?", 4,
      "(0,1), (0,2), (1,0) and (1,1) are connected 4-directionally. The 1 at (2,2) is alone."),
    num("M", "Number of Provinces for isConnected = [[1,1,0], [1,1,0], [0,0,1]]?", 2,
      "Cities 0 and 1 are connected, and city 2 is alone."),
    cx("M", "What is the time complexity of DFS over an adjacency-list graph?", `
def dfs(adj, u, seen):
    seen.add(u)
    for v in adj[u]:
        if v not in seen:
            dfs(adj, v, seen)`, ["V + E", "E + V"],
      "Every vertex is entered once and every edge is scanned once (twice if undirected)."),
    mc("M", "What is the main risk of recursive DFS on a 1000 × 1000 grid?", ["The recursion can be a million frames deep and overflow the call stack", "It visits cells twice", "It can't find all components", "It's slower than BFS asymptotically"], 0,
      "A snake-shaped region can make the recursion depth O(m · n). Use an explicit stack or BFS (or raise the limit carefully).", {
        notes: ["Correct.", "A visited set prevents that.", "It finds every component.", "Both are O(m · n)."],
      }),
    mc("M", "In Surrounded Regions, where should the DFS start?", ["From every 'O' on the border, marking those regions as safe", "From the center of the board", "From every 'X'", "From every 'O' in the interior"], 0,
      "Only regions connected to the border survive. Mark them first, flip every other 'O' to 'X', then restore the marked cells.", {
        notes: ["Correct.", "The center has no special meaning.", "X cells never change.", "Starting inside makes border-connection checks harder."],
      }),
    ord("M", "Order the steps of three-colour cycle detection in a directed graph.", [
      "Mark the vertex gray (on the current path) when entering it",
      "Visit each neighbour; reaching a gray neighbour means a cycle",
      "Recurse into white (unvisited) neighbours",
      "Mark the vertex black (finished) when leaving it",
    ], "A gray neighbour is an ancestor on the current path, so that edge closes a cycle. Black vertices are already proven acyclic."),
    ms("M", "Which problems are typically solved with DFS?", ["Number of Islands", "Course Schedule (cycle detection)", "Pacific Atlantic Water Flow", "Shortest path in an unweighted grid"], [0, 1, 2],
      "Connectivity, cycle detection and reachability suit DFS. Unweighted shortest paths need BFS's level order."),
    txt("M", "Keys and Rooms with rooms = [[1,3], [3,0,1], [2], [0]]: can you visit every room? Answer true or false.", ["false", "no"],
      "From room 0 you reach 1 and 3, then 0 and 1 again, but room 2's key is only inside room 2."),
    txt("M", "Recursive DFS from 0 on adj = {0: [1, 2], 1: [3], 2: [4], 3: [], 4: []}, visiting neighbours in list order: write the visit order separated by spaces.", ["0 1 3 2 4"],
      "Go as deep as possible first: 0 → 1 → 3, back up, then 2 → 4."),
    txt("M", "Is Graph Bipartite? for graph = [[1,3], [0,2], [1,3], [0,2]]. Answer true or false.", ["true", "yes"],
      "Colour 0 and 2 one colour and 1 and 3 the other, and every edge crosses. It's a 4-cycle, and even cycles are bipartite."),
    num("M", "Number of Enclaves for [[0,0,0,0], [1,0,1,0], [0,1,1,0], [0,0,0,0]]: how many land cells can't walk off the grid?", 3,
      "(1,0) touches the border, so it's removed by the border flood fill. (1,2), (2,1) and (2,2) are enclosed."),
    txt("M", "During DFS of an **undirected** graph, you reach an already-visited vertex that isn't the current vertex's parent. What does that show?", ["cycle", "a cycle", "the graph has a cycle"],
      "In an undirected graph, any non-tree edge to a visited vertex other than the parent closes a cycle."),
  ],

  "topological-sort": [
    txt("M", "Course Schedule II with 4 courses and prerequisites [[1,0], [2,0], [3,1], [3,2]] ([a, b] means b before a). Run Kahn's algorithm, always taking the smallest available course. Write the order separated by spaces.", ["0 1 2 3"],
      "In-degrees are 0, 1, 1, 2. Take 0, which frees 1 and 2. Take 1, then 2, which frees 3."),
    txt("E", "Course Schedule with 2 courses and prerequisites [[1,0], [0,1]]: can you finish every course? Answer true or false.", ["false", "no"],
      "Each course requires the other, which is a cycle, so no topological order exists."),
    num("M", "In that 4-course example, what is the in-degree of course 3?", 2,
      "It needs both 1 and 2, so two incoming edges."),
    num("M", "How many valid topological orders does the DAG 0 → 1, 0 → 2, 1 → 3, 2 → 3 have?", 2,
      "0 first and 3 last, with 1 and 2 in either order: 0 1 2 3 and 0 2 1 3."),
    cx("M", "What is the time complexity of Kahn's algorithm?", `
from collections import deque

def topo(n, adj):
    indeg = [0] * n
    for u in range(n):
        for v in adj[u]:
            indeg[v] += 1
    q = deque(u for u in range(n) if indeg[u] == 0)
    order = []
    while q:
        u = q.popleft(); order.append(u)
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    return order`, ["V + E", "E + V"],
      "Computing in-degrees touches every edge once, and so does the processing loop."),
    ord("M", "Order the steps of Kahn's algorithm.", [
      "Compute every vertex's in-degree",
      "Enqueue all vertices with in-degree 0",
      "Dequeue u, append it to the order, and decrement its neighbours' in-degrees",
      "Enqueue neighbours whose in-degree drops to 0",
      "If the order holds fewer than V vertices, the graph has a cycle",
    ], "Vertices on a cycle never reach in-degree 0, so they never leave the queue's reach."),
    mc("M", "How does Kahn's algorithm detect a cycle?", ["Fewer than V vertices get output", "The queue overflows", "A vertex gets a negative in-degree", "It can't; you need DFS"], 0,
      "Cycle members keep a positive in-degree forever, so the output comes up short.", {
        notes: ["Correct.", "The queue never overflows.", "In-degrees only drop to 0.", "Kahn's detects cycles too."],
      }),
    ms("M", "Which problems are topological sorts at heart?", ["Course Schedule II", "Alien Dictionary", "Parallel Courses (minimum semesters)", "Network Delay Time"], [0, 1, 2],
      "Ordering under precedence constraints. Network delay is a weighted shortest-path problem."),
    num("M", "Parallel Courses III with n = 3, relations [[1,3], [2,3]] and time = [3, 2, 5]: what is the minimum total time?", 8,
      "Course 3 can start after both 1 (3 months) and 2 (2 months), so at 3, and finishes at 3 + 5 = 8. Longest path in topological order."),
    num("M", "Courses form 1 → 2 → 3 → 4 and 1 → 5, with unlimited courses per semester. What is the minimum number of semesters?", 4,
      "The longest chain (1, 2, 3, 4) sets the minimum. Process Kahn's level by level."),
    txt("M", "Minimum Height Trees with n = 4 and edges [[1,0], [1,2], [1,3]]: which root(s) give the minimum height? Write them separated by spaces.", ["1"],
      "Peel off leaves layer by layer (topological trimming from the outside in). What's left (1 or 2 nodes) are the centers."),
    mc("H", "With DFS-based topological sorting, how do you get the order?", ["Reverse the post-order (the order in which vertices finish)", "Use the pre-order as is", "Sort the vertices by discovery time", "Use BFS levels"], 0,
      "A vertex finishes only after everything reachable from it has finished, so reversing finishing times puts every edge u → v with u before v.", {
        notes: ["Correct.", "Pre-order can put a vertex before one of its prerequisites.", "Discovery time isn't enough.", "That's Kahn's."],
      }),
    num("M", "Find Eventual Safe States for graph = [[1,2], [2,3], [5], [0], [5], [], []]: how many safe nodes are there?", 4,
      "Safe: 2, 4, 5, 6. Nodes 0, 1 and 3 can reach the cycle 0 → 1 → 3 → 0. Reverse the edges and run Kahn's from the terminal nodes."),
  ],

  "union-find": [
    txt("E", "Redundant Connection for edges [[1,2], [1,3], [2,3]]: which edge do you remove? Write its endpoints separated by a space.", ["2 3"],
      "Union the edges in order. [2,3] is the first edge whose endpoints already share a root."),
    num("M", "Start with 5 singleton sets and run union(0,1), union(2,3), union(1,0). How many sets are left?", 3,
      "{0,1}, {2,3}, {4}. The third union does nothing because 1 and 0 are already joined."),
    num("M", "Number of Operations to Make Network Connected with n = 4 and connections [[0,1], [0,2], [1,2]]?", 1,
      "Components: {0,1,2} and {3}, so you need 1 cable. One edge in the triangle is redundant and can be moved."),
    num("M", "Same problem with n = 6 and connections [[0,1], [0,2], [0,3], [1,2]]: what is the answer (−1 if impossible)?", -1,
      "Three components need 2 cables, but there's only 1 redundant edge (4 edges − 3 tree edges)."),
    txt("M", "Satisfiability of Equality Equations [\"a==b\", \"b!=a\"]: is it satisfiable? Answer true or false.", ["false", "no"],
      "Union every == pair first, then check that no != pair shares a root."),
    mc("M", "With path compression and union by rank, what is the amortised cost of find?", ["O(α(n)), the inverse Ackermann function, effectively constant", "O(log n)", "O(n)", "O(1) exactly, worst case"], 0,
      "α(n) is under 5 for any practical n. Each optimisation alone gives O(log n) amortised.", {
        notes: ["Correct.", "That's one optimisation alone.", "That's without either optimisation.", "It's amortised, not a worst-case guarantee."],
      }),
    ord("M", "Order the steps of union(a, b) with union by rank.", [
      "Find the root of a and the root of b",
      "If the roots are the same, they're already connected (an edge here would make a cycle)",
      "Attach the root with the lower rank under the higher one",
      "If the ranks were equal, increase the new root's rank",
    ], "Attaching the shorter tree under the taller one keeps the height logarithmic."),
    ms("M", "Which problems are a natural fit for union-find?", ["Number of Provinces", "Redundant Connection", "Kruskal's MST", "Dijkstra's shortest paths"], [0, 1, 2],
      "Dynamic connectivity and cycle checks during edge insertion. Dijkstra needs a priority queue."),
    num("M", "Most Stones Removed with Same Row or Column for [[0,0], [0,1], [1,0], [1,2], [2,1], [2,2]]?", 5,
      "All six stones form one connected component (via shared rows and columns), and each component can be reduced to one stone: 6 − 1 = 5."),
    trace("M", "How many distinct roots are left?", `
parent = list(range(5))
def find(x):
    while parent[x] != x:
        x = parent[x]
    return x
def union(a, b):
    parent[find(a)] = find(b)

union(0, 1); union(1, 2); union(3, 4)
roots = {find(i) for i in range(5)}
len(roots)`, 2,
      "{0, 1, 2} and {3, 4}."),
    txt("M", "Which optimisation makes every node on a find path point straight at the root?", ["path compression", "path-compression"],
      "Path compression (or path halving) flattens the tree during each find, so later finds are nearly O(1)."),
    mc("H", "Why can't plain union-find support deleting edges?", ["Unions merge trees irreversibly and don't record which edge connected them", "Deleting is O(n²)", "It would break path compression", "Union-find doesn't store vertices"], 0,
      "Splitting a set means knowing whether another path still connects the parts. That needs offline tricks (reverse the deletions into unions) or dynamic connectivity structures.", {
        notes: ["Correct.", "It isn't just slow; the information is gone.", "Compression is one symptom, not the core reason.", "It does store them."],
      }),
    num("H", "Making A Large Island for [[1,0], [0,1]] (flip at most one 0 to 1)?", 3,
      "Flipping either 0 joins both 1s into an island of 3. Label each island with its size, then for each 0, add up the sizes of its distinct neighbouring islands plus 1."),
  ],

  "shortest-paths": [
    num("M", "Network Delay Time with times [[2,1,1], [2,3,1], [3,4,1]], n = 4 and k = 2?", 2,
      "Dijkstra from 2: node 1 at 1, node 3 at 1, node 4 at 2. The answer is the maximum distance."),
    num("M", "Edges A–B 4, A–C 1, C–B 2, B–D 1, C–D 5 (undirected). What is the shortest distance from A to D?", 4,
      "A → C (1) → B (3) → D (4) beats A → C → D (6) and A → B → D (5)."),
    num("M", "Cheapest Flights Within K Stops: n = 4, flights [[0,1,100], [1,2,100], [2,0,100], [1,3,600], [2,3,200]], src 0, dst 3, k = 1. What is the cheapest price?", 700,
      "With at most 1 stop: 0 → 1 → 3 = 700. The cheaper 0 → 1 → 2 → 3 (400) needs 2 stops."),
    num("M", "Same flights, but k = 2. What is the cheapest price?", 400,
      "0 → 1 → 2 → 3 = 100 + 100 + 200. Bellman–Ford limited to k + 1 rounds (copy the distances each round) handles the stop limit."),
    cx("M", "What is the time complexity of Dijkstra with a binary heap?", `
import heapq

def dijkstra(adj, s):
    dist = {s: 0}
    pq = [(0, s)]
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist.get(u, float("inf")):
            continue
        for v, w in adj[u]:
            if d + w < dist.get(v, float("inf")):
                dist[v] = d + w
                heapq.heappush(pq, (d + w, v))
    return dist`, ["(V + E) log V", "E log V", "(E + V) log V", "E log E"],
      "Each edge can push one heap entry and each pop costs O(log V) (log E is the same order), so O((V + E) log V)."),
    cx("M", "What is the time complexity of Bellman–Ford?", `
def bellman_ford(n, edges, s):
    dist = [float("inf")] * n
    dist[s] = 0
    for _ in range(n - 1):
        for u, v, w in edges:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
    return dist`, ["V * E", "VE", "E * V", "EV"],
      "V − 1 rounds, each relaxing all E edges."),
    cx("M", "What is the time complexity of Floyd–Warshall?", `
def floyd(dist):
    n = len(dist)
    for k in range(n):
        for i in range(n):
            for j in range(n):
                dist[i][j] = min(dist[i][j], dist[i][k] + dist[k][j])`, ["V^3", "n^3"],
      "Three nested loops over the vertices. It's good for all-pairs on small dense graphs (V ≲ 400)."),
    mc("M", "Why can Dijkstra give wrong answers with negative edge weights?", ["It finalises a vertex when it's popped, but a later negative edge could still shorten that vertex's distance", "The heap can't store negative numbers", "It runs forever", "It only works on trees"], 0,
      "The greedy invariant (the popped distance is final) relies on every edge being non-negative. Use Bellman–Ford instead.", {
        notes: ["Correct.", "Heaps store any comparable value.", "It terminates; it's just wrong.", "It works on general graphs."],
      }),
    ord("M", "Order the steps of Dijkstra's algorithm.", [
      "Set dist[source] = 0 and push (0, source) onto a min-heap",
      "Pop the entry with the smallest distance; skip it if it's stale",
      "Relax each outgoing edge: if dist[u] + w < dist[v], update and push",
      "Repeat until the heap is empty",
    ], "Lazy deletion (skipping stale entries) avoids needing a decrease-key operation."),
    ms("M", "Which algorithms handle negative edge weights (assuming no negative cycle)?", ["Bellman–Ford", "Floyd–Warshall", "Dijkstra", "Plain BFS"], [0, 1],
      "Both relax repeatedly instead of finalising greedily. Bellman–Ford can also detect negative cycles with one extra round."),
    txt("M", "Which technique finds shortest paths when every edge weighs 0 or 1, in O(V + E)?", ["0-1 BFS", "01 BFS", "zero-one BFS"],
      "Push 0-weight neighbours to the front of a deque and 1-weight neighbours to the back."),
    num("M", "How many relaxation rounds does Bellman–Ford need for a graph with V = 5 vertices (with no negative cycle)?", 4,
      "A shortest simple path has at most V − 1 = 4 edges. If a 5th round still improves something, there's a negative cycle."),
    num("H", "Path With Minimum Effort for heights [[1,2,2], [3,8,2], [5,3,5]] (effort = largest step difference along the path)?", 2,
      "The route 1 → 3 → 5 → 3 → 5 has steps 2, 2, 2, 2. Run Dijkstra on max-of-edge cost, or binary search the effort with BFS."),
  ],

  mst: [
    num("E", "How many edges does a minimum spanning tree of a connected graph with 6 vertices have?", 5,
      "Any spanning tree on V vertices has V − 1 edges."),
    num("M", "Min Cost to Connect All Points for [[0,0], [2,2], [3,10], [5,2], [7,0]] (Manhattan distance)?", 20,
      "Prim's or Kruskal's on the complete graph. The MST edges cost 4 + 3 + 4 + 9 = 20."),
    num("M", "Kruskal on edges A–B 1, B–C 2, A–C 3, C–D 4, B–D 5: what is the MST weight?", 7,
      "Take A–B (1) and B–C (2), skip A–C (it would make a cycle), take C–D (4). Total 7."),
    cx("M", "What is the time complexity of Kruskal's algorithm?", `
def kruskal(n, edges):
    edges.sort(key=lambda e: e[2])
    dsu = DSU(n)
    total = 0
    for u, v, w in edges:
        if dsu.union(u, v):
            total += w
    return total`, ["E log E", "E log V"],
      "Sorting the edges dominates. The union-find operations are nearly O(1) each. log E and log V differ by at most a factor of 2."),
    cx("M", "What is the time complexity of Prim's algorithm with a binary heap and adjacency lists?", `
import heapq

def prim(adj, n):
    seen, pq, total = set(), [(0, 0)], 0
    while pq and len(seen) < n:
        w, u = heapq.heappop(pq)
        if u in seen:
            continue
        seen.add(u); total += w
        for v, wt in adj[u]:
            if v not in seen:
                heapq.heappush(pq, (wt, v))
    return total`, ["E log V", "E log E", "(V + E) log V"],
      "Each edge can push one heap entry, and each heap operation is O(log E) = O(log V)."),
    ord("M", "Order the steps of Kruskal's algorithm.", [
      "Sort all edges by weight",
      "Initialise union-find with every vertex in its own set",
      "For each edge in order, add it if its endpoints are in different sets (and union them)",
      "Stop once V − 1 edges are chosen",
    ], "Union-find rejects any edge that would close a cycle."),
    mc("M", "What does the cut property say?", ["For any cut of the graph, the lightest edge crossing it belongs to some MST", "The heaviest edge of any cycle is always in the MST", "Every MST contains the shortest path between every pair of vertices", "An MST always includes the globally lightest edge twice"], 0,
      "The cut property justifies both Prim's (cut = visited vs unvisited) and Kruskal's. The cycle property is the mirror image: the heaviest edge on a cycle can be dropped.", {
        notes: ["Correct.", "That's backwards: it can be excluded.", "MSTs don't preserve pairwise shortest paths.", "Edges aren't used twice."],
      }),
    ms("M", "Which statements about minimum spanning trees are true?", ["An MST has V − 1 edges", "If all edge weights are distinct, the MST is unique", "The MST contains the shortest path between every pair of vertices", "An MST can include the heaviest edge if that edge is a bridge"], [0, 1, 3],
      "A bridge has to be in every spanning tree, however heavy it is. MST paths aren't necessarily shortest paths."),
    txt("M", "Which data structure does Kruskal's algorithm use to check whether an edge would create a cycle?", ["union-find", "union find", "disjoint set", "disjoint set union", "DSU", "disjoint-set"],
      "If both endpoints already share a root, the edge would close a cycle."),
    num("M", "By Cayley's formula, how many spanning trees does the complete graph K₄ have?", 16,
      "nⁿ⁻² = 4² = 16."),
    mc("M", "For a very dense graph (E ≈ V²), which MST approach is typically fastest?", ["Prim's with an adjacency matrix and a simple array: O(V²)", "Kruskal's: O(E log E)", "Running Dijkstra from every vertex", "Bellman–Ford"], 0,
      "When E ≈ V², the array version of Prim's at O(V²) beats E log E ≈ V² log V. That's the Min Cost to Connect All Points trick.", {
        notes: ["Correct.", "Sorting V² edges adds a log factor.", "That solves a different problem.", "That's shortest paths."],
      }),
    num("M", "Run Prim's from A on edges A–B 2, A–C 3, B–C 1, B–D 4, C–D 5. What is the MST's total weight?", 7,
      "From A take A–B (2), then B–C (1), then B–D (4) over C–D (5). Total 7."),
  ],
};
