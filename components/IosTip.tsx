"use client";

import { useEffect, useState } from "react";

/** Safari on iPhone/iPad clears a site's storage after 7 days unused, unless it's on the home screen. */
export function IosTip({ text }: { text: string }) {
  const [ios, setIos] = useState(false);
  useEffect(() => {
    const nav = window.navigator as Navigator & { standalone?: boolean };
    const iOS = /iPhone|iPad|iPod/.test(nav.userAgent) || (nav.platform === "MacIntel" && nav.maxTouchPoints > 1);
    setIos(iOS && !nav.standalone && !window.matchMedia("(display-mode: standalone)").matches);
  }, []);
  if (!ios) return null;
  return <p className="mt-8 max-w-prose border-t-2 border-ink/15 pt-4 text-[15px] text-ink-soft">{text}</p>;
}
