import { HistoryPage } from "@/components/HistoryPage";
import { pageMetadata } from "@/lib/metadata";

// personal to each device, so out of search
export const metadata = pageMetadata("history", "en", "History", { noindex: true });

export default function Page() {
  return <HistoryPage lang="en" />;
}
