## How do you find a valid seating plan?

You seat Ada first, then find the only chair Ben can use is taken. Starting over loses every good choice you already made.

Return to the last choice, free that chair and try the next one. Reject a seating as soon as a rule fails. Undoing a choice makes it possible to explore another branch safely.

## The basics

**Backtracking** is a way to try every possibility *systematically*, without writing a separate loop for every level. You build a candidate answer one piece at a time; whenever the partial candidate can't possibly work, you abandon it (back up) and try the next option.

Solving a maze by hand is backtracking: walk forward, and when you hit a dead end, go back to the last junction and take a different path. You never re-walk a path you've already ruled out.

You use it when the problem says "**all**" or "**every**" (all subsets, all permutations, every valid arrangement), or when you must find *one* arrangement satisfying constraints (Sudoku, N-Queens) and no clever formula exists.

## Intuition

Backtracking is a depth-first search over a **decision tree**. At each node you make a choice, explore everything that follows, then **undo** the choice and try the next one. It systematically enumerates candidates and abandons a branch as soon as it can't lead to a valid answer (pruning).

```text
subsets of [1,2,3]
                []
         /              \
       [1]               []
     /     \           /    \
  [1,2]    [1]       [2]     []
  /  \     /  \     /  \    /  \
[1,2,3] … …   …   …    …  [3]  []
```

Every leaf of this tree is one subset. Each level decides about one element: take it (left) or skip it (right). Three elements → three levels → 2³ = 8 leaves.

Three questions define any backtracking solution:

1. **What is the state?** (the path built so far, plus anything like "which elements are used")
2. **What are the choices at this state?**
3. **When is the state complete (record it), and when is it hopeless (prune)?**

## The template

```python
def backtrack(path, choices):
    if is_solution(path):
        results.append(path[:])        # copy!
        return
    for c in choices:
        if not valid(c, path):
            continue                   # prune
        path.append(c)                 # choose
        backtrack(path, next_choices(c))
        path.pop()                     # un-choose
```

The "un-choose" step is what makes it *back*-tracking: after exploring everything under a choice, the state is restored exactly, so the next sibling starts from a clean slate. That's also why one shared `path` list is enough; you don't copy it at every level, only when recording a result.

### Subsets, combinations, permutations

```python
def subsets(nums):
    res, path = [], []
    def go(i):
        if i == len(nums):
            res.append(path[:]); return
        go(i + 1)                       # skip nums[i]
        path.append(nums[i]); go(i + 1); path.pop()   # take nums[i]
    go(0)
    return res
```

```cpp
void go(int i, vector<int>& nums, vector<int>& path, vector<vector<int>>& res) {
    if (i == (int)nums.size()) { res.push_back(path); return; }
    go(i + 1, nums, path, res);
    path.push_back(nums[i]); go(i + 1, nums, path, res); path.pop_back();
}
```

```java
void go(int i, int[] nums, Deque<Integer> path, List<List<Integer>> res) {
    if (i == nums.length) { res.add(new ArrayList<>(path)); return; }
    go(i + 1, nums, path, res);
    path.addLast(nums[i]); go(i + 1, nums, path, res); path.removeLast();
}
```

The "for loop" style of subsets records *every* node, not just leaves:

```python
def subsets_loop(nums):
    res, path = [], []
    def go(start):
        res.append(path[:])                 # every prefix is a subset
        for j in range(start, len(nums)):
            path.append(nums[j])
            go(j + 1)                       # later elements only → no repeats
            path.pop()
    go(0)
    return res
```

**Combinations (choose k of n)**: the same loop, but record only when `len(path) == k`, and prune when there aren't enough elements left: `if len(path) + (n − start) < k: return`.

**Combination Sum** (reuse allowed): recurse with `go(j)` instead of `go(j + 1)`; prune when the remaining target goes negative. Sorting the candidates lets you `break` as soon as one is too big.

```python
def combination_sum(candidates, target):
    candidates.sort()
    res, path = [], []
    def go(start, remaining):
        if remaining == 0:
            res.append(path[:]); return
        for j in range(start, len(candidates)):
            if candidates[j] > remaining:
                break                       # sorted: everything after is too big
            path.append(candidates[j])
            go(j, remaining - candidates[j])  # j, not j + 1: reuse allowed
            path.pop()
    go(0, target)
    return res
```

