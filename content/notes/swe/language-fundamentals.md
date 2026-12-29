## Why did changing a copy also change the original?

Two variables refer to the same list. Appending through one name changes what the other name sees.

Trace what each variable holds and which objects are shared. That picture explains when an assignment is enough and when you need a separate copy.

## The basics

In coding interviews and in everyday work, your programming language is the tool you think in. Fluency means you don't spend attention on syntax: you know which collection to reach for, how to iterate idiomatically, how values and references behave, and which surprises the language has in store.

Most interviews let you choose among mainstream languages. Each has a different personality:

| Language | Strengths | Watch out for |
|---|---|---|
| Python | concise; rich standard library (`collections`, `heapq`, `bisect`, `itertools`); fast to write | slower execution; dynamic typing hides type mistakes until runtime; recursion limit |
| Java | explicit types; strong standard collections; predictable performance | verbosity; boxing (`Integer` vs `int`); integer overflow wraps silently |
| C++ | fastest; full control of memory; powerful STL | undefined behaviour; iterator invalidation; manual lifetime management |
| JavaScript / TypeScript | everywhere on the web; first-class functions | numbers are all floats; few built-in data structures (no heap) |
| Go | simple, fast, built-in concurrency | fewer generic helpers; verbose error handling |

For interviews, pick the one you're most fluent in, and learn its standard library well enough to never hand-write a heap or a sorted map.

## Pick one interview language and know it cold

Interviewers don't care which mainstream language you use; they care that you use it fluently: the right collection, idiomatic loops, no fighting the syntax. Set your language in Settings — code tabs in every topic default to it.

## Types and values

- **Static typing** (Java, C++, Go, TypeScript): types are checked before the program runs; many mistakes become compile errors.
- **Dynamic typing** (Python, JavaScript): types belong to values at runtime; flexible, but type mistakes surface only when that line runs. Python's type hints plus a checker (mypy, pyright) bring back most of the safety.
- **Strong vs weak typing**: Python refuses `"3" + 4` (strong); JavaScript coerces it to `"34"` (weak).

**Integer sizes** matter in Java and C++:

| Type | Range | Overflow behaviour |
|---|---|---|
| Java `int` / C++ `int` (usually 32-bit) | about ±2.1 × 10⁹ | Java wraps around; C++ signed overflow is undefined behaviour |
| Java `long` / C++ `long long` (64-bit) | about ±9.2 × 10¹⁸ | same |
| Python `int` | unlimited | never overflows (but big numbers get slower) |
| JavaScript `number` | exact integers only up to 2⁵³ | loses precision beyond; use `BigInt` |

Products of two numbers up to 10⁵ already exceed 32 bits (10¹⁰), a classic source of wrong answers in Java and C++.

**Floating point** (`float`, `double`) can't represent most decimals exactly: `0.1 + 0.2 != 0.3`. Compare with a tolerance, and never use floats for money.

## Collections cheat sheet

| Need | C++ | Java | Python | Typical cost |
|---|---|---|---|---|
| Dynamic array | `vector` | `ArrayList` | `list` | O(1) amortised append, O(1) index |
| Hash map / set | `unordered_map` / `unordered_set` | `HashMap` / `HashSet` | `dict` / `set` | O(1) average |
| Ordered map / set | `map` / `set` | `TreeMap` / `TreeSet` | `sortedcontainers` (3rd-party) or `bisect` on a list | O(log n) |
| Stack | `vector` / `stack` | `ArrayDeque` | `list` | O(1) |
| Queue / deque | `deque` | `ArrayDeque` | `collections.deque` | O(1) at ends |
| Min-heap | `priority_queue<…, greater<>>` | `PriorityQueue` | `heapq` | O(log n) push/pop |
| Counter | `unordered_map<int,int>` | `HashMap.merge` | `collections.Counter` | O(1) |

Useful extras:

- **Python**: `defaultdict(list)` (no missing-key checks), `Counter.most_common(k)`, `bisect.bisect_left`, `itertools.accumulate` (prefix sums), `itertools.combinations`/`permutations`, `functools.lru_cache` (memoisation), `math.gcd`, `math.inf`.
- **Java**: `Map.getOrDefault`, `computeIfAbsent`, `TreeMap.floorKey`/`ceilingKey`, `Collections.sort`, `Arrays.fill`, `List.of`, streams for concise transforms (but loops are often clearer in interviews).
- **C++**: `lower_bound`/`upper_bound`, `accumulate`, `iota`, `next_permutation`, `multiset` for sorted bags, structured bindings (`auto [k, v]`).

## Equality and hashing

