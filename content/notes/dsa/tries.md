## How does autocomplete find every word starting with ca?

Checking every word on every keystroke repeats work. Cat, car and cart all begin with the same two letters.

Store that shared beginning once. Follow c and then a to reach just the possible completions. Mark word endings so car can be a word even though cart continues.

## The basics

A **trie** (pronounced "try", from re*trie*val), also called a **prefix tree**, is a tree for storing strings where each edge is one character. A word is spelled out by the path from the root to a node marked "end of word".

Why not just a hash set of words? A hash set answers "is `apple` a word?" in O(L), but "is there any word starting with `app`?" means checking every word. A trie answers both in O(L), because all words sharing a prefix share the same path.

Real uses: autocomplete in search boxes, spell checkers, IP routing tables (longest prefix match), and word games.

## Intuition

A trie stores strings character by character along paths from the root. Words that share a prefix share nodes, so "does any word start with `app`?" costs O(length of the prefix), regardless of how many words are stored.

```text
insert: app, apple, apt, bat
(root)
 ├─ a ─ p ─ p* ─ l ─ e*
 │       └─ t*
 └─ b ─ a ─ t*                 * = end of word
```

Each node holds:

1. **Children**: a map (or array of 26) from character to child node.
2. **An end-of-word flag** (or a count of words ending here, or the word itself).
3. Optionally, **extra data**: how many words pass through this node (prefix counts), the top suggestions, an index.

## Implementation

```python
class Trie:
    def __init__(self):
        self.root = {}

    def insert(self, word):
        node = self.root
        for ch in word:
            node = node.setdefault(ch, {})
        node["$"] = True

    def _walk(self, s):
        node = self.root
        for ch in s:
            if ch not in node:
                return None
            node = node[ch]
        return node

    def search(self, word):
        node = self._walk(word)
        return node is not None and "$" in node

    def starts_with(self, prefix):
        return self._walk(prefix) is not None
```

```cpp
struct TrieNode { TrieNode* next[26] = {}; bool end = false; };
struct Trie {
    TrieNode root;
    void insert(const string& w) {
        TrieNode* n = &root;
        for (char c : w) { if (!n->next[c - 'a']) n->next[c - 'a'] = new TrieNode(); n = n->next[c - 'a']; }
        n->end = true;
    }
    TrieNode* walk(const string& s) {
        TrieNode* n = &root;
        for (char c : s) { n = n->next[c - 'a']; if (!n) return nullptr; }
        return n;
    }
    bool search(const string& w) { auto n = walk(w); return n && n->end; }
    bool startsWith(const string& p) { return walk(p) != nullptr; }
};
```

```java
class Trie {
    private final Trie[] next = new Trie[26];
    private boolean end;
    public void insert(String w) {
        Trie n = this;
        for (char c : w.toCharArray()) {
            if (n.next[c - 'a'] == null) n.next[c - 'a'] = new Trie();
            n = n.next[c - 'a'];
        }
        n.end = true;
    }
    private Trie walk(String s) {
        Trie n = this;
        for (char c : s.toCharArray()) { n = n.next[c - 'a']; if (n == null) return null; }
        return n;
    }
    public boolean search(String w) { Trie n = walk(w); return n != null && n.end; }
    public boolean startsWith(String p) { return walk(p) != null; }
}
```

Arrays of 26 are fastest for lowercase letters; hash maps handle larger alphabets.

Using `"$"` as the end marker in the Python version works because it can't collide with a lowercase letter; with arbitrary characters, use a small node class with an `end` field instead.

### Counting words with a prefix

Store `count` on every node you pass through during insert. "How many words start with `ap`?" is then the count at the end of the `ap` path: O(L), no traversal of the subtree.

```python
class CountTrie:
    def __init__(self):
        self.root = {"#": 0}
    def insert(self, word):
        node = self.root
        for ch in word:
            node = node.setdefault(ch, {"#": 0})
            node["#"] += 1                 # words passing through here
    def count_prefix(self, p):
        node = self.root
        for ch in p:
            if ch not in node: return 0
            node = node[ch]
        return node["#"]
```

### Deleting a word

Walk down to the word's last node and clear its end flag. Then, on the way back up, delete nodes that are no longer an end of any word *and* have no children. With prefix counts, decrement them along the path and drop any child whose count reaches 0.

## Applications

- **Wildcard search** (`.` matches any letter): DFS into every child at a `.`.
- **Shortest root replacement** (Replace Words): walk the trie along the word and stop at the first end marker.
- **Autocomplete** (Search Suggestions): store the top 3 lexicographic words at each node, or DFS in alphabetical order.
- **Word Search II**: put all words in a trie; DFS the grid while descending the trie. Prune branches whose subtree has no remaining words. This replaces one DFS per word with a single shared search.
- **Binary trie for XOR**: insert numbers bit by bit from the top. For each number, greedily walk to the opposite bit to maximise XOR — O(32) per query.

### Wildcard search in full

```python
class WordDictionary:
    def __init__(self):
        self.root = {}
    def add_word(self, w):
        node = self.root
        for c in w:
            node = node.setdefault(c, {})
        node["$"] = True
    def search(self, w):
        def dfs(node, i):
            if i == len(w):
                return "$" in node
            c = w[i]
            if c == ".":
                return any(dfs(child, i + 1) for k, child in node.items() if k != "$")
            return c in node and dfs(node[c], i + 1)
        return dfs(self.root, 0)
```

The worst case is O(26^dots × L), but in practice the trie's shape keeps it small.

### Word Search II, the key idea

