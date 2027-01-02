/**
 * A meaning as it is shown: Ġabra's "sb." and "sth." written out, "to enrol somebody" (the user, 2027-01-01). Only the
 * showing changes: the data keeps Ġabra's text, and anything that looks a meaning up in it compares that, or both sides
 * written out.
 */
export const plainMeaning = (gloss: string) =>
  /\bsb\b|\bs\.?th\b/.test(gloss) ? gloss.replace(/\bsb\b\.?/g, "somebody").replace(/\bs\.?th\b\.?/g, "something") : gloss;