- **Java**: override `equals` *and* `hashCode` together; prefer `record` types for value objects. `==` compares references for objects.
- **Python**: `__eq__` and `__hash__`; `@dataclass(frozen=True)` gives both for immutable records. Only hashable (immutable) objects can be dict keys — tuples yes, lists no.
- **C++**: provide `operator==` and a `std::hash` specialisation (or a custom hasher) for `unordered_*` keys; `operator<` for ordered containers.

```java
record Point(int x, int y) {}                 // equals, hashCode, toString generated
Set<Point> seen = new HashSet<>();
seen.add(new Point(1, 2));
seen.contains(new Point(1, 2));               // true: compared by value
```

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Point:
    x: int
    y: int

seen = {Point(1, 2)}
Point(1, 2) in seen                            # True
```

```cpp
struct Point { int x, y; bool operator==(const Point&) const = default; };
struct PointHash { size_t operator()(const Point& p) const { return std::hash<long long>()(((long long)p.x << 32) ^ p.y); } };
std::unordered_set<Point, PointHash> seen{{1, 2}};
```

## Values, references and mutation

- **Python and Java**: variables hold **references** to objects. Assigning (`b = a`) copies the reference, so both names point to the same object; mutating through one is visible through the other. Passing to a function passes the reference by value.
- **C++**: variables hold **values**; `b = a` copies the whole object unless you use references (`&`) or pointers. Passing large objects by value copies them: use `const T&`.

```python
a = [1, 2, 3]
b = a                # same list
b.append(4)          # a is now [1, 2, 3, 4] too
c = a[:]             # a shallow copy: new list, same elements

grid = [[0] * 3] * 3       # ✗ three references to ONE row
grid = [[0] * 3 for _ in range(3)]   # ✓ three separate rows
```

**Shallow vs deep copy**: a shallow copy duplicates the outer container but shares the objects inside; a deep copy duplicates everything (`copy.deepcopy`, copy constructors that clone members).

## Idioms worth having in muscle memory

```python
from collections import Counter, defaultdict, deque
counts = Counter(words)
graph = defaultdict(list)
for i, x in enumerate(nums): ...
pairs = sorted(items, key=lambda p: (-p.score, p.name))
```

```java
Map<String, Integer> counts = new HashMap<>();
for (String w : words) counts.merge(w, 1, Integer::sum);
List<int[]> sorted = new ArrayList<>(pairs);
sorted.sort((a, b) -> a[0] != b[0] ? Integer.compare(a[0], b[0]) : Integer.compare(b[1], a[1]));
```

```cpp
unordered_map<string, int> counts;
for (auto& w : words) ++counts[w];
sort(v.begin(), v.end(), [](const auto& a, const auto& b) { return a.first < b.first; });
```

More idioms per language:

- **Python**: `zip(a, b)`, `for i, (x, y) in enumerate(zip(a, b))`, list/dict/set comprehensions, `any(...)`/`all(...)`, `sum(1 for x in xs if cond)`, slicing `s[::-1]`, unpacking `a, b = b, a`, `"".join(parts)`.
- **Java**: enhanced `for`, `StringBuilder`, `char` arithmetic `c - 'a'`, `int[] count = new int[26]`, `Arrays.sort(arr, (a, b) -> …)` for objects, `Integer.MAX_VALUE` sentinels.
- **C++**: range-for with `auto&`, `vector<vector<int>> g(n)`, `emplace_back`, `INT_MAX`/`LLONG_MAX`, `ios::sync_with_stdio(false)` for fast I/O in contests.

## Strings

Strings are **immutable** in Python, Java and JavaScript: every "change" makes a new string, so building one character at a time with `+=` in a loop is O(n²). Use `"".join(list)` (Python), `StringBuilder` (Java), or an array joined at the end (JavaScript). C++ `std::string` is mutable, and `+=` is amortised O(1).

Comparing: Java `s1.equals(s2)` (never `==`); Python and C++ `==` compare contents. Characters: `ord`/`chr` in Python, arithmetic on `char` in Java/C++.

## Error handling

| Language | Mechanism | Notes |
|---|---|---|
| Python | exceptions (`try/except/finally`, `with`) | "easier to ask forgiveness than permission" is idiomatic |
| Java | checked and unchecked exceptions, try-with-resources | checked exceptions must be declared or handled |
| C++ | exceptions, error codes, `std::optional`/`std::expected` | RAII destructors run during unwinding |
| Go | multiple return values `(result, err)` | check `err` after every call |

## Gotchas by language

- **Python**: mutable default arguments (`def f(x=[])`), integer division `//` floors toward −∞, recursion limit 1000, `is` vs `==`.
- **Java**: `Integer` caching makes `==` work for small values only; autoboxing in hot loops; integer overflow wraps silently; `String` immutability.
- **C++**: iterator invalidation after `vector` reallocation, `size()` is unsigned (`i < v.size() - 1` underflows on empty), `[]` on a map inserts a default value.

