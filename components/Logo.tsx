import { asset } from "@/lib/site";

/**
 * The Kelmtejn logo: four game tiles (green, yellow, grey, green) with a K on the first, the same picture as
 * the favicon and app icons (public/icon.svg). It replaced Daisy's head (2026-12-11, the user's pick).
 */
export function Logo({ className, title }: { className?: string; title?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static export, no image optimiser
    <img
      src={asset("/icon.svg")}
      alt={title ?? ""}
      aria-hidden={title ? undefined : true}
      width={64}
      height={64}
      draggable={false}
      className={`select-none object-contain ${className ?? ""}`}
    />
  );
}
