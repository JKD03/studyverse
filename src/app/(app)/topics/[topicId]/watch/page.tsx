import { notFound } from "next/navigation";
import { getTopicContext } from "@/lib/data/topic";
import { getResources } from "@/lib/data/curriculum";
import { ResourceList } from "@/components/resource-list";
import { Card, EmptyState } from "@/components/ui/primitives";

export default async function WatchPage({ params }: PageProps<"/topics/[topicId]/watch">) {
  const { topicId } = await params;
  const t = await getTopicContext(topicId);
  if (!t) notFound();
  const resources = (await getResources()).filter((r) => r.topic_id === topicId);
  const trackLevel = (await getResources()).filter((r) => r.track_id === t.track.id);

  return (
    <div className="space-y-5">
      <Card>
        <p className="mb-4 text-sm text-muted">
          Curated lessons for this topic. {t.track.id === "dsa" ? "Love Babbar's course is the primary companion; other instructors add alternative explanations." : ""}
          {" "}Watching doesn&apos;t earn XP on its own — apply it in Practice and Test.
        </p>
        {resources.length ? <ResourceList resources={resources} /> : <EmptyState title="No videos for this topic yet" />}
      </Card>
      {trackLevel.length > 0 && (
        <Card>
          <p className="mb-3 font-display text-title-3 font-semibold">Full courses for this track</p>
          <ResourceList resources={trackLevel} />
        </Card>
      )}
    </div>
  );
}
