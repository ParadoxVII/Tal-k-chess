// Plays the engine against the original one-move bot: npm run match -- [games] [skill]
import { Chess } from "chess.js";
import { choosePlay } from "../lib/chess/engine/play.ts";
import { LegalMoveBot } from "../lib/chess/legal-move-bot.ts";

const games = Number(process.argv[2] ?? 10), skill = Number(process.argv[3] ?? 20);
const old = new LegalMoveBot();
const score = { win: 0, draw: 0, loss: 0 };

for (let i = 0; i < games; i++) {
  const game = new Chess(), engineColor = i % 2 ? "b" : "w";
  while (!game.isGameOver()) {
    const previous = game.history({ verbose: true }).map((move) => move.before);
    const uci = game.turn() === engineColor
      ? choosePlay({ fen: game.fen(), previous, skill, aggression: 1, timeMs: 200 }).move
      : await old.getBestMove(game.fen(), { skillLevel: 20, timeLimitMs: 50 });
    game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  }
  score[!game.isCheckmate() ? "draw" : game.turn() === engineColor ? "loss" : "win"]++;
  console.log(`Game ${i + 1}: +${score.win} =${score.draw} -${score.loss}`);
}
