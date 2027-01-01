import { notFound } from "next/navigation";
import { IdiomsPage } from "@/components/idioms/IdiomsPage";
import { t } from "@/lib/i18n";
import { findIdioms } from "@/lib/idiom-search";
import { idiomRows, TOPICS } from "@/lib/idioms";
import { pageMetadata } from "@/lib/metadata";
import { IDIOMS_ON } from "@/lib/site";

export const metadata = pageMetadata("idioms", "en", t("en").idTitle);

export default function Page() {
  if (!IDIOMS_ON) notFound();
  const rows = idiomRows();
  return <IdiomsPage lang="en" rows={rows} topics={TOPICS.filter((x) => rows.some((r) => r.topic === x))} tries={["angry", "money", "every little helps"].filter((x) => findIdioms(rows, x).length)} />;
}
