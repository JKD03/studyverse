import { notFound } from "next/navigation";
import { getTopicContext } from "@/lib/data/topic";
import { getTopicNotes } from "@/lib/data/curriculum";
import { getMarks } from "@/lib/data/marks";
import { Markdown } from "@/components/markdown";
import { Card, CardTitle } from "@/components/ui/primitives";
import { HighlightArea, HighlightList, Highlights } from "@/components/study/highlights";
import { MarkReadButton } from "./mark-read";
import { NotesPanel } from "@/components/notes-panel";

export default async function ReadPage({ params }: PageProps<"/topics/[topicId]/read">) {
  const { topicId } = await params;
  const t = await getTopicContext(topicId);
  if (!t) notFound();
  const [notes, { marks, available }] = await Promise.all([getTopicNotes(topicId), getMarks(topicId)]);

  return (
    <Highlights topicId={topicId} marks={marks} available={available}>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="px-5 py-6 sm:px-9">
          <p className="mb-4 text-footnote text-muted">Tip: select any text to highlight it or add a note. Everything you mark collects in this topic&apos;s Notebook.</p>
          <article aria-label={`${t.topic.title} notes`}>
            <HighlightArea>
              {notes ? <Markdown source={notes} preferredLanguage={t.ctx.me.preferred_language} /> : <p className="text-muted">Notes are unavailable right now.</p>}
            </HighlightArea>
          </article>
          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 well rounded-[1.375rem] p-4">
            <p className="text-sm text-ink-soft">Finished reading? Marking notes as read is one step towards completing this topic.</p>
            <MarkReadButton topicId={topicId} alreadyRead={!!t.mine?.notes_read_at} />
          </div>
        </Card>
        <aside className="space-y-5 xl:sticky xl:top-24 xl:self-start">
          <Card>
            <CardTitle>Highlights</CardTitle>
            <HighlightList />
          </Card>
          <Card>
            <CardTitle>Your notes</CardTitle>
            <NotesPanel topicId={topicId} problemId={null} notes={t.notes} meId={t.ctx.me.id} partnerName={t.ctx.partner?.display_name ?? null} />
          </Card>
        </aside>
      </div>
    </Highlights>
  );
}
