import { notFound } from "next/navigation";
import { getTopicContext } from "@/lib/data/topic";
import { getTopicNotes } from "@/lib/data/curriculum";
import { Markdown } from "@/components/markdown";
import { Card, CardTitle } from "@/components/ui/primitives";
import { MarkReadButton } from "./mark-read";
import { NotesPanel } from "@/components/notes-panel";

export default async function ReadPage({ params }: PageProps<"/topics/[topicId]/read">) {
  const { topicId } = await params;
  const t = await getTopicContext(topicId);
  if (!t) notFound();
  const notes = await getTopicNotes(topicId);

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
      <Card className="px-5 py-6 sm:px-9">
        <article aria-label={`${t.topic.title} notes`}>
          {notes ? <Markdown source={notes} preferredLanguage={t.ctx.me.preferred_language} /> : <p className="text-muted">Notes are unavailable right now.</p>}
        </article>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface-2 p-4">
          <p className="text-sm text-ink-soft">Finished reading? Marking notes as read is one step towards completing this topic.</p>
          <MarkReadButton topicId={topicId} alreadyRead={!!t.mine?.notes_read_at} />
        </div>
      </Card>
      <aside className="space-y-5 xl:sticky xl:top-6 xl:self-start">
        <Card>
          <CardTitle>Your notes</CardTitle>
          <NotesPanel topicId={topicId} problemId={null} notes={t.notes} meId={t.ctx.me.id} partnerName={t.ctx.partner?.display_name ?? null} />
        </Card>
      </aside>
    </div>
  );
}
