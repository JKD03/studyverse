## Can two prices add up to 12?

The sorted prices are 2, 4, 8, 11. The two ends total 13. Even the cheapest price is too much to pair with 11, so discard 11. Now 2 plus 8 is too small, so discard 2. That leaves 4 and 8.

Each comparison rules out every remaining pair involving one end. Two moving positions let you use that fact without listing all pairs.

## The basics

A **pointer** here is just an index into an array or string (or a reference to a list node). The two-pointer technique keeps two indices and moves them according to a rule, instead of trying every pair with two nested loops.

Brute force for "is there a pair summing to target?" checks all n(n−1)/2 pairs: O(n²). If the array is sorted, two pointers answer it in one pass: O(n). The trick is never to revisit a pair you've already ruled out.

## Intuition

Two pointers replace a nested loop when the data has **order** you can exploit. Each pointer move discards a whole set of candidates at once, so total work becomes O(n) instead of O(n²).

There are two shapes:

```text
Converging:        L →            ← R        (sorted arrays, palindromes, pair sums)
Same direction:    slow →  fast →            (in-place filtering, partitioning)
```

A third shape uses one pointer **per input**: merging two sorted arrays, or checking whether one string is a subsequence of another.

## Converging pointers

For a sorted array and a target pair sum:

- sum < target → only moving **L right** can increase it.
- sum > target → only moving **R left** can decrease it.

Every move is safe: the discarded pairs can't be the answer.

```python
def two_sum_sorted(a, target):
    l, r = 0, len(a) - 1
    while l < r:
        s = a[l] + a[r]
        if s == target:
            return [l + 1, r + 1]
        if s < target:
            l += 1
        else:
            r -= 1
```

```cpp
vector<int> twoSum(vector<int>& a, int target) {
    int l = 0, r = (int)a.size() - 1;
    while (l < r) {
        int s = a[l] + a[r];
        if (s == target) return {l + 1, r + 1};
        if (s < target) ++l; else --r;
    }
    return {};
}
```

```java
int[] twoSum(int[] a, int target) {
    int l = 0, r = a.length - 1;
    while (l < r) {
        int s = a[l] + a[r];
        if (s == target) return new int[]{l + 1, r + 1};
        if (s < target) l++; else r--;
    }
    return new int[0];
}
```

Trace with `a = [1, 3, 4, 6, 9]`, target 10:

```text
l=0 (1), r=4 (9): 10 → found
target 7:
l=0 (1), r=4 (9): 10 > 7 → r=3
l=0 (1), r=3 (6): 7 → found
```

Why it's correct: when `a[l] + a[r] > target`, pairing `a[r]` with anything to the right of `l` is even bigger (the array is sorted), so `r` can never be part of an answer: drop it.

### Palindromes

Compare the two ends and move inward. Valid Palindrome II (may delete one character): on the first mismatch, try skipping the left character *or* the right one and check the rest normally.

```python
def is_palindrome(s):
    l, r = 0, len(s) - 1
    while l < r:
        while l < r and not s[l].isalnum(): l += 1
        while l < r and not s[r].isalnum(): r -= 1
        if s[l].lower() != s[r].lower(): return False
        l, r = l + 1, r - 1
    return True
```

### 3Sum — reduce to 2Sum

Sort, fix `i`, run converging pointers on `i+1..n−1` for `−a[i]`. Skip duplicates at **both** levels:

```python
nums.sort()
for i in range(len(nums)):
    if i and nums[i] == nums[i - 1]:
        continue
    l, r = i + 1, len(nums) - 1
    while l < r:
        s = nums[i] + nums[l] + nums[r]
        if s < 0: l += 1
        elif s > 0: r -= 1
        else:
            res.append([nums[i], nums[l], nums[r]])
            l += 1
            while l < r and nums[l] == nums[l - 1]:
                l += 1
```

3Sum Closest uses the same loop but tracks the sum with the smallest `abs(s − target)`. 4Sum adds one more fixed index: O(n³).

### Container With Most Water — the greedy proof

Area = (r − l) × min(h[l], h[r]). If h[l] < h[r], any pair (l, r′) with r′ < r has smaller width and height ≤ h[l], so it can't beat the current area. Discard l by moving it.

```python
def max_area(h):
    l, r, best = 0, len(h) - 1, 0
    while l < r:
        best = max(best, (r - l) * min(h[l], h[r]))
        if h[l] < h[r]: l += 1
        else: r -= 1
    return best
```

### Trapping Rain Water

Water above i = min(maxLeft, maxRight) − h[i]. Move the side whose running max is smaller — that side's bound is already final.

```python
def trap(h):
    l, r = 0, len(h) - 1
    left_max = right_max = water = 0
    while l < r:
        if h[l] < h[r]:
            left_max = max(left_max, h[l])
            water += left_max - h[l]
            l += 1
        else:
            right_max = max(right_max, h[r])
            water += right_max - h[r]
            r -= 1
    return water
```

Why it works: if `h[l] < h[r]`, there's a wall at least as tall as `h[r]` on the right, so the water at `l` is limited only by `left_max`.

## Same-direction pointers

`slow` marks where the next kept element goes; `fast` scans. Remove Duplicates, Move Zeroes, and partition steps all share it.

```python
def remove_duplicates(nums):          # sorted input; keep one copy of each value
    if not nums: return 0
    slow = 1
    for fast in range(1, len(nums)):
        if nums[fast] != nums[slow - 1]:
            nums[slow] = nums[fast]
            slow += 1
    return slow                       # new length
```

