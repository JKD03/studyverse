import Link from "next/link";
import { CharacterSvg } from "@/components/characters/character-svg";
import { buttonClass } from "@/components/ui/primitives";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-6 text-center">
      <CharacterSvg id="cat" size={120} mood="idle" />
      <h1 className="mt-4 font-display text-title-1 font-semibold">We couldn&apos;t find that page</h1>
      <p className="mt-2 text-ink-soft">It may have moved, or the link might be mistyped.</p>
      <Link href="/dashboard" className={`${buttonClass("primary")} mt-6`}>Go to dashboard</Link>
    </main>
  );
}
