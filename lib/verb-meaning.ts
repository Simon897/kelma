/**
 * What a verb's form means, in English: ktibt is "I wrote" or "you wrote". Made from the verb's first meaning and the form's tags
 * (data/dizzjunarju/form-tags.json), so it can only say who and when; every other meaning stays in the entry below it.
 */
import type { Person } from "./reader";

/** Past tenses that don't just add -ed. Read against every verb the meanings start with on 2026-12-27; a new meaning may need its verb added. */
const PAST: Record<string, string> = Object.fromEntries(
  `arise arose, awake awoke, bear bore, beat beat, become became, begin began, bend bent, bet bet, bite bit, bleed bled, blow blew, break broke, breastfeed breastfed, bring brought,
  broadcast broadcast, build built, burst burst, buy bought, cast cast, catch caught, choose chose, come came, cost cost, cut cut, deal dealt, dial dialled, dig dug, dive dived, do did, draw drew,
  drink drank, drive drove, dwell dwelt, eat ate, fall fell, feed fed, feel felt, fight fought, find found, fly flew, forbid forbade, foresee foresaw, foretell foretold, forget forgot, forgive forgave, freeze froze,
  get got, give gave, go went, grind ground, grow grew, hang hung, have had, hear heard, hide hid, hit hit, hold held, hurt hurt, keep kept, know knew, lay laid, lead led, leave left,
  lend lent, let let, lie lay, light lit, lose lost, make made, mean meant, meet met, mislead misled, outdo outdid, overcome overcame, over-eat over-ate, pay paid, put put, read read, rend rent, repay repaid,
  reset reset, ride rode, ring rang, rise rose, run ran, say said, see saw, seek sought, sell sold, send sent, set set, sew sewed, shake shook, shed shed, shine shone, shoe shod, shoot shot, show showed, shrink shrank,
  shut shut, sing sang, sink sank, sit sat, sleep slept, slide slid, sow sowed, speak spoke, spend spent, spin spun, spit spat, split split, spread spread, stand stood, steal stole, stick stuck, stink stank,
  strike struck, string strung, strive strove, swear swore, sweep swept, swell swelled, swim swam, swing swung, take took, teach taught, tear tore, tell told, think thought, throw threw, tread trod, undergo underwent,
  understand understood, untie untied, wake woke, wear wore, weave wove, wet wet, win won, wind wound, withdraw withdrew, write wrote`
    .split(",")
    .map((x) => x.trim().split(/\s+/) as [string, string]),
);
/** Verbs that double their last letter: stop, stopped. British English doubles an l after any vowel. */
const DOUBLE = new Set(
  `abet abhor acquit admit allot ban bar beg blot bob bud chat chip chop clap clip clip-clop clog commit compel concur confer control cram crop dam defer deter dim dip distil dot drag drip drop drum emit enrol equip err- excel expel fan fit flap flip flit flog format fret gas grab grin grip gun handicap hem hop hug hum incur infer instal instil jam jog jot kidnap knit knot lag lap log lop lug man map mar mop mug nag net nip nod occur omit pad pan pat permit pet pin plan plod plot plug pop prefer prod program prop propel pry- pub quit quiz ram rap rebel rebut recur refer regret repel rib rid rip rob rot rub sag scan scar scrap ship shop shovel shred shrug shun sin sip skid skim skin skip slam slap slim slip slit slot slur smut snap snip snub sob span spar spot spur stab stem step stir stop strap strip strut stun submit sun swab swap swat tag tan tap tar tarmac- thin tip top transfer transmit trap trek trim trip trot tug unplug unwrap up wag wed whet whip whir- whiz worship wrap zip`
    .split(/\s+/)
    .filter((x) => !x.endsWith("-")),
);
const ADVERB = /^(alternately|badly|generously|gradually|otherwise|just|about)$/;

function past(v: string): string {
  if (PAST[v]) return PAST[v];
  if (v.endsWith("e")) return v + "d";
  if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + "ied";
  if (DOUBLE.has(v) || (/[aeiouy]l$/.test(v) && !/([aeiou]{2}|[rw])l$/.test(v) && v !== "appeal")) return v + v.at(-1) + "ed";
  if (/[^k]ic$|tarmac/.test(v)) return v + "ked";
  return v + "ed";
}
function third(v: string): string {
  if (v === "have") return "has";
  if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + "ies";
  return v + (/(s|x|z|ch|sh|[^o]o)$/.test(v) ? "es" : "s");
}
const BE = { past: { "1s": "was", "3s": "was" } as Record<string, string>, present: { "1s": "am", "3s": "is" } as Record<string, string> };
const WHOSE: Record<string, [string, string]> = { "1s": ["my", "myself"], "2s": ["your", "yourself"], "3s": ["his or her", "himself or herself"], "3sm": ["his", "himself"], "3sf": ["her", "herself"], "1p": ["our", "ourselves"], "2p": ["your", "yourselves"], "3p": ["their", "themselves"] };
const WHO: Record<Person, string> = { "1s": "I", "2s": "you", "3s": "he/she/it", "3sm": "he/it", "3sf": "she/it", "1p": "we", "2p": "you", "3p": "they" };

