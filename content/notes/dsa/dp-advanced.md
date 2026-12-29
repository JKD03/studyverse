## What if today’s choice changes tomorrow’s options?

After selling a stock, you must wait a day before buying again. Two traders can end today with the same cash, but only one may be free to buy tomorrow.

A single best balance loses that difference. Keep separate balances for holding, just sold and ready to buy. A useful state remembers exactly what changes the legal next moves.

## The basics

The 1D and 2D DP notes covered states that are an index, an amount, or a pair of positions. Harder DP problems use the same four-step method (state → transition → base → order); what changes is **what goes into the state**:

| The problem has… | Put this in the state | Family |
|---|---|---|
| a few "modes" per step (holding a stock or not) | the mode | state machine DP |
| a range whose inside you split | the range's two ends | interval DP |
| a tree | the node, plus a choice about it | tree DP |
| a small set of used items (n ≤ 20) | a bitmask of the set | bitmask DP |
| digits of a number with constraints | position, tight flag, extra info | digit DP |
| two patterns to match | positions in each | string-matching DP |

If you can write a brute-force recursion, its parameters are the state. That one idea unlocks almost every "hard" DP.

## State machines

When each day/step has a small number of **modes**, make the mode part of the state.

**Stock with cooldown** — three modes per day:

```text
hold[i] = max(hold[i−1], rest[i−1] − price)     # keep holding, or buy after resting
sold[i] = hold[i−1] + price                     # sell today
rest[i] = max(rest[i−1], sold[i−1])             # cooldown or keep resting
answer  = max(sold[n−1], rest[n−1])
```

The same recurrences as code, using rolling variables:

```python
def max_profit_cooldown(prices):
    hold, sold, rest = float("-inf"), 0, 0
    for p in prices:
        hold, sold, rest = max(hold, rest - p), hold + p, max(rest, sold)
    return max(sold, rest)
```

Draw it as a diagram first: three circles (hold, sold, rest) and arrows labelled with what each move does to the profit. The code is a direct transcription of the arrows.

```text
          buy (−p)
   rest ───────────→ hold ⟲ (wait)
    ↑ ⟲ (wait)         │
    │                  │ sell (+p)
    └──── cooldown ─── sold
```

**At most two transactions** — four rolling variables: `buy1, sell1, buy2, sell2`, each updated from the previous one in that order.

```python
def max_profit_two(prices):
    buy1 = buy2 = float("-inf")
    sell1 = sell2 = 0
    for p in prices:
        buy1 = max(buy1, -p)
        sell1 = max(sell1, buy1 + p)
        buy2 = max(buy2, sell1 - p)
        sell2 = max(sell2, buy2 + p)
    return sell2
```

**At most k transactions** generalises to arrays `buy[1..k]`, `sell[1..k]`: O(n · k). If k ≥ n/2, it's the same as unlimited transactions, so sum every positive daily change.

**With a fee**: subtract the fee when selling. **Paint House** (no two neighbours the same colour) and **Student Attendance Record** (no 2 absences, no 3 consecutive lates) are state machines too: the state is "last colour" or "(absences so far, current run of lates)".

## LIS variants

