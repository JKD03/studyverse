import Link from "next/link";
import clsx from "clsx";
import type { ComponentProps, ReactNode } from "react";
import type { LearningState } from "@/lib/types";
import { STATE_LABEL } from "@/lib/format";

export const cn = clsx;

// ---------------------------------------------------------------------------
// Buttons
// ---------------------------------------------------------------------------
type Variant = "primary" | "secondary" | "ghost" | "soft" | "danger";
type Size = "sm" | "md" | "lg";

const variantClass: Record<Variant, string> = {
  primary: "bg-ink text-bg hover:bg-ink-soft shadow-soft",
  secondary: "bg-surface text-ink border border-line-strong hover:border-lav-300 hover:bg-surface-2",
  soft: "bg-pink-100 text-pink-700 hover:bg-pink-200 dark:bg-pink-700/25 dark:text-pink-200",
  ghost: "text-ink-soft hover:bg-surface-2 hover:text-ink",
  danger: "bg-coral-100 text-coral-500 hover:bg-coral-500 hover:text-white",
};
const sizeClass: Record<Size, string> = {
  sm: "h-8 px-3 text-sm gap-1.5",
  md: "h-10 px-4 text-[0.95rem] gap-2",
  lg: "h-12 px-6 text-base gap-2.5",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra?: string) {
  return cn(
    "inline-flex items-center justify-center rounded-full font-semibold transition-all duration-150 select-none",
    "active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 whitespace-nowrap",
    variantClass[variant], sizeClass[size], extra,
  );
}

export function Button({ variant, size, className, ...props }: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button type="button" className={buttonClass(variant, size, className)} {...props} />;
}

