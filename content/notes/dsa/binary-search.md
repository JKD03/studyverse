## Where does a missing score belong?

A sorted scoreboard reads 10, 20, 40, 60, 80. Where should 35 go? Seeing 40 in the middle rules out every slot after it. Seeing 20 rules out every slot before or at 20.

Keep the range of possible answers and halve it with each comparison. Looking for the first score at least 35 also handles a score that is absent.

## The basics

Looking for a word in a dictionary, you don't read every page: you open the middle, see whether your word comes before or after, and throw away half the book. Repeat, and a 1 000-page dictionary takes about 10 steps. That's binary search.

On a sorted array of n elements, each comparison halves the range, so the search takes about log₂ n steps: 20 comparisons for a million elements, 30 for a billion. Linear search would need up to n.

The classic version: is `target` in the sorted array `a`?

```python
def binary_search(a, target):
    lo, hi = 0, len(a) - 1            # inclusive range
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid + 1              # target is to the right
        else:
            hi = mid - 1              # target is to the left
    return -1
```

Trace for target 7 in `[1, 3, 5, 7, 9, 11]`:

```text
lo=0 hi=5 mid=2 a[2]=5 < 7 → lo=3
lo=3 hi=5 mid=4 a[4]=9 > 7 → hi=3
lo=3 hi=3 mid=3 a[3]=7 → found at 3
```

That version answers "is it there?". Most interview problems ask a sharper question, "where does the boundary fall?", and that's what the rest of this page is about.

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

### Useful consequences of lower/upper bound

| Question | Answer |
|---|---|
| Is x present? | `i = lower_bound(x)`; check `i < n and a[i] == x` |
| How many copies of x? | `upper_bound(x) − lower_bound(x)` |
| How many elements < x? | `lower_bound(x)` |
| Where to insert x to keep order? | `lower_bound(x)` (Search Insert Position) |
| Largest element ≤ x (floor) | `a[upper_bound(x) − 1]` if that index ≥ 0 |
| Smallest element ≥ x (ceiling) | `a[lower_bound(x)]` if that index < n |

Every language ships these: Python `bisect.bisect_left` / `bisect_right`, C++ `std::lower_bound` / `std::upper_bound`, Java `Collections.binarySearch` / `Arrays.binarySearch` (which return a negative insertion point when the key is missing, so read the docs) and `TreeMap.floorKey` / `ceilingKey`.

## Classic variations

**Rotated sorted array.** At any mid, one half is sorted. If the target lies within that sorted half's range, search there; otherwise search the other half.

```python
def search_rotated(a, target):
    lo, hi = 0, len(a) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[lo] <= a[mid]:                       # left half sorted
            if a[lo] <= target < a[mid]: hi = mid - 1
            else: lo = mid + 1
        else:                                     # right half sorted
            if a[mid] < target <= a[hi]: lo = mid + 1
            else: hi = mid - 1
    return -1
```

**Minimum of rotated array.** Compare with the right end: `a[mid] > a[hi]` ⇒ minimum is right of mid.

```python
def find_min(a):
    lo, hi = 0, len(a) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] > a[hi]: lo = mid + 1
        else: hi = mid
    return a[lo]
```

With duplicates (`[2, 2, 2, 0, 2]`), when `a[mid] == a[hi]` you can't tell which side holds the minimum, so shrink with `hi -= 1`. The worst case becomes O(n).

**Peak element.** If `a[mid] < a[mid+1]` you're on an upward slope — a peak exists to the right.

**2D matrix (rows sorted and each row starts after the previous ends).** Treat it as one array: `row = idx // cols`, `col = idx % cols`.

**Matrix sorted by rows and columns separately** (Search a 2D Matrix II) is *not* one sorted array. Start at the top-right corner: if the value is too big move left, if too small move down. That's O(rows + cols).

**Median of two sorted arrays.** Binary search a cut in the shorter array so that every element on the left of both cuts ≤ every element on the right — O(log min(m, n)).

**Unknown size / infinite array.** Double `hi` (1, 2, 4, 8, …) until `a[hi] ≥ target`, then binary search inside: O(log p) where p is the answer's position. This is called exponential (or galloping) search.

**Real numbers.** For a continuous answer (square root to 6 decimals), loop a fixed number of times (say 100) instead of `while lo < hi`, since floating-point ranges never become exactly empty.

```python
def sqrt_real(x):
    lo, hi = 0.0, max(1.0, x)
    for _ in range(100):
        mid = (lo + hi) / 2
        if mid * mid < x: lo = mid
        else: hi = mid
    return lo
```

## Proving a binary search correct

Write down three things before coding:

