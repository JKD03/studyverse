import { externalProblems, problemsFor, type ProblemDef } from "./types";

// Third wave: problems from widely used interview sheets (GeeksforGeeks' Top 100, NeetCode 150,
// Striver's SDE sheet) that weren't in the library yet, weighted towards hard problems so
// finishing a topic takes real work. Titles, links, metadata and original hints only.
export const sheetProblems: ProblemDef[] = [
  ...problemsFor("arrays-strings", [
    ["transpose-matrix", "Transpose Matrix", "E", "matrix indexing", 15, "foundation", "Output cell (j, i) takes input cell (i, j); the result is cols × rows."],
  ]),
  ...problemsFor("hashing", [
    ["detect-squares", "Detect Squares", "M", "counting points", 25, "pattern", "For a query point, try every stored point on the same diagonal as the opposite corner and multiply the counts of the other two corners."],
    ["longest-duplicate-substring", "Longest Duplicate Substring", "H", "binary search + rolling hash", 45, "advanced", "If a duplicate of length L exists, one of length L − 1 does too: binary search L and check with a rolling hash."],
  ]),
  ...problemsFor("sliding-window", [
    ["substring-with-concatenation-of-all-words", "Substring with Concatenation of All Words", "H", "word-sized windows", 45, "advanced", "Run one window per offset in [0, wordLength), moving a whole word at a time and comparing word counts."],
  ]),
  ...problemsFor("prefix-sums", [
    ["number-of-submatrices-that-sum-to-target", "Number of Submatrices That Sum to Target", "H", "2D → 1D reduction", 45, "advanced", "Fix a pair of rows, compress columns into sums, then run the subarray-sum-equals-k trick: O(R² · C)."],
    ["count-of-range-sum", "Count of Range Sum", "H", "merge sort on prefixes", 45, "advanced", "Count pairs of prefix sums with lower ≤ P[j] − P[i] ≤ upper during merge sort's merge step."],
  ]),
  ...problemsFor("binary-search", [
    ["kth-missing-positive-number", "Kth Missing Positive Number", "E", "count missing before i", 15, "core", "Before index i, a[i] − (i + 1) numbers are missing. Binary search the first index where that reaches k."],
  ]),
  ...problemsFor("search-on-answer", [
    ["kth-smallest-number-in-multiplication-table", "Kth Smallest Number in Multiplication Table", "H", "count ≤ x", 45, "advanced", "Row i contributes min(x // i, n) values ≤ x; binary search the smallest x with count ≥ k."],
  ]),
  ...problemsFor("linked-lists", [
    ["lfu-cache", "LFU Cache", "H", "frequency buckets", 45, "advanced", "Key → node, frequency → ordered list of nodes, and the current minimum frequency make every operation O(1)."],
  ]),
  ...problemsFor("stacks-queues", [
    ["basic-calculator-ii", "Basic Calculator II", "M", "operator precedence", 25, "pattern", "Apply * and / immediately to the last pushed term; push + and − terms; sum the stack at the end."],
  ]),
  ...problemsFor("monotonic", [
    ["longest-continuous-subarray-with-absolute-diff-less-than-or-equal-to-limit", "Longest Continuous Subarray With Absolute Diff ≤ Limit", "M", "two monotonic deques", 25, "pattern", "Keep a decreasing deque for the window max and an increasing one for the min; shrink while max − min > limit."],
    ["sum-of-subarray-ranges", "Sum of Subarray Ranges", "M", "contribution technique", 25, "pattern", "Sum of maxima minus sum of minima over all subarrays; each comes from previous/next greater or smaller elements."],
    ["shortest-subarray-with-sum-at-least-k", "Shortest Subarray with Sum at Least K", "H", "monotonic deque on prefixes", 45, "advanced", "Negatives break the sliding window. Keep prefix-sum indices increasing in a deque and pop from the front while the sum condition holds."],
  ]),
  ...problemsFor("backtracking", [
    ["n-queens-ii", "N-Queens II", "H", "column/diagonal sets", 45, "advanced", "Same as N-Queens but count: track columns, r − c and r + c diagonals (bitmasks make it fast)."],
    ["expression-add-operators", "Expression Add Operators", "H", "backtracking with last operand", 45, "advanced", "Carry the running value and the last multiplied term so '*' can undo and redo precedence; no leading zeros."],
    ["remove-invalid-parentheses", "Remove Invalid Parentheses", "H", "BFS/backtracking with counts", 45, "advanced", "Count the minimum ')' and '(' to remove first, then backtrack removing exactly those, skipping duplicates."],
  ]),
  ...problemsFor("trees", [
    ["maximum-width-of-binary-tree", "Maximum Width of Binary Tree", "M", "BFS with heap indices", 25, "pattern", "Number nodes like a heap (2i, 2i + 1); width of a level is last − first + 1. Re-base indices per level to avoid overflow."],
    ["populating-next-right-pointers-in-each-node", "Populating Next Right Pointers in Each Node", "M", "level linking", 25, "core", "Use the already-linked level above to wire the level below, giving O(1) extra space."],
    ["binary-tree-cameras", "Binary Tree Cameras", "H", "greedy tree DP", 45, "advanced", "Each node reports: not covered, covered without a camera, or has a camera. Place cameras at parents of uncovered leaves."],
    ["sum-of-distances-in-tree", "Sum of Distances in Tree", "H", "rerooting DP", 45, "advanced", "Compute subtree sizes and the root's answer, then ans[child] = ans[parent] − size[child] + (n − size[child])."],
  ]),
  ...problemsFor("bst", [
    ["construct-binary-search-tree-from-preorder-traversal", "Construct BST from Preorder Traversal", "M", "bounds recursion", 25, "pattern", "Consume preorder values while they fit the (low, high) bounds of the current subtree: O(n)."],
    ["maximum-sum-bst-in-binary-tree", "Maximum Sum BST in Binary Tree", "H", "postorder summaries", 45, "advanced", "Each subtree returns (is BST, min, max, sum); combine at the parent and track the best BST sum."],
  ]),
  ...problemsFor("heaps", [
    ["sliding-window-median", "Sliding Window Median", "H", "two heaps + lazy delete", 45, "advanced", "Keep low/high heaps balanced; remove outgoing values lazily with a delayed-deletion map."],
  ]),
  ...problemsFor("tries", [
    ["maximum-xor-with-an-element-from-array", "Maximum XOR With an Element From Array", "H", "offline queries + binary trie", 45, "advanced", "Sort queries by limit and insert numbers ≤ limit into the trie before answering each one."],
    ["concatenated-words", "Concatenated Words", "H", "trie + word-break DP", 45, "advanced", "Sort by length; a word is concatenated if word-break succeeds using shorter words already in the trie."],
  ]),
  ...problemsFor("greedy", [
    ["course-schedule-iii", "Course Schedule III", "H", "deadline + max-heap", 45, "advanced", "Sort by deadline; take each course and, when over time, drop the longest course taken so far."],
    ["maximum-swap", "Maximum Swap", "M", "last occurrence", 25, "core", "For each digit from the left, swap with the largest later digit (its last occurrence) if it is bigger."],
    ["patching-array", "Patching Array", "H", "reachable prefix", 45, "advanced", "If all sums below miss are reachable and the next number is > miss, patch with miss and double the reach."],
  ]),
  ...problemsFor("dp-1d", [
    ["integer-break", "Integer Break", "M", "split DP / math", 25, "core", "dp[i] = max over j of max(j, dp[j]) · max(i − j, dp[i − j]); or use as many 3s as possible."],
    ["maximum-profit-in-job-scheduling", "Maximum Profit in Job Scheduling", "H", "weighted intervals", 45, "advanced", "Sort by end; dp[i] = max(dp[i − 1], profit[i] + dp[last job ending ≤ start[i]]) with binary search."],
    ["stone-game-iii", "Stone Game III", "H", "minimax suffix DP", 45, "advanced", "dp[i] = best score difference the player to move can get from i: try taking 1, 2 or 3 stones."],
  ]),
  ...problemsFor("dp-2d", [
    ["number-of-dice-rolls-with-target-sum", "Number of Dice Rolls With Target Sum", "M", "counting DP", 25, "pattern", "dp[d][s] = sum of dp[d − 1][s − face] over faces 1..k."],
    ["minimum-falling-path-sum", "Minimum Falling Path Sum", "M", "grid DP", 25, "core", "Each cell adds the minimum of the three cells above it; answer is the min of the last row."],
    ["dungeon-game", "Dungeon Game", "H", "reverse grid DP", 45, "advanced", "Fill from the bottom-right: the health needed at a cell depends on what's ahead, not behind."],
  ]),
  ...problemsFor("dp-advanced", [
    ["super-egg-drop", "Super Egg Drop", "H", "DP on moves", 45, "advanced", "Flip the question: with m moves and k eggs you can cover f(m, k) = f(m − 1, k − 1) + f(m − 1, k) + 1 floors."],
    ["cherry-pickup-ii", "Cherry Pickup II", "H", "two-walker DP", 45, "advanced", "State (row, col1, col2): both robots move down together; count a shared cell once."],
    ["number-of-ways-of-cutting-a-pizza", "Number of Ways of Cutting a Pizza", "H", "DP + 2D suffix sums", 45, "advanced", "State (row, col, pieces left); a cut is valid only if the removed part has an apple (suffix sums check it in O(1))."],
    ["count-different-palindromic-subsequences", "Count Different Palindromic Subsequences", "H", "interval DP with dedup", 45, "advanced", "For s[i..j] with equal ends, subtract the inner duplicates found between the nearest equal characters."],
  ]),
  ...problemsFor("bit-manipulation", [
    ["sum-of-all-subset-xor-totals", "Sum of All Subset XOR Totals", "E", "bit contribution", 15, "core", "Each bit set in any element appears in exactly half of the subsets: answer = OR of all × 2^(n − 1)."],
    ["minimum-xor-sum-of-two-arrays", "Minimum XOR Sum of Two Arrays", "H", "bitmask DP", 45, "advanced", "dp[mask] = best sum pairing the first popcount(mask) items of nums1 with the set of nums2 items in mask."],
  ]),
  ...problemsFor("math", [
    ["ugly-number-ii", "Ugly Number II", "M", "three pointers", 25, "pattern", "Generate in order: next = min(u[i2]·2, u[i3]·3, u[i5]·5), advancing every pointer that produced it."],
    ["basic-calculator-iv", "Basic Calculator IV", "H", "polynomial parsing", 45, "extension", "Represent terms as maps from sorted variable tuples to coefficients and implement +, −, × on them."],
  ]),
  ...problemsFor("advanced-graphs", [
    ["minimum-weighted-subgraph-with-the-required-paths", "Minimum Weighted Subgraph With the Required Paths", "H", "three Dijkstras", 45, "advanced", "Run Dijkstra from src1, from src2, and from dest on the reversed graph; minimise the sum over a meeting node."],
  ]),
  ...externalProblems("arrays-strings", "gfg", [
    ["factorial-large-number", "Factorial of a Large Number", "M", "big-number arithmetic", 25, "pattern", "https://www.geeksforgeeks.org/dsa/factorial-large-number/", "Store digits in an array (least significant first) and multiply digit by digit with a carry."],
    ["sentence-palindrome", "Sentence Palindrome", "E", "two pointers with skips", 15, "foundation", "https://www.geeksforgeeks.org/dsa/sentence-palindrome-palindrome-removing-spaces-dots-etc/", "Skip non-letters from both ends and compare case-insensitively."],
  ]),
  ...externalProblems("binary-search", "gfg", [
    ["k-th-element-of-two-sorted-arrays", "K-th Element of Two Sorted Arrays", "H", "partition binary search", 45, "advanced", "https://www.geeksforgeeks.org/problems/k-th-element-of-two-sorted-array1317/1", "Binary search how many elements come from the shorter array so both left parts total k and are ≤ both right parts."],
  ]),
  ...externalProblems("search-on-answer", "gfg", [
    ["allocate-minimum-pages", "Allocate Minimum Pages", "M", "minimise the maximum", 25, "pattern", "https://www.geeksforgeeks.org/problems/allocate-minimum-number-of-pages0937/1", "Binary search the page limit; greedily count how many students it needs."],
  ]),
  ...externalProblems("sorting", "gfg", [
    ["count-inversions", "Count Inversions", "M", "merge sort counting", 25, "pattern", "https://www.geeksforgeeks.org/problems/inversion-of-array-1587115620/1", "When the merge takes from the right half, every remaining left element forms an inversion with it."],
    ["chocolate-distribution-problem", "Chocolate Distribution Problem", "E", "sort + window", 15, "foundation", "https://www.geeksforgeeks.org/problems/chocolate-distribution-problem3825/1", "Sort, then the best m packets are consecutive: minimise a[i + m − 1] − a[i]."],
  ]),
  ...externalProblems("two-pointers", "gfg", [
    ["merge-sorted-arrays-without-extra-space", "Merge Two Sorted Arrays Without Extra Space", "H", "gap method", 45, "advanced", "https://www.geeksforgeeks.org/problems/merge-two-sorted-arrays-1587115620/1", "Shell-sort style: compare elements a gap apart across both arrays, halving the gap (rounded up) each pass."],
  ]),
  ...externalProblems("hashing", "gfg", [
    ["find-all-pairs-with-given-sum", "Find All Pairs With a Given Sum", "E", "hash lookup", 15, "foundation", "https://www.geeksforgeeks.org/problems/find-all-pairs-whose-sum-is-x5808/1", "Put one array in a set and look up x − value for each element of the other."],
    ["longest-subsequence-adjacent-difference", "Longest Subsequence With Adjacent Difference 0 or 1", "M", "hash DP", 25, "pattern", "https://www.geeksforgeeks.org/problems/longest-subsequence-with-difference/1", "best[v] = 1 + max(best[v − 1], best[v], best[v + 1]) as you scan."],
  ]),
  ...externalProblems("prefix-sums", "gfg", [
    ["count-subarrays-with-given-xor", "Count Subarrays With Given XOR", "M", "prefix XOR + hash map", 25, "pattern", "https://www.geeksforgeeks.org/problems/count-subarray-with-given-xor/1", "A subarray has XOR k when prefix ^ k appeared before; count prefix XOR frequencies."],
  ]),
  ...externalProblems("linked-lists", "gfg", [
    ["add-one-to-linked-list", "Add 1 to a Number Represented as a Linked List", "M", "reverse or recursion", 25, "core", "https://www.geeksforgeeks.org/dsa/add-1-number-represented-linked-list/", "Reverse, add with carry, reverse back; or recurse to the tail and propagate the carry."],
  ]),
  ...externalProblems("stacks-queues", "gfg", [
    ["infix-to-postfix", "Infix to Postfix", "M", "shunting-yard", 25, "pattern", "https://www.geeksforgeeks.org/dsa/convert-infix-expression-to-postfix-expression/", "Output operands; pop operators of higher (or equal, left-associative) precedence before pushing; handle parentheses."],
    ["delete-middle-of-stack", "Delete Middle Element of a Stack", "E", "recursion on a stack", 15, "foundation", "https://www.geeksforgeeks.org/dsa/delete-middle-element-stack/", "Pop down to the middle recursively, skip it, and push the others back on return."],
  ]),
  ...externalProblems("monotonic", "gfg", [
    ["sum-of-max-of-subarrays", "Sum of Max of All Subarrays", "M", "contribution technique", 25, "pattern", "https://www.geeksforgeeks.org/dsa/sum-of-maximum-elements-of-all-possible-sub-arrays-of-an-array/", "Each a[i] is the max of (i − prevGreater) × (nextGreaterOrEqual − i) subarrays."],
  ]),
  ...externalProblems("heaps", "gfg", [
    ["largest-triplet-product-in-stream", "Largest Triplet Product in a Stream", "E", "top-3 heap", 15, "foundation", "https://www.geeksforgeeks.org/dsa/largest-triplet-product-stream/", "Keep the three largest values seen so far (a size-3 min-heap)."],
    ["connect-n-ropes", "Connect n Ropes With Minimum Cost", "E", "Huffman-style greedy", 15, "core", "https://www.geeksforgeeks.org/dsa/connect-n-ropes-minimum-cost/", "Always join the two shortest ropes (min-heap) and push the result back."],
  ]),
  ...externalProblems("dfs", "gfg", [
    ["detect-cycle-directed-graph", "Detect Cycle in a Directed Graph", "M", "three-colour DFS", 25, "core", "https://www.geeksforgeeks.org/dsa/detect-cycle-in-a-graph/", "Reaching a node still on the recursion stack (grey) means a back edge, so there's a cycle."],
    ["largest-region-boolean-matrix", "Largest Region in a Boolean Matrix", "M", "8-directional flood fill", 25, "core", "https://www.geeksforgeeks.org/dsa/find-length-largest-region-boolean-matrix/", "Like Max Area of Island but with diagonal neighbours: flood fill each region and keep the largest size."],
  ]),
  ...externalProblems("advanced-graphs", "gfg", [
    ["strongly-connected-components", "Strongly Connected Components (Kosaraju)", "H", "two-pass DFS", 45, "advanced", "https://www.geeksforgeeks.org/dsa/strongly-connected-components/", "DFS for finish order, reverse the graph, then DFS in decreasing finish time: each tree is one SCC."],
  ]),
  ...externalProblems("topological-sort", "gfg", [
    ["topological-sorting", "Topological Sorting", "M", "DFS post-order / Kahn", 25, "core", "https://www.geeksforgeeks.org/dsa/topological-sorting/", "Reverse DFS post-order, or repeatedly remove in-degree-0 vertices."],
  ]),
  ...externalProblems("dp-2d", "gfg", [
    ["zero-one-knapsack", "0/1 Knapsack", "M", "include/exclude DP", 25, "core", "https://www.geeksforgeeks.org/dsa/0-1-knapsack-problem-dp-10/", "dp[w] = max(dp[w], dp[w − wt] + val), iterating capacity downward so each item is used once."],
  ]),
  ...externalProblems("dp-advanced", "gfg", [
    ["egg-dropping-puzzle", "Egg Dropping Puzzle", "H", "minimax DP", 45, "advanced", "https://www.geeksforgeeks.org/dsa/egg-dropping-puzzle-dp-11/", "dp[e][f] = 1 + min over floors x of max(dp[e − 1][x − 1], dp[e][f − x]); optimise with binary search or the moves formulation."],
    ["matrix-chain-multiplication", "Matrix Chain Multiplication", "H", "interval DP", 45, "advanced", "https://www.geeksforgeeks.org/dsa/matrix-chain-multiplication-dp-8/", "dp[i][j] = min over split k of dp[i][k] + dp[k + 1][j] + p[i − 1]·p[k]·p[j], filled by increasing length."],
  ]),
  ...externalProblems("dp-1d", "gfg", [
    ["subset-sum-problem", "Subset Sum Problem", "M", "boolean knapsack", 25, "core", "https://www.geeksforgeeks.org/dsa/subset-sum-problem-dp-25/", "dp[s] |= dp[s − x] iterating s downward; dp[0] = true."],
    ["cutting-a-rod", "Cutting a Rod", "M", "unbounded knapsack", 25, "core", "https://www.geeksforgeeks.org/dsa/cutting-a-rod-dp-13/", "best[len] = max over first piece i of price[i] + best[len − i]."],
    ["count-ways-to-cover-distance", "Count Ways to Cover a Distance", "E", "Fibonacci-style DP", 15, "foundation", "https://www.geeksforgeeks.org/dsa/count-number-of-ways-to-cover-a-distance/", "ways[n] = ways[n − 1] + ways[n − 2] + ways[n − 3] with steps 1, 2 and 3."],
  ]),
];
