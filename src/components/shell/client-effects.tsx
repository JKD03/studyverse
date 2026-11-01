"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/** Keeps the document's theme/motion attributes in sync with saved preferences. */
export function ThemeSync({ theme, reducedMotion }: { theme: "light" | "dark"; reducedMotion: boolean }) {
  useEffect(() => {
    const d = document.documentElement;
    d.dataset.theme = theme;
    if (reducedMotion) d.dataset.motion = "reduced";
    else delete d.dataset.motion;
    try {
      localStorage.setItem("sv-theme", theme);
      localStorage.setItem("sv-motion", reducedMotion ? "reduced" : "full");
    } catch {
      // Storage can be unavailable (private mode); attributes are already applied.
    }
  }, [theme, reducedMotion]);
  return null;
}

/**
 * Refreshes server-rendered data when the partner earns XP or progresses.
 * Realtime is an enhancement only — every page is correct on a normal reload.
 */
export function PartnerLiveRefresh({ partnerId }: { partnerId: string | null }) {
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!partnerId) return;
    const supabase = createClient();
    const refresh = () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => router.refresh(), 1200);
    };
    const channel = supabase
      .channel(`partner-${partnerId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "xp_events", filter: `user_id=eq.${partnerId}` }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "topic_progress", filter: `user_id=eq.${partnerId}` }, refresh)
      .subscribe();
    return () => {
      if (timer.current) clearTimeout(timer.current);
      void supabase.removeChannel(channel);
    };
  }, [partnerId, router]);
  return null;
}
