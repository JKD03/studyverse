"use client";

import { useEffect } from "react";
import type { AvatarEvent } from "./types";

const EVENT = "studyverse:avatar";

/** Broadcast a real app event (XP awarded, session finished…) to any avatar on screen. */
export function emitAvatarEvent(event: AvatarEvent) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<AvatarEvent>(EVENT, { detail: event }));
}

// How many 3D stages are listening right now; the floating buddy only appears when none are.
let stages = 0;
export const registerStage = () => { stages++; return () => { stages--; }; };
export const stageCount = () => stages;

export function useAvatarEvents(handler: (event: AvatarEvent) => void) {
  useEffect(() => {
    const listener = (e: Event) => handler((e as CustomEvent<AvatarEvent>).detail);
    window.addEventListener(EVENT, listener);
    return () => window.removeEventListener(EVENT, listener);
  }, [handler]);
}
