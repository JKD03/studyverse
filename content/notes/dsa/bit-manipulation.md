## Which ticket was scanned only once?

Every ticket appears twice except one. In 4, 7, 4, a frequency table finds 7 but stores every distinct ticket.

XOR cancels equal values and zero leaves a value unchanged. Since order does not matter, the two 4s cancel even with 7 between them. This shortcut relies on the pairs guarantee.

## The basics

Computers store integers in **binary**: base 2, using only the digits 0 and 1 (**bits**). Each position is a power of two, from the right: 1, 2, 4, 8, 16, …

```text
13 in binary:   1    1    0    1
place value:    8    4    2    1      → 8 + 4 + 1 = 13
```

Bit manipulation means working on those bits directly with **bitwise operators**. Each operator works on every bit position independently:

| Operator | Symbol | Rule per bit | 12 op 10 (1100, 1010) |
|---|---|---|---|
| AND | `&` | 1 only if both are 1 | `1000` = 8 |
| OR | `\|` | 1 if either is 1 | `1110` = 14 |
| XOR | `^` | 1 if they differ | `0110` = 6 |
| NOT | `~` | flip every bit | — |
| Left shift | `<<` | move bits left, fill with 0 (× 2 per step) | `12 << 1` = 24 |
| Right shift | `>>` | move bits right (÷ 2 per step, rounding down) | `12 >> 2` = 3 |

Why bother? Bit tricks are fast (single CPU instructions), compact (one 32-bit integer can hold 32 yes/no flags), and some problems (finding the unique element, enumerating subsets, counting set bits) are natural in binary. Real uses: file permissions (`rwx` = 3 bits), feature flags, network masks (`192.168.1.0/24`), compression and hashing.

## Binary and two's complement

Integers are stored in binary. Negative numbers use **two's complement**: `−x = ~x + 1`. In 8 bits, `5 = 00000101` and `−5 = 11111011`. This is why `x & (−x)` isolates the lowest set bit.

Two's complement makes addition work the same for positive and negative numbers. The leftmost bit acts as the sign (1 = negative), and an n-bit signed integer ranges from −2ⁿ⁻¹ to 2ⁿ⁻¹ − 1, which is why a 32-bit `int` goes from −2 147 483 648 to 2 147 483 647 (one more negative than positive).

Why `x & (−x)` works, on x = 12:

```text
 x      = 0000 1100
~x      = 1111 0011
−x = ~x+1 = 1111 0100
x & −x  = 0000 0100   → 4, the lowest set bit of 12
```

## Operators

| Operation | Expression |
|---|---|
| Test bit i | `(x >> i) & 1` |
| Set bit i | `x \| (1 << i)` |
| Clear bit i | `x & ~(1 << i)` |
| Toggle bit i | `x ^ (1 << i)` |
| Clear lowest set bit | `x & (x − 1)` |
| Isolate lowest set bit | `x & (−x)` |
| Power of two (x > 0) | `x & (x − 1) == 0` |

Why `x & (x − 1)` clears the lowest set bit: subtracting 1 turns the lowest 1 into 0 and every 0 below it into 1. AND-ing with the original wipes out exactly that region.

```text
x     = 1011 0100
x − 1 = 1011 0011
AND   = 1011 0000
```

A power of two has exactly one set bit, so clearing it leaves 0.

Other one-liners worth knowing:

| Want | Expression |
|---|---|
| Is x odd? | `x & 1` |
| Multiply / divide by 2ᵏ | `x << k`, `x >> k` (floor division for negatives in Python) |
| Mask of the lowest k bits | `(1 << k) − 1` |
| Swap without a temp | `a ^= b; b ^= a; a ^= b` (cute; avoid in real code) |
| Same sign? | `(a ^ b) >= 0` |
| Lowercase ↔ uppercase ASCII | `c ^ 32` (bit 5 is the case bit) |

## XOR identities

- `x ^ x = 0`, `x ^ 0 = x`, XOR is commutative and associative.
- Pairs cancel, so XOR of all elements where every value appears twice except one gives that one (**Single Number**).
- **Missing Number**: XOR all indices 0..n with all values; everything pairs except the missing value.

