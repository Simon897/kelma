import { MAX_GUESSES, scoreGuess, type LetterState } from "./game";

const EMOJI: Record<"normal" | "contrast", Record<LetterState, string>> = {
  normal: { correct: "🟩", present: "🟨", absent: "⬜" },
  contrast: { correct: "🟧", present: "🟦", absent: "⬜" },
};

export function shareText(opts: {
  day: number;
  guesses: string[];
  solution: string;
  won: boolean;
  highContrast: boolean;
}): string {
  const set = EMOJI[opts.highContrast ? "contrast" : "normal"];
  const score = opts.won ? `${opts.guesses.length}/${MAX_GUESSES}` : `X/${MAX_GUESSES}`;
  const rows = opts.guesses.map((g) => scoreGuess(g, opts.solution).map((s) => set[s]).join(""));
  return [`Kelma #${opts.day + 1} ${score}`, ...rows].join("\n");
}
