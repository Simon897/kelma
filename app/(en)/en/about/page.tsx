import { AboutPage } from "@/components/AboutPage";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("about", "en", "About");

export default function Page() {
  return <AboutPage lang="en" />;
}
