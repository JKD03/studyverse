import { notFound } from "next/navigation";
import { getTopicContext } from "@/lib/data/topic";
import { getResources } from "@/lib/data/curriculum";
import { getMarks } from "@/lib/data/marks";
import { ResourceList } from "@/components/resource-list";
import { VideoMarks } from "@/components/study/video-marks";
import { Card, EmptyState } from "@/components/ui/primitives";
import type { Resource } from "@/lib/types";

export default async function WatchPage({ params }: PageProps<"/topics/[topicId]/watch">) {
  const { topicId } = await params;
  const t = await getTopicContext(topicId);
  if (!t) notFound();
  const [all, { marks, available }] = await Promise.all([getResources(), getMarks(topicId)]);
  const resources = all.filter((r) => r.topic_id === topicId);
  const trackLevel = all.filter((r) => r.track_id === t.track.id);
  const save = (r: Resource) => (
    <VideoMarks topicId={topicId} resourceId={r.id} url={r.url} title={r.title} available={available}
      initial={marks.filter((m) => m.kind === "video" && m.resource_id === r.id)} />
  );

  return (
    <div className="space-y-5">
      <Card>
        <p className="mb-4 text-sm text-muted">
          Curated lessons for this topic. {t.track.id === "dsa" ? "Love Babbar's course is the primary companion; other instructors add alternative explanations." : ""}
          {" "}Watching doesn&apos;t earn XP on its own — apply it in Practice and Test. Save a video (and the moment that matters) to collect it in this topic&apos;s Notebook.
        </p>
        {resources.length ? <ResourceList resources={resources} actions={save} /> : <EmptyState title="No videos for this topic yet" />}
      </Card>
      {trackLevel.length > 0 && (
        <Card>
          <p className="mb-3 font-display text-title-3 font-semibold">Full courses for this track</p>
          <ResourceList resources={trackLevel} actions={save} />
        </Card>
      )}
    </div>
  );
}
