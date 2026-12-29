## Are the meeting rooms really busy all afternoon?

Bookings run from 1 to 4, 6 to 8 and 3 to 5. Adding durations counts the overlap twice. Drawing every minute wastes space on long gaps.

Order the bookings by start. Extend the first block through 5, then start a new block at 6. Keeping the furthest covered end is enough to tell when a gap opens.

## The basics

An **interval** is a range with a start and an end, written `[start, end]`: a meeting from 9 to 11, a booking from day 3 to day 7, a balloon covering x = 2 to x = 8. Interval problems ask how ranges relate to each other: do they overlap, how many overlap at once, how few do you need to remove, how do you combine them?

Two intervals `[a, b]` and `[c, d]` **overlap** exactly when each starts before the other ends:

```text
overlap  ⇔  a <= d and c <= b          (closed intervals; use < for half-open [s, e))
```

It's easier to remember the opposite: they *don't* overlap when one ends before the other starts (`b < c` or `d < a`).

The four relationships you'll meet:

```text
A: |-----|                    disjoint (A before B)
B:          |-----|

A: |-------|                  partial overlap
B:      |-------|

A: |-------------|            containment (B inside A)
B:     |-----|

A: |-----|                    touching: overlap only if endpoints are inclusive
B:       |-----|
```

## Intuition

Interval problems almost always start with **sorting** — by start time to merge, by end time to schedule greedily. After sorting, a single pass with the "last kept interval" usually suffices.

```text
[1,3] [2,6] [8,10] [15,18]   sorted by start
 └──merge──┘                 → [1,6] [8,10] [15,18]
```

Why sorting helps: once intervals are sorted by start, any interval that overlaps the current group must come *right after* it. You never have to look back further than the last merged interval.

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

The `max` matters for containment: merging `[1, 10]` with `[2, 3]` must keep the end at 10, not shrink it to 3.

### Insert Interval (input already sorted and non-overlapping)

Three phases in one pass, O(n), no sorting:

```python
def insert(intervals, new):
    out, i, n = [], 0, len(intervals)
    while i < n and intervals[i][1] < new[0]:      # entirely before
        out.append(intervals[i]); i += 1
    while i < n and intervals[i][0] <= new[1]:     # overlapping: absorb
        new = [min(new[0], intervals[i][0]), max(new[1], intervals[i][1])]
        i += 1
    out.append(new)
    out.extend(intervals[i:])                      # entirely after
    return out
```

## Greedy scheduling: sort by end

To keep the **maximum number of non-overlapping intervals** (or remove the minimum), always keep the interval that finishes first. An exchange argument proves it: any optimal schedule can swap its first interval for the earliest-finishing one without conflict.

```python
def erase_overlap_intervals(intervals):       # minimum removals
    intervals.sort(key=lambda x: x[1])
    kept, end = 0, float("-inf")
    for s, e in intervals:
        if s >= end:                          # fits after the last kept one
            kept += 1
            end = e
    return len(intervals) - kept
```

Why not sort by start? A long interval that starts early would block many short ones. Sorting by *end* keeps the most room for what comes next.

```text
sorted by start: [1,10] [2,3] [4,5] [6,7]   → greedy keeps [1,10] → 1 interval
sorted by end:   [2,3] [4,5] [6,7] [1,10]   → greedy keeps 3 intervals ✓
```

The same idea solves Minimum Arrows to Burst Balloons: shoot at the end of the earliest-ending balloon, which pops everything that starts before that point.

## Sweep line: count overlaps

Turn intervals into events and scan in order:

```text
(start, +1), (end, −1)   sorted by time; at equal times process −1 before +1
                         if intervals are half-open [s, e)
running sum = number of active intervals; the maximum = rooms needed
```

Car Pooling, Meeting Rooms II and My Calendar II follow this. For bounded coordinates, a difference array is simpler than sorting events.

```python
def min_meeting_rooms(intervals):
    events = []
    for s, e in intervals:
        events.append((s, 1))
        events.append((e, -1))
    events.sort()                    # (t, -1) sorts before (t, +1): a room frees before it's reused
    rooms = best = 0
    for _, d in events:
        rooms += d
        best = max(best, rooms)
    return best
```

The heap version gives the same answer and is the one to know for follow-ups ("which room does each meeting get?"):

```python
import heapq

def min_meeting_rooms_heap(intervals):
    intervals.sort()
    ends = []                        # min-heap of end times of rooms in use
    for s, e in intervals:
        if ends and ends[0] <= s:
            heapq.heapreplace(ends, e)   # reuse the room that frees earliest
        else:
            heapq.heappush(ends, e)
    return len(ends)
```

**Meeting Rooms I** (can one person attend everything?) is just "sort by start and check that no interval starts before the previous one ends".

## Two sorted lists of intervals

Interval List Intersections: the overlap of A[i] and B[j] is `[max(starts), min(ends)]` if non-empty; advance the one that ends first.

```python
def interval_intersection(A, B):
    i = j = 0
    out = []
    while i < len(A) and j < len(B):
        lo = max(A[i][0], B[j][0])
        hi = min(A[i][1], B[j][1])
        if lo <= hi:
            out.append([lo, hi])
        if A[i][1] < B[j][1]: i += 1
        else: j += 1
    return out
```

**Employee Free Time**: merge everyone's busy intervals (or k-way merge with a heap), then the gaps between merged intervals are the free time.

