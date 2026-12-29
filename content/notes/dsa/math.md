## When will two repeating jobs meet again?

One job runs every 6 minutes and another every 8. Listing times gives a first shared run at 24, but the lists grow long for large periods.

The periods share a factor of 2. Multiplying 6 by 8 counts it twice, so divide once by their greatest common divisor. This gives the least common multiple directly.

## The basics

Coding interviews use a small, practical slice of mathematics. You won't prove theorems, but you'll need to:

- find **greatest common divisors** and test **primes** efficiently;
- do arithmetic **modulo** a large prime without overflowing;
- compute **powers** quickly;
- handle **digits** of numbers and numbers stored as strings;
- count arrangements with basic **combinatorics**;
- notice when a formula replaces a loop.

Two reminders before the details:

- **Divisibility**: a divides b (`a | b`) when `b % a == 0`. Every integer > 1 is a product of primes in exactly one way (the fundamental theorem of arithmetic): 60 = 2² · 3 · 5.
- **Integer division and remainders** behave differently across languages for negative numbers. Python's `//` rounds down and `%` takes the divisor's sign (`−7 % 3 == 2`); C++ and Java truncate toward zero (`−7 % 3 == −1`).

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

Why it works: any number dividing both a and b also divides `a − b`, and therefore `a mod b`. So the common divisors of (a, b) and (b, a mod b) are the same.

```text
gcd(48, 18) → gcd(18, 12) → gcd(12, 6) → gcd(6, 0) = 6
lcm(48, 18) = 48 / 6 × 18 = 144
```

Where GCD shows up: reducing fractions, "can you measure exactly z litres with jugs of x and y?" (yes iff z is a multiple of `gcd(x, y)` and z ≤ x + y), "Greatest Common Divisor of Strings" (the answer has length `gcd(len1, len2)` if `s + t == t + s`), and points on a line (normalise a direction `(dx, dy)` by dividing by their gcd so it can be a hash key).

**Extended Euclid** also finds x, y with `ax + by = gcd(a, b)`, which gives modular inverses when the modulus isn't prime.

## Primes

- **Trial division**: test divisors up to √n — O(√n).
- **Sieve of Eratosthenes** for all primes ≤ n: mark multiples of each prime starting at p², O(n log log n).

```python
def is_prime(n):
    if n < 2: return False
    i = 2
    while i * i <= n:              # a composite n has a factor ≤ √n
        if n % i == 0: return False
        i += 1
    return True
```

The sieve finds every prime below n at once:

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

Why start at p²: smaller multiples of p (2p, 3p, …) were already crossed out by smaller primes.

**Prime factorisation** by trial division:

```python
def factorise(n):
    factors, p = [], 2
    while p * p <= n:
        while n % p == 0:
            factors.append(p)
            n //= p
        p += 1
    if n > 1: factors.append(n)     # whatever is left is prime
    return factors                  # 60 → [2, 2, 3, 5]
```

For many factorisations, a **smallest prime factor sieve** (`spf[x]` for every x ≤ N) factorises each number in O(log x).

## Modular arithmetic

Answers are often requested "mod 1 000 000 007" (a prime).

- `(a + b) mod m = ((a mod m) + (b mod m)) mod m` — same for multiplication.
- Subtraction: add m before taking mod to stay non-negative: `(a − b + m) % m`.
- Division: multiply by the modular inverse, `b^(m−2) mod m` when m is prime (Fermat).
- Multiply in 64-bit (`long long`, `long`) to avoid overflow before the mod.

Why problems ask for "mod 10⁹ + 7": the true answers are astronomically large (counting paths or arrangements), and 10⁹ + 7 is a prime that fits in 32 bits, while the product of two such residues still fits in 64 bits.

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

```cpp
long long power(long long b, long long e, long long m) {
    long long r = 1; b %= m;
    while (e) { if (e & 1) r = r * b % m; b = b * b % m; e >>= 1; }
    return r;
}
```

```java
long power(long b, long e, long m) {
    long r = 1; b %= m;
    while (e > 0) { if ((e & 1) == 1) r = r * b % m; b = b * b % m; e >>= 1; }
    return r;
}
```

The idea: write the exponent in binary. 3¹³ = 3⁸ · 3⁴ · 3¹ because 13 = 1101₂; square the base each step and multiply it in when the bit is 1. In Python, the built-in `pow(b, e, m)` does exactly this.

## Overflow awareness

