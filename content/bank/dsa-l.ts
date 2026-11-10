import type { QuizQuestion } from "../types";
import { cx, mc, ms, num, ord, trace, txt } from "./helpers";

// Third wave of DSA questions, part 6: 2D and advanced DP, bits, maths and advanced graphs.
export const dsaBankL: Record<string, QuizQuestion[]> = {
  "search-on-answer": [
    num("H", "Koko with piles [3, 6, 7, 11] and h = 8: minimum eating speed?", 4, "At 4: 1 + 2 + 2 + 3 = 8 hours; at 3 it takes 10."),
    mc("H", "Magnetic Force Between Two Balls and Aggressive Cows both search for the…", ["First feasible value", "Last feasible value (largest minimum distance)", "Median", "Mode"], 1, "Maximisation searches for the last true."),
  ],

  "dp-2d": [
    trace("M", "What does this print?", `
def lcs(a, b):
    dp = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            dp[i][j] = dp[i-1][j-1] + 1 if a[i-1] == b[j-1] else max(dp[i-1][j], dp[i][j-1])
    return dp[-1][-1]
print(lcs("abcde", "ace") * 10 + lcs("AGGTAB", "GXTXAYB"))`, 34, "LCS lengths 3 and 4."),
    trace("H", "What does this print?", `
def edit(a, b):
    dp = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(len(a) + 1): dp[i][0] = i
    for j in range(len(b) + 1): dp[0][j] = j
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            dp[i][j] = dp[i-1][j-1] if a[i-1] == b[j-1] else 1 + min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1])
    return dp[-1][-1]
print(edit("horse", "ros") * 10 + edit("intention", "execution"))`, 35, "3 and 5 operations."),
    trace("M", "What does this print?", `
def unique_paths_obstacles(g):
    R, C = len(g), len(g[0]); dp = [0] * C; dp[0] = 1
    for r in range(R):
        for c in range(C):
            if g[r][c]: dp[c] = 0
            elif c: dp[c] += dp[c - 1]
    return dp[-1]
print(unique_paths_obstacles([[0, 0, 0], [0, 1, 0], [0, 0, 0]]))`, 2, "Go around the obstacle either way."),
    trace("H", "What does this print?", `
def min_path(g):
    R, C = len(g), len(g[0])
    for r in range(R):
        for c in range(C):
            if r == c == 0: continue
            g[r][c] += min(g[r-1][c] if r else float("inf"), g[r][c-1] if c else float("inf"))
    return g[-1][-1]
print(min_path([[1, 3, 1], [1, 5, 1], [4, 2, 1]]))`, 7, "1 → 3 → 1 → 1 → 1."),
    trace("H", "What does this print?", `
def knapsack(wt, val, W):
    dp = [0] * (W + 1)
    for w, v in zip(wt, val):
        for c in range(W, w - 1, -1): dp[c] = max(dp[c], dp[c - w] + v)
    return dp[W]
print(knapsack([1, 3, 4, 5], [1, 4, 5, 7], 7))`, 9, "Weights 3 + 4 give 4 + 5 = 9."),
    trace("H", "What does this print?", `
def maximal_square(m):
    R, C = len(m), len(m[0]); dp = [[0] * (C + 1) for _ in range(R + 1)]; best = 0
    for r in range(R):
        for c in range(C):
            if m[r][c] == "1":
                dp[r+1][c+1] = 1 + min(dp[r][c], dp[r][c+1], dp[r+1][c]); best = max(best, dp[r+1][c+1])
    return best * best
print(maximal_square(["10100", "10111", "11111", "10010"]))`, 4, "A 2×2 square of ones."),
    trace("M", "What does this print?", `
def lps(s):
    n = len(s); dp = [[0] * n for _ in range(n)]
    for i in range(n - 1, -1, -1):
        dp[i][i] = 1
        for j in range(i + 1, n):
            dp[i][j] = dp[i+1][j-1] + 2 if s[i] == s[j] else max(dp[i+1][j], dp[i][j-1])
    return dp[0][n - 1]
print(lps("bbbab"))`, 4, "'bbbb'."),
    mc("M", "0/1 knapsack in one array iterates capacity downward because…", ["It's faster", "Going upward would let an item be reused in the same row", "It saves memory", "Python lists are reversed"], 1, "Upward iteration gives unbounded knapsack."),
    mc("H", "Edit distance's three transitions dp[i−1][j], dp[i][j−1], dp[i−1][j−1] correspond to…", ["Sort, merge, split", "Delete, insert, replace", "Push, pop, peek", "Read, write, skip"], 1, "Plus a free diagonal move when characters match."),
    mc("H", "Partition Equal Subset Sum reduces to…", ["Sorting", "Subset sum for target total/2", "Edit distance", "LIS"], 1, "Odd totals fail immediately."),
    ms("M", "Which use a 2D DP table?", ["Longest Common Subsequence", "Edit Distance", "Unique Paths", "Climbing Stairs", "Interleaving String"], [0, 1, 2, 4], "Climbing Stairs is 1D."),
    num("M", "Unique Paths in a 3 × 7 grid (moves right/down only)?", 28, "C(8, 2) = 28."),
    num("H", "Target Sum: nums [1, 1, 1, 1, 1], target 3. Number of ± assignments?", 5, "Choose which one is negative: 5 ways."),
    txt("M", "Which classic problem asks for the minimum insertions, deletions and substitutions to turn one string into another?", ["edit distance", "levenshtein distance", "levenshtein"], "Edit (Levenshtein) distance."),
    cx("M", "What is the time complexity for strings of length m and n?", `
def lcs(a, b):
    dp = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            if a[i-1] == b[j-1]:
                dp[i][j] = dp[i-1][j-1] + 1
            else:
                dp[i][j] = max(dp[i-1][j], dp[i][j-1])
    return dp[-1][-1]`, ["m * n", "mn", "m*n", "n*m", "nm"], "One cell per pair."),
    ord("H", "Order the steps to recover the actual LCS string from the table.", ["Start at dp[m][n]", "If characters match, take it and move diagonally", "Otherwise move toward the larger neighbour", "Stop at row or column 0, then reverse the collected characters"], "Backtrack through the table."),
    mc("H", "Regular Expression Matching's '*' transition dp[i][j] = dp[i][j−2] or (match and dp[i−1][j]) means…", ["Zero copies, or one more copy of the preceding element", "Skip a character", "Match anything", "Reverse"], 0, "x* can vanish or absorb another matching character."),
    mc("M", "Space for LCS can drop to O(min(m, n)) by…", ["Recursion", "Keeping only the previous row", "Hashing", "Sorting"], 1, "But you lose the ability to reconstruct the string easily."),
    num("M", "Knapsack with capacity W = 50 and n = 20 items: how many table cells for the 2D version (including row/column 0)?", 1071, "(20 + 1) × (50 + 1)."),
    mc("H", "Distinct Subsequences counts ways s contains t. When s[i] == t[j], dp[i][j] = …", ["dp[i−1][j−1]", "dp[i−1][j−1] + dp[i−1][j]", "dp[i−1][j]", "1"], 1, "Use this match or skip s[i]."),
    txt("H", "Knapsack's O(nW) is called pseudo-polynomial because W is…", ["a number", "exponential in its bit length", "the value not the input size", "numeric value"], "Its size in bits is log W."),
    num("H", "LCS of 'ABCBDAB' and 'BDCABA'?", 4, "e.g. BCBA."),
    mc("M", "Longest Palindromic Subsequence equals the LCS of s and…", ["s sorted", "reverse(s)", "s doubled", "s without vowels"], 1, "A neat equivalence."),
    mc("H", "Dungeon Game is filled from the bottom-right because…", ["It's shorter", "The minimum health needed at a cell depends on what's ahead, not behind", "The grid is reversed", "To avoid negatives"], 1, "Forward DP can't capture the 'never drop to 0' constraint."),
  ],

  "dp-advanced": [
    trace("H", "What does this print?", `
from functools import lru_cache
def burst(nums):
    a = [1] + nums + [1]
    @lru_cache(None)
    def go(l, r):
        return max((go(l, k) + a[l] * a[k] * a[r] + go(k, r) for k in range(l + 1, r)), default=0)
    return go(0, len(a) - 1)
print(burst([3, 1, 5, 8]))`, 167, "The LeetCode example: 167 coins."),
    trace("H", "What does this print?", `
def tsp(d):
    n = len(d); INF = float("inf")
    dp = [[INF] * n for _ in range(1 << n)]; dp[1][0] = 0
    for mask in range(1 << n):
        for u in range(n):
            if dp[mask][u] == INF: continue
            for v in range(n):
                if not mask >> v & 1:
                    nm = mask | 1 << v
                    dp[nm][v] = min(dp[nm][v], dp[mask][u] + d[u][v])
    return min(dp[-1][u] + d[u][0] for u in range(n))
print(tsp([[0, 10, 15, 20], [10, 0, 35, 25], [15, 35, 0, 30], [20, 25, 30, 0]]))`, 80, "0 → 1 → 3 → 2 → 0 = 10 + 25 + 30 + 15."),
    trace("H", "What does this print?", `
def count_digit_one(n):
    s = str(n); from functools import lru_cache
    @lru_cache(None)
    def go(i, tight, ones):
        if i == len(s): return ones
        hi = int(s[i]) if tight else 9
        return sum(go(i + 1, tight and d == hi, ones + (d == 1)) for d in range(hi + 1))
    return go(0, True, 0)
print(count_digit_one(13))`, 6, "1, 10, 11 (two), 12, 13."),
    trace("H", "What does this print?", `
def rob_tree(t, i=0):
    if i >= len(t) or t[i] is None: return (0, 0)
    l, r = rob_tree(t, 2 * i + 1), rob_tree(t, 2 * i + 2)
    return (t[i] + l[1] + r[1], max(l) + max(r))
print(max(rob_tree([3, 4, 5, 1, 3, None, 1])))`, 9, "Rob 4 and 5."),
    trace("M", "What does this print?", `
def mcm(dims):
    n = len(dims) - 1; dp = [[0] * n for _ in range(n)]
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length - 1
            dp[i][j] = min(dp[i][k] + dp[k+1][j] + dims[i] * dims[k+1] * dims[j+1] for k in range(i, j))
    return dp[0][n - 1]
print(mcm([10, 30, 5, 60]))`, 4500, "(AB)C = 10·30·5 + 10·5·60 = 4500."),
    trace("H", "What does this print?", `
def stock_k(k, prices):
    buy = [float("-inf")] * (k + 1); sell = [0] * (k + 1)
    for p in prices:
        for j in range(1, k + 1):
            buy[j] = max(buy[j], sell[j - 1] - p)
            sell[j] = max(sell[j], buy[j] + p)
    return sell[k]
print(stock_k(2, [3, 2, 6, 5, 0, 3]))`, 7, "Buy 2 sell 6, buy 0 sell 3."),
    trace("H", "What does this print?", `
def min_cut(s):
    n = len(s); pal = [[False] * n for _ in range(n)]; cut = list(range(n))
    for j in range(n):
        for i in range(j + 1):
            if s[i] == s[j] and (j - i < 2 or pal[i+1][j-1]):
                pal[i][j] = True
                cut[j] = 0 if i == 0 else min(cut[j], cut[i - 1] + 1)
    return cut[-1]
print(min_cut("aabccbd"))`, 2, "aa | bccb | d."),
    mc("H", "Bitmask DP over n items has about how many states?", ["n²", "2ⁿ (often × n)", "n!", "n log n"], 1, "Feasible up to n ≈ 20."),
    mc("H", "Burst Balloons is solved by choosing which balloon to burst…", ["First", "Last in the interval, so its neighbours are the interval's fixed ends", "Smallest", "Randomly"], 1, "Thinking 'last' makes subproblems independent."),
    mc("H", "Digit DP's 'tight' flag means…", ["The number is prime", "The prefix so far equals n's prefix, so the next digit is capped", "All digits are equal", "No leading zeros"], 1, "Once below n, any digit is allowed."),
    mc("M", "Interval DP typically iterates over…", ["Values", "Interval length, then start", "Rows, then columns", "Random intervals"], 1, "Shorter intervals must be solved first."),
    ms("H", "Which are interval DP problems?", ["Burst Balloons", "Matrix Chain Multiplication", "Minimum Cost to Cut a Stick", "Coin Change", "Strange Printer"], [0, 1, 2, 4], "Coin change is 1D."),
    num("H", "TSP with bitmask DP for n = 16: about how many (mask, city) states?", 1048576, "2¹⁶ × 16."),
    num("M", "Matrix chain with dims [5, 10, 3, 12]: minimum multiplications?", 330, "(AB)C = 5·10·3 + 5·3·12 = 150 + 180."),
    txt("M", "DP over subsets encoded as integers is called…", ["bitmask dp", "bitmask", "bit mask dp", "subset dp"], "Bitmask DP."),
    txt("H", "Name the speed-up that turns some O(n³) interval DPs into O(n²) using monotone split points.", ["knuth optimization", "knuth", "knuth's optimization", "knuth optimisation"], "Knuth's optimisation (also divide-and-conquer optimisation)."),
    cx("H", "What is the time complexity?", `
def tsp(d):
    n = len(d)
    dp = [[float("inf")] * n for _ in range(1 << n)]
    dp[1][0] = 0
    for mask in range(1 << n):
        for u in range(n):
            for v in range(n):
                if not mask >> v & 1:
                    nm = mask | 1 << v
                    dp[nm][v] = min(dp[nm][v], dp[mask][u] + d[u][v])
    return dp`, ["2^n * n^2", "n^2 * 2^n", "n^2 2^n", "2^n n^2"], "States × transitions."),
    ord("H", "Order the steps for Burst Balloons.", ["Pad the array with 1 at both ends", "Let dp[l][r] be the best for balloons strictly between l and r", "For each k in (l, r), treat k as burst last: dp[l][k] + a[l]·a[k]·a[r] + dp[k][r]", "Fill by increasing interval length"], "Padding avoids boundary cases."),
    mc("M", "Tree DP (House Robber III) returns for each node…", ["One number", "A pair: best with the node robbed, best without", "A list of children", "Its depth"], 1, "Parents combine the children's pairs."),
    mc("H", "Best Time to Buy and Sell Stock IV with k ≥ n/2 simplifies to…", ["Zero profit", "Unlimited transactions: sum every positive day-to-day difference", "One transaction", "Impossible"], 1, "Avoids an O(nk) table when k is huge."),
    num("H", "Partition into k equal-sum subsets with n = 16 uses masks up to 2^n. How many masks?", 65536, "2¹⁶."),
    mc("M", "Profile (broken-profile) DP is used for…", ["Graphs", "Tiling grids, such as domino tilings, row by row with a bitmask of the boundary", "Strings", "Heaps"], 1, "The mask describes which cells of the next row are filled."),
    mc("H", "Count numbers ≤ n with no two adjacent equal digits: technique?", ["Greedy", "Digit DP with the last digit in the state", "Sorting", "Union-find"], 1, "State: position, tight, last digit, started."),
    txt("M", "Splitting a DP state machine into hold/sold/rest is common in which problem family?", ["stock", "best time to buy and sell stock", "stocks", "stock problems"], "Buy/sell stock variants."),
  ],

  "bit-manipulation": [
    trace("M", "What does this print?", `
def single(nums):
    x = 0
    for n in nums: x ^= n
    return x
print(single([4, 1, 2, 1, 2]))`, 4, "Pairs cancel under XOR."),
    trace("H", "What does this print?", `
def single_ii(nums):
    ones = twos = 0
    for x in nums:
        ones = (ones ^ x) & ~twos
        twos = (twos ^ x) & ~ones
    return ones
print(single_ii([0, 1, 0, 1, 0, 1, 99]))`, 99, "Bits that appear 3 times cancel."),
    trace("M", "What does this print?", `
def popcount(n):
    c = 0
    while n: n &= n - 1; c += 1
    return c
print(popcount(0b10110111))`, 6, "Kernighan's trick clears one set bit per step."),
    trace("H", "What does this print?", `
def count_bits(n):
    dp = [0] * (n + 1)
    for i in range(1, n + 1): dp[i] = dp[i >> 1] + (i & 1)
    return sum(dp)
print(count_bits(8))`, 13, "Bits for 0..8: 0 1 1 2 1 2 2 3 1."),
    trace("H", "What does this print?", `
def single_iii(nums):
    x = 0
    for n in nums: x ^= n
    low = x & -x; a = 0
    for n in nums:
        if n & low: a ^= n
    return min(a, a ^ x) * 10 + max(a, a ^ x)
print(single_iii([1, 2, 1, 3, 2, 5]))`, 35, "The two singles are 3 and 5."),
    trace("M", "What does this print?", `
def reverse_bits8(n):
    r = 0
    for _ in range(8): r = (r << 1) | (n & 1); n >>= 1
    return r
print(reverse_bits8(0b00010110))`, 104, "01101000 = 104."),
    trace("H", "What does this print?", `
def add(a, b):
    mask = 0xFFFFFFFF
    while b & mask:
        a, b = a ^ b, (a & b) << 1
    return a & mask if b > mask else a
print(add(13, 29))`, 42, "XOR adds without carry; AND << 1 is the carry."),
    mc("M", "x & (x − 1) == 0 (for x > 0) tests whether x is…", ["Odd", "A power of two", "Prime", "Negative"], 1, "A power of two has one set bit."),
    mc("M", "x & −x isolates…", ["The highest set bit", "The lowest set bit", "All bits", "The sign"], 1, "Two's complement makes this work; Fenwick trees use it."),
    mc("H", "In Python, ~5 is…", ["−5", "−6", "250", "4"], 1, "~x = −x − 1 for Python's unbounded ints."),
    mc("H", "Python ints are arbitrary precision, so emulating 32-bit overflow requires…", ["Nothing", "Masking with 0xFFFFFFFF and converting the sign bit manually", "int32()", "Floats"], 1, "if x > 0x7FFFFFFF: x −= 1 << 32."),
    ms("M", "Which identities hold?", ["a ^ a = 0", "a ^ 0 = a", "a ^ b = b ^ a", "a & 0 = a", "(a ^ b) ^ b = a"], [0, 1, 2, 4], "a & 0 = 0."),
    num("M", "What is 1 << 10?", 1024, "2¹⁰."),
    num("H", "How many subsets does a set of 12 elements have (masks 0..2¹² − 1)?", 4096, "2¹²."),
    txt("M", "Which operator flips a single bit k with x ^= (1 << k)?", ["xor", "^", "exclusive or"], "XOR toggles."),
    txt("H", "Name the code where successive values differ by exactly one bit (i ^ (i >> 1)).", ["gray code", "gray", "reflected binary"], "Gray code."),
    cx("M", "What is the time complexity in terms of the number of set bits k?", `
def popcount(n):
    c = 0
    while n:
        n &= n - 1
        c += 1
    return c`, ["k"], "One iteration per set bit."),
    ord("M", "Order the steps to enumerate all submasks of mask m.", ["Set s = m", "Process s", "s = (s − 1) & m", "Stop after processing s = 0"], "Visits every submask in decreasing order; total over all masks is 3ⁿ."),
    mc("H", "Missing Number (0..n with one missing) in O(1) space can use…", ["Sorting", "XOR of all indices and values", "A hash set", "Binary search"], 1, "Or the arithmetic sum formula."),
    num("M", "What is 0b1011 ^ 0b0110 in decimal?", 13, "1101."),
    mc("M", "Right shift x >> 1 on a non-negative integer equals…", ["x × 2", "x // 2", "x − 1", "−x"], 1, "Floor division by 2."),
    num("H", "Hamming distance between 1 (0001) and 4 (0100)?", 2, "Two bit positions differ."),
    mc("H", "Maximum AND of a pair, or Maximum XOR, is typically solved by…", ["Sorting", "Building the answer bit by bit from the highest bit with a prefix set or trie", "DP over pairs", "Two pointers"], 1, "Greedy on bits, highest first."),
    txt("M", "Which bit operator is used to set bit k?", ["or", "|", "bitwise or"], "x |= 1 << k."),
  ],

  math: [
    trace("M", "What does this print?", `
def sieve(n):
    is_p = [True] * (n + 1); is_p[0] = is_p[1] = False
    for i in range(2, int(n ** 0.5) + 1):
        if is_p[i]:
            for j in range(i * i, n + 1, i): is_p[j] = False
    return sum(is_p)
print(sieve(100))`, 25, "There are 25 primes below 100."),
    trace("M", "What does this print?", `
from math import gcd
print(gcd(462, 1071) + 252 * 105 // gcd(252, 105))`, 1281, "gcd(462, 1071) = 21; lcm(252, 105) = 1260."),
    trace("H", "What does this print?", `
def mod_pow(b, e, m):
    r = 1; b %= m
    while e:
        if e & 1: r = r * b % m
        b = b * b % m; e >>= 1
    return r
assert mod_pow(2, 100, 1_000_000_007) == pow(2, 100, 1_000_000_007)
print(mod_pow(3, 200, 13))`, 9, "3³ = 27 ≡ 1 (mod 13), so 3²⁰⁰ = 3^(3·66 + 2) ≡ 9."),
    trace("H", "What does this print?", `
def ncr_mod(n, r, p=1_000_000_007):
    num = den = 1
    for i in range(r):
        num = num * (n - i) % p
        den = den * (i + 1) % p
    return num * pow(den, p - 2, p) % p
print(ncr_mod(10, 3))`, 120, "Fermat's little theorem gives the modular inverse."),
    trace("M", "What does this print?", `
def trailing_zeros(n):
    c = 0
    while n: n //= 5; c += n
    return c
print(trailing_zeros(100))`, 24, "100! has 20 + 4 factors of 5."),
    trace("H", "What does this print?", `
def ext_gcd(a, b):
    if b == 0: return a, 1, 0
    g, x, y = ext_gcd(b, a % b)
    return g, y, x - (a // b) * y
g, x, y = ext_gcd(240, 46)
print(240 * x + 46 * y)`, 2, "Bézout: 240x + 46y = gcd = 2."),
    trace("M", "What does this print?", `
def pascal_row(n):
    row = [1]
    for k in range(n): row.append(row[-1] * (n - k) // (k + 1))
    return row
print(max(pascal_row(10)))`, 252, "C(10, 5) = 252."),
    mc("M", "The sieve of Eratosthenes runs in…", ["O(n²)", "O(n log log n)", "O(n log n)", "O(√n)"], 1, "Each composite is crossed off by its prime factors."),
    mc("H", "Modular inverse of a mod a prime p can be computed as…", ["a^(p − 2) mod p", "a^p mod p", "p / a", "a − p"], 0, "Fermat: a^(p−1) ≡ 1."),
    mc("H", "Why take results modulo 10⁹ + 7?", ["It's even", "It's a large prime that keeps products of two values under 2⁶³ and allows inverses", "Tradition only", "It's 2³⁰"], 1, "(10⁹)² < 9.2 × 10¹⁸."),
    mc("M", "Trial division checks divisors up to…", ["n", "n/2", "√n", "log n"], 2, "A factor above √n pairs with one below."),
    ms("H", "Which are true about gcd?", ["gcd(a, b) = gcd(b, a mod b)", "lcm(a, b) = a·b / gcd(a, b)", "gcd(a, 0) = a", "gcd is O(n)", "Euclid runs in O(log min(a, b))"], [0, 1, 2, 4], "Euclid is logarithmic."),
    num("M", "How many divisors does 36 have?", 9, "36 = 2²·3², so (2 + 1)(2 + 1)."),
    num("H", "Euler's totient φ(36)?", 12, "36 · (1 − 1/2)(1 − 1/3) = 12."),
    txt("M", "What is a·x + b·y = gcd(a, b) called?", ["bezout's identity", "bezout identity", "bézout's identity", "bezout"], "Bézout's identity."),
    txt("H", "Which algorithm computes nCr mod a small prime p by splitting n and r into base-p digits?", ["lucas", "lucas theorem", "lucas's theorem"], "Lucas's theorem."),
    cx("M", "What is the time complexity?", `
def mod_pow(b, e, m):
    r = 1
    while e:
        if e & 1:
            r = r * b % m
        b = b * b % m
        e >>= 1
    return r`, ["log e", "log n"], "One step per bit of the exponent."),
    ord("M", "Order the steps of the sieve.", ["Mark all numbers 2..n as prime", "For i from 2 while i² ≤ n", "If i is still marked prime, cross off i², i² + i, …", "Collect the numbers still marked"], "Start crossing at i²."),
    mc("M", "Count Primes below 5 × 10⁶ should use…", ["Trial division per number", "A sieve", "Recursion", "Floating point"], 1, "Trial division would be far slower."),
    num("M", "How many trailing zeros does 25! have?", 6, "5 + 1."),
    mc("H", "Reservoir sampling picks k uniform items from a stream of unknown length by…", ["Storing everything", "Replacing a random reservoir slot with item i with probability k/i", "Sorting", "Hashing"], 1, "O(k) memory."),
    num("H", "Catalan number C₆?", 132, "1, 1, 2, 5, 14, 42, 132."),
    mc("M", "Fast check whether an integer is a perfect square in Python?", ["math.sqrt(n) % 1 == 0", "math.isqrt(n) ** 2 == n", "n ** 0.5 == int(n ** 0.5)", "n % 4 == 0"], 1, "isqrt avoids float precision errors for big n."),
  ],

  "advanced-graphs": [
    trace("H", "What does this print?", `
def scc_count(n, edges):
    adj = [[] for _ in range(n)]; radj = [[] for _ in range(n)]
    for a, b in edges: adj[a].append(b); radj[b].append(a)
    seen, order = set(), []
    def dfs1(u):
        seen.add(u)
        for v in adj[u]:
            if v not in seen: dfs1(v)
        order.append(u)
    for u in range(n):
        if u not in seen: dfs1(u)
    seen.clear(); count = 0
    def dfs2(u):
        seen.add(u)
        for v in radj[u]:
            if v not in seen: dfs2(v)
    for u in reversed(order):
        if u not in seen: count += 1; dfs2(u)
    return count
print(scc_count(6, [(0, 1), (1, 2), (2, 0), (2, 3), (3, 4), (4, 3), (5, 4)]))`, 3, "{0,1,2}, {3,4}, {5}."),
    trace("H", "What does this print?", `
def bridges(n, edges):
    adj = [[] for _ in range(n)]
    for a, b in edges: adj[a].append(b); adj[b].append(a)
    disc, low, t, out = [-1] * n, [0] * n, [0], []
    def dfs(u, p):
        disc[u] = low[u] = t[0]; t[0] += 1
        for v in adj[u]:
            if v == p: continue
            if disc[v] < 0:
                dfs(v, u); low[u] = min(low[u], low[v])
                if low[v] > disc[u]: out.append((u, v))
            else: low[u] = min(low[u], disc[v])
    dfs(0, -1)
    return len(out)
print(bridges(6, [(0, 1), (1, 2), (2, 0), (1, 3), (3, 4), (4, 5), (5, 3)]))`, 1, "Only 1–3 links the two triangles."),
    trace("H", "What does this print?", `
from collections import defaultdict
def itinerary(tickets):
    g = defaultdict(list)
    for a, b in sorted(tickets, reverse=True): g[a].append(b)
    route = []
    def go(u):
        while g[u]: go(g[u].pop())
        route.append(u)
    go("JFK")
    return route[::-1]
r = itinerary([["JFK", "SFO"], ["JFK", "ATL"], ["SFO", "ATL"], ["ATL", "JFK"], ["ATL", "SFO"]])
print(len(r) * 10 + r.index("SFO"))`, 63, "JFK ATL JFK SFO ATL SFO: 6 stops, first SFO at index 3."),
    trace("H", "What does this print?", `
from collections import deque
def max_flow(cap, s, t):
    n = len(cap); flow = 0
    while True:
        par = [-1] * n; par[s] = s; q = deque([s])
        while q and par[t] < 0:
            u = q.popleft()
            for v in range(n):
                if par[v] < 0 and cap[u][v] > 0: par[v] = u; q.append(v)
        if par[t] < 0: return flow
        f, v = float("inf"), t
        while v != s: f = min(f, cap[par[v]][v]); v = par[v]
        v = t
        while v != s: cap[par[v]][v] -= f; cap[v][par[v]] += f; v = par[v]
        flow += f
print(max_flow([[0, 16, 13, 0, 0, 0], [0, 0, 10, 12, 0, 0], [0, 4, 0, 0, 14, 0], [0, 0, 9, 0, 0, 20], [0, 0, 0, 7, 0, 4], [0, 0, 0, 0, 0, 0]], 0, 5))`, 23, "The CLRS example network carries 23 units."),
    trace("M", "What does this print?", `
def bipartite(n, edges):
    adj = [[] for _ in range(n)]
    for a, b in edges: adj[a].append(b); adj[b].append(a)
    color = [-1] * n
    for s in range(n):
        if color[s] >= 0: continue
        color[s] = 0; st = [s]
        while st:
            u = st.pop()
            for v in adj[u]:
                if color[v] < 0: color[v] = 1 - color[u]; st.append(v)
                elif color[v] == color[u]: return 0
    return 1
print(bipartite(4, [(0, 1), (1, 2), (2, 3), (3, 0)]) * 10 + bipartite(3, [(0, 1), (1, 2), (2, 0)]))`, 10, "Even cycle yes; odd cycle no."),
    mc("H", "Kosaraju's algorithm runs DFS on the reversed graph in…", ["Any order", "Decreasing finish time from the first pass", "BFS order", "Sorted vertex order"], 1, "That peels off SCCs one sink component at a time."),
    mc("H", "Hierholzer's algorithm finds an Eulerian path by…", ["Trying every permutation", "Walking edges until stuck, appending vertices in post-order, then reversing", "Dijkstra", "Sorting edges"], 1, "O(E)."),
    mc("M", "An undirected graph has an Eulerian circuit iff it's connected (on edges) and…", ["Every vertex has even degree", "Exactly two vertices have odd degree", "It's a tree", "It's bipartite"], 0, "Two odd vertices allow an Eulerian path instead."),
    mc("H", "Max-flow min-cut says the maximum flow equals…", ["The number of edges", "The capacity of the smallest s–t cut", "The longest path", "V − 1"], 1, "Foundation of matching and many reductions."),
    ms("H", "Which reduce to max flow or matching?", ["Maximum bipartite matching", "Assigning workers to jobs", "Edge-disjoint paths", "Topological sort", "Project selection (min cut)"], [0, 1, 2, 4], "Topological sort doesn't."),
    num("M", "A DAG of SCCs (the condensation) of any directed graph has how many cycles?", 0, "The condensation is always acyclic."),
    num("H", "Edmonds-Karp's bound is O(V·E²). For V = 100 and E = 1 000 that's about…", 100000000, "100 × 10⁶."),
    txt("M", "A vertex whose removal disconnects the graph is called an…", ["articulation point", "cut vertex", "articulation", "cut-vertex"], "Articulation point."),
    txt("H", "Which algorithm finds maximum bipartite matching in O(E√V)?", ["hopcroft-karp", "hopcroft karp", "Hopcroft–Karp"], "Hopcroft–Karp."),
    cx("H", "What is the time complexity of Tarjan's bridge finding?", `
def bridges(adj):
    n = len(adj)
    disc, low = [-1] * n, [0] * n
    t = [0]
    out = []
    def dfs(u, p):
        disc[u] = low[u] = t[0]; t[0] += 1
        for v in adj[u]:
            if v == p: continue
            if disc[v] < 0:
                dfs(v, u)
                low[u] = min(low[u], low[v])
                if low[v] > disc[u]: out.append((u, v))
            else:
                low[u] = min(low[u], disc[v])
    dfs(0, -1)
    return out`, ["V + E", "v + e", "n + e"], "One DFS."),
    ord("H", "Order Kosaraju's steps.", ["DFS the graph, recording finish order", "Reverse every edge", "DFS the reversed graph in decreasing finish order", "Each tree of the second pass is one SCC"], "Two passes."),
    mc("M", "Reconstruct Itinerary sorts tickets so that…", ["The path is shortest", "The lexicographically smallest valid itinerary is produced", "Duplicates are removed", "It runs faster"], 1, "Popping the smallest destination first."),
    mc("H", "2-SAT is solved in linear time by…", ["Brute force", "Building the implication graph and checking that x and ¬x are never in the same SCC", "Max flow", "DP"], 1, "A classic SCC application."),
    num("M", "A graph with exactly two odd-degree vertices: how many Eulerian circuits? (Answer 0 if none)", 0, "Only an Eulerian path exists."),
    mc("M", "Network Delay, Cheapest Flights and Swim in Rising Water are all…", ["Shortest-path variants", "MST problems", "Matching", "SCC problems"], 0, "Each tweaks the path cost."),
    mc("H", "Dinic's algorithm improves on Edmonds-Karp by…", ["Using DFS only", "Building BFS level graphs and pushing blocking flows", "Sorting edges", "Using union-find"], 1, "O(V²E), and very fast on unit networks."),
    txt("M", "A path that visits every vertex exactly once is called…", ["hamiltonian path", "a hamiltonian path", "hamiltonian"], "Hamiltonian; finding one is NP-complete."),
    num("H", "Minimum vertex cover in a bipartite graph equals the maximum matching size (König). If the max matching is 7, the min cover is?", 7, "König's theorem."),
    mc("H", "Critical Connections in a Network asks for…", ["Articulation points", "Bridges", "SCCs", "MST edges"], 1, "LeetCode 1192."),
    mc("M", "Floyd-Warshall can also compute…", ["MSTs", "Transitive closure (reachability between all pairs)", "SCCs directly in O(V)", "Matchings"], 1, "Replace min/+ with or/and."),
  ],
};
