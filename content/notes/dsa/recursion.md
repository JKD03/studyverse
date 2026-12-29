## How many files are in this folder?

A folder has two files and three folders inside it. A loop over the first level misses everything deeper, and you cannot know how many loops to write.

Count the direct files and ask the same question of each smaller folder. An empty folder contributes zero. This stopping case makes the repeated question safe for a finite folder tree.

## The basics

**Recursion** is when a function calls itself. It's useful whenever a problem contains a smaller copy of itself: the sum of a list is the first element plus the sum of the rest; a folder's size is its files plus the sizes of its subfolders; a tree is a node plus smaller trees.

```python
def sum_list(a):
    if not a:                 # base case: empty list
        return 0
    return a[0] + sum_list(a[1:])   # smaller problem: the rest of the list
```

Every recursive function needs a way to stop. Without a base case, it calls itself forever (until the program runs out of stack memory).

A helpful analogy: you're in a queue and want to know your position. You ask the person in front, who asks the person in front of them, and so on. The first person knows they're number 1 (base case). Each answer comes back and everyone adds 1 (combine).

## Intuition

A recursive function solves a problem by solving smaller versions of the same problem. Three parts:

1. **Base case** — the smallest input, answered directly.
2. **Recursive case** — reduce the input and call yourself.
3. **Combine** — build this answer from the sub-answers.

The trick is to **trust the recursive call**: assume `solve(n − 1)` is correct and only reason about one level.

This "leap of faith" is just mathematical induction: if the base case is right, and each level is right *assuming* the smaller level is right, then every level is right.

### A worked example: reverse a string

```python
def reverse(s):
    if len(s) <= 1:
        return s                       # base case
    return reverse(s[1:]) + s[0]       # trust: reverse(rest) is correct
```

Don't trace all the calls in your head. Ask only: if `reverse("ello")` returns `"olle"`, does `reverse("hello")` return `"olle" + "h"`? Yes. Done.

## The call stack

Each call gets a stack frame holding its parameters and locals. Depth d means O(d) memory. Very deep recursion (≈10⁴–10⁵ frames) can overflow the stack — Python's default limit is 1000.

```text
fact(3)
 └─ 3 * fact(2)
        └─ 2 * fact(1)
               └─ 1          ← base case; frames unwind back up
```

Work can happen **on the way down** (before the recursive call) or **on the way back up** (after it). Printing a list forwards vs backwards shows the difference:

```python
def print_forward(node):
    if not node: return
    print(node.val)            # before the call: forward order
    print_forward(node.next)

def print_backward(node):
    if not node: return
    print_backward(node.next)
    print(node.val)            # after the call: reverse order
```

## Recursion trees and cost

Cost = (number of calls) × (work per call).

```text
fib(5)
├── fib(4)
│   ├── fib(3) …
│   └── fib(2) …
└── fib(3) …          ← repeated subtree → exponential, ≈ φⁿ calls
```

When the same subproblem repeats, memoise it — that's the doorway to dynamic programming.

```python
from functools import lru_cache

@lru_cache(maxsize=None)
def fib(n):
    if n < 2: return n
    return fib(n - 1) + fib(n - 2)     # now O(n): each n computed once
```

| Shape of recursion | Calls | Typical cost |
|---|---|---|
| One call, size − 1 (`f(n−1)`) | n | O(n) |
| One call, size / 2 (`f(n/2)`) | log n | O(log n) |
| Two calls, size / 2, O(n) combine | merge-sort tree | O(n log n) |
| Two calls, size − 1 | 2ⁿ | O(2ⁿ) |
| n choices, depth n | n! | O(n!) (permutations) |

## Divide and conquer: fast power

```python
def my_pow(x, n):
    if n < 0:
        x, n = 1 / x, -n
    if n == 0:
        return 1.0
    half = my_pow(x, n // 2)
    return half * half * (x if n % 2 else 1)
```

```cpp
double myPow(double x, long long n) {
    if (n < 0) { x = 1 / x; n = -n; }
    if (n == 0) return 1.0;
    double half = myPow(x, n / 2);
    return n % 2 ? half * half * x : half * half;
}
```

```java
double myPow(double x, long n) {
    if (n < 0) { x = 1 / x; n = -n; }
    if (n == 0) return 1.0;
    double half = myPow(x, n / 2);
    return n % 2 == 1 ? half * half * x : half * half;
}
```

Note `long` for n: negating `Integer.MIN_VALUE` overflows.

Divide and conquer has three steps: **divide** the input (here, halve n), **conquer** each part recursively, **combine** the results. Merge sort, quick sort, binary search, and "count inversions" all follow the same shape.

## Recursion on trees and lists

Trees are recursive by definition, so most tree functions are three lines:

```python
def max_depth(root):
    if not root:
        return 0
    return 1 + max(max_depth(root.left), max_depth(root.right))
```

Merging two sorted linked lists recursively:

```python
def merge_lists(a, b):              # merge two sorted linked lists
    if not a or not b:
        return a or b
    if a.val <= b.val:
        a.next = merge_lists(a.next, b)
        return a
    b.next = merge_lists(a, b.next)
    return b
```

## Recurrences on structure

- **K-th Symbol in Grammar**: row n's first half equals row n−1; the second half is its complement. Recurse on `k` within the half.
- **Josephus**: `winner(n, k) = (winner(n − 1, k) + k) % n` with `winner(1) = 0`.
- **Different Ways to Add Parentheses**: split at each operator, combine all left × right results (memoise substrings).
- **Tower of Hanoi**: move n−1 discs out of the way, move the biggest, move n−1 back on top: 2ⁿ − 1 moves.

