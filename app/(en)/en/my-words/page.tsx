import { MyWordsPage } from "@/components/mywords/MyWordsPage";
import { pageMetadata } from "@/lib/metadata";

// personal to each device, so out of search
export const metadata = pageMetadata("myWords", "en", "My words", { noindex: true });

export default function Page() {
  return <MyWordsPage lang="en" />;
}
