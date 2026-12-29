## How long will a duplicate check take?

A class has 1,000 students. Comparing every pair of names takes 499,500 checks. At 10,000 students it takes almost 50 million. A sign-in sheet that records each name as it arrives needs one lookup per student.

Counting how the work grows tells you which idea will survive a bigger input. The sign-in sheet also costs space. That trade is what time and space complexity describe.

## Why it matters

Interviewers rarely ask "what is Big-O?" directly. They ask *"can we do better?"* — and you can only answer if you can cost your own solution quickly and correctly. Complexity is also how you pick an approach **before** writing code: the constraints tell you which complexities will pass.

## The basics: what are we measuring?

Complexity analysis answers one question: **how does the cost of an algorithm grow as the input grows?** We don't count seconds — those depend on the machine, the language and the compiler. We count *basic operations* (a comparison, an addition, an array read) as a function of the input size `n`, then keep only the part that dominates for large `n`.

- **Time complexity**: how many basic steps the algorithm takes.
- **Space complexity**: how much *extra* memory it needs beyond the input.

Two simplification rules turn an exact count into Big-O:

1. **Drop constants**: `3n + 5` → O(n). A constant factor changes the speed, not the *growth*.
2. **Keep the dominant term**: `n² + 100n + 7` → O(n²). For large `n`, `n²` swamps everything else.

```text
n        log n     n        n log n      n²           2ⁿ
10       3         10       33           100          1 024
1 000    10        1 000    10 000       1 000 000    ≈ 10³⁰¹
10⁶      20        10⁶      2×10⁷        10¹²         (never finishes)
```

That table is the whole point: an O(n²) algorithm is fine at n = 1 000 and hopeless at n = 10⁶, whatever language you write it in.

### Common growth rates, slowest to fastest

| Class | Name | Typical source |
|---|---|---|
| O(1) | constant | array index, hash lookup (average) |
| O(log n) | logarithmic | binary search, balanced BST operations, halving loops |
| O(n) | linear | one pass over the input |
| O(n log n) | linearithmic | efficient sorting, divide and conquer with a linear merge |
| O(n²) | quadratic | all pairs, nested loops over the input |
| O(n³) | cubic | triple loops, naive matrix multiply, Floyd–Warshall |
| O(2ⁿ) | exponential | all subsets |
| O(n!) | factorial | all permutations |

## The three bounds

| Notation | Meaning | Informal reading |
|---|---|---|
| O(g) | f grows **no faster** than g (upper bound) | "at most" |
| Ω(g) | f grows **no slower** than g (lower bound) | "at least" |
| Θ(g) | both O(g) and Ω(g) (tight bound) | "exactly this order" |

In interviews people say "O" when they mean the tight bound. That is fine, but be precise when it matters: comparison sorting is **Ω(n log n)** — no comparison sort can beat it.

Formally, f(n) = O(g(n)) if there are constants `c > 0` and `n₀` such that `f(n) ≤ c · g(n)` for every `n ≥ n₀`. In words: past some point, `f` never exceeds a constant multiple of `g`. That's why `5n + 20 = O(n)` (take c = 6, n₀ = 20) and also, technically, `O(n²)` — Big-O is only an upper bound, which is why Θ exists.

### Best, average and worst case

Bounds and cases are different ideas. The *case* is about which input you get; the *bound* is about how tightly you describe the cost for that case.

| Algorithm | Best | Average | Worst |
|---|---|---|---|
| Linear search | O(1) (first element) | O(n) | O(n) |
| Quick sort | O(n log n) | O(n log n) | O(n²) (bad pivots) |
| Hash map lookup | O(1) | O(1) | O(n) (all keys collide) |
| Insertion sort | O(n) (already sorted) | O(n²) | O(n²) |

Unless someone says otherwise, "the complexity" means the **worst case**.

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

A loop whose variable doubles runs only logarithmically many times:

```python
i = 1
while i < n:      # i = 1, 2, 4, 8 … → about log2(n) iterations
    i *= 2
```

### Worked examples: read the code, find the cost

**Example 1: two independent loops.**

```python
def f(a):
    total = 0
    for x in a:          # n
        total += x
    for x in a:          # n
        total -= x // 2
    return total
```

