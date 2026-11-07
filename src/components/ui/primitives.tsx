import Link from "next/link";
import clsx from "clsx";
import type { ComponentProps, ReactNode } from "react";
import type { LearningState } from "@/lib/types";
import { STATE_LABEL } from "@/lib/format";

export const cn = clsx;

// ---------------------------------------------------------------------------
// Buttons
// ---------------------------------------------------------------------------
type Variant = "primary" | "secondary" | "ghost" | "soft" | "glass" | "danger";
type Size = "sm" | "md" | "lg";

const variantClass: Record<Variant, string> = {
  // Charcoal with a faint top highlight: the one strong action on a screen.
  primary: "bg-ink text-bg shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(42_38_48/0.18),0_6px_16px_-8px_rgb(42_38_48/0.45)] hover:bg-ink-soft",
  secondary: "bg-surface text-ink border border-line-strong shadow-[0_1px_2px_rgb(60_40_70/0.05)] hover:border-secondary-300 hover:bg-surface-2",
  soft: "bg-primary-100 text-primary-700 hover:bg-primary-200 dark:bg-primary-700/25 dark:text-primary-200",
  // For controls floating over scenes and imagery.
  glass: "glass-chip text-ink hover:bg-white/70 dark:hover:bg-white/10",
  ghost: "text-ink-soft hover:bg-ink/[0.05] hover:text-ink dark:hover:bg-white/8",
  danger: "bg-coral-100 text-coral-500 hover:bg-coral-500 hover:text-white",
};
const sizeClass: Record<Size, string> = {
  sm: "h-8 px-3 text-sm gap-1.5 pointer-coarse:h-10",
  md: "h-10 px-4 text-[0.95rem] gap-2 pointer-coarse:h-11",
  lg: "h-12 px-6 text-base gap-2.5",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra?: string) {
  return cn(
    "inline-flex items-center justify-center rounded-full font-semibold select-none touch-manipulation cursor-pointer",
    "transition-[transform,background-color,border-color,color,box-shadow] duration-(--dur-fast) ease-out",
    "active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 aria-busy:disabled:opacity-85 whitespace-nowrap",
    variantClass[variant], sizeClass[size], extra,
  );
}

