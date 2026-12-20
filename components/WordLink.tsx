import type { ReactNode } from "react";
import type { BookWord } from "@/lib/game-links";
import { wordHref } from "@/lib/word-href";

/**
 * A game word (or its whole row) linking to the word's page in the Dizzjunarju, when it has one
 * (`to` from lib/game-links.ts's bookWord; null: not linked, shown the same without the link). A plain <a>:
 * word pages are built without Next's navigation files, so next/link would fetch files that aren't there.
 * Rows are at least 44px tall, as touch targets, linked or not (so nothing moves when a link appears).
 */
export function WordLink({ to, className = "", children }: { to: BookWord | null; className?: string; children: ReactNode }) {
  if (to === null) return <div className={`min-h-11 ${className}`}>{children}</div>;
  return (
    <a href={wordHref(...to)} className={`group min-h-11 rounded-tile hover:bg-limestone-200 ${className}`}>
      {children}
    </a>
  );
}

/** The underline that marks a linked word in a list; it darkens when its row is hovered. */
export const linkedWord = "underline decoration-ink/30 underline-offset-[3px] group-hover:decoration-ink";
