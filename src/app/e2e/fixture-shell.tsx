// Browser-test fixtures (sample data, no database). Every /e2e page 404s unless E2E_FIXTURES=1.
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/app-shell";
import { signOut } from "@/app/actions/activity";
import { DEFAULT_PET, type PetPrefs } from "@/lib/theme";

/** Checked per request (never baked in at build time): fixtures exist only when E2E_FIXTURES=1. */
export async function assertFixturesEnabled() {
  await connection();
  if (process.env.E2E_FIXTURES !== "1") notFound();
}

export function FixtureShell({ children, pet = DEFAULT_PET }: { children: ReactNode; pet?: PetPrefs }) {
  return (
    <AppShell signOut={signOut} notices={[{ id: "due", text: "5 revisions are due", href: "/revision", tone: "you" }]}
      profile={{ name: "Sample learner", avatarId: "hamster_white", accessory: null, tint: null, level: 7, levelPct: 46, xp: 1240, reducedMotion: false, pet }}>
      <p role="note" className="mb-5 rounded-xl bg-butter-100 px-3 py-2 text-footnote font-bold text-butter-700">Test fixture: sample data, not a real account.</p>
      {children}
    </AppShell>
  );
}
