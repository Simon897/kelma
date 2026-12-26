import type { Lang } from "@/lib/i18n";

/** Prototype wording (Maltese not yet approved): it moves to lib/i18n when the user has read it. */
const TEXT = {
  mt: { title: "Kemm-il kelma Maltija taf?", tag: "50 kelma, xi wħud ivvintati.", back: "Xi kliem li ma kontx taf jerġa' jidher.", known: (n: string) => `Taf madwar ${n} kelma` }, // REVIEW
  en: { title: "How many Maltese words do you know?", tag: "50 words, some of them invented.", back: "Some words you missed come back.", known: (n: string) => `You know about ${n} words` },
};

/**
 * The word test's one line under the day's games, where "New in the dictionary" was (the user, 2026-12-26: one thing
 * in, one thing out). It isn't a daily game, so it stands apart from them. `n`: the reader's number, once they have one.
 */
export function WordTestLine({ lang, n }: { lang: Lang; n?: string }) {
  const d = TEXT[lang];
  return (
    <p className="mt-6 text-balance text-center text-base sm:mt-8">
      <span className="block font-medium text-ink-soft">{n ? d.back : d.tag}</span>
      <span className="inline-flex min-h-11 items-center text-lg font-bold text-book sm:text-xl">
        <span className="underline decoration-2 underline-offset-4">{n ? d.known(n) : d.title}</span>
        <span aria-hidden className="ml-1.5">
          →
        </span>
      </span>
    </p>
  );
}
