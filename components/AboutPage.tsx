"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { Lang } from "@/lib/i18n";
import { href, type PageKey } from "@/lib/routes";
import { BY_SA_URL, FREQUENCY_WORDS_URL, GABRA_URL, LICENCE_URL, WIKTIONARY_URL, WORD_TOTAL, WORDNET_URL } from "@/lib/site";
import { ContactEmail } from "./ContactEmail";
import { TextPage } from "./TextPage";

/**
 * The about page, in Maltese (/about) and English (/en/about): where the dictionary comes from, what it can't
 * do, a line on each game, "About me", written by the user, and the credits. The user approved the text in both
 * languages on 2026-12-26, and asked for nothing that needn't be said and no detail of the methods. The text is
 * prose with links in it, so it lives here rather than in lib/i18n. Privacy has its own page (PrivacyPage.tsx).
 */

const linkClass = "font-bold text-sea-deep underline underline-offset-2 hover:text-ink";

function Email() {
  return <ContactEmail className={linkClass} />;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t-2 border-ink/80 pt-6">
      <h2 className="display-caps text-2xl">{title}</h2>
      <div className="mt-3 space-y-3 leading-relaxed">{children}</div>
    </section>
  );
}

/** One game: its name (a link to it) and what you do in it, in a line; each game has its own help page. */
function Game({ name, page, lang, children }: { name: string; page: PageKey; lang: Lang; children: ReactNode }) {
  return (
    <li>
      <Link href={href(page, lang)} lang="mt" className={linkClass}>
        {name}
      </Link>
      : {children}
    </li>
  );
}

/** The credits the licences ask for, as small print: name, link, licence, and that changes were made. */
function Credits({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2 border-t-2 border-ink/80 pt-6 text-base leading-relaxed text-ink-soft">
      <h2 className="font-bold text-ink">{title}</h2>
      {children}
    </section>
  );
}

/** A Maltese word inside the text. */
const w = (word: string) => (
  <i lang="mt" className="font-semibold">
    {word}
  </i>
);

const NYT = {
  wordle: "https://www.nytimes.com/games/wordle/index.html",
  connections: "https://www.nytimes.com/games/connections",
  nyt: "https://www.nytimes.com/international/",
};

