## Intuition

An array is a contiguous block of memory: index access is O(1) because address = base + i × size. Everything else follows from that layout — appends at the end are cheap (amortised), inserts and deletes in the middle shift elements (O(n)), and scanning is cache-friendly and fast.

Strings are arrays of characters, but in Java, Python and JavaScript they are **immutable**: every "modification" creates a new string.

## Core techniques

**1. In-place with a write pointer.** Keep `write` for the next slot to fill and scan with `read`. Used in Move Zeroes, Remove Duplicates, String Compression.

**2. Prefix / suffix passes.** Product of Array Except Self is "everything to my left × everything to my right" — two passes, no division.

**3. Kadane's algorithm.** For maximum subarray sum, the best subarray ending at `i` either extends the best one ending at `i−1` or starts fresh at `i`.

```python
def max_subarray(nums):
    best = cur = nums[0]
    for x in nums[1:]:
        cur = max(x, cur + x)
        best = max(best, cur)
    return best
```

```cpp
int maxSubArray(vector<int>& nums) {
    int best = nums[0], cur = nums[0];
    for (int i = 1; i < (int)nums.size(); ++i) {
        cur = max(nums[i], cur + nums[i]);
        best = max(best, cur);
    }
    return best;
}
```

```java
int maxSubArray(int[] nums) {
    int best = nums[0], cur = nums[0];
    for (int i = 1; i < nums.length; i++) {
        cur = Math.max(nums[i], cur + nums[i]);
        best = Math.max(best, cur);
    }
    return best;
}
```

For **maximum product**, also track the minimum product ending here — multiplying by a negative swaps them.

**4. Reversal tricks.** Rotate right by k: reverse all, reverse first k, reverse the rest (with k mod n).

**5. Matrix traversal.**

```text
Rotate 90° clockwise = transpose + reverse each row

1 2 3      1 4 7      7 4 1
4 5 6  →   2 5 8  →   8 5 2
7 8 9      3 6 9      9 6 3
```

Spiral order: keep four walls `top, bottom, left, right`, walk one edge, then shrink that wall. Stop when walls cross.

**6. Index as hash.** When values lie in `1..n`, you can use positions themselves as storage (First Missing Positive, Find All Duplicates).

## Complexity cheat sheet

| Operation | Cost |
|---|---|
| Access `a[i]` | O(1) |
| Append (dynamic array) | O(1) amortised |
| Insert/delete at index | O(n) |
| Search unsorted | O(n) |
| Build a string by concatenation in a loop | O(n²) — use a builder |

## Common mistakes

- Off-by-one on inclusive/exclusive bounds — decide on `[lo, hi)` or `[lo, hi]` and stick to it.
- Forgetting `k %= n` in rotation problems.
- Mutating an array while iterating over it with a for-each loop.
- Using `==` on strings in Java (compares references, not content).

## Interview tips

- Ask: can I modify the input? Is the array sorted? Can values be negative? Those answers change the pattern.
- Start with brute force, state its cost, then remove the redundant work.
- For matrices, clarify whether it is square and what "in place" means.

## Recap

- O(1) access, O(n) middle inserts.
- Write pointers, prefix/suffix passes, Kadane and reversal cover a large share of array problems.
- Build strings with a builder; respect immutability.
