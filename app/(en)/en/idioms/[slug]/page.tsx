import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IdiomPage } from "@/components/idioms/IdiomPage";
import { t } from "@/lib/i18n";
import { IDIOMS, idiomPage } from "@/lib/idioms";
import { idiomMetadata } from "@/lib/metadata";
import { SITE_NAME } from "@/lib/site";

// A page for every expression this build shows (lib/idioms.ts).
export const dynamicParams = false;

type Props = { params: Promise<{ slug: string }> };

// with none to show, Next still wants one: it is a page not found
export const generateStaticParams = () => (IDIOMS.length ? IDIOMS.map(({ slug }) => ({ slug })) : [{ slug: "none" }]);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = idiomPage((await params).slug);
  if (!data) return {};
  const d = t("en");
  return idiomMetadata("en", data.slug, `${d.idSeoTitle(data.mt)} · ${SITE_NAME}`, d.idSeo(data.mt, data.meaning[1]));
}

export default async function Page({ params }: Props) {
  const data = idiomPage((await params).slug);
  if (!data) notFound();
  return <IdiomPage lang="en" data={data} />;
}