More:

- **Python**: late-binding closures in loops (`[lambda: i for i in range(3)]` all return 2); `-7 // 2 == -4` and `-7 % 2 == 1`; modifying a list while iterating over it; `sort()` returns `None`.
- **Java**: `Arrays.asList` returns a fixed-size list; `ConcurrentModificationException` when removing during a for-each loop; `char + int` is an `int`; `Math.abs(Integer.MIN_VALUE)` is still negative.
- **C++**: reading uninitialised variables; dangling references to temporaries; `std::sort` comparators must be strict (`<`, never `<=`); integer division truncates toward zero.
- **JavaScript**: `[10, 9, 1].sort()` sorts as strings (`[1, 10, 9]`); use `sort((a, b) => a - b)`. `==` coerces types; use `===`.

## Going deeper

- **Generics**: Java's are erased at runtime (no `new T[]`), C++ templates are compiled per type, Python's are hints only.
- **Closures and lambdas** capture variables; know whether your language captures by reference (Python, JavaScript) or by value/reference explicitly (C++ `[=]`, `[&]`).
- **Iterators and generators** (Python `yield`, Java `Iterator`, C++ ranges) let you process sequences lazily without building them in memory.
- **Standard library source** is readable and instructive: Python's `heapq` and `bisect` are short pure-Python modules.

## In depth: collections and semantics that interviews probe

### Complexity of everyday operations

| Operation | Python | Java |
| --- | --- | --- |
| Index / append to dynamic array | `list[i]` O(1), `append` amortised O(1) | `ArrayList.get` O(1), `add` amortised O(1) |
| Insert/delete at front | `list.insert(0, x)` O(n); use `deque` | `ArrayList.add(0, x)` O(n); use `ArrayDeque` |
| Membership | `x in list` O(n), `x in set` O(1) avg | `contains` O(n) / `HashSet` O(1) avg |
| Sorted map ops | no built-in (`bisect`, `sortedcontainers`) | `TreeMap` O(log n) |
| Heap push/pop | `heapq` O(log n), min-heap | `PriorityQueue` O(log n) |
| String concat in a loop | O(n²); use `''.join` | O(n²); use `StringBuilder` |

### Hash-based collections

Keys must have consistent equality and hashing, and must not change while stored. Java's `HashMap` resizes at load factor 0.75 and turns long collision chains into trees; iteration order is unspecified (use `LinkedHashMap` for insertion order). Python dicts keep insertion order (3.7+) and randomise string hashes per process.

### Value vs reference semantics

Python and Java pass references by value: mutating an argument's contents is visible to the caller; rebinding the parameter isn't. Copying is shallow by default (`list(a)`, `a.copy()`, `clone()`); nested structures need deep copies. Java primitives are values; boxed types (`Integer`) are objects with `==` comparing identity (with a small cache from −128 to 127).

### Python traps

```python
def add_item(item, bucket=None):         # not bucket=[]: defaults are evaluated once
    bucket = [] if bucket is None else bucket
    bucket.append(item)
    return bucket

grid = [[0] * 3 for _ in range(3)]       # not [[0] * 3] * 3, which repeats one row object
funcs = [lambda i=i: i for i in range(3)]  # bind loop variable now, or every lambda sees the last i
```

Also: `is` vs `==`, integer division `//` rounds toward −∞ (Java's `/` truncates toward zero), and floating point (`0.1 + 0.2 != 0.3`; use `Decimal` or integer cents for money).

### Java traps

Integer overflow is silent (`Math.addExact` throws), `equals` without `hashCode` breaks hash maps, `ConcurrentModificationException` when removing during iteration (use an iterator's `remove` or `removeIf`), and checked exceptions in lambdas.

### Generics and types

Java generics are erased at runtime; Python type hints are checked only by tools (mypy, pyright). Both still pay off: they document intent and catch whole classes of bugs before runtime.

## Common mistakes

- Hand-writing a heap or sorted map the library already provides.
- `int` overflow in Java/C++ for products and sums.
- Shared inner lists via `[[0] * n] * m` in Python.
- String concatenation in loops.
- Comparing objects by reference by accident (`==` on Java strings and boxed integers).

## Interview tips

- Say which collection you're using and its complexity as you write it.
- Mention overflow, and switch to 64-bit types where products or sums can be large.
- If you blank on an API, say what you need ("a sorted set with floor lookup") and write a small helper; interviewers care about the idea.

## Recap

- Know your language's collections and their costs.
- Implement equality and hashing together.
- Know whether assignment copies values or references.
- Learn the top gotchas so they don't cost you an interview.
