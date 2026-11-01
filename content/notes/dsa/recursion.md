## Intuition

A recursive function solves a problem by solving smaller versions of the same problem. Three parts:

1. **Base case** — the smallest input, answered directly.
2. **Recursive case** — reduce the input and call yourself.
3. **Combine** — build this answer from the sub-answers.

The trick is to **trust the recursive call**: assume `solve(n − 1)` is correct and only reason about one level.

## The call stack

Each call gets a stack frame holding its parameters and locals. Depth d means O(d) memory. Very deep recursion (≈10⁴–10⁵ frames) can overflow the stack — Python's default limit is 1000.

```text
fact(3)
 └─ 3 * fact(2)
        └─ 2 * fact(1)
               └─ 1          ← base case; frames unwind back up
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

## Recurrences on structure

- **K-th Symbol in Grammar**: row n's first half equals row n−1; the second half is its complement. Recurse on `k` within the half.
- **Josephus**: `winner(n, k) = (winner(n − 1, k) + k) % n` with `winner(1) = 0`.
- **Different Ways to Add Parentheses**: split at each operator, combine all left × right results (memoise substrings).

## Recursion → iteration

Tail-recursive functions convert directly into loops. Others need an explicit stack — useful when depth may exceed limits (DFS on a 10⁵-node path).

## Common mistakes

- Missing or unreachable base cases → infinite recursion.
- Recomputing the same call (`my_pow(x, n//2)` twice) and turning O(log n) into O(n).
- Mutating shared state without restoring it.

## Interview tips

- Write the recurrence in one sentence before coding.
- State the stack depth as part of space complexity.

## Recap

- Base case + smaller subproblem + combine; trust the call.
- Cost = calls × work per call; repeated subproblems → memoise.
- Depth is memory.
