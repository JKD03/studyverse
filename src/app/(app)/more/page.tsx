import Link from "next/link";
import { NAV } from "@/components/shell/nav";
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
            <h2 className="mb-2 text-xs font-extrabold uppercase tracking-[0.16em] text-muted">{g.group}</h2>
            <ul className="overflow-hidden rounded-2xl border border-line bg-surface">
              {g.items.map(({ href, label, icon: Icon }) => (
                <li key={href} className="border-b border-line last:border-0">
                  <Link href={href} className="flex items-center gap-3 px-4 py-3 font-semibold text-ink hover:bg-surface-2">
                    <Icon className="size-5 text-pink-500" aria-hidden /> {label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <form action={signOut} className="mt-8">
        <button type="submit" className="w-full rounded-2xl border border-line bg-surface px-4 py-3 font-bold text-coral-500">Sign out</button>
      </form>
    </>
  );
}
