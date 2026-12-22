import type { Move } from "chess.js";

const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };
const byValue = (a: string, b: string) => VALUE[b] - VALUE[a];

/** Captured pieces for each side, and the player's lead in pawns (promotions included). */
export function material(history: Move[], player: "w" | "b") {
  const taken: string[] = [], lost: string[] = [];
  let lead = 0;
  for (const move of history) {
    const sign = move.color === player ? 1 : -1;
    if (move.captured) {
      (sign > 0 ? taken : lost).push(move.captured);
      lead += sign * VALUE[move.captured];
    }
    if (move.promotion) lead += sign * (VALUE[move.promotion] - 1);
  }
  return { taken: taken.sort(byValue), lost: lost.sort(byValue), lead };
}
