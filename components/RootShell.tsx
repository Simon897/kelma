import type { ReactNode } from "react";
import { bricolage } from "@/lib/fonts";
import type { Lang } from "@/lib/i18n";
import { LAUNCH_SCRIPT } from "@/lib/launch-count";
import { BOOK_OPENED } from "@/lib/storage";
import { LaunchCount } from "./LaunchCount";
import { PhoneTabs } from "./PhoneTabs";
import { Providers } from "./Providers";
import { VisitorCount } from "./VisitorCount";

// Applies the saved high-contrast setting before first paint (no flash of the default tile colours).
const SETTINGS_SCRIPT = `try{var s=JSON.parse(localStorage.getItem("kelma:settings")||"{}");if(s&&s.highContrast)document.documentElement.setAttribute("data-contrast","")}catch(e){}`;

// The dictionary book opens once a visit: from then on the page starts with it open (globals.css, .dict-wait).
const BOOK_SCRIPT = `try{if(sessionStorage.getItem("${BOOK_OPENED}"))document.documentElement.setAttribute("data-book-opened","")}catch(e){}`;

export function RootShell({ lang, children }: { lang: Lang; children: ReactNode }) {
  return (
    // translate="no" + .notranslate: machine translation mangles Maltese, and there's an English version.
    <html
      lang={lang}
      translate="no"
      className={`notranslate ${bricolage.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: SETTINGS_SCRIPT + ";" + BOOK_SCRIPT + ";" + LAUNCH_SCRIPT }} />
      </head>
      <body className="antialiased">
        <Providers>
          {children}
          <PhoneTabs lang={lang} />
        </Providers>
        <LaunchCount />
        <VisitorCount />
      </body>
    </html>
  );
}
