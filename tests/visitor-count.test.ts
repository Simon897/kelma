import { afterEach, describe, expect, it, vi } from "vitest";
import { VisitorCount } from "../components/VisitorCount";

describe("Cloudflare Web Analytics snippet", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("loads nothing without a token", () => {
    expect(VisitorCount({ token: "" })).toBeNull();
  });
  it("carries the token as Cloudflare's snippet does", () => {
    const script = VisitorCount({ token: "abc" });
    expect(script?.props).toMatchObject({
      type: "module",
      src: "https://static.cloudflareinsights.com/beacon.min.js",
      "data-cf-beacon": '{"token":"abc"}',
    });
  });
  it("doesn't count the development server", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(VisitorCount({ token: "abc" })).toBeNull();
  });
});
