"use client";

import { useEffect, useState } from "react";

/**
 * The site's contact address (kelmtejnmt@gmail.com until info@kelmtejn.mt is set up). Put together in the
 * browser, so the address isn't sitting in the page's HTML for scrapers; people see and use it as normal.
 * Shown in full rather than as a bare "Contact" link: a mailto link does nothing without a mail app.
 */
const USER = "kelmtejnmt";
const DOMAIN = "gmail.com";

export function ContactEmail({ className }: { className: string }) {
  const [address, setAddress] = useState<string | null>(null);
  useEffect(() => setAddress(`${USER}@${DOMAIN}`), []);
  if (!address) return <span className="font-bold">{`${USER} [at] ${DOMAIN}`}</span>;
  return (
    <a href={`mailto:${address}`} className={`[overflow-wrap:anywhere] ${className}`}>
      {address}
    </a>
  );
}