/** Meanings that go on in a way that can't be put in the past word by word: the part to use instead. */
const SHORTER: Record<string, string> = {
  "smack one's lips or make noise while chewing": "smack one's lips",
  "clack one's heels on the ground as one walks": "clack one's heels on the ground",
  "grow stiff and crack": "grow stiff",
  "made to win": "make sb. win",
  "hang oneself": "kill oneself by hanging", // hanged, not hung
};

/** What only weather and time do: "it rains", never "he rains". */
const IT = /^(rain|snow|thunder|drizzle|hail|dawn|happen|occur)\b/;

/** The first meaning as a bare verb phrase, "write" of "to write; to enrol sb.", or "" where the meaning isn't "to ...". */
export function firstVerb(gloss: string): string {
  if (gloss.startsWith("to lie; to prevaricate")) return "tell a lie"; // lied, not lay
  const g = gloss.replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
  const m = g.match(/^to (.+?)(?:;|, to |,? or to |,? and to |$)/);
  if (!m) return "";
  const phrase = m[1].replace(/^([a-z-]+), .*/, "$1").replace(/ ([,.])/g, "$1").trim();
  return SHORTER[phrase] ?? phrase;
}

/** "wrote", "is thrown", "keeps his distance": the phrase as someone's, in the past, the present or an order. */
export function conjugate(phrase: string, kind: "past" | "present" | "order", who: Person): string {
  const he = who.startsWith("3s");
  const one = (v: string) => {
    if (v === "be") return kind === "order" ? "be" : (BE[kind][he ? "3s" : who] ?? (kind === "past" ? "were" : "are"));
    return kind === "past" ? past(v) : kind === "present" && he ? third(v) : v;
  };
  const words = phrase.split(" ");
  let k = 0;
  while (ADVERB.test(words[k])) k++;
  words[k] = one(words[k]);
  // "compare and contrast", "pour or otherwise manipulate"
  if (/^(and|or)$/.test(words[k + 1]) && words[k + 2] && phrase.split(" ")[k] !== "be") {
    let n = k + 2;
    while (ADVERB.test(words[n])) n++;
    words[n] = one(words[n]);
  }
  const [my, self] = WHOSE[who];
  return words.join(" ").replace(/\bone's\b/g, my).replace(/\boneself\b/g, self).replace(/\bsb\b\.?/g, "someone").replace(/\bsth\b\.?/g, "something");
}

/** One reading of a form: "you wrote", with a note where English doesn't tell one person from several. */
export interface Reading {
  text: string;
  note?: string;
}

/** Every reading of a form, from its tags (P1s, I3sf, M2p...), or [] where it has none or the meaning isn't "to ...". */
export function readings(gloss: string, tags: readonly string[]): Reading[] {
  const phrase = firstVerb(gloss);
  if (!phrase) return [];
  const out: Reading[] = [];
  for (const [letter, kind] of [["P", "past"], ["I", "present"], ["M", "order"]] as const)
    for (const t of tags) {
      if (t[0] !== letter || !/^[PIM][123]/.test(t)) continue;
      const who = t.slice(1).replace("mf", "") as Person;
      if (!WHO[who]) continue;
      let said = conjugate(phrase, kind, who);
      // jkun is "he is" and "he will be"
      if (kind === "present" && phrase === "be") said += ", will be";
      const note = who[0] !== "2" ? undefined : `${kind === "order" ? "to " : ""}${who === "2s" ? "one person" : "several people"}`;
      const text = kind === "order" ? `${said}!` : `${IT.test(phrase) && who.startsWith("3s") ? "it" : WHO[who]} ${said}`;
      if (!out.some((x) => x.text === text && x.note === note)) out.push({ text, ...(note && { note }) });
    }
  // nobody orders "be written!", so that reading goes where there is another
  return /^(be|become)\b/.test(phrase) && out.some((r) => !r.text.endsWith("!")) ? out.filter((r) => !r.text.endsWith("!")) : out;
}

/** The readings as one line: “I wrote” or “you wrote” (one person). */
export const readingLine = (rs: readonly Reading[]) => rs.map((r) => `“${r.text}”${r.note ? ` (${r.note})` : ""}`).join(" or ");
