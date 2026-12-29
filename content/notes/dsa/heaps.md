## Which three scores win prizes?

Scores arrive one by one. Sorting the entire list after every arrival is expensive. With 92, 88 and 81 in the lead, a new 84 only needs to beat 81.

Keep the lowest winning score at the top of a small heap. Replace it when a better score arrives. You can maintain the winners without ordering everyone else.

## The basics

A **priority queue** is a queue where the next item out isn't the oldest but the most *important*: the smallest number, the earliest deadline, the highest score. A hospital emergency room works like this: patients are seen by urgency, not by arrival time.

A **heap** is the usual way to build a priority queue. It gives you:

| Operation | Cost |
|---|---|
| Look at the min (or max) | O(1) |
| Insert | O(log n) |
| Remove the min (or max) | O(log n) |
| Build from n items | O(n) |

Compare with the alternatives: an unsorted array finds the minimum in O(n); a sorted array inserts in O(n). A heap is the balance between them, and it's simpler and faster than a balanced BST when you only ever need the extreme element.

## Intuition

A heap answers "what's the smallest (or largest) right now?" in O(1) and lets you insert or remove in O(log n). It's a complete binary tree stored in an array, where each parent ≤ its children (min-heap).

```text
array:  [1, 3, 2, 7, 4, 5]
index i → children 2i+1, 2i+2; parent (i−1)//2

          1
        /   \
       3     2
      / \   /
     7   4 5
```

The heap property is weaker than a BST's: it only says a parent is ≤ its children. Siblings can be in any order, and the array is *not* sorted. That looseness is what makes updates cheap.

Because the tree is **complete** (every level full except the last, filled from the left), it fits in an array with no gaps and no pointers, and its height is always ⌊log₂ n⌋.

- **push**: append, then *sift up* while smaller than parent — O(log n).
- **pop**: move the last element to the root, *sift down* — O(log n).
- **heapify** an array bottom-up: O(n) (most nodes are near the bottom and barely move).

### Sift up and sift down, written out

```python
def push(h, x):
    h.append(x)
    i = len(h) - 1
    while i > 0 and h[(i - 1) // 2] > h[i]:          # smaller than parent: swap up
        p = (i - 1) // 2
        h[i], h[p] = h[p], h[i]
        i = p

def pop(h):
    top = h[0]
    last = h.pop()
    if h:
        h[0] = last
        i, n = 0, len(h)
        while True:
            l, r, small = 2 * i + 1, 2 * i + 2, i
            if l < n and h[l] < h[small]: small = l
            if r < n and h[r] < h[small]: small = r
            if small == i: break
            h[i], h[small] = h[small], h[i]           # swap down with the smaller child
            i = small
    return top
```

Trace pushing 0 into `[1, 3, 2, 7, 4, 5]`: append at index 6 (parent index 2, value 2) → swap → index 2 (parent 0, value 1) → swap → `[0, 3, 1, 7, 4, 5, 2]`.

**Why heapify is O(n)**, not O(n log n): sifting down from the bottom up, half the nodes are leaves (0 moves), a quarter move at most 1 level, an eighth at most 2… The sum n/4·1 + n/8·2 + n/16·3 + … is less than n.

Library defaults: Python `heapq` is a **min-heap** (negate values for max); Java `PriorityQueue` is min by default; C++ `priority_queue` is **max** by default.

```python
import heapq
h = []
heapq.heappush(h, 5); heapq.heappush(h, 1)
smallest = h[0]; heapq.heappop(h)
heapq.heapify(arr)                  # in place, O(n)
heapq.heappush(maxh, -x)            # max-heap via negation
```

```cpp
priority_queue<int> maxh;                                  // max-heap
priority_queue<int, vector<int>, greater<int>> minh;       // min-heap
```

```java
PriorityQueue<Integer> minh = new PriorityQueue<>();
PriorityQueue<Integer> maxh = new PriorityQueue<>(Collections.reverseOrder());
```

## Pattern 1: top-k with a size-k heap

Keep the k largest seen so far in a **min**-heap; the root is the kth largest.

```python
import heapq
def kth_largest(nums, k):
    h = []
    for x in nums:
        heapq.heappush(h, x)
        if len(h) > k:
            heapq.heappop(h)
    return h[0]
```

