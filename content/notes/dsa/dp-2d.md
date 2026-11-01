## When you need two dimensions

Use a 2D state when the subproblem depends on **two independent positions**: a cell (r, c) in a grid, a prefix of each of two strings (i, j), an interval (i, j) of one string, or (item, capacity) in knapsack.

## Grid DP

Paths moving only right/down: `dp[r][c] = dp[r−1][c] + dp[r][c−1]` (counting) or `grid[r][c] + min(...)` (cost). Fill row by row. Only the previous row is needed, so O(cols) space works.

Maximal Square: for a `1` cell, `side = 1 + min(top, left, topLeft)`.

## Two-string DP

`dp[i][j]` = answer for prefixes `s[:i]` and `t[:j]`. Row 0 and column 0 represent empty prefixes.

**Longest Common Subsequence**

```python
def lcs(s, t):
    m, n = len(s), len(t)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if s[i - 1] == t[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    return dp[m][n]
```

```cpp
int lcs(const string& s, const string& t) {
    int m = s.size(), n = t.size();
    vector<vector<int>> dp(m + 1, vector<int>(n + 1, 0));
    for (int i = 1; i <= m; ++i)
        for (int j = 1; j <= n; ++j)
            dp[i][j] = s[i-1] == t[j-1] ? dp[i-1][j-1] + 1 : max(dp[i-1][j], dp[i][j-1]);
    return dp[m][n];
}
```

```java
int lcs(String s, String t) {
    int m = s.length(), n = t.length();
    int[][] dp = new int[m + 1][n + 1];
    for (int i = 1; i <= m; i++)
        for (int j = 1; j <= n; j++)
            dp[i][j] = s.charAt(i-1) == t.charAt(j-1) ? dp[i-1][j-1] + 1 : Math.max(dp[i-1][j], dp[i][j-1]);
    return dp[m][n];
}
```

**Edit Distance**: if characters match, `dp[i−1][j−1]`; else `1 + min(insert dp[i][j−1], delete dp[i−1][j], replace dp[i−1][j−1])`. Base: `dp[i][0] = i`, `dp[0][j] = j`.

**Distinct Subsequences**: on a match, use it or skip it: `dp[i−1][j−1] + dp[i−1][j]`.

**Interleaving String**: `dp[i][j]` is true if `s3[i+j−1]` can come from s1 (with `dp[i−1][j]`) or s2 (with `dp[i][j−1]`).

## Palindromes

- **Expand around centre**: 2n − 1 centres, expand while ends match — O(n²) time, O(1) space. Simplest for Longest Palindromic Substring and counting palindromic substrings.
- **Interval table** `isPal[i][j] = s[i] == s[j] and isPal[i+1][j−1]` — fill by increasing length. Useful when many palindrome checks are needed (palindrome partitioning).

## Knapsack

| Variant | Loop over capacity | Example |
|---|---|---|
| 0/1 (each item once) | **downward** in a 1D array | Partition Equal Subset Sum, Target Sum |
| Unbounded (reuse items) | upward | Coin Change II |

**Target Sum** reduces to subset sum: choose a subset P with `sum(P) − (total − sum(P)) = target`, so `sum(P) = (total + target) / 2` (must be a non-negative integer).

## Space optimisation

If `dp[i][*]` depends only on row i − 1, keep two rows (or one row with careful iteration order). For LCS-style tables, save the diagonal value before overwriting.

## Common mistakes

- Off-by-one between string index `i − 1` and table index `i`.
- Filling the table in an order that reads cells not yet computed.
- Iterating 0/1 knapsack capacity upward (reuses items).

## Recap

- Two positions → 2D state; define rows/cols as prefix lengths.
- LCS/edit distance: match → diagonal; mismatch → best neighbour.
- 0/1 knapsack downward, unbounded upward.
