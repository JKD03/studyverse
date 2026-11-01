import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile, StudyGroup } from "@/lib/types";

/** Per-request Supabase client (deduplicated within one render). */
export const db = cache(async () => createClient());

/** Verified user id from the session JWT, or null. */
export const getUserId = cache(async (): Promise<string | null> => {
  const supabase = await db();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  return data.claims.sub;
});

export async function requireUserId(next = "/dashboard"): Promise<string> {
  const id = await getUserId();
  if (!id) redirect(`/login?next=${encodeURIComponent(next)}&error=session_expired`);
  return id;
}

export const getProfile = cache(async (): Promise<Profile | null> => {
  const id = await getUserId();
  if (!id) return null;
  const supabase = await db();
  const { data } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
  return (data as Profile | null) ?? null;
});

export async function requireProfile(next?: string): Promise<Profile> {
  await requireUserId(next);
  const profile = await getProfile();
  if (!profile) redirect("/login?error=profile_missing");
  return profile;
}

/** For app pages: signed in *and* finished onboarding. */
export async function requireOnboarded(next?: string): Promise<Profile> {
  const profile = await requireProfile(next);
  if (profile.onboarding_step !== "done") redirect("/onboarding");
  return profile;
}

export interface GroupContext {
  group: StudyGroup | null;
  me: Profile;
  partner: Profile | null;
  members: Profile[];
}

export const getGroupContext = cache(async (): Promise<GroupContext> => {
  const me = await requireProfile();
  const supabase = await db();
  const { data: membership } = await supabase
    .from("group_members").select("group_id").eq("user_id", me.id).eq("status", "active").maybeSingle();
  if (!membership) return { group: null, me, partner: null, members: [me] };

  const [{ data: group }, { data: memberRows }] = await Promise.all([
    supabase.from("study_groups").select("*").eq("id", membership.group_id).single(),
    supabase.from("group_members").select("user_id").eq("group_id", membership.group_id).eq("status", "active"),
  ]);
  const ids = (memberRows ?? []).map((m: { user_id: string }) => m.user_id);
  const { data: profiles } = await supabase.from("profiles").select("*").in("id", ids);
  const members = ((profiles ?? []) as Profile[]).sort((a, b) => (a.id === me.id ? -1 : b.id === me.id ? 1 : 0));
  return {
    group: group as StudyGroup,
    me,
    partner: members.find((p) => p.id !== me.id) ?? null,
    members,
  };
});
