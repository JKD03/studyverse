import { describe, expect, it } from "vitest";
import { locate, makeAnchor, notebookMarkdown, parseTimestamp, type StudyMark } from "./marks";

const text = "Arrays are stored in contiguous memory, so indexing is O(1). Linked lists are not stored in contiguous memory.";

describe("highlight anchors", () => {
  it("trims the selection and keeps context", () => {
    const start = text.indexOf("contiguous") - 1;
    const a = makeAnchor(text, start, start + 1 + "contiguous memory".length)!;
    expect(a.quote).toBe("contiguous memory");
    expect(a.prefix.endsWith("stored in ")).toBe(true);
    expect(a.suffix.startsWith(", so indexing")).toBe(true);
    expect(makeAnchor(text, 3, 3)).toBeNull();
  });

  it("finds the same words again, even when they repeat", () => {
    const second = text.lastIndexOf("contiguous memory");
    const a = makeAnchor(text, second, second + "contiguous memory".length)!;
    expect(locate(text, a)).toEqual([second, second + "contiguous memory".length]);
    // Notes edited before the highlight: the offset is stale, context still picks the right one.
    const edited = "Intro added. " + text;
    expect(locate(edited, a)).toEqual([second + 13, second + 13 + "contiguous memory".length]);
  });

  it("gives up when the words are gone", () => {
    expect(locate("completely different", { quote: "contiguous", prefix: "", suffix: "", start: 0 })).toBeNull();
  });
});

describe("timestamps and export", () => {
  it("parses mm:ss and plain seconds", () => {
    expect(parseTimestamp("1:05")).toBe(65);
    expect(parseTimestamp("90")).toBe(90);
    expect(parseTimestamp("1:02:03")).toBe(3723);
    expect(parseTimestamp("")).toBeNull();
    expect(parseTimestamp("abc")).toBeNaN();
  });

  it("exports highlights in reading order, then videos", () => {
    const base = { topic_id: "arrays", prefix: "", suffix: "", color: "yellow" as const, resource_id: null, timestamp_seconds: null, note: null, created_at: "" };
    const marks: StudyMark[] = [
      { ...base, id: "2", kind: "highlight", quote: "second", start_offset: 50 },
      { ...base, id: "1", kind: "highlight", quote: "first", start_offset: 5, note: "remember" },
      { ...base, id: "3", kind: "video", quote: null, start_offset: null, resource_id: "v", timestamp_seconds: 125 },
    ];
    const md = notebookMarkdown([{ id: "arrays", title: "Arrays" }], marks, () => ({ title: "Arrays video", url: "https://x" }));
    expect(md.indexOf("> first")).toBeLessThan(md.indexOf("> second"));
    expect(md).toContain("Note: remember");
    expect(md).toContain("- [Arrays video](https://x) at 2:05");
  });

  it("exports a highlight with its formatting when it was saved", () => {
    const m: StudyMark = { id: "1", topic_id: "arrays", kind: "highlight", quote: "Use it for sums on sorted input", quote_md: "Use it for:\n\n- **sums**\n- `sorted` input",
      prefix: "", suffix: "", start_offset: 0, color: "pink", resource_id: null, timestamp_seconds: null, note: null, created_at: "" };
    const md = notebookMarkdown([{ id: "arrays", title: "Arrays" }], [m], () => undefined);
    expect(md).toContain("> Use it for:\n>\n> - **sums**\n> - `sorted` input");
  });
});
