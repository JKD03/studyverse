import Link from "next/link";
import { BookMarked } from "lucide-react";
import { getCurriculum, getResources } from "@/lib/data/curriculum";
import { getMarks } from "@/lib/data/marks";
import { Card, EmptyState, PageHeader } from "@/components/ui/primitives";
import { NotebookUnavailable, TopicNotebook } from "@/components/study/notebook";
import { ExportNotebook } from "@/components/study/export-notebook";

export const metadata = { title: "Notebook" };

/** Every topic you've marked, in roadmap order: highlights, notes on them and saved videos. */
export default async function NotebookPage() {
  const [{ marks, available }, cur, resources] = await Promise.all([getMarks(), getCurriculum(), getResources()]);
  const byId = new Map(resources.map((r) => [r.id, r]));
  const topics = cur.topics.filter((t) => marks.some((m) => m.topic_id === t.id)).map((t) => ({ id: t.id, title: t.title, track: cur.trackById.get(t.track_id) }));
  const videos = Object.fromEntries(marks.filter((m) => m.resource_id).map((m) => [m.resource_id!, { title: byId.get(m.resource_id!)?.title ?? "Video", url: byId.get(m.resource_id!)?.url ?? "" }]));
  const hl = marks.filter((m) => m.kind === "highlight").length;
  const vids = marks.length - hl;

  return (
    <>
      <PageHeader eyebrow="Study" title="Notebook"
        subtitle={available && marks.length ? `${hl} highlight${hl === 1 ? "" : "s"} and ${vids} saved video${vids === 1 ? "" : "s"} across ${topics.length} topic${topics.length === 1 ? "" : "s"}.` : "Highlights from your reading and the videos you save, collected by topic."}
        actions={available && marks.length ? <ExportNotebook topics={topics} marks={marks} videos={videos} filename="studyverse-notebook.md" /> : undefined} />
      {!available ? <NotebookUnavailable /> : topics.length === 0 ? (
        <EmptyState icon={<BookMarked />} title="Your notebook is empty" action={<Link href="/roadmap/topics" className="font-bold text-primary-500">Open a topic</Link>}>
          While reading a topic&apos;s notes, select text to highlight it or attach a note. Under any video, use “Save to notebook”.
        </EmptyState>
      ) : (
        <div className="space-y-5">
          {topics.map((t) => (
            <Card key={t.id}>
              <h2 className="mb-4 flex flex-wrap items-center gap-2 font-display text-title-3 font-semibold">
                {t.track && <span className="rounded-full px-2.5 py-0.5 font-sans text-caption font-semibold text-[#22304a]" style={{ background: t.track.color }}>{t.track.code}</span>}
                <Link href={`/topics/${t.id}/notebook`} className="hover:text-primary-500">{t.title}</Link>
              </h2>
              <TopicNotebook topic={t} marks={marks.filter((m) => m.topic_id === t.id)} resources={byId} notes={[]} />
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