```cpp
int removeDuplicates(vector<int>& nums) {
    if (nums.empty()) return 0;
    int slow = 1;
    for (int fast = 1; fast < (int)nums.size(); ++fast)
        if (nums[fast] != nums[slow - 1]) nums[slow++] = nums[fast];
    return slow;
}
```

```java
int removeDuplicates(int[] nums) {
    if (nums.length == 0) return 0;
    int slow = 1;
    for (int fast = 1; fast < nums.length; fast++)
        if (nums[fast] != nums[slow - 1]) nums[slow++] = nums[fast];
    return slow;
}
```

Generalisation: to keep at most **k** copies, compare with `nums[slow − k]` instead of `nums[slow − 1]`.

## One pointer per input

```python
def is_subsequence(s, t):             # is s a subsequence of t?
    i = 0
    for c in t:
        if i < len(s) and s[i] == c:
            i += 1
    return i == len(s)
```

The same shape merges two sorted arrays, finds their intersection, and compares version strings ("1.10" vs "1.2") part by part.

## How to recognise a two-pointer problem

- The input is sorted, or sorting it doesn't lose information you need.
- You're asked about **pairs**, triplets, or a palindrome.
- You must modify an array **in place** with O(1) extra space.
- A brute force would check every pair, and there's a reason a pair can be ruled out with one comparison.

## When two pointers fail

If moving a pointer doesn't monotonically change the quantity (e.g., subarray sums with **negative** numbers), you can't safely discard candidates. Switch to prefix sums + hash map.

## Complexity

- Converging scan: O(n) time, O(1) space.
- k-Sum: O(n^(k−1)) after an O(n log n) sort.
- If you sort first, the total is O(n log n) and the sort dominates.

## Going deeper

- **Two pointers vs hashing.** Unsorted Two Sum with a hash map is O(n) time and O(n) space; sorting then two pointers is O(n log n) time and O(1) extra space but loses the original indices. Mention both.
- **Counting pairs.** "Count pairs with sum < target" on a sorted array: when `a[l] + a[r] < target`, all pairs `(l, l+1..r)` qualify, so add `r − l` and move `l`. One comparison accounts for many pairs.
- **Sliding window is a special case** of same-direction pointers where you track an aggregate (sum, counts) of everything between them. See the next topic.
- **Linked lists** have their own two-pointer forms (fast/slow for cycles and middles, a gap of k for "kth from the end").

## In depth: why two pointers are correct

### The elimination argument

For Two Sum II on a sorted array, with `l` at the start and `r` at the end:

- If `a[l] + a[r] > target`, then `a[r]` plus *anything* at index ≥ l is too big, so index r can never be part of an answer: drop it (`r −= 1`).
- If the sum is too small, `a[l]` plus anything at index ≤ r is too small: drop l.

Each step discards one index that provably can't be in a solution, so after at most n steps you've either found the pair or proven none exists. Container With Most Water uses the same argument: moving the taller wall inward can only shrink the width without raising the limiting height, so always move the shorter one.

### Three shapes

1. **Opposite ends, moving inward**: pair sums, palindromes, container, trapping rain water.
2. **Same direction, fast and slow**: in-place filtering, merging, dedupe.
3. **One pointer per array**: merging sorted lists, intersection of sorted arrays, is-subsequence.

### k-Sum

Sort once, then fix the first k − 2 elements with loops and finish with a two-pointer scan: 3Sum is O(n²), 4Sum O(n³). Skipping duplicates at every level is what makes the output unique:

```python
def three_sum(a):
    a.sort()
    out = []
    for i in range(len(a) - 2):
        if i and a[i] == a[i - 1]:
            continue                      # same first value → same triples
        l, r = i + 1, len(a) - 1
        while l < r:
            s = a[i] + a[l] + a[r]
            if s < 0:
                l += 1
            elif s > 0:
                r -= 1
            else:
                out.append([a[i], a[l], a[r]])
                l += 1
                while l < r and a[l] == a[l - 1]:
                    l += 1
    return out
```

An early exit (`if a[i] > 0: break`) is a cheap constant-factor win.

### Dutch national flag

Sort Colors partitions into three regions with three pointers: `low` (end of 0s), `mid` (current), `high` (start of 2s). Swapping a 2 to `high` doesn't advance `mid`, because the swapped-in value hasn't been examined yet. The same idea gives three-way quicksort partitioning.

### When two pointers don't apply

They need a **monotonic** relationship: moving a pointer must change the quantity in a predictable direction. With negative numbers, "subarray sum equals k" breaks that, so you need prefix sums + hashing instead.

### Problem ladder

Foundation: Valid Palindrome, Two Sum II, Squares of a Sorted Array, Move Zeroes. Core: 3Sum, Container With Most Water, Sort Colors, Remove Duplicates from Sorted Array II, Boats to Save People. Advanced: 4Sum, 3Sum Closest, Trapping Rain Water, Minimum Window Subsequence-style merges, Number of Subsequences That Satisfy the Given Sum Condition.

## Common mistakes

- Forgetting to sort first (or sorting when indices must be preserved).
- Duplicate triplets from not skipping equal values after a match.
- `while l <= r` when a pair needs two distinct elements.
- Moving both pointers after a match in counting problems, which skips valid pairs with duplicate values.
- Not skipping non-alphanumeric characters (or not lower-casing) in palindrome checks.

## Interview tips

- Say *why* each pointer move is safe — interviewers listen for the invariant.
- If the original indices are required, sort pairs of (value, index).
- Start from brute force O(n²), then explain which comparisons let you discard candidates.

## Recap

- Sorted order lets each move discard many candidates.
- Converging for pairs/palindromes; same-direction for in-place filtering.
- One pointer per input for merging and subsequence checks.
- No monotonicity → no two pointers.
