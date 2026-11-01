## Intuition

Some problems ask for the **minimum value that works** or the **maximum value that works** — and checking whether a given value works is easy, even if finding it directly is hard. If feasibility is monotonic (once a capacity works, every larger capacity works), binary search the answer itself.

Phrases that should trigger this pattern:

- "minimise the **maximum** …" (Split Array Largest Sum, Book Allocation)
- "maximise the **minimum** …" (Aggressive Cows / Magnetic Force)
- "smallest speed / capacity / divisor such that …" (Koko, Ship Packages)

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

### Maximise the minimum

For "largest minimum gap", feasibility flips direction (small gaps are easy). Search for the **last true**: if `feasible(mid)` then `lo = mid` (round mid **up**), else `hi = mid − 1`.

## Complexity

O(n · log R), where R = hi − lo. For R up to 10⁹ that's about 30 feasibility checks.

## Common mistakes

- Wrong lower bound (e.g., capacity 0 when a single package can't be split).
- Non-monotonic feasibility — double-check with a small example.
- Overflow when summing counts or products inside `feasible`.

## Interview tips

- Say "the answer lies between X and Y and feasibility is monotonic, so I can binary search it" — that sentence alone earns credit.
- Write `feasible` as its own function; it's easier to test.

## Recap

- Monotonic feasibility + easy check → binary search the answer.
- Min-max → first true; max-min → last true.