```python
def hanoi(n, src, dst, via, moves):
    if n == 0: return
    hanoi(n - 1, src, via, dst, moves)
    moves.append((src, dst))
    hanoi(n - 1, via, dst, src, moves)
```

## Generating things: recursion with choices

Recursion is the natural way to enumerate: at each step, make a choice and recurse for the rest. This is the bridge to backtracking.

```python
def subsets(nums):
    out = []
    def go(i, cur):
        if i == len(nums):
            out.append(cur[:])
            return
        go(i + 1, cur)                 # choice 1: skip nums[i]
        cur.append(nums[i])
        go(i + 1, cur)                 # choice 2: take nums[i]
        cur.pop()                      # undo the choice
    go(0, [])
    return out
```

Two choices per element, depth n → 2ⁿ subsets.

## Recursion → iteration

Tail-recursive functions convert directly into loops. Others need an explicit stack — useful when depth may exceed limits (DFS on a 10⁵-node path).

```python
def inorder_iterative(root):
    out, stack, node = [], [], root
    while node or stack:
        while node:                    # go as far left as possible
            stack.append(node)
            node = node.left
        node = stack.pop()
        out.append(node.val)
        node = node.right
    return out
```

A function is **tail-recursive** when the recursive call is the very last thing it does (nothing to combine afterwards). Some languages turn tail calls into loops automatically; Python, Java and (by default) C++ don't, so deep tail recursion can still overflow.

## How to design a recursive solution

1. **Define the function in words**, including what it returns: "`height(node)` returns the number of nodes on the longest path from `node` down to a leaf."
2. **Base case(s)**: empty input, a single element, `null` node.
3. **Assume** the function works on smaller inputs.
4. **Combine** the smaller answers into this one.
5. **Check progress**: every call must get closer to a base case.

## Complexity

Time = total work across the call tree; space = the deepest chain of frames (plus anything you allocate). Slicing (`a[1:]`) in each call copies the list and quietly adds O(n) per call: pass an index instead.

## Going deeper

- **Mutual recursion**: `is_even(n)` calls `is_odd(n − 1)` and vice versa; recursive-descent parsers are built from functions that call each other for each grammar rule.
- **Memoisation vs tabulation**: top-down recursion with a cache and bottom-up loops compute the same DP; recursion is easier to write, loops avoid stack limits.
- **Raising the recursion limit**: in Python, `sys.setrecursionlimit` helps but the OS thread stack can still overflow; for very deep inputs, convert to iteration or run in a thread with a bigger stack.
- **Recursion and proofs**: the correctness argument for a recursive function is induction on input size; the termination argument is that the size strictly decreases.

## In depth: the call stack and tail calls

Each call pushes a **stack frame** holding its arguments, local variables and return address. Depth, not the total number of calls, determines stack memory: naive Fibonacci makes O(2ⁿ) calls but only ever has O(n) frames alive.

### Tail calls

A call is in **tail position** when it's the last thing the function does, so its result is returned unchanged:

```python
def fact(n, acc=1):
    if n <= 1:
        return acc
    return fact(n - 1, acc * n)   # tail call: nothing left to do afterwards
```

In a language with **tail-call optimisation** (Scheme, many functional languages, and often C/C++ at higher optimisation levels) the compiler reuses the current frame, so this runs in O(1) stack. Python, Java and JavaScript engines in practice do **not** do this: the version above still uses O(n) frames and hits Python's ~1000-frame limit. When recursion might go deep, rewrite the tail-recursive form as a loop, which is mechanical:

```python
def fact_loop(n):
    acc = 1
    while n > 1:
        n, acc = n - 1, acc * n
    return acc
```

### Turning any recursion into iteration

Non-tail recursion (tree traversals, DFS) can always be converted by managing an explicit stack of "frames" yourself. For post-order work, push a node twice or push a marker, so you know whether its children are done.

### Recurrences you should recognise

| Recurrence | Solution | Example |
| --- | --- | --- |
| T(n) = T(n/2) + O(1) | O(log n) | binary search |
| T(n) = 2T(n/2) + O(n) | O(n log n) | merge sort |
| T(n) = 2T(n/2) + O(1) | O(n) | tree traversal |
| T(n) = T(n − 1) + O(n) | O(n²) | selection sort, bad quicksort |
| T(n) = 2T(n − 1) + O(1) | O(2ⁿ) | Tower of Hanoi, naive subsets |

The **master theorem** handles T(n) = aT(n/b) + O(n^d): compare a with b^d. If a < b^d the top level dominates (O(n^d)); if equal, every level costs the same (O(n^d log n)); if a > b^d the leaves dominate (O(n^(log_b a))).

## Common mistakes

- Missing or unreachable base cases → infinite recursion.
- Recomputing the same call (`my_pow(x, n//2)` twice) and turning O(log n) into O(n).
- Mutating shared state without restoring it.
- Forgetting to `return` the recursive result (common in Python: the function silently returns `None`).
- Copying lists/strings at every level and blowing up time or memory.

## Interview tips

- Write the recurrence in one sentence before coding.
- State the stack depth as part of space complexity.
- If the interviewer worries about depth, offer the iterative version with an explicit stack.

## Recap

- Base case + smaller subproblem + combine; trust the call.
- Cost = calls × work per call; repeated subproblems → memoise.
- Depth is memory.
- Choices + recursion = enumeration, the basis of backtracking.
