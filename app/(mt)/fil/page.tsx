import { FilGame } from "@/components/fil/FilGame";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("fil", "mt", "Kobba");

export default function Page() {
  return <FilGame lang="mt" />;
}
