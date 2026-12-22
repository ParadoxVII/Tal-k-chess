/**
 * Board representation and move generation for the Tal-k engine.
 *
 * 0x88 mailbox board with piece lists. A square is `rank * 16 + file`, so
 * `sq & 0x88` is non-zero exactly when a step has walked off the board.
 * Pieces are 1..6 (P N B R Q K) for white and the same value | 8 for black.
 */
export const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;

export const FLAG_DOUBLE = 1, FLAG_EP = 2, FLAG_CASTLE = 3;

// Moves are packed into one integer: from | to << 7 | promotion << 14 | flag << 17.
export const moveFrom = (m: number) => m & 127;
export const moveTo = (m: number) => (m >> 7) & 127;
export const movePromo = (m: number) => (m >> 14) & 7;
export const moveFlag = (m: number) => (m >> 17) & 3;
const pack = (from: number, to: number, promo = 0, flag = 0) =>
  from | (to << 7) | (promo << 14) | (flag << 17);

export const KNIGHT_STEPS = [31, 33, 14, 18, -31, -33, -14, -18];
export const BISHOP_STEPS = [15, 17, -15, -17];
export const ROOK_STEPS = [1, -1, 16, -16];
export const QUEEN_STEPS = [...BISHOP_STEPS, ...ROOK_STEPS];

export const PIECE_VALUE = [0, 100, 320, 335, 500, 950, 20000];

const PHASE = [0, 0, 1, 1, 2, 4, 0];
const MATERIAL_MG = [0, 85, 330, 345, 480, 980, 0];
const MATERIAL_EG = [0, 110, 300, 315, 530, 960, 0];

// Piece-square values, generated from a few positional rules rather than
// copied tables: advance pawns, centralise pieces, tuck the king away early
// and walk it to the middle late.
const PST_MG = new Int32Array(16 * 128);
const PST_EG = new Int32Array(16 * 128);
const PAWN_MG = [0, 0, 3, 8, 16, 32, 60, 0];
const PAWN_EG = [0, 0, 5, 15, 35, 70, 120, 0];

function squareBonus(piece: number, file: number, rank: number): [number, number] {
  const df = Math.abs(file - 3.5) - 0.5; // 0 (d/e) .. 3 (a/h)
  const dr = Math.abs(rank - 3.5) - 0.5;
  const centre = Math.max(df, dr) + (df + dr) / 4;
  switch (piece) {
    case P: {
      let mg = PAWN_MG[rank] - df * 3;
      if (df === 0 && rank === 1) mg -= 18;
      if (df === 0 && rank === 3) mg += 16;
      if (df === 1 && rank === 3) mg += 6;
      return [mg, PAWN_EG[rank]];
    }
    case N:
      return [22 - centre * 13 - (rank === 0 ? 8 : 0), 14 - centre * 9];
    case B:
      return [14 - centre * 6 - (rank === 0 ? 10 : 0), 8 - centre * 4];
    case R:
      return [(rank === 6 ? 18 : 0) + (df < 1 ? 6 : 0) - (rank > 0 && rank < 4 ? 5 : 0), rank === 6 ? 14 : 3];
    case Q:
      return [4 - centre * 2, 18 - centre * 8];
    default: {
      let mg = -rank * 24;
      if (rank === 0) mg += file === 6 ? 38 : file === 2 ? 28 : file === 1 || file === 7 ? 22 : file === 0 ? 14 : file === 4 ? 4 : -8;
      return [mg, 28 - centre * 15];
    }
  }
}

const Z = new Int32Array(16 * 128 * 2);
const Z_CASTLE = new Int32Array(32);
const Z_EP = new Int32Array(16);
let seed = 0x2f6e2b1;
const rand32 = () => {
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  return seed | 0;
};
const Z_SIDE_LO = rand32(), Z_SIDE_HI = rand32();
for (let i = 0; i < Z.length; i++) Z[i] = rand32();
for (let i = 0; i < 32; i++) Z_CASTLE[i] = rand32();
for (let i = 0; i < 16; i++) Z_EP[i] = rand32();

