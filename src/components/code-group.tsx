"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { LANG_DISPLAY, type CodeBlock } from "@/lib/markdown-chunks";
import { cn } from "./ui/primitives";

export function CodeGroup({ blocks, preferred }: { blocks: CodeBlock[]; preferred?: string }) {
  const initial = Math.max(0, blocks.findIndex((b) => b.lang === preferred));
  const [active, setActive] = useState(initial);
  const [copied, setCopied] = useState(false);
  const block = blocks[active] ?? blocks[0];
  const tabbed = blocks.length > 1;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(block.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard may be unavailable (permissions); copying is optional.
    }
  };

  return (
    <figure className="my-5 overflow-hidden rounded-2xl border border-line bg-[#2a2330] text-[#f6eef4] shadow-soft">
      <div data-chrome="" className="flex items-center justify-between gap-2 border-b border-white/10 bg-white/[0.03] px-2 py-1.5">
        <div role={tabbed ? "tablist" : undefined} className="flex gap-1 overflow-x-auto">
          {blocks.map((b, i) => (
            tabbed ? (
              <button key={b.lang + i} type="button" role="tab" aria-selected={i === active} onClick={() => setActive(i)}
                className={cn("rounded-lg px-2.5 py-1 text-xs font-bold transition-colors",
                  i === active ? "bg-white/15 text-white" : "text-white/60 hover:text-white")}>
                {LANG_DISPLAY[b.lang] ?? b.lang}
              </button>
            ) : (
              <span key={b.lang} className="px-2.5 py-1 text-xs font-bold text-white/60">{LANG_DISPLAY[b.lang] ?? b.lang}</span>
            )
          ))}
        </div>
        <button type="button" onClick={copy} className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Copy code">
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        </button>
      </div>
      <pre data-lang={block.lang} className="overflow-x-auto p-4 text-[0.84rem] leading-relaxed"><code className="font-mono">{block.code}</code></pre>
    </figure>
  );
}
