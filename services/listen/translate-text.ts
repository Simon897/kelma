/** What may be sent for translation, for the service (translate.ts) and for the page, so that both use one limit. */

/** The longest text translated in one go, in characters. */
export const MAX_TRANSLATE = 500;

/** The text as it is sent: Google counts every character, spaces included. Line breaks stay. */
export const plainText = (text: string) =>
  text
    .normalize("NFC")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n\s*/g, "\n")
    .trim();

/** Why the text can't be translated, or null when it can. */
export function translateProblem(text: string): "long" | "text" | null {
  const plain = plainText(text);
  if ([...plain].length > MAX_TRANSLATE) return "long";
  return /\p{Script=Latin}/u.test(plain) ? null : "text";
}