1. **The predicate** `ok(i)` and why it's monotonic (F…F T…T).
2. **The invariant**: the answer always lies in `[lo, hi]` (or `[lo, hi)`).
3. **Progress**: every iteration strictly shrinks the range. With `mid` rounded down, `hi = mid` and `lo = mid + 1` always shrink it; `lo = mid` would not when `hi = lo + 1`.

If you can say those three sentences, the code is correct.

## Complexity

O(log n) time, O(1) space. The recursive version uses O(log n) stack.

## Going deeper

- **Binary search on the answer** (next topic) applies the same template to a range of *candidate answers* instead of array indices.
- **Ternary search** finds the maximum of a unimodal function (increases then decreases) by comparing two interior points. On integers, comparing `f(mid)` with `f(mid + 1)` (the peak-element trick) is simpler and equally fast.
- **Fractional cascading** and **binary lifting** generalise "halve the search space" to multiple lists and to trees (lowest common ancestor in O(log n)).
- **Branch-free and cache-friendly layouts** (Eytzinger order) speed up binary search on huge arrays in practice; worth knowing, never needed in interviews.

## In depth: one template for every binary search

### Think in predicates, not targets

Every binary search finds the boundary of a monotonic predicate: false, false, …, true, true. Write the predicate first, then use one template:

```python
def first_true(lo, hi, ok):
    """Smallest x in [lo, hi] with ok(x); returns hi + 1 if none."""
    hi += 1
    while lo < hi:
        mid = (lo + hi) // 2
        if ok(mid):
            hi = mid          # mid might be the answer; keep it
        else:
            lo = mid + 1      # mid is definitely not
    return lo
```

- Lower bound (first ≥ x): `ok = lambda i: a[i] >= x`.
- Upper bound (first > x): `ok = lambda i: a[i] > x`.
- Last ≤ x: `first_true(... a[i] > x) − 1`.

The loop invariant is: the answer is always in `[lo, hi]`, and the range shrinks every step. When you write `lo = mid` instead, round mid *up* or you'll loop forever on two elements.

### Rotated and partially sorted arrays

In a rotated sorted array, at least one half around `mid` is sorted. Decide which (compare `a[lo]` with `a[mid]`), check whether the target lies in that sorted half, and discard the other. With duplicates (`a[lo] == a[mid] == a[hi]`) you can't tell, so shrink both ends by one; the worst case becomes O(n).

### Binary search on structure you can't see

- **Peak element**: compare `a[mid]` with `a[mid + 1]`; move toward the larger neighbour, which must lead to a peak.
- **Matrix as one array**: index `mid` maps to `(mid // C, mid % C)`.
- **Median of two sorted arrays**: binary search the partition of the shorter array so both left halves together hold half the elements and every left value ≤ every right value. O(log min(m, n)).
- **Answer space** (minimum speed, maximum distance): see the search-on-answer notes.

### Floating point and real answers

For real-valued answers, loop a fixed number of times (100 iterations of halving is plenty) instead of comparing with an epsilon, and choose `lo`/`hi` from the problem's bounds.

### Bugs that interviewers watch for

- Overflow in `(lo + hi) / 2` in fixed-width languages; use `lo + (hi − lo) / 2`.
- Mixing inclusive `hi` with `while lo < hi`, so the last candidate is never checked.
- Returning `lo` without checking it's in range and actually satisfies the condition.

### Problem ladder

Foundation: Binary Search, Search Insert Position, First Bad Version, Sqrt(x). Core: Find First and Last Position, Search in Rotated Sorted Array, Find Minimum in Rotated Sorted Array, Find Peak Element, Search a 2D Matrix, Time Based Key-Value Store, Single Element in a Sorted Array. Advanced: Median of Two Sorted Arrays, Search in Rotated Sorted Array II, Find Minimum in Rotated Sorted Array II, Find K Closest Elements, Count of Smaller Numbers After Self (binary search + BIT).

## Common mistakes

- `(lo + hi) / 2` overflow in fixed-width integer languages.
- Infinite loops from `lo = mid` with `mid` rounding down. If you must write `lo = mid`, round mid **up**.
- Mixing inclusive `[lo, hi]` and half-open `[lo, hi)` styles in one function.
- Returning `lo` without checking it's in range and actually equals the target.
- Using binary search on unsorted data, or on data sorted by a different key.

## Interview tips

- State the predicate in words ("first index where the value is ≥ target") before coding.
- Test on arrays of length 0, 1 and 2 — that's where off-by-ones hide.
- Pick one template (half-open first-true is a good default) and use it everywhere; consistency beats cleverness.

## Recap

- Binary search finds the boundary of a monotonic predicate.
- Memorise one template (first true on `[lo, hi)`) and adapt `ok`.
- lower_bound / upper_bound answer counts, floors, ceilings and insert positions.
- Rotated arrays: one half is always sorted.
- Invariant + progress = correctness.
