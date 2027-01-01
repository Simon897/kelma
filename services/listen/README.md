# The Listen service

Reads a Maltese sentence aloud for the learners page, with the time each word starts, so that the page can light words up.
It is a Cloudflare Worker, because Microsoft's voice needs a secret key and the site is only files.

- **The page** calls `listen()` in `lib/listen.ts`, and nothing else. While `LISTEN_URL` in `lib/site.ts` is empty, `canListen` is
  false and no page offers to read a sentence.
- **The voice** is Microsoft's Grace. What is sent to her is in `lib/listen-text.ts`, with the rules the user approved by ear. After
  changing `speechMarkup`, raise `VERSION` in `worker.ts`, or people keep hearing the saved sounds.
- **Limits** (`gate.ts`): 480,000 characters a month and 40,000 a day, 18 new recordings a minute, 40 a visitor a day. The month
  and the minute sit just under Microsoft's free plan, so the voice must be on the free plan (F0): there it can't cost anything.
- **What is left:** answers carry `X-Left` ("listen=37;translate=52"), and the page shows it (`lib/left.ts`, `LeftToday.tsx`). The page never asks for it alone.
- **Privacy:** the text is never logged or stored. A sound is filed under a hash of its text for 90 days. Visitors are counted under
  a hash that changes every day. If this changes, the privacy page (`components/PrivacyPage.tsx`) must change too.
- **Translation** (`/translate`, `translate.ts`): one text of up to 500 characters from Maltese to English, by Google's standard model
  (the user's choice after a blind test of 20 sentences, 31 December 2026). It has its own count: 450,000 characters a month, 40,000 a
  day, 60 translations a minute and 60 a visitor a day. Google charges the card past 500,000 a month, so the month's
  limit plus one day's must stay under it, and nothing else may translate on that Google account. Google's own quota only slows a leaked key.
  The text is not logged and the English is not saved. Without its key it answers "offline", and the voice isn't touched.
- **Tests:** `tests/listen.test.ts`, with a stand-in for Microsoft. To check the settings file: `npx wrangler deploy --dry-run` here.

## Setting it up (once, by the user)

1. **Microsoft:** in the Azure portal, create a *Speech* resource with region **Sweden Central** and pricing tier **Free F0**. Copy *KEY 1*
   from its *Keys and Endpoint* page.
2. **Cloudflare:** *Workers & Pages* → *Create application* → *GitHub* → this repository. Project name `kelmtejn-listen`, root directory
   `services/listen`, deploy command `npx wrangler deploy`. It creates the store, the counter and the address
   `listen.kelmtejn.mt` by itself.
3. In the new Worker's *Settings* → *Variables and Secrets*, add a **Secret** named `SPEECH_KEY` and paste the key there. Never put
   it in the repository or in a chat.
4. In *Settings* → *Build*, set the watch paths to `services/listen/*` and `lib/listen-text.ts`, so other changes don't redeploy it.
5. **Google, for translation:** in Google Cloud, a project with billing and the *Cloud Translation API* on.
   Its quota of characters a day should be 40,000, but Google allows that change only after the free trial (it ends around 31 March 2027,
   when the account must be activated or translation stops). Create an API key that may use only that API, and add it to the Worker as a **Secret** named `TRANSLATE_KEY`.
   No page may ask for a translation before the privacy page names Google.

The privacy page must say what happens to the text before the service is switched on. Then `LISTEN_URL` becomes `https://listen.kelmtejn.mt/`. From then on, a merge to `main` that touches those files redeploys the service.