**Permutations**: every unused element is a choice at every level.

```python
def permute(nums):
    res, path, used = [], [], [False] * len(nums)
    def go():
        if len(path) == len(nums):
            res.append(path[:]); return
        for i in range(len(nums)):
            if used[i]: continue
            used[i] = True; path.append(nums[i])
            go()
            path.pop(); used[i] = False
    go()
    return res
```

| Problem | Next start | Reuse? |
|---|---|---|
| Subsets / combinations | `i + 1` | no |
| Combination Sum | `i` | yes |
| Permutations | any unused index | no |

## Handling duplicates

Sort the input, then at the same depth skip a value equal to its previous sibling:

```python
for j in range(start, len(nums)):
    if j > start and nums[j] == nums[j - 1]:
        continue
```

Why `j > start`: the *first* copy of a value at this depth is allowed; only later copies at the *same depth* would produce the same subtree again. Taking the second copy one level deeper (after taking the first) is fine; that's how `[1, 1]` gets generated.

For permutations with duplicates: skip `nums[i]` if it equals `nums[i−1]` and `nums[i−1]` is **not** currently used.

## Constraint problems

- **N-Queens**: one queen per row; track used columns, `r + c` (anti-diagonals) and `r − c` (diagonals) in sets.
- **Sudoku**: fill the next empty cell with each digit legal for its row, column and box.
- **Word Search**: mark the cell (e.g., set to `#`), explore neighbours, restore.

```python
def solve_n_queens(n):
    res, cols, diag, anti = [], set(), set(), set()
    board = [["."] * n for _ in range(n)]
    def go(r):
        if r == n:
            res.append(["".join(row) for row in board]); return
        for c in range(n):
            if c in cols or r - c in diag or r + c in anti:
                continue                    # attacked: prune
            cols.add(c); diag.add(r - c); anti.add(r + c); board[r][c] = "Q"
            go(r + 1)
            cols.remove(c); diag.remove(r - c); anti.remove(r + c); board[r][c] = "."
    go(0)
    return res
```

Word Search marks each cell as used on the current path and restores it on the way back:

```python
def exist(board, word):                     # Word Search
    R, C = len(board), len(board[0])
    def go(r, c, i):
        if i == len(word): return True
        if not (0 <= r < R and 0 <= c < C) or board[r][c] != word[i]:
            return False
        tmp, board[r][c] = board[r][c], "#"  # mark as used on this path
        found = any(go(r + dr, c + dc, i + 1) for dr, dc in ((1,0),(-1,0),(0,1),(0,-1)))
        board[r][c] = tmp                    # restore
        return found
    return any(go(r, c, 0) for r in range(R) for c in range(C))
```

Other classics with the same skeleton: **Palindrome Partitioning** (choose the next cut so the piece is a palindrome), **Letter Combinations of a Phone Number** (one level per digit), **Generate Parentheses** (add `(` while opens < n, add `)` while closes < opens), **Restore IP Addresses** (four levels, each a valid 1–3 digit part).

## Pruning: where the speed comes from

- **Feasibility**: stop when the remaining target is negative, or there aren't enough elements left to reach size k.
- **Ordering**: sort so you can `break` instead of `continue` once a choice is too big.
- **Most constrained first**: in Sudoku, fill the cell with the fewest legal digits first; it shrinks the tree dramatically.
- **Bounding**: in optimisation versions ("minimum number of …"), abandon a branch whose best possible outcome can't beat the best found so far (branch and bound).
- **Bitmasks**: replace sets of used columns/digits with integers for fast checks.

## Complexity

Exponential by nature — subsets O(2ⁿ · n), permutations O(n! · n). Pruning improves practice, not worst-case bounds. Say this honestly.

The extra factor of n is the cost of copying each result. Space is O(n) for the recursion and path, not counting the output.

## Backtracking vs DP

