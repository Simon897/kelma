"use client";

import { Component, createRef, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import sensitiveWords from "@/data/source/sensitive-words.json";
import { ALPHABET, ARCHAIC_LABEL, FORM_LABEL, FORMS_H, GROUP_H, loadEntries, loadForms, paginate, ROW_GAP, OPENER_H, searchBook, wantsRelated, type Entry, type ExactResult, type Layout, type PageRow } from "@/lib/dizzjunarju-book";
import { fromTable, loadNear, loadRelated } from "@/lib/dizzjunarju-related";
import type { Dict, Lang } from "@/lib/i18n";
import { MISSED_DELAY_MS, missedWord, reportMissed } from "@/lib/missed-searches";
import { firstMeaning } from "@/lib/my-words";
import { sensitive } from "@/lib/sensitive-words";
import { BOOK_OPENED } from "@/lib/storage";
import { asset, SITE_NAME } from "@/lib/site";
import { wordHref } from "@/lib/word-href";
import { Logo } from "../Logo";
import { SaveRibbon } from "../mywords/Ribbon";
import ribbon from "../mywords/ribbon.module.css";
import { openSuggestBox } from "./SuggestBox";
import { BULK, OpenBoard, OpenShadow, PageBlock, smallBulk, ThickBook } from "./ThickBook";
import { plainMeaning } from "@/lib/plain-meaning";

/**
 * The Dizzjunarju as a book: pages that turn, letter tabs, a search that riffles to the word.
 *
 * Wide screens show the open book (two pages), scaled down to fit. Narrow ones show one page at a
 * time, sized to the screen. Everything that moves is driven by one requestAnimationFrame loop
 * (`kick`), which re-renders while a page is turning and stops when nothing is.
 */

const INK = "var(--color-ink)";
const SOFT = "var(--color-ink-soft)";
const PAPER = "var(--color-limestone-50)";
const SEA = "var(--color-sea)";
const SERIF = "var(--font-plex-serif), Georgia, serif";
const ink = (a: number) => `rgb(46 38 24 / ${a.toFixed(3)})`;
const PAPER_GRAIN = `repeating-linear-gradient(92deg, ${ink(0.02)} 0px, ${ink(0.02)} 1px, transparent 1px, transparent 3px), repeating-linear-gradient(2deg, ${ink(0.015)} 0px, ${ink(0.015)} 1px, transparent 1px, transparent 5px)`;
const curl = (to: string) => `linear-gradient(to ${to}, var(--color-limestone-50) 0%, var(--color-limestone-100) 46%, ${ink(0.4)} 50%, var(--color-limestone-300) 52%, var(--color-limestone-200) 100%)`;
/** Capitals for titles inside the book: the same style as .display-caps in app/globals.css. */
const display: CSSProperties = { fontFamily: "var(--font-sans)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.01em" };
/** Small labels beside a headword (n.m., pl.): the sans font, medium. Headwords and word forms are serif. */
const label: CSSProperties = { fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 13 };
/** The book's boards: the rim around the pages, and the back of the cover. */
const BOARD = "var(--color-book-deep)";
/** The cover's green, also used inside the book: the letter that opens a section, the current letter tab. */
const BOOK = "var(--color-book)";
/** The cover art: the cat on a limestone sill, cut paper on green cloth. 2:3, with its own border line. */
export const COVER_ART = asset("/media/dizzjunarju-cover.webp");
/** The last page: the cat asleep on a pile of books, inky paw prints across the paper. 2:3, on plain cream. */
const END_ART = asset("/media/dizzjunarju-end.webp");
/** The random-word button: a cream die with its own soft shadow, on a transparent background. 144px, shown at 48. */
const DICE_ART = asset("/media/dizzjunarju-dice.webp");

/**
 * The opening: the closed book rests on the table, seen from a corner; then the reader comes to stand
 * over it (`view`) while its cover swings open (`cover`, a little later). Times in ms.
 */
const OPENING = { pause: 650, view: 1250, coverFrom: 230, cover: 1270, reducedPause: 500, reducedFade: 250, tabs: 320 };
const EASE_VIEW = bezier(0.5, 0, 0.2, 1);
const EASE_COVER = bezier(0.5, 0, 0.3, 1);

/** CSS cubic-bezier(x1, y1, x2, y2) as a function of time 0..1. */
function bezier(x1: number, y1: number, x2: number, y2: number) {
  const at = (a: number, b: number, t: number) => 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (at(x1, x2, mid) < x) lo = mid;
      else hi = mid;
    }
    return at(y1, y2, (lo + hi) / 2);
  };
}
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** How the book is drawn for the space it has. */
interface Geo {
  /** one page at a time (narrow screens) */
  single: boolean;
  /** page width and height, px before scaling */
  W: number;
  H: number;
  /** side padding inside a page */
  pad: number;
  /** the open book is scaled down to fit; a single page never is */
  scale: number;
}
/** Around the open book's pages: room for the boards and page edges on the left, and those and the letter tabs on the right. */
const LEFT = BULK.over + BULK.dx;
const RIGHT = BULK.dx + 52;
/** The open book with its arrows, at full size, and its height besides the page's (globals.css, .dict-wait, repeats both). */
const FULL_WIDTH = 2 * 520 + LEFT + RIGHT + 152;
const TALLER = 2 * BULK.over + BULK.dy;
/** Below this the open book would be scaled under about 70%, too small to read: show one page instead. */
const SINGLE_BELOW = 900;
/**
 * One page at a time: what the page takes up besides the book's own page, so the whole thing
 * (header, search, letters, book, arrows) fits a phone screen without scrolling. Header 56, search
 * 48, letters 52, arrows 48, the boards and page edges 26, gaps and padding 50.
 */
const SINGLE_CHROME = 280;
/** The single page's boards and page edges, beside it and above and below it. */
const SMALL = smallBulk(325);
const ONE_WIDER = 2 * SMALL.over + SMALL.dx;
const ONE_TALLER = 2 * SMALL.over + SMALL.dy;
/** Widths on an entry's first line: the › after the labels (.dict-chev, less its -2 px margin), and the
 * five rarity dots (6 px each, 3 px apart). */
const CHEV_W = 15;
const DOTS_W = 42;

/**
 * The screen's height with the browser's bars showing (CSS 100svh), which an open on-screen keyboard
 * does not change. window.innerHeight does shrink under the keyboard on phones, so a search sent
 * from the home page (keyboard still up as the book loads) laid the pages out half as tall.
 */
function screenHeight(): number {
  try {
    const probe = document.createElement("div");
    probe.style.cssText = "position:fixed;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none";
    document.body.appendChild(probe);
    const h = probe.getBoundingClientRect().height;
    probe.remove();
    if (h > 0) return h;
  } catch {}
  return window.innerHeight;
}

interface Flip {
  from: number;
  to: number;
  dir: 1 | -1;
  t0: number;
  dur: number;
  p0: number;
  p1: number;
  /** held by the pointer at dragP */
  drag?: boolean;
  dragP: number;
  /** one of several pages riffling past on the way to a word */
  riffle?: boolean;
}
interface Sheet {
  key: string;
  /** page index, or "cover" */
  page: number | "cover";
  left: number;
  origin: string;
  transform: string;
  z: number;
  opacity: number;
  shade: string;
  blur: boolean;
  right: boolean;
  /** how much of the fold shadow at the spine shows (it fades in as the book opens) */
  fold?: number;
}
type Zone = "tr" | "br" | "tl" | "bl" | null;

/** How a special book looks: its cover and board colours, title and front-page blurb. */
export interface BookLook {
  title: string;
  blurb: string;
  book: string;
  board: string;
  /** set large on a plain cover instead of the cover picture: "k-t-b", "ark." */
  emblem: string;
}

/** A fixed theme: entries (rows of words.json) in it. A theme with a parent is a subtopic of it. */
export interface Theme {
  id: string;
  mt: string;
  en: string;
  parent?: string;
  rows: number[];
}

/** A subtopic shows only with at least this many words. */
const MIN_SUBTOPIC = 8;
/** word class filters: the label each one keeps */
const WORD_CLASS = { n: (pos: string) => pos.startsWith("n"), v: (pos: string) => pos === "v.", a: (pos: string) => pos === "aġġ." } as const;
type WordClass = keyof typeof WORD_CLASS;

interface BookProps {
  d: Dict;
  /** a special book: its own cover, colours and title */
  look?: BookLook;
  /** a special book's entries, chosen and ordered from the whole dictionary */
  select?: (all: Entry[]) => Entry[];
  /** the theme row below the book: word class, themes, and a theme the reader types */
  themes?: Theme[];
  /** the site language, sent with a search that found nothing (lib/missed-searches.ts) */
  lang?: Lang;
}

export class DictionaryBook extends Component<BookProps, { tick: number }> {
  state = { tick: 0 };

  private box = createRef<HTMLDivElement>();
  private probe = createRef<HTMLSpanElement>();
  /** the book's entries: the whole dictionary, or a special book's, then narrowed by word class and theme */
  private ents: Entry[] | null = null;
  /** the whole dictionary */
  private all: Entry[] | null = null;
  private theme: string | null = null;
  private wordClass: WordClass | null = null;
  private own: { text: string; rows: Set<number> } | null = null;
  private ownOpen = false;
  private ownText = "";
  private ownState: "idle" | "loading" | "off" = "idle";
  private layout: Layout | null = null;
  private geo: Geo = { single: false, W: 520, H: 760, pad: 38, scale: 1 };
  private boxWidth = 0;
  private boxHeight = 0;
  private fontProbe = 0;
  private headCtx: CanvasRenderingContext2D | null = null;
  private headFonts: { serif: string; sans: string } | null = null;
  private mounted = false;