- 32-bit signed range: about ±2.1 × 10⁹. Reverse Integer and atoi must check bounds **before** `x * 10 + d`.
- Check: `x > (INT_MAX − d) / 10` ⇒ overflow.
- Python won't overflow, but interviewers still expect you to discuss it when the problem specifies 32-bit.

Common overflow spots: the midpoint `(lo + hi) / 2`, products of two values ≤ 10⁵ (up to 10¹⁰), running sums of many large numbers, and `abs(INT_MIN)`.

## Digit manipulation

- Extract digits with `% 10` and `// 10`.
- Grade-school multiplication of strings: digit `i` × digit `j` contributes to positions `i + j` and `i + j + 1` of the result array.
- Base conversion with no zero digit (Excel columns): subtract 1 before each `% 26`.

```python
def reverse_integer(x):
    INT_MAX, INT_MIN = 2**31 - 1, -2**31
    sign, x, r = (-1 if x < 0 else 1), abs(x), 0
    while x:
        d = x % 10
        x //= 10
        if r > (INT_MAX - d) // 10:      # r * 10 + d would overflow
            return 0
        r = r * 10 + d
    return sign * r

def add_strings(a, b):                   # numbers too big for any integer type
    i, j, carry, out = len(a) - 1, len(b) - 1, 0, []
    while i >= 0 or j >= 0 or carry:
        s = carry + (int(a[i]) if i >= 0 else 0) + (int(b[j]) if j >= 0 else 0)
        out.append(str(s % 10))
        carry = s // 10
        i, j = i - 1, j - 1
    return "".join(reversed(out))
```

**Palindrome Number** without converting to a string: reverse only the second half and compare with the first half.

**Happy Number** and **Ugly Number** are digit/factor loops; **Excel Sheet Column Title** is base 26 without a zero digit (A = 1 … Z = 26), hence the `n − 1` before each step.

## Combinatorics basics

- Pascal's triangle: `C(n, k) = C(n−1, k−1) + C(n−1, k)`.
- Grid paths with only right/down moves: `C(m + n − 2, m − 1)`.
- Compute `C(n, k)` iteratively as `C = C * (n − i) / (i + 1)` to keep integers exact.

| Count | Formula | Example |
|---|---|---|
| Orderings of n distinct items | n! | 4 books on a shelf: 24 |
| Choose k of n, order matters | n! / (n − k)! | gold, silver, bronze among 10: 720 |
| Choose k of n, order doesn't matter | C(n, k) = n! / (k!(n − k)!) | 3 people from 10: 120 |
| Subsets of n items | 2ⁿ | — |
| Distribute n identical items into k boxes | C(n + k − 1, k − 1) | stars and bars |
| Catalan numbers | C(2n, n) / (n + 1) | valid parenthesis strings, BST shapes (Unique BSTs) |

For `C(n, k) mod p` with many queries, precompute factorials and inverse factorials up to n: each query is then O(1).

**Inclusion–exclusion**: |A ∪ B| = |A| + |B| − |A ∩ B|. "How many numbers ≤ n are divisible by 2 or 3?" = n/2 + n/3 − n/6.

**Pigeonhole principle**: n + 1 items in n boxes forces a box with two items. It's the proof behind "Find the Duplicate Number" and "two prefix sums share a remainder mod k".

## Geometry essentials

- **Cross product** of vectors (x1, y1), (x2, y2): `x1*y2 − x2*y1`. Its sign says whether a turn is left, right or straight; used for convex hulls and "do segments intersect?".
- **Points on a line** (Max Points on a Line): for each anchor point, count slopes as reduced fractions `(dy/g, dx/g)` with a consistent sign, never floats.
- **Rectangle overlap**: overlap iff `max(lefts) < min(rights)` and `max(bottoms) < min(tops)`, the same rule as intervals in each dimension.

## Recurring decimals

Long division: track each remainder's position; a repeated remainder means the digits between repeat.

```text
1 / 6: remainders 1 → 4 → 4 …   digits 0.1 then 6 repeating → "0.1(6)"
```

## Randomness

- **Reservoir sampling** picks a uniformly random item from a stream of unknown length: keep the i-th item with probability 1/i.
- **Fisher–Yates shuffle**: for i from n−1 down to 1, swap `a[i]` with `a[random(0..i)]`. Every permutation is equally likely.
- **Rejection sampling** (Implement Rand10 using Rand7): generate a uniform number in a bigger range (1–49) and reject values above the largest multiple of 10.

## Going deeper

