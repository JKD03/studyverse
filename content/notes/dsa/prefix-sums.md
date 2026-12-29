## How much did we spend between two dates?

Daily costs were 3, 5, 2, 6. Adding days 2 through 4 gives 13. If a dashboard asks for thousands of different ranges, repeatedly adding the same days gets expensive.

Record the totals before day one and after each day as 0, 3, 8, 10, 16. Subtract the 3 spent before the range from 16. Any range now takes one subtraction.

## The basics

A **prefix sum** array stores, at each position, the total of everything before it. Once it's built (one pass, O(n)), the sum of *any* range is a single subtraction. Without it, each range sum is a loop: O(n) per query, O(n · q) for q queries.

The same idea works for anything you can "undo": sums (undo by subtracting), XOR (undo by XOR-ing again), counts of a property, and products when there are no zeros.

## Intuition

Precompute running totals once, then answer any range question by subtraction.

```text
nums    =    3   1   4   1   5
prefix  = 0  3   4   8   9  14       prefix[i] = sum of nums[0..i-1]
sum(1..3) = prefix[4] − prefix[1] = 9 − 3 = 6   (1 + 4 + 1)
```

Using a leading 0 (length n+1) removes every special case for ranges starting at index 0.

```python
def build(nums):
    prefix = [0] * (len(nums) + 1)
    for i, x in enumerate(nums):
        prefix[i + 1] = prefix[i] + x
    return prefix

def range_sum(prefix, l, r):           # inclusive l..r
    return prefix[r + 1] - prefix[l]
```

```cpp
vector<long long> build(const vector<int>& nums) {
    vector<long long> prefix(nums.size() + 1, 0);
    for (size_t i = 0; i < nums.size(); ++i) prefix[i + 1] = prefix[i] + nums[i];
    return prefix;
}
// sum of nums[l..r] = prefix[r + 1] - prefix[l]
```

```java
long[] build(int[] nums) {
    long[] prefix = new long[nums.length + 1];
    for (int i = 0; i < nums.length; i++) prefix[i + 1] = prefix[i] + nums[i];
    return prefix;
}
// sum of nums[l..r] = prefix[r + 1] - prefix[l]
```

### Simple uses

- **Range Sum Query (immutable)**: build once, answer each query in O(1).
- **Pivot / equilibrium index**: the index where the left sum equals the right sum. With `total`, the right sum is `total − left − nums[i]`.
- **Running count of a property**: prefix count of vowels, of 1s, or of elements above a threshold. "How many vowels in s[l..r]?" is a subtraction.
- **Prefix XOR**: XOR of `a[l..r]` = `px[r+1] ^ px[l]`, because XOR is its own inverse.

## Prefix sum + hash map: counting subarrays

A subarray `(j, i]` sums to k exactly when `prefix[i] − prefix[j] = k`, i.e. `prefix[j] = prefix[i] − k`. Count earlier prefixes with that value as you scan. This works with **negative numbers**, where sliding windows fail.

```python
from collections import defaultdict

def subarray_sum(nums, k):
    count = defaultdict(int)
    count[0] = 1            # the empty prefix
    running = ans = 0
    for x in nums:
        running += x
        ans += count[running - k]
        count[running] += 1
    return ans
```

```cpp
int subarraySum(vector<int>& nums, int k) {
    unordered_map<long long, int> count{{0, 1}};
    long long running = 0; int ans = 0;
    for (int x : nums) {
        running += x;
        auto it = count.find(running - k);
        if (it != count.end()) ans += it->second;
        ++count[running];
    }
    return ans;
}
```

```java
int subarraySum(int[] nums, int k) {
    Map<Integer, Integer> count = new HashMap<>();
    count.put(0, 1);
    int running = 0, ans = 0;
    for (int x : nums) {
        running += x;
        ans += count.getOrDefault(running - k, 0);
        count.merge(running, 1, Integer::sum);
    }
    return ans;
}
```

Trace on `nums = [1, 2, 3]`, k = 3:

