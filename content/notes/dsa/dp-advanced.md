## State machines

When each day/step has a small number of **modes**, make the mode part of the state.

**Stock with cooldown** — three modes per day:

```text
hold[i] = max(hold[i−1], rest[i−1] − price)     # keep holding, or buy after resting
sold[i] = hold[i−1] + price                     # sell today
rest[i] = max(rest[i−1], sold[i−1])             # cooldown or keep resting
answer  = max(sold[n−1], rest[n−1])
```

**At most two transactions** — four rolling variables: `buy1, sell1, buy2, sell2`, each updated from the previous one in that order.

## LIS variants

- **Number of LIS**: for each i keep `(length, count)`; when a longer length appears, reset the count; on a tie, add.
- **Russian Doll Envelopes**: sort by width ascending and **height descending** for equal widths (so same-width envelopes can't nest), then O(n log n) LIS on heights.

## Interval DP

`dp[i][j]` = best answer for the subarray/substring `i..j`. Fill by increasing interval length. The key insight is choosing what happens **last** (or first) inside the interval so the two sides become independent.

**Burst Balloons**: pad with 1s; let k be the *last* balloon burst in (i, j):

```python
def max_coins(nums):
    a = [1] + nums + [1]
    n = len(a)
    dp = [[0] * n for _ in range(n)]
    for length in range(2, n):
        for i in range(0, n - length):
            j = i + length
            for k in range(i + 1, j):
                dp[i][j] = max(dp[i][j], dp[i][k] + a[i] * a[k] * a[j] + dp[k][j])
    return dp[0][n - 1]
```

```cpp
int maxCoins(vector<int>& nums) {
    vector<int> a = {1}; a.insert(a.end(), nums.begin(), nums.end()); a.push_back(1);
    int n = a.size();
    vector<vector<int>> dp(n, vector<int>(n, 0));
    for (int len = 2; len < n; ++len)
        for (int i = 0; i + len < n; ++i) {
            int j = i + len;
            for (int k = i + 1; k < j; ++k)
                dp[i][j] = max(dp[i][j], dp[i][k] + a[i] * a[k] * a[j] + dp[k][j]);
        }
    return dp[0][n - 1];
}
```

```java
int maxCoins(int[] nums) {
    int n = nums.length + 2;
    int[] a = new int[n]; a[0] = a[n - 1] = 1;
    System.arraycopy(nums, 0, a, 1, nums.length);
    int[][] dp = new int[n][n];
    for (int len = 2; len < n; len++)
        for (int i = 0; i + len < n; i++) {
            int j = i + len;
            for (int k = i + 1; k < j; k++)
                dp[i][j] = Math.max(dp[i][j], dp[i][k] + a[i] * a[k] * a[j] + dp[k][j]);
        }
    return dp[0][n - 1];
}
```

Minimum Cost to Cut a Stick uses the same shape over sorted cut positions with 0 and n added.

## Tree DP

Each node returns a small tuple describing its subtree under different choices. House Robber III returns `(rob_this, skip_this)`:

```text
rob_this  = node.val + left.skip + right.skip
skip_this = max(left) + max(right)
```

Diameter and maximum path sum (from the Trees topic) are tree DP too.

## Bitmask DP

When n ≤ ~20, a bitmask can represent "which items are used". `dp[mask]` has 2ⁿ states.

- **Partition to K Equal Sum Subsets**: `dp[mask]` = current bucket fill after placing the items in `mask` (or −1 if impossible).
- **Shortest Path Visiting All Nodes**: BFS over `(node, mask)` states; the target is `mask == (1 << n) − 1`.

## String matching DP

**Regular Expression Matching** (`.` and `*`): `dp[i][j]` = does `s[:i]` match `p[:j]`?

- If `p[j−1] == '*'`: zero copies → `dp[i][j−2]`; or one more copy if `p[j−2]` matches `s[i−1]` → `dp[i−1][j]`.
- Else: characters match → `dp[i−1][j−1]`.

## How to approach an unfamiliar hard DP

1. Write a brute-force recursion with clear parameters.
2. The parameters *are* the state. Count them to get the complexity.
3. Memoise. Convert to bottom-up only if needed.

## Recap

- Modes → state machine; last action → interval DP; subtrees → tree DP; small sets → bitmask DP.
- Brute-force recursion parameters reveal the DP state.
