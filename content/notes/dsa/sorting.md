## Which two arrivals are closest together?

Buses arrive at minutes 31, 4, 19, 7. Comparing every pair works. Put them in time order and the gaps become 3, 12 and 12.

Two arrivals with another bus between them cannot beat both smaller gaps. Sorting turns an all-pairs question into a walk through neighbours.

## Why sorting shows up everywhere

Sorting is rarely the final answer, but it is often the first step: it enables two pointers, binary search, greedy interval choices and duplicate skipping. Know the trade-offs so you can justify a library sort — and implement merge or quick sort if asked.

## The basics

Sorting puts elements in order by a **key** (the number itself, a string, a field of an object) and a **comparison** (ascending, descending, or a custom rule). Two questions classify every sorting algorithm:

- **Comparison-based or not?** Comparison sorts only ask "is a before b?". They can't beat Ω(n log n) in the worst case. Non-comparison sorts (counting, radix, bucket) use the keys' structure and can be linear.
- **In place or not?** In-place sorts use O(1) or O(log n) extra memory; merge sort needs an O(n) buffer.

### The simple O(n²) sorts (know them, rarely use them)

| Sort | Idea | Useful because |
|---|---|---|
| Bubble | swap adjacent out-of-order pairs; the largest "bubbles" to the end each pass | teaching only; stop early if a pass makes no swaps |
| Selection | find the minimum of the unsorted part, swap it to the front | fewest swaps (n − 1) |
| Insertion | take the next element and slide it left into the sorted prefix | fast on small or nearly sorted input; used inside Timsort and introsort |

```python
def insertion_sort(a):
    for i in range(1, len(a)):
        x, j = a[i], i - 1
        while j >= 0 and a[j] > x:     # shift bigger elements right
            a[j + 1] = a[j]
            j -= 1
        a[j + 1] = x
```

On already sorted input the `while` never runs, so insertion sort is O(n): that's why real libraries switch to it for small chunks.

## The algorithms you should know

| Algorithm | Best | Average | Worst | Space | Stable |
|---|---|---|---|---|---|
| Insertion sort | O(n) | O(n²) | O(n²) | O(1) | yes |
| Merge sort | O(n log n) | O(n log n) | O(n log n) | O(n) | yes |
| Quick sort | O(n log n) | O(n log n) | O(n²) | O(log n) stack | no |
| Heap sort | O(n log n) | O(n log n) | O(n log n) | O(1) | no |
| Counting sort | O(n + k) | O(n + k) | O(n + k) | O(k) | yes |

**Stability** means equal keys keep their original relative order. It matters when you sort by one key after another (e.g., by name, then stably by grade).

```text
input (name, grade):  (Ana, B) (Ben, A) (Cy, B) (Di, A)
stable sort by grade: (Ben, A) (Di, A) (Ana, B) (Cy, B)   ← Ben still before Di
```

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

```cpp
void mergeSort(vector<int>& a, vector<int>& tmp, int lo, int hi) {  // sorts [lo, hi)
    if (hi - lo < 2) return;
    int mid = lo + (hi - lo) / 2;
    mergeSort(a, tmp, lo, mid);
    mergeSort(a, tmp, mid, hi);
    int i = lo, j = mid, k = lo;
    while (i < mid && j < hi) tmp[k++] = (a[i] <= a[j]) ? a[i++] : a[j++];
    while (i < mid) tmp[k++] = a[i++];
    while (j < hi) tmp[k++] = a[j++];
    for (int t = lo; t < hi; ++t) a[t] = tmp[t];
}
```

```java
void mergeSort(int[] a, int[] tmp, int lo, int hi) {  // sorts [lo, hi)
    if (hi - lo < 2) return;
    int mid = (lo + hi) >>> 1;
    mergeSort(a, tmp, lo, mid);
    mergeSort(a, tmp, mid, hi);
    int i = lo, j = mid, k = lo;
    while (i < mid && j < hi) tmp[k++] = (a[i] <= a[j]) ? a[i++] : a[j++];
    while (i < mid) tmp[k++] = a[i++];
    while (j < hi) tmp[k++] = a[j++];
    System.arraycopy(tmp, lo, a, lo, hi - lo);
}
```

Why O(n log n): the array is halved log n times, and each level of the recursion merges n elements in total.