```python
def single_number(nums):
    r = 0
    for x in nums:
        r ^= x
    return r
```

```cpp
int singleNumber(vector<int>& nums) { int r = 0; for (int x : nums) r ^= x; return r; }
```

```java
int singleNumber(int[] nums) { int r = 0; for (int x : nums) r ^= x; return r; }
```

XOR is also "addition without carries" and "difference detector": `a ^ b` has a 1 exactly where a and b differ, so `popcount(a ^ b)` is the **Hamming distance**.

**Prefix XOR** works like a prefix sum because XOR is its own inverse: XOR of `a[l..r]` = `px[r+1] ^ px[l]` (XOR Queries of a Subarray).

## Counting bits

- **Brian Kernighan**: repeat `x &= x − 1` and count iterations — runs once per set bit.
- **Counting Bits for 0..n**: `bits[i] = bits[i >> 1] + (i & 1)` in O(n).

```python
def hamming_weight(x):
    count = 0
    while x:
        x &= x - 1        # drop the lowest set bit
        count += 1
    return count

def count_bits(n):
    bits = [0] * (n + 1)
    for i in range(1, n + 1):
        bits[i] = bits[i >> 1] + (i & 1)    # i without its last bit, plus that bit
    return bits
```

Built-ins: Python `int.bit_count()` (3.10+) or `bin(x).count("1")`, Java `Integer.bitCount`, C++ `__builtin_popcount` / `std::popcount`.

## Classic tricks

- **Single Number III** (two singles a, b): XOR everything to get `a ^ b`; take any set bit (e.g., the lowest) — a and b differ there. Split numbers by that bit and XOR each group.
- **Single Number II** (others appear three times): count each bit position across all numbers mod 3.
- **Sum without +**: `a ^ b` is the sum without carries, `(a & b) << 1` is the carry; repeat until carry is 0. In Python mask to 32 bits because integers are unbounded.
- **Range AND**: the AND of all numbers in `[m, n]` is their common binary prefix — shift both right until equal, then shift back.
- **Subsets via masks**: `for mask in range(1 << n)` enumerates all subsets; bit i says whether item i is included.

```python
def single_number_iii(nums):
    xy = 0
    for x in nums: xy ^= x               # a ^ b
    low = xy & -xy                       # a bit where a and b differ
    a = 0
    for x in nums:
        if x & low: a ^= x               # group containing a (pairs still cancel)
    return [a, xy ^ a]

def single_number_ii(nums):              # every other value appears 3 times
    ans = 0
    for i in range(32):
        s = sum((x >> i) & 1 for x in nums) % 3
        if s: ans |= 1 << i
    return ans - (1 << 32) if ans >= 1 << 31 else ans   # restore the sign in Python

def subsets(nums):
    n = len(nums)
    return [[nums[i] for i in range(n) if mask >> i & 1] for mask in range(1 << n)]
```

Reversing the bits of a 32-bit number shifts them out of one end and into the other:

```python
def reverse_bits(x):                     # 32-bit
    r = 0
    for _ in range(32):
        r = (r << 1) | (x & 1)
        x >>= 1
    return r
```

**Gray code**: `i ^ (i >> 1)` lists all n-bit numbers so that neighbours differ in exactly one bit.

## Bitmasks as sets

A mask of n bits is a set of up to n items, with set operations in one instruction:

| Set operation | Mask operation |
|---|---|
| union | `a \| b` |
| intersection | `a & b` |
| difference | `a & ~b` |
| is x a member? | `a >> x & 1` |
| size | popcount |
| all subsets of `a` | `s = a; while s: …; s = (s − 1) & a` |

That's why bitmask DP (n ≤ 20) and "Maximum Product of Word Lengths" (each word → a 26-bit mask of its letters; two words share no letters iff `m1 & m2 == 0`) are fast. Letters, small sets of nodes, and visited sets in BFS over states all fit in one integer.

## Language notes

- Python ints are arbitrary precision: `~x` is `−x − 1`, and there's no fixed width — apply `& 0xFFFFFFFF` when simulating 32-bit behaviour.
- Java has `>>>` (logical shift) vs. `>>` (arithmetic); `Integer.bitCount` exists.
- C++: shifting a negative signed value or shifting by ≥ width is undefined/implementation-defined; use `unsigned` and `__builtin_popcount`.

