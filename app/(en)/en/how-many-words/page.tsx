import type { Metadata } from "next";
import { Forward } from "@/components/Forward";
import { t } from "@/lib/i18n";
import { pageMetadata } from "@/lib/metadata";

// The word test was here until 2026-12-31 (the user took it off the site). Google and links still know the address.
export const metadata: Metadata = pageMetadata("malti", "en", t("en").mlTitle, { noindex: true });

export default function Page() {
  return <Forward to="malti" lang="en" label={t("en").mlTitle} />;
}
