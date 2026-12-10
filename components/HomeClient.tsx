"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { Lang } from "@/lib/i18n";
import { href } from "@/lib/routes";
import { KEYS, readJSON } from "@/lib/storage";
import { TickIcon } from "./Icons";

const playBase = "btn-block relative inline-flex min-h-12 items-center justify-center gap-1.5 rounded-tile border-2 border-ink px-2 sm:px-4";
/** Each game's play buttons take its card's rail colour: Għerq soil, Kelma green, Sellum sea, Fil luzzu red. */
export const playButton = {
  gherq: `${playBase} bg-soil text-limestone-50 hover:brightness-90`,
  kelma: `${playBase} bg-tile-correct text-tile-correct-fg hover:brightness-90`,
  sellum: `${playBase} bg-sea text-limestone-50 hover:bg-sea-deep`,
  fil: `${playBase} bg-luzzu text-limestone-50 hover:brightness-90`,
};

/**
 * "Done today" on a play button: a tick badge on its corner, in the tiles' "correct" colour. It sits
 * outside the label, so a long name never has to share the button's width with it.
 */
export function DoneBadge({ label }: { label: string }) {
  return (
    <>
      <span aria-hidden className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full border-2 border-ink bg-tile-correct text-tile-correct-fg">
        <TickIcon className="size-3.5" />
      </span>
      <span className="sr-only">{` (${label})`}</span>
    </>
  );
}

/** Returning visitors who chose the other language land on it. Never on a first visit. */
export function HomeLangRedirect({ lang }: { lang: Lang }) {
  const router = useRouter();
  useEffect(() => {
    const chosen = readJSON<Lang>(KEYS.lang);
    if (chosen && chosen !== lang && (chosen === "mt" || chosen === "en")) router.replace(href("home", chosen));
  }, [lang, router]);
  return null;
}
