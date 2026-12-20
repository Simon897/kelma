import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AzLetterPage } from "@/components/dizzjunarju/AzPage";
import { plexSerifBold } from "@/lib/fonts-serif-word";
import { wordPageMetadata } from "@/lib/metadata";
import { azPage, azPages, azSlug, letterOf } from "@/lib/word-index";
import { azDescription, azTitle } from "@/lib/word-seo";
import "@/components/dizzjunarju/word-page.css";
import "@/components/dizzjunarju/az.css";

// A split letter's later pages, /dizzjunarju/a-z/<letter>/2 (page 1 is the letter's own address).
export const dynamicParams = false;

type Props = { params: Promise<{ letter: string; page: string }> };

export function generateStaticParams() {
  const dev = process.env.NODE_ENV === "development";
  return azPages()
    .filter(([, page]) => page > 1)
    .flatMap(([letter, page]) => (dev && encodeURIComponent(letter) !== letter ? [letter, encodeURIComponent(letter)] : [letter]).map((l) => ({ letter: l, page: String(page) })));
}

/** Only "2", "3" …: not "1" (the letter's own address) or "02". */
const pageOf = (s: string) => (/^[2-9]\d*$|^1\d+$/.test(s) ? Number(s) : NaN);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await params;
  const d = azPage(letterOf(p.letter), pageOf(p.page));
  if (!d) return {};
  return wordPageMetadata({ canonical: azSlug(d.letter, d.page), title: azTitle(d), description: azDescription(d) });
}

export default async function Page({ params }: Props) {
  const p = await params;
  const d = azPage(letterOf(p.letter), pageOf(p.page));
  if (!d) notFound();
  return (
    <div className={plexSerifBold.variable}>
      <AzLetterPage data={d} />
    </div>
  );
}
