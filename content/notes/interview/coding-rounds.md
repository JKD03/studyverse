## What if your solution passes only the example?

A pair-sum example uses distinct positive numbers. Your code might reuse one index or fail with duplicates.

Clarify whether positions must differ. Try one 5 and then two 5s for a target of 10. Those tiny tests explain the constraint before you optimize.

## The basics

A **coding round** is usually a 45–60 minute session where you solve one or two algorithm problems while an interviewer watches, either on a shared editor or a whiteboard. It's not an exam graded only on the final answer. Interviewers assess four things, roughly equally:

| Signal | What they watch for |
|---|---|
| Problem solving | do you find a correct, efficient approach, and can you justify it? |
| Coding | is the code correct, clean and idiomatic in your language? |
| Communication | do you explain your thinking, ask good questions, take hints? |
| Verification | do you test your own code and find your own bugs? |

That's why a candidate who reaches the optimal solution silently and never tests it can score lower than one who reaches a near-optimal solution while clearly explaining, testing and analysing it. The process is visible and it's graded.

Preparation therefore has two halves: **knowing the patterns** (the DSA track) and **practising the performance** (this topic and the mock topics).

## A repeatable 45-minute script

| Minutes | Step | What to say/do |
|---|---|---|
| 0–5 | **Clarify** | Restate the problem. Ask about input size, value ranges, duplicates, negatives, empty input, expected output format. |
| 5–8 | **Examples** | Work one normal example and one edge case by hand. |
| 8–12 | **Brute force** | State it and its complexity, even if you won't code it. |
| 12–18 | **Optimise** | Identify the bottleneck; name a pattern; agree on the approach and complexity *before* coding. |
| 18–35 | **Code** | Clean, modular code. Narrate decisions. Use helper functions. |
| 35–42 | **Test** | Trace an example line by line; then edge cases; fix bugs calmly. |
| 42–45 | **Analyse** | Final time/space complexity; mention trade-offs or follow-ups. |

### The script in action

Problem: *"Given an array of integers and a target k, return the number of contiguous subarrays whose sum equals k."*

1. **Clarify**: "Can numbers be negative? How large can the array be? Return a count, not the subarrays themselves?" → negatives allowed, n up to 2 × 10⁴.
2. **Examples**: `[1, 1, 1], k = 2` → 2. Edge case: `[1, -1, 0], k = 0` → 3 (`[1,-1]`, `[0]`, `[1,-1,0]`).
3. **Brute force**: "Try every start and end, summing as I extend: O(n²) time, O(1) space. With n = 2 × 10⁴ that's 4 × 10⁸ operations, probably too slow."
4. **Optimise**: "Sliding window won't work because negatives make the sum non-monotonic. A subarray `(j, i]` sums to k when `prefix[i] − prefix[j] = k`, so I can count earlier prefixes equal to `prefix[i] − k` with a hash map: O(n) time, O(n) space." Wait for agreement.
5. **Code** (with a seeded `{0: 1}` and comments on why).
6. **Test**: trace `[1, -1, 0]` with k = 0 step by step, then `[]` and `[k]`.
7. **Analyse**: "O(n) time and space. If memory were tight and all numbers positive, a sliding window would give O(1) space."

Notice how much of the score is earned *outside* the coding step.

### Clarifying questions worth having ready

- How big is the input? (Sets the target complexity, see the Complexity topic.)
- Can values be negative, zero, duplicated? Is the input sorted?
- What should happen on empty input or when no answer exists?
- Is the input mutable? May I sort it?
- Should I return indices, values, a count, or a boolean? Any order requirements?
- Are there memory limits, or is this a streaming input?

## Pattern recognition prompts

- Sorted input or "find a boundary" → binary search.
- Contiguous subarray/substring → sliding window or prefix sums.
- Pairs/triplets in sorted data → two pointers.
- "Top k", "k-th" → heap or quickselect.
- All combinations/permutations → backtracking.
- Shortest steps in unweighted space → BFS.
- Dependencies → topological sort.
- "Number of ways", "min/max cost" with overlapping choices → DP.
- Next greater/smaller → monotonic stack.

More cues:

- "Minimise the maximum" / "smallest capacity that works" → binary search on the answer.
- Connected groups that merge over time → union-find.
- Prefix queries over many strings → trie.
- Intervals that overlap → sort by start or end, sweep.
- Cycle in a linked list or `next()` sequence → fast and slow pointers.
- Weighted shortest path → Dijkstra.
- "Is it possible…" with small n (≤ 20) → bitmask / backtracking.

### Using constraints to pick the approach

| n | Feasible complexity | Typical approach |
|---|---|---|
| ≤ 12 | O(n!) | permutations |
| ≤ 20 | O(2ⁿ) | subsets, bitmask DP |
| ≤ 500 | O(n³) | triple loops, interval DP |
| ≤ 5 000 | O(n²) | DP over pairs, all pairs |
| ≤ 10⁶ | O(n log n) / O(n) | sorting, heaps, two pointers, hashing |
| ≥ 10⁹ | O(log n) / O(1) | math, binary search |

## Communicating

- Think aloud — silence makes it impossible for the interviewer to help or give credit.
- When you choose something, say why ("a hash map gives O(1) lookups, trading O(n) memory").
- If you need a moment, say so: "Let me think for 30 seconds about the edge cases."
- Take hints gracefully; they are part of the interview.