```cpp
int findKthLargest(vector<int>& nums, int k) {
    priority_queue<int, vector<int>, greater<int>> h;   // min-heap
    for (int x : nums) { h.push(x); if ((int)h.size() > k) h.pop(); }
    return h.top();
}
```

```java
int findKthLargest(int[] nums, int k) {
    PriorityQueue<Integer> h = new PriorityQueue<>();   // min-heap
    for (int x : nums) { h.offer(x); if (h.size() > k) h.poll(); }
    return h.peek();
}
```

O(n log k) time, O(k) space. Compare with sorting O(n log n) and quickselect O(n) average.

Why the *opposite* kind of heap: to keep the k **largest**, you need to quickly find and evict the **smallest** of them when a bigger one arrives. That's a min-heap's root.

Same pattern: Top K Frequent Elements (heap of `(count, value)` of size k, or bucket sort by frequency for O(n)), K Closest Points to Origin (max-heap of size k on distance), Kth Largest Element in a Stream (keep the size-k min-heap across calls).

## Pattern 2: k-way merge

Push the head of each sorted list; pop the min, push its successor. Merging k lists of N total elements is O(N log k).

```python
import heapq

def merge_k_lists(lists):
    h = [(node.val, i, node) for i, node in enumerate(lists) if node]
    heapq.heapify(h)
    dummy = tail = ListNode()
    while h:
        _, i, node = heapq.heappop(h)          # i breaks ties: nodes aren't comparable
        tail.next = tail = node
        if node.next:
            heapq.heappush(h, (node.next.val, i, node.next))
    return dummy.next
```

