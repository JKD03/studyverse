## Binary and two's complement

Integers are stored in binary. Negative numbers use **two's complement**: `−x = ~x + 1`. In 8 bits, `5 = 00000101` and `−5 = 11111011`. This is why `x & (−x)` isolates the lowest set bit.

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

## Counting bits

- **Brian Kernighan**: repeat `x &= x − 1` and count iterations — runs once per set bit.
- **Counting Bits for 0..n**: `bits[i] = bits[i >> 1] + (i & 1)` in O(n).

## Classic tricks

- **Single Number III** (two singles a, b): XOR everything to get `a ^ b`; take any set bit (e.g., the lowest) — a and b differ there. Split numbers by that bit and XOR each group.
- **Single Number II** (others appear three times): count each bit position across all numbers mod 3.
- **Sum without +**: `a ^ b` is the sum without carries, `(a & b) << 1` is the carry; repeat until carry is 0. In Python mask to 32 bits because integers are unbounded.
- **Range AND**: the AND of all numbers in `[m, n]` is their common binary prefix — shift both right until equal, then shift back.
- **Subsets via masks**: `for mask in range(1 << n)` enumerates all subsets; bit i says whether item i is included.

## Language notes

- Python ints are arbitrary precision: `~x` is `−x − 1`, and there's no fixed width — apply `& 0xFFFFFFFF` when simulating 32-bit behaviour.
- Java has `>>>` (logical shift) vs. `>>` (arithmetic); `Integer.bitCount` exists.
- C++: shifting a negative signed value or shifting by ≥ width is undefined/implementation-defined; use `unsigned` and `__builtin_popcount`.

## Common mistakes

- Operator precedence: `x & 1 == 0` parses as `x & (1 == 0)` in C-family languages. Parenthesise.
- Using `1 << 31` with signed ints (overflow) — use `1L` or unsigned.

## Recap

- Know set/clear/toggle/test and `x & (x−1)`.
- XOR cancels pairs.
- Bitmasks represent subsets; mind fixed width per language.
