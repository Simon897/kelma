import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SpellingPage, WordPage } from "@/components/dizzjunarju/WordPage";
import { plexSerifBold, plexSerifRegular } from "@/lib/fonts-serif-word";
import { IDIOMS, idiomWord } from "@/lib/idioms";
import { wordPageMetadata } from "@/lib/metadata";
import { DRAFTS } from "@/lib/site";
import { pageOf, pageSlugs } from "@/lib/word-page";
import { spellingDescription, wordDescription } from "@/lib/word-seo";
import { wordSlug } from "@/lib/word-href";
import "@/components/dizzjunarju/word-page.css";

// A page for every Dizzjunarju word, /dizzjunarju/<word as spelt> (-1, -2 for words spelt the same), and one
// for each spelling shared by several words, listing them (docs/claude/dizzjunarju.md, "Word pages").
// Which are built: lib/word-page.ts, pageSlugs (all on GitHub Actions, a sample locally). The structured data
// (JSON-LD) is written by the page component from the data it already has, so it isn't sent twice.
export const dynamicParams = false;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  // The dev server compares the address as the browser sends it (għajn-2 as g%C4%A7ajn-2) with this list,
  // so in development the encoded spelling is listed too. The build writes the files as spelt (għajn-2.html).
  const dev = process.env.NODE_ENV === "development";
  // the test site has a sample of them too, and those its expressions link to
  const linked = DRAFTS ? IDIOMS.flatMap(({ words }) => words.map((w) => idiomWord(w)!)).map(({ w, hn }) => wordSlug(w, hn)) : [];
  return [...new Set([...pageSlugs(), ...linked])].flatMap((slug) => (dev && encodeURIComponent(slug) !== slug ? [slug, encodeURIComponent(slug)] : [slug])).map((slug) => ({ slug }));
}

/** The page at an address part, as it arrives (encoded in development, as spelt in the build). */
function load(slug: string) {
  let s = slug;
  try {
    s = decodeURIComponent(slug);
  } catch {
    // not encoded: a "%" can't be in a word, so it's taken as spelt
  }
  return pageOf(s);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = load((await params).slug);
  if (!page) return {};
  if (page.kind === "spelling") return wordPageMetadata({ canonical: page.data.canonical, title: page.data.title, description: spellingDescription(page.data) });
  const d = page.data;
  return wordPageMetadata({ canonical: wordSlug(d.w, d.hn), title: d.title, description: wordDescription(d) });
}

export default async function Page({ params }: Props) {
  const page = load((await params).slug);
  if (!page) notFound();
  return (
    <div className={`${plexSerifBold.variable} ${plexSerifRegular.variable}`}>
      {page.kind === "word" ? <WordPage data={page.data} /> : <SpellingPage data={page.data} />}
    </div>
  );
}
