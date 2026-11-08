import { describe, expect, it } from "vitest";
import { searchDocs, type SearchDoc } from "./search";

const docs: SearchDoc[] = [
  { kind: "topic", id: "two-pointers", title: "Two pointers", detail: "Converging and fast/slow pointer patterns on arrays", href: "/topics/two-pointers" },
  { kind: "topic", id: "sliding-window", title: "Sliding window", detail: "Fixed and variable windows over arrays and strings", href: "/topics/sliding-window" },
  { kind: "problem", id: "3sum", title: "3Sum", detail: "Two pointers", href: "/problems/3sum" },
  { kind: "problem", id: "lru", title: "LRU Cache", detail: "Hash map + doubly linked list", href: "/problems/lru" },
  { kind: "video", id: "v1", title: "Consistent hashing explained", detail: "Gaurav Sen", href: "https://example.com" },
  { kind: "page", id: "/leaderboard", title: "Leaderboard", detail: "", href: "/leaderboard" },
];

describe("searchDocs", () => {
  it("returns nothing for an empty query", () => {
    expect(searchDocs(docs, "   ")).toEqual([]);
  });

  it("matches titles and details, case- and punctuation-insensitively", () => {
    expect(searchDocs(docs, "two pointers").map((h) => h.id)).toEqual(["two-pointers", "3sum"]);
    expect(searchDocs(docs, "LRU").map((h) => h.id)).toEqual(["lru"]);
    expect(searchDocs(docs, "lru-cache").map((h) => h.id)).toEqual(["lru"]);
    expect(searchDocs(docs, "gaurav").map((h) => h.id)).toEqual(["v1"]);
  });

  it("needs every word to match somewhere", () => {
    expect(searchDocs(docs, "sliding arrays").map((h) => h.id)).toEqual(["sliding-window"]);
    expect(searchDocs(docs, "sliding pointers")).toEqual([]);
  });

  it("ranks title matches above detail matches", () => {
    const ids = searchDocs(docs, "window").map((h) => h.id);
    expect(ids[0]).toBe("sliding-window");
  });

  it("treats characters like % and _ literally", () => {
    expect(searchDocs(docs, "100%")).toEqual([]);
    expect(searchDocs(docs, "lead").map((h) => h.id)).toEqual(["/leaderboard"]);
  });
});
