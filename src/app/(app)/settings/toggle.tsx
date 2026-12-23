"use client";

/** Labelled switch built on a real checkbox, so it works with keyboard, touch and screen readers. */
export function Toggle({ label, hint, checked, onChange, disabled }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-2.5">
      <span><span className="block text-sm font-semibold">{label}</span><span className="block text-xs text-muted">{hint}</span></span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} disabled={disabled} className="peer sr-only" />
        <span className="well h-7 w-14 rounded-full transition-colors duration-(--dur-base) peer-checked:bg-primary-500 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring" />
        <span className="absolute left-[3px] top-[3px] h-[22px] w-8 rounded-full bg-white shadow-[inset_0_-3px_5px_-3px_rgb(var(--shade)/0.18),0_1px_2px_rgb(0_0_0/0.12),0_3px_8px_-2px_rgb(0_0_0/0.22)] transition-transform duration-(--spring-dur) ease-spring peer-checked:translate-x-[18px] peer-active:scale-[1.12]" />
      </span>
    </label>
  );
}
