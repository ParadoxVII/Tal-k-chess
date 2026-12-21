/// <reference lib="webworker" />
import { analyse, choosePlay, type PlayRequest } from "./play.ts";

export type WorkerRequest =
  | { id: number; kind: "play"; request: PlayRequest }
  | { id: number; kind: "analyse"; fen: string; previous: string[]; timeMs: number };

// Stateless on purpose: every message carries the whole position.
self.onmessage = ({ data }: MessageEvent<WorkerRequest>) => {
  try {
    const result = data.kind === "play" ? choosePlay(data.request) : analyse(data.fen, data.timeMs, data.previous);
    self.postMessage({ id: data.id, result });
  } catch (error) {
    self.postMessage({ id: data.id, error: error instanceof Error ? error.message : String(error) });
  }
};
