"use client";

import { AllWordsFooter } from "@/components/AllWordsLink";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Lang } from "@/lib/i18n";
import { href, type PageKey } from "@/lib/routes";
import { BY_SA_URL, FREQUENCY_WORDS_URL, GABRA_URL, LICENCE_URL, SITE_NAME, WIKTIONARY_URL, WORD_TOTAL, WORDNET_URL } from "@/lib/site";
import { ContactEmail } from "./ContactEmail";
import { LangToggle } from "./LangToggle";
import { Logo } from "./Logo";

/**
 * The about page, in Maltese (/about) and English (/en/about). The dictionary first (how it was made and
 * why), then a short note on the idea behind each game, then "About me", written by the user. The text is
 * prose with links in it, so it lives here rather than in lib/i18n; the Maltese is Claude's translation,
 * waiting for the user's proofread (2026-12-11). The email is the shared ContactEmail.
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

/** One game: its name (a link to it), in English what the name means, and the idea behind it. */
function Game({ name, page, lang, gloss, children }: { name: string; page: PageKey; lang: Lang; gloss?: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <h3 className="text-lg">
        <Link href={href(page, lang)} lang="mt" className="display-caps text-sea-deep hover:text-ink">
          {name}
        </Link>
        {gloss && <span className="text-base italic"> ({gloss})</span>}
      </h3>
      {children}
    </div>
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
          Maltese. Its name means &ldquo;a couple of words&rdquo;, as in {w("ngħidu kelmtejn")}: a few words a day.
          There is nothing to sign up for: your games and streaks are saved in your own browser.
        </p>
      </div>

      <Section title="The dictionary">
        <p>
          Every game draws on the{" "}
          <Link href={href("dizzjunarju", lang)} lang="mt" className={linkClass}>
            Dizzjunarju
          </Link>
          , so it came first. It starts from{" "}
          <a href={GABRA_URL} className={linkClass}>
            Ġabra
          </a>
          , the University of Malta&rsquo;s open lexicon of Maltese. Ġabra gives most of the words, their meanings in English, their roots and their forms.
        </p>
        <p>
          Ġabra is large and not all of it is meant for readers: it also holds suggestions sent in by the public
          that nobody has checked yet, forms built by rule that nobody actually uses, and names of people and
          places. So the Dizzjunarju takes only entries Ġabra has verified, ranks each word by how common it is,
          from everyday to rare, and leaves out proper nouns and English words. Nothing is guessed: a word called
          archaic is one Ġabra itself marks as archaic.
        </p>
        <p>
          That left gaps, some of them surprising: everyday words like {w("li")}, {w("biex")} and {w("diġà")}{" "}
          were missing. To find them, I counted the words used in Maltese Wikipedia and in the Maltese texts of
          the Leipzig Corpora Collection, and looked for a Maltese word for each of the 10,000 commonest English
          ones. Words that weren&rsquo;t already verified were reviewed by hand before going in, and their
          meanings were written for Kelmtejn, never copied from another dictionary. A few of Ġabra&rsquo;s own
          meanings were also corrected by hand, where they were wrong, unclear or mistyped.
        </p>
        <p>
          Some verbs have a wrong or missing form in Ġabra. For many of them, the table comes from{" "}
          <a href={WIKTIONARY_URL} className={linkClass}>
            Wiktionary
          </a>{" "}
          instead, with one change: an <i>i</i> before a doubled first letter, as Maltese writes it ({w("issegwi")}, not{" "}
          {w("ssegwi")}). Those tables are shared under Wiktionary&rsquo;s licence,{" "}
          <a href={BY_SA_URL} className={linkClass}>
            CC BY-SA 4.0
          </a>
          .
        </p>
        <p>
          Search tries to meet you where you are: it finds a word as you&rsquo;d meet it in a text, so{" "}
          {w("il-kelb")} finds {w("kelb")} and {w("wiċċu")} finds {w("wiċċ")}.
        </p>
        <p>
          You can also search in English, and it understands what you mean, not just the exact words: besides the
          direct matches, it shows related words with a similar meaning. So if you can&rsquo;t remember the exact
          word, describe the idea and look through what comes up. For the 20,000 commonest English words the
          related words are worked out in advance, so they show at once. That list of words comes from{" "}
          <a href={FREQUENCY_WORDS_URL} className={linkClass}>
            FrequencyWords
          </a>{" "}
          by Hermit Dave (
          <a href={BY_SA_URL} className={linkClass}>
            CC BY-SA 4.0
          </a>
          ), kept to the words in{" "}
          <a href={WORDNET_URL} className={linkClass}>
            Open English WordNet
          </a>{" "}
          (CC BY 4.0); the table built from it is shared under CC BY-SA 4.0 too.
        </p>
        <p>
          Tap the speaker beside a word to hear it. The voice is a computer&rsquo;s, not a person&rsquo;s, so if a
          word sounds wrong, please tell me: <Email />
        </p>
        <p>
          The Dizzjunarju has over {WORD_TOTAL} entries today, and it is still not a complete dictionary of Maltese. If a
          word is missing, the box under the book sends it to me.
        </p>
        <p>
          Ġabra&rsquo;s words and meanings are used under the{" "}
          <a href={LICENCE_URL} className={linkClass} rel="license">
            CC BY 4.0
          </a>{" "}
          licence.
        </p>
      </Section>

      <Section title="The games">
        <p>
          Maltese has letters of its own, and the games keep them whole: {w("għ")} and {w("ie")} are written with
          two letters, so they take two tiles. Every word a game shows or accepts is in the dictionary, and you can
          see its meaning when you finish.
        </p>
        <Game name="Kelma" page="kelma" lang={lang} gloss="word">
          <p>
            The daily five-letter word, in six guesses. The answers are everyday words, picked by how often they
            turn up in real Maltese, so the puzzle is about the language you use rather than the words you&rsquo;ve
            never seen.
          </p>
        </Game>
        <Game name="Sellum" page="sellum" lang={lang} gloss="ladder">
          <p>
            Climb from one word to another, one letter at a time, in exactly four steps, and every step has to be a
            real word. It shows how close Maltese words sit to each other: change one letter and you are somewhere
            else entirely.
          </p>
        </Game>
        <Game name="Għerq" page="gherq" lang={lang} gloss="root">
          <p>
            Maltese is a Semitic language: most of its native words grow from a root of three consonants. From
            K-T-B come {w("kiteb")} (to write), {w("ktieb")} (book), {w("kittieb")} (writer) and {w("kitba")}{" "}
            (writing). Each day gives one root and you find its family, with bonus points for the rare ones. It is
            the game about what makes Maltese, Maltese.
          </p>
        </Game>
        <Game name="Kobba" page="fil" lang={lang} gloss="a ball of wool or thread">
          <p>
            A daily word search on a theme, where every letter in the grid belongs to a word. A gentler game for
            learning words in groups: in the kitchen, the winds, the village feast.
          </p>
        </Game>
      </Section>

      <Section title="Privacy">
        <p>
          I count visits (through Cloudflare) and finished games, to see what people use. Game results, guesses a
          game refuses, searches that find nothing and anything you send in the suggestion box go to a Google Sheet
          of mine, so I can add what&rsquo;s missing. I don&rsquo;t see who you are, and the site uses no cookies.
        </p>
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
    </>
  );
}