```text
[38 27 43 3 9 82 10]
[38 27 43] [3 9 82 10]              split
[38] [27 43] [3 9] [82 10]
...
[27 38 43] [3 9 10 82]              merge
[3 9 10 27 38 43 82]
```

The merge step is where counting tricks live: Reverse Pairs and Count of Smaller Numbers After Self count cross-half relationships *before* merging.

**Counting inversions.** An inversion is a pair i < j with a[i] > a[j]. During the merge, when you take `right[j]` before the remaining `left[i..]`, every one of those `len(left) − i` elements forms an inversion with it. Add them up and you count all inversions in O(n log n).

Merge sort is also the natural sort for **linked lists** (no random access needed, O(1) extra space) and for **external sorting** of data too big for memory: sort chunks that fit, then k-way merge them with a heap.

## Quick sort and partitioning

Pick a pivot, partition into `< pivot`, `= pivot`, `> pivot`, recurse. Randomise the pivot to make the O(n²) case vanishingly unlikely. **Quickselect** reuses partitioning to find the kth element in O(n) average.

Lomuto partition (simple to write in an interview):

```python
import random

def quick_sort(a, lo=0, hi=None):
    if hi is None: hi = len(a) - 1
    if lo >= hi: return
    p = random.randint(lo, hi)
    a[p], a[hi] = a[hi], a[p]        # move a random pivot to the end
    pivot, store = a[hi], lo
    for i in range(lo, hi):
        if a[i] < pivot:
            a[i], a[store] = a[store], a[i]
            store += 1
    a[store], a[hi] = a[hi], a[store]  # pivot lands in its final place
    quick_sort(a, lo, store - 1)
    quick_sort(a, store + 1, hi)
```

After partitioning, the pivot is exactly where it belongs in sorted order. Quickselect recurses into only the side that contains index k, so the work is n + n/2 + n/4 + … ≈ 2n: O(n) on average.

Why it degrades: if the pivot is always the smallest element (a sorted array with "last element" as pivot), each partition removes only one element: n + (n−1) + … = O(n²). Many equal keys cause the same problem with a two-way partition, which is why three-way partitioning matters.

**Dutch National Flag** (Sort Colors) is a three-way partition in one pass:

```text
[ 0 0 | 1 1 | ? ? ? | 2 2 ]
       low   mid    high
mid sees 0 → swap with low, low++, mid++
mid sees 1 → mid++
mid sees 2 → swap with high, high--   (don't advance mid)
```

## Heap sort

Build a max-heap in O(n), then repeatedly swap the root (the maximum) to the end of the array and sift the new root down: O(n log n) worst case and O(1) extra space. It's rarely the fastest in practice (poor cache behaviour), but it's the guaranteed fallback inside introsort.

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

Multi-key sorts are the everyday case:

```python
people.sort(key=lambda p: (-p.score, p.name))     # score descending, then name ascending
```

```java
people.sort(Comparator.comparingInt((Person p) -> -p.score).thenComparing(p -> p.name));
```

```cpp
sort(people.begin(), people.end(), [](const Person& a, const Person& b) {
    if (a.score != b.score) return a.score > b.score;
    return a.name < b.name;          // must be a strict "less than": never return true for equal elements
});
```

## Non-comparison sorts

When keys are small integers, counting sort beats Ω(n log n). Bucket sort spreads values into ranges (Maximum Gap). Radix sort applies counting sort digit by digit.

```python
def counting_sort(a, max_value):
    count = [0] * (max_value + 1)
    for x in a:
        count[x] += 1
    out = []
    for v, c in enumerate(count):
        out.extend([v] * c)
    return out
```

Radix sort on d-digit numbers in base b costs O(d · (n + b)). It must use a **stable** sort for each digit, from the least significant digit up, so that ties keep the order established by earlier digits.

## Where sorting unlocks a pattern

| After sorting you can… | Example problems |
|---|---|
| use converging two pointers | 3Sum, Two Sum II, Boats to Save People |
| skip duplicates by comparing neighbours | Subsets II, Combination Sum II |
| sweep intervals by start time | Merge Intervals, Meeting Rooms |
| binary search | Search Insert Position, counting pairs below a threshold |
| make greedy choices | Assign Cookies, Non-overlapping Intervals |
| group equal items | Group Anagrams (sort each word) |