  /** which view (spread, or page when single) is open */
  private cur = 0;
  /** 0 while the book is closed or opening, 1 once it lies open */
  private o = 0;
  /** when the opening started playing; null before it starts and after it ends */
  private openT0: number | null = null;
  private flips: Flip[] = [];
  private hl: { i: number; t0?: number; fixed?: boolean } | null = null;
  private pendHl: number | null = null;
  private hint: Zone = null;
  private drag: { f: Flip; dir: 1 | -1 } | null = null;
  private fadeT0: number | null = null;
  private swipe: { x: number; y: number } | null = null;
  private raf = 0;
  private reducedMotion = false;
  private observer: ResizeObserver | null = null;

  private q = "";
  private sugOpen = false;
  private sugIdx = 0;
  private exact: ExactResult = { raw: "", hits: [], isMaltese: false, malteseTop: false, via: {} };
  private related: { q: string; ids: number[] } | null = null;
  private relatedState: "idle" | "loading" | "ready" | "off" = "idle";
  /** related words for a Maltese word typed in full: only the vectors file, no model */
  private nearState: "idle" | "loading" | "ready" | "off" = "idle";
  private relatedWait: string | null = null;
  private relatedTimer: ReturnType<typeof setTimeout> | undefined;
  private missedTimer: ReturnType<typeof setTimeout> | undefined;
  /** forms.json has loaded: before that, a form ("kotba") would look like a search that found nothing */
  private formsIn = false;

  /* ---------- setup ---------- */

  componentDidMount() {
    this.mounted = true;
    try {
      this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {}
    try {
      if (sessionStorage.getItem(BOOK_OPENED)) this.o = 1;
    } catch {}
    this.measureBox();
    if (typeof ResizeObserver !== "undefined" && this.box.current) {
      this.observer = new ResizeObserver(() => this.measureBox());
      this.observer.observe(this.box.current);
    }
    window.addEventListener("resize", this.onResize);
    const arrival = this.readArrival();
    if (arrival?.q) this.q = arrival.q;
    loadEntries().then((ents) => {
      if (!this.mounted) return;
      this.all = ents;
      this.ents = this.pick();
      this.relayout();
      this.open();
      // Plurals, feminines and verb forms become searchable once their file arrives.
      const forms = loadForms(ents).then(() => {
        this.formsIn = true;
        if (!this.mounted || !this.q) return;
        this.exact = searchBook(ents, this.q);
        this.redraw();
      });
      // Sent from the home page: once the cover is open (and the forms are in), go to the word.
      if (arrival) {
        const opened = new Promise((r) => setTimeout(r, this.openingLength()));
        Promise.all([forms.catch(() => {}), opened]).then(() => this.mounted && this.arrive(arrival));
      }
    });
    // The page was laid out with whatever font was ready; lay it out again once the real one is.
    const again = () => this.mounted && this.fontWidth() !== this.fontProbe && this.relayout();
    try {
      document.fonts?.ready.then(again, again);
    } catch {}
  }

  componentWillUnmount() {
    this.mounted = false;
    this.observer?.disconnect();
    window.removeEventListener("resize", this.onResize);
    if (this.raf) cancelAnimationFrame(this.raf);
    clearTimeout(this.relatedTimer);
    clearTimeout(this.missedTimer);
  }

  private get c() {
    return { book: this.props.look?.book ?? BOOK, board: this.props.look?.board ?? BOARD };
  }

  /** The entries this book shows now. */
  private pick(): Entry[] {
    let list = this.props.select ? this.props.select(this.all!) : this.all!;
    if (this.wordClass) {
      const keep = WORD_CLASS[this.wordClass];
      list = list.filter((e) => keep(e.pos));
    }
    if (this.theme === "own" && this.own) {
      const rows = this.own.rows;
      list = list.filter((e) => rows.has(e.ri));
    } else if (this.theme) {
      const t = this.props.themes?.find((x) => x.id === this.theme);
      if (t) {
        const rows = new Set(t.rows);
        list = list.filter((e) => rows.has(e.ri));
      }
    }
    return list;
  }
  /** A new theme or word class: a new set of pages, opened at the first word. */
  private reselect() {
    if (!this.all) return;
    this.ents = this.pick();
    this.layout = null;
    this.hl = null;
    this.related = null;
    this.setQuery("", false);
    this.relayout();
    if (this.layout && this.ents.length) this.cur = this.viewOf(0);
    this.redraw();
  }
  private setTheme(id: string | null) {
    this.theme = id;
    if (id !== "own") this.ownOpen = false;
    this.reselect();
  }
  private async runOwn() {
    const text = this.ownText.trim();
    if (!text || !this.all) return;
    this.ownState = "loading";
    this.redraw();
    try {
      const engine = await loadRelated(this.all);
      const ids = await engine.theme(text);
      this.own = { text, rows: new Set(ids.map((id) => this.all![id].ri)) };
      this.ownState = "idle";
      this.setTheme("own");
    } catch (e) {
      this.ownState = "off";
      console.warn("[dizzjunarju] typed themes are off:", e);
      this.redraw();
    }
  }

  private redraw() {
    if (this.mounted) this.setState({ tick: performance.now() });
  }

  /** A turned phone changes the screen's height without always changing the book's width. */
  private onResize = () => this.measureBox();

  /** Sizes the book for the space it has. A change of page size means new page breaks. */
  private measureBox() {
    const w = this.box.current?.clientWidth ?? 0;
    const h = screenHeight();
    if (!w || (w === this.boxWidth && h === this.boxHeight)) return;
    this.boxWidth = w;
    this.boxHeight = h;
    const was = this.geo;
    if (w >= SINGLE_BELOW) this.geo = { single: false, W: 520, H: 760, pad: 38, scale: Math.min(1, w / FULL_WIDTH) };
    else {
      const W = Math.min(520, w - 48);
      this.geo = { single: true, W, H: Math.max(300, Math.min(760, h - SINGLE_CHROME)), pad: W < 440 ? 22 : 38, scale: 1 };
    }
    if (was.single !== this.geo.single || was.W !== this.geo.W || was.H !== this.geo.H) this.relayout();
    else this.redraw();
  }

  private measurer(): (s: string) => number {
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = document.createElement("canvas").getContext("2d");
      const family = this.probe.current ? getComputedStyle(this.probe.current).fontFamily : "system-ui, sans-serif";
      if (ctx) ctx.font = `15px ${family}`;
    } catch {}
    return (s) => (ctx ? ctx.measureText(s).width : s.length * 7.6);
  }
  /** Whether an entry's first line has room for its root on this page size. On a phone a long headword
   * (ikkomplementa v. għerq: k-m-p-l-j) would push the › and the rarity dots off the page, so the root
   * gives way: it is the least needed part of the line, and the word's own page shows it. */
  private rootFits(word: string, hn: number, pos: string, root: string): boolean {
    if (!this.headCtx) {
      try {
        this.headCtx = document.createElement("canvas").getContext("2d");
      } catch {}
      // the font variables are set on the page's wrapper, so read them inside the book
      const css = getComputedStyle(this.probe.current ?? document.documentElement);
      this.headFonts = {
        serif: css.getPropertyValue("--font-plex-serif").trim() || "Georgia, serif",
        sans: css.getPropertyValue("--font-sans").trim() || "system-ui, sans-serif",
      };
    }
    const ctx = this.headCtx;
    const f = this.headFonts!;
    const w = (s: string, font: string) => {
      if (!ctx) return s.length * 8;
      ctx.font = font;
      return ctx.measureText(s).width;
    };
    const { W, pad } = this.geo;
    const room = W - 2 * pad - 4;
    // the headword (and its homonym number), the labels, the root, the ›, the dots, and the gaps between
    const used =
      w(word, `700 18px ${f.serif}`) +
      (hn > 0 ? w(String(hn), `600 11px ${f.sans}`) + 1 : 0) +
      w(pos, `500 13px ${f.sans}`) +
      w(`${this.props.d.dictRoot}: ${root}`, `500 12px ${f.sans}`) +
      CHEV_W +
      DOTS_W +
      5 * 8;
    return used <= room;
  }
  private fontWidth(): number {
    return this.measurer()("abcdefghijklmnopqrstuvwxyz ċġħż;,.");
  }

  /** Breaks the entries into pages for the current page size, keeping the reader on the same word. */
  private relayout() {
    if (!this.ents) return;
    const { single, W, H, pad } = this.geo;
    const first = this.firstEntryInView();
    this.fontProbe = this.fontWidth();
    // A short book (a theme, the old words) packs its pages: no big letter opening each section.
    this.layout = paginate(this.ents, { lineWidth: W - 2 * pad - 4, rowsHeight: H - 100, perView: single ? 1 : 2, openers: this.ents.length > 600 }, this.measurer());
    this.flips = [];
    this.drag = null;
    this.cur = first != null ? this.viewOf(first) : Math.min(this.cur, this.views() - 1);
    this.redraw();
  }
  private per() {
    return this.geo.single ? 1 : 2;
  }
  private views() {
    return this.layout ? this.layout.pages.length / this.per() : 1;
  }
  private viewOf(entry: number) {
    return Math.floor(this.layout!.wordPage[entry] / this.per());
  }
  private firstEntryInView(): number | null {
    if (!this.layout) return null;
    for (let p = this.cur * this.per(); p < (this.cur + 1) * this.per(); p++) {
      const row = this.layout.pages[p]?.rows.find((r) => r.kind === "entry");
      if (row && row.kind === "entry") return row.i;
    }
    return null;
  }