function English() {
  const lang = "en";
  return (
    <>
      <div className="space-y-4">
        <h1 className="display-caps text-4xl">About</h1>
        <p className="leading-relaxed">
          Kelmtejn is a free Maltese–English dictionary of over {WORD_TOTAL} words, with four daily word games in
          Maltese. Its name means &ldquo;a couple of words&rdquo;, as in {w("ngħidu kelmtejn")}. There is
          nothing to sign up for.
        </p>
      </div>

      <Section title="The dictionary">
        <p>
          The{" "}
          <Link href={href("dizzjunarju", lang)} lang="mt" className={linkClass}>
            Dizzjunarju
          </Link>{" "}
          is based on{" "}
          <a href={GABRA_URL} className={linkClass}>
            Ġabra
          </a>
          , the University of Malta&rsquo;s open lexicon of Maltese. About half of the meanings come from Ġabra, and
          some of those have been corrected or reworded. The rest were written for Kelmtejn with the help of AI and
          may contain mistakes. If you spot one, please tell me.
        </p>
        <p>
          Words are marked from everyday to rare, mostly by how often they appear in written Maltese. So a word you
          hear at home may be marked as rare.
        </p>
      </Section>

      <Section title="What to keep in mind">
        <ul className="list-disc space-y-3 pl-5">
          <li>
            <strong>It isn&rsquo;t complete.</strong> Words are still missing, mostly rare and old ones. Names of people and places are left out on purpose.
          </li>
          <li>
            <strong>It isn&rsquo;t an official source.</strong> Kelmtejn is the work of one person, not an institution, so it can contain mistakes. For anything important, check a published dictionary.
          </li>
          <li>
            <strong>Not every verb has a table,</strong> and some forms are worked out from similar verbs.
          </li>
          <li>
            <strong>Related words are suggestions,</strong> not exact synonyms.
          </li>
          <li>
            <strong>The voice is a computer&rsquo;s,</strong> and it sometimes says a word wrong.
          </li>
        </ul>
        <p>
          Found a mistake or a missing word? Tell me in the box under the book, or by email: <Email />
        </p>
      </Section>

      <Section title="The games">
        <p>Every word in the games is in the dictionary.</p>
        <ul className="space-y-2">
          <Game name="Kelma" page="kelma" lang={lang}>
            Find the five-letter word in six guesses.
          </Game>
          <Game name="Sellum" page="sellum" lang={lang}>
            Go from one word to another in four steps, one letter at a time.
          </Game>
          <Game name="Għerq" page="gherq" lang={lang}>
            Find the family of words that grows from one root.
          </Game>
          <Game name="Kobba" page="fil" lang={lang}>
            A word search on a theme, where every letter belongs to a word.
          </Game>
        </ul>
      </Section>

      <Section title="About me">
        {/* Written by the user (2026-12-11); only typos and grammar were touched. */}
        <p>
          Greetings, and thank you for reading this! My name is Simon, I&rsquo;m 25, and over the last few years I
          have been bringing artificial intelligence into my daily life, always looking for new ways it can be used
          safely and ethically, not just in my own personal and professional life but in the wider local community
          too.
        </p>
        <p>
          I had plenty of reasons for wanting to build this website. Firstly, I work as a digital marketer, focused
          on the technical side of marketing, and more recently I have moved into creating automations and web
          development, with the help of AI tools. The website I work on already receives millions of visits and has
          a complex infrastructure, so I wanted to bridge the knowledge gap by creating something I fully own, to
          better understand what goes into building something from scratch.
        </p>
        <p>
          Secondly, it&rsquo;s simply the language. I grew up in a traditional Maltese household where everyone
          spoke only Maltese, and with my childhood friends I mostly speak Maltese as well. Unfortunately, with
          heavy digital exposure and the nature of my work, I&rsquo;ve come to feel more comfortable speaking
          English than Maltese, which made me want to do something to feel closer to my native language once again.
          One thing that always fascinates me is when my parents, who are in their 60s, casually say a Maltese word
          that neither my sister nor I have ever heard. Whenever that happens, I now look it up in the dictionary to
          see if I have it down&hellip;
        </p>
        <p>
          Lastly, and the main inspiration for this website, is my daily routine. Every morning I wake up and play{" "}
          <a href={NYT.wordle} className={linkClass}>
            Wordle
          </a>{" "}
          and{" "}
          <a href={NYT.connections} className={linkClass}>
            Connections
          </a>{" "}
          by the{" "}
          <a href={NYT.nyt} className={linkClass}>
            New York Times
          </a>
          , so I wanted to try creating a set of Maltese games to play every day. The dictionary came after, as I
          wanted to give the website more to offer.
        </p>
        <p>
          This project is not finished. Once I have feedback, I&rsquo;d like to consult published dictionaries to
          improve its quality, and to commission local artists to redesign the look of the website.
        </p>
        <p>
          Feedback and suggestions are always welcome: <Email />
        </p>
        <p lang="mt" className="display-caps pt-2 text-2xl">
          Grazzi!
        </p>
      </Section>

      <Credits title="Credits">
        <p>
          Words and meanings from{" "}
          <a href={GABRA_URL} className={linkClass}>
            Ġabra
          </a>
          , University of Malta (
          <a href={LICENCE_URL} className={linkClass} rel="license">
            CC BY 4.0
          </a>
          ), with changes.
        </p>
        <p>
          Some verb tables from{" "}
          <a href={WIKTIONARY_URL} className={linkClass}>
            Wiktionary
          </a>
          , with changes, shared under{" "}
          <a href={BY_SA_URL} className={linkClass} rel="license">
            CC BY-SA 4.0
          </a>
          .
        </p>
        <p>
          Related words for English searches use{" "}
          <a href={FREQUENCY_WORDS_URL} className={linkClass}>
            FrequencyWords
          </a>{" "}
          by Hermit Dave (
          <a href={BY_SA_URL} className={linkClass} rel="license">
            CC BY-SA 4.0
          </a>
          ) and{" "}
          <a href={WORDNET_URL} className={linkClass}>
            Open English WordNet
          </a>{" "}
          (
          <a href={LICENCE_URL} className={linkClass} rel="license">
            CC BY 4.0
          </a>
          ). The resulting table is shared under CC BY-SA 4.0.
        </p>
      </Credits>
    </>
  );
}

