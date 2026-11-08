import { notFound } from "next/navigation";
import { getTopicContext } from "@/lib/data/topic";
import { getResources } from "@/lib/data/curriculum";
import { getMarks } from "@/lib/data/marks";
import { Card } from "@/components/ui/primitives";
import { NotebookUnavailable, TopicNotebook } from "@/components/study/notebook";
import { ExportNotebook } from "@/components/study/export-notebook";

export default async function TopicNotebookPage({ params }: PageProps<"/topics/[topicId]/notebook">) {
  const { topicId } = await params;
  const t = await getTopicContext(topicId);
  if (!t) notFound();
  const [{ marks, available }, resources] = await Promise.all([getMarks(topicId), getResources()]);
  if (!available) return <NotebookUnavailable />;
  const byId = new Map(resources.map((r) => [r.id, r]));
  const used = Object.fromEntries(marks.filter((m) => m.resource_id).map((m) => [m.resource_id!, { title: byId.get(m.resource_id!)?.title ?? "Video", url: byId.get(m.resource_id!)?.url ?? "" }]));
  const done = t.mine?.state === "completed" || t.mine?.state === "mastered";

  return (
    <Card>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-title-3 font-semibold">Notebook</h2>
          <p className="text-footnote text-muted">
            {done ? "Topic complete. Here's everything you marked along the way: your revision sheet." : "Everything you highlight, note and save for this topic collects here."}
          </p>
        </div>
        <ExportNotebook topics={[{ id: topicId, title: t.topic.title }]} marks={marks} videos={used} filename={`${topicId}-notebook.md`} />
      </div>
      <TopicNotebook topic={{ id: topicId, title: t.topic.title }} marks={marks} resources={byId}
        notes={t.notes.filter((n) => n.user_id === t.ctx.me.id).map((n) => ({ id: n.id, content: n.content }))} />
    </Card>
  );
}
