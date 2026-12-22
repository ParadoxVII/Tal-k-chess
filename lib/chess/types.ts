export interface BotOptions {
  depth?: number
  skillLevel?: number
  timeLimitMs?: number
  /** 0 (solid) to 1 (sacrificial). */
  aggression?: number
  /** FENs of earlier positions in this game, so the bot can see repetitions. */
  previousFens?: string[]
  /** Training mode: play a deliberate mistake on this move. */
  makeMistake?: boolean
}

export interface ChessBotAdapter {
  id: string
  name: string
  setOptions(options: BotOptions): void
  getBestMove(fen: string, options?: BotOptions): Promise<string>
  dispose(): void
}
