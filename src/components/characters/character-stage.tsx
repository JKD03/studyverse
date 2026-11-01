"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useState, type ReactNode } from "react";
import { CharacterSvg } from "./character-svg";
import type { Mood } from "@/lib/characters";

const Character3D = dynamic(() => import("./character-3d"), { ssr: false, loading: () => null });

function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

class Fallback extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * Shows the 3D character when it's appropriate (WebGL, 3D enabled, motion allowed),
 * otherwise — and while loading, or if anything fails — the 2D illustration.
 */
export function CharacterStage({
  id, enable3d = true, reducedMotion = false, size = 220, mood = "idle", accessory, tint,
}: {
  id: string; enable3d?: boolean; reducedMotion?: boolean; size?: number; mood?: Mood; accessory?: string | null; tint?: string | null;
}) {
  const [use3d, setUse3d] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lowPower = (navigator as Navigator & { deviceMemory?: number }).deviceMemory !== undefined
      && ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) < 3;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- capability detection must run on the client
    setUse3d(enable3d && !reducedMotion && !prefersReduced && !lowPower && webglAvailable());
  }, [enable3d, reducedMotion]);

  const flat = (
    <div className="grid place-items-center" style={{ height: size }}>
      <CharacterSvg id={id} size={size * 0.82} mood={mood} accessory={accessory} tint={tint} animated={!reducedMotion} />
    </div>
  );
  if (!use3d) return flat;
  return (
    <Fallback fallback={flat}>
      <div className="relative" style={{ height: size }}>
        <div className={`absolute inset-0 transition-opacity duration-300 ${ready ? "opacity-0" : "opacity-100"}`} aria-hidden={ready}>{flat}</div>
        <Character3D key={id} id={id} height={size} onReady={() => setReady(true)} />
      </div>
    </Fallback>
  );
}
