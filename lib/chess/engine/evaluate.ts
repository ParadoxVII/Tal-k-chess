import { B, BISHOP_STEPS, K, KNIGHT_STEPS, N, P, Position, Q, QUEEN_STEPS, R, ROOK_STEPS } from "./position.ts";

const PASSED_MG = [0, 0, 4, 10, 24, 48, 80, 0];
const PASSED_EG = [0, 8, 14, 32, 60, 105, 165, 0];
const ATTACK_WEIGHT = [0, 0, 20, 20, 32, 56, 0];

const pawnFiles = [new Uint8Array(10), new Uint8Array(10)];
const rearPawn = [new Int8Array(10), new Int8Array(10)]; // least advanced pawn per file
const frontPawn = [new Int8Array(10), new Int8Array(10)];

/**
 * Score in centipawns from the side to move's point of view.
 *
 * `style[c]` scales how much colour c values attacking the enemy king. At 1
 * it is an ordinary evaluation; above that, the engine starts treating open
 * lines at the king as worth real material, which is where sacrifices come from.
 */
export function evaluate(pos: Position, style: number[]): number {
  let mg = pos.mg, eg = pos.eg;
  const { board, list, count, king } = pos;

  for (let c = 0; c < 2; c++) {
    pawnFiles[c].fill(0); rearPawn[c].fill(9); frontPawn[c].fill(-1);
    for (let i = 0; i < count[c]; i++) {
      const sq = list[(c << 5) + i];
      if ((board[sq] & 7) !== P) continue;
      const f = (sq & 7) + 1, r = c ? 7 - (sq >> 4) : sq >> 4;
      pawnFiles[c][f]++;
      if (r < rearPawn[c][f]) rearPawn[c][f] = r;
      if (r > frontPawn[c][f]) frontPawn[c][f] = r;
    }
  }

  for (let c = 0; c < 2; c++) {
    const sign = c ? -1 : 1, own = pawnFiles[c], theirs = pawnFiles[c ^ 1], theirRear = rearPawn[c ^ 1];
    const enemyKing = king[c ^ 1], kf = enemyKing & 7, kr = enemyKing >> 4;
    let m = 0, e = 0, bishops = 0, attackers = 0, attack = 0;
    for (let i = 0; i < count[c]; i++) {
      const sq = list[(c << 5) + i], type = board[sq] & 7, f = (sq & 7) + 1;
      const r = c ? 7 - (sq >> 4) : sq >> 4;
      if (type === P) {
        if (own[f] > 1) { m -= 6; e -= 12; }
        if (!own[f - 1] && !own[f + 1]) { m -= 10; e -= 12; }
        // Their rear pawns are counted from their side, so rank r is 7 - r for them.
        const stop = 7 - r;
        if (theirRear[f - 1] >= stop && theirRear[f] >= stop && theirRear[f + 1] >= stop) {
          const ahead = sq + (c ? -16 : 16);
          const blocked = board[ahead] !== 0;
          m += PASSED_MG[r];
          e += blocked ? PASSED_EG[r] >> 1 : PASSED_EG[r];
          const pr = c ? 7 - r : r;
          e += (Math.max(Math.abs(kf - f + 1), Math.abs(kr - pr)) -
            Math.max(Math.abs((king[c] & 7) - f + 1), Math.abs((king[c] >> 4) - pr))) * r * 2;
        }
        continue;
      }
      if (type === K) {
        for (let d = -1; d <= 1; d++) {
          const kfile = f + d;
          if (kfile < 1 || kfile > 8) continue;
          if (!own[kfile]) m -= theirs[kfile] ? 20 : 32;
          else if (rearPawn[c][kfile] > r + 2 || r > 1) m -= 12;
          const storm = frontPawn[c ^ 1][kfile];
          if (storm >= 3) m -= (storm - 2) * 6;
        }
        continue;
      }
      if (type === B) bishops++;
      if (type === R) {
        if (!own[f]) { m += theirs[f] ? 14 : 28; e += 10; }
      }
      const steps = type === N ? KNIGHT_STEPS : type === B ? BISHOP_STEPS : type === R ? ROOK_STEPS : QUEEN_STEPS;
      let mobility = 0, hits = 0;
      for (let j = 0; j < steps.length; j++) {
        let to = sq + steps[j];
        while (!(to & 0x88)) {
          const p = board[to];
          if (!p || p >> 3 !== c) mobility++;
          const df = (to & 7) - kf, dr = (to >> 4) - kr;
          if (df <= 1 && df >= -1 && dr <= 1 && dr >= -1) hits++;
          // Look through our own queen and rooks, so batteries count.
          if (type === N || (p && !(p >> 3 === c && ((p & 7) === Q || (p & 7) === type)))) break;
          to += steps[j];
        }
      }
      if (type === N) { m += (mobility - 4) * 4; e += (mobility - 4) * 4; }
      else if (type === B) { m += (mobility - 6) * 5; e += (mobility - 6) * 4; }
      else if (type === R) { m += (mobility - 7) * 2; e += (mobility - 7) * 4; }
      else { m += mobility - 13; e += (mobility - 13) * 3; }
      if (hits) { attackers++; attack += ATTACK_WEIGHT[type] + hits * 7; }
    }
    if (bishops > 1) { m += 28; e += 45; }
    if (attackers > 1) {
      let danger = (attack * [0, 0, 55, 80, 100, 110, 115][Math.min(attackers, 6)]) / 100;
      danger += (danger * danger) / 420;
      m += Math.min(danger, 480) * style[c];
      e += Math.min(danger, 480) * 0.15;
    }
    mg += m * sign;
    eg += e * sign;
  }

  const phase = Math.min(pos.phase, 24);
  let score = (mg * phase + eg * (24 - phase)) / 24;

  // Herd a lone king to the edge, and don't dream of winning without pawns.
  const strong = score > 0 ? 0 : 1, weakCount = count[strong ^ 1];
  if (weakCount === 1 && pos.phase >= 4) {
    const wk = king[strong ^ 1], sk = king[strong];
    const edge = Math.max(Math.abs((wk & 7) - 3.5), Math.abs((wk >> 4) - 3.5));
    const gap = Math.abs((wk & 7) - (sk & 7)) + Math.abs((wk >> 4) - (sk >> 4));
    score += (strong ? -1 : 1) * (edge * 30 + (14 - gap) * 8);
  } else if (frontPawn[strong].every((r) => r < 0) && Math.abs(pos.eg) < 400) score /= 4;

  return Math.round((pos.side ? -score : score) + 10);
}
