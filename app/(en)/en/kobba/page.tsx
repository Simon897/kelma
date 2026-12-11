import { FilGame } from "@/components/fil/FilGame";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("fil", "en", "Kobba");

export default function Page() {
  return <FilGame lang="en" />;
}
