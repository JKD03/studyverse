import { Badge } from "./ui/primitives";
import type { Attempt } from "@/lib/types";

export function AttemptStatus({ latest, solved, independent }: { latest?: Pick<Attempt, "result"> | null; solved: boolean; independent: boolean }) {
  if (independent) return <Badge tone="mint">✓ Solved solo</Badge>;
  if (solved) return <Badge tone="sky">Solved with help</Badge>;
  if (latest?.result === "unmarked") return <Badge>Unsolved</Badge>;
  if (latest?.result === "partial") return <Badge tone="butter">Partial</Badge>;
  if (latest?.result === "failed") return <Badge tone="coral">Not yet</Badge>;
  return <Badge>Not attempted</Badge>;
}
