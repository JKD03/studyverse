## The basics

Ordinary binary search looks for a position in a sorted array. **Binary search on the answer** looks for a *value*: the smallest speed, capacity, time or distance that satisfies the problem. There's no array to search; instead, there's a range of candidate answers (say 1 to 10⁹) and a function that tells you whether a candidate works.

A real-world version: what's the smallest shoe size that fits? If size 8 fits, every bigger size fits too; if size 6 doesn't fit, no smaller size does. You don't need to try every size: try the middle and halve the range.

## Intuition

Some problems ask for the **minimum value that works** or the **maximum value that works** — and checking whether a given value works is easy, even if finding it directly is hard. If feasibility is monotonic (once a capacity works, every larger capacity works), binary search the answer itself.

Phrases that should trigger this pattern:

- "minimise the **maximum** …" (Split Array Largest Sum, Book Allocation)
- "maximise the **minimum** …" (Aggressive Cows / Magnetic Force)
- "smallest speed / capacity / divisor such that …" (Koko, Ship Packages)
- "minimum number of days / time to finish …" (Minimum Days to Make Bouquets, Minimum Time to Complete Trips)

```text
capacity:    10 11 12 13 14 15 16 …
feasible?     F  F  F  T  T  T  T     ← answer = first T
```

## The recipe

1. Define `feasible(x)` and prove it's monotonic.
2. Choose bounds: `lo` = smallest possibly valid value, `hi` = a value that is certainly valid.
3. Binary search for the first feasible x.
4. Implement `feasible` greedily in O(n).

```python
def ship_within_days(weights, days):
    def feasible(cap):
        used, load = 1, 0
        for w in weights:
            if load + w > cap:
                used += 1
                load = 0
            load += w
        return used <= days

    lo, hi = max(weights), sum(weights)
    while lo < hi:
        mid = (lo + hi) // 2
        if feasible(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo
```

```cpp
int shipWithinDays(vector<int>& w, int days) {
    auto feasible = [&](int cap) {
        int used = 1, load = 0;
        for (int x : w) {
            if (load + x > cap) { ++used; load = 0; }
            load += x;
        }
        return used <= days;
    };
    int lo = *max_element(w.begin(), w.end());
    int hi = accumulate(w.begin(), w.end(), 0);
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (feasible(mid)) hi = mid; else lo = mid + 1;
    }
    return lo;
}
```

```java
int shipWithinDays(int[] w, int days) {
    int lo = 0, hi = 0;
    for (int x : w) { lo = Math.max(lo, x); hi += x; }
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        int used = 1, load = 0;
        for (int x : w) {
            if (load + x > mid) { used++; load = 0; }
            load += x;
        }
        if (used <= days) hi = mid; else lo = mid + 1;
    }
    return lo;
}
```

### Why the bounds are what they are

- `lo = max(weights)`: a ship smaller than the heaviest package can never carry it, so nothing below that can work.
- `hi = sum(weights)`: a ship that big carries everything in one day, so it certainly works.

Good bounds make the search correct (the answer must be inside them) and keep it short.

### Why the greedy check is right

For a fixed capacity, loading each day as full as possible before starting a new day uses the fewest days. Starting a new day early can only push packages later, never earlier. That's the kind of one-line argument an interviewer wants to hear for `feasible`.

## Worked example: Koko Eating Bananas

Piles `[3, 6, 7, 11]`, 8 hours. Koko eats at speed k bananas/hour, one pile at a time; a pile of p takes `ceil(p / k)` hours. Find the smallest k that finishes in time.

```python
def min_eating_speed(piles, h):
    def hours(k):
        return sum((p + k - 1) // k for p in piles)   # integer ceil
    lo, hi = 1, max(piles)
    while lo < hi:
        mid = (lo + hi) // 2
        if hours(mid) <= h: hi = mid
        else: lo = mid + 1
    return lo
```

How the hours change as the speed grows:

```text
k:      1   2   3   4   5   6 …  11
hours: 27  15  10   8   8   6 …   4
ok?     F   F   F   T   T   T …   T    → 4
```

Faster speed never needs *more* hours, so feasibility is monotonic.

### Maximise the minimum

For "largest minimum gap", feasibility flips direction (small gaps are easy). Search for the **last true**: if `feasible(mid)` then `lo = mid` (round mid **up**), else `hi = mid − 1`.

```python
def max_min_distance(positions, m):        # place m balls, maximise the closest pair's gap
    positions.sort()
    def feasible(gap):
        count, last = 1, positions[0]
        for p in positions[1:]:
            if p - last >= gap:            # greedily place at the first allowed spot
                count += 1
                last = p
        return count >= m
    lo, hi = 1, positions[-1] - positions[0]
    while lo < hi:
        mid = (lo + hi + 1) // 2           # round up, because we set lo = mid
        if feasible(mid): lo = mid
        else: hi = mid - 1
    return lo
```

Rounding `mid` up matters: with `lo = 4, hi = 5`, a rounded-down `mid = 4` and `lo = mid` would loop forever.

## Split Array Largest Sum (minimise the maximum)

Split `nums` into k contiguous parts and minimise the largest part's sum. The check: "can I split into ≤ k parts, each with sum ≤ S?" is the ship-packages greedy again, with `lo = max(nums)` and `hi = sum(nums)`. Book Allocation and Painter's Partition are the same problem in different clothes.

## Recognising monotonic feasibility

Ask: "if x works, does x + 1 obviously work too?" (or x − 1, for max-min problems). Typical reasons:

- A bigger capacity/speed/time can do everything a smaller one can.
- A smaller required gap is easier to satisfy than a bigger one.
- More days give more flowers to choose from.

If the answer to that question is "not necessarily", binary search on the answer doesn't apply.

## Complexity

O(n · log R), where R = hi − lo. For R up to 10⁹ that's about 30 feasibility checks.

If the answer space is sorted pairs or the kth smallest of some implicit table (Kth Smallest Number in a Multiplication Table, Kth Smallest Pair Distance), the check becomes "how many candidates are ≤ x?", counted in O(n) or O(n log n), and the same search applies.

## Going deeper

- **Real-valued answers.** For a continuous answer (minimise the maximum distance to a gas station), iterate a fixed number of times or until `hi − lo < 1e-6`.
- **Combine with other techniques.** The feasibility check can be BFS (smallest effort path in a grid, smallest time to swim), union-find, or a sliding window. The binary search is just the outer loop.
- **Parametric search.** In theory, any optimisation problem with a monotonic decision version can be solved this way; the decision version is often much easier to reason about.
- **Watch the check's cost.** If `feasible` is O(n log n) and R is 10¹⁸, you do about 60 checks; fine. If `feasible` is O(n²), the total may not pass.

## Common mistakes

- Wrong lower bound (e.g., capacity 0 when a single package can't be split).
- Non-monotonic feasibility — double-check with a small example.
- Overflow when summing counts or products inside `feasible`.
- Rounding `mid` down while writing `lo = mid` (infinite loop in max-min searches).
- Using floating-point `ceil(p / k)` and getting precision errors; use `(p + k − 1) // k`.

## Interview tips

- Say "the answer lies between X and Y and feasibility is monotonic, so I can binary search it" — that sentence alone earns credit.
- Write `feasible` as its own function; it's easier to test.
- Justify the greedy inside `feasible` in one sentence.

## Recap

- Monotonic feasibility + easy check → binary search the answer.
- Min-max → first true; max-min → last true (round mid up).
- Bounds: smallest possibly valid and certainly valid values.
- Cost: O(check × log range).
