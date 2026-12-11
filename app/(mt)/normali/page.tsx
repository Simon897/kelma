import type { Metadata } from "next";
import { Forward } from "@/components/Forward";
import { pageMetadata } from "@/lib/metadata";

// Kelma's old mode page: the two modes merged into one game at /kelma (2026-12-08).
export const metadata: Metadata = pageMetadata("kelma", "mt", undefined, { noindex: true });

export default function Page() {
  return <Forward to="kelma" lang="mt" />;
}
