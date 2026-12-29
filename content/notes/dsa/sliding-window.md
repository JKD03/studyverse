## Which three days had the most orders?

Daily orders were 4, 2, 7, 3, 8. The first three days total 13. The next three share 2 and 7 with the first group. Subtract 4 and add 3 to get 12. Slide again to get 18.

Only the outgoing and incoming days change. Keeping a running total saves you from adding the shared days again for every possible start.

## The basics

A **subarray** (or **substring**) is a contiguous slice of an array (or string): `[2, 9, 4]` is a subarray of `[7, 2, 9, 4, 1]`, but `[7, 9]` is not, because it skips an element. A **window** is just a subarray described by its two ends, `left` and `right`.

The brute force for "best subarray with property X" tries every `(left, right)` pair and recomputes X each time: O(n²) or O(n³). A sliding window keeps the answer for the *current* window and adjusts it in O(1) when the window moves.

## Intuition

A sliding window is a contiguous range `[left, right]` that moves through the array. Instead of recomputing each subarray from scratch, you **update** the window's state as one element enters on the right and one leaves on the left.

Use it when the question asks about the longest/shortest/count of **contiguous** subarrays or substrings that satisfy a condition — and the condition behaves monotonically as the window grows or shrinks.

"Monotonic" means: if a window is invalid, making it *bigger* never fixes it (or, for the other kind, if a window is valid, shrinking it keeps it valid). That's what makes it safe to only ever move `left` forward.

## Fixed-size window

```python
window = sum(nums[:k])
best = window
for i in range(k, len(nums)):
    window += nums[i] - nums[i - k]
    best = max(best, window)
```

```cpp
int maxSumK(vector<int>& nums, int k) {
    int window = 0;
    for (int i = 0; i < k; ++i) window += nums[i];
    int best = window;
    for (int i = k; i < (int)nums.size(); ++i) {
        window += nums[i] - nums[i - k];
        best = max(best, window);
    }
    return best;
}
```

```java
int maxSumK(int[] nums, int k) {
    int window = 0;
    for (int i = 0; i < k; i++) window += nums[i];
    int best = window;
    for (int i = k; i < nums.length; i++) {
        window += nums[i] - nums[i - k];
        best = Math.max(best, window);
    }
    return best;
}
```

Trace with `nums = [2, 1, 5, 1, 3, 2]`, k = 3:

```text
[2 1 5] 1 3 2   sum 8
2 [1 5 1] 3 2   8 − 2 + 1 = 7
2 1 [5 1 3] 2   7 − 1 + 3 = 9   ← best
2 1 5 [1 3 2]   9 − 5 + 2 = 6
```

Fixed windows also cover "find all anagrams of p in s" (compare letter counts of a window of size |p|) and "maximum in every window of size k" (which needs a monotonic deque; see the monotonic topic).

## Variable-size window — the template

```python
def longest_valid(s):
    state = {}                      # counts, sum, distinct, …
    left = best = 0
    for right, ch in enumerate(s):
        add(state, ch)
        while not valid(state):     # shrink until valid again
            remove(state, s[left])
            left += 1
        best = max(best, right - left + 1)
    return best
```

Longest Substring Without Repeating Characters, written in full:

```python
def length_of_longest_substring(s):
    last = {}                       # char → last index seen
    left = best = 0
    for right, c in enumerate(s):
        if c in last and last[c] >= left:
            left = last[c] + 1      # jump past the previous copy
        last[c] = right
        best = max(best, right - left + 1)
    return best
```

```cpp
int lengthOfLongestSubstring(string s) {
    vector<int> last(256, -1);
    int left = 0, best = 0;
    for (int right = 0; right < (int)s.size(); ++right) {
        if (last[s[right]] >= left) left = last[s[right]] + 1;
        last[s[right]] = right;
        best = max(best, right - left + 1);
    }
    return best;
}
```

```java
int lengthOfLongestSubstring(String s) {
    int[] last = new int[256];
    Arrays.fill(last, -1);
    int left = 0, best = 0;
    for (int right = 0; right < s.length(); right++) {
        char c = s.charAt(right);
        if (last[c] >= left) left = last[c] + 1;
        last[c] = right;
        best = Math.max(best, right - left + 1);
    }
    return best;
}
```

