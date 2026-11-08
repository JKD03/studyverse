import { cn } from "@/components/ui/primitives";

/** The pets are Frakassets' Free Pets Pack, licensed CC BY 4.0: this credit must stay visible. */
export function PetCredit({ className }: { className?: string }) {
  return (
    <p className={cn("text-xs text-muted", className)}>
      Pet art by{" "}
      <a href="https://frakassets.itch.io/free-pets-pack" target="_blank" rel="noopener noreferrer" className="font-semibold text-ink-soft underline-offset-2 hover:underline">Frakassets</a>
      {" "}(<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">CC BY 4.0</a>).
    </p>
  );
}
