import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { NAV } from "@/components/shell/nav-items";
import { PageHeader } from "@/components/ui/primitives";
import { signOut } from "@/app/actions/activity";

export const metadata = { title: "More" };

export default function MorePage() {
  return (
    <>
      <PageHeader title="Everything" subtitle="All of Studyverse in one place." />
      <div className="grid gap-6 sm:grid-cols-2">
        {NAV.map((g) => (
          <section key={g.group}>
            <h2 className="mb-2 text-sm font-bold text-muted">{g.group}</h2>
            <ul className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface shadow-soft">
              {g.items.map(({ href, label, icon: Icon }) => (
                <li key={href} className="border-b border-line last:border-0">
                  <Link href={href} className="flex min-h-12 items-center gap-3 px-4 py-3 font-semibold text-ink transition-colors hover:bg-surface-2 active:bg-surface-2">
                    <span className="grid size-8 place-items-center rounded-lg bg-primary-50 text-primary-500 dark:bg-primary-700/20"><Icon className="size-[18px]" aria-hidden /></span>
                    <span className="flex-1">{label}</span>
                    <ChevronRight className="size-4 text-muted" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <form action={signOut} className="mt-8">
        <button type="submit" className="min-h-12 w-full rounded-[var(--radius-card)] border border-line bg-surface px-4 py-3 font-bold text-coral-500 transition-[background-color,transform] duration-(--dur-fast) hover:bg-coral-100 active:scale-[0.98]">Sign out</button>
      </form>
    </>
  );
}
