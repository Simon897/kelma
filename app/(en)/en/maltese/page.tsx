import { MaltiPage } from "@/components/malti/MaltiPage";
import { t } from "@/lib/i18n";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("malti", "en", t("en").mlTitle);

export default function Page() {
  return <MaltiPage lang="en" />;
}
