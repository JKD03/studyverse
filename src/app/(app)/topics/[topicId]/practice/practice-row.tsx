import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { DifficultyBadge } from "@/components/ui/primitives";
import { AttemptStatus } from "@/components/attempt-status";
import type { Attempt, Problem } from "@/lib/types";
import { QuickLog } from "./quick-log";
import { platformLabel } from "@/lib/format";

/** One problem in the practice list: the title opens its page (detailed logging); "Log attempt" logs in one click. */
export function PracticeRow({ p, latest, solved, independent, revisionId }: {
  p: Pick<Problem, "id" | "title" | "url" | "difficulty" | "pattern" | "estimated_minutes"> & { platform?: string };
  latest?: Pick<Attempt, "result"> | null; solved: boolean; independent: boolean; revisionId: string | null;
}) {
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <Link href={`/problems/${p.id}`} className="group min-w-0 flex-1 basis-full sm:basis-0">
        <span className="font-bold group-hover:text-primary-500">{p.title}</span>
        <span className="block text-xs text-muted">{p.pattern} · ~{p.estimated_minutes} min</span>
      </Link>
      {/* On phones the title gets its own line and these sit beneath it, "Log attempt" at the right edge. */}
      <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto sm:gap-3">
        <DifficultyBadge difficulty={p.difficulty} />
        <AttemptStatus latest={latest} independent={independent} solved={solved} />
        <a href={p.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-bold text-secondary-500 hover:underline">
          {platformLabel(p.platform)} <ExternalLink className="size-3.5" aria-hidden />
        </a>
        <QuickLog solved={solved} problemId={p.id} title={p.title} revisionId={revisionId} className="ml-auto" />
      </div>
    </li>
  );
}