- **Miller–Rabin** tests primality of 64-bit numbers in a handful of modular exponentiations; **Pollard's rho** factors large numbers.
- **Chinese Remainder Theorem** combines congruences with coprime moduli into one.
- **Matrix exponentiation** computes linear recurrences (Fibonacci, tiling counts) in O(k³ log n): raise the transition matrix to the n-th power with fast power.
- **Euler's totient** φ(n) counts integers ≤ n coprime to n; `a^φ(m) ≡ 1 (mod m)` generalises Fermat to any modulus.

## In depth: number theory toolkit

### GCD and its extension

Euclid's algorithm `gcd(a, b) = gcd(b, a mod b)` runs in O(log min(a, b)): the remainders shrink at least as fast as Fibonacci numbers. The **extended** version finds x, y with `ax + by = gcd(a, b)`, which gives modular inverses when the modulus isn't prime and solves linear Diophantine equations (Water and Jug Problem: target is reachable iff it's a multiple of `gcd(x, y)` and ≤ x + y).

### Modular arithmetic

Add, subtract and multiply freely under a modulus, but divide only by multiplying by an inverse. With a prime modulus p, Fermat's little theorem gives `a⁻¹ ≡ a^(p − 2) (mod p)`. Fast exponentiation computes it in O(log p):

```python
def mod_pow(base, exp, mod):
    result = 1
    base %= mod
    while exp:
        if exp & 1:
            result = result * base % mod
        base = base * base % mod
        exp >>= 1
    return result

def ncr_table(n, mod=10**9 + 7):
    fact = [1] * (n + 1)
    for i in range(1, n + 1):
        fact[i] = fact[i - 1] * i % mod
    inv = [1] * (n + 1)
    inv[n] = mod_pow(fact[n], mod - 2, mod)
    for i in range(n, 0, -1):
        inv[i - 1] = inv[i] * i % mod
    return lambda a, b: 0 if b < 0 or b > a else fact[a] * inv[b] % mod * inv[a - b] % mod
```

Precomputing factorials and inverse factorials answers each C(n, k) query in O(1).

### Primes and divisors

- **Sieve of Eratosthenes**: O(n log log n); start crossing off at i². A **smallest-prime-factor sieve** factorises any number ≤ n in O(log n).
- Trial division up to √n factorises one number.
- Number of divisors from the factorisation p₁^a₁ ⋯ pₖ^aₖ is (a₁ + 1)⋯(aₖ + 1).
- **Euler's totient** φ(n) counts numbers ≤ n coprime to n.

### Counting and probability

- Stars and bars: ways to put n identical items into k boxes = C(n + k − 1, k − 1).
- Inclusion–exclusion counts unions by alternately adding and subtracting intersections.
- **Catalan numbers** count balanced parentheses, BST shapes and triangulations.
- **Reservoir sampling** picks k uniform items from a stream; **Fisher–Yates** shuffles uniformly in O(n).
- **Rejection sampling** builds rand10 from rand7: draw a uniform value in 1..49 and reject values above 40.

### Geometry essentials

The cross product `(b − a) × (c − a)` tells whether c is left of, right of or on the line ab. It underlies convex hulls (Erect the Fence, via Andrew's monotone chain), segment intersection and polygon area (shoelace formula). Use integers where possible to avoid floating-point error; compare slopes as fractions reduced by gcd (Max Points on a Line).

### Problem ladder

Core: Count Primes, Pow(x, n), Sqrt(x), Happy Number, Plus One, Excel Sheet Column Number, Factorial Trailing Zeroes, Rotate Image, Multiply Strings, Water and Jug Problem, Random Pick with Weight, Implement Rand10() Using Rand7(). Advanced: Max Points on a Line, Erect the Fence, Super Pow, Count Good Numbers, Unique Paths (combinatorics), Number of Ways to Reorder Array to Get Same BST, Count Anagrams.

## Common mistakes

- Taking `%` of a negative number and expecting a non-negative result in C++/Java.
- Multiplying two residues in 32-bit before the mod.
- Using floating point for exact answers (slopes, large factorials, `sqrt` near perfect squares).
- Computing `lcm` as `a * b / gcd` and overflowing.
- Forgetting 1 is not prime, and 2 is the only even prime.

## Interview tips

- When a loop over huge n looks necessary, look for a formula (sum 1..n = n(n+1)/2, counting by inclusion–exclusion).
- Mention overflow and how you'd guard against it, even in Python.
- Say "reduce mod m after every operation".

## Recap

- Euclid for GCD; sieve for many primes; trial division up to √n.
- Reduce mod m at every step; fast power in O(log e); divide with modular inverses.
- Check overflow before it happens.
- Know the basic counting formulas and the pigeonhole principle.
