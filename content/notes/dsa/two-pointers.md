## Intuition

Two pointers replace a nested loop when the data has **order** you can exploit. Each pointer move discards a whole set of candidates at once, so total work becomes O(n) instead of O(n²).

There are two shapes:

```text
Converging:        L →            ← R        (sorted arrays, palindromes, pair sums)
Same direction:    slow →  fast →            (in-place filtering, partitioning)
```

## Converging pointers

For a sorted array and a target pair sum:

- sum < target → only moving **L right** can increase it.
- sum > target → only moving **R left** can decrease it.

Every move is safe: the discarded pairs can't be the answer.

```python
def two_sum_sorted(a, target):
    l, r = 0, len(a) - 1
    while l < r:
        s = a[l] + a[r]
        if s == target:
            return [l + 1, r + 1]
        if s < target:
            l += 1
        else:
            r -= 1
```

```cpp
vector<int> twoSum(vector<int>& a, int target) {
    int l = 0, r = (int)a.size() - 1;
    while (l < r) {
        int s = a[l] + a[r];
        if (s == target) return {l + 1, r + 1};
        if (s < target) ++l; else --r;
    }
    return {};
}
```

```java
int[] twoSum(int[] a, int target) {
    int l = 0, r = a.length - 1;
    while (l < r) {
        int s = a[l] + a[r];
        if (s == target) return new int[]{l + 1, r + 1};
        if (s < target) l++; else r--;
    }
    return new int[0];
}
```

### 3Sum — reduce to 2Sum

Sort, fix `i`, run converging pointers on `i+1..n−1` for `−a[i]`. Skip duplicates at **both** levels:

```python
nums.sort()
for i in range(len(nums)):
    if i and nums[i] == nums[i - 1]:
        continue
    l, r = i + 1, len(nums) - 1
    while l < r:
        s = nums[i] + nums[l] + nums[r]
        if s < 0: l += 1
        elif s > 0: r -= 1
        else:
            res.append([nums[i], nums[l], nums[r]])
            l += 1
            while l < r and nums[l] == nums[l - 1]:
                l += 1
```

### Container With Most Water — the greedy proof

Area = (r − l) × min(h[l], h[r]). If h[l] < h[r], any pair (l, r′) with r′ < r has smaller width and height ≤ h[l], so it can't beat the current area. Discard l by moving it.

### Trapping Rain Water

Water above i = min(maxLeft, maxRight) − h[i]. Move the side whose running max is smaller — that side's bound is already final.

## Same-direction pointers

`slow` marks where the next kept element goes; `fast` scans. Remove Duplicates, Move Zeroes, and partition steps all share it.

## When two pointers fail

If moving a pointer doesn't monotonically change the quantity (e.g., subarray sums with **negative** numbers), you can't safely discard candidates. Switch to prefix sums + hash map.

## Complexity

- Converging scan: O(n) time, O(1) space.
- k-Sum: O(n^(k−1)) after an O(n log n) sort.

## Common mistakes

- Forgetting to sort first (or sorting when indices must be preserved).
- Duplicate triplets from not skipping equal values after a match.
- `while l <= r` when a pair needs two distinct elements.

## Interview tips

- Say *why* each pointer move is safe — interviewers listen for the invariant.
- If the original indices are required, sort pairs of (value, index).

## Recap

- Sorted order lets each move discard many candidates.
- Converging for pairs/palindromes; same-direction for in-place filtering.
- No monotonicity → no two pointers.
