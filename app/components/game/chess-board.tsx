import { Chess, Move } from "chess.js";
import { files, pieceGlyph } from "@/app/components/game/constants";
import { chessboardThemes } from "@/app/components/game/chessboard-themes";

type PendingPromotion = { from: string; to: string; color: "w" | "b" };
type IllegalFlash = { from: string; to: string };
type GameOverInfo = { type: "checkmate"; winner: "w" | "b" } | { type: "draw" };

type ChessBoardProps = {
  game: Chess;
  orientedBoard: string[][];
  selected: string | null;
  lastMove?: Move;
  playerColor: "w" | "b";
  pendingPromotion: PendingPromotion | null;
  illegalFlash: IllegalFlash | null;
  gameOverInfo: GameOverInfo | null;
  chessboardTheme: string;
  onSquareClick: (square: string) => void;
  onResolvePromotion: (promotion: "q" | "r" | "b" | "n") => void;
  onCancelPromotion: () => void;
  onPlayAgain: () => void;
  /** Squares to point out: a hint, or the punishing reply to a training mistake. */
  hint: { from: string; to: string } | null;
  /** Counts sacrifices this game; a change plays the flare. */
  sacrificeCount: number;
  moveCount: number;
  /** Centipawns from the player's side, or null to hide the bar. */
  evaluation: number | null;
};

const promotionChoices = [
  { piece: "q", label: "Queen" },
  { piece: "r", label: "Rook" },
  { piece: "b", label: "Bishop" },
  { piece: "n", label: "Knight" },
] as const;

