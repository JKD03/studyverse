## When will it get warmer?

Temperatures are 70, 68, 69, 73. Searching ahead from each day repeats work. When 69 arrives it answers the question for 68, while 70 still needs to wait.

Store the unresolved days in a stack. A warmer reading settles every cooler day at the top. Each day enters and leaves at most once.

## The basics

A **monotonic** sequence only goes one way: never decreasing, or never increasing. A **monotonic stack** is an ordinary stack that you keep in sorted order by popping anything that would break the order before you push.

It answers questions of the form "for each element, what is the **nearest** element to the left/right that is **greater/smaller**?" in O(n) total, where the brute force scans outward from every element in O(n²).

```text
nums:          2   1   2   4   3
next greater:  4   2   4  -1  -1
```

Examples from everyday problems: "how many days until a warmer temperature?" (Daily Temperatures), "how many previous days had a price ≤ today's?" (Stock Span), "how far can this bar extend?" (Largest Rectangle in Histogram).

## Intuition

A monotonic stack keeps its elements in sorted order (increasing or decreasing). When a new element would break the order, you pop — and **each popped element has just found its answer**: the new element is its next greater (or smaller) element.

```text
temps:  73 74 75 71 69 72 76
i=6 (76) pops 72, 75 → their next warmer day is index 6
```

Every index is pushed once and popped at most once ⇒ **O(n)** overall even though there's a loop inside a loop.

### Step-by-step trace (next greater, decreasing stack)

```text
i  x   stack before   pops (answer = x)        stack after
0  73  []             –                        [0]
1  74  [0]            0 → 74                   [1]
2  75  [1]            1 → 75                   [2]
3  71  [2]            –                        [2,3]
4  69  [2,3]          –                        [2,3,4]
5  72  [2,3,4]        4 → 72, 3 → 72           [2,5]
6  76  [2,5]          5 → 76, 2 → 76           [6]
end: index 6 never popped → no greater element
```

The stack always holds the elements *still waiting* for their answer, and they're in decreasing order: a smaller one can't be waiting behind a bigger one, because the bigger one would already have answered it.

## Next greater element template (store indices)

```python
def next_greater(nums):
    ans = [-1] * len(nums)
    stack = []                     # indices, values decreasing
    for i, x in enumerate(nums):
        while stack and nums[stack[-1]] < x:
            ans[stack.pop()] = x
        stack.append(i)
    return ans
```

```cpp
vector<int> nextGreater(const vector<int>& a) {
    vector<int> ans(a.size(), -1), st;
    for (int i = 0; i < (int)a.size(); ++i) {
        while (!st.empty() && a[st.back()] < a[i]) { ans[st.back()] = a[i]; st.pop_back(); }
        st.push_back(i);
    }
    return ans;
}
```

```java
int[] nextGreater(int[] a) {
    int[] ans = new int[a.length];
    Arrays.fill(ans, -1);
    Deque<Integer> st = new ArrayDeque<>();
    for (int i = 0; i < a.length; i++) {
        while (!st.isEmpty() && a[st.peek()] < a[i]) ans[st.pop()] = a[i];
        st.push(i);
    }
    return ans;
}
```

Variations: flip `<` to `>` for next smaller; iterate right-to-left for previous greater; loop `2n` with `i % n` for circular arrays.

### The four variants at a glance

| Want | Stack order (values) | Pop while |
|---|---|---|
| Next greater (to the right) | decreasing | `top < x` |
| Next smaller | increasing | `top > x` |
| Previous greater (to the left) | decreasing | `top <= x`, then the remaining top is the answer |
| Previous smaller | increasing | `top >= x`, then the remaining top is the answer |

"Previous" answers come from whatever is left on the stack *after* popping; "next" answers are assigned to the elements you pop.

**Daily Temperatures** stores `i − popped_index` instead of the value: the number of days to wait.

