import { WordTestPage } from "@/components/wordtest/WordTestPage";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("wordTest", "en", "How many Maltese words do you know?");

export default function Page() {
  return <WordTestPage lang="en" />;
}
