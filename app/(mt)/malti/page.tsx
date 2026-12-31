import { MaltiPage } from "@/components/malti/MaltiPage";
import { t } from "@/lib/i18n";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("malti", "mt", t("mt").mlTitle);

export default function Page() {
  return <MaltiPage lang="mt" />;
}
