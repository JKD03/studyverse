"use server";

import { z } from "zod";
import { callRpc } from "./helpers";

const kind = z.enum(["duck", "cat", "frog", "turtle", "bunny"]);
export type Prank = z.infer<typeof kind>;
export type Delivery = { id: string; kind: Prank };

export async function sendPrank(choice: Prank) {
  if (!kind.safeParse(choice).success) return { ok: false as const, error: "Choose a prank." };
  return callRpc<null>("send_battle_prank", { p_kind: choice });
}

export async function claimPrank() {
  return callRpc<Delivery | null>("claim_battle_prank", {});
}

export async function finishPrank(id: string) {
  if (z.uuid().safeParse(id).success) await callRpc("finish_battle_prank", { p_id: id });
}
