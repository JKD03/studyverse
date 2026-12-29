## How many routes cross a grid?

Move only right or down. Drawing every route to the far corner gets messy because many routes meet at the same squares.

Each route to a square arrived from above or from the left. Add those two counts. A 3 by 3 grid ends with six routes, and each square needs to be worked out only once.

## The basics

In 1D DP, one number describes a subproblem: "the first i houses", "amount a". Many problems need **two** numbers to say which subproblem you're in:

- a cell in a grid: row and column;
- a prefix of each of two strings: how much of `s` and how much of `t` you've used;
- a substring of one string: its start and its end;
- items and capacity in a knapsack: which items you've considered and how much room is left.

The method is the same as 1D DP (state → transition → base → order), but now the table is a grid, `dp[i][j]`, and the fill order must make sure each cell's dependencies are already computed. Drawing the table for a small example is the fastest way to get it right.

## When you need two dimensions

Use a 2D state when the subproblem depends on **two independent positions**: a cell (r, c) in a grid, a prefix of each of two strings (i, j), an interval (i, j) of one string, or (item, capacity) in knapsack.

## Grid DP

Paths moving only right/down: `dp[r][c] = dp[r−1][c] + dp[r][c−1]` (counting) or `grid[r][c] + min(...)` (cost). Fill row by row. Only the previous row is needed, so O(cols) space works.

```python
def unique_paths_with_obstacles(grid):
    R, C = len(grid), len(grid[0])
    dp = [0] * C                         # one row, reused
    dp[0] = 1 if grid[0][0] == 0 else 0
    for r in range(R):
        for c in range(C):
            if grid[r][c] == 1:
                dp[c] = 0                # blocked: no way through
            elif c > 0:
                dp[c] += dp[c - 1]       # dp[c] (from above) + dp[c−1] (from the left)
    return dp[-1]
```

Minimum Path Sum uses the full table, with the first row and column as special cases:

```python
def min_path_sum(grid):
    R, C = len(grid), len(grid[0])
    dp = [[0] * C for _ in range(R)]
    for r in range(R):
        for c in range(C):
            if r == 0 and c == 0: dp[r][c] = grid[0][0]
            elif r == 0: dp[r][c] = dp[r][c - 1] + grid[r][c]
            elif c == 0: dp[r][c] = dp[r - 1][c] + grid[r][c]
            else: dp[r][c] = min(dp[r - 1][c], dp[r][c - 1]) + grid[r][c]
    return dp[-1][-1]
```

The table for a 3 × 3 example:

```text
grid:        dp (min path sum):
1 3 1        1 4 5
1 5 1        2 7 6
4 2 1        6 8 7      → 7 (1 → 3 → 1 → 1 → 1)
```

Maximal Square: for a `1` cell, `side = 1 + min(top, left, topLeft)`.

Why the minimum of three: a square of side k ending at (r, c) needs squares of side k − 1 ending above, to the left, and diagonally; the smallest of the three limits it.

**Triangle** (minimum path from top to bottom): fill **bottom-up**, `dp[c] = tri[r][c] + min(dp[c], dp[c+1])`; the answer ends in `dp[0]` and you never need special cases for edges.

**Dungeon Game** must be filled from the bottom-right, because the minimum health you need at a cell depends on what's *ahead* of you, not behind. Choosing the fill direction is part of defining the state.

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

The table for `s = "abcde"`, `t = "ace"`:

```text
        ""  a  c  e
   ""    0  0  0  0
   a     0  1  1  1
   b     0  1  1  1
   c     0  1  2  2
   d     0  1  2  2
   e     0  1  2  3     → LCS = 3 ("ace")
```

Why the transition: if the last characters match, they can end the common subsequence, so take the diagonal + 1. If they don't, at least one of them is not in the LCS, so drop one or the other and take the better.

**Recovering the subsequence**: start at `dp[m][n]` and walk back: on a match go diagonally and record the character; otherwise move to whichever neighbour (up or left) holds the same value.

**Edit Distance**: if characters match, `dp[i−1][j−1]`; else `1 + min(insert dp[i][j−1], delete dp[i−1][j], replace dp[i−1][j−1])`. Base: `dp[i][0] = i`, `dp[0][j] = j`.

