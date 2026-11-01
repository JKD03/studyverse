## Intuition

Precompute running totals once, then answer any range question by subtraction.

```text
nums    =    3   1   4   1   5
prefix  = 0  3   4   8   9  14       prefix[i] = sum of nums[0..i-1]
sum(1..3) = prefix[4] − prefix[1] = 9 − 3 = 6   (1 + 4 + 1)
```

Using a leading 0 (length n+1) removes every special case for ranges starting at index 0.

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

### Variations

- **Divisible by k**: store `prefix mod k` (normalise negatives: `((p % k) + k) % k`).
- **Equal 0s and 1s**: treat 0 as −1; equal counts ⇔ repeated prefix.
- **Longest** instead of count: store the *first* index of each prefix value.

## 2D prefix sums

```text
P[r+1][c+1] = grid[r][c] + P[r][c+1] + P[r+1][c] − P[r][c]
sum(r1..r2, c1..c2) = P[r2+1][c2+1] − P[r1][c2+1] − P[r2+1][c1] + P[r1][c1]
```

## Difference arrays: range updates

To add v to every element in `[l, r]` many times, write `diff[l] += v` and `diff[r+1] −= v`, then prefix-sum once. Each update is O(1); reconstruction is O(n). (Corporate Flight Bookings, Car Pooling.)

## Complexity

O(n) build, O(1) per query; the hash-map variants are O(n) time and O(n) space.

## Common mistakes

- Forgetting `count[0] = 1`, missing subarrays that start at index 0.
- Updating the map *before* querying it (counts zero-length subarrays when k = 0).
- Integer overflow on long prefix sums — use 64-bit.

## Recap

- Range sum = difference of two prefixes.
- "Count subarrays with property" + negatives → prefix + hash map.
- Difference arrays turn range updates into point updates.
