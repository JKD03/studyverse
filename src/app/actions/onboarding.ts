"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { callRpc } from "./helpers";
import type { ActionResult } from "@/lib/types";

const basics = z.object({
  displayName: z.string().trim().min(1, "Please enter a display name").max(40),
  language: z.enum(["cpp", "java", "python", "javascript", "go"]),
  timezone: z.string().max(64).optional(),
});

export async function saveBasics(input: z.input<typeof basics>): Promise<ActionResult> {
  const parsed = basics.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const r = await callRpc("save_profile_basics", {
    p_display_name: parsed.data.displayName, p_language: parsed.data.language, p_timezone: parsed.data.timezone ?? null,
  }, ["/onboarding", "/settings"]);
  return r.ok ? { ok: true, data: undefined } : r;
}

export async function chooseAvatar(avatarId: string): Promise<ActionResult> {
  const id = z.string().max(40).safeParse(avatarId);
  if (!id.success) return { ok: false, error: "Please choose a character." };
  const r = await callRpc("choose_avatar", { p_avatar_id: id.data }, ["/onboarding", "/characters", "/dashboard"]);
  return r.ok ? { ok: true, data: undefined } : r;
}

export async function createGroup(name: string): Promise<ActionResult<string>> {
  const parsed = z.string().trim().min(1, "Please name your group").max(60).safeParse(name);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  return callRpc<string>("create_group", { p_name: parsed.data }, ["/onboarding", "/dashboard"]);
}

export async function createInvitation(): Promise<ActionResult<{ token: string; expiresAt: string }>> {
  return callRpc("create_invitation", {}, ["/settings"]);
}

export async function revokeInvitations(): Promise<ActionResult> {
  const r = await callRpc("revoke_invitations", {}, ["/settings"]);
  return r.ok ? { ok: true, data: undefined } : r;
}

const token = z.string().regex(/^[0-9a-f]{64}$/, "That invitation link isn't valid.");

export async function acceptInvitation(rawToken: string): Promise<ActionResult> {
  const parsed = token.safeParse(rawToken.trim().split("/").pop());
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const r = await callRpc("accept_invitation", { p_token: parsed.data }, ["/dashboard", "/onboarding"]);
  if (!r.ok) return r;
  redirect("/dashboard?joined=1");
}

export async function leaveGroup(): Promise<ActionResult> {
  const r = await callRpc("leave_group", {}, ["/dashboard", "/settings"]);
  if (!r.ok) return r;
  redirect("/onboarding");
}
