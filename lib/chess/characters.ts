import { linesFor, type Mood } from "./lines.ts";

export type { Mood };

/** The five opponents: how each one plays, sounds and talks. */
export type Character = {
  id: string;
  name: string;
  title: string;
  bio: string;
  skill: number;
  aggression: number;
  color: string;
  speech: { pitch: number; rate: number };
  /** Voices that suit the character, best first, matched against whatever the device has. */
  voices: string[];
  /** Accepts a draw when its own score, in centipawns, is at or below this. */
  drawLimit: number;
};

export const characters: Character[] = [
  {
    id: "pip", name: "Pip", title: "First week of chess",
    bio: "Learned the rules on Monday. Loves horses. Forgets about bishops.",
    skill: 1, aggression: 0.2, color: "#e0a526", speech: { pitch: 1.6, rate: 1.05 },
    voices: ["sandy", "ana", "maisie", "flo", "zira", "jenny", "google us english", "samantha", "female"], drawLimit: 150,
  },
  {
    id: "bruno", name: "Bruno", title: "Eats everything",
    bio: "If it can be captured, it will be captured. Consequences are for later.",
    skill: 6, aggression: 0.4, color: "#a8683a", speech: { pitch: 0.6, rate: 0.95 },
    voices: ["grandpa", "rocko", "ryan", "guy", "david", "google uk english male", "fred", "arthur", "male"], drawLimit: 0,
  },
  {
    id: "ada", name: "Ada", title: "Corrects your posture too",
    bio: "Calm, tidy, positional. Will win a pawn and lecture you for forty moves.",
    skill: 11, aggression: 0, color: "#4b7bb8", speech: { pitch: 1.15, rate: 0.9 },
    voices: ["karen", "serena", "kate", "martha", "stephanie", "sonia", "libby", "hazel", "google uk english female", "moira", "female"], drawLimit: 20,
  },
  {
    id: "vex", name: "Vex", title: "Talks too much. Wins anyway.",
    bio: "Street hustler of the 64 squares. Sets traps, then tells you about them.",
    skill: 16, aggression: 0.5, color: "#2f9e62", speech: { pitch: 0.95, rate: 1.15 },
    voices: ["rishi", "reed", "eddy", "alex", "christopher", "mark", "prabhat", "william", "male"], drawLimit: -80,
  },
  {
    id: "ember", name: "Ember", title: "The Sacrificer",
    bio: "Pieces are fuel. Offers you a knight, a rook, then checkmate.",
    skill: 20, aggression: 1, color: "#e4572e", speech: { pitch: 0.8, rate: 0.88 },
    voices: ["daniel", "aaron", "oliver", "thomas", "george", "brian", "davis", "james", "male"], drawLimit: -150,
  },
];

export const characterById = (id: string) => characters.find((c) => c.id === id) ?? characters[4];

/** Picks a line that hasn't been said lately, and remembers it in `recent`. */
export function pickLine(character: Character, mood: Mood, recent: string[] = []): string {
  const options = linesFor[character.id][mood];
  const fresh = options.filter((line) => !recent.includes(line));
  // Everything here was used: fall back to all but the latest.
  const pool = fresh.length ? fresh : options.filter((line) => line !== recent.at(-1));
  const line = pool[Math.floor(Math.random() * pool.length)];
  recent.push(line);
  if (recent.length > 40) recent.shift();
  return line;
}