Phrases that help:

- "Let me restate the problem to make sure I understood it…"
- "The brute force would be…, which is O(n²). The repeated work is…, so…"
- "I'll assume … — is that OK?"
- "Before I code, does this approach sound reasonable?"
- "I'm going to write a helper for … to keep the main function readable."
- "Let me trace this with the example to check it."

**Taking hints well**: a hint is information, not a judgement. Acknowledge it, connect it to your current approach ("Ah, so if I process the array from the right, the stack gives me the next greater element"), and continue. Arguing with a hint, or ignoring it, costs far more than needing one.

## Code quality signals

Meaningful names, small helpers, no duplicated logic, early returns for edge cases, no unused variables. Readable code is easier to debug live.

Also:

- Use your language's standard library (`Counter`, `heapq`, `TreeMap`, `bisect`) rather than reimplementing it.
- Keep the main function short; push details into well-named helpers.
- Handle edge cases explicitly at the top (guard clauses).
- Don't optimise micro-details (bit tricks instead of `%`) unless asked; clarity wins.

## Testing your own code

1. **Trace a normal example** line by line, writing variable values as you go. Say them out loud.
2. **Edge cases**: empty input, one element, all equal, negatives, maximum sizes, no valid answer.
3. **When you find a bug**: explain what's wrong before changing code. Calm, explained fixes are a positive signal.

Interviewers often have a failing case in mind; finding it yourself first is one of the strongest signals you can give.

## When you're stuck

Go back to examples, try the brute force, simplify the problem (smaller n, no duplicates), or ask a clarifying question. Partial progress with clear reasoning scores far better than silence.

Structured ways to get unstuck:

- **Solve it by hand** on a slightly bigger example, and watch what *you* do; that's often the algorithm.
- **Relax a constraint**: what if the array were sorted? What if there were no negatives? Then add the constraint back.
- **Think about the data structure**: "what would I need to look up quickly here?"
- **Work backwards** from the output.
- **Run through the pattern list** above and test each against the problem.

If time is running out, code the brute force cleanly and explain how you'd optimise: a working, well-tested suboptimal solution plus a clear plan beats a broken optimal one.

## Practice protocol

Timer on, talk aloud, no autocomplete-driven solutions, and log the attempt honestly in Studyverse (hints used, solution viewed). Honest logs are what make your readiness report meaningful.

A practice routine that builds real skill:

- **Spaced repetition**: re-solve problems you needed help with after a few days, then a few weeks, without looking.
- **Pattern-focused sets**: 5–10 problems of one pattern in a row, then mixed sets to practise recognition.
- **Write the post-mortem**: after each problem, one line on the key insight ("prefix sums because negatives break the window").
- **Simulate the medium**: if your interview uses a plain editor without autocomplete or running code, practise that way.

## Online assessments

Many companies start with an automated online test (HackerRank, CodeSignal): two to four problems in 60–90 minutes, graded by hidden test cases. Different skills matter: read all problems first and do the easiest first, watch the constraints for the intended complexity, test edge cases yourself (hidden tests love empty input and maximum sizes), and submit partial solutions that pass some tests rather than nothing.

## In depth: a repeatable approach under time pressure

### Minute-by-minute plan for a 45-minute round

| Minutes | Activity |
| --- | --- |
| 0–5 | Restate the problem, ask about input size, ranges, duplicates, empty input, output format |
| 5–12 | Examples by hand, brute force with complexity, then an optimised idea with complexity |
| 12–30 | Code it cleanly, narrating decisions |
| 30–38 | Dry-run on an example and edge cases; fix bugs |
| 38–45 | Discuss trade-offs, follow-ups, and your questions |

### From constraints to approach

n ≤ 20 → exponential search or bitmasks; n ≤ 500 → O(n³); n ≤ 5 000 → O(n²); n ≤ 10⁶ → O(n log n) or O(n); sorted input → binary search or two pointers; "all combinations" → backtracking; "minimum steps" → BFS; "optimal over choices with overlap" → DP; "top k" → heap; "contiguous" → sliding window or prefix sums.

### Writing code interviewers like

Meaningful names, small helpers, early returns for edge cases, no clever one-liners that hide bugs, and a consistent loop invariant you can state. Say what you're doing as you write, but don't narrate every keystroke.

### Testing out loud

Walk through a small normal case with actual values, then edge cases: empty, single element, all equal, negatives, maximum sizes (overflow in other languages). Fix bugs calmly and explain them.

### When stuck

Try a smaller example, a brute force, sorting the input, a different data structure, or working backwards from the output. Say what you're trying; interviewers give hints to candidates who make their reasoning visible.

### Practice plan

Mix problems across patterns, timed, without looking at solutions for at least 25 minutes. Re-solve problems you failed after a few days. Track mistakes by type (off-by-one, missed edge case, wrong pattern) and drill the weakest type.

## Common mistakes

- Coding before agreeing on the approach.
- Silence while thinking.
- Never stating complexity, or stating it wrong.
- Declaring "done" without testing.
- Getting defensive about bugs or hints.

## Recap

- Clarify → examples → brute force → optimise → code → test → analyse.
- Use constraints to pick the target complexity; name the pattern and the trade-off.
- Communicate continuously; take hints gracefully.
- Test your own code before the interviewer asks.
