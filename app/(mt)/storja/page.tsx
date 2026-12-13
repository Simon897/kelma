import { HistoryPage } from "@/components/HistoryPage";
import { pageMetadata } from "@/lib/metadata";

// personal to each device, so out of search
export const metadata = pageMetadata("history", "mt", "L-istorja", { noindex: true }); // REVIEW

export default function Page() {
  return <HistoryPage lang="mt" />;
}
