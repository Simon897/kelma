"use client";

import type { Lang } from "@/lib/i18n";
import { ContactEmail } from "./ContactEmail";
import { TextPage } from "./TextPage";

/**
 * What the site keeps and counts (/privatezza, /en/privacy), approved by the user in both languages on
 * 2026-12-26. Keep it true when that changes: visits (VisitorCount.tsx), finished games (lib/analytics.ts), missed
 * searches (lib/missed-searches.ts), refused guesses (lib/rejected-words.ts), the suggestion box (SuggestBox.tsx) the voice (lib/listen.ts)
 * and the translation (lib/translate.ts).
 */
const TEXT: Record<Lang, { title: string; body: string[]; ask: string }> = {
  mt: {
    title: "Privatezza",
    body: [
      "Is-sit ma jużax cookies. Il-logħob, ir-riżultati u l-kliem li żżomm jibqgħu fil-browser tiegħek.",
      "Iż-żjarat u r-riżultati tal-logħob jingħaddu mingħajr ma jinżamm min int.",
      "It-tfittxijiet li ma jsibu xejn, it-tentattivi li logħba ma taċċettax u dak li tibgħat fil-kaxxa tas-suġġerimenti jinżammu biex intejjeb is-sit.",
      "Meta tagħfas Isma' fuq kitba tiegħek, din tgħaddi minn Cloudflare għand Microsoft, li tagħmel il-ħoss. Il-ħoss jinżamm sa 90 jum biex jerġa' jintuża, mingħajr il-kitba u mingħajr ma jinżamm min talbu.", // approved 2026-12-31
      "Meta tiftaħ kitba tiegħek fil-paġna \"Aqra u isma' bil-Malti\", din tgħaddi minn Cloudflare għand Google, li jittraduċiha bl-Ingliż. Jien ma nżommx il-kitba u lanqas it-traduzzjoni.", // approved 2026-12-31
      "Kumpaniji oħra jħaddmu s-sit u jieħdu ħsieb dan l-għadd u l-messaġġi għalija. Bħal f’kull sit, jirċievu l-indirizz IP tiegħek.",
    ],
    ask: "Għandek mistoqsija? Ibgħatli email:",
  },
  en: {
    title: "Privacy",
    body: [
      "The site uses no cookies. Your games, streaks and saved words stay in your own browser.",
      "Visits and game results are counted without recording who you are.",
      "Searches that find nothing, guesses a game refuses and what you send in the suggestion box are kept, to improve the site.",
      "When you press Listen on a text of yours, it goes through Cloudflare to Microsoft, which makes the sound. The sound is saved for up to 90 days so that it can be reused, without the text or who asked for it.",
      "When you open a text of yours in \"Read and hear Maltese\", it goes through Cloudflare to Google, which translates it into English. I keep neither the text nor the translation.",
      "Other companies host the site and handle these counts and messages for me. Like any website, they receive your IP address.",
    ],
    ask: "Questions? Email me:",
  },
};

export function PrivacyPage({ lang }: { lang: Lang }) {
  const { title, body, ask } = TEXT[lang];
  return (
    <TextPage lang={lang} page="privacy">
      <h1 className="display-caps page-title">{title}</h1>
      <div className="space-y-4 leading-relaxed">
        {body.map((p) => (
          <p key={p}>{p}</p>
        ))}
        {/* Google's own words, which its rules ask for beside the use of its translations */}
        <p lang="en" className="text-sm">
          The translations come from Google Translate, through the{" "}
          <a href="https://cloud.google.com/translate" className="underline underline-offset-2">
            Cloud Translation API
          </a>
          . THIS SERVICE MAY CONTAIN TRANSLATIONS POWERED BY GOOGLE. GOOGLE DISCLAIMS ALL WARRANTIES RELATED TO THE TRANSLATIONS, EXPRESS OR
          IMPLIED, INCLUDING ANY WARRANTIES OF ACCURACY, RELIABILITY, AND ANY IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR
          PURPOSE AND NONINFRINGEMENT.
        </p>
        <p>
          {ask} <ContactEmail className="font-bold text-sea-deep underline underline-offset-2 hover:text-ink" />
        </p>
      </div>
    </TextPage>
  );
}
