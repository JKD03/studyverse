"use client";

import { useEffect, useState } from "react";
import type { PetAnim, PetSide } from "@/lib/pet-sprites";
import { sheetUrl } from "./pet-sprite";

const loaded = new Set<string>();

/**
 * What to draw while a pet's sheet is still downloading: its small portrait, so it never shows up
 * blank. Spread the result over PetSprite's props; it's empty once the sheet is ready. Pass
 * `skip` when the pet is still anyway, and the sheet isn't fetched at all.
 */
export function useSheet(id: string, small: boolean, skip: boolean): { still?: true; anim?: PetAnim; side?: PetSide } {
  const url = sheetUrl(id, small ? "small" : "full");
  const [ready, setReady] = useState<string | null>(null);
  useEffect(() => {
    if (skip || ready === url) return;
    let live = true;
    const done = () => { loaded.add(url); if (live) setReady(url); };
    const img = new Image();
    img.src = url;
    // If it can't be decoded ahead of time, let the page try to draw it anyway.
    if (loaded.has(url)) done(); else img.decode().then(done, done);
    return () => { live = false; };
  }, [url, skip, ready]);
  return skip || ready === url ? {} : { still: true, anim: "idle", side: "South" };
}
