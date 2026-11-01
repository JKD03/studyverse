## Intuition

Dynamic programming is recursion that **remembers**. When a recursive solution recomputes the same subproblems (overlapping subproblems) and the best answer is built from best sub-answers (optimal substructure), store each subproblem's answer once.

## A four-step method

1. **State** — what does `dp[i]` mean, in one sentence? ("max money robbing houses 0..i")
2. **Transition** — how does `dp[i]` depend on smaller states?
3. **Base cases** — the smallest states, answered directly.
4. **Order & answer** — compute states so dependencies come first; say which state is the answer.

## Three implementations of the same idea

House Robber: `dp[i] = max(dp[i−1], dp[i−2] + nums[i])`.

```python
from functools import cache

def rob_memo(nums):
    @cache
    def best(i):
        if i < 0:
            return 0
        return max(best(i - 1), best(i - 2) + nums[i])
    return best(len(nums) - 1)

def rob_table(nums):
    dp = [0] * (len(nums) + 2)
    for i, x in enumerate(nums):
        dp[i + 2] = max(dp[i + 1], dp[i] + x)
    return dp[-1]

def rob(nums):                       # space-optimised
    prev2 = prev1 = 0
    for x in nums:
        prev2, prev1 = prev1, max(prev1, prev2 + x)
    return prev1
```

```cpp
int rob(vector<int>& nums) {
    int prev2 = 0, prev1 = 0;
    for (int x : nums) { int cur = max(prev1, prev2 + x); prev2 = prev1; prev1 = cur; }
    return prev1;
}
```

```java
int rob(int[] nums) {
    int prev2 = 0, prev1 = 0;
    for (int x : nums) { int cur = Math.max(prev1, prev2 + x); prev2 = prev1; prev1 = cur; }
    return prev1;
}
```

## The 1D families

| Family | Transition shape | Examples |
|---|---|---|
| Fibonacci | `dp[i] = dp[i−1] + dp[i−2]` | Climbing Stairs, Decode Ways |
| Take/skip | `max(dp[i−1], dp[i−2] + x)` | House Robber (I, II) |
| Unbounded min | `dp[a] = 1 + min(dp[a − c])` | Coin Change, Perfect Squares |
| Reachability | `dp[i] = any(dp[j] and ok(j, i))` | Word Break |
| Counting | `dp[a] += dp[a − c]` | Combination Sum IV, Coin Change II |
| Subset sum (0/1) | iterate capacity **downward** | Partition Equal Subset Sum |
| LIS | `dp[i] = 1 + max(dp[j] for j < i, a[j] < a[i])` | Longest Increasing Subsequence |

### Order of loops when counting

- **Combinations** (order doesn't matter, Coin Change II): coins outer, amount inner.
- **Permutations** (order matters, Combination Sum IV): amount outer, items inner.

### LIS in O(n log n)

Keep `tails[k]` = smallest possible tail of an increasing subsequence of length k + 1. For each x, binary-search the first tail ≥ x and replace it (or append). `len(tails)` is the answer.

## Complexity

States × work per transition. Coin Change: O(amount × coins) time, O(amount) space.

## Common mistakes

- Vague state definitions — the most common root cause of wrong DP.
- Wrong base case (`dp[0] = 0` vs. `1` depends on whether you count ways or minimise).
- Using a sentinel like `-1` for "impossible" and then taking `min` with it.

## Interview tips

- Start with the recursive brute force and point at the repeated calls; then memoise; then tabulate.
- Say the state in words before writing any array.

## Recap

- DP = overlapping subproblems + optimal substructure.
- State → transition → base → order.
- Memo, table and rolling variables are the same solution at different optimisation levels.
