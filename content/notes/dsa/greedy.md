## How many meetings can one room host?

A long meeting from 9 to 12 blocks three short ones from 9 to 10, 10 to 11 and 11 to 12. Starting with whichever request arrives first can waste the morning.

For the largest meeting count, pick the earliest finish. Replacing the first meeting of an optimal schedule with that one leaves at least as much time for the rest.

## The basics

A **greedy algorithm** builds an answer step by step, and at each step takes whatever looks best *right now*, without looking ahead and without ever undoing a choice.

Giving change with as few coins as possible is the classic example. With coins of 25, 10, 5 and 1, you repeatedly hand over the biggest coin that still fits: 63 = 25 + 25 + 10 + 1 + 1 + 1. That's optimal for these coins. But it's *not* optimal for every coin system, which is the whole lesson of greedy algorithms: they're fast and simple when they work, and wrong when they don't.

Greedy vs other approaches in one line each:

- **Brute force** tries every combination: always correct, usually too slow.
- **Dynamic programming** tries every *relevant* option at each step and remembers results: correct, polynomial, more code.
- **Greedy** tries *one* option at each step: fastest, but needs proof.

## Intuition

A greedy algorithm builds a solution by repeatedly taking the choice that looks best **right now**, never revisiting it. It's fast and simple — and frequently wrong. The skill is knowing when it's provably right.

Two properties make greedy correct:

1. **Greedy-choice property**: some optimal solution starts with the greedy choice.
2. **Optimal substructure**: after making that choice, what remains is a smaller instance of the same problem, and solving it optimally completes an optimal solution.

## How to justify a greedy choice

1. **Exchange argument**: take any optimal solution; show you can swap one of its choices for the greedy choice without making it worse. Repeat until it matches the greedy solution.
2. **Stays-ahead argument**: show that after each step the greedy partial solution is at least as good as any other partial solution.
3. **Counterexample search**: before committing, try to break your rule on tiny inputs. If you find a counterexample, it's probably DP.

Classic trap: coin change with coins `{1, 3, 4}` and amount 6. Greedy takes 4 + 1 + 1 (3 coins); optimal is 3 + 3 (2 coins).

### An exchange argument, worked through

**Assign Cookies**: children have greed factors, cookies have sizes; a child is content if their cookie is at least their greed. Maximise content children.

Greedy rule: sort both; give each child, from least greedy up, the smallest cookie that satisfies them.

Exchange argument: suppose an optimal assignment gives the least greedy child g₁ a cookie c that is bigger than s, the smallest cookie that satisfies g₁.

- If s is unused, give g₁ the cookie s instead of c. g₁ is still content, and c is now free.
- If s went to another child g₂, swap their cookies. s satisfied g₂, and c ≥ s, so c satisfies g₂; s satisfies g₁ by definition.

Either way the number of content children doesn't drop, so some optimal solution makes the greedy choice. Repeat the argument for the next child.

```python
def find_content_children(greed, sizes):
    greed.sort(); sizes.sort()
    child = 0
    for s in sizes:
        if child < len(greed) and s >= greed[child]:
            child += 1
    return child
```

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

Why it's BFS in disguise: indices reachable with k jumps form a contiguous range `[start, end]`; the next range ends at the furthest point reachable from it.

**Reset on deficit (Gas Station).** If the running tank goes negative at i, no start between the old start and i works — restart at i + 1. If total gas ≥ total cost, that restart point is the answer.

```python
def can_complete_circuit(gas, cost):
    if sum(gas) < sum(cost):
        return -1
    tank = start = 0
    for i in range(len(gas)):
        tank += gas[i] - cost[i]
        if tank < 0:            # can't reach i + 1 from any start in [start, i]
            start, tank = i + 1, 0
    return start
```

**Sort then match (Assign Cookies, Boats).** Sorting exposes the obvious pairing.

Boats to Save People: sort weights; pair the heaviest remaining person with the lightest if they fit together, otherwise the heaviest goes alone. The heaviest person must ride with *someone* or alone; pairing them with the lightest is never worse than pairing them with anyone else.

**Last occurrence (Partition Labels).** Extend the current part to the furthest last index of any character inside it.

```python
def partition_labels(s):
    last = {c: i for i, c in enumerate(s)}
    out, start, end = [], 0, 0
    for i, c in enumerate(s):
        end = max(end, last[c])
        if i == end:                       # everything inside ends here
            out.append(end - start + 1)
            start = i + 1
    return out
```

**Two passes (Candy).** Left-to-right satisfies rising neighbours; right-to-left satisfies falling ones; take the max.

**Range of possibilities (Valid Parenthesis String).** Track the minimum and maximum possible number of open brackets; `*` widens the range.

**Most frequent first (Task Scheduler, Reorganize String).** The most frequent item determines the minimum length: `(maxCount − 1) × (n + 1) + numberOfItemsWithMaxCount`, or the total number of tasks if that's larger.

**Interval scheduling (sort by end).** Keep the interval that finishes first; see the intervals notes for the exchange argument.

**Buy low, sell high (Best Time to Buy and Sell Stock II).** With unlimited transactions, add every positive day-to-day increase. Any profitable trade decomposes into consecutive daily gains.

