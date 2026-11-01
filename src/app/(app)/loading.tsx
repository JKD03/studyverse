export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="space-y-5">
      <div className="skeleton h-10 w-72" />
      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="skeleton h-56" />
        <div className="skeleton h-56" />
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        <div className="skeleton h-40" /><div className="skeleton h-40" /><div className="skeleton h-40" />
      </div>
    </div>
  );
}
