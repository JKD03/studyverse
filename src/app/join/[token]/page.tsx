import Link from "next/link";
import { redirect } from "next/navigation";
import { CharacterSvg } from "@/components/characters/character-svg";
import { ButtonLink } from "@/components/ui/primitives";
import { db, getProfile, getUserId } from "@/lib/data/session";
import { JoinButton } from "./join-button";

export const metadata = { title: "Join a study group" };

const STATUS: Record<string, string> = {
  invalid: "This invitation link isn't valid. Ask your partner for a new one.",
  revoked: "This invitation was replaced by a newer link. Ask your partner for the latest one.",
  used: "This invitation has already been used.",
  expired: "This invitation has expired. Ask your partner to send a fresh link.",
  full: "This study group already has two members.",
  already_member: "You're already in this group.",
};

export default async function JoinPage({ params }: PageProps<"/join/[token]">) {
  const { token } = await params;
  const path = `/join/${token}`;
  if (!(await getUserId())) redirect(`/login?next=${encodeURIComponent(path)}`);
  const profile = await getProfile();
  if (profile && profile.onboarding_step !== "done" && profile.onboarding_step !== "group") {
    redirect(`/onboarding?next=${encodeURIComponent(path)}`);
  }

  const supabase = await db();
  const { data } = await supabase.rpc("preview_invitation", { p_token: token });
  const preview = (data ?? { status: "invalid" }) as { status: string; groupName?: string; inviterName?: string; expiresAt?: string };
  const { data: membership } = await supabase.from("group_members").select("group_id").eq("user_id", profile!.id).eq("status", "active").maybeSingle();

  return (
    <main id="main" className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-6 text-center">
      <CharacterSvg id={profile?.avatar_id ?? "bunny"} size={110} mood={preview.status === "valid" ? "happy" : "idle"} animated />
      {preview.status === "valid" ? (
        <>
          <h1 className="mt-4 font-display text-title-1 font-semibold">Join “{preview.groupName}”</h1>
          <p className="mt-2 text-ink-soft">{preview.inviterName || "Your partner"} invited you to study together.</p>
          {membership ? (
            <p className="mt-6 rounded-2xl bg-butter-100 px-4 py-3 text-sm font-semibold text-butter-700">
              You&apos;re already in a study group. Leave it in <Link className="underline" href="/settings">Settings</Link> before joining another.
            </p>
          ) : (
            <JoinButton token={token} />
          )}
        </>
      ) : (
        <>
          <h1 className="mt-4 font-display text-title-1 font-semibold">Hmm, that link didn&apos;t work</h1>
          <p className="mt-2 text-ink-soft">{STATUS[preview.status] ?? STATUS.invalid}</p>
          <ButtonLink href={membership ? "/dashboard" : "/onboarding"} className="mt-6">Go back</ButtonLink>
        </>
      )}
    </main>
  );
}