```python
def find_words(board, words):
    root = {}
    for w in words:
        node = root
        for c in w:
            node = node.setdefault(c, {})
        node["$"] = w                          # store the word itself at its end
    R, C, out = len(board), len(board[0]), []
    def dfs(r, c, parent):
        ch = board[r][c]
        node = parent[ch]
        if "$" in node:
            out.append(node.pop("$"))          # found; pop so it isn't reported twice
        board[r][c] = "#"
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < R and 0 <= nc < C and board[nr][nc] in node:
                dfs(nr, nc, node)
        board[r][c] = ch
        if not node:
            parent.pop(ch)                     # prune: nothing left below this node
    for r in range(R):
        for c in range(C):
            if board[r][c] in root:
                dfs(r, c, root)
    return out
```

The pruning line (`parent.pop(ch)`) is what makes it fast on large boards: once every word under a branch has been found, the branch disappears.

### Maximum XOR of two numbers

```python
def find_maximum_xor(nums):
    root, best = {}, 0
    for x in nums:
        node = root
        for b in range(31, -1, -1):            # insert x's bits, high to low
            node = node.setdefault((x >> b) & 1, {})
    for x in nums:
        node, cur = root, 0
        for b in range(31, -1, -1):
            bit = (x >> b) & 1
            want = 1 - bit                     # opposite bit gives a 1 in the XOR
            if want in node:
                cur |= 1 << b
                node = node[want]
            else:
                node = node[bit]
        best = max(best, cur)
    return best
```

Greedy works because a 1 in a higher bit outweighs all lower bits combined.

## Trie vs alternatives

| Need | Best tool |
|---|---|
| Exact membership only | hash set |
| Prefix queries, autocomplete | trie |
| Sorted iteration with prefix ranges | sorted list + binary search (`bisect` on `prefix` and `prefix + '{'`) |
| Many patterns searched in one text | Aho–Corasick (a trie with failure links) |
| Substring queries on one big text | suffix array / suffix automaton |

## Complexity

Insert/search: O(L) per word. Space: O(total characters × alphabet) in the worst case — tries trade memory for speed.

## Going deeper

- **Compressed tries (radix trees / Patricia tries)** merge chains of single-child nodes into one edge labelled with a string. They save a lot of memory and are used in routers and in some databases.
- **Aho–Corasick** adds "failure links" (like KMP's failure function) to a trie of patterns, so a single pass over the text finds every occurrence of every pattern: O(text + patterns + matches).
- **Suffix tries/trees** store every suffix of one string, so any substring query is a prefix query. Suffix arrays are the memory-efficient practical version.
- **Ternary search trees** store one character per node with less/equal/greater children: less memory than 26-arrays, still prefix-friendly.

## In depth: compressed tries and radix trees

A plain trie can waste a lot of memory: a dictionary of long, rarely-shared words creates long chains of nodes with a single child. A **radix tree** (compressed trie, Patricia trie for the binary case) merges each such chain into one edge labelled with a string.

- Inserting `"romane"`, `"romanus"` and `"romulus"` creates edges `"rom"` → {`"an"` → {`"e"`, `"us"`}, `"ulus"`} instead of 13 single-letter nodes.
- Insert walks edges, and when a new word diverges partway along an edge, **splits** that edge at the divergence point.
- Lookups compare whole edge labels, so the number of nodes visited is at most the number of branching points, not the word length.

```python
class RadixNode:
    def __init__(self):
        self.children = {}   # first char -> (label, node)
        self.end = False

def radix_insert(root, word):
    node = root
    while word:
        first = word[0]
        if first not in node.children:
            child = RadixNode(); child.end = True
            node.children[first] = (word, child)
            return
        label, child = node.children[first]
        k = 0
        while k < len(label) and k < len(word) and label[k] == word[k]:
            k += 1
        if k < len(label):                       # split the edge
            mid = RadixNode()
            mid.children[label[k]] = (label[k:], child)
            node.children[first] = (label[:k], mid)
            child = mid
        node, word = child, word[k:]
    node.end = True
```

Where they're used:

- **IP routing tables** do longest-prefix match on address bits with binary Patricia tries.
- **HTTP routers** (e.g. many Go web frameworks) match URL paths with radix trees.
- **Redis** stores stream entries in a radix tree; the Linux kernel uses radix trees (now xarrays) for its page cache.

Related structures:

- A **suffix tree** is a compressed trie of every suffix of a string, built in O(n) with Ukkonen's algorithm. It answers substring queries in O(m). **Suffix arrays** with an LCP array do much the same in less memory.
- **Aho–Corasick** adds failure links to a trie of patterns, so one pass over the text finds every occurrence of every pattern.
- A **ternary search tree** stores one character per node with less/equal/greater children, saving memory for large alphabets.

## Common mistakes

- Forgetting the end-of-word marker (then `app` "exists" because `apple` does).
- Not removing found words in Word Search II, producing duplicates.
- Allocating a 26-array per node when the alphabet is Unicode.
- Leaking memory in C++ (allocate nodes from a pool or use `unique_ptr`).
- Confusing `search` (whole word) with `startsWith` (prefix).

## Interview tips

- Draw the trie for three or four words; it makes the structure obvious.
- Say what each node stores and why (end flag, counts, top suggestions).
- For Word Search II, mention the pruning; it's the difference between passing and timing out.

## Recap

- Shared prefixes → shared paths; operations cost O(L).
- Tries shine for prefix queries, autocomplete and multi-word grid search.
- Store counts or suggestions on nodes for richer prefix queries.
- Binary tries solve max-XOR greedily.
