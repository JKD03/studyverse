import type { QuizQuestion } from "../types";
import { bigOForms, cx, mc, ms, num, ord, trace, txt } from "./helpers";

// Second wave of DSA questions: linked structures, stacks, intervals, recursion and trees.
// Answers that are lists are typed as space-separated values (commas and brackets are ignored).
export const dsaBankD: Record<string, QuizQuestion[]> = {
  "linked-lists": [
    cx("E", "What is the time complexity of counting the nodes?", `
def length(head):
    n = 0
    while head:
        n += 1
        head = head.next
    return n`, ["n"],
      "One visit per node."),
    cx("M", "Building a list of n values by appending at the tail **without** keeping a tail pointer: what is the total time?", `
def build(values):
    head = None
    for v in values:
        node = Node(v)
        if not head:
            head = node
        else:
            cur = head
            while cur.next:
                cur = cur.next
            cur.next = node
    return head`, ["n^2"],
      "The k-th append walks k − 1 nodes, so the total is 0 + 1 + … + (n − 1) = O(n²). Keeping a tail pointer makes each append O(1)."),
    cx("M", "Merging two sorted lists of lengths n and m: what is the time complexity?", `
def merge(a, b):
    dummy = tail = Node(0)
    while a and b:
        if a.val <= b.val:
            tail.next, a = a, a.next
        else:
            tail.next, b = b, b.next
        tail = tail.next
    tail.next = a or b
    return dummy.next`, ["n + m", "m + n"],
      "Each step moves one node into the result, and the leftover tail is attached in O(1)."),
    cx("H", "Merge k sorted lists holding N nodes in total, using a min-heap of the current heads. What is the time complexity?", `
import heapq

def merge_k(lists):
    heap = [(l.val, i, l) for i, l in enumerate(lists) if l]
    heapq.heapify(heap)
    dummy = tail = Node(0)
    while heap:
        _, i, node = heapq.heappop(heap)
        tail.next = tail = node
        if node.next:
            heapq.heappush(heap, (node.next.val, i, node.next))
    return dummy.next`, ["N log k", "n log k"],
      "The heap never holds more than k nodes, so each of the N pops and pushes costs O(log k)."),
    txt("M", "Remove Nth Node From End of [1, 2, 3, 4, 5] with n = 2: write the resulting list separated by spaces.", ["1 2 3 5"],
      "Move a lead pointer n steps ahead, then advance both until the lead reaches the end. The trailing pointer then sits just before the node to remove (4)."),
    txt("M", "Reverse Nodes in k-Group on [1, 2, 3, 4, 5] with k = 3: write the result separated by spaces.", ["3 2 1 4 5"],
      "Only full groups are reversed. [1, 2, 3] becomes [3, 2, 1], and the leftover [4, 5] stays as it is."),
    txt("M", "Rotate List [1, 2, 3, 4, 5] to the right by k = 2: write the result separated by spaces.", ["4 5 1 2 3"],
      "Find the length (5), make the list circular, then break it after node length − (k mod length) = 3."),
    txt("M", "Add Two Numbers with l1 = [2, 4, 3] and l2 = [5, 6, 4] (digits stored in reverse): write the result list separated by spaces.", ["7 0 8"],
      "342 + 465 = 807, stored in reverse as 7 → 0 → 8. Add digit by digit with a carry."),
    txt("M", "Odd Even Linked List on [1, 2, 3, 4, 5]: write the result separated by spaces.", ["1 3 5 2 4"],
      "Nodes at odd positions first, then even positions, each group in its original order. Keep two chains and join them, O(1) extra space."),
    txt("M", "Reorder List on [1, 2, 3, 4, 5] (L0 → Ln → L1 → Ln−1 …): write the result separated by spaces.", ["1 5 2 4 3"],
      "Find the middle, reverse the second half (5 → 4), then interleave it with the first half (1, 2, 3)."),
    ord("M", "Order the steps inside the loop of an iterative linked-list reversal.", [
      "Save nxt = cur.next",
      "Point cur.next to prev",
      "Move prev forward to cur",
      "Move cur forward to nxt",
    ], "Save the rest of the list before you overwrite cur.next, or it's lost. When cur is None, prev is the new head."),
    mc("M", "Why do many linked-list solutions start with a dummy (sentinel) head node?", ["So inserting or deleting at the real head needs no special case", "To make the list circular", "To speed up search to O(log n)", "To store the list's length"], 0,
      "With a dummy before the head, every real node has a predecessor, so 'remove the head' works like any other removal. Return dummy.next at the end.", {
        notes: ["Correct.", "Nothing becomes circular.", "Search stays O(n).", "It holds no data."],
      }),
    ms("M", "Given a pointer to a node in a **doubly** linked list, which operations are O(1)?", ["Delete that node", "Insert a new node after it", "Find the k-th node from the head", "Move that node to the front (with a head pointer)"], [0, 1, 3],
      "With prev and next pointers, unlinking and relinking are constant time, which is exactly what an LRU cache relies on. Finding the k-th node still needs a walk."),
    num("M", "An iterative reversal of a 5-node list: how many times is some node's `next` pointer reassigned?", 5,
      "Each node's next is rewritten exactly once (the old head's becomes None), so n = 5 reassignments, O(n) time and O(1) space."),
    mc("M", "An LRU cache with O(1) get and put is usually built from which pair?", ["A hash map plus a doubly linked list", "Two stacks", "A min-heap plus an array", "A sorted array plus binary search"], 0,
      "The map finds a node in O(1), and the doubly linked list keeps recency order with O(1) move-to-front and evict-from-tail.", {
        notes: ["Correct.", "Stacks can't remove from the middle.", "Heap updates are O(log n).", "Inserting into a sorted array is O(n)."],
      }),
    txt("E", "In a singly linked list that isn't circular, what does the last node's next pointer hold?", ["null", "None", "nil", "nullptr"],
      "The null reference marks the end of the list, which is why loops are written as while node: …"),
  ],

  "fast-slow-pointers": [
    num("E", "Middle of the Linked List for [1, 2, 3, 4, 5, 6] (return the second middle): what is its value?", 4,
      "slow moves 1 step and fast moves 2. When fast runs off the end, slow is on the 4th node."),
    num("M", "Find the Duplicate Number in [3, 1, 3, 4, 2] using Floyd's cycle detection: what is the duplicate?", 3,
      "Treat i → nums[i] as a linked list. The duplicated value has two incoming edges, so it's where the cycle starts."),
    txt("M", "Is 2 a happy number? Answer yes or no.", ["no", "false"],
      "2 → 4 → 16 → 37 → 58 → 89 → 145 → 42 → 20 → 4, which is a cycle that never reaches 1. Fast/slow pointers detect that cycle without a set."),
    num("M", "Starting from 19, how many digit-square-sum steps does it take to reach 1?", 4,
      "19 → 82 → 68 → 100 → 1, which is four steps, so 19 is happy."),
    cx("M", "What is the time complexity of Floyd's cycle detection on a list of n nodes?", `
def has_cycle(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
        if slow is fast:
            return True
    return False`, ["n"],
      "If there's no cycle, fast reaches the end in n/2 steps. If there is one, fast closes the gap by one node per step, so they meet within one lap. O(n) time, O(1) space."),
    txt("E", "What extra space does Floyd's cycle detection use? Answer in Big-O.", bigOForms("1"),
      "Just two pointers. A visited-set approach would need O(n)."),
    mc("M", "Why must fast and slow meet if there is a cycle?", ["Inside the cycle, the gap between them shrinks by exactly one node per step", "Fast always lands on every node", "Slow waits for fast at the cycle start", "They meet only if the cycle length is even"], 0,
      "Once both are in the cycle, fast gains one node per step, so the gap goes k, k − 1, …, 0. It can't skip over slow.", {
        notes: ["Correct.", "Fast skips nodes; that isn't why.", "Slow keeps moving.", "Any cycle length works."],
      }),
    ord("M", "Order the steps to find where a cycle starts (Linked List Cycle II).", [
      "Move slow by 1 and fast by 2 until they meet",
      "Reset one pointer to the head",
      "Move both pointers one step at a time",
      "Where they meet again is the cycle's start",
    ], "If the tail before the cycle has length a, then a ≡ (distance from the meeting point back to the start) modulo the cycle length, so both arrive together."),
    ms("M", "Which problems are usually solved with fast/slow pointers?", ["Middle of the Linked List", "Linked List Cycle II", "Find the Duplicate Number", "Palindrome Linked List", "Two Sum"], [0, 1, 2, 3],
      "Middle finding, cycle detection and cycle entry all use speed differences. Palindrome lists find the middle first, then reverse half. Two Sum is a hash lookup."),
    num("H", "A list has 3 nodes before a cycle of length 5. Slow and fast start at the head (slow +1, fast +2). After how many of slow's steps do they first meet?", 5,
      "Slow enters the cycle after 3 steps, when fast is 3 nodes into the cycle. Fast needs to gain 5 − 3 = 2 more nodes, which takes 2 steps. 3 + 2 = 5."),
    txt("E", "What is the fast/slow cycle-detection algorithm commonly called? (Name or nickname.)", ["Floyd", "Floyd's cycle detection", "Floyd's algorithm", "tortoise and hare", "Floyd's tortoise and hare"],
      "Floyd's tortoise-and-hare algorithm. Brent's algorithm is a lesser-known alternative."),
    cx("E", "What is the time complexity of finding the middle with fast/slow pointers?", `
def middle(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
    return slow`, ["n"],
      "fast covers the list in n/2 iterations, so O(n) time in one pass and O(1) space."),
    mc("H", "Why does Find the Duplicate Number turn into cycle detection?", ["With n + 1 values in 1..n, following i → nums[i] from index 0 must revisit a node, and the duplicate value is the cycle's entrance", "Because the array is sorted", "Because XOR of all values gives the duplicate", "Because binary search needs a cycle"], 0,
      "Two indices point to the duplicate value, so that node has two incoming edges, which is exactly where the tail joins the cycle. It's O(n) time, O(1) space, and the array isn't modified.", {
        notes: ["Correct.", "It isn't sorted.", "XOR fails when the duplicate repeats more than twice.", "Binary search on counts is a different O(n log n) method."],
      }),
    num("M", "A list has 7 nodes. Using `while fast and fast.next`, at which 0-based index does slow stop?", 3,
      "slow takes 3 steps (indices 1, 2, 3) while fast goes 2, 4, 6, and fast.next is then None. For odd lengths that's the exact middle."),
  ],

  "stacks-queues": [
    num("E", "What is the maximum stack depth while checking \"(()(()))\"?", 3,
      "Depth goes 1, 2, 1, 2, 3, 2, 1, 0. The maximum is 3."),
    num("M", "Evaluate the Reverse Polish expression [\"4\", \"13\", \"5\", \"/\", \"+\"] (division truncates toward zero).", 6,
      "Push 4, 13, 5. \"/\" pops 5 and 13 and pushes 13 / 5 = 2. \"+\" pops 2 and 4 and pushes 6."),
    txt("M", "Decode String: what does \"3[a2[c]]\" decode to?", ["accaccacc"],
      "Inner first: 2[c] = cc, so a2[c] = acc, and three copies give accaccacc. Push (current string, count) on '[' and pop on ']'."),
    txt("M", "Simplify Path: what is the canonical form of \"/a/./b/../../c/\"?", ["/c"],
      "Split on '/'. Skip \"\" and \".\", pop the stack on \"..\", and push names. a, b, pop, pop, c gives \"/c\"."),
    txt("M", "Asteroid Collision on [10, 2, −5]: write the surviving asteroids separated by spaces.", ["10"],
      "−5 hits 2 (2 explodes), then hits 10 (−5 explodes). Use a stack of right-movers."),
    num("H", "Basic Calculator: evaluate \"(1+(4+5+2)-3)+(6+8)\".", 23,
      "(1 + 11 − 3) + 14 = 9 + 14 = 23. Push the running result and sign on '(' and combine on ')'."),
    cx("E", "What is the time complexity of the parentheses check?", `
def valid(s):
    pairs = {")": "(", "]": "[", "}": "{"}
    st = []
    for ch in s:
        if ch in pairs:
            if not st or st.pop() != pairs[ch]:
                return False
        else:
            st.append(ch)
    return not st`, ["n"],
      "One push or pop per character."),
    txt("M", "A queue built from two stacks: what is the **amortised** cost of a dequeue? Answer in Big-O.", bigOForms("1"),
      "Each element is pushed and popped at most twice in total (once per stack), so n operations cost O(n) overall, which is O(1) amortised, even though one dequeue can cost O(n)."),
    mc("M", "How does Min Stack return the minimum in O(1)?", ["Each stack entry also stores the minimum at or below it", "It sorts the stack on every push", "It scans the stack on getMin", "It keeps a separate min-heap"], 0,
      "Store (value, min so far), or keep a second stack of minimums. Pop restores the previous minimum automatically.", {
        notes: ["Correct.", "O(n log n) per push.", "That's O(n).", "A heap gives O(log n) and makes pops awkward."],
      }),
    ord("M", "Order the steps of dequeue in a queue built from two stacks (in, out).", [
      "If out is non-empty, pop from out and return it",
      "Otherwise, pop every element from in and push it onto out",
      "Pop from out and return it",
    ], "Moving the elements reverses their order, so the oldest ends up on top of out. Never move while out still has elements."),
    ms("M", "Which of these are naturally LIFO (stack) uses?", ["Undo history in an editor", "Iterative DFS", "BFS on a graph", "The function call stack"], [0, 1, 3],
      "Undo, DFS and call frames all handle the most recent item first. BFS needs FIFO order, so it uses a queue."),
    num("M", "An array-backed circular queue has capacity 5, head at index 3 and size 4. At which index is the last element?", 1,
      "tail = (head + size − 1) mod capacity = (3 + 4 − 1) mod 5 = 1. The queue wraps from index 4 to 0."),
    txt("E", "Which data structure drives breadth-first search?", ["queue", "deque", "FIFO queue"],
      "BFS processes nodes in the order they were discovered, which is FIFO."),
    trace("M", "What does this return?", `
def f():
    s = []
    s.append(1); s.append(2); s.append(3)
    s.pop()
    s.append(4)
    s.pop(); s.pop()
    s.append(5)
    return sum(s)`, 6,
      "[1, 2, 3] → [1, 2] → [1, 2, 4] → [1, 2] → [1] → [1, 5]. The sum is 6."),
    num("M", "How many valid strings of 3 pairs of parentheses are there?", 5,
      "((())), (()()), (())(), ()(()), ()()(). That's the Catalan number C₃ = 5."),
  ],

  monotonic: [
    txt("M", "Next Greater Element for every position of [2, 1, 2, 4, 3] (−1 if none): write the answers separated by spaces.", ["4 2 4 -1 -1"],
      "Keep a stack of indices whose next-greater value isn't known yet. A larger value pops them and becomes their answer."),
    txt("M", "Daily Temperatures for [73, 74, 75, 71, 69, 72, 76, 73]: write the waits separated by spaces.", ["1 1 4 2 1 1 0 0"],
      "Each answer is (index of the next warmer day) − i, or 0 if there isn't one. A decreasing stack of indices finds them in O(n)."),
    num("H", "Largest Rectangle in Histogram for heights [2, 1, 5, 6, 2, 3]: what is the largest area?", 10,
      "Bars 5 and 6 with height 5 and width 2 give 10. For each bar, the stack finds the nearest shorter bar on each side."),
    num("M", "Largest Rectangle in Histogram for heights [2, 4]?", 4,
      "Either 2 × 2 or 4 × 1, both 4."),
    num("H", "Sum of Subarray Minimums for [3, 1, 2, 4]?", 17,
      "Minimums of all 10 subarrays: 3, 1, 2, 4, 1, 1, 2, 1, 1, 1, which sum to 17. Each a[i] contributes a[i] × left × right, where left and right count how far it stays the minimum."),
    txt("M", "Remove K Digits from \"1432219\" with k = 3: what is the smallest result?", ["1219"],
      "Pop larger digits off an increasing stack while k > 0: remove 4, 3 and the first 2, leaving 1219."),
    txt("M", "Online Stock Span for prices 100, 80, 60, 70, 60, 75, 85: write the spans separated by spaces.", ["1 1 1 2 1 4 6"],
      "Keep (price, span) on a decreasing stack and add the spans of popped smaller-or-equal prices."),
    num("M", "Car Fleet with target = 12, position = [10, 8, 0, 5, 3] and speed = [2, 4, 1, 1, 3]: how many fleets arrive?", 3,
      "Sort by position (closest to the target first) and compute arrival times 1, 1, 7, 3, 12. A car that would arrive no later than the fleet ahead joins it: {10, 8}, {5, 3}, {0}."),
    cx("M", "What is the time complexity of this monotonic stack loop?", `
def next_greater(a):
    ans, st = [-1] * len(a), []
    for i, x in enumerate(a):
        while st and a[st[-1]] < x:
            ans[st.pop()] = x
        st.append(i)
    return ans`, ["n"],
      "Each index is pushed once and popped at most once, so the inner while does O(n) total work across the whole loop."),
    mc("M", "To find the next **greater** element, which order does the stack keep (bottom to top)?", ["Decreasing values", "Increasing values", "Sorted by index only", "Any order"], 0,
      "Values still waiting for a greater element must decrease toward the top. Otherwise a smaller one below a larger one would already have been answered.", {
        notes: ["Correct.", "That's for next smaller.", "Indices increase either way; it's the values that matter.", "Order is the whole point."],
      }),
    ord("M", "Order the steps of the next-greater-element scan.", [
      "Scan indices left to right",
      "While the stack top's value is less than the current value, pop it and set its answer to the current value",
      "Push the current index",
      "After the scan, indices still on the stack get −1",
    ], "The current element resolves everything smaller waiting below it, then waits for its own answer."),
    ms("M", "Which problems use a monotonic stack or deque?", ["Daily Temperatures", "Largest Rectangle in Histogram", "Sliding Window Maximum", "Trapping Rain Water", "Two Sum"], [0, 1, 2, 3],
      "Next greater or smaller, nearest boundaries, window maxima (deque) and water bounds (stack) all keep a monotonic structure. Two Sum is a hash lookup."),
    txt("M", "Next Greater Element II (circular) for [1, 2, 1]: write the answers separated by spaces.", ["2 -1 2"],
      "Loop over the indices twice (i mod n) so the last 1 can see the 2 by wrapping around. Nothing is greater than 2."),
    trace("M", "What does this return?", `
def f(a):
    st = []
    for x in a:
        while st and st[-1] >= x:
            st.pop()
        st.append(x)
    return len(st)

f([3, 1, 4, 1, 5, 9, 2, 6])`, 3,
      "The strictly increasing stack evolves: [3] → [1] → [1,4] → [1] → [1,5] → [1,5,9] → [1,2] → [1,2,6]. The final length is 3."),
  ],

  intervals: [
    num("E", "Merge Intervals on [[1,3], [2,6], [8,10], [15,18]]: how many intervals remain?", 3,
      "[1,3] and [2,6] overlap and merge into [1,6]. The result is [[1,6], [8,10], [15,18]]."),
    txt("M", "Insert Interval [4, 8] into [[1,2], [3,5], [6,7], [8,10], [12,16]]: write the result's endpoints in order, separated by spaces.", ["1 2 3 10 12 16"],
      "[4,8] overlaps [3,5], [6,7] and [8,10], so they merge into [3,10]. The result is [[1,2], [3,10], [12,16]]."),
    num("M", "Non-overlapping Intervals on [[1,2], [2,3], [3,4], [1,3]]: what is the minimum number to remove?", 1,
      "Sort by end and greedily keep [1,2], [2,3], [3,4]. Only [1,3] has to go. Touching endpoints don't overlap here."),
    num("M", "Minimum Number of Arrows to Burst Balloons for [[10,16], [2,8], [1,6], [7,12]]?", 2,
      "Sort by end. An arrow at 6 bursts [1,6] and [2,8], and an arrow at 12 bursts [7,12] and [10,16]."),
    num("M", "Meeting Rooms II for [[0,30], [5,10], [15,20]]: how many rooms are needed?", 2,
      "[0,30] overlaps both others, but [5,10] and [15,20] can share a room."),
    num("M", "Interval List Intersections of A = [[0,2], [5,10], [13,23], [24,25]] and B = [[1,5], [8,12], [15,24], [25,26]]: how many intersections are there?", 6,
      "[1,2], [5,5], [8,10], [15,23], [24,24], [25,25]. Two pointers: intersect the current pair, then advance whichever ends first."),
    txt("M", "Car Pooling with trips [[2,1,5], [3,3,7]] and capacity 4: can every trip be completed? Answer true or false.", ["false", "no"],
      "Between locations 3 and 5, 2 + 3 = 5 passengers are on board, which is more than 4. A difference array over locations (or a sweep) checks the peak."),
    cx("M", "What is the time complexity of merging n intervals this way?", `
def merge(iv):
    iv.sort()
    out = []
    for s, e in iv:
        if out and s <= out[-1][1]:
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])
    return out`, ["n log n"],
      "Sorting dominates: O(n log n). The merge scan itself is O(n)."),
    mc("M", "To keep the **most** non-overlapping intervals (activity selection), how should you sort?", ["By end time, keeping each interval that starts after the last kept end", "By start time, keeping the earliest start", "By length, shortest first", "By start time, descending"], 0,
      "Finishing earliest leaves the most room for what's left. That exchange argument is the classic greedy proof.", {
        notes: ["Correct.", "An early start can be very long.", "A short interval can still block two others.", "That doesn't help."],
      }),
    ord("M", "Order the steps of Merge Intervals.", [
      "Sort the intervals by start",
      "Start the output with the first interval",
      "For each next interval, if it starts at or before the last output's end, extend that end",
      "Otherwise, append it as a new interval",
    ], "After sorting, overlaps can only happen with the most recent merged interval."),
    ms("M", "For closed intervals [a, b] and [c, d], which conditions mean they overlap?", ["max(a, c) ≤ min(b, d)", "a ≤ d and c ≤ b", "b < c", "a = c only"], [0, 1],
      "Both forms say the same thing: neither interval ends before the other starts. b < c means they're disjoint."),
    num("M", "What is the total length covered by [[1,4], [2,5], [7,9]] (counting overlaps once)?", 6,
      "Merge into [1,5] (length 4) and [7,9] (length 2): 6."),
    num("H", "Meeting Rooms II for [[1,5], [2,6], [3,7], [6,8], [7,9]] (a meeting may start exactly when another ends): how many rooms are needed?", 3,
      "At time 3, [1,5], [2,6] and [3,7] are all running. Later, [6,8] reuses the room [2,6] frees, and [7,9] reuses [3,7]'s. Sort start and end times separately and sweep."),
    cx("M", "Meeting Rooms II with a min-heap of end times: what is the time complexity for n meetings?", `
import heapq

def rooms(iv):
    iv.sort()
    ends = []
    for s, e in iv:
        if ends and ends[0] <= s:
            heapq.heapreplace(ends, e)
        else:
            heapq.heappush(ends, e)
    return len(ends)`, ["n log n"],
      "Sorting is O(n log n), and each of n heap operations is O(log n)."),
  ],

  recursion: [
    trace("E", "What does f(5) return?", `
def f(n):
    if n == 0:
        return 0
    return n + f(n - 1)`, 15,
      "5 + 4 + 3 + 2 + 1 + 0 = 15. The recursion goes 6 frames deep."),
    trace("M", "How many total calls (including the first) does fib(5) make?", `
def fib(n):
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)`, 15,
      "C(n) = 1 + C(n − 1) + C(n − 2) with C(0) = C(1) = 1 gives 1, 1, 3, 5, 9, 15. Repeated subproblems are why naive Fibonacci is exponential."),
    num("M", "K-th Symbol in Grammar with n = 4 and k = 5 (rows 0 → 01 → 0110 → …): what is the symbol?", 1,
      "Row 4 is 01101001, and its 5th symbol is 1. Recursively, the second half of each row is the complement of the first half."),
    num("M", "Find the Winner of the Circular Game with n = 5 friends and k = 2: who wins?", 3,
      "Josephus: J(1) = 0 and J(n) = (J(n − 1) + k) mod n gives 0, 0, 2, 0, 2 (0-based), so friend 3 (1-based) wins."),
    txt("M", "Different Ways to Add Parentheses for \"2-1-1\": write the possible results in ascending order, separated by spaces.", ["0 2"],
      "(2 − 1) − 1 = 0 and 2 − (1 − 1) = 2. Split at every operator and combine the results of both sides."),
    cx("M", "What is the **space** complexity (call stack) of this function?", `
def count_down(n):
    if n == 0:
        return
    count_down(n - 1)`, ["n"],
      "n nested frames are live at the deepest point. That's why deep linear recursion can overflow the stack."),
    cx("M", "What is the time complexity of fast exponentiation?", `
def power(x, n):
    if n == 0:
        return 1
    half = power(x, n // 2)
    return half * half * (x if n % 2 else 1)`, ["log n"],
      "n halves on every call, so there are log n levels with O(1) work each. Calling power(x, n // 2) twice instead of reusing half would make it O(n)."),
    num("M", "How many moves does the Tower of Hanoi take for 5 disks?", 31,
      "T(n) = 2T(n − 1) + 1 gives 2ⁿ − 1 = 31."),
    trace("E", "What does digit_sum(9875) return?", `
def digit_sum(n):
    if n < 10:
        return n
    return n % 10 + digit_sum(n // 10)`, 29,
      "5 + 7 + 8 + 9 = 29."),
    ord("M", "Order these steps for writing a recursive function.", [
      "Define exactly what the function returns for an input",
      "Handle the base case(s)",
      "Reduce to a smaller subproblem and call yourself",
      "Combine the subresult(s) into the answer",
    ], "Trust the contract for smaller inputs (the inductive step) instead of tracing every call."),
    mc("M", "What usually causes a stack overflow in recursive code?", ["A missing or unreachable base case, or recursion that's too deep for the stack", "Using too many local variables in a loop", "Returning a value from every call", "Calling a function with two parameters"], 0,
      "Each call pushes a frame. Without a reachable base case, or with very deep recursion (e.g. 10⁶ levels), the stack runs out.", {
        notes: ["Correct.", "Loops don't grow the stack.", "Returning is normal.", "Parameter count doesn't matter."],
      }),
    ms("M", "Which techniques avoid a deep call stack?", ["Using an explicit stack data structure", "Rewriting tail recursion as a loop", "Tail-call optimisation, where the language guarantees it", "Memoising the function"], [0, 1, 2],
      "An explicit stack and loops keep the depth in heap memory or constant space. Memoisation cuts repeated work but not the depth of the first descent."),
    num("M", "Count Good Numbers for n = 4 (even indices hold an even digit, odd indices hold a prime digit)?", 400,
      "Even positions have 5 choices (0, 2, 4, 6, 8) and odd positions have 4 (2, 3, 5, 7): 5 × 4 × 5 × 4 = 400. For huge n, use fast modular exponentiation."),
    txt("H", "What does f(3) print? Write the numbers in order, separated by spaces.", ["1 2 1 3 1 2 1"],
      "f(n) prints f(n − 1)'s output, then n, then f(n − 1)'s output again: f(1) = 1, f(2) = 1 2 1, f(3) = 1 2 1 3 1 2 1. That's 2ⁿ − 1 prints, the Hanoi pattern.",
      { context: "```python\ndef f(n):\n    if n == 0:\n        return\n    f(n - 1)\n    print(n)\n    f(n - 1)\n```" }),
  ],

  backtracking: [
    num("E", "How many subsets does a set of 4 distinct elements have (including the empty set)?", 16,
      "Each element is in or out: 2⁴ = 16."),
    num("E", "How many permutations do 4 distinct elements have?", 24,
      "4! = 24."),
    num("M", "Permutations II on [1, 1, 2]: how many unique permutations are there?", 3,
      "[1,1,2], [1,2,1] and [2,1,1]. Skip a duplicate value when its equal predecessor hasn't been used at this depth."),
    num("M", "Subsets II on [1, 2, 2]: how many unique subsets are there?", 6,
      "[], [1], [2], [1,2], [2,2], [1,2,2]. Sort first and skip nums[i] == nums[i − 1] at the same depth."),
    num("M", "Combination Sum with candidates [2, 3, 6, 7] (reusable) and target 7: how many combinations are there?", 2,
      "[2, 2, 3] and [7]. Passing the same start index lets a candidate be reused without producing permutations of the same combination."),
    num("M", "Combination Sum II with candidates [10, 1, 2, 7, 6, 1, 5] (each used once) and target 8: how many unique combinations are there?", 4,
      "[1,1,6], [1,2,5], [1,7], [2,6]."),
    num("M", "Generate Parentheses for n = 4: how many valid strings are there?", 14,
      "The Catalan number C₄ = 14. Add '(' while open < n and ')' while close < open."),
    num("M", "Letter Combinations of a Phone Number for \"23\": how many combinations are there?", 9,
      "3 letters for 2 (abc) × 3 for 3 (def) = 9."),
    num("H", "How many distinct solutions does N-Queens have for n = 6?", 4,
      "n = 4 has 2, n = 6 has 4, and n = 8 has 92. Prune with sets for used columns and both diagonals (r − c and r + c)."),
    num("M", "Palindrome Partitioning of \"aab\": how many partitions are there?", 2,
      "[\"a\",\"a\",\"b\"] and [\"aa\",\"b\"]."),
    cx("M", "What is the time complexity of generating all subsets this way (n = len(nums))?", `
def subsets(nums):
    out, path = [], []
    def go(i):
        if i == len(nums):
            out.append(path[:])   # O(n) copy
            return
        go(i + 1)
        path.append(nums[i]); go(i + 1); path.pop()
    go(0)
    return out`, ["n * 2^n", "n 2^n", "2^n * n", "n*2^n"],
      "There are 2ⁿ leaves, and each copies a path of up to n elements: O(n · 2ⁿ)."),
    ord("M", "Order the core steps of a backtracking step.", [
      "If the partial solution is complete, record it and return",
      "For each candidate choice that is still valid",
      "Make the choice (add it to the path / mark it used)",
      "Recurse to extend the solution",
      "Undo the choice before trying the next one",
    ], "Choose, explore, un-choose. Undoing keeps one shared path instead of copying the state at every level."),
    mc("M", "In Combination Sum, why sort the candidates first?", ["So you can stop the loop as soon as a candidate exceeds the remaining target", "So the output is unique without any other step", "Because recursion needs sorted input", "To reduce memory to O(1)"], 0,
      "After sorting, once candidates[i] > remaining, every later one is too big as well, so break instead of continuing.", {
        notes: ["Correct.", "Uniqueness comes from the start index.", "It doesn't.", "Memory is unchanged."],
      }),
    ms("M", "Which steps avoid duplicate results when the input contains duplicates (e.g. Subsets II)?", ["Sort the input", "At the same depth, skip nums[i] if it equals nums[i − 1] and i > start", "Deduplicate the input before starting", "Collect results in a set at the end (works, but wasteful)"], [0, 1],
      "Sorting groups duplicates, and skipping at the same depth stops the same branch from repeating. Deduplicating the input loses valid answers like [2, 2]. A set works but explores redundant branches."),
    trace("M", "How many subsets of [1, 2, 3] does this count?", `
def count(nums, target):
    c = 0
    def go(i, s):
        nonlocal c
        if i == len(nums):
            c += s == target
            return
        go(i + 1, s)
        go(i + 1, s + nums[i])
    go(0, 0)
    return c

count([1, 2, 3], 3)`, 2,
      "Subsets summing to 3: {3} and {1, 2}."),
  ],

  trees: [
    num("E", "What is the maximum depth of the tree [3, 9, 20, null, null, 15, 7] (level order)?", 3,
      "The root is 3, its children are 9 and 20, and 20's children are 15 and 7. The deepest path has 3 nodes."),
    txt("E", "Inorder traversal of [1, null, 2, 3] (1's right child is 2, and 2's left child is 3): write the values separated by spaces.", ["1 3 2"],
      "Left, node, right: 1 has no left, so visit 1, then go to the subtree at 2. Its left child 3 comes first, then 2."),
    txt("M", "Level-order traversal of [3, 9, 20, null, null, 15, 7]: write the values separated by spaces.", ["3 9 20 15 7"],
      "BFS with a queue, level by level."),
    txt("M", "For the tree [1, 2, 3, 4, 5] (level order), write the **preorder** traversal separated by spaces.", ["1 2 4 5 3"],
      "Node, left, right: 1, then 2's subtree (2, 4, 5), then 3."),
    txt("M", "For the tree [1, 2, 3, 4, 5] (level order), write the **postorder** traversal separated by spaces.", ["4 5 2 3 1"],
      "Left, right, node: 4, 5, 2, then 3, then the root 1."),
    num("M", "Diameter of Binary Tree for [1, 2, 3, 4, 5]: how many edges are on the longest path?", 3,
      "4 → 2 → 1 → 3 (or 5 → 2 → 1 → 3) has 3 edges. At each node, combine left height + right height."),
    num("E", "How many nodes are in a perfect binary tree with 4 levels?", 15,
      "1 + 2 + 4 + 8 = 2⁴ − 1 = 15."),
    num("M", "What is the minimum number of levels of a binary tree holding 100 nodes?", 7,
      "6 levels hold at most 63 nodes and 7 levels hold up to 127, so you need at least 7."),
    txt("M", "Binary Tree Right Side View for [1, 2, 3, null, 5, null, 4]: write the visible values separated by spaces.", ["1 3 4"],
      "The last node of each level: 1, then 3, then 4. Run BFS per level, or DFS visiting the right child first."),
    num("H", "Binary Tree Maximum Path Sum for [−10, 9, 20, null, null, 15, 7]?", 42,
      "15 → 20 → 7 = 42. Each node returns its best downward gain max(0, …) and updates the global answer with node + leftGain + rightGain."),
    num("M", "Count Good Nodes in Binary Tree for [3, 1, 4, 3, null, 1, 5] (a node is good if nothing on the path from the root is greater)?", 4,
      "Good nodes: 3 (root), 4, the 3 under 1, and 5. Pass the maximum so far down the DFS."),
    txt("M", "What is the call-stack space of a recursive DFS on a binary tree of height h? Answer in Big-O.", bigOForms("h"),
      "One frame per level on the current path. That's O(log n) for a balanced tree but O(n) for a skewed one."),
    ord("M", "Order the steps to build a tree from preorder and inorder traversals.", [
      "Take the next value in preorder as the root",
      "Find that value's index in inorder (via a precomputed hash map)",
      "Recursively build the left subtree from the inorder slice left of that index",
      "Recursively build the right subtree from the slice to the right",
    ], "Preorder gives the roots in order, and inorder splits each subtree into left and right. The hash map keeps it O(n)."),
    ms("M", "With distinct values, which traversal pairs uniquely determine a binary tree?", ["Preorder + inorder", "Postorder + inorder", "Level order + inorder", "Preorder + postorder (for a general binary tree)"], [0, 1, 2],
      "Inorder separates the left and right subtrees, and the other traversal identifies the roots. Preorder + postorder can't tell a lone left child from a lone right child."),
    txt("M", "Zigzag Level Order of [3, 9, 20, null, null, 15, 7]: write the values in visit order, separated by spaces.", ["3 20 9 15 7"],
      "Level 0 left to right (3), level 1 right to left (20, 9), level 2 left to right (15, 7)."),
    num("M", "In the tree [3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], what is the lowest common ancestor of 5 and 4?", 5,
      "4 is in 5's subtree (5 → 2 → 4), so 5 itself is the LCA. A node can be its own ancestor."),
    txt("M", "Which inorder traversal uses O(1) extra space by temporarily threading right pointers back to ancestors?", ["Morris traversal", "Morris", "Morris inorder traversal"],
      "Morris traversal links each node's inorder predecessor back to it, walks the tree, then removes the links. O(n) time, O(1) extra space."),
  ],
};