If the question asks to **count** or **optimise** (number of ways, minimum cost) and the same sub-state repeats, memoise it: that's dynamic programming, often polynomial. If it asks to **list every** solution, backtracking is necessary because the output itself is exponential.

## Going deeper

- **Exact cover and Dancing Links** (Knuth's Algorithm X) solve Sudoku and polyomino tilings efficiently with a clever doubly-linked representation.
- **Constraint propagation**: after placing a value, immediately remove it from neighbours' candidate sets and fail fast when any set becomes empty.
- **Iterative generation**: subsets correspond to bitmasks `0 .. 2ⁿ − 1`; the next permutation in lexicographic order can be computed in place (Next Permutation), which enumerates permutations without recursion.

## In depth: pruning, ordering and complexity

### The state-space tree

Backtracking explores a tree whose nodes are partial solutions. Its cost is (number of nodes visited) × (work per node). Everything that makes backtracking fast reduces the number of nodes:

- **Feasibility pruning**: stop as soon as a partial solution violates a constraint (a queen attacks another, the running sum exceeds the target).
- **Bound pruning**: stop when even the best completion can't beat the best answer so far (branch and bound).
- **Symmetry breaking**: only explore one of several equivalent branches (fix the first queen in the left half and double the count; skip equal values at the same depth).
- **Ordering**: try the most constrained choice first (Sudoku's fewest-candidates cell), so dead ends are found near the root.

### Duplicates without a set

Sorting the input and skipping `nums[i] == nums[i − 1]` *at the same depth* removes duplicate combinations without storing every result in a set:

```python
def combination_sum2(cands, target):
    cands.sort()
    out, path = [], []
    def go(start, remaining):
        if remaining == 0:
            out.append(path[:])
            return
        for i in range(start, len(cands)):
            if i > start and cands[i] == cands[i - 1]:
                continue                 # same value already tried at this depth
            if cands[i] > remaining:
                break                    # sorted: everything after is bigger
            path.append(cands[i])
            go(i + 1, remaining - cands[i])
            path.pop()
    go(0, target)
    return out
```

### Bitmasks for speed

N-Queens with three integers (columns, diagonals, anti-diagonals) makes each check a single AND, and `avail & -avail` picks the next free column. Word Search can mark visited cells in the board itself instead of a set. Both are constant-factor wins that matter on hard limits.

### Counting the work

| Problem | Leaves | Total |
| --- | --- | --- |
| Subsets of n | 2ⁿ | O(n · 2ⁿ) with copying |
| Permutations of n | n! | O(n · n!) |
| Combinations C(n, k) | C(n, k) | O(k · C(n, k)) |
| Generate parentheses | Catalan(n) | O(n · Cₙ) ≈ O(4ⁿ / √n) |

When the output itself is exponential, you can't do better than its size; say so in interviews.

### Backtracking vs DP

If the same sub-state (index, remaining sum) is reached by different paths and you only need a count or an optimum, memoise it: that's DP. Backtracking is required when you must *list* every solution, or when the state can't be summarised compactly.

### Problem ladder

Core: Subsets, Subsets II, Permutations, Permutations II, Combinations, Combination Sum, Combination Sum II, Letter Combinations of a Phone Number, Generate Parentheses, Palindrome Partitioning, Word Search. Advanced: N-Queens, N-Queens II, Sudoku Solver, Word Search II, Expression Add Operators, Remove Invalid Parentheses, Partition to K Equal Sum Subsets, Matchsticks to Square.

## Common mistakes

- Appending `path` itself instead of a copy — every result ends up identical.
- Forgetting to undo state (visited markers, sets).
- Pruning too late (after recursing instead of before).
- Skipping duplicates with `j > 0` instead of `j > start`, which wrongly drops valid combinations like `[1, 1, 2]`.
- Restoring state only on the success path and leaving it modified when returning early.

## Interview tips

- Draw the first two levels of the decision tree.
- Mention pruning ideas even if you don't implement all of them.
- State the state, the choices and the stopping rule before coding.

## Recap

- Choose → explore → un-choose.
- Start index and reuse rules distinguish subsets, combinations and permutations.
- Sort + skip equal siblings to dedupe.
- Prune early; complexity stays exponential, so say so.
