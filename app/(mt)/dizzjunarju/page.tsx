import { DizzjunarjuPage } from "@/components/dizzjunarju/DizzjunarjuPage";
import { recentWords } from "@/lib/recent-words";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("dizzjunarju", "mt", "Dizzjunarju");

export default function Page() {
  return <DizzjunarjuPage lang="mt" recent={recentWords()} />;
}