**Stock Span** (how many consecutive days up to today had price ≤ today's): previous greater element, span = `i − prev_greater_index`.

**Next Greater Element II (circular)**:

```python
def next_greater_circular(nums):
    n = len(nums)
    ans, st = [-1] * n, []
    for i in range(2 * n):
        x = nums[i % n]
        while st and nums[st[-1]] < x:
            ans[st.pop()] = x
        if i < n:
            st.append(i)
    return ans
```

## Largest Rectangle in Histogram

For each bar, the widest rectangle using its height extends to the previous smaller bar on the left and the next smaller bar on the right. With an increasing stack, when bar `j` is popped by `i`, its right boundary is `i` and its left boundary is the new stack top.

```python
def largest_rectangle(h):
    h = h + [0]                     # sentinel flushes the stack
    stack, best = [], 0
    for i, x in enumerate(h):
        while stack and h[stack[-1]] >= x:
            height = h[stack.pop()]
            left = stack[-1] if stack else -1
            best = max(best, height * (i - left - 1))
        stack.append(i)
    return best
```

On a small histogram:

```text
heights: 2 1 5 6 2 3
bar 5 (index 2) extends from index 2 to 3 → 5 × 2 = 10   ← answer
bar 1 (index 1) extends across everything → 1 × 6 = 6
```

**Maximal Rectangle** in a binary matrix = run this on cumulative heights row by row.

```python
def maximal_rectangle(matrix):
    if not matrix: return 0
    heights = [0] * len(matrix[0])
    best = 0
    for row in matrix:
        for c, v in enumerate(row):
            heights[c] = heights[c] + 1 if v == "1" else 0
        best = max(best, largest_rectangle(heights))
    return best
```

**Trapping Rain Water (stack version)**: keep a decreasing stack of bar indices; when a taller bar arrives, pop the "floor", and the water above it is bounded by the new top on the left and the current bar on the right. (The two-pointer version is simpler; know both.)

## Contribution technique

"Sum over all subarrays of the minimum" — instead of enumerating subarrays, ask how many subarrays have `a[i]` as their minimum: `(i − prevLess) × (nextLessOrEqual − i)`. Use strict on one side and non-strict on the other to avoid double counting equal values.

```python
def sum_subarray_mins(a):
    n, MOD = len(a), 10**9 + 7
    left, right = [0] * n, [0] * n
    st = []
    for i in range(n):                       # previous strictly smaller
        while st and a[st[-1]] >= a[i]: st.pop()
        left[i] = i - (st[-1] if st else -1)
        st.append(i)
    st = []
    for i in range(n - 1, -1, -1):           # next smaller or equal
        while st and a[st[-1]] > a[i]: st.pop()
        right[i] = (st[-1] if st else n) - i
        st.append(i)
    return sum(a[i] * left[i] * right[i] for i in range(n)) % MOD
```

The same counting gives "sum of subarray ranges" (sum of maxima minus sum of minima).

## Monotonic deque: sliding window maximum

Keep a deque of indices with **decreasing** values. Push new index after popping smaller values from the back; drop the front if it has left the window. The front is always the window max.

```python
from collections import deque

def max_sliding_window(nums, k):
    dq, out = deque(), []
    for i, x in enumerate(nums):
        while dq and nums[dq[-1]] <= x:
            dq.pop()                     # smaller values can never be a max again
        dq.append(i)
        if dq[0] <= i - k:
            dq.popleft()                 # out of the window
        if i >= k - 1:
            out.append(nums[dq[0]])
    return out
```

Why discard smaller values: an element that's smaller *and older* than the new one will leave the window first and is never bigger, so it can never be the maximum again.

Other deque uses: Shortest Subarray with Sum at Least K (monotonic deque of prefix sums, handles negatives), Jump Game VI and Constrained Subsequence Sum (DP where `dp[i]` needs the max of the last k values).

## Removing digits / building the smallest sequence

**Remove K Digits** ("1432219", k = 3 → "1219"): keep an increasing stack; while the new digit is smaller than the top and you still may delete, pop. A smaller digit earlier always beats a larger one. **Remove Duplicate Letters** uses the same greedy plus a "seen" set and a "last occurrence" check.

## How to recognise it

- "next/previous greater/smaller", "nearest", "how many days until", "span".
- Something must "extend until it hits a smaller/bigger element" (histogram, visibility).
- "Sum over all subarrays of min/max".
- Maximum or minimum of every window of size k.

## Complexity

O(n) time, O(n) space for the stack/deque.

## Going deeper

- **Why amortised O(n)?** Count pushes and pops instead of loop iterations: n pushes, at most n pops. The inner `while` is "paid for" by earlier pushes.
- **Cartesian trees**: the previous/next smaller elements define a tree whose in-order traversal is the array and whose root is the minimum. Range-minimum queries map to lowest common ancestors on it.
- **Monotonic queue optimisation of DP** turns `dp[i] = max(dp[j]) + cost` over a sliding range of j from O(nk) to O(n).

## In depth: contribution counting and monotonic deques

### The invariant

A monotonic stack keeps indices whose values are increasing (or decreasing) from bottom to top. When a new value breaks the order, every popped index has just found its **next greater/smaller element**: the new one. Whatever remains below it is its **previous greater/smaller element**. One pass gives both for every index, in O(n) total because each index is pushed and popped once.

### Contribution technique

Many "sum over all subarrays" problems become "for each element, in how many subarrays is it the min (or max)?". If `L[i]` is the distance to the previous smaller element and `R[i]` the distance to the next smaller one, `a[i]` is the minimum of exactly `L[i] × R[i]` subarrays.

```python
def sum_subarray_mins(a):
    n, MOD = len(a), 10**9 + 7
    left, right, st = [0] * n, [0] * n, []
    for i in range(n):
        while st and a[st[-1]] > a[i]:     # strictly greater: ties stay on the left
            st.pop()
        left[i] = i - (st[-1] if st else -1)
        st.append(i)
    st = []
    for i in range(n - 1, -1, -1):
        while st and a[st[-1]] >= a[i]:    # greater or equal: ties counted once
            st.pop()
        right[i] = (st[-1] if st else n) - i
        st.append(i)
    return sum(a[i] * left[i] * right[i] for i in range(n)) % MOD
```

Using `>` on one side and `>=` on the other is what stops equal values double counting a subarray. Sum of Subarray Ranges = (sum of maxima) − (sum of minima), each by this method.

### Histograms

Largest Rectangle in Histogram: when a bar is popped, the current index is its right boundary and the new stack top is its left boundary, so its widest rectangle is known. Append a sentinel 0 height to flush the stack. Maximal Rectangle in a binary matrix builds histogram heights row by row and runs this per row: O(R·C).

### Monotonic deque for windows

For a sliding-window maximum, keep a deque of indices with decreasing values. Pop from the back while the new value is ≥ (they can never be the maximum again), pop from the front when an index leaves the window. The front is always the maximum. The same structure optimises DP transitions of the form `dp[i] = max(dp[j]) + cost` over a window (Jump Game VI, Constrained Subsequence Sum) from O(n·k) to O(n).

### Greedy digit removal

Remove K Digits and Smallest Subsequence of Distinct Characters keep an increasing stack: a larger digit before a smaller one should be removed if you still can. For distinct characters, only pop a character if it appears again later.

### Problem ladder

Core: Next Greater Element I and II, Daily Temperatures, Online Stock Span, Remove K Digits, Asteroid Collision, 132 Pattern, Sum of Subarray Minimums. Advanced: Largest Rectangle in Histogram, Maximal Rectangle, Trapping Rain Water (stack version), Sliding Window Maximum, Shortest Subarray with Sum at Least K, Constrained Subsequence Sum, Sum of Subarray Ranges, Maximum Score of a Good Subarray.

## Common mistakes

- Storing values instead of indices (you usually need distances or boundaries).
- Getting strict vs. non-strict comparisons wrong with duplicates.
- Forgetting the final flush (use a sentinel).
- In the window maximum, forgetting to evict the front when it falls out of the window.

## Interview tips

- Say "monotonic decreasing stack of indices" and what each pop means before coding.
- Walk through a five-element trace: it convinces the interviewer and catches comparison bugs.
- Mention the amortised O(n) argument unprompted.

## Recap

- Popped elements have found their next greater/smaller element.
- O(n) because each element is pushed and popped once.
- Histogram, contribution counting and window max are the big three applications.
- Previous-X answers are what's left on the stack; next-X answers are assigned on pop.
