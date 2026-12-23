import { prefersReducedMotion } from "@/lib/motion";

/**
 * Surface tension for a sliding drop: it stretches along its travel and settles back. Runs on the
 * drop's inner layer, so it never fights the transform that positions it.
 */
export function squish(el: HTMLElement | null, axis: "x" | "y" = "x") {
  if (!el || prefersReducedMotion()) return;
  const mid = axis === "x" ? "scale(1.1, 0.88)" : "scale(0.97, 1.14)";
  el.animate([{ transform: "none" }, { transform: mid, offset: 0.35 }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(0.3, 0.7, 0.3, 1)" });
}
