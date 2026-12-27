/**
 * Kelma's suggestion box: the Google Apps Script that writes word suggestions from /dizzjunarju
 * into a Google Sheet. It is not part of the site build; it lives in the sheet.
 *
 * Setting it up (once):
 *  1. Make a new Google Sheet, e.g. "Kelma – suggested words".
 *  2. Extensions → Apps Script. Delete what's there, paste this whole file, save.
 *  3. Deploy → New deployment → type "Web app".
 *       Execute as: Me.  Who has access: Anyone.
 *     Authorise it when asked (it only needs this spreadsheet).
 *  4. Copy the web app URL (https://script.google.com/macros/s/…/exec) into SUGGEST_URL in
 *     lib/site.ts.
 * After editing this script, publish the change with Deploy → Manage deployments → edit (pencil)
 * → Version: New version. That keeps the same URL; "New deployment" would make a new one.
 *
 * Each word gets one row. Suggesting a word that's already on the sheet adds 1 to "Times
 * suggested" and appends any new description, so popular words rise to the top when you sort.
 * Suggestions are anonymous: nothing about the sender is stored (Apps Script can't see it anyway).
 *
 * The same web app also counts guesses Kelma and Sellum refused, on the "Rejected guesses" tab
 * (requests with kind=rejected; see rejected() below), to find words missing from the list, and
 * dictionary searches that found nothing, on the "Missed searches" tab (kind=search; see missed()).
 * It also adds up finished games, on the "Game totals" tab (kind=game; see gameEnd()), and visits from the
 * links posted at launch, on the "Launch links" tab (kind=from; see launchVisit()).
 */

const SHEET_NAME = "Suggestions";
const HEADERS = ["Word", "Description", "Times suggested", "First suggested", "Last suggested", "Site language", "Status"];
const MAX_WORD = 60;
const MAX_DESCRIPTION = 500;
/** All the descriptions of one word together: Sheets refuses a cell over 50,000 characters, and the word with it. */
const MAX_DESCRIPTIONS = 5000;
/** At most this many words on a tab, so that made-up ones can't fill the whole spreadsheet. Words already there still count.
 *  A full tab takes no new word until rows are deleted. */
const MAX_ROWS = 20000;
/** All senders together: at most this many suggestions per 10 minutes, to stop a script flooding the sheet. */
const MAX_PER_10_MIN = 60;

const REJECTED_SHEET = "Rejected guesses";
const REJECTED_HEADERS = ["Word", "Times rejected", "Games", "First rejected", "Last rejected", "Status"];
/** All players together: at most this many rejected guesses per 10 minutes. */
const MAX_REJECTED_PER_10_MIN = 300;

const MISSED_SHEET = "Missed searches";
const MISSED_HEADERS = ["Word", "Times searched", "First", "Last", "Status"];
/** All readers together: at most this many missed searches per 10 minutes. */
const MAX_MISSED_PER_10_MIN = 200;

const TOTALS_SHEET = "Game totals";
const TOTALS_HEADERS = ["Date", "Game", "Finished", "Won", "Played (Għerq only)", "Average", "Average of", "Total behind the average"];
/** What each game's average is of. Kelma's is over won games, the others' over finished games. */
const TOTALS_GAMES = {
  kelma: { name: "Kelma", of: "guesses, when won", max: 6 },
  sellum: { name: "Sellum", of: "lives left", max: 3 },
  gherq: { name: "Għerq", of: "stars", max: 5 },
  fil: { name: "Kobba", of: "hints", max: 50 },
};
/** All players together: at most this many game results per 10 minutes. */
const MAX_GAMES_PER_10_MIN = 600;

