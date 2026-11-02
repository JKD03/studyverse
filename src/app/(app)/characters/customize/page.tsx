import { db, getGroupContext } from "@/lib/data/session";
import { getLeaderboard } from "@/lib/data/progress";
import { PageHeader } from "@/components/ui/primitives";
import { Customizer, type CosmeticItem } from "./customizer";
import { DecorPanel } from "./decor-panel";

export const metadata = { title: "Customise character" };

export default async function CustomizePage() {
  const { me } = await getGroupContext();
  const supabase = await db();
  const [{ data }, board] = await Promise.all([
    supabase.from("cosmetics").select("id, name, kind, description, unlock_level, value").order("sort_order"),
    getLeaderboard(),
  ]);
  const level = board.find((r) => r.user_id === me.id)?.level ?? 1;
  const items = (data ?? []) as CosmeticItem[];
  return (
    <>
      <PageHeader title="Customise" subtitle={`You're level ${level}. New accessories, backdrops and room decor unlock as you level up.`} />
      <Customizer avatarId={me.avatar_id ?? "bunny"} level={level} items={items.filter((i) => i.kind !== "decor")}
        current={{ accessory: me.cosmetics?.accessory ?? null, tint: me.cosmetics?.tint ?? null }} />
      <div className="mt-5">
        <DecorPanel avatarId={me.avatar_id ?? "bunny"} level={level} items={items.filter((i) => i.kind === "decor")}
          current={me.cosmetics?.decor ?? []} enable3d={me.preferences.enable3d !== false} reducedMotion={!!me.preferences.reducedMotion} />
      </div>
    </>
  );
}
