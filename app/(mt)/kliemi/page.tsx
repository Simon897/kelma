import { MyWordsPage } from "@/components/mywords/MyWordsPage";
import { pageMetadata } from "@/lib/metadata";

// personal to each device, so out of search
export const metadata = pageMetadata("myWords", "mt", "Kliemi", { noindex: true }); // REVIEW

export default function Page() {
  return <MyWordsPage lang="mt" />;
}
