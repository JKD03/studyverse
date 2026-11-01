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

## Communicating

- Think aloud — silence makes it impossible for the interviewer to help or give credit.
- When you choose something, say why ("a hash map gives O(1) lookups, trading O(n) memory").
- If you need a moment, say so: "Let me think for 30 seconds about the edge cases."
- Take hints gracefully; they are part of the interview.

## Code quality signals

Meaningful names, small helpers, no duplicated logic, early returns for edge cases, no unused variables. Readable code is easier to debug live.

## When you're stuck

Go back to examples, try the brute force, simplify the problem (smaller n, no duplicates), or ask a clarifying question. Partial progress with clear reasoning scores far better than silence.

## Practice protocol

Timer on, talk aloud, no autocomplete-driven solutions, and log the attempt honestly in Studyverse (hints used, solution viewed). Honest logs are what make your readiness report meaningful.

## Recap

- Clarify → examples → brute force → optimise → code → test → analyse.
- Name the pattern and the trade-off.
- Test your own code before the interviewer asks.
