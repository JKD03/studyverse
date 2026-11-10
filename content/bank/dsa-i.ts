import type { QuizQuestion } from "../types";
import { cx, mc, ms, num, ord, trace, txt } from "./helpers";

// Third wave of DSA questions, part 3: stacks, monotonic structures, intervals, recursion, backtracking, trees.
export const dsaBankI: Record<string, QuizQuestion[]> = {
  "stacks-queues": [
    trace("M", "What does this print?", `
def eval_rpn(tokens):
    st = []
    for t in tokens:
        if t in "+-*/":
            b, a = st.pop(), st.pop()
            st.append(a + b if t == "+" else a - b if t == "-" else a * b if t == "*" else int(a / b))
        else:
            st.append(int(t))
    return st[0]
print(eval_rpn(["10", "6", "9", "3", "+", "-11", "*", "/", "*", "17", "+", "5", "+"]))`, 22, "The classic LeetCode example evaluates to 22."),
    trace("M", "What does this print?", `
def valid(s):
    pairs = {")": "(", "]": "[", "}": "{"}
    st = []
    for ch in s:
        if ch in pairs:
            if not st or st.pop() != pairs[ch]: return 0
        else:
            st.append(ch)
    return int(not st)
print(valid("([]{})") * 10 + valid("([)]"))`, 10, "The first is balanced, the second interleaves wrongly."),
    trace("H", "What does this print?", `
def decode(s):
    st, cur, k = [], "", 0
    for ch in s:
        if ch.isdigit(): k = k * 10 + int(ch)
        elif ch == "[": st.append((cur, k)); cur, k = "", 0
        elif ch == "]":
            prev, times = st.pop(); cur = prev + cur * times
        else: cur += ch
    return cur
print(len(decode("3[a2[bc]]")))`, 15, "a2[bc] = abcbc (5 chars), repeated 3 times = 15."),
    trace("H", "What does this print?", `
def calc(s):
    st, num, sign = [], 0, "+"
    for i, ch in enumerate(s):
        if ch.isdigit(): num = num * 10 + int(ch)
        if ch in "+-*/" or i == len(s) - 1:
            if sign == "+": st.append(num)
            elif sign == "-": st.append(-num)
            elif sign == "*": st.append(st.pop() * num)
            else: st.append(int(st.pop() / num))
            sign, num = ch, 0
    return sum(st)
print(calc("3+2*2-8/3"))`, 5, "3 + 4 − 2 = 5 (8/3 truncates to 2)."),
    trace("M", "What does this print?", `
from collections import deque
q = deque()
for x in [1, 2, 3]: q.append(x)
q.appendleft(0)
q.pop()
q.rotate(1)
print(q[0] * 100 + q[1] * 10 + q[2])`, 201, "[0,1,2,3] → pop → [0,1,2] → rotate(1) → [2,0,1]."),
    trace("H", "What does this print?", `
def simplify(path):
    st = []
    for part in path.split("/"):
        if part == "..":
            if st: st.pop()
        elif part and part != ".":
            st.append(part)
    return "/" + "/".join(st)
print(len(simplify("/a/./b/../../c/d//e/")))`, 6, "The result is /c/d/e, six characters."),
    trace("H", "What does this print?", `
class MinStack:
    def __init__(self): self.st = []
    def push(self, x): self.st.append((x, min(x, self.st[-1][1]) if self.st else x))
    def pop(self): self.st.pop()
    def get_min(self): return self.st[-1][1]
s = MinStack()
for x in [5, 3, 7, 2, 8]: s.push(x)
s.pop(); s.pop()
print(s.get_min())`, 3, "After popping 8 and 2, the minimum of [5, 3, 7] is 3."),
    trace("M", "What does this print?", `
def asteroids(a):
    st = []
    for x in a:
        while st and x < 0 < st[-1]:
            if st[-1] < -x: st.pop(); continue
            if st[-1] == -x: st.pop()
            break
        else:
            st.append(x)
    return len(st)
print(asteroids([10, 2, -5, 8, -8, 3]))`, 2, "−5 destroys 2 then dies on 10; 8 and −8 cancel; survivors 10 and 3."),
    mc("M", "A queue built from two stacks has amortised O(1) dequeue because…", ["Each element moves from the in-stack to the out-stack at most once", "Stacks are faster than queues", "Pop is O(1)", "It caches the front"], 0,
      "Every element is pushed and popped at most twice overall."),
    mc("H", "Implementing a stack with one queue: push is O(n) because…", ["You rotate the queue n − 1 times so the new element reaches the front", "Queues are slow", "You copy the queue", "It isn't; push is O(1)"], 0,
      "After appending, dequeue and re-enqueue all older elements."),
    mc("M", "Python's list.pop(0) is O(n). For a queue use…", ["list.pop()", "collections.deque.popleft()", "heapq", "list.remove"], 1, "deque has O(1) operations at both ends."),
    ms("H", "Which are classic stack applications?", ["Matching brackets", "Undo history", "Function call frames", "BFS on a graph", "Evaluating postfix expressions"], [0, 1, 2, 4], "BFS needs a queue."),
    num("M", "Push 1, 2, 3, pop, push 4, push 5, pop, pop. What is on top now?", 2, "Stack goes [1,2,3] → [1,2] → [1,2,4,5] → [1,2]."),
    txt("H", "What data structure does the shunting-yard algorithm use to hold operators?", ["stack", "a stack", "operator stack"], "Operators wait on a stack until precedence lets them out."),
    cx("M", "What is the time complexity for a string of length n?", `
def valid(s):
    st = []
    for ch in s:
        if ch in "([{": st.append(ch)
        elif not st or "([{"[")]}".index(ch)] != st.pop(): return False
    return not st`, ["n"], "Each character is pushed or popped once."),
    mc("H", "A circular buffer of capacity k uses head and size. The tail index is…", ["head + size", "(head + size) % k", "size % k", "(head − size) % k"], 1, "Wrapping with modulo keeps indices inside 0..k−1."),
    ord("M", "Order the steps to convert infix 'a + b * c' to postfix with shunting-yard.",
      ["Output a", "Push +", "Output b", "Push * (higher precedence than +)", "Output c", "Pop * then + to output"], "The result is a b c * +."),
    mc("M", "Which structure gives O(1) push, pop and access to the maximum?", ["A single stack", "A stack of (value, max so far) pairs", "A queue", "A heap only"], 1,
      "Each entry stores the running maximum, like MinStack."),
    mc("H", "Basic Calculator (with parentheses and unary minus) is usually solved by…", ["Recursion or a stack that saves (result, sign) at each '('", "Regex", "Sorting tokens", "A heap"], 0,
      "On '(' push the current result and sign; on ')' combine with the saved state."),
    num("H", "For a valid bracket string of length 2n, what is the largest possible stack depth if n = 6?", 6, "All opens first: (((((()))))) reaches depth 6."),
    mc("M", "BFS uses a queue rather than a stack because…", ["Queues are faster", "FIFO order explores nodes level by level", "Stacks can't hold nodes", "It saves memory"], 1, "A stack would turn it into DFS."),
    trace("M", "What does this print?", `
def remove_stars(s):
    st = []
    for ch in s:
        if ch == "*": st.pop()
        else: st.append(ch)
    return "".join(st)
print(len(remove_stars("leet**cod*e")))`, 5, "Result is 'lecoe'."),
    txt("M", "What is the term for a stack growing beyond its allotted memory, often from unbounded recursion?", ["stack overflow", "a stack overflow", "overflow"], "Stack overflow."),
    mc("H", "Design Hit Counter (hits in the last 300 s) with memory bounded independently of traffic uses…", ["A list of every timestamp", "300 buckets indexed by timestamp % 300, each storing (time, count)", "A heap", "A trie"], 1,
      "A fixed ring of buckets resets stale entries on write."),
  ],

  monotonic: [
    trace("M", "What does this print?", `
def daily_temps(t):
    ans, st = [0] * len(t), []
    for i, x in enumerate(t):
        while st and t[st[-1]] < x:
            j = st.pop(); ans[j] = i - j
        st.append(i)
    return ans
print(sum(daily_temps([73, 74, 75, 71, 69, 72, 76, 73])))`, 10, "Waits are [1,1,4,2,1,1,0,0], total 10."),
    trace("H", "What does this print?", `
def largest_rect(h):
    st, best = [], 0
    for i, x in enumerate(h + [0]):
        while st and h[st[-1]] >= x:
            height = h[st.pop()]
            left = st[-1] + 1 if st else 0
            best = max(best, height * (i - left))
        st.append(i)
    return best
print(largest_rect([2, 1, 5, 6, 2, 3]))`, 10, "Bars 5 and 6 form a 2-wide rectangle of height 5."),
    trace("H", "What does this print?", `
def trap(h):
    st, water = [], 0
    for i, x in enumerate(h):
        while st and h[st[-1]] < x:
            bottom = h[st.pop()]
            if not st: break
            w = i - st[-1] - 1
            water += (min(h[st[-1]], x) - bottom) * w
        st.append(i)
    return water
print(trap([0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]))`, 6, "Classic trapping rain water example."),
    trace("H", "What does this print?", `
from collections import deque
def window_max(a, k):
    dq, out = deque(), []
    for i, x in enumerate(a):
        while dq and a[dq[-1]] <= x: dq.pop()
        dq.append(i)
        if dq[0] <= i - k: dq.popleft()
        if i >= k - 1: out.append(a[dq[0]])
    return out
print(sum(window_max([1, 3, -1, -3, 5, 3, 6, 7], 3)))`, 29, "Maxima are 3, 3, 5, 5, 6, 7 → 29."),
    trace("H", "What does this print?", `
def sum_sub_mins(a):
    n, MOD = len(a), 10**9 + 7
    left, right, st = [0] * n, [0] * n, []
    for i in range(n):
        while st and a[st[-1]] > a[i]: st.pop()
        left[i] = i - st[-1] if st else i + 1
        st.append(i)
    st = []
    for i in range(n - 1, -1, -1):
        while st and a[st[-1]] >= a[i]: st.pop()
        right[i] = st[-1] - i if st else n - i
        st.append(i)
    return sum(a[i] * left[i] * right[i] for i in range(n)) % MOD
print(sum_sub_mins([3, 1, 2, 4]))`, 17, "Each element contributes value × (subarrays where it's the minimum)."),
    trace("M", "What does this print?", `
def next_greater_circular(a):
    n = len(a); ans = [-1] * n; st = []
    for i in range(2 * n):
        while st and a[st[-1]] < a[i % n]:
            ans[st.pop()] = a[i % n]
        if i < n: st.append(i)
    return ans
print(sum(next_greater_circular([1, 2, 1])))`, 3, "Answers are [2, -1, 2]; wrapping around lets the last 1 see the 2."),
    trace("H", "What does this print?", `
def remove_k(num, k):
    st = []
    for d in num:
        while k and st and st[-1] > d:
            st.pop(); k -= 1
        st.append(d)
    st = st[:len(st) - k]
    return int("".join(st).lstrip("0") or "0")
print(remove_k("1432219", 3))`, 1219, "Greedily drop larger digits before smaller ones."),
    trace("M", "What does this print?", `
class StockSpanner:
    def __init__(self): self.st = []
    def next(self, price):
        span = 1
        while self.st and self.st[-1][0] <= price:
            span += self.st.pop()[1]
        self.st.append((price, span))
        return span
s = StockSpanner()
print([s.next(p) for p in [100, 80, 60, 70, 60, 75, 85]][-1])`, 6, "85 spans back over 80, 60, 70, 60, 75 and itself."),
    mc("M", "Why is a monotonic stack pass O(n) despite the inner while loop?", ["The loop runs once", "Each index is pushed once and popped at most once", "It's actually O(n log n)", "Because the array is sorted"], 1, "Amortised: at most 2n stack operations."),
    mc("H", "For 'next smaller element', the stack is kept…", ["Increasing from bottom to top", "Decreasing from bottom to top", "Sorted alphabetically", "Unordered"], 0,
      "A smaller incoming element pops larger ones and becomes their answer."),
    mc("H", "Sum of Subarray Minimums uses > on one side and >= on the other to…", ["Speed up the loop", "Count subarrays with equal minimums exactly once", "Avoid overflow", "Handle negatives"], 1, "Ties are broken consistently so no subarray is double counted."),
    ms("M", "Which problems use a monotonic stack or deque?", ["Daily Temperatures", "Sliding Window Maximum", "Largest Rectangle in Histogram", "Merge Intervals", "Remove K Digits"], [0, 1, 2, 4], "Merge Intervals sorts instead."),
    num("M", "Monotonic deque on n = 10⁶ elements: at most how many total pops (front and back combined)?", 1000000, "Each index is removed at most once."),
    txt("H", "Maximal Rectangle in a binary matrix reduces each row to which earlier problem?", ["largest rectangle in histogram", "largest rectangle in a histogram", "histogram"], "Heights accumulate row by row."),
    cx("M", "What is the time complexity?", `
def next_greater(a):
    ans, st = [-1] * len(a), []
    for i, x in enumerate(a):
        while st and a[st[-1]] < x:
            ans[st.pop()] = x
        st.append(i)
    return ans`, ["n"], "Amortised linear."),
    mc("H", "Shortest Subarray with Sum at Least K (negatives allowed) uses a monotonic deque of…", ["Values", "Prefix sum indices kept increasing in prefix value", "Window lengths", "Negative numbers only"], 1,
      "Pop from the front while P[i] − P[front] ≥ k; pop from the back while P[back] ≥ P[i]."),
    ord("M", "Order the steps in Daily Temperatures.", ["Iterate i over temperatures", "While the stack top is colder than t[i], pop it and set its wait to i − top", "Push i", "Leftover indices keep wait 0"], "Stack holds days still waiting for a warmer day."),
    mc("M", "Remove Duplicate Letters (smallest lexicographic, each letter once) needs, besides a monotonic stack…", ["A heap", "The last index of each letter and an in-stack set", "Sorting", "A trie"], 1,
      "Pop a larger letter only if it appears again later."),
    num("H", "Histogram [6, 2, 5, 4, 5, 1, 6]: largest rectangle area?", 12, "Heights 5, 4, 5 give 4 × 3 = 12."),
    mc("H", "Jump Game VI (max score, jump up to k) runs in O(n) with…", ["DP plus a monotonic deque of the best dp values in the window", "BFS", "A heap only (O(n log n))", "Greedy"], 0, "The deque front is the best reachable score."),
    mc("M", "A monotonic stack finds, for every element, the nearest…", ["Equal element", "Greater/smaller element to one side", "Median", "Duplicate"], 1, "That's its defining use."),
    txt("M", "Which Python container supports O(1) pops from both ends for a monotonic queue?", ["deque", "collections.deque"], "collections.deque."),
    num("M", "Trapping rain water on [4, 2, 0, 3, 2, 5]: units trapped?", 9, "2 + 4 + 1 + 2 = 9."),
    mc("H", "132 Pattern is found in O(n) by scanning from the right with a decreasing stack and tracking…", ["The largest popped value as the '2' candidate", "The smallest value", "The count", "The median"], 0,
      "If any later element is below that candidate, a 1-3-2 exists."),
  ],

  intervals: [
    trace("M", "What does this print?", `
def merge(iv):
    iv.sort()
    out = [iv[0]]
    for s, e in iv[1:]:
        if s <= out[-1][1]: out[-1][1] = max(out[-1][1], e)
        else: out.append([s, e])
    return out
print(len(merge([[1, 3], [2, 6], [8, 10], [15, 18], [9, 12]])))`, 3, "[1,6], [8,12], [15,18]."),
    trace("H", "What does this print?", `
import heapq
def rooms(iv):
    iv.sort()
    heap = []
    for s, e in iv:
        if heap and heap[0] <= s: heapq.heapreplace(heap, e)
        else: heapq.heappush(heap, e)
    return len(heap)
print(rooms([[0, 30], [5, 10], [15, 20], [10, 15], [25, 35]]))`, 2, "At most two meetings overlap at any time."),
    trace("H", "What does this print?", `
def erase_overlap(iv):
    iv.sort(key=lambda x: x[1])
    end, keep = float("-inf"), 0
    for s, e in iv:
        if s >= end: keep += 1; end = e
    return len(iv) - keep
print(erase_overlap([[1, 2], [2, 3], [3, 4], [1, 3], [1, 5]]))`, 2, "Keep [1,2],[2,3],[3,4]; remove 2."),
    trace("M", "What does this print?", `
def arrows(points):
    points.sort(key=lambda p: p[1])
    count, end = 0, float("-inf")
    for s, e in points:
        if s > end: count += 1; end = e
    return count
print(arrows([[10, 16], [2, 8], [1, 6], [7, 12]]))`, 2, "Shoot at 6 and at 12."),
    trace("H", "What does this print?", `
def insert(iv, new):
    out, i = [], 0
    while i < len(iv) and iv[i][1] < new[0]: out.append(iv[i]); i += 1
    while i < len(iv) and iv[i][0] <= new[1]:
        new = [min(new[0], iv[i][0]), max(new[1], iv[i][1])]; i += 1
    out.append(new)
    out += iv[i:]
    return out
r = insert([[1, 2], [3, 5], [6, 7], [8, 10], [12, 16]], [4, 8])
print(len(r) * 100 + r[1][1])`, 310, "Merged into [3,10]; three intervals remain."),
    trace("H", "What does this print?", `
def intersect(A, B):
    i = j = total = 0
    while i < len(A) and j < len(B):
        lo, hi = max(A[i][0], B[j][0]), min(A[i][1], B[j][1])
        if lo <= hi: total += hi - lo
        if A[i][1] < B[j][1]: i += 1
        else: j += 1
    return total
print(intersect([[0, 2], [5, 10], [13, 23], [24, 25]], [[1, 5], [8, 12], [15, 24], [25, 26]]))`, 11, "Intersections [1,2], [5,5], [8,10], [15,23], [24,24], [25,25] have lengths 1 + 0 + 2 + 8 + 0 + 0 = 11."),
    trace("M", "What does this print?", `
events = []
for s, e in [[1, 4], [2, 5], [7, 9], [3, 6]]:
    events += [(s, 1), (e, -1)]
events.sort()
cur = best = 0
for _, d in events:
    cur += d; best = max(best, cur)
print(best)`, 3, "Times 3–4 have three intervals open."),
    mc("M", "Why sort by END time for the maximum number of non-overlapping intervals?", ["It's faster", "Finishing earliest leaves the most room for later intervals", "Start times may be equal", "It avoids overflow"], 1, "The classic activity-selection exchange argument."),
    mc("H", "In the sweep-line count, events at the same time are sorted (time, −1) before (time, +1) when…", ["Intervals are closed [s, e]", "Intervals are half-open [s, e), so an end and a start at the same time don't overlap", "Always", "Never"], 1,
      "Processing ends first means touching intervals aren't counted together."),
    ms("M", "Which problems are interval problems?", ["Meeting Rooms II", "Merge Intervals", "Non-overlapping Intervals", "Two Sum", "Minimum Arrows to Burst Balloons"], [0, 1, 2, 4], "Two Sum is hashing."),
    num("M", "Intervals [1,5], [2,3], [4,8], [9,10]: how many remain after merging overlaps?", 2, "[1,8] and [9,10]."),
    txt("H", "Which tree structure answers 'all intervals overlapping a point' in O(log n + k)?", ["interval tree", "an interval tree", "segment tree"], "An interval tree (or a segment tree over coordinates)."),
    cx("M", "What is the time complexity of merging n intervals?", `
def merge(iv):
    iv.sort()
    out = [iv[0]]
    for s, e in iv[1:]:
        if s <= out[-1][1]:
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])
    return out`, ["n log n"], "Sorting dominates."),
    mc("H", "Employee Free Time across k sorted schedules (N intervals total) is best done by…", ["Merging all intervals with a heap and reporting gaps: O(N log k)", "Brute force over all times", "Union-find", "DP"], 0, "A k-way merge yields intervals in start order."),
    ord("M", "Order the steps for Meeting Rooms II with a heap.", ["Sort meetings by start", "For each meeting, if the earliest end ≤ its start, pop that room", "Push the meeting's end time", "Answer = largest heap size (or final size)"], "The heap holds end times of rooms in use."),
    mc("M", "Two intervals [a, b] and [c, d] overlap iff…", ["a < c", "max(a, c) ≤ min(b, d)", "b == c only", "a + b > c + d"], 1, "The intersection is non-empty."),
    mc("H", "My Calendar I (book if no overlap) in O(log n) per booking uses…", ["A sorted structure (balanced BST / SortedList) to check the neighbours", "A list scanned each time", "A heap", "A hash map"], 0, "Only the predecessor and successor can conflict."),
    num("H", "Minimum arrows for balloons [[1,2],[2,3],[3,4],[4,5]]?", 2, "Shoot at 2 (bursting the first two) and at 4."),
    mc("M", "Interval List Intersections advances the pointer whose interval…", ["Starts first", "Ends first", "Is longer", "Is shorter"], 1, "That interval can't intersect anything further in the other list."),
    txt("M", "What is the name of processing sorted start/end points with a running count?", ["sweep line", "line sweep", "sweep-line", "sweepline"], "A sweep line."),
    mc("H", "Data Stream as Disjoint Intervals (add number, return merged intervals) is efficient with…", ["A sorted map of start → end, merging with neighbours on insert", "Re-sorting everything each time", "A heap", "A queue"], 0, "Each add checks only adjacent intervals."),
    num("M", "Car Pooling-style: trips (2 people, 1→5) and (3 people, 5→7). Peak passengers if drop-off happens before pick-up at stop 5?", 3, "The two trips don't overlap at 5."),
    mc("M", "Merging intervals that touch, like [1,2] and [2,3], depends on…", ["Whether the problem treats intervals as closed", "Sorting order", "The language", "Nothing; they always merge"], 0, "Merge Intervals uses closed intervals so they merge; Meeting Rooms treats them as non-overlapping."),
  ],

  recursion: [
    trace("M", "What does this print?", `
def power(x, n):
    if n == 0: return 1
    half = power(x, n // 2)
    return half * half * (x if n % 2 else 1)
print(power(3, 13) % 1000)`, 323, "3¹³ = 1594323."),
    trace("H", "What does this print?", `
calls = 0
def fib(n):
    global calls
    calls += 1
    return n if n < 2 else fib(n - 1) + fib(n - 2)
fib(10)
print(calls)`, 177, "Naive Fibonacci makes 2·F(11) − 1 = 177 calls."),
    trace("M", "What does this print?", `
def hanoi(n):
    return 0 if n == 0 else 2 * hanoi(n - 1) + 1
print(hanoi(10))`, 1023, "2¹⁰ − 1 moves."),
    trace("H", "What does this print?", `
def josephus(n, k):
    return 0 if n == 1 else (josephus(n - 1, k) + k) % n
print(josephus(7, 3) + 1)`, 4, "With 7 people counting by 3, position 4 survives."),
    trace("H", "What does this print?", `
def kth_grammar(n, k):
    if n == 1: return 0
    parent = kth_grammar(n - 1, (k + 1) // 2)
    return parent if k % 2 else 1 - parent
print(sum(kth_grammar(4, k) for k in range(1, 9)))`, 4, "Row 4 is 01101001, which has four 1s."),
    trace("M", "What does this print?", `
def digits_sum(n):
    return n if n < 10 else digits_sum(sum(int(d) for d in str(n)))
print(digits_sum(987654321))`, 9, "The digital root of a multiple of 9 is 9."),
    trace("H", "What does this print?", `
def count_paths(r, c, memo={}):
    if r == 0 or c == 0: return 1
    if (r, c) not in memo:
        memo[(r, c)] = count_paths(r - 1, c) + count_paths(r, c - 1)
    return memo[(r, c)]
print(count_paths(3, 3))`, 20, "C(6, 3) = 20 lattice paths."),
    mc("M", "What is the recursion depth of merge sort on n elements?", ["O(1)", "O(log n)", "O(n)", "O(n log n)"], 1, "Each level halves the input."),
    mc("H", "Python doesn't optimise tail calls. A tail-recursive function on n = 10⁵ will…", ["Run fine", "Hit RecursionError at the default limit of ~1000", "Be converted to a loop", "Run out of heap"], 1, "Rewrite as a loop or raise the limit carefully."),
    mc("H", "Master theorem: T(n) = 2T(n/2) + O(n) gives…", ["O(n)", "O(n log n)", "O(n²)", "O(log n)"], 1, "a = b^d, so O(n^d log n)."),
    mc("H", "T(n) = 3T(n/2) + O(n) (Karatsuba) gives…", ["O(n log n)", "O(n^log₂3) ≈ O(n^1.585)", "O(n²)", "O(n)"], 1, "a > b^d, so the leaves dominate."),
    ms("M", "Which must every correct recursive function have?", ["A base case", "Progress toward the base case", "A global variable", "Memoisation", "A return value"], [0, 1], "Memoisation is optional; void recursion is fine."),
    num("M", "How many moves does Tower of Hanoi need for 6 discs?", 63, "2⁶ − 1."),
    txt("H", "What is a function call called that is the very last thing a function does?", ["tail call", "a tail call", "tail recursion"], "A tail call; languages with TCO reuse the frame."),
    cx("M", "What is the time complexity?", `
def power(x, n):
    if n == 0:
        return 1
    half = power(x, n // 2)
    return half * half * (x if n % 2 else 1)`, ["log n"], "n halves each call."),
    cx("H", "What is the time complexity?", `
def f(n):
    if n <= 1:
        return 1
    return f(n - 1) + f(n - 1)`, ["2^n", "2**n"], "Two calls per level, n levels."),
    ord("M", "Order the steps of designing a recursive solution.", ["Define what the function returns for an input", "Write the base case", "Assume it works for smaller inputs (leap of faith)", "Combine sub-results into the answer"], "Specification, base, trust, combine."),
    mc("M", "Memoising a recursive function changes naive Fibonacci from O(2ⁿ) to…", ["O(n log n)", "O(n)", "O(1)", "O(n²)"], 1, "Each value computed once."),
    num("H", "T(n) = T(n − 1) + O(n) solves to O(n^k). What is k?", 2, "1 + 2 + … + n = O(n²)."),
    mc("H", "Mutual recursion means…", ["A function calls itself twice", "Two or more functions call each other", "Recursion with memoisation", "Recursion in a loop"], 1, "e.g. is_even ↔ is_odd."),
    mc("M", "Each recursive call uses stack memory. Recursive DFS on a 10⁶-node path graph risks…", ["Nothing", "Stack overflow", "Wrong answers only", "Heap fragmentation"], 1, "Use an explicit stack for deep graphs."),
    txt("M", "What is the recursive principle 'solve smaller subproblems, then combine' called?", ["divide and conquer", "divide-and-conquer", "divide & conquer"], "Divide and conquer."),
    num("M", "How many times does `def f(n): return 1 if n == 0 else f(n - 1)` get called for f(5)?", 6, "f(5) down to f(0)."),
    mc("H", "Pow(x, n) with n = −2³¹ in Java/C++: the pitfall is…", ["Floating point", "Negating n overflows a 32-bit int", "Recursion depth", "Division by zero"], 1, "Use a long before negating."),
    trace("M", "What does this print?", `
def rev(s):
    return s if len(s) <= 1 else rev(s[1:]) + s[0]
print(len(rev("recursion")) + (rev("abc") == "cba"))`, 10, "Length 9, and the reversal is correct (+1)."),
  ],

  backtracking: [
    trace("M", "What does this print?", `
def subsets(nums):
    out = []
    def go(i, cur):
        if i == len(nums): out.append(cur[:]); return
        go(i + 1, cur)
        cur.append(nums[i]); go(i + 1, cur); cur.pop()
    go(0, [])
    return out
print(len(subsets([1, 2, 3, 4])))`, 16, "2⁴ subsets."),
    trace("H", "What does this print?", `
def n_queens(n):
    cols, d1, d2 = set(), set(), set()
    def go(r):
        if r == n: return 1
        total = 0
        for c in range(n):
            if c in cols or r - c in d1 or r + c in d2: continue
            cols.add(c); d1.add(r - c); d2.add(r + c)
            total += go(r + 1)
            cols.remove(c); d1.remove(r - c); d2.remove(r + c)
        return total
    return go(0)
print(n_queens(6))`, 4, "The 6-queens puzzle has 4 solutions."),
    trace("H", "What does this print?", `
def combo_sum(cands, target):
    out = []
    def go(start, rem, cur):
        if rem == 0: out.append(cur[:]); return
        for i in range(start, len(cands)):
            if cands[i] > rem: break
            cur.append(cands[i]); go(i, rem - cands[i], cur); cur.pop()
    go(0, target, [])
    return len(out)
print(combo_sum([2, 3, 5], 8))`, 3, "[2,2,2,2], [2,3,3], [3,5]."),
    trace("H", "What does this print?", `
def subsets_dup(nums):
    nums.sort(); out = []
    def go(start, cur):
        out.append(cur[:])
        for i in range(start, len(nums)):
            if i > start and nums[i] == nums[i - 1]: continue
            cur.append(nums[i]); go(i + 1, cur); cur.pop()
    go(0, [])
    return len(out)
print(subsets_dup([1, 2, 2, 2]))`, 8, "Choose 0..3 copies of 2 (4 ways) × with/without 1 = 8."),
    trace("M", "What does this print?", `
def parens(n):
    out = []
    def go(s, o, c):
        if len(s) == 2 * n: out.append(s); return
        if o < n: go(s + "(", o + 1, c)
        if c < o: go(s + ")", o, c + 1)
    go("", 0, 0)
    return len(out)
print(parens(4))`, 14, "The 4th Catalan number."),
    trace("H", "What does this print?", `
def perms_unique(nums):
    nums.sort(); used = [False] * len(nums); count = 0
    def go(depth):
        nonlocal count
        if depth == len(nums): count += 1; return
        for i in range(len(nums)):
            if used[i] or (i and nums[i] == nums[i - 1] and not used[i - 1]): continue
            used[i] = True; go(depth + 1); used[i] = False
    go(0)
    return count
print(perms_unique([1, 1, 2, 2]))`, 6, "4! / (2!·2!) = 6."),
    trace("H", "What does this print?", `
def exist(board, word):
    R, C = len(board), len(board[0])
    def go(r, c, i):
        if i == len(word): return True
        if not (0 <= r < R and 0 <= c < C) or board[r][c] != word[i]: return False
        tmp, board[r][c] = board[r][c], "#"
        ok = any(go(r + dr, c + dc, i + 1) for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        board[r][c] = tmp
        return ok
    return any(go(r, c, 0) for r in range(R) for c in range(C))
b = [list("ABCE"), list("SFCS"), list("ADEE")]
print(int(exist(b, "ABCCED")) * 10 + int(exist(b, "ABCB")))`, 10, "ABCCED exists; ABCB would reuse B."),
    trace("M", "What does this print?", `
def palin_parts(s):
    out = []
    def go(start, cur):
        if start == len(s): out.append(cur[:]); return
        for end in range(start + 1, len(s) + 1):
            p = s[start:end]
            if p == p[::-1]: cur.append(p); go(end, cur); cur.pop()
    go(0, [])
    return len(out)
print(palin_parts("aab"))`, 2, "[a,a,b] and [aa,b]."),
    mc("M", "What distinguishes backtracking from plain brute force?", ["It uses recursion", "It abandons (prunes) partial candidates as soon as they can't lead to a solution", "It uses DP", "It sorts first"], 1, "Pruning is the whole point."),
    mc("H", "Why sort candidates in Combination Sum and `break` when cands[i] > remaining?", ["Required for correctness", "All later candidates are larger too, so the branch can stop", "To dedupe", "It's faster to sort"], 1, "A sorted order makes pruning a break, not a continue."),
    mc("H", "Permutations II's skip condition `nums[i] == nums[i−1] and not used[i−1]` ensures…", ["Equal values are used in a fixed left-to-right order, so duplicates aren't generated", "Faster runtime only", "Every value is used", "Sorted output"], 0, "Only the first unused copy may start a branch at a given depth."),
    ms("H", "Which are backtracking problems?", ["N-Queens", "Sudoku Solver", "Word Search", "Dijkstra", "Generate Parentheses"], [0, 1, 2, 4], "Dijkstra is greedy with a heap."),
    num("M", "How many permutations does [1, 2, 3, 4, 5] have?", 120, "5!."),
    num("H", "How many 3-element combinations of 7 items?", 35, "C(7, 3) = 35."),
    txt("M", "Undoing a choice after the recursive call returns is called…", ["backtracking", "backtrack", "unchoose", "undo"], "Choose, explore, unchoose."),
    cx("H", "What is the time complexity of generating all subsets (including copying each)?", `
def subsets(nums):
    out = []
    def go(i, cur):
        if i == len(nums):
            out.append(cur[:])
            return
        go(i + 1, cur)
        cur.append(nums[i]); go(i + 1, cur); cur.pop()
    go(0, [])
    return out`, ["n * 2^n", "n*2^n", "n 2^n", "2^n * n"], "2ⁿ leaves, each copied in O(n)."),
    ord("M", "Order the steps of a backtracking routine.", ["Check whether the current state is a complete solution", "Loop over candidate choices", "Skip choices that violate constraints", "Make the choice and recurse", "Undo the choice"], "Goal test, choices, prune, choose/recurse, unchoose."),
    mc("M", "Word Search marks visited cells by temporarily overwriting them because…", ["It saves a visited set (O(1) extra space) and is restored on return", "Strings are immutable", "It's required by the problem", "It's faster than recursion"], 0, "The board is restored before returning."),
    mc("H", "Sudoku Solver speeds up dramatically by choosing next…", ["The first empty cell", "The empty cell with the fewest legal digits (MRV heuristic)", "A random cell", "The last cell"], 1, "Most-constrained-first prunes the tree early."),
    num("M", "Letter Combinations of a Phone Number for '234' (3 letters each) gives how many strings?", 27, "3 × 3 × 3."),
    mc("M", "Combination Sum allows reuse of a candidate. The recursive call passes…", ["i + 1", "i", "0", "start + 1"], 1, "Passing i allows the same candidate again; i + 1 would forbid reuse."),
    txt("H", "Name the counting sequence for valid parentheses strings with n pairs.", ["catalan", "catalan numbers", "catalan number"], "Catalan numbers: 1, 1, 2, 5, 14, 42, …"),
    mc("H", "Word Search II (many words) is fast because…", ["Each word is searched separately", "A trie of all words lets one DFS check every word prefix at once, pruning dead prefixes", "It uses DP", "It sorts words"], 1, "Remove found words from the trie to prune further."),
    num("H", "N-Queens on an 8×8 board has how many solutions?", 92, "The classic answer: 92 (12 unique up to symmetry)."),
  ],

  trees: [
    trace("M", "What does this print?", `
class T:
    def __init__(self, v, l=None, r=None): self.v, self.l, self.r = v, l, r
root = T(3, T(9), T(20, T(15), T(7)))
def depth(n): return 0 if not n else 1 + max(depth(n.l), depth(n.r))
print(depth(root))`, 3, "The longest root-to-leaf path is 3 → 20 → 15."),
    trace("H", "What does this print?", `
class T:
    def __init__(self, v, l=None, r=None): self.v, self.l, self.r = v, l, r
root = T(1, T(2, T(4), T(5)), T(3))
best = 0
def h(n):
    global best
    if not n: return 0
    a, b = h(n.l), h(n.r)
    best = max(best, a + b)
    return 1 + max(a, b)
h(root)
print(best)`, 3, "Diameter path 4 → 2 → 1 → 3 has 3 edges."),
    trace("H", "What does this print?", `
class T:
    def __init__(self, v, l=None, r=None): self.v, self.l, self.r = v, l, r
root = T(-10, T(9), T(20, T(15), T(7)))
best = float("-inf")
def gain(n):
    global best
    if not n: return 0
    a, b = max(gain(n.l), 0), max(gain(n.r), 0)
    best = max(best, n.v + a + b)
    return n.v + max(a, b)
gain(root)
print(best)`, 42, "15 + 20 + 7 = 42."),
    trace("M", "What does this print?", `
from collections import deque
class T:
    def __init__(self, v, l=None, r=None): self.v, self.l, self.r = v, l, r
root = T(1, T(2, None, T(5)), T(3, None, T(4)))
q, right = deque([root]), []
while q:
    for i in range(len(q)):
        n = q.popleft()
        if i == 0: right.append(n.v)
        if n.r: q.append(n.r)
        if n.l: q.append(n.l)
print(sum(right))`, 8, "Right side view is 1, 3, 4."),
    trace("H", "What does this print?", `
class T:
    def __init__(self, v, l=None, r=None): self.v, self.l, self.r = v, l, r
def build(pre, ino):
    if not pre: return None
    root = T(pre[0]); k = ino.index(pre[0])
    root.l = build(pre[1:k + 1], ino[:k])
    root.r = build(pre[k + 1:], ino[k + 1:])
    return root
def post(n): return post(n.l) + post(n.r) + [n.v] if n else []
print(int("".join(map(str, post(build([3, 9, 2, 1, 7], [9, 3, 1, 2, 7]))))))`, 91723, "Rebuild, then post-order gives 9 1 7 2 3."),
    trace("H", "What does this print?", `
class T:
    def __init__(self, v, l=None, r=None): self.v, self.l, self.r = v, l, r
a, b = T(6), T(4)
root = T(3, T(5, a, T(2, T(7), b)), T(1, T(0), T(8)))
def lca(n, p, q):
    if not n or n is p or n is q: return n
    L, R = lca(n.l, p, q), lca(n.r, p, q)
    return n if L and R else L or R
print(lca(root, a, b).v)`, 5, "6 and 4 are both under node 5."),
    trace("M", "What does this print?", `
class T:
    def __init__(self, v, l=None, r=None): self.v, self.l, self.r = v, l, r
root = T(5, T(4, T(11, T(7), T(2))), T(8, T(13), T(4, None, T(1))))
def has(n, s):
    if not n: return False
    if not n.l and not n.r: return s == n.v
    return has(n.l, s - n.v) or has(n.r, s - n.v)
print(int(has(root, 22)))`, 1, "5 → 4 → 11 → 2 sums to 22."),
    trace("H", "What does this print?", `
class T:
    def __init__(self, v, l=None, r=None): self.v, self.l, self.r = v, l, r
root = T(1, T(2, T(3), T(4)), T(5))
order, st, cur = [], [], root
while st or cur:
    while cur: st.append(cur); cur = cur.l
    cur = st.pop(); order.append(cur.v); cur = cur.r
print(int("".join(map(str, order))))`, 32415, "Iterative in-order: 3 2 4 1 5."),
    mc("M", "Which traversal of a BST gives sorted order?", ["Pre-order", "In-order", "Post-order", "Level order"], 1, "Left, node, right."),
    mc("H", "Morris traversal achieves O(1) extra space by…", ["Using a queue", "Temporarily threading each in-order predecessor's right pointer back to the current node", "Deleting nodes", "Recursion"], 1, "Threads are removed on the second visit."),
    mc("H", "Serialise/deserialise a binary tree uniquely with one pre-order list requires…", ["Nothing else", "Null markers for missing children", "In-order too, always", "Sorting"], 1, "With null markers, pre-order alone is unambiguous."),
    ms("M", "Which problems use post-order (children first) reasoning?", ["Diameter of Binary Tree", "Binary Tree Maximum Path Sum", "Balanced Binary Tree", "Right Side View", "Lowest Common Ancestor"], [0, 1, 2, 4], "Right side view is level-order."),
    num("M", "A perfect binary tree of height 4 (root at depth 0, 5 levels) has how many nodes?", 31, "2⁵ − 1."),
    num("H", "How many structurally distinct binary trees have 5 nodes?", 42, "The 5th Catalan number."),
    txt("M", "A tree where every level is full except possibly the last, filled left to right, is called…", ["complete binary tree", "complete", "a complete binary tree"], "Heaps are complete binary trees."),
    cx("M", "What is the time complexity?", `
def depth(n):
    if not n:
        return 0
    return 1 + max(depth(n.l), depth(n.r))`, ["n"], "Each node once."),
    cx("H", "What is the worst-case time complexity of this balanced check?", `
def height(n):
    return 0 if not n else 1 + max(height(n.l), height(n.r))
def balanced(n):
    if not n:
        return True
    return abs(height(n.l) - height(n.r)) <= 1 and balanced(n.l) and balanced(n.r)`, ["n^2", "n**2", "n²"], "On a skewed tree, height is recomputed at every node."),
    ord("H", "Order the steps to build a tree from preorder and inorder in O(n).", ["Map each inorder value to its index", "Take the next preorder value as the root", "Split the inorder range at the root's index", "Build the left subtree, then the right"], "A moving preorder index avoids slicing."),
    mc("M", "Level-order traversal uses…", ["A stack", "A queue", "A heap", "Recursion only"], 1, "BFS by levels."),
    mc("H", "Count Good Nodes (no larger value on the root path) passes down…", ["The path sum", "The maximum value seen on the path so far", "The depth", "The parent only"], 1, "A node is good if its value ≥ that maximum."),
    num("M", "A binary tree has 10 leaves and every internal node has exactly 2 children. How many internal nodes?", 9, "In a full binary tree, internal = leaves − 1."),
    mc("H", "Vertical Order Traversal groups nodes by column; ties in the same row and column are ordered by…", ["Insertion", "Value", "Depth only", "Left child first"], 1, "LeetCode 987 sorts ties by value."),
    txt("H", "Name the traversal order: node, left, right.", ["preorder", "pre-order", "pre order"], "Pre-order."),
  ],
};