for (let type = P; type <= K; type++)
  for (let rank = 0; rank < 8; rank++)
    for (let file = 0; file < 8; file++) {
      const [mg, eg] = squareBonus(type, file, rank);
      const w = (type << 7) | (rank * 16 + file);
      const b = ((type | 8) << 7) | ((7 - rank) * 16 + file);
      PST_MG[w] = Math.round(mg) + MATERIAL_MG[type];
      PST_EG[w] = Math.round(eg) + MATERIAL_EG[type];
      PST_MG[b] = -PST_MG[w];
      PST_EG[b] = -PST_EG[w];
    }

// Castling rights: 1 = K, 2 = Q, 4 = k, 8 = q. Touching a square clears them.
const RIGHTS = new Uint8Array(128).fill(15);
RIGHTS[4] = 12; RIGHTS[7] = 14; RIGHTS[0] = 13;
RIGHTS[116] = 3; RIGHTS[119] = 11; RIGHTS[112] = 7;

const FEN_PIECES = ".PNBRQK..pnbrqk";
const MAX = 1024;

export const squareName = (sq: number) => "abcdefgh"[sq & 7] + ((sq >> 4) + 1);
export const parseSquare = (s: string) => (s.charCodeAt(1) - 49) * 16 + s.charCodeAt(0) - 97;
export const toUci = (m: number) =>
  squareName(moveFrom(m)) + squareName(moveTo(m)) + (movePromo(m) ? ".pnbrq"[movePromo(m)] : "");

export class Position {
  board = new Uint8Array(128);
  list = new Uint8Array(64); // squares: white from 0, black from 32
  index = new Uint8Array(128);
  count = [0, 0];
  king = [0, 0];
  side = 0;
  castling = 0;
  ep = -1;
  half = 0;
  lo = 0;
  hi = 0;
  mg = 0;
  eg = 0;
  phase = 0;
  ply = 0;
  /** Hashes of every position so far, for repetition detection. */
  keysLo = new Int32Array(MAX);
  keysHi = new Int32Array(MAX);
  private undoInfo = new Int32Array(MAX * 4);

  constructor(fen: string, previous: string[] = []) {
    // Earlier positions only matter for repetitions, so just their keys are kept.
    for (const old of previous.slice(-100)) {
      this.load(old);
      this.keysLo[this.ply] = this.lo;
      this.keysHi[this.ply] = this.hi;
      this.ply++;
    }
    this.load(fen);
    this.keysLo[this.ply] = this.lo;
    this.keysHi[this.ply] = this.hi;
  }

  private load(fen: string) {
    this.board.fill(0);
    this.count = [0, 0];
    this.lo = this.hi = this.mg = this.eg = this.phase = 0;
    const [rows, side, castling, ep, half] = fen.split(" ");
    rows.split("/").forEach((row, i) => {
      let file = 0;
      for (const ch of row) {
        if (ch >= "1" && ch <= "8") file += Number(ch);
        else this.put(FEN_PIECES.indexOf(ch), (7 - i) * 16 + file++);
      }
    });
    this.side = side === "b" ? 1 : 0;
    this.castling = 0;
    for (const ch of castling ?? "") this.castling |= { K: 1, Q: 2, k: 4, q: 8 }[ch] ?? 0;
    this.ep = ep && ep !== "-" ? parseSquare(ep) : -1;
    if (this.ep >= 0 && !this.epUsable(this.ep, this.side)) this.ep = -1;
    this.half = Number(half ?? 0) || 0;
    if (this.side) { this.lo ^= Z_SIDE_LO; this.hi ^= Z_SIDE_HI; }
    this.lo ^= Z_CASTLE[this.castling];
    this.hi ^= Z_CASTLE[this.castling + 16];
    if (this.ep >= 0) { this.lo ^= Z_EP[this.ep & 7]; this.hi ^= Z_EP[(this.ep & 7) + 8]; }
  }

