import type { QuizQuestion } from "../types";
import { mc, ms, num, open, ord, txt } from "./helpers";

// DSA foundations and linear patterns. Original questions; problem names refer to well-known
// interview problems but no problem statements are reproduced.
export const dsaBankA: Record<string, QuizQuestion[]> = {
  complexity: [
    mc("E", "What is the time complexity of this loop?", ["O(n)", "O(n log n)", "O(n²)", "O(2ⁿ)"], 2,
      "The inner loop runs n − i times, so the total is n + (n−1) + … + 1 = n(n+1)/2, which is O(n²).", {
        context: "```python\nfor i in range(n):\n    for j in range(i, n):\n        work(i, j)  # O(1)\n```",
        notes: ["Ignores the inner loop.", "Nothing halves the range.", "Correct: a triangular sum of n terms.", "No branching recursion."],
      }),
    mc("M", "What is the time complexity of this loop?", ["O(n)", "O(log n)", "O(√n)", "O(1)"], 1,
      "i doubles each iteration, so it reaches n after about log₂ n steps.", {
        context: "```python\ni = 1\nwhile i < n:\n    i *= 2\n```",
        notes: ["i grows multiplicatively, not by 1.", "Correct: doubling takes log₂ n steps.", "That would need i to grow by squaring the step count.", "The loop count depends on n."],
      }),
    ms("M", "Which algorithms run in O(n log n) time in the **worst** case?", ["Merge sort", "Heap sort", "Quick sort with a random pivot", "Inserting n keys into an AVL tree"], [0, 1, 3],
      "Merge sort, heap sort and n balanced-BST insertions are O(n log n) worst case. Random-pivot quick sort is O(n log n) *expected* but O(n²) in the worst case.", {
        notes: ["Always splits in half.", "Heapify plus n extract-max operations.", "Expected n log n; worst case is still n².", "Each insert is O(log n) because the tree stays balanced."],
      }),
    num("M", "A function makes two recursive calls on n − 1 and stops at n = 0. Counting the first call, how many calls does f(4) make?", 31,
      "C(0) = 1 and C(n) = 1 + 2·C(n−1), so C(n) = 2ⁿ⁺¹ − 1. For n = 4 that is 31. This is why naive binary recursion is exponential.",
      { hints: ["Write C(n) in terms of C(n−1).", "Try C(1) and C(2) by hand and look for a pattern."] }),
    txt("M", "What is the amortised time of appending to a dynamic array that doubles its capacity when full? Answer in Big-O.", ["O(1)", "O(1) amortised", "O(1) amortized", "constant"],
      "Copying costs n, 2n, 4n… across doublings, which sums to under 2n for n appends, so each append is O(1) on average."),
    ord("E", "Order these growth rates from slowest to fastest.", ["O(1)", "O(log n)", "O(n)", "O(n log n)", "O(n²)", "O(2ⁿ)"],
      "Constant < logarithmic < linear < linearithmic < quadratic < exponential. Recognising the jump between them tells you which approaches fit the constraints."),
    open("M", "Explain why hash-table lookup is O(1) on average but O(n) in the worst case, and when the worst case happens.", [
      "Average case: a good hash spreads keys and resizing keeps the load factor bounded, so buckets stay short",
      "Worst case: many keys land in the same bucket (poor hash or adversarial keys), so lookup scans them all",
      "Names a mitigation: better/randomised hashing, resizing, or tree-based buckets",
    ], "With a uniform hash and a load factor kept below a constant by resizing, each bucket holds O(1) keys on average, so a lookup inspects a constant number of entries. If many keys collide (a weak hash, or inputs crafted against a known hash function), they pile into one bucket and lookup degrades to scanning n entries. Mitigations include randomised hash seeds, good hash functions and buckets that switch to balanced trees (Java 8 HashMap), which caps the worst case at O(log n).",
      { minutes: 6 }),
  ],

  "arrays-strings": [
    mc("E", "In a language with immutable strings (Java, Python), how much extra space does reversing a string take?", ["O(1)", "O(n), because a new string or char array must be built", "O(log n)", "It depends on the characters"], 1,
      "Immutable strings can't be changed in place, so you build a new array or string of length n.", {
        notes: ["Only true for mutable char arrays.", "Correct.", "There's no divide-and-conquer here.", "Length, not content, decides the space."],
      }),
    num("M", "Using Kadane's algorithm on [−2, 1, −3, 4, −1, 2, 1, −5, 4], what is the maximum subarray sum?", 6,
      "The best subarray is [4, −1, 2, 1] with sum 6. Kadane keeps the best sum ending here: max(x, best + x).",
      { hints: ["Track the best sum of a subarray ending at each index.", "Restart when the running sum would go negative."] }),
    ms("M", "Which of these can be done in O(n) time and O(1) extra space on an array?", ["Find the majority element (Boyer–Moore voting)", "Rotate right by k using three reversals", "Find duplicates when values are in 1..n (mark by negating indices)", "Sort arbitrary 64-bit integers"], [0, 1, 2],
      "Boyer–Moore, the reversal trick and index marking are all linear and in place. General comparison sorting can't beat O(n log n).", {
        notes: ["One candidate and a counter.", "Reverse all, then each part.", "The array itself stores the 'seen' marks.", "Comparison sorting needs Ω(n log n)."],
      }),
    mc("M", "What is the fastest way to check whether two lowercase strings are anagrams?", ["Sort both and compare: O(n log n)", "Count letters in a 26-slot array: O(n)", "Compare every pair of characters: O(n²)", "Hash each string and compare the hashes"], 1,
      "A fixed 26-count array is O(n) time and O(1) space. Sorting works but is slower.", {
        notes: ["Correct but slower than counting.", "Correct.", "Far too slow.", "Equal hashes don't prove equal multisets, and ordinary string hashes depend on order."],
      }),
    ord("M", "Order the steps to rotate an array right by k in place.", ["Set k = k mod n", "Reverse the whole array", "Reverse the first k elements", "Reverse the remaining n − k elements"],
      "Reversing everything moves the last k elements to the front (reversed); reversing each part restores their order."),
    open("M", "Product of Array Except Self without division: describe an O(n) approach and its space use.", [
      "Prefix pass: output[i] holds the product of everything before i",
      "Suffix pass: multiply in a running product of everything after i",
      "O(n) time and O(1) extra space beyond the output array",
      "Works with zeros because there's no division",
    ], "First pass left to right: output[i] = product of nums[0..i−1] (output[0] = 1). Second pass right to left with a running suffix product: output[i] *= suffix, then suffix *= nums[i]. That's O(n) time and O(1) extra space besides the output, and zeros need no special case because nothing is divided."),
  ],

  hashing: [
    mc("E", "Using a hash map, what are the time and space costs of Two Sum?", ["O(n²) time, O(1) space", "O(n log n) time, O(1) space", "O(n) time, O(n) space", "O(n) time, O(1) space"], 2,
      "One pass: for each x, check whether target − x was seen, then store x. Linear time, linear space.", {
        notes: ["That's the brute-force pair check.", "That's sort plus two pointers.", "Correct.", "The map can hold up to n entries."],
      }),
    mc("M", "Which of these is a poor choice of hash-map key?", ["A string", "A tuple of integers", "A mutable list that may change after insertion", "An integer"], 2,
      "If a key's contents change, its hash changes and the entry becomes unreachable. Python refuses lists as keys for this reason.", {
        notes: ["Immutable, hashable.", "Immutable, hashable.", "Correct: mutation breaks the hash invariant.", "Immutable, hashable."],
      }),
    num("E", "A hash table has 8 buckets and stores 6 keys. What is its load factor?", 0.75,
      "Load factor = entries ÷ buckets = 6 / 8 = 0.75. Many implementations resize around 0.75.", { tolerance: 0.001 }),
    ms("M", "Which problems are naturally solved with a hash map or set of counts or seen values?", ["Group Anagrams", "Longest Consecutive Sequence", "Subarray Sum Equals K", "Find Median from Data Stream"], [0, 1, 2],
      "The first three key on sorted letters, set membership and prefix-sum counts. A running median needs two heaps.", {
        notes: ["Key by sorted word or letter counts.", "A set gives O(1) neighbour checks.", "Count prefix sums seen so far.", "Two heaps (max and min)."],
      }),
    txt("M", "What is the collision strategy called where each bucket holds a list (or tree) of entries?", ["chaining", "separate chaining"],
      "Separate chaining stores colliding entries together in the bucket. The alternative, open addressing, probes other slots."),
    mc("H", "Why can iterating over a hash map give a different order from run to run in some languages?", ["Hash maps sort keys randomly", "Iteration follows bucket order, which depends on hash values that may be seeded per process", "Garbage collection reorders entries", "Keys are stored in insertion order"], 1,
      "Bucket order follows hash values. Python and Go randomise string-hash seeds to resist collision attacks, so order changes between runs. Never rely on it unless the type guarantees order (like Python dicts' insertion order).", {
        notes: ["Nothing sorts them.", "Correct.", "GC doesn't reorder logical entries.", "That's a guarantee only some types give (e.g. Python dict, LinkedHashMap)."],
      }),
    open("M", "Explain how Longest Consecutive Sequence runs in O(n).", [
      "Put every number in a hash set",
      "Only start counting from numbers whose predecessor (x − 1) is missing",
      "Extend while x + 1 is in the set",
      "Each number is visited a constant number of times, so O(n) overall",
    ], "Insert all numbers into a set. For each x, if x − 1 isn't in the set, x starts a run: count x, x + 1, x + 2… while they're present. Because counting only begins at run starts, each number is extended over once, so the work is O(n) total with O(n) space."),
  ],

  sorting: [
    mc("E", "Which of these sorts is stable?", ["Merge sort", "Heap sort", "Selection sort", "Typical in-place quick sort"], 0,
      "Merge sort keeps equal elements in their original order when it takes from the left half first. The others can swap equal items.", {
        notes: ["Correct.", "Heap operations reorder equal keys.", "Long-distance swaps break stability.", "Partitioning swaps across the array."],
      }),
    mc("M", "What is the worst-case lower bound for any comparison-based sort?", ["Ω(n)", "Ω(n log n)", "Ω(n²)", "Ω(log n)"], 1,
      "A comparison sort is a decision tree with n! leaves, so its height is at least log₂(n!) = Θ(n log n).", {
        notes: ["Even checking sortedness needs n − 1 comparisons, but sorting needs more.", "Correct.", "Merge sort beats this.", "Too small: every element must be examined."],
      }),
    ms("M", "Which sorts need only O(1) or O(log n) extra memory?", ["Heap sort", "Quick sort (recursion stack)", "Insertion sort", "Merge sort on arrays"], [0, 1, 2],
      "Heap and insertion sort are in place, and quick sort needs only its recursion stack. Array merge sort needs an O(n) buffer.", {
        notes: ["In place.", "O(log n) stack with smaller-side-first recursion.", "In place.", "Needs an auxiliary array."],
      }),
    num("E", "How many comparisons does insertion sort make on an already sorted array of 10 elements?", 9,
      "Each new element is compared once with its left neighbour and stays put: n − 1 = 9 comparisons. That best case is why insertion sort suits nearly sorted data."),
    mc("M", "What is the best way to sort 1,000,000 integers that all lie between 0 and 1,000?", ["Merge sort", "Quick sort", "Counting sort", "Bubble sort"], 2,
      "Counting sort is O(n + k) with k = 1,001 buckets, beating O(n log n) when the range is small.", {
        notes: ["Works, but O(n log n).", "Works, but O(n log n) and has many duplicates.", "Correct.", "O(n²)."],
      }),
    open("M", "When would you choose merge sort over quick sort?", [
      "You need a stable sort",
      "You're sorting a linked list (no random access needed)",
      "You need a guaranteed O(n log n) worst case",
      "External sorting of data too big for memory",
      "Acknowledges the cost: O(n) extra memory for arrays",
    ], "Choose merge sort when stability matters (e.g. multi-key sorts), when sorting linked lists (merging is natural and needs no extra array), when a worst-case O(n log n) guarantee is required, or for external sorting of huge files in sorted runs. Quick sort is usually faster in memory thanks to cache locality and in-place partitioning, at the cost of an O(n²) worst case."),
  ],

  "two-pointers": [
    mc("E", "What must be true before using two pointers from both ends to find a pair with a target sum?", ["The array is sorted", "The array has no duplicates", "The array length is even", "All values are positive"], 0,
      "Sorted order is what makes moving the left pointer increase the sum and moving the right pointer decrease it.", {
        notes: ["Correct.", "Duplicates are fine.", "Length doesn't matter.", "Negatives are fine once sorted."],
      }),
    num("M", "Container With Most Water on heights [1, 8, 6, 2, 5, 4, 8, 3, 7]: what is the maximum area?", 49,
      "Lines at index 1 (height 8) and index 8 (height 7): width 7 × min height 7 = 49. Always move the shorter side inward.",
      { hints: ["Area = width × the shorter height.", "Moving the taller side can never help."] }),
    mc("M", "In 3Sum, how do you avoid reporting duplicate triplets?", ["Store results in a set of tuples only", "After sorting, skip repeated anchor values and move pointers past equal neighbours", "Remove duplicates from the input first", "Only consider distinct indices"], 1,
      "Sorting groups equal values, so skipping repeats at each position avoids duplicates in O(1) extra space.", {
        notes: ["Works but costs memory and hides the real fix.", "Correct.", "Removing duplicates loses valid triplets like [−1, −1, 2].", "Distinct indices can still give equal values."],
      }),
    ord("M", "Order the steps to remove duplicates from a sorted array in place.", ["Set write index w = 1", "Scan read index r from 1 to n − 1", "If a[r] differs from a[w − 1], copy it to a[w] and increment w", "Return w as the new length"],
      "The write pointer marks the end of the unique prefix; the read pointer explores. O(n) time, O(1) space."),
    ms("M", "Which problems use a read/write (slow/fast index) pointer pattern on an array?", ["Remove Duplicates from Sorted Array", "Move Zeroes", "Remove Element", "Merge k Sorted Lists"], [0, 1, 2],
      "All three compact the array in place with a write index. Merging k lists needs a heap or divide and conquer.", {
        notes: ["Classic read/write.", "Write non-zeros forward.", "Skip the value being removed.", "Needs a heap."],
      }),
    open("M", "Explain the two-pointer solution to Trapping Rain Water.", [
      "Pointers at both ends with leftMax and rightMax",
      "Move the side whose max is smaller",
      "Water at a position = that side's max − height",
      "Why it's safe: the other side has a wall at least as tall",
      "O(n) time, O(1) space",
    ], "Keep left/right pointers and the tallest bar seen from each side. If leftMax < rightMax, the water above the left position is bounded by leftMax (the right side is guaranteed to have something at least as tall), so add leftMax − height[left] and move left; otherwise do the same from the right. Each index is processed once: O(n) time, O(1) space."),
  ],

  "sliding-window": [
    mc("E", "How do you find the maximum sum of any k consecutive elements in O(n)?", ["Recompute each window's sum", "Add the entering element and subtract the leaving one", "Sort the array first", "Use binary search"], 1,
      "A fixed window shares k − 1 elements with the previous one, so update the sum in O(1) per step.", {
        notes: ["That's O(nk).", "Correct.", "Sorting destroys contiguity.", "There's nothing to search."],
      }),
    num("M", "What is the length of the longest substring of \"abcabcbb\" with no repeating characters?", 3,
      "\"abc\" (length 3). A window grows to the right and jumps its left edge past the previous occurrence of a repeated character."),
    mc("M", "In Minimum Window Substring, when do you shrink the window from the left?", ["Whenever it grows", "When it contains every required character, to find the smallest valid window", "When it's longer than the target string", "Never: only the right edge moves"], 1,
      "Grow until valid, then shrink while it stays valid, recording the best length.", {
        notes: ["Shrinking too early loses valid windows.", "Correct.", "Valid windows are often longer.", "Without shrinking you can't minimise."],
      }),
    txt("M", "For 'longest substring with at most K distinct characters', what structure tracks how often each character appears in the window?", ["hash map", "hashmap", "map", "dictionary", "dict", "counter", "frequency map"],
      "A count map: when a count drops to zero, remove the key, and the map's size is the number of distinct characters."),
    ms("H", "Which of these can be solved with a variable-size sliding window?", ["Longest subarray with sum ≤ k when every number is positive", "Max Consecutive Ones III (at most k flips)", "Subarray Sum Equals K when numbers can be negative", "Permutation in String"], [0, 1, 3],
      "Windows need monotonic behaviour: with negatives, growing the window can lower the sum, so use prefix sums plus a hash map instead.", {
        notes: ["Positive numbers keep the sum monotonic.", "Shrink when zeros exceed k.", "Negatives break monotonicity: use prefix sums.", "Fixed-size window with character counts."],
      }),
    open("M", "A sliding window has a while loop inside a for loop. Why is it still O(n)?", [
      "Each element enters the window once (right pointer)",
      "Each element leaves at most once (left pointer only moves forward)",
      "Total pointer moves ≤ 2n, so the work is linear",
    ], "The right pointer moves n times in total and the left pointer never moves backwards, so it also moves at most n times across the whole run. The inner loop's iterations are paid for by those left-pointer moves, giving at most 2n steps: O(n) amortised."),
  ],

  "prefix-sums": [
    num("E", "With P[0] = 0 and P[i] = sum of the first i elements of [3, 1, 4, 1, 5], what is P[5] − P[2]?", 10,
      "P[5] − P[2] is the sum of indices 2..4: 4 + 1 + 5 = 10. Range sums become one subtraction."),
    mc("M", "How does Subarray Sum Equals K count subarrays in O(n)?", ["Two pointers", "A hash map of how often each prefix sum has appeared; add count[prefix − k] at each step", "Sorting the prefix sums", "A sliding window"], 1,
      "A subarray (i, j] sums to k exactly when P[j] − P[i] = k, so count earlier prefixes equal to P[j] − k.", {
        notes: ["Fails with negative numbers.", "Correct.", "Sorting loses index order.", "Fails with negative numbers."],
      }),
    num("M", "How many contiguous subarrays of [1, 1, 1] sum to 2?", 2,
      "[1,1] starting at index 0 and [1,1] starting at index 1."),
    mc("M", "With 2-D prefix sums S, what is the sum of the rectangle (r1, c1)–(r2, c2)?", ["S(r2,c2) − S(r1,c1)", "S(r2,c2) − S(r1−1,c2) − S(r2,c1−1) + S(r1−1,c1−1)", "S(r2,c2) + S(r1−1,c1−1)", "S(r2,c2) − S(r1−1,c1−1)"], 1,
      "Inclusion–exclusion: subtract the strip above and the strip to the left, then add back the corner subtracted twice.", {
        notes: ["Misses the two strips.", "Correct.", "Adds instead of subtracting.", "Only removes the corner."],
      }),
    ms("M", "Which problems use prefix sums (or prefix products)?", ["Range Sum Query – Immutable", "Product of Array Except Self", "Continuous Subarray Sum (multiple of k)", "Kth Largest Element in an Array"], [0, 1, 2],
      "The first three precompute running totals. Kth largest uses a heap or quickselect.", {
        notes: ["Precompute once, answer in O(1).", "Prefix and suffix products.", "Prefix sums mod k.", "Heap or quickselect."],
      }),
    txt("M", "What is the technique called where you apply many range increments by marking a[l] += v and a[r+1] −= v, then take one prefix pass?", ["difference array", "difference arrays", "diff array"],
      "A difference array turns each range update into O(1), with one O(n) pass at the end."),
    open("M", "Continuous Subarray Sum (length ≥ 2, sum a multiple of k): explain the approach.", [
      "Track prefix sum mod k",
      "Store the earliest index for each remainder",
      "The same remainder at two indices at least 2 apart means a valid subarray",
      "Seed remainder 0 at index −1",
    ], "If two prefix sums have the same remainder mod k, the subarray between them sums to a multiple of k. Keep a map remainder → earliest index (seeded with 0 → −1). At each index, if the remainder was seen at least 2 positions earlier, return true. O(n) time, O(min(n, k)) space."),
  ],

  "binary-search": [
    num("E", "At most how many comparisons does binary search need on a sorted array of 1,000,000 elements?", 20,
      "Each step halves the range, and 2²⁰ = 1,048,576 > 1,000,000, so about 20 steps.", { hints: ["How many times can you halve a million?"] }),
    mc("M", "Which midpoint formula avoids integer overflow?", ["(lo + hi) / 2", "lo + (hi − lo) / 2", "(lo * hi) / 2", "hi − lo / 2"], 1,
      "lo + (hi − lo) / 2 never exceeds hi, while lo + hi can overflow 32-bit integers on large arrays.", {
        notes: ["Can overflow.", "Correct.", "Not a midpoint.", "Operator precedence makes this wrong."],
      }),
    mc("M", "In Search in Rotated Sorted Array, what do you check at each step?", ["Whether mid is the pivot", "Which half is sorted, then whether the target lies in that half's range", "The first element only", "Whether the array is rotated at all"], 1,
      "One half is always sorted. If the target fits in its range, search there; otherwise search the other half.", {
        notes: ["Finding the pivot first works but isn't the per-step check.", "Correct.", "Not enough information.", "Doesn't guide the search."],
      }),
    txt("E", "Which Python standard-library module provides bisect_left?", ["bisect"], "The bisect module offers bisect_left/bisect_right and insort for sorted lists."),
    ord("M", "Order the steps of a lower-bound binary search (first index with a[i] ≥ target).", [
      "Set lo = 0 and hi = n",
      "While lo < hi, compute mid = lo + (hi − lo) / 2",
      "If a[mid] < target, set lo = mid + 1",
      "Otherwise set hi = mid",
      "Return lo",
    ], "The half-open range [lo, hi) always contains the answer; the loop ends when lo = hi."),
    open("M", "Find First and Last Position of an element in a sorted array: approach and complexity.", [
      "Two binary searches: the first index ≥ target and the first index > target",
      "O(log n) total",
      "Handles 'not found' (lower bound out of range or a different value)",
      "Avoids a linear scan after finding one match",
    ], "Run lower_bound(target) for the first position and lower_bound(target + 1) − 1 (or upper_bound − 1) for the last. If the first index is n or a[first] ≠ target, return [−1, −1]. Both searches are O(log n). Scanning outward from one match would degrade to O(n) when the target repeats."),
  ],

  "search-on-answer": [
    mc("E", "What property makes 'binary search on the answer' possible?", ["The input is sorted", "A feasibility check that is monotonic: if x works, every larger (or smaller) x works", "The answer is an integer", "There are fewer than 10⁶ elements"], 1,
      "You binary search the answer space; the monotonic feasible(x) is what lets you discard half each time.", {
        notes: ["The input often isn't sorted.", "Correct.", "Real-valued answers work too, with a tolerance.", "Size isn't the requirement."],
      }),
    mc("M", "In Koko Eating Bananas, what is the search range for the eating speed?", ["0 to the number of piles", "1 to max(piles)", "1 to sum(piles)", "min(piles) to max(piles)"], 1,
      "Speed 1 is the slowest possible; at max(piles) every pile takes one hour, so a higher speed never helps.", {
        notes: ["0 is invalid and the bound is wrong.", "Correct.", "Valid but needlessly large.", "The answer can be below min(piles)."],
      }),
    num("M", "Koko: piles = [3, 6, 7, 11] and h = 8 hours. What is the minimum eating speed?", 4,
      "At speed 4: 1 + 2 + 2 + 3 = 8 hours (feasible). At speed 3: 1 + 2 + 3 + 4 = 10 hours (too slow).",
      { hints: ["Hours for a pile = ceil(pile / speed)."] }),
    mc("M", "For Split Array Largest Sum, what are good search bounds?", ["0 and max(nums)", "max(nums) and sum(nums)", "1 and n", "min(nums) and max(nums)"], 1,
      "No subarray sum can be below the largest element, and one subarray holding everything gives sum(nums).", {
        notes: ["The lower bound is too small.", "Correct.", "Those are counts, not sums.", "The upper bound is too small."],
      }),
    ms("M", "Which are 'binary search on the answer' problems?", ["Capacity To Ship Packages Within D Days", "Minimum Number of Days to Make m Bouquets", "Two Sum", "Magnetic Force Between Two Balls"], [0, 1, 3],
      "Each has a monotonic feasibility check over a numeric answer. Two Sum is a hash-map problem.", {
        notes: ["Search the capacity.", "Search the day.", "Hash map.", "Search the minimum distance."],
      }),
    txt("M", "With an O(n) feasibility check and an answer range of size R, what is the total time? Answer in Big-O.", ["O(n log R)", "n log R"],
      "log R iterations of binary search, each running an O(n) check."),
    open("H", "Capacity To Ship Packages Within D Days: explain the bounds and the feasibility check.", [
      "Lower bound max(weights), upper bound sum(weights)",
      "Greedy check: fill each day until the next package would exceed capacity, then start a new day",
      "Feasible if the days used ≤ D; the predicate is monotonic in capacity",
      "O(n log(sum)) time",
    ], "Binary search capacity in [max(weights), sum(weights)]. For a candidate capacity, walk the packages in order, adding to the current day until the next one wouldn't fit, then start a new day. If the days used ≤ D, the capacity is feasible, and any larger capacity is too, so search left; otherwise search right. Each check is O(n), giving O(n log(sum − max))."),
  ],

  "linked-lists": [
    mc("E", "How much extra space does iterative linked-list reversal need?", ["O(1)", "O(n)", "O(log n)", "O(n²)"], 0,
      "Three pointers (prev, curr, next) are enough. Recursive reversal uses O(n) stack.", {
        notes: ["Correct.", "That's the recursive version's stack.", "Nothing halves.", "No."],
      }),
    mc("M", "Why use a dummy (sentinel) head node?", ["It makes the list faster", "It removes special cases when the real head might change or be deleted", "It's required by the language", "It saves memory"], 1,
      "With a dummy before the head, inserting or deleting at the front works exactly like anywhere else. Return dummy.next.", {
        notes: ["No speed difference.", "Correct.", "It's a convention.", "It costs one extra node."],
      }),
    ord("M", "Order one iteration of iterative linked-list reversal (prev and curr are already set).", ["Save next = curr.next", "Point curr.next to prev", "Move prev to curr", "Move curr to next"],
      "Save the rest of the list before cutting the link, then advance both pointers."),
    num("M", "Removing the 2nd node from the end of 1 → 2 → 3 → 4 → 5: which value is removed?", 4,
      "Counting from the end: 5 is 1st and 4 is 2nd. With two pointers n apart, the leading one hits the end when the trailing one is just before the target."),
    ms("M", "Given a pointer to a node in a doubly linked list, which operations are O(1)?", ["Delete that node", "Insert a node right after it", "Find the k-th node from the head", "Move that node to the front (as in an LRU cache)"], [0, 1, 3],
      "Local re-linking is constant time. Finding the k-th node needs a walk.", {
        notes: ["Rewire prev and next.", "Rewire two links.", "O(k) walk.", "Unlink, then link at the head."],
      }),
    open("M", "Design an LRU cache with O(1) get and put.", [
      "Hash map from key to list node",
      "Doubly linked list ordered by recency (head = most recent)",
      "get moves the node to the front",
      "put inserts at the front and evicts the tail when over capacity",
      "Both operations O(1)",
    ], "Combine a hash map (key → node) with a doubly linked list ordered by recency. get: look up the node, move it to the front, return the value. put: update and move to the front if the key exists; otherwise insert a new node at the front, and if the size exceeds capacity, remove the tail node and delete its key from the map. Sentinel head and tail nodes avoid edge cases. Every step is O(1)."),
  ],

  "fast-slow-pointers": [
    mc("E", "In Floyd's cycle detection, how fast do the pointers move?", ["Both one step", "Slow one step, fast two steps", "Slow two, fast three", "Fast jumps to the end"], 1,
      "If there's a cycle, the fast pointer gains one node per step and must meet the slow one inside it.", {
        notes: ["They'd never meet.", "Correct.", "Works in theory but isn't the standard.", "Can't detect a cycle."],
      }),
    mc("M", "After the pointers meet, how do you find where the cycle starts?", ["The meeting point is the start", "Reset one pointer to the head, move both one step at a time; they meet at the start", "Count the cycle length and divide by two", "Reverse the list"], 1,
      "The distance from the head to the cycle start equals the distance from the meeting point to the start (modulo the cycle length).", {
        notes: ["Not in general.", "Correct.", "Doesn't locate the start.", "Destroys the list and doesn't help."],
      }),
    num("E", "With `while fast and fast.next: slow, fast = slow.next, fast.next.next`, which value is slow on for 1→2→3→4→5→6?", 4,
      "For an even length this loop stops with slow on the second middle node (4). Different loop conditions return the first middle (3).",
      { context: "```python\nslow = fast = head\nwhile fast and fast.next:\n    slow, fast = slow.next, fast.next.next\nreturn slow\n```" }),
    mc("M", "How does Happy Number use fast and slow pointers?", ["It sorts the digits", "It treats 'sum of squared digits' as the next node and detects a cycle", "It counts the digits", "It uses binary search"], 1,
      "The sequence either reaches 1 or loops; Floyd's algorithm detects the loop in O(1) space.", {
        notes: ["Irrelevant.", "Correct.", "Irrelevant.", "Irrelevant."],
      }),
    ms("M", "Which problems can use fast and slow pointers?", ["Linked List Cycle", "Find the Duplicate Number (array as a linked list, O(1) space)", "Palindrome Linked List (find the middle)", "Two Sum on a sorted array"], [0, 1, 2],
      "The first three use the speed difference. Two Sum on a sorted array uses pointers from opposite ends.", {
        notes: ["Classic.", "Index → value forms a cycle.", "Find the middle, then reverse.", "Opposite-end pointers, not fast/slow."],
      }),
    txt("M", "What is the common name of the fast/slow cycle-detection algorithm?", ["Floyd", "Floyd's", "Floyd's algorithm", "Floyd's cycle detection", "tortoise and hare", "Floyd's tortoise and hare", "tortoise and the hare"],
      "Floyd's cycle-finding algorithm, also called the tortoise and the hare."),
    open("M", "Check whether a linked list is a palindrome in O(1) extra space.", [
      "Find the middle with fast and slow pointers",
      "Reverse the second half",
      "Compare the two halves node by node",
      "Optionally restore the list afterwards",
      "O(n) time, O(1) space",
    ], "Use fast/slow pointers to find the middle, reverse the second half in place, then walk from the head and from the reversed half comparing values. Restore the second half afterwards if the caller expects an unchanged list. O(n) time, O(1) extra space."),
  ],

  "stacks-queues": [
    mc("E", "Which data structure checks for balanced parentheses?", ["Queue", "Stack", "Heap", "Hash set"], 1,
      "The most recent unmatched opening bracket must close first: last in, first out.", {
        notes: ["FIFO order is wrong.", "Correct.", "Ordering by value doesn't help.", "Loses order."],
      }),
    num("M", "Evaluate the Reverse Polish Notation expression [\"2\", \"1\", \"+\", \"3\", \"*\"].", 9,
      "Push 2 and 1; '+' gives 3; push 3; '*' gives 9."),
    mc("M", "What is the cost per operation of a queue built from two stacks?", ["O(n) every dequeue", "O(1) amortised", "O(log n)", "O(1) worst case"], 1,
      "Each element moves from the input stack to the output stack at most once, so the cost is O(1) amortised, though a single dequeue can be O(n).", {
        notes: ["Only the occasional transfer costs O(n).", "Correct.", "No tree involved.", "One dequeue can trigger a full transfer."],
      }),
    ord("M", "Order the logic of a valid-parentheses check.", ["For each character, push opening brackets onto the stack", "For a closing bracket, fail if the stack is empty or its top doesn't match", "Otherwise pop the matching opening bracket", "After the loop, the string is valid only if the stack is empty"],
      "Leftover opening brackets mean some never closed."),
    ms("M", "Which of these are naturally LIFO (stack) uses?", ["Undo history in an editor", "The function call stack", "Iterative depth-first search", "Breadth-first search"], [0, 1, 2],
      "BFS processes the oldest discovered node first, so it uses a queue.", {
        notes: ["Most recent action undoes first.", "Most recent call returns first.", "Explicit stack replaces recursion.", "BFS needs a queue."],
      }),
    txt("E", "Which data structure holds the frontier in breadth-first search?", ["queue", "fifo queue", "deque"], "A FIFO queue explores nodes in order of discovery, level by level."),
    open("M", "Design a Min Stack with O(1) push, pop, top and getMin.", [
      "Keep the minimum alongside each element (pairs, or a second stack)",
      "On push, store min(x, current min)",
      "On pop, remove from both together",
      "All operations O(1)",
    ], "Store pairs (value, minSoFar) or keep a second stack of minimums. On push(x), push (x, min(x, top.minSoFar)). getMin reads the top's minSoFar. Popping removes the pair, restoring the previous minimum automatically. Every operation is O(1) with O(n) space."),
  ],

  monotonic: [
    mc("M", "For Next Greater Element, what kind of stack do you keep while scanning left to right?", ["Increasing stack: pop while current < top", "Decreasing stack: pop while current > top, and the current element is the answer for each popped index", "A min-heap", "A queue"], 1,
      "Elements waiting for a greater value sit in decreasing order; a bigger element resolves all smaller ones on top.", {
        notes: ["That finds next smaller elements.", "Correct.", "Loses positions.", "Wrong order."],
      }),
    num("M", "Daily Temperatures = [73, 74, 75, 71, 69, 72, 76, 73]. How many days does index 2 (75) wait for a warmer day?", 4,
      "The next warmer temperature after 75 is 76 at index 6: 6 − 2 = 4."),
    mc("M", "What gives O(n) Sliding Window Maximum?", ["A max-heap", "A monotonic deque of indices with decreasing values", "Sorting each window", "Two pointers"], 1,
      "The deque front is the window maximum. Drop indices that leave the window from the front and smaller values from the back. Each index is pushed and popped once.", {
        notes: ["O(n log k).", "Correct.", "O(nk log k).", "Doesn't track the maximum."],
      }),
    num("H", "Largest Rectangle in Histogram for heights [2, 1, 5, 6, 2, 3]: what is the largest area?", 10,
      "The bars of height 5 and 6 together give height 5 × width 2 = 10.", { hints: ["For each bar, how far can it extend left and right while staying the shortest?"] }),
    ms("M", "Which problems use a monotonic stack or deque?", ["Next Greater Element", "Largest Rectangle in Histogram", "Sliding Window Maximum", "Kth Smallest Element in a BST"], [0, 1, 2],
      "The first three need the next or previous greater/smaller element. The BST problem uses an in-order traversal.", {
        notes: ["Decreasing stack.", "Increasing stack.", "Monotonic deque.", "In-order traversal."],
      }),
    txt("M", "What is the total time of the monotonic-stack Next Greater Element algorithm over n elements? Answer in Big-O.", ["O(n)", "linear"],
      "Each element is pushed once and popped at most once."),
    open("H", "Explain the monotonic-stack solution to Largest Rectangle in Histogram.", [
      "Keep an increasing stack of indices",
      "When a lower bar arrives, pop and compute height × width",
      "Width uses the new stack top as the left boundary and the current index as the right",
      "A sentinel bar of height 0 at the end flushes the stack",
      "O(n) time",
    ], "Scan bars, keeping indices of increasing heights. When bar i is lower than the top, pop index j: its rectangle has height h[j], with its right boundary at i and its left boundary just after the new top (or −1 if empty), so width = i − top − 1. Append a 0-height sentinel so everything is flushed. Each index is pushed and popped once: O(n)."),
  ],

  intervals: [
    mc("E", "What is the first step in Merge Intervals?", ["Sort by end time", "Sort by start time", "Use a hash map", "Binary search each interval"], 1,
      "Sorted by start, overlapping intervals are adjacent, so one pass merges them.", {
        notes: ["Sorting by end can miss merges for this problem.", "Correct.", "No grouping by key.", "Unnecessary."],
      }),
    num("M", "How many intervals remain after merging [[1,3], [2,6], [8,10], [15,18]]?", 3,
      "[1,3] and [2,6] merge into [1,6]; the others don't overlap. Result: [1,6], [8,10], [15,18]."),
    mc("M", "Which approach solves Meeting Rooms II (the minimum number of rooms)?", ["Sort by start and use a min-heap of end times", "Sort by length", "Greedy by shortest meeting", "Union-find"], 0,
      "The heap holds the end times of rooms in use. Reuse the earliest-ending room if it's free; its maximum size is the answer. A sweep over sorted start and end times also works.", {
        notes: ["Correct.", "Length doesn't decide overlap.", "Doesn't count rooms.", "Not a connectivity problem."],
      }),
    num("M", "What is the minimum number of meeting rooms for [[0,30], [5,10], [15,20]]?", 2,
      "[0,30] overlaps both others, but [5,10] and [15,20] don't overlap each other, so 2 rooms suffice."),
    ms("M", "Closed intervals [a, b] and [c, d] overlap exactly when…", ["a ≤ d and c ≤ b", "max(a, c) ≤ min(b, d)", "b < c", "not (b < c or d < a)"], [0, 1, 3],
      "Three equivalent ways to say neither interval ends before the other starts.", {
        notes: ["Correct.", "Correct: the intersection isn't empty.", "That means they don't overlap.", "Correct: the negation of 'separate'."],
      }),
    mc("M", "What greedy rule minimises removals in Non-overlapping Intervals?", ["Keep the longest intervals", "Sort by end time and keep each interval that starts after the last kept end", "Sort by start and remove the later one", "Remove the interval with the most overlaps first"], 1,
      "Ending earliest leaves the most room for the rest (the classic activity-selection argument).", {
        notes: ["Long intervals block more.", "Correct.", "Can remove the wrong one.", "More complex and not optimal in general."],
      }),
    open("M", "Explain Insert Interval in a sorted, non-overlapping list.", [
      "Copy intervals that end before the new one starts",
      "Merge every overlapping interval: start = min, end = max",
      "Copy the rest",
      "O(n) time; no re-sort needed",
    ], "Walk the list. Append every interval with end < new.start. Then, while intervals overlap the new one (start ≤ new.end), merge by taking the min start and max end. Append the merged interval, then the remaining intervals. One pass is O(n) because the input is already sorted."),
  ],

  recursion: [
    mc("E", "What is the base case of a recursive function for?", ["Making it faster", "Stopping the recursion with an answer that needs no further calls", "Allocating memory", "Handling errors"], 1,
      "Without a reachable base case the recursion never ends and overflows the stack.", {
        notes: ["Speed is incidental.", "Correct.", "The runtime handles frames.", "That's a separate concern."],
      }),
    num("M", "Naive recursive fib with fib(0) = 0 and fib(1) = 1: how many calls does fib(5) make, including the first?", 15,
      "C(0) = C(1) = 1 and C(n) = 1 + C(n−1) + C(n−2): 3, 5, 9, 15. This blow-up is why we memoise."),
    mc("M", "What is the space complexity of recursion that goes n levels deep?", ["O(1)", "O(log n)", "O(n) for the call stack", "O(n²)"], 2,
      "Each active call holds a stack frame, and n levels means n frames at once.", {
        notes: ["Frames aren't free.", "Only for logarithmic depth.", "Correct.", "Only if each frame held O(n) data."],
      }),
    mc("M", "Does CPython optimise tail calls?", ["Yes, always", "No: deep recursion hits the recursion limit (about 1000 by default), so convert to a loop", "Only for lambdas", "Only with @lru_cache"], 1,
      "CPython keeps every frame. Rewrite deep tail recursion as a loop or use an explicit stack.", {
        notes: ["It doesn't.", "Correct.", "No.", "Caching doesn't remove frames."],
      }),
    txt("M", "What is it called when you cache the results of recursive calls keyed by their arguments?", ["memoization", "memoisation", "memoize", "memoise", "caching"],
      "Memoisation turns overlapping subproblems (like fib) from exponential into linear time."),
    ms("M", "Which tasks are naturally recursive?", ["Traversing a binary tree", "Merge sort", "Generating all subsets", "Reading a file line by line"], [0, 1, 2],
      "Trees, divide and conquer, and subset generation decompose into smaller copies of themselves. Reading lines is a plain loop.", {
        notes: ["Left and right subtrees.", "Two halves.", "Include or exclude each element.", "Iterative."],
      }),
    open("M", "Implement Pow(x, n) in O(log n). Explain the idea, including negative n.", [
      "Square-and-multiply: xⁿ = (x^(n/2))² for even n, times x when n is odd",
      "O(log n) multiplications",
      "Negative n: compute x^(−n) and take the reciprocal",
      "Edge case: −n can overflow for the most negative integer, so use a wider type",
    ], "Fast exponentiation: half = pow(x, n // 2); the result is half × half, multiplied by x again if n is odd. The exponent halves each time, so it takes O(log n) multiplications. For negative n, compute pow(1/x, −n) or 1 / pow(x, −n). In fixed-width languages, negate in a 64-bit type, because −(−2³¹) overflows a 32-bit int."),
  ],

  backtracking: [
    mc("E", "What is the core loop of backtracking?", ["Sort, then search", "Choose an option, explore recursively, then undo the choice", "Memoise every state", "Process level by level"], 1,
      "Undoing the choice restores the state so the next option starts from the same point.", {
        notes: ["Sorting is sometimes used for pruning only.", "Correct.", "That's dynamic programming.", "That's BFS."],
      }),
    num("E", "How many subsets does a set of 4 distinct elements have?", 16, "Each element is either in or out: 2⁴ = 16, including the empty set."),
    num("E", "How many permutations of \"abcd\" are there?", 24, "4! = 24."),
    mc("M", "How do you prune Combination Sum effectively?", ["Try candidates in random order", "Sort the candidates and stop the loop once a candidate exceeds the remaining target", "Cache every partial sum", "Use BFS instead"], 1,
      "Once the sorted candidates exceed the remaining target, all later ones do too, so break immediately.", {
        notes: ["Random order prevents pruning.", "Correct.", "Memory-heavy and not the main win.", "BFS explores more states."],
      }),
    ms("M", "Which problems are typically solved by backtracking?", ["N-Queens", "Sudoku Solver", "Word Search in a grid", "Dijkstra's shortest path"], [0, 1, 2],
      "Constraint-satisfaction and path enumeration fit backtracking. Dijkstra is a greedy graph algorithm.", {
        notes: ["Place queens row by row.", "Fill cells, undo on conflict.", "Mark visited, undo after exploring.", "Greedy with a priority queue."],
      }),
    open("H", "Explain an efficient backtracking solution to N-Queens.", [
      "Place one queen per row",
      "Track used columns and both diagonals (r − c and r + c) in sets or bitmasks",
      "Skip conflicting cells in O(1)",
      "Undo the placement when returning",
      "Roughly O(n!) in the worst case, far less in practice thanks to pruning",
    ], "Recurse row by row. For each column, if the column, the 'r − c' diagonal and the 'r + c' anti-diagonal are all free, place a queen, mark the three sets, recurse to the next row, then unmark. A full board (row == n) records a solution. Conflict checks are O(1) with sets or bitmasks, and pruning keeps the search well below n^n."),
  ],

  trees: [
    mc("E", "Which structure does a level-order traversal use?", ["Stack", "Queue", "Heap", "Hash map"], 1,
      "Level order is BFS: process nodes in the order they were discovered.", {
        notes: ["A stack gives DFS order.", "Correct.", "Orders by value.", "Doesn't order traversal."],
      }),
    num("E", "What is the maximum depth of the tree [3, 9, 20, null, null, 15, 7] (level order)?", 3,
      "3 → 20 → 15 (or 7): three levels."),
    ord("E", "Order the steps of a preorder traversal.", ["Visit the node", "Traverse the left subtree", "Traverse the right subtree"],
      "Preorder is node, left, right. Inorder puts the node between the subtrees; postorder puts it last."),
    mc("M", "In the recursive Lowest Common Ancestor of a binary tree, when is the current node the answer?", ["When it's the root", "When the left and right recursive calls both return non-null", "When it's a leaf", "When its value is between p and q"], 1,
      "If p and q are found in different subtrees, this node is the lowest point that sees both.", {
        notes: ["Only sometimes.", "Correct.", "A leaf can't hold both.", "That's the BST shortcut, not the general case."],
      }),
    num("M", "A perfect binary tree whose root is at depth 0 and leaves at depth 3 has how many nodes?", 15, "2⁴ − 1 = 15 (1 + 2 + 4 + 8)."),
    open("M", "Explain how to compute the diameter of a binary tree.", [
      "A post-order traversal returns each subtree's height",
      "The longest path through a node = left height + right height",
      "Keep a global maximum across all nodes",
      "O(n) time, O(h) stack",
    ], "Recursively compute height(node) = 1 + max(height(left), height(right)). At each node, the longest path passing through it has left height + right height edges, so update a global best with that sum. Every node is visited once, giving O(n) time and O(h) recursion space."),
  ],
};
