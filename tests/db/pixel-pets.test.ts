import { describe, expect, it } from "vitest";
import { createTestDb, USERS } from "./harness";

describe("pixel pets migration", () => {
  it("swaps the roster and moves people off retired characters", async () => {
    const t = await createTestDb({ before: "20261108000006" });
    // The old catalogue: two animals that stay and two characters that are retired.
    await t.admin(`insert into public.avatars (id, name, collection, tagline, personality, sort_order) values
      ('bunny', 'Bunny', 'animal', 'Soft', 'Calm', 1), ('cat', 'Cat', 'animal', 'Curious', 'Playful', 2),
      ('gojo', 'Satoru Gojo', 'popculture', 'Fan', 'Bold', 3), ('hamster_brown', 'Brown Hamster', 'animal', 'Cheeks', 'Hoards', 4)`);
    await t.createUser(USERS.ana, "Ana");
    await t.createUser(USERS.ben, "Ben");
    await t.admin(`update public.profiles set avatar_id = 'gojo' where id = $1`, [USERS.ana]);
    await t.admin(`update public.profiles set avatar_id = 'cat' where id = $1`, [USERS.ben]);

    await t.migrateRest();

    const avatars = await t.admin<{ id: string; collection: string }>(`select id, collection from public.avatars order by sort_order`);
    expect(avatars.map((a) => a.id)).toEqual(["cat", "puppy", "fox", "bunny", "hamster", "hedgehog", "piglet", "duckling", "frog", "turtle"]);
    expect(new Set(avatars.map((a) => a.collection))).toEqual(new Set(["furry", "small", "critter"]));
    const people = await t.admin<{ id: string; avatar_id: string }>(`select id, avatar_id from public.profiles order by display_name`);
    expect(people).toEqual([{ id: USERS.ana, avatar_id: "fox" }, { id: USERS.ben, avatar_id: "cat" }]);
    await expect(t.admin(`insert into public.avatars (id, name, collection, tagline, personality) values ('x', 'X', 'popculture', 't', 'p')`)).rejects.toThrow(/avatars_collection_check/);
  });
});
