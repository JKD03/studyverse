## Intuition

A greedy algorithm builds a solution by repeatedly taking the choice that looks best **right now**, never revisiting it. It's fast and simple — and frequently wrong. The skill is knowing when it's provably right.

## How to justify a greedy choice

1. **Exchange argument**: take any optimal solution; show you can swap one of its choices for the greedy choice without making it worse. Repeat until it matches the greedy solution.
2. **Stays-ahead argument**: show that after each step the greedy partial solution is at least as good as any other partial solution.
3. **Counterexample search**: before committing, try to break your rule on tiny inputs. If you find a counterexample, it's probably DP.

Classic trap: coin change with coins `{1, 3, 4}` and amount 6. Greedy takes 4 + 1 + 1 (3 coins); optimal is 3 + 3 (2 coins).

## Patterns

**Furthest reach (Jump Game).** Track the furthest index you can reach; if the current index ever exceeds it, you're stuck.

```python
def can_jump(nums):
    reach = 0
    for i, x in enumerate(nums):
        if i > reach:
            return False
        reach = max(reach, i + x)
    return True
```

**Implicit BFS levels (Jump Game II).** Count a jump each time you cross the end of the current range.

```python
def jump(nums):
    jumps = end = far = 0
    for i in range(len(nums) - 1):
        far = max(far, i + nums[i])
        if i == end:
            jumps += 1
            end = far
    return jumps
```

```cpp
int jump(vector<int>& nums) {
    int jumps = 0, end = 0, far = 0;
    for (int i = 0; i + 1 < (int)nums.size(); ++i) {
        far = max(far, i + nums[i]);
        if (i == end) { ++jumps; end = far; }
    }
    return jumps;
}
```

```java
int jump(int[] nums) {
    int jumps = 0, end = 0, far = 0;
    for (int i = 0; i + 1 < nums.length; i++) {
        far = Math.max(far, i + nums[i]);
        if (i == end) { jumps++; end = far; }
    }
    return jumps;
}
```

**Reset on deficit (Gas Station).** If the running tank goes negative at i, no start between the old start and i works — restart at i + 1. If total gas ≥ total cost, that restart point is the answer.

**Sort then match (Assign Cookies, Boats).** Sorting exposes the obvious pairing.

**Last occurrence (Partition Labels).** Extend the current part to the furthest last index of any character inside it.

**Two passes (Candy).** Left-to-right satisfies rising neighbours; right-to-left satisfies falling ones; take the max.

**Range of possibilities (Valid Parenthesis String).** Track the minimum and maximum possible number of open brackets; `*` widens the range.

## Greedy vs. DP

| Signal | Likely |
|---|---|
| A local choice never needs revisiting; exchange argument works | Greedy |
| Choices interact; you need "best of several futures" | DP |
| Sorting by one key makes the problem obvious | Greedy |

## Common mistakes

- Choosing a greedy rule because it works on the examples.
- Sorting by the wrong key (start vs. end).
- Forgetting the feasibility check (Gas Station's total sum).

## Interview tips

- Say the rule *and* why it's safe. Interviewers care about the justification.
- If you can't justify it, offer the DP and mention the greedy as a possible optimisation.

## Recap

- Greedy = locally best, never revisited.
- Prove with exchange / stays-ahead, or find a counterexample.
- Many interval, scheduling and reach problems are greedy.
