## Why is inserting a letter expensive?

Change the third letter of CAT to R. You know exactly where to write. Now put S at the front of CAR. In a packed array with room at the end, you must move all three letters first.

Numbered slots make reading a position cheap. Moving the positions is where the work hides. With an immutable string, even a one-letter edit may require building a new string.

## The basics

An **array** stores elements of the same type in one unbroken run of memory, one after another. Each element is reached by its **index**, starting at 0. A **string** is a sequence of characters, usually stored as an array of characters (or bytes, or code points).

```text
index:    0    1    2    3    4
value:  [ 7 ][ 2 ][ 9 ][ 4 ][ 1 ]
address: 100  104  108  112  116     (4-byte ints, base address 100)
```

Two kinds of array exist in practice:

| Kind | Size | Examples |
|---|---|---|
| Static | fixed when created | C arrays, Java `int[]` |
| Dynamic | grows as you append | Python `list`, Java `ArrayList`, C++ `vector`, JS `Array` |

A dynamic array is a static array plus a *capacity*. When it's full, it allocates a bigger block (usually double), copies everything across and carries on. That's why appending is usually instant but occasionally slow.

## Intuition

An array is a contiguous block of memory: index access is O(1) because address = base + i × size. Everything else follows from that layout — appends at the end are cheap (amortised), inserts and deletes in the middle shift elements (O(n)), and scanning is cache-friendly and fast.

Strings are arrays of characters, but in Java, Python and JavaScript they are **immutable**: every "modification" creates a new string.

### Why the middle is expensive

Inserting 5 at index 1 means every element from index 1 onwards must move right by one slot:

```text
before: [7, 2, 9, 4, 1]
shift:  [7, _, 2, 9, 4, 1]
after:  [7, 5, 2, 9, 4, 1]      ← n − i elements moved
```

Deleting does the reverse. If you need many inserts and deletes in the middle, an array is the wrong structure; consider a linked list, a deque, or a balanced tree.

### Strings in each language

| Language | Mutable? | Build efficiently with | Compare content with |
|---|---|---|---|
| Python | no | `"".join(parts)` | `==` |
| Java | no | `StringBuilder` | `.equals()` |
| C++ | yes (`std::string`) | `+=` / `push_back` (amortised O(1)) | `==` |
| JavaScript | no | `arr.join("")` | `===` |

Characters are numbers underneath. `ord('c') - ord('a')` (Python) or `c - 'a'` (C++/Java) turns a lowercase letter into 0–25, which is how you index a 26-slot count array. Be careful with Unicode: a "character" a user sees may span several code units.

## Core techniques

**1. In-place with a write pointer.** Keep `write` for the next slot to fill and scan with `read`. Used in Move Zeroes, Remove Duplicates, String Compression.

```python
def move_zeroes(nums):
    write = 0
    for read in range(len(nums)):
        if nums[read] != 0:
            nums[write], nums[read] = nums[read], nums[write]
            write += 1
```

```cpp
void moveZeroes(vector<int>& nums) {
    int write = 0;
    for (int read = 0; read < (int)nums.size(); ++read)
        if (nums[read] != 0) swap(nums[write++], nums[read]);
}
```

```java
void moveZeroes(int[] nums) {
    int write = 0;
    for (int read = 0; read < nums.length; read++) {
        if (nums[read] != 0) {
            int t = nums[write]; nums[write] = nums[read]; nums[read] = t;
            write++;
        }
    }
}
```

Invariant: everything before `write` is the finished, non-zero prefix in its original order. Each element is read once → O(n) time, O(1) space.

**2. Prefix / suffix passes.** Product of Array Except Self is "everything to my left × everything to my right" — two passes, no division.

```python
def product_except_self(nums):
    n = len(nums)
    out = [1] * n
    left = 1
    for i in range(n):            # out[i] = product of everything left of i
        out[i] = left
        left *= nums[i]
    right = 1
    for i in range(n - 1, -1, -1):  # multiply in everything right of i
        out[i] *= right
        right *= nums[i]
    return out
```

The same idea answers "for each position, the best/smallest/largest on each side": Trapping Rain Water stores the max height to the left and to the right of each bar.

**3. Kadane's algorithm.** For maximum subarray sum, the best subarray ending at `i` either extends the best one ending at `i−1` or starts fresh at `i`.

```python
def max_subarray(nums):
    best = cur = nums[0]
    for x in nums[1:]:
        cur = max(x, cur + x)
        best = max(best, cur)
    return best
```

```cpp
int maxSubArray(vector<int>& nums) {
    int best = nums[0], cur = nums[0];
    for (int i = 1; i < (int)nums.size(); ++i) {
        cur = max(nums[i], cur + nums[i]);
        best = max(best, cur);
    }
    return best;
}
```

