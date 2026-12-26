import type { Metadata } from "next";
import { HomePage } from "@/components/HomePage";
import { DizzjunarjuPage } from "@/components/dizzjunarju/DizzjunarjuPage";
import { recentWords } from "@/lib/recent-words";

// Test pages: the home page with the word test's line in place of the new words (new visitor, returning reader), and
// the dictionary page with the new words on it. Unlinked and out of search.
export const metadata: Metadata = { title: "Prototip · Kemm-il kelma · Kelmtejn", robots: { index: false, follow: false } };
type V = "new" | "back" | "dict";
const LANGS = ["mt", "en"] as const;
export const dynamicParams = false;
export const generateStaticParams = () => (["new", "back", "dict"] as V[]).flatMap((v) => LANGS.map((l) => ({ v: `${v}-${l}` })));
export default async function Page({ params }: { params: Promise<{ v: string }> }) {
  const [v, lang] = (await params).v.split("-") as [V, "mt" | "en"];
  return v === "dict" ? <DizzjunarjuPage lang={lang} recent={recentWords()} /> : <HomePage lang={lang} redirect={false} wordTest={v} />;
}