Two sequential O(n) loops: O(n) + O(n) = **O(n)** time, O(1) extra space.

**Example 2: the inner loop doesn't depend on n.**

```python
for i in range(n):
    for j in range(5):   # constant
        work()
```

5n operations → **O(n)**. Nested loops only multiply the *growth* if the inner range grows with the input.

**Example 3: the inner loop halves.**

```python
for i in range(n):
    j = n
    while j > 0:
        j //= 2          # log n
```

n × log n → **O(n log n)**.

**Example 4: the harmonic trap.**

```python
for i in range(1, n + 1):
    for j in range(0, n, i):   # n / i iterations
        work()
```

Total = n/1 + n/2 + n/3 + … + n/n = n · Hₙ ≈ **O(n log n)**, not O(n²). This shape appears in sieves and "for every divisor" loops.

**Example 5: two different inputs.**

```python
for a in A:          # |A| = m
    for b in B:      # |B| = n
        work()
```

That's **O(m · n)**, not O(n²). Keep separate variables for separate inputs.

**Example 6: a loop that looks quadratic but isn't (two pointers).**

```python
i = 0
for j in range(n):
    while i < j and bad(i, j):
        i += 1
```

`i` only ever moves forward and can move at most n times *in total*. Summed over the whole run the inner `while` is O(n), so the algorithm is **O(n)**. Ask "how many times can this pointer move overall?", not "how many times per outer iteration?".

### Recursion: draw the call tree

For a recursive function, cost = the sum of work over every node of the call tree (often: number of calls × work per call).

```python
def fib(n):
    if n < 2: return n
    return fib(n - 1) + fib(n - 2)
```

Each call makes two more and the tree has depth n, so there are up to 2ⁿ calls → **O(2ⁿ)** time (more precisely Θ(φⁿ), φ ≈ 1.618). The *space* is the deepest the stack gets: **O(n)**. Memoising it computes each `fib(k)` once, giving O(n) time.

```python
def power(x, n):
    if n == 0: return 1
    half = power(x, n // 2)      # one recursive call
    return half * half * (x if n % 2 else 1)
```

One call per level and n halves each time → **O(log n)** time and stack. Writing `power(x, n // 2) * power(x, n // 2)` instead makes two calls per level, and the cost jumps back to O(n).

### Recurrences you should know

| Recurrence | Example | Result |
|---|---|---|
| T(n) = T(n/2) + O(1) | binary search | O(log n) |
| T(n) = 2T(n/2) + O(n) | merge sort | O(n log n) |
| T(n) = T(n−1) + O(1) | linear recursion | O(n) |
| T(n) = 2T(n−1) + O(1) | naive subsets | O(2ⁿ) |
| T(n) = T(n−1) + O(n) | selection sort, bad-pivot quick sort | O(n²) |
| T(n) = 2T(n/2) + O(1) | traversal of a balanced tree | O(n) |
| T(n) = T(n/2) + O(n) | quickselect (average) | O(n) |

### The Master Theorem (for divide and conquer)

For T(n) = a·T(n/b) + O(n^d), with a ≥ 1 subproblems of size n/b and O(n^d) work to split and combine:

| Compare d with log_b(a) | Result | Intuition |
|---|---|---|
| d > log_b a | O(n^d) | the top level's work dominates |
| d = log_b a | O(n^d log n) | every level does the same work |
| d < log_b a | O(n^(log_b a)) | the leaves dominate |

Merge sort: a = 2, b = 2, d = 1 → log₂2 = 1 = d → O(n log n). Binary search: a = 1, b = 2, d = 0 → log₂1 = 0 = d → O(log n). Karatsuba multiplication: a = 3, b = 2, d = 1 → log₂3 ≈ 1.58 > 1 → O(n^1.58).

## Amortised analysis

Some operations are occasionally expensive but cheap on average over any sequence. A dynamic array doubles its capacity when full: copying costs O(n), but it happens after n cheap appends, so each append is **O(1) amortised**. The same reasoning applies to two-stack queues and union-find with path compression.