  /** Plays the opening, once a visit (the user, 2026-12-27): after that the book already lies open. */
  private open() {
    if (this.o >= 1) return;
    try {
      sessionStorage.setItem(BOOK_OPENED, "1");
    } catch {}
    this.openT0 = performance.now();
    this.kick();
  }
  private openingLength() {
    if (this.o >= 1) return 0;
    return this.reducedMotion ? OPENING.reducedPause + OPENING.reducedFade : OPENING.pause + OPENING.coverFrom + OPENING.cover;
  }
  /** Where the opening has got to. Before it starts, everything is at its closed position. */
  private opening(now: number) {
    const reduced = this.reducedMotion;
    const t = this.openT0 == null ? -1 : now - this.openT0 - (reduced ? OPENING.reducedPause : OPENING.pause);
    const tabsT = clamp01((t - (reduced ? 0 : OPENING.coverFrom + OPENING.cover - OPENING.tabs)) / (reduced ? OPENING.reducedFade : OPENING.tabs));
    return {
      reduced,
      /** reduced motion: the closed book cross-fades to the open one */
      fade: reduced ? clamp01(t / OPENING.reducedFade) : 0,
      /** 0 seen from a corner, 1 from above */
      view: reduced ? 0 : EASE_VIEW(clamp01(t / OPENING.view)),
      /** the front cover, 0 closed to 1 lying open */
      cover: reduced ? 0 : EASE_COVER(clamp01((t - OPENING.coverFrom) / OPENING.cover)),
      tabs: reduced ? tabsT : 1 - Math.pow(1 - tabsT, 2),
    };
  }

  /* ---------- animation ---------- */

