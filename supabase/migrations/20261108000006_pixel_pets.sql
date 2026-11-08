-- Replace the character roster with the ten pets of the Frakassets Free Pets Pack (CC BY 4.0),
-- grouped as in the pack: furry friends, small pets and critters. Profiles that chose a retired
-- character move to the closest new pet, so nobody is left without one.

alter table public.avatars drop constraint if exists avatars_collection_check;

insert into public.avatars (id, name, collection, tagline, personality, palette, attribution, sort_order) values
  ('cat', 'Cat', 'furry', 'Curious and quick', 'Pounces on new patterns and naps between sprints.', '{"body":"#f0913a","accent":"#ffe2b8"}', null, 1),
  ('puppy', 'Puppy', 'furry', 'Loyal study buddy', 'Fetches the next problem before you ask.', '{"body":"#d9963f","accent":"#fbe7c6"}', null, 2),
  ('fox', 'Fox', 'furry', 'Spots the trick', 'Clever and quick to find the shortcut in a question.', '{"body":"#d9582a","accent":"#ffe0cc"}', null, 3),
  ('bunny', 'Bunny', 'small', 'Soft ears, steady pace', 'Patient and consistent — wins by showing up every day.', '{"body":"#f1eef6","accent":"#f7c3d4"}', null, 4),
  ('hamster', 'Hamster', 'small', 'Tiny paws, big focus', 'Runs the focus wheel one pomodoro at a time.', '{"body":"#e8b268","accent":"#fbeed8"}', null, 5),
  ('hedgehog', 'Hedgehog', 'small', 'Sharp on edge cases', 'Small, prickly and never misses an off-by-one.', '{"body":"#7d5a3c","accent":"#efd9bf"}', null, 6),
  ('piglet', 'Piglet', 'small', 'Cheerful and unstoppable', 'Turns every hard problem into a happy little snack.', '{"body":"#f4a9bd","accent":"#fde0e8"}', null, 7),
  ('duckling', 'Duckling', 'critter', 'Ducks in a row', 'An early bird, first to the morning revision queue.', '{"body":"#f6cf3a","accent":"#fff1b0"}', null, 8),
  ('frog', 'Frog', 'critter', 'Leaps between topics', 'Hops from arrays to graphs without fear.', '{"body":"#5fb848","accent":"#e1f4d2"}', null, 9),
  ('turtle', 'Turtle', 'critter', 'Slow and steady', 'Never rushes, never drops a streak.', '{"body":"#4f9d4a","accent":"#dcefc9"}', null, 10)
on conflict (id) do update set name = excluded.name, collection = excluded.collection, tagline = excluded.tagline,
  personality = excluded.personality, palette = excluded.palette, attribution = excluded.attribution, sort_order = excluded.sort_order;

update public.profiles set avatar_id = case avatar_id
    when 'elephant' then 'turtle'
    when 'pig' then 'piglet'
    when 'hamster_white' then 'hamster'
    when 'hamster_brown' then 'hamster'
    when 'gojo' then 'fox'
    when 'yuji' then 'puppy'
    when 'ichigo' then 'hedgehog'
    when 'helly' then 'duckling'
  end
  where avatar_id in ('elephant', 'pig', 'hamster_white', 'hamster_brown', 'gojo', 'yuji', 'ichigo', 'helly');

delete from public.avatars where id in ('elephant', 'pig', 'hamster_white', 'hamster_brown', 'gojo', 'yuji', 'ichigo', 'helly');

alter table public.avatars add constraint avatars_collection_check check (collection in ('furry', 'small', 'critter'));
