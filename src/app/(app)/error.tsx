"use client";

import { useEffect } from "react";
import Link from "next/link";
import { CharacterSvg } from "@/components/characters/character-svg";
import { Button, buttonClass } from "@/components/ui/primitives";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
      <CharacterSvg id="hamster_brown" size={120} mood="sleepy" />
      <h1 className="mt-4 font-display text-title-1 font-semibold">Something went sideways</h1>
      <p className="mt-2 text-ink-soft">We couldn&apos;t load this page. Your progress is safe — it&apos;s stored on the server.</p>
      {error.digest && <p className="mt-1 text-xs text-muted">Reference: {error.digest}</p>}
      <div className="mt-6 flex gap-2">
        <Button onClick={reset}>Try again</Button>
        <Link href="/dashboard" className={buttonClass("secondary")}>Back to dashboard</Link>
      </div>
    </div>
  );
}