  private ease(t: number) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }
  private progress(f: Flip, now: number) {
    if (f.drag) return f.dragP;
    const t = Math.max(0, Math.min(1, (now - f.t0) / f.dur));
    return f.p0 + (f.p1 - f.p0) * this.ease(t);
  }

  private kick() {
    if (this.raf) return;
    const step = () => {
      this.raf = 0;
      const now = performance.now();
      let active = false;
      if (this.openT0 != null) {
        if (now - this.openT0 >= this.openingLength()) {
          this.o = 1;
          this.openT0 = null;
        } else active = true;
      }
      for (let k = this.flips.length - 1; k >= 0; k--) {
        const f = this.flips[k];
        if (!f.drag && now >= f.t0 + f.dur) {
          if (f.p1 === 0) this.cur = f.from; // a dragged corner let go before halfway: the page falls back
          this.flips.splice(k, 1);
        }
      }
      if (this.flips.length) active = true;
      else if (this.pendHl != null) {
        this.hl = { i: this.pendHl, t0: now };
        this.pendHl = null;
      }
      if (this.hl?.t0 != null && now - this.hl.t0 < 1800) active = true;
      if (this.fadeT0 != null) {
        if (now - this.fadeT0 >= 260) this.fadeT0 = null;
        else active = true;
      }
      this.redraw();
      if (active && this.mounted) this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  private clearMarks() {
    this.hint = null;
    this.hl = null;
    this.pendHl = null;
  }
  private flip(from: number, to: number, dir: 1 | -1, t0: number, dur: number, riffle = false): Flip {
    return { from, to, dir, t0, dur, p0: 0, p1: 1, dragP: 0, riffle };
  }

  private turn(dir: 1 | -1) {
    if (this.o < 1 || !this.layout) return;
    const target = this.cur + dir;
    if (target < 0 || target > this.views() - 1) return;
    const now = performance.now();
    this.clearMarks();
    if (this.reducedMotion) {
      this.flips = [];
      this.cur = target;
      this.fadeT0 = now;
      this.kick();
      return;
    }
    if (this.flips.length && this.flips[0].dir !== dir) this.flips = [];
    this.flips.push(this.flip(this.cur, target, dir, now, 560));
    this.cur = target;
    this.kick();
  }

  /** Goes to a view, riffling through the pages in between, then marks the entry asked for. */
  private jump(target: number, highlight: number | null) {
    if (!this.layout) return;
    if (this.o < 1) {
      // Searching or jumping while the cover is still opening: skip the rest of it.
      this.o = 1;
      this.openT0 = null;
    }
    target = Math.max(0, Math.min(this.views() - 1, target));
    const now = performance.now();
    const d = target - this.cur;
    this.clearMarks();
    if (this.reducedMotion) {
      this.flips = [];
      this.cur = target;
      this.fadeT0 = now;
      if (highlight != null) this.hl = { i: highlight, fixed: true };
      this.kick();
      return;
    }
    if (d === 0) {
      if (highlight != null) {
        this.flips = [];
        this.hl = { i: highlight, t0: now };
      }
      this.kick();
      return;
    }
    this.pendHl = highlight;
    const dir = d > 0 ? 1 : -1;
    this.flips = [];
    if (Math.abs(d) <= 1) this.flips.push(this.flip(this.cur, target, dir, now, 560));
    else {
      const n = Math.min(6, Math.abs(d));
      let prev = this.cur;
      for (let k = 1; k <= n; k++) {
        const to = Math.round(this.cur + (d * k) / n);
        if (to !== prev) {
          this.flips.push(this.flip(prev, to, dir, now + (k - 1) * 75, 330, true));
          prev = to;
        }
      }
    }
    this.cur = target;
    this.kick();
  }

  /**
   * A link can open the book on a word: ?q=bebbux searches for it, ?random=1 opens a random word
   * (the home page's search and dice). The address is then put back to the plain page, so a reload
   * or a shared link from here doesn't repeat it.
   */
  private readArrival(): { q?: string; random?: true } | null {
    try {
      const p = new URLSearchParams(window.location.search);
      const q = (p.get("q") ?? "").trim().slice(0, 60);
      const random = p.has("random");
      if (!q && !random) return null;
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.hash);
      return q ? { q } : { random: true };
    } catch {
      return null;
    }
  }
  /** A Maltese word or one of its forms goes straight to its entry; anything else (English) shows the choices. */
  private arrive(a: { q?: string; random?: true }) {
    if (!this.ents || !this.layout) return;
    if (a.random) return this.openRandom();
    if (this.q !== a.q) return; // the reader has already typed something else
    const found = searchBook(this.ents, a.q!);
    if (found.isMaltese && found.malteseTop && found.hits.length) return this.pickWord(found.hits[0]);
    this.setQuery(a.q!, true);
    this.redraw();
  }

  /** The dice: any word but the ones never shown unasked (lib/sensitive-words.ts). */
  private openRandom() {
    if (!this.ents || !this.layout) return;
    const { never } = sensitive(sensitiveWords);
    let i = 0;
    do i = Math.floor(Math.random() * this.ents.length);
    while (never(this.ents[i].w));
    this.setQuery("", false);
    this.jump(this.viewOf(i), i);
    this.redraw();
  }

  private pickWord(i: number) {
    if (!this.ents) return;
    this.setQuery(this.ents[i].w, false);
    this.jump(this.viewOf(i), i);
    this.redraw();
  }

  /* ---------- dragging a page corner (open book), swiping (single page) ---------- */

  private zone(e: PointerEvent<HTMLDivElement>): { x: number; z: Zone } {
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    let z: Zone = null;
    if (y < 0.16 || y > 0.84) {
      if (x > 0.885 && x <= 1) z = y < 0.5 ? "tr" : "br";
      else if (x < 0.115 && x >= 0) z = y < 0.5 ? "tl" : "bl";
    }
    return { x, z };
  }
  private dragProgress(x: number, dir: 1 | -1) {
    const c = Math.max(-1, Math.min(1, dir > 0 ? 2 * x - 1 : 1 - 2 * x));
    return Math.acos(c) / Math.PI;
  }
  private onDown = (e: PointerEvent<HTMLDivElement>) => {
    this.closeSuggestions();
    if (this.geo.single) {
      this.swipe = { x: e.clientX, y: e.clientY };
      return;
    }
    if (this.o < 1 || this.reducedMotion) return;
    // a word or its ribbon near a corner: that's a tap on it, not a hand on the page
    if ((e.target as Element).closest("a, button")) return;
    const h = this.zone(e);
    if (!h.z) return;
    const dir = h.z[1] === "r" ? 1 : -1;
    const target = this.cur + dir;
    if (target < 0 || target > this.views() - 1) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    this.flips = [];
    this.clearMarks();
    const f: Flip = { from: this.cur, to: target, dir, t0: 0, dur: 0, p0: 0, p1: 1, drag: true, dragP: this.dragProgress(h.x, dir) };
    this.flips.push(f);
    this.cur = target;
    this.drag = { f, dir };
    this.kick();
  };
  private onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (this.geo.single) return;
    const h = this.zone(e);
    if (this.drag) {
      this.drag.f.dragP = this.dragProgress(h.x, this.drag.dir);
      return;
    }
    let z = h.z;
    if (this.o < 1 || this.flips.length || this.reducedMotion) z = null;
    if (z && z[1] === "r" && this.cur >= this.views() - 1) z = null;
    if (z && z[1] === "l" && this.cur <= 0) z = null;
    if (z !== this.hint) {
      this.hint = z;
      this.redraw();
    }
  };
  private onUp = (e: PointerEvent<HTMLDivElement>) => {
    if (this.swipe) {
      const dx = e.clientX - this.swipe.x;
      const dy = e.clientY - this.swipe.y;
      this.swipe = null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > 1.5 * Math.abs(dy)) this.turn(dx < 0 ? 1 : -1);
      return;
    }
    if (!this.drag) return;
    const f = this.drag.f;
    this.drag = null;
    const p = f.dragP;
    f.drag = false;
    f.p0 = p;
    f.p1 = p > 0.5 ? 1 : 0;
    f.t0 = performance.now();
    f.dur = 160 + 400 * Math.abs(f.p1 - p);
    this.kick();
  };
  private onLeave = () => {
    this.swipe = null;
    if (this.drag || !this.hint) return;
    this.hint = null;
    this.redraw();
  };

  /* ---------- search ---------- */

  private setQuery(q: string, open: boolean) {
    this.q = q;
    this.sugOpen = open;
    this.sugIdx = 0;
    this.exact = this.ents ? searchBook(this.ents, q) : { raw: "", hits: [], isMaltese: false, malteseTop: false, via: {} };
    if (open && wantsRelated(this.exact) && this.related?.q !== this.exact.raw) this.wantRelated(this.exact.raw);
    else if (open && this.exact.same?.length && this.related?.q !== this.exact.raw && this.nearState !== "off") this.wantNear(this.exact.raw, this.exact.same);
    if (open) this.watchMissed();
  }
  /**
   * A search that found nothing is reported once typing pauses, so only finished searches count, and
   * only in the whole dictionary (a special book or a theme holds fewer words), once its forms are in.
   */
  private watchMissed() {
    clearTimeout(this.missedTimer);
    if (this.props.select || this.theme || this.wordClass || !this.formsIn) return;
    const q = this.q;
    this.missedTimer = setTimeout(() => {
      if (!this.mounted || this.q !== q) return;
      const word = missedWord(this.exact);
      if (word) reportMissed(word, this.props.lang ?? "mt");
    }, MISSED_DELAY_MS);
  }
  private closeSuggestions() {
    if (!this.sugOpen) return;
    this.sugOpen = false;
    this.redraw();
  }
  /**
   * Related words wait for a pause in typing. One English word in the table worked out in advance needs
   * nothing more (fromTable); anything else waits for the model too, the first time for its download.
   */
  private wantRelated(raw: string) {
    this.relatedWait = raw;
    clearTimeout(this.relatedTimer);
    this.relatedTimer = setTimeout(async () => {
      try {
        let found = await fromTable(raw, this.all!);
        if (!found && this.relatedState !== "off") {
          if (this.relatedState === "idle") {
            this.relatedState = "loading";
            this.redraw();
          }
          const engine = await loadRelated(this.all!);
          this.relatedState = "ready";
          found = await engine.search(raw);
        }
        // related words come from the whole dictionary; the book shows those it has
        const pos = new Map(this.ents!.map((e, i) => [e.ri, i]));
        const ids = (found ?? []).map((id) => pos.get(this.all![id].ri)).filter((i): i is number => i != null);
        if (this.relatedWait === raw) this.related = { q: raw, ids };
      } catch (e) {
        this.relatedState = "off";
        // no related words for this search, and no asking again for it
        if (this.relatedWait === raw) this.related = { q: raw, ids: [] };
        console.warn("[dizzjunarju] related words are off:", e);
      }
      if (this.relatedWait === raw) this.relatedWait = null;
      this.redraw();
    }, 350);
  }
  /** A Maltese word's related words: the entries whose meanings are closest to its own (no model to download). */
  private wantNear(raw: string, same: number[]) {
    this.relatedWait = raw;
    clearTimeout(this.relatedTimer);
    this.relatedTimer = setTimeout(async () => {
      try {
        if (this.nearState === "idle") {
          this.nearState = "loading";
          this.redraw();
        }
        const engine = await loadNear(this.all!);
        this.nearState = "ready";
        // the word's entries in the whole dictionary, and back to the book's own
        const inAll = new Map(this.all!.map((e, i) => [e.ri, i]));
        const pos = new Map(this.ents!.map((e, i) => [e.ri, i]));
        const ids = engine
          .near(same.map((i) => inAll.get(this.ents![i].ri)!))
          .map((id) => pos.get(this.all![id].ri))
          .filter((i): i is number => i != null);
        if (this.relatedWait === raw) this.related = { q: raw, ids };
      } catch (e) {
        this.nearState = "off";
        console.warn("[dizzjunarju] related words for Maltese words are off:", e);
      }
      if (this.relatedWait === raw) this.relatedWait = null;
      this.redraw();
    }, 200);
  }
  /** What the dropdown shows: direct matches, then related words that aren't already there. */
  private results() {
    const exact = this.exact.hits;
    let related: number[] = [];
    let head = "";
    // nothing found: the same consonants with other vowels (rumużulji -> rimiżolja), under "Did you mean"
    if (!exact.length && this.exact.vowel?.length) return { exact, related: this.exact.vowel, head: this.props.d.dictDidYouMean, all: this.exact.vowel };
    if (wantsRelated(this.exact)) {
      if (this.related?.q === this.exact.raw) {
        related = this.related.ids.filter((i) => !exact.includes(i)).slice(0, 4);
        if (related.length) head = this.props.d.dictRelated;
      } else if (this.relatedState === "loading") head = this.props.d.dictRelatedLoading;
    } else if (this.exact.same?.length) {
      if (this.related?.q === this.exact.raw) {
        related = this.related.ids.filter((i) => !exact.includes(i)).slice(0, 4);
        if (related.length) head = this.props.d.dictRelated;
      } else if (this.nearState === "loading") head = this.props.d.dictRelatedLoading;
    }
    return { exact, related, head, all: [...exact, ...related] };
  }

  private onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).tagName === "INPUT") {
      const all = this.results().all;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        this.sugIdx = Math.min(all.length - 1, this.sugIdx + 1);
        this.redraw();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        this.sugIdx = Math.max(0, this.sugIdx - 1);
        this.redraw();
      } else if (e.key === "Enter") {
        if (all.length) {
          e.preventDefault();
          this.pickWord(all[Math.min(this.sugIdx, all.length - 1)]);
        }
      } else if (e.key === "Escape") this.closeSuggestions();
      return;
    }
    if (e.key === "ArrowRight") {
      e.preventDefault();
      this.turn(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      this.turn(-1);
    }
  };

  /* ---------- drawing ---------- */

  /** Light across a page as it lifts. */
  private light(onRight: boolean, s: number) {
    if (s < 0.01) return "none";
    return `linear-gradient(${onRight ? "to right" : "to left"}, ${ink(0.3 * s)} 0%, ${ink(0.08 * s)} 45%, rgb(255 255 255 / ${(0.55 * s).toFixed(3)}) 78%, ${ink(0.14 * s)} 100%)`;
  }
  /** The shadow a lifted page throws on the page under it. */
  private cast(onRight: boolean, angle: number | null) {
    if (angle == null) return "none";
    const rad = (angle * Math.PI) / 180;
    const d = this.geo.W * Math.cos(rad);
    return `linear-gradient(${onRight ? "to right" : "to left"}, ${ink(0)} ${Math.max(0, d - 8).toFixed(1)}px, ${ink(0.28 * Math.sin(rad))} ${d.toFixed(1)}px, ${ink(0)} ${(d + 120).toFixed(1)}px)`;
  }

  /** Every sheet to draw this frame: the pages lying flat, then any in the air. */
  private sheets(now: number): Sheet[] {
    const { single, W } = this.geo;
    const flat = (page: number | "cover", right: boolean, over: Partial<Sheet> = {}): Sheet => ({
      key: `flat-${page}`,
      page,
      right,
      left: right && !single ? W : 0,
      origin: "center center",
      transform: "none",
      z: 1,
      opacity: 1,
      shade: "none",
      blur: false,
      ...over,
    });
    const fl = this.flips.map((f) => ({ f, p: this.progress(f, now) }));
    const fade = this.fadeT0 != null ? Math.max(0.05, Math.min(1, (now - this.fadeT0) / 260)) : 1;
    const out: Sheet[] = [];

    if (single) {
      // One page: a turning page swings away about its left edge and fades as it goes.
      const forward = !fl.length || fl[0].f.dir > 0;
      const base = !fl.length ? this.cur : forward ? fl[fl.length - 1].f.to : fl[0].f.from;
      let lowest: number | null = null;
      const leaves = fl.map((x, k) => {
        const p = forward ? x.p : 1 - x.p;
        const a = 100 * p;
        if (a > 0.5 && (lowest == null || a < lowest)) lowest = a;
        return flat(forward ? x.f.from : x.f.to, true, {
          key: `leaf-${k}`,
          origin: "left center",
          transform: `rotateY(${(-a).toFixed(2)}deg)`,
          z: forward ? 200 - k : 200 + k,
          opacity: 1 - Math.max(0, (p - 0.55) / 0.45),
          shade: this.light(true, Math.sin((Math.min(a, 90) * Math.PI) / 180)),
          blur: !!x.f.riffle,
        });
      });
      out.push(flat(base, true, { opacity: fade, shade: this.cast(true, lowest) }), ...leaves);
      return out;
    }

    let L = this.cur * 2;
    let R = this.cur * 2 + 1;
    if (fl.length) {
      if (fl[0].f.dir > 0) {
        L = fl[0].f.from * 2;
        R = fl[fl.length - 1].f.to * 2 + 1;
      } else {
        R = fl[0].f.from * 2 + 1;
        L = fl[fl.length - 1].f.to * 2;
      }
    }
    let rs: number | null = null;
    let ls: number | null = null;
    const leaves = fl.map((x, k) => {
      const th = 180 * x.p;
      const front = th < 90;
      const a = front ? th : 180 - th;
      const fwd = x.f.dir > 0;
      const onRight = fwd === front;
      const page = fwd ? (front ? x.f.from * 2 + 1 : x.f.to * 2) : front ? x.f.from * 2 : x.f.to * 2 + 1;
      if (a > 0.5) {
        if (onRight) rs = rs == null || a < rs ? a : rs;
        else ls = ls == null || a < ls ? a : ls;
      }
      const last = k === fl.length - 1;
      return flat(page, page % 2 === 1, {
        key: `leaf-${k}`,
        left: onRight ? W : 0,
        origin: onRight ? "left center" : "right center",
        transform: `rotateY(${(onRight ? -a : a).toFixed(2)}deg)`,
        z: front ? 200 - k : 200 + k,
        shade: this.light(onRight, Math.sin((a * Math.PI) / 180)),
        blur: !!x.f.riffle && !(last && !front),
      });
    });
    out.push(flat(L, false, { shade: this.cast(false, ls), opacity: fade }), flat(R, true, { shade: this.cast(true, rs), opacity: fade }), ...leaves);
    return out;
  }

  private dots(tier: number, label: string) {
    return (
      <span role="img" aria-label={label} style={{ display: "flex", flexShrink: 0, gap: 3, alignSelf: "center" }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} style={{ width: 6, height: 6, borderRadius: 9999, background: tier >= n ? INK : "var(--color-limestone-400)" }} />
        ))}
      </span>
    );
  }

  /** An entry's first line. `link`: the headword links to the word's own page (not for the legend's sample). */
  private entryHead(word: string, hn: number, pos: string, root: string, tier: number, mark?: { width: string; background: string }, archaic = false, link = false) {
    const d = this.props.d;
    const posText = pos + (archaic ? (pos ? " " : "") + ARCHAIC_LABEL : "");
    const showRoot = root !== "" && (!link || this.rootFits(word, hn, posText, root));
    const head = (
      <>
        <span lang="mt" style={{ position: "relative", fontFamily: SERIF, fontWeight: 700, fontSize: 18, lineHeight: "24px", color: INK }}>
          {word}
        </span>
        {hn > 0 && <span style={{ position: "relative", top: -7, marginLeft: 1, fontWeight: 600, fontSize: 11, lineHeight: "12px", color: SOFT }}>{hn}</span>}
      </>
    );
    return (
      <div style={{ display: "flex", alignItems: "baseline", gap: 8, height: 24, whiteSpace: "nowrap" }}>
        <span style={{ position: "relative", display: "inline-block" }}>
          {mark && <span aria-hidden style={{ position: "absolute", left: -3, top: 3, bottom: 0, width: mark.width, background: mark.background, borderRadius: 2 }} />}
          {link ? (
            // a plain link (word pages have no client-side navigation files); the padding makes a 44 px
            // target without moving the line
            <a href={wordHref(word, hn)} className="dict-word" style={{ position: "relative", paddingBlock: 10, color: INK, textDecoration: "none" }}>
              {head}
            </a>
          ) : (
            head
          )}
        </span>
        <span lang="mt" style={{ ...label, color: SOFT }}>
          {posText}
        </span>
        {showRoot && (
          <span style={{ fontSize: 12, fontWeight: 500, color: SOFT }}>
            {d.dictRoot}: <span lang="mt">{root}</span>
          </span>
        )}
        {link && (
          // the sign that the headword opens a page (phones have no hover); a second way in for a thumb,
          // hidden from screen readers and the keyboard, which have the headword's own link
          <a href={wordHref(word, hn)} className="dict-chev" aria-hidden tabIndex={-1}>
            ›
          </a>
        )}
        <span style={{ flexGrow: 1 }} />
        {this.dots(tier, d.dictLevel(tier))}
      </div>
    );
  }

  private row(r: PageRow, k: number, now: number): ReactNode {
    if (r.kind === "opener")
      return (
        <div key={`o${k}`} style={{ height: OPENER_H, marginBottom: ROW_GAP, display: "flex", alignItems: "center", gap: 16 }}>
          <div lang="mt" style={{ ...display, width: 72, height: 72, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: this.c.book, color: PAPER, border: `2px solid ${INK}`, borderRadius: 2, boxShadow: "var(--shadow-block)", fontSize: 30, lineHeight: 1 }}>
            {r.letter}
          </div>
          <div style={{ flexGrow: 1, height: 2, background: INK }} />
        </div>
      );
    if (r.kind === "group")
      return (
        <div key={"g" + k} lang="mt" style={{ height: GROUP_H, marginBottom: ROW_GAP, display: "flex", alignItems: "flex-end", borderBottom: "2px solid " + this.c.book }}>
          <span style={{ ...display, fontSize: 17, lineHeight: "26px", color: this.c.book, letterSpacing: "0.08em" }}>{r.label}</span>
        </div>
      );
    const e = this.ents![r.i];
    let mark: { width: string; background: string } | undefined;
    if (this.hl?.i === r.i) {
      // The found word gets a highlighter stroke that sweeps across, then settles paler.
      let w = 1;
      let a = 0.5;
      if (!this.hl.fixed && this.hl.t0 != null) {
        const dt = now - this.hl.t0;
        w = 1 - Math.pow(1 - Math.max(0, Math.min(1, dt / 450)), 3);
        a = dt < 450 ? 0.55 : Math.max(0.2, 0.55 - ((dt - 450) / 1200) * 0.35);
      }
      mark = { width: `calc((100% + 6px) * ${w.toFixed(3)})`, background: `color-mix(in srgb, var(--color-tile-present) ${(a * 100).toFixed(1)}%, transparent)` };
    }
    return (
      <div key={r.i} style={{ position: "relative", height: r.h, marginBottom: ROW_GAP, "--margin": `${this.geo.pad}px` } as CSSProperties}>
        {this.entryHead(e.w, e.hn, e.pos, e.group ? "" : e.root, e.tier, mark, e.archaic, true)}
        <SaveRibbon w={e.w} hn={e.hn} pos={e.pos} gloss={firstMeaning(e.gloss)} d={this.props.d} className={ribbon.margin} />
        {e.forms.length > 0 && (
          <div lang="mt" style={{ height: FORMS_H, fontSize: 14, lineHeight: `${FORMS_H}px`, color: SOFT, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {e.forms.map(([kind, forms], k) => (
              <span key={kind}>
                {k > 0 && " · "}
                <span style={label}>{FORM_LABEL[kind] ?? kind}</span> <span style={{ fontFamily: SERIF, color: INK }}>{forms}</span>
              </span>
            ))}
          </div>
        )}
        <div title={r.full || undefined}>
          {r.lines.map((line, n) => (
            <div key={n} style={{ height: 21, fontSize: 15, lineHeight: "21px", color: INK, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {line}
            </div>
          ))}
        </div>
      </div>
    );
  }

  private frontPage() {
    const d = this.props.d;
    const small = this.geo.W < 440;
    return (
      <div style={{ position: "absolute", inset: 0, overflowY: "auto", padding: small ? "28px 22px 20px" : "56px 48px 0", display: "flex", flexDirection: "column", gap: small ? 16 : 24 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div lang="mt" style={{ ...display, fontSize: small ? 28 : 36, lineHeight: "40px" }}>
            {this.props.look?.title ?? d.dictTitle}
          </div>
          <div style={{ fontSize: small ? 16 : 18, lineHeight: small ? "24px" : "29px", color: SOFT }}>{this.props.look?.blurb ?? d.dictFrontBlurb}</div>
        </div>
        <div style={{ height: 2, flexShrink: 0, background: INK }} />
        <div style={{ ...display, fontSize: 20, lineHeight: "28px" }}>{d.dictHowTitle}</div>
        <div style={{ padding: 16, background: "var(--color-limestone-100)", border: `1px solid ${SOFT}`, borderRadius: 2 }}>
          {this.entryHead(d.dictSampleWord, 0, "n.m.", "k-t-b", 1)}
          <div style={{ fontSize: 15, lineHeight: "21px" }}>{d.dictSampleMeaning}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 15, lineHeight: "22px" }}>
          <div>
            {d.dictLegend.map(([abbr, name], k) => (
              <span key={abbr}>
                {k > 0 && " · "}
                <strong lang="mt">{abbr}</strong> {name}
              </span>
            ))}
          </div>
          {d.dictLegendNotes.map(([term, text]) => (
            <div key={term}>
              <strong>{term}</strong> — {text}
            </div>
          ))}
          <div style={{ color: SOFT }}>{d.dictLegendSource}</div>
        </div>
      </div>
    );
  }

  /**
   * The cover and the end page are 2:3 pictures. A page close to that shape stretches the picture to
   * fit, keeping all of it; a squatter page (a short phone) crops it from the top, keeping the cat.
   */
  private artFits(W = this.geo.W, H = this.geo.H) {
    return Math.abs(W / H / (2 / 3) - 1) < 0.12;
  }

  /** The last page of the book: a small reward for getting there. */
  private endPage() {
    const d = this.props.d;
    const stretch = this.artFits();
    return (
      <div role="img" aria-label={d.dictEndAlt} style={{ position: "absolute", inset: 0, backgroundImage: `url(${END_ART})`, backgroundSize: stretch ? "100% 100%" : "cover", backgroundPosition: "center bottom" }}>
        {/* in the clear patch of paper to the left of the paw prints */}
        {stretch && (
          <div lang="mt" style={{ ...display, position: "absolute", left: "11%", top: "37%", fontSize: this.geo.W < 440 ? 18 : 24, lineHeight: 1, color: INK }}>
            {d.dictEnd}
          </div>
        )}
      </div>
    );
  }

  /**
   * The face of the front cover: the cover art with the title set over its empty top third.
   */
  private cover({ W, H }: Pick<Geo, "W" | "H"> = this.geo) {
    const d = this.props.d;
    const look = this.props.look;
    const small = W < 440;
    const stretch = this.artFits(W, H);
    return (
      <div role="img" aria-label={look ? look.title : `${d.dictTitle}. ${d.dictCatAlt}`} style={{ position: "absolute", inset: 0, overflow: "hidden", backgroundColor: this.c.book, backgroundImage: look ? undefined : `url(${COVER_ART})`, backgroundSize: stretch ? "100% 100%" : "cover", backgroundPosition: "center bottom" }}>
        {look && (
          <div aria-hidden lang="mt" style={{ ...display, position: "absolute", left: small ? 14 : 22, right: small ? 14 : 22, bottom: small ? 14 : 22, top: "34%", border: `2px solid color-mix(in srgb, ${PAPER} 55%, transparent)`, borderRadius: 2, display: "flex", alignItems: "center", justifyContent: "center", color: PAPER, fontSize: small ? 40 : 64, letterSpacing: "0.08em" }}>
            {look.emblem}
          </div>
        )}
        <div style={{ position: "absolute", left: 0, right: 0, top: !stretch ? 18 : small ? "8%" : "11%", display: "flex", flexDirection: "column", alignItems: "center", gap: small ? 10 : 16, color: PAPER }}>
          <div lang="mt" style={{ ...display, fontSize: small ? 28 : 46, lineHeight: 1 }}>
            {look?.title ?? d.dictTitle}
          </div>
          {H >= 480 && (
            <>
              <div aria-hidden style={{ width: small ? 36 : 56, height: 2, background: PAPER }} />
              <div style={{ ...display, letterSpacing: "0.02em", fontSize: small ? 14 : 18, lineHeight: 1 }}>{SITE_NAME}</div>
            </>
          )}
        </div>
      </div>
    );
  }

  /**
   * The page as the server sends it, before the browser has measured the space: the closed book in the
   * size it is about to have, so nothing below it moves (Google counts such jumps). Only CSS knows the
   * screen here, so both layouts are sent and globals.css (.dict-wait) shows the right one; its sizes
   * repeat SINGLE_BELOW, SINGLE_CHROME and measureBox. Once the opening has played this visit, globals.css shows
   * the open book there instead, its pages still empty (html[data-book-opened]).
   */
  private waiting(book: ReactNode) {
    return (
      <div className="dict-wait">
        {book}
        <div className="dict-one">
          {/* the size of a common phone (375 x 812); on others the book is this size until it is measured */}
          <div>
            <div className="book-closed" style={{ position: "absolute", left: `calc(50% - ${(327 + ONE_WIDER) / 2}px)`, top: 0 }}>{this.closedOne({ W: 327, H: 532 })}</div>
          </div>
        </div>
      </div>
    );
  }

  /** The thick book while it is closed or opening (wide screens). Its last frame is the static open book. */
  private openingBook(now: number) {
    const d = this.props.d;
    const { W, H } = this.geo;
    const ph = this.opening(now);
    const page = (index: number, right: boolean): Sheet => ({ key: `open-${index}`, page: index, left: 0, origin: "center center", transform: "none", z: 1, opacity: 1, shade: "none", blur: false, right });
    const current = (this.layout && (this.layout.pageLetter[0] ?? this.layout.pageLetter[1])) || "a";
    return (
      <div key="opening" className="book-stage" style={{ position: "relative", width: 2 * W + LEFT + RIGHT, height: H + TALLER, flexShrink: 0 }}>
        <div className="book-closed" style={{ position: "absolute", left: LEFT + W, top: BULK.over, width: 0, height: 0, perspective: 3600, perspectiveOrigin: `0 ${H / 2}px`, opacity: 1 - ph.fade }}>
          <ThickBook W={W} H={H} bulk={BULK} pose={{ flat: ph.view, swing: 180 * ph.cover, x: 10, y: 208, scale: 0.64 }} colors={this.c} title={this.props.look?.title ?? d.dictTitle} name={SITE_NAME} cover={this.cover({ W: W + BULK.over, H: H + 2 * BULK.over })} inside={this.sheet(page(0, false), now)} page={this.sheet(page(1, true), now)} />
        </div>
        {this.sideTabs(current, ph.tabs, BULK.dx, ph.reduced)}
      </div>
    );
  }

  /** The letters down the side of the open book, standing out from its page edges. */
  private sideTabs(current: string, shown: number, dx: number, still = false) {
    const { W, H } = this.geo;
    return (
      <nav aria-label={this.props.d.dictJump} style={{ position: "absolute", left: LEFT + 2 * W + BULK.dx - 1, top: BULK.over + BULK.dy, height: H, display: "flex", flexDirection: "column", transition: shown === 1 ? "transform .3s" : undefined, opacity: shown, transform: `translateX(${(dx - BULK.dx - (still ? 0 : 10 * (1 - shown))).toFixed(1)}px)`, visibility: shown > 0 ? "visible" : "hidden" }}>
        {ALPHABET.map((l) => this.letterTab(l, current, true))}
      </nav>
    );
  }

  /** The same for one page at a time: the cover swings away off the left and fades. */
  private openingOne(now: number) {
    const ph = this.opening(now);
    const page: Sheet = { key: "open-0", page: 0, left: 0, origin: "center center", transform: "none", z: 1, opacity: 1, shade: "none", blur: false, right: true };
    return this.closedOne(this.geo, ph.view, ph.cover, 1 - ph.fade, this.sheet(page, now));
  }
  private closedOne({ W, H }: Pick<Geo, "W" | "H">, view = 0, cover = 0, opacity = 1, page: ReactNode = null) {
    const bulk = smallBulk(W);
    // the closed book, turned to its corner, is about this wide and tall
    const scale = 0.94 * Math.min((W + 20) / (0.83 * W + 0.56 * H), (H - 30) / (0.36 * W + 0.52 * H + 0.8 * bulk.T));
    return (
      <div key="opening" style={{ position: "absolute", left: SMALL.over, top: SMALL.over, width: 0, height: 0, perspective: 2600, perspectiveOrigin: `${W / 2}px ${H / 2}px`, opacity }}>
        <ThickBook W={W} H={H} bulk={{ ...bulk, dx: SMALL.dx, dy: SMALL.dy }} pose={{ flat: view, swing: 180 * cover, x: W / 2 + 6, y: H * 0.46, scale, coverOpacity: 1 - clamp01((cover - 0.55) / 0.4) }} colors={this.c} title={this.props.look?.title ?? this.props.d.dictTitle} name={SITE_NAME} cover={this.cover({ W: W + SMALL.over, H: H + 2 * SMALL.over })} inside={<div style={{ position: "absolute", inset: 0, background: "var(--color-limestone-200)", backgroundImage: PAPER_GRAIN }} />} page={page} />
      </div>
    );
  }

  private sheet(s: Sheet, now: number) {
    const { W, H, pad, single } = this.geo;
    const page = s.page === "cover" ? null : this.layout?.pages[s.page];
    // The fold: darker towards the spine, a hair of shadow at the outer edge.
    const towards = s.right ? "to right" : "to left";
    const away = s.right ? "to left" : "to right";
    const gutter = s.page === "cover" ? "none" : `linear-gradient(${towards}, ${ink(0.2)} 0%, ${ink(0.06)} 4%, ${ink(0)} 13%), linear-gradient(${away}, ${ink(0.07)} 0%, ${ink(0)} 3%)`;
    return (
      <div key={s.key} style={{ position: "absolute", top: 0, left: s.left, width: W, height: H, overflow: "hidden", transformOrigin: s.origin, transform: s.transform, zIndex: s.z, opacity: s.opacity, backgroundColor: PAPER, backgroundImage: PAPER_GRAIN }}>
        {s.page === "cover" && this.cover()}
        {page?.kind === "front" && this.frontPage()}
        {page?.kind === "end" && this.endPage()}
        {page?.kind === "dict" && (
          <div style={{ position: "absolute", inset: 0, padding: `18px ${pad}px 0`, filter: s.blur ? "blur(1.6px)" : "none" }}>
            <div style={{ height: 26, display: "flex", justifyContent: s.right && !single ? "flex-end" : "flex-start", alignItems: "flex-start", borderBottom: "1px solid var(--color-limestone-400)" }}>
              <span lang="mt" style={{ ...display, fontSize: 14, lineHeight: "18px", color: INK }}>
                {page.guide}
              </span>
            </div>
            <div style={{ paddingTop: 12 }}>{page.rows.map((r, k) => this.row(r, k, now))}</div>
            <div style={{ position: "absolute", left: pad, right: pad, bottom: 14, textAlign: s.right ? "right" : "left", fontSize: 12, lineHeight: "16px", fontWeight: 600, color: SOFT }}>{page.num}</div>
          </div>
        )}
        <div aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none", background: gutter, opacity: s.fold ?? 1 }} />
        <div aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none", background: s.shade }} />
      </div>
    );
  }

  private arrow(dir: 1 | -1) {
    const d = this.props.d;
    const off = dir < 0 ? this.cur <= 0 : this.cur >= this.views() - 1;
    return (
      <button type="button" className="dict-btn" onClick={() => this.turn(dir)} aria-label={dir < 0 ? d.dictPrev : d.dictNext} aria-disabled={off} style={{ width: 48, height: 48, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: PAPER, border: `2px solid ${INK}`, borderRadius: 2, boxShadow: "var(--shadow-block)", cursor: "pointer", opacity: off ? 0.4 : 1 }}>
        <svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={INK} strokeWidth="2.25" strokeLinecap="square" strokeLinejoin="miter">
          <path d={dir < 0 ? "M14.5 5.5 8 12l6.5 6.5" : "M9.5 5.5 16 12l-6.5 6.5"} />
        </svg>
      </button>
    );
  }

  private letterTab(l: string, current: string, side: boolean) {
    const d = this.props.d;
    const on = l === current;
    const go = () => {
      const p = this.layout?.letterPage[l];
      if (p != null) this.jump(Math.floor(p / this.per()), null);
    };
    // letters with no words in this book stay, dimmed, so the tabs don't jump about
    const empty = this.layout != null && this.layout.letterPage[l] == null;
    const common: CSSProperties = { display: "flex", alignItems: "center", background: on ? this.c.book : PAPER, color: on ? PAPER : INK, border: `1px solid ${INK}`, fontSize: 12, fontWeight: 700, lineHeight: 1, textTransform: "uppercase", cursor: empty ? "default" : "pointer", opacity: empty ? 0.35 : 1 };
    return side ? (
      <button key={l} type="button" lang="mt" className="dict-tab" onClick={go} aria-label={d.dictLetter(l.toUpperCase())} aria-current={on || undefined} style={{ ...common, flex: "1 1 0", minHeight: 0, marginTop: l === ALPHABET[0] ? 0 : -1, width: on ? 52 : 40, padding: "0 8px 0 0", justifyContent: "flex-end", borderLeft: 0, borderRadius: "0 2px 2px 0" }}>
        {l}
      </button>
    ) : (
      <button key={l} type="button" lang="mt" onClick={go} aria-label={d.dictLetter(l.toUpperCase())} aria-current={on || undefined} style={{ ...common, flex: "0 0 auto", minWidth: 40, height: 44, padding: "0 6px", justifyContent: "center", borderRadius: 2, fontSize: 14 }}>
        {l}
      </button>
    );
  }

  private suggestion(i: number, k: number) {
    const e = this.ents![i];
    const means = this.exact.means?.[i];
    return (
      <button key={`${i}`} type="button" className="dict-sug" onClick={() => this.pickWord(i)} style={{ display: "flex", flexWrap: means ? "wrap" : undefined, alignItems: "baseline", columnGap: 12, minHeight: 44, padding: "8px 12px", background: k === this.sugIdx ? "var(--color-limestone-200)" : "transparent", border: 0, borderRadius: 2, textAlign: "left", cursor: "pointer", color: INK }}>
        <span lang="mt" style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 18, whiteSpace: "nowrap" }}>
          {e.w}
          {e.hn > 0 && <span style={{ position: "relative", top: -6, marginLeft: 1, fontFamily: "var(--font-sans)", fontWeight: 600, fontSize: 11, color: SOFT }}>{e.hn}</span>}
          {/* found through another form of the word: say which, so "kotba" landing on ktieb makes sense */}
          {this.exact.via[i] && !means && <span style={{ ...label, marginLeft: 8, fontSize: 14, color: SOFT }}>({this.exact.via[i]})</span>}
        </span>
        <span style={{ fontSize: 14, lineHeight: "20px", color: SOFT, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", ...(means && { flex: "1 1 0", minWidth: 0 }) }}>{plainMeaning(e.gloss)}</span>
        {/* what the form itself says, under its verb: ktibt, “I wrote” or “you wrote” */}
        {means && (
          <span lang="en" style={{ flexBasis: "100%", fontSize: 15, lineHeight: "20px", fontWeight: 600 }}>
            <span lang="mt">{this.exact.via[i] ?? e.w}</span>: {means}
          </span>
        )}
      </button>
    );
  }

  /** No exact match: offer the suggestion box under the book, with the search filled in. */
  private suggestLink() {
    return (
      <button
        type="button"
        onClick={() => {
          this.closeSuggestions();
          openSuggestBox(this.q);
        }}
        style={{ alignSelf: "flex-start", minHeight: 44, padding: 0, background: "none", border: 0, cursor: "pointer", textAlign: "left", fontSize: 15, lineHeight: "20px", fontWeight: 700, color: "var(--color-sea-deep)", textDecoration: "underline", textUnderlineOffset: 2 }}
      >
        {this.props.d.dictEmptySuggest}
      </button>
    );
  }

  private searchBar() {
    const d = this.props.d;
    const res = this.results();
    const hasQ = this.q.trim().length > 0;
    const showList = this.sugOpen && (res.all.length > 0 || res.head !== "");
    const showEmpty = this.sugOpen && hasQ && !showList && !this.relatedWait && !!this.ents;
    const panel: CSSProperties = { position: "absolute", left: 0, right: 0, top: 56, background: PAPER, border: `2px solid ${INK}`, borderRadius: 2, boxShadow: "var(--shadow-block)" };
    const square: CSSProperties = { width: 48, height: 48, flexShrink: 0, padding: 0, display: "flex", alignItems: "center", justifyContent: "center", border: `2px solid ${INK}`, borderRadius: 2, cursor: "pointer" };
    const icon = { "aria-hidden": true, width: 24, height: 24, viewBox: "0 0 24 24", fill: "none", strokeWidth: 2.25, strokeLinecap: "square" as const, strokeLinejoin: "miter" as const };
    return (
      <div style={{ width: "100%", maxWidth: 780, display: "flex", gap: 12, position: "relative", zIndex: 600 }}>
        <div style={{ position: "relative", flexGrow: 1, minWidth: 0 }}>
          <svg {...icon} stroke={INK} style={{ position: "absolute", left: 12, top: 12, pointerEvents: "none" }}>
            <rect x="4" y="4" width="11" height="11" />
            <path d="M15.5 15.5 20 20" />
          </svg>
          <input
            type="text"
            className="dict-input"
            aria-label={d.dictSearch}
            placeholder={d.dictSearch}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={this.q}
            onChange={(e) => {
              this.setQuery(e.target.value, true);
              this.redraw();
            }}
            onFocus={() => {
              if (hasQ && !this.sugOpen) {
                this.sugOpen = true;
                this.redraw();
              }
            }}
            style={{ width: "100%", height: 48, padding: "0 16px 0 46px", background: PAPER, color: INK, border: `2px solid ${INK}`, borderRadius: 2, boxShadow: "var(--shadow-block-sm)", fontSize: 16, fontWeight: 500 }}
          />
          {showList && (
            <div style={{ ...panel, padding: 4, display: "flex", flexDirection: "column" }}>
              {res.exact.map((i, k) => this.suggestion(i, k))}
              {res.head && (
                <div style={{ ...display, marginTop: res.exact.length ? 4 : 0, padding: "10px 12px 6px", borderTop: res.exact.length ? "1px solid var(--color-limestone-400)" : 0, fontSize: 12, lineHeight: "16px", color: SOFT }}>{res.head}</div>
              )}
              {res.related.map((i, k) => this.suggestion(i, res.exact.length + k))}
              {res.exact.length === 0 && (
                <div style={{ marginTop: 4, padding: "2px 12px", borderTop: "1px solid var(--color-limestone-400)" }}>{this.suggestLink()}</div>
              )}
            </div>
          )}
          {showEmpty && (
            <div style={{ ...panel, padding: 20, display: "flex", alignItems: "center", gap: 20 }}>
              <Logo className="size-20 shrink-0" />
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <div style={{ ...display, fontSize: 20, lineHeight: "28px" }}>{d.dictEmptyTitle}</div>
                <div style={{ fontSize: 16, lineHeight: "24px", color: SOFT }}>{d.dictEmptyBody}</div>
                {this.suggestLink()}
              </div>
            </div>
          )}
        </div>
        <button
          type="button"
          className="dict-dice"
          aria-label={d.dictRandom}
          title={d.dictRandom}
          onClick={() => {
            this.openRandom();
          }}
          style={{ ...square, border: 0, background: "none" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- static export, no image optimiser */}
          <img src={DICE_ART} alt="" width={48} height={48} draggable={false} style={{ display: "block", width: 48, height: 48 }} />
        </button>
      </div>
    );
  }

  /** One row below the book: word class, the fixed themes, and a theme the reader types; the open theme's subtopics under it. */
  private themeRow() {
    const d = this.props.d;
    const themes = this.props.themes!;
    // Two levels: the main themes in the row, and the open theme's subtopics in a row under it.
    const tops = themes.filter((t) => !t.parent);
    const kidsOf = (id: string) => themes.filter((t) => t.parent === id && t.rows.length >= MIN_SUBTOPIC);
    const cur = themes.find((t) => t.id === this.theme);
    const top = cur ? (cur.parent ?? cur.id) : null;
    const kids = top ? kidsOf(top) : [];
    const chip =(on: boolean, extra: CSSProperties = {}): CSSProperties => ({
      flex: "0 0 auto",
      height: 40,
      padding: "0 14px",
      display: "inline-flex",
      alignItems: "center",
      gap: 6,
      borderRadius: 9999,
      cursor: "pointer",
      border: `2px solid ${on ? this.c.book : INK}`,
      background: on ? this.c.book : PAPER,
      color: on ? PAPER : INK,
      fontFamily: "var(--font-sans)",
      fontWeight: 700,
      fontSize: 14,
      whiteSpace: "nowrap",
      ...extra,
    });
    const x = (
      <span aria-hidden style={{ fontSize: 17, lineHeight: 1, marginLeft: 2 }}>
        ×
      </span>
    );
    return (
      <div style={{ width: "100%", maxWidth: 780, padding: "0 12px", display: "flex", flexDirection: "column", gap: 8 }}>
        <div role="group" aria-label={d.dictThemes} className="dict-chips" style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 6, padding: "2px 2px 4px" }}>
          {(
            [
              ["n", d.dictNouns],
              ["v", d.dictVerbs],
              ["a", d.dictAdjectives],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              aria-pressed={this.wordClass === k}
              onClick={() => {
                this.wordClass = this.wordClass === k ? null : k;
                this.reselect();
              }}
              style={chip(this.wordClass === k)}
            >
              {label}
              {this.wordClass === k && x}
            </button>
          ))}
          <span aria-hidden style={{ flex: "0 0 auto", width: 2, margin: "6px 2px", background: "var(--color-limestone-400)" }} />
          {tops.map((t) => (
            <button key={t.id} type="button" lang="mt" title={t.en} aria-pressed={top === t.id} aria-expanded={kidsOf(t.id).length ? top === t.id : undefined} onClick={() => this.setTheme(top === t.id ? null : t.id)} style={chip(top === t.id)}>
              {t.mt}
              {top === t.id && x}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={this.theme === "own"}
            aria-expanded={this.ownOpen}
            onClick={() => {
              if (this.theme === "own") return this.setTheme(null);
              this.ownOpen = !this.ownOpen;
              this.redraw();
            }}
            style={chip(this.theme === "own", { borderStyle: this.theme === "own" ? "solid" : "dashed" })}
          >
            {this.theme === "own" && this.own ? (
              <>
                “{this.own.text}”{x}
              </>
            ) : (
              d.dictOwnTheme
            )}
          </button>
        </div>
        {top && kids.length > 0 && (
          <div role="group" aria-label={themes.find((t) => t.id === top)?.mt} className="dict-chips" style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 6, padding: "0 2px 4px" }}>
            {[{ id: top, mt: d.dictThemeAll, en: "" }, ...kids].map((t) => (
              <button key={t.id} type="button" lang="mt" title={t.en || undefined} aria-pressed={this.theme === t.id} onClick={() => this.setTheme(t.id)} style={chip(this.theme === t.id, { height: 36, fontSize: 13, padding: "0 12px", border: `1.5px solid ${this.theme === t.id ? this.c.book : INK}` })}>
                {t.mt}
              </button>
            ))}
          </div>
        )}
        {this.ownOpen && this.theme !== "own" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void this.runOwn();
            }}
            style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}
          >
            <input
              type="text"
              autoFocus
              aria-label={d.dictOwnTheme}
              placeholder={d.dictOwnPlaceholder}
              value={this.ownText}
              onChange={(e) => {
                this.ownText = e.target.value;
                this.redraw();
              }}
              style={{ flex: "1 1 220px", minWidth: 0, height: 44, padding: "0 12px", background: PAPER, color: INK, border: `2px dashed ${SEA}`, borderRadius: 2, fontSize: 16 }}
            />
            <button type="submit" disabled={this.ownState === "loading"} style={{ height: 44, padding: "0 16px", background: SEA, color: PAPER, border: `2px solid ${INK}`, borderRadius: 2, fontWeight: 700, cursor: "pointer" }}>
              {this.ownState === "loading" ? d.dictOwnLoading : d.dictOwnGo}
            </button>
            <div style={{ flexBasis: "100%", fontSize: 13, color: this.ownState === "off" ? "var(--color-luzzu)" : SOFT }}>{this.ownState === "off" ? d.dictOwnOff : d.dictOwnHint}</div>
          </form>
        )}
      </div>
    );
  }

  render() {
    const d = this.props.d;
    const now = typeof performance !== "undefined" ? performance.now() : 0;
    const { single, W, H, scale } = this.geo;
    const o = this.o;
    const ready = !!this.layout;
    const views = this.views();
    const progress = views > 1 ? this.cur / (views - 1) : 0;
    const per = this.per();
    const current = (this.layout && (this.layout.pageLetter[this.cur * per] ?? this.layout.pageLetter[this.cur * per + per - 1])) || "a";
    const stageHandlers = { onPointerDown: this.onDown, onPointerMove: this.onMove, onPointerUp: this.onUp, onPointerCancel: this.onUp, onPointerLeave: this.onLeave };
    const corner = (z: Zone) => (this.hint === z ? 36 : 0);
    const cornerStyle = (z: Zone, pos: CSSProperties, to: string): CSSProperties => ({ position: "absolute", zIndex: 150, width: corner(z), height: corner(z), background: curl(to), transition: "width .18s, height .18s", pointerEvents: "none", ...pos });
    const loadingPage = (
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: PAPER, color: SOFT, fontSize: 16 }}>{d.dictLoading}</div>
    );

    let book: ReactNode;
    if (single) {
      // One page, with the pages after it showing beside and under it.
      const { over } = SMALL;
      const dx = 2 + (SMALL.dx - 2) * (1 - progress);
      const dy = 2 + (SMALL.dy - 2) * (1 - progress);
      const { reduced, fade } = this.opening(now);
      book = (
        <div key="one" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, width: "100%" }}>
          <nav aria-label={d.dictJump} style={{ display: "flex", gap: 4, maxWidth: "100%", overflowX: "auto", padding: "2px 2px 6px" }}>
            {ALPHABET.map((l) => this.letterTab(l, current, false))}
          </nav>
          <div style={{ position: "relative", width: W + ONE_WIDER, height: H + ONE_TALLER }}>
            {(o >= 1 || reduced) && (
              <div style={{ position: "absolute", left: over, top: over, opacity: o < 1 ? fade : 1 }}>
                <OpenShadow H={H} over={over} left={over} right={W + dx + over} dy={dy} />
                <OpenBoard W={W} H={H} over={over} dx={dx} most={SMALL.dx} dy={dy} side={1} color={this.c.board} spine={SMALL.spine} />
                <PageBlock W={W} H={H} dx={dx} dy={dy} />
                <div {...stageHandlers} style={{ position: "absolute", left: 0, top: 0, width: W, height: H, perspective: 2200, touchAction: "pan-y" }}>
                  {ready ? this.sheets(now).map((s) => this.sheet(s, now)) : loadingPage}
                </div>
              </div>
            )}
            {o < 1 && this.openingOne(now)}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            {this.arrow(-1)}
            {this.arrow(1)}
          </div>
        </div>
      );
    } else {
      // the pages turned so far lie on the left, the rest on the right
      const { over } = BULK;
      const l = { dx: BULK.dx * progress, dy: BULK.dy * progress };
      const r = { dx: 4 + (BULK.dx - 4) * (1 - progress), dy: 4 + (BULK.dy - 4) * (1 - progress) };
      const under = Math.max(l.dy, r.dy); // both boards lie on the same table, whichever side is thicker
      const { reduced, fade } = this.opening(now);
      book = (
        <div key="two" className="dict-two" style={{ width: FULL_WIDTH * scale, height: (H + TALLER) * scale }}>
          <div style={{ width: FULL_WIDTH, height: H + TALLER, transform: `scale(${scale})`, transformOrigin: "top left", display: "flex", alignItems: "center", justifyContent: "center", gap: 20 }}>
            {this.arrow(-1)}
            {o < 1 && !(reduced && fade > 0) ? (
              this.openingBook(now)
            ) : (
              <div key="open" style={{ position: "relative", width: 2 * W + LEFT + RIGHT, height: H + TALLER, flexShrink: 0, opacity: o < 1 ? fade : 1 }}>
                <div aria-hidden style={{ position: "absolute", left: LEFT + W, top: over }}>
                  <OpenShadow H={H} over={over} left={W + l.dx + over} right={W + r.dx + over} dy={under} />
                  <OpenBoard W={W} H={H} over={over} dx={l.dx} most={BULK.dx} dy={under} side={-1} color={this.c.board} />
                  <OpenBoard W={W} H={H} over={over} dx={r.dx} most={BULK.dx} dy={under} side={1} color={this.c.board} />
                  <div style={{ position: "absolute", transform: "scaleX(-1)" }}>
                    <PageBlock W={W} H={H} {...l} />
                  </div>
                  <PageBlock W={W} H={H} {...r} />
                </div>
                {this.sideTabs(current, 1, r.dx)}
                <div {...stageHandlers} style={{ position: "absolute", left: LEFT, top: over, width: 2 * W, height: H, perspective: 2600 }}>
                  {this.sheets(now).map((s) => this.sheet(s, now))}
                  <div aria-hidden style={{ position: "absolute", left: W - 1, top: 0, width: 2, height: H, zIndex: 2, background: ink(0.22), pointerEvents: "none" }} />
                  <div aria-hidden style={cornerStyle("tr", { right: 0, top: 0 }, "top right")} />
                  <div aria-hidden style={cornerStyle("br", { right: 0, bottom: 0 }, "bottom right")} />
                  <div aria-hidden style={cornerStyle("tl", { left: 0, top: 0 }, "top left")} />
                  <div aria-hidden style={cornerStyle("bl", { left: 0, bottom: 0 }, "bottom left")} />
                </div>
              </div>
            )}
            {this.arrow(1)}
          </div>
        </div>
      );
    }

    return (
      <div ref={this.box} className="dict-root" tabIndex={0} onKeyDown={this.onKey} style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: single ? 10 : 32, outline: "none", overflow: "hidden", padding: "8px 0", marginTop: -8 }}>
        {/* The 8px above, pulled back by the margin, leaves room inside the clip for the dice to tip and for focus outlines. */}
        {/* The meanings are measured in this font before the pages are laid out. */}
        <span ref={this.probe} aria-hidden className="font-sans" style={{ position: "absolute", visibility: "hidden", pointerEvents: "none" }} />
        <div style={{ width: "100%", display: "flex", justifyContent: "center", padding: "0 12px" }}>{this.searchBar()}</div>
        {this.boxWidth ? book : this.waiting(book)}
        {this.props.themes && this.themeRow()}
      </div>
    );
  }
}
