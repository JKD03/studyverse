import { db, getGroupContext } from "@/lib/data/session";
import { ButtonLink, PageHeader } from "@/components/ui/primitives";
import { CharacterPicker, type AvatarMeta } from "@/components/characters/character-picker";

export const metadata = { title: "Characters" };

export default async function CharactersPage() {
  const { me } = await getGroupContext();
  const supabase = await db();
  const { data } = await supabase.from("avatars").select("id, name, tagline, personality, collection, attribution").order("sort_order");
  return (
    <>
      <PageHeader eyebrow="You" title="Choose your character" subtitle="Ten companions, purely cosmetic. Switch whenever you like."
        actions={<ButtonLink href="/characters/customize" variant="secondary">Customise accessories</ButtonLink>} />
      <CharacterPicker avatars={(data ?? []) as AvatarMeta[]} current={me.avatar_id} enable3d={me.preferences.enable3d !== false}
        reducedMotion={!!me.preferences.reducedMotion} confirmLabel="Use this character" />
    </>
  );
}