Trace on `"abcabcbb"`:

```text
right: a  b  c  a  b  c  b  b
left:  0  0  0  1  2  3  5  7
len:   1  2  3  3  3  3  2  1      → 3
```

For **shortest** windows, update the answer *inside* the shrink loop while the window is still valid (Minimum Size Subarray Sum, Minimum Window Substring).

```python
def min_subarray_len(target, nums):        # positive numbers only
    left = total = 0
    best = float("inf")
    for right, x in enumerate(nums):
        total += x
        while total >= target:            # valid: try to shrink
            best = min(best, right - left + 1)
            total -= nums[left]
            left += 1
    return 0 if best == float("inf") else best
```

### Minimum Window Substring, step by step

Find the smallest window of `s` that contains every character of `t` (with multiplicity).

1. `need` = counts of `t`; `missing` = number of distinct characters still unsatisfied.
2. Expand `right`. When a character's count in the window reaches its need, decrement `missing`.
3. While `missing == 0`, the window is valid: record it, then remove `s[left]`, and if that drops a count below its need, increment `missing`.

```python
from collections import Counter

def min_window(s, t):
    need = Counter(t)
    missing = len(need)
    have = Counter()
    left = 0
    best = (float("inf"), 0, 0)
    for right, c in enumerate(s):
        have[c] += 1
        if have[c] == need[c]:
            missing -= 1
        while missing == 0:
            if right - left + 1 < best[0]:
                best = (right - left + 1, left, right + 1)
            d = s[left]
            have[d] -= 1
            if d in need and have[d] < need[d]:
                missing += 1
            left += 1
    return s[best[1]:best[2]] if best[0] != float("inf") else ""
```

Tracking `missing` as a single number avoids comparing two whole count maps on every step.

## Window invariants to memorise

| Problem | Valid while… |
|---|---|
| Longest substring without repeats | every char count ≤ 1 |
| Longest repeating char replacement | `len − maxFreq ≤ k` |
| Max consecutive ones III | zeros in window ≤ k |
| Fruit into baskets | distinct ≤ 2 |
| Minimum window substring | all required chars satisfied (`have == need`) |
| Minimum size subarray sum | sum ≥ target (positive numbers) |
| Permutation in string | fixed window of size |p| with equal counts |

## Counting "exactly k" windows

Counting windows with **exactly** k of something is awkward directly, but "at most k" is easy: for each `right`, the number of valid windows ending there is `right − left + 1`.

```text
exactly(k) = atMost(k) − atMost(k − 1)
```

Used in Subarrays with K Different Integers and Count Number of Nice Subarrays.

```python
def at_most_k_distinct(nums, k):
    count, left, total = {}, 0, 0
    for right, x in enumerate(nums):
        count[x] = count.get(x, 0) + 1
        while len(count) > k:
            count[nums[left]] -= 1
            if count[nums[left]] == 0:
                del count[nums[left]]
            left += 1
        total += right - left + 1        # every window ending at right
    return total

def exactly_k_distinct(nums, k):
    return at_most_k_distinct(nums, k) - at_most_k_distinct(nums, k - 1)
```

Why `right − left + 1`: if `[left, right]` is valid, so is every shorter window ending at `right`, and there are exactly `right − left + 1` of them.

## How to recognise a sliding-window problem

- The words **contiguous**, **subarray**, **substring**, or **consecutive** appear.
- You want the longest, shortest, or number of such ranges satisfying a condition.
- The condition is about counts, sums of non-negative numbers, or distinct elements, so it changes predictably as the window grows or shrinks.

## Complexity

Each index enters once and leaves once: **O(n)** time. State is O(1) for fixed alphabets or O(k) for maps.

## Going deeper

