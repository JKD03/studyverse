import { redirect } from "next/navigation";
import { requireProfile, db } from "@/lib/data/session";
import { safeNextPath } from "@/lib/safe-redirect";
import { OnboardingWizard } from "./wizard";
import type { AvatarMeta } from "@/components/characters/character-picker";

export const metadata = { title: "Welcome" };

export default async function OnboardingPage({ searchParams }: PageProps<"/onboarding">) {
  const profile = await requireProfile("/onboarding");
  const sp = await searchParams;
  const next = safeNextPath(typeof sp.next === "string" ? sp.next : null, "");
  const invited = sp.invited === "1";
  if (profile.onboarding_step === "done" && !invited) redirect(next || "/dashboard");

  const supabase = await db();
  const { data: avatars } = await supabase.from("avatars").select("id, name, tagline, personality, collection, attribution").order("sort_order");

  return (
    <main id="main" className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <OnboardingWizard
        initialStep={invited ? "invite" : profile.onboarding_step}
        profile={{ displayName: profile.display_name, language: profile.preferred_language, avatarId: profile.avatar_id }}
        avatars={(avatars ?? []) as AvatarMeta[]}
        joinPath={next.startsWith("/join/") ? next : null}
        prefs={{ enable3d: profile.preferences.enable3d !== false, reducedMotion: !!profile.preferences.reducedMotion }}
      />
    </main>
  );
}