/** `pending` shows a spinner and blocks repeat presses while an action runs. */
export function Button({ variant, size, className, pending, children, disabled, ...props }: ComponentProps<"button"> & { variant?: Variant; size?: Size; pending?: boolean }) {
  return (
    <button type="button" className={buttonClass(variant, size, className)} disabled={disabled || pending} aria-busy={pending || undefined} {...props}>
      {pending && <span aria-hidden className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" />}
      {children}
    </button>
  );
}

export function ButtonLink({ variant, size, className, ...props }: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

// ---------------------------------------------------------------------------
// Surfaces
// ---------------------------------------------------------------------------
export function Card({ className, as: As = "section", ...props }: Omit<ComponentProps<"section">, "ref"> & { as?: "section" | "div" | "article" }) {
  return <As className={cn("rounded-[var(--radius-card)] border border-line/80 bg-surface p-5 shadow-soft sm:p-6", className)} {...props} />;
}

export function CardTitle({ children, action, icon, className }: { children: ReactNode; action?: ReactNode; icon?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-4 flex items-center justify-between gap-3", className)}>
      <h2 className="flex items-center gap-2 font-display text-title-3 font-semibold text-ink">
        {icon && <span className="text-primary-500">{icon}</span>}
        {children}
      </h2>
      {action}
    </div>
  );
}

export function PageHeader({ title, subtitle, eyebrow, actions }: { title: ReactNode; subtitle?: ReactNode; eyebrow?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1.5 text-footnote font-bold text-primary-500">{eyebrow}</p>}
        <h1 className="text-balance font-display text-title-1 font-semibold text-ink sm:text-display">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-pretty text-ink-soft">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

// ---------------------------------------------------------------------------
// Badges
// ---------------------------------------------------------------------------
type Tone = "neutral" | "primary" | "secondary" | "sky" | "mint" | "butter" | "coral";
const toneClass: Record<Tone, string> = {
  neutral: "bg-surface-2 text-ink-soft border-line",
  primary: "bg-primary-100 text-primary-700 border-primary-200 dark:bg-primary-700/20 dark:text-primary-200 dark:border-primary-700/40",
  secondary: "bg-secondary-100 text-secondary-700 border-secondary-200 dark:bg-secondary-700/25 dark:text-secondary-200 dark:border-secondary-700/40",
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
  not_started: "neutral", learning: "sky", practicing: "secondary", completed: "mint", mastered: "butter",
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
export function ProgressBar({ value, max = 100, tone = "primary", label, className, size = "md" }: {
  value: number; max?: number; tone?: "primary" | "secondary" | "mint" | "sky" | "butter"; label?: string; className?: string; size?: "sm" | "md";
}) {
  const pctValue = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const fill = { primary: "bg-primary-500", secondary: "bg-secondary-300", mint: "bg-mint-300", sky: "bg-sky-300", butter: "bg-butter-300" }[tone];
  return (
    <div
      className={cn("w-full overflow-hidden rounded-full bg-surface-2 ring-1 ring-line ring-inset", size === "sm" ? "h-1.5" : "h-2.5", className)}
      role="progressbar" aria-valuenow={Math.round(pctValue)} aria-valuemin={0} aria-valuemax={100} aria-label={label}
    >
      {/* scaleX instead of width: animates on the compositor and never reflows. The bar only ever
          shows the real value; the motion just eases from the previous one. */}
      <div className={cn("h-full w-full origin-left rounded-full transition-transform duration-(--dur-progress) ease-out-strong", fill)} style={{ transform: `scaleX(${pctValue / 100})` }} />
    </div>
  );
}

export function ProgressRing({ value, size = 64, stroke = 7, color = "var(--color-primary-300)", children, label }: {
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
/** An empty screen is an invitation to act: say what goes here and offer the first step. */
export function EmptyState({ icon, title, children, action, className }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center gap-2 rounded-[var(--radius-card)] bg-surface-2/70 px-6 py-10 text-center ring-1 ring-line ring-inset", className)}>
      {icon && <div className="mb-1 grid size-12 place-items-center rounded-2xl bg-surface text-primary-500 shadow-soft [&>svg]:size-5">{icon}</div>}
      <p className="font-display text-title-3 font-semibold text-ink">{title}</p>
      {children && <div className="max-w-md text-pretty text-callout text-muted">{children}</div>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

/** Placeholder block shaped like the content that's loading. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("skeleton", className)} />;
}

export function Stat({ label, value, hint, icon }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-surface-2/70 p-3.5">
      <p className="flex items-center gap-1.5 text-sm font-bold text-muted">{icon}{label}</p>
      <p className="mt-1 font-display text-title-2 font-semibold text-ink">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

/** Label, control, then either the error (announced) or the hint. Errors sit next to the field they describe. */
export function Field({ label, hint, error, children, htmlFor }: { label: string; hint?: string; error?: string | null; children: ReactNode; htmlFor?: string }) {
  return (
    <label className="block" htmlFor={htmlFor}>
      <span className="mb-1.5 block text-sm font-bold text-ink">{label}</span>
      {children}
      {error
        ? <span role="alert" className="mt-1.5 block text-footnote font-semibold text-coral-500">{error}</span>
        : hint && <span className="mt-1.5 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export const inputClass = cn(
  "w-full rounded-xl border border-line-strong bg-surface px-3.5 py-2.5 text-ink shadow-[inset_0_1px_2px_rgb(60_40_70/0.04)] placeholder:text-muted/70",
  "transition-[border-color,box-shadow] duration-(--dur-fast) focus:border-secondary-300 focus:outline-none focus:ring-4 focus:ring-secondary-200/70 dark:focus:ring-secondary-700/40",
  "aria-invalid:border-coral-500 aria-invalid:focus:ring-coral-100 disabled:cursor-not-allowed disabled:opacity-60",
);

export const selectClass = cn(
  "rounded-xl border border-line-strong bg-surface px-3 py-2 text-sm font-semibold text-ink shadow-[0_1px_2px_rgb(60_40_70/0.04)]",
  "transition-[border-color,box-shadow] duration-(--dur-fast) hover:border-secondary-300 focus:border-secondary-300 focus:outline-none focus:ring-4 focus:ring-secondary-200/70 pointer-coarse:py-2.5",
);
