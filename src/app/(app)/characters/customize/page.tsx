import { db, getGroupContext } from "@/lib/data/session";
import { getLeaderboard } from "@/lib/data/progress";
import { PageHeader } from "@/components/ui/primitives";
import { Customizer, type CosmeticItem } from "./customizer";

export const metadata = { title: "Customise character" };

export default async function CustomizePage() {
  const { me } = await getGroupContext();
  const supabase = await db();
  const [{ data }, board] = await Promise.all([
    supabase.from("cosmetics").select("id, name, kind, description, unlock_level, value").order("sort_order"),
    getLeaderboard(),
  ]);
  const level = board.find((r) => r.user_id === me.id)?.level ?? 1;
  return (
    <>
      <PageHeader eyebrow="You" title="Customise your character" subtitle={`You're level ${level}. New accessories and backdrops unlock as you level up.`} />
      <Customizer avatarId={me.avatar_id ?? "bunny"} level={level} items={(data ?? []) as CosmeticItem[]}
        current={{ accessory: me.cosmetics?.accessory ?? null, tint: me.cosmetics?.tint ?? null }} />
    </>
  );
}
