import { describe, expect, it } from "vitest";
import { shareLink, shareText } from "../lib/share";

describe("shareText", () => {
  it("ends with the game's own address, in the player's language", () => {
    const text = shareText({ day: 0, guesses: ["SAĦTA"], solution: "SAĦTA", won: true, highContrast: false, link: shareLink("kelma", "en") });
    expect(text.split("\n").at(-1)).toBe("https://kelmtejn.mt/en/kelma");
    expect(shareLink("gherq", "mt")).toBe("https://kelmtejn.mt/gherq");
  });

  it("puts the puzzle number in the title", () => {
    const lines = shareText({ day: 11, guesses: ["TIBNA", "SAĦTA"], solution: "SAĦTA", won: true, highContrast: false, link: "https://x.mt/g" }).split("\n");
    expect(lines[0]).toBe("Kelma #12 2/6");
    expect(lines[1]).toBe("🟨⬜⬜⬜🟩");
    expect(lines[2]).toBe("🟩🟩🟩🟩🟩");
  });

  it("uses X/6 on a loss", () => {
    const guesses = ["KAMRA", "TIFEL", "MEJDA", "BAĦAR", "FESTA", "KTIEB"];
    const lines = shareText({ day: 0, guesses, solution: "SKOLA", won: false, highContrast: false, link: "https://x.mt/g" }).split("\n");
    expect(lines[0]).toBe("Kelma #1 X/6");
    expect(lines).toHaveLength(8);
  });

  it("uses orange and blue in high-contrast mode", () => {
    const text = shareText({ day: 0, guesses: ["TIBNA", "SAĦTA"], solution: "SAĦTA", won: true, highContrast: true, link: "https://x.mt/g" });
    expect(text).toContain("🟧🟧🟧🟧🟧");
    expect(text).toContain("🟦");
    expect(text).not.toMatch(/🟩|🟨/u);
  });
});