The same idea finds the **kth smallest in a sorted matrix** (push the first column, pop k times, pushing the right neighbour each time), the **smallest range covering k lists** (track the current max alongside the heap's min), and **k pairs with smallest sums**.

## Pattern 3: two heaps (running median)

```text
low  = max-heap (smaller half)      high = min-heap (larger half)
invariant: len(low) == len(high) or len(low) == len(high) + 1
median = low.top()  or  (low.top() + high.top()) / 2
```

Insert into `low`, move `low`'s top to `high`, and rebalance if `high` grows larger.

```python
import heapq

class MedianFinder:
    def __init__(self):
        self.low, self.high = [], []       # low is a max-heap via negation
    def add_num(self, x):
        heapq.heappush(self.low, -x)
        heapq.heappush(self.high, -heapq.heappop(self.low))   # keep low ≤ high
        if len(self.high) > len(self.low):
            heapq.heappush(self.low, -heapq.heappop(self.high))
    def find_median(self):
        if len(self.low) > len(self.high):
            return -self.low[0]
        return (-self.low[0] + self.high[0]) / 2
```

Each insert is O(log n); the median is O(1). Sliding Window Median adds deletion, done lazily: mark values to delete and discard them when they reach a heap's top.

## Pattern 4: greedy with a heap

- **Task Scheduler / Reorganize String**: always use the most frequent remaining item that's allowed.
- **IPO**: sort projects by capital; as capital grows, push affordable projects into a max-heap by profit; take the best.
- **Dijkstra / Prim**: the heap orders the frontier.
- **Meeting Rooms II**: a min-heap of end times; reuse the room that frees earliest.
- **Minimum cost to connect ropes / Huffman coding**: always combine the two smallest.
- **Furthest Building You Can Reach**: use ladders for the largest climbs; keep a min-heap of the climbs assigned to ladders and swap the smallest for bricks when you run out.

```python
def last_stone_weight(stones):     # repeatedly smash the two heaviest
    h = [-s for s in stones]
    heapq.heapify(h)
    while len(h) > 1:
        a, b = -heapq.heappop(h), -heapq.heappop(h)
        if a != b:
            heapq.heappush(h, -(a - b))
    return -h[0] if h else 0
```

## Ties and custom ordering

Push tuples: `(-count, word)` makes higher counts first and breaks ties alphabetically. In Java pass a comparator; in C++ write a comparator struct (remember `priority_queue` puts the "largest" by comparator on top).

```java
PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> a[0] != b[0] ? Integer.compare(a[0], b[0]) : Integer.compare(a[1], b[1]));
```

```cpp
auto cmp = [](const pair<int,int>& a, const pair<int,int>& b) { return a.first > b.first; };  // min by first
priority_queue<pair<int,int>, vector<pair<int,int>>, decltype(cmp)> pq(cmp);
```

## How to recognise a heap problem

- "k largest / smallest / closest / most frequent".
- "repeatedly take the smallest / largest" (simulation, greedy).
- Merging several sorted sources.
- A running median, or "the best option available so far" while scanning.
- Shortest paths with weights (Dijkstra).

## Complexity

push/pop O(log n), peek O(1), heapify O(n). Searching for an arbitrary value or deleting one is O(n), unless you keep an index map (an *indexed heap*) or use lazy deletion.

## Going deeper

- **Decrease-key**: Dijkstra needs to lower a node's priority. Library heaps don't support it, so you push a duplicate entry and skip stale ones when popped ("lazy deletion"). Indexed heaps support it directly.
- **Heap sort**: heapify, then pop n times into the end of the array: O(n log n), O(1) extra, not stable.
- **d-ary heaps** (each node has d children) make push cheaper and pop more expensive; useful when there are many more decrease-keys than pops.
- **Fibonacci and pairing heaps** have better amortised decrease-key, improving Dijkstra's theoretical bound to O(E + V log V); in practice binary heaps usually win.
- **Quickselect vs heap**: for a one-off kth element, quickselect is O(n) average; a heap is better for streams or when k is small.

## In depth: why buildHeap is O(n)

Inserting n elements one by one costs O(n log n). Building bottom-up with sift-down is faster:

```python
def build_heap(a):
    n = len(a)
    for i in range(n // 2 - 1, -1, -1):   # last internal node down to the root
        sift_down(a, i, n)

def sift_down(a, i, n):
    while True:
        smallest, l, r = i, 2 * i + 1, 2 * i + 2
        if l < n and a[l] < a[smallest]: smallest = l
        if r < n and a[r] < a[smallest]: smallest = r
        if smallest == i: return
        a[i], a[smallest] = a[smallest], a[i]
        i = smallest
```

The key is that sift-down's cost depends on a node's **height**, and most nodes are near the bottom. A heap with n nodes has at most ⌈n / 2^(h+1)⌉ nodes of height h, so the total work is

Σₕ (n / 2^(h+1)) · h = (n/2) · Σₕ h / 2^h ≤ (n/2) · 2 = n.

The series Σ h/2^h converges to 2, so buildHeap is O(n). Sift-up building, by contrast, does the most work on the many deep nodes and stays O(n log n).

### Other heap facts worth knowing

- **Heapsort**: build a max-heap, then repeatedly swap the root to the end and sift down. O(n log n) worst case, O(1) extra space, not stable, and slower than quicksort in practice because of poor cache locality.
- **Decrease-key** needs to know where an element lives; keep a position map or use lazy deletion (push the new priority and skip stale entries when popped), which is what most Dijkstra implementations do.
- **d-ary heaps** (each node has d children) make decrease-key cheaper and pops slightly costlier; d = 4 is common in practice.
- **Fibonacci and pairing heaps** offer O(1) amortised decrease-key, giving Dijkstra O(E + V log V), but their constants are large.
- Finding the k-th smallest of n elements is O(n) on average with quickselect and O(n + k log n) with buildHeap + k pops.

## Common mistakes

- Using a max-heap when a size-k min-heap is needed (and vice versa).
- Assuming a heap is sorted — only the root is guaranteed.
- Comparing non-comparable payloads in Python tuples on ties; add a counter as a tiebreaker.
- Forgetting C++ `priority_queue` is a max-heap and `greater<>` makes it a min-heap.
- Negating values for a max-heap in Python and forgetting to negate them back.

## Interview tips

- Say which kind of heap and why ("min-heap of size k, so the root is the kth largest").
- Give the O(n log k) vs O(n log n) comparison against sorting.
- Mention lazy deletion if the problem needs removals.

## Recap

- Heap = O(1) peek, O(log n) push/pop, O(n) heapify.
- Stored in an array: children of i at 2i+1, 2i+2.
- Top-k → size-k heap of the opposite kind.
- Two heaps maintain a median; heaps drive greedy frontiers and k-way merges.
