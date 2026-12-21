import assert from "node:assert/strict";
import { test } from "node:test";
import { Position, perft } from "../lib/chess/engine/position.ts";

// Published move counts. Any castling, en passant, pin or promotion bug breaks these.
const cases: [string, string, number, number][] = [
  ["start position", "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", 4, 197281],
  ["kiwipete", "r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1", 4, 4085603],
  ["en passant pins", "8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1", 5, 674624],
  ["promotions", "r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1", 4, 422333],
  ["castling traps", "rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8", 4, 2103487],
];

for (const [name, fen, depth, nodes] of cases)
  test(`perft: ${name}`, () => {
    const pos = new Position(fen);
    const before = [pos.lo, pos.hi, pos.mg, pos.eg, pos.phase].join();
    assert.equal(perft(pos, depth), nodes);
    assert.equal([pos.lo, pos.hi, pos.mg, pos.eg, pos.phase].join(), before);
  });
