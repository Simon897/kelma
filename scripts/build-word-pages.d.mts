// Types for what tests import from build-word-pages.mjs (importing it doesn't run the build).
export declare const SITE_SPELLINGS: Record<string, string>;
export declare const MONTHS: string[];
/** A Ġabra sentence with the site's spellings (anki, months in small letters). */
export declare function siteSpelling(text: string): string;
