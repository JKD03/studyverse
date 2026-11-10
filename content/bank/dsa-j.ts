import type { QuizQuestion } from "../types";
import { cx, mc, ms, num, ord, trace, txt } from "./helpers";

// Third wave of DSA questions, part 4: BSTs, heaps, tries and graph traversal.
export const dsaBankJ: Record<string, QuizQuestion[]> = {
  bst: [
    trace("M", "What does this print?", `
class T:
    def __init__(self, v): self.v, self.l, self.r = v, None, None
def insert(n, v):
    if not n: return T(v)
    if v < n.v: n.l = insert(n.l, v)
    else: n.r = insert(n.r, v)
    return n
root = None
for v in [8, 3, 10, 1, 6, 14, 4, 7, 13]: root = insert(root, v)
def height(n): return 0 if not n else 1 + max(height(n.l), height(n.r))
print(height(root))`, 4, "Paths like 8 → 3 → 6 → 4 have 4 nodes."),
    trace("H", "What does this print?", `
class T:
    def __init__(self, v, l=None, r=None): self.v, self.l, self.r = v, l, r
root = T(5, T(1), T(4, T(3), T(6)))
def valid(n, lo=float("-inf"), hi=float("inf")):
    if not n: return True
    return lo < n.v < hi and valid(n.l, lo, n.v) and valid(n.r, n.v, hi)
print(int(valid(root)))`, 0, "3 sits in 5's right subtree but is less than 5."),
    trace("H", "What does this print?", `
class T:
    def __init__(self, v, l=None, r=None): self.v, self.l, self.r = v, l, r
root = T(5, T(3, T(2, T(1)), T(4)), T(6))
def kth(n, k):
    st = []
    while True:
        while n: st.append(n); n = n.l
        n = st.pop(); k -= 1
        if k == 0: return n.v
        n = n.r
print(kth(root, 3))`, 3, "In-order 1, 2, 3, …"),
    trace("M", "What does this print?", `
class T:
    def __init__(self, v, l=None, r=None): self.v, self.l, self.r = v, l, r
root = T(6, T(2, T(0), T(4, T(3), T(5))), T(8, T(7), T(9)))
def lca(n, p, q):
    while n:
        if p < n.v and q < n.v: n = n.l
        elif p > n.v and q > n.v: n = n.r
        else: return n.v
print(lca(root, 3, 5) * 10 + lca(root, 2, 8))`, 46, "LCA(3,5) = 4, LCA(2,8) = 6."),
    trace("H", "What does this print?", `
class T:
    def __init__(self, v, l=None, r=None): self.v, self.l, self.r = v, l, r
def sorted_to_bst(a):
    if not a: return None
    m = len(a) // 2
    return T(a[m], sorted_to_bst(a[:m]), sorted_to_bst(a[m + 1:]))
def h(n): return 0 if not n else 1 + max(h(n.l), h(n.r))
print(h(sorted_to_bst(list(range(15)))))`, 4, "Picking the middle builds a perfectly balanced tree: 15 nodes, height 4."),
    trace("H", "What does this print?", `
class T:
    def __init__(self, v, l=None, r=None): self.v, self.l, self.r = v, l, r
def delete(n, k):
    if not n: return None
    if k < n.v: n.l = delete(n.l, k)
    elif k > n.v: n.r = delete(n.r, k)
    else:
        if not n.l: return n.r
        if not n.r: return n.l
        s = n.r
        while s.l: s = s.l
        n.v = s.v
        n.r = delete(n.r, s.v)
    return n
root = delete(T(5, T(3, T(2), T(4)), T(6, None, T(7))), 5)
print(root.v)`, 6, "The in-order successor 6 replaces the deleted root."),
    trace("M", "What does this print?", `
class T:
    def __init__(self, v, l=None, r=None): self.v, self.l, self.r = v, l, r
root = T(10, T(5, T(3), T(7)), T(15, None, T(18)))
def range_sum(n, lo, hi):
    if not n: return 0
    if n.v < lo: return range_sum(n.r, lo, hi)
    if n.v > hi: return range_sum(n.l, lo, hi)
    return n.v + range_sum(n.l, lo, hi) + range_sum(n.r, lo, hi)
print(range_sum(root, 7, 15))`, 32, "7 + 10 + 15."),
    mc("M", "Search, insert and delete in a BST cost O(h). In the worst case h is…", ["O(log n)", "O(n)", "O(1)", "O(√n)"], 1, "Inserting sorted keys produces a linked list."),
    mc("H", "An AVL tree keeps the height difference of every node's subtrees at most…", ["0", "1", "2", "log n"], 1, "Rotations restore balance after updates."),
    mc("H", "Red-black trees guarantee height at most about…", ["log₂ n", "2·log₂(n + 1)", "n/2", "√n"], 1, "Black-height balance bounds the longest path to twice the shortest."),
    mc("M", "Validating a BST by checking only node.l.v < node.v < node.r.v fails because…", ["It's too slow", "A deeper descendant can violate an ancestor's bound", "It ignores leaves", "It needs sorting"], 1, "Pass (lo, hi) bounds down the recursion."),
    ms("H", "Which use BST properties?", ["Kth Smallest in a BST", "Validate BST", "Recover BST (two swapped nodes)", "Number of Islands", "Inorder Successor"], [0, 1, 2, 4], "Islands is grid DFS."),
    num("M", "How many structurally unique BSTs store keys 1..4?", 14, "Catalan(4) = 14."),
    num("H", "Inserting 1, 2, …, 100 in order into a plain BST gives height (counting nodes)…", 100, "A degenerate right chain."),
    txt("M", "Which Java class is a red-black-tree sorted map?", ["treemap", "TreeMap", "java.util.TreeMap"], "TreeMap (TreeSet for sets)."),
    txt("H", "Which C++ containers are typically implemented as red-black trees?", ["std::map", "map", "set", "std::set", "map and set"], "std::map and std::set."),
    cx("M", "What is the time complexity of in-order traversal?", `
def inorder(n, out):
    if n:
        inorder(n.l, out)
        out.append(n.v)
        inorder(n.r, out)`, ["n"], "Every node once."),
    ord("H", "Order the steps to delete a node with two children.", ["Find the node", "Find its in-order successor (leftmost in right subtree)", "Copy the successor's value into the node", "Delete the successor from the right subtree"], "The successor has at most one child, so its deletion is easy."),
    mc("H", "Recover BST (two nodes swapped) finds them during in-order traversal by…", ["Sorting", "Spotting the first and last places where prev.v > cur.v", "Counting nodes", "BFS"], 1, "Swap the two found values back."),
    mc("M", "The in-order successor of a node with a right child is…", ["Its parent", "The leftmost node of its right subtree", "Its left child", "The root"], 1, "Otherwise it's the nearest ancestor whose left subtree holds the node."),
    mc("H", "BST Iterator with O(h) memory and amortised O(1) next() keeps…", ["All values in a list", "A stack of the left spine from the current position", "A queue", "Parent pointers only"], 1, "Each node is pushed and popped once overall."),
    num("M", "A balanced BST with 1 000 000 keys needs about how many comparisons per search?", 20, "log₂(10⁶) ≈ 20."),
    mc("M", "Python has no built-in balanced BST; competitive programmers often use…", ["dict", "sortedcontainers.SortedList", "heapq", "set"], 1, "SortedList gives O(log n) inserts and index lookups."),
    mc("H", "Convert BST to Greater Tree (each node += sum of larger keys) uses…", ["In-order traversal", "Reverse in-order traversal with a running sum", "Level order", "Pre-order"], 1, "Right, node, left visits keys in descending order."),
    txt("M", "What is the BST ordering rule for a node's left subtree?", ["smaller", "all keys smaller", "less than", "keys less than the node"], "Every key in the left subtree is smaller."),
    trace("H", "What does this print?", `
class T:
    def __init__(self, v, l=None, r=None): self.v, self.l, self.r = v, l, r
root = T(4, T(2, T(1), T(3)), T(6))
prev, best = None, float("inf")
def go(n):
    global prev, best
    if not n: return
    go(n.l)
    if prev is not None: best = min(best, n.v - prev)
    prev = n.v
    go(n.r)
go(root)
print(best)`, 1, "Adjacent in-order values differ by at least 1."),
  ],

  heaps: [
    trace("M", "What does this print?", `
import heapq
h = [5, 1, 8, 3, 9, 2]
heapq.heapify(h)
print(heapq.heappop(h) * 10 + heapq.heappop(h))`, 12, "A min-heap pops 1 then 2."),
    trace("H", "What does this print?", `
import heapq
def kth_largest(a, k):
    h = []
    for x in a:
        heapq.heappush(h, x)
        if len(h) > k: heapq.heappop(h)
    return h[0]
print(kth_largest([3, 2, 3, 1, 2, 4, 5, 5, 6], 4))`, 4, "Sorted descending: 6, 5, 5, 4 → 4."),
    trace("H", "What does this print?", `
import heapq
class Median:
    def __init__(self): self.lo, self.hi = [], []
    def add(self, x):
        heapq.heappush(self.lo, -x)
        heapq.heappush(self.hi, -heapq.heappop(self.lo))
        if len(self.hi) > len(self.lo): heapq.heappush(self.lo, -heapq.heappop(self.hi))
    def median(self):
        return -self.lo[0] if len(self.lo) > len(self.hi) else (-self.lo[0] + self.hi[0]) / 2
m = Median()
for x in [5, 15, 1, 3, 8]: m.add(x)
print(m.median())`, 5, "Sorted 1, 3, 5, 8, 15 → 5."),
    trace("H", "What does this print?", `
import heapq
from collections import Counter
def least_interval(tasks, n):
    h = [-c for c in Counter(tasks).values()]
    heapq.heapify(h); time = 0
    while h:
        tmp = []
        for _ in range(n + 1):
            if h: tmp.append(heapq.heappop(h))
        for c in tmp:
            if c + 1: heapq.heappush(h, c + 1)
        time += n + 1 if h else len(tmp)
    return time
print(least_interval(list("AAABBB"), 2))`, 8, "A B idle A B idle A B."),
    trace("M", "What does this print?", `
import heapq
def last_stone(stones):
    h = [-s for s in stones]; heapq.heapify(h)
    while len(h) > 1:
        a, b = -heapq.heappop(h), -heapq.heappop(h)
        if a != b: heapq.heappush(h, -(a - b))
    return -h[0] if h else 0
print(last_stone([2, 7, 4, 1, 8, 1]))`, 1, "The LeetCode example ends with a stone of weight 1."),
    trace("H", "What does this print?", `
import heapq
def k_closest(points, k):
    return heapq.nsmallest(k, points, key=lambda p: p[0] ** 2 + p[1] ** 2)
r = k_closest([[3, 3], [5, -1], [-2, 4], [1, 1]], 2)
print(sum(x + y for x, y in r))`, 8, "Closest are (1,1) and (3,3): 2 + 6 = 8."),
    trace("H", "What does this print?", `
import heapq
def merge_k(lists):
    h = [(l[0], i, 0) for i, l in enumerate(lists) if l]
    heapq.heapify(h); out = []
    while h:
        v, i, j = heapq.heappop(h); out.append(v)
        if j + 1 < len(lists[i]): heapq.heappush(h, (lists[i][j + 1], i, j + 1))
    return out
print(merge_k([[1, 4, 5], [1, 3, 4], [2, 6]])[4])`, 4, "Merged: 1 1 2 3 4 4 5 6."),
    mc("M", "Building a heap from n elements with heapify costs…", ["O(n log n)", "O(n)", "O(log n)", "O(n²)"], 1, "Most nodes are near the bottom and sift down only a little."),
    mc("H", "Why does bottom-up heapify run in O(n)?", ["It skips nodes", "Σ (nodes at height h) × h = Σ n/2^(h+1) × h converges to O(n)", "It uses a cache", "It's actually O(n log n)"], 1, "The series Σ h/2^h is bounded by 2."),
    mc("M", "In an array heap, the children of index i (0-based) are…", ["i + 1 and i + 2", "2i + 1 and 2i + 2", "2i and 2i + 1", "i/2 and i/2 + 1"], 1, "The parent is (i − 1) // 2."),
    mc("H", "Python's heapq is a min-heap. For a max-heap of numbers you…", ["Use heapq.maxheap", "Push negated values", "Sort descending", "Reverse the list"], 1, "Or wrap objects with a reversed comparison."),
    ms("M", "Which problems are typically solved with heaps?", ["Top K Frequent Elements", "Merge K Sorted Lists", "Find Median from Data Stream", "Valid Parentheses", "Dijkstra's shortest paths"], [0, 1, 2, 4], "Brackets use a stack."),
    num("M", "A binary heap with 1 000 elements: max sift-down steps for one pop?", 9, "Height of a complete tree with 1000 nodes is ⌊log₂ 1000⌋ = 9."),
    num("H", "Top-k with a size-k min-heap over n = 10⁶ items and k = 1 024: about how many heap levels per operation?", 10, "log₂ 1024 = 10."),
    txt("M", "What is the heap property of a min-heap?", ["parent <= children", "each parent is no larger than its children", "parent less than or equal to children", "parent ≤ children"], "Every parent ≤ its children."),
    txt("H", "Which heap variant gives O(1) amortised decrease-key, improving Dijkstra's theoretical bound?", ["fibonacci heap", "a fibonacci heap", "fibonacci"], "Fibonacci heaps give O(E + V log V)."),
    cx("M", "What is the time complexity?", `
import heapq
def k_largest(a, k):
    h = []
    for x in a:
        heapq.heappush(h, x)
        if len(h) > k:
            heapq.heappop(h)
    return h`, ["n log k"], "n pushes and pops on a heap of size k."),
    ord("M", "Order the steps of heap push (sift-up).", ["Append the new element at the end", "Compare it with its parent", "Swap if it violates the heap property", "Repeat until it's in place or at the root"], "Bubble up from the last slot."),
    mc("H", "Heapsort is not stable and is rarely faster than quicksort in practice mainly because…", ["It's O(n²)", "Its memory access jumps around the array, hurting cache performance", "It uses extra memory", "It's recursive"], 1, "But it guarantees O(n log n) in O(1) extra space."),
    mc("M", "Top K Frequent Elements in O(n) uses…", ["A heap", "Bucket sort by frequency", "Sorting", "A BST"], 1, "Buckets indexed 1..n by count."),
    mc("H", "IPO (maximise capital with k projects) uses…", ["One heap", "A min-heap by capital to unlock projects and a max-heap by profit to choose", "Sorting only", "DP"], 1, "Greedy: always take the best affordable project."),
    num("M", "In a min-heap of 15 elements, the maximum can only be at a leaf. How many leaf positions are there?", 8, "Indices 7..14 have no children."),
    mc("M", "Peek (look at the top) of a binary heap is…", ["O(log n)", "O(1)", "O(n)", "O(n log n)"], 1, "It's index 0."),
    mc("H", "Removing an arbitrary element from a heap efficiently needs…", ["Nothing extra", "A position map (or lazy deletion with a 'deleted' set)", "Sorting", "A second heap only"], 1, "Lazy deletion skips stale tops when they surface."),
    txt("M", "Which Python function returns the k smallest items using a heap?", ["heapq.nsmallest", "nsmallest"], "heapq.nsmallest(k, iterable)."),
  ],

  tries: [
    trace("M", "What does this print?", `
class Trie:
    def __init__(self): self.root = {}
    def insert(self, w):
        n = self.root
        for ch in w: n = n.setdefault(ch, {})
        n["$"] = True
    def starts(self, p):
        n = self.root
        for ch in p:
            if ch not in n: return False
            n = n[ch]
        return True
t = Trie()
for w in ["apple", "app", "bat"]: t.insert(w)
print(int(t.starts("ap")) * 10 + int(t.starts("ba")) + int(t.starts("c")))`, 11, "'ap' and 'ba' are prefixes; 'c' isn't."),
    trace("H", "What does this print?", `
def count_nodes(words):
    root, nodes = {}, 0
    for w in words:
        n = root
        for ch in w:
            if ch not in n: n[ch] = {}; nodes += 1
            n = n[ch]
    return nodes
print(count_nodes(["car", "cart", "care", "cat", "dog"]))`, 9, "c-a-r-t-e-t + d-o-g: shared prefixes save nodes."),
    trace("H", "What does this print?", `
def max_xor(nums):
    root, best = {}, 0
    for x in nums:
        n = root
        for b in range(4, -1, -1):
            n = n.setdefault((x >> b) & 1, {})
    for x in nums:
        n, cur = root, 0
        for b in range(4, -1, -1):
            bit = (x >> b) & 1
            if 1 - bit in n: cur |= 1 << b; n = n[1 - bit]
            else: n = n[bit]
        best = max(best, cur)
    return best
print(max_xor([3, 10, 5, 25, 2, 8]))`, 28, "5 XOR 25 = 28."),
    trace("M", "What does this print?", `
def longest_common_prefix(words):
    root = {}
    for w in words:
        n = root
        for ch in w: n = n.setdefault(ch, {})
        n["$"] = {}
    n, length = root, 0
    while len(n) == 1 and "$" not in n:
        n = next(iter(n.values())); length += 1
    return length
print(longest_common_prefix(["flower", "flow", "flight"]))`, 2, "Common prefix 'fl'."),
    trace("H", "What does this print?", `
def search(root, word, i=0):
    if i == len(word): return "$" in root
    ch = word[i]
    if ch == ".":
        return any(search(child, word, i + 1) for k, child in root.items() if k != "$")
    return ch in root and search(root[ch], word, i + 1)
root = {}
for w in ["bad", "dad", "mad"]:
    n = root
    for ch in w: n = n.setdefault(ch, {})
    n["$"] = {}
print(int(search(root, ".ad")) + int(search(root, "b..")) + int(search(root, "pad")))`, 2, "'.ad' and 'b..' match; 'pad' doesn't."),
    trace("M", "What does this print?", `
def replace_words(roots, sentence):
    trie = {}
    for r in roots:
        n = trie
        for ch in r: n = n.setdefault(ch, {})
        n["$"] = r
    out = []
    for w in sentence.split():
        n, rep = trie, w
        for ch in w:
            if "$" in n or ch not in n: break
            n = n[ch]
        if "$" in n: rep = n["$"]
        out.append(rep)
    return " ".join(out)
print(len(replace_words(["cat", "bat", "rat"], "the cattle was rattled by the battery")))`, 26, "'the cat was rat by the bat' has 26 characters."),
    mc("M", "Insert and search in a trie cost O(L) where L is…", ["The number of words", "The length of the word", "The alphabet size", "log n"], 1, "Independent of how many words are stored."),
    mc("H", "Compared with a hash set of words, a trie's main advantage is…", ["Less memory always", "Prefix queries (startsWith, autocomplete) without scanning every word", "Faster exact lookup always", "No collisions"], 1, "Exact lookups are similar; prefix operations are where tries win."),
    mc("H", "A radix (compressed) trie saves memory by…", ["Hashing characters", "Merging chains of single-child nodes into one edge labelled with a string", "Storing only leaves", "Using arrays"], 1, "Patricia tries are a binary variant."),
    mc("M", "A trie node with a 26-slot array versus a hash map of children: the array is…", ["Slower but smaller", "Faster to index but wastes memory on sparse nodes", "Identical", "Only for numbers"], 1, "Maps suit large or sparse alphabets."),
    ms("M", "Which problems are naturally solved with tries?", ["Implement Trie", "Word Search II", "Maximum XOR of Two Numbers", "Longest Increasing Subsequence", "Design Search Autocomplete System"], [0, 1, 2, 4], "LIS uses DP/patience sorting."),
    num("M", "Inserting 'tea', 'ten', 'to' into an empty trie creates how many nodes (excluding root)?", 5, "t, e, a, n, o."),
    num("H", "Maximum XOR with 32-bit integers: how many trie levels does each insert traverse?", 32, "One level per bit."),
    txt("M", "What marks that a trie path forms a complete word, not just a prefix?", ["end of word flag", "is_end", "isEnd", "end marker", "terminal flag", "a terminal marker"], "An end-of-word flag on the node."),
    txt("H", "Which trie-based automaton matches many patterns in one pass over the text?", ["aho-corasick", "aho corasick", "Aho-Corasick"], "Aho–Corasick adds failure links to a trie."),
    cx("M", "What is the time complexity of inserting all words (total characters S)?", `
def build(words):
    root = {}
    for w in words:
        n = root
        for ch in w:
            n = n.setdefault(ch, {})
        n["$"] = True
    return root`, ["S", "s"], "One step per character overall."),
    ord("M", "Order the steps to delete a word from a trie.", ["Walk down to the word's last node", "Clear its end-of-word flag", "Walking back up, remove nodes that have no children and no flag", "Stop at the first node still needed"], "Prune only nodes that no other word uses."),
    mc("H", "Autocomplete returning the top 3 suggestions per prefix is fastest when each node stores…", ["Nothing extra", "A precomputed list of its top suggestions", "Its depth", "Its parent"], 1, "Trades memory for O(L) queries."),
    mc("M", "Word Search II removes a word from the trie once found because…", ["To avoid duplicates and prune empty branches", "It's required by Python", "To save time on inserts", "Words can only appear once"], 0, "Pruning keeps later DFS calls short."),
    num("H", "A trie of all n = 1 000 words of length 10 with no shared prefixes has how many nodes (excluding root)?", 10000, "No sharing: 1000 × 10."),
    mc("H", "Palindrome Pairs uses a trie of reversed words to…", ["Sort words", "Find words whose reverse completes the current word into a palindrome", "Count characters", "Remove duplicates"], 1, "Each split point checks the trie in O(L)."),
    mc("M", "Can a trie store integers?", ["No", "Yes, digit by digit or bit by bit (a binary trie)", "Only negatives", "Only primes"], 1, "Binary tries power XOR problems."),
    txt("M", "What is the root node of a trie labelled with?", ["nothing", "empty string", "the empty string", "empty"], "It represents the empty prefix."),
    mc("H", "Suffix tries of a string of length n can need O(n²) nodes; the linear-size alternative is…", ["A radix tree only", "A suffix tree (or suffix array)", "A heap", "A hash map"], 1, "Ukkonen builds a suffix tree in O(n)."),
    mc("M", "Counting words with a given prefix in O(L) needs each node to store…", ["Its depth", "How many words pass through it", "Its children's letters only", "A timestamp"], 1, "Increment the counter on every node during insert."),
    num("M", "Words 'a', 'ab', 'abc': how many end-of-word flags are set?", 3, "Each word sets one flag."),
    mc("H", "Stream of Characters (does any word end at the latest letter?) is solved by…", ["A trie of words inserted in reverse, walking backwards over recent letters", "Hashing every suffix", "Sorting", "KMP per word"], 0, "Search only as far back as the longest word."),
    txt("H", "What is a trie also sometimes called?", ["prefix tree", "a prefix tree", "digital tree"], "A prefix tree."),
  ],

  "graph-representations": [
    trace("M", "What does this print?", `
from collections import defaultdict
edges = [(0, 1), (0, 2), (1, 2), (2, 3)]
adj = defaultdict(list)
for a, b in edges:
    adj[a].append(b); adj[b].append(a)
print(max(len(v) for v in adj.values()))`, 3, "Node 2 touches 0, 1 and 3."),
    trace("M", "What does this print?", `
n = 4
edges = [(0, 1), (1, 2), (2, 3), (3, 0), (0, 2)]
m = [[0] * n for _ in range(n)]
for a, b in edges:
    m[a][b] = m[b][a] = 1
print(sum(map(sum, m)))`, 10, "Each undirected edge sets two cells: 2 × 5."),
    trace("H", "What does this print?", `
edges = [(0, 1), (1, 2), (2, 0), (2, 3)]
indeg = [0] * 4
for a, b in edges: indeg[b] += 1
print(sum(indeg) * 10 + max(indeg))`, 41, "Every directed edge adds one in-degree: total 4, and each node has exactly 1."),
    trace("H", "What does this print?", `
grid = ["#.#",
        "...",
        "#.."]
R, C = 3, 3
edges = 0
for r in range(R):
    for c in range(C):
        if grid[r][c] == ".":
            for dr, dc in ((1, 0), (0, 1)):
                nr, nc = r + dr, c + dc
                if nr < R and nc < C and grid[nr][nc] == ".": edges += 1
print(edges)`, 6, "Count right and down links between open cells."),
    mc("M", "Adjacency list memory for a graph with V vertices and E edges?", ["O(V²)", "O(V + E)", "O(E²)", "O(V log E)"], 1, "Matrices need O(V²)."),
    mc("M", "Which representation answers 'is there an edge u–v?' in O(1)?", ["Adjacency list", "Adjacency matrix", "Edge list", "Incidence list"], 1, "A matrix lookup; a list scan takes O(deg)."),
    mc("H", "A graph with 10⁵ vertices and 2 × 10⁵ edges should be stored as…", ["An adjacency matrix", "An adjacency list", "Either; same cost", "A heap"], 1, "A matrix would need 10¹⁰ cells."),
    mc("H", "Kruskal's algorithm most naturally uses which representation?", ["Adjacency matrix", "Edge list sorted by weight", "Adjacency list", "Trie"], 1, "It processes edges globally by weight."),
    ms("M", "Which are implicit graphs (neighbours computed on the fly)?", ["A grid maze", "Word Ladder words differing by one letter", "Lock combinations (Open the Lock)", "An adjacency matrix"], [0, 1, 2], "A matrix is explicit."),
    num("M", "A simple undirected graph on 10 vertices has at most how many edges?", 45, "C(10, 2)."),
    num("H", "In any undirected graph the sum of degrees is 2E. If E = 17, the degree sum is?", 34, "Handshake lemma."),
    num("M", "A directed graph on 6 vertices (no self-loops) has at most how many edges?", 30, "6 × 5."),
    txt("M", "A graph where E is close to V² is called…", ["dense", "a dense graph", "dense graph"], "Dense; sparse graphs have E ≈ V."),
    txt("H", "What is a connected acyclic undirected graph called?", ["tree", "a tree"], "A tree with V − 1 edges."),
    cx("M", "What is the time complexity of building the adjacency list?", `
def build(n, edges):
    adj = [[] for _ in range(n)]
    for a, b in edges:
        adj[a].append(b)
        adj[b].append(a)
    return adj`, ["V + E", "n + e", "v + e", "n + E"], "One slot per vertex, one append per edge endpoint."),
    ord("M", "Order the steps to convert a grid into graph terms.", ["Treat each cell as a vertex", "Define which cells are passable", "Define neighbours (4- or 8-directional)", "Run BFS/DFS on the implicit graph"], "Cells, filter, neighbours, traverse."),
    mc("H", "Compressed Sparse Row (CSR) stores a graph as…", ["A matrix", "An offsets array plus one flat neighbours array", "A hash map", "A linked list"], 1, "Cache-friendly and compact for static graphs."),
    mc("M", "A bipartite graph is one whose vertices split into two sets with…", ["No edges", "Edges only between the sets", "Equal sizes", "Weighted edges"], 1, "Equivalent to having no odd cycle."),
    mc("H", "Clone Graph uses a hash map from original node to copy because…", ["To sort nodes", "Cycles would cause infinite copying without remembering visited nodes", "It's faster than lists", "Nodes have no ids"], 1, "The map doubles as the visited set."),
    num("H", "A tree with 50 vertices has how many edges?", 49, "V − 1."),
    mc("M", "Which is a DAG?", ["A directed graph with no directed cycle", "Any tree with undirected edges", "A complete graph", "A graph with weights"], 0, "Directed acyclic graph."),
    txt("M", "The number of edges at a vertex is its…", ["degree", "the degree"], "In a directed graph: in-degree and out-degree."),
    mc("H", "For Dijkstra on a dense graph with V = 2 000, an O(V²) array version vs a heap O(E log V): which wins?", ["The heap", "The O(V²) array version, since E ≈ V² makes E log V larger", "Same", "Neither works"], 1, "4·10⁶ vs ~4·10⁶·11."),
    mc("M", "A self-loop is…", ["An edge from a vertex to itself", "A cycle of length 2", "A disconnected vertex", "A bridge"], 0, "Simple graphs exclude them."),
    num("M", "A complete graph K₅ has how many edges?", 10, "C(5, 2)."),
    mc("H", "Is Graph Bipartite is checked by…", ["Sorting", "2-colouring with BFS/DFS and failing on a same-coloured edge", "Union-find of all edges", "Dijkstra"], 1, "Union-find also works by uniting each node's neighbours."),
  ],

  bfs: [
    trace("M", "What does this print?", `
from collections import deque
grid = ["..#.",
        ".#..",
        "....",
        "#.#."]
R, C = 4, 4
dist = {(0, 0): 0}
q = deque([(0, 0)])
while q:
    r, c = q.popleft()
    for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nr, nc = r + dr, c + dc
        if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] == "." and (nr, nc) not in dist:
            dist[(nr, nc)] = dist[(r, c)] + 1; q.append((nr, nc))
print(dist[(3, 3)])`, 6, "Shortest path from the top-left to bottom-right takes 6 steps."),
    trace("H", "What does this print?", `
from collections import deque
def oranges(g):
    R, C = len(g), len(g[0])
    q = deque((r, c) for r in range(R) for c in range(C) if g[r][c] == 2)
    fresh = sum(row.count(1) for row in g); t = 0
    while q and fresh:
        for _ in range(len(q)):
            r, c = q.popleft()
            for nr, nc in ((r+1,c),(r-1,c),(r,c+1),(r,c-1)):
                if 0 <= nr < R and 0 <= nc < C and g[nr][nc] == 1:
                    g[nr][nc] = 2; fresh -= 1; q.append((nr, nc))
        t += 1
    return -1 if fresh else t
print(oranges([[2, 1, 1], [1, 1, 0], [0, 1, 1]]))`, 4, "Multi-source BFS: 4 minutes."),
    trace("H", "What does this print?", `
from collections import deque
def ladder(begin, end, words):
    words = set(words); q = deque([(begin, 1)]); seen = {begin}
    while q:
        w, d = q.popleft()
        if w == end: return d
        for i in range(len(w)):
            for ch in "abcdefghijklmnopqrstuvwxyz":
                nw = w[:i] + ch + w[i+1:]
                if nw in words and nw not in seen: seen.add(nw); q.append((nw, d + 1))
    return 0
print(ladder("hit", "cog", ["hot", "dot", "dog", "lot", "log", "cog"]))`, 5, "hit → hot → dot → dog → cog."),
    trace("H", "What does this print?", `
from collections import deque
def open_lock(deadends, target):
    dead = set(deadends)
    if "0000" in dead: return -1
    q, seen = deque([("0000", 0)]), {"0000"}
    while q:
        s, d = q.popleft()
        if s == target: return d
        for i in range(4):
            for k in (1, -1):
                t = s[:i] + str((int(s[i]) + k) % 10) + s[i+1:]
                if t not in seen and t not in dead: seen.add(t); q.append((t, d + 1))
    return -1
print(open_lock(["0201", "0101", "0102", "1212", "2002"], "0202"))`, 6, "The LeetCode example needs 6 turns."),
    trace("M", "What does this print?", `
from collections import deque
def min_depth(tree):
    q = deque([(0, 1)])
    while q:
        i, d = q.popleft()
        kids = [k for k in (2 * i + 1, 2 * i + 2) if k < len(tree) and tree[k] is not None]
        if not kids: return d
        q.extend((k, d + 1) for k in kids)
print(min_depth([3, 9, 20, None, None, 15, 7]))`, 2, "Leaf 9 is at depth 2."),
    trace("H", "What does this print?", `
from collections import deque
def shortest_bridge_like(g):
    R, C = len(g), len(g[0])
    q = deque(); dist = [[-1] * C for _ in range(R)]
    for r in range(R):
        for c in range(C):
            if g[r][c] == 0: dist[r][c] = 0; q.append((r, c))
    while q:
        r, c = q.popleft()
        for nr, nc in ((r+1,c),(r-1,c),(r,c+1),(r,c-1)):
            if 0 <= nr < R and 0 <= nc < C and dist[nr][nc] < 0:
                dist[nr][nc] = dist[r][c] + 1; q.append((nr, nc))
    return max(map(max, dist))
print(shortest_bridge_like([[0, 1, 1], [1, 1, 1], [1, 1, 1]]))`, 4, "The far corner is 4 steps from the only 0 (01 Matrix)."),
    mc("M", "Why does BFS find shortest paths in unweighted graphs?", ["It visits nodes in order of distance from the source", "It uses a heap", "It's greedy", "It visits each edge twice"], 0, "Level by level."),
    mc("H", "Mark nodes visited when they're ENQUEUED, not dequeued, because…", ["It's required by Python", "Otherwise a node can be enqueued many times, blowing up time and memory", "It finds longer paths", "It changes the answer"], 1, "Duplicates still give right answers but waste work."),
    mc("H", "0-1 BFS (edge weights 0 or 1) uses a deque and…", ["Pushes 0-weight neighbours to the front, 1-weight to the back", "Sorts edges", "Uses a heap", "Ignores 0 edges"], 0, "O(V + E) instead of Dijkstra's log factor."),
    ms("M", "Which are BFS problems?", ["Rotting Oranges", "Word Ladder", "01 Matrix", "Course Schedule ordering by DFS post-order", "Shortest Path in Binary Matrix"], [0, 1, 2, 4], "Post-order DFS is a different technique."),
    num("M", "BFS on a 1000 × 1000 grid visits at most how many cells?", 1000000, "Each cell once."),
    num("H", "Bidirectional BFS with branching factor 10 and distance 6 explores about 2 × 10³ nodes instead of 10^k. What is k?", 6, "Each side only goes half way."),
    txt("M", "Starting BFS from several sources at once is called…", ["multi-source bfs", "multi source bfs", "multisource bfs", "multi-source BFS"], "Seed the queue with every source at distance 0."),
    cx("M", "What is the time complexity on a graph with V vertices and E edges?", `
from collections import deque
def bfs(adj, s):
    seen, q = {s}, deque([s])
    while q:
        u = q.popleft()
        for v in adj[u]:
            if v not in seen:
                seen.add(v)
                q.append(v)
    return seen`, ["V + E", "v + e"], "Each vertex and edge handled once."),
    ord("M", "Order the BFS steps for a shortest path.", ["Push the source with distance 0 and mark it", "Pop the front of the queue", "For each unvisited neighbour: mark, set distance + 1, push", "Repeat until the queue is empty or the target is popped"], "Classic layered BFS."),
    mc("H", "Shortest Path in a Grid with Obstacles Elimination (k removals) makes the BFS state…", ["(row, col)", "(row, col, removals left)", "(row, col, time)", "(distance)"], 1, "State expansion turns constraints into graph nodes."),
    mc("M", "Shortest Path in Binary Matrix allows how many move directions?", ["4", "8", "2", "6"], 1, "Diagonals count."),
    mc("H", "Bus Routes BFS is fastest when nodes are…", ["Bus stops", "Routes (buses), connected when they share a stop", "Edges", "Times"], 1, "Counting buses taken; each route visited once."),
    num("M", "Word Ladder with word length 5: neighbours generated per word (lowercase)?", 125, "5 positions × 25 other letters."),
    mc("M", "BFS memory in the worst case is dominated by…", ["Recursion depth", "The size of the frontier (queue)", "The answer", "Edges only"], 1, "Wide graphs have big frontiers."),
    txt("H", "Which search finds the shortest path by trying increasing depth limits with DFS?", ["iterative deepening", "iddfs", "iterative deepening dfs", "iterative deepening depth-first search"], "IDDFS uses DFS memory with BFS optimality."),
    mc("H", "Snakes and Ladders BFS treats each square as a node; the tricky part is…", ["Weights", "Converting the boustrophedon (zig-zag) numbering to row and column", "Cycles", "Negative edges"], 1, "Row parity flips the column order."),
    num("H", "A full binary tree's BFS queue on its last level of 2¹⁹ nodes holds at most about how many entries?", 524288, "The widest level: 2¹⁹."),
  ],

  dfs: [
    trace("M", "What does this print?", `
def islands(g):
    R, C = len(g), len(g[0]); count = 0
    def sink(r, c):
        if 0 <= r < R and 0 <= c < C and g[r][c] == "1":
            g[r][c] = "0"
            sink(r+1, c); sink(r-1, c); sink(r, c+1); sink(r, c-1)
    for r in range(R):
        for c in range(C):
            if g[r][c] == "1": count += 1; sink(r, c)
    return count
print(islands([list("11000"), list("11000"), list("00100"), list("00011")]))`, 3, "Three separate islands."),
    trace("H", "What does this print?", `
def max_area(g):
    R, C = len(g), len(g[0])
    def area(r, c):
        if not (0 <= r < R and 0 <= c < C) or g[r][c] != 1: return 0
        g[r][c] = 0
        return 1 + area(r+1, c) + area(r-1, c) + area(r, c+1) + area(r, c-1)
    return max(area(r, c) for r in range(R) for c in range(C))
print(max_area([[1,1,0,0],[1,0,0,1],[0,1,1,1],[0,0,1,0]]))`, 5, "The right-hand island has 5 cells."),
    trace("H", "What does this print?", `
def has_cycle(n, edges):
    adj = [[] for _ in range(n)]
    for a, b in edges: adj[a].append(b)
    color = [0] * n
    def dfs(u):
        color[u] = 1
        for v in adj[u]:
            if color[v] == 1 or (color[v] == 0 and dfs(v)): return True
        color[u] = 2
        return False
    return any(color[u] == 0 and dfs(u) for u in range(n))
print(int(has_cycle(4, [(0, 1), (1, 2), (2, 3)])) * 10 + int(has_cycle(3, [(0, 1), (1, 2), (2, 0)])))`, 1, "Only the second graph has a directed cycle."),
    trace("H", "What does this print?", `
def surrounded(b):
    R, C = len(b), len(b[0])
    def mark(r, c):
        if 0 <= r < R and 0 <= c < C and b[r][c] == "O":
            b[r][c] = "S"
            mark(r+1, c); mark(r-1, c); mark(r, c+1); mark(r, c-1)
    for r in range(R):
        for c in range(C):
            if r in (0, R-1) or c in (0, C-1): mark(r, c)
    return sum(row.count("O") for row in b)
print(surrounded([list("XXXX"), list("XOOX"), list("XXOX"), list("XOXX")]))`, 3, "Three O's are fully surrounded; the border one is safe."),
    trace("M", "What does this print?", `
def components(n, edges):
    adj = [[] for _ in range(n)]
    for a, b in edges: adj[a].append(b); adj[b].append(a)
    seen, count = set(), 0
    for s in range(n):
        if s in seen: continue
        count += 1; st = [s]; seen.add(s)
        while st:
            u = st.pop()
            for v in adj[u]:
                if v not in seen: seen.add(v); st.append(v)
    return count
print(components(7, [(0, 1), (1, 2), (3, 4), (5, 5)]))`, 4, "{0,1,2}, {3,4}, {5}, {6}."),
    trace("H", "What does this print?", `
def pacific_atlantic(h):
    R, C = len(h), len(h[0])
    def reach(starts):
        seen, st = set(starts), list(starts)
        while st:
            r, c = st.pop()
            for nr, nc in ((r+1,c),(r-1,c),(r,c+1),(r,c-1)):
                if 0 <= nr < R and 0 <= nc < C and (nr, nc) not in seen and h[nr][nc] >= h[r][c]:
                    seen.add((nr, nc)); st.append((nr, nc))
        return seen
    p = reach([(0, c) for c in range(C)] + [(r, 0) for r in range(R)])
    a = reach([(R-1, c) for c in range(C)] + [(r, C-1) for r in range(R)])
    return len(p & a)
print(pacific_atlantic([[1, 2, 2, 3, 5], [3, 2, 3, 4, 4], [2, 4, 5, 3, 1], [6, 7, 1, 4, 5], [5, 1, 1, 2, 4]]))`, 7, "The LeetCode example has 7 cells reaching both oceans."),
    mc("M", "DFS uses which structure, implicitly or explicitly?", ["Queue", "Stack", "Heap", "Deque only"], 1, "Recursion uses the call stack."),
    mc("H", "Three-colour DFS (white/grey/black) detects a directed cycle when it meets…", ["A white node", "A grey node (on the current path)", "A black node", "Any visited node"], 1, "Black nodes are finished and safe; grey means a back edge."),
    mc("H", "In an undirected graph, a visited neighbour that is NOT the parent means…", ["Nothing", "A cycle", "A bridge", "Bipartite"], 1, "Ignore only the edge back to the parent."),
    ms("M", "Which tasks fit DFS well?", ["Counting connected components", "Detecting cycles", "Topological sort (post-order)", "Shortest path in an unweighted graph", "Finding bridges (Tarjan)"], [0, 1, 2, 4], "Unweighted shortest paths need BFS."),
    num("M", "DFS on a 500 × 500 grid that is all land recursing 4 ways can reach what depth?", 250000, "A snaking path can visit every cell before returning."),
    num("H", "Python's default recursion limit is about…", 1000, "sys.getrecursionlimit() is 1000 by default."),
    txt("M", "Name the grid technique of overwriting visited land with water.", ["flood fill", "sinking", "flood-fill"], "Flood fill."),
    txt("H", "Which algorithm finds strongly connected components with one DFS and low-link values?", ["tarjan", "tarjan's algorithm", "tarjans", "Tarjan's"], "Tarjan's (Kosaraju uses two passes)."),
    cx("M", "What is the time complexity on an R × C grid?", `
def count(g):
    R, C = len(g), len(g[0])
    def sink(r, c):
        if 0 <= r < R and 0 <= c < C and g[r][c] == 1:
            g[r][c] = 0
            sink(r+1, c); sink(r-1, c); sink(r, c+1); sink(r, c-1)
    n = 0
    for r in range(R):
        for c in range(C):
            if g[r][c] == 1:
                n += 1
                sink(r, c)
    return n`, ["R * C", "r*c", "R*C", "rc", "m*n", "mn"], "Each cell sunk once."),
    ord("H", "Order the steps for 'Surrounded Regions'.", ["DFS from every border 'O', marking it safe", "Flip all remaining 'O' to 'X'", "Flip safe marks back to 'O'", "Return the board"], "Work from the border inward."),
    mc("M", "Pacific Atlantic Water Flow searches from the oceans inward because…", ["It's required", "Reverse search avoids one DFS per cell: O(RC) instead of O((RC)²)", "Water flows uphill", "Fewer edges"], 1, "Climb up from each ocean once."),
    mc("H", "An iterative DFS that pushes all neighbours at once differs from recursive DFS in…", ["Correctness", "Visit order (neighbours are popped in reverse)", "Time complexity", "Nothing"], 1, "Reverse the neighbour list to match recursive order."),
    mc("M", "Number of Provinces from an adjacency matrix with n cities costs…", ["O(n)", "O(n²)", "O(n log n)", "O(n³)"], 1, "Every cell of the matrix is read."),
    num("H", "Tree DFS on a skewed (linked-list shaped) tree of 10⁵ nodes needs a stack depth of…", 100000, "The depth equals the number of nodes."),
    mc("H", "Critical Connections (bridges) uses low-link: edge (u, v) is a bridge when…", ["low[v] ≤ disc[u]", "low[v] > disc[u]", "disc[v] < disc[u]", "low[u] == low[v]"], 1, "v's subtree can't reach u or above without that edge."),
    txt("M", "DFS that processes a node after its children is called which order?", ["post-order", "postorder", "post order"], "Post-order."),
    mc("M", "Making Sudoku-like or Word-Search-like DFS restore state after recursion is needed because…", ["Recursion fails otherwise", "Other branches need the board as it was before this branch", "Python requires it", "It's faster"], 1, "That's backtracking on top of DFS."),
    num("M", "A grid with 3 islands of sizes 4, 2 and 7: what does Max Area of Island return?", 7, "The largest island."),
    mc("H", "Keys and Rooms (can you visit every room?) is…", ["Shortest path", "Reachability: DFS/BFS from room 0 and compare visited count with n", "Topological sort", "MST"], 1, "One traversal suffices."),
    mc("M", "Clone Graph with DFS creates each copy…", ["After visiting neighbours", "Before recursing, storing it in the map so cycles find it", "At the end", "Only for leaves"], 1, "Register the copy first to stop infinite loops."),
    txt("H", "What is an edge to an ancestor on the current DFS path called?", ["back edge", "a back edge", "backedge"], "Back edges signal cycles."),
    num("H", "Find Eventual Safe States on a graph where nodes 0 → 1 → 0 and 2 → 3 (3 terminal): how many safe nodes?", 2, "2 and 3 are safe; 0 and 1 are in a cycle."),
  ],
};
