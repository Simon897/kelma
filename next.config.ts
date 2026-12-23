import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  // "/kelma" on simon897.github.io/kelma, "" on a custom domain (set by the Pages workflow).
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
  images: { unoptimized: true },
  // Next 16.4 and later otherwise add their own text to AGENTS.md every time the dev server starts.
  agentRules: false,
  experimental: {
    globalNotFound: true,
    agentUpgrade: false,
  },
};

export default nextConfig;
