"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { deviceWantsFullMotion } from "@/lib/motion";
import { applyTheme, type ThemeId } from "@/lib/theme";

/** Keeps the document's theme/motion attributes in sync with saved preferences. */
export function ThemeSync({ theme, reducedMotion }: { theme: ThemeId; reducedMotion: boolean }) {
  useEffect(() => {
    const d = document.documentElement;
    applyTheme(theme);
    if (reducedMotion) d.dataset.motion = "reduced";
    else if (deviceWantsFullMotion()) d.dataset.motion = "full";
    else delete d.dataset.motion;
    try {
      localStorage.setItem("sv-motion", reducedMotion ? "reduced" : "full");
    } catch {
      // Storage can be unavailable (private mode); attributes are already applied.
    }
  }, [theme, reducedMotion]);
  return null;
}

/**
 * Refreshes server-rendered data when the partner earns XP, progresses or logs study time.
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
      .on("postgres_changes", { event: "*", schema: "public", table: "study_sessions", filter: `user_id=eq.${partnerId}` }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "study_time_entries", filter: `user_id=eq.${partnerId}` }, refresh)
      .subscribe();
    return () => {
      if (timer.current) clearTimeout(timer.current);
      void supabase.removeChannel(channel);
    };
  }, [partnerId, router]);
  return null;
}
