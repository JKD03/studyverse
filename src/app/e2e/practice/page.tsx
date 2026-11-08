import { Card } from "@/components/ui/primitives";
import { PracticeRow } from "@/app/(app)/topics/[topicId]/practice/practice-row";
import { assertFixturesEnabled, FixtureShell } from "../fixture-shell";

export const metadata = { title: "Practice (test fixture)", robots: { index: false } };

const PROBLEMS = [
  { id: "two-sum-ii", title: "Two Sum II - Input Array Is Sorted", url: "https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/", difficulty: "medium" as const, pattern: "Two pointers", estimated_minutes: 20 },
  { id: "valid-palindrome", title: "Valid Palindrome", url: "https://leetcode.com/problems/valid-palindrome/", difficulty: "easy" as const, pattern: "Two pointers", estimated_minutes: 15 },
  { id: "3sum", title: "3Sum", url: "https://leetcode.com/problems/3sum/", difficulty: "medium" as const, pattern: "Two pointers", estimated_minutes: 30 },
];

/** The topic practice list with sample problems; logging needs a signed-in session, so only the UI is exercised here. */
export default async function FixturePractice() {
  await assertFixturesEnabled();
  return (
    <FixtureShell>
      <Card>
        <h2 className="mb-3 font-display text-title-3 font-semibold">Core interview problems</h2>
        <ul className="divide-y divide-line">
          <PracticeRow p={PROBLEMS[0]} solved independent revisionId={null} />
          <PracticeRow p={PROBLEMS[1]} solved={false} independent={false} revisionId={null} />
          <PracticeRow p={PROBLEMS[2]} latest={{ result: "partial" }} solved={false} independent={false} revisionId={null} />
        </ul>
      </Card>
    </FixtureShell>
  );
}
