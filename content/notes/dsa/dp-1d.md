## How many ways can you climb four steps?

You may take one or two steps. Your last move came from step 3 or step 2. Expanding both possibilities repeats the work for step 2.

Count one way to stand at the start. The next counts are 1, 2, 3 and 5. Remembering just the previous two answers replaces a branching search with a short walk.

## The basics

**Dynamic programming (DP)** is a way to solve problems by breaking them into smaller subproblems, solving each subproblem **once**, and storing the answer so it's never recomputed.

The classic illustration is Fibonacci. The plain recursive version recomputes the same values again and again:

```text
fib(5) calls fib(4) and fib(3)
fib(4) calls fib(3) and fib(2)     ← fib(3) computed twice already
...                                 about 2ⁿ calls in total
```

Store each `fib(k)` the first time it's computed, and the whole thing takes n steps. That's DP: same recursion, plus a memory.

DP applies when a problem has two properties:

1. **Overlapping subproblems**: the same smaller problems appear many times.
2. **Optimal substructure**: the best answer to the big problem is built from best answers to smaller problems.

If subproblems don't overlap (merge sort's halves are all different), it's plain divide and conquer. If the best answer doesn't come from best sub-answers, DP doesn't apply directly.

"1D DP" means the state is a single index or amount: `dp[i]` or `dp[amount]`.

## Intuition

Dynamic programming is recursion that **remembers**. When a recursive solution recomputes the same subproblems (overlapping subproblems) and the best answer is built from best sub-answers (optimal substructure), store each subproblem's answer once.

## A four-step method

1. **State** — what does `dp[i]` mean, in one sentence? ("max money robbing houses 0..i")
2. **Transition** — how does `dp[i]` depend on smaller states?
3. **Base cases** — the smallest states, answered directly.
4. **Order & answer** — compute states so dependencies come first; say which state is the answer.

### Walking through the method: Climbing Stairs

You can climb 1 or 2 steps at a time. How many distinct ways reach step n?

1. **State**: `dp[i]` = number of ways to reach step i.
2. **Transition**: the last move onto step i came from step i − 1 or step i − 2, so `dp[i] = dp[i−1] + dp[i−2]`.
3. **Base**: `dp[0] = 1` (one way to stand at the bottom: do nothing), `dp[1] = 1`.
4. **Order**: i from 2 up to n; the answer is `dp[n]`.

```text
i:     0  1  2  3  4  5
dp:    1  1  2  3  5  8
```

The key move in step 2 is asking "**what was the last decision?**". Almost every DP transition comes from enumerating the possible last steps.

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

| Style | How | Pros | Cons |
|---|---|---|---|
| Top-down (memoisation) | recursion + cache | easy to write from the brute force; only visits needed states | recursion depth, call overhead |
| Bottom-up (tabulation) | loop filling an array | no recursion limits, often faster | you must pick the fill order |
| Space-optimised | keep only the last few states | O(1) or O(row) memory | can't reconstruct the choices afterwards |

**House Robber II** (houses in a circle): the first and last house can't both be robbed, so answer = `max(rob(nums[1:]), rob(nums[:-1]))`. Breaking a circle into two lines is a reusable trick.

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
| Best ending here | `dp[i] = max(x, dp[i−1] + x)` | Maximum Subarray (Kadane), Maximum Product Subarray |

### Coin Change (minimum coins)

```python
def coin_change(coins, amount):
    INF = amount + 1                      # bigger than any real answer
    dp = [0] + [INF] * amount             # dp[a] = fewest coins to make a
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a:
                dp[a] = min(dp[a], dp[a - c] + 1)
    return dp[amount] if dp[amount] != INF else -1
```

```cpp
int coinChange(vector<int>& coins, int amount) {
    vector<int> dp(amount + 1, amount + 1);
    dp[0] = 0;
    for (int a = 1; a <= amount; ++a)
        for (int c : coins) if (c <= a) dp[a] = min(dp[a], dp[a - c] + 1);
    return dp[amount] > amount ? -1 : dp[amount];
}
```

```java
int coinChange(int[] coins, int amount) {
    int[] dp = new int[amount + 1];
    Arrays.fill(dp, amount + 1);
    dp[0] = 0;
    for (int a = 1; a <= amount; a++)
        for (int c : coins) if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1);
    return dp[amount] > amount ? -1 : dp[amount];
}
```

