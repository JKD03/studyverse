"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CharacterDef } from "@/lib/characters";
import type { AvatarController } from "@/lib/avatars/controller";
import { PART_NAMES, SPECS, frame, type PartName } from "@/lib/avatars/rig2d";
import { subscribeTick } from "@/lib/avatars/ticker";
import { REST_POSE, type Pose } from "@/lib/avatars/types";
import { CharacterArt, type Bind } from "./sprites";

export interface Placement { x: number; y: number; s: number }

const placeTransform = ({ x, y, s }: Placement) =>
  `translate(${Math.round((x - 100 * s) * 10) / 10} ${Math.round((y - 190 * s) * 10) / 10}) scale(${Math.round(s * 1000) / 1000})`;

/**
 * An animated character inside a parent <svg>. The controller's pose is applied to the SVG parts
 * on the shared animation loop by writing attributes directly, so React never re-renders per frame.
 */
export function Avatar2D({ c, ctrl, place, active, reduced, accessory }: {
  c: CharacterDef;
  ctrl: AvatarController;
  /** Maps the controller's position (pose.x / pose.z) to SVG coordinates and scale. */
  place: (p: Pose) => Placement;
  /** False while off-screen or hidden: the loop unsubscribes. */
  active: boolean;
  reduced: boolean;
  accessory?: string | null;
}) {
  const spec = SPECS[c.species];
  const wrap = useRef<SVGGElement>(null);
  // One stable ref callback per part, created once; React calls them at commit time.
  const [rig] = useState(() => {
    const els = new Map<PartName, SVGGElement>();
    const refs = new Map(PART_NAMES.map((n) => [n, (el: SVGGElement | null) => { if (el) els.set(n, el); else els.delete(n); }] as const));
    const bind: Bind = (n) => refs.get(n);
    return { els, bind };
  });
  const initial = useMemo(() => frame(REST_POSE, spec, 0), [spec]);
  const [start] = useState(() => placeTransform(place(ctrl.pose)));

  useEffect(() => {
    if (!active) return;
    const followers = wrap.current?.querySelectorAll("[data-follow=head]") ?? [];
    let acc = 0;
    return subscribeTick((dt, time) => {
      acc += dt;
      // Reduced motion: poses still change (reactions, studying, napping) but at a calm 10 fps.
      if (reduced && acc < 0.1) return;
      ctrl.update(acc);
      acc = 0;
      const f = frame(ctrl.pose, spec, reduced ? 0 : time);
      for (const [name, el] of rig.els) {
        const tf = f.tf[name];
        if (tf !== undefined) el.setAttribute("transform", tf);
        const op = f.op[name];
        if (op !== undefined) el.setAttribute("opacity", String(Math.round(op * 100) / 100));
      }
      followers.forEach((el) => el.setAttribute("transform", f.tf.head ?? ""));
      wrap.current?.setAttribute("transform", placeTransform(place(ctrl.pose)));
    });
  }, [active, reduced, ctrl, spec, place, rig]);

  return (
    <g ref={wrap} transform={start}>
      <ellipse cx="100" cy="191" rx={c.species === "hamster" ? 50 : 42} ry="7" fill="#3a2a40" opacity="0.13" />
      <CharacterArt c={c} f={initial} bind={rig.bind} accessory={accessory} />
    </g>
  );
}
