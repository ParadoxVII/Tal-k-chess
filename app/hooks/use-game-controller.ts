"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chess, Move } from "chess.js";
import { characterById, pickLine, type Mood } from "@/lib/chess/characters";
import { linesFor } from "@/lib/chess/lines";
import { TalBot } from "@/lib/chess/tal-bot";
import type { GameOverInfo } from "@/app/components/game/chess-board";
import type { CoachNote } from "@/app/components/game/opponent-panel";
import { describeMove } from "@/lib/voice/describe-move";
import { parseSpokenMove } from "@/lib/voice/parse-move";
import {
  DEFAULT_SILENCE_TIMEOUT_MS,
  useVoiceInput,
} from "@/lib/voice/use-voice-input";
import { useVoiceOutput } from "@/lib/voice/use-voice-output";
import { files, Side } from "@/app/components/game/constants";
import defaultSettings from "@/lib/voice/default-settings.json";

type Grade = { lost: number; played: Move; better: Move; hadMistakeToPunish: boolean };

function coachNote({ lost, played, better, hadMistakeToPunish }: Grade, name: string): CoachNote {
  if (hadMistakeToPunish && lost < 60)
    return { tone: "good", text: `You found it! ${played.san} punishes ${name}'s mistake.` };
  if (hadMistakeToPunish)
    return { tone: "warn", text: `${name}'s mistake got away. The punishing move was ${better.san}. Take it back and try it?`, canTakeBack: true };
  if (lost < 25) return { tone: "good", text: `${played.san} is one of the best moves here.` };
  if (lost < 90) return { tone: "good", text: `${played.san} is fine. ${better.san} was slightly stronger.` };
  if (lost < 200) return { tone: "warn", text: `${played.san} is an inaccuracy. ${better.san} was better.`, canTakeBack: true };
  return { tone: "bad", text: `${played.san} is a blunder. Look for ${better.san} instead.`, canTakeBack: true };
}