## Going deeper

- **Lower bound.** A comparison sort is a decision tree with at least n! leaves (one per ordering), so its height, the worst-case comparisons, is at least log₂(n!) ≈ n log n.
- **Timsort** finds already sorted runs, extends short runs with insertion sort, and merges runs with a stack-based policy. Real data is often partly sorted, so it's frequently close to O(n).
- **Introsort** starts with quick sort, switches to heap sort if the recursion gets too deep (avoiding O(n²)), and uses insertion sort for tiny ranges.
- **Partial sorting.** Need only the k smallest? `heapq.nsmallest`, `std::partial_sort` or quickselect + sorting k items avoid sorting everything.
- **Sorting objects is costly.** Comparing strings of length k costs O(k), so sorting n strings is O(n k log n).

## In depth: quicksort partitions and real-world sorts

### Lomuto vs Hoare

**Lomuto** keeps one boundary: everything left of `i` is < pivot.

```python
def lomuto(a, lo, hi):
    pivot, i = a[hi], lo
    for j in range(lo, hi):
        if a[j] < pivot:
            a[i], a[j] = a[j], a[i]
            i += 1
    a[i], a[hi] = a[hi], a[i]
    return i                     # pivot's final index
```

**Hoare** moves two pointers inward and swaps out-of-place pairs. It does about three times fewer swaps on average and handles many equal keys better, but the pivot doesn't necessarily end at the returned index.

```python
def hoare(a, lo, hi):
    pivot = a[(lo + hi) // 2]
    i, j = lo - 1, hi + 1
    while True:
        i += 1
        while a[i] < pivot: i += 1
        j -= 1
        while a[j] > pivot: j -= 1
        if i >= j:
            return j             # recurse on [lo, j] and [j + 1, hi]
        a[i], a[j] = a[j], a[i]
```

With Lomuto, an array of all-equal keys gives the O(n²) worst case. **Three-way partitioning** (Dutch national flag: < pivot, = pivot, > pivot) fixes that and is the basis of fast sorts on data with many duplicates.

### Avoiding the worst case

- Choose a **random pivot** or median-of-three, so sorted input isn't a trap.
- **Recurse on the smaller side** and loop on the larger one to bound stack depth at O(log n).
- **Introsort** (C++ `std::sort`) starts with quicksort, switches to heapsort when recursion gets too deep, and uses insertion sort on tiny ranges. This guarantees O(n log n).

### What libraries actually use

- **Timsort** (Python, Java objects): merge sort that finds existing sorted runs and merges them, so nearly-sorted data sorts in close to O(n). It's stable.
- **Dual-pivot quicksort** (Java primitives): faster in practice, not stable, which doesn't matter for primitives.
- **pdqsort** (Rust, Go): pattern-defeating quicksort, adaptive like Timsort but unstable.

### Lower bound

Any comparison sort needs Ω(n log n) comparisons in the worst case: there are n! orderings, and each comparison at best halves them, so you need log₂(n!) ≈ n log₂ n comparisons. Counting, radix and bucket sort beat this only by *not* comparing, using key structure instead.

## Common mistakes

- Using `<` instead of `<=` in merge and losing stability.
- Integer overflow in comparators written as `a − b` (Java) — use `Integer.compare`.
- Forgetting quick sort's worst case on sorted input with a fixed pivot.
- A C++ comparator that returns `true` for equal elements (`<=`): undefined behaviour, often a crash.
- Sorting when the problem needs the original indices: sort `(value, index)` pairs instead.

## Interview tips

- "I'll sort first — O(n log n) — which lets me use two pointers." Say the cost out loud.
- If n is huge but the value range is small, mention counting sort.
- For "top k", compare sorting O(n log n) vs. heap O(n log k) vs. quickselect O(n) average.
- Know one O(n log n) sort well enough to write from memory: merge sort is the safest choice.

## Recap

- Merge sort: stable, guaranteed O(n log n), O(n) extra.
- Quick sort: fast in practice, randomise the pivot; quickselect for kth element.
- Comparators define order; keep them consistent.
- Counting/radix sort beat n log n only when keys are small integers.
- Sorting is usually the step that enables the real pattern.