Why doubling works: to reach size n, the copies cost 1 + 2 + 4 + … + n/2 + n < 2n in total. Spread over n appends, that's fewer than 2 copies per append: constant. If the array grew by a *fixed* amount (say +10 each time), the copies would total about n²/20 and appends would be O(n) amortised. **Geometric growth is what makes it O(1).**

Amortised is not the same as average case. Average case is about random inputs; amortised is a guarantee over *any* sequence of operations, even an adversarial one.

## Space complexity

Count *extra* memory: auxiliary arrays, hash maps, and **the recursion stack**. A recursive DFS on a skewed tree uses O(n) stack even if you allocate nothing.

| Code | Extra space |
|---|---|
| Two-pointer swap in place | O(1) |
| Copying into a new array or hash set | O(n) |
| Building an n × n DP table | O(n²) |
| Recursion of depth d | O(d) stack |
| Merge sort | O(n) buffer + O(log n) stack |
| Rolling DP (keep only the previous row) | O(n) instead of O(n²) |

Conventions differ on whether the output counts. Say "O(1) extra space, not counting the output" when you return a result list.

## Reading constraints (≈10⁸ simple operations per second)

| n up to | Target complexity |
|---|---|
| 10–12 | O(n!) or O(2ⁿ · n) |
| 20–25 | O(2ⁿ) |
| 500 | O(n³) |
| 5 000 | O(n²) |
| 10⁵ – 10⁶ | O(n log n) or O(n) |
| 10⁹+ | O(log n) or O(1) — math or binary search |

This is the most practical skill on the page: read the limits *first*. If n ≤ 10⁵, an O(n²) idea is already wrong, so don't spend ten minutes coding it.

## Hidden costs in real languages

Library calls are not free. Know what they really cost:

| Operation | Python | Java | C++ |
|---|---|---|---|
| Append to end | `list.append` O(1)* | `ArrayList.add` O(1)* | `vector::push_back` O(1)* |
| Insert/remove at front | `list.insert(0, x)` / `pop(0)` O(n) | `ArrayList.add(0, x)` O(n) | `vector.insert(begin)` O(n) |
| Both ends | `collections.deque` O(1) | `ArrayDeque` O(1) | `deque` O(1) |
| Membership | `x in list` O(n), `x in set` O(1) avg | `list.contains` O(n), `set.contains` O(1) avg | `std::find` O(n), `unordered_set::count` O(1) avg |
| Slice / substring | O(k) copy | `substring` O(k) copy | `substr` O(k) copy |
| Sort | O(n log n) | O(n log n) | O(n log n) |
| Sorted set / map | `bisect` on a list, or `sortedcontainers` | `TreeMap` O(log n) | `set`/`map` O(log n) |

\* amortised. A loop that slices or concatenates strings on every iteration quietly becomes O(n²).

## Going deeper

- **Input size isn't always "n".** For a graph, use V and E: BFS is O(V + E). For a grid, use rows × cols. For numbers, the input size is the number of *digits*, so an algorithm that loops `n` times for the number `n` (trial division) is exponential in the input length. This is called *pseudo-polynomial*, and it's why the 0/1 knapsack DP, O(n · W), isn't truly polynomial.
- **Output-sensitive bounds.** Generating all subsets is Ω(2ⁿ) because the output itself has 2ⁿ items. You can't beat the size of the answer.
- **Lower bounds tell you when to stop.** Any algorithm that must look at every element is Ω(n). Comparison sorting is Ω(n log n) because there are n! orderings and each comparison at best halves the possibilities (log₂ n! ≈ n log n). When you hit a lower bound, say so.
- **Constants matter in practice.** Merge sort and heap sort are both O(n log n) but behave differently in the cache. A hash map's O(1) hides hashing and cache misses, so for a small fixed alphabet an array of 26 counters beats it.
- **Expected vs worst case for randomised algorithms.** Randomised quick sort and quickselect are O(n log n) and O(n) *expected* on every input. The worst case still exists but is vanishingly unlikely.

## In depth: proving and measuring complexity

### Amortised analysis, three ways

Some operations are occasionally expensive but cheap on average over any sequence. Three standard arguments:

