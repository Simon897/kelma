// Types for after-build.mjs, for the TypeScript tests.
type Manifest = { routes?: Record<string, { srcRoute?: string }>; dynamicRoutes?: Record<string, unknown> };
type Removal = { page: string; path: string; files: number; bytes: number };
export const WORD_ROUTES: string[];
export const FAIL_BYTES: number;
export const WARN_BYTES: number;
export function wordPagesFromManifest(manifest: Manifest, routes?: string[]): string[];
export function hasRoute(manifest: Manifest, routes?: string[]): boolean;
export function expectedWordPages(words: unknown[][]): number;
export function movedPage(to: string, basePath?: string, siteUrl?: string): string;
export function planTrim(outDir: string, pages: string[]): { remove: Removal[]; missingHtml: string[]; problems: string[] };
export function navReferences(html: string): string[];
export function referencedPath(ref: string, basePath?: string): string | null;
export function afterBuild(opts?: { root?: string; routes?: string[]; env?: Record<string, string | undefined>; previous?: PageDates | null; today?: string }): {
  errors: string[];
  warnings: string[];
  lines: string[];
};
export const SITEMAP_PART: number;
export function splitSitemap(xml: string, siteUrl?: string, size?: number): { index: string; parts: { name: string; count: number; xml: string }[]; count: number } | null;
/** Each page's fingerprint, and the day it last changed (null: not known). */
export type PageDates = Record<string, [print: string, day: string | null]>;
export const DATES_VERSION: number;
export function pageFingerprint(html: string): string;
export function pageDates(prints: Record<string, string>, previous: Record<string, (string | null)[]> | null, today: string): PageDates;
export function sitemapPath(url: string): string;
export function publishedDates(siteUrl: string, get?: (url: string, init?: RequestInit) => Promise<Response>): Promise<PageDates | null>;
