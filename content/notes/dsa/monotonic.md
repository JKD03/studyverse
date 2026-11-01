## Intuition

A monotonic stack keeps its elements in sorted order (increasing or decreasing). When a new element would break the order, you pop — and **each popped element has just found its answer**: the new element is its next greater (or smaller) element.

```text
temps:  73 74 75 71 69 72 76
i=6 (76) pops 72, 75 → their next warmer day is index 6
```

Every index is pushed once and popped at most once ⇒ **O(n)** overall even though there's a loop inside a loop.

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

**Maximal Rectangle** in a binary matrix = run this on cumulative heights row by row.

## Contribution technique

"Sum over all subarrays of the minimum" — instead of enumerating subarrays, ask how many subarrays have `a[i]` as their minimum: `(i − prevLess) × (nextLessOrEqual − i)`. Use strict on one side and non-strict on the other to avoid double counting equal values.

## Monotonic deque: sliding window maximum

Keep a deque of indices with **decreasing** values. Push new index after popping smaller values from the back; drop the front if it has left the window. The front is always the window max.

## Common mistakes

- Storing values instead of indices (you usually need distances or boundaries).
- Getting strict vs. non-strict comparisons wrong with duplicates.
- Forgetting the final flush (use a sentinel).

## Recap

- Popped elements have found their next greater/smaller element.
- O(n) because each element is pushed and popped once.
- Histogram, contribution counting and window max are the big three applications.
