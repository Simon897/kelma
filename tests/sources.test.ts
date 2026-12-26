import { describe, expect, it } from "vitest";
import words from "../data/dizzjunarju/words.json";
import added from "../data/source/dizzjunarju-added.json";

// The site says "about half of the meanings come from Ġabra" (SOURCES in lib/i18n, and the About page).
describe("where the meanings come from", () => {
  it("is still about half from Ġabra", () => {
    const written = (added as { from: string }[]).filter((e) => e.from !== "gabra").length;
    const share = 1 - written / words.length;
    expect(share, "Change \"about half\" in lib/i18n (en.ts, mt.ts) and components/AboutPage.tsx").toBeGreaterThan(0.4);
    expect(share).toBeLessThan(0.6);
  });
});
