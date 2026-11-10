import type { QuizQuestion } from "../types";
import { cx, mc, ms, num, ord, trace, txt } from "./helpers";

// Third wave of DSA questions, part 2: prefix sums, searching, linked structures, stacks and intervals.
export const dsaBankH: Record<string, QuizQuestion[]> = {
  "prefix-sums": [
    trace("M", "What does this print?", `
nums = [3, 1, 4, 1, 5, 9, 2, 6]
P = [0]
for x in nums:
    P.append(P[-1] + x)
print(P[6] - P[2])`, 19, "sum(nums[2:6]) = 4 + 1 + 5 + 9 = 19."),
    trace("H", "What does this print?", `
def subarrays_div_by_k(nums, k):
    count = {0: 1}
    prefix = ans = 0
    for x in nums:
        prefix = (prefix + x) % k
        ans += count.get(prefix, 0)
        count[prefix] = count.get(prefix, 0) + 1
    return ans
print(subarrays_div_by_k([4, 5, 0, -2, -3, 1], 5))`, 7,
      "Python's % is always non-negative for positive k, so equal remainders pair up: 7 subarrays are divisible by 5."),
    trace("H", "What does this print?", `
def find_max_length(nums):
    first = {0: -1}
    run = best = 0
    for i, x in enumerate(nums):
        run += 1 if x == 1 else -1
        if run in first:
            best = max(best, i - first[run])
        else:
            first[run] = i
    return best
print(find_max_length([0, 1, 1, 0, 1, 1, 1, 0]))`, 4, "Treating 0 as −1, the longest zero-sum stretch has length 4."),
    trace("M", "What does this print?", `
n = 5
updates = [(1, 3, 2), (2, 4, 3), (0, 2, -2)]
diff = [0] * (n + 1)
for l, r, v in updates:
    diff[l] += v
    diff[r + 1] -= v
run, out = 0, []
for i in range(n):
    run += diff[i]
    out.append(run)
print(out[2])`, 3, "Index 2 receives +2, +3 and −2 = 3."),
    trace("H", "What does this print?", `
grid = [[1, 2, 3],
        [4, 5, 6],
        [7, 8, 9]]
R, C = 3, 3
P = [[0] * (C + 1) for _ in range(R + 1)]
for r in range(R):
    for c in range(C):
        P[r + 1][c + 1] = grid[r][c] + P[r][c + 1] + P[r + 1][c] - P[r][c]
r1, c1, r2, c2 = 1, 1, 2, 2
print(P[r2 + 1][c2 + 1] - P[r1][c2 + 1] - P[r2 + 1][c1] + P[r1][c1])`, 28, "The bottom-right 2×2 block 5 + 6 + 8 + 9 = 28."),
    trace("M", "What does this print?", `
def pivot_index(nums):
    total, left = sum(nums), 0
    for i, x in enumerate(nums):
        if left == total - left - x:
            return i
        left += x
    return -1
print(pivot_index([1, 7, 3, 6, 5, 6]))`, 3, "Left of index 3 sums to 11, right sums to 11."),
    trace("H", "What does this print?", `
def count_xor(nums, k):
    count = {0: 1}
    px = ans = 0
    for x in nums:
        px ^= x
        ans += count.get(px ^ k, 0)
        count[px] = count.get(px, 0) + 1
    return ans
print(count_xor([4, 2, 2, 6, 4], 6))`, 4, "Subarrays with XOR 6: [4,2], [4,2,2,6,4], [2,2,6], [6] → 4."),
    trace("M", "What does this print?", `
trips = [(2, 1, 5), (3, 3, 7)]
cap = 4
diff = [0] * 1001
for n, s, e in trips:
    diff[s] += n
    diff[e] -= n
run, ok = 0, 1
for d in diff:
    run += d
    if run > cap:
        ok = 0
print(ok)`, 0, "Between stops 3 and 5, 2 + 3 = 5 passengers exceed capacity 4."),
    mc("H", "Why seed the prefix-count map with {0: 1} when counting subarrays with sum k?",
      ["To avoid division by zero", "To count subarrays that start at index 0 (where prefix − k = 0)", "Because Python dicts can't be empty", "To handle negative numbers"], 1,
      "A subarray from index 0 to i has sum P[i + 1] − P[0], and P[0] = 0 must be counted once."),
    mc("M", "Range Sum Query on an array that never changes: build cost and per-query cost?", ["O(1) / O(n)", "O(n) / O(1)", "O(n log n) / O(log n)", "O(n²) / O(1)"], 1,
      "One pass builds the prefix array; each query is one subtraction."),
    mc("H", "The array changes between queries (point updates + range sums). The right tool is…", ["A prefix sum array rebuilt after each update", "A Fenwick tree or segment tree", "A hash map", "A difference array"], 1,
      "Both give O(log n) updates and queries; rebuilding prefixes is O(n) per update."),
    ms("M", "Which of these are prefix-sum problems?", ["Range sum queries", "Count subarrays with sum k (negatives allowed)", "Longest subarray with equal 0s and 1s", "Shortest path in a grid", "Pivot index"], [0, 1, 2, 4],
      "All rely on 'range = difference of two prefixes'; shortest path is BFS."),
    num("M", "For an array of length 7, how many entries does the prefix array with a leading 0 have?", 8, "n + 1 entries: P[0] = 0 through P[7] = total."),
    txt("H", "Range sum of nums[l..r] (inclusive) with a leading-zero prefix array P is P[?] − P[l]. What goes in the brackets?", ["r + 1", "r+1"],
      "P[r + 1] includes nums[r]; subtracting P[l] removes everything before l."),
    mc("H", "Number of Submatrices That Sum to Target runs in O(R²·C). Which reduction does it use?",
      ["Sort each row", "Fix a pair of rows, compress columns into sums, and run the 1D subarray-sum-k trick", "Binary search on the answer", "BFS from each cell"], 1,
      "R² row pairs × O(C) hash-map scan."),
    trace("H", "What does this print?", `
def nice_subarrays(nums, k):
    count = {0: 1}
    odd = ans = 0
    for x in nums:
        odd += x % 2
        ans += count.get(odd - k, 0)
        count[odd] = count.get(odd, 0) + 1
    return ans
print(nice_subarrays([1, 1, 2, 1, 1], 3))`, 2, "Subarrays with exactly 3 odd numbers: [1,1,2,1] and [1,2,1,1]."),
    mc("M", "In Java, `int` prefix sums over 10⁵ values each up to 10⁹ will…", ["Be exact", "Overflow; use long", "Throw an exception", "Round down"], 1,
      "The total can reach 10¹⁴, far beyond 2³¹ − 1."),
    cx("M", "What is the time complexity for q queries?", `
def answer(nums, queries):
    P = [0]
    for x in nums:
        P.append(P[-1] + x)
    return [P[r + 1] - P[l] for l, r in queries]`, ["n + q", "q + n"], "O(n) build + O(1) per query."),
    ord("M", "Order the steps for applying many range-add updates and then reading the array.",
      ["Create diff of length n + 1 filled with 0", "For each update (l, r, v): diff[l] += v, diff[r + 1] −= v", "Take the running sum of diff", "Read the running sum at each index as the final value"],
      "Difference arrays turn range updates into O(1) point updates plus one prefix pass."),
    mc("H", "Continuous Subarray Sum (length ≥ 2, sum multiple of k) stores the FIRST index of each prefix mod k. Why first, not latest?",
      ["Smaller indices use less memory", "Keeping the earliest index maximises the subarray length when the same remainder appears again, so the length ≥ 2 check is most likely to pass", "Later indices would overflow", "It doesn't matter"], 1,
      "Overwriting with later indices could miss a valid (longer) subarray."),
    trace("M", "What does this print?", `
from itertools import accumulate
print(list(accumulate([2, 4, 6, 8]))[-2])`, 12, "Running sums 2, 6, 12, 20; the second to last is 12."),
    mc("M", "Product of Array Except Self is a prefix/suffix technique. Which quantity is precomputed?",
      ["Running sums", "Running products from the left and from the right", "Sorted order", "Counts of zeros only"], 1,
      "out[i] = (product of everything left of i) × (product of everything right of i)."),
    num("H", "nums = [1, 2, 3]. How many subarrays have sum exactly 3?", 2, "[1, 2] and [3]."),
    mc("H", "For 'longest subarray with sum k' (negatives allowed), the map stores…", ["Count of each prefix", "First index where each prefix value appears", "Last index of each prefix", "Nothing; use a window"], 1,
      "Length = i − first[P − k]; the earliest occurrence gives the longest subarray."),
  ],

  "binary-search": [
    trace("M", "What does this print?", `
from bisect import bisect_left, bisect_right
a = [1, 2, 2, 2, 3, 5]
print(bisect_right(a, 2) - bisect_left(a, 2))`, 3, "Number of copies of 2 = upper bound − lower bound = 4 − 1 = 3."),
    trace("H", "What does this print?", `
def find_min(a):
    lo, hi = 0, len(a) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] > a[hi]:
            lo = mid + 1
        else:
            hi = mid
    return a[lo]
print(find_min([4, 5, 6, 7, 0, 1, 2]))`, 0, "The minimum of a rotated sorted array is the rotation point, 0."),
    trace("H", "What does this print?", `
def search(a, target):
    lo, hi = 0, len(a) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[lo] <= a[mid]:
            if a[lo] <= target < a[mid]: hi = mid - 1
            else: lo = mid + 1
        else:
            if a[mid] < target <= a[hi]: lo = mid + 1
            else: hi = mid - 1
    return -1
print(search([4, 5, 6, 7, 0, 1, 2], 0))`, 4, "0 sits at index 4."),
    trace("M", "What does this print?", `
def peak(a):
    lo, hi = 0, len(a) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] < a[mid + 1]:
            lo = mid + 1
        else:
            hi = mid
    return lo
print(peak([1, 2, 1, 3, 5, 6, 4]))`, 5, "Following upward slopes reaches index 5 (value 6), a valid peak."),
    trace("H", "What does this print?", `
def single_non_duplicate(a):
    lo, hi = 0, len(a) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if mid % 2 == 1:
            mid -= 1
        if a[mid] == a[mid + 1]:
            lo = mid + 2
        else:
            hi = mid
    return a[lo]
print(single_non_duplicate([1, 1, 2, 3, 3, 4, 4, 8, 8]))`, 2, "Before the single element, pairs start at even indices; 2 breaks the pattern."),
    trace("M", "What does this print?", `
def kth_missing(a, k):
    lo, hi = 0, len(a)
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] - (mid + 1) < k:
            lo = mid + 1
        else:
            hi = mid
    return lo + k
print(kth_missing([2, 3, 4, 7, 11], 5))`, 9, "Missing numbers are 1, 5, 6, 8, 9, …; the 5th is 9."),
    trace("H", "What does this print?", `
def search_matrix(m, target):
    R, C = len(m), len(m[0])
    lo, hi = 0, R * C - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        v = m[mid // C][mid % C]
        if v == target: return mid
        if v < target: lo = mid + 1
        else: hi = mid - 1
    return -1
print(search_matrix([[1, 3, 5, 7], [10, 11, 16, 20], [23, 30, 34, 60]], 16))`, 6,
      "Treat the matrix as one sorted array; 16 is at flat index 1·4 + 2 = 6."),
    mc("H", "With lo = mid (and mid rounded down), the loop `while lo < hi` can spin forever when…", ["hi = lo + 1", "hi = lo + 2", "the array is empty", "the target is missing"], 0,
      "mid = lo, so lo = mid makes no progress. Round mid up when you assign lo = mid."),
    mc("M", "Why write mid = lo + (hi − lo) / 2 in Java or C++?", ["It's faster", "lo + hi can overflow a 32-bit int", "It rounds up", "It handles negatives"], 1,
      "For large indices lo + hi can exceed 2³¹ − 1."),
    mc("H", "Find Minimum in Rotated Sorted Array II allows duplicates. When a[mid] == a[hi], the safe move is…", ["lo = mid + 1", "hi = mid − 1", "hi −= 1", "return a[mid]"], 2,
      "You can't tell which side holds the minimum, but a[hi] has a copy at mid, so dropping hi is safe. Worst case becomes O(n)."),
    ms("M", "Which return the index of the first element ≥ x?", ["bisect.bisect_left", "bisect.bisect_right", "std::lower_bound", "std::upper_bound"], [0, 2],
      "lower_bound/bisect_left give the first ≥ x; upper_bound/bisect_right give the first > x."),
    num("M", "At most how many comparisons does binary search need on 1 000 000 sorted elements?", 20, "⌈log₂(10⁶ + 1)⌉ = 20."),
    txt("M", "Name the search that doubles hi (1, 2, 4, 8, …) until it passes the target, then binary searches.", ["exponential search", "galloping search", "doubling search", "exponential"],
      "Exponential (galloping) search works on unbounded or unknown-size sorted input in O(log p)."),
    mc("H", "Median of Two Sorted Arrays in O(log min(m, n)) binary searches on…", ["The value of the median", "How many elements the left half takes from the shorter array", "Both arrays simultaneously by value", "The longer array's index"], 1,
      "Choose a cut i in the shorter array; the other cut is fixed by size. Adjust until left maxes ≤ right mins."),
    cx("M", "What is the time complexity?", `
from bisect import bisect_left
def count_less(sorted_a, queries):
    return [bisect_left(sorted_a, q) for q in queries]   # len(sorted_a) = n, len(queries) = q`, ["q log n"],
      "Each query is a binary search over n elements."),
    mc("M", "Search a 2D Matrix II (rows and columns sorted separately) is solved in O(R + C) by…", ["Treating it as one sorted array", "Starting at the top-right corner and moving left or down", "Binary searching every row", "Sorting all values"], 1,
      "Too big → move left; too small → move down. Each step discards a row or a column."),
    trace("H", "What does this print?", `
def first_true(lo, hi, ok):
    while lo < hi:
        mid = (lo + hi) // 2
        if ok(mid): hi = mid
        else: lo = mid + 1
    return lo
print(first_true(0, 100, lambda x: x * x >= 50))`, 8, "8² = 64 ≥ 50 but 7² = 49 isn't, so the first true is 8."),
    trace("M", "What does this print?", `
def my_sqrt(x):
    lo, hi = 0, x
    while lo < hi:
        mid = (lo + hi + 1) // 2
        if mid * mid <= x: lo = mid
        else: hi = mid - 1
    return lo
print(my_sqrt(2147395599))`, 46339, "The integer square root: 46339² = 2147302921 ≤ x < 46340² = 2147395600."),
    ord("H", "Order the questions to answer before writing a binary search.",
      ["What predicate is false then true (monotonic)?", "What are the initial bounds containing the answer?", "Does each step strictly shrink the range?", "What does the loop return, and is it in range?"],
      "Predicate, bounds, progress, then the return value."),
    mc("H", "Why can't you binary search a singly linked list efficiently?", ["Lists aren't sorted", "Reaching the middle takes O(n), so each step costs linear time", "Lists use too much memory", "Comparisons are slower"], 1,
      "Without random access, finding mid is O(n); use a skip list or array instead."),
    mc("M", "Which loop shape matches `hi = len(a)` (exclusive upper bound)?", ["while lo <= hi", "while lo < hi", "while hi - lo > 1", "while True"], 1,
      "Half-open [lo, hi) is empty when lo == hi."),
    num("H", "Binary searching a real-valued answer by halving [0, 1] repeatedly: after how many iterations is the interval below 10⁻⁶ wide?", 20,
      "2⁻²⁰ ≈ 9.5 × 10⁻⁷ < 10⁻⁶, while 2⁻¹⁹ ≈ 1.9 × 10⁻⁶ isn't."),
    txt("H", "Ternary search finds the maximum of what kind of function?", ["unimodal", "a unimodal function", "unimodal function"],
      "A function that strictly increases then strictly decreases."),
  ],

  "search-on-answer": [
    trace("M", "What does this print?", `
import math
def min_speed(piles, h):
    lo, hi = 1, max(piles)
    while lo < hi:
        mid = (lo + hi) // 2
        if sum(math.ceil(p / mid) for p in piles) <= h: hi = mid
        else: lo = mid + 1
    return lo
print(min_speed([30, 11, 23, 4, 20], 6))`, 23, "At 23 bananas/hour the piles take 2 + 1 + 1 + 1 + 1 = 6 hours; at 22 it's 7."),
    trace("H", "What does this print?", `
def ship(weights, days):
    def ok(cap):
        used, load = 1, 0
        for w in weights:
            if load + w > cap:
                used += 1; load = 0
            load += w
        return used <= days
    lo, hi = max(weights), sum(weights)
    while lo < hi:
        mid = (lo + hi) // 2
        if ok(mid): hi = mid
        else: lo = mid + 1
    return lo
print(ship([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5))`, 15, "Capacity 15 ships [1–5], [6, 7], [8], [9], [10] in 5 days."),
    trace("H", "What does this print?", `
def split_array(nums, k):
    def pieces(limit):
        count, cur = 1, 0
        for x in nums:
            if cur + x > limit:
                count += 1; cur = 0
            cur += x
        return count
    lo, hi = max(nums), sum(nums)
    while lo < hi:
        mid = (lo + hi) // 2
        if pieces(mid) <= k: hi = mid
        else: lo = mid + 1
    return lo
print(split_array([7, 2, 5, 10, 8], 2))`, 18, "Splitting into [7, 2, 5] and [10, 8] minimises the larger sum to 18."),
    trace("H", "What does this print?", `
def max_min_gap(pos, m):
    pos.sort()
    def ok(gap):
        count, last = 1, pos[0]
        for p in pos[1:]:
            if p - last >= gap:
                count += 1; last = p
        return count >= m
    lo, hi = 1, pos[-1] - pos[0]
    while lo < hi:
        mid = (lo + hi + 1) // 2
        if ok(mid): lo = mid
        else: hi = mid - 1
    return lo
print(max_min_gap([1, 2, 3, 4, 7], 3))`, 3, "Balls at 1, 4 and 7 give a minimum gap of 3."),
    trace("M", "What does this print?", `
import math
def smallest_divisor(nums, threshold):
    lo, hi = 1, max(nums)
    while lo < hi:
        mid = (lo + hi) // 2
        if sum(math.ceil(x / mid) for x in nums) <= threshold: hi = mid
        else: lo = mid + 1
    return lo
print(smallest_divisor([1, 2, 5, 9], 6))`, 5, "Divisor 5 gives 1 + 1 + 1 + 2 = 5 ≤ 6; divisor 4 gives 7."),
    trace("H", "What does this print?", `
def min_days(bloom, m, k):
    if m * k > len(bloom):
        return -1
    def ok(day):
        bouquets = run = 0
        for b in bloom:
            run = run + 1 if b <= day else 0
            if run == k:
                bouquets += 1; run = 0
        return bouquets >= m
    lo, hi = min(bloom), max(bloom)
    while lo < hi:
        mid = (lo + hi) // 2
        if ok(mid): hi = mid
        else: lo = mid + 1
    return lo
print(min_days([1, 10, 3, 10, 2], 3, 1))`, 3, "By day 3, flowers 1, 3 and 2 have bloomed: three single-flower bouquets."),
    trace("H", "What does this print?", `
def kth_in_table(m, n, k):
    lo, hi = 1, m * n
    while lo < hi:
        mid = (lo + hi) // 2
        if sum(min(mid // i, n) for i in range(1, m + 1)) >= k: hi = mid
        else: lo = mid + 1
    return lo
print(kth_in_table(3, 3, 5))`, 3, "The 3×3 table sorted is 1, 2, 2, 3, 3, 4, 6, 6, 9; the 5th is 3."),
    mc("H", "For 'maximise the minimum gap', why must mid round up when the update is lo = mid?",
      ["To avoid overflow", "Otherwise mid == lo when hi = lo + 1 and the loop never ends", "To find the smallest gap", "It doesn't matter"], 1,
      "Rounding up guarantees mid > lo, so lo = mid always makes progress."),
    mc("M", "In Capacity to Ship Packages, why is lo = max(weights)?", ["It's the average", "A ship smaller than the heaviest package can never carry it", "To make the search shorter only", "Because days ≥ 1"], 1,
      "Bounds must contain the answer; anything below the heaviest package is infeasible."),
    ms("H", "Which phrases suggest binary search on the answer?", ["minimise the maximum", "maximise the minimum", "count the number of distinct paths", "smallest capacity such that…", "longest common subsequence"], [0, 1, 3],
      "These describe a monotonic feasibility boundary."),
    num("M", "Searching an answer range of 1..10⁹, about how many feasibility checks does binary search need?", 30, "log₂(10⁹) ≈ 29.9, so about 30."),
    mc("M", "What makes feasibility monotonic in Koko Eating Bananas?", ["Piles are sorted", "A faster speed never needs more hours", "h is fixed", "Bananas are integers"], 1,
      "If speed s works, every s' > s also works."),
    cx("H", "What is the total time complexity (n piles, max pile M)?", `
import math
def min_speed(piles, h):
    lo, hi = 1, max(piles)
    while lo < hi:
        mid = (lo + hi) // 2
        if sum(math.ceil(p / mid) for p in piles) <= h:
            hi = mid
        else:
            lo = mid + 1
    return lo`, ["n log M", "n log(M)"], "log M iterations, each scanning n piles."),
    txt("H", "Ceil(p / k) without floating point, in integer arithmetic?", ["(p + k - 1) // k", "(p+k-1)//k", "-(-p // k)", "(p + k - 1) / k"],
      "Adding k − 1 before integer division rounds up; floats can introduce precision errors."),
    mc("H", "Allocate Minimum Pages: the greedy feasibility check for a page limit L…", ["Gives each student exactly n/m books", "Fills each student with consecutive books until adding the next would exceed L", "Sorts books first", "Uses DP"], 1,
      "Greedy filling minimises the number of students needed for limit L; books must stay in order."),
    ord("M", "Order the recipe for binary search on the answer.",
      ["Define feasible(x) and confirm it's monotonic", "Pick lo (smallest possible) and hi (surely feasible)", "Binary search for the boundary", "Implement feasible efficiently (often greedy, O(n))"],
      "Define, bound, search, check."),
    mc("H", "Find K-th Smallest Pair Distance: for a candidate d, how do you count pairs with distance ≤ d in O(n) after sorting?",
      ["Hash map", "Two pointers: for each right, advance left while a[right] − a[left] > d, then add right − left", "Binary search per pair", "Heap"], 1,
      "Both pointers move forward only, so counting is linear."),
    trace("M", "What does this print?", `
def min_time(time, total):
    lo, hi = 1, min(time) * total
    while lo < hi:
        mid = (lo + hi) // 2
        if sum(mid // t for t in time) >= total: hi = mid
        else: lo = mid + 1
    return lo
print(min_time([1, 2, 3], 5))`, 3, "At t = 3: 3 + 1 + 1 = 5 trips."),
    mc("M", "Why is hi = sum(weights) a valid upper bound for shipping?", ["It always equals the answer", "With that capacity everything ships on day one", "It's the largest weight", "It avoids overflow"], 1,
      "A certainly-feasible value is all an upper bound needs."),
    num("H", "Aggressive Cows with stalls [1, 2, 4, 8, 9] and 3 cows: what is the largest minimum distance?", 3, "Stalls 1, 4 and 8 (or 1, 4, 9) give gaps of 3 and 4."),
    mc("H", "The feasibility check is O(n²). With n = 10⁵ and answer range 10⁹, binary search on the answer is…", ["Fast enough", "Too slow: about 30 × 10¹⁰ operations", "O(n log n)", "O(1)"], 1,
      "The search only multiplies the check's cost by log(range); a quadratic check is still too slow."),
    txt("M", "Name one classic interview problem solved by 'minimise the largest sum' binary search.", ["split array largest sum", "allocate minimum pages", "book allocation", "painter's partition", "capacity to ship packages within d days"],
      "Split Array Largest Sum, Book Allocation and Painter's Partition are the same problem."),
    mc("M", "If feasible(x) is true for x ≥ answer, binary search looks for the…", ["Last true", "First true", "Middle", "First false"], 1,
      "Minimisation problems search for the first feasible value."),
    mc("H", "Minimum Speed to Arrive on Time has hours = Σ ceil(d_i / v) for all but the last segment, plus d_last / v. Why the special case?",
      ["The last train has no speed limit", "You don't wait for the next whole hour after arriving", "It avoids division by zero", "The problem says so arbitrarily"], 1,
      "Every train but the last departs on whole hours, so earlier segments round up; the final arrival time is exact."),
  ],

  "linked-lists": [
    trace("M", "What does this print?", `
class Node:
    def __init__(self, v, nxt=None): self.v, self.next = v, nxt
def build(xs):
    head = None
    for x in reversed(xs): head = Node(x, head)
    return head
def reverse(head):
    prev = None
    while head:
        head.next, prev, head = prev, head, head.next
    return prev
h = reverse(build([1, 2, 3, 4]))
print(h.v * 10 + h.next.v)`, 43, "Reversed list starts 4 → 3."),
    trace("H", "What does this print?", `
class Node:
    def __init__(self, v, nxt=None): self.v, self.next = v, nxt
def build(xs):
    head = None
    for x in reversed(xs): head = Node(x, head)
    return head
def remove_nth(head, n):
    dummy = Node(0, head)
    slow = fast = dummy
    for _ in range(n + 1): fast = fast.next
    while fast: slow, fast = slow.next, fast.next
    slow.next = slow.next.next
    return dummy.next
h = remove_nth(build([1, 2, 3, 4, 5]), 2)
out = 0
while h: out = out * 10 + h.v; h = h.next
print(out)`, 1235, "Removing the 2nd node from the end (4) leaves 1 → 2 → 3 → 5."),
    trace("H", "What does this print?", `
class Node:
    def __init__(self, v, nxt=None): self.v, self.next = v, nxt
def build(xs):
    head = None
    for x in reversed(xs): head = Node(x, head)
    return head
def add(a, b):
    dummy = tail = Node(0)
    carry = 0
    while a or b or carry:
        s = carry + (a.v if a else 0) + (b.v if b else 0)
        carry, d = divmod(s, 10)
        tail.next = Node(d); tail = tail.next
        a = a.next if a else None
        b = b.next if b else None
    return dummy.next
h = add(build([2, 4, 3]), build([5, 6, 4]))
out = []
while h: out.append(h.v); h = h.next
print(int("".join(map(str, reversed(out)))))`, 807, "342 + 465 = 807 (digits stored in reverse)."),
    trace("M", "What does this print?", `
class Node:
    def __init__(self, v, nxt=None): self.v, self.next = v, nxt
def build(xs):
    head = None
    for x in reversed(xs): head = Node(x, head)
    return head
def merge(a, b):
    dummy = tail = Node(0)
    while a and b:
        if a.v <= b.v: tail.next, a = a, a.next
        else: tail.next, b = b, b.next
        tail = tail.next
    tail.next = a or b
    return dummy.next
h = merge(build([1, 3, 5]), build([2, 4, 6, 8]))
n = 0
while h: n += 1; h = h.next
print(n)`, 7, "All 3 + 4 nodes end up in the merged list."),
    trace("H", "What does this print?", `
class Node:
    def __init__(self, v, nxt=None): self.v, self.next = v, nxt
def build(xs):
    head = None
    for x in reversed(xs): head = Node(x, head)
    return head
def reverse_k(head, k):
    node, count = head, 0
    while node and count < k: node = node.next; count += 1
    if count < k: return head
    prev, cur = reverse_k(node, k), head
    for _ in range(k):
        cur.next, prev, cur = prev, cur, cur.next
    return prev
h = reverse_k(build([1, 2, 3, 4, 5]), 2)
out = 0
while h: out = out * 10 + h.v; h = h.next
print(out)`, 21435, "Pairs are reversed and the leftover 5 stays: 2 1 4 3 5."),
    mc("M", "Why use a dummy (sentinel) head node?", ["It's faster", "So operations that may change the head need no special case", "It prevents cycles", "It saves memory"], 1,
      "With a dummy, the real head is just dummy.next and every node has a predecessor."),
    mc("H", "Deleting a node when you're given only that node (not the head) works by…", ["Setting node = None", "Copying the next node's value into it and unlinking the next node", "Walking from the node back to the head", "It's impossible"], 1,
      "It's a trick that fails for the tail and doesn't truly delete the given node object."),
    mc("M", "Which is O(1) in a doubly linked list but O(n) in a singly linked list?", ["Insert after a given node", "Delete a given node", "Access the head", "Insert at the head"], 1,
      "Deleting needs the predecessor; a doubly linked node has a prev pointer."),
    ms("H", "Which problems combine find-middle + reverse + merge/compare?", ["Reorder List", "Palindrome Linked List", "Sort List", "Two Sum", "Linked List Cycle"], [0, 1, 2],
      "Reorder and palindrome use middle + reverse; sort list uses split at middle + merge."),
    num("M", "Merging k sorted lists with N total nodes using a heap: if N = 1000 and k = 8, the work is about N · log₂ k = ?", 3000, "1000 × 3 = 3000 heap operations' worth."),
    txt("H", "LRU Cache gets O(1) get/put from a hash map plus which structure?", ["doubly linked list", "a doubly linked list", "doubly-linked list"],
      "The map finds nodes; the doubly linked list moves and evicts them in O(1)."),
    cx("M", "What is the time complexity?", `
def length(head):
    n = 0
    while head:
        n += 1
        head = head.next
    return n`, ["n"], "One pass over the list."),
    mc("H", "Copy List with Random Pointer in O(1) extra space interleaves copies (A → A' → B → B'). Then random pointers are set by…", ["A'.random = A.random", "A'.random = A.random.next (if A.random exists)", "A'.random = A'.next", "A'.random = None"], 1,
      "The copy of any node X sits at X.next, so the copy's random is A.random.next."),
    trace("M", "What does this print?", `
class Node:
    def __init__(self, v, nxt=None): self.v, self.next = v, nxt
def build(xs):
    head = None
    for x in reversed(xs): head = Node(x, head)
    return head
def remove_val(head, val):
    dummy = Node(0, head); prev = dummy
    while prev.next:
        if prev.next.v == val: prev.next = prev.next.next
        else: prev = prev.next
    return dummy.next
h = remove_val(build([7, 7, 1, 7, 2]), 7)
print(h.v * 10 + h.next.v)`, 12, "All 7s are removed, including the leading ones: 1 → 2."),
    mc("M", "Intersection of Two Linked Lists: two pointers switch to the other list's head when they reach the end. Why do they meet at the intersection?",
      ["They move at different speeds", "Both travel lenA + lenB nodes before reaching it a second time, so they arrive together", "The lists are sorted", "They use a hash set"], 1,
      "Equalising path lengths aligns the pointers; if there's no intersection both hit null together."),
    ord("H", "Order the steps of reversing a sublist from position left to right.",
      ["Use a dummy node and walk prev to the node before position left", "Let cur = prev.next", "Repeatedly move the node after cur to just after prev (right − left times)", "Return dummy.next"],
      "This 'move to front' reversal does it in one pass with O(1) space."),
    mc("H", "Merge k sorted lists by pairwise merging (divide and conquer) costs…", ["O(N k)", "O(N log k)", "O(N²)", "O(k log N)"], 1,
      "log k rounds of merging, each touching all N nodes."),
    mc("M", "Python's `head.next, prev, head = prev, head, head.next` reverses one link. Why is the assignment order safe?", ["It isn't safe", "The right-hand side is fully evaluated before any assignment", "Python reverses assignments", "Because head is immutable"], 1,
      "Tuple assignment evaluates all right-hand values first, using the old head.next."),
    num("H", "A singly linked list has 1 000 nodes; each node object costs 56 bytes in CPython. Roughly how many KB do the nodes use?", 56, "1 000 × 56 bytes ≈ 56 KB, far more than an array of the same values.", { tolerance: 1 }),
    mc("H", "LFU Cache achieves O(1) operations with…", ["A single heap", "key → node, frequency → doubly linked list of nodes, and a min-frequency variable", "A sorted array", "Two hash maps only"], 1,
      "Buckets per frequency keep LRU order within the same frequency; minFreq finds the eviction bucket."),
    trace("H", "What does this print?", `
class Node:
    def __init__(self, v, nxt=None): self.v, self.next = v, nxt
def build(xs):
    head = None
    for x in reversed(xs): head = Node(x, head)
    return head
def odd_even(head):
    if not head: return head
    odd, even = head, head.next
    even_head = even
    while even and even.next:
        odd.next = even.next; odd = odd.next
        even.next = odd.next; even = even.next
    odd.next = even_head
    return head
h = odd_even(build([1, 2, 3, 4, 5]))
out = 0
while h: out = out * 10 + h.v; h = h.next
print(out)`, 13524, "Odd positions first (1, 3, 5), then even positions (2, 4)."),
    mc("M", "Why are linked lists often slower than arrays even for O(1)-vs-O(1) operations?", ["Pointers are slow to compare", "Nodes are scattered in memory, so traversal causes cache misses", "Python can't handle them", "They use recursion"], 1,
      "Arrays are contiguous and cache-friendly."),
    mc("H", "Rotate List by k: the efficient method…", ["Rotates one step k times", "Computes the length n, connects tail to head, and breaks the ring after n − k mod n steps", "Reverses the list three times", "Uses a stack"], 1,
      "Making a ring and cutting at the right place is O(n) regardless of k."),
    txt("M", "What is a node with no next pointer at the end of a singly linked list called?", ["tail", "the tail", "tail node"], "The tail; its next is null/None."),
  ],

  "fast-slow-pointers": [
    trace("M", "What does this print?", `
class Node:
    def __init__(self, v, nxt=None): self.v, self.next = v, nxt
def build(xs):
    head = None
    for x in reversed(xs): head = Node(x, head)
    return head
def middle(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
    return slow.v
print(middle(build([1, 2, 3, 4, 5, 6])))`, 4, "For even length this loop returns the second middle, 4."),
    trace("H", "What does this print?", `
def find_duplicate(nums):
    slow = fast = nums[0]
    while True:
        slow, fast = nums[slow], nums[nums[fast]]
        if slow == fast: break
    slow = nums[0]
    while slow != fast:
        slow, fast = nums[slow], nums[fast]
    return slow
print(find_duplicate([3, 1, 3, 4, 2]))`, 3, "Index i points to nums[i]; the duplicate is the entry of the cycle."),
    trace("M", "What does this print?", `
def happy(n):
    def nxt(x): return sum(int(d) ** 2 for d in str(x))
    slow, fast = n, nxt(n)
    while fast != 1 and slow != fast:
        slow, fast = nxt(slow), nxt(nxt(fast))
    return 1 if fast == 1 else 0
print(happy(19) * 10 + happy(2))`, 10, "19 → 82 → 68 → 100 → 1 is happy; 2 falls into the 4 → 16 → … cycle."),
    trace("H", "What does this print?", `
class Node:
    def __init__(self, v): self.v, self.next = v, None
nodes = [Node(i) for i in range(8)]
for a, b in zip(nodes, nodes[1:]): a.next = b
nodes[-1].next = nodes[3]
def cycle_entry(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
        if slow is fast:
            slow = head
            while slow is not fast:
                slow, fast = slow.next, fast.next
            return slow.v
    return -1
print(cycle_entry(nodes[0]))`, 3, "The tail links back to node 3, the cycle's entry."),
    trace("H", "What does this print?", `
class Node:
    def __init__(self, v): self.v, self.next = v, None
nodes = [Node(i) for i in range(10)]
for a, b in zip(nodes, nodes[1:]): a.next = b
nodes[-1].next = nodes[4]
slow = fast = nodes[0]
while True:
    slow, fast = slow.next, fast.next.next
    if slow is fast: break
length, p = 1, slow.next
while p is not slow:
    length += 1; p = p.next
print(length)`, 6, "The cycle is nodes 4..9: length 6."),
    mc("H", "Floyd's entry proof: a = head→entry, b = entry→meeting point, c = cycle length. Which equation holds?", ["a = b", "a = kc − b for some integer k ≥ 1", "a + b = c", "2a = c"], 1,
      "Fast travels 2(a + b) = a + b + kc, so a = kc − b: walking a steps from the head and from the meeting point both reach the entry."),
    mc("M", "Why can't the fast pointer 'jump over' the slow one inside a cycle?", ["Because they start together", "The gap between them shrinks by exactly 1 per step", "Because the cycle is even length", "It can, which is why you need a set"], 1,
      "Relative speed 1 means the gap hits 0 exactly."),
    ms("H", "Which problems are cycle detection on an implicit 'next' function?", ["Happy Number", "Find the Duplicate Number", "Circular Array Loop", "Two Sum", "Binary Search"], [0, 1, 2],
      "Each defines next(x) over a finite set, so the sequence must eventually cycle."),
    num("M", "Fast/slow on a list of 9 nodes (no cycle): how many steps does slow take before fast reaches the end?", 4, "Slow stops at the middle node (index 4), after 4 steps."),
    mc("M", "Using a visited set instead of Floyd's algorithm costs…", ["O(1) space", "O(n) extra space", "O(n²) time", "Nothing extra"], 1,
      "Floyd's selling point is O(1) space."),
    mc("H", "Find the Duplicate Number must not modify the array and must use O(1) space. Why does the array form a cycle?",
      ["It's sorted", "n + 1 indices point into values 1..n, so two indices point to the duplicate value: two arrows into one node", "Because of the pigeonhole on indices only", "Because nums[0] = 0"], 1,
      "Index 0 is never a target, so following i → nums[i] from 0 enters a cycle whose entry is the duplicate."),
    txt("M", "What are the two pointer names in Floyd's algorithm, after the fable?", ["tortoise and hare", "tortoise and the hare", "hare and tortoise"], "The tortoise (slow) and the hare (fast)."),
    cx("M", "What is the time complexity of Floyd's cycle detection on a list of n nodes?", `
def has_cycle(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
        if slow is fast:
            return True
    return False`, ["n"], "Slow meets fast within one lap after entering the cycle: O(n)."),
    mc("H", "Palindrome Linked List with O(1) space should, as a courtesy, also…", ["Sort the list", "Reverse the second half back after comparing", "Free the nodes", "Copy it first"], 1,
      "Restoring the input avoids surprising callers that still use the list."),
    trace("M", "What does this print?", `
class Node:
    def __init__(self, v, nxt=None): self.v, self.next = v, nxt
def build(xs):
    head = None
    for x in reversed(xs): head = Node(x, head)
    return head
def first_middle(head):
    slow, fast = head, head.next
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
    return slow.v
print(first_middle(build([1, 2, 3, 4, 5, 6])))`, 3, "Starting fast one ahead returns the first middle (3) for even lengths."),
    ord("H", "Order the steps to check whether a linked list is a palindrome in O(1) space.",
      ["Find the middle with fast/slow pointers", "Reverse the second half", "Compare the first half with the reversed second half", "Reverse the second half back to restore the list"],
      "Middle, reverse, compare, restore."),
    mc("M", "Brent's algorithm improves on Floyd's by…", ["Using a hash set", "Using fewer evaluations of next(): one pointer stays, the other walks powers of two", "Detecting cycles in trees", "Finding all cycles"], 1,
      "Useful when next(x) is expensive, e.g. in Pollard's rho."),
    num("H", "In Happy Number, a non-happy number always ends in a cycle containing which number less than 10?", 4, "Unhappy sequences enter 4 → 16 → 37 → 58 → 89 → 145 → 42 → 20 → 4."),
    mc("H", "Circular Array Loop requires a cycle that moves in one direction and has length > 1. Why the length rule?", ["Self-loops are free", "nums[i] % n == 0 makes i point to itself, which doesn't count as a loop", "Short cycles are too fast", "To avoid overflow"], 1,
      "A one-element 'cycle' is excluded by the problem, so check next(i) ≠ i."),
    mc("M", "Delete the middle node of a list in one pass: start fast…", ["at head", "two nodes ahead (head.next.next) so slow stops just before the middle", "at the tail", "with a dummy behind slow only"], 1,
      "Stopping one node early lets you unlink slow.next."),
    trace("H", "What does this print?", `
def cycle_len_numbers(start):
    f = lambda x: (x * x + 1) % 97
    slow, fast = f(start), f(f(start))
    while slow != fast:
        slow, fast = f(slow), f(f(fast))
    length, p = 1, f(slow)
    while p != slow:
        length += 1; p = f(p)
    return length > 0
print(int(cycle_len_numbers(2)))`, 1, "Any function on a finite set eventually cycles, so the cycle length is positive."),
    mc("H", "Detecting a cycle in a directed graph, which tool replaces fast/slow pointers?", ["Fast/slow still works", "DFS with three colours (or Kahn's algorithm)", "Union-find", "Binary search"], 1,
      "Fast/slow needs exactly one outgoing edge per node; general graphs need DFS colouring."),
    txt("M", "For a list of length 6, which index (0-based) does the standard `while fast and fast.next` loop return as the middle?", ["3"], "It returns the second middle, index 3."),
    mc("M", "In fast/slow code, `while fast.next and fast.next.next` is safe only if…", ["fast is never None at loop start", "the list is sorted", "there's a cycle", "the list has an odd length"], 0,
      "Checking fast.next requires fast itself to be non-null; empty lists need a guard."),
    num("M", "A list has a 3-node tail before a cycle of 5 nodes. How many distinct nodes does it have?", 8, "3 + 5 = 8."),
    mc("H", "Fast moves 3 steps per iteration instead of 2. Inside a cycle of length 4, the gap changes by 2 per step. What can go wrong?", ["Nothing", "If the initial gap is odd, it may never become 0, so they never meet", "It becomes faster always", "The list breaks"], 1,
      "With relative speed 2 and an even cycle length, an odd gap stays odd forever. Speeds 1 and 2 avoid this."),
  ],
};
