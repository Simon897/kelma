import type { Metadata } from "next";
import { Forward } from "@/components/Forward";
import { pageMetadata } from "@/lib/metadata";

// Kobba's old address: the game was called Fil, and moved to /kobba (2026-12-11).
export const metadata: Metadata = pageMetadata("fil", "mt", "Kobba", { noindex: true });

export default function Page() {
  return <Forward to="fil" lang="mt" label="Kobba" />;
}
