import { moveTo, PIECE_VALUE, Position, toUci } from "./position.ts";
import { MATE, Search } from "./search.ts";

export type PlayRequest = {
  fen: string;
  /** FENs of the positions that led here, for repetition detection. */
  previous?: string[];
  /** 0 (complete beginner) to 20 (full strength). */
  skill: number;
  /** 0 (solid) to 1 (throws pieces at your king). */
  aggression: number;
  timeMs: number;
  /** Training mode: play a deliberate, punishable mistake on this move if there is a fair one. */
  makeMistake?: boolean;
  random?: () => number;
};

export type PlayReply = {
  move: string;
  /** Centipawns from the bot's point of view. */
  score: number;
  /** Moves until mate: positive if the bot is mating, negative if it is being mated. */
  mateIn: number | null;
  depth: number;
  nodes: number;
  /** Centipawns of material offered by this move, 0 for an ordinary move. */
  sacrifice: number;
  /** Set when the move is a deliberate training mistake: the reply that punishes it. */
  punishedBy: string | null;
};

export type AnalysisReply = { move: string; score: number; mateIn: number | null; depth: number };

const mateIn = (score: number) =>
  Math.abs(score) > MATE - 200 ? Math.sign(score) * Math.ceil((MATE - Math.abs(score)) / 2) : null;

/** How much material a move offers: the opponent's best capture afterwards, minus what we just took. */
export function materialOffered(pos: Position, move: number): number {
  const won = PIECE_VALUE[pos.board[moveTo(move)] & 7];
  if (!pos.make(move)) return 0;
  let loss = 0;
  if (!pos.inCheck() || pos.legalMoves().length) {
    const captures: number[] = [], n = pos.generate(captures, true);
    for (let i = 0; i < n; i++) {
      if (!pos.board[moveTo(captures[i])]) continue;
      const gain = pos.see(captures[i]);
      if (gain > loss && pos.make(captures[i])) { pos.unmake(); loss = gain; }
    }
  }
  pos.unmake();
  return Math.max(0, loss - won);
}

export function analyse(fen: string, timeMs: number, previous: string[] = []): AnalysisReply {
  const result = new Search(new Position(fen, previous)).best({ timeMs });
  return { move: result.move ? toUci(result.move) : "", score: result.score, mateIn: mateIn(result.score), depth: result.depth };
}

export function choosePlay(req: PlayRequest): PlayReply {
  const random = req.random ?? Math.random;
  const pos = new Position(req.fen, req.previous);
  const legal = pos.legalMoves();
  if (!legal.length) throw new Error("No legal moves available");
  const style = [1, 1];
  style[pos.side] = 1 + req.aggression * 0.7;
  const search = new Search(pos, style);
  const reply = (move: number, score: number, depth: number, punishedBy: string | null = null): PlayReply => ({
    move: toUci(move), score, mateIn: mateIn(score), depth, nodes: search.nodes,
    sacrifice: materialOffered(pos, move), punishedBy,
  });

  if (req.makeMistake) {
    const all = search.scoreAll(4, { timeMs: 1500 });
    // Big enough to notice, small enough to learn from, and never when it would end the game.
    const fair = all.filter((m) => {
      const loss = all[0].score - m.score;
      return loss >= 130 && loss <= 420 && m.score > -700;
    });
    if (all[0].score > -400 && all[0].score < MATE - 200 && fair.length) {
      const chosen = fair[Math.floor(random() * Math.min(fair.length, 6))];
      pos.make(chosen.move);
      const answer = search.best({ depth: 6, timeMs: 400 });
      pos.unmake();
      return reply(chosen.move, -answer.score, 6, toUci(answer.move));
    }
  }

  if (req.skill < 14) {
    // Weaker levels see fewer moves ahead and misjudge what they do see.
    const depth = 1 + Math.floor(req.skill / 4);
    const noise = 12 + (14 - req.skill) * 13;
    const all = search.scoreAll(depth, { timeMs: 2500 });
    let best = all[0], bestValue = -Infinity;
    for (const m of all) {
      const gauss = (random() + random() + random() + random() - 2) * 1.7;
      const flair = req.aggression * Math.min(materialOffered(pos, m.move), 300) * 0.12;
      const value = m.score + gauss * noise + flair;
      if (value > bestValue) { bestValue = value; best = m; }
    }
    return reply(best.move, best.score, depth);
  }

  // Below full strength the search gets a node budget: about 500 at skill 14, rising to 60,000 at 19.
  const nodes = req.skill >= 20 ? undefined : Math.round(500 * Math.pow(300, (req.skill - 14) / 6));
  const hunting = req.aggression > 0.3 && legal.length > 1;
  const main = search.best({ timeMs: req.timeMs * (hunting ? 0.65 : 1), nodes });

  // Sacrifice hunt: any move that offers material and still holds up, within a
  // small margin of the best move, is played instead. The margin is the price
  // paid for style; the search at near-full depth keeps the attack honest.
  if (hunting && Math.abs(main.score) < MATE - 200 && main.score > -250 && !materialOffered(pos, main.move)) {
    const floor = main.score - Math.round(req.aggression * 45);
    const offers = legal
      .filter((m) => m !== main.move)
      .map((move) => ({ move, offered: materialOffered(pos, move) }))
      .filter((o) => o.offered >= 150)
      .sort((a, b) => a.offered - b.offered);
    const until = performance.now() + req.timeMs * 0.35;
    for (const { move } of offers) {
      const left = until - performance.now();
      if (left < 5) break;
      const score = search.verify(move, Math.max(4, main.depth - 1), floor, { timeMs: left, nodes: nodes && nodes / 3 });
      if (score !== null) return reply(move, score, main.depth);
    }
  }
  return reply(main.move, main.score, main.depth);
}
