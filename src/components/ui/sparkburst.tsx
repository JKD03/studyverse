import { cn } from "./primitives";

const COLORS = ["var(--color-primary-300)", "var(--color-secondary-300)", "var(--color-butter-300)", "var(--color-mint-300)", "var(--color-sky-300)"];

/**
 * A small one-shot burst of sparks around its parent (which must be `relative`). Deterministic
 * spread, CSS-only, ~600ms; hidden entirely under reduced motion. Use for real milestones only.
 */
export function Sparkburst({ count = 12, radius = 34, className }: { count?: number; radius?: number; className?: string }) {
  return (
    <span aria-hidden className={cn("pointer-events-none absolute inset-0 motion-reduce:hidden [[data-motion=reduced]_&]:hidden", className)}>
      {Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2 + (i % 2) * 0.3;
        const r = radius * (0.75 + ((i * 37) % 10) / 25);
        return (
          <span key={i} className="absolute left-1/2 top-1/2 -ml-1 -mt-1 size-2 animate-[spark_640ms_var(--ease-out-strong)_both]"
            style={{
              background: COLORS[i % COLORS.length], borderRadius: i % 3 === 0 ? 2 : 999, animationDelay: `${(i % 4) * 25}ms`,
              ["--dx" as string]: `${Math.round(Math.cos(a) * r)}px`, ["--dy" as string]: `${Math.round(Math.sin(a) * r)}px`,
              ["--rot" as string]: `${(i % 2 ? 1 : -1) * (90 + i * 15)}deg`,
            }} />
        );
      })}
    </span>
  );
}
