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
 * Used by Kelma's old mode pages (/normali, /tqila, /en/normal, /en/hard) since the modes merged.
 */
export function Forward({ to, lang }: { to: PageKey; lang: Lang }) {
  const router = useRouter();
  const target = href(to, lang);
  useEffect(() => router.replace(target), [router, target]);
  return (
    <>
      <meta httpEquiv="refresh" content={`0; url=${asset(target)}`} />
      <main className="flex min-h-dvh items-center justify-center p-6">
        <Link href={target} className="font-bold text-sea-deep underline underline-offset-2">
          {t(lang).playKelma}
        </Link>
      </main>
    </>
  );
}