## Queries against intervals

- **Point coverage**: "how many intervals contain point p?" Sort starts and ends separately; the answer is `(#starts ≤ p) − (#ends < p)` with two binary searches.
- **Minimum Interval to Include Each Query**: sort queries and intervals by start; sweep, pushing intervals that have started into a heap keyed by length, and popping ones that ended before the query.
- **My Calendar I/II/III**: a sorted map of events (`TreeMap` in Java, `SortedDict` in Python) lets you insert a booking and re-scan only what's needed. A segment tree handles large coordinate ranges.

## How to recognise an interval problem

- Pairs of numbers called start/end, from/to, or times.
- Words like overlap, merge, schedule, meeting, booking, rooms, free time, cover.
- A greedy "choose as many as possible" or "remove as few as possible".

## Complexity

Sorting dominates: O(n log n). Sweeps with a heap (Minimum Interval to Include Each Query, Skyline) are O((n + q) log n). Insert Interval on already sorted input is O(n).

## Going deeper

- **The Skyline problem**: sweep x-coordinates; keep a max-heap of active building heights (with lazy deletion); every time the maximum height changes, emit a key point.
- **Interval trees and segment trees** answer "which intervals overlap this query?" in O(log n + k) when intervals are added and removed dynamically.
- **Weighted interval scheduling** (each interval has a profit; maximise total profit) is no longer greedy: sort by end, then DP with binary search for the last compatible interval: `dp[i] = max(dp[i−1], profit[i] + dp[last_compatible(i)])`. That's Maximum Profit in Job Scheduling.
- **Coordinate compression**: when coordinates are huge but there are few distinct ones, map them to 0..k−1 first so arrays or segment trees fit.

## In depth: sweep lines and interval data structures

### Sort by start or by end?

- **Merging or inserting**: sort by start. Overlaps can only happen between neighbours in start order.
- **Choosing a maximum set of non-overlapping intervals** (or minimum removals, or minimum arrows): sort by **end**. Picking the interval that finishes first leaves the most room; an exchange argument shows any optimal solution can be rewritten to start with it.
- **Counting overlaps at any time**: don't sort intervals at all; sort their endpoints (sweep line).

### The sweep line

Turn every interval into two events, `(start, +1)` and `(end, −1)`, sort them, and keep a running count. The maximum count is the number of rooms, platforms or CPUs needed.

```python
def min_meeting_rooms(intervals):
    events = []
    for s, e in intervals:
        events.append((s, 1))
        events.append((e, -1))
    events.sort()            # (t, -1) sorts before (t, +1): a meeting ending at t frees its room
    cur = best = 0
    for _, delta in events:
        cur += delta
        best = max(best, cur)
    return best
```

Whether an end and a start at the same time overlap depends on whether intervals are closed or half-open; the tie order in the sort encodes that decision. Say which you're assuming.

The heap version of Meeting Rooms II (keep end times in a min-heap, reuse the earliest-ending room) is equivalent and generalises to "which room does each meeting get" (Meeting Rooms III).

### Weighted interval scheduling

When intervals have values (Maximum Profit in Job Scheduling), greedy fails. Sort by end time, and for each job binary search the last job that ends before it starts: `dp[i] = max(dp[i − 1], profit[i] + dp[p(i)])`. O(n log n).

### Dynamic sets of intervals

- **My Calendar I**: keep booked intervals in a sorted structure; a new booking only needs to check its predecessor and successor.
- **My Calendar III / Range Module / Count Integers in Intervals**: a sorted map of boundary → delta (a dynamic sweep line), or a segment tree over compressed coordinates.
- **Interval trees** store intervals in a balanced BST keyed by start, with each node also storing the maximum end in its subtree, so "find all intervals overlapping a point" takes O(log n + k).

### Coordinate compression

When coordinates go up to 10⁹ but there are only n intervals, map the 2n distinct endpoints to 0..2n − 1 first, then use arrays, difference arrays or segment trees on the compressed indices. The Skyline Problem combines a sweep over x-coordinates with a max-heap (or sorted multiset) of active heights.

### Problem ladder

Foundation: Meeting Rooms, Summary Ranges. Core: Merge Intervals, Insert Interval, Non-overlapping Intervals, Minimum Number of Arrows to Burst Balloons, Meeting Rooms II, Interval List Intersections, Car Pooling, Remove Covered Intervals. Advanced: Employee Free Time, My Calendar I/II/III, Maximum Profit in Job Scheduling, Data Stream as Disjoint Intervals, Range Module, The Skyline Problem, Minimum Interval to Include Each Query.

## Common mistakes

- Inclusive vs. half-open boundaries: does `[1,2]` overlap `[2,3]`? Ask.
- Mutating the input's inner arrays when the caller still uses them.
- Sorting by start when the greedy needs end time.
- Forgetting `max` when merging and shrinking an interval that contained the next one.
- In sweep lines, processing a start before an end at the same time and over-counting rooms.

## Interview tips

- Clarify boundary semantics first.
- Draw a timeline; most solutions become obvious.
- Say which key you sort by and *why* (start for merging, end for greedy selection).

## Recap

- Merge → sort by start. Schedule → sort by end.
- Sweep line (or a heap of end times) counts concurrency.
- Overlap of two intervals = `[max(s), min(e)]`.
- Weighted versions need DP, not greedy.
