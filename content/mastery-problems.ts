import { leetcodeTitles } from "./leetcode-titles";
import type { ProblemDef } from "./types";

// Fourth wave: enough LeetCode problems per section to prove mastery of it, including LeetCode's
// SQL, concurrency and "Design" problems for the non-DSA tracks. Entries are "slug:D" with D in
// E/M/H, and a trailing "*" marks LeetCode Premium. Problems already in the library elsewhere are
// skipped in content/index.ts, so overlaps here are harmless.

type Spec = { pattern: string; minutes: Record<"E" | "M" | "H", number>; items: string[] };
const STD = { E: 15, M: 30, H: 45 };

const SPECS: Record<string, Spec> = {
  complexity: { pattern: "cost analysis", minutes: STD, items: [
    "build-array-from-permutation:E", "concatenation-of-array:E", "shuffle-the-array:E", "richest-customer-wealth:E", "number-of-good-pairs:E", "find-numbers-with-even-number-of-digits:E", "sum-of-all-odd-length-subarrays:E", "arranging-coins:E", "valid-perfect-square:E", "sum-of-square-numbers:M", "count-the-digits-that-divide-a-number:E",
    "running-sum-of-1d-array:E", "fizz-buzz:E", "power-of-two:E", "power-of-three:E", "contains-duplicate:E", "missing-number:E",
    "majority-element:E", "number-of-1-bits:E", "reverse-integer:M", "palindrome-number:E", "add-digits:E", "ugly-number:E",
    "count-primes:M", "powx-n:M", "sqrtx:E", "kth-largest-element-in-an-array:M", "majority-element-ii:M", "first-missing-positive:H",
  ] },
  "fast-slow-pointers": { pattern: "fast/slow pointers", minutes: STD, items: [
    "swapping-nodes-in-a-linked-list:M", "partition-list:M", "next-greater-node-in-linked-list:M", "remove-zero-sum-consecutive-nodes-from-linked-list:M", "linked-list-components:M", "remove-duplicates-from-sorted-list-ii:M",
    "linked-list-cycle:E", "linked-list-cycle-ii:M", "middle-of-the-linked-list:E", "happy-number:E", "find-the-duplicate-number:M",
    "palindrome-linked-list:E", "circular-array-loop:M", "delete-the-middle-node-of-a-linked-list:M", "maximum-twin-sum-of-a-linked-list:M",
    "remove-nth-node-from-end-of-list:M", "reorder-list:M", "intersection-of-two-linked-lists:E", "sort-list:M", "split-linked-list-in-parts:M",
    "convert-sorted-list-to-binary-search-tree:M", "rotate-list:M",
  ] },
  intervals: { pattern: "intervals / sweep line", minutes: STD, items: [
    "merge-intervals:M", "insert-interval:M", "non-overlapping-intervals:M", "minimum-number-of-arrows-to-burst-balloons:M",
    "meeting-rooms:E*", "meeting-rooms-ii:M*", "interval-list-intersections:M", "car-pooling:M", "remove-covered-intervals:M",
    "employee-free-time:H*", "my-calendar-i:M", "my-calendar-ii:M", "my-calendar-iii:H", "maximum-profit-in-job-scheduling:H",
    "data-stream-as-disjoint-intervals:H", "range-module:H", "the-skyline-problem:H", "minimum-interval-to-include-each-query:H",
    "summary-ranges:E", "meeting-rooms-iii:H", "count-days-without-meetings:M", "divide-intervals-into-minimum-number-of-groups:M",
    "count-integers-in-intervals:H", "video-stitching:M", "teemo-attacking:E",
  ] },
  bfs: { pattern: "breadth-first search", minutes: STD, items: [
    "rotting-oranges:M", "01-matrix:M", "shortest-path-in-binary-matrix:M", "open-the-lock:M", "nearest-exit-from-entrance-in-maze:M",
    "snakes-and-ladders:M", "minimum-genetic-mutation:M", "word-ladder:H", "word-ladder-ii:H", "shortest-path-to-get-all-keys:H",
    "shortest-path-in-a-grid-with-obstacles-elimination:H", "bus-routes:H", "shortest-path-visiting-all-nodes:H", "sliding-puzzle:H",
    "as-far-from-land-as-possible:M", "map-of-highest-peak:M", "binary-tree-zigzag-level-order-traversal:M", "jump-game-iii:M",
    "minimum-knight-moves:M*", "shortest-bridge:M", "walls-and-gates:M*", "cut-off-trees-for-golf-event:H",
    "minimum-moves-to-reach-target-with-rotations:H",
  ] },
  dfs: { pattern: "depth-first search", minutes: STD, items: [
    "number-of-islands:M", "max-area-of-island:M", "flood-fill:E", "surrounded-regions:M", "pacific-atlantic-water-flow:M",
    "number-of-enclaves:M", "number-of-closed-islands:M", "count-sub-islands:M", "making-a-large-island:H",
    "longest-increasing-path-in-a-matrix:H", "island-perimeter:E", "path-sum-ii:M", "sum-root-to-leaf-numbers:M",
    "detonate-the-maximum-bombs:M", "minimum-fuel-cost-to-report-to-the-capital:M", "number-of-distinct-islands:M*",
    "reorder-routes-to-make-all-paths-lead-to-the-city-zero:M",
  ] },
  "graph-representations": { pattern: "graph modelling", minutes: STD, items: [
    "find-all-groups-of-farmland:M", "maximum-total-importance-of-roads:M", "count-the-number-of-complete-components:M", "shortest-path-with-alternating-colors:M", "time-needed-to-inform-all-employees:M", "find-the-celebrity:M*",
    "find-if-path-exists-in-graph:E", "find-the-town-judge:E", "find-center-of-star-graph:E", "all-paths-from-source-to-target:M",
    "keys-and-rooms:M", "number-of-provinces:M", "clone-graph:M", "maximal-network-rank:M",
    "minimum-number-of-vertices-to-reach-all-nodes:M", "find-champion-ii:M", "count-unreachable-pairs-of-nodes-in-an-undirected-graph:M",
    "number-of-operations-to-make-network-connected:M", "maximum-star-sum-of-a-graph:M", "minimum-degree-of-a-connected-trio-in-a-graph:H",
    "find-closest-node-to-given-two-nodes:M",
  ] },
  "topological-sort": { pattern: "topological order", minutes: STD, items: [
    "course-schedule:M", "course-schedule-ii:M", "course-schedule-iv:M", "find-all-possible-recipes-from-given-supplies:M",
    "parallel-courses-iii:H", "sort-items-by-groups-respecting-dependencies:H", "alien-dictionary:H*", "largest-color-value-in-a-directed-graph:H",
    "build-a-matrix-with-conditions:H", "find-eventual-safe-states:M", "minimum-height-trees:M", "loud-and-rich:M",
    "sequence-reconstruction:M*", "parallel-courses:M*", "all-ancestors-of-a-node-in-a-directed-acyclic-graph:M",
    "maximum-employees-to-be-invited-to-a-meeting:H", "count-ways-to-build-rooms-in-an-ant-colony:H", "strange-printer-ii:H",
  ] },
  "union-find": { pattern: "disjoint set union", minutes: STD, items: [
    "smallest-string-with-swaps:M", "regions-cut-by-slashes:M", "lexicographically-smallest-equivalent-string:M",
    "satisfiability-of-equality-equations:M", "accounts-merge:M", "redundant-connection:M", "redundant-connection-ii:H",
    "most-stones-removed-with-same-row-or-column:M", "similar-string-groups:H", "number-of-islands-ii:H*",
    "largest-component-size-by-common-factor:H", "minimize-malware-spread:H", "remove-max-number-of-edges-to-keep-graph-fully-traversable:H",
    "evaluate-division:M", "the-earliest-moment-when-everyone-become-friends:M*", "number-of-good-paths:H",
    "graph-connectivity-with-threshold:H", "graph-valid-tree:M*", "number-of-connected-components-in-an-undirected-graph:M*",
  ] },
  "shortest-paths": { pattern: "shortest paths", minutes: STD, items: [
    "network-delay-time:M", "path-with-maximum-probability:M", "cheapest-flights-within-k-stops:M", "path-with-minimum-effort:M",
    "find-the-city-with-the-smallest-number-of-neighbors-at-a-threshold-distance:M", "number-of-ways-to-arrive-at-destination:M",
    "minimum-cost-to-make-at-least-one-valid-path-in-a-grid:H", "minimum-obstacle-removal-to-reach-corner:H",
    "second-minimum-time-to-reach-destination:H", "minimum-weighted-subgraph-with-the-required-paths:H",
    "minimum-cost-to-reach-destination-in-time:H", "the-maze-ii:M*", "minimum-time-to-visit-a-cell-in-a-grid:H",
    "find-edges-in-shortest-paths:H", "minimum-time-to-visit-disappearing-nodes:M", "modify-graph-edge-weights:H",
    "number-of-restricted-paths-from-first-to-last-node:M", "reachable-nodes-in-subdivided-graph:H",
    "minimum-cost-of-a-path-with-special-roads:M",
  ] },
  mst: { pattern: "minimum spanning tree", minutes: STD, items: [
    "minimum-score-of-a-path-between-two-cities:M", "path-with-maximum-minimum-value:M*",
    "min-cost-to-connect-all-points:M", "find-critical-and-pseudo-critical-edges-in-minimum-spanning-tree:H",
    "connecting-cities-with-minimum-cost:M*", "optimize-water-distribution-in-a-village:H*",
    "checking-existence-of-edge-length-limited-paths:H", "swim-in-rising-water:H",
  ] },
  "advanced-graphs": { pattern: "advanced graph algorithms", minutes: STD, items: [
    "reconstruct-itinerary:H", "critical-connections-in-a-network:H", "cracking-the-safe:H", "valid-arrangement-of-pairs:H",
    "is-graph-bipartite:M", "possible-bipartition:M", "kth-ancestor-of-a-tree-node:H", "maximum-students-taking-exam:H",
    "minimum-number-of-days-to-disconnect-island:H", "find-the-shortest-superstring:H", "count-subtrees-with-max-distance-between-cities:H",
    "sum-of-distances-in-tree:H", "minimum-edge-weight-equilibrium-queries-in-a-tree:H", "longest-cycle-in-a-graph:H",
    "frog-position-after-t-seconds:H", "count-pairs-of-connectable-servers-in-a-weighted-tree-network:M",
  ] },
  tries: { pattern: "trie", minutes: STD, items: [
    "implement-trie-prefix-tree:M", "design-add-and-search-words-data-structure:M", "word-search-ii:H", "replace-words:M",
    "longest-word-in-dictionary:M", "search-suggestions-system:M", "maximum-xor-of-two-numbers-in-an-array:M",
    "maximum-xor-with-an-element-from-array:H", "palindrome-pairs:H", "stream-of-characters:H", "prefix-and-suffix-search:H",
    "map-sum-pairs:M", "implement-magic-dictionary:M", "concatenated-words:H", "count-prefix-and-suffix-pairs-ii:H",
    "sum-of-prefix-scores-of-strings:H", "longest-common-suffix-queries:H", "word-squares:H*", "design-search-autocomplete-system:H*",
    "extra-characters-in-a-string:M",
  ] },
  bst: { pattern: "binary search tree", minutes: STD, items: [
    "search-in-a-binary-search-tree:E", "insert-into-a-binary-search-tree:M", "delete-node-in-a-bst:M", "validate-binary-search-tree:M",
    "kth-smallest-element-in-a-bst:M", "lowest-common-ancestor-of-a-binary-search-tree:M", "binary-search-tree-iterator:M",
    "two-sum-iv-input-is-a-bst:E", "trim-a-binary-search-tree:M", "recover-binary-search-tree:M", "serialize-and-deserialize-bst:M",
    "convert-sorted-array-to-binary-search-tree:E", "minimum-absolute-difference-in-bst:E", "range-sum-of-bst:E",
    "convert-bst-to-greater-tree:M", "construct-binary-search-tree-from-preorder-traversal:M", "balance-a-binary-search-tree:M",
    "all-elements-in-two-binary-search-trees:M", "maximum-sum-bst-in-binary-tree:H", "unique-binary-search-trees:M",
    "unique-binary-search-trees-ii:M", "find-mode-in-binary-search-tree:E", "inorder-successor-in-bst:M*", "contains-duplicate-iii:H",
  ] },
  "search-on-answer": { pattern: "binary search on the answer", minutes: STD, items: [
    "koko-eating-bananas:M", "capacity-to-ship-packages-within-d-days:M", "minimum-number-of-days-to-make-m-bouquets:M",
    "find-the-smallest-divisor-given-a-threshold:M", "magnetic-force-between-two-balls:M", "minimum-time-to-complete-trips:M",
    "split-array-largest-sum:H", "find-k-th-smallest-pair-distance:H", "kth-smallest-number-in-multiplication-table:H",
    "minimize-max-distance-to-gas-station:H*", "maximum-running-time-of-n-computers:H",
    "minimized-maximum-of-products-distributed-to-any-store:M", "minimum-limit-of-balls-in-a-bag:M",
    "maximum-candies-allocated-to-k-children:M", "minimum-speed-to-arrive-on-time:M", "maximum-number-of-removable-characters:M",
    "minimize-the-maximum-of-two-arrays:M", "nth-magical-number:H", "k-th-smallest-prime-fraction:M", "minimum-time-to-repair-cars:M",
    "house-robber-iv:M", "minimize-maximum-of-array:M",
  ] },
  "bit-manipulation": { pattern: "bit manipulation", minutes: STD, items: [
    "single-number:E", "single-number-ii:M", "single-number-iii:M", "counting-bits:E", "reverse-bits:E", "sum-of-two-integers:M",
    "power-of-four:E", "hamming-distance:E", "total-hamming-distance:M", "bitwise-and-of-numbers-range:M", "gray-code:M",
    "maximum-product-of-word-lengths:M", "minimum-flips-to-make-a-or-b-equal-to-c:M", "find-the-original-array-of-prefix-xor:M",
    "count-triplets-that-can-form-two-arrays-of-equal-xor:M", "xor-queries-of-a-subarray:M", "divide-two-integers:M",
    "utf-8-validation:M", "binary-watch:E",
  ] },
  recursion: { pattern: "recursion", minutes: STD, items: [
    "fibonacci-number:E", "reverse-linked-list:E", "merge-two-sorted-lists:E", "swap-nodes-in-pairs:M", "k-th-symbol-in-grammar:M",
    "find-the-winner-of-the-circular-game:M", "different-ways-to-add-parentheses:M", "decode-string:M", "n-th-tribonacci-number:E",
    "count-good-numbers:M", "predict-the-winner:M", "strobogrammatic-number-ii:M*", "elimination-game:M", "special-binary-string:H",
  ] },
  math: { pattern: "maths", minutes: STD, items: [
    "plus-one:E", "excel-sheet-column-number:E", "excel-sheet-column-title:E", "factorial-trailing-zeroes:M", "multiply-strings:M",
    "water-and-jug-problem:M", "random-pick-with-weight:M", "implement-rand10-using-rand7:M", "max-points-on-a-line:H",
    "erect-the-fence:H", "super-pow:M", "integer-to-roman:M", "roman-to-integer:E", "ugly-number-ii:M", "nth-digit:M",
    "perfect-number:E", "valid-square:M", "self-dividing-numbers:E", "add-binary:E", "fraction-to-recurring-decimal:M",
    "largest-perimeter-triangle:E", "count-anagrams:H", "number-of-ways-to-reorder-array-to-get-same-bst:H",
  ] },
  heaps: { pattern: "heap / priority queue", minutes: STD, items: [
    "kth-largest-element-in-a-stream:E", "last-stone-weight:E", "k-closest-points-to-origin:M", "task-scheduler:M",
    "find-median-from-data-stream:H", "top-k-frequent-elements:M", "top-k-frequent-words:M", "merge-k-sorted-lists:H",
    "reorganize-string:M", "sort-characters-by-frequency:M", "ipo:H", "minimum-cost-to-hire-k-workers:H",
    "smallest-range-covering-elements-from-k-lists:H", "sliding-window-median:H", "find-k-pairs-with-smallest-sums:M",
    "single-threaded-cpu:M", "seat-reservation-manager:M", "maximum-subsequence-score:M", "total-cost-to-hire-k-workers:M",
    "process-tasks-using-servers:M", "furthest-building-you-can-reach:M",
  ] },

  // Databases: LeetCode's SQL problems, grouped by the skill each one drills.
  "relational-fundamentals": { pattern: "SQL basics", minutes: { E: 10, M: 20, H: 30 }, items: [
    "recyclable-and-low-fat-products:E", "find-customer-referee:E", "big-countries:E", "article-views-i:E", "invalid-tweets:E",
    "not-boring-movies:E", "calculate-special-bonus:E", "triangle-judgement:E", "employees-whose-manager-left-the-company:E",
    "find-total-time-spent-by-each-employee:E", "daily-leads-and-partners:E",
  ] },
  "schema-normalization": { pattern: "data cleaning & DML", minutes: { E: 10, M: 20, H: 30 }, items: [
    "delete-duplicate-emails:E", "swap-sex-of-employees:E", "fix-names-in-a-table:E", "patients-with-a-condition:E", "find-users-with-valid-e-mails:E",
  ] },
  joins: { pattern: "SQL joins", minutes: { E: 10, M: 20, H: 30 }, items: [
    "combine-two-tables:E", "employees-earning-more-than-their-managers:E", "customers-who-never-order:E", "rising-temperature:E",
    "replace-employee-id-with-the-unique-identifier:E", "customer-who-visited-but-did-not-make-any-transactions:E",
    "average-time-of-process-per-machine:E", "students-and-examinations:E", "managers-with-at-least-5-direct-reports:M",
    "confirmation-rate:M", "department-highest-salary:M", "trips-and-users:H", "employee-bonus:E", "product-sales-analysis-i:E",
    "sales-person:E", "the-number-of-employees-which-report-to-each-employee:E", "product-price-at-a-given-date:M",
    "market-analysis-i:M", "tree-node:M", "primary-department-for-each-employee:E", "top-travellers:E",
  ] },
  aggregations: { pattern: "SQL aggregation", minutes: { E: 10, M: 20, H: 30 }, items: [
    "duplicate-emails:E", "second-highest-salary:M", "nth-highest-salary:M", "average-selling-price:E",
    "percentage-of-users-attended-a-contest:E", "queries-quality-and-percentage:E", "monthly-transactions-i:M",
    "immediate-food-delivery-ii:M", "game-play-analysis-iv:M", "customers-who-bought-all-products:M", "count-salary-categories:M",
    "classes-with-at-least-5-students:E", "find-followers-count:E", "biggest-single-number:E",
    "number-of-unique-subjects-taught-by-each-teacher:E", "user-activity-for-the-past-30-days-i:E", "project-employees-i:E",
    "customer-placing-the-largest-number-of-orders:E", "group-sold-products-by-the-date:E", "list-the-products-ordered-in-a-period:E",
    "investments-in-2016:M", "friend-requests-ii-who-has-the-most-friends:M",
  ] },
  "ctes-windows": { pattern: "window functions & CTEs", minutes: { E: 10, M: 20, H: 30 }, items: [
    "rank-scores:M", "consecutive-numbers:M", "department-top-three-salaries:H", "last-person-to-fit-in-the-bus:M",
    "restaurant-growth:M", "human-traffic-of-stadium:H", "exchange-seats:M", "movie-rating:M", "game-play-analysis-i:E",
    "product-sales-analysis-iii:M", "capital-gainloss:M",
  ] },

  // CS and LLD: LeetCode's concurrency problems.
  concurrency: { pattern: "multithreading", minutes: STD, items: [
    "print-in-order:E", "print-foobar-alternately:M", "print-zero-even-odd:M", "building-h2o:M", "fizz-buzz-multithreaded:M",
    "the-dining-philosophers:M", "web-crawler-multithreaded:M*",
  ] },
  "concurrency-lld": { pattern: "thread-safe design", minutes: STD, items: ["design-bounded-blocking-queue:M*"] },

  // LLD: LeetCode "Design" problems, which are small machine-coding exercises.
  "design-patterns": { pattern: "object-oriented design", minutes: STD, items: [
    "design-hashmap:E", "design-hashset:E", "design-linked-list:M", "design-circular-queue:M", "design-circular-deque:M",
    "design-browser-history:M", "design-underground-system:M", "design-authentication-manager:M", "design-a-food-rating-system:M",
    "design-a-number-container-system:M", "design-movie-rental-system:H", "design-bitset:M", "snapshot-array:M",
    "time-based-key-value-store:M", "design-memory-allocator:M", "design-an-atm-machine:M", "design-a-text-editor:H",
    "all-oone-data-structure:H", "design-front-middle-back-queue:M", "insert-delete-getrandom-o1:M", "stock-price-fluctuation:M",
    "design-spreadsheet:M", "design-task-manager:M",
  ] },
  composition: { pattern: "composing data structures", minutes: STD, items: [
    "min-stack:M", "implement-queue-using-stacks:E", "implement-stack-using-queues:E", "lru-cache:M", "lfu-cache:H",
  ] },
  "ex-parking-lot": { pattern: "machine coding", minutes: STD, items: ["design-parking-system:E"] },
  "ex-library": { pattern: "machine coding", minutes: STD, items: ["design-a-leaderboard:M*", "design-tic-tac-toe:M*", "design-snake-game:M*"] },
  "ex-rate-limiter-lld": { pattern: "rate limiting", minutes: STD, items: ["logger-rate-limiter:E*", "design-hit-counter:M*"] },

  // HLD case studies with a LeetCode counterpart.
  "cs-url-shortener": { pattern: "ID encoding", minutes: STD, items: ["encode-and-decode-tinyurl:M"] },
  "cs-file-storage": { pattern: "hierarchical namespace", minutes: STD, items: ["design-file-system:M*", "design-in-memory-file-system:H*"] },
  "cs-news-feed": { pattern: "feed merge", minutes: STD, items: ["design-twitter:M"] },
};

const SMALL = new Set(["a", "an", "and", "as", "at", "by", "for", "from", "in", "of", "on", "or", "the", "to", "with"]);
const ROMAN = new Set(["i", "ii", "iii", "iv"]);

function titleOf(slug: string): string {
  if (leetcodeTitles[slug]) return leetcodeTitles[slug];
  return slug.split("-").map((w, i) => {
    if (ROMAN.has(w) && i > 0) return w.toUpperCase();
    if (SMALL.has(w) && i > 0) return w;
    return w.charAt(0).toUpperCase() + w.slice(1);
  }).join(" ");
}

const DIFF = { E: "easy", M: "medium", H: "hard" } as const;
const SET = { E: "foundation", M: "pattern", H: "advanced" } as const;

export const masteryProblems: ProblemDef[] = Object.entries(SPECS).flatMap(([topic, spec]) =>
  spec.items.map((item) => {
    const premium = item.endsWith("*");
    const [slug, d] = item.replace("*", "").split(":") as [string, "E" | "M" | "H"];
    return {
      slug, title: titleOf(slug), difficulty: DIFF[d], pattern: spec.pattern, minutes: spec.minutes[d], topic, set: SET[d],
      ...(premium ? { premium: true } : {}),
    };
  }),
);