- **Negative numbers break it.** With negatives, adding an element can make the sum smaller, so "shrink while too big" is no longer correct. Use prefix sums + hash map (count/longest with sum k) or a monotonic deque over prefix sums (Shortest Subarray with Sum at Least K).
- **Window maximum/minimum** needs a monotonic deque: O(n) total, rather than a heap's O(n log k).
- **"Shrinkable" vs "non-shrinkable" windows.** For longest-window problems, you can replace the `while` with an `if`: the window never shrinks, it only slides once it reaches the best length so far. Longest Repeating Character Replacement relies on this, which is why a stale `maxFreq` is harmless.
- **Two windows at once.** Some problems compare a window in each of two strings or use the "at most" trick twice; keep each window's state separate.

## In depth: the two window templates and their invariants

### Variable window: shrink while invalid

Use this for "longest window satisfying X". Grow `right` every step; while the window breaks the rule, shrink from `left`; then the window is valid and you record its length.

```python
def longest_with_at_most_k_distinct(s, k):
    count, left, best = {}, 0, 0
    for right, ch in enumerate(s):
        count[ch] = count.get(ch, 0) + 1
        while len(count) > k:                 # invariant broken → shrink
            out = s[left]
            count[out] -= 1
            if count[out] == 0:
                del count[out]
            left += 1
        best = max(best, right - left + 1)    # window is valid here
    return best
```

For "shortest window satisfying X" the loop flips: grow until valid, then shrink *while still valid*, recording the length inside the inner loop (Minimum Window Substring, Minimum Size Subarray Sum).

### Fixed window

Add the incoming element, remove the outgoing one once the window reaches size k, and evaluate. Find All Anagrams and Permutation in String compare two 26-slot counts, or better, track how many letters currently match so each step is O(1).

### Exactly k = at most k − at most (k − 1)

"Count subarrays with exactly k distinct values" is hard to do with one window because shrinking doesn't keep the count monotonic. But counting "at most k" is easy (every valid window ending at `right` contributes `right − left + 1` subarrays), and exactly-k is the difference of two at-most counts. Subarrays with K Different Integers and Count Number of Nice Subarrays use this.

### Why it's O(n)

Each index enters the window once (via `right`) and leaves at most once (via `left`), so the inner while loop runs at most n times *in total*, even though it's nested.

### When a window fails

The window needs monotonicity: extending must never make an invalid window valid again by shrinking *more*. With negative numbers in a sum problem this breaks; use prefix sums with a hash map, or a monotonic deque over prefix sums (Shortest Subarray with Sum at Least K).

### Character replacement trick

In Longest Repeating Character Replacement, the window is valid if `length − maxFreq ≤ k`. You never need to *decrease* `maxFreq` when shrinking: the answer only improves when a larger `maxFreq` appears, so a stale value just stops the window from growing, which is safe.

### Problem ladder

Foundation: Maximum Average Subarray I, Contains Duplicate II. Core: Longest Substring Without Repeating Characters, Permutation in String, Find All Anagrams, Longest Repeating Character Replacement, Minimum Size Subarray Sum, Fruit Into Baskets, Max Consecutive Ones III. Advanced: Minimum Window Substring, Sliding Window Maximum, Subarrays with K Different Integers, Substring with Concatenation of All Words, Minimum Window Subsequence.

## Common mistakes

- Using a window when values can be negative and the condition is a sum — not monotonic.
- Updating the answer in the wrong place (after vs. inside the shrink loop).
- In Longest Repeating Character Replacement, worrying that `maxFreq` is stale — it only needs to be an upper bound for the answer to stay correct.
- Moving `left` backwards (e.g., `left = last[c] + 1` without checking `last[c] >= left`).
- Forgetting to delete zero counts from a map when the condition uses `len(map)`.

## Interview tips

- Name the invariant before coding: "The window is valid while it has at most two distinct fruits."
- Mention that both pointers only move forward, which is why it's linear.
- State whether you're finding a longest or a shortest window, because that decides where the answer is recorded.

## Recap

- Contiguous + monotonic condition → sliding window.
- Expand right, shrink left while invalid, record the answer.
- Longest: record after shrinking. Shortest: record inside the shrink loop.
- `exactly(k) = atMost(k) − atMost(k−1)`.
- Negative numbers → prefix sums instead.
