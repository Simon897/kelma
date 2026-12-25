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
export function afterBuild(opts?: { root?: string; routes?: string[]; env?: Record<string, string | undefined> }): {
  errors: string[];
  warnings: string[];
  lines: string[];
};
export const SITEMAP_PART: number;
export function splitSitemap(xml: string, siteUrl?: string, size?: number): { index: string; parts: { name: string; count: number; xml: string }[]; count: number } | null;