- **Number of LIS**: for each i keep `(length, count)`; when a longer length appears, reset the count; on a tie, add.
- **Russian Doll Envelopes**: sort by width ascending and **height descending** for equal widths (so same-width envelopes can't nest), then O(n log n) LIS on heights.
- **Longest Divisible Subset**: sort; `dp[i] = 1 + max(dp[j])` over `j < i` with `nums[i] % nums[j] == 0`; keep parent pointers to rebuild the set.
- **Longest String Chain**: sort words by length; `dp[word] = 1 + max(dp[word minus one letter])` using a hash map.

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

Why "last" and not "first": if k is burst *first*, its neighbours change and the two sides interact. If k is burst *last*, everything between i and k is gone before k, and so is everything between k and j; at that moment k's neighbours are exactly i and j, and the two sides are independent subproblems.

Minimum Cost to Cut a Stick uses the same shape over sorted cut positions with 0 and n added.

Other interval DPs: **Matrix Chain Multiplication** (choose where to split the product), **Minimum Score Triangulation of a Polygon** (choose the third vertex of the triangle on edge (i, j)), **Strange Printer**, **Remove Boxes** (adds a third dimension: how many equal boxes are attached to the right).

Interval DP is usually O(n³): O(n²) intervals × O(n) split points.

## Tree DP

Each node returns a small tuple describing its subtree under different choices. House Robber III returns `(rob_this, skip_this)`:

```text
rob_this  = node.val + left.skip + right.skip
skip_this = max(left) + max(right)
```

As code, each call returns the pair for its subtree:

```python
def rob_tree(root):
    def go(n):
        if not n:
            return (0, 0)                   # (rob this node, skip this node)
        l, r = go(n.left), go(n.right)
        rob = n.val + l[1] + r[1]
        skip = max(l) + max(r)
        return (rob, skip)
    return max(go(root))
```

Diameter and maximum path sum (from the Trees topic) are tree DP too.

**Binary Tree Cameras**: each node returns one of three states (covered without a camera, has a camera, not covered) and a greedy-from-the-leaves rule places cameras at parents of uncovered leaves.

**Rerooting** (Sum of Distances in Tree): compute an answer for one root with a post-order DP, then move the root to each child in O(1) with a pre-order pass: `ans[child] = ans[parent] − size[child] + (n − size[child])`. That gives answers for every root in O(n) total instead of O(n²).

## Bitmask DP

When n ≤ ~20, a bitmask can represent "which items are used". `dp[mask]` has 2ⁿ states.

- **Partition to K Equal Sum Subsets**: `dp[mask]` = current bucket fill after placing the items in `mask` (or −1 if impossible).
- **Shortest Path Visiting All Nodes**: BFS over `(node, mask)` states; the target is `mask == (1 << n) − 1`.

Bit operations you'll use:

```python
mask & (1 << i)          # is item i in the set?
mask | (1 << i)          # add item i
mask & ~(1 << i)         # remove item i
bin(mask).count("1")     # size of the set
sub = mask; while sub: …; sub = (sub - 1) & mask   # iterate every subset of mask
```

**Travelling salesman (Held–Karp)**: `dp[mask][v]` = cheapest path that visits exactly the cities in `mask` and ends at v.

```python
def tsp(dist):
    n = len(dist)
    INF = float("inf")
    dp = [[INF] * n for _ in range(1 << n)]
    dp[1][0] = 0                                  # start at city 0
    for mask in range(1 << n):
        for v in range(n):
            if dp[mask][v] == INF or not mask & (1 << v):
                continue
            for u in range(n):
                if not mask & (1 << u):
                    nxt = mask | (1 << u)
                    dp[nxt][u] = min(dp[nxt][u], dp[mask][v] + dist[v][u])
    full = (1 << n) - 1
    return min(dp[full][v] + dist[v][0] for v in range(n))
```

O(2ⁿ · n²) time: hopeless for n = 100 but fine for n = 16, versus O(n!) for brute force. Find the Shortest Superstring and assignment problems ("assign n workers to n jobs") use the same table.

## Digit DP

"Count integers in [0, N] whose digits satisfy a property" (no repeated digits, digit sum divisible by k, no two adjacent 1s in binary). Walk the digits of N from the most significant; the state is `(position, tight, extra)`, where **tight** means "so far the prefix equals N's prefix, so the next digit is capped by N's digit".

```python
from functools import cache

def count_digit_sum_divisible(N, k):            # how many x in [0, N] have digit_sum(x) % k == 0
    digits = list(map(int, str(N)))
    @cache
    def go(pos, tight, s):
        if pos == len(digits):
            return 1 if s % k == 0 else 0
        limit = digits[pos] if tight else 9
        return sum(go(pos + 1, tight and d == limit, (s + d) % k) for d in range(limit + 1))
    return go(0, True, 0)
```

Count in a range [L, R] as `f(R) − f(L − 1)`. Numbers At Most N Given Digit Set and Count Numbers with Unique Digits are gentler versions.

## String matching DP

**Regular Expression Matching** (`.` and `*`): `dp[i][j]` = does `s[:i]` match `p[:j]`?

- If `p[j−1] == '*'`: zero copies → `dp[i][j−2]`; or one more copy if `p[j−2]` matches `s[i−1]` → `dp[i−1][j]`.
- Else: characters match → `dp[i−1][j−1]`.

```python
def is_match(s, p):
    m, n = len(s), len(p)
    dp = [[False] * (n + 1) for _ in range(m + 1)]
    dp[0][0] = True
    for j in range(2, n + 1):                    # patterns like a*b*c* match ""
        dp[0][j] = p[j - 1] == "*" and dp[0][j - 2]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if p[j - 1] == "*":
                dp[i][j] = dp[i][j - 2] or (p[j - 2] in (s[i - 1], ".") and dp[i - 1][j])
            else:
                dp[i][j] = p[j - 1] in (s[i - 1], ".") and dp[i - 1][j - 1]
    return dp[m][n]
```

**Wildcard Matching** (`?` and `*`, where `*` matches any sequence) is simpler: `*` → `dp[i][j−1]` (matches empty) or `dp[i−1][j]` (matches one more character).

## How to approach an unfamiliar hard DP

1. Write a brute-force recursion with clear parameters.
2. The parameters *are* the state. Count them to get the complexity.
3. Memoise. Convert to bottom-up only if needed.

Then sanity-check: number of states × work per state must fit the constraints. If it doesn't, look for a parameter you can drop (it's determined by the others) or compress (only its value mod k matters, or only whether it's zero).

## Optimisation techniques (for the curious)

- **Monotonic deque**: `dp[i] = max(dp[j]) + c` over a sliding window of j → O(n) (Constrained Subsequence Sum, Jump Game VI).
- **Binary search on sorted states**: weighted interval scheduling finds the last compatible job with `bisect` → O(n log n).
- **Convex hull trick / Li Chao tree**: transitions of the form `min(a_j · x_i + b_j)`.
- **Knuth and divide-and-conquer optimisations** cut some interval DPs from O(n³) to O(n²) when the best split point moves monotonically.

## Complexity

Always: number of states × cost of one transition. State machines O(n · modes); interval DP O(n³); tree DP O(n); bitmask DP O(2ⁿ · n) or O(2ⁿ · n²); digit DP O(digits × states × 10).

## In depth: interval, bitmask, tree and digit DP

### Interval DP

`dp[l][r]` is the best answer for the subarray `l..r`, computed from shorter intervals, so iterate by length. The key decision is usually which element is handled **last** (Burst Balloons: the last balloon burst in (l, r) has fixed neighbours l and r) or where to **split** (Matrix Chain Multiplication, Minimum Cost to Cut a Stick, Stone Game variants). O(n³) in general.

```python
def burst_balloons(nums):
    a = [1] + nums + [1]
    n = len(a)
    dp = [[0] * n for _ in range(n)]
    for length in range(2, n):                  # gap between l and r
        for l in range(n - length):
            r = l + length
            dp[l][r] = max(dp[l][k] + a[l] * a[k] * a[r] + dp[k][r] for k in range(l + 1, r))
    return dp[0][n - 1]
```

### Bitmask DP

When n ≤ 20, a set of chosen items fits in an integer. `dp[mask]` or `dp[mask][last]` cover assignment and ordering problems: Travelling Salesman (O(2ⁿ · n²)), Shortest Path Visiting All Nodes, Partition to K Equal Sum Subsets, Minimum Number of Work Sessions, Smallest Sufficient Team. Iterating all submasks of every mask costs O(3ⁿ) in total.

### Tree DP

Return a small tuple per node from a post-order DFS: House Robber III returns (best if robbed, best if not); Binary Tree Cameras returns one of three states; Maximum Path Sum returns the best downward path while recording the best bent path. **Rerooting** computes an answer for every possible root in O(n): solve for one root, then move the root across each edge and update in O(1) (Sum of Distances in Tree).

### Digit DP

To count numbers ≤ N with a digit property, walk N's digits left to right with state `(position, tight, …)`, where `tight` means the prefix so far equals N's prefix and caps the next digit. Add `started` to handle leading zeros. Number of Digit One, Numbers With Repeated Digits, Count Special Integers.

### Optimisation techniques you should be able to name

- **Monotonic deque** for windowed max/min transitions (Constrained Subsequence Sum).
- **Prefix sums of dp** when a transition sums over a range (Number of Ways to Stay in the Same Place, K Inverse Pairs Array).
- **Binary search over sorted states** (Maximum Profit in Job Scheduling, LIS).
- **Knuth and divide-and-conquer optimisation** reduce some O(n³) interval or partition DPs to O(n²) or O(n² log n) when optimal split points are monotone.
- **Convex hull trick** for transitions of the form `min(m_j · x_i + b_j)`.

### Problem ladder

Interval: Burst Balloons, Minimum Cost to Cut a Stick, Strange Printer, Stone Game, Palindrome Removal. Bitmask: Partition to K Equal Sum Subsets, Shortest Path Visiting All Nodes, Find the Shortest Superstring, Smallest Sufficient Team, Maximum Students Taking Exam. Tree: House Robber III, Binary Tree Cameras, Sum of Distances in Tree, Longest Path With Different Adjacent Characters. Digit: Number of Digit One, Numbers With Repeated Digits, Count Special Integers. Stock state machines: Best Time to Buy and Sell Stock IV.

## Common mistakes

- Choosing "first" instead of "last" in interval DP, so the two sides aren't independent.
- Updating state-machine variables in the wrong order (use the previous day's values, or compute all new values before assigning).
- Bitmask DP with n too large (2³⁰ states won't fit).
- Forgetting the tight flag (or carrying it wrongly) in digit DP.
- Not initialising the empty-string row in regex matching (`a*` matches "").

## Interview tips

- Name the family ("this is interval DP: pick the last balloon") before coding.
- Draw the state machine or the interval split; it makes the transition obvious.
- If stuck, write the brute-force recursion and memoise it; a correct memoised solution beats an unfinished clever one.

## Recap

- Modes → state machine; last action → interval DP; subtrees → tree DP; small sets → bitmask DP; digits under a bound → digit DP.
- Brute-force recursion parameters reveal the DP state.
- Complexity = states × transition cost; shrink the state if it doesn't fit.
