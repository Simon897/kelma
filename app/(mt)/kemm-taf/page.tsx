import { WordTestPage } from "@/components/wordtest/WordTestPage";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("wordTest", "mt", "Kemm-il kelma Maltija taf?");

export default function Page() {
  return <WordTestPage lang="mt" />;
}
