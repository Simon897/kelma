import idioms from "../data/source/idioms.json";
import words from "../data/dizzjunarju/words.json";
import type { Lang } from "./i18n";
import { firstMeaning } from "./my-words";
import { plainMeaning } from "./plain-meaning";
import { href } from "./routes";
import { DRAFTS } from "./site";

/**
 * "Idjomi u Qwiel" (the user, 2027-01-01): expressions whose meanings, literal translations and examples are written for this site, never copied
 * from another collection. Each needs the user's yes (`approved` in data/source/idioms.json) before the live site shows it; the test site
 * (DRAFTS in lib/site.ts) shows them all. Import this on the server only, and hand pages what they show: the file holds the drafts too.
 */
export const TOPICS = ["feelings", "people", "family", "character", "looks", "speech", "work", "money", "trouble", "wisdom", "time", "weather"] as const;
export type Topic = (typeof TOPICS)[number];

/** What a list of them needs. */
export interface IdiomRow {
  slug: string;
  kind: "idiom" | "proverb";
  topic: Topic;
  mt: string;
  /** word by word, in English */
  literal: string;
  /** in Maltese, then in English */
  meaning: [string, string];
  /** an English expression that is used in the same way */
  english?: string;
  /** another way it is said */
  also?: string;
  /** English words that find it */
  find: string;
}
interface Idiom extends IdiomRow {
  example: [string, string];
  /** where it comes from, in Maltese, then in English */
  note?: [string, string];
  source?: string;
  /** the dictionary's words in it: "qalb-1", or with the meaning it has here: "stokk=putty" */
  words: string[];
  approved: boolean;
}

/** Where a note, or the wording of a rarer expression, was checked. */
const SOURCES: Record<string, [name: string, url: string]> = {
  kelma: ["Kelma Kelma", "https://kelmakelma.com/"],
  pawl: ["Kelma Kelma", "https://kelmakelma.com/posts/5-frazijiet-bsan-pawl/"],
  morana: ["Kliem u Storja", "https://kliemustorja.com/2021/04/16/xi-idjomi-bi-storja/"],
  ikel: ["Kliem u Storja", "https://kliemustorja.com/2022/09/29/l-ikel-fil-qwiel-u-fl-idjomi-maltin/"],
  antiki: ["Kliem u Storja", "https://kliemustorja.com/2022/11/15/qwiel-antiki/"],
  antiki2: ["Kliem u Storja", "https://kliemustorja.com/2023/01/11/qwiel-antiki-it-tieni-parti/"],
  zammit: ["Kliem u Storja", "https://kliemustorja.com/2026/05/05/il-malti-ta-temi-zammit/"],
  pairs: ["Kliem u Storja", "https://kliemustorja.com/2026/06/02/hobza-u-sikkina/"],
  miklem: ["Il-Miklem", "https://www.ilmiklem.com/il-hobz-malti-ii/"],
  miklem2: ["Il-Miklem", "https://www.ilmiklem.com/xoghol-il-bidwi-fmarzu-tal-1849/"],
  nsc: ["National Skills Council", "https://nscmalta.gov.mt/blog/general-news-1/hila-fil-qawl-59"],
  band: ["Mark Sciberras", "https://www.um.edu.mt/library/oar/handle/123456789/59268"],
  cachia: ["Pierre Cachia", "https://janes.scholasticahq.com/article/2266.pdf#page=2"],
};

export const isSource = (name: string) => name in SOURCES;

const ALL = idioms as unknown as Idiom[];
/** The ones this build shows. */
export const IDIOMS = DRAFTS ? ALL : ALL.filter((i) => i.approved);

const row = ({ slug, kind, topic, mt, literal, meaning, english, also, find }: Idiom): IdiomRow => ({ slug, kind, topic, mt, literal, meaning, english, also, find });
const byWords = new Map((words as unknown as [string, string, string, string, number, number][]).map((r) => [`${r[0]}|${r[5]}`, r[2]]));

/** In the order of the Maltese alphabet. */
export const idiomRows = (): IdiomRow[] => IDIOMS.map(row).sort((a, b) => a.mt.localeCompare(b.mt, "mt"));

/** The one the home page shows. */
export const homeIdiom = (): IdiomRow | undefined => {
  const i = IDIOMS.find((x) => x.slug === "ghandu-l-faham-miblul") ?? IDIOMS[0];
  return i && row(i);
};

/** A word as the file names it, and what the dictionary says it means. */
export function idiomWord(name: string): { w: string; hn: number; means: string } | null {
  const [id, here] = name.split("=");
  const m = /^(.+)-(\d+)$/.exec(id);
  const [w, hn] = m ? [m[1], Number(m[2])] : [id, 0];
  const gloss = byWords.get(`${w}|${hn}`);
  return gloss === undefined ? null : { w, hn, means: here ?? plainMeaning(firstMeaning(gloss)).replace(/\s*\([^)]*\)/g, "").split(";")[0] };
}

/** Everything the page of one expression shows, or null. */
export function idiomPage(slug: string) {
  const i = IDIOMS.find((x) => x.slug === slug);
  if (!i) return null;
  const order = idiomRows();
  const at = order.findIndex((x) => x.slug === slug);
  const near = order.filter((x) => x.topic === i.topic && x.slug !== slug);
  const from = near.findIndex((x) => x.mt.localeCompare(i.mt, "mt") > 0);
  return {
    ...i,
    words: i.words.map(idiomWord).filter((w) => w !== null),
    source: i.source ? SOURCES[i.source] : undefined,
    next: order.length > 1 ? order[(at + 1) % order.length] : undefined,
    // three more about the same thing, a different three from page to page
    similar: [0, 1, 2].map((n) => near[((from < 0 ? 0 : from) + n) % near.length]).filter((x, n, a) => x && a.indexOf(x) === n),
  };
}
export type IdiomPageData = NonNullable<ReturnType<typeof idiomPage>>;

/** The address of an expression's page. Permanent once it is live. */
export const idiomPath = (slug: string, lang: Lang) => `${href("idioms", lang)}/${slug}`;