const LAUNCH_SHEET = "Launch links";
const LAUNCH_HEADERS = ["Date", "Link", "Visits"];
/** All visitors together: at most this many counted visits per 10 minutes. */
const MAX_LAUNCH_PER_10_MIN = 600;
/** These links always get a row of their own. */
const LAUNCH_LINKS = ["whatsapp", "facebook", "instagram", "tiktok", "reddit", "press", "learners", "partners"];
/** Once a day has this many links, a new name counts as "other", so that made-up ones can't fill the tab. */
const MAX_LAUNCH_LINKS = 40;

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.kind === "rejected") return rejected(p);
  if (p.kind === "search") return missed(p);
  if (p.kind === "game") return gameEnd(p);
  if (p.kind === "from") return launchVisit(p);
  // A hidden field people never see; bots that fill in every field give themselves away.
  if (p.website) return reply({ ok: true });

  const word = plain(clean(p.word, MAX_WORD));
  const description = plain(clean(p.description, MAX_DESCRIPTION));
  const lang = p.lang === "en" ? "en" : "mt";
  if (!word) return reply({ ok: false, error: "empty" });

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (tooMany("count", MAX_PER_10_MIN)) return reply({ ok: false, error: "busy" });
    const sheet = getSheet();
    const now = new Date();
    const key = word.toLowerCase();
    const last = sheet.getLastRow();
    const words = last > 1 ? sheet.getRange(2, 1, last - 1, 1).getValues() : [];
    const at = words.findIndex((r) => String(r[0]).toLowerCase() === key);
    if (at === -1) {
      if (last > MAX_ROWS) return reply({ ok: false, error: "full" });
      sheet.appendRow([safe(word), safe(description), 1, now, now, lang, "New"]);
    } else {
      const row = at + 2;
      const cells = sheet.getRange(row, 2, 1, 4);
      const [desc, times, first] = cells.getValues()[0];
      const descs = String(desc || "");
      const joined = descs ? `${descs} | ${description}` : description;
      const nextDesc = description && !descs.includes(description) && joined.length <= MAX_DESCRIPTIONS ? joined : descs;
      cells.setValues([[safe(nextDesc), Number(times || 1) + 1, first, now]]);
    }
    // written before the next request may read
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  return reply({ ok: true });
}

/**
 * A guess Kelma or Sellum refused as "not in the word list" (lib/rejected-words.ts), so missing
 * words can be found. Each device sends a word once, so "Times rejected" is roughly how many
 * players tried it. Only the word and the game are stored.
 */
function rejected(p) {
  const word = String(p.word || "").toUpperCase();
  // Five tiles of Maltese letters, as the games' keyboards type them.
  if (!/^[ABCDEFGHIJKLMNOPQRSTUVWXYZĊĠĦŻ]{5}$/.test(word)) return reply({ ok: false, error: "word" });
  const game = ["kelma", "sellum"].indexOf(p.game) >= 0 ? p.game : "?";

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (tooMany("rejected", MAX_REJECTED_PER_10_MIN)) return reply({ ok: false, error: "busy" });
    const sheet = getRejectedSheet();
    const now = new Date();
    const last = sheet.getLastRow();
    const words = last > 1 ? sheet.getRange(2, 1, last - 1, 1).getValues() : [];
    const at = words.findIndex((r) => String(r[0]) === word);
    if (at === -1) {
      if (last > MAX_ROWS) return reply({ ok: false, error: "full" });
      sheet.appendRow([word, 1, game, now, now, "New"]);
    } else {
      const cells = sheet.getRange(at + 2, 2, 1, 4);
      const [times, games, first] = cells.getValues()[0];
      const list = String(games || "").split(", ").filter(String);
      if (list.indexOf(game) === -1) list.push(game);
      cells.setValues([[Number(times || 1) + 1, list.join(", "), first, now]]);
    }
    // written before the next request may read
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  return reply({ ok: true });
}

function getRejectedSheet() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = book.getSheetByName(REJECTED_SHEET);
  if (!sheet) {
    sheet = book.insertSheet(REJECTED_SHEET);
    sheet.appendRow(REJECTED_HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, REJECTED_HEADERS.length).setFontWeight("bold");
  }
  return sheet;
}

