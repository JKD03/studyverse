import { Card, CardTitle } from "@/components/ui/primitives";
import { Markdown } from "@/components/markdown";
import { HighlightArea, HighlightList, Highlights } from "@/components/study/highlights";
import type { StudyMark } from "@/lib/marks";
import { assertFixturesEnabled, FixtureShell } from "../fixture-shell";

export const metadata = { title: "Reader (test fixture)", robots: { index: false } };

const NOTES = `# Two pointers

Two pointers walk through a sequence together. On a **sorted array**, start one pointer at each end and move them towards
each other: if the sum is too small, move the left pointer right; if it is too big, move the right pointer left.

## When to reach for it

- Pair or triplet sums on sorted input
- Removing duplicates in place
- Palindrome checks

Each step discards one candidate, so the scan is linear: O(n) time and O(1) extra space.`;

const base = { topic_id: "two-pointers", kind: "highlight" as const, resource_id: null, timestamp_seconds: null, created_at: "" };
const MARKS: StudyMark[] = [
  { ...base, id: "00000000-0000-4000-8000-000000000001", quote: "sorted array", prefix: "On a ", suffix: ", start one", start_offset: null, color: "yellow", note: "Only works when sorted" },
  { ...base, id: "00000000-0000-4000-8000-000000000002", quote: "O(n) time and O(1) extra space", prefix: "the scan is linear: ", suffix: ".", start_offset: null, color: "green", note: null },
];

export default async function FixtureReader() {
  await assertFixturesEnabled();
  return (
    <FixtureShell>
      <Highlights topicId="two-pointers" marks={MARKS} available>
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
          <Card className="px-5 py-6 sm:px-9"><article aria-label="Two pointers notes"><HighlightArea><Markdown source={NOTES} /></HighlightArea></article></Card>
          <aside><Card><CardTitle>Highlights</CardTitle><HighlightList /></Card></aside>
        </div>
      </Highlights>
    </FixtureShell>
  );
}