**Arithmetic vs logical shift**: an arithmetic right shift copies the sign bit in from the left (so −8 >> 1 = −4); a logical shift fills with 0 (so in 32-bit Java, `-8 >>> 1` = 2 147 483 644).

## Going deeper

- **Bit-parallel algorithms** process 64 booleans at once: `std::bitset` / Python big integers make subset-sum DP and some string matching (Bitap) dozens of times faster.
- **Fenwick trees** use `i & (−i)` to jump between ranges, giving O(log n) prefix sums with updates.
- **Bloom filters and hash sketches** use bit arrays to store set membership approximately in very little memory.
- **Hardware**: `popcount`, `ctz` (count trailing zeros) and `clz` (count leading zeros) are single instructions on modern CPUs, which is why `__builtin_ctz` is the fastest way to find the lowest set bit's index.

## In depth: bit tricks and why they work

### Brian Kernighan's trick

`x & (x − 1)` clears the lowest set bit. Subtracting 1 flips the lowest 1 to 0 and every 0 below it to 1, so AND-ing with the original wipes exactly that bit:

    x       = 1011 0100
    x - 1   = 1011 0011
    x & x-1 = 1011 0000

Counting set bits with it takes one iteration per *set* bit rather than one per bit position:

```python
def popcount(x):
    count = 0
    while x:
        x &= x - 1
        count += 1
    return count
```

The same expression tests for a power of two: `x > 0 and x & (x - 1) == 0`.

### Isolating the lowest set bit

`x & -x` keeps only the lowest set bit. In two's complement, `-x = ~x + 1`: inverting flips every bit, and adding 1 ripples back up to the lowest set bit, so only that bit survives the AND. Fenwick trees step through indices with `i += i & -i` and `i -= i & -i`.

### Two's complement in one paragraph

An n-bit signed integer represents −x as 2ⁿ − x. That makes addition work the same for signed and unsigned values, gives one zero, and explains asymmetric ranges: 32-bit ints run from −2³¹ to 2³¹ − 1, so `abs(INT_MIN)` overflows. Python integers are unbounded, so emulating 32-bit behaviour needs masking with `0xFFFFFFFF` and converting values ≥ 2³¹ back to negatives.

### A toolbox

| Goal | Expression |
| --- | --- |
| Test bit k | `(x >> k) & 1` |
| Set / clear / toggle bit k | `x \| 1 << k`, `x & ~(1 << k)`, `x ^ 1 << k` |
| Lowest set bit | `x & -x` |
| Clear lowest set bit | `x & (x - 1)` |
| All submasks of m | `s = m; while s: …; s = (s - 1) & m` |
| Swap without temp | `a ^= b; b ^= a; a ^= b` (clever, rarely worth it) |
| Gray code of i | `i ^ (i >> 1)` |

### XOR as a cancelling tool

XOR is associative and commutative, `a ^ a = 0` and `a ^ 0 = a`. So XOR-ing a list cancels every value that appears an even number of times: Single Number, Missing Number (XOR indices and values) and finding two unique numbers (split on any set bit of their XOR). Prefix XORs answer "XOR of a subarray" in O(1), just like prefix sums.

## Common mistakes

- Operator precedence: `x & 1 == 0` parses as `x & (1 == 0)` in C-family languages. Parenthesise.
- Using `1 << 31` with signed ints (overflow) — use `1L` or unsigned.
- Forgetting Python's negative numbers have "infinitely many" leading 1s, so loops like `while x: x >>= 1` never end for negative x.
- Confusing `^` (XOR) with exponentiation.

## Interview tips

- Write out 4–8 bit examples on the board; bit tricks are much easier to explain on a picture.
- Mention fixed width and sign handling, especially in Python.
- XOR is the first thing to try when "every element appears twice except …".

## Recap

- Know set/clear/toggle/test and `x & (x−1)`.
- Two's complement explains `−x = ~x + 1` and `x & −x`.
- XOR cancels pairs and measures differences.
- Bitmasks represent subsets; mind fixed width per language.
