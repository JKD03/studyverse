import { BadgeCheck, ExternalLink, ListVideo, PlayCircle } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "./ui/primitives";
import { shortDate } from "@/lib/format";
import type { Resource } from "@/lib/types";

/** `actions` renders extra controls under a card (e.g. saving a video to the notebook). */
export function ResourceList({ resources, showTopic, actions }: { resources: Resource[]; showTopic?: (r: Resource) => string | undefined; actions?: (r: Resource) => ReactNode }) {
  return (
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {resources.map((r) => (
        <li key={r.id} className="flex flex-col">
          <a href={r.url} data-tilt target="_blank" rel="noopener noreferrer"
            className="group flex flex-1 gap-3.5 tile rounded-[1.375rem] p-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-[1rem] bg-coral-500/14 text-coral-500 shadow-[var(--bevel-soft)] dark:text-coral-300">
              {r.kind === "playlist" ? <ListVideo className="size-5" /> : <PlayCircle className="size-5" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-1.5">
                {r.is_primary && <Badge tone="primary">Start here</Badge>}
                {r.kind === "playlist" && <Badge tone="secondary">Playlist</Badge>}
                {r.language && <Badge>{r.language}</Badge>}
                {showTopic?.(r) && <Badge tone="sky">{showTopic(r)}</Badge>}
              </span>
              <span className="mt-1 block font-bold leading-snug text-ink group-hover:text-primary-500">{r.title}</span>
              <span className="block text-sm text-muted">{r.instructor}</span>
              <span className="mt-1 block text-sm text-ink-soft">{r.description}</span>
              <span className="mt-2 flex items-center gap-2 text-xs text-muted">
                {r.verification_status === "verified" ? (
                  <span className="flex items-center gap-1 text-mint-700 dark:text-mint-300"><BadgeCheck className="size-3.5" /> Verified{r.verified_at ? ` ${shortDate(r.verified_at)}` : ""}</span>
                ) : (
                  <span className="text-butter-700 dark:text-butter-300">Awaiting verification</span>
                )}
                <ExternalLink className="ml-auto size-3.5" aria-label="Opens YouTube in a new tab" />
              </span>
            </span>
          </a>
          {actions?.(r)}
        </li>
      ))}
    </ul>
  );
}
