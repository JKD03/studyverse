import Link from "next/link";
import { CharacterSvg } from "@/components/characters/character-svg";
import { ButtonLink } from "@/components/ui/primitives";
import { avatars } from "../../../content";
import { MeetGallery } from "./meet-gallery";

export const metadata = { title: "Meet the characters" };

export default function MeetPage() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Link href="/" className="flex items-center gap-2">
          <CharacterSvg id="bunny" size={34} title="Studyverse" />
          <span className="font-display text-title-3 font-semibold">Studyverse</span>
        </Link>
        <ButtonLink href="/login" variant="secondary" size="sm">Sign in</ButtonLink>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-5 pb-16">
        <h1 className="font-display text-4xl font-semibold leading-tight sm:text-5xl">Meet your study companions</h1>
        <p className="mt-2 max-w-2xl text-ink-soft">
          Ten characters, each with their own habits. Pick one and try a reaction. Once you sign in, yours reacts to real progress.
        </p>
        <div className="mt-8">
          <MeetGallery avatars={avatars.map((a) => ({ ...a, attribution: a.attribution ?? null }))} />
        </div>
      </main>
    </div>
  );
}
