import type { Lang } from "@/lib/i18n";
import { asset } from "@/lib/site";

/** Prototype wording (Maltese not yet approved): it moves to lib/i18n when the user has read it. */
const TEXT = {
  mt: { title: "Kemm-il kelma Maltija taf?", tag: "50 kelma, xi wħud ivvintati. Liema taf?", play: "Ibda", again: "Rawnd qasir", known: "kelma taf, bejn wieħed u ieħor", back: "Xi kliem li ma kontx taf jerġa' jidher.", line: "Kemm minnhom taf?" },
  en: { title: "How many Maltese words do you know?", tag: "50 words, some of them invented. Which do you know?", play: "Start", again: "Short round", known: "words you know, roughly", back: "Some words you missed come back.", line: "How many do you know?" },
};
const Book = ({ className }: { className: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- static export, no image optimiser
  <img src={asset("/media/word-test-book.webp")} alt="" width={730} height={418} draggable={false} className={`h-auto select-none ${className}`} />
);
const button = "btn-block relative inline-flex min-h-12 w-full items-center justify-center rounded-tile border-2 border-ink bg-book px-4 text-limestone-50 hover:bg-book-deep sm:w-auto sm:min-w-44";
const card = "stone relative mx-4 rounded-tile border-2 border-t-[6px] border-ink/60 border-t-book bg-limestone-50 shadow-block";

/** Above the day's games. `n`: the reader's number, once they have one; the card is then smaller. */
export function WordTestCard({ lang, n }: { lang: Lang; n?: string }) {
  const d = TEXT[lang];
  return (
    <section aria-labelledby="word-test" className="mx-auto mb-7 w-full max-w-[25rem] sm:mb-9 sm:max-w-[54rem]">
      {n ? (
        <div className={`${card} flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6 sm:py-4`}>
          <p className="display-caps whitespace-nowrap text-[2.6rem] leading-none sm:text-6xl">
            {Array.from(n).map((c, i) => (
              <span key={i} className="flat-letter text-book">
                {c}
              </span>
            ))}
          </p>
          <div className="min-w-0 flex-1 basis-32">
            <h2 id="word-test" className="text-balance text-base font-bold leading-tight sm:text-xl">
              {d.known}
            </h2>
            <p className="mt-1 text-base font-medium text-ink-soft max-sm:hidden">{d.back}</p>
          </div>
          <span className={button}>
            <span className="button-caps text-[1.0625rem] leading-none">{d.again}</span>
          </span>
        </div>
      ) : (
        <div className={`${card} px-4 pb-4 pt-3 text-center sm:grid sm:grid-cols-[17rem_1fr] sm:items-center sm:gap-8 sm:px-8 sm:py-5 sm:text-left`}>
          <Book className="mx-auto w-52 sm:w-full" />
          <div>
            <h2 id="word-test" className="mt-2 text-balance text-2xl font-extrabold leading-[1.05] sm:mt-0 sm:text-4xl">
              {d.title}
            </h2>
            <p className="mb-3 mt-1.5 text-balance text-base font-medium leading-snug sm:mb-4 sm:mt-2 sm:text-lg">{d.tag}</p>
            <span className={button}>
              <span className="button-caps text-[1.0625rem] leading-none">{d.play}</span>
            </span>
          </div>
        </div>
      )}
    </section>
  );
}

/** The other idea: a question under the dictionary's own line about its size. */
export function WordTestLine({ lang }: { lang: Lang }) {
  return (
    <span className="mx-auto mt-2 flex min-h-14 w-fit items-center gap-3 rounded-tile border-2 border-ink bg-limestone-50 py-1 pl-2 pr-4 text-lg font-bold shadow-block-sm">
      <Book className="w-20" />
      {TEXT[lang].line} →
    </span>
  );
}