**Lexicographically smallest with a stack (Remove K Digits).** Drop a larger digit when a smaller one follows, while deletions remain; an earlier smaller digit always wins.

## Greedy with a heap

When "the best choice right now" changes as you go, keep the candidates in a heap:

- **IPO**: as capital grows, more projects become affordable; always take the most profitable affordable one.
- **Minimum cost to connect sticks / Huffman coding**: always merge the two cheapest.
- **Course Schedule III**: sort by deadline; take each course; if the total time exceeds the deadline, drop the longest course taken so far (max-heap).

## Greedy vs. DP

| Signal | Likely |
|---|---|
| A local choice never needs revisiting; exchange argument works | Greedy |
| Choices interact; you need "best of several futures" | DP |
| Sorting by one key makes the problem obvious | Greedy |
| Small counterexample breaks the rule | DP |
| "Count the number of ways" | DP (greedy finds one solution, not a count) |

Several problems have both: 0/1 knapsack needs DP, but *fractional* knapsack (you can take part of an item) is greedy by value-per-weight. Coin change is greedy for "canonical" coin systems (like real currencies) and needs DP otherwise.

## Complexity

Usually dominated by a sort: O(n log n). Single-pass greedies (Jump Game, Gas Station) are O(n); heap-based ones are O(n log n).

## Going deeper

- **Matroids** are the abstract structures where greedy is always optimal (choosing a max-weight independent set). Spanning trees form a matroid, which is why Kruskal's greedy works.
- **Approximation algorithms**: for NP-hard problems (set cover, vertex cover), greedy often gives a provable approximation ratio even when it isn't optimal, e.g. greedy set cover is within a factor of ln n of the best.
- **Online algorithms** must decide without seeing the future; greedy strategies are analysed by *competitive ratio* (how much worse than the offline optimum they can be).

## In depth: proving greedy algorithms

### The two things you must show

1. **Greedy-choice property**: some optimal solution makes the greedy choice first.
2. **Optimal substructure**: after that choice, the rest is the same kind of problem.

The usual proof is an **exchange argument**: take any optimal solution that differs from greedy, swap its first differing choice for the greedy one, and show the result is still feasible and no worse. Repeat until it *is* the greedy solution.

### Example: activity selection

Sort by end time; keep an interval if it starts after the last kept one ends. If an optimal schedule's first interval isn't the earliest-ending one, replace it with the earliest-ending one: it ends no later, so it can't conflict with anything after it. The count is unchanged, so greedy is optimal.

### Example: Jump Game II as BFS

Greedy jumping is really BFS by levels: the indices reachable in k jumps form a contiguous range, and the next range ends at the farthest point reachable from it.

```python
def jump(nums):
    jumps = end = farthest = 0
    for i in range(len(nums) - 1):
        farthest = max(farthest, i + nums[i])
        if i == end:              # finished the current level
            jumps += 1
            end = farthest
    return jumps
```

### Common greedy shapes

- **Sort by a key, then sweep**: deadlines, end times, ratios (fractional knapsack), differences (Two City Scheduling sorts by `costA − costB`).
- **Heap of best options so far, decide late**: Minimum Number of Refueling Stops (refuel from the largest station you've passed only when you'd run out), Course Schedule III (take courses by deadline, drop the longest when over time), IPO.
- **Two passes**: Candy (left-to-right for the left neighbour rule, right-to-left for the right), Trapping Rain Water.
- **Running balance with reset**: Gas Station, Maximum Subarray (Kadane).
- **Counting frequencies**: Task Scheduler, Reorganize String, Hand of Straights.

### When greedy fails

Coin change with coins {1, 3, 4} and amount 6: greedy takes 4 + 1 + 1 (three coins), but 3 + 3 uses two. 0/1 knapsack, longest path and most "count the ways" problems also need DP. If you can't find an exchange argument quickly, try a small counterexample before committing.

### Problem ladder

Core: Jump Game, Jump Game II, Gas Station, Hand of Straights, Partition Labels, Merge Triplets to Form Target Triplet, Valid Parenthesis String, Two City Scheduling, Assign Cookies, Boats to Save People, Task Scheduler. Advanced: Candy, Minimum Number of Refueling Stops, Course Schedule III, IPO, Minimum Number of Taps to Open to Water a Garden, Video Stitching, Patching Array, Create Maximum Number.

## Common mistakes

- Choosing a greedy rule because it works on the examples.
- Sorting by the wrong key (start vs. end).
- Forgetting the feasibility check (Gas Station's total sum).
- Proving that the greedy choice is *good* rather than that it's *safe* (part of some optimal solution).
- Applying greedy to "count the ways" questions.

## Interview tips

- Say the rule *and* why it's safe. Interviewers care about the justification.
- If you can't justify it, offer the DP and mention the greedy as a possible optimisation.
- Try your rule on a 2–3 element example designed to break it before you code.

## Recap

- Greedy = locally best, never revisited.
- Prove with exchange / stays-ahead, or find a counterexample.
- Many interval, scheduling and reach problems are greedy.
- When choices interact or you must count, switch to DP.
