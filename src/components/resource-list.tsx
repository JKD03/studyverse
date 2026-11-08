import { BadgeCheck, ExternalLink, ListVideo, PlayCircle } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "./ui/primitives";
import { shortDate } from "@/lib/format";
import type { Resource } from "@/lib/types";

/** `actions` renders extra controls under a card (e.g. saving a video to the notebook). */
export function ResourceList({ resources, showTopic, actions }: { resources: Resource[]; showTopic?: (r: Resource) => string | undefined; actions?: (r: Resource) => ReactNode }) {
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {resources.map((r) => (
        <li key={r.id}>
          <a href={r.url} target="_blank" rel="noopener noreferrer"
            className="group flex h-full gap-3 rounded-2xl border border-line bg-surface p-3.5 transition hover:-translate-y-0.5 hover:border-secondary-300 hover:shadow-lift">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-coral-100 text-coral-500">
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
                  <span className="flex items-center gap-1 text-mint-700"><BadgeCheck className="size-3.5" /> Verified{r.verified_at ? ` ${shortDate(r.verified_at)}` : ""}</span>
                ) : (
                  <span className="text-butter-700">Awaiting verification</span>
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
