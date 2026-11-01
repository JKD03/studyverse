## GCD and LCM

Euclid's algorithm: `gcd(a, b) = gcd(b, a mod b)`, `gcd(a, 0) = a`. It runs in O(log min(a, b)).

```python
def gcd(a, b):
    while b:
        a, b = b, a % b
    return a

lcm = a // gcd(a, b) * b         # divide first to avoid overflow
```

```cpp
long long gcdll(long long a, long long b) { while (b) { a %= b; swap(a, b); } return a; }   // or std::gcd
```

```java
long gcd(long a, long b) { while (b != 0) { long t = a % b; a = b; b = t; } return a; }
```

## Primes

- **Trial division**: test divisors up to √n — O(√n).
- **Sieve of Eratosthenes** for all primes ≤ n: mark multiples of each prime starting at p², O(n log log n).

```python
def count_primes(n):
    if n < 3:
        return 0
    is_p = [True] * n
    is_p[0] = is_p[1] = False
    for p in range(2, int(n ** 0.5) + 1):
        if is_p[p]:
            is_p[p * p::p] = [False] * len(range(p * p, n, p))
    return sum(is_p)
```

## Modular arithmetic

Answers are often requested "mod 1 000 000 007" (a prime).

- `(a + b) mod m = ((a mod m) + (b mod m)) mod m` — same for multiplication.
- Subtraction: add m before taking mod to stay non-negative: `(a − b + m) % m`.
- Division: multiply by the modular inverse, `b^(m−2) mod m` when m is prime (Fermat).
- Multiply in 64-bit (`long long`, `long`) to avoid overflow before the mod.

**Fast power** in O(log e):

```python
def power(b, e, m):
    r = 1
    b %= m
    while e:
        if e & 1:
            r = r * b % m
        b = b * b % m
        e >>= 1
    return r
```

## Overflow awareness

- 32-bit signed range: about ±2.1 × 10⁹. Reverse Integer and atoi must check bounds **before** `x * 10 + d`.
- Check: `x > (INT_MAX − d) / 10` ⇒ overflow.
- Python won't overflow, but interviewers still expect you to discuss it when the problem specifies 32-bit.

## Digit manipulation

- Extract digits with `% 10` and `// 10`.
- Grade-school multiplication of strings: digit `i` × digit `j` contributes to positions `i + j` and `i + j + 1` of the result array.
- Base conversion with no zero digit (Excel columns): subtract 1 before each `% 26`.

## Combinatorics basics

- Pascal's triangle: `C(n, k) = C(n−1, k−1) + C(n−1, k)`.
- Grid paths with only right/down moves: `C(m + n − 2, m − 1)`.
- Compute `C(n, k)` iteratively as `C = C * (n − i) / (i + 1)` to keep integers exact.

## Recurring decimals

Long division: track each remainder's position; a repeated remainder means the digits between repeat.

## Recap

- Euclid for GCD; sieve for many primes.
- Reduce mod m at every step; fast power in O(log e).
- Check overflow before it happens.
