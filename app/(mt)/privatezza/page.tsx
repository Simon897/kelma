import { PrivacyPage } from "@/components/PrivacyPage";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("privacy", "mt", "Privatezza");

export default function Page() {
  return <PrivacyPage lang="mt" />;
}
