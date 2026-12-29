import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EnglishPage } from "@/components/dizzjunarju/EnglishPage";
import { plexSerifBold } from "@/lib/fonts-serif-word";
import { englishPageMetadata } from "@/lib/metadata";
import { ENGLISH_WORDS, englishPageData } from "@/lib/english-page";
import { englishDescription } from "@/lib/word-seo";
import "@/components/dizzjunarju/word-page.css";
import "@/components/dizzjunarju/english-page.css";

// "Light in Maltese": a page for an English word with several answers, /en/in-maltese/<word>. Which words, and the
// heading over each answer: data/source/english-pages.json (docs/claude/google.md, "Searches in English").
export const dynamicParams = false;

type Props = { params: Promise<{ word: string }> };

export const generateStaticParams = () => ENGLISH_WORDS.map((word) => ({ word }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = englishPageData((await params).word);
  if (!data) return {};
  return englishPageMetadata({ word: data.en, title: data.title, description: englishDescription(data) });
}

export default async function Page({ params }: Props) {
  const data = englishPageData((await params).word);
  if (!data) notFound();
  return (
    <div className={plexSerifBold.variable}>
      <EnglishPage data={data} />
    </div>
  );
}
