# AGENTS.md

## Purpose
This file gives coding agents quick, repository-specific context for making safe changes in Tal-k-chess.

## Project Snapshot
- App type: Next.js App Router single-page chess experience with voice input/output.
- Language: TypeScript.
- Main UI entry: `app/page.tsx` (thin server entry rendering a client view).
- Main client view: `app/views/game-view.tsx`.
- Main game state hook: `app/hooks/use-game-controller.ts`.
- Chess rules engine: `chess.js`.
- Chess bot engine: `TalBot`, a from-scratch alpha-beta engine in `lib/chess/engine/`, run in a stateless Web Worker.
- Opponents: five characters in `lib/chess/characters.ts`, each with a strength, a style and their own lines.

## Tech Stack
- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- lucide-react icons

## Run And Validate
- Install: `npm install`
- Dev: `npm run dev`
- Type-check: `npm run typecheck`
- Build: `npm run build`
- Engine tests: `npm test`
- New engine vs the old one-move bot: `npm run match`

## Important File Map
- `app/page.tsx`: Route entry point.
- `app/views/game-view.tsx`: Composes the page from modular client components.
- `app/hooks/use-game-controller.ts`: Central game state, move handling, undo/redo, promotion, illegal-move flash, game-over detection, engine turn flow, and voice integration.
- `app/components/game/chess-board.tsx`: Board grid, promotion picker overlay, illegal-move flash highlight, and checkmate/draw overlay.
- `app/components/game/game-header.tsx`: Top bar with app name, single status indicator, New Game, Mute, dark mode, and a burger-menu dropdown holding side and voice (accent) settings.
- `app/components/game/game-sidebar.tsx`: Holds the opponent panel, voice control and move history.
- `app/components/game/opponent-panel.tsx`: Character picker, strength and style sliders, training mode and coach notes.
- `app/components/game/opponent-strip.tsx`: The opponent's face, speech bubble and captured pieces.
- `app/components/game/game-actions.tsx`: Offer draw and Resign buttons.
- `app/components/game/piece-icon.tsx`: SVG chess pieces. Don't go back to Unicode chess characters: they render differently per system, and the pawn can turn into an emoji.
- `app/components/game/avatar.tsx`: Animated SVG faces.
- `app/components/game/constants.ts`: Shared UI/game constants.
- `lib/chess/engine/position.ts`: 0x88 board, move generation, hashing, static exchange evaluation.
- `lib/chess/engine/evaluate.ts`: Position scoring; `style` scales how much king attacks are worth.
- `lib/chess/engine/search.ts`: Iterative-deepening alpha-beta search.
- `lib/chess/engine/play.ts`: Turns a search into a move: weaker levels, sacrifice hunt, training mistakes.
- `lib/chess/engine/worker.ts`, `lib/chess/tal-bot.ts`: Web Worker and its adapter.
- `lib/chess/legal-move-bot.ts`: The original one-move bot, kept as the baseline for `npm run match`.
- `lib/chess/types.ts`: Shared chess bot types.
- `lib/voice/parse-move.ts`: Spoken-text to legal move parsing.
- `lib/voice/use-voice-input.ts`: Browser speech recognition hook.
- `lib/voice/voices.ts`: Lists the device's own English voices and gives each character a different one. Never hard-code a voice name as if it must exist.
- `lib/voice/use-voice-output.ts`: Speech synthesis hook.
- `lib/chess/lines.ts`: What each character says, by situation.

## Guardrails For Changes
- Keep browser-only APIs (`window`, `speechSynthesis`, `SpeechRecognition`, `Worker`) in client-side code.
- Do not move voice hooks or the bot adapter into server components.
- Preserve legal move validation against `chess.js` move lists.
- Preserve board orientation behavior for white/black/random side selection.
- Only `reset()` in `use-game-controller.ts` should assign `playerColor` — do not add a second effect/derivation from `side`, this caused a real race condition (random side desyncing board orientation) in the past.
- The bot must always derive moves from the FEN sent with each request, and the controller must apply them through `chess.js` — never introduce a persistent/stateful engine process that can desync from game state (this was the root cause of a past bug where a stub worker ignored the FEN entirely).
- Undo/redo (ArrowLeft/ArrowRight) always keep the live game state stopped on the player's turn — never leave the position mid-round (i.e. on the engine's turn) after an undo/redo, or the auto-engine-move effect will immediately react.
- There should be only one status/state indicator in the UI (the pill in `game-header.tsx`); avoid reintroducing duplicate status text elsewhere.

## UI And State Expectations
- `app/hooks/use-game-controller.ts` controls primary game state: position, selected square, history, redo stack, pending promotion, illegal-move flash, game-over info, status text, and turn flow.
- `app/views/game-view.tsx` should remain mostly presentational, wiring hook state/handlers into components.
- Engine should move only when it is the bot turn and the game is not over.
- Voice transcript should map to legal moves; illegal/unknown input should not mutate position.
- Clicking a selected square again (or pressing Escape) deselects it; clicking another own piece re-selects instead of attempting an illegal move.
- An illegal move attempt briefly flashes the from/to squares red (`illegalFlash` state, auto-clears) instead of silently failing.
- Checkmate/draw shows an overlay (win/lose/draw) with a "Play again" button; the overlay is derived from the `chess.js` game, plus `agreedEnd` for resignations and agreed draws. Check `isOver`, not `game.isGameOver()`, before allowing moves.

## Known Constraints
- Tests cover the engine, voice casting and lines (`tests/`). UI and voice still need a manual play-through.
- Prefer type-checking and manual play-through for regressions:
  - move legality
  - engine turn progression
  - voice input parse flow
  - voice output selection

## Agent Workflow Recommendation
When making changes:
1. Read `app/views/game-view.tsx`, `app/hooks/use-game-controller.ts`, and the directly affected module first.
2. Implement minimal, localized edits.
3. Run `npm run typecheck`.
4. If behavior changed, run `npm run dev` and manually verify relevant flows.