  /** Only record en passant when a pawn could take, so equal positions hash equally. */
  private epUsable(sq: number, side: number) {
    const pawn = side ? P | 8 : P;
    const back = side ? 16 : -16;
    const a = sq + back - 1, b = sq + back + 1;
    return (!(a & 0x88) && this.board[a] === pawn) || (!(b & 0x88) && this.board[b] === pawn);
  }

  private put(piece: number, sq: number) {
    const c = piece >> 3, at = (c << 5) + this.count[c]++;
    this.board[sq] = piece;
    this.list[at] = sq;
    this.index[sq] = at;
    if ((piece & 7) === K) this.king[c] = sq;
    const i = (piece << 7) | sq;
    this.lo ^= Z[i]; this.hi ^= Z[i + 2048];
    this.mg += PST_MG[i]; this.eg += PST_EG[i];
    this.phase += PHASE[piece & 7];
  }

  private take(sq: number) {
    const piece = this.board[sq], c = piece >> 3;
    const at = this.index[sq], last = this.list[(c << 5) + --this.count[c]];
    this.list[at] = last;
    this.index[last] = at;
    this.board[sq] = 0;
    const i = (piece << 7) | sq;
    this.lo ^= Z[i]; this.hi ^= Z[i + 2048];
    this.mg -= PST_MG[i]; this.eg -= PST_EG[i];
    this.phase -= PHASE[piece & 7];
    return piece;
  }

  private shift(from: number, to: number) {
    const piece = this.board[from], at = this.index[from];
    this.board[from] = 0;
    this.board[to] = piece;
    this.list[at] = to;
    this.index[to] = at;
    if ((piece & 7) === K) this.king[piece >> 3] = to;
    const a = (piece << 7) | from, b = (piece << 7) | to;
    this.lo ^= Z[a] ^ Z[b]; this.hi ^= Z[a + 2048] ^ Z[b + 2048];
    this.mg += PST_MG[b] - PST_MG[a]; this.eg += PST_EG[b] - PST_EG[a];
  }

  private saveState(move: number, captured: number) {
    const u = this.ply * 4;
    this.undoInfo[u] = move;
    this.undoInfo[u + 1] = captured;
    this.undoInfo[u + 2] = this.castling | ((this.ep + 1) << 4);
    this.undoInfo[u + 3] = this.half;
  }

  private flipSide() {
    this.side ^= 1;
    this.lo ^= Z_SIDE_LO; this.hi ^= Z_SIDE_HI;
    this.ply++;
    this.keysLo[this.ply] = this.lo;
    this.keysHi[this.ply] = this.hi;
  }

  private clearEp() {
    if (this.ep >= 0) { this.lo ^= Z_EP[this.ep & 7]; this.hi ^= Z_EP[(this.ep & 7) + 8]; this.ep = -1; }
  }

  /** Plays a pseudo-legal move. Returns false (already undone) if it leaves the king in check. */
  make(m: number): boolean {
    const from = moveFrom(m), to = moveTo(m), flag = moveFlag(m), promo = movePromo(m);
    const us = this.side, forward = us ? -16 : 16;
    const isPawn = (this.board[from] & 7) === P;
    let captured = 0;
    if (flag === FLAG_EP) captured = this.board[to - forward];
    else captured = this.board[to];
    this.saveState(m, captured);
    this.clearEp();
    if (captured) this.take(flag === FLAG_EP ? to - forward : to);
    if (promo) { this.take(from); this.put(promo | (us << 3), to); }
    else this.shift(from, to);
    if (flag === FLAG_CASTLE) {
      if (to > from) this.shift(to + 1, to - 1);
      else this.shift(to - 2, to + 1);
    } else if (flag === FLAG_DOUBLE && this.epUsable(to - forward, us ^ 1)) {
      this.ep = to - forward;
      this.lo ^= Z_EP[this.ep & 7]; this.hi ^= Z_EP[(this.ep & 7) + 8];
    }
    const rights = this.castling & RIGHTS[from] & RIGHTS[to];
    if (rights !== this.castling) {
      this.lo ^= Z_CASTLE[this.castling] ^ Z_CASTLE[rights];
      this.hi ^= Z_CASTLE[this.castling + 16] ^ Z_CASTLE[rights + 16];
      this.castling = rights;
    }
    this.half = captured || isPawn ? 0 : this.half + 1;
    this.flipSide();
    if (this.attacked(this.king[us], us ^ 1)) { this.unmake(); return false; }
    return true;
  }

