import assert from "node:assert/strict";
import { test } from "node:test";
import { Chess } from "chess.js";
import { analyse, choosePlay } from "../lib/chess/engine/play.ts";

const full = { skill: 20, aggression: 1, timeMs: 1500 };

test("sacrifices the queen for a forced mate", () => {
  const reply = choosePlay({ fen: "2rr3k/pp3pp1/1nnqbN1p/3pN3/2pP4/2P3Q1/PPB4P/R4RK1 w - - 0 1", ...full });
  assert.equal(reply.move, "g3g6");
  assert.equal(reply.mateIn, 2);
  assert.ok(reply.sacrifice >= 800);
});

test("takes a hanging queen", () => {
  assert.equal(analyse("rnb1kbnr/pppp1ppp/8/4p1q1/4P3/3P4/PPP2PPP/RNBQKBNR w KQkq - 1 3", 300).move, "c1g5");
});

test("training mistakes are real, and come with the move that punishes them", () => {
  const fen = "r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - 5 4";
  const honest = analyse(fen, 400);
  const slip = choosePlay({ fen, skill: 11, aggression: 0, timeMs: 500, makeMistake: true, random: () => 0 });
  assert.ok(slip.punishedBy);
  assert.ok(honest.score - slip.score >= 80, `${honest.score} vs ${slip.score}`);
});

test("every level only plays legal moves", () => {
  for (const skill of [0, 5, 10, 13, 16]) {
    const game = new Chess();
    for (let i = 0; i < 40 && !game.isGameOver(); i++) {
      const { move } = choosePlay({ fen: game.fen(), skill, aggression: 0.5, timeMs: 40 });
      assert.ok(game.move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] }));
    }
  }
});
