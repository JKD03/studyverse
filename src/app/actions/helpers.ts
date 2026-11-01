import "server-only";
import { revalidatePath } from "next/cache";
import { db, getUserId } from "@/lib/data/session";
import { friendlyError } from "@/lib/errors";
import type { ActionResult } from "@/lib/types";

/**
 * Calls a Postgres RPC as the signed-in user. The RPC derives the user from the JWT,
 * so no user id is ever passed from the client.
 */
export async function callRpc<T>(fn: string, args: Record<string, unknown>, revalidate: string[] = []): Promise<ActionResult<T>> {
  if (!(await getUserId())) return { ok: false, error: friendlyError("not_authenticated") };
  const supabase = await db();
  const { data, error } = await supabase.rpc(fn, args);
  if (error) return { ok: false, error: friendlyError(error) };
  for (const p of revalidate) revalidatePath(p, p.includes("[") ? "page" : undefined);
  return { ok: true, data: data as T };
}
