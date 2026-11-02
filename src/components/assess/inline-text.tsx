/** Option text with inline `code` only: options are short, so full Markdown (block margins) is overkill. */
export function InlineText({ text }: { text: string }) {
  return (
    <>
      {text.split(/(`[^`]+`)/g).map((part, i) =>
        part.startsWith("`") && part.endsWith("`") && part.length > 1
          ? <code key={i} className="rounded-md border border-line bg-surface-2 px-1 py-0.5 font-mono text-[0.86em]">{part.slice(1, -1)}</code>
          : <span key={i}>{part}</span>)}
    </>
  );
}