Trace with coins `{1, 3, 4}`, amount 6 (where greedy fails):

```text
a:   0  1  2  3  4  5  6
dp:  0  1  2  1  1  2  2     dp[6] = dp[3] + 1 = 2 (3 + 3)
```

### Decode Ways

`"226"` → "BZ", "VF", "BBF" = 3. At position i, you can decode one digit (if it isn't `0`) or two digits (if they form 10–26).

```python
def num_decodings(s):
    prev2, prev1 = 1, 1 if s[0] != "0" else 0      # dp[i−2], dp[i−1]
    for i in range(1, len(s)):
        cur = 0
        if s[i] != "0":
            cur += prev1
        if 10 <= int(s[i - 1:i + 1]) <= 26:
            cur += prev2
        prev2, prev1 = prev1, cur
    return prev1
```

### Word Break

`dp[i]` = can the prefix `s[:i]` be split into dictionary words? `dp[i]` is true if some `j < i` has `dp[j]` true and `s[j:i]` in the dictionary.

```python
def word_break(s, words):
    wordset, maxlen = set(words), max(map(len, words), default=0)
    dp = [True] + [False] * len(s)
    for i in range(1, len(s) + 1):
        for j in range(max(0, i - maxlen), i):     # only check plausible word lengths
            if dp[j] and s[j:i] in wordset:
                dp[i] = True
                break
    return dp[-1]
```

### Order of loops when counting

- **Combinations** (order doesn't matter, Coin Change II): coins outer, amount inner.
- **Permutations** (order matters, Combination Sum IV): amount outer, items inner.

```text
coins {1, 2}, amount 3
combinations (coins outer):    {1,1,1}, {1,2}            → 2
permutations (amount outer):   1+1+1, 1+2, 2+1           → 3
```

With coins outer, by the time coin 2 is considered, coin 1's ways are already counted, so each multiset is built in one fixed coin order and counted once.

### 0/1 vs unbounded items

When each item can be used **once** (Partition Equal Subset Sum, 0/1 knapsack), loop the capacity **downward** in the 1D array, so `dp[a − c]` still holds the value from *before* this item was considered. Loop **upward** when items can be reused (Coin Change), so `dp[a − c]` may already include this item.

```python
def can_partition(nums):
    total = sum(nums)
    if total % 2: return False
    target = total // 2
    dp = [True] + [False] * target            # dp[s] = some subset sums to s
    for x in nums:
        for s in range(target, x - 1, -1):    # downward: each x used at most once
            dp[s] = dp[s] or dp[s - x]
    return dp[target]
```

### LIS in O(n log n)

Keep `tails[k]` = smallest possible tail of an increasing subsequence of length k + 1. For each x, binary-search the first tail ≥ x and replace it (or append). `len(tails)` is the answer.

```python
from bisect import bisect_left

def length_of_lis(nums):
    tails = []
    for x in nums:
        i = bisect_left(tails, x)
        if i == len(tails): tails.append(x)
        else: tails[i] = x
    return len(tails)
```

Tracing `tails` on a small input:

```text
nums: 10 9 2 5 3 7 101 18
tails after each: [10] [9] [2] [2,5] [2,3] [2,3,7] [2,3,7,101] [2,3,7,18]  → 4
```

`tails` is not itself an LIS; it's a summary that keeps future extensions as easy as possible. The O(n²) DP is easier to explain first; give the O(n log n) version as the follow-up. Russian Doll Envelopes is LIS after sorting by width ascending and height **descending** (so equal widths can't nest).

## Reconstructing the answer

To print *which* choices were made (not just the best value), keep the full table (or a `choice[i]` array) and walk back from the answer: at each i, check which transition produced `dp[i]`. Space-optimised versions lose this information.

## Complexity

States × work per transition. Coin Change: O(amount × coins) time, O(amount) space. Word Break: O(n · L) checks (each costing up to O(L) to slice and hash). LIS: O(n²) simple, O(n log n) with binary search.

## Going deeper

- **Pseudo-polynomial time**: Coin Change and subset sum are O(n · amount). That's polynomial in the *value* of the amount, not in its number of digits, which is why these problems are still NP-hard in general.
- **State machines**: "Best Time to Buy and Sell Stock with cooldown/fee" are 1D DPs over days with a few states per day (holding, not holding, cooling down). Draw the states and arrows first.
- **Bitset optimisation**: subset sum's boolean array can be a big integer, shifted and OR-ed: `bits |= bits << x`. That's ~64× faster in practice.
- **Convex hull trick / monotone queue**: transitions of the form `dp[i] = min(dp[j] + cost(j, i))` can sometimes drop from O(n²) to O(n log n) or O(n).

## In depth: from recursion to optimal DP

### The four-step method

1. **State**: what does `dp[i]` mean, exactly, in words? ("the maximum money robbing houses 0..i").
2. **Transition**: how does `dp[i]` depend on smaller states? (`max(dp[i − 1], dp[i − 2] + a[i])`).
3. **Base cases** and **order**: smaller states must be computed first.
4. **Answer**: which state (or max over states) is the result?

If you can write the recursion with memoisation, you have a DP. Converting to a bottom-up table removes recursion overhead; keeping only the last few values reduces space.

### Common 1D state families

- **Linear choice**: House Robber, Climbing Stairs, Min Cost Climbing Stairs, Delete and Earn (turn into House Robber over values).
- **Ending at i**: Maximum Subarray (`best ending at i`), Maximum Product Subarray (track min and max because a negative flips them), Longest Increasing Subsequence.
- **Prefix of a string**: Decode Ways, Word Break (`dp[i]` = can the first i characters be segmented).
- **Unbounded choices**: Coin Change (min coins), Coin Change II (count combinations), Perfect Squares, Combination Sum IV (count *ordered* sequences: amounts in the outer loop).
- **State machines**: stock problems with cooldown or fees keep `hold`, `sold` and `rest` per day.

### Loop order changes what you count

```python
def coin_combinations(coins, amount):      # Coin Change II: {1,2} and {2,1} counted once
    ways = [1] + [0] * amount
    for c in coins:                         # coins outer → combinations
        for a in range(c, amount + 1):
            ways[a] += ways[a - c]
    return ways[amount]

def ordered_sequences(nums, target):       # Combination Sum IV: order matters
    ways = [1] + [0] * target
    for t in range(1, target + 1):          # amounts outer → permutations
        for x in nums:
            if x <= t:
                ways[t] += ways[t - x]
    return ways[target]
```

### LIS in O(n log n)

Keep `tails[k]` = the smallest possible tail of an increasing subsequence of length k + 1. For each x, binary search the first tail ≥ x and replace it (or append). `tails` stays sorted, and its length is the LIS length. Russian Doll Envelopes sorts by width ascending and height *descending*, then runs LIS on heights.

### Recognising DP

Signals: "number of ways", "minimum/maximum", "is it possible", choices at each step, and a brute force that recomputes the same subproblems. If a greedy choice can be proven, it's usually faster; if not, DP.

### Problem ladder

Foundation: Climbing Stairs, Min Cost Climbing Stairs, Fibonacci Number, N-th Tribonacci. Core: House Robber, House Robber II, Coin Change, Coin Change II, Decode Ways, Word Break, Maximum Product Subarray, Longest Increasing Subsequence, Partition Equal Subset Sum, Perfect Squares, Best Time to Buy and Sell Stock with Cooldown, Delete and Earn. Advanced: Russian Doll Envelopes, Number of Longest Increasing Subsequence, Combination Sum IV, Best Time to Buy and Sell Stock III, Frog Jump, Count Vowels Permutation.

## Common mistakes

- Vague state definitions — the most common root cause of wrong DP.
- Wrong base case (`dp[0] = 0` vs. `1` depends on whether you count ways or minimise).
- Using a sentinel like `-1` for "impossible" and then taking `min` with it.
- Looping the capacity the wrong way for 0/1 vs unbounded items.
- Swapping loop order and counting permutations when the problem wants combinations.

## Interview tips

- Start with the recursive brute force and point at the repeated calls; then memoise; then tabulate.
- Say the state in words before writing any array.
- Ask yourself "what was the last decision?" to find the transition.

## Recap

- DP = overlapping subproblems + optimal substructure.
- State → transition → base → order.
- Memo, table and rolling variables are the same solution at different optimisation levels.
- Loop direction decides 0/1 vs unbounded; loop order decides combinations vs permutations.
