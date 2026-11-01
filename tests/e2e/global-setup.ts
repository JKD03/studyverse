import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";

/**
 * Creates two throwaway users in a LOCAL Supabase stack and saves signed-in browser states.
 * The service-role key is used only here, only against a local stack, and never reaches the app.
 */
export const STATE_DIR = path.resolve(__dirname, "../../test-results/auth");

export default async function globalSetup() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
  const anon = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service = process.env.E2E_SUPABASE_SERVICE_ROLE_KEY;
  if (!anon || !service) throw new Error("E2E needs NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and E2E_SUPABASE_SERVICE_ROLE_KEY");
  if (!/^https?:\/\/(127\.0\.0\.1|localhost)/.test(url)) throw new Error("Refusing to create E2E users outside a local Supabase stack");

  const admin = createClient(url, service, { auth: { persistSession: false } });
  const baseURL = new URL(process.env.E2E_BASE_URL ?? "http://localhost:3000");
  mkdirSync(STATE_DIR, { recursive: true });
  const stamp = Date.now();

  for (const who of ["ana", "ben", "cy"]) {
    const email = `${who}.${stamp}@e2e.studyverse.test`;
    const password = `E2e-${stamp}-${who}!`;
    const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: who } });
    if (error) throw error;

    const client = createClient(url, anon, { auth: { persistSession: false } });
    const { data, error: signInError } = await client.auth.signInWithPassword({ email, password });
    if (signInError || !data.session) throw signInError ?? new Error("no session");

    // Let @supabase/ssr serialise the session into its cookie format.
    const jar: { name: string; value: string }[] = [];
    const ssr = createServerClient(url, anon, {
      cookies: { getAll: () => [], setAll: (cs) => cs.forEach((c) => jar.push({ name: c.name, value: c.value })) },
    });
    await ssr.auth.setSession({ access_token: data.session.access_token, refresh_token: data.session.refresh_token });

    writeFileSync(path.join(STATE_DIR, `${who}.json`), JSON.stringify({
      cookies: jar.map((c) => ({ ...c, domain: baseURL.hostname, path: "/", httpOnly: false, secure: false, sameSite: "Lax", expires: -1 })),
      origins: [],
    }));
  }
}
