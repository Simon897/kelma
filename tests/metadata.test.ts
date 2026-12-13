import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pageMetadata, shareImage } from "../lib/metadata";
import { INDEXED } from "../lib/routes";
import { SITE_URL } from "../lib/site";

describe("share images", () => {
  it("every indexed page has a picture that exists in public/og", () => {
    for (const page of INDEXED) {
      const url = shareImage(page);
      expect(url.startsWith(`${SITE_URL}/og/`)).toBe(true);
      expect(existsSync(`public${url.slice(SITE_URL.length)}`), url).toBe(true);
    }
  });

  it("each game shares its own picture", () => {
    expect(shareImage("kelma")).toMatch(/\/og\/kelma\.png$/);
    expect(shareImage("fil")).toMatch(/\/og\/kobba\.png$/);
    expect(shareImage("gherqHow")).toMatch(/\/og\/gherq\.png$/);
    expect(shareImage("home")).toMatch(/\/og\/site\.png$/);
  });

  it("pages carry the picture in Open Graph and for X", () => {
    const m = pageMetadata("sellum", "en", "Sellum");
    expect(JSON.stringify(m.openGraph)).toContain("/og/sellum.png");
    expect(JSON.stringify(m.twitter)).toContain("summary_large_image");
  });
});

describe("web app manifest", () => {
  const manifest = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8"));

  it("uses relative paths, so it works with and without the /kelma base path", () => {
    expect(manifest.start_url).toBe("./");
    for (const icon of manifest.icons) {
      expect(icon.src.startsWith("/")).toBe(false);
      expect(existsSync(`public/${icon.src}`), icon.src).toBe(true);
    }
  });

  it("has a maskable icon for Android", () => {
    expect(manifest.icons.some((i: { purpose?: string }) => i.purpose === "maskable")).toBe(true);
  });
});