export const ChessBoard = ({
  game,
  orientedBoard,
  selected,
  lastMove,
  playerColor,
  pendingPromotion,
  illegalFlash,
  gameOverInfo,
  chessboardTheme,
  onSquareClick,
  onResolvePromotion,
  onCancelPromotion,
  onPlayAgain,
  hint,
  sacrificeCount,
  moveCount,
  evaluation,
}: ChessBoardProps) => {
  const theme = chessboardThemes[chessboardTheme] || chessboardThemes.classic;
  const targets = new Map(
    selected
      ? (game.moves({ square: selected as any, verbose: true }) as Move[]).map((m) => [m.to as string, Boolean(m.captured)])
      : [],
  );
  const checkedKing = game.isCheck() ? game.findPiece({ type: "k", color: game.turn() })[0] : null;
  const position = new Map(orientedBoard.flat().map((square, i) => [square, [i % 8, Math.floor(i / 8)]]));
  const share = evaluation === null ? 50 : 50 + 50 * (2 / (1 + Math.exp(-evaluation / 300)) - 1);
  return (
    <section className="relative mx-auto min-w-0 max-w-[min(760px,calc(100dvh-15rem))] max-[899px]:max-w-[760px]">
      {evaluation !== null && (
        <div className="absolute inset-y-4 -left-2.5 w-2 overflow-hidden rounded-full border border-line bg-[#2c2c2c] sm:-left-4 sm:w-2.5"
          role="img" aria-label={`Evaluation: ${(evaluation / 100).toFixed(1)} from your side`}
          style={{ background: playerColor === "w" ? "#2c2c2c" : "#ffffff" }}>
          <div className="absolute inset-x-0 bottom-0 transition-[height] duration-700"
            style={{ height: `${share}%`, background: playerColor === "w" ? "#ffffff" : "#2c2c2c" }} />
        </div>
      )}
      <div className="relative mx-auto aspect-square w-full max-w-[760px] overflow-hidden rounded-2xl border border-line bg-card p-2 shadow-[0_18px_60px_rgba(34,65,53,.08)] sm:p-4">
        <div key={`shake-${sacrificeCount}`} className={`${sacrificeCount ? "board-shake" : ""} grid aspect-square h-full grid-cols-8 overflow-hidden rounded-lg border border-line`} style={{ containerType: "inline-size" }}>
          {orientedBoard.flat().map((square) => {
            const piece = game.get(square as any);
            const light =
              (files.indexOf(square[0]) + Number(square[1])) % 2 === 0;
            const isSelected = selected === square;
            const isLast = lastMove?.from === square || lastMove?.to === square;
            const isHint = hint?.from === square || hint?.to === square;
            const [col, row] = position.get(square)!;
            const origin = lastMove?.to === square ? position.get(lastMove.from) : undefined;
            const isIllegal =
              illegalFlash?.from === square || illegalFlash?.to === square;

            return (
              <button
                key={square}
                onClick={() => onSquareClick(square)}
                aria-label={`${square}${piece ? ` ${piece.color === "w" ? "white" : "black"} ${piece.type}` : ""}`}
                style={{
                  backgroundColor: light
                    ? theme.board.lightSquare
                    : theme.board.darkSquare,
                  boxShadow: isHint
                    ? "inset 0 0 0 5px #3f8fe0"
                    : isLast
                      ? "inset 0 0 0 999px rgba(230,184,92,.42)"
                    : isSelected
                      ? "inset 0 0 0 5px #0d7560"
                      : isIllegal
                        ? "inset 0 0 0 5px #b94b42"
                        : "none",
                  animation: isIllegal ? "illegal-flash 0.5s ease-out" : "none",
                }}
                className="relative flex aspect-square min-h-0 items-center justify-center transition-colors"
              >
                {col === 0 && (
                  <span className="coordinate left-[4%] top-[2%]" style={{ color: light ? theme.board.darkSquare : theme.board.lightSquare }}>
                    {square[1]}
                  </span>
                )}
                {row === 7 && (
                  <span className="coordinate bottom-[2%] right-[5%]" style={{ color: light ? theme.board.darkSquare : theme.board.lightSquare }}>
                    {square[0]}
                  </span>
                )}
                {square === checkedKing && <span className="check-glow absolute inset-0" />}
                {targets.has(square) && (
                  <span className={targets.get(square)
                    ? "pointer-events-none absolute inset-[6%] z-10 rounded-full border-[5px] border-black/25"
                    : "pointer-events-none absolute size-[28%] rounded-full bg-black/25"} />
                )}
                {piece && (
                  <span
                    key={origin ? `moved-${moveCount}` : "piece"}
                    style={{
                      ...(origin && {
                        "--dx": `${(origin[0] - col) * 100}%`,
                        "--dy": `${(origin[1] - row) * 100}%`,
                      } as React.CSSProperties),
                      WebkitTextStroke: piece.color === "w" ? "0.5cqw rgba(30,40,36,.85)" : undefined,
                      paintOrder: "stroke fill",
                      color:
                        piece.color === "w"
                          ? theme.pieces.light
                          : theme.pieces.dark,
                    }}
                    className={`relative flex size-full select-none items-center justify-center text-[9.6cqw] leading-none drop-shadow-[0_2px_1px_rgba(29,53,43,.42)] ${origin ? "piece-slide z-20" : ""} ${isSelected ? "-translate-y-[4%] scale-110" : ""}`}
                  >
                    {pieceGlyph[piece.type]}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {sacrificeCount > 0 && (
          <div key={`flare-${sacrificeCount}`} className="sacrifice-flare pointer-events-none absolute inset-0 z-20 flex items-center justify-center" aria-hidden>
            {Array.from({ length: 18 }, (_, i) => (
              <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 6) * 70}ms`, "--drift": `${((i * 53) % 60) - 30}px` } as React.CSSProperties} />
            ))}
            <strong>Sacrifice!</strong>
          </div>
        )}

        {pendingPromotion && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-black/50 p-4 backdrop-blur-sm">
            <div className="rounded-xl border border-line bg-card p-4 shadow-lg">
              <p className="mb-3 text-center text-xs font-bold uppercase tracking-wide text-muted-foreground">
                Promote pawn to
              </p>
              <div className="flex gap-2">
                {promotionChoices.map(({ piece, label }) => (
                  <button
                    key={piece}
                    onClick={() => onResolvePromotion(piece)}
                    aria-label={label}
                    className="flex size-14 items-center justify-center rounded-lg border border-line bg-background text-3xl hover:bg-muted"
                  >
                    <span
                      style={{
                        color:
                          pendingPromotion.color === "w"
                            ? theme.pieces.light
                            : theme.pieces.dark,
                      }}
                      className="drop-shadow-[0_2px_1px_rgba(29,53,43,.42)]"
                    >
                      {pieceGlyph[piece]}
                    </span>
                  </button>
                ))}
              </div>
              <button
                onClick={onCancelPromotion}
                className="mt-3 w-full text-center text-xs text-muted-foreground hover:underline"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {gameOverInfo && (
          <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl p-4">
            <div className="animate-[pop-in_0.4s_ease-out] rounded-2xl border border-line bg-card px-8 py-7 text-center shadow-2xl">
              {gameOverInfo.type === "checkmate" ? (
                <>
                  <p
                    className={`text-3xl font-black ${gameOverInfo.winner === playerColor ? "text-brand" : "text-danger"}`}
                  >
                    {gameOverInfo.winner === playerColor
                      ? "Victory!"
                      : "Defeat"}
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Checkmate
                  </p>
                </>
              ) : (
                <>
                  <p className="text-3xl font-black text-muted-foreground">
                    Draw
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Nobody wins this time
                  </p>
                </>
              )}
              <button
                onClick={onPlayAgain}
                className="mt-5 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground hover:opacity-90"
              >
                Play again
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
