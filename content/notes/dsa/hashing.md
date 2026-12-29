## Which two receipts add up to 10?

You read 7, 2, 6, 3. For each new receipt, you could scan every earlier receipt for a partner. At 3, you already know the only useful partner is 7.

Keep a set of amounts seen so far. Look for 10 minus the current amount before adding it. That order stops a single 5 from pairing with itself.

## The basics

A **hash table** (hash map, dictionary) stores key → value pairs and finds a value by its key in constant time on average. A **hash set** is the same structure with keys only, used to answer "have I seen this?".

| Language | Map | Set |
|---|---|---|
| Python | `dict`, `collections.Counter`, `defaultdict` | `set` |
| Java | `HashMap`, `LinkedHashMap` | `HashSet` |
| C++ | `unordered_map` | `unordered_set` |
| JavaScript | `Map` (or plain objects) | `Set` |

The idea: instead of searching for a key, *compute* where it lives. A hash function turns the key into a number, and that number picks a slot in an array. An array lookup is O(1), so the whole lookup is O(1) as long as the hash is fast and slots don't get crowded.

```python
count = {}
for word in ["a", "b", "a"]:
    count[word] = count.get(word, 0) + 1      # {"a": 2, "b": 1}
```

## How a hash table works

A hash function maps a key to an integer; `index = hash(key) mod capacity` chooses a bucket.

