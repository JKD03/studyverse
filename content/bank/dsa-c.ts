import type { QuizQuestion } from "../types";
import { bigOForms, cx, mc, ms, num, ord, trace, txt } from "./helpers";

// Second wave of DSA questions (foundations and linear patterns): mostly code-reading, tracing,
// complexity and computed answers rather than multiple choice. Appended after dsa-a/dsa-b.
export const dsaBankC: Record<string, QuizQuestion[]> = {
  complexity: [
    cx("E", "What is the time complexity of this function?", `
def pairs(a):
    n = len(a)
    for i in range(n):
        for j in range(n):
            visit(a[i], a[j])  # O(1)`, ["n^2", "n*n"],
      "Both loops run n times independently, so visit is called n · n = n² times."),
    cx("E", "What is the time complexity in terms of n = len(a) and m = len(b)?", `
def total(a, b):
    s = 0
    for x in a:
        s += x
    for y in b:
        s += y
    return s`, ["n + m", "m + n"],
      "The loops run one after the other, not nested, so the costs add: O(n + m). Don't collapse it to O(n) unless you know m ≤ n."),
    cx("E", "What is the time complexity of this loop?", `
i = n
while i > 0:
    i //= 2`, ["log n"],
      "i halves every iteration, so it hits 0 after about log₂ n steps."),
    cx("M", "What is the time complexity?", `
for i in range(n):
    j = 1
    while j < n:
        j *= 2`, ["n log n"],
      "The outer loop runs n times and the inner doubling loop runs log₂ n times for each, so n · log n."),
    cx("M", "What is the time complexity of f(n)?", `
def f(n):
    if n <= 0:
        return 1
    return f(n - 1) + f(n - 1)`, ["2^n"],
      "Each call makes two calls on n − 1, so the call tree has 2⁰ + 2¹ + … + 2ⁿ = 2ⁿ⁺¹ − 1 nodes: O(2ⁿ). Storing f(n − 1) once would make it O(n)."),
    cx("M", "What is the time complexity of solve(n)? Assume merge(…) is O(n).", `
def solve(a):
    if len(a) <= 1:
        return a
    mid = len(a) // 2
    left = solve(a[:mid])
    right = solve(a[mid:])
    return merge(left, right)`, ["n log n"],
      "T(n) = 2T(n/2) + O(n). There are log n levels and each level does O(n) total work, so O(n log n)."),
    cx("H", "What is the time complexity of this double loop?", `
for i in range(1, n + 1):
    for j in range(0, n, i):
        work()  # O(1)`, ["n log n"],
      "For each i the inner loop runs n / i times. Summing n/1 + n/2 + … + n/n = n · H(n), and the harmonic number H(n) is about ln n, so O(n log n). This is the sieve-style harmonic bound."),
    cx("M", "What is the time complexity of this loop?", `
i = 1
while i * i <= n:
    i += 1`, ["sqrt n", "sqrt(n)", "n^0.5", "n^1/2"],
      "The loop stops once i exceeds √n, so it runs about √n times. Trial division up to √n has this shape."),
    cx("M", "What is the time complexity of fib(n) with the cache?", `
from functools import cache

@cache
def fib(n):
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)`, ["n"],
      "With memoisation each fib(k) for k = 0..n is computed once and every later call is an O(1) cache hit, so O(n) time (and O(n) space for the cache and stack)."),
    cx("M", "What is the time complexity? `sorted_b` has length n and `a` has length n.", `
from bisect import bisect_left

def count_common(a, sorted_b):
    c = 0
    for x in a:
        i = bisect_left(sorted_b, x)
        if i < len(sorted_b) and sorted_b[i] == x:
            c += 1
    return c`, ["n log n"],
      "n binary searches of O(log n) each gives O(n log n)."),
    cx("M", "What is the time complexity of building the string this way in Java?", "```java\nString s = \"\";\nfor (int i = 0; i < n; i++) {\n    s += \"a\";   // String is immutable\n}\n```", ["n^2"],
      "Each += copies the whole current string into a new one: 1 + 2 + … + n characters copied, which is O(n²). A StringBuilder makes it O(n)."),
    trace("E", "What does this return?", `
def count():
    c = 0
    for i in range(10):
        for j in range(i):
            c += 1
    return c`, 45,
      "The inner loop runs i times for i = 0..9: 0 + 1 + … + 9 = 45. This is the triangular sum n(n − 1)/2."),
    trace("M", "What does this return?", `
def steps():
    c, i = 0, 1
    while i < 1000:
        i *= 2
        c += 1
    return c`, 10,
      "i goes 1 → 2 → 4 → … → 512 → 1024. That is 10 doublings, since 2¹⁰ = 1024 is the first power of two ≥ 1000."),
    num("M", "An O(n²) algorithm takes 1 second for n = 1,000. Roughly how many seconds will it take for n = 4,000?", 16,
      "Quadrupling n multiplies n² by 4² = 16, so about 16 seconds. This kind of back-of-envelope check tells you whether an approach fits the limits."),
    num("M", "A judge runs about 10⁸ simple operations per second. Roughly what is the largest n for which an O(n²) solution finishes in 1 second? (Give a power of ten.)", 10000,
      "n² ≈ 10⁸ gives n ≈ 10⁴. Constraints around n ≤ 10⁴ hint that O(n²) is acceptable; n ≤ 10⁵ or more usually needs O(n log n) or better.", { tolerance: 0 }),
    ms("M", "Which operations are O(log n) in the worst case?", ["Binary search in a sorted array", "Pushing onto a binary heap", "Lookup in a balanced BST (AVL / red-black)", "Finding a value in an unsorted linked list"], [0, 1, 2],
      "Binary search, heap push (sift-up along one root-to-leaf path) and balanced-BST lookup are all bounded by the height, which is O(log n). An unsorted list needs a full scan."),
    ord("M", "Order these from slowest-growing to fastest-growing for large n.", ["log n", "(log n)²", "√n", "n", "n log n", "n^1.5", "n²", "2ⁿ", "n!"],
      "Any power of log n grows slower than any positive power of n, so (log n)² < √n. n log n < n^1.5 because log n < √n eventually. Exponentials beat polynomials, and n! beats 2ⁿ."),
    txt("M", "Solve the recurrence T(n) = 2·T(n/2) + O(n). Answer in Big-O.", bigOForms("n log n"),
      "Master theorem case 2: a = 2, b = 2, n^(log_b a) = n matches f(n) = n, so T(n) = Θ(n log n). This is merge sort."),
    txt("H", "Solve the recurrence T(n) = T(n/2) + O(n). Answer in Big-O.", bigOForms("n"),
      "The work is n + n/2 + n/4 + … ≤ 2n, a geometric series dominated by the first term, so O(n). Quickselect's expected case has this shape."),
    txt("M", "What is the extra space used by recursive binary search on an array of n elements? Answer in Big-O.", bigOForms("log n"),
      "Each call halves the range and adds one stack frame, so the recursion is log n deep. The iterative version uses O(1)."),
  ],

  "arrays-strings": [
    cx("E", "What is the time complexity of this duplicate check?", `
def has_dup(a):
    for i in range(len(a)):
        for j in range(i + 1, len(a)):
            if a[i] == a[j]:
                return True
    return False`, ["n^2"],
      "All pairs i < j are compared in the worst case: n(n − 1)/2, which is O(n²). A set or sorting brings it down to O(n) or O(n log n)."),
    cx("E", "What is the time complexity of this palindrome check?", `
def is_pal(s):
    return s == s[::-1]`, ["n"],
      "Reversing builds a new string of length n and comparing is another O(n) pass, so O(n) time and O(n) extra space. Two pointers make the space O(1)."),
    cx("M", "What is the time complexity of transposing an n × n matrix in place?", `
def transpose(m):
    n = len(m)
    for i in range(n):
        for j in range(i + 1, n):
            m[i][j], m[j][i] = m[j][i], m[i][j]`, ["n^2"],
      "About n²/2 swaps, which is still O(n²). You can't do better: every off-diagonal cell has to move."),
    cx("M", "What is the time complexity of a spiral traversal of an m × n matrix?", `
def spiral(g):
    out = []
    top, bot, left, right = 0, len(g) - 1, 0, len(g[0]) - 1
    while top <= bot and left <= right:
        # walk the four walls, then shrink them
        ...
    return out`, ["m * n", "mn", "n * m", "nm"],
      "Each cell is appended exactly once, so the work is proportional to the number of cells, m · n."),
    trace("E", "Kadane's algorithm on [5, −9, 6, −2, 3]: what does this return?", `
def max_sub(a):
    best = cur = a[0]
    for x in a[1:]:
        cur = max(x, cur + x)
        best = max(best, cur)
    return best

max_sub([5, -9, 6, -2, 3])`, 7,
      "cur goes 5, −4, 6, 4, 7 and best ends at 7, from the subarray [6, −2, 3]. At 6 it restarts because −4 + 6 < 6."),
    trace("E", "What does compact([0, 1, 0, 3, 12]) return?", `
def compact(a):
    w = 0
    for x in a:
        if x != 0:
            a[w] = x
            w += 1
    return w`, 3,
      "w counts the non-zero values written forward: 1, 3 and 12, so it returns 3. This is the first half of Move Zeroes."),
    trace("M", "Boyer–Moore voting on [2, 2, 1, 1, 1, 2, 2]: what candidate does it return?", `
def majority(a):
    cand, c = None, 0
    for x in a:
        if c == 0:
            cand = x
        c += 1 if x == cand else -1
    return cand`, 2,
      "The count goes 1, 2, 1, 0, then 1 picks candidate 1, then back to 0, then the last 2 becomes the candidate with count 1. The majority element always survives the cancelling."),
    num("E", "Best Time to Buy and Sell Stock on prices [7, 1, 5, 3, 6, 4]: what is the maximum profit?", 5,
      "Buy at 1 (the running minimum) and sell at 6: profit 5."),
    num("M", "Rotate [1, 2, 3, 4, 5, 6, 7] to the right by k = 10. What is the first element afterwards?", 5,
      "k mod 7 = 3, so the last three elements move to the front: [5, 6, 7, 1, 2, 3, 4]. Forgetting k mod n is a classic bug."),
    num("M", "A 3 × 4 matrix is stored row-major in a flat array. What is the flat index of cell (row 2, col 1), 0-indexed?", 9,
      "index = row · cols + col = 2 · 4 + 1 = 9."),
    txt("M", "Which linear-time string-matching algorithm precomputes a prefix (failure) function so it never re-reads text characters?", ["KMP", "Knuth-Morris-Pratt", "Knuth Morris Pratt"],
      "Knuth–Morris–Pratt stores, for each pattern prefix, the length of its longest proper prefix that is also a suffix, so on a mismatch it shifts the pattern without moving back in the text. O(n + m)."),
    ms("M", "Which operations take O(n) time on a dynamic array of n elements?", ["Insert at index 0", "Delete at index 0", "Membership test (x in arr)", "Read arr[i]"], [0, 1, 2],
      "Front insert and delete shift every element, and membership scans. Indexed reads are O(1)."),
    ord("M", "Order the steps of Next Permutation.", [
      "Scan from the right for the first index i with a[i] < a[i + 1]",
      "Scan from the right for the first index j with a[j] > a[i]",
      "Swap a[i] and a[j]",
      "Reverse the suffix after index i",
    ], "The suffix after i is non-increasing, so swapping in the next larger value and reversing the suffix (making it the smallest arrangement) gives the next permutation. If no i exists, reverse the whole array."),
    txt("M", "What is the next permutation of [1, 3, 5, 4, 2]? Write the numbers separated by spaces.", ["1 4 2 3 5"],
      "i = 1 (3 < 5). The rightmost value larger than 3 is 4 at index 3. Swap to get [1, 4, 5, 3, 2], then reverse the suffix: [1, 4, 2, 3, 5]."),
    txt("M", "Product of Array Except Self on [1, 2, 3, 4]: write the output separated by spaces.", ["24 12 8 6"],
      "Prefix products [1, 1, 2, 6] times suffix products [24, 12, 4, 1] give [24, 12, 8, 6]."),
    mc("M", "Sort Colors (only 0s, 1s and 2s): what does the Dutch National Flag approach achieve?", ["One pass, O(1) extra space", "Two passes with a count array, O(1) space", "O(n log n) with any stable sort", "One pass, O(n) extra space"], 0,
      "Three pointers (low, mid, high) partition into < 1, = 1 and > 1 in a single pass with swaps. Counting is also fine, but it needs two passes.", {
        notes: ["Correct.", "Valid, but that's counting sort, not the flag algorithm.", "Overkill for three values.", "No extra array is needed."],
      }),
    num("H", "Trapping Rain Water on heights [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]: how many units of water are trapped?", 6,
      "Water at i = min(maxLeft, maxRight) − height. Summing per index gives 1 + 1 + 2 + 1 + 1 = 6.",
      { hints: ["For each bar, the water above it depends on the tallest bar on each side.", "Two pointers: move the side with the smaller max."] }),
    num("E", "Longest Common Prefix of [\"flower\", \"flow\", \"flight\"]: how long is it?", 2,
      "Column by column: f, l match; then o vs i mismatches. The prefix is \"fl\", length 2."),
    cx("M", "What is the time complexity of reversing the words of a string of length n?", `
def reverse_words(s):
    return " ".join(reversed(s.split()))`, ["n"],
      "split, reversed and join each touch every character a constant number of times, so O(n)."),
  ],

  hashing: [
    cx("E", "What is the expected time complexity?", `
def has_dup(a):
    seen = set()
    for x in a:
        if x in seen:
            return True
        seen.add(x)
    return False`, ["n"],
      "n set lookups and inserts at O(1) average each gives O(n) expected time, with O(n) space."),
    cx("M", "Group Anagrams with n words of length up to k: what is the time complexity?", `
from collections import defaultdict

def group(words):
    groups = defaultdict(list)
    for w in words:
        groups["".join(sorted(w))].append(w)
    return list(groups.values())`, ["n k log k", "n * k log k", "k log k * n"],
      "Each word is sorted in O(k log k), and that happens n times. Using a 26-count tuple as the key gives O(n · k) instead."),
    cx("M", "`a` has n items and `b` is a Python **list** with m items. What is the time complexity?", `
def common(a, b):
    return [x for x in a if x in b]`, ["n * m", "nm", "m * n", "mn"],
      "Membership in a list is a linear scan, so each of the n checks costs O(m). Converting b to a set first makes it O(n + m)."),
    cx("M", "Same task, but b is converted to a set first. What is the expected time complexity?", `
def common(a, b):
    sb = set(b)
    return [x for x in a if x in sb]`, ["n + m", "m + n"],
      "Building the set is O(m), and then n O(1)-average lookups cost O(n)."),
    trace("M", "Subarray Sum Equals K: what does this return for nums = [1, 1, 1], k = 2?", `
def count(nums, k):
    seen = {0: 1}
    s = total = 0
    for x in nums:
        s += x
        total += seen.get(s - k, 0)
        seen[s] = seen.get(s, 0) + 1
    return total`, 2,
      "Prefix sums are 1, 2, 3. At s = 2, s − k = 0 was seen once; at s = 3, s − k = 1 was seen once. Total 2: [1, 1] twice."),
    num("M", "Subarray Sum Equals K for nums = [1, 2, 3], k = 3: how many subarrays sum to 3?", 2,
      "[1, 2] and [3]. With prefix sums 1, 3, 6: at 3, 3 − 3 = 0 was seen; at 6, 6 − 3 = 3 was seen."),
    txt("E", "Two Sum on nums = [2, 7, 11, 15], target = 9: give the two indices (0-based) separated by a space.", ["0 1"],
      "At index 1 (value 7), 9 − 7 = 2 is already in the map at index 0."),
    txt("M", "Which Java Map method returns a fallback value when the key is absent, e.g. for counting?", ["getOrDefault", "map.getOrDefault"],
      "counts.put(x, counts.getOrDefault(x, 0) + 1) is the usual counting idiom. merge(x, 1, Integer::sum) is the other common one."),
    num("M", "A hash table starts with 16 buckets and doubles as soon as the number of keys exceeds 0.75 × capacity. On which insertion does the first resize happen?", 13,
      "0.75 × 16 = 12. The 13th key pushes the size past the threshold. This matches Java's HashMap defaults."),
    ms("M", "Which of these can be keys in a Python dict?", ["A tuple of ints", "A frozenset", "A list", "A str", "A dict"], [0, 1, 3],
      "Keys must be hashable, which in practice means immutable: tuples (of hashables), frozensets and strings. Lists and dicts are mutable and unhashable."),
    num("M", "Longest Consecutive Sequence on [100, 4, 200, 1, 3, 2]: how long is the longest run?", 4,
      "1, 2, 3, 4. Start counting only from numbers whose predecessor is missing (1, 100, 200)."),
    trace("M", "What does this return?", `
from collections import Counter

def f():
    c = Counter("mississippi")
    return c["s"] * c["i"]`, 16,
      "mississippi has 4 s's and 4 i's, so 4 · 4 = 16."),
    num("M", "First Unique Character in \"loveleetcode\": what is its index (0-based)?", 2,
      "Count every character, then scan for the first with count 1. l and o repeat; v at index 2 is the first unique one."),
    num("E", "How many groups does Group Anagrams produce for [\"eat\", \"tea\", \"tan\", \"ate\", \"nat\", \"bat\"]?", 3,
      "{eat, tea, ate}, {tan, nat} and {bat}."),
    mc("M", "What lets Rabin–Karp update the hash of the next window in O(1)?", ["A rolling hash: subtract the outgoing character's term, multiply by the base, add the incoming one", "Caching every substring's hash up front", "Comparing only the first and last characters", "Using a perfect hash function"], 0,
      "A polynomial rolling hash removes the leaving character's contribution and shifts in the new one with constant work. Real matches are confirmed with a direct comparison to rule out collisions.", {
        notes: ["Correct.", "That's O(n·m) memory.", "That isn't a hash.", "Perfect hashing needs a known key set."],
      }),
    ord("M", "Order the steps a hash table takes to resize.", [
      "Allocate a new bucket array (usually double the size)",
      "For each existing entry, recompute its bucket from the hash and new capacity",
      "Insert the entry into the new array",
      "Replace the old array with the new one",
    ], "Bucket = hash mod capacity, so every entry has to be rehashed into the larger array. The O(n) resize happens rarely enough that inserts stay O(1) amortised."),
    txt("E", "Which data structure stores only keys and answers \"is x present?\" in O(1) average time?", ["hash set", "set", "hashset", "unordered_set"],
      "A hash set is a hash map without values."),
    ms("H", "Which measures help against hash-flooding (crafted-collision) attacks?", ["Per-process random hash seeds (e.g. SipHash)", "Switching long bucket chains to balanced trees", "A fixed, publicly known hash function", "Using smaller buckets"], [0, 1],
      "Random seeds stop attackers predicting collisions, and tree bins cap a bad bucket at O(log n). A known fixed hash is exactly what attackers exploit, and bucket size doesn't change the collision count."),
  ],

  sorting: [
    num("E", "How many swaps does bubble sort make on [3, 2, 1]?", 3,
      "Each adjacent swap fixes exactly one inversion, and [3, 2, 1] has 3 inversions: (3,2), (3,1), (2,1)."),
    num("M", "How many inversions does [2, 4, 1, 3, 5] have?", 3,
      "Pairs i < j with a[i] > a[j]: (2,1), (4,1), (4,3). A modified merge sort counts them in O(n log n)."),
    cx("M", "What is the worst-case time complexity of this sort?", `
def insertion_sort(a):
    for i in range(1, len(a)):
        x, j = a[i], i - 1
        while j >= 0 and a[j] > x:
            a[j + 1] = a[j]
            j -= 1
        a[j + 1] = x`, ["n^2"],
      "On reverse-sorted input every element shifts past all earlier ones: 1 + 2 + … + (n − 1), which is O(n²)."),
    cx("M", "Values are integers in [0, k). What is the time complexity?", `
def counting_sort(a, k):
    count = [0] * k
    for x in a:
        count[x] += 1
    out = []
    for v in range(k):
        out.extend([v] * count[v])
    return out`, ["n + k", "k + n"],
      "One pass over n items and one over k buckets: O(n + k). It beats comparison sorts when k is O(n)."),
    cx("H", "Radix sort on n integers with d digits in base b: what is the time complexity?", `
def radix_sort(a, d, b):
    for digit in range(d):
        a = stable_counting_sort_by_digit(a, digit, b)  # O(n + b)
    return a`, ["d * (n + b)", "d(n + b)", "d(n+b)", "d*(n+b)", "dn + db"],
      "d passes of a stable counting sort, each O(n + b), gives O(d · (n + b))."),
    txt("M", "Python's sorted() and Java's object sort use a hybrid of merge sort and insertion sort that exploits existing runs. What is it called?", ["Timsort", "tim sort"],
      "Timsort finds natural runs, extends short ones with insertion sort and merges them. It is stable and O(n log n) worst case, close to O(n) on nearly sorted data."),
    ord("M", "Order the steps of a Lomuto partition (pivot = last element).", [
      "Set pivot = a[hi] and i = lo − 1",
      "For j from lo to hi − 1: if a[j] ≤ pivot, increment i and swap a[i], a[j]",
      "Swap a[i + 1] with a[hi] to put the pivot in place",
      "Recurse on the left part (lo..i) and the right part (i + 2..hi)",
    ], "Everything at or left of i is ≤ pivot. Placing the pivot at i + 1 puts it in its final sorted position."),
    num("M", "A Lomuto partition of [3, 8, 2, 5, 1, 4, 7, 6] uses pivot 6 (the last element). At what index (0-based) does 6 end up?", 5,
      "Five values are ≤ 6 (3, 2, 5, 1, 4), so they take indices 0–4 and the pivot lands at index 5."),
    num("E", "How many levels of merging does merge sort perform on 8 elements?", 3,
      "Runs of size 1 → 2 → 4 → 8: log₂ 8 = 3 levels, each doing O(n) work."),
    ms("M", "Which of these sorts are stable as usually implemented?", ["Insertion sort", "Merge sort", "Counting sort (filling output from the back)", "Heap sort"], [0, 1, 2],
      "Insertion and merge sort never jump equal keys over each other, and counting sort is stable when placing from the back with prefix counts. Heap sort isn't stable."),
    mc("H", "Quick sort that always picks the **first** element as pivot hits O(n²) on which input?", ["Already sorted input", "Random input", "Input with all distinct values", "Input of even length"], 0,
      "On sorted input the first element is the minimum, so every partition is maximally lopsided (0 and n − 1). Random or median-of-three pivots avoid this.", {
        notes: ["Correct.", "Random input gives balanced splits on average.", "Distinctness doesn't matter.", "Length parity doesn't matter."],
      }),
    txt("M", "Largest Number on [3, 30, 34, 5, 9]: what string does it produce?", ["9534330"],
      "Sort with the comparator a + b > b + a: 9, 5, 34, 3, 30. Note 3 goes before 30 because \"330\" > \"303\"."),
    num("M", "H-Index of citations [3, 0, 6, 1, 5]?", 3,
      "Sorted descending: 6, 5, 3, 1, 0. The largest h with at least h papers having ≥ h citations is 3."),
    mc("M", "You want employees sorted by department, and by salary within each department. With a **stable** sort, which order of passes works?", ["Sort by salary first, then by department", "Sort by department first, then by salary", "Either order works", "It can't be done with two passes"], 0,
      "The last pass decides the primary key. Stability keeps the earlier salary order within equal departments. Or sort once with a (department, salary) key.", {
        notes: ["Correct.", "The salary pass would scramble departments.", "Order matters.", "Two stable passes are enough."],
      }),
    num("M", "How many comparisons does selection sort make on 6 elements?", 15,
      "It always compares every pair once while finding minima: 5 + 4 + 3 + 2 + 1 = n(n − 1)/2 = 15, whatever the input order."),
    txt("E", "What is the best-case time complexity of insertion sort (already sorted input)? Answer in Big-O.", bigOForms("n"),
      "Each element is compared once with its left neighbour and stays put, so n − 1 comparisons: O(n)."),
  ],

  "two-pointers": [
    txt("E", "Two pointers on sorted [1, 3, 4, 6, 8, 11] with target 10: which two values do they find? Write them smallest first, separated by a space.", ["4 6"],
      "1 + 11 = 12 > 10 → move right. 1 + 8 = 9 < 10 → move left. 3 + 8 = 11 → move right. 3 + 6 = 9 → move left. 4 + 6 = 10. Found."),
    num("M", "Container With Most Water on heights [4, 3, 2, 1, 4]: what is the maximum area?", 16,
      "The two outer lines (both height 4) are 4 apart: 4 × 4 = 16."),
    num("M", "Trapping Rain Water on heights [4, 2, 0, 3, 2, 5]: how many units are trapped?", 9,
      "Per index: 0 + 2 + 4 + 1 + 2 + 0 = 9. The water level is min(left max, right max) = 4 for the inner bars."),
    num("M", "3Sum on [−1, 0, 1, 2, −1, −4]: how many unique triplets sum to zero?", 2,
      "[−1, −1, 2] and [−1, 0, 1]. Sorting and skipping repeated values keeps them unique."),
    cx("M", "What is the time complexity of 3Sum with sort plus two pointers?", `
def three_sum(a):
    a.sort()
    for i in range(len(a)):
        lo, hi = i + 1, len(a) - 1
        while lo < hi:
            ...  # move lo or hi based on the sum`, ["n^2"],
      "Sorting is O(n log n), then each of n anchors does an O(n) two-pointer scan: O(n²) overall."),
    cx("E", "What is the time complexity of reversing an array with two pointers?", `
def reverse(a):
    i, j = 0, len(a) - 1
    while i < j:
        a[i], a[j] = a[j], a[i]
        i += 1
        j -= 1`, ["n"],
      "n/2 swaps, which is O(n) time and O(1) extra space."),
    num("M", "Squares of a Sorted Array on [−4, −1, 0, 3, 10]: what is the third element (0-based index 2) of the sorted squares?", 9,
      "The squares sorted are [0, 1, 9, 16, 100]. Fill from the back by comparing the absolute values at both ends."),
    num("M", "Boats to Save People with people = [3, 2, 2, 1] and limit = 3: what is the minimum number of boats?", 3,
      "Sorted [1, 2, 2, 3]: 3 goes alone, then 1 + 2, then 2 alone. Pair the heaviest with the lightest whenever they fit."),
    num("E", "Remove Duplicates from Sorted Array on [0, 0, 1, 1, 1, 2, 2, 3, 3, 4]: how many unique elements does it keep?", 5,
      "0, 1, 2, 3, 4. The write pointer ends at 5."),
    mc("M", "Why doesn't the opposite-ends pair-sum technique work on an unsorted array?", ["Moving a pointer no longer changes the sum in a predictable direction", "It would need O(n) extra memory", "Duplicates break it", "It only works for positive numbers"], 0,
      "Sorting is what guarantees that moving left increases the sum and moving right decreases it. Without that, discarding an element is unsafe.", {
        notes: ["Correct.", "Memory isn't the issue.", "Duplicates are fine once sorted.", "Negatives are fine once sorted."],
      }),
    ms("M", "Which problems use opposite-ends two pointers?", ["Container With Most Water", "Trapping Rain Water", "Valid Palindrome", "Longest Substring Without Repeating Characters"], [0, 1, 2],
      "The first three converge from both ends. The last is a same-direction sliding window."),
    ord("M", "Order the steps of 3Sum.", [
      "Sort the array",
      "Fix an anchor i, skipping it if it equals the previous anchor",
      "Set lo = i + 1 and hi = n − 1, and move them based on the sum",
      "On a hit, record it, then skip repeated values at lo and hi",
    ], "Sorting enables both the two-pointer scan and the duplicate skipping."),
    num("H", "3Sum Closest on [−1, 2, 1, −4] with target 1: what is the closest sum?", 2,
      "Sorted [−4, −1, 1, 2]: −1 + 1 + 2 = 2 is distance 1 from the target, and no triplet hits 1 exactly."),
    txt("M", "Merge Sorted Array with nums1 = [1, 2, 3, 0, 0, 0] (m = 3) and nums2 = [2, 5, 6]: write the final nums1 separated by spaces.", ["1 2 2 3 5 6"],
      "Fill from the back: 6, 5, 3, 2, 2, 1. Writing from the end never overwrites unread values."),
    trace("M", "Counting pairs with sum < 7 in sorted [1, 2, 3, 4, 5]: what does this return?", `
def count_pairs(a, target):
    lo, hi, c = 0, len(a) - 1, 0
    while lo < hi:
        if a[lo] + a[hi] < target:
            c += hi - lo
            lo += 1
        else:
            hi -= 1
    return c

count_pairs([1, 2, 3, 4, 5], 7)`, 6,
      "When a[lo] + a[hi] < target, every partner between lo and hi also works, so add hi − lo at once: 4 (lo = 0) + 2 (lo = 1) = 6. That's O(n) instead of O(n²)."),
    txt("H", "What is the three-pointer, single-pass partition into < pivot, = pivot and > pivot regions usually called?", ["Dutch national flag", "dutch flag", "Dutch national flag algorithm", "3-way partition", "three-way partitioning"],
      "Dijkstra's Dutch National Flag. low, mid and high pointers keep the three regions, and it also powers 3-way quick sort for inputs with many duplicates."),
  ],

  "sliding-window": [
    num("E", "Maximum sum of any subarray of size k = 3 in [2, 1, 5, 1, 3, 2]?", 9,
      "Window sums: 8, 7, 9, 6. The best is [5, 1, 3] = 9. Slide by adding the new element and subtracting the one leaving."),
    num("M", "Longest Substring Without Repeating Characters for \"tmmzuxt\": what is the length?", 5,
      "\"mzuxt\". When the final t arrives, its previous position (0) is already left of the window start, so it doesn't shrink the window."),
    num("M", "Minimum Size Subarray Sum with target = 7 and nums = [2, 3, 1, 2, 4, 3]: what is the minimal length?", 2,
      "[4, 3] sums to 7. Expand right until sum ≥ target, then shrink from the left while it still holds."),
    num("M", "Longest Repeating Character Replacement with s = \"AABABBA\" and k = 1: what is the longest length?", 4,
      "\"BABB\" (indices 2–5) becomes \"BBBB\" with one replacement. A window is valid while its length − (count of its most frequent letter) ≤ k."),
    num("M", "Max Consecutive Ones III with nums = [1,1,1,0,0,0,1,1,1,1,0] and k = 2: what is the longest run of 1s?", 6,
      "Flip the zeros at indices 5 and 10 to get [1,1,1,1,1,1] at indices 5–10. The window may hold at most k zeros."),
    num("M", "Fruit Into Baskets with fruits = [1, 2, 3, 2, 2]: how many fruits can you collect?", 4,
      "[2, 3, 2, 2] uses two types. It's the longest window with at most 2 distinct values."),
    txt("M", "Minimum Window Substring with s = \"ADOBECODEBANC\" and t = \"ABC\": what is the window?", ["BANC"],
      "Expand until all of A, B and C are covered, then shrink. The smallest covering window is \"BANC\"."),
    num("M", "Find All Anagrams in a String with s = \"cbaebabacd\" and p = \"abc\": how many start indices are there?", 2,
      "Indices 0 (\"cba\") and 6 (\"bac\"). A fixed window of length 3 with letter counts compared in O(26)."),
    cx("M", "What is the time complexity of this variable-size window?", `
def longest_unique(s):
    seen, left, best = set(), 0, 0
    for right, ch in enumerate(s):
        while ch in seen:
            seen.remove(s[left])
            left += 1
        seen.add(ch)
        best = max(best, right - left + 1)
    return best`, ["n"],
      "The inner while looks nested, but left only moves forward and never passes right, so each character is added and removed at most once: O(n) amortised."),
    cx("M", "What is the time complexity of this brute force?", `
def longest_unique(s):
    best = 0
    for i in range(len(s)):
        for j in range(i + 1, len(s) + 1):
            if len(set(s[i:j])) == j - i:
                best = max(best, j - i)
    return best`, ["n^3"],
      "O(n²) substrings, each checked by building a set in O(n): O(n³). The sliding window does it in O(n)."),
    mc("M", "Why does the shrink-while-sum-≥-target window fail for Minimum Size Subarray Sum when the array has negative numbers?", ["Shrinking can raise the sum, so the window sum is no longer monotonic", "Negative numbers overflow", "The window can't start at index 0", "It needs a hash map of counts"], 0,
      "The window works because adding increases the sum and removing decreases it. Negatives break that, so use prefix sums with a monotonic deque instead.", {
        notes: ["Correct.", "Overflow isn't the issue.", "Starting position isn't the issue.", "Counts don't fix the lost monotonicity."],
      }),
    ord("M", "Order the steps of a variable-size sliding window.", [
      "Extend the window by moving right and adding a[right]",
      "While the window breaks the constraint, remove a[left] and move left",
      "Record the answer for the now-valid window",
      "Repeat until right reaches the end",
    ], "Expand, restore validity, record. Both pointers only move forward, so the whole scan is O(n)."),
    ms("M", "Which of these need a monotonic deque rather than a plain running sum or count?", ["Sliding Window Maximum", "Shortest subarray with sum ≥ K when values can be negative", "Maximum sum of a fixed-size window", "Longest substring without repeating characters"], [0, 1],
      "A deque keeps window maxima or candidate prefix sums in order. A fixed-size sum is just add and subtract, and the unique-substring window uses a set or last-seen map."),
    txt("M", "Sliding Window Maximum on [1, 3, −1, −3, 5, 3, 6, 7] with k = 3: write the output separated by spaces.", ["3 3 5 5 6 7"],
      "Windows: [1,3,−1] → 3, [3,−1,−3] → 3, [−1,−3,5] → 5, [−3,5,3] → 5, [5,3,6] → 6, [3,6,7] → 7."),
    num("H", "Subarrays with exactly K = 2 different integers in [1, 2, 1, 2, 3]: how many are there?", 7,
      "atMost(2) − atMost(1) = 12 − 5 = 7: [1,2], [2,1], [1,2], [2,3], [1,2,1], [2,1,2], [1,2,1,2]."),
    txt("E", "Exactly(K) = atMost(K) − atMost(?). What goes in the blank?", ["K-1", "k - 1", "K minus 1"],
      "Subarrays with exactly K distinct values are those with at most K minus those with at most K − 1. Each atMost is a simple shrinkable window."),
    num("M", "Maximum Average Subarray I with nums = [1, 12, −5, −6, 50, 3] and k = 4: what is the maximum average?", 12.75,
      "Window sums: 2, 51, 42. The best is 51 / 4 = 12.75.", { tolerance: 0.001 }),
  ],

  "prefix-sums": [
    num("E", "For a = [3, 1, 4, 1, 5], what is the sum of a[1..3] (inclusive, 0-based) using prefix sums?", 6,
      "P = [0, 3, 4, 8, 9, 14]. sum(1..3) = P[4] − P[1] = 9 − 3 = 6, which is 1 + 4 + 1."),
    txt("E", "With P[0] = 0 and P[i + 1] = P[i] + a[i], sum(a[i..j]) = P[j + 1] − ? (fill in the blank)", ["P[i]", "prefix[i]", "P(i)"],
      "P[j + 1] holds a[0..j] and P[i] holds a[0..i − 1]. Subtracting leaves exactly a[i..j]."),
    num("M", "Find Pivot Index for [1, 7, 3, 6, 5, 6]?", 3,
      "Total = 28. At index 3, the left sum is 11 and the right sum is 28 − 11 − 6 = 11."),
    num("M", "Subarray Sums Divisible by K with nums = [4, 5, 0, −2, −3, 1] and k = 5: how many are there?", 7,
      "Count prefix sums by remainder mod k (normalised to be non-negative). Remainder counts {0: 2, 4: 4, 2: 1} give C(2,2) + C(4,2) = 1 + 6 = 7."),
    num("M", "Contiguous Array (equal 0s and 1s) on [0, 1, 1, 0, 1, 1, 1, 0]: what is the longest length?", 4,
      "Map 0 → −1 and look for repeated prefix sums. Prefix 0 appears at positions 0 and 4, so [0, 1, 1, 0] has length 4. No longer balanced span exists."),
    num("M", "Using a 2-D prefix sum on [[1,2,3],[4,5,6],[7,8,9]], what is the sum of rows 1–2 and columns 1–2 (0-based, inclusive)?", 28,
      "5 + 6 + 8 + 9 = 28. With prefix sums: S(3,3) − S(1,3) − S(3,1) + S(1,1) = 45 − 6 − 12 + 1 = 28."),
    num("M", "Difference array: start with five zeros, add 2 to indices 1..3 and add 3 to indices 2..4. What is the value at index 3?", 5,
      "diff[1] += 2, diff[4] −= 2, diff[2] += 3, diff[5] −= 3. The prefix sum gives [0, 2, 5, 5, 3]."),
    txt("M", "Corporate Flight Bookings with n = 5 and bookings [[1,2,10], [2,3,20], [2,5,25]]: write the seat totals separated by spaces.", ["10 55 45 25 25"],
      "Add each booking to diff[first] and subtract at diff[last + 1], then take prefix sums: 10, 10 + 20 + 25 = 55, 45, 25, 25."),
    cx("M", "Build once, then answer q range-sum queries. What is the total time?", `
def answer(a, queries):
    P = [0]
    for x in a:
        P.append(P[-1] + x)
    return [P[j + 1] - P[i] for i, j in queries]`, ["n + q", "q + n"],
      "O(n) to build and O(1) per query."),
    cx("E", "Without prefix sums, what is the worst-case time for q queries?", `
def answer(a, queries):
    return [sum(a[i:j + 1]) for i, j in queries]`, ["n * q", "nq", "q * n", "qn"],
      "Each query can span the whole array, so it's O(n) per query and O(n · q) in total."),
    num("M", "Subarray Sum Equals K with nums = [1, −1, 0] and k = 0: how many subarrays sum to 0?", 3,
      "[1, −1], [0] and [1, −1, 0]. Negatives and zeros are exactly why a window fails here and prefix counts work."),
    mc("M", "In Subarray Sum Equals K, why do we start the count map with {0: 1}?", ["It counts subarrays that start at index 0 (the whole prefix sums to k)", "To avoid dividing by zero", "So the map is never empty", "It handles negative numbers"], 0,
      "If the prefix sum itself equals k, then s − k = 0 must already be counted once for the empty prefix.", {
        notes: ["Correct.", "Nothing is divided.", "Emptiness isn't the issue.", "Negatives work either way."],
      }),
    ord("M", "Order the steps of the prefix-sum hash-map count for Subarray Sum Equals K.", [
      "Initialise count = {0: 1} and s = 0",
      "For each x, add it to the running sum s",
      "Add count[s − k] to the answer",
      "Increment count[s]",
    ], "Looking up before inserting makes sure a subarray never pairs a prefix with itself (that would only matter when k = 0)."),
    ms("M", "Which problems are naturally solved with prefix sums (or products)?", ["Range Sum Query – Immutable", "Product of Array Except Self", "Number of Islands", "Continuous Subarray Sum"], [0, 1, 3],
      "Range sums, prefix/suffix products and remainder prefix sums are all the same idea. Islands is a graph traversal."),
    num("H", "Continuous Subarray Sum with nums = [23, 2, 4, 6, 7] and k = 6: what is the length of the shortest subarray (length ≥ 2) whose sum is a multiple of 6?", 2,
      "[2, 4] sums to 6. Prefix sums mod 6 are 5, 1, 5, 5, 0; remainder 5 after index 0 and again after index 2 marks the subarray [2, 4]."),
    num("M", "With prefix XORs of a = [1, 3, 4, 8], what is the XOR of a[1..3]?", 15,
      "3 XOR 4 = 7, then 7 XOR 8 = 15. Prefix XOR works like prefix sums because x XOR x = 0."),
  ],

  "binary-search": [
    trace("E", "How many times is mid checked when searching for 7?", `
def search(a, t):
    lo, hi, checks = 0, len(a) - 1, 0
    while lo <= hi:
        mid = (lo + hi) // 2
        checks += 1
        if a[mid] == t:
            return checks
        if a[mid] < t:
            lo = mid + 1
        else:
            hi = mid - 1
    return checks

search([1, 3, 5, 7, 9, 11], 7)`, 3,
      "mid = 2 (5 < 7) → lo = 3. mid = 4 (9 > 7) → hi = 3. mid = 3 → found on the third check."),
    num("M", "What is the maximum number of comparisons binary search needs on a sorted array of 1,000 elements?", 10,
      "Each step halves the range, and 2¹⁰ = 1024 > 1000, so at most 10 checks."),
    num("M", "Search Insert Position in [1, 3, 5, 6] for target 2?", 1,
      "The lower bound (first element ≥ 2) is 3 at index 1."),
    txt("M", "Find First and Last Position of 8 in [5, 7, 7, 8, 8, 10]: write the two indices separated by a space.", ["3 4"],
      "Run lower_bound(8) = 3, then lower_bound(9) − 1 = 4. That's two binary searches, O(log n)."),
    num("M", "Find Minimum in Rotated Sorted Array [4, 5, 6, 7, 0, 1, 2]: at what index is the minimum?", 4,
      "Compare mid with the right end. If a[mid] > a[hi], the minimum is to the right; otherwise it's at mid or to the left."),
    num("M", "Search in Rotated Sorted Array [4, 5, 6, 7, 0, 1, 2] for target 6: what index is returned?", 2,
      "At each step one half is sorted. Check whether the target lies inside the sorted half's range and discard the other half."),
    num("M", "Single Element in a Sorted Array [1, 1, 2, 3, 3, 4, 4, 8, 8]: which value appears once?", 2,
      "Before the single element, pairs start at even indices; after it, at odd indices. Binary search on that parity."),
    num("H", "What is floor(√2147395599)? (This is the integer sqrt that overflows if you compute mid · mid in 32-bit.)", 46339,
      "46340² = 2,147,395,600, which is one more than the input, so the answer is 46339. Compare mid ≤ x / mid, or use 64-bit math, to avoid overflow."),
    cx("E", "What is the time complexity?", `
def bsearch(a, t):
    lo, hi = 0, len(a)
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] < t:
            lo = mid + 1
        else:
            hi = mid
    return lo`, ["log n"],
      "The range [lo, hi) halves every iteration."),
    cx("M", "Searching an m × n matrix whose rows are sorted and each row starts after the previous one ends (treated as one flat sorted array): what is the time complexity?", `
def search_matrix(g, t):
    m, n = len(g), len(g[0])
    lo, hi = 0, m * n - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        v = g[mid // n][mid % n]
        ...`, ["log(m * n)", "log(mn)", "log m + log n", "log(m*n)", "log(nm)"],
      "Binary search over m · n virtual positions takes log(m · n) = log m + log n steps."),
    cx("M", "n queries, each a binary search over a sorted array of length m. What is the time complexity?", `
def answer(sorted_a, queries):
    return [bisect_left(sorted_a, q) for q in queries]`, ["n log m", "n * log m"],
      "Each query costs O(log m), and there are n of them."),
    mc("M", "Why write mid = lo + (hi − lo) / 2 instead of (lo + hi) / 2 in Java or C++?", ["lo + hi can overflow a 32-bit int for large indices", "It rounds differently", "It is faster", "It avoids negative indices"], 0,
      "Both give the same value when no overflow happens, but lo + hi can exceed 2³¹ − 1. Python ints don't overflow, so it matters in fixed-width languages.", {
        notes: ["Correct.", "Same rounding for non-negative values.", "No measurable difference.", "Indices are non-negative either way."],
      }),
    mc("H", "A loop uses `while lo < hi: mid = (lo + hi) // 2; if ok(mid): lo = mid else: hi = mid − 1`. What goes wrong when hi = lo + 1?", ["mid equals lo, so if ok(mid) holds, lo never changes and the loop never ends", "It skips the answer", "It returns an index out of range", "Nothing; it's correct"], 0,
      "When you move lo = mid, round mid up: mid = (lo + hi + 1) // 2. Match the rounding to the side that keeps mid.", {
        notes: ["Correct.", "The issue is non-termination.", "Indices stay in range.", "It loops forever on two elements."],
      }),
    ord("M", "Order the steps of a lower-bound binary search (first index with a[i] ≥ t).", [
      "Set lo = 0 and hi = n (half-open range)",
      "While lo < hi, compute mid = (lo + hi) // 2",
      "If a[mid] < t, set lo = mid + 1; otherwise set hi = mid",
      "Return lo (it equals n if every element is < t)",
    ], "The invariant: everything left of lo is < t and everything at or right of hi is ≥ t. When they meet, lo is the boundary."),
    ms("M", "Which of these can be solved with binary search?", ["First Bad Version", "Integer square root", "Median of Two Sorted Arrays", "Longest Substring Without Repeating Characters"], [0, 1, 2],
      "All three search a monotonic predicate or a partition point. The substring problem is a sliding window."),
    txt("M", "Which Python bisect function returns the **leftmost** insertion point for a value?", ["bisect_left", "bisect.bisect_left"],
      "bisect_left gives the first index with a[i] ≥ x (lower bound). bisect_right / bisect gives the first index with a[i] > x."),
    num("H", "Median of Two Sorted Arrays with nums1 = [1, 2] and nums2 = [3, 4]?", 2.5,
      "The merged array is [1, 2, 3, 4], so the median is (2 + 3) / 2 = 2.5. The O(log(min(m, n))) solution binary searches the partition of the shorter array.", { tolerance: 0.001 }),
    trace("M", "What does lower_bound([1, 2, 2, 2, 3], 2) return?", `
def lower_bound(a, t):
    lo, hi = 0, len(a)
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] < t:
            lo = mid + 1
        else:
            hi = mid
    return lo`, 1,
      "The first index holding a value ≥ 2 is 1. mid = 2 → hi = 2, mid = 1 → hi = 1, mid = 0 → lo = 1."),
  ],

  "search-on-answer": [
    num("M", "Koko Eating Bananas with piles = [3, 6, 7, 11] and h = 8: what is the minimum speed?", 4,
      "At speed 4: 1 + 2 + 2 + 3 = 8 hours, which fits. At speed 3: 1 + 2 + 3 + 4 = 10 hours, which doesn't."),
    num("M", "Koko with piles = [30, 11, 23, 4, 20] and h = 6: what is the minimum speed?", 23,
      "At 23: 2 + 1 + 1 + 1 + 1 = 6 hours. At 22: 30 and 23 each take 2 hours, so 7 hours, which is too many."),
    num("M", "Capacity To Ship Packages Within D Days with weights 1..10 and days = 5: what is the minimum capacity?", 15,
      "Capacity 15 ships [1–5], [6, 7], [8], [9], [10]. 14 needs 6 days. Search capacities between max(w) = 10 and sum(w) = 55."),
    num("M", "Find the Smallest Divisor with nums = [1, 2, 5, 9] and threshold = 6?", 5,
      "Divisor 5: 1 + 1 + 1 + 2 = 5 ≤ 6. Divisor 4: 1 + 1 + 2 + 3 = 7 > 6."),
    num("M", "Minimum Number of Days to Make m Bouquets with bloomDay = [1, 10, 3, 10, 2], m = 3, k = 1?", 3,
      "By day 3, flowers 0, 2 and 4 have bloomed, which makes 3 single-flower bouquets."),
    num("H", "Split Array Largest Sum with nums = [7, 2, 5, 10, 8] and k = 2: what is the minimised largest sum?", 18,
      "[7, 2, 5] | [10, 8] gives sums 14 and 18. The check greedily packs subarrays under a candidate limit and counts how many it needs."),
    num("M", "Magnetic Force Between Two Balls with positions [1, 2, 3, 4, 7] and m = 3: what is the maximum minimum distance?", 3,
      "Place balls at 1, 4 and 7 (gaps of 3). Distance 4 fails: after 1 the next allowed spot is ≥ 5, which is 7, and then there is no room for a third ball."),
    cx("M", "Koko-style search: n piles, the largest pile is M. What is the time complexity?", `
def min_speed(piles, h):
    lo, hi = 1, max(piles)
    while lo < hi:
        k = (lo + hi) // 2
        if sum((p + k - 1) // k for p in piles) <= h:
            hi = k
        else:
            lo = k + 1
    return lo`, ["n log M", "n * log M", "n log m"],
      "log M binary-search steps, each an O(n) feasibility pass."),
    mc("M", "What property makes a problem suitable for searching on the answer?", ["Feasibility is monotonic: if x works, every larger (or smaller) x works too", "The input array is sorted", "The answer is always a power of two", "There is a unique optimal subarray"], 0,
      "You binary search the answer space, not the input, so the input doesn't need to be sorted. What you need is a yes/no check that flips exactly once.", {
        notes: ["Correct.", "The input usually isn't sorted.", "Any integer range works.", "Irrelevant."],
      }),
    ord("M", "Order the steps of a search-on-answer solution.", [
      "Choose the range [lo, hi] that must contain the answer",
      "Write feasible(x), a greedy or linear check",
      "Binary search for the first (or last) x where feasible flips",
      "Return the boundary value",
    ], "The bounds come from the problem (e.g. max(weights)..sum(weights)), and the check is usually an O(n) greedy pass."),
    ms("M", "Which problems are typically solved by binary searching the answer?", ["Koko Eating Bananas", "Capacity To Ship Packages Within D Days", "Magnetic Force Between Two Balls", "Two Sum"], [0, 1, 2],
      "Minimise a maximum or maximise a minimum with a monotonic check. Two Sum is a hash-map lookup."),
    mc("H", "To **maximise the minimum** distance (e.g. placing balls), which boundary do you search for?", ["The last x where feasible(x) is true", "The first x where feasible(x) is true", "The x where feasible changes from false to true", "Any x where feasible(x) is true"], 0,
      "Larger distances are harder to satisfy, so feasible goes true…true, false…false. You want the largest true. Minimise-a-maximum problems flip the other way and want the first true.", {
        notes: ["Correct.", "That would be the smallest feasible distance, which is trivially 1.", "Feasible goes from true to false here.", "You need the optimum, not any feasible value."],
      }),
    num("M", "Kth Smallest Element in a Sorted Matrix [[1,5,9],[10,11,13],[12,13,15]] with k = 8?", 13,
      "Sorted values: 1, 5, 9, 10, 11, 12, 13, 13, 15. The 8th is 13. Binary search on the value, counting entries ≤ mid with a staircase walk."),
    num("E", "What is the smallest integer x with x³ ≥ 1000?", 10,
      "10³ = 1000. Binary search on x with the check x³ ≥ 1000 is the simplest search on an answer."),
    num("M", "About how many feasibility checks does a binary search over the answer range [1, 10⁹] need?", 30,
      "log₂(10⁹) ≈ 29.9, so about 30 checks. Even huge ranges are cheap.", { tolerance: 1 }),
  ],
};
