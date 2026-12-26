import { MaltiPage } from "@/components/malti/MaltiPage";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("malti", "mt", "Il-Malti tiegħek");

export default function Page() {
  return <MaltiPage lang="mt" />;
}
