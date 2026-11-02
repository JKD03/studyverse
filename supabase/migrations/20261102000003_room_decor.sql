-- Study-corner decor: unlockable room items stored alongside the existing cosmetics.
-- Cosmetic only; never affects scoring.

alter table public.cosmetics drop constraint if exists cosmetics_kind_check;
alter table public.cosmetics add constraint cosmetics_kind_check check (kind in ('accessory', 'tint', 'decor'));

-- Merge instead of overwrite so saving an accessory keeps the room decor (and vice versa).
create or replace function public.update_cosmetics(p_accessory text, p_tint text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
  v_level int := private.level_for_xp(private.total_xp(v_uid));
  v_c jsonb;
begin
  if p_accessory is not null and not exists (
      select 1 from public.cosmetics where id = p_accessory and kind = 'accessory' and unlock_level <= v_level) then
    raise exception 'cosmetic_locked';
  end if;
  if p_tint is not null and not exists (
      select 1 from public.cosmetics where id = p_tint and kind = 'tint' and unlock_level <= v_level) then
    raise exception 'cosmetic_locked';
  end if;
  update public.profiles set cosmetics = cosmetics || jsonb_build_object('accessory', p_accessory, 'tint', p_tint)
  where id = v_uid
  returning cosmetics into v_c;
  return v_c;
end $$;

create or replace function public.update_room_decor(p_items text[])
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
  v_level int := private.level_for_xp(private.total_xp(v_uid));
  v_items text[] := coalesce(p_items, '{}');
  v_c jsonb;
begin
  if coalesce(array_length(v_items, 1), 0) > 12 then
    raise exception 'too_many_items';
  end if;
  if (select count(*) from unnest(v_items) i where i like 'decor-wall-%') > 1 then
    raise exception 'one_wallpaper';
  end if;
  if exists (
    select 1 from unnest(v_items) i
    where not exists (select 1 from public.cosmetics c where c.id = i and c.kind = 'decor' and c.unlock_level <= v_level)
  ) then
    raise exception 'cosmetic_locked';
  end if;
  update public.profiles
  set cosmetics = cosmetics || jsonb_build_object('decor', to_jsonb((select array_agg(distinct i) from unnest(v_items) i)))
  where id = v_uid
  returning cosmetics into v_c;
  return v_c;
end $$;

revoke execute on function public.update_room_decor(text[]) from public, anon;
grant execute on function public.update_room_decor(text[]) to authenticated;
revoke execute on function public.update_cosmetics(text, text) from public, anon;
grant execute on function public.update_cosmetics(text, text) to authenticated;
