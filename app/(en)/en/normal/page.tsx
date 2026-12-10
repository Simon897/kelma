import type { Metadata } from "next";
import { Forward } from "@/components/Forward";
import { pageMetadata } from "@/lib/metadata";

// Kelma's old mode page: the two modes merged into one game at /kelma (2026-12-08).
export const metadata: Metadata = { ...pageMetadata("kelma", "en"), robots: { index: false } };

export default function Page() {
  return <Forward to="kelma" lang="en" />;
}
