import type { Metadata } from "next";
import { HomePage } from "@/components/HomePage";
import { DaisyWalkLab } from "@/components/DaisyWalkLab";

// PROTOTYPE (2026-12-19): the home page with Daisy walking the street, from Codex's frame-by-frame
// drawings (prototypes/daisy-on-the-street.html). Unlinked and out of search.
export const metadata: Metadata = { title: "Prototip · Daisy timxi · Kelmtejn", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <DaisyWalkLab>
      <HomePage lang="mt" redirect={false} walk />
    </DaisyWalkLab>
  );
}
