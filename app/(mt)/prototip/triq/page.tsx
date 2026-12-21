import type { Metadata } from "next";
import { HomePage } from "@/components/HomePage";
import { StreetLab } from "@/components/StreetLab";

// A test page: the home page with a slider for the street's hour, and Daisy asleep or awake. Unlinked and
// out of search.
export const metadata: Metadata = { title: "Prototip · It-triq · Kelmtejn", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <StreetLab>
      <HomePage lang="mt" redirect={false} />
    </StreetLab>
  );
}
