import { AboutPage } from "@/components/AboutPage";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("about", "mt", "Dwar"); // REVIEW

export default function Page() {
  return <AboutPage lang="mt" />;
}
