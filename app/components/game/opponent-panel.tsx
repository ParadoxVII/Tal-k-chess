import { GraduationCap, Lightbulb, Undo2 } from "lucide-react";
import { Avatar } from "@/app/components/game/avatar";
import { characters, type Character } from "@/lib/chess/characters";
import { ratingFor } from "@/app/components/game/constants";

export type CoachNote = { tone: "good" | "warn" | "bad" | "quiz"; text: string; canTakeBack?: boolean };

type OpponentPanelProps = {
  character: Character;
  skill: number;
  aggression: number;
  training: boolean;
  showEval: boolean;
  coach: CoachNote | null;
  canHint: boolean;
  onPick: (id: string) => void;
  onSkill: (value: number) => void;
  onAggression: (value: number) => void;
  onTraining: (value: boolean) => void;
  onShowEval: (value: boolean) => void;
  onHint: () => void;
  onTakeBack: () => void;
};

const toneClass = {
  good: "border-brand/40 bg-brand/10",
  warn: "border-accent/60 bg-accent/15",
  bad: "border-danger/50 bg-danger/10",
  quiz: "border-accent/60 bg-accent/15",
};

export function OpponentPanel(props: OpponentPanelProps) {
  const { character, skill, aggression, training, showEval, coach, canHint } = props;
  return (
    <div className="rounded-2xl border border-line bg-card p-4">
      <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Choose your opponent">
        {characters.map((c) => {
          const active = c.id === character.id;
          return (
            <button
              key={c.id}
              role="radio"
              aria-checked={active}
              onClick={() => props.onPick(c.id)}
              className={`flex flex-col items-center rounded-xl border-2 py-2 transition-transform hover:-translate-y-0.5 ${active ? "" : "border-transparent opacity-70 hover:opacity-100"}`}
              style={active ? { borderColor: c.color, background: `${c.color}1c` } : undefined}
            >
              <Avatar character={c} mood="greet" size={40} />
              <span className="mt-1 text-xs font-bold">{c.name}</span>
              <span className="font-mono text-[10px] text-muted-foreground">{ratingFor(c.skill)}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-sm font-semibold">{character.title}</p>
      <p className="text-xs leading-relaxed text-muted-foreground">{character.bio}</p>

      <Slider label="Strength" value={skill} min={0} max={20} step={1} color={character.color}
        display={`~${ratingFor(skill)}`} low="Gentle" high="Full power" onChange={props.onSkill} />
      <Slider label="Style" value={aggression} min={0} max={1} step={0.05} color={character.color}
        display={aggression < 0.25 ? "Solid" : aggression < 0.65 ? "Sharp" : "Sacrificial"}
        low="Solid" high="Sacrificial" onChange={props.onAggression} />

      <div className="mt-4 flex flex-wrap gap-2">
        <Toggle on={training} onClick={() => props.onTraining(!training)}>
          <GraduationCap size={15} /> Training
        </Toggle>
        <Toggle on={showEval} onClick={() => props.onShowEval(!showEval)}>Eval bar</Toggle>
        {training && (
          <button onClick={props.onHint} disabled={!canHint}
            className="flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs font-semibold hover:bg-muted disabled:opacity-40">
            <Lightbulb size={15} /> Hint
          </button>
        )}
      </div>

      {training && (
        <div className={`mt-3 rounded-xl border p-3 text-sm leading-snug ${toneClass[coach?.tone ?? "good"]}`}>
          {coach?.text ?? `${character.name} will slip up on purpose every few moves. Catch it, and get feedback on your own moves too.`}
          {coach?.canTakeBack && (
            <button onClick={props.onTakeBack}
              className="mt-2 flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-1.5 text-xs font-semibold hover:bg-muted">
              <Undo2 size={14} /> Take it back
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-pressed={on}
      className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold ${on ? "border-brand bg-brand text-brand-foreground" : "border-line hover:bg-muted"}`}>
      {children}
    </button>
  );
}

function Slider(props: {
  label: string; value: number; min: number; max: number; step: number; color: string;
  display: string; low: string; high: string; onChange: (value: number) => void;
}) {
  return (
    <label className="mt-4 block text-xs font-semibold">
      <span className="flex justify-between">
        {props.label} <span className="font-mono text-muted-foreground">{props.display}</span>
      </span>
      <input type="range" min={props.min} max={props.max} step={props.step} value={props.value}
        style={{ accentColor: props.color }} className="mt-2 w-full"
        onChange={(event) => props.onChange(Number(event.target.value))} />
      <span className="flex justify-between text-[11px] font-normal text-muted-foreground">
        <span>{props.low}</span><span>{props.high}</span>
      </span>
    </label>
  );
}