/**
 * A dictionary search that found nothing (lib/missed-searches.ts): sent once typing has paused, and
 * once per device for each word, so "Times searched" is roughly how many readers looked for it.
 * Only the word is stored.
 */
function missed(p) {
  const word = String(p.word || "").toLowerCase().trim();
  // One word of 3 to 30 letters, as the site sends it: Maltese letters, accents, a hyphen inside, a final apostrophe.
  if (!/^[a-zàáèéìíòóùúċġħż]+(-[a-zàáèéìíòóùúċġħż]+)*'?$/.test(word) || word.length < 3 || word.length > 30) {
    return reply({ ok: false, error: "word" });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (tooMany("missed", MAX_MISSED_PER_10_MIN)) return reply({ ok: false, error: "busy" });
    const sheet = getMissedSheet();
    const now = new Date();
    const last = sheet.getLastRow();
    const words = last > 1 ? sheet.getRange(2, 1, last - 1, 1).getValues() : [];
    const at = words.findIndex((r) => String(r[0]) === word);
    if (at === -1) {
      if (last > MAX_ROWS) return reply({ ok: false, error: "full" });
      sheet.appendRow([word, 1, now, now, "New"]);
    } else {
      const cells = sheet.getRange(at + 2, 2, 1, 3);
      const [times, first] = cells.getValues()[0];
      cells.setValues([[Number(times || 1) + 1, first, now]]);
    }
    // written before the next request may read
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  return reply({ ok: true });
}

function getMissedSheet() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = book.getSheetByName(MISSED_SHEET);
  if (!sheet) {
    sheet = book.insertSheet(MISSED_SHEET);
    sheet.appendRow(MISSED_HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, MISSED_HEADERS.length).setFontWeight("bold");
  }
  return sheet;
}

/**
 * A finished game (lib/analytics.ts): one row per game per day in Malta, and each result adds to it. Only the
 * totals are kept, never a single game. Għerq has no single end, so its "Played" counts players who found a
 * word or gave up, and "Finished" those who reached five stars (also "Won") or gave up. Kobba can't be lost,
 * so its "Won" stays empty.
 */
function gameEnd(p) {
  const id = String(p.game || "");
  const game = Object.prototype.hasOwnProperty.call(TOTALS_GAMES, id) ? TOTALS_GAMES[id] : null;
  const hasScore = p.score !== undefined && p.score !== "";
  const score = hasScore ? Number(p.score) : 0;
  if (!game || (hasScore && !/^\d{1,2}$/.test(String(p.score))) || score > game.max) return reply({ ok: false, error: "game" });
  const one = (v) => (v === "1" ? 1 : 0);

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (tooMany("games", MAX_GAMES_PER_10_MIN)) return reply({ ok: false, error: "busy" });
    const sheet = getTotalsSheet();
    const today = Utilities.formatDate(new Date(), "Europe/Malta", "yyyy-MM-dd");
    const last = sheet.getLastRow();
    const rows = last > 1 ? sheet.getRange(2, 1, last - 1, 2).getValues() : [];
    const at = rows.findIndex((r) => dayText(r[0]) === today && r[1] === game.name);
    const old = at === -1 ? [0, 0, 0, 0, "", 0] : sheet.getRange(at + 2, 3, 1, 6).getValues()[0];
    const finished = Number(old[0] || 0) + one(p.finished);
    const won = Number(old[1] || 0) + one(p.won);
    const played = Number(old[2] || 0) + one(p.played);
    const total = Number(old[5] || 0) + score;
    const outOf = id === "kelma" ? won : finished;
    const values = [
      finished,
      id === "fil" ? "" : won,
      id === "gherq" ? played : "",
      outOf ? Math.round((total / outOf) * 100) / 100 : "",
      game.of,
      total,
    ];
    if (at === -1) sheet.appendRow([today, game.name].concat(values));
    else sheet.getRange(at + 2, 3, 1, 6).setValues([values]);
    // written before the next request may read
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  return reply({ ok: true });
}

