## Pick one interview language and know it cold

Interviewers don't care which mainstream language you use; they care that you use it fluently: the right collection, idiomatic loops, no fighting the syntax. Set your language in Settings — code tabs in every topic default to it.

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

## Equality and hashing

- **Java**: override `equals` *and* `hashCode` together; prefer `record` types for value objects. `==` compares references for objects.
- **Python**: `__eq__` and `__hash__`; `@dataclass(frozen=True)` gives both for immutable records. Only hashable (immutable) objects can be dict keys — tuples yes, lists no.
- **C++**: provide `operator==` and a `std::hash` specialisation (or a custom hasher) for `unordered_*` keys; `operator<` for ordered containers.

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

## Gotchas by language

- **Python**: mutable default arguments (`def f(x=[])`), integer division `//` floors toward −∞, recursion limit 1000, `is` vs `==`.
- **Java**: `Integer` caching makes `==` work for small values only; autoboxing in hot loops; integer overflow wraps silently; `String` immutability.
- **C++**: iterator invalidation after `vector` reallocation, `size()` is unsigned (`i < v.size() - 1` underflows on empty), `[]` on a map inserts a default value.

## Recap

- Know your language's collections and their costs.
- Implement equality and hashing together.
- Learn the top gotchas so they don't cost you an interview.
