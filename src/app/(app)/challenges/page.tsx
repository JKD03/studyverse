import { Swords, User, Users } from "lucide-react";
import { getGroupContext } from "@/lib/data/session";
import { getChallenges } from "@/lib/data/progress";
import { CharacterSvg } from "@/components/characters/character-svg";
import { Badge, Card, EmptyState, PageHeader, ProgressBar } from "@/components/ui/primitives";
import { relativeTime } from "@/lib/format";
import { ClaimButton } from "./claim-button";

export const metadata = { title: "Weekly challenges" };

const UNIT: Record<string, string> = {
  solves: "problems", hard_solves: "hard problems", independent_solves: "independent solves", revisions: "revisions",
  focus_minutes: "minutes", quiz_passes: "assessments", active_days: "days",
};

export default async function ChallengesPage() {
  const ctx = await getGroupContext();
  const challenges = await getChallenges();
  if (!ctx.group) {
    return (
      <>
        <PageHeader eyebrow="Together" title="Weekly challenges" />
        <EmptyState icon={<Swords className="size-6" />} title="Challenges are for study groups">Create or join a group to unlock weekly challenges.</EmptyState>
      </>
    );
  }
  const endsAt = challenges[0]?.endsAt;

  return (
    <>
      <PageHeader eyebrow="Together" title="Weekly challenges"
        subtitle={<>New challenges every Monday. {endsAt && <>This week ends {relativeTime(endsAt)}.</>} Rewards can be claimed up to two days after a week ends.</>} />
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {challenges.map((c) => {
          const mine = c.members.find((m) => m.userId === ctx.me.id);
          const progress = c.scope === "shared" ? c.groupProgress : mine?.progress ?? 0;
          const complete = progress >= c.target;
          return (
            <Card key={c.id} className={complete ? "tone-mint" : undefined}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <Badge tone={c.scope === "shared" ? "primary" : "sky"}>{c.scope === "shared" ? <><Users className="size-3" /> Together</> : <><User className="size-3" /> Solo</>}</Badge>
                <Badge tone="butter">+{c.xpReward} XP</Badge>
              </div>
              <h2 className="font-display text-title-3 font-semibold">{c.title}</h2>
              <p className="text-sm text-muted">{c.description}</p>
              <ProgressBar value={progress} max={c.target} tone={complete ? "mint" : "secondary"} className="mt-4" label={`${c.title} progress`} />
              <p className="mt-1.5 text-xs text-muted">{Math.min(progress, c.target)}/{c.target} {UNIT[c.metric] ?? ""}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {c.members.map((m) => {
                  const p = ctx.members.find((x) => x.id === m.userId);
                  return (
                    <span key={m.userId} className="flex items-center gap-1.5 rounded-full bg-surface-2 py-1 pl-1 pr-3 text-xs font-bold">
                      <CharacterSvg id={p?.avatar_id} size={22} /> {m.userId === ctx.me.id ? "You" : p?.display_name}: {m.progress}{m.claimedAt ? " ✓" : ""}
                    </span>
                  );
                })}
              </div>
              <div className="mt-4">
                {mine?.claimedAt ? <Badge tone="mint">Claimed</Badge> : <ClaimButton challengeId={c.id} disabled={!complete} />}
              </div>
            </Card>
          );
        })}
      </div>
      <p className="mt-6 text-sm text-muted">
        Shared challenges count both partners&apos; activity; each of you claims your own reward. Progress is computed from real attempts, revisions and sessions.
      </p>
    </>
  );
}
