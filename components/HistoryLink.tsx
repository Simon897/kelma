import Link from "next/link";
import { t, type Lang } from "@/lib/i18n";
import { href } from "@/lib/routes";
import { ArrowIcon, CalendarIcon } from "./Icons";

/** The way into the game history, at the foot of each game's stats (and Kobba's finish). Chosen 2026-12-13. */
export function HistoryLink({ lang }: { lang: Lang }) {
  const d = t(lang);
  return (
    <Link
      href={href("history", lang)}
      className="flex min-h-12 items-center gap-3 rounded-tile border-2 border-ink/20 px-3 font-bold hover:border-ink"
    >
      <CalendarIcon className="size-5 shrink-0" />
      <span className="flex-1">{d.historyTitle}</span>
      <ArrowIcon className="size-4 shrink-0" />
    </Link>
  );
}
