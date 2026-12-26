import { HomePage } from "@/components/HomePage";
import { pageMetadata } from "@/lib/metadata";
import { ldJson, siteJsonLd } from "@/lib/word-seo";

export const metadata = pageMetadata("home", "mt");

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(siteJsonLd()) }} />
      <HomePage lang="mt" />
    </>
  );
}
