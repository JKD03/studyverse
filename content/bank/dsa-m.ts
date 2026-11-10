import type { QuizQuestion } from "../types";
import { mc, num, txt } from "./helpers";

// Top-up so every DSA topic has enough questions for three disjoint test pools.
export const dsaBankM: Record<string, QuizQuestion[]> = {
  "stacks-queues": [
    num("H", "Implement Queue using Stacks: 6 enqueues then 6 dequeues. How many pushes onto the out-stack in total?", 6, "Each element moves once."),
  ],
  monotonic: [
    num("H", "Daily Temperatures on [30, 40, 50, 60]: sum of waits?", 3, "Each day waits 1 except the last."),
    mc("H", "Online Stock Span stores (price, span) pairs so that…", ["Prices are sorted", "Popped spans are merged, keeping each query amortised O(1)", "It uses less memory", "Spans never change"], 1, "Collapsing dominated days."),
  ],
  intervals: [
    num("H", "Merge [[1,4],[4,5],[6,8],[7,9]]: how many intervals remain?", 2, "[1,5] and [6,9]."),
    mc("H", "Meeting Rooms I (can one person attend all?) is solved by…", ["A heap", "Sorting by start and checking each start ≥ previous end", "Union-find", "DP"], 1, "Any overlap fails."),
    txt("H", "Name the LeetCode problem that adds an interval to a sorted, non-overlapping list.", ["insert interval"], "Insert Interval (57)."),
  ],
  recursion: [
    num("H", "How many calls does memoised Fibonacci make for fib(10) (counting cache hits as calls)?", 19, "fib(10) calls fib(9) and fib(8); each n ≥ 2 makes two calls: 1 + 2 × 9 = 19."),
  ],
  backtracking: [
    num("H", "How many subsets of [1, 2, 3, 4, 5] have exactly 2 elements?", 10, "C(5, 2)."),
  ],
  bfs: [
    num("H", "BFS from the top-left of an empty 5 × 5 grid (4 directions): distance to the bottom-right?", 8, "4 + 4 steps."),
    mc("H", "Word Ladder II (all shortest sequences) first runs BFS to…", ["Find any path", "Build the layered parent graph, then backtracks paths from the end", "Sort words", "Count letters"], 1, "BFS + DFS reconstruction."),
  ],
  "union-find": [
    num("H", "10 nodes, unions (1,2), (2,3), (4,5), (3,1). How many components?", 7, "{1,2,3}, {4,5} and 5 singletons."),
  ],
};
