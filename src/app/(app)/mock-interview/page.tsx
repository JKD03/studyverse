import Link from "next/link";
import { Clock, Mic } from "lucide-react";
import { getGroupContext, db } from "@/lib/data/session";
import { MOCK_KINDS, MOCK_TITLE } from "@/lib/mock";
import { Badge, Card, CardTitle, EmptyState, PageHeader } from "@/components/ui/primitives";
import { shortDate } from "@/lib/format";
import { StartMockButton } from "./start-button";
import type { MockInterview } from "@/lib/types";

export const metadata = { title: "Mock interviews" };

export default async function MockListPage() {
  const ctx = await getGroupContext();
  const supabase = await db();
  const { data } = await supabase.from("mock_interviews").select("*").in("user_id", ctx.members.map((m) => m.id)).order("started_at", { ascending: false }).limit(60);
  const mocks = (data ?? []) as MockInterview[];
  const mine = mocks.filter((m) => m.user_id === ctx.me.id);
  const active = mine.find((m) => m.status === "in_progress");
  const toReview = ctx.partner ? mocks.filter((m) => m.user_id === ctx.partner!.id && m.status === "completed" && !m.reviewer_id) : [];

  return (
    <>
      <PageHeader eyebrow="Interview readiness" title="Mock interviews"
        subtitle="Timed, realistic practice. Score yourself with the rubric — and ask your partner to review for stronger evidence." />
      {active && (
        <Link href={`/mock-interview/${active.id}`} className="mb-5 block rounded-2xl border border-butter-300 bg-butter-100/70 px-4 py-3 font-bold text-butter-700">
          You have a {MOCK_TITLE[active.kind]} in progress — continue →
        </Link>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {MOCK_KINDS.map((k) => (
          <Card key={k.kind}>
            <div className="mb-2 flex items-center justify-between"><Mic className="size-5 text-primary-500" /><Badge><Clock className="size-3" /> {k.minutes} min</Badge></div>
            <h2 className="font-display text-title-3 font-semibold">{k.title}</h2>
            <p className="mb-4 text-sm text-muted">{k.description}</p>
            <StartMockButton kind={k.kind} disabled={!!active} />
          </Card>
        ))}
      </div>

      {toReview.length > 0 && (
        <Card className="mt-5 border-secondary-300">
          <CardTitle>Waiting for your review</CardTitle>
          <ul className="space-y-2">
            {toReview.map((m) => (
              <li key={m.id}><Link href={`/mock-interview/${m.id}`} className="flex justify-between rounded-xl border border-line px-3 py-2 font-bold hover:border-secondary-300">
                <span>{ctx.partner?.display_name}&apos;s {MOCK_TITLE[m.kind]}</span><span className="text-sm text-muted">{m.ended_at ? shortDate(m.ended_at) : ""}</span>
              </Link></li>
            ))}
          </ul>
        </Card>
      )}

      <Card className="mt-5">
        <CardTitle>Your mock history</CardTitle>
        {mine.length === 0 ? <EmptyState title="No mocks yet">Your first one is the hardest. Start with a 30-minute behavioural round.</EmptyState> : (
          <ul className="divide-y divide-line">
            {mine.map((m) => (
              <li key={m.id}>
                <Link href={`/mock-interview/${m.id}`} className="flex flex-wrap items-center gap-3 py-3 hover:text-primary-500">
                  <span className="min-w-0 flex-1 font-bold">{MOCK_TITLE[m.kind]}</span>
                  <span className="text-xs text-muted">{shortDate(m.started_at)}</span>
                  {m.status === "completed" ? <Badge tone="secondary">self {m.score_pct}%</Badge> : <Badge tone={m.status === "in_progress" ? "butter" : "neutral"}>{m.status.replace("_", " ")}</Badge>}
                  {m.partner_score_pct !== null && <Badge tone="mint">partner {m.partner_score_pct}%</Badge>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
