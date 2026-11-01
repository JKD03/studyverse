"use client";

import { useState } from "react";
import { Button } from "@/components/ui/primitives";

export function HintReveal({ hint }: { hint: string }) {
  const [shown, setShown] = useState(false);
  return shown ? (
    <p className="rounded-xl bg-butter-100/70 p-3 text-sm text-ink-soft dark:bg-butter-700/20">{hint}</p>
  ) : (
    <Button variant="secondary" size="sm" onClick={() => setShown(true)}>Reveal hint</Button>
  );
}
