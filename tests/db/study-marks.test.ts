import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb, pairUp, USERS, type TestDb } from "./harness";

const { ana, ben, cy } = USERS;

describe("study marks (highlights and saved videos)", () => {
  let t: TestDb;
  beforeEach(async () => {
    t = await createTestDb();
    await pairUp(t);
    await t.admin(`insert into public.learning_resources (id, topic_id, kind, title, url, instructor, platform, description, sort_order)
      values ('arrays-video', 'arrays', 'video', 'Arrays in 10 minutes', 'https://example.com/v', 'Someone', 'YouTube', '', 1)`);
  });

  it("lets you save highlights and videos for yourself", async () => {
    await t.as(ana, `insert into public.study_marks (topic_id, kind, quote, prefix, suffix, start_offset, color, note)
      values ('arrays', 'highlight', 'contiguous memory', 'stored in ', ', so indexing', 12, 'pink', 'why O(1) access')`);
    await t.as(ana, `insert into public.study_marks (topic_id, kind, resource_id, timestamp_seconds, note)
      values ('arrays', 'video', 'arrays-video', 125, 'great diagram')`);
    const mine = await t.as<{ kind: string; color: string; user_id: string }>(ana, `select kind, color, user_id from public.study_marks order by kind`);
    expect(mine.map((m) => m.kind)).toEqual(["highlight", "video"]);
    expect(mine.every((m) => m.user_id === ana)).toBe(true);
    const [{ updated }] = await t.as<{ updated: string }>(ana, `update public.study_marks set note = 'edited' where kind = 'video' returning note as updated`);
    expect(updated).toBe("edited");
  });

  it("keeps a highlight's formatting as Markdown, within a size limit", async () => {
    const [{ quote_md }] = await t.as<{ quote_md: string }>(ana, `insert into public.study_marks (topic_id, kind, quote, quote_md)
      values ('arrays', 'highlight', 'sorted array', 'a **sorted array**') returning quote_md`);
    expect(quote_md).toBe("a **sorted array**");
    await expect(t.as(ana, `insert into public.study_marks (topic_id, kind, quote, quote_md) values ('arrays', 'highlight', 'x', repeat('x', 8001))`)).rejects.toThrow();
  });

  it("keeps marks private, even from your partner", async () => {
    await t.as(ana, `insert into public.study_marks (topic_id, kind, quote) values ('arrays', 'highlight', 'secret')`);
    expect(await t.as(ben, `select * from public.study_marks`)).toHaveLength(0);
    expect(await t.as(cy, `select * from public.study_marks`)).toHaveLength(0);
    expect(await t.as(ben, `update public.study_marks set note = 'x' returning id`)).toHaveLength(0);
    expect(await t.as(ben, `delete from public.study_marks returning id`)).toHaveLength(0);
    expect(await t.as(null, `select * from public.study_marks`).catch(() => [])).toHaveLength(0);
  });

  it("refuses marks written for someone else or malformed ones", async () => {
    await expect(t.as(ben, `insert into public.study_marks (user_id, topic_id, kind, quote) values ($1, 'arrays', 'highlight', 'x')`, [ana])).rejects.toThrow();
    await expect(t.as(ana, `insert into public.study_marks (topic_id, kind) values ('arrays', 'highlight')`)).rejects.toThrow();
    await expect(t.as(ana, `insert into public.study_marks (topic_id, kind, quote) values ('arrays', 'video', 'no resource')`)).rejects.toThrow();
    await expect(t.as(ana, `insert into public.study_marks (topic_id, kind, quote, color) values ('arrays', 'highlight', 'x', 'red')`)).rejects.toThrow();
  });
});
