import { Avatar } from "@/app/components/game/avatar";
import type { Character, Mood } from "@/lib/chess/characters";
import { PieceIcon } from "@/app/components/game/piece-icon";

type OpponentStripProps = {
  character: Character;
  rating: number;
  line: { text: string; mood: Mood; id: number };
  isThinking: boolean;
  /** Pieces the opponent has taken, and how far ahead they are in material. */
  taken: string[];
  lead: number;
};

export function OpponentStrip({ character, rating, line, isThinking, taken, lead }: OpponentStripProps) {
  return (
    <div className="mb-3 flex items-center gap-3">
      <div className="shrink-0 rounded-2xl p-1" style={{ background: `${character.color}22` }}>
        <Avatar character={character} mood={line.mood} thinking={isThinking} size={68} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-2 text-sm font-bold">
          {character.name}
          <span className="font-mono text-xs font-medium text-muted-foreground">~{rating}</span>
          <TakenPieces taken={taken} lead={lead} />
        </p>
        <p
          key={line.id}
          aria-live="polite"
          className="speech mt-1 flex min-h-11 w-fit max-w-full items-center rounded-2xl rounded-tl-sm border border-line bg-card px-3 py-2 text-sm leading-snug"
        >
          {line.text}
        </p>
      </div>
    </div>
  );
}

export function TakenPieces({ taken, lead }: { taken: string[]; lead: number }) {
  if (!taken.length) return null;
  return (
    <span className="flex flex-wrap items-center text-muted-foreground">
      {taken.map((piece, i) => <PieceIcon key={i} type={piece} className="-mr-1 size-4" />)}
      {lead > 0 && <span className="ml-2.5 font-mono text-xs">+{lead}</span>}
    </span>
  );
}
