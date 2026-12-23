"use client";

import { useEffect, useId, useRef, useState } from "react";

/**
 * Real refraction for floating glass: content passing behind the rim bends inwards, like the
 * bevelled edge of a lens. Drop it inside any .glass* element; it measures that element, builds a
 * displacement map of the same size and hands the filter over through --lens (see globals.css).
 *
 * The map encodes direction as colour: red runs left to right, blue top to bottom, and a blurred
 * neutral core leaves the middle undistorted. Only Chromium can run an SVG filter on a backdrop,
 * so other browsers keep the plain blur. Use it on a few small bars, not on cards: the filter
 * re-runs whenever something moves behind it.
 */
export function LiquidLens({ bezel = 14, strength = 44 }: {
  /** How far in from the edge the bending reaches, in px. */
  bezel?: number;
  /** Displacement scale: content at the very edge is sampled strength / 2 px further in. */
  strength?: number;
}) {
  const id = `lens${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const svg = useRef<SVGSVGElement>(null);
  const [box, setBox] = useState<{ w: number; h: number; r: number } | null>(null);

  useEffect(() => {
    const host = svg.current?.parentElement;
    if (!host || !("userAgentData" in navigator)) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const measure = () => {
      const w = Math.round(host.offsetWidth), h = Math.round(host.offsetHeight);
      if (!w || !h) return; // hidden at this breakpoint
      const r = Math.min(parseFloat(getComputedStyle(host).borderTopLeftRadius) || 0, w / 2, h / 2);
      setBox((b) => (b && b.w === w && b.h === h && b.r === r ? b : { w, h, r }));
    };
    // Rebuilding the map is wasteful mid-transition, so wait for the size to settle.
    const ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(measure, 80); });
    ro.observe(host);
    return () => {
      clearTimeout(timer);
      ro.disconnect();
      host.style.removeProperty("--lens");
      delete host.dataset.lens;
    };
  }, []);

  useEffect(() => {
    const host = svg.current?.parentElement;
    if (!host || !box) return;
    host.style.setProperty("--lens", `url(#${id})`);
    host.toggleAttribute("data-lens", true);
  }, [box, id]);

  return (
    <svg ref={svg} aria-hidden width="0" height="0" className="pointer-events-none absolute">
      {box && (
        <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feImage href={mapFor(box, bezel)} x="0" y="0" width={box.w} height={box.h} preserveAspectRatio="none" result="map" />
          <feDisplacementMap in="SourceGraphic" in2="map" scale={strength} xChannelSelector="R" yChannelSelector="B" />
        </filter>
      )}
    </svg>
  );
}

function mapFor({ w, h, r }: { w: number; h: number; r: number }, bezel: number) {
  const inset = bezel * 0.6;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs>
<linearGradient id="x"><stop offset="0" stop-color="#f00"/><stop offset="1" stop-color="#000"/></linearGradient>
<linearGradient id="y" x2="0" y2="1"><stop offset="0" stop-color="#00f"/><stop offset="1" stop-color="#000"/></linearGradient>
<filter id="b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${bezel * 0.45}"/></filter>
</defs>
<rect width="${w}" height="${h}" fill="url(#x)"/>
<rect width="${w}" height="${h}" fill="url(#y)" style="mix-blend-mode:screen"/>
<rect x="${inset}" y="${inset}" width="${Math.max(0, w - inset * 2)}" height="${Math.max(0, h - inset * 2)}" rx="${Math.max(0, r - inset)}" fill="#800080" filter="url(#b)"/>
</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
