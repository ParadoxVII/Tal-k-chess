import { evaluate } from "./evaluate.ts";
import { FLAG_EP, moveFlag, moveFrom, movePromo, moveTo, P, PIECE_VALUE, Position } from "./position.ts";

export const MATE = 30000;
const INF = 32000;
const MAX_PLY = 64;
const TT_SIZE = 1 << 19;
const EXACT = 1, LOWER = 2, UPPER = 3;

export type Limits = { timeMs?: number; depth?: number; nodes?: number };
export type SearchResult = { move: number; score: number; depth: number; nodes: number; pv: number[] };

/**
 * Iterative-deepening alpha-beta (principal variation search) with a
 * transposition table, null-move pruning, late-move reductions, killer and
 * history ordering, and a quiescence search over captures.
 *
 * One Search is created per decision from the FEN it is given. Nothing
 * survives between moves, so it can never drift out of sync with the game.
 */
export class Search {
  nodes = 0;
  private stopped = false;
  private deadline = Infinity;
  private maxNodes = Infinity;
  private key = new Int32Array(TT_SIZE);
  private ttMove = new Int32Array(TT_SIZE);
  private ttInfo = new Int32Array(TT_SIZE);
  private killers = new Int32Array(MAX_PLY * 2 + 4);
  private history = new Int32Array(16 * 128);
  private moves: number[][] = Array.from({ length: MAX_PLY + 2 }, () => []);
  private order: number[][] = Array.from({ length: MAX_PLY + 2 }, () => []);
  private evals = new Int32Array(MAX_PLY + 2);
  pos: Position;
  private style: number[];

  constructor(pos: Position, style: number[] = [1, 1]) {
    this.pos = pos;
    this.style = style;
  }

  private setLimits({ timeMs, nodes }: Limits) {
    this.stopped = false;
    this.deadline = timeMs ? performance.now() + timeMs : Infinity;
    this.maxNodes = nodes ? this.nodes + nodes : Infinity;
  }

  best(limits: Limits): SearchResult {
    this.setLimits(limits);
    const started = performance.now();
    let result: SearchResult = { move: 0, score: 0, depth: 0, nodes: 0, pv: [] };
    for (let depth = 1; depth <= Math.min(limits.depth ?? MAX_PLY - 2, MAX_PLY - 2); depth++) {
      let window = 30;
      let alpha = depth > 4 ? result.score - window : -INF;
      let beta = depth > 4 ? result.score + window : INF;
      let score: number;
      for (;;) {
        score = this.search(depth, alpha, beta, 0, true);
        if (this.stopped) break;
        if (score <= alpha) alpha = Math.max(-INF, score - (window *= 3));
        else if (score >= beta) beta = Math.min(INF, score + (window *= 3));
        else break;
      }
      if (this.stopped && depth > 1) break;
      const pv = this.line(depth);
      result = { move: pv[0] ?? 0, score, depth, nodes: this.nodes, pv };
      if (Math.abs(score) > MATE - 100 && MATE - Math.abs(score) <= depth) break;
      if (limits.timeMs && performance.now() - started > limits.timeMs * 0.6) break;
    }
    result.nodes = this.nodes;
    return result;
  }

  /** Exact score of every legal root move at a fixed depth, best first. */
  scoreAll(depth: number, limits: Limits = {}): { move: number; score: number }[] {
    this.setLimits(limits);
    const scored: { move: number; score: number }[] = [];
    for (const move of this.pos.legalMoves()) {
      this.pos.make(move);
      const score = -this.search(depth - 1, -INF, INF, 1, true);
      this.pos.unmake();
      if (this.stopped) break;
      scored.push({ move, score });
    }
    return scored.sort((a, b) => b.score - a.score);
  }

  /** Is this root move worth at least `floor`? Returns its score if so, otherwise null. */
  verify(move: number, depth: number, floor: number, limits: Limits): number | null {
    this.setLimits(limits);
    if (!this.pos.make(move)) return null;
    const score = -this.search(depth - 1, -INF, -floor + 1, 1, true);
    this.pos.unmake();
    return this.stopped || score < floor ? null : score;
  }

  private line(length: number): number[] {
    const pv: number[] = [];
    while (pv.length < length) {
      const i = this.pos.lo & (TT_SIZE - 1);
      if (this.key[i] !== this.pos.hi || !this.ttMove[i]) break;
      const move = this.ttMove[i];
      if (!this.pos.legalMoves().includes(move) || !this.pos.make(move)) break;
      pv.push(move);
      if (this.repeated()) break;
    }
    for (let i = 0; i < pv.length; i++) this.pos.unmake();
    return pv;
  }

