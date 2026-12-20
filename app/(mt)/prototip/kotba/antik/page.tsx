import { DizzjunarjuPage } from "@/components/dizzjunarju/DizzjunarjuPage";
import { pageMetadata } from "@/lib/metadata";

// Prototype: a special book from the Dizzjunarju's bookshelf.
export const metadata = pageMetadata("dizzjunarju", "mt", "Kliem antik · Dizzjunarju", { noindex: true });

export default function Page() {
  return <DizzjunarjuPage lang="mt" book="antik" />;
}