```python
def min_distance(a, b):
    m, n = len(a), len(b)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m + 1): dp[i][0] = i      # delete everything
    for j in range(n + 1): dp[0][j] = j      # insert everything
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1]
            else:
                dp[i][j] = 1 + min(dp[i][j - 1],      # insert b[j−1]
                                   dp[i - 1][j],      # delete a[i−1]
                                   dp[i - 1][j - 1])  # replace
    return dp[m][n]
```

`"horse" → "ros"` = 3 (replace h→r, delete r, delete e). Spell checkers and DNA alignment use exactly this table.

**Distinct Subsequences**: on a match, use it or skip it: `dp[i−1][j−1] + dp[i−1][j]`.

**Interleaving String**: `dp[i][j]` is true if `s3[i+j−1]` can come from s1 (with `dp[i−1][j]`) or s2 (with `dp[i][j−1]`).

**Shortest Common Supersequence** length = `m + n − LCS`. **Minimum deletions to make two strings equal** = `m + n − 2·LCS`. Many two-string problems reduce to LCS once you see it.

## Palindromes

- **Expand around centre**: 2n − 1 centres, expand while ends match — O(n²) time, O(1) space. Simplest for Longest Palindromic Substring and counting palindromic substrings.
- **Interval table** `isPal[i][j] = s[i] == s[j] and isPal[i+1][j−1]` — fill by increasing length. Useful when many palindrome checks are needed (palindrome partitioning).

```python
def longest_palindrome(s):
    best = ""
    for centre in range(2 * len(s) - 1):
        l = centre // 2
        r = l + centre % 2                 # odd centres: l == r; even: r = l + 1
        while l >= 0 and r < len(s) and s[l] == s[r]:
            l, r = l - 1, r + 1
        if r - l - 1 > len(best):
            best = s[l + 1:r]
    return best
```

**Longest Palindromic Subsequence** (characters need not be adjacent) is an interval DP: `dp[i][j] = dp[i+1][j−1] + 2` if `s[i] == s[j]`, else `max(dp[i+1][j], dp[i][j−1])`. It also equals `LCS(s, reverse(s))`.

**Palindrome Partitioning II** (minimum cuts): precompute `isPal`, then a 1D DP `cuts[i] = min(cuts[j − 1] + 1)` over j where `s[j..i]` is a palindrome.

## Knapsack

| Variant | Loop over capacity | Example |
|---|---|---|
| 0/1 (each item once) | **downward** in a 1D array | Partition Equal Subset Sum, Target Sum |
| Unbounded (reuse items) | upward | Coin Change II |

The 2D form makes the meaning clear: `dp[i][w]` = best value using the first i items with capacity w.

```text
dp[i][w] = max(dp[i−1][w],                       # skip item i
               dp[i−1][w − weight[i]] + value[i])  # take item i (if it fits)
```

Every row depends only on the row above, so one row suffices, *if* you iterate w downward, so `dp[w − weight]` still holds the previous row's value.

**Target Sum** reduces to subset sum: choose a subset P with `sum(P) − (total − sum(P)) = target`, so `sum(P) = (total + target) / 2` (must be a non-negative integer).

**Ones and Zeroes** is a 0/1 knapsack with *two* capacities (number of 0s and number of 1s): a 2D table iterated downward in both dimensions.

## Space optimisation

If `dp[i][*]` depends only on row i − 1, keep two rows (or one row with careful iteration order). For LCS-style tables, save the diagonal value before overwriting.

```python
def lcs_one_row(s, t):
    dp = [0] * (len(t) + 1)
    for i in range(1, len(s) + 1):
        diag = 0                          # dp[i−1][j−1]
        for j in range(1, len(t) + 1):
            above = dp[j]                 # dp[i−1][j], about to be overwritten
            dp[j] = diag + 1 if s[i - 1] == t[j - 1] else max(dp[j], dp[j - 1])
            diag = above
    return dp[-1]
```

## Choosing the fill order

Look at which cells the transition reads:

| Transition reads | Fill order |
|---|---|
| up, left, up-left | row by row, left to right |
| down, right | from the bottom-right corner backwards |
| `[i+1][j−1]` (shorter interval) | by increasing interval length |
| previous row only (knapsack) | items outer; capacity downward (0/1) or upward (unbounded) |

## Complexity

O(m · n) time for an m × n table; O(min(m, n)) space when one row suffices. Knapsack: O(items × capacity).

## Going deeper