```text
x   running   look for running−k   count before update        ans
1   1         −2 → 0                {0:1}                      0
2   3          0 → 1                {0:1, 1:1}                 1   ([1,2])
3   6          3 → 1                {0:1, 1:1, 3:1}            2   ([3])
```

### Variations

- **Divisible by k**: store `prefix mod k` (normalise negatives: `((p % k) + k) % k`).
- **Equal 0s and 1s**: treat 0 as −1; equal counts ⇔ repeated prefix.
- **Longest** instead of count: store the *first* index of each prefix value.

```python
def find_max_length(nums):              # longest subarray with equal 0s and 1s
    first = {0: -1}                     # prefix value → first index it appeared
    running = best = 0
    for i, x in enumerate(nums):
        running += 1 if x == 1 else -1
        if running in first:
            best = max(best, i - first[running])
        else:
            first[running] = i
    return best
```

- **Continuous Subarray Sum (length ≥ 2, multiple of k)**: store the first index of each `prefix mod k`; a repeat at distance ≥ 2 is an answer.
- **Count of nice subarrays (exactly k odd numbers)**: map each number to 1 if odd, else 0, and it becomes "subarrays summing to k".

## 2D prefix sums

```text
P[r+1][c+1] = grid[r][c] + P[r][c+1] + P[r+1][c] − P[r][c]
sum(r1..r2, c1..c2) = P[r2+1][c2+1] − P[r1][c2+1] − P[r2+1][c1] + P[r1][c1]
```

The formula is inclusion–exclusion: take the big rectangle, subtract the strip above and the strip to the left, then add back the corner you subtracted twice.

```python
def build_2d(grid):
    R, C = len(grid), len(grid[0])
    P = [[0] * (C + 1) for _ in range(R + 1)]
    for r in range(R):
        for c in range(C):
            P[r + 1][c + 1] = grid[r][c] + P[r][c + 1] + P[r + 1][c] - P[r][c]
    return P
```

Range Sum Query 2D, Matrix Block Sum and "count submatrices with sum k" (fix two rows, then run the 1D hash-map trick on column sums: O(R² · C)) all build on this.

## Difference arrays: range updates

To add v to every element in `[l, r]` many times, write `diff[l] += v` and `diff[r+1] −= v`, then prefix-sum once. Each update is O(1); reconstruction is O(n). (Corporate Flight Bookings, Car Pooling.)

```python
def apply_updates(n, updates):          # updates: (l, r, v), inclusive
    diff = [0] * (n + 1)
    for l, r, v in updates:
        diff[l] += v
        diff[r + 1] -= v
    out, running = [], 0
    for i in range(n):
        running += diff[i]
        out.append(running)
    return out
```

A small example with two updates:

```text
n = 5, add 2 to [1..3], add 3 to [2..4]
diff  = [0, 2, 3, 0, −2, −3]
out   = [0, 2, 5, 5, 3]
```

Difference arrays are the "inverse" of prefix sums: prefix sums turn point values into range answers; difference arrays turn range updates into point updates. Car Pooling is exactly this: add passengers at pickup, remove them at drop-off, and check the running total never exceeds capacity.

## Complexity

O(n) build, O(1) per query; the hash-map variants are O(n) time and O(n) space. 2D: O(R·C) build, O(1) per query.

## Going deeper

- **When the array changes.** Prefix sums are for static data: one update forces an O(n) rebuild. If you need both point updates and range queries, use a **Fenwick tree** (binary indexed tree) or a **segment tree**: O(log n) for each.
- **Prefix sums of prefix sums** answer "sum of all subarray sums" style questions and appear in Sum of Total Strength of Wizards.
- **Prefix min/max** (not invertible, so no subtraction) still answer "best value to the left of i", used in Best Time to Buy and Sell Stock and Trapping Rain Water.
- **Modular arithmetic.** In "divisible by k" problems, two prefixes with the same remainder bracket a subarray whose sum is a multiple of k (pigeonhole principle).