/* Claude's translation of English() above, for the user to proofread. */
function Maltese() {
  const lang = "mt";
  return (
    <>
      <div className="space-y-4">
        <h1 className="display-caps text-4xl">Dwar Kelmtejn</h1>
        <p className="leading-relaxed">
          Kelmtejn huwa dizzjunarju Malti–Ingliż b&rsquo;xejn, b&rsquo;aktar minn {WORD_TOTAL} kelma, flimkien ma&rsquo;
          erba&rsquo; logħbiet tal-kliem bil-Malti, kuljum. Ismu ġej minn {w("ngħidu kelmtejn")}: ftit kliem kuljum.
          M&rsquo;hemmx għalfejn tirreġistra: il-logħob u r-riżultati tiegħek
          jinżammu fil-browser tiegħek stess.
        </p>
      </div>

      <Section title="Id-dizzjunarju">
        <p>
          Kull logħba tistrieħ fuq id-
          <Link href={href("dizzjunarju", lang)} className={linkClass}>
            Dizzjunarju
          </Link>
          , u għalhekk sar l-ewwel. Huwa bbażat fuq{" "}
          <a href={GABRA_URL} className={linkClass}>
            Ġabra
          </a>
          , il-lessiku miftuħ tal-Malti tal-Università ta&rsquo; Malta. Minn Ġabra ġejjin il-biċċa l-kbira tal-kliem, it-tifsiriet tiegħu bl-Ingliż, l-għeruq u l-forom.
        </p>
        <p>
          Ġabra hija kbira, u mhux kollha saret għall-qarrej: fiha wkoll suġġerimenti mibgħuta mill-pubbliku li
          għadhom ma ġewx iċċekkjati, forom mibnija bir-regola li ħadd ma juża, u ismijiet ta&rsquo; nies u
          ta&rsquo; postijiet. Għalhekk id-Dizzjunarju jieħu biss il-kliem li Ġabra vverifikat, jikklassifika kull
          kelma skont kemm hi komuni, minn ta&rsquo; kuljum sa rari, u jħalli barra l-ismijiet proprji u l-kliem
          Ingliż. Xejn ma ddaħħal bl-addoċċ: kelma titqies arkajka biss meta Ġabra stess timmarkaha hekk.
        </p>
        <p>
          Hekk feġġew xi nuqqasijiet, uħud minnhom sorprendenti: kliem ta&rsquo; kuljum bħal {w("li")},{" "}
          {w("biex")} u {w("diġà")} ma kienx hemm. Biex insibhom, għoddejt il-kliem użat fil-Wikipedija bil-Malti u
          fit-testi Maltin tal-Leipzig Corpora Collection, u fittixt kelma Maltija għal kull waħda mill-10,000 kelma
          Ingliża l-aktar komuni. Il-kliem li ma kienx diġà vverifikat ġie rivedut b&rsquo;idejja qabel daħal, u
          t-tifsiriet tiegħu nkitbu apposta għal Kelmtejn, qatt ma ġew ikkupjati minn dizzjunarju ieħor. Xi
          tifsiriet ta&rsquo; Ġabra stess ġew ikkoreġuti b&rsquo;idejja wkoll, fejn kienu żbaljati, mhux ċari jew
          miktuba ħażin.
        </p>
        <p>
          {/* REVIEW: this paragraph, for a native speaker */}
          Xi verbi f&rsquo;Ġabra għandhom forma żbaljata jew nieqsa. Għal ħafna minnhom, it-tabella ġejja mill-
          <a href={WIKTIONARY_URL} className={linkClass}>
            Wiktionary
          </a>{" "}
          bl-Ingliż, b&rsquo;bidla waħda: <i>i</i> qabel konsonanti doppja fil-bidu, kif tinkiteb bil-Malti ({w("issegwi")},
          mhux {w("ssegwi")}). Dawk it-tabelli huma maqsuma taħt l-istess liċenzja,{" "}
          <a href={BY_SA_URL} className={linkClass}>
            CC BY-SA 4.0
          </a>
          .
        </p>
        <p>
          It-tfittxija tagħraf il-kliem kif jidher f&rsquo;test: {w("il-kelb")} isib {w("kelb")}, u {w("wiċċu")}{" "}
          isib {w("wiċċ")}.
        </p>
        <p>
          Tista&rsquo; tfittex ukoll bl-Ingliż, u t-tfittxija tifhem x&rsquo;għandek f&rsquo;moħħok, mhux biss
          il-kliem eżatt: barra mir-riżultati diretti, turik ukoll kliem relatati b&rsquo;tifsira simili. Allura jekk
          ma tiftakarx il-kelma eżatta, iddeskrivi l-idea u ara x&rsquo;joħroġ.{" "}
          {/* REVIEW: the sentences below, for a native speaker */}
          Għall-20,000 kelma Ingliża l-aktar komuni, il-kliem relatati huma maħduma minn qabel, u għalhekk jidhru
          minnufih. Dik il-lista ta&rsquo; kliem ġejja minn{" "}
          <a href={FREQUENCY_WORDS_URL} className={linkClass}>
            FrequencyWords
          </a>{" "}
          ta&rsquo; Hermit Dave (
          <a href={BY_SA_URL} className={linkClass}>
            CC BY-SA 4.0
          </a>
          ), b&rsquo;dawk il-kliem biss li hemm f&rsquo;
          <a href={WORDNET_URL} className={linkClass}>
            Open English WordNet
          </a>{" "}
          (CC BY 4.0); it-tabella mibnija minnha hija maqsuma wkoll taħt CC BY-SA 4.0.
        </p>
        <p>
          {/* REVIEW: this paragraph, added 2026-12-25 */}
          Agħfas l-ikona tal-ħoss ħdejn kelma biex tismagħha. Il-leħen huwa ta&rsquo; kompjuter, mhux ta&rsquo;
          persuna. Jekk kelma tinstema&rsquo; ħażin, jekk jogħġbok għidli: <Email />
        </p>
        <p>
          Illum id-Dizzjunarju fih aktar minn {WORD_TOTAL} kelma, u għadu mhux dizzjunarju komplut tal-Malti. Jekk tinduna
          li xi kelma nieqsa, il-kaxxa taħt il-ktieb tibgħathieli.
        </p>
        <p>
          {/* REVIEW */}
          Il-kliem u t-tifsiriet ta&rsquo; Ġabra huma użati taħt il-liċenzja{" "}
          <a href={LICENCE_URL} className={linkClass} rel="license">
            CC BY 4.0
          </a>
          .
        </p>
      </Section>

      <Section title="Il-logħob">
        <p>
          Il-Malti għandu l-ittri tiegħu, u l-logħob iżommhom sħaħ: {w("għ")} u {w("ie")} jinkitbu b&rsquo;żewġ
          ittri, u għalhekk jieħdu żewġ kaxxi. Kull kelma li turi jew taċċetta logħba tinsab fid-dizzjunarju, u
          tista&rsquo; tara t-tifsira tagħha meta tispiċċa.
        </p>
        <Game name="Kelma" page="kelma" lang={lang}>
          <p>
            Il-kelma ta&rsquo; kuljum b&rsquo;ħames ittri, f&rsquo;sitt tentattivi. It-tweġibiet huma kliem
            ta&rsquo; kuljum, magħżul skont kemm jintuża fil-Malti ta&rsquo; veru, biex il-puzzle ikun dwar il-lingwa
            li tuża int u mhux dwar kliem li qatt ma rajt.
          </p>
        </Game>
        <Game name="Sellum" page="sellum" lang={lang}>
          <p>
            Inżel minn kelma għal oħra, ittra waħda kull darba, f&rsquo;erba&rsquo; tarġiet eżatt, u kull tarġa
            trid tkun kelma vera. Turi kemm il-kliem Malti huwa qrib xulxin: ibdel ittra waħda u ssib ruħek
            x&rsquo;imkien ieħor għal kollox.
          </p>
        </Game>
        <Game name="Għerq" page="gherq" lang={lang}>
          <p>
            Il-Malti huwa lingwa semitika: ħafna mill-kliem nattiv tiegħu jikber minn għerq ta&rsquo; tliet
            konsonanti. Minn K-T-B ġejjin {w("kiteb")}, {w("ktieb")}, {w("kittieb")} u {w("kitba")}. Kuljum ikollok
            għerq wieħed u trid issib il-familja tiegħu, b&rsquo;punti żejda għall-kliem rari. Hija l-logħba dwar
            dak li jagħmel il-Malti, Malti.
          </p>
        </Game>
        <Game name="Kobba" page="fil" lang={lang}>
          <p>
            Tfittxija tal-kliem ta&rsquo; kuljum fuq tema, fejn kull ittra fil-grilja tagħmel parti minn kelma.
            Logħba aktar kalma biex titgħallem il-kliem fi gruppi: fil-kċina, l-irjieħ, il-festa.
          </p>
        </Game>
      </Section>

      {/* REVIEW: this section, added 2026-12-26 */}
      <Section title="Privatezza">
        <p>
          Ngħodd iż-żjarat (permezz ta&rsquo; Cloudflare) u l-logħob li jintemm, biex nara x&rsquo;jintuża.
          Ir-riżultati tal-logħob, it-tentattivi li logħba ma taċċettax, it-tfittxijiet li ma jsibu xejn u dak li
          tibgħat fil-kaxxa tas-suġġerimenti jmorru f&rsquo;Google Sheet tiegħi, biex inżid il-kliem nieqes. Ma narax
          min int, u s-sit ma jużax cookies.
        </p>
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
    </>
  );
}

export function AboutPage({ lang }: { lang: Lang }) {
  return (
    <div className="min-h-svh" lang={lang}>
      <header className="mx-auto flex h-16 max-w-[40rem] items-center justify-between px-4">
        <Link
          href={href("home", lang)}
          aria-label={lang === "mt" ? "Lura għal Kelmtejn" : "Back to Kelmtejn"}
          className="inline-flex min-h-11 items-center gap-2"
        >
          <Logo className="size-9" />
          <span className="display-caps logo-caps text-lg">{SITE_NAME}</span>
        </Link>
        <LangToggle lang={lang} page="about" />
      </header>
      <main className="mx-auto max-w-[40rem] space-y-8 px-4 pb-16 pt-4 text-lg">
        {lang === "mt" ? <Maltese /> : <English />}
      </main>
      <AllWordsFooter lang={lang} />
    </div>
  );
}
