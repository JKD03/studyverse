import { Card } from "@/components/ui/primitives";
import { TopicNotebook } from "@/components/study/notebook";
import type { StudyMark } from "@/lib/marks";
import { assertFixturesEnabled, FixtureShell } from "../fixture-shell";

export const metadata = { title: "Notebook (test fixture)", robots: { index: false } };

const base = { topic_id: "two-pointers", kind: "highlight" as const, prefix: "", suffix: "", resource_id: null, timestamp_seconds: null, created_at: "" };
const MARKS: StudyMark[] = [
  { ...base, id: "00000000-0000-4000-8000-000000000011", quote: "On a sorted array, start one pointer at each end", start_offset: 10, color: "yellow", note: "Only works when sorted",
    quote_md: "On a **sorted array**, start one pointer at each end" },
  { ...base, id: "00000000-0000-4000-8000-000000000012", quote: "Pair or triplet sums on sorted input Removing duplicates in place", start_offset: 20, color: "pink", note: null,
    quote_md: "- Pair or triplet sums on sorted input\n- Removing duplicates in place" },
  { ...base, id: "00000000-0000-4000-8000-000000000013", quote: "while l < r: s = a[l] + a[r]", start_offset: 30, color: "blue", note: null,
    quote_md: "```python\nwhile l < r:\n    s = a[l] + a[r]\n```" },
  { ...base, id: "00000000-0000-4000-8000-000000000014", quote: "O(n) time and O(1) extra space", start_offset: 40, color: "green", note: "Saved before formatting was kept", quote_md: null },
];

export default async function FixtureNotebook() {
  await assertFixturesEnabled();
  return (
    <FixtureShell>
      <Card>
        <TopicNotebook topic={{ id: "two-pointers", title: "Two pointers" }} marks={MARKS} resources={new Map()} notes={[]} />
      </Card>
    </FixtureShell>
  );
}