  unmake() {
    this.ply--;
    const u = this.ply * 4, m = this.undoInfo[u], captured = this.undoInfo[u + 1];
    const from = moveFrom(m), to = moveTo(m), flag = moveFlag(m);
    this.side ^= 1;
    const us = this.side;
    if (flag === FLAG_CASTLE) {
      if (to > from) this.shift(to - 1, to + 1);
      else this.shift(to + 1, to - 2);
    }
    if (movePromo(m)) { this.take(to); this.put(P | (us << 3), from); }
    else this.shift(to, from);
    if (captured) this.put(captured, flag === FLAG_EP ? to + (us ? 16 : -16) : to);
    this.restore(u);
  }

  makeNull() {
    this.saveState(0, 0);
    this.clearEp();
    this.half++;
    this.flipSide();
  }

  unmakeNull() {
    this.ply--;
    this.side ^= 1;
    this.restore(this.ply * 4);
  }

  private restore(u: number) {
    this.castling = this.undoInfo[u + 2] & 15;
    this.ep = (this.undoInfo[u + 2] >> 4) - 1;
    this.half = this.undoInfo[u + 3];
    this.lo = this.keysLo[this.ply];
    this.hi = this.keysHi[this.ply];
  }

  attacked(sq: number, by: number): boolean {
    const b = this.board, c = by << 3;
    const pawnFrom = by ? 16 : -16;
    let s = sq + pawnFrom - 1;
    if (!(s & 0x88) && b[s] === (P | c)) return true;
    s += 2;
    if (!(s & 0x88) && b[s] === (P | c)) return true;
    for (let i = 0; i < 8; i++) {
      s = sq + KNIGHT_STEPS[i];
      if (!(s & 0x88) && b[s] === (N | c)) return true;
    }
    for (let i = 0; i < 8; i++) {
      const step = QUEEN_STEPS[i], slider = (i < 4 ? B : R) | c;
      s = sq + step;
      if (!(s & 0x88) && b[s] === (K | c)) return true;
      while (!(s & 0x88)) {
        const p = b[s];
        if (p) { if (p === slider || p === (Q | c)) return true; break; }
        s += step;
      }
    }
    return false;
  }

  inCheck() { return this.attacked(this.king[this.side], this.side ^ 1); }

