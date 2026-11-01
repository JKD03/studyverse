## Intuition

A trie stores strings character by character along paths from the root. Words that share a prefix share nodes, so "does any word start with `app`?" costs O(length of the prefix), regardless of how many words are stored.

```text
insert: app, apple, apt, bat
(root)
 ├─ a ─ p ─ p* ─ l ─ e*
 │       └─ t*
 └─ b ─ a ─ t*                 * = end of word
```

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

## Applications

- **Wildcard search** (`.` matches any letter): DFS into every child at a `.`.
- **Shortest root replacement** (Replace Words): walk the trie along the word and stop at the first end marker.
- **Autocomplete** (Search Suggestions): store the top 3 lexicographic words at each node, or DFS in alphabetical order.
- **Word Search II**: put all words in a trie; DFS the grid while descending the trie. Prune branches whose subtree has no remaining words. This replaces one DFS per word with a single shared search.
- **Binary trie for XOR**: insert numbers bit by bit from the top. For each number, greedily walk to the opposite bit to maximise XOR — O(32) per query.

## Complexity

Insert/search: O(L) per word. Space: O(total characters × alphabet) in the worst case — tries trade memory for speed.

## Common mistakes

- Forgetting the end-of-word marker (then `app` "exists" because `apple` does).
- Not removing found words in Word Search II, producing duplicates.
- Allocating a 26-array per node when the alphabet is Unicode.

## Recap

- Shared prefixes → shared paths; operations cost O(L).
- Tries shine for prefix queries, autocomplete and multi-word grid search.
- Binary tries solve max-XOR greedily.