## In depth: prefix sums as a general tool

### The identity behind everything

With `P[0] = 0` and `P[i + 1] = P[i] + a[i]`, the sum of `a[l..r]` is `P[r + 1] − P[l]`. Any problem about a **range aggregate** that's invertible (sum, XOR, count) becomes a problem about **pairs of prefixes**.

### Counting with a hash map

"How many subarrays sum to k?" becomes "for each j, how many earlier prefixes equal `P[j] − k`?"

```python
def subarray_sum(nums, k):
    seen = {0: 1}                # the empty prefix
    total = run = 0
    for x in nums:
        run += x
        total += seen.get(run - k, 0)
        seen[run] = seen.get(run, 0) + 1
    return total
```

Variations change what you store:

- **Divisible by k**: store `run % k` (Subarray Sums Divisible by K, Continuous Subarray Sum).
- **Longest**: store the *first* index of each prefix value.
- **Equal 0s and 1s**: map 0 → −1, then look for equal prefixes (Contiguous Array).
- **XOR**: XOR has an inverse (itself), so "subarray XOR equals k" works the same way.

### Difference arrays: the inverse operation

To add v to every element of `a[l..r]` many times, record `D[l] += v`, `D[r + 1] −= v`, and take one prefix sum at the end. Range updates become O(1) each. Car Pooling, Corporate Flight Bookings and Range Addition are this exact trick; 2D difference arrays mark four corners.

### 2D prefix sums

`S[r + 1][c + 1] = grid[r][c] + S[r][c + 1] + S[r + 1][c] − S[r][c]` (inclusion–exclusion). A rectangle's sum takes four lookups. Max Sum of Rectangle No Larger Than K fixes two rows, compresses to 1D, and uses a sorted structure of prefixes.

### When prefix sums aren't enough

- If values change between queries, use a **Fenwick tree** (point update, prefix query, both O(log n)) or a **segment tree** (any associative range operation, range updates with lazy propagation).
- Min and max aren't invertible, so prefixes can't answer range-min queries; use a **sparse table** (O(1) query after O(n log n) build, static data) or a segment tree.

```python
class Fenwick:
    def __init__(self, n):
        self.t = [0] * (n + 1)
    def add(self, i, v):              # 0-based index
        i += 1
        while i < len(self.t):
            self.t[i] += v
            i += i & -i
    def prefix(self, i):              # sum of a[0..i-1]
        s = 0
        while i:
            s += self.t[i]
            i -= i & -i
        return s
```

### Problem ladder

Foundation: Running Sum, Find Pivot Index, Range Sum Query – Immutable. Core: Subarray Sum Equals K, Product of Array Except Self, Contiguous Array, Subarray Sums Divisible by K, Continuous Subarray Sum, Car Pooling, Range Sum Query 2D. Advanced: Range Sum Query – Mutable (Fenwick), Count of Range Sum, Number of Submatrices That Sum to Target, Count of Smaller Numbers After Self, Max Sum of Rectangle No Larger Than K.

## Common mistakes

- Forgetting `count[0] = 1`, missing subarrays that start at index 0.
- Updating the map *before* querying it (counts zero-length subarrays when k = 0).
- Integer overflow on long prefix sums — use 64-bit.
- Mixing up inclusive and exclusive ends: with a leading 0, `sum(l..r) = P[r+1] − P[l]`.
- Forgetting the `diff[r + 1]` slot, so the array needs length n + 1.

## Interview tips

- When you see "sum of a range" asked many times, say "prefix sums: O(n) build, O(1) per query".
- When a sliding window fails because of negatives, say so and switch to prefix + hash map.
- Draw the trace table for a three-element example: it catches off-by-one errors immediately.

## Recap

- Range sum = difference of two prefixes.
- "Count subarrays with property" + negatives → prefix + hash map.
- Longest instead of count → remember the first index of each prefix value.
- Difference arrays turn range updates into point updates.
- Data that changes → Fenwick or segment tree.
