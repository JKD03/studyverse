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

- **push**: append, then *sift up* while smaller than parent — O(log n).
- **pop**: move the last element to the root, *sift down* — O(log n).
- **heapify** an array bottom-up: O(n) (most nodes are near the bottom and barely move).

Library defaults: Python `heapq` is a **min-heap** (negate values for max); Java `PriorityQueue` is min by default; C++ `priority_queue` is **max** by default.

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

## Pattern 2: k-way merge

Push the head of each sorted list; pop the min, push its successor. Merging k lists of N total elements is O(N log k).

## Pattern 3: two heaps (running median)

```text
low  = max-heap (smaller half)      high = min-heap (larger half)
invariant: len(low) == len(high) or len(low) == len(high) + 1
median = low.top()  or  (low.top() + high.top()) / 2
```

Insert into `low`, move `low`'s top to `high`, and rebalance if `high` grows larger.

## Pattern 4: greedy with a heap

- **Task Scheduler / Reorganize String**: always use the most frequent remaining item that's allowed.
- **IPO**: sort projects by capital; as capital grows, push affordable projects into a max-heap by profit; take the best.
- **Dijkstra / Prim**: the heap orders the frontier.

## Ties and custom ordering

Push tuples: `(-count, word)` makes higher counts first and breaks ties alphabetically. In Java pass a comparator; in C++ write a comparator struct (remember `priority_queue` puts the "largest" by comparator on top).

## Common mistakes

- Using a max-heap when a size-k min-heap is needed (and vice versa).
- Assuming a heap is sorted — only the root is guaranteed.
- Comparing non-comparable payloads in Python tuples on ties; add a counter as a tiebreaker.

## Recap

- Heap = O(1) peek, O(log n) push/pop, O(n) heapify.
- Top-k → size-k heap of the opposite kind.
- Two heaps maintain a median; heaps drive greedy frontiers.
