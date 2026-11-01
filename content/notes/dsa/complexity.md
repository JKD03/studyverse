## Why it matters

Interviewers rarely ask "what is Big-O?" directly. They ask *"can we do better?"* — and you can only answer if you can cost your own solution quickly and correctly. Complexity is also how you pick an approach **before** writing code: the constraints tell you which complexities will pass.

## The three bounds

| Notation | Meaning | Informal reading |
|---|---|---|
| O(g) | f grows **no faster** than g (upper bound) | "at most" |
| Ω(g) | f grows **no slower** than g (lower bound) | "at least" |
| Θ(g) | both O(g) and Ω(g) (tight bound) | "exactly this order" |

In interviews people say "O" when they mean the tight bound. That is fine, but be precise when it matters: comparison sorting is **Ω(n log n)** — no comparison sort can beat it.

## Counting work

1. **Sequential blocks add**: O(n) then O(n log n) → O(n log n).
2. **Nested loops multiply** when the inner loop's range depends on the outer.
3. **Halving or doubling** a loop variable gives log n iterations.
4. **Recursion**: count *nodes in the call tree × work per node*.

```text
for i in 0..n:            # n
  for j in i..n:          # n - i   → total n(n+1)/2 = Θ(n²)
    work()
```

```python
i = 1
while i < n:      # i = 1, 2, 4, 8 … → about log2(n) iterations
    i *= 2
```

### Recurrences you should know

| Recurrence | Example | Result |
|---|---|---|
| T(n) = T(n/2) + O(1) | binary search | O(log n) |
| T(n) = 2T(n/2) + O(n) | merge sort | O(n log n) |
| T(n) = T(n−1) + O(1) | linear recursion | O(n) |
| T(n) = 2T(n−1) + O(1) | naive subsets | O(2ⁿ) |

## Amortised analysis

Some operations are occasionally expensive but cheap on average over any sequence. A dynamic array doubles its capacity when full: copying costs O(n), but it happens after n cheap appends, so each append is **O(1) amortised**. The same reasoning applies to two-stack queues and union-find with path compression.

## Space complexity

Count *extra* memory: auxiliary arrays, hash maps, and **the recursion stack**. A recursive DFS on a skewed tree uses O(n) stack even if you allocate nothing.

## Reading constraints (≈10⁸ simple operations per second)

| n up to | Target complexity |
|---|---|
| 10–12 | O(n!) or O(2ⁿ · n) |
| 20–25 | O(2ⁿ) |
| 500 | O(n³) |
| 5 000 | O(n²) |
| 10⁵ – 10⁶ | O(n log n) or O(n) |
| 10⁹+ | O(log n) or O(1) — math or binary search |

## Common mistakes

- Treating `s += c` in a loop as O(1) in Java/Python — immutable strings make it O(n) each time.
- Forgetting that `list.pop(0)`, `x in list` and slicing are O(n) in Python.
- Ignoring hash-map worst cases when an interviewer asks about adversarial input.
- Calling a recursive solution O(n) space-free.

## Interview tips

- State complexity **unprompted** after every solution: time *and* space.
- When asked to optimise, say which bottleneck you are attacking ("the inner loop is a lookup — a hash set makes it O(1)").
- Mention best/average/worst case when they differ (quick sort, hash tables).

## Recap

- O is an upper bound, Ω a lower bound, Θ a tight bound.
- Loops multiply, blocks add, halving gives log n.
- Amortised O(1) is a real guarantee over sequences, not a guess.
- Constraints tell you the target complexity before you design.