  private repeated() {
    const { ply, half, lo, hi, keysLo, keysHi } = this.pos;
    for (let i = ply - 4; i >= 0 && i >= ply - half; i -= 2)
      if (keysLo[i] === lo && keysHi[i] === hi) return true;
    return false;
  }

  private poll() {
    if ((this.nodes & 1023) === 0 && (this.nodes >= this.maxNodes || performance.now() > this.deadline)) this.stopped = true;
  }

  private scoreMoves(list: number[], n: number, ply: number, hashMove: number, order: number[]) {
    const b = this.pos.board;
    for (let i = 0; i < n; i++) {
      const m = list[i], victim = b[moveTo(m)] & 7;
      if (m === hashMove) order[i] = 1 << 30;
      else if (victim || movePromo(m) || moveFlag(m) === FLAG_EP) {
        const gain = PIECE_VALUE[victim || (movePromo(m) ? 0 : P)] + (movePromo(m) ? PIECE_VALUE[movePromo(m)] : 0);
        const cost = b[moveFrom(m)] & 7;
        const good = PIECE_VALUE[cost] <= gain || this.pos.see(m) >= 0;
        order[i] = (good ? 1 << 28 : -(1 << 28)) + gain * 16 - cost;
      } else if (m === this.killers[ply * 2]) order[i] = (1 << 27) + 1;
      else if (m === this.killers[ply * 2 + 1]) order[i] = 1 << 27;
      else order[i] = this.history[(b[moveFrom(m)] << 7) | moveTo(m)];
    }
  }

  private pick(list: number[], order: number[], i: number, n: number) {
    let best = i;
    for (let j = i + 1; j < n; j++) if (order[j] > order[best]) best = j;
    const m = list[best], o = order[best];
    list[best] = list[i]; order[best] = order[i];
    list[i] = m; order[i] = o;
    return m;
  }

