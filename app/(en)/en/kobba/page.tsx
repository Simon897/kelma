import { FilGame } from "@/components/fil/FilGame";
import { isOffered } from "@/lib/carousel";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("fil", "en", "Kobba", { noindex: !isOffered("fil") });

export default function Page() {
  return <FilGame lang="en" />;
}
