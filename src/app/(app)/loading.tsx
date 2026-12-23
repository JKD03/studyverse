import { Skeleton } from "@/components/ui/primitives";

/** Shaped like a typical page (header, a wide panel, then two columns) so nothing jumps on load. */
export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-10 w-72 max-w-full" />
      </div>
      <Skeleton className="h-64 rounded-[var(--radius-hero)] sm:h-[340px]" />
      <div className="flex gap-2 overflow-hidden">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-11 w-40 shrink-0 rounded-full" />)}
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.45fr_1fr]">
        <Skeleton className="h-60 rounded-[var(--radius-card)]" />
        <Skeleton className="h-60 rounded-[var(--radius-card)]" />
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