- **Hirschberg's algorithm** recovers an LCS/alignment in O(m · n) time and only O(min(m, n)) space, using divide and conquer on the middle row.
- **Edit distance with weights** (different costs per operation) and **sequence alignment** (Needleman–Wunsch, Smith–Waterman) are the same table with different costs; bioinformatics runs them on huge inputs.
- **Myers' diff algorithm** (used by `git diff`) finds a shortest edit script in O((m + n) · D), fast when the files are similar (D = number of differences).
- **LCS of two permutations** reduces to LIS and runs in O(n log n).

## In depth: grid, string and knapsack tables

### Grid DP

`dp[r][c]` depends on its top and left neighbours (Unique Paths, Minimum Path Sum). When a problem's constraint looks *forward* (Dungeon Game: health must never drop to 0), fill from the bottom-right instead, so each cell knows what it needs for the rest of the journey. Cherry Pickup sends two walkers at once with state `(step, r1, r2)`, because one greedy pass followed by another isn't optimal.

### Two-string DP

For strings a and b, `dp[i][j]` describes the prefixes `a[:i]` and `b[:j]`:

- **LCS**: match → `dp[i − 1][j − 1] + 1`, else `max(dp[i − 1][j], dp[i][j − 1])`.
- **Edit distance**: match → diagonal, else `1 + min(delete, insert, replace)`.
- **Distinct Subsequences**: match → use it or skip `a[i]`: `dp[i − 1][j − 1] + dp[i − 1][j]`.
- **Regular expression / wildcard matching**: `*` either matches nothing (`dp[i][j − 2]` or `dp[i][j − 1]`) or absorbs one more character (`dp[i − 1][j]`).
- **Interleaving String**: `dp[i][j]` = can `a[:i]` and `b[:j]` interleave into `c[:i + j]`.

```python
def edit_distance(a, b):
    prev = list(range(len(b) + 1))            # row for the empty prefix of a
    for i in range(1, len(a) + 1):
        cur = [i] + [0] * len(b)
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                cur[j] = prev[j - 1]
            else:
                cur[j] = 1 + min(prev[j], cur[j - 1], prev[j - 1])
        prev = cur
    return prev[-1]
```

Keeping two rows cuts memory from O(m·n) to O(n), but you lose the table needed to reconstruct the actual alignment. If you need the solution itself, keep the table (or use Hirschberg's algorithm for linear space).

### Knapsack family

- **0/1 knapsack**: each item once; iterate capacity **downwards** in a 1D array so an item isn't reused.
- **Unbounded knapsack**: iterate capacity **upwards**.
- **Subset sum / Partition Equal Subset Sum / Target Sum**: boolean or counting knapsack. Target Sum reduces to "subsets summing to (total + target) / 2".
- **Two-dimensional capacity** (Ones and Zeroes): two capacity loops, both downward.

Knapsack is O(n·W), which is **pseudo-polynomial**: polynomial in the *value* of W, exponential in its number of bits.

### Palindromes

`dp[i][j]` = is `s[i..j]` a palindrome, filled by increasing length. It feeds Longest Palindromic Subsequence (`= LCS(s, reverse(s))`), Palindrome Partitioning II (minimum cuts) and Count Palindromic Substrings.

### Problem ladder

Core: Unique Paths, Unique Paths II, Minimum Path Sum, Longest Common Subsequence, Edit Distance, Maximal Square, Longest Palindromic Subsequence, Target Sum, Interleaving String, Ones and Zeroes, Triangle. Advanced: Distinct Subsequences, Regular Expression Matching, Wildcard Matching, Dungeon Game, Cherry Pickup, Palindrome Partitioning II, Minimum Insertion Steps to Make a String Palindrome, Shortest Common Supersequence.

## Common mistakes

- Off-by-one between string index `i − 1` and table index `i`.
- Filling the table in an order that reads cells not yet computed.
- Iterating 0/1 knapsack capacity upward (reuses items).
- Forgetting the base row and column (empty prefixes).
- In the one-row LCS, overwriting `dp[j]` before saving it as the next diagonal.

## Interview tips

- Draw a 4×4 table for a tiny example and fill a few cells by hand before coding.
- Say what row 0 and column 0 mean.
- Mention the space optimisation after the 2D version works.

## Recap

- Two positions → 2D state; define rows/cols as prefix lengths.
- LCS/edit distance: match → diagonal; mismatch → best neighbour.
- 0/1 knapsack downward, unbounded upward.
- The transition's dependencies decide the fill order.
