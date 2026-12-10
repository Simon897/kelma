import { Game } from "@/components/Game";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("kelma", "en");

export default function Page() {
  return <Game lang="en" />;
}
