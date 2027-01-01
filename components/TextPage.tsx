"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { Lang } from "@/lib/i18n";
import { href, type PageKey } from "@/lib/routes";
import { SITE_NAME } from "@/lib/site";
import { SiteFooter } from "./SiteFooter";
import { LangToggle } from "./LangToggle";
import { Logo } from "./Logo";

/** The frame of a page that is only text (about, privacy): the way home, the language button, one column, the footer (none on the privacy page: the user, 2026-12-26). */
export function TextPage({ lang, page, children }: { lang: Lang; page: PageKey; children: ReactNode }) {
  return (
    <div className="min-h-svh" lang={lang}>
      <header className="mx-auto flex min-h-[64px] max-w-[40rem] items-center justify-between px-4">
        <Link
          href={href("home", lang)}
          aria-label={lang === "mt" ? "Lura għal Kelmtejn" : "Back to Kelmtejn"}
          className="inline-flex min-h-11 items-center gap-2"
        >
          <Logo className="size-[36px]" />
          <span className="display-caps logo-caps text-[min(1.25rem,5.6vw)]">{SITE_NAME}</span>
        </Link>
        <LangToggle lang={lang} page={page} />
      </header>
      <main className="mx-auto max-w-[40rem] space-y-8 px-4 pb-16 pt-4 text-lg">{children}</main>
      {page !== "privacy" && <SiteFooter lang={lang} />}
    </div>
  );
}
