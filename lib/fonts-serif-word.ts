import { IBM_Plex_Serif } from "next/font/google";

// The word pages' IBM Plex Serif (lib/fonts-serif.ts is the book's). Both are the same family, in two
// calls so that only the bold is preloaded: every word page shows it at once (the headword, forms, word
// lists), while the regular is only for Ġabra's example sentences, on about one page in twelve, so it is
// fetched only by a page that uses it. Measured on the full build (2026-12-20): 984 of 12,221 pages.
// latin-ext for ġĠħĦżŻċĊ.
export const plexSerifBold = IBM_Plex_Serif({
  subsets: ["latin", "latin-ext"],
  weight: ["700"],
  variable: "--font-plex-serif",
  display: "swap",
});
export const plexSerifRegular = IBM_Plex_Serif({
  subsets: ["latin", "latin-ext"],
  weight: ["400"],
  variable: "--font-plex-serif-regular",
  display: "swap",
  preload: false,
});
// The home page's "New in the dictionary" headwords: the same bold, not preloaded, since that row is far below the fold.
export const plexSerifBoldLazy = IBM_Plex_Serif({
  subsets: ["latin", "latin-ext"],
  weight: ["700"],
  variable: "--font-plex-serif",
  display: "swap",
  preload: false,
});
// The sentences on the learners page and in its section of the home page (components/malti/).
export const plexSerifMedium = IBM_Plex_Serif({
  subsets: ["latin", "latin-ext"],
  weight: ["500"],
  variable: "--font-plex-serif-medium",
  display: "swap",
  preload: false,
});
