import { getGroupContext, db } from "@/lib/data/session";
import { getCurriculum } from "@/lib/data/curriculum";
import { getChallenges } from "@/lib/data/progress";
import { PageHeader } from "@/components/ui/primitives";
import { StudyRoom } from "./study-room";
import type { StudySession } from "@/lib/types";

export const metadata = { title: "Study room" };

export default async function StudyRoomPage() {
  const ctx = await getGroupContext();
  const supabase = await db();
  const ids = ctx.members.map((m) => m.id);
  const [cur, challenges, { data: active }, { data: recent }] = await Promise.all([
    getCurriculum(),
    getChallenges(),
    supabase.from("study_sessions").select("*").in("user_id", ids).eq("status", "active"),
    supabase.from("study_sessions").select("*").in("user_id", ids).eq("status", "completed").order("ended_at", { ascending: false }).limit(8),
  ]);
  const sessions = (active ?? []) as StudySession[];
  const shared = challenges.find((c) => c.scope === "shared") ?? null;

  return (
    <>
      <PageHeader eyebrow="Together" title="The study room"
        subtitle="Start a focus session, set a goal, and study side by side. Sessions are timed by the server; 20+ minutes earns XP." />
      <StudyRoom
        groupId={ctx.group?.id ?? null}
        me={{ id: ctx.me.id, name: ctx.me.display_name, avatarId: ctx.me.avatar_id, accessory: ctx.me.cosmetics?.accessory ?? null, decor: ctx.me.cosmetics?.decor ?? [], shareStatus: ctx.me.preferences.showStudyStatus !== false, reducedMotion: !!ctx.me.preferences.reducedMotion, enable3d: ctx.me.preferences.enable3d !== false }}
        partner={ctx.partner ? { id: ctx.partner.id, name: ctx.partner.display_name, avatarId: ctx.partner.avatar_id, accessory: ctx.partner.cosmetics?.accessory ?? null } : null}
        mySession={sessions.find((s) => s.user_id === ctx.me.id) ?? null}
        partnerSession={ctx.partner ? sessions.find((s) => s.user_id === ctx.partner!.id) ?? null : null}
        recent={(recent ?? []) as StudySession[]}
        topics={cur.topics.map((t) => ({ id: t.id, title: t.title }))}
        challenge={shared ? { title: shared.title, progress: shared.groupProgress, target: shared.target, metric: shared.metric } : null}
      />
    </>
  );
}
