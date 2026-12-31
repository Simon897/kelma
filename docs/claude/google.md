# Google and counting visits

The user approved these on 2026-12-26, before the launch.

## Search results

- **Titles say what a page is.** The dictionary and the games: `lib/seo-titles.ts`. Word pages: "ktieb: book, ledger · Maltese
  dictionary · Kelmtejn" (`lib/word-seo.ts`). The user approved the Maltese ones.
- **Searches in English, "water in Maltese"** (the user, 2026-12-28). An English word with one clear answer gets no new page: the word's own
  page answers it, with the title "ilma: water in Maltese · Kelmtejn", the line "Water in Maltese is ilma." under the heading, and the
  same words at the start of the description. The heading stays the Maltese word. The area around the title should answer the search by
  itself, for Google's and other AI answers too. `lib/english-answers.ts` picks the words by rule (about 750) from the word list, and
  `data/source/english-answers.json` holds the exceptions: read the list again after changing either.
- An English word with **several answers** (light, old) is for a page of its own, `/en/in-maltese/<word>`, linked both ways, only when: it is
  among the 3,000 commonest; at least two words of levels 1 to 3 have it as first meaning; and each answer can have its own short
  heading. Synonyms, and a noun and verb with one idea, get none. The first 30 were approved by the user on 2026-12-29:
  `data/source/english-pages.json` (words and headings), `lib/english-page.ts`, `EnglishPage.tsx`. The rest of the page comes from the
  dictionary. The user approves each new word and its headings. Google warns against pages mass-produced for searches, so see in
  Search Console whether these are indexed (their own sitemap file, `sitemaps/english.xml`) before making more.
- **100 common Maltese words** (`/en/common-maltese-words`, the user, 2026-12-31): one English page that leads from the footer to the word pages
  that matter most. Words, groups and English: `data/source/common-words.json`, each approved by the user. It left out *nbid* (also spelt
  *inbid*), *ħmar* (not common enough) and *dispjaċut*: sorry as an apology is *skużani*.
- **The site's name** for Google is the `WebSite` data on `/` only (`siteJsonLd`): Google reads it from the root address.
- **Sitemap dates are real or absent.** `scripts/after-build.mjs` compares each page's text and links with the published
  `/page-dates.json` and gives a page a new day only when they changed. A page whose last change isn't known has no date. The first
  build after this has none at all. If the published list can't be fetched, the build says so and starts again without dates.
- **An address with a final slash** gets the 404 page from GitHub Pages; its script goes to the address without the
  slash if a page is there. Never forward without asking first: GitHub adds the slash back to folders (/og), an endless loop.
- The sitemap is submitted in the user's Search Console. Nothing here can see Search Console: ask the user.

## Layout jumps

Google's limit for a "good" page is a layout shift of 0.1. The dictionary's was 0.44 to 0.53 on a phone. The server can't know the
screen, so before measuring, `waiting()` in `DictionaryBook.tsx` shows the closed book at the size CSS works out (`.dict-wait` in
`app/globals.css`). Change the book's sizes in both places. The opening and open book have different keys, or React reuses their
parts and the page edges sweep across.

## Counting

- **No cookies and no Google Analytics** (it would need a consent banner). Visits are Cloudflare's, finished games go to the sheet.
- Cloudflare drops everything after "?", so UTM tags count nothing.
- Anything newly counted needs the user's yes, and must fit what the site tells visitors about privacy.
- **Links the user posts** carry a name: `https://kelmtejn.mt/?from=facebook`, on any page. Names are small letters, digits and
  hyphens, 2 to 30 long; a post can have its own (`facebook-2`). The names in `LAUNCH_LINKS` (the script) always count; past 40
  different names in a day, the others count as "other". Each visit adds one to that day's total in the sheet's "Launch
  links" tab (`lib/launch-count.ts`, `scripts/suggestion-box.gs`). Only the total is stored: the privacy page covers no more.
- Each word tab stops taking new words at 20,000 rows (`MAX_ROWS`). If one gets there, delete the junk rows.
- A change to `scripts/suggestion-box.gs` works only once it is pasted into the sheet's script and deployed as a new version.
- Copied results end with the game's own address.