export function ButtonLink({ variant, size, className, ...props }: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

// ---------------------------------------------------------------------------
// Surfaces
// ---------------------------------------------------------------------------
export function Card({ className, as: As = "section", ...props }: Omit<ComponentProps<"section">, "ref"> & { as?: "section" | "div" | "article" }) {
  return <As className={cn("rounded-[var(--radius-card)] border border-line bg-surface p-5 shadow-soft", className)} {...props} />;
}

export function CardTitle({ children, action, icon, className }: { children: ReactNode; action?: ReactNode; icon?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-4 flex items-center justify-between gap-3", className)}>
      <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
        {icon && <span className="text-pink-500">{icon}</span>}
        {children}
      </h2>
      {action}
    </div>
  );
}

export function PageHeader({ title, subtitle, eyebrow, actions }: { title: ReactNode; subtitle?: ReactNode; eyebrow?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-xs font-bold uppercase tracking-[0.14em] text-pink-500">{eyebrow}</p>}
        <h1 className="font-display text-[1.9rem] font-semibold leading-tight text-ink sm:text-[2.2rem]">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

// ---------------------------------------------------------------------------
// Badges
// ---------------------------------------------------------------------------
type Tone = "neutral" | "pink" | "lav" | "sky" | "mint" | "butter" | "coral";
const toneClass: Record<Tone, string> = {
  neutral: "bg-surface-2 text-ink-soft border-line",
  pink: "bg-pink-100 text-pink-700 border-pink-200 dark:bg-pink-700/20 dark:text-pink-200 dark:border-pink-700/40",
  lav: "bg-lav-100 text-lav-700 border-lav-200 dark:bg-lav-700/25 dark:text-lav-200 dark:border-lav-700/40",
  sky: "bg-sky-100 text-sky-700 border-sky-300/60 dark:bg-sky-700/25 dark:text-sky-100 dark:border-sky-700/40",
  mint: "bg-mint-100 text-mint-700 border-mint-300/60 dark:bg-mint-700/25 dark:text-mint-100 dark:border-mint-700/40",
  butter: "bg-butter-100 text-butter-700 border-butter-300/70 dark:bg-butter-700/25 dark:text-butter-100 dark:border-butter-700/40",
  coral: "bg-coral-100 text-coral-500 border-coral-100 dark:bg-coral-500/20 dark:text-coral-100",
};

export function Badge({ tone = "neutral", className, children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold", toneClass[tone], className)}>
      {children}
    </span>
  );
}

const stateTone: Record<LearningState, Tone> = {
  not_started: "neutral", learning: "sky", practicing: "lav", completed: "mint", mastered: "butter",
};

export function StateBadge({ state, className }: { state: LearningState; className?: string }) {
  return <Badge tone={stateTone[state]} className={className}>{state === "mastered" ? "★ " : ""}{STATE_LABEL[state]}</Badge>;
}

const diffTone = { easy: "mint", medium: "butter", hard: "coral" } as const;
export function DifficultyBadge({ difficulty }: { difficulty: "easy" | "medium" | "hard" }) {
  return <Badge tone={diffTone[difficulty]} className="capitalize">{difficulty}</Badge>;
}

// ---------------------------------------------------------------------------
// Progress
// ---------------------------------------------------------------------------
export function ProgressBar({ value, max = 100, tone = "pink", label, className, size = "md" }: {
  value: number; max?: number; tone?: "pink" | "lav" | "mint" | "sky" | "butter"; label?: string; className?: string; size?: "sm" | "md";
}) {
  const pctValue = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const fill = { pink: "bg-pink-300", lav: "bg-lav-300", mint: "bg-mint-300", sky: "bg-sky-300", butter: "bg-butter-300" }[tone];
  return (
    <div
      className={cn("w-full overflow-hidden rounded-full bg-surface-2 ring-1 ring-line ring-inset", size === "sm" ? "h-1.5" : "h-2.5", className)}
      role="progressbar" aria-valuenow={Math.round(pctValue)} aria-valuemin={0} aria-valuemax={100} aria-label={label}
    >
      <div className={cn("h-full rounded-full transition-[width] duration-700", fill)} style={{ width: `${pctValue}%` }} />
    </div>
  );
}

export function ProgressRing({ value, size = 64, stroke = 7, color = "var(--color-pink-300)", children, label }: {
  value: number; size?: number; stroke?: number; color?: string; children?: ReactNode; label?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.min(100, Math.max(0, value));
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={label ?? `${Math.round(v)}%`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--sv-border)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c - (v / 100) * c} className="transition-[stroke-dashoffset] duration-700" />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Misc
// ---------------------------------------------------------------------------
export function EmptyState({ icon, title, children, action }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line-strong bg-surface-2/60 px-6 py-10 text-center">
      {icon && <div className="mb-1 grid size-12 place-items-center rounded-full bg-pink-100 text-pink-500 dark:bg-pink-700/20">{icon}</div>}
      <p className="font-display text-lg font-semibold text-ink">{title}</p>
      {children && <div className="max-w-md text-sm text-muted">{children}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Stat({ label, value, hint, icon }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-surface-2/70 p-3.5">
      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted">{icon}{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold text-ink">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function LinkTabs({ tabs, active }: { tabs: { href: string; label: string; count?: number }[]; active: string }) {
  return (
    <nav aria-label="Sections" className="-mx-1 mb-6 flex gap-1 overflow-x-auto pb-1">
      {tabs.map((t) => {
        const isActive = t.href === active;
        return (
          <Link key={t.href} href={t.href} aria-current={isActive ? "page" : undefined}
            className={cn("shrink-0 rounded-full px-4 py-2 text-sm font-bold transition-colors",
              isActive ? "bg-ink text-bg" : "text-ink-soft hover:bg-surface-2")}>
            {t.label}{t.count !== undefined && <span className="ml-1.5 opacity-60">{t.count}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export function Field({ label, hint, children, htmlFor }: { label: string; hint?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <label className="block" htmlFor={htmlFor}>
      <span className="mb-1.5 block text-sm font-bold text-ink">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export const inputClass =
  "w-full rounded-xl border border-line-strong bg-surface px-3.5 py-2.5 text-ink placeholder:text-muted/70 focus:border-lav-300 focus:outline-none focus:ring-2 focus:ring-lav-200 dark:focus:ring-lav-700/40";