- **Aggregate**: total cost of n operations ÷ n. A dynamic array that doubles when full copies 1 + 2 + 4 + … + n < 2n elements over n appends, so each append is O(1) amortised.
- **Accounting (banker's)**: charge each cheap operation a little extra "credit" that pays for future expensive ones. Charge each append 3 units: 1 to write it, 2 saved to copy itself and one older element at the next resize.
- **Potential**: define Φ(state) ≥ 0; amortised cost = actual cost + ΔΦ. For the array, Φ = 2·size − capacity.

Amortised O(1) is a guarantee over *sequences*, not a single call. A real-time system that can't tolerate an occasional O(n) pause needs incremental resizing.

### Average, expected and worst case

- **Worst case**: an upper bound for every input of size n (merge sort: O(n log n)).
- **Average case**: averaged over a distribution of *inputs* (quicksort with a fixed pivot on random permutations).
- **Expected**: averaged over the algorithm's *own random choices*, for every input (randomised quicksort, hash tables with random hash functions). This is the stronger, input-independent promise.

### Reading constraints like an interviewer

| n up to | Feasible complexity | Typical technique |
| --- | --- | --- |
| 10–12 | O(n!) | permutations |
| 20–25 | O(2ⁿ · n) | bitmask DP, subsets |
| 100–500 | O(n³) | Floyd–Warshall, interval DP |
| 5 000 | O(n²) | 2D DP |
| 10⁵–10⁶ | O(n log n) | sorting, heaps, binary search |
| 10⁸+ | O(n) or O(log n) | linear scan, maths |

A judge runs roughly 10⁸ simple operations per second in C++ and several times fewer in Python.

### Space is complexity too

Count auxiliary space separately from the input. Recursion uses O(depth) stack; slicing in Python (`a[1:]`) copies and turns an O(n) recursion into O(n²) time and space. String concatenation in a loop (`s += c`) can also be quadratic; build a list and `join`.

### Beyond Big-O

Big-O hides constants and memory behaviour. An O(n log n) algorithm with sequential memory access often beats an O(n) one that chases pointers through a hash table. When two solutions have the same complexity, measure.

### Problem ladder

Practise reasoning about cost on: Running Sum of 1d Array, Contains Duplicate, Two Sum (O(n²) → O(n)), Pow(x, n) (O(log n)), Sqrt(x), Count Primes (sieve, O(n log log n)), Design Dynamic Array style problems, and Kth Largest Element (O(n log k) vs quickselect O(n) expected).

## Common mistakes

- Treating `s += c` in a loop as O(1) in Java/Python — immutable strings make it O(n) each time.
- Forgetting that `list.pop(0)`, `x in list` and slicing are O(n) in Python.
- Ignoring hash-map worst cases when an interviewer asks about adversarial input.
- Calling a recursive solution O(n) space-free.
- Writing O(n²) for two different inputs when it should be O(m · n).
- Calling a sliding-window or two-pointer loop O(n²) because it has a nested `while`.
- Saying "O(2n)" or "O(n/2)": drop the constants.

## Interview tips

- State complexity **unprompted** after every solution: time *and* space.
- When asked to optimise, say which bottleneck you are attacking ("the inner loop is a lookup — a hash set makes it O(1)").
- Mention best/average/worst case when they differ (quick sort, hash tables).
- Use the constraints to justify your target out loud: "n is up to 10⁵, so I'm aiming for O(n log n) or better."
- For recursion, give both the time (size of the call tree) and the space (deepest stack).

## Practice: cost these yourself

1. `for i in range(n): for j in range(i, i + 3): …` → O(n).
2. `i = n; while i > 1: i = i // 3` → O(log n).
3. Recursion `f(n) = f(n − 1) + f(n − 1)` with O(1) work per call → O(2ⁿ).
4. Sort, then one pass with two pointers → O(n log n).
5. For each of m words of length k, sort the word and insert it into a map → O(m · k log k).

## Recap

- O is an upper bound, Ω a lower bound, Θ a tight bound.
- Loops multiply, blocks add, halving gives log n.
- Amortised O(1) is a real guarantee over sequences, not a guess.
- Constraints tell you the target complexity before you design.
- Recursion: time = total work over the call tree, space = deepest stack.
- Know your library's hidden costs; most accidental O(n²) bugs live there.
