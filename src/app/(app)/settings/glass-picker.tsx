"use client";

import { useEffect, useState, type ReactNode } from "react";
import { GlassSegmentedControl } from "@/components/ui/glass";
import { applyDeviceMotion, deviceWantsFullMotion } from "@/lib/motion";
import { applyGlass, type GlassMode } from "@/lib/theme";

/** Tracks a media query once mounted (false on the server). */
function useMedia(query: string) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const q = matchMedia(query);
    const sync = () => setOn(q.matches);
    sync();
    q.addEventListener("change", sync);
    return () => q.removeEventListener("change", sync);
  }, [query]);
  return on;
}

/**
 * How see-through and how lively the interface is on this device. Automatic follows the device's own
 * transparency and animation settings (Windows and macOS have both), which is why these are
 * remembered per device and not on the profile.
 */
export function GlassPicker() {
  const [glass, setGlass] = useState<GlassMode>("auto");
  const [motion, setMotion] = useState<"auto" | "full">("auto");
  const osSolid = useMedia("(prefers-reduced-transparency: reduce)");
  const osStill = useMedia("(prefers-reduced-motion: reduce)");
  useEffect(() => {
    // The boot script has already applied the remembered choices; mirror them once mounted.
    const applied = document.documentElement.dataset.glass;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the applied attributes once
    if (applied === "full" || applied === "solid") setGlass(applied);
    if (deviceWantsFullMotion()) setMotion("full");
  }, []);
  return (
    <div className="mt-5 space-y-5 border-t border-line pt-5" data-testid="glass-picker">
      <Row title="Glass" hint={glass === "auto" && osSolid
        ? "Transparency is turned off in this device's settings, so Automatic shows solid surfaces. Choose Clear to see the glass anyway."
        : "Automatic follows this device's transparency setting. Saved on this device only."}>
        <GlassSegmentedControl label="Glass" value={glass} onChange={(m) => { setGlass(m); applyGlass(m); }}
          options={[{ value: "auto", label: "Automatic" }, { value: "full", label: "Clear" }, { value: "solid", label: "Solid" }]} />
      </Row>
      <Row title="Motion" hint={motion === "auto" && osStill
        ? "Animations are turned off in this device's settings, so Automatic keeps things still. Choose Always on to see them anyway."
        : "Automatic follows this device's animation setting. “Reduce motion” in your profile still turns everything off."}>
        <GlassSegmentedControl label="Motion" value={motion} onChange={(m) => { applyDeviceMotion(m === "full"); setMotion(m); }}
          options={[{ value: "auto", label: "Automatic" }, { value: "full", label: "Always on" }]} />
      </Row>
    </div>
  );
}

function Row({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div className="min-w-0 max-w-md">
        <p className="text-sm font-semibold text-ink">{title}</p>
        <p className="text-footnote text-muted">{hint}</p>
      </div>
      <div className="w-full max-w-xs">{children}</div>
    </div>
  );
}
