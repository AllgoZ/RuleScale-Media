import { Info } from "lucide-react";

/** The small print by a price, for example that nothing is shipped. */
export function ProductNote({ children }: { children: string }) {
  return (
    <span className="flex gap-2 text-sm leading-snug text-ink-soft">
      <Info size={16} aria-hidden="true" className="mt-px shrink-0 text-accent-deep" />
      {children}
    </span>
  );
}
