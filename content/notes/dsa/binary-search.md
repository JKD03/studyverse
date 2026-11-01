## Intuition

Binary search finds the boundary of a **monotonic predicate**: a function that is false for a prefix and true for the rest (or vice versa). Sorted arrays are the obvious case, but rotated arrays, peaks and answer ranges are monotonic too.

```text
index:     0  1  2  3  4  5  6
a:         1  3  3  5  7  8  9
a[i] ≥ 5:  F  F  F  T  T  T  T     ← lower_bound(5) = 3
```

## One template to rule them all

Search the **first index where `ok(i)` is true** over a half-open range `[lo, hi)`:

```python
def first_true(lo, hi, ok):
    while lo < hi:
        mid = lo + (hi - lo) // 2
        if ok(mid):
            hi = mid          # mid might be the answer
        else:
            lo = mid + 1      # mid is definitely not
    return lo                 # hi if nothing is true
```

```cpp
int lowerBound(const vector<int>& a, int x) {
    int lo = 0, hi = (int)a.size();          // [lo, hi)
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] >= x) hi = mid; else lo = mid + 1;
    }
    return lo;
}
```

```java
int lowerBound(int[] a, int x) {
    int lo = 0, hi = a.length;               // [lo, hi)
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] >= x) hi = mid; else lo = mid + 1;
    }
    return lo;
}
```

- `lower_bound(x)` = first `a[i] ≥ x`; `upper_bound(x)` = first `a[i] > x`.
- First and last position of x = `[lower_bound(x), upper_bound(x) − 1]`.

The loop always terminates because the range shrinks every iteration, and the invariant "answer ∈ [lo, hi]" holds throughout.

## Classic variations

**Rotated sorted array.** At any mid, one half is sorted. If the target lies within that sorted half's range, search there; otherwise search the other half.

**Minimum of rotated array.** Compare with the right end: `a[mid] > a[hi]` ⇒ minimum is right of mid.

**Peak element.** If `a[mid] < a[mid+1]` you're on an upward slope — a peak exists to the right.

**2D matrix (rows sorted and each row starts after the previous ends).** Treat it as one array: `row = idx // cols`, `col = idx % cols`.

**Median of two sorted arrays.** Binary search a cut in the shorter array so that every element on the left of both cuts ≤ every element on the right — O(log min(m, n)).

## Complexity

O(log n) time, O(1) space.

## Common mistakes

- `(lo + hi) / 2` overflow in fixed-width integer languages.
- Infinite loops from `lo = mid` with `mid` rounding down. If you must write `lo = mid`, round mid **up**.
- Mixing inclusive `[lo, hi]` and half-open `[lo, hi)` styles in one function.

## Interview tips

- State the predicate in words ("first index where the value is ≥ target") before coding.
- Test on arrays of length 0, 1 and 2 — that's where off-by-ones hide.

## Recap

- Binary search finds the boundary of a monotonic predicate.
- Memorise one template (first true on `[lo, hi)`) and adapt `ok`.
- Rotated arrays: one half is always sorted.
