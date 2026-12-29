import Link from "next/link";
import { Clock, Lock } from "lucide-react";
import { getCurriculum } from "@/lib/data/curriculum";
import { getGroupContext } from "@/lib/data/session";
import { getProgress, statesFor } from "@/lib/data/progress";
import { isUnlocked } from "@/lib/recommendations";
import { CharacterSvg } from "@/components/characters/character-svg";
import { RoadmapTabs } from "@/components/roadmap/roadmap-tabs";
import { PageHeader, ProgressBar, StateBadge, cn } from "@/components/ui/primitives";
import type { LearningState } from "@/lib/types";

export const metadata = { title: "All topics" };

const DOT: Record<LearningState, string> = {
  not_started: "bg-line-strong", learning: "bg-sky-300", practicing: "bg-secondary-300", completed: "bg-mint-300", mastered: "bg-butter-300",
};

export default async function AllTopicsPage() {
  const ctx = await getGroupContext();
  const [cur, progress] = await Promise.all([getCurriculum(), getProgress(ctx.members.map((m) => m.id))]);
  const mine = statesFor(progress, ctx.me.id);
  const theirs = ctx.partner ? statesFor(progress, ctx.partner.id) : {};
  const done = (s?: LearningState) => s === "completed" || s === "mastered";

  return (
    <>
      <PageHeader title="All topics" actions={<RoadmapTabs active="/roadmap/topics" />}
        subtitle="Eight tracks, ordered by dependency. Locked topics are still open to browse — their prerequisites are just recommended first." />
      <div className="mb-6 flex flex-wrap gap-3 text-xs font-bold text-muted">
        {(Object.keys(DOT) as LearningState[]).map((s) => (
          <span key={s} className="flex items-center gap-1.5"><span className={cn("size-2.5 rounded-full", DOT[s])} />{s.replace("_", " ")}</span>
        ))}
        <span className="flex items-center gap-1.5"><Lock className="size-3" /> prerequisites pending</span>
      </div>

      <div className="space-y-10">
        {cur.tracks.map((t) => {
          const topics = cur.topicsByTrack(t.id);
          const count = topics.filter((x) => done(mine[x.id])).length;
          return (
            <section key={t.id} aria-labelledby={`track-${t.id}`}>
              <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
                <Link href={`/tracks/${t.id}`} className="group flex items-center gap-3">
                  <span className="grid size-12 place-items-center rounded-[1.05rem] font-display text-title-3 font-semibold text-[#22304a] shadow-[var(--bevel),var(--drop-shadow)]" style={{ background: t.color }}>{t.code}</span>
                  <div>
                    <h2 id={`track-${t.id}`} className="font-display text-title-3 font-semibold group-hover:text-primary-500">{t.title}</h2>
                    <p className="text-xs text-muted">{topics.length} topics · ~{Math.round(t.estimated_hours)}h</p>
                  </div>
                </Link>
                <div className="w-48"><ProgressBar value={count} max={topics.length} tone="secondary" size="sm" label={`${t.title} progress`} /><p className="mt-1 text-right text-xs text-muted">{count}/{topics.length} complete</p></div>
              </div>
              <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {topics.map((topic, i) => {
                  const unlocked = isUnlocked(topic.id, cur.prereqs, mine);
                  const pre = (cur.prereqs[topic.id] ?? []).map((p) => cur.topicById.get(p)?.title).filter(Boolean);
                  return (
                    <li key={topic.id}>
                      <Link href={`/topics/${topic.id}`} data-tilt
                        className={cn("tile flex h-full flex-col rounded-[1.375rem] p-4",
                          mine[topic.id] === "learning" && "tone-sky",
                          mine[topic.id] === "practicing" && "tone-secondary",
                          done(mine[topic.id]) && "tone-mint", !unlocked && "opacity-75")}>
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-bold text-muted">{t.code}{i + 1}{topic.kind === "case_study" ? " · case study" : topic.kind === "exercise" ? " · exercise" : ""}</span>
                          {!unlocked && <Lock className="size-3.5 text-muted" aria-label="Prerequisites pending" />}
                        </div>
                        <p className="mt-0.5 font-bold leading-snug">{topic.title}</p>
                        {pre.length > 0 && <p className="mt-1 line-clamp-1 text-xs text-muted">needs {pre.join(", ")}</p>}
                        <div className="mt-auto flex items-center justify-between pt-3">
                          <StateBadge state={mine[topic.id] ?? "not_started"} />
                          <span className="flex items-center gap-2 text-xs text-muted">
                            <Clock className="size-3" />{topic.estimated_hours}h
                            {ctx.partner && (
                              <span className="flex items-center gap-1" title={`${ctx.partner.display_name}: ${(theirs[topic.id] ?? "not_started").replace("_", " ")}`}>
                                <CharacterSvg id={ctx.partner.avatar_id} size={18} />
                                <span className={cn("size-2 rounded-full", DOT[theirs[topic.id] ?? "not_started"])} />
                              </span>
                            )}
                          </span>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>
    </>
  );
}
