import type { Metadata } from "next";
import { AzIndexPage } from "@/components/dizzjunarju/AzPage";
import { plexSerifBold } from "@/lib/fonts-serif-word";
import { wordPageMetadata } from "@/lib/metadata";
import { AZ, azLetters } from "@/lib/word-index";
import { azIndexDescription, azIndexTitle } from "@/lib/word-seo";
import "@/components/dizzjunarju/word-page.css";
import "@/components/dizzjunarju/az.css";

// The Dizzjunarju's A–Z index, /dizzjunarju/a-z: every letter, each with its words' page (lib/word-index.ts).
// Linked from every page's footer, so search engines reach every word page by plain links.

export function generateMetadata(): Metadata {
  return wordPageMetadata({ canonical: AZ, title: azIndexTitle(), description: azIndexDescription(azLetters()) });
}

export default function Page() {
  return (
    <div className={plexSerifBold.variable}>
      <AzIndexPage letters={azLetters()} />
    </div>
  );
}
