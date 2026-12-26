import { MaltiPage } from "@/components/malti/MaltiPage";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("malti", "en", "Your Maltese");

export default function Page() {
  return <MaltiPage lang="en" />;
}