- **Collisions** are inevitable. *Separate chaining* stores a list per bucket; *open addressing* probes other slots (linear, quadratic, double hashing).
- **Load factor** α = size / capacity. Once α passes a threshold (≈0.75 in Java's `HashMap`), the table resizes — usually doubling — and rehashes every key. That is O(n) occasionally but **O(1) amortised** per insert.
- Average lookup is O(1). The worst case (all keys collide) is O(n); Java 8+ converts long buckets into balanced trees, giving O(log n).

```text
capacity 8:  hash("cat") % 8 = 3   hash("act") % 8 = 3
bucket[3] → ("cat", 1) → ("act", 2)      ← chaining
```

### What makes a good hash function

1. **Deterministic**: the same key always gives the same hash.
2. **Fast**: hashing a key of length k is O(k), which is why a "constant time" lookup on long strings still costs O(k).
3. **Spreads keys evenly** across buckets, so chains stay short.

A classic polynomial string hash is `h = (h * 31 + c) mod M` for each character `c`. Weak hashes let an attacker craft many colliding keys and degrade a server's map to O(n) per operation, which is why languages randomise their hash seeds.

### Open addressing in one picture

Instead of a list per bucket, every entry lives in the array itself. On a collision, probe the next slot:

```text
insert 18 into capacity 8, hash 18 % 8 = 2
slot:  0    1    2    3    4
      [ ] [ ] [10] [26] [ ]     2 taken → try 3 → taken → try 4 → free
```

Deleting needs a "tombstone" marker, otherwise later lookups would stop early at the hole. Open addressing is cache-friendly (Python's `dict` uses it); chaining is simpler and tolerates higher load factors.

## What keys need

- **Consistent hashing and equality**: if `a.equals(b)` then `hash(a) == hash(b)`. Override both in Java.
- **Immutability**: mutating a key after insertion "loses" it. Use tuples, not lists, as Python dict keys.

```java
record Point(int x, int y) {}                 // records generate equals and hashCode
Map<Point, Integer> seen = new HashMap<>();   // safe as a key
```

In C++, `unordered_map` has no hash for `pair<int,int>` out of the box: encode it as one `long long` (`(long long)x << 32 | y`) or write a hash struct.

## The four patterns

1. **Complement lookup** — Two Sum: "have I seen `target − x`?"
2. **Counting** — anagrams, ransom note, top-k frequency.
3. **Grouping by canonical key** — group anagrams by sorted string or 26-count tuple.
4. **Existence for O(1) membership** — longest consecutive sequence, visited sets.

```python
def two_sum(nums, target):
    seen = {}                    # value → index
    for i, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], i]
        seen[x] = i
```

```cpp
vector<int> twoSum(vector<int>& nums, int target) {
    unordered_map<int, int> seen;          // value → index
    for (int i = 0; i < (int)nums.size(); ++i) {
        auto it = seen.find(target - nums[i]);
        if (it != seen.end()) return {it->second, i};
        seen[nums[i]] = i;
    }
    return {};
}
```

```java
int[] twoSum(int[] nums, int target) {
    Map<Integer, Integer> seen = new HashMap<>();   // value → index
    for (int i = 0; i < nums.length; i++) {
        Integer j = seen.get(target - nums[i]);
        if (j != null) return new int[]{j, i};
        seen.put(nums[i], i);
    }
    return new int[0];
}
```

### Grouping by a canonical key

Group Anagrams: two words are anagrams exactly when they have the same letter counts, so use a representation of the counts as the key.

```python
from collections import defaultdict

def group_anagrams(words):
    groups = defaultdict(list)
    for w in words:
        key = [0] * 26
        for c in w:
            key[ord(c) - 97] += 1
        groups[tuple(key)].append(w)     # tuple: lists can't be keys
    return list(groups.values())
```

Using `"".join(sorted(w))` as the key also works: O(k log k) per word instead of O(k).

### Longest Consecutive Sequence in O(n)

Put everything in a set. Only begin counting at `x` if `x − 1` is **not** in the set — that guarantees each run is walked exactly once.

```python
def longest_consecutive(nums):
    s = set(nums)
    best = 0
    for x in s:
        if x - 1 not in s:               # x starts a run
            y = x
            while y + 1 in s:
                y += 1
            best = max(best, y - x + 1)
    return best
```

The inner `while` looks like it could make this O(n²), but each number is walked at most once across all runs, so the total is O(n).

### Prefix sum + hash map

"Count subarrays with sum k" combines two ideas: a running prefix sum, and a map from *prefix sum value → how many times seen*. A subarray `(j, i]` sums to k exactly when `prefix[i] − prefix[j] = k`, so at each `i` add `count[prefix − k]`.

```python
def subarray_sum(nums, k):
    count = {0: 1}          # the empty prefix
    prefix = ans = 0
    for x in nums:
        prefix += x
        ans += count.get(prefix - k, 0)
        count[prefix] = count.get(prefix, 0) + 1
    return ans
```

This handles negative numbers, where a sliding window fails.

## Hash map vs. alternatives

| Need | Use |
|---|---|
| O(1) lookup, no order | hash map / set |
| Sorted keys, floor/ceiling queries | balanced BST (`TreeMap`, `std::map`, `sortedcontainers`) |
| Small fixed alphabet | plain array of size 26/128 — faster and simpler |
| Insertion order preserved | `LinkedHashMap` (Java); Python `dict` keeps insertion order since 3.7 |
| Least-recently-used eviction | hash map + doubly linked list (LRU cache) |

## Worked example: design an LRU cache

`get` and `put` must both be O(1), and the least recently used key is evicted when full. A hash map gives O(1) lookup; a doubly linked list gives O(1) "move to front" and "remove from back". Store list nodes in the map so you can jump straight to a node.

```text
map: key → node        list (most recent first):  [k3] ⇄ [k1] ⇄ [k2]
get(k1): move node to front           → [k1] ⇄ [k3] ⇄ [k2]
put(k4) when full: remove tail k2, insert k4 at front
```

In Python, `collections.OrderedDict` with `move_to_end` and `popitem(last=False)` does the same; in Java, `LinkedHashMap` with access order and `removeEldestEntry`.

## Going deeper

- **Expected O(1) needs a good hash and a bounded load factor.** Resizing keeps α below a constant; universal hashing (choosing the hash function at random from a family) makes collisions unlikely for *any* input.
- **Rolling hashes** (Rabin–Karp) hash every window of a string in O(1) each by removing the outgoing character and adding the incoming one. Collisions are possible, so confirm matches or use two moduli.
- **Bloom filters** answer "definitely not present" or "probably present" in tiny memory, using several hash functions over a bit array. They're used in databases and caches to skip disk reads.
- **Consistent hashing** spreads keys over servers so that adding or removing one server moves only about 1/n of the keys (see the HLD notes).
- **Iteration order** of `HashMap`/`unordered_map` is unspecified and can change between runs. Never rely on it in output.

## In depth: inside a hash table

### Separate chaining vs open addressing

Chaining keeps a small list (or tree) per bucket. Open addressing stores every entry in the array itself and, on a collision, *probes* other slots:

- **Linear probing** tries `h, h+1, h+2, …`. It's very cache-friendly but suffers **primary clustering**: occupied runs grow and attract more collisions.
- **Quadratic probing** tries `h + 1², h + 2², …`, which breaks up long runs but can cause **secondary clustering** (keys with the same `h` follow the same path).
- **Double hashing** uses a second hash as the step size, so different keys take different paths.

Open addressing needs a lower load factor (typically α ≤ 0.7) because the expected number of probes for an unsuccessful search with linear probing is about ½(1 + 1/(1 − α)²). At α = 0.9 that's about 50 probes.

### Tombstones

You can't simply empty a slot on delete in open addressing: a later lookup would stop at the hole and miss keys stored beyond it. Instead you mark the slot with a **tombstone**. Lookups skip tombstones; inserts may reuse them. Too many tombstones slow every lookup, so tables rebuild (rehash) when live + tombstone slots pass a threshold.

```python
EMPTY, TOMB = object(), object()

class LinearProbe:
    def __init__(self, cap=8):
        self.keys = [EMPTY] * cap
        self.vals = [None] * cap
        self.used = 0                       # live entries + tombstones

    def _slot(self, key):
        i = hash(key) % len(self.keys)
        first_tomb = None
        while self.keys[i] is not EMPTY:
            if self.keys[i] is TOMB:
                first_tomb = i if first_tomb is None else first_tomb
            elif self.keys[i] == key:
                return i, True
            i = (i + 1) % len(self.keys)
        return (first_tomb if first_tomb is not None else i), False

    def put(self, key, val):
        if (self.used + 1) / len(self.keys) > 0.7:
            self._resize(2 * len(self.keys))
        i, found = self._slot(key)
        if not found and self.keys[i] is EMPTY:
            self.used += 1
        self.keys[i], self.vals[i] = key, val

    def delete(self, key):
        i, found = self._slot(key)
        if found:
            self.keys[i], self.vals[i] = TOMB, None   # keep probe chains intact

    def _resize(self, cap):
        old = [(k, v) for k, v in zip(self.keys, self.vals) if k is not EMPTY and k is not TOMB]
        self.keys, self.vals, self.used = [EMPTY] * cap, [None] * cap, 0
        for k, v in old:
            self.put(k, v)
```

### Hash flooding

If an attacker can choose keys that all collide, every operation degrades to O(n) and a web server can be knocked over with one large request (the 2011 "hashDoS" attacks on PHP, Java and Python form parsing). Defences:

- **Randomised (keyed) hash functions** such as SipHash, seeded per process. Python randomises `str` hashing for this reason (`PYTHONHASHSEED`).
- **Treeified buckets**: Java 8's `HashMap` turns a bucket with more than 8 entries into a red-black tree, capping the damage at O(log n).
- **Limits** on the number of parameters or JSON keys a request may contain.

In competitive programming the same issue appears as "anti-hash tests" against `unordered_map`; use a custom randomised hash.

### Resizing cost

Doubling capacity when α passes a threshold makes each insert **amortised O(1)**: copying n elements happens only after n inserts. Some systems (Redis) rehash **incrementally**, moving a few buckets per operation so no single request pays for the whole copy.

## Common mistakes

- Using a mutable object as a key.
- Iterating a `HashMap` and expecting insertion order (use `LinkedHashMap` if you need it).
- Forgetting the map lookup and insert order in Two Sum (insert *after* checking, or `x + x = target` matches itself).
- Claiming O(1) worst case — it's average/amortised.
- In C++, `map[key]` *inserts* a default value when the key is missing; use `find` or `count` to check.
- Modifying a map while iterating over it (Java throws `ConcurrentModificationException`).

## Interview tips

- When brute force has an inner "search for something", ask whether a map can remember it.
- Mention memory trade-off: O(n) extra space for O(n) time.
- If asked to *design* a hash map, cover hashing, buckets, collision strategy, resizing and load factor.
- Name the key you're using and why it's canonical ("sorted letters, so all anagrams share it").

## Recap

- Hash → bucket; collisions via chaining or probing; resize at a load-factor threshold.
- O(1) average, O(n) worst.
- Complement lookup, counting, canonical-key grouping and set membership are the core patterns.
- Prefix sum + map counts subarrays with a target sum, even with negatives.
- Keys must be immutable with consistent equality and hashing.
