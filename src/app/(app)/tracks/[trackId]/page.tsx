import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock, PlayCircle, Target } from "lucide-react";
import { getCurriculum, getResources } from "@/lib/data/curriculum";
import { getGroupContext } from "@/lib/data/session";
import { getProgress, statesFor } from "@/lib/data/progress";
import { Markdown } from "@/components/markdown";
import { Badge, Card, CardTitle, PageHeader, ProgressBar, StateBadge } from "@/components/ui/primitives";
import { ResourceList } from "@/components/resource-list";

export async function generateMetadata({ params }: PageProps<"/tracks/[trackId]">) {
  const { trackId } = await params;
  const cur = await getCurriculum();
  return { title: cur.trackById.get(trackId)?.title ?? "Track" };
}

export default async function TrackPage({ params }: PageProps<"/tracks/[trackId]">) {
  const { trackId } = await params;
  const ctx = await getGroupContext();
  const [cur, progress, resources] = await Promise.all([getCurriculum(), getProgress(ctx.members.map((m) => m.id)), getResources()]);
  const track = cur.trackById.get(trackId);
  if (!track) notFound();
  const topics = cur.topicsByTrack(trackId);
  const mine = statesFor(progress, ctx.me.id);
  const theirs = ctx.partner ? statesFor(progress, ctx.partner.id) : {};
  const done = topics.filter((t) => mine[t.id] === "completed" || mine[t.id] === "mastered").length;
  const problems = topics.reduce((s, t) => s + (cur.problemsByTopic[t.id]?.length ?? 0), 0);

  return (
    <>
      <p className="mb-2 text-sm"><Link href="/roadmap/topics" className="font-bold text-secondary-500">← All topics</Link></p>
      <PageHeader eyebrow={`Track ${track.code}`} title={track.title} subtitle={track.summary} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardTitle>Overview</CardTitle>
          <Markdown source={track.overview_md} preferredLanguage={ctx.me.preferred_language} />
        </Card>
        <div className="space-y-5">
          <Card>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div><p className="font-display text-title-2 font-semibold">{topics.length}</p><p className="text-xs text-muted">topics</p></div>
              <div><p className="font-display text-title-2 font-semibold">~{Math.round(track.estimated_hours)}h</p><p className="text-xs text-muted">study time</p></div>
              <div><p className="font-display text-title-2 font-semibold">{problems}</p><p className="text-xs text-muted">problems</p></div>
            </div>
            <ProgressBar value={done} max={topics.length} tone="secondary" className="mt-4" label="Track completion" />
            <p className="mt-1.5 text-xs text-muted">{done}/{topics.length} topics completed</p>
          </Card>
          <Card>
            <CardTitle icon={<Target className="size-5" />}>Learning objectives</CardTitle>
            <ul className="space-y-1.5 text-sm text-ink-soft">
              {track.objectives.map((o) => <li key={o} className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-mint-500" />{o}</li>)}
            </ul>
            <p className="mt-4 well rounded-2xl p-3.5 text-xs text-muted"><strong className="text-ink">Completion criteria: </strong>{track.completion_criteria}</p>
          </Card>
        </div>
      </div>

      <Card className="mt-5">
        <CardTitle>Topics in order</CardTitle>
        <ol className="divide-y divide-line">
          {topics.map((t, i) => (
            <li key={t.id}>
              <Link href={`/topics/${t.id}`} className="flex flex-wrap items-center gap-3 py-3 hover:text-primary-500">
                <span className="w-8 text-sm font-bold text-muted">{track.code}{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{t.title}</span>
                  <span className="block truncate text-sm text-muted">{t.summary}</span>
                </span>
                <span className="flex items-center gap-1 text-xs text-muted"><Clock className="size-3" />{t.estimated_hours}h</span>
                {(cur.problemsByTopic[t.id]?.length ?? 0) > 0 && <Badge>{cur.problemsByTopic[t.id].length} problems</Badge>}
                <StateBadge state={mine[t.id] ?? "not_started"} />
                {ctx.partner && <span className="text-xs text-muted">{ctx.partner.display_name}: {(theirs[t.id] ?? "not_started").replace("_", " ")}</span>}
              </Link>
            </li>
          ))}
        </ol>
      </Card>

      {resources.some((r) => r.track_id === trackId) && (
        <Card className="mt-5">
          <CardTitle icon={<PlayCircle className="size-5" />}>Track-wide courses</CardTitle>
          <ResourceList resources={resources.filter((r) => r.track_id === trackId)} />
        </Card>
      )}
    </>
  );
}
