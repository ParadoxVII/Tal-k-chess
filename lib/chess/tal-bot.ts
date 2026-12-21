import type { AnalysisReply, PlayReply } from "./engine/play";
import type { BotOptions, ChessBotAdapter } from "./types";

type Pending = { resolve: (value: any) => void; reject: (error: Error) => void };

/**
 * Runs the Tal-k engine in a Web Worker so thinking never freezes the board.
 * Each call sends the full FEN and gets one answer back; the worker keeps no
 * game state, so it cannot drift out of sync with the board.
 */
export class TalBot implements ChessBotAdapter {
  id = "tal-bot";
  name = "Tal-k Engine";
  private options: BotOptions = {};
  private worker: Worker | null = null;
  private pending = new Map<number, Pending>();
  private nextId = 1;

  setOptions(options: BotOptions) {
    this.options = { ...this.options, ...options };
  }

  private send<T>(message: Record<string, unknown>): Promise<T> {
    if (!this.worker) {
      this.worker = new Worker(new URL("./engine/worker.ts", import.meta.url), { type: "module" });
      this.worker.onmessage = ({ data }) => {
        const waiting = this.pending.get(data.id);
        this.pending.delete(data.id);
        if (data.error) waiting?.reject(new Error(data.error));
        else waiting?.resolve(data.result);
      };
      this.worker.onerror = (event) => this.stop(new Error(event.message || "Engine worker failed"));
    }
    const id = this.nextId++;
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.worker!.postMessage({ id, ...message });
    });
  }

  private stop(error: Error) {
    this.worker?.terminate();
    this.worker = null;
    for (const { reject } of this.pending.values()) reject(error);
    this.pending.clear();
  }

  think(fen: string, options: BotOptions = {}): Promise<PlayReply> {
    this.setOptions(options);
    const { skillLevel = 10, aggression = 0.5, timeLimitMs = 1200, previousFens = [], makeMistake = false } = this.options;
    return this.send<PlayReply>({
      kind: "play",
      request: { fen, previous: previousFens, skill: skillLevel, aggression, timeMs: timeLimitMs, makeMistake },
    });
  }

  analyse(fen: string, timeMs: number, previous: string[] = []): Promise<AnalysisReply> {
    return this.send<AnalysisReply>({ kind: "analyse", fen, timeMs, previous });
  }

  async getBestMove(fen: string, options: BotOptions = {}): Promise<string> {
    return (await this.think(fen, options)).move;
  }

  /** Drops any thinking in progress, e.g. when a new game starts. */
  cancel() {
    if (this.pending.size) this.stop(new Error("cancelled"));
  }

  dispose() {
    this.stop(new Error("cancelled"));
  }
}
