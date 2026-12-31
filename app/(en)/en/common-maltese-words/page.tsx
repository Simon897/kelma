import type { Metadata } from "next";
import { CommonWordsPage } from "@/components/dizzjunarju/CommonWordsPage";
import { commonWords } from "@/lib/common-words";
import { plexSerifBold } from "@/lib/fonts-serif-word";
import { englishOnlyMetadata } from "@/lib/metadata";
import { COMMON_PATH } from "@/lib/word-href";
import { COMMON_DESCRIPTION, COMMON_TITLE } from "@/lib/word-seo";
import "@/components/dizzjunarju/word-page.css";
import "@/components/dizzjunarju/english-page.css";
import "@/components/dizzjunarju/common-words.css";

export const metadata: Metadata = englishOnlyMetadata({ path: COMMON_PATH, title: COMMON_TITLE, description: COMMON_DESCRIPTION });

export default function Page() {
  return (
    <div className={plexSerifBold.variable}>
      <CommonWordsPage groups={commonWords()} />
    </div>
  );
}
