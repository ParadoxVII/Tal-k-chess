import { useEffect, useState } from "react";
import { Flag, Handshake } from "lucide-react";

type GameActionsProps = {
  canResign: boolean;
  canOfferDraw: boolean;
  onResign: () => void;
  onOfferDraw: () => void;
};

const button = "flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-40";

/** Resign asks once more before ending the game, and forgets the question after a few seconds. */
export function GameActions({ canResign, canOfferDraw, onResign, onOfferDraw }: GameActionsProps) {
  const [confirming, setConfirming] = useState(false);
  useEffect(() => {
    if (!confirming) return;
    const timer = setTimeout(() => setConfirming(false), 4000);
    return () => clearTimeout(timer);
  }, [confirming]);

  return (
    <div className="ml-auto flex gap-2">
      <button onClick={onOfferDraw} disabled={!canOfferDraw} className={`${button} border-line bg-card hover:bg-muted`}>
        <Handshake size={14} /> Offer draw
      </button>
      <button
        disabled={!canResign}
        onClick={() => {
          if (confirming) onResign();
          setConfirming(!confirming);
        }}
        className={`${button} ${confirming && canResign ? "border-danger bg-danger text-white" : "border-line bg-card hover:bg-muted"}`}
      >
        <Flag size={14} /> {confirming && canResign ? "Really resign?" : "Resign"}
      </button>
    </div>
  );
}
