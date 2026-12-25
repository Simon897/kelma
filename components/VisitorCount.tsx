import { CLOUDFLARE_ANALYTICS_TOKEN } from "../lib/site";

/**
 * Cloudflare Web Analytics' snippet, at the end of the body as Cloudflare asks. It counts each page opened,
 * including moves between pages without a reload. Not in development, nor while there is no token.
 */
export function VisitorCount({ token = CLOUDFLARE_ANALYTICS_TOKEN }: { token?: string }) {
  if (!token || process.env.NODE_ENV === "development") return null;
  return (
    <script
      type="module"
      src="https://static.cloudflareinsights.com/beacon.min.js"
      data-cf-beacon={JSON.stringify({ token })}
    />
  );
}