  /** Pseudo-legal moves; `make` filters the illegal ones. */
  generate(out: number[], capturesOnly = false): number {
    const b = this.board, us = this.side, base = us << 5;
    const forward = us ? -16 : 16, home = us ? 6 : 1, last = us ? 0 : 7;
    let n = 0;
    for (let i = 0; i < this.count[us]; i++) {
      const from = this.list[base + i], type = b[from] & 7;
      if (type === P) {
        for (let d = -1; d <= 1; d += 2) {
          const to = from + forward + d;
          if (to & 0x88) continue;
          if (b[to] && b[to] >> 3 !== us) {
            if (to >> 4 === last) for (let p = Q; p >= N; p--) out[n++] = pack(from, to, p);
            else out[n++] = pack(from, to);
          } else if (to === this.ep) out[n++] = pack(from, to, 0, FLAG_EP);
        }
        const to = from + forward;
        if (!b[to]) {
          if (to >> 4 === last) {
            for (let p = Q; p >= (capturesOnly ? Q : N); p--) out[n++] = pack(from, to, p);
          } else if (!capturesOnly) {
            out[n++] = pack(from, to);
            if (from >> 4 === home && !b[to + forward]) out[n++] = pack(from, to + forward, 0, FLAG_DOUBLE);
          }
        }
        continue;
      }
      const steps = type === N ? KNIGHT_STEPS : type === B ? BISHOP_STEPS : type === R ? ROOK_STEPS : QUEEN_STEPS;
      const slides = type !== N && type !== K;
      for (let j = 0; j < steps.length; j++) {
        let to = from + steps[j];
        while (!(to & 0x88)) {
          const p = b[to];
          if (p) { if (p >> 3 !== us) out[n++] = pack(from, to); break; }
          if (!capturesOnly) out[n++] = pack(from, to);
          if (!slides) break;
          to += steps[j];
        }
      }
      if (type === K && !capturesOnly) {
        const rights = us ? this.castling >> 2 : this.castling, them = us ^ 1;
        if (rights & 1 && !b[from + 1] && !b[from + 2] &&
          !this.attacked(from, them) && !this.attacked(from + 1, them)) out[n++] = pack(from, from + 2, 0, FLAG_CASTLE);
        if (rights & 2 && !b[from - 1] && !b[from - 2] && !b[from - 3] &&
          !this.attacked(from, them) && !this.attacked(from - 1, them)) out[n++] = pack(from, from - 2, 0, FLAG_CASTLE);
      }
    }
    return n;
  }

  legalMoves(): number[] {
    const out: number[] = [];
    const n = this.generate(out);
    return out.slice(0, n).filter((m) => { if (!this.make(m)) return false; this.unmake(); return true; });
  }

  private cheapestAttacker(sq: number, by: number): number {
    const b = this.board, c = by << 3, pawnFrom = by ? 16 : -16;
    for (let d = -1; d <= 1; d += 2) {
      const s = sq + pawnFrom + d;
      if (!(s & 0x88) && b[s] === (P | c)) return s;
    }
    for (let i = 0; i < 8; i++) {
      const s = sq + KNIGHT_STEPS[i];
      if (!(s & 0x88) && b[s] === (N | c)) return s;
    }
    let best = -1, bestType = 9;
    for (let i = 0; i < 8; i++) {
      const step = QUEEN_STEPS[i];
      let s = sq + step;
      if (!(s & 0x88) && b[s] === (K | c) && bestType > K) { best = s; bestType = K; }
      while (!(s & 0x88)) {
        const p = b[s];
        if (p) {
          const t = p & 7;
          if (p >> 3 === by && (t === Q || t === (i < 4 ? B : R)) && t < bestType) { best = s; bestType = t; }
          break;
        }
        s += step;
      }
    }
    return best;
  }

  /** Static exchange: what `by` wins on `sq` by capturing with the cheapest piece each time. */
  private exchange(sq: number, by: number): number {
    const from = this.cheapestAttacker(sq, by);
    if (from < 0) return 0;
    const b = this.board, attacker = b[from], victim = b[sq];
    b[from] = 0; b[sq] = attacker;
    const gain = PIECE_VALUE[victim & 7] - this.exchange(sq, by ^ 1);
    b[from] = attacker; b[sq] = victim;
    return gain > 0 ? gain : 0;
  }

  see(m: number): number {
    const from = moveFrom(m), to = moveTo(m), b = this.board;
    if (moveFlag(m) === FLAG_EP) return 0;
    const attacker = b[from], victim = b[to];
    b[from] = 0; b[to] = attacker;
    const gain = PIECE_VALUE[victim & 7] - this.exchange(to, (attacker >> 3) ^ 1);
    b[from] = attacker; b[to] = victim;
    return gain;
  }
}

/** Counts leaf positions; compared against published values in the tests. */
export function perft(pos: Position, depth: number): number {
  if (depth === 0) return 1;
  const moves: number[] = [], n = pos.generate(moves);
  let total = 0;
  for (let i = 0; i < n; i++) if (pos.make(moves[i])) { total += perft(pos, depth - 1); pos.unmake(); }
  return total;
}
