## Intuition

Interval problems almost always start with **sorting** — by start time to merge, by end time to schedule greedily. After sorting, a single pass with the "last kept interval" usually suffices.

```text
[1,3] [2,6] [8,10] [15,18]   sorted by start
 └──merge──┘                 → [1,6] [8,10] [15,18]
```

## Merge intervals

```python
def merge(intervals):
    intervals.sort(key=lambda x: x[0])
    out = []
    for s, e in intervals:
        if out and s <= out[-1][1]:
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])
    return out
```

```cpp
vector<vector<int>> merge(vector<vector<int>>& v) {
    sort(v.begin(), v.end());
    vector<vector<int>> out;
    for (auto& iv : v) {
        if (!out.empty() && iv[0] <= out.back()[1]) out.back()[1] = max(out.back()[1], iv[1]);
        else out.push_back(iv);
    }
    return out;
}
```

```java
int[][] merge(int[][] v) {
    Arrays.sort(v, (a, b) -> Integer.compare(a[0], b[0]));
    List<int[]> out = new ArrayList<>();
    for (int[] iv : v) {
        if (!out.isEmpty() && iv[0] <= out.get(out.size() - 1)[1])
            out.get(out.size() - 1)[1] = Math.max(out.get(out.size() - 1)[1], iv[1]);
        else out.add(iv);
    }
    return out.toArray(new int[0][]);
}
```

## Greedy scheduling: sort by end

To keep the **maximum number of non-overlapping intervals** (or remove the minimum), always keep the interval that finishes first. An exchange argument proves it: any optimal schedule can swap its first interval for the earliest-finishing one without conflict.

The same idea solves Minimum Arrows to Burst Balloons: shoot at the end of the earliest-ending balloon, which pops everything that starts before that point.

## Sweep line: count overlaps

Turn intervals into events and scan in order:

```text
(start, +1), (end, −1)   sorted by time; at equal times process −1 before +1
                         if intervals are half-open [s, e)
running sum = number of active intervals; the maximum = rooms needed
```

Car Pooling, Meeting Rooms II and My Calendar II follow this. For bounded coordinates, a difference array is simpler than sorting events.

## Two sorted lists of intervals

Interval List Intersections: the overlap of A[i] and B[j] is `[max(starts), min(ends)]` if non-empty; advance the one that ends first.

## Complexity

Sorting dominates: O(n log n). Sweeps with a heap (Minimum Interval to Include Each Query, Skyline) are O((n + q) log n).

## Common mistakes

- Inclusive vs. half-open boundaries: does `[1,2]` overlap `[2,3]`? Ask.
- Mutating the input's inner arrays when the caller still uses them.
- Sorting by start when the greedy needs end time.

## Interview tips

- Clarify boundary semantics first.
- Draw a timeline; most solutions become obvious.

## Recap

- Merge → sort by start. Schedule → sort by end.
- Sweep line counts concurrency.
- Overlap of two intervals = `[max(s), min(e)]`.
