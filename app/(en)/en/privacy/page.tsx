import { PrivacyPage } from "@/components/PrivacyPage";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("privacy", "en", "Privacy");

export default function Page() {
  return <PrivacyPage lang="en" />;
}
