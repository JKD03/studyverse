"use client";
// Fixture wrapper: saves locally (the real page saves to the profile through a server action).
import { useEffect, useState } from "react";
import { ThemePicker } from "@/app/(app)/settings/theme-picker";
import { normalizeTheme, type ThemeId } from "@/lib/theme";

export function ThemeFixture() {
  const [saved, setSaved] = useState<ThemeId | null>(null);
  // The boot script has already applied the remembered theme; start the picker from it.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- read the applied theme once mounted
  useEffect(() => setSaved(normalizeTheme(document.documentElement.dataset.theme)), []);
  if (!saved) return <div className="h-40 animate-pulse rounded-[var(--radius-card)] bg-surface-2" />;
  return <ThemePicker value={saved} save={async () => ({ ok: true })} />;
}
