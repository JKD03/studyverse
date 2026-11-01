import { babbar, yt, ytList, type TrackDef } from "./types";

const STRIVER = "Striver (take U forward)";
const NEET = "NeetCode";

export const dsaTrack: TrackDef = {
  id: "dsa",
  code: "A",
  title: "Data Structures & Algorithms",
  summary: "Patterns, data structures and algorithms for coding rounds — from Big-O to advanced graphs and DP.",
  overview: `The coding round is still the gate for SDE-2 loops. This track is ordered so each topic builds on the last:
foundations → array patterns → linear structures → recursion → trees → graphs → greedy & DP.

**How to work through a topic**
1. Read the notes and run the templates in your own language.
2. Solve the *foundation* and *core* problems. Log every attempt honestly — hints and peeking at a solution are recorded separately.
3. Pass the topic assessment.
4. Come back when Studyverse schedules a revision. Mastery needs independent solves *and* a successful later revision.

Aim for clarity over speed early on; timed practice comes once a pattern is familiar.`,
  objectives: [
    "Analyse time and space complexity of any solution you write",
    "Recognise the standard interview patterns from a problem statement",
    "Implement core data structures and graph/DP templates without notes",
    "Solve medium problems independently within ~25 minutes",
  ],
  completionCriteria: "Complete every topic (notes, assessment, ≥60% of core problems solved). Mastery additionally requires independent solves and successful revisions.",
  color: "#f4a7c0",
  icon: "code",
  topics: [
    {
      id: "complexity", title: "Time & Space Complexity", kind: "concept", hours: 3,
      summary: "Big-O, Big-Θ and Big-Ω; counting work; amortised and recursive analysis; reading constraints.",
      objectives: ["Derive the complexity of loops, nested loops and recursion", "Distinguish O, Θ and Ω", "Use input constraints to pick a target complexity"],
      quiz: [
        { q: "A loop runs i = 1, 2, 4, 8, … while i < n. What is its time complexity?", options: ["O(n)", "O(log n)", "O(n log n)", "O(√n)"], answer: 1, why: "i doubles each step, so it takes about log₂ n iterations.", kind: "complexity" },
        { q: "Which statement about Big-Θ is correct?", options: ["It is an upper bound only", "It is a lower bound only", "It bounds the function above and below by the same growth rate", "It describes the average case"], answer: 2, why: "f = Θ(g) means f is both O(g) and Ω(g).", kind: "concept" },
        { q: "n ≤ 10⁵ in a typical judge. Which complexity is usually too slow?", options: ["O(n log n)", "O(n)", "O(n²)", "O(n √n)"], answer: 2, why: "10¹⁰ operations far exceeds ~10⁸ simple operations per second.", kind: "scenario" },
        { q: "Appending to a dynamic array that doubles its capacity is…", options: ["O(n) per append always", "O(1) amortised", "O(log n) per append", "O(1) worst case"], answer: 1, why: "Occasional O(n) copies are paid for by the many O(1) appends between them.", kind: "concept" },
        { q: "T(n) = 2T(n/2) + O(n) solves to…", options: ["O(n)", "O(n log n)", "O(n²)", "O(log n)"], answer: 1, why: "Master theorem case 2: log n levels each doing O(n) work (merge sort).", kind: "complexity" },
      ],
      resources: [
        babbar("QovOdd80A4s", "Lecture 11: Time & Space Complexity || How to avoid Time Limit Exceeded [TLE]", "How to count operations and use constraints to avoid TLE."),
        babbar("BYCeh76OASc", "Lecture 41: Time & Space Complexity of Recursive Algorithms || C++ Placement Course", "Recurrence relations and call-stack space for recursive code.", false),
      ],
    },
    {
      id: "arrays-strings", title: "Arrays & Strings", kind: "concept", hours: 8, prereqs: ["complexity"],
      summary: "Contiguous memory, in-place transforms, Kadane's algorithm, matrix traversal and string handling.",
      objectives: ["Manipulate arrays in place with O(1) extra space", "Apply Kadane's algorithm and its variants", "Traverse matrices in spiral, layer and transpose orders"],
      quiz: [
        { q: "Inserting at the front of an array of n elements costs…", options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"], answer: 2, why: "Every existing element shifts one slot right.", kind: "complexity" },
        { q: "Kadane's algorithm decides at each index whether to…", options: ["Sort the prefix", "Extend the current subarray or start a new one", "Binary search the best start", "Use a hash map of sums"], answer: 1, why: "best_here = max(x, best_here + x).", kind: "pattern" },
        { q: "To rotate an n×n matrix 90° clockwise in place you can…", options: ["Transpose then reverse each row", "Reverse each column then transpose twice", "Sort each row", "Swap the diagonals only"], answer: 0, why: "Transpose maps (r,c)→(c,r); reversing rows completes the clockwise rotation.", kind: "concept" },
        { q: "Why are strings immutable in Java and Python a performance concern in loops?", options: ["They are slower to read", "Each concatenation creates a new string, giving O(n²) total", "They use more stack space", "They cannot be indexed"], answer: 1, why: "Use StringBuilder / list-and-join to build strings in O(n).", kind: "scenario" },
      ],
      resources: [
        babbar("sNrLlmOIn-c", "Lecture 9: Introduction to Arrays in C++", "Array basics, memory layout and simple operations."),
        babbar("Wdjr6uoZ0e0", "Lecture22: All about Char Arrays, Strings & solving LeetCode Questions", "Character arrays, strings and classic string problems."),
        babbar("1CdolnvxLs0", "Lecture 23: Introduction to 2D Arrays in C++ || LeetCode Questions", "2D arrays, matrix traversal and matrix problems.", false),
        babbar("oVa8DfUDKTw", "Lecture 10: Solving LeetCode/CodeStudio Questions [Arrays]", "Guided array problem-solving session.", false),
      ],
    },
    {
      id: "hashing", title: "Hash Maps, Sets & Hash Tables", kind: "concept", hours: 5, prereqs: ["arrays-strings"],
      summary: "How hash tables work (hashing, collisions, load factor) and the lookup patterns they unlock.",
      objectives: ["Explain chaining vs. open addressing and resizing", "Use maps for complement lookup, counting and grouping", "Choose good canonical keys"],
      quiz: [
        { q: "Average-case lookup in a well-sized hash table is…", options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"], answer: 0, why: "With a good hash and bounded load factor, buckets stay O(1) long on average.", kind: "complexity" },
        { q: "Worst-case lookup when every key collides in a chained table is…", options: ["O(1)", "O(log n)", "O(n)", "O(n²)"], answer: 2, why: "All keys end up in one bucket list. (Java 8+ treeifies long buckets to O(log n).)", kind: "complexity" },
        { q: "The best key to group anagrams together is…", options: ["The string length", "The sorted string or a 26-letter count tuple", "The first character", "The sum of character codes"], answer: 1, why: "Anagrams share exactly the same multiset of letters; sums collide for non-anagrams.", kind: "pattern" },
        { q: "In Longest Consecutive Sequence, why only start counting at x when x−1 is missing?", options: ["To sort implicitly", "So each run is walked once, giving O(n) total", "To avoid hashing negatives", "It is required by the set API"], answer: 1, why: "Starting only at run beginnings prevents re-walking the same run from every element.", kind: "explain" },
      ],
      resources: [
        babbar("7mUKGHznpfg", "Lecture 78: Hashmaps in C++ || C++ Placement Series", "Hash map internals, STL unordered_map and usage patterns."),
      ],
    },
    {
      id: "sorting", title: "Sorting Fundamentals", kind: "concept", hours: 5, prereqs: ["arrays-strings"],
      summary: "Comparison sorts, stability, merge/quick sort, counting & bucket sort, custom comparators.",
      objectives: ["Implement merge sort and quick sort", "Explain stability and when it matters", "Write correct custom comparators"],
      quiz: [
        { q: "Which sort is stable and guarantees O(n log n)?", options: ["Quick sort", "Heap sort", "Merge sort", "Selection sort"], answer: 2, why: "Merge sort keeps equal keys in order and is O(n log n) in every case.", kind: "concept" },
        { q: "Quick sort's worst case O(n²) occurs when…", options: ["The array is random", "Pivots repeatedly split very unevenly, e.g. sorted input with first-element pivot", "There are no duplicates", "n is a power of two"], answer: 1, why: "Unbalanced partitions create n levels of recursion.", kind: "complexity" },
        { q: "Counting sort is a good fit when…", options: ["Keys are floats", "Keys are small bounded integers", "Memory is very limited", "Input is a linked list"], answer: 1, why: "It runs in O(n + k) for keys in a range of size k.", kind: "scenario" },
        { q: "For Largest Number, a should come before b when…", options: ["a > b numerically", "a + b > b + a as strings", "a has more digits", "a starts with a larger digit"], answer: 1, why: "Concatenation order decides which arrangement yields the larger number.", kind: "pattern" },
      ],
      resources: [
        babbar("cdHEpbBVjRM", "Lecture35: Merge Sort using Recursion | Day-5 | 10 Day Recursion Challenge", "Merge sort from scratch with recursion."),
        babbar("sNaHN4tZmRk", "Lecture36: Quick Sort using Recursion | Day-6 | 10 Day Recursion Challenge", "Partitioning and quick sort."),
        babbar("7kIVfVY6Axk", "Lecture 18: INSERTION SORT in 1 Video [Theory + Code] || Best/Worst Case Complexity", "Insertion sort and best/worst-case analysis.", false),
        babbar("zOhUavxlzw4", "Lecture 17: BUBBLE SORT in 1 Video [Theory + Optimised Code] || Best/Worst Case Complexity", "Bubble sort and its optimisation.", false),
      ],
    },
    {
      id: "two-pointers", title: "Two Pointers", kind: "pattern", hours: 5, prereqs: ["arrays-strings", "sorting"],
      summary: "Converging and same-direction pointers for sorted arrays, partitioning and pair/triplet search.",
      objectives: ["Choose between converging and slow/fast pointers", "Prove why a pointer move never skips the answer", "Handle duplicates in k-sum problems"],
      quiz: [
        { q: "In Two Sum II (sorted), the sum is too small. You should…", options: ["Move the right pointer left", "Move the left pointer right", "Move both", "Restart"], answer: 1, why: "Only increasing the left value can increase the sum.", kind: "pattern" },
        { q: "Why does Container With Most Water move the shorter wall?", options: ["It is arbitrary", "The shorter wall limits height; keeping it while width shrinks can never do better", "To keep the array sorted", "To avoid duplicates"], answer: 1, why: "Area = width × min(height). With the short wall fixed, every narrower pair is no better.", kind: "explain" },
        { q: "Time complexity of 3Sum with sort + two pointers?", options: ["O(n)", "O(n log n)", "O(n²)", "O(n³)"], answer: 2, why: "Sorting is O(n log n); each of n fixed elements runs an O(n) scan.", kind: "complexity" },
        { q: "Which problem is NOT a natural two-pointer fit?", options: ["Valid Palindrome", "Remove Duplicates from Sorted Array", "Subarray Sum Equals K with negatives", "Squares of a Sorted Array"], answer: 2, why: "Negatives break monotonicity of window sums — use prefix sums + hash map.", kind: "pattern" },
      ],
      resources: [
        yt("QzZ7nmouLTI", "Two Pointers in 7 minutes | LeetCode Pattern", "AlgoMasterIO", "A quick visual overview of the two-pointer patterns.", { language: "English" }),
        ytList("PLgUwDviBIf0q7vrFA_HEWcqRqMpCXzYAL", "Two Pointer and Sliding Window Playlist | Language Independent Course", STRIVER, "Structured series covering two-pointer and window problems.", { language: "English" }),
      ],
    },
    {
      id: "sliding-window", title: "Sliding Window", kind: "pattern", hours: 6, prereqs: ["two-pointers", "hashing"],
      summary: "Fixed and variable windows, window invariants, and the atMost(k) − atMost(k−1) trick.",
      objectives: ["Write the expand/shrink template from memory", "State the invariant that makes a window valid", "Convert 'exactly k' to two 'at most' counts"],
      quiz: [
        { q: "A variable sliding window works on 'longest subarray with sum ≤ S' only when…", options: ["Values can be negative", "All values are non-negative", "The array is sorted", "S is small"], answer: 1, why: "Non-negative values make the window sum monotonic as it grows or shrinks.", kind: "concept" },
        { q: "In Longest Repeating Character Replacement, the window is valid while…", options: ["length ≤ k", "length − maxFreq ≤ k", "maxFreq ≥ k", "distinct ≤ k"], answer: 1, why: "Characters other than the most frequent one must be replaced; at most k replacements.", kind: "pattern" },
        { q: "Count subarrays with exactly K distinct integers efficiently by…", options: ["Brute force all subarrays", "atMost(K) − atMost(K − 1)", "Sorting first", "Binary search on K"], answer: 1, why: "Each subarray with exactly K distinct values is counted by atMost(K) but not atMost(K−1).", kind: "pattern" },
        { q: "Each element enters and leaves a sliding window at most once, so the total work is…", options: ["O(n)", "O(n log n)", "O(nk)", "O(n²)"], answer: 0, why: "Both pointers only move forward, at most n steps each.", kind: "complexity" },
      ],
      resources: [
        ytList("PLot-Xpze53leOBgcVsJBEGrHPd_7x_koV", "Sliding Window", NEET, "NeetCode's sliding-window problem walkthroughs.", { language: "English", primary: true }),
        yt("tLsoelNl3To", "Sliding Window Algorithm for Tech Interviews - Full Course", "freeCodeCamp.org", "Long-form course on fixed and variable windows.", { language: "English" }),
      ],
    },
    {
      id: "prefix-sums", title: "Prefix Sums & Difference Arrays", kind: "pattern", hours: 4, prereqs: ["hashing"],
      summary: "Range queries in O(1), prefix + hash map for subarray counting, 2D prefixes and difference arrays.",
      objectives: ["Answer range-sum queries in O(1)", "Count subarrays with a target sum including negatives", "Apply range updates with a difference array"],
      quiz: [
        { q: "With prefix[i] = sum of the first i elements, sum(l..r) inclusive equals…", options: ["prefix[r] − prefix[l]", "prefix[r+1] − prefix[l]", "prefix[r] + prefix[l]", "prefix[r+1] − prefix[l+1]"], answer: 1, why: "prefix[r+1] covers indices 0..r; subtract the part before l.", kind: "concept" },
        { q: "In Subarray Sum Equals K, why seed the map with {0: 1}?", options: ["To avoid division by zero", "So subarrays starting at index 0 are counted", "To handle negative k", "It speeds up hashing"], answer: 1, why: "A prefix equal to k means the whole prefix is a valid subarray; that needs a prior prefix of 0.", kind: "explain" },
        { q: "A difference array applies 'add v to [l, r]' in…", options: ["O(r − l)", "O(1), then one O(n) prefix pass", "O(log n)", "O(n) per update"], answer: 1, why: "diff[l] += v, diff[r+1] −= v; prefix-sum once at the end.", kind: "pattern" },
      ],
      resources: [
        yt("fFVZt-6sgyo", "Subarray Sum Equals K - Prefix Sums - Leetcode 560 - Python", NEET, "The prefix-sum + hash map pattern on the canonical problem.", { language: "English", primary: true }),
        yt("yuws7YK0Yng", "Prefix Sum in 4 minutes | LeetCode Pattern", "AlgoMasterIO", "Short visual explanation of prefix sums.", { language: "English" }),
      ],
    },
    {
      id: "binary-search", title: "Binary Search", kind: "pattern", hours: 6, prereqs: ["arrays-strings"],
      summary: "Exact search, lower/upper bound, rotated arrays and searching implicit monotonic structure.",
      objectives: ["Write bug-free lower_bound with clear loop invariants", "Search rotated and 2D sorted data", "Avoid overflow and off-by-one errors"],
      quiz: [
        { q: "Why compute mid = lo + (hi − lo) / 2?", options: ["It is faster", "It avoids integer overflow of lo + hi", "It rounds up", "It handles negatives"], answer: 1, why: "lo + hi can exceed the int range for large indices.", kind: "concept" },
        { q: "lower_bound(x) returns…", options: ["The last index < x", "The first index with a[i] ≥ x", "The first index with a[i] > x", "Any index equal to x"], answer: 1, why: "upper_bound returns the first a[i] > x.", kind: "concept" },
        { q: "In a rotated sorted array, at any mid…", options: ["Both halves are unsorted", "At least one half is sorted", "The left half is always sorted", "The pivot is at mid"], answer: 1, why: "The rotation point lies in at most one half.", kind: "pattern" },
        { q: "Binary search works on any predicate that is…", options: ["Random", "Monotonic (false…false true…true)", "Periodic", "Convex only"], answer: 1, why: "You are searching for the boundary of a monotonic predicate.", kind: "concept" },
      ],
      resources: [
        babbar("YJeoQBevNVo", "Lecture 12: Binary Search Explained in 1 Video [Theory + Code]", "Binary search theory and implementation."),
        babbar("zD2Jg3alZV8", "Lecture 13: Binary Search Interview Questions [Google, Amazon, Microsoft] || ProblemSet - 1", "First/last occurrence, peak and pivot problems."),
        babbar("6z2HK4o8qcU", "Lecture14: Binary Search Interview Questions [Google, Amazon, Microsoft] || ProblemSet - 2", "Rotated arrays and square-root search.", false),
        ytList("PLot-Xpze53leNZQd0iINpD-MAhMOMzWvO", "Binary Search", NEET, "NeetCode's binary search problem set.", { language: "English" }),
      ],
    },
    {
      id: "search-on-answer", title: "Binary Search on the Answer", kind: "pattern", hours: 4, prereqs: ["binary-search"],
      summary: "Minimise the maximum / maximise the minimum by binary searching a feasible value with a greedy check.",
      objectives: ["Spot 'min-max' and 'max-min' phrasing", "Write an O(n) feasibility check", "Pick tight search bounds"],
      quiz: [
        { q: "Search-on-answer applies when feasibility(x) is…", options: ["Monotonic in x", "Random in x", "Always true", "Quadratic in x"], answer: 0, why: "If x works then every larger (or smaller) x works too.", kind: "concept" },
        { q: "For Capacity to Ship Packages, the lower bound of the search should be…", options: ["0", "1", "max(weights)", "sum(weights)/days"], answer: 2, why: "The ship must carry the heaviest package on its own.", kind: "scenario" },
        { q: "Overall complexity for n items and answer range R is typically…", options: ["O(n)", "O(n log R)", "O(R)", "O(n R)"], answer: 1, why: "log R binary-search steps, each an O(n) greedy check.", kind: "complexity" },
      ],
      resources: [
        babbar("YTTdLgyqOLY", "Lecture 15: Book Allocation Problem || Aggressive Cows Problem || Binary Search Advanced Problems", "Book allocation and aggressive cows — the canonical search-on-answer problems."),
      ],
    },
    {
      id: "linked-lists", title: "Linked Lists", kind: "concept", hours: 6, prereqs: ["complexity"],
      summary: "Singly/doubly lists, dummy heads, reversal, merging, and the hash map + list LRU design.",
      objectives: ["Reverse lists iteratively and in k-groups", "Use dummy nodes to simplify edge cases", "Design an O(1) LRU cache"],
      quiz: [
        { q: "What does a dummy (sentinel) head node simplify?", options: ["Memory use", "Edge cases where the real head changes", "Random access", "Sorting"], answer: 1, why: "Insertions/deletions at the head become ordinary operations on dummy.next.", kind: "concept" },
        { q: "LRU cache O(1) get and put require…", options: ["An array and a heap", "A hash map plus a doubly linked list", "A BST", "Two stacks"], answer: 1, why: "The map finds the node; the doubly linked list moves/evicts it in O(1).", kind: "pattern" },
        { q: "Removing the nth node from the end in one pass uses…", options: ["Recursion depth", "Two pointers n apart", "A stack of size n", "Sorting"], answer: 1, why: "When the leading pointer hits the end, the trailing one is just before the target.", kind: "pattern" },
        { q: "Access to the kth element of a singly linked list costs…", options: ["O(1)", "O(log k)", "O(k)", "O(n log n)"], answer: 2, why: "You must walk k links from the head.", kind: "complexity" },
      ],
      resources: [
        babbar("q8gdBn9RPeI", "Lecture 44: Linked List & its types - Singly, Doubly, Circular etc.", "Linked list types and core operations."),
        babbar("vqS1nVQdCJM", "Lecture 45: Linked List Questions: Reverse LL and find Middle of LL", "Reversal and finding the middle."),
        babbar("fi2vh0nQLi0", "Lecture 46: Linked List Questions: Reverse LL in \"K group\" && Check LL is Circular or not", "k-group reversal and circular checks.", false),
        babbar("83mPr0i56Gg", "Lecture 52: Clone a Linked List with Random Pointers || C++ Placement Course", "Copying a list with random pointers.", false),
        babbar("rM5EEA_rbNY", "Lecture 53: Merge Sort in Linked List [ Theory + Implementation ]", "Sorting a linked list with merge sort.", false),
      ],
    },
    {
      id: "fast-slow-pointers", title: "Fast & Slow Pointers", kind: "pattern", hours: 3, prereqs: ["linked-lists"],
      summary: "Floyd's cycle detection, finding the middle, and cycles hidden inside arrays and number sequences.",
      objectives: ["Detect a cycle and its entry point", "Explain why Floyd's algorithm works", "Recognise implicit linked lists"],
      quiz: [
        { q: "After fast and slow meet inside a cycle, the entry point is found by…", options: ["Continuing at the same speeds", "Resetting one pointer to head and moving both one step at a time", "Reversing the list", "Counting the cycle length only"], answer: 1, why: "The distance from head to entry equals the distance from the meeting point to entry (mod cycle length).", kind: "pattern" },
        { q: "Find the Duplicate Number can use Floyd because…", options: ["The array is sorted", "i → nums[i] forms a functional graph with a cycle at the duplicate", "Values are unique", "It uses extra memory"], answer: 1, why: "Two indices point to the duplicate value, creating a cycle entrance.", kind: "explain" },
        { q: "Space complexity of Floyd's cycle detection is…", options: ["O(1)", "O(log n)", "O(n)", "O(n²)"], answer: 0, why: "Only two pointers are stored.", kind: "complexity" },
      ],
      resources: [
        babbar("VxOFflTXlXo", "Lecture47: Detect & Remove Loop in Linked List [Approach Discussion + Optimised Implementation]", "Floyd's algorithm and loop removal."),
        yt("gBTe7lFR3vc", "Linked List Cycle - Floyd's Tortoise and Hare - Leetcode 141 - Python", NEET, "Visual walkthrough of tortoise and hare.", { language: "English" }),
      ],
    },
    {
      id: "stacks-queues", title: "Stacks & Queues", kind: "concept", hours: 5, prereqs: ["linked-lists"],
      summary: "LIFO/FIFO structures, expression evaluation, design problems and circular buffers.",
      objectives: ["Implement stacks/queues with arrays and lists", "Use stacks for parsing and nested structure", "Build a queue from two stacks with amortised O(1)"],
      quiz: [
        { q: "Which structure naturally handles matching nested brackets?", options: ["Queue", "Stack", "Heap", "Hash set"], answer: 1, why: "The most recent unmatched opener must be closed first — LIFO.", kind: "pattern" },
        { q: "A queue built from two stacks has dequeue cost…", options: ["O(n) every time", "O(1) amortised", "O(log n)", "O(1) worst case"], answer: 1, why: "Each element is moved from inbox to outbox at most once.", kind: "complexity" },
        { q: "Min Stack returns the minimum in O(1) by…", options: ["Scanning", "Storing the running minimum alongside each pushed value", "Sorting on push", "Using a heap"], answer: 1, why: "Each stack entry remembers the minimum at that depth.", kind: "pattern" },
      ],
      resources: [
        babbar("_6COl6V6mng", "Lecture 54: Introduction to Stacks [Theory + Implementation] || C++ Placement Course", "Stack theory and implementation."),
        babbar("BmZnJehDzyU", "Lecture 55: Stack Interview Questions || Placement Series by Love Babbar", "Classic stack interview questions."),
        babbar("W7uB9-TKfTg", "Lecture 60: Queues in C++ [STL + Implementation + Types of Queues ]", "Queues, deques and circular queues.", false),
        babbar("_gJ3to4RyeQ", "Lecture 61: Queue FAANG Interview Questions || Placement Series by Love Babbar", "Queue-based interview problems.", false),
      ],
    },
    {
      id: "monotonic", title: "Monotonic Stacks & Queues", kind: "pattern", hours: 5, prereqs: ["stacks-queues"],
      summary: "Next greater/smaller element, histogram areas, contribution counting and sliding-window maximum.",
      objectives: ["Write the next-greater template with indices", "Solve Largest Rectangle in Histogram", "Maintain a monotonic deque for window extremes"],
      quiz: [
        { q: "To find the next greater element for each index, the stack should be…", options: ["Increasing from bottom to top", "Decreasing from bottom to top", "Sorted alphabetically", "Any order"], answer: 1, why: "A new larger value pops the smaller ones — they've found their next greater.", kind: "pattern" },
        { q: "Total time for the monotonic stack pass over n elements is…", options: ["O(n²)", "O(n log n)", "O(n)", "O(n√n)"], answer: 2, why: "Each index is pushed and popped at most once.", kind: "complexity" },
        { q: "Sliding Window Maximum keeps a deque that is…", options: ["Increasing", "Decreasing by value, front = current max", "Random", "Sorted by index descending"], answer: 1, why: "Smaller values behind a newer larger value can never be the max.", kind: "pattern" },
      ],
      resources: [
        babbar("lJLcqDsmYfg", "Lecture 56: Largest Rectangular Area in Histogram [Optimised Approach]", "Previous/next smaller element and the histogram problem."),
        babbar("9u2BJfmWNEg", "Lecture 57: Stack - Celebrity Problem && Max Rectangle in Binary Matrix with all 1's", "Maximal rectangle via histograms.", false),
        yt("cTBiBSnjO3c", "Daily Temperatures - Monotonic Stack - Leetcode 739 - Python", NEET, "Monotonic stack on a classic problem.", { language: "English" }),
        yt("DfljaUwZsOk", "Sliding Window Maximum - Monotonic Queue - Leetcode 239", NEET, "Monotonic deque explained.", { language: "English" }),
      ],
    },
    {
      id: "intervals", title: "Intervals & Sweep Line", kind: "pattern", hours: 4, prereqs: ["sorting"],
      summary: "Sorting by start/end, merging, greedy interval scheduling and event-based sweeps.",
      objectives: ["Merge and insert intervals", "Pick the greedy order for scheduling problems", "Model problems as +1/−1 events"],
      quiz: [
        { q: "To maximise non-overlapping intervals kept, sort by…", options: ["Start time", "End time", "Length", "Random"], answer: 1, why: "Finishing earliest leaves the most room for the rest (classic activity selection).", kind: "pattern" },
        { q: "Two closed intervals [a,b] and [c,d] overlap iff…", options: ["a < c", "a ≤ d and c ≤ b", "b < c", "a = c"], answer: 1, why: "Neither ends before the other starts.", kind: "concept" },
        { q: "Minimum meeting rooms needed equals…", options: ["Number of meetings", "Maximum number of simultaneous meetings in a sweep", "Longest meeting", "Meetings / 2"], answer: 1, why: "Sweep start (+1) and end (−1) events and track the peak.", kind: "scenario" },
      ],
      resources: [
        yt("44H3cEC2fFM", "Merge Intervals - Sorting - Leetcode 56", NEET, "Sorting and merging intervals.", { language: "English", primary: true }),
        yt("A8NUOmlwOlM", "Insert Interval - Leetcode 57 - Python", NEET, "Three-phase insertion.", { language: "English" }),
        yt("nONCGxWoUfM", "Non-Overlapping Intervals - Leetcode 435 - Python", NEET, "Greedy by end time.", { language: "English" }),
      ],
    },
    {
      id: "recursion", title: "Recursion", kind: "concept", hours: 5, prereqs: ["complexity"],
      summary: "Base cases, trusting the recursive call, call-stack cost, divide & conquer and recursive math.",
      objectives: ["Write recursion with correct base cases", "Draw and analyse recursion trees", "Convert simple recursion to iteration"],
      quiz: [
        { q: "Space used by recursion of depth d is at least…", options: ["O(1)", "O(d)", "O(2^d)", "O(log d)"], answer: 1, why: "Each active call occupies a stack frame.", kind: "complexity" },
        { q: "Naive recursive Fibonacci runs in…", options: ["O(n)", "O(n log n)", "O(2ⁿ) (≈ φⁿ)", "O(n²)"], answer: 2, why: "The call tree branches twice with massive overlap — memoisation fixes it.", kind: "complexity" },
        { q: "Fast exponentiation computes xⁿ in…", options: ["O(n)", "O(log n)", "O(√n)", "O(1)"], answer: 1, why: "The exponent halves at every step.", kind: "complexity" },
      ],
      resources: [
        babbar("_-2u4EPHD88", "Lecture 31: Learning Recursion the Best Way! | 10 Day Recursion Challenge", "How to think recursively."),
        babbar("zg8Y1oE4qYQ", "Lecture32: Understanding Recursion the easiest way || Day-2 || 10 Day Recursion Challenge", "Recursion tree and stack visualisation."),
        babbar("UntSI7G5h20", "Lecture33: Recursion and Binary Search | Day-3 | 10 Days Recursion Challenge", "Recursive binary search and arrays.", false),
        babbar("WyY2Af3k1xI", "Lecture34: Recursion with Strings | Day-4 | 10 Day Recursion Challenge", "Recursion on strings.", false),
      ],
    },
    {
      id: "backtracking", title: "Backtracking", kind: "pattern", hours: 6, prereqs: ["recursion"],
      summary: "Choose → explore → un-choose; subsets, permutations, combinations, constraint search and pruning.",
      objectives: ["Write the backtracking template", "Avoid duplicate results with sorting and sibling skipping", "Prune the search early"],
      quiz: [
        { q: "How many subsets does a set of n elements have?", options: ["n", "n²", "2ⁿ", "n!"], answer: 2, why: "Each element is either in or out.", kind: "complexity" },
        { q: "To avoid duplicate subsets with repeated values you…", options: ["Use a set of results only", "Sort and skip a value equal to its previous sibling at the same depth", "Shuffle the input", "Recurse twice"], answer: 1, why: "Equal siblings would generate identical subtrees.", kind: "pattern" },
        { q: "N-Queens checks diagonal conflicts using…", options: ["r + c and r − c", "r × c", "r / c", "Only the column"], answer: 0, why: "Cells on one anti-diagonal share r+c; on one diagonal share r−c.", kind: "pattern" },
        { q: "The 'un-choose' step is needed because…", options: ["It speeds up the code", "Shared state must be restored before trying the next option", "Recursion requires it", "It frees memory"], answer: 1, why: "Without undoing, later branches would see stale choices.", kind: "explain" },
      ],
      resources: [
        babbar("V0IgCltYgg4", "Lecture37: Recursion - Subsets / Subsequences of String [Theory + Code]", "Generating subsets and subsequences."),
        babbar("va3NEycUxsg", "Lecture39: Permutations of a String || C++ Placement Course", "Permutations by swapping."),
        babbar("9wEwqNdOAVQ", "Lecture 83: N-Queen Problem || Backtracking Day 2 || C++ Placement Series", "N-Queens with backtracking.", false),
        babbar("8lWxaRviJBA", "Lecture 84: Sudoku Solver Problem || Backtracking Day 3 || C++ Placement Series", "Constraint backtracking on Sudoku.", false),
        ytList("PLot-Xpze53lf5C3HSjCnyFghlW0G1HHXo", "Backtracking", NEET, "NeetCode's backtracking problem walkthroughs.", { language: "English" }),
      ],
    },
    {
      id: "trees", title: "Binary Trees", kind: "concept", hours: 10, prereqs: ["recursion", "stacks-queues"],
      summary: "Traversals, height/diameter style post-order, level-order BFS, construction and path problems.",
      objectives: ["Write all four traversals recursively and iteratively", "Return extra info from subtrees (height, gain, balanced)", "Construct trees from traversal arrays"],
      quiz: [
        { q: "Which traversal visits a BST's values in sorted order?", options: ["Preorder", "Inorder", "Postorder", "Level order"], answer: 1, why: "Left subtree < node < right subtree.", kind: "concept" },
        { q: "Diameter of a binary tree is computed at each node as…", options: ["Its depth", "Left height + right height", "Number of leaves", "Max(left, right) + 1"], answer: 1, why: "The longest path through a node uses both subtrees.", kind: "pattern" },
        { q: "Level-order traversal is naturally implemented with…", options: ["A stack", "A queue", "A heap", "Recursion only"], answer: 1, why: "BFS processes nodes in order of depth.", kind: "concept" },
        { q: "For Binary Tree Maximum Path Sum, what should the recursive call return upward?", options: ["The best full path in the subtree", "The best single-branch gain from that node (≥ 0)", "The subtree size", "The subtree height"], answer: 1, why: "A parent can extend only one branch; the global answer tracks both.", kind: "explain" },
      ],
      resources: [
        babbar("5NiXlPrLslg", "Lecture 62: Binary Trees & its Representation || Different types of Traversals", "Tree representation and traversals."),
        babbar("nHMQ33LZ6oA", "Lecture 63: Binary Tree FAANG Interview Questions || Part-1", "Height, diameter and balance."),
        babbar("s1d8UGDCCN8", "Lecture 64: Binary Tree FAANG Interview Questions || Part-2", "Views and traversal variants.", false),
        babbar("ffE1xj51EBQ", "Lecture 66: Construct a Binary Tree from InOrder/PreOrder/PostOrder Traversal", "Construction from traversals.", false),
        babbar("XLdpy0_6MR4", "Lecture 67: Minimum Time to BURN the Entire Binary Tree || C++ Placement Series", "Parent mapping + BFS on trees.", false),
      ],
    },
    {
      id: "bst", title: "Binary Search Trees", kind: "concept", hours: 5, prereqs: ["trees", "binary-search"],
      summary: "BST invariants, search/insert/delete, validation with bounds, iterators and balanced-tree awareness.",
      objectives: ["Implement BST insert/delete", "Validate a BST with ranges", "Explain why balance matters (AVL/Red-Black at a high level)"],
      quiz: [
        { q: "Search in an unbalanced BST built from sorted input takes…", options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"], answer: 2, why: "It degenerates into a linked list.", kind: "complexity" },
        { q: "Why is checking only node.left < node < node.right insufficient to validate a BST?", options: ["It is too slow", "A deeper descendant can still violate an ancestor's bound", "It ignores duplicates only", "It needs a queue"], answer: 1, why: "Every node must respect the full (low, high) range from its ancestors.", kind: "explain" },
        { q: "Deleting a node with two children typically replaces it with…", options: ["Its parent", "Its inorder successor (or predecessor)", "A leaf at random", "The root"], answer: 1, why: "The successor keeps the BST order intact.", kind: "concept" },
      ],
      resources: [
        babbar("UeRUKRJvPa4", "Lecture 69: Binary Search Tree & its Implementation || Insertion, Deletion & Searching a Node", "BST operations."),
        babbar("pDURIj98e0I", "Lecture 70: Binary SearchTree FAANG Interview Questions || Part-1", "Validation, kth smallest, LCA in BST."),
        babbar("IGHyX15fLI8", "Lecture 71: Binary SearchTree FAANG Interview Questions || Part-2", "More BST interview problems.", false),
      ],
    },
    {
      id: "heaps", title: "Heaps & Priority Queues", kind: "concept", hours: 5, prereqs: ["trees"],
      summary: "Binary heap mechanics, heapify, top-k, k-way merge, two heaps and greedy scheduling.",
      objectives: ["Explain sift-up/sift-down and O(n) heapify", "Use size-k heaps for top-k problems", "Maintain a running median with two heaps"],
      quiz: [
        { q: "Building a heap from an unsorted array with heapify costs…", options: ["O(n log n)", "O(n)", "O(log n)", "O(n²)"], answer: 1, why: "Most nodes are near the leaves and sift down only a little.", kind: "complexity" },
        { q: "To keep the k largest elements of a stream, use a…", options: ["Max-heap of all elements", "Min-heap of size k", "Sorted array", "Queue"], answer: 1, why: "The smallest of the k largest sits on top and is evicted first.", kind: "pattern" },
        { q: "Find Median from Data Stream keeps…", options: ["One sorted list", "A max-heap of the lower half and a min-heap of the upper half", "Two queues", "A BST only"], answer: 1, why: "The tops of the two heaps are the middle values.", kind: "pattern" },
        { q: "Merging k sorted lists with a heap of size k takes…", options: ["O(N k)", "O(N log k)", "O(N log N)", "O(k²)"], answer: 1, why: "N total pops/pushes, each O(log k).", kind: "complexity" },
      ],
      resources: [
        babbar("NKJnHewiGdc", "Lecture 74: Heaps in C++ || Heap Sort || Insertion/Deletion in Heap || Priority Queue STL", "Heap mechanics and heap sort."),
        babbar("_9F2VgZcvdw", "Lecture 75: Heaps in C++ || Interview Questions || Part - 1", "Heap interview questions."),
        babbar("eccAKrmffh8", "Lecture 76: Heaps in C++ || Interview Questions || Part - 2", "More heap problems.", false),
        babbar("RrxpTWqj97A", "Lecture 77: Heaps Hard Interview Questions || Part - 3", "Hard heap problems including running median.", false),
      ],
    },
    {
      id: "tries", title: "Tries", kind: "concept", hours: 4, prereqs: ["trees", "hashing"],
      summary: "Prefix trees for word lookup, autocomplete, wildcard search and binary tries for XOR.",
      objectives: ["Implement insert/search/startsWith", "Combine a trie with grid DFS", "Use a binary trie for maximum XOR"],
      quiz: [
        { q: "Searching a word of length L in a trie costs…", options: ["O(1)", "O(L)", "O(N) for N words", "O(L log N)"], answer: 1, why: "One node per character, independent of the number of stored words.", kind: "complexity" },
        { q: "Why does Word Search II use a trie?", options: ["To sort words", "To share prefixes so one grid DFS checks all words at once", "To save memory over a set", "To avoid recursion"], answer: 1, why: "Prefix pruning stops paths that can't lead to any word.", kind: "explain" },
        { q: "Maximum XOR with a binary trie greedily…", options: ["Takes the same bit", "Takes the opposite bit when it exists, from the highest bit down", "Sorts numbers first", "Uses DP"], answer: 1, why: "A 1 in a higher bit outweighs all lower bits combined.", kind: "pattern" },
      ],
      resources: [
        babbar("Y6dOuGjwsxU", "Lecture 79: Trie & its Implementation || C++ Placement Series", "Trie node design and operations."),
        babbar("SK2S5lQegVg", "Lecture 81: Implement a Phone Directory Using Trie || C++ Placement Series", "Autocomplete-style trie usage.", false),
        yt("oobqoCJlHA0", "Implement Trie (Prefix Tree) - Leetcode 208", NEET, "Trie implementation walkthrough.", { language: "English" }),
      ],
    },
    {
      id: "graph-representations", title: "Graph Representations", kind: "concept", hours: 2, prereqs: ["hashing", "recursion"],
      summary: "Vertices and edges, directed/undirected/weighted graphs, adjacency lists vs. matrices, grids as graphs.",
      objectives: ["Build adjacency lists from edge lists", "Choose list vs. matrix by density", "Model grids and state spaces as implicit graphs"],
      quiz: [
        { q: "Adjacency list space for V vertices and E edges is…", options: ["O(V²)", "O(V + E)", "O(E²)", "O(V log E)"], answer: 1, why: "Each vertex has a list; edges appear once (or twice if undirected).", kind: "complexity" },
        { q: "An adjacency matrix is preferable when…", options: ["The graph is sparse", "The graph is dense or you need O(1) edge checks", "V is huge", "Edges have no weights"], answer: 1, why: "It costs O(V²) space regardless of edges.", kind: "scenario" },
        { q: "In a grid problem, each cell typically has neighbours…", options: ["Only to the right", "Up, down, left, right (and sometimes diagonals)", "Every other cell", "None"], answer: 1, why: "Grids are implicit graphs with 4- or 8-directional edges.", kind: "concept" },
      ],
      resources: [
        babbar("EaK6aslcC5g", "Lecture 85: Introduction to Graphs || Creation and Implementation", "Graph terminology and adjacency list implementation."),
        ytList("PLDzeHZWIZsTobi35C3I-tKB3tRDX6YxuA", "Graph Series - by Love Babbar", "Love Babbar (CodeHelp - by Babbar)", "Love Babbar's dedicated graph series.", { language: "Hindi" }),
      ],
    },
    {
      id: "bfs", title: "Breadth-First Search", kind: "pattern", hours: 5, prereqs: ["graph-representations", "stacks-queues"],
      summary: "Level-by-level exploration, shortest paths in unweighted graphs, multi-source BFS and state-space search.",
      objectives: ["Write BFS with a visited set marked on enqueue", "Use multi-source BFS for distance fields", "Search abstract state spaces"],
      quiz: [
        { q: "BFS finds shortest paths in…", options: ["Any weighted graph", "Unweighted graphs (or equal weights)", "Graphs with negative weights", "Only trees"], answer: 1, why: "It explores in non-decreasing number of edges.", kind: "concept" },
        { q: "Why mark nodes visited when enqueued rather than when dequeued?", options: ["It is required by queues", "To avoid enqueuing the same node many times", "To find longer paths", "It changes the answer"], answer: 1, why: "Late marking lets duplicates pile into the queue.", kind: "explain" },
        { q: "Rotting Oranges is solved efficiently with…", options: ["DFS from each fresh orange", "Multi-source BFS from all rotten oranges at once", "Dijkstra", "Sorting"], answer: 1, why: "All sources spread simultaneously; levels equal minutes.", kind: "pattern" },
      ],
      resources: [
        babbar("b5kij1Akf9I", "Lecture 86: BFS Traversal in Graph || C++ Placement Series", "BFS traversal implementation."),
        babbar("abIEXKFpLNE", "Lecture 93: Shortest Path in Undirected Graphs || C++ Placement Series", "Unweighted shortest paths with BFS."),
        babbar("1cSzxlhxOw8", "Lecture 88: Cycle Detection in Undirected Graphs || Using BFS and DFS", "Cycle detection in undirected graphs.", false),
      ],
    },
    {
      id: "dfs", title: "Depth-First Search", kind: "pattern", hours: 5, prereqs: ["graph-representations", "recursion"],
      summary: "Connected components, flood fill, border-first DFS, bipartite checks and cycle detection.",
      objectives: ["Count components and flood-fill grids", "Detect cycles in directed and undirected graphs", "Two-colour a graph"],
      quiz: [
        { q: "Detecting a cycle in a directed graph with DFS uses…", options: ["A single visited set", "Visited plus 'on current path' (recursion stack) markers", "Parent pointers only", "Edge weights"], answer: 1, why: "A back edge to a node still on the stack proves a cycle.", kind: "concept" },
        { q: "A graph is bipartite iff it has no…", options: ["Even cycle", "Odd cycle", "Self loops", "Leaves"], answer: 1, why: "Two-colouring fails exactly on odd-length cycles.", kind: "concept" },
        { q: "For Surrounded Regions, the key idea is…", options: ["Flip every O", "DFS from border O's to mark the safe ones, then flip the rest", "BFS from the centre", "Union all cells"], answer: 1, why: "Only regions touching the border escape capture.", kind: "pattern" },
      ],
      resources: [
        babbar("aJa3U-hydXc", "Lecture 87: DFS Traversal in Graph || C++ Placement Series", "DFS traversal implementation."),
        babbar("Tl5qbEmEQyY", "Lecture 89: Cycle Detection in Directed Graphs || Placement Series", "Directed cycle detection with DFS."),
      ],
    },
    {
      id: "topological-sort", title: "Topological Sort", kind: "pattern", hours: 4, prereqs: ["bfs", "dfs"],
      summary: "Ordering DAGs with Kahn's algorithm and DFS post-order; dependency scheduling and DAG DP.",
      objectives: ["Implement Kahn's algorithm and DFS topo sort", "Detect cycles via incomplete ordering", "Run DP over a topological order"],
      quiz: [
        { q: "A topological order exists iff the graph is…", options: ["Connected", "A DAG (no directed cycles)", "Undirected", "Weighted"], answer: 1, why: "A cycle makes it impossible to place every node after its prerequisites.", kind: "concept" },
        { q: "Kahn's algorithm repeatedly removes…", options: ["Nodes with the largest out-degree", "Nodes with in-degree zero", "Leaves of a DFS tree", "Random nodes"], answer: 1, why: "Nodes with no remaining prerequisites can go next.", kind: "pattern" },
        { q: "In DFS-based topo sort, nodes are added to the order…", options: ["When first visited", "After all descendants finish (post-order), then reversed", "In BFS order", "By node id"], answer: 1, why: "A node finishes only after everything it points to.", kind: "concept" },
      ],
      resources: [
        babbar("T_boOrr0rvk", "Lecture 90: Topological Sort ( Using DFS ) || Placement Series", "DFS-based topological sort."),
        babbar("6XmzL04mlgQ", "Lecture 91: Topological Sort ( Using Kahn's Algorithm )  || Placement Series", "Kahn's algorithm."),
        babbar("X2_tYUuthH8", "Lecture 92: Cycle Detection in Directed Graph || Using BFS", "Cycle detection via Kahn's algorithm.", false),
      ],
    },
    {
      id: "union-find", title: "Disjoint Set Union", kind: "concept", hours: 4, prereqs: ["graph-representations"],
      summary: "Union-find with path compression and union by rank/size for connectivity and grouping.",
      objectives: ["Implement DSU with both optimisations", "Count components and detect cycles", "Map non-integer items into a DSU"],
      quiz: [
        { q: "With path compression and union by rank, each operation is…", options: ["O(log n) worst case", "Amortised nearly O(1) — O(α(n))", "O(n)", "O(√n)"], answer: 1, why: "The inverse Ackermann function is ≤ 4 for any practical n.", kind: "complexity" },
        { q: "An edge (u, v) creates a cycle in an undirected graph when…", options: ["u and v already share a root", "u has degree 1", "v is a leaf", "u > v"], answer: 0, why: "They were already connected without this edge.", kind: "pattern" },
        { q: "DSU is a poor fit for…", options: ["Dynamic connectivity with only unions", "Kruskal's MST", "Supporting edge deletions", "Grouping accounts by email"], answer: 2, why: "Standard DSU cannot split sets.", kind: "scenario" },
      ],
      resources: [
        babbar("KxLtIrCyXwE", "Lecture 97: Kruskal's Algorithm || Disjoint Set || Union by Rank & Path Compression", "DSU with both optimisations, used in Kruskal."),
        yt("ibjEGG7ylHk", "Union Find Introduction", "WilliamFiset", "Clear introduction to union-find.", { language: "English" }),
        yt("aBxjDBC4M1U", "G-46. Disjoint Set | Union by Rank | Union by Size | Path Compression", STRIVER, "DSU in depth.", { language: "English" }),
      ],
    },
    {
      id: "shortest-paths", title: "Shortest Paths", kind: "concept", hours: 6, prereqs: ["bfs", "heaps", "topological-sort"],
      summary: "Dijkstra, Bellman–Ford, Floyd–Warshall, DAG shortest paths and 0-1 BFS — and when each applies.",
      objectives: ["Implement Dijkstra with a heap and stale-entry skipping", "Use Bellman–Ford with a stop limit", "Pick the right algorithm from constraints"],
      quiz: [
        { q: "Dijkstra's algorithm is incorrect when the graph has…", options: ["Cycles", "Negative edge weights", "More than 1000 nodes", "Undirected edges"], answer: 1, why: "A settled node could later be improved via a negative edge.", kind: "concept" },
        { q: "Dijkstra with a binary heap runs in…", options: ["O(V²)", "O((V + E) log V)", "O(VE)", "O(V³)"], answer: 1, why: "Each edge relaxation may push to the heap.", kind: "complexity" },
        { q: "Cheapest Flights Within K Stops is naturally solved with…", options: ["Plain Dijkstra", "Bellman–Ford limited to k+1 rounds", "Floyd–Warshall", "DFS without memo"], answer: 1, why: "Each round extends paths by one edge; copy the previous round's distances.", kind: "pattern" },
        { q: "Floyd–Warshall computes…", options: ["Single-source paths in O(E)", "All-pairs shortest paths in O(V³)", "MSTs", "Topological orders"], answer: 1, why: "Triple loop over intermediate, source, destination.", kind: "concept" },
      ],
      resources: [
        babbar("dVUR3Rm6biE", "Lecture 95: Dijkstra's Algorithm || C++ Placement Series", "Dijkstra's algorithm."),
        babbar("P_bfy0LOU5g", "Lecture 94: Shortest Path in Directed Acyclic Graphs || C++ Placement Series", "DAG shortest path via topological order."),
        babbar("ijpVpsmpJtQ", "Lecture 101: Bellman Ford Algorithm || C++ Placement Series", "Bellman–Ford and negative cycles.", false),
        yt("XB4MIexjvY0", "3.6 Dijkstra Algorithm - Single Source Shortest Path - Greedy Method", "Abdul Bari", "Classic whiteboard explanation of Dijkstra.", { language: "English" }),
      ],
    },
    {
      id: "mst", title: "Minimum Spanning Trees", kind: "concept", hours: 3, prereqs: ["union-find", "heaps"],
      summary: "Prim's and Kruskal's algorithms, the cut property, and MST-flavoured interview problems.",
      objectives: ["Implement Kruskal with DSU and Prim with a heap", "State the cut property", "Choose Prim vs. Kruskal by graph density"],
      quiz: [
        { q: "Kruskal's algorithm processes edges in order of…", options: ["Insertion", "Increasing weight", "Decreasing weight", "Vertex id"], answer: 1, why: "Greedily add the lightest edge that doesn't form a cycle.", kind: "concept" },
        { q: "An MST of a connected graph with V vertices has…", options: ["V edges", "V − 1 edges", "E edges", "2V edges"], answer: 1, why: "It is a spanning tree.", kind: "concept" },
        { q: "For a dense complete graph of points, a good choice is…", options: ["Kruskal with sorting E = V² edges", "Prim's O(V²) array version", "Bellman–Ford", "Topological sort"], answer: 1, why: "Prim's without a heap avoids sorting V² edges.", kind: "scenario" },
      ],
      resources: [
        babbar("rnYBi9N_vw4", "Lecture 96: Minimum Spanning Tree || Prim's Algorithm", "Prim's algorithm."),
        babbar("KxLtIrCyXwE", "Lecture 97: Kruskal's Algorithm || Disjoint Set || Union by Rank & Path Compression", "Kruskal's algorithm with DSU."),
        yt("JZBQLXgSGfs", "Union Find Kruskal's Algorithm", "WilliamFiset", "Kruskal's algorithm visualised.", { language: "English" }),
      ],
    },
    {
      id: "greedy", title: "Greedy Algorithms", kind: "pattern", hours: 5, prereqs: ["sorting", "heaps"],
      summary: "Making locally optimal choices that are provably globally optimal: exchange arguments and counterexamples.",
      objectives: ["Justify a greedy choice with an exchange argument", "Find counterexamples to wrong greedy ideas", "Recognise when DP is needed instead"],
      quiz: [
        { q: "Greedy coin change (largest coin first) is optimal for…", options: ["Any coin system", "Canonical systems like 1, 5, 10, 25 — but not e.g. 1, 3, 4", "Only powers of two", "Never"], answer: 1, why: "For coins 1,3,4 and amount 6, greedy gives 4+1+1 while 3+3 is better.", kind: "concept" },
        { q: "In Jump Game II, a jump is counted when…", options: ["Every index", "You pass the end of the current reachable range", "You hit a zero", "The array ends"], answer: 1, why: "It's BFS over ranges done in one pass.", kind: "pattern" },
        { q: "An exchange argument shows that…", options: ["The algorithm is fast", "Swapping an optimal solution's choice for the greedy one never makes it worse", "DP is required", "The input is sorted"], answer: 1, why: "It proves some optimal solution agrees with the greedy choice.", kind: "explain" },
      ],
      resources: [
        ytList("PLgUwDviBIf0rF1w2Koyh78zafB0cz7tea", "Greedy Algorithm Playlist | Language Independent Series", STRIVER, "Greedy patterns with proofs and problems.", { language: "English", primary: true }),
        yt("Yan0cv2cLy8", "Jump Game - Greedy - Leetcode 55", NEET, "Furthest-reach greedy.", { language: "English" }),
      ],
    },
    {
      id: "dp-1d", title: "Dynamic Programming Foundations", kind: "concept", hours: 8, prereqs: ["recursion"],
      summary: "Overlapping subproblems, memoisation → tabulation → space optimisation, and the 1D DP families.",
      objectives: ["Define a DP state and transition in words", "Convert memoised recursion to bottom-up", "Optimise space when only recent states are needed"],
      quiz: [
        { q: "DP is applicable when a problem has…", options: ["Only greedy choices", "Optimal substructure and overlapping subproblems", "Sorted input", "No recursion"], answer: 1, why: "Reusing subproblem answers is what DP buys you.", kind: "concept" },
        { q: "In Coin Change (min coins), dp[0] should be…", options: ["Infinity", "0", "1", "−1"], answer: 1, why: "Zero coins make amount zero; other entries start at infinity.", kind: "concept" },
        { q: "House Robber can use O(1) space because…", options: ["Values are small", "Each state depends only on the previous two", "It's greedy", "It's sorted"], answer: 1, why: "Keep two rolling variables.", kind: "pattern" },
        { q: "Combination Sum IV counts ordered sequences, so the loops are…", options: ["Coins outer, amount inner", "Amount outer, nums inner", "Either order works", "No loops"], answer: 1, why: "Amount-outer considers every last element at each total — counting permutations.", kind: "explain" },
      ],
      resources: [
        babbar("PGsgv6nXhLw", "Lecture 102: Introduction to Dynamic Programming | Memoization | Tabulation | Space Optimisation", "The three stages of DP."),
        babbar("S31W3kohFDk", "Lecture 103: Minimum Cost Climbing Stairs || DP Series", "First 1D DP problem end to end."),
        babbar("m9-H6AUBLgY", "Lecture 105: Maximum Sum of Non-Adjacent Elements || DP Series", "House Robber style take/skip DP.", false),
        ytList("PLDzeHZWIZsTomOPnCiU3J95WufjE36wsb", "DP Series - by Babbar", "Love Babbar (CodeHelp - by Babbar)", "Love Babbar's full DP series.", { language: "Hindi" }),
      ],
    },
    {
      id: "dp-2d", title: "Grid, String & Knapsack DP", kind: "pattern", hours: 8, prereqs: ["dp-1d"],
      summary: "2D state tables for grids, two-string problems (LCS, edit distance), palindromes and knapsack variants.",
      objectives: ["Fill 2D tables in a valid dependency order", "Solve LCS/edit distance from first principles", "Distinguish 0/1 vs. unbounded knapsack loops"],
      quiz: [
        { q: "LCS(i, j) when s[i] == t[j] equals…", options: ["max(LCS(i−1,j), LCS(i,j−1))", "LCS(i−1, j−1) + 1", "0", "LCS(i, j−1) + 1"], answer: 1, why: "A matching character extends the LCS of both prefixes.", kind: "pattern" },
        { q: "In 1D-array 0/1 knapsack, capacity must be iterated…", options: ["Upward", "Downward", "Randomly", "Twice"], answer: 1, why: "Downward iteration prevents using the same item twice.", kind: "explain" },
        { q: "Edit distance runs in…", options: ["O(m + n)", "O(m · n)", "O(2^(m+n))", "O(m log n)"], answer: 1, why: "One cell per pair of prefix lengths.", kind: "complexity" },
        { q: "Expand-around-centre for palindromes considers how many centres?", options: ["n", "2n − 1", "n²", "n/2"], answer: 1, why: "Each character and each gap between characters.", kind: "concept" },
      ],
      resources: [
        babbar("xdPv2SZJLVI", "Lecture 110: 0/1 KnapSack Problem || learn 2-D DP Concept || DP Series", "0/1 knapsack and 2D DP."),
        babbar("y1b8pObvndA", "Lecture 135: Longest Common Subsequence || DP on Strings", "LCS and string DP."),
        ytList("PLgUwDviBIf0qUlt5H_kiKYaNSqJ81PMMY", "Dynamic Programming Playlist | Interview Questions | Recursion | Tabulation | Striver | C++ | Java | DSA | Placements", STRIVER, "Comprehensive DP series with grids, strings and knapsack.", { language: "English" }),
      ],
    },
    {
      id: "dp-advanced", title: "Advanced DP Patterns", kind: "pattern", hours: 8, prereqs: ["dp-2d", "trees"],
      summary: "State machines, LIS variants, interval DP, tree DP and bitmask DP.",
      objectives: ["Model problems as DP state machines", "Solve interval DP by choosing the last action", "Use bitmasks for small-set states"],
      quiz: [
        { q: "Burst Balloons uses interval DP where the key choice is…", options: ["The first balloon to burst", "The last balloon to burst in the interval", "The largest balloon", "Random order"], answer: 1, why: "Choosing the last one makes the two sides independent.", kind: "pattern" },
        { q: "Tree DP for House Robber III returns from each node…", options: ["Only the best total", "A pair: best if robbed, best if skipped", "The subtree height", "A list of values"], answer: 1, why: "A parent's choice depends on whether children are robbed.", kind: "pattern" },
        { q: "Bitmask DP over n items has how many masks?", options: ["n", "n²", "2ⁿ", "n!"], answer: 2, why: "Each subset is one mask — practical for n ≤ ~20.", kind: "complexity" },
        { q: "LIS in O(n log n) uses…", options: ["A heap", "Binary search over the smallest tails", "Two pointers", "A trie"], answer: 1, why: "Replace the first tail ≥ x to keep tails minimal.", kind: "concept" },
      ],
      resources: [
        babbar("MYHajVcnXSA", "Lecture 119: Longest Increasing Subsequence + Russian Doll LeetCode || DP + Binary Search", "LIS in O(n log n) and Russian Doll Envelopes."),
        ytList("PL_z_8CaSLPWekqhdCPmFohncHwz8TY2Go", "Dynamic Programming Playlist | Coding | Interview Questions | Tutorials | Algorithm", "Aditya Verma", "Pattern-family approach to DP (Hinglish).", { language: "Hindi" }),
      ],
    },
    {
      id: "bit-manipulation", title: "Bit Manipulation", kind: "concept", hours: 3, prereqs: ["complexity"],
      summary: "Binary representation, two's complement, masks, XOR tricks and bit counting.",
      objectives: ["Set, clear, toggle and test bits", "Use XOR identities", "Reason about two's complement"],
      quiz: [
        { q: "n & (n − 1) …", options: ["Sets the lowest bit", "Clears the lowest set bit", "Reverses bits", "Doubles n"], answer: 1, why: "Subtracting 1 flips the lowest set bit and everything below it.", kind: "concept" },
        { q: "A positive integer n is a power of two iff…", options: ["n % 2 == 0", "n & (n − 1) == 0", "n ^ 1 == 0", "n >> 1 == 1"], answer: 1, why: "Powers of two have exactly one set bit.", kind: "concept" },
        { q: "x ^ x ^ y equals…", options: ["0", "x", "y", "2x"], answer: 2, why: "XOR is associative and x ^ x = 0.", kind: "concept" },
      ],
      resources: [
        babbar("yjdQHb2elqI", "Lecture 5: Bitwise Operators, For Loops, Operator Precedence & Variable Scoping", "Bitwise operators basics."),
        babbar("bWrsk0QizEk", "Lecture 6: Binary & Decimal Number System", "Binary representation.", false),
        ytList("PLgUwDviBIf0rnqh8QsJaHyIX7KUiaPUv7", "Bit Manipulation Playlist | Language Independent Course", STRIVER, "Full bit-manipulation series.", { language: "English" }),
      ],
    },
    {
      id: "math", title: "Math for Interviews", kind: "concept", hours: 3, prereqs: ["complexity"],
      summary: "GCD/LCM, primes and sieves, modular arithmetic, fast power, overflow and combinatorics basics.",
      objectives: ["Implement Euclid and the sieve", "Do modular arithmetic without overflow", "Count with combinations and Pascal's triangle"],
      quiz: [
        { q: "Euclid's GCD runs in…", options: ["O(n)", "O(log min(a, b))", "O(√n)", "O(1)"], answer: 1, why: "Remainders shrink at least by half every two steps.", kind: "complexity" },
        { q: "The sieve of Eratosthenes up to n costs…", options: ["O(n²)", "O(n log log n)", "O(n log n)", "O(√n)"], answer: 1, why: "Sum of n/p over primes p ≤ n.", kind: "complexity" },
        { q: "(a × b) mod m should be computed as…", options: ["(a × b) then mod", "((a mod m) × (b mod m)) mod m, with 64-bit products", "a mod (b × m)", "a + b mod m"], answer: 1, why: "Reducing first keeps intermediate values small.", kind: "concept" },
      ],
      resources: [
        babbar("KdePjukNs98", "Lecture 24: Basic Maths for DSA || Sieve || Modular Arithmetics || Euclid’s Algorithm", "Sieve, modular arithmetic and Euclid."),
      ],
    },
    {
      id: "advanced-graphs", title: "Advanced Graph Patterns", kind: "pattern", hours: 6, prereqs: ["shortest-paths", "mst", "dfs"],
      summary: "Bridges and articulation points, Eulerian paths, 0-1 BFS, state-space search and functional graphs.",
      objectives: ["Find bridges with discovery/low times", "Construct Eulerian paths with Hierholzer", "Apply 0-1 BFS and BFS over composite states"],
      quiz: [
        { q: "In Tarjan's bridge algorithm, edge (u, v) is a bridge when…", options: ["low[v] > disc[u]", "low[v] ≤ disc[u]", "disc[v] < disc[u]", "u is the root"], answer: 0, why: "v's subtree can't reach u or above without this edge.", kind: "concept" },
        { q: "0-1 BFS uses a deque and…", options: ["Pushes 0-weight edges to the front, 1-weight to the back", "Sorts edges", "Uses a heap", "Ignores weights"], answer: 0, why: "This keeps the deque ordered by distance in O(V + E).", kind: "pattern" },
        { q: "An Eulerian path in a directed graph exists only if…", options: ["All in-degrees are zero", "At most one node has out − in = 1 and at most one has in − out = 1, others balanced (and connected)", "The graph is a tree", "Every node has degree 2"], answer: 1, why: "Every edge used exactly once requires balanced degrees except at the ends.", kind: "concept" },
      ],
      resources: [
        ytList("PLgUwDviBIf0oE3gA41TKO2H5bHpPd7fzn", "Graph Series by Striver | C++ | Java | Interview Centric | Algorithms | Problems", STRIVER, "Covers bridges, articulation points, SCC and more.", { language: "English", primary: true }),
        ytList("PLDzeHZWIZsTobi35C3I-tKB3tRDX6YxuA", "Graph Series - by Love Babbar", "Love Babbar (CodeHelp - by Babbar)", "Love Babbar's graph series including advanced topics.", { language: "Hindi" }),
      ],
    },
  ],
};

export const dsaTrackResources = [
  ytList("PLDzeHZWIZsTryvtXdMr6rPh4IDexB5NIA", "Complete C++ Placement DSA Course", "Love Babbar (CodeHelp - by Babbar)", "Love Babbar's full DSA course — the primary video companion for this track.", { language: "Hindi", primary: true }),
  ytList("PLot-Xpze53ldOyuteC44ap08G1YvCc0Gy", "NeetCode 250", NEET, "Problem walkthroughs organised by pattern.", { language: "English" }),
  ytList("PLgUwDviBIf0oF6QL8m22w1hIDC1vJ_BHz", "Strivers A2Z-DSA Course | DSA Playlist | Placements", STRIVER, "Structured A-to-Z DSA course.", { language: "English" }),
];