  private search(depth: number, alpha: number, beta: number, ply: number, allowNull: boolean): number {
    const pos = this.pos;
    if (ply > 0) {
      if (pos.half >= 100 || this.repeated()) return 0;
      if (pos.phase <= 1 && pos.count[0] + pos.count[1] <= 3 && pos.eg < 340 && pos.eg > -340 && !this.hasPawn()) return 0;
      alpha = Math.max(alpha, -MATE + ply);
      beta = Math.min(beta, MATE - ply - 1);
      if (alpha >= beta) return alpha;
    }
    const inCheck = pos.inCheck();
    if (inCheck) depth++;
    if (depth <= 0) return this.quiesce(alpha, beta, ply);
    if (ply >= MAX_PLY) return evaluate(pos, this.style);
    this.nodes++;
    this.poll();
    if (this.stopped) return 0;

    const pvNode = beta - alpha > 1;
    const slot = pos.lo & (TT_SIZE - 1);
    let hashMove = 0;
    if (this.key[slot] === pos.hi && this.ttInfo[slot]) {
      const info = this.ttInfo[slot];
      hashMove = this.ttMove[slot];
      if (!pvNode && ((info >> 2) & 127) >= depth) {
        let score = info >> 16;
        if (score > MATE - 200) score -= ply; else if (score < -MATE + 200) score += ply;
        const bound = info & 3;
        if (bound === EXACT || (bound === LOWER && score >= beta) || (bound === UPPER && score <= alpha)) return score;
      }
    }

    const standing = inCheck ? -INF : evaluate(pos, this.style);
    this.evals[ply] = standing;
    const improving = !inCheck && ply >= 2 && standing > this.evals[ply - 2];

    if (!pvNode && !inCheck && Math.abs(beta) < MATE - 200) {
      if (depth <= 6 && standing - 85 * (depth - (improving ? 1 : 0)) >= beta) return standing;
      const pieces = pos.count[pos.side] > 1 && pos.phase > 2;
      if (allowNull && depth >= 3 && standing >= beta && pieces) {
        const reduction = 3 + (depth >> 2) + Math.min(2, ((standing - beta) / 200) | 0);
        pos.makeNull();
        const score = -this.search(depth - reduction, -beta, -beta + 1, ply + 1, false);
        pos.unmakeNull();
        if (this.stopped) return 0;
        if (score >= beta) return score > MATE - 200 ? beta : score;
      }
    }

    const list = this.moves[ply], order = this.order[ply];
    const n = pos.generate(list);
    this.scoreMoves(list, n, ply, hashMove, order);
    const before = alpha;
    let best = -INF, bestMove = 0, played = 0;
    for (let i = 0; i < n; i++) {
      const m = this.pick(list, order, i, n);
      const quiet = !pos.board[moveTo(m)] && !movePromo(m) && moveFlag(m) !== FLAG_EP;
      const historyIndex = (pos.board[moveFrom(m)] << 7) | moveTo(m);
      if (!pvNode && !inCheck && quiet && played > 0 && best > -MATE + 200) {
        if (depth <= 4 && played > 4 + depth * depth * (improving ? 2 : 1)) continue;
        if (depth <= 5 && standing + 90 + 90 * depth <= alpha) continue;
      }
      if (!pos.make(m)) continue;
      played++;
      let score: number;
      if (played === 1) score = -this.search(depth - 1, -beta, -alpha, ply + 1, true);
      else {
        let reduction = 0;
        if (depth >= 3 && played > 3 && quiet && !inCheck) {
          reduction = (0.6 + (Math.log(depth) * Math.log(played)) / 2.1) | 0;
          if (pvNode) reduction--;
          if (!improving) reduction++;
          if (order[i] >= 1 << 27) reduction--;
          reduction -= Math.max(-1, Math.min(2, (this.history[historyIndex] / 6000) | 0));
          if (reduction > 0 && pos.inCheck()) reduction--;
          reduction = Math.max(0, Math.min(reduction, depth - 2));
        }
        score = -this.search(depth - 1 - reduction, -alpha - 1, -alpha, ply + 1, true);
        if (reduction && score > alpha) score = -this.search(depth - 1, -alpha - 1, -alpha, ply + 1, true);
        if (score > alpha && score < beta) score = -this.search(depth - 1, -beta, -alpha, ply + 1, true);
      }
      pos.unmake();
      if (this.stopped) return 0;
      if (score > best) {
        best = score;
        bestMove = m;
        if (score > alpha) alpha = score;
        if (alpha >= beta) {
          if (quiet) {
            if (this.killers[ply * 2] !== m) { this.killers[ply * 2 + 1] = this.killers[ply * 2]; this.killers[ply * 2] = m; }
            const bonus = Math.min(depth * depth * 8, 1600);
            this.history[historyIndex] += bonus - ((this.history[historyIndex] * bonus) >> 14);
            for (let j = 0; j < i; j++) {
              const o = list[j];
              if (pos.board[moveTo(o)] || movePromo(o)) continue;
              const h = (pos.board[moveFrom(o)] << 7) | moveTo(o);
              this.history[h] -= bonus + ((this.history[h] * bonus) >> 14);
            }
          }
          break;
        }
      }
    }
    if (!played) return inCheck ? -MATE + ply : 0;

    let stored = best;
    if (stored > MATE - 200) stored += ply; else if (stored < -MATE + 200) stored -= ply;
    this.key[slot] = pos.hi;
    this.ttMove[slot] = bestMove;
    this.ttInfo[slot] = (stored << 16) | (Math.min(depth, 127) << 2) | (best >= beta ? LOWER : best > before ? EXACT : UPPER);
    return best;
  }

  private hasPawn() {
    const { board, list, count } = this.pos;
    for (let c = 0; c < 2; c++) for (let i = 0; i < count[c]; i++) if ((board[list[(c << 5) + i]] & 7) === P) return true;
    return false;
  }

  private quiesce(alpha: number, beta: number, ply: number): number {
    const pos = this.pos;
    this.nodes++;
    this.poll();
    if (this.stopped) return 0;
    if (ply >= MAX_PLY) return evaluate(pos, this.style);
    const inCheck = pos.inCheck();
    let best = -INF, standing = 0;
    if (!inCheck) {
      best = standing = evaluate(pos, this.style);
      if (best >= beta) return best;
      if (best > alpha) alpha = best;
    }
    const list = this.moves[ply], order = this.order[ply];
    const n = pos.generate(list, !inCheck);
    this.scoreMoves(list, n, ply, 0, order);
    let played = 0;
    for (let i = 0; i < n; i++) {
      const m = this.pick(list, order, i, n);
      if (!inCheck) {
        if (order[i] < 0) break; // losing captures sort last
        if (!movePromo(m) && standing + PIECE_VALUE[pos.board[moveTo(m)] & 7 || P] + 150 <= alpha) continue;
      }
      if (!pos.make(m)) continue;
      played++;
      const score = -this.quiesce(-beta, -alpha, ply + 1);
      pos.unmake();
      if (this.stopped) return 0;
      if (score > best) {
        best = score;
        if (score > alpha) alpha = score;
        if (alpha >= beta) break;
      }
    }
    return inCheck && !played ? -MATE + ply : best;
  }
}
