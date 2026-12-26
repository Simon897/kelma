import type { Metadata } from "next";
import { HomePage } from "@/components/HomePage";

// Test pages: where the word test could stand on the home page. Unlinked and out of search.
export const metadata: Metadata = { title: "Prototip · Kemm-il kelma · Kelmtejn", robots: { index: false, follow: false } };
type V = "new" | "back" | "line";
const LANGS = ["mt", "en"] as const;
export const dynamicParams = false;
export const generateStaticParams = () => (["new", "back", "line"] as V[]).flatMap((v) => LANGS.map((l) => ({ v: `${v}-${l}` })));
export default async function Page({ params }: { params: Promise<{ v: string }> }) {
  const [v, lang] = (await params).v.split("-") as [V, "mt" | "en"];
  return <HomePage lang={lang} redirect={false} wordTest={v} />;
}
