"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { t, type Lang } from "@/lib/i18n";
import { href, type PageKey } from "@/lib/routes";
import { asset } from "@/lib/site";

/**
 * An old address that now lives elsewhere (the site is static, so there are no server redirects):
 * forwards at once, with a meta refresh for browsers without JavaScript and a link as a last resort.
 * Used by Kelma's old mode pages (/normali, /tqila, /en/normal, /en/hard) since the modes merged, and by
 * Kobba's old address (/fil, /en/fil), and by the word test's (/kemm-taf, /en/how-many-words). `label` names the page on the fallback link (Kelma by default).
 */
export function Forward({ to, lang, label }: { to: PageKey; lang: Lang; label?: string }) {
  const router = useRouter();
  const target = href(to, lang);
  useEffect(() => router.replace(target), [router, target]);
  return (
    <>
      <meta httpEquiv="refresh" content={`0; url=${asset(target)}`} />
      <main className="flex min-h-dvh items-center justify-center p-6">
        <Link href={target} className="font-bold text-sea-deep underline underline-offset-2">
          {label ?? t(lang).playKelma}
        </Link>
      </main>
    </>
  );
}