/**
 * A visit through a link with a name, kelmtejn.mt/?from=facebook (lib/launch-count.ts): one row per name per
 * day in Malta, and each visit adds one. Only the name is stored.
 */
function launchVisit(p) {
  const name = String(p.from || "");
  if (!/^[a-z0-9-]{2,30}$/.test(name)) return reply({ ok: false, error: "from" });

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (tooMany("launch", MAX_LAUNCH_PER_10_MIN)) return reply({ ok: false, error: "busy" });
    const sheet = getLaunchSheet();
    const today = Utilities.formatDate(new Date(), "Europe/Malta", "yyyy-MM-dd");
    const last = sheet.getLastRow();
    const rows = last > 1 ? sheet.getRange(2, 1, last - 1, 3).getValues() : [];
    const isToday = rows.map((r) => dayText(r[0]) === today);
    const find = (link) => rows.findIndex((r, i) => isToday[i] && String(r[1]) === link);
    const full = isToday.filter(Boolean).length >= MAX_LAUNCH_LINKS;
    const link = find(name) === -1 && full && LAUNCH_LINKS.indexOf(name) === -1 ? "other" : name;
    const at = find(link);
    if (at === -1) {
      sheet.appendRow([today, link, 1]);
    } else {
      sheet.getRange(at + 2, 3, 1, 1).setValues([[Number(rows[at][2] || 0) + 1]]);
    }
    // written before the next request may read
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  return reply({ ok: true });
}

function getLaunchSheet() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = book.getSheetByName(LAUNCH_SHEET);
  if (!sheet) {
    sheet = book.insertSheet(LAUNCH_SHEET);
    sheet.appendRow(LAUNCH_HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, LAUNCH_HEADERS.length).setFontWeight("bold");
    // names are kept as typed: "12-01" would otherwise become a date
    sheet.getRange("B:B").setNumberFormat("@");
  }
  return sheet;
}

/** A date cell as yyyy-MM-dd: Sheets turns the text into a date of its own, at midnight in the sheet's time zone. */
function dayText(value) {
  if (Object.prototype.toString.call(value) !== "[object Date]") return String(value);
  return Utilities.formatDate(value, SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(), "yyyy-MM-dd");
}

function getTotalsSheet() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = book.getSheetByName(TOTALS_SHEET);
  if (!sheet) {
    sheet = book.insertSheet(TOTALS_SHEET);
    sheet.appendRow(TOTALS_HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, TOTALS_HEADERS.length).setFontWeight("bold");
  }
  return sheet;
}

/** Opening the URL in a browser: a sign that the deployment works. */
function doGet() {
  return reply({ ok: true, service: "kelma-suggestions" });
}

function getSheet() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = book.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = book.insertSheet(SHEET_NAME, 0);
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
    sheet.setColumnWidth(1, 180);
    sheet.setColumnWidth(2, 420);
  }
  return sheet;
}

/** Whether this kind of request has reached its limit in the current 10 minutes (counted by the clock, so it always clears). */
function tooMany(kind, max) {
  const cache = CacheService.getScriptCache();
  const key = `${kind}:${Math.floor(Date.now() / 600000)}`;
  const count = Number(cache.get(key) || 0);
  if (count >= max) return true;
  cache.put(key, String(count + 1), 600);
  return false;
}

/** One line, no control characters, trimmed to a length. */
function clean(value, max) {
  return String(value || "")
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

/** Without the signs that start a formula: safe() stops one in the sheet, but not in a CSV copy opened in Excel. */
function plain(text) {
  return text.replace(/^['\s=+\-@]*[=+\-@]\s*/, "");
}

/** Text that starts like a formula (=, +, -, @) is stored as plain text, never run as one. */
function safe(text) {
  return /^[=+\-@]/.test(text) ? `'${text}` : text;
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
