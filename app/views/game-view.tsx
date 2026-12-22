"use client";

import { ChessBoard } from "@/app/components/game/chess-board";
import { GameActions } from "@/app/components/game/game-actions";
import { GameHeader } from "@/app/components/game/game-header";
import { GameSidebar } from "@/app/components/game/game-sidebar";
import { OpponentPanel } from "@/app/components/game/opponent-panel";
import { OpponentStrip, TakenPieces } from "@/app/components/game/opponent-strip";
import { ratingFor } from "@/app/components/game/constants";
import { material } from "@/lib/chess/material";
import { useGameController } from "@/app/hooks/use-game-controller";

export function GameView() {
  const controller = useGameController();
  const { taken, lost, lead } = material(controller.history, controller.playerColor);

  return (
    <main
      className={controller.darkMode ? "dark min-h-screen" : "min-h-screen"}
    >
      <div className="min-h-screen bg-background py-4 px-4 lg:px-8 text-foreground transition-colors">
        <GameHeader
          darkMode={controller.darkMode}
          isThinking={controller.isThinking}
          status={controller.status}
          soundOn={controller.soundOn}
          side={controller.side}
          voice={controller.voice}
          voices={controller.voices}
          voiceNote={controller.voiceNote}
          voiceSilenceMs={controller.voiceSilenceMs}
          boardSidebarGap={controller.boardSidebarGap}
          voiceHotkey={controller.voiceHotkey}
          chessboardTheme={controller.chessboardTheme}
          onToggleDarkMode={() =>
            controller.setUiThemeMode(
              controller.uiThemeMode === "dark" ? "light" : "dark",
            )
          }
          onToggleSound={() => controller.setSoundOn(!controller.soundOn)}
          onReset={() => controller.reset()}
          onChangeSide={controller.changeSide}
          onChangeVoice={controller.setVoice}
          onChangeVoiceSilenceMs={controller.setVoiceSilenceMs}
          onChangeBoardSidebarGap={controller.setBoardSidebarGap}
          onTestVoice={controller.testVoice}
          onChangeVoiceHotkey={controller.setVoiceHotkey}
          onChangeChessboardTheme={controller.setChessboardTheme}
        />

        <div
          className="mx-auto grid w-full max-w-[1240px] grid-cols-1 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(320px,400px)]"
          style={{ gap: `${controller.boardSidebarGap}px` }}
        >
          <section className="min-w-0">
            <div className="mx-auto max-w-[min(760px,calc(100dvh-15rem))] max-[899px]:max-w-[760px]">
              <OpponentStrip
                character={controller.character}
                rating={ratingFor(controller.skill)}
                line={controller.line}
                isThinking={controller.isThinking}
                taken={lost}
                lead={-lead}
              />
            </div>
            <ChessBoard
              hint={controller.hint}
              sacrificeCount={controller.sacrificeCount}
              moveCount={controller.history.length}
              evaluation={controller.showEval ? controller.evaluation : null}
              game={controller.game}
              orientedBoard={controller.orientedBoard}
              selected={controller.selected}
              lastMove={controller.lastMove}
              playerColor={controller.playerColor}
              pendingPromotion={controller.pendingPromotion}
              illegalFlash={controller.illegalFlash}
              gameOverInfo={controller.gameOverInfo}
              chessboardTheme={controller.chessboardTheme}
              onSquareClick={controller.handleSquare}
              onResolvePromotion={controller.resolvePromotion}
              onCancelPromotion={controller.cancelPromotion}
              onPlayAgain={() => controller.reset()}
            />
            <div className="mx-auto mt-3 flex min-h-9 flex-wrap max-w-[min(760px,calc(100dvh-15rem))] items-center gap-2 text-sm font-bold max-[899px]:max-w-[760px]">
              You <TakenPieces taken={taken} lead={lead} />
              <GameActions
                canResign={controller.canResign}
                canOfferDraw={controller.canOfferDraw}
                onResign={controller.resign}
                onOfferDraw={() => void controller.offerDraw()}
              />
            </div>
          </section>

          <GameSidebar
            transcript={controller.transcript}
            history={controller.history}
            pgn={controller.pgn}
            isThinking={controller.isThinking}
            isListening={controller.isListening}
            supported={controller.supported}
            voiceHotkey={controller.voiceHotkey}
            onToggleListening={controller.toggleListening}
          >
            <OpponentPanel
              character={controller.character}
              skill={controller.skill}
              aggression={controller.aggression}
              training={controller.training}
              showEval={controller.showEval}
              coach={controller.coach}
              canHint={controller.isPlayerTurn && !controller.isThinking && !controller.gameOverInfo}
              onPick={controller.pickCharacter}
              onSkill={controller.setSkill}
              onAggression={controller.setAggression}
              onTraining={controller.changeTraining}
              onShowEval={controller.setShowEval}
              onHint={() => void controller.showHint()}
              onTakeBack={controller.undo}
            />
          </GameSidebar>
        </div>
      </div>
    </main>
  );
}