```java
int maxSubArray(int[] nums) {
    int best = nums[0], cur = nums[0];
    for (int i = 1; i < nums.length; i++) {
        cur = Math.max(nums[i], cur + nums[i]);
        best = Math.max(best, cur);
    }
    return best;
}
```

For **maximum product**, also track the minimum product ending here — multiplying by a negative swaps them.

Trace on `[-2, 1, -3, 4, -1, 2, 1, -5, 4]`:

```text
x:     -2   1  -3   4  -1   2   1  -5   4
cur:   -2   1  -2   4   3   5   6   1   5
best:  -2   1   1   4   4   5   6   6   6     → answer 6 ([4, -1, 2, 1])
```

**4. Reversal tricks.** Rotate right by k: reverse all, reverse first k, reverse the rest (with k mod n).

```text
rotate [1,2,3,4,5,6,7] right by 3
reverse all      → [7,6,5,4,3,2,1]
reverse first 3  → [5,6,7,4,3,2,1]
reverse the rest → [5,6,7,1,2,3,4]
```

The same trick reverses the words in a sentence in place: reverse the whole string, then reverse each word.

**5. Matrix traversal.**

```text
Rotate 90° clockwise = transpose + reverse each row

1 2 3      1 4 7      7 4 1
4 5 6  →   2 5 8  →   8 5 2
7 8 9      3 6 9      9 6 3
```

Spiral order: keep four walls `top, bottom, left, right`, walk one edge, then shrink that wall. Stop when walls cross.

A 2D array of R rows and C columns is often stored row by row (row-major), so cell `(r, c)` is at index `r * C + c`. That formula lets you binary search a sorted matrix as if it were one long array, and lets you flatten a grid into a 1D array for union-find.

**6. Index as hash.** When values lie in `1..n`, you can use positions themselves as storage (First Missing Positive, Find All Duplicates).

```python
def find_duplicates(nums):          # values in 1..n
    out = []
    for x in nums:
        i = abs(x) - 1
        if nums[i] < 0:
            out.append(abs(x))      # we've visited index i before
        else:
            nums[i] = -nums[i]      # mark as visited by flipping the sign
    return out
```

**7. Frequency counting for strings.** Anagram, permutation-in-string and "first unique character" questions are counting problems. A 26-slot array is faster and simpler than a hash map when the alphabet is small and known.

```python
def is_anagram(s, t):
    if len(s) != len(t): return False
    count = [0] * 26
    for a, b in zip(s, t):
        count[ord(a) - 97] += 1
        count[ord(b) - 97] -= 1
    return all(c == 0 for c in count)
```

**8. Expand around centre (palindromes).** Every palindrome has a centre: a character (odd length) or a gap between two characters (even length). Try all 2n − 1 centres and expand while the ends match: O(n²) time, O(1) space for Longest Palindromic Substring.

## Worked example: Merge Sorted Array in place

`nums1` has room for m + n elements; merge `nums2` into it. Filling from the *front* would overwrite unread values, so fill from the **back**, where the free space is.

```python
def merge(nums1, m, nums2, n):
    i, j, k = m - 1, n - 1, m + n - 1
    while j >= 0:
        if i >= 0 and nums1[i] > nums2[j]:
            nums1[k] = nums1[i]; i -= 1
        else:
            nums1[k] = nums2[j]; j -= 1
        k -= 1
```

The loop stops once `nums2` is used up; whatever is left of `nums1` is already in place. Lesson: when an in-place write might clobber unread data, change the direction you write in.

## Complexity cheat sheet

| Operation | Cost |
|---|---|
| Access `a[i]` | O(1) |
| Append (dynamic array) | O(1) amortised |
| Insert/delete at index | O(n) |
| Search unsorted | O(n) |
| Search sorted (binary search) | O(log n) |
| Build a string by concatenation in a loop | O(n²) — use a builder |
| Compare two strings of length k | O(k) |
| Substring / slice of length k | O(k) (a copy) |

## Edge cases to test every time

