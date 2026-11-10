import type { QuizQuestion } from "../types";
import { cx, mc, ms, num, ord, trace, txt } from "./helpers";

// Third wave of DSA questions (foundations and array patterns), sized so every topic can feed three
// disjoint pools (quick / topic / mastery). Weighted towards hard: code tracing, complexity of
// unfamiliar code, edge cases and "which approach fails and why". Every `trace` snippet is a
// complete program that prints its answer, so the keys can be machine-checked.
export const dsaBankG: Record<string, QuizQuestion[]> = {
  complexity: [
    cx("M", "What is the time complexity?", `
def f(n):
    total = 0
    i = 1
    while i * i <= n:
        total += i
        i += 1
    return total`, ["sqrt n", "√n", "n^0.5", "n^(1/2)"],
      "The loop stops once i² > n, so it runs about √n times."),
    cx("H", "What is the time complexity of g(n)?", `
def g(n):
    if n <= 1:
        return 1
    return g(n // 2) + g(n // 2) + sum(range(n))  # sum(range(n)) is O(n)`, ["n log n"],
      "T(n) = 2T(n/2) + O(n): two half-size calls plus linear work per call. That's merge sort's recurrence, O(n log n)."),
    cx("H", "What is the time complexity?", `
def h(n):
    count = 0
    for i in range(1, n + 1):
        j = i
        while j <= n:
            count += 1
            j += i
    return count`, ["n log n"],
      "For each i the inner loop runs n / i times; n/1 + n/2 + … + n/n = n · H(n) ≈ n ln n."),
    cx("M", "What is the time complexity in terms of n = len(words) and L = max word length?", `
def group(words):
    groups = {}
    for w in words:
        key = "".join(sorted(w))
        groups.setdefault(key, []).append(w)
    return groups`, ["n L log L", "n * L log L", "nLlogL"],
      "Each word is sorted in O(L log L); doing it n times gives O(n · L log L)."),
    cx("H", "What is the worst-case time complexity?", `
def dedupe(s):
    out = ""
    for ch in s:
        if ch not in out:
            out += ch
    return out`, ["n^2"],
      "`ch not in out` scans a string of up to n characters and `out += ch` copies it, so each iteration is O(n): O(n²) overall."),
    cx("M", "What is the time complexity?", `
def f(n):
    s = 0
    for i in range(n):
        for j in range(i):
            for k in range(j):
                s += 1
    return s`, ["n^3"],
      "The loops count triples k < j < i, which is C(n, 3) ≈ n³/6: still Θ(n³)."),
    cx("H", "What is the time complexity of fib(n) with the cache?", `
from functools import lru_cache

@lru_cache(maxsize=None)
def fib(n):
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)`, ["n"],
      "Each distinct n in 0..n is computed once and every later call is a cache hit, so O(n) total."),
    mc("H", "A loop doubles a dynamic array's capacity whenever it's full. Appending n items costs O(n) total. If the array instead grew by 100 slots each time, the total cost of n appends would be…",
      ["O(n)", "O(n log n)", "O(n²)", "O(n · 100)"], 2,
      "Copies happen every 100 appends and copy 100, 200, 300, … elements: about n²/200 in total, so O(n²). Geometric growth is what makes appends amortised O(1)."),
    mc("M", "Which recurrence describes merge sort?",
      ["T(n) = T(n − 1) + O(n)", "T(n) = 2T(n/2) + O(n)", "T(n) = T(n/2) + O(1)", "T(n) = 2T(n/2) + O(1)"], 1,
      "Two halves plus a linear merge: T(n) = 2T(n/2) + O(n) = O(n log n)."),
    mc("H", "By the Master Theorem, T(n) = 4T(n/2) + O(n) is…", ["O(n log n)", "O(n²)", "O(n² log n)", "O(n)"], 1,
      "a = 4, b = 2, so n^(log₂4) = n². That beats the O(n) combine work, so the leaves dominate: O(n²)."),
    mc("H", "By the Master Theorem, T(n) = 2T(n/2) + O(n²) is…", ["O(n²)", "O(n² log n)", "O(n log n)", "O(n³)"], 0,
      "n^(log₂2) = n, and the combine work n² dominates it, so the top level wins: O(n²)."),
    num("M", "With about 10⁸ simple operations per second, roughly how many seconds does an O(n²) algorithm take for n = 10⁵?", 100,
      "(10⁵)² = 10¹⁰ operations ÷ 10⁸ per second = 100 seconds: far too slow for a typical 1–2 s limit.", { tolerance: 0 }),
    num("M", "How many times does the loop body run for n = 1000?", 10,
      "i takes values 1, 2, 4, …, 512: ten values below 1000.",
      { context: "```python\ni = 1\nwhile i < 1000:\n    # body\n    i *= 2\n```" }),
    trace("M", "What does this print?", `
count = 0
n = 16
i = n
while i > 0:
    for j in range(i):
        count += 1
    i //= 2
print(count)`, 31,
      "16 + 8 + 4 + 2 + 1 = 31. The geometric series is < 2n, so this pattern is O(n), not O(n log n)."),
    ms("H", "Which of these operations are O(n) in CPython (n = size of the list or string)?",
      ["`x in some_list`", "`some_list.pop()`", "`some_list.pop(0)`", "`s[1:]` on a string", "`d[key]` on a dict"], [0, 2, 3],
      "Membership in a list scans it, pop(0) shifts every element, and slicing copies. pop() from the end and dict lookups are O(1) (average)."),
    txt("H", "An algorithm must read every one of its n inputs. Using Ω-notation, what lower bound does that give its running time?", ["Ω(n)", "omega(n)", "Omega(n)", "n"],
      "If every input must be looked at, no algorithm can do better than linear time: Ω(n)."),
    mc("H", "Why is the 0/1 knapsack DP, O(n · W), not considered polynomial time?",
      ["Because W can be negative", "Because W is a number, and its input size is log W bits, so n · W is exponential in the input size", "Because the DP table is two-dimensional", "Because it uses recursion"], 1,
      "Running time polynomial in the numeric value of W but exponential in its bit length is called pseudo-polynomial."),
    ord("M", "Order these growth rates from slowest-growing to fastest-growing.",
      ["log n", "√n", "n", "n log n", "n²", "2ⁿ", "n!"],
      "log n < √n < n < n log n < n² < 2ⁿ < n! for large n."),
    cx("H", "What is the time complexity of this two-pointer loop?", `
def longest(a, k):
    best = left = total = 0
    for right in range(len(a)):
        total += a[right]
        while total > k:
            total -= a[left]
            left += 1
        best = max(best, right - left + 1)
    return best`, ["n"],
      "left only moves forward and can move at most n times in total, so the nested while adds O(n) overall: O(n)."),
  ],

  "arrays-strings": [
    trace("M", "What does this print?", `
nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4]
best = cur = nums[0]
for x in nums[1:]:
    cur = max(x, cur + x)
    best = max(best, cur)
print(best)`, 6, "Kadane's algorithm: the best subarray is [4, −1, 2, 1] with sum 6."),
    trace("H", "What does this print?", `
nums = [2, 3, -2, 4, -1]
hi = lo = best = nums[0]
for x in nums[1:]:
    cands = (x, hi * x, lo * x)
    hi, lo = max(cands), min(cands)
    best = max(best, hi)
print(best)`, 48, "Tracking both max and min products lets the −1 flip the large negative product: 2·3·(−2)·4·(−1) = 48."),
    trace("M", "What does this print?", `
a = [1, 2, 3, 4, 5, 6, 7]
k = 3 % len(a)
a.reverse()
a[:k] = reversed(a[:k])
a[k:] = reversed(a[k:])
print(a[0] * 100 + a[1] * 10 + a[2])`, 567, "Rotating right by 3 gives [5, 6, 7, 1, 2, 3, 4]; the first three digits are 5, 6, 7."),
    trace("H", "What does this print?", `
nums = [3, 4, -1, 1]
n = len(nums)
for i in range(n):
    while 1 <= nums[i] <= n and nums[nums[i] - 1] != nums[i]:
        j = nums[i] - 1
        nums[i], nums[j] = nums[j], nums[i]
ans = n + 1
for i in range(n):
    if nums[i] != i + 1:
        ans = i + 1
        break
print(ans)`, 2, "Cyclic placement puts 1, 3, 4 in their slots; index 1 doesn't hold 2, so the first missing positive is 2."),
    trace("M", "What does this print?", `
nums = [1, 2, 3, 4]
n = len(nums)
out = [1] * n
left = 1
for i in range(n):
    out[i] = left
    left *= nums[i]
right = 1
for i in range(n - 1, -1, -1):
    out[i] *= right
    right *= nums[i]
print(sum(out))`, 50, "Products except self are [24, 12, 8, 6], summing to 50."),
    trace("M", "What does this print?", `
s = "the sky  is blue"
print(len(" ".join(reversed(s.split()))))`, 15,
      "split() collapses the double space: 'blue is sky the' has 15 characters."),
    trace("H", "What does this print?", `
def max_area(h):
    l, r, best = 0, len(h) - 1, 0
    while l < r:
        best = max(best, (r - l) * min(h[l], h[r]))
        if h[l] < h[r]:
            l += 1
        else:
            r -= 1
    return best
print(max_area([1, 8, 6, 2, 5, 4, 8, 3, 7]))`, 49, "Lines at indices 1 (height 8) and 8 (height 7): width 7 × height 7 = 49."),
    mc("H", "Kadane's algorithm initialises `best = 0` instead of `best = nums[0]`. On which input does it return a wrong answer?",
      ["[1, 2, 3]", "[−3, −1, −2]", "[0, 0]", "[5, −10, 5]"], 1,
      "With all negative numbers the true answer is the largest element (−1), but best = 0 is never beaten."),
    mc("M", "Which approach rotates an n × n matrix 90° clockwise in place?",
      ["Reverse each row, then transpose", "Transpose, then reverse each row", "Transpose twice", "Reverse the rows' order, then reverse each column"], 1,
      "Transpose then reverse each row gives a clockwise rotation (reversing the row order then transposing also works)."),
    mc("H", "Next Permutation of [1, 3, 5, 4, 2] is…", ["[1, 4, 2, 3, 5]", "[1, 4, 5, 3, 2]", "[1, 5, 2, 3, 4]", "[1, 3, 5, 2, 4]"], 0,
      "The first dip from the right is 3 (index 1). Swap it with the smallest larger value to its right (4) → [1, 4, 5, 3, 2], then reverse the suffix → [1, 4, 2, 3, 5]."),
    ms("H", "Boyer–Moore majority vote on [2, 2, 1, 1, 1, 2, 2]: which statements are true?",
      ["The final candidate is 2", "The count never drops below 0", "A second pass is needed only if a majority isn't guaranteed to exist", "It uses O(n) extra space"], [0, 1, 2],
      "Pairs of different values cancel; 2 survives. The algorithm uses O(1) space, and without a guarantee you must verify the candidate with a second count."),
    txt("M", "Spiral order of the matrix [[1,2,3],[4,5,6],[7,8,9]] as a comma-separated list?", ["1,2,3,6,9,8,7,4,5", "1, 2, 3, 6, 9, 8, 7, 4, 5"],
      "Top row → right column → bottom row reversed → left column upward → centre."),
    txt("H", "String Compression on ['a','a','b','b','c','c','c'] produces the characters…", ["a2b2c3"],
      "Each run becomes the character followed by its count when the count exceeds 1."),
    num("M", "How many elements must shift when you insert at index 2 of a 10-element array?", 8,
      "Elements at indices 2..9 move right by one: 8 shifts."),
    trace("H", "What does this print?", `
def trap(h):
    l, r = 0, len(h) - 1
    lm = rm = water = 0
    while l < r:
        if h[l] < h[r]:
            lm = max(lm, h[l]); water += lm - h[l]; l += 1
        else:
            rm = max(rm, h[r]); water += rm - h[r]; r -= 1
    return water
print(trap([4, 2, 0, 3, 2, 5]))`, 9, "Water above each bar: 0, 2, 4, 1, 2, 0 → 9."),
    mc("M", "In Java, `s1 == s2` for two String objects with equal contents built at runtime usually returns…",
      ["true, because strings are compared by value", "false, because == compares references", "a compile error", "true only for strings under 16 characters"], 1,
      "== compares object identity; use equals() for content. Literals may be interned, but runtime-built strings usually aren't."),
    mc("H", "Which technique finds all duplicates in an array whose values are in 1..n using O(1) extra space without sorting?",
      ["A hash set", "Negating nums[|x| − 1] as a 'seen' marker", "Binary search", "A monotonic stack"], 1,
      "The index acts as the hash: when you find nums[|x| − 1] already negative, x has been seen before."),
    ord("H", "Order the steps of Next Permutation.",
      ["Find the largest i with a[i] < a[i + 1]", "Find the largest j > i with a[j] > a[i]", "Swap a[i] and a[j]", "Reverse the suffix starting at i + 1"],
      "Locate the dip, swap with the smallest larger value to its right (the last one that's larger), then reverse the descending suffix to make it ascending."),
    cx("M", "What is the time complexity?", `
def build_reversed(nums):
    out = []
    for x in nums:
        out.insert(0, x)   # insert at the front
    return out`, ["n^2"],
      "insert(0, x) shifts every existing element, so the i-th insert costs O(i): 1 + 2 + … + n = O(n²). Append then reverse once for O(n)."),
    mc("H", "Set Matrix Zeroes in O(1) extra space uses which idea?",
      ["A boolean matrix of the same size", "The first row and first column as marker storage, with two flags for themselves", "Sorting each row", "Recursion on sub-matrices"], 1,
      "Mark zeros in row 0 / column 0, remember whether row 0 and column 0 themselves need zeroing, then fill."),
    trace("M", "What does this print?", `
prices = [7, 1, 5, 3, 6, 4]
lo, best = float("inf"), 0
for p in prices:
    lo = min(lo, p)
    best = max(best, p - lo)
print(best)`, 5, "Buy at 1, sell at 6: profit 5."),
  ],

  hashing: [
    trace("M", "What does this print?", `
def two_sum(nums, target):
    seen = {}
    for i, x in enumerate(nums):
        if target - x in seen:
            return seen[target - x] * 10 + i
        seen[x] = i
print(two_sum([3, 2, 4], 6))`, 12, "3 is checked first and stored; 2 needs 4 (not seen); 4 needs 2 → indices 1 and 2, printed as 12."),
    trace("H", "What does this print?", `
def longest_consecutive(nums):
    s = set(nums)
    best = 0
    for x in s:
        if x - 1 not in s:
            y = x
            while y + 1 in s:
                y += 1
            best = max(best, y - x + 1)
    return best
print(longest_consecutive([100, 4, 200, 1, 3, 2, 5, 101]))`, 5, "1, 2, 3, 4, 5 is the longest run."),
    trace("M", "What does this print?", `
from collections import Counter
words = ["eat", "tea", "tan", "ate", "nat", "bat"]
groups = Counter("".join(sorted(w)) for w in words)
print(len(groups))`, 3, "Keys aet, ant and abt: three groups."),
    trace("H", "What does this print?", `
def subarray_sum(nums, k):
    count = {0: 1}
    prefix = ans = 0
    for x in nums:
        prefix += x
        ans += count.get(prefix - k, 0)
        count[prefix] = count.get(prefix, 0) + 1
    return ans
print(subarray_sum([1, -1, 1, -1, 1], 0))`, 6,
      "Prefix sums 0,1,0,1,0,1: zero-sum subarrays pair equal prefixes. Three 0s give 3 pairs, three 1s give 3 pairs: 6."),
    mc("H", "Java 8+ HashMap turns a long bucket chain into a balanced tree. What does that change?",
      ["Average lookup becomes O(log n)", "Worst-case lookup in that bucket becomes O(log n) instead of O(n)", "Insertion order is preserved", "Keys no longer need hashCode()"], 1,
      "Treeification bounds the cost of pathological collisions; average-case lookups are still O(1)."),
    mc("M", "With open addressing, why does deletion need a tombstone instead of emptying the slot?",
      ["To save memory", "So lookups for keys further along the probe sequence don't stop early at the hole", "To keep the load factor constant", "Because hash functions can't return null"], 1,
      "A lookup stops at the first empty slot; emptying a slot in the middle of a probe chain would hide keys after it."),
    mc("H", "An attacker sends thousands of keys that all hash to the same bucket. What is this attack, and the standard defence?",
      ["SQL injection; parameterised queries", "Hash flooding; randomised hash seeds (and tree buckets)", "Cache poisoning; TTLs", "Replay; nonces"], 1,
      "Hash flooding degrades a table to O(n) per operation; randomised seeds stop attackers predicting collisions."),
    ms("M", "Which make good Python dictionary keys?", ["(3, 4)", "[3, 4]", "frozenset({1, 2})", "{'a': 1}", "'abc'"], [0, 2, 4],
      "Keys must be hashable (immutable): tuples, frozensets and strings work; lists and dicts don't."),
    num("M", "A hash table has 12 entries and 16 buckets. What is its load factor (as a decimal)?", 0.75,
      "α = entries / buckets = 12 / 16 = 0.75, the usual Java resize threshold.", { tolerance: 0.001 }),
    txt("H", "What is the canonical key for grouping anagrams in O(L) per word over lowercase letters?", ["26-count tuple", "letter count tuple", "count tuple", "tuple of 26 counts", "character counts"],
      "A tuple of 26 letter counts avoids the O(L log L) sort."),
    mc("H", "Longest Consecutive Sequence only starts counting at x when x − 1 is absent. Why is that essential?",
      ["It reduces memory use", "It ensures each run is walked once, keeping the total O(n)", "It handles negative numbers", "It avoids hash collisions"], 1,
      "Without it, every element of a run of length L would rewalk the rest of the run, giving O(n²)."),
    trace("M", "What does this print?", `
def is_isomorphic(s, t):
    m1, m2 = {}, {}
    for a, b in zip(s, t):
        if m1.setdefault(a, b) != b or m2.setdefault(b, a) != a:
            return 0
    return 1
print(is_isomorphic("paper", "title") * 10 + is_isomorphic("foo", "bar"))`, 10,
      "'paper' ↔ 'title' maps consistently both ways (1); 'foo' → 'bar' fails because 'o' would map to both 'a' and 'r' (0)."),
    cx("M", "What is the expected time complexity?", `
def has_dup(nums):
    seen = set()
    for x in nums:
        if x in seen:
            return True
        seen.add(x)
    return False`, ["n"], "Each set lookup and insert is O(1) on average: O(n) total."),
    trace("H", "What does this print?", `
from collections import Counter
s, t = "anagram", "nagaram"
diff = Counter(s)
diff.subtract(t)
print(sum(abs(v) for v in diff.values()))`, 0, "Every letter count matches, so all differences are zero."),
    mc("H", "Top K Frequent Elements in O(n) time uses…", ["A heap of size k", "Bucket sort by frequency (index = count)", "Sorting by frequency", "Quickselect only"], 1,
      "Frequencies are at most n, so buckets indexed by count let you read the top k from the highest bucket down in O(n)."),
    ord("M", "Order the steps of inserting into a hash table with separate chaining and resizing.",
      ["Compute hash(key)", "Take hash mod capacity to pick a bucket", "Append or update the entry in that bucket's chain", "If size / capacity exceeds the load factor, allocate a bigger table and rehash every entry"],
      "Hash, pick a bucket, insert, then resize when the load factor is exceeded."),
    num("H", "With 23 people, the birthday paradox gives roughly what percentage chance two share a birthday? (Nearest whole percent.)", 51,
      "1 − ∏(1 − i/365) for i < 23 ≈ 0.507, about 51%. Collisions in hash tables arrive much sooner than intuition suggests.", { tolerance: 1 }),
    mc("M", "In C++, `if (counts[key] > 0)` on an unordered_map when key is absent…",
      ["Throws an exception", "Inserts key with value 0 and returns false", "Returns false without modifying the map", "Is undefined behaviour"], 1,
      "operator[] default-constructs a missing entry. Use find() or count() to check without inserting."),
    trace("H", "What does this print?", `
def count_pairs(nums, k):
    seen, pairs = {}, 0
    for x in nums:
        pairs += seen.get(x - k, 0) + (seen.get(x + k, 0) if k else 0)
        seen[x] = seen.get(x, 0) + 1
    return pairs
print(count_pairs([1, 2, 2, 1], 1))`, 4,
      "Pairs with |a − b| = 1: (1,2) at index pairs (0,1),(0,2),(1,3),(2,3) → 4."),
    ms("H", "Which of these break a hash map in Java?",
      ["Overriding equals() but not hashCode()", "Mutating a key's fields after inserting it", "Using an immutable record as a key", "Using a String as a key"], [0, 1],
      "Equal objects must have equal hashes, and a key's hash must not change while it's in the map."),
    mc("H", "Rolling hash h = (h · B + c) mod M. To slide a window of length L one step right, you…",
      ["Recompute from scratch", "Subtract the outgoing char × B^(L−1), multiply by B, add the incoming char (all mod M)", "Multiply by B only", "Add the incoming char only"], 1,
      "Precompute B^(L−1) mod M; each slide is O(1), which is how Rabin–Karp scans in O(n + m) expected time."),
  ],

  sorting: [
    trace("M", "What does this print?", `
def count_inversions(a):
    if len(a) <= 1:
        return a, 0
    mid = len(a) // 2
    l, x = count_inversions(a[:mid])
    r, y = count_inversions(a[mid:])
    out, i, j, inv = [], 0, 0, x + y
    while i < len(l) and j < len(r):
        if l[i] <= r[j]:
            out.append(l[i]); i += 1
        else:
            out.append(r[j]); j += 1; inv += len(l) - i
    return out + l[i:] + r[j:], inv
print(count_inversions([2, 4, 1, 3, 5])[1])`, 3, "Inversions: (2,1), (4,1), (4,3)."),
    trace("H", "What does this print?", `
def partition(a, lo, hi):
    pivot, store = a[hi], lo
    for i in range(lo, hi):
        if a[i] < pivot:
            a[i], a[store] = a[store], a[i]
            store += 1
    a[store], a[hi] = a[hi], a[store]
    return store
a = [9, 3, 7, 1, 8, 5]
print(partition(a, 0, len(a) - 1))`, 2, "Pivot 5: only 3 and 1 are smaller, so the pivot lands at index 2."),
    trace("M", "What does this print?", `
nums = [2, 0, 2, 1, 1, 0]
low, mid, high = 0, 0, len(nums) - 1
while mid <= high:
    if nums[mid] == 0:
        nums[low], nums[mid] = nums[mid], nums[low]; low += 1; mid += 1
    elif nums[mid] == 1:
        mid += 1
    else:
        nums[mid], nums[high] = nums[high], nums[mid]; high -= 1
print(int("".join(map(str, nums))))`, 1122,
      "Dutch National Flag sorts to [0, 0, 1, 1, 2, 2]; as an integer 001122 prints 1122."),
    mc("H", "Why doesn't Dutch National Flag advance mid after swapping with high?",
      ["It would skip a zero", "The value swapped in from high hasn't been examined yet", "high might be negative", "It's an optimisation only"], 1,
      "The element that came from the right end is unknown, so it must be classified before moving on."),
    mc("M", "Which sort is the best choice for nearly sorted input of 10⁶ elements?", ["Selection sort", "Heap sort", "Insertion sort (or Timsort)", "Quick sort with the last element as pivot"], 2,
      "Insertion sort is O(n + inversions); Timsort detects runs. A fixed last-element pivot degrades badly on sorted input."),
    mc("H", "Stable sorting matters when…", ["Sorting integers", "Sorting records by a second key after sorting by a first key", "Sorting in place", "The input has no duplicates"], 1,
      "A stable sort by grade keeps the earlier name order among students with equal grades."),
    ms("M", "Which sorts are stable in their standard forms?", ["Merge sort", "Quick sort", "Insertion sort", "Heap sort", "Counting sort"], [0, 2, 4],
      "Merge, insertion and counting sort keep equal keys in order; standard quick and heap sort don't."),
    num("H", "A comparison sort's decision tree must have at least n! leaves. For n = 4, what is the minimum worst-case number of comparisons (⌈log₂ 24⌉)?", 5,
      "log₂ 24 ≈ 4.58, so at least 5 comparisons in the worst case."),
    txt("H", "Largest Number from [3, 30, 34, 5, 9]?", ["9534330"],
      "Order by a + b > b + a: 9, 5, 34, 3, 30 → 9534330."),
    mc("H", "Radix sort processes digits from least significant to most significant. Why must each digit pass be stable?",
      ["To keep memory O(n)", "So the order established by lower digits survives when higher digits tie", "Because counting sort is unstable otherwise", "It doesn't need to be"], 1,
      "When two numbers share the current digit, their relative order (from earlier passes) must be preserved."),
    cx("M", "What is the time complexity of counting sort with values in [0, k)?", `
def counting_sort(a, k):
    count = [0] * k
    for x in a:
        count[x] += 1
    out = []
    for v in range(k):
        out.extend([v] * count[v])
    return out`, ["n + k", "k + n"], "One pass over the input and one over the value range: O(n + k)."),
    mc("M", "C++ std::sort with a comparator returning `a <= b` causes…", ["A stable sort", "Undefined behaviour, possibly a crash", "A descending sort", "Nothing unusual"], 1,
      "Comparators must be strict weak orderings; returning true for equal elements violates that."),
    trace("H", "What does this print?", `
def quickselect(a, k):
    pivot = a[len(a) // 2]
    lo = [x for x in a if x < pivot]
    eq = [x for x in a if x == pivot]
    hi = [x for x in a if x > pivot]
    if k < len(lo):
        return quickselect(lo, k)
    if k < len(lo) + len(eq):
        return pivot
    return quickselect(hi, k - len(lo) - len(eq))
print(quickselect([7, 10, 4, 3, 20, 15], 2))`, 7, "The element of rank 2 (0-based) in sorted order [3, 4, 7, 10, 15, 20] is 7."),
    mc("H", "What is quickselect's average and worst-case time?", ["O(n log n) / O(n log n)", "O(n) / O(n²)", "O(log n) / O(n)", "O(n) / O(n)"], 1,
      "Each round recurses on one side: n + n/2 + … ≈ 2n on average; consistently bad pivots give O(n²). Median-of-medians makes the worst case O(n)."),
    ord("M", "Order the steps of heap sort (ascending).",
      ["Build a max-heap from the array (O(n))", "Swap the root with the last element of the heap", "Shrink the heap by one", "Sift the new root down", "Repeat until the heap has one element"],
      "Build once, then repeatedly move the max to the end and restore the heap."),
    num("M", "Merge sort on 8 elements: how many levels of merging are there?", 3, "log₂ 8 = 3 levels (pairs, fours, the whole array)."),
    mc("M", "Python's sorted() and Java's Arrays.sort for objects use…", ["Introsort", "Timsort", "Heap sort", "Bubble sort"], 1,
      "Both use Timsort (stable, run-aware). Java uses dual-pivot quicksort for primitive arrays."),
    trace("M", "What does this print?", `
people = [("ana", 3), ("ben", 1), ("cy", 3), ("di", 2)]
people.sort(key=lambda p: (-p[1], p[0]))
print(len(people[1][0]))`, 2,
      "Sorted by score descending, then name: ana(3), cy(3), di(2), ben(1). people[1] is 'cy', length 2."),
    mc("H", "Maximum Gap in O(n) relies on which observation?",
      ["The answer is always between adjacent elements of the input", "With n values spanning R, some gap is ≥ R/(n − 1), so the maximum gap lies between buckets of that width", "Radix sort is O(n) for any input", "Sorting is unnecessary"], 1,
      "Gaps inside a bucket are smaller than the bucket width, so only compare each bucket's min with the previous bucket's max."),
    mc("M", "Which is a valid reason to prefer merge sort over quick sort?", ["It's in place", "Guaranteed O(n log n) and stability", "Smaller constant factors on arrays", "It needs no extra memory"], 1,
      "Merge sort guarantees O(n log n) and stability; quick sort is usually faster in practice and in place."),
    trace("H", "What does this print?", `
a = [5, 1, 4, 2, 8]
swaps = 0
for i in range(len(a)):
    for j in range(len(a) - 1 - i):
        if a[j] > a[j + 1]:
            a[j], a[j + 1] = a[j + 1], a[j]
            swaps += 1
print(swaps)`, 4, "Bubble sort swaps once per inversion; [5, 1, 4, 2, 8] has inversions (5,1), (5,4), (5,2), (4,2) = 4."),
    mc("M", "Chocolate Distribution: minimise max − min over m chosen packets. After sorting, the answer is…",
      ["a[m − 1] − a[0]", "min over i of a[i + m − 1] − a[i]", "a[n − 1] − a[0]", "the median"], 1,
      "Any optimal choice is a contiguous window in sorted order, so slide a window of size m."),
    ms("H", "Which sorting algorithms run in O(n log n) in the worst case?", ["Merge sort", "Heap sort", "Randomised quick sort", "Introsort", "Insertion sort"], [0, 1, 3],
      "Randomised quick sort is O(n log n) expected but O(n²) worst case; introsort falls back to heap sort to guarantee O(n log n)."),
    txt("M", "What is the name of the three-way partitioning problem that sorts an array of 0s, 1s and 2s in one pass?", ["Dutch National Flag", "dutch national flag problem", "Sort Colors", "dutch flag"],
      "Dijkstra's Dutch National Flag problem; LeetCode calls it Sort Colors."),
  ],

  "two-pointers": [
    trace("M", "What does this print?", `
def three_sum_count(nums):
    nums.sort()
    res = 0
    for i in range(len(nums)):
        if i and nums[i] == nums[i - 1]:
            continue
        l, r = i + 1, len(nums) - 1
        while l < r:
            s = nums[i] + nums[l] + nums[r]
            if s < 0: l += 1
            elif s > 0: r -= 1
            else:
                res += 1; l += 1
                while l < r and nums[l] == nums[l - 1]:
                    l += 1
    return res
print(three_sum_count([-1, 0, 1, 2, -1, -4]))`, 2, "The unique triplets are [−1, −1, 2] and [−1, 0, 1]."),
    trace("H", "What does this print?", `
def remove_dups_k(nums, k):
    slow = 0
    for x in nums:
        if slow < k or nums[slow - k] != x:
            nums[slow] = x
            slow += 1
    return slow
print(remove_dups_k([1, 1, 1, 2, 2, 3], 2))`, 5, "Keep at most two copies: [1, 1, 2, 2, 3] → length 5."),
    trace("M", "What does this print?", `
def is_pal(s):
    l, r = 0, len(s) - 1
    while l < r:
        while l < r and not s[l].isalnum(): l += 1
        while l < r and not s[r].isalnum(): r -= 1
        if s[l].lower() != s[r].lower():
            return 0
        l, r = l + 1, r - 1
    return 1
print(is_pal("A man, a plan, a canal: Panama"))`, 1, "Ignoring non-alphanumerics and case, it reads the same both ways."),
    trace("H", "What does this print?", `
def three_sum_closest(nums, target):
    nums.sort()
    best = nums[0] + nums[1] + nums[2]
    for i in range(len(nums) - 2):
        l, r = i + 1, len(nums) - 1
        while l < r:
            s = nums[i] + nums[l] + nums[r]
            if abs(s - target) < abs(best - target):
                best = s
            if s < target: l += 1
            elif s > target: r -= 1
            else: return s
    return best
print(three_sum_closest([-1, 2, 1, -4], 1))`, 2, "−1 + 2 + 1 = 2 is the closest sum to 1."),
    trace("M", "What does this print?", `
def count_pairs_less(nums, target):
    nums.sort()
    l, r, count = 0, len(nums) - 1, 0
    while l < r:
        if nums[l] + nums[r] < target:
            count += r - l
            l += 1
        else:
            r -= 1
    return count
print(count_pairs_less([-1, 1, 2, 3, 1], 2))`, 3,
      "Sorted [−1, 1, 1, 2, 3]: pairs with sum < 2 are (−1,1), (−1,1), (−1,2) → 3. One comparison accounts for r − l pairs."),
    mc("H", "Why is moving the shorter line inward safe in Container With Most Water?",
      ["Because the array is sorted", "Any container using the shorter line and a closer partner is narrower and no taller, so it can't be better", "It isn't safe; it's a heuristic", "Because heights are positive"], 1,
      "The shorter line limits height; keeping it while shrinking width can only reduce area, so discard it."),
    mc("M", "Two-sum on an unsorted array with original indices required: which approach keeps O(n) time?",
      ["Sort and use two pointers", "A hash map from value to index", "Binary search per element", "Brute force"], 1,
      "Sorting loses indices (unless you sort pairs) and costs O(n log n); a hash map is O(n)."),
    ms("H", "When do two pointers fail, so you should switch to prefix sums + hash map?",
      ["Counting subarrays with sum k when values can be negative", "Pair sum in a sorted array", "Longest subarray with sum ≤ k when values are positive", "Subarrays with sum exactly k in an array with zeros and negatives"], [0, 3],
      "Two pointers need a monotonic condition; negatives break it because extending the window can decrease the sum."),
    num("M", "Merging sorted arrays of lengths 5 and 7 with two pointers performs at most how many comparisons?", 11,
      "Each comparison outputs one element and the last element needs no comparison: m + n − 1 = 11."),
    trace("H", "What does this print?", `
def merge(nums1, m, nums2, n):
    i, j, k = m - 1, n - 1, m + n - 1
    while j >= 0:
        if i >= 0 and nums1[i] > nums2[j]:
            nums1[k] = nums1[i]; i -= 1
        else:
            nums1[k] = nums2[j]; j -= 1
        k -= 1
    return nums1
print(sum(i * v for i, v in enumerate(merge([1, 2, 3, 0, 0, 0], 3, [2, 5, 6], 3))))`, 65,
      "Merging from the back gives [1, 2, 2, 3, 5, 6]; Σ i·v = 0 + 2 + 4 + 9 + 20 + 30 = 65."),
    mc("M", "Is s = 'ace' a subsequence of t = 'abcde'? The two-pointer check runs in…", ["O(|s| · |t|)", "O(|s| + |t|)", "O(|t| log |s|)", "O(|s|²)"], 1,
      "One pointer per string, each moving forward only."),
    mc("H", "Valid Palindrome II allows deleting at most one character. On the first mismatch at (l, r), you…",
      ["Return false", "Check whether s[l+1..r] or s[l..r−1] is a palindrome", "Delete both characters", "Restart from the middle"], 1,
      "Try skipping either side once; the rest must be a plain palindrome. O(n) total."),
    txt("M", "What is the name of the technique where a 'slow' index marks the next write position and a 'fast' index scans?", ["read/write pointers", "slow and fast pointers", "write pointer", "same-direction pointers", "fast and slow pointers"],
      "Same-direction (read/write) pointers power in-place filtering like Remove Duplicates and Move Zeroes."),
    trace("H", "What does this print?", `
def boats(people, limit):
    people.sort()
    l, r, trips = 0, len(people) - 1, 0
    while l <= r:
        if people[l] + people[r] <= limit:
            l += 1
        r -= 1
        trips += 1
    return trips
print(boats([3, 5, 3, 4], 5))`, 4, "No two people fit together within 5 except none (3+3=6), so everyone rides alone: 4 boats."),
    cx("M", "What is the overall time complexity?", `
def four_sum(nums, target):
    nums.sort()
    out = 0
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            l, r = j + 1, len(nums) - 1
            while l < r:
                s = nums[i] + nums[j] + nums[l] + nums[r]
                if s == target: out += 1; l += 1
                elif s < target: l += 1
                else: r -= 1
    return out`, ["n^3"], "Two fixed indices (n²) times a linear two-pointer scan: O(n³)."),
    mc("H", "Sort Colors with three pointers maintains which invariant?",
      ["[0, low) are 0s, [low, mid) are 1s, (high, n) are 2s, [mid, high] unknown", "Everything before mid is sorted", "low ≤ mid ≤ high always holds with low = mid", "The array is a permutation of 0..n−1"], 0,
      "Four regions; each step shrinks the unknown region by one."),
    trace("M", "What does this print?", `
def sorted_squares(nums):
    n = len(nums)
    out = [0] * n
    l, r = 0, n - 1
    for k in range(n - 1, -1, -1):
        if abs(nums[l]) > abs(nums[r]):
            out[k] = nums[l] ** 2; l += 1
        else:
            out[k] = nums[r] ** 2; r -= 1
    return out
print(sorted_squares([-4, -1, 0, 3, 10])[2])`, 9, "Squares sorted: [0, 1, 9, 16, 100]; index 2 is 9."),
    mc("H", "Trapping Rain Water with two pointers: when h[l] < h[r], why is water at l determined by left_max alone?",
      ["Because left_max ≥ right_max always", "Because there is a wall at least h[r] > h[l] on the right, so the left side is the binding limit", "Because the array is sorted", "Because water can't exceed h[r]"], 1,
      "The right side is guaranteed at least as tall as h[r], so min(left_max, true right max) = left_max once left_max ≤ h[r]."),
    num("H", "How many distinct pairs (i < j) does the converging two-pointer scan evaluate explicitly on an array of 10 elements in the worst case?", 9,
      "Each step moves one pointer inward by one, so at most n − 1 = 9 pairs are examined, yet it rules out all 45 pairs."),
    mc("M", "Which input makes 3Sum produce duplicate triplets if you forget to skip equal values?", ["[−1, 0, 1, 2]", "[0, 0, 0, 0]", "[1, 2, 3]", "[−2, 1, 1]"], 1,
      "With [0, 0, 0, 0], i = 0 and i = 1 both find (0, 0, 0) unless equal i values are skipped."),
    ord("M", "Order the steps of 3Sum.",
      ["Sort the array", "Fix index i, skipping a value equal to the previous i", "Run converging pointers on i + 1 … n − 1 for target −nums[i]", "On a match, record it and skip duplicate values of the left pointer"],
      "Sort, fix, two-pointer, dedupe."),
    mc("H", "For 'count pairs with sum < target' on a sorted array, the two-pointer method is O(n). A nested loop with binary search would be…",
      ["O(n)", "O(n log n)", "O(n²)", "O(log n)"], 1,
      "For each i, binary search the last valid j: n searches of O(log n)."),
    trace("H", "What does this print?", `
def move_zeroes(nums):
    w = 0
    for r in range(len(nums)):
        if nums[r] != 0:
            nums[w], nums[r] = nums[r], nums[w]
            w += 1
    return nums
print(move_zeroes([0, 1, 0, 3, 12]).index(0))`, 3, "Result [1, 3, 12, 0, 0]; the first zero is at index 3."),
    txt("H", "Two pointers on a singly linked list can't move backwards. Which variant still applies for finding the k-th node from the end?", ["gap pointers", "two pointers with a gap", "fast pointer k ahead", "runner technique", "gap"],
      "Move one pointer k steps ahead, then advance both until the first reaches the end."),
  ],

  "sliding-window": [
    trace("M", "What does this print?", `
def length_of_longest(s):
    last, left, best = {}, 0, 0
    for right, c in enumerate(s):
        if c in last and last[c] >= left:
            left = last[c] + 1
        last[c] = right
        best = max(best, right - left + 1)
    return best
print(length_of_longest("abba"))`, 2,
      "At the second 'a', its last index (0) is before left (2), so left must not move back: best stays 2. Forgetting the `>= left` check gives 3."),
    trace("H", "What does this print?", `
from collections import Counter
def min_window_len(s, t):
    need, have = Counter(t), Counter()
    missing, left, best = len(need), 0, float("inf")
    for right, c in enumerate(s):
        have[c] += 1
        if have[c] == need[c]:
            missing -= 1
        while missing == 0:
            best = min(best, right - left + 1)
            d = s[left]; have[d] -= 1
            if d in need and have[d] < need[d]:
                missing += 1
            left += 1
    return best
print(min_window_len("ADOBECODEBANC", "ABC"))`, 4, "The smallest window containing A, B and C is 'BANC'."),
    trace("M", "What does this print?", `
def char_replacement(s, k):
    count, left, maxf, best = {}, 0, 0, 0
    for right, c in enumerate(s):
        count[c] = count.get(c, 0) + 1
        maxf = max(maxf, count[c])
        if right - left + 1 - maxf > k:
            count[s[left]] -= 1
            left += 1
        best = max(best, right - left + 1)
    return best
print(char_replacement("AABABBA", 1))`, 4, "Replace one character to get 'AAAA' or 'BBBB' of length 4."),
    trace("H", "What does this print?", `
def at_most(nums, k):
    count, left, total = {}, 0, 0
    for right, x in enumerate(nums):
        count[x] = count.get(x, 0) + 1
        while len(count) > k:
            count[nums[left]] -= 1
            if count[nums[left]] == 0:
                del count[nums[left]]
            left += 1
        total += right - left + 1
    return total
nums = [1, 2, 1, 2, 3]
print(at_most(nums, 2) - at_most(nums, 1))`, 7, "Exactly two distinct values: 12 subarrays with ≤ 2 distinct minus 5 with ≤ 1 = 7."),
    trace("M", "What does this print?", `
def min_sub_len(target, nums):
    left = total = 0
    best = float("inf")
    for right, x in enumerate(nums):
        total += x
        while total >= target:
            best = min(best, right - left + 1)
            total -= nums[left]; left += 1
    return 0 if best == float("inf") else best
print(min_sub_len(7, [2, 3, 1, 2, 4, 3]))`, 2, "[4, 3] is the shortest subarray with sum ≥ 7."),
    trace("H", "What does this print?", `
from collections import Counter
def find_anagrams(s, p):
    need, win, res = Counter(p), Counter(), 0
    for i, c in enumerate(s):
        win[c] += 1
        if i >= len(p):
            win[s[i - len(p)]] -= 1
            if win[s[i - len(p)]] == 0:
                del win[s[i - len(p)]]
        if win == need:
            res += 1
    return res
print(find_anagrams("cbaebabacd", "abc"))`, 2, "Anagrams of 'abc' start at indices 0 ('cba') and 6 ('bac')."),
    mc("H", "In Longest Repeating Character Replacement, maxf is never decreased when the window shrinks. Why is the answer still correct?",
      ["Because maxf is recomputed elsewhere", "A stale maxf only stops the window from shrinking; the answer only grows when a genuinely larger maxf appears", "Because k is small", "It isn't correct; it's an approximation"], 1,
      "The window never needs to shrink below the best length found; it only slides, so overestimating maxf can't produce a wrong larger answer."),
    mc("M", "Why does a sliding window fail for 'longest subarray with sum exactly k' when the array has negatives?",
      ["Windows can't have negative length", "Extending the window can decrease the sum, so 'too big → shrink' is no longer monotonic", "Hash maps can't store negatives", "It works fine"], 1,
      "Use prefix sums with a map of first occurrences instead."),
    ms("M", "Which of these are sliding-window problems?",
      ["Longest substring with at most k distinct characters", "Maximum sum of k consecutive elements", "Longest increasing subsequence", "Minimum window containing all characters of t", "Number of islands"], [0, 1, 3],
      "LIS isn't contiguous and islands is a graph problem."),
    num("M", "A fixed window of size k = 3 slides over an array of length 10. How many windows are there?", 8, "n − k + 1 = 8."),
    mc("H", "Shortest Subarray with Sum at Least K (with negatives) uses…", ["A plain sliding window", "A monotonic deque over prefix sums", "Binary search only", "A max-heap of elements"], 1,
      "Keep prefix indices with increasing prefix values; pop from the front while P[i] − P[front] ≥ k."),
    trace("M", "What does this print?", `
def max_sum_k(nums, k):
    window = sum(nums[:k])
    best = window
    for i in range(k, len(nums)):
        window += nums[i] - nums[i - k]
        best = max(best, window)
    return best
print(max_sum_k([1, 4, 2, 10, 23, 3, 1, 0, 20], 4))`, 39, "Windows of 4: the best is [4, 2, 10, 23] = 39."),
    trace("H", "What does this print?", `
def total_fruit(fruits):
    count, left, best = {}, 0, 0
    for right, f in enumerate(fruits):
        count[f] = count.get(f, 0) + 1
        while len(count) > 2:
            count[fruits[left]] -= 1
            if count[fruits[left]] == 0:
                del count[fruits[left]]
            left += 1
        best = max(best, right - left + 1)
    return best
print(total_fruit([3, 3, 3, 1, 2, 1, 1, 2, 3, 3, 4]))`, 5, "The longest stretch with at most two types is [1, 2, 1, 1, 2]."),
    mc("M", "For a longest-window problem, where do you update the answer?", ["Inside the shrink loop", "After shrinking, once the window is valid", "Before adding the new element", "Only at the end"], 1,
      "Longest: record after restoring validity. Shortest: record inside the shrink loop while still valid."),
    txt("H", "Counting subarrays with exactly k distinct integers is done as atMost(k) minus what?", ["atMost(k - 1)", "atMost(k-1)", "at most k-1", "atmost(k-1)"],
      "exactly(k) = atMost(k) − atMost(k − 1)."),
    cx("M", "What is the time complexity of the window loop?", `
def longest_ones(nums, k):
    left = zeros = best = 0
    for right, x in enumerate(nums):
        zeros += x == 0
        while zeros > k:
            zeros -= nums[left] == 0
            left += 1
        best = max(best, right - left + 1)
    return best`, ["n"], "Each index enters and leaves the window once: O(n)."),
    trace("M", "What does this print?", `
def num_subarray_product_less(nums, k):
    if k <= 1:
        return 0
    prod, left, count = 1, 0, 0
    for right, x in enumerate(nums):
        prod *= x
        while prod >= k:
            prod //= nums[left]; left += 1
        count += right - left + 1
    return count
print(num_subarray_product_less([10, 5, 2, 6], 100))`, 8, "There are 8 subarrays with product < 100."),
    mc("H", "Sliding Window Maximum with a monotonic deque: why pop smaller values from the back when a new value arrives?",
      ["To keep the deque sorted ascending", "A smaller, older value can never be the maximum of any future window that also contains the new value", "To save memory only", "Because the deque has a fixed size"], 1,
      "It will leave the window before the new value does and is never larger, so it's useless."),
    ord("M", "Order the steps of the variable-size window template.",
      ["Expand right and add the new element to the state", "While the state is invalid, remove the left element and advance left", "Update the answer for the valid window", "Repeat for the next right"],
      "Expand, restore validity, record."),
    num("H", "For s = 'pwwkew', what is the length of the longest substring without repeating characters?", 3, "'wke' (length 3); 'pwke' is a subsequence, not a substring."),
    mc("M", "Permutation in String (is some permutation of s1 a substring of s2?) uses…", ["A variable window", "A fixed window of size |s1| comparing 26 counts", "Sorting every substring", "A trie"], 1,
      "Slide a window of length |s1| and compare letter counts (or track how many counts match)."),
    trace("H", "What does this print?", `
from collections import deque
def max_sliding(nums, k):
    dq, out = deque(), []
    for i, x in enumerate(nums):
        while dq and nums[dq[-1]] <= x:
            dq.pop()
        dq.append(i)
        if dq[0] <= i - k:
            dq.popleft()
        if i >= k - 1:
            out.append(nums[dq[0]])
    return out
print(sum(max_sliding([1, 3, -1, -3, 5, 3, 6, 7], 3)))`, 29, "Window maxima [3, 3, 5, 5, 6, 7] sum to 29."),
    ms("H", "Which conditions make a constraint 'monotonic' enough for a sliding window?",
      ["Number of distinct characters (adding can only keep or increase it)", "Sum of positive numbers", "Sum of numbers that may be negative", "Count of zeros in the window"], [0, 1, 3],
      "Each of these only grows when the window grows; sums with negatives don't."),
  ],
};
