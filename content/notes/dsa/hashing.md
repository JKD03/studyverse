## How a hash table works

A hash function maps a key to an integer; `index = hash(key) mod capacity` chooses a bucket.

- **Collisions** are inevitable. *Separate chaining* stores a list per bucket; *open addressing* probes other slots (linear, quadratic, double hashing).
- **Load factor** α = size / capacity. Once α passes a threshold (≈0.75 in Java's `HashMap`), the table resizes — usually doubling — and rehashes every key. That is O(n) occasionally but **O(1) amortised** per insert.
- Average lookup is O(1). The worst case (all keys collide) is O(n); Java 8+ converts long buckets into balanced trees, giving O(log n).

```text
capacity 8:  hash("cat") % 8 = 3   hash("act") % 8 = 3
bucket[3] → ("cat", 1) → ("act", 2)      ← chaining
```

## What keys need

- **Consistent hashing and equality**: if `a.equals(b)` then `hash(a) == hash(b)`. Override both in Java.
- **Immutability**: mutating a key after insertion "loses" it. Use tuples, not lists, as Python dict keys.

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

### Longest Consecutive Sequence in O(n)

Put everything in a set. Only begin counting at `x` if `x − 1` is **not** in the set — that guarantees each run is walked exactly once.

## Hash map vs. alternatives

| Need | Use |
|---|---|
| O(1) lookup, no order | hash map / set |
| Sorted keys, floor/ceiling queries | balanced BST (`TreeMap`, `std::map`, `sortedcontainers`) |
| Small fixed alphabet | plain array of size 26/128 — faster and simpler |

## Common mistakes

- Using a mutable object as a key.
- Iterating a `HashMap` and expecting insertion order (use `LinkedHashMap` if you need it).
- Forgetting the map lookup and insert order in Two Sum (insert *after* checking, or `x + x = target` matches itself).
- Claiming O(1) worst case — it's average/amortised.

## Interview tips

- When brute force has an inner "search for something", ask whether a map can remember it.
- Mention memory trade-off: O(n) extra space for O(n) time.
- If asked to *design* a hash map, cover hashing, buckets, collision strategy, resizing and load factor.

## Recap

- Hash → bucket; collisions via chaining or probing; resize at a load-factor threshold.
- O(1) average, O(n) worst.
- Complement lookup, counting, canonical-key grouping and set membership are the core patterns.