- Empty array or string, and a single element.
- All elements equal; all negative (Kadane must still return the largest negative, so don't start `best` at 0).
- Already sorted, reverse sorted.
- `k` larger than `n` (rotation), `k = 0`.
- Very large values: can a sum or product overflow a 32-bit int in Java/C++?
- Strings: uppercase vs lowercase, spaces, punctuation, non-ASCII characters.

## Going deeper

- **Amortised growth.** Doubling the capacity means each element is copied O(1) times on average. Growing by a fixed amount would make appends O(n) amortised (see the complexity notes).
- **Cache locality.** Arrays beat linked lists in practice even at equal Big-O, because the CPU loads neighbouring elements together into cache lines. Traverse 2D arrays row by row in row-major languages.
- **String matching.** Naive search for a pattern of length m in a text of length n is O(n·m). KMP precomputes the longest proper prefix that's also a suffix (the *failure function*) to reach O(n + m); Rabin–Karp uses a rolling hash for expected O(n + m), and also handles searching for many patterns.
- **Difference arrays.** To add v to every element in a range `[l, r]` many times, record `diff[l] += v`, `diff[r+1] -= v`, then take one prefix sum at the end: each update is O(1). (See the prefix sums topic.)
- **Dutch National Flag.** Sorting an array of only 0s, 1s and 2s in one pass uses three pointers (`low`, `mid`, `high`): an in-place partition, the same idea quick sort uses.

## In depth: array and string techniques at full strength

### In-place transformations

Many array problems forbid extra memory. The standard moves:

- **Reverse three times** to rotate by k: reverse all, reverse first k, reverse the rest. O(n) time, O(1) space.
- **Write pointer**: a slow index marks where the next kept element goes (Remove Element, Move Zeroes, Remove Duplicates from Sorted Array).
- **Index as hash**: when values are in 1..n, mark presence by negating `a[v − 1]` or by cyclic-sorting each value to index v − 1 (First Missing Positive, Find All Duplicates).

```python
def first_missing_positive(a):
    n = len(a)
    for i in range(n):
        while 1 <= a[i] <= n and a[a[i] - 1] != a[i]:
            j = a[i] - 1
            a[i], a[j] = a[j], a[i]         # cyclic sort: put v at index v - 1
    for i in range(n):
        if a[i] != i + 1:
            return i + 1
    return n + 1
```

Each swap places one value permanently, so the while loop runs at most n times in total: O(n).

### Matrix manipulation

- **Rotate 90° clockwise** in place = transpose, then reverse each row.
- **Spiral order**: keep four boundaries (top, bottom, left, right) and shrink after each side.
- **Set Matrix Zeroes** in O(1) space: use the first row and column as markers, with one extra flag for the first column.
- Diagonals share `r − c` (top-left to bottom-right) or `r + c` (anti-diagonals).

### String internals that bite

- Strings are immutable in Python and Java; repeated `+=` copies. Use `''.join(parts)` or `StringBuilder`.
- Comparing strings is O(length), so a "hash map of strings" costs O(L) per operation.
- Unicode: `len("é")` may be 1 or 2 depending on normalisation; interview problems usually say ASCII or lowercase letters, which lets you use a 26-slot array instead of a map.

### Pattern matching beyond brute force

Brute-force substring search is O(n·m). **KMP** precomputes, for every prefix of the pattern, the length of its longest proper prefix that's also a suffix, so the text pointer never moves backwards: O(n + m).

```python
def kmp_search(text, pat):
    lps, k = [0] * len(pat), 0
    for i in range(1, len(pat)):
        while k and pat[i] != pat[k]:
            k = lps[k - 1]
        if pat[i] == pat[k]:
            k += 1
        lps[i] = k
    hits, k = [], 0
    for i, ch in enumerate(text):
        while k and ch != pat[k]:
            k = lps[k - 1]
        if ch == pat[k]:
            k += 1
        if k == len(pat):
            hits.append(i - k + 1)
            k = lps[k - 1]
    return hits
```

The **Z-algorithm** and **Rabin–Karp** (rolling hash) solve the same problem; Rabin–Karp generalises to many patterns and 2D search. **Manacher's algorithm** finds the longest palindromic substring in O(n) by reusing mirror information around the current centre.

### Problem ladder

Foundation: Best Time to Buy and Sell Stock, Merge Sorted Array, Valid Anagram, Rotate Array. Core: Product of Array Except Self, Spiral Matrix, Rotate Image, Set Matrix Zeroes, Encode and Decode Strings, Longest Common Prefix. Advanced: First Missing Positive, Find the Index of the First Occurrence (implement KMP), Shortest Palindrome, Longest Palindromic Substring (expand, then Manacher), Text Justification.

## Common mistakes

- Off-by-one on inclusive/exclusive bounds — decide on `[lo, hi)` or `[lo, hi]` and stick to it.
- Forgetting `k %= n` in rotation problems.
- Mutating an array while iterating over it with a for-each loop.
- Using `==` on strings in Java (compares references, not content).
- Initialising Kadane's `best` to 0, which is wrong for all-negative input.
- Building strings with `+=` in a Python or Java loop.

## Interview tips

- Ask: can I modify the input? Is the array sorted? Can values be negative? Those answers change the pattern.
- Start with brute force, state its cost, then remove the redundant work.
- For matrices, clarify whether it is square and what "in place" means.
- Say your invariant out loud for pointer-based solutions: "everything before `write` is final".

## Recap

- O(1) access, O(n) middle inserts.
- Write pointers, prefix/suffix passes, Kadane and reversal cover a large share of array problems.
- Build strings with a builder; respect immutability.
- Count characters with a fixed-size array when the alphabet is small.
- When writing in place would overwrite unread data, write from the other end.
