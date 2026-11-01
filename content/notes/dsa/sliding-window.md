## Intuition

A sliding window is a contiguous range `[left, right]` that moves through the array. Instead of recomputing each subarray from scratch, you **update** the window's state as one element enters on the right and one leaves on the left.

Use it when the question asks about the longest/shortest/count of **contiguous** subarrays or substrings that satisfy a condition — and the condition behaves monotonically as the window grows or shrinks.

## Fixed-size window

```python
window = sum(nums[:k])
best = window
for i in range(k, len(nums)):
    window += nums[i] - nums[i - k]
    best = max(best, window)
```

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

For **shortest** windows, update the answer *inside* the shrink loop while the window is still valid (Minimum Size Subarray Sum, Minimum Window Substring).

## Window invariants to memorise

| Problem | Valid while… |
|---|---|
| Longest substring without repeats | every char count ≤ 1 |
| Longest repeating char replacement | `len − maxFreq ≤ k` |
| Max consecutive ones III | zeros in window ≤ k |
| Fruit into baskets | distinct ≤ 2 |
| Minimum window substring | all required chars satisfied (`have == need`) |

## Counting "exactly k" windows

Counting windows with **exactly** k of something is awkward directly, but "at most k" is easy: for each `right`, the number of valid windows ending there is `right − left + 1`.

```text
exactly(k) = atMost(k) − atMost(k − 1)
```

Used in Subarrays with K Different Integers and Count Number of Nice Subarrays.

## Complexity

Each index enters once and leaves once: **O(n)** time. State is O(1) for fixed alphabets or O(k) for maps.

## Common mistakes

- Using a window when values can be negative and the condition is a sum — not monotonic.
- Updating the answer in the wrong place (after vs. inside the shrink loop).
- In Longest Repeating Character Replacement, worrying that `maxFreq` is stale — it only needs to be an upper bound for the answer to stay correct.

## Interview tips

- Name the invariant before coding: "The window is valid while it has at most two distinct fruits."
- Mention that both pointers only move forward, which is why it's linear.

## Recap

- Contiguous + monotonic condition → sliding window.
- Expand right, shrink left while invalid, record the answer.
- `exactly(k) = atMost(k) − atMost(k−1)`.