/* English() above, in Maltese. "Dwari" is Claude's translation of the user's own text, not proofread. */
function Maltese() {
  const lang = "mt";
  return (
    <>
      <div className="space-y-4">
        <h1 className="display-caps text-4xl">Dwar Kelmtejn</h1>
        <p className="leading-relaxed">
          Kelmtejn huwa dizzjunarju Malti–Ingliż b&rsquo;xejn, b&rsquo;aktar minn {WORD_TOTAL} kelma, flimkien ma&rsquo;
          erba&rsquo; logħbiet tal-kliem bil-Malti, kuljum. Ismu ġej minn {w("ngħidu kelmtejn")}. M&rsquo;hemmx għalfejn
          tirreġistra.
        </p>
      </div>

      <Section title="Id-dizzjunarju">
        <p>
          Id-
          <Link href={href("dizzjunarju", lang)} className={linkClass}>
            Dizzjunarju
          </Link>{" "}
          huwa bbażat fuq{" "}
          <a href={GABRA_URL} className={linkClass}>
            Ġabra
          </a>
          , il-lessiku miftuħ tal-Malti tal-Università ta&rsquo; Malta. Madwar nofs it-tifsiriet ġejjin minn Ġabra, u xi
          wħud minnhom ġew ikkoreġuti jew miktuba mill-ġdid. Il-bqija nkitbu għal Kelmtejn bl-għajnuna tal-AI u jista&rsquo;
          jkun fihom xi żbalji. Jekk tinnota xi wieħed, jekk jogħġbok għidli.
        </p>
        <p>
          Il-kliem huwa mmarkat minn ta&rsquo; kuljum sa rari, l-aktar skont kemm jidher f&rsquo;testi bil-Malti.
          Għalhekk kelma li tisma&rsquo; d-dar tista&rsquo; tkun immarkata bħala rari.
        </p>
      </Section>

      <Section title="X&rsquo;għandek iżżomm f&rsquo;moħħok">
        <ul className="list-disc space-y-3 pl-5">
          <li>
            <strong>Mhux komplut.</strong> Għad hemm kliem nieqes, l-aktar kliem rari u antik. L-ismijiet ta&rsquo; nies u ta&rsquo; postijiet tħallew barra apposta.
          </li>
          <li>
            <strong>Mhux sors uffiċjali.</strong> Kelmtejn huwa xogħol ta&rsquo; persuna waħda, mhux ta&rsquo; istituzzjoni, u għalhekk jista&rsquo; jkun fih l-iżbalji. Għal xi ħaġa importanti, iċċekkja f&rsquo;dizzjunarju ppubblikat.
          </li>
          <li>
            <strong>Mhux kull verb għandu tabella,</strong> u xi forom huma maħduma fuq il-mudell ta&rsquo; verbi simili.
          </li>
          <li>
            <strong>Il-kliem relatati huma suġġerimenti,</strong> mhux sinonimi eżatti.
          </li>
          <li>
            <strong>Il-leħen huwa ta&rsquo; kompjuter,</strong> u xi drabi jista&rsquo; jgħid kelma ħażin.
          </li>
        </ul>
        <p>
          Sibt żball jew kelma nieqsa? Għidli fil-kaxxa taħt il-ktieb, jew ibgħatli email: <Email />
        </p>
      </Section>

      <Section title="Il-logħob">
        <p>Kull kelma fil-logħob tinsab fid-dizzjunarju.</p>
        <ul className="space-y-2">
          <Game name="Kelma" page="kelma" lang={lang}>
            Sib il-kelma ta&rsquo; ħames ittri f&rsquo;sitt tentattivi.
          </Game>
          <Game name="Sellum" page="sellum" lang={lang}>
            Inżel minn kelma għal oħra f&rsquo;erba&rsquo; tarġiet, ittra waħda kull darba.
          </Game>
          <Game name="Għerq" page="gherq" lang={lang}>
            Sib il-familja ta&rsquo; kliem li tikber minn għerq wieħed.
          </Game>
          <Game name="Kobba" page="fil" lang={lang}>
            Tfittxija tal-kliem fuq tema, fejn kull ittra tagħmel parti minn kelma.
          </Game>
        </ul>
      </Section>

      <Section title="Dwari">
        <p>
          Merħba, u grazzi talli qed taqra dan! Jien jisimni Simon, għandi 25 sena, u f&rsquo;dawn l-aħħar snin
          bdejt indaħħal l-intelliġenza artifiċjali fil-ħajja tiegħi ta&rsquo; kuljum, dejjem infittex modi ġodda
          kif tista&rsquo; tintuża b&rsquo;mod sigur u etiku, mhux biss fil-ħajja personali u professjonali tiegħi
          imma wkoll fil-komunità lokali.
        </p>
        <p>
          Kelli ħafna raġunijiet għaliex ridt nibni dan is-sit. L-ewwel nett, naħdem bħala digital marketer,
          iffukat fuq in-naħa teknika tal-marketing, u dan l-aħħar bdejt noħloq awtomazzjonijiet u nagħmel web
          development, bl-għajnuna ta&rsquo; għodod tal-AI. Is-sit li naħdem fuqu diġà jirċievi miljuni ta&rsquo;
          viżti u għandu infrastruttura kumplessa, u għalhekk ridt nimla dan in-nuqqas fl-għarfien billi noħloq xi
          ħaġa li hija kompletament tiegħi, biex nifhem aħjar x&rsquo;jinvolvi l-bini ta&rsquo; xi ħaġa
          mill-bidu nett.
        </p>
        <p>
          It-tieni, sempliċement il-lingwa. Trabbejt f&rsquo;familja Maltija tradizzjonali fejn kulħadd kien
          jitkellem bil-Malti biss, u mal-ħbieb tat-tfulija għadni nitkellem l-aktar bil-Malti. Sfortunatament,
          bl-espożizzjoni diġitali qawwija u bin-natura tax-xogħol tiegħi, sirt inħossni aktar komdu nitkellem
          bl-Ingliż milli bil-Malti, u dan ġegħelni rrid nagħmel xi ħaġa biex nerġa&rsquo; nħossni eqreb lejn ilsien
          twelidi. Ħaġa li dejjem tiffaxxinani hija meta l-ġenituri tiegħi, li għandhom sittin u xi ħaġa, joħorġu
          b&rsquo;xi kelma Maltija li la jien u lanqas oħti qatt ma smajna. Kull meta jiġri hekk, issa nfittixha
          fid-dizzjunarju biex nara jekk għandix diġà&hellip;
        </p>
        <p>
          Fl-aħħar nett, u l-ispirazzjoni ewlenija għal dan is-sit, hija r-rutina tiegħi ta&rsquo; kuljum. Kull
          filgħodu, malli nqum, nilgħab{" "}
          <a href={NYT.wordle} className={linkClass}>
            Wordle
          </a>{" "}
          u{" "}
          <a href={NYT.connections} className={linkClass}>
            Connections
          </a>{" "}
          tan-
          <a href={NYT.nyt} className={linkClass}>
            New York Times
          </a>
          , u għalhekk ridt nipprova noħloq sett ta&rsquo; logħob bil-Malti li jintlagħab kuljum. L-idea
          tad-dizzjunarju ġiet wara, għax ridt li s-sit ikollu aktar x&rsquo;joffri.
        </p>
        <p>
          Dan il-proġett għadu mhux lest. Ladarba jkolli l-feedback, nixtieq nikkonsulta dizzjunarji ppubblikati
          biex intejjeb il-kwalità tiegħu, u nqabbad artisti lokali biex jiddisinjaw mill-ġdid id-dehra tas-sit.
        </p>
        <p>
          Il-feedback u s-suġġerimenti huma dejjem milqugħa: <Email />
        </p>
        <p className="display-caps pt-2 text-2xl">Grazzi!</p>
      </Section>

      <Credits title="Krediti">
        <p>
          Kliem u tifsiriet minn{" "}
          <a href={GABRA_URL} className={linkClass}>
            Ġabra
          </a>
          , Università ta&rsquo; Malta (
          <a href={LICENCE_URL} className={linkClass} rel="license">
            CC BY 4.0
          </a>
          ), b&rsquo;xi tibdil.
        </p>
        <p>
          Xi tabelli tal-verbi minn{" "}
          <a href={WIKTIONARY_URL} className={linkClass}>
            Wiktionary
          </a>
          , b&rsquo;xi tibdil, maqsuma taħt{" "}
          <a href={BY_SA_URL} className={linkClass} rel="license">
            CC BY-SA 4.0
          </a>
          .
        </p>
        <p>
          Il-kliem relatati għat-tfittxijiet bl-Ingliż jużaw{" "}
          <a href={FREQUENCY_WORDS_URL} className={linkClass}>
            FrequencyWords
          </a>{" "}
          ta&rsquo; Hermit Dave (
          <a href={BY_SA_URL} className={linkClass} rel="license">
            CC BY-SA 4.0
          </a>
          ) u{" "}
          <a href={WORDNET_URL} className={linkClass}>
            Open English WordNet
          </a>{" "}
          (
          <a href={LICENCE_URL} className={linkClass} rel="license">
            CC BY 4.0
          </a>
          ). It-tabella li ħarġet minnhom hija maqsuma taħt CC BY-SA 4.0.
        </p>
      </Credits>
    </>
  );
}

export function AboutPage({ lang }: { lang: Lang }) {
  return (
    <TextPage lang={lang} page="about">
      {lang === "mt" ? <Maltese /> : <English />}
    </TextPage>
  );
}
