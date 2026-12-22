export const files = ["a", "b", "c", "d", "e", "f", "g", "h"];

export const pieceGlyph: Record<string, string> = {
  p: "♟︎",
  n: "♞︎",
  b: "♝︎",
  r: "♜︎",
  q: "♛︎",
  k: "♚︎",
};

export const voiceOptions = [
  "Default voice",
  "Samantha",
  "Karen",
  "Moira",
  "Victoria",
  "Daniel",
  "Alex",
  "Google UK English Female",
  "Google US English",
  "Microsoft Zira",
  "Microsoft Hazel",
  "Thomas",
];

/**
 * Approximate ratings from matches against Stockfish 11 limited to 1350-2300
 * (see README); the slider interpolates between them.
 */
const RATING_ANCHORS: [skill: number, rating: number][] = [
  [0, 400], [1, 450], [6, 900], [11, 1450], [13, 1700], [16, 1800], [18, 2100], [20, 2250],
];

export function ratingFor(skill: number): number {
  const upper = Math.max(1, RATING_ANCHORS.findIndex(([s]) => s >= skill));
  const [s0, r0] = RATING_ANCHORS[upper - 1], [s1, r1] = RATING_ANCHORS[upper];
  return Math.round((r0 + ((skill - s0) / (s1 - s0)) * (r1 - r0)) / 50) * 50;
}

export type Side = "white" | "black" | "random";
