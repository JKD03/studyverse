import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "../..");

// Minimal stand-in for the pieces of Supabase the migrations depend on:
// the anon/authenticated roles, auth.users, and auth.uid() reading JWT claims.
const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  grant usage on schema public to anon, authenticated, service_role;
  create schema auth;
  grant usage on schema auth to anon, authenticated;
  create table auth.users (
    id uuid primary key,
    email text,
    raw_user_meta_data jsonb default '{}'::jsonb
  );
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claims', true)::json ->> 'sub', '')::uuid
  $$;
  grant execute on function auth.uid() to anon, authenticated;
`;

export type TestDb = Awaited<ReturnType<typeof createTestDb>>;

/**
 * A fresh database with every migration applied, then the full seed or the small fixture. With
 * `before`, only migrations named before it run and nothing is seeded; `migrateRest()` applies the
 * remaining ones (for testing a migration against data shaped by the earlier schema).
 */
export async function createTestDb(options: { seed?: "fixture" | "full" | "none"; before?: string } = {}) {
  const db = new PGlite();
  await db.exec(SUPABASE_STUB);
  const migrationsDir = path.join(root, "supabase/migrations");
  const files = readdirSync(migrationsDir).filter((f) => f.endsWith(".sql")).sort();
  const pending = options.before ? files.filter((f) => f >= options.before!) : [];
  for (const file of files.filter((f) => !pending.includes(f))) {
    await db.exec(readFileSync(path.join(migrationsDir, file), "utf8"));
  }
  async function migrateRest() {
    for (const file of pending.splice(0)) await db.exec(readFileSync(path.join(migrationsDir, file), "utf8"));
  }
  if (options.seed === "none" || options.before) {
    // Nothing seeded: the caller sets up the data it needs.
  } else if (options.seed === "full") {
    const seed = path.join(root, "supabase/seed.sql");
    if (!existsSync(seed)) throw new Error("Run `npm run seed:generate` first");
    await db.exec(readFileSync(seed, "utf8"));
  } else {
    await db.exec(readFileSync(path.join(__dirname, "fixture.sql"), "utf8"));
  }

  async function admin<T = Record<string, unknown>>(sql: string, params: unknown[] = []) {
    await db.exec(`reset role; select set_config('request.jwt.claims', '', false);`);
    return (await db.query<T>(sql, params)).rows;
  }

  /** Run a query as an authenticated end user (RLS enforced). */
  async function as<T = Record<string, unknown>>(userId: string | null, sql: string, params: unknown[] = []) {
    await db.exec(`reset role;`);
    await db.query(`select set_config('request.jwt.claims', $1, false)`, [
      userId ? JSON.stringify({ sub: userId, role: "authenticated" }) : "",
    ]);
    await db.exec(userId ? `set role authenticated;` : `set role anon;`);
    try {
      return (await db.query<T>(sql, params)).rows;
    } finally {
      await db.exec(`reset role;`);
    }
  }

  async function createUser(id: string, name: string) {
    await admin(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`, [
      id,
      `${name.toLowerCase()}@example.test`,
      JSON.stringify({ full_name: name }),
    ]);
  }

  async function rpc<T = unknown>(userId: string, fn: string, args: Record<string, unknown> = {}) {
    const keys = Object.keys(args);
    const sql = `select public.${fn}(${keys.map((k, i) => `${k} => $${i + 1}`).join(", ")}) as result`;
    const rows = await as<{ result: T }>(userId, sql, keys.map((k) => args[k]));
    return rows[0].result;
  }

  return { db, admin, as, rpc, createUser, migrateRest };
}

export const USERS = {
  ana: "00000000-0000-4000-8000-00000000000a",
  ben: "00000000-0000-4000-8000-00000000000b",
  cy: "00000000-0000-4000-8000-00000000000c",
} as const;

/** Create Ana and Ben in a shared group and Cy on her own. */
export async function pairUp(t: TestDb) {
  await t.createUser(USERS.ana, "Ana");
  await t.createUser(USERS.ben, "Ben");
  await t.createUser(USERS.cy, "Cy");
  await t.rpc(USERS.ana, "create_group", { p_name: "Ana & Ben" });
  const invite = await t.rpc<{ token: string }>(USERS.ana, "create_invitation");
  await t.rpc(USERS.ben, "accept_invitation", { p_token: invite.token });
  return invite.token;
}