export function useGameController() {
  const [game, setGame] = useState(() => new Chess());
  const [selected, setSelected] = useState<string | null>(null);
  const [history, setHistory] = useState<Move[]>([]);
  const [characterId, setCharacterId] = useState<string>(defaultSettings.character);
  const character = characterById(characterId);
  const [skill, setSkill] = useState(character.skill);
  const [aggression, setAggression] = useState(character.aggression);
  const [training, setTraining] = useState(false);
  const [showEval, setShowEval] = useState(false);
  const [line, setLine] = useState<{ text: string; mood: Mood; id: number }>({
    text: linesFor[character.id].greet[0],
    mood: "greet",
    id: 0,
  });
  const [coach, setCoach] = useState<CoachNote | null>(null);
  const [hint, setHint] = useState<{ from: string; to: string } | null>(null);
  const [sacrificeCount, setSacrificeCount] = useState(0);
  /** Latest engine score in centipawns, from the player's side. */
  const [evaluation, setEvaluation] = useState(0);
  const [side, setSide] = useState<Side>("white");
  const [playerColor, setPlayerColor] = useState<"w" | "b">("w");
  const [isThinking, setIsThinking] = useState(false);
  const [status, setStatus] = useState("Your move");
  const [soundOn, setSoundOn] = useState(!Boolean(defaultSettings.muted));
  const [voice, setVoice] = useState(defaultSettings.preferredVoice);
  const [uiThemeMode, setUiThemeMode] = useState<"light" | "dark" | "system">(
    (defaultSettings.uiThemeMode as "light" | "dark" | "system") ?? "system",
  );
  const [chessboardTheme, setChessboardTheme] = useState<string>(
    (defaultSettings.chessboardTheme as string) ?? "classic",
  );
  // Read after mount, so the first render matches the server's.
  const [systemDark, setSystemDark] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => setSystemDark(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const darkMode = uiThemeMode === "dark" || (uiThemeMode === "system" && systemDark);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: string;
    to: string;
    color: "w" | "b";
  } | null>(null);
  /** How the game ended when it wasn't on the board. Null while playing. */
  const [agreedEnd, setAgreedEnd] = useState<"resigned" | "draw" | null>(null);
  /** Move count at the last declined draw offer, so it can't be repeated every move. */
  const [drawOfferedAt, setDrawOfferedAt] = useState<number | null>(null);
  const [redoStack, setRedoStack] = useState<Move[]>([]);
  const [illegalFlash, setIllegalFlash] = useState<{
    from: string;
    to: string;
  } | null>(null);
  const [voiceSilenceMs, setVoiceSilenceMs] = useState(
    (defaultSettings.pauseMs as number) ?? DEFAULT_SILENCE_TIMEOUT_MS,
  );
  const [boardSidebarGap, setBoardSidebarGap] = useState(16);
  const normalizeHotkey = (hk: any) => {
    if (!hk) return "v";
    // Accept forms like 'KeyV' or single character 'v'
    if (typeof hk === "string" && hk.startsWith("Key") && hk.length === 4)
      return hk[3].toLowerCase();
    if (typeof hk === "string" && hk.length === 1) return hk.toLowerCase();
    return "v";
  };
  const [voiceHotkey, setVoiceHotkey] = useState(
    normalizeHotkey(defaultSettings.hotkeys?.toggleVoice),
  );

  const engineRef = useRef<TalBot | null>(null);
  /** Changes with every new game or undo, so late engine answers are ignored. */
  const gameTokenRef = useRef(0);
  const lastScoreRef = useRef(0);
  /** Lines said lately, so nobody repeats themselves. */
  const recentLinesRef = useRef<string[]>([]);
  const quizRef = useRef(false);
  /** Best move and score on the player's current turn, used to grade what they play. */
  const baselineRef = useRef<{ fen: string; move: string; score: number; quiz: boolean } | null>(null);
  const engineFenRef = useRef<string | null>(null);
  const illegalTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { speak, voices, voiceFor } = useVoiceOutput();
  const castVoice = voiceFor(character, voice);
  const voiceNote = castVoice
    ? `${character.name} speaks as ${castVoice.label}.`
    : "This device has no English voices, so its default is used.";

  const cloneGame = useCallback((source: Chess) => {
    const clone = new Chess();
    const pgnText = source.pgn();
    if (pgnText) clone.loadPgn(pgnText);
    return clone;
  }, []);

  const isPlayerTurn = game.turn() === playerColor;
  const board = useMemo(
    () =>
      Array.from({ length: 8 }, (_, row) =>
        Array.from({ length: 8 }, (_, col) => `${files[col]}${8 - row}`),
      ),
    [],
  );

  const orientedBoard = useMemo(
    () =>
      playerColor === "w"
        ? board
        : board.map((row) => [...row].reverse()).reverse(),
    [board, playerColor],
  );

  const lastMove = history.at(-1);
  const gameOverInfo = useMemo((): GameOverInfo | null => {
    if (agreedEnd === "resigned")
      return { type: "resigned", winner: playerColor === "w" ? "b" : "w" };
    if (agreedEnd === "draw") return { type: "draw", reason: "Agreed by both sides" };
    if (game.isCheckmate())
      return { type: "checkmate", winner: game.turn() === "w" ? "b" : "w" };
    if (game.isStalemate()) return { type: "draw", reason: "Stalemate" };
    if (game.isThreefoldRepetition()) return { type: "draw", reason: "Same position three times" };
    if (game.isInsufficientMaterial()) return { type: "draw", reason: "Not enough pieces left to win" };
    if (game.isDraw()) return { type: "draw", reason: "Fifty moves without progress" };
    return null;
  }, [agreedEnd, game, playerColor]);
  const isOver = gameOverInfo !== null;
  const pgn = useMemo(
    () =>
      history
        .reduce((moves, move, index) => {
          const moveNumber = Math.floor(index / 2) + 1;
          return index % 2 === 0
            ? `${moves}${moveNumber}. ${move.san}`
            : `${moves} ${move.san} `;
        }, "")
        .trim(),
    [history],
  );

  const say = useCallback(
    (mood: Mood) => {
      const text = pickLine(character, mood, recentLinesRef.current);
      setLine((previous) => ({ text, mood, id: previous.id + 1 }));
      return text;
    },
    [character],
  );

  /** Says a line out loud as well as in the bubble. */
  const announce = useCallback(
    (mood: Mood) => {
      const text = say(mood);
      if (soundOn) speak(text, character, voice);
    },
    [character, say, soundOn, speak, voice],
  );

  const commitGame = useCallback(
    (next: Chess) => {
      setGame(next);
      setHistory(next.history({ verbose: true }) as Move[]);
      setSelected(null);
      setRedoStack([]);
      setIllegalFlash(null);
      if (next.isCheckmate()) {
        const winner = next.turn() === "w" ? "b" : "w";
        setStatus(
          winner === playerColor
            ? "Checkmate — you win!"
            : "Checkmate — you lose",
        );
        if (winner === playerColor) announce("loss");
        setEvaluation(winner === playerColor ? 5000 : -5000);
      } else if (next.isDraw()) {
        setStatus("Draw");
        if (next.turn() !== playerColor) announce("draw");
        setEvaluation(0);
      } else {
        setStatus(next.turn() === playerColor ? "Your move" : "Thinking…");
      }
    },
    [announce, playerColor],
  );

  /** Grades the player's last move by comparing the position before and after it. */
  const gradeLastMove = useCallback(
    async (engine: TalBot, position: Chess, previousFens: string[]) => {
      const before = baselineRef.current;
      baselineRef.current = null;
      const played = position.history({ verbose: true }).at(-1) as Move | undefined;
      if (!before || !played || before.fen !== played.before) return null;
      const after = await engine.analyse(position.fen(), 350, previousFens);
      const found = played.lan === before.move;
      const lost = found ? 0 : Math.max(0, before.score + after.score);
      const better = new Chess(before.fen).move({
        from: before.move.slice(0, 2),
        to: before.move.slice(2, 4),
        promotion: before.move[4],
      });
      return { lost, played, better, hadMistakeToPunish: before.quiz };
    },
    [],
  );

  const makeEngineMove = useCallback(
    async (position: Chess) => {
      const token = gameTokenRef.current;
      const stale = () => gameTokenRef.current !== token;
      setIsThinking(true);
      setStatus("Thinking…");
      setHint(null);
      try {
        const engine = engineRef.current;
        if (!engine) throw new Error("Engine unavailable");
        const started = performance.now();
        const past = position.history({ verbose: true }) as Move[];
        const previousFens = past.map((move) => move.before);
        const humanMove = past.at(-1);

        const grade = training ? await gradeLastMove(engine, position, previousFens) : null;
        if (stale()) return;
        if (grade) setCoach(coachNote(grade, character.name));

        const botMoves = Math.floor(past.length / 2);
        const reply = await engine.think(position.fen(), {
          skillLevel: skill,
          aggression,
          timeLimitMs: skill >= 18 ? 2000 : 1000,
          previousFens,
          makeMistake: training && botMoves >= 3 && botMoves % 4 === 3,
        });
        // An instant reply feels robotic, so give weaker opponents a beat too.
        const pause = 550 - (performance.now() - started);
        if (pause > 0) await new Promise((resolve) => setTimeout(resolve, pause));
        if (stale()) return;

        const bot = cloneGame(position);
        const botMove = bot.move({
          from: reply.move.slice(0, 2),
          to: reply.move.slice(2, 4),
          promotion: reply.move[4],
        }) as Move | null;

        if (!botMove) throw new Error(`Engine returned illegal move: ${reply.move}`);

        commitGame(bot);
        const swing = reply.score - lastScoreRef.current;
        lastScoreRef.current = reply.score;
        setEvaluation(-reply.score);

        const sacrificed = reply.sacrifice >= 150 && reply.score > -150 && !reply.punishedBy;
        if (sacrificed) setSacrificeCount((count) => count + 1);
        if (reply.punishedBy) {
          setCoach({ tone: "quiz", text: `${character.name} just made a deliberate mistake with ${botMove.san}. What punishes it? Tap Hint if you're stuck.` });
        }

        const pieces = bot.board().flat().filter((p) => p && p.type !== "p" && p.type !== "k").length;
        const mood: Mood = bot.isCheckmate()
          ? "win"
          : bot.isDraw()
            ? "draw"
            : reply.punishedBy
              ? "mistake"
              : sacrificed
                ? "sacrifice"
                : reply.mateIn && reply.mateIn > 0 && reply.mateIn <= 6
                  ? "mateSoon"
                  : swing > 180 && past.length > 2
                    ? "blunder"
                    : bot.isCheck()
                      ? "check"
                      : grade?.hadMistakeToPunish && grade.lost < 60
                        ? "niceMove"
                        : botMove.captured === "q"
                          ? "takesQueen"
                        : botMove.captured
                          ? "capture"
                          : humanMove?.captured
                            ? "lostPiece"
                          : humanMove?.isKingsideCastle() || humanMove?.isQueensideCastle()
                            ? "playerCastles"
                            : Math.random() < 0.5
                              ? "idle"
                              : reply.score > 350
                                ? "winning"
                                : reply.score < -350
                                  ? "losing"
                                  : pieces <= 5
                                    ? "endgame"
                                    : "idle";
        // Quiet moves only get a comment now and then.
        const talk = !["idle", "endgame"].includes(mood) || past.length < 2 || Math.random() < 0.45;
        const text = talk ? say(mood) : "";
        quizRef.current = Boolean(reply.punishedBy);

        if (soundOn) speak(`${describeMove(botMove.san)}. ${text}`, character, voice);
      } catch (error) {
        if (stale()) return;
        const message =
          error instanceof Error ? error.message : "Unknown engine error";
        console.error("Engine move failed", {
          message,
          error,
          fen: position.fen(),
        });
        setStatus(`Engine unavailable — ${message}`);
      } finally {
        if (!stale()) setIsThinking(false);
      }
    },
    [aggression, character, cloneGame, commitGame, gradeLastMove, say, skill, soundOn, speak, training, voice],
  );

  const playHumanMove = useCallback(
    async (from: string, to: string, promotion?: string) => {
      if (isThinking || !isPlayerTurn || isOver) return;
      const next = cloneGame(game);
      try {
        next.move({ from, to, promotion: promotion ?? "q" });
      } catch {
        setStatus("Illegal move");
        setSelected(null);
        setIllegalFlash({ from, to });
        if (illegalTimeoutRef.current) clearTimeout(illegalTimeoutRef.current);
        illegalTimeoutRef.current = setTimeout(
          () => setIllegalFlash(null),
          500,
        );
        return;
      }
      commitGame(next);
    },
    [cloneGame, commitGame, game, isOver, isPlayerTurn, isThinking],
  );

  const handleSquare = useCallback(
    (square: string) => {
      if (isThinking || !isPlayerTurn || pendingPromotion || isOver) return;
      if (selected) {
        if (selected === square) {
          setSelected(null);
          return;
        }
        const ownPiece = game.get(square as any);
        if (ownPiece?.color === playerColor) {
          setSelected(square);
          return;
        }
        const legalMoves = game.moves({ verbose: true }) as Move[];
        const requiresPromotion = legalMoves.some(
          (move) =>
            move.from === selected &&
            move.to === square &&
            Boolean(move.promotion),
        );
        if (requiresPromotion) {
          const piece = game.get(selected as any);
          setPendingPromotion({
            from: selected,
            to: square,
            color: piece?.color ?? playerColor,
          });
          return;
        }
        void playHumanMove(selected, square);
        return;
      }
      const piece = game.get(square as any);
      if (piece?.color === playerColor) setSelected(square);
    },
    [
      game,
      isOver,
      isPlayerTurn,
      isThinking,
      pendingPromotion,
      playHumanMove,
      playerColor,
      selected,
    ],
  );

  const undo = useCallback(() => {
    if (isThinking || pendingPromotion || agreedEnd || history.length === 0) return;
    const next = cloneGame(game);
    const popped: Move[] = [];
    while (next.history().length > 0) {
      const undone = next.undo();
      if (!undone) break;
      popped.push(undone as Move);
      if (next.turn() === playerColor) break;
    }
    if (popped.length === 0) return;
    const poppedChrono = [...popped].reverse();
    setRedoStack((stack) => [...poppedChrono, ...stack]);
    // Replaying the same move must wake the engine again.
    engineFenRef.current = null;
    quizRef.current = false;
    setCoach(null);
    setHint(null);
    setGame(next);
    setHistory(next.history({ verbose: true }) as Move[]);
    setSelected(null);
    setPendingPromotion(null);
    setIllegalFlash(null);
    setStatus(next.turn() === playerColor ? "Your move" : "Thinking…");
  }, [
    agreedEnd,
    cloneGame,
    game,
    history.length,
    isThinking,
    pendingPromotion,
    playerColor,
  ]);

  const redo = useCallback(() => {
    if (isThinking || pendingPromotion || agreedEnd || redoStack.length === 0) return;
    const next = cloneGame(game);
    let applied = 0;
    while (applied < redoStack.length) {
      const move = redoStack[applied];
      const result = next.move({
        from: move.from,
        to: move.to,
        promotion: move.promotion,
      });
      if (!result) break;
      applied += 1;
      if (next.turn() === playerColor) break;
    }
    if (applied === 0) return;
    setRedoStack((stack) => stack.slice(applied));
    setCoach(null);
    setHint(null);
    setGame(next);
    setHistory(next.history({ verbose: true }) as Move[]);
    setSelected(null);
    setPendingPromotion(null);
    setIllegalFlash(null);
    setStatus(next.turn() === playerColor ? "Your move" : "Thinking…");
  }, [agreedEnd, cloneGame, game, isThinking, pendingPromotion, playerColor, redoStack]);

  const resolvePromotion = useCallback(
    (promotion: "q" | "r" | "b" | "n") => {
      if (!pendingPromotion) return;
      const { from, to } = pendingPromotion;
      setPendingPromotion(null);
      void playHumanMove(from, to, promotion);
    },
    [pendingPromotion, playHumanMove],
  );

  const cancelPromotion = useCallback(() => {
    setPendingPromotion(null);
    setSelected(null);
  }, []);

  const reset = useCallback(
    (nextSide: Side = side) => {
      const nextColor =
        nextSide === "black"
          ? "b"
          : nextSide === "white"
            ? "w"
            : Math.random() > 0.5
              ? "w"
              : "b";
      const fresh = new Chess();
      engineFenRef.current = null;
      gameTokenRef.current += 1;
      engineRef.current?.cancel();
      lastScoreRef.current = 0;
      quizRef.current = false;
      baselineRef.current = null;
      setCoach(null);
      setHint(null);
      setSacrificeCount(0);
      setEvaluation(0);
      setAgreedEnd(null);
      setDrawOfferedAt(null);
      say("greet");
      if (illegalTimeoutRef.current) clearTimeout(illegalTimeoutRef.current);
      setSide(nextSide);
      setPlayerColor(nextColor);
      setGame(fresh);
      setHistory([]);
      setSelected(null);
      setPendingPromotion(null);
      setRedoStack([]);
      setIllegalFlash(null);
      setStatus(nextColor === "w" ? "Your move" : "Thinking…");
      setIsThinking(false);
    },
    [say, side],
  );

  /** Ends the game without a move, dropping anything the engine was working on. */
  const endGame = useCallback((how: "resigned" | "draw") => {
    gameTokenRef.current += 1;
    engineRef.current?.cancel();
    baselineRef.current = null;
    setAgreedEnd(how);
    setIsThinking(false);
    setSelected(null);
    setPendingPromotion(null);
    setCoach(null);
    setHint(null);
    setStatus(how === "draw" ? "Draw agreed" : "You resigned");
  }, []);

  const canResign = !isOver && history.length > 0;
  const canOfferDraw =
    !isOver && isPlayerTurn && !isThinking && history.length >= 2 &&
    (drawOfferedAt === null || history.length >= drawOfferedAt + 6);

  const resign = useCallback(() => {
    if (!canResign) return;
    endGame("resigned");
    announce("playerResigns");
  }, [announce, canResign, endGame]);

  const offerDraw = useCallback(async () => {
    const engine = engineRef.current;
    if (!canOfferDraw || !engine) return;
    const token = gameTokenRef.current;
    setIsThinking(true);
    setStatus("Considering your draw…");
    try {
      const past = history.map((move) => move.before);
      const [{ score }] = await Promise.all([
        engine.analyse(game.fen(), 500, past),
        new Promise((resolve) => setTimeout(resolve, 900)),
      ]);
      if (gameTokenRef.current !== token) return;
      const botScore = -score;
      // Nobody agrees to a draw in the opening, however level it is.
      const deadEven = history.length >= 60 && Math.abs(botScore) < 25;
      if (history.length >= 20 && (botScore <= character.drawLimit || deadEven)) {
        endGame("draw");
        announce("drawAccepted");
        return;
      }
      setDrawOfferedAt(history.length);
      setIsThinking(false);
      setStatus("Draw declined, your move");
      announce("drawDeclined");
    } catch (error) {
      if (gameTokenRef.current !== token) return;
      console.error("Draw offer failed", error);
      setIsThinking(false);
      setStatus("Your move");
    }
  }, [announce, canOfferDraw, character, endGame, game, history]);

  const pickCharacter = useCallback((id: string) => {
    const next = characterById(id);
    setCharacterId(id);
    setSkill(next.skill);
    setAggression(next.aggression);
    const text = pickLine(next, "greet", recentLinesRef.current);
    setLine((previous) => ({ text, mood: "greet", id: previous.id + 1 }));
  }, []);

  const changeTraining = useCallback((on: boolean) => {
    setTraining(on);
    setShowEval(on);
    setCoach(null);
    setHint(null);
  }, []);

  const showHint = useCallback(async () => {
    const fen = game.fen();
    const known = baselineRef.current;
    const move = known?.fen === fen
      ? known.move
      : (await engineRef.current?.analyse(fen, 500))?.move;
    if (move) setHint({ from: move.slice(0, 2), to: move.slice(2, 4) });
  }, [game]);

  const changeSide = useCallback(
    (value: Side) => {
      reset(value);
    },
    [reset],
  );

  const onTranscript = useCallback(
    (text: string) => {
      setStatus(`Heard “${text}”`);
      const move = parseSpokenMove(text, game);
      if (move) void playHumanMove(move.from, move.to, move.promotion);
      else setStatus("Could not find a legal move");
    },
    [game, playHumanMove],
  );

  const testVoice = useCallback(() => {
    speak(line.text, character, voice);
  }, [character, line.text, speak, voice]);

  const {
    isListening,
    transcript,
    error: voiceError,
    toggleListening,
    supported,
  } = useVoiceInput(onTranscript, voiceSilenceMs);

  useEffect(() => {
    engineRef.current = new TalBot();
    return () => engineRef.current?.dispose();
  }, []);

  useEffect(() => {
    const fen = game.fen();
    if (
      !isPlayerTurn &&
      !isOver &&
      !isThinking &&
      engineFenRef.current !== fen
    ) {
      engineFenRef.current = fen;
      void makeEngineMove(game);
    }
  }, [game, isOver, isPlayerTurn, isThinking, makeEngineMove]);

  // In training, look at the position on the player's turn so their move can be graded.
  useEffect(() => {
    if (!training || !isPlayerTurn || isThinking || isOver) return;
    const fen = game.fen();
    if (baselineRef.current?.fen === fen) return;
    const token = gameTokenRef.current;
    const previousFens = (game.history({ verbose: true }) as Move[]).map((move) => move.before);
    engineRef.current
      ?.analyse(fen, 450, previousFens)
      .then((best) => {
        if (gameTokenRef.current !== token || !best.move) return;
        baselineRef.current = { fen, move: best.move, score: best.score, quiz: quizRef.current };
        setEvaluation(best.score);
      })
      .catch(() => {});
  }, [game, isOver, isPlayerTurn, isThinking, training]);

  useEffect(() => {
    if (voiceError) setStatus(voiceError);
  }, [voiceError]);

  useEffect(() => {
    return () => {
      if (illegalTimeoutRef.current) clearTimeout(illegalTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName)) {
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        undo();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        redo();
      } else if (event.key === "Escape") {
        if (pendingPromotion) cancelPromotion();
        else setSelected(null);
      } else if (event.key.toLowerCase() === voiceHotkey) {
        event.preventDefault();
        if (supported && !isThinking) toggleListening();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    undo,
    redo,
    pendingPromotion,
    cancelPromotion,
    supported,
    isThinking,
    toggleListening,
    voiceHotkey,
  ]);

  return {
    game,
    selected,
    history,
    character,
    skill,
    aggression,
    training,
    showEval,
    line,
    coach,
    hint,
    sacrificeCount,
    evaluation,
    isPlayerTurn,
    side,
    playerColor,
    isThinking,
    status,
    soundOn,
    voice,
    darkMode,
    uiThemeMode,
    chessboardTheme,
    voices,
    voiceNote,
    canResign,
    canOfferDraw,
    resign,
    offerDraw,
    isListening,
    transcript,
    supported,
    orientedBoard,
    lastMove,
    pgn,
    pendingPromotion,
    illegalFlash,
    gameOverInfo,
    voiceSilenceMs,
    boardSidebarGap,
    voiceHotkey,
    pickCharacter,
    setSkill,
    setAggression,
    changeTraining,
    setShowEval,
    showHint,
    undo,
    setVoice,
    setSoundOn,
    setUiThemeMode,
    setChessboardTheme,
    setVoiceSilenceMs,
    setBoardSidebarGap,
    setVoiceHotkey,
    testVoice,
    reset,
    changeSide,
    handleSquare,
    resolvePromotion,
    cancelPromotion,
    toggleListening,
  };
}
