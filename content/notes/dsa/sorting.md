## Why sorting shows up everywhere

Sorting is rarely the final answer, but it is often the first step: it enables two pointers, binary search, greedy interval choices and duplicate skipping. Know the trade-offs so you can justify a library sort — and implement merge or quick sort if asked.

## The algorithms you should know

| Algorithm | Best | Average | Worst | Space | Stable |
|---|---|---|---|---|---|
| Insertion sort | O(n) | O(n²) | O(n²) | O(1) | yes |
| Merge sort | O(n log n) | O(n log n) | O(n log n) | O(n) | yes |
| Quick sort | O(n log n) | O(n log n) | O(n²) | O(log n) stack | no |
| Heap sort | O(n log n) | O(n log n) | O(n log n) | O(1) | no |
| Counting sort | O(n + k) | O(n + k) | O(n + k) | O(k) | yes |

**Stability** means equal keys keep their original relative order. It matters when you sort by one key after another (e.g., by name, then stably by grade).

Language defaults: Python's `sorted` is Timsort (stable); Java's `Arrays.sort` on objects is stable (Timsort), on primitives it is dual-pivot quicksort; C++ `std::sort` is introsort (not stable — use `std::stable_sort`).

## Merge sort

Split in half, sort each half, merge two sorted lists.

```python
def merge_sort(a):
    if len(a) <= 1:
        return a
    mid = len(a) // 2
    left, right = merge_sort(a[:mid]), merge_sort(a[mid:])
    out, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:      # <= keeps it stable
            out.append(left[i]); i += 1
        else:
            out.append(right[j]); j += 1
    return out + left[i:] + right[j:]
```

The merge step is where counting tricks live: Reverse Pairs and Count of Smaller Numbers After Self count cross-half relationships *before* merging.

## Quick sort and partitioning

Pick a pivot, partition into `< pivot`, `= pivot`, `> pivot`, recurse. Randomise the pivot to make the O(n²) case vanishingly unlikely. **Quickselect** reuses partitioning to find the kth element in O(n) average.

**Dutch National Flag** (Sort Colors) is a three-way partition in one pass:

```text
[ 0 0 | 1 1 | ? ? ? | 2 2 ]
       low   mid    high
mid sees 0 → swap with low, low++, mid++
mid sees 1 → mid++
mid sees 2 → swap with high, high--   (don't advance mid)
```

## Custom comparators

Sort by a derived key, or define an order between two elements. Largest Number: put `a` before `b` if `a + b > b + a` as strings.

```python
from functools import cmp_to_key
nums_s = sorted(map(str, nums), key=cmp_to_key(lambda a, b: -1 if a + b > b + a else 1))
```

```java
Arrays.sort(strs, (a, b) -> (b + a).compareTo(a + b));
```

A comparator must be **consistent** (transitive, antisymmetric) or sorting may throw or misbehave.

## Non-comparison sorts

When keys are small integers, counting sort beats Ω(n log n). Bucket sort spreads values into ranges (Maximum Gap). Radix sort applies counting sort digit by digit.

## Common mistakes

- Using `<` instead of `<=` in merge and losing stability.
- Integer overflow in comparators written as `a − b` (Java) — use `Integer.compare`.
- Forgetting quick sort's worst case on sorted input with a fixed pivot.

## Interview tips

- "I'll sort first — O(n log n) — which lets me use two pointers." Say the cost out loud.
- If n is huge but the value range is small, mention counting sort.
- For "top k", compare sorting O(n log n) vs. heap O(n log k) vs. quickselect O(n) average.

## Recap

- Merge sort: stable, guaranteed O(n log n), O(n) extra.
- Quick sort: fast in practice, randomise the pivot; quickselect for kth element.
- Comparators define order; keep them consistent.
