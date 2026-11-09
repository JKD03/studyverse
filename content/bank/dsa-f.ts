import type { QuizQuestion } from "../types";
import { bigOForms, cx, mc, ms, num, ord, trace, txt } from "./helpers";

// Second wave of DSA questions: greedy, dynamic programming, bits, maths and advanced graphs.
export const dsaBankF: Record<string, QuizQuestion[]> = {
  greedy: [
    num("E", "Assign Cookies with greed g = [1, 2, 3] and cookie sizes s = [1, 1]: how many children are content?", 1,
      "Sort both and give the smallest cookie that satisfies each child. Only the child with greed 1 can be satisfied."),
    txt("E", "Lemonade Change for bills [5, 5, 10, 10, 20]: can you give change to everyone? Answer true or false.", ["false", "no"],
      "After the two 10s you hold no 5s (each 10 used one), so you can't make 15 for the 20."),
    txt("M", "Jump Game on [3, 2, 1, 0, 4]: can you reach the last index? Answer true or false.", ["false", "no"],
      "The furthest reach gets stuck at index 3 (value 0). Track the maximum reachable index; if i ever exceeds it, fail."),
    num("M", "Jump Game II on [2, 3, 1, 1, 4]: what is the minimum number of jumps?", 2,
      "0 → 1 → 4. Treat it as BFS by ranges: each jump extends to the furthest reach of the current range."),
    num("M", "Gas Station with gas = [1, 2, 3, 4, 5] and cost = [3, 4, 5, 1, 2]: what is the starting index?", 3,
      "Total gas (15) ≥ total cost (15), so a start exists. Reset the start whenever the running tank goes negative; the last reset is at index 3."),
    txt("M", "Partition Labels for \"ababcbacadefegdehijhklij\": write the part sizes separated by spaces.", ["9 7 8"],
      "Record each letter's last index. Extend the current part to the furthest last index seen, and cut when i reaches it."),
    txt("M", "Hand of Straights with hand [1, 2, 3, 6, 2, 3, 4, 7, 8] and groupSize 3: is it possible? Answer true or false.", ["true", "yes"],
      "[1,2,3], [2,3,4], [6,7,8]. Always start a group from the smallest remaining card."),
    num("H", "Candy with ratings [1, 0, 2]: what is the minimum number of candies?", 5,
      "Two passes: left to right enforce more than the left neighbour, right to left enforce more than the right neighbour (taking the max). That gives [2, 1, 2] = 5."),
    txt("M", "Valid Parenthesis String \"(*))\": is it valid? Answer true or false.", ["true", "yes"],
      "Track the range [lo, hi] of possible open counts. '*' widens it. Treating * as '(' gives \"(())\"."),
    cx("M", "What is the time complexity of this Jump Game check?", `
def can_jump(a):
    reach = 0
    for i, x in enumerate(a):
        if i > reach:
            return False
        reach = max(reach, i + x)
    return True`, ["n"],
      "One pass with O(1) work per index."),
    mc("M", "What is the standard way to prove a greedy algorithm correct?", ["An exchange argument: any optimal solution can be changed step by step into the greedy one without getting worse", "Test it on many random inputs", "Show it runs in O(n log n)", "Show it matches the brute force on small inputs"], 0,
      "Exchange arguments (or 'greedy stays ahead') prove the local choice is safe. Testing builds confidence but proves nothing.", {
        notes: ["Correct.", "That's evidence, not proof.", "Speed says nothing about correctness.", "Same: evidence only."],
      }),
    ms("M", "Which problems have a correct greedy solution?", ["Activity selection (maximise non-overlapping intervals)", "Huffman coding", "0/1 knapsack", "Fractional knapsack"], [0, 1, 3],
      "0/1 knapsack needs DP, because taking the best value-per-weight item can block a better combination. Fractional knapsack can take part of an item, so greedy by ratio works."),
    num("M", "Coins [1, 3, 4] and amount 6: how many coins does the **greedy** (largest coin first) approach use?", 3,
      "Greedy takes 4 + 1 + 1 = 3 coins, but 3 + 3 = 2 coins is optimal. Greedy coin change only works for canonical coin systems, so use DP in general."),
    num("M", "Fractional knapsack with capacity 50 and items (value, weight) = (60, 10), (100, 20), (120, 30): what is the maximum value?", 240,
      "Ratios are 6, 5 and 4. Take the first two fully (160, weight 30), then 20/30 of the third (80). Total 240."),
    ord("M", "Order the steps of the one-pass Gas Station solution.", [
      "If total gas < total cost, return −1",
      "Walk the stations, adding gas[i] − cost[i] to a running tank",
      "If the tank goes negative, set the start to i + 1 and reset the tank to 0",
      "Return the start",
    ], "No station between the old start and the failure point can work either, so jumping past them is safe."),
  ],

  "dp-1d": [
    num("E", "Climbing Stairs with n = 5 (steps of 1 or 2): how many distinct ways are there?", 8,
      "ways(n) = ways(n − 1) + ways(n − 2): 1, 2, 3, 5, 8."),
    num("E", "Min Cost Climbing Stairs for cost = [10, 15, 20]?", 15,
      "Start at index 1 (15) and jump two steps to the top."),
    num("M", "House Robber on [2, 7, 9, 3, 1]: what is the maximum loot?", 12,
      "2 + 9 + 1 = 12. dp[i] = max(dp[i − 1], dp[i − 2] + a[i])."),
    num("M", "House Robber II (houses in a circle) on [1, 2, 3, 1]?", 4,
      "Solve twice, once excluding the first house and once excluding the last, and take the larger. Here 1 + 3 = 4."),
    num("M", "Decode Ways for \"11106\"?", 2,
      "\"11106\" → [1,1,10,6] or [11,10,6]. A '0' must pair with the 1 or 2 before it."),
    num("M", "Coin Change with coins [1, 2, 5] and amount 11: what is the fewest number of coins?", 3,
      "5 + 5 + 1. dp[a] = 1 + min(dp[a − c]) over the coins."),
    num("M", "Perfect Squares for n = 13: what is the least number of perfect squares that sum to it?", 2,
      "4 + 9. dp[n] = 1 + min(dp[n − k²])."),
    txt("M", "Word Break with s = \"applepenapple\" and dictionary [\"apple\", \"pen\"]: can s be segmented? Answer true or false.", ["true", "yes"],
      "apple + pen + apple. dp[i] is true if some dictionary word ends at i and dp[i − len] is true."),
    num("M", "Combination Sum IV with nums [1, 2, 3] and target 4: how many ordered combinations are there?", 7,
      "Order matters, so dp[t] = Σ dp[t − x]: dp = 1, 1, 2, 4, 7."),
    num("M", "Longest Increasing Subsequence of [10, 9, 2, 5, 3, 7, 101, 18]: how long is it?", 4,
      "For example 2, 3, 7, 18."),
    cx("M", "What is the time complexity of this LIS solution?", `
def lis(a):
    dp = [1] * len(a)
    for i in range(len(a)):
        for j in range(i):
            if a[j] < a[i]:
                dp[i] = max(dp[i], dp[j] + 1)
    return max(dp, default=0)`, ["n^2"],
      "For each i it checks every j < i."),
    cx("H", "What is the time complexity of this LIS solution?", `
from bisect import bisect_left

def lis(a):
    tails = []
    for x in a:
        i = bisect_left(tails, x)
        if i == len(tails):
            tails.append(x)
        else:
            tails[i] = x
    return len(tails)`, ["n log n"],
      "tails stays sorted, so each element needs one binary search. tails[k] is the smallest possible tail of an increasing subsequence of length k + 1."),
    cx("M", "Coin Change for amount A with k coin types: what is the time complexity?", `
def coin_change(coins, A):
    dp = [0] + [float("inf")] * A
    for a in range(1, A + 1):
        for c in coins:
            if c <= a:
                dp[a] = min(dp[a], dp[a - c] + 1)
    return dp[A] if dp[A] != float("inf") else -1`, ["A * k", "k * A", "Ak", "kA"],
      "A states with k transitions each. This is pseudo-polynomial: it grows with the amount's value, not the size of its input."),
    ord("M", "Order the steps for designing a DP solution.", [
      "Define the state: what does dp[i] mean?",
      "Write the recurrence relating dp[i] to smaller states",
      "Set the base cases",
      "Choose an evaluation order where dependencies come first",
      "Read the answer from the right state (and shrink memory if possible)",
    ], "Most DP bugs come from a vague state definition, so pin down what dp[i] means first."),
    mc("M", "Which two properties make a problem a good fit for dynamic programming?", ["Optimal substructure and overlapping subproblems", "Sorted input and a monotonic predicate", "A greedy choice property and no repeats", "A graph with no cycles and positive weights"], 0,
      "Optimal answers are built from optimal sub-answers, and the same subproblems recur, so caching pays off.", {
        notes: ["Correct.", "That's binary search on the answer.", "That's greedy.", "That's DAG shortest paths, which is a DP but not the general criterion."],
      }),
    trace("M", "What does ways(6) return?", `
def ways(n):
    dp = [0] * (n + 1)
    dp[0] = dp[1] = 1
    for i in range(2, n + 1):
        dp[i] = dp[i - 1] + dp[i - 2]
    return dp[n]`, 13,
      "1, 1, 2, 3, 5, 8, 13. It's Fibonacci, as in Climbing Stairs."),
    txt("M", "House Robber needs only the previous two dp values. What extra space does the optimised version use? Answer in Big-O.", bigOForms("1"),
      "Keep two variables (prev2, prev1) and roll them forward."),
    num("H", "Partition Equal Subset Sum on [1, 5, 11, 5]: what sum must each half reach?", 11,
      "The total is 22, so each half must be 11 ([11] and [1, 5, 5]). That makes it a subset-sum DP on a boolean array, iterating the sum backwards."),
  ],

  "dp-2d": [
    num("E", "Unique Paths in a 3 × 7 grid (moving only right or down)?", 28,
      "C(3 + 7 − 2, 3 − 1) = C(8, 2) = 28, or dp[r][c] = dp[r − 1][c] + dp[r][c − 1]."),
    num("M", "Unique Paths II on [[0,0,0], [0,1,0], [0,0,0]] (1 = obstacle)?", 2,
      "Around the center obstacle either via the top row or the left column. Obstacle cells get dp = 0."),
    num("M", "Minimum Path Sum on [[1,3,1], [1,5,1], [4,2,1]]?", 7,
      "1 → 3 → 1 → 1 → 1 = 7."),
    num("M", "Triangle [[2], [3,4], [6,5,7], [4,1,8,3]]: what is the minimum top-to-bottom path sum?", 11,
      "2 + 3 + 5 + 1 = 11. Working bottom-up, each cell adds the smaller of the two cells below it."),
    num("M", "Maximal Square on [[1,0,1,0,0], [1,0,1,1,1], [1,1,1,1,1], [1,0,0,1,0]]: what is the largest square's area?", 4,
      "A 2 × 2 square of 1s. dp[r][c] = 1 + min(top, left, top-left) gives the side length."),
    num("M", "Longest Common Subsequence of \"abcde\" and \"ace\"?", 3,
      "\"ace\". dp[i][j] = dp[i − 1][j − 1] + 1 on a match, otherwise max(dp[i − 1][j], dp[i][j − 1])."),
    txt("M", "Longest Palindromic Substring of \"babad\": give one valid answer.", ["bab", "aba"],
      "Both have length 3. Expanding around each center is O(n²) time and O(1) space."),
    num("M", "Palindromic Substrings in \"aaa\": how many are there?", 6,
      "a, a, a, aa, aa, aaa. Expand around all 2n − 1 centers."),
    num("M", "Coin Change II with amount 5 and coins [1, 2, 5]: how many combinations are there?", 4,
      "5, 2+2+1, 2+1+1+1, 1+1+1+1+1. Loop over coins in the outer loop so each combination is counted once."),
    num("M", "Target Sum with nums [1, 1, 1, 1, 1] and target 3: how many ways are there?", 5,
      "Choose which single 1 gets a minus sign: 5 ways. It reduces to counting subsets with sum (total + target) / 2 = 4."),
    num("H", "Edit Distance between \"intention\" and \"execution\"?", 5,
      "dp[i][j] = dp[i − 1][j − 1] on a match, otherwise 1 + min(insert, delete, replace). The answer here is 5."),
    num("H", "Distinct Subsequences: how many times does \"rabbit\" appear as a subsequence of \"rabbbit\"?", 3,
      "Pick which of the three b's to skip. dp[i][j] = dp[i − 1][j] + (s[i] == t[j] ? dp[i − 1][j − 1] : 0)."),
    txt("H", "Interleaving String with s1 = \"aabcc\", s2 = \"dbbca\" and s3 = \"aadbbcbcac\": is s3 an interleaving? Answer true or false.", ["true", "yes"],
      "dp[i][j] is true if s3[: i + j] can be formed from s1[: i] and s2[: j]. Here it can."),
    cx("M", "LCS of strings with lengths m and n: what is the time complexity?", `
def lcs(a, b):
    m, n = len(a), len(b)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            dp[i][j] = dp[i-1][j-1] + 1 if a[i-1] == b[j-1] else max(dp[i-1][j], dp[i][j-1])
    return dp[m][n]`, ["m * n", "mn", "n * m", "nm"],
      "One O(1) cell update per (i, j) pair. Space can drop to two rows."),
    mc("M", "In 0/1 knapsack with a 1-D dp array, why loop the capacity **downwards**?", ["So dp[c − w] still holds the previous item's value and each item is used at most once", "Downwards is faster", "So the array stays sorted", "Upwards would overflow"], 0,
      "Looping upwards would read a dp[c − w] that already includes this item, which is unbounded knapsack (items reusable).", {
        notes: ["Correct.", "Same speed.", "Sorting is irrelevant.", "No overflow issue."],
      }),
    ord("M", "Order the steps for filling the Edit Distance table.", [
      "Create a (m + 1) × (n + 1) table",
      "Fill row 0 with 0..n and column 0 with 0..m (the costs to or from an empty string)",
      "For each cell, copy the diagonal on a match, otherwise take 1 + min(left, up, diagonal)",
      "Return the bottom-right cell",
    ], "Left is an insert, up is a delete and the diagonal is a replace."),
  ],

  "dp-advanced": [
    num("H", "Best Time to Buy and Sell Stock with Cooldown on [1, 2, 3, 0, 2]: what is the maximum profit?", 3,
      "buy 1 → sell 2, cooldown, buy 0 → sell 2: 1 + 2 = 3. A state machine with hold, sold and rest states."),
    num("H", "Best Time to Buy and Sell Stock III (at most 2 transactions) on [3, 3, 5, 0, 0, 3, 1, 4]?", 6,
      "Buy 0 sell 3 (+3), buy 1 sell 4 (+3). Four rolling states: buy1, sell1, buy2, sell2."),
    num("M", "Number of Longest Increasing Subsequences in [1, 3, 5, 4, 7]?", 2,
      "[1, 3, 5, 7] and [1, 3, 4, 7]. Track both the length and the count for each index."),
    num("M", "House Robber III on the tree [3, 2, 3, null, 3, null, 1]?", 7,
      "Rob the root and the two grandchildren: 3 + 3 + 1. Each node returns (rob this node, skip it)."),
    num("H", "Longest Valid Parentheses in \")()())\"?", 4,
      "\"()()\". A stack of indices with a −1 sentinel: the length is i − (index on top after popping)."),
    num("H", "Russian Doll Envelopes for [[5,4], [6,4], [6,7], [2,3]]: how many can nest?", 3,
      "[2,3] → [5,4] → [6,7]. Sort by width ascending and height descending, then run LIS on the heights."),
    num("H", "Burst Balloons for [3, 1, 5, 8]: what is the maximum number of coins?", 167,
      "Interval DP on which balloon bursts last in (l, r): dp[l][r] = max over k of dp[l][k] + dp[k][r] + a[l]·a[k]·a[r], with 1s padded at the ends."),
    num("H", "Minimum Cost to Cut a Stick with n = 7 and cuts [1, 3, 4, 5]?", 16,
      "Add 0 and n as cut points and sort. dp[i][j] = (pos[j] − pos[i]) + min over k of dp[i][k] + dp[k][j]."),
    txt("H", "Regular Expression Matching: does \"mississippi\" match the pattern \"mis*is*p*.\"? Answer true or false.", ["false", "no"],
      "The pattern can't produce the \"ss\" followed by \"ippi\" in the right shape. dp[i][j] handles '*' as zero copies (j − 2) or one more copy when the characters match."),
    cx("H", "What is the time complexity of this interval DP?", `
def burst(a):
    a = [1] + a + [1]
    n = len(a)
    dp = [[0] * n for _ in range(n)]
    for length in range(2, n):
        for l in range(n - length):
            r = l + length
            for k in range(l + 1, r):
                dp[l][r] = max(dp[l][r], dp[l][k] + dp[k][r] + a[l] * a[k] * a[r])
    return dp[0][n - 1]`, ["n^3"],
      "O(n²) intervals, each trying O(n) split points."),
    cx("H", "Bitmask DP for visiting all n nodes (TSP style): what is the time complexity?", `
def tsp(dist):
    n = len(dist)
    FULL = 1 << n
    dp = [[INF] * n for _ in range(FULL)]
    dp[1][0] = 0
    for mask in range(FULL):
        for u in range(n):
            if dp[mask][u] == INF:
                continue
            for v in range(n):
                if not mask & (1 << v):
                    nxt = mask | (1 << v)
                    dp[nxt][v] = min(dp[nxt][v], dp[mask][u] + dist[u][v])
    return min(dp[FULL - 1])`, ["n^2 * 2^n", "2^n * n^2", "n^2 2^n", "n^2*2^n"],
      "2ⁿ masks × n current nodes × n next nodes. Feasible up to about n = 20."),
    mc("M", "In interval DP like Burst Balloons, why iterate by interval **length**?", ["dp[l][r] depends on strictly shorter intervals, so those must be computed first", "It's faster than iterating l and r", "To keep the table sorted", "Because lengths are always even"], 0,
      "Iterating by length guarantees every sub-interval is ready. Iterating l downwards and r upwards also works.", {
        notes: ["Correct.", "Same complexity.", "Nothing is sorted.", "Lengths can be odd."],
      }),
    ms("M", "Which problems are naturally modelled as a small state machine DP?", ["Stock with Cooldown", "Stock with Transaction Fee", "Stock III (at most two transactions)", "Longest Increasing Subsequence"], [0, 1, 2],
      "Each day you're in a state (holding, not holding, cooling down…) with simple transitions. LIS isn't a per-day state machine."),
    num("M", "A bitmask DP has state (mask over 10 items, current item). How many states are there?", 10240,
      "2¹⁰ × 10 = 1024 × 10 = 10,240."),
    ord("H", "Order the reasoning steps for Burst Balloons.", [
      "Pad the array with a 1 at each end",
      "Let dp[l][r] be the best coins from bursting every balloon strictly between l and r",
      "Choose k as the **last** balloon to burst in (l, r), so its neighbours are a[l] and a[r]",
      "dp[l][r] = max over k of dp[l][k] + dp[k][r] + a[l]·a[k]·a[r]",
    ], "Thinking about the last burst makes the two sides independent. Thinking about the first burst doesn't."),
  ],

  "bit-manipulation": [
    num("E", "How many 1-bits does 13 have?", 3,
      "13 = 1101₂."),
    num("E", "What is 5 XOR 3?", 6,
      "101 ⊕ 011 = 110 = 6."),
    num("E", "What is 6 AND 3?", 2,
      "110 & 011 = 010 = 2."),
    num("M", "Single Number on [4, 1, 2, 1, 2]?", 4,
      "XOR everything: pairs cancel (x ⊕ x = 0), leaving 4."),
    num("M", "Missing Number in [9, 6, 4, 2, 3, 5, 7, 0, 1]?", 8,
      "XOR all the indices 0..n with all the values, or compute n(n + 1)/2 − sum: 45 − 37 = 8."),
    txt("M", "Counting Bits for n = 5: write the popcounts of 0..5 separated by spaces.", ["0 1 1 2 1 2"],
      "bits[i] = bits[i >> 1] + (i & 1), so O(n) overall."),
    num("M", "What is x & (x − 1) for x = 12?", 8,
      "1100 & 1011 = 1000. It clears the lowest set bit, which is the basis of Kernighan's popcount and the power-of-two check."),
    num("M", "What is x & −x for x = 12 (two's complement)?", 4,
      "It isolates the lowest set bit: 1100 → 0100. Fenwick trees use this."),
    num("E", "What is 1 << 10?", 1024,
      "Shifting left by k multiplies by 2ᵏ."),
    num("M", "Bitwise AND of Numbers Range [5, 7]?", 4,
      "The answer is the common binary prefix: 101, 110, 111 share 1xx, so 100 = 4."),
    num("M", "Minimum Flips to Make a OR b Equal to c with a = 2, b = 6, c = 5?", 3,
      "Per bit: where c has 1 and a | b has 0, flip 1; where c has 0, flip every 1 in a and b. That's 3 flips here."),
    mc("M", "Which expression checks that a positive integer n is a power of two?", ["n & (n − 1) == 0", "n % 2 == 0", "n ^ 1 == 0", "(n >> 1) == n"], 0,
      "A power of two has exactly one set bit, and clearing it leaves 0. Watch operator precedence in C-like languages: (n & (n − 1)) == 0.", {
        notes: ["Correct.", "That only checks evenness.", "Only true for n = 1.", "Only true for 0."],
      }),
    num("M", "Single Number II (every other value appears three times) on [0, 1, 0, 1, 0, 1, 99]?", 99,
      "Count each bit position mod 3. Bits left over belong to the single number."),
    txt("M", "Single Number III on [1, 2, 1, 3, 2, 5]: write the two unique numbers in ascending order, separated by a space.", ["3 5"],
      "XOR everything to get 3 ⊕ 5 = 6. Split the numbers by any set bit of 6, then XOR each group."),
    num("H", "Reverse Bits of the 32-bit unsigned integer 1: what is the result?", 2147483648,
      "Bit 0 moves to bit 31: 2³¹ = 2,147,483,648."),
    trace("M", "How many loop iterations run?", `
def popcount(x):
    c = 0
    while x:
        x &= x - 1
        c += 1
    return c

popcount(255)`, 8,
      "Each iteration clears one set bit, and 255 = 11111111₂ has 8."),
    cx("M", "In terms of k, the number of set bits in x, what is the time complexity?", `
def popcount(x):
    c = 0
    while x:
        x &= x - 1
        c += 1
    return c`, ["k"],
      "Kernighan's loop runs once per set bit, not once per bit position."),
    num("M", "What is −1 in 8-bit two's complement, read as an unsigned number?", 255,
      "All eight bits are set: 11111111₂ = 255."),
  ],

  math: [
    num("E", "What is gcd(48, 18)?", 6,
      "Euclid: gcd(48, 18) = gcd(18, 12) = gcd(12, 6) = gcd(6, 0) = 6."),
    num("E", "What is lcm(4, 6)?", 12,
      "lcm = a · b / gcd = 24 / 2 = 12. Divide before multiplying to avoid overflow."),
    num("M", "Count Primes less than 30?", 10,
      "2, 3, 5, 7, 11, 13, 17, 19, 23, 29. A sieve of Eratosthenes marks multiples starting from p²."),
    num("M", "What is 3²⁰⁰ mod 7?", 2,
      "3⁶ ≡ 1 (mod 7) by Fermat, and 200 = 6·33 + 2, so 3²⁰⁰ ≡ 3² = 9 ≡ 2. Fast modular exponentiation computes this in O(log n)."),
    num("M", "How many trailing zeros does 100! have?", 24,
      "Count the factors of 5: ⌊100/5⌋ + ⌊100/25⌋ = 20 + 4 = 24."),
    txt("M", "Excel Sheet Column Title for 701?", ["ZY"],
      "Subtract 1 before each mod 26 (the columns are 1-indexed with no zero digit): 701 → 'Y', then 26 → 'Z', giving ZY."),
    num("E", "Excel Sheet Column Number for \"AB\"?", 28,
      "A = 1 and B = 2, so 1 · 26 + 2 = 28."),
    txt("M", "Fraction to Recurring Decimal for 4 / 333?", ["0.(012)"],
      "Long division, recording each remainder's position. When a remainder repeats, the digits since its first appearance repeat: 0.012012… = 0.(012)."),
    txt("M", "Multiply Strings \"123\" × \"456\"?", ["56088"],
      "Grade-school multiplication: digit i × digit j adds into position i + j + 1 of the result array."),
    txt("E", "Row 4 of Pascal's triangle (row 0 is [1]): write it separated by spaces.", ["1 4 6 4 1"],
      "Each entry is the sum of the two above it, or C(4, k)."),
    num("M", "What is C(10, 3)?", 120,
      "10 · 9 · 8 / 3! = 720 / 6 = 120."),
    num("M", "What is the largest 32-bit signed integer?", 2147483647,
      "2³¹ − 1. Many problems (Reverse Integer, atoi) clamp or return 0 beyond it."),
    num("M", "Reverse Integer on 1534236469 (return 0 on 32-bit overflow)?", 0,
      "Reversed it would be 9,646,324,351, which is more than 2³¹ − 1, so the answer is 0. Check before multiplying by 10."),
    cx("M", "What is the time complexity of the sieve of Eratosthenes?", `
def sieve(n):
    is_p = [True] * (n + 1)
    is_p[0] = is_p[1] = False
    p = 2
    while p * p <= n:
        if is_p[p]:
            for m in range(p * p, n + 1, p):
                is_p[m] = False
        p += 1
    return is_p`, ["n log log n"],
      "Each prime p crosses off n/p numbers, and summing n/p over the primes ≤ n gives n log log n."),
    cx("M", "What is the time complexity of Euclid's gcd? (Answer in terms of the smaller input, n.)", `
def gcd(a, b):
    while b:
        a, b = b, a % b
    return a`, ["log n", "log(min(a, b))", "log min(a,b)"],
      "The remainder at least halves every two steps, so the number of steps is logarithmic. Consecutive Fibonacci numbers are the worst case."),
    num("E", "What is the common modulus 10⁹ + 7 written out?", 1000000007,
      "1,000,000,007 is prime and fits in 32 bits. Products of two residues fit in 64 bits before reducing."),
    num("H", "What is the modular inverse of 3 modulo 11?", 4,
      "3 · 4 = 12 ≡ 1 (mod 11). For a prime p, a⁻¹ ≡ aᵖ⁻² (mod p) by Fermat, or use the extended Euclidean algorithm."),
    num("M", "How many decimal digits does 2¹⁰⁰ have?", 31,
      "⌊100 · log₁₀ 2⌋ + 1 = ⌊30.10⌋ + 1 = 31."),
  ],

  "advanced-graphs": [
    txt("H", "Critical Connections with n = 4 and connections [[0,1], [1,2], [2,0], [1,3]]: write the bridge's endpoints separated by a space.", ["1 3", "3 1"],
      "The triangle 0–1–2 has no bridges. Removing 1–3 disconnects 3. In Tarjan's algorithm the edge (u, v) is a bridge when low[v] > disc[u]."),
    txt("H", "Reconstruct Itinerary from [[\"MUC\",\"LHR\"], [\"JFK\",\"MUC\"], [\"SFO\",\"SJC\"], [\"LHR\",\"SFO\"]] starting at JFK: write the airports separated by spaces.", ["JFK MUC LHR SFO SJC"],
      "Hierholzer's algorithm with lexically sorted destinations. Append each airport when it has no outgoing tickets left, then reverse."),
    num("H", "Bus Routes with routes [[1,2,7], [3,6,7]], source 1 and target 6: what is the fewest number of buses?", 2,
      "Take route 0 to stop 7, then change to route 1. BFS over routes (or stops), not individual edges."),
    num("H", "Longest Cycle in a Graph with edges = [3, 3, 4, 2, 3] (node i points to edges[i]): what is the length?", 3,
      "2 → 4 → 3 → 2. With one outgoing edge per node, walk from each unvisited node and record the step when each node was seen."),
    num("H", "Sliding Puzzle [[1,2,3], [4,0,5]]: what is the minimum number of moves to reach [[1,2,3], [4,5,0]]?", 1,
      "Swap 0 with 5. In general, BFS over the board states encoded as strings."),
    cx("M", "What is the time complexity of Tarjan's bridge-finding algorithm?", `
def bridges(n, adj):
    disc, low, t, out = [-1] * n, [0] * n, 0, []
    def dfs(u, parent):
        nonlocal t
        disc[u] = low[u] = t; t += 1
        for v in adj[u]:
            if v == parent:
                continue
            if disc[v] == -1:
                dfs(v, u)
                low[u] = min(low[u], low[v])
                if low[v] > disc[u]:
                    out.append((u, v))
            else:
                low[u] = min(low[u], disc[v])
    for u in range(n):
        if disc[u] == -1:
            dfs(u, -1)
    return out`, ["V + E", "E + V"],
      "One DFS that visits each vertex and edge once."),
    mc("M", "In Tarjan's algorithm, when is the tree edge (u, v) a bridge?", ["When low[v] > disc[u]", "When low[v] ≤ disc[u]", "When disc[v] < disc[u]", "When v has no children"], 0,
      "low[v] > disc[u] means nothing in v's subtree has a back edge to u or above, so removing (u, v) cuts it off. For articulation points the test is low[v] ≥ disc[u].", {
        notes: ["Correct.", "That means a back edge bypasses it.", "That describes the DFS order, not bridges.", "Leaves can still hang off bridges."],
      }),
    txt("M", "Which algorithm builds an Eulerian path or circuit in O(E) by walking until stuck and splicing in sub-tours?", ["Hierholzer", "Hierholzer's algorithm", "Hierholzers algorithm"],
      "Hierholzer's algorithm. Reconstruct Itinerary is its classic interview form."),
    ms("M", "Which algorithms find strongly connected components?", ["Tarjan's SCC", "Kosaraju's", "Kahn's", "Prim's"], [0, 1],
      "Tarjan uses one DFS with low-links. Kosaraju uses two DFS passes, one on the reversed graph. Kahn's is topological sorting and Prim's builds MSTs."),
    num("M", "A connected undirected graph has an Eulerian **path** (not a circuit) when exactly how many vertices have odd degree?", 2,
      "0 odd vertices means an Euler circuit, and exactly 2 means a path between them."),
    num("M", "How many arrangements of the 6 tiles on a 2 × 3 sliding puzzle board are there (ignoring reachability)?", 720,
      "6! = 720. Only half (360) are reachable, which is why parity checks can rule out boards early."),
    ord("H", "Order the steps of Kosaraju's algorithm.", [
      "DFS the graph and push each vertex onto a stack when it finishes",
      "Reverse every edge",
      "Pop vertices from the stack; DFS the reversed graph from each unvisited one",
      "Each DFS in that pass outputs one strongly connected component",
    ], "Finishing order puts a 'source' SCC on top, and in the reversed graph its DFS can't leak into other components."),
    txt("M", "For A* to be guaranteed to find a shortest path, its heuristic must never overestimate the remaining cost. What is such a heuristic called?", ["admissible", "an admissible heuristic"],
      "Admissible means h(n) ≤ the true cost. Consistency (monotonicity) is the stronger property that lets you finalise nodes when they're popped."),
    num("H", "Minimum Cost to Make at Least One Valid Path for grid [[1,1,1,1], [2,2,2,2], [1,1,1,1], [2,2,2,2]] (1 → right, 2 → left)?", 3,
      "Following an existing arrow costs 0 and changing one costs 1, so run 0-1 BFS. Three changes are needed to work down to the bottom-right corner."),
    mc("M", "Why does bidirectional BFS help on huge implicit graphs like Word Ladder?", ["Two searches of depth d/2 explore about 2·b^(d/2) nodes instead of b^d", "It avoids needing a visited set", "It finds weighted shortest paths", "It uses less code"], 0,
      "With branching factor b, meeting in the middle shrinks the frontier exponentially. You still track visited states on both sides.", {
        notes: ["Correct.", "Both sides need visited sets.", "It's still unweighted.", "It's usually more code."],
      }),
  ],
};
