import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AzLetterPage } from "@/components/dizzjunarju/AzPage";
import { plexSerifBold } from "@/lib/fonts-serif-word";
import { wordPageMetadata } from "@/lib/metadata";
import { azLetters, azPage, azSlug, letterOf } from "@/lib/word-index";
import { azDescription, azTitle } from "@/lib/word-seo";
import "@/components/dizzjunarju/word-page.css";
import "@/components/dizzjunarju/az.css";

// A letter of the A–Z index, /dizzjunarju/a-z/<letter> (għ, ħ, ie as the book has them): its words, or the
// first of its pages when it is split (the rest: [page]/page.tsx). Every letter is built, sample or not.
export const dynamicParams = false;

type Props = { params: Promise<{ letter: string }> };

export function generateStaticParams() {
  const dev = process.env.NODE_ENV === "development";
  return azLetters().flatMap(({ letter }) => (dev && encodeURIComponent(letter) !== letter ? [letter, encodeURIComponent(letter)] : [letter])).map((letter) => ({ letter }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = azPage(letterOf((await params).letter));
  if (!d) return {};
  return wordPageMetadata({ canonical: azSlug(d.letter), title: azTitle(d), description: azDescription(d) });
}

export default async function Page({ params }: Props) {
  const d = azPage(letterOf((await params).letter));
  if (!d) notFound();
  return (
    <div className={plexSerifBold.variable}>
      <AzLetterPage data={d} />
    </div>
  );
}
