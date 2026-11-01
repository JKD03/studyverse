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

For permutations with duplicates: skip `nums[i]` if it equals `nums[i−1]` and `nums[i−1]` is **not** currently used.

## Constraint problems

- **N-Queens**: one queen per row; track used columns, `r + c` (anti-diagonals) and `r − c` (diagonals) in sets.
- **Sudoku**: fill the next empty cell with each digit legal for its row, column and box.
- **Word Search**: mark the cell (e.g., set to `#`), explore neighbours, restore.

## Complexity

Exponential by nature — subsets O(2ⁿ · n), permutations O(n! · n). Pruning improves practice, not worst-case bounds. Say this honestly.

## Common mistakes

- Appending `path` itself instead of a copy — every result ends up identical.
- Forgetting to undo state (visited markers, sets).
- Pruning too late (after recursing instead of before).

## Interview tips

- Draw the first two levels of the decision tree.
- Mention pruning ideas even if you don't implement all of them.

## Recap

- Choose → explore → un-choose.
- Start index and reuse rules distinguish subsets, combinations and permutations.
- Sort + skip equal siblings to dedupe.
